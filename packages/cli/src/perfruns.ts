// `pve perf --runs n [--base ref]`: the same walk n times, and the walk of an earlier commit between the runs, so a computer that gets
// slower or faster in the meantime does it to both. A frame counts with its median over the runs.
import { runBase } from './basetree';
import { runPerf, stat, type PerfOptions, type PerfResult, type PerfStat } from './perf';

export interface RunsRow { clip: string; frames: number; cpu: PerfStat; interval: PerfStat; missed: number; slowest: { t: number; cpu: number }[] }
export interface RunsResult { runs: number; refreshMs: number; now: RunsRow[]; base?: RunsRow[] }

const median = (xs: number[]) => { const s = xs.toSorted((a, b) => a - b); return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2; };

/** One row for each clip: the median of each frame over the runs, then the statistics of these. */
export function mergeRuns(results: PerfResult[]): RunsRow[] {
  return results[0]!.rows.map((first, c) => {
    const all = results.map((r) => r.rows[c]!.detail!);
    const frames = first.detail!.map((f, i) => ({ t: f.t, cpu: median(all.map((d) => d[i]!.cpu)), interval: median(all.map((d) => d[i]!.interval)) }));
    return {
      clip: first.clip, frames: frames.length, cpu: stat(frames.map((f) => f.cpu)), interval: stat(frames.map((f) => f.interval)),
      missed: median(results.map((r) => r.rows[c]!.missed)), slowest: frames.toSorted((a, b) => b.cpu - a.cpu).slice(0, 5).map(({ t, cpu }) => ({ t, cpu })),
    };
  });
}

/** Runs the walk `runs` times, in turn with the base (the folder of `baseTree`) when there is one. */
export async function perfRuns(o: PerfOptions, runs: number, base: string | undefined, log: (line: string) => void): Promise<RunsResult> {
  const now: PerfResult[] = [], old: PerfResult[] = [];
  const from = Math.min(...o.clips.map((c) => c.start)), to = Math.max(...o.clips.map((c) => c.end));
  for (let i = 0; i < runs; i++) {
    log(`run ${i + 1} of ${runs}`);
    if (base) {
      const text = await runBase(base, ['perf', ...o.clips.map((c) => c.id), '-p', o.project, '--from', String(from), '--to', String(to), '--step', String(o.step), '--frames', '--json', ...(o.gpuCanvas ? ['--gpu-canvas'] : [])]);
      old.push(JSON.parse(text.slice(text.indexOf('{'))) as PerfResult);
    }
    now.push(await runPerf({ ...o, frames: true }));
  }
  return { runs, refreshMs: now[0]!.refreshMs, now: mergeRuns(now), ...(base ? { base: mergeRuns(old) } : {}) };
}
