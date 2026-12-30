// `pve dots <from..to> --prints <file>`: a fingerprint of each frame of a video of dots, to prove that a change of the code changed no
// frame. The range splits into parts of PART frames, always at the same frames, and the parts run in processes side by side.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CliError } from './out';
import type { Picture } from './dots';

export const PART = 300;

export const printOf = (p: Picture): string => (Bun.hash(p.dots.buffer as ArrayBuffer, BigInt(p.w * 65536 + p.h)) as bigint).toString(16).padStart(16, '0');

/** Runs `pve dots f<a>..f<b> --part` with more `flags` for each part of the frames `from`..`to` (both included), in processes side by side. `got` has what each one
 *  prints. With `before` a part starts so many frames earlier, for a check that compares a frame with the one before it. */
export async function inParts(project: string, from: number, to: number, got: (text: string) => void, { flags = [], before = 0, jobs = process.env.PVE_BUSY ? 1 : Math.max(1, Math.min(8, os.cpus().length >> 1)) }: { flags?: readonly string[]; before?: number; jobs?: number | undefined } = {}): Promise<void> {
  const parts: [number, number][] = [];
  for (let a = from; a <= to; a += PART) parts.push([Math.max(from, a - before), Math.min(to, a + PART - 1)]);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, parts.length) }, async () => {
    for (let part = parts[next++]; part; part = parts[next++]) {
      const p = Bun.spawn([process.execPath, path.join(import.meta.dir, 'main.ts'), 'dots', `f${part[0]}..f${part[1]}`, '-p', project, '--part', ...flags], { stdout: 'pipe', stderr: 'pipe', env: { ...process.env, PVE_QUIET: '' } });
      const [text, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
      if (code !== 0) throw new CliError({ rule: 'prints', message: `the frames ${part[0]}..${part[1]} failed:\n${(err + text).trim().slice(-1200)}` });
      got(text);
    }
  }));
}
/** A fingerprint for each of the frames. */
export async function printRange(project: string, from: number, to: number, jobs?: number): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  await inParts(project, from, to, (text) => { for (const [f, h] of parsePrints(text)) out.set(f, h); }, { jobs });
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

export const formatPrints = (prints: Map<number, string>): string => [...prints].map(([f, h]) => `f${f} ${h}\n`).join('');
export function parsePrints(text: string): Map<number, string> {
  const out = new Map<number, string>();
  for (const m of text.matchAll(/^f(\d+) ([0-9a-f]{16})\r?$/gm)) out.set(Number(m[1]), m[2]!);
  return out;
}
export function writePrints(file: string, prints: Map<number, string>): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, formatPrints(prints));
}
export function readPrints(file: string): Map<number, string> {
  const prints = parsePrints(readFileSync(file, 'utf8'));
  if (!prints.size) throw new CliError({ rule: 'prints', message: `${file} holds no fingerprints`, fix: 'write it with pve dots <from..to> --prints <file>' });
  return prints;
}

/** The runs of frames whose fingerprints differ, and the frames of `now` that `base` does not have. */
export function comparePrints(base: Map<number, string>, now: Map<number, string>): { runs: [number, number][]; differ: number; missing: number } {
  const runs: [number, number][] = [];
  let differ = 0, missing = 0;
  for (const [f, h] of now) {
    const was = base.get(f);
    if (was === undefined) { missing++; continue; }
    if (was === h) continue;
    differ++;
    const last = runs.at(-1);
    if (last && last[1] === f - 1) last[1] = f;
    else runs.push([f, f]);
  }
  return { runs, differ, missing };
}
