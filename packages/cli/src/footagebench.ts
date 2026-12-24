// `pve footage`: which way to play video clips is fast on this computer. It plays the same clips in real time with each way to
// decode (engine footagelive.ts) on the page app/footage.html, which draws with the footage code of the engine. The CPU time is
// that of all processes of Chrome: the software decoder runs outside the page's own thread, so a frame time does not show it.
import { chromium, type CDPSession } from 'playwright-core';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { LiveDecode } from '@pve/engine/footagelive';
import type { IntraIndex } from '@pve/engine/footage';
import type { FootagePage, FootageRun, FootageRunResult } from '../../../app/src/footage-page';
import { ensureServer, ROOT } from './browser';
import { chromeLaunch } from './chrome';
import { INTRA_RECIPE, packFile } from './intra';
import { table } from './out';

export const FOOTAGE_MODES: readonly LiveDecode[] = ['exact', 'direct', 'gpu'];

export interface FootageBenchOptions {
  /** A video file to play. Default: a test picture. */
  clip?: string;
  seconds: number;
  modes: readonly LiveDecode[];
  angle: string;
  headless: boolean;
}

export interface FootageBenchRow extends FootageRunResult {
  test: string;
  mode: LiveDecode;
  /** CPU cores that all processes of Chrome used, on average (1: one core all the time), and the page's main thread alone. */
  cores: number;
  main: number;
  /** The video decoders that Chrome named during the run. */
  decoders: string[];
}

export interface FootageBench {
  chrome: string;
  gpu: string;
  platform: string;
  clip: { name: string; width: number; height: number; fps: number; seconds: number; mbits: number };
  rows: FootageBenchRow[];
  /** Colour difference from the exact path, in levels of 255. Null: the way did not run here. */
  colour: { mode: LiveDecode; diff: { mean: number; p99: number; max: number; frames: number } | null }[];
}

const TESTS: { name: string; clips: number; cuts: boolean }[] = [
  { name: '1 clip', clips: 1, cuts: false },
  { name: '4 clips', clips: 4, cuts: false },
  { name: '4 clips, cuts', clips: 4, cuts: true },
];

/** The pack of the clip, made once, in out/cache/footage-bench/. */
export function pack(clip: string | undefined, log: (l: string) => void): { name: string; index: string; stream: string } {
  const dir = path.join(ROOT, 'out/cache/footage-bench');
  mkdirSync(dir, { recursive: true });
  const st = clip ? statSync(clip) : null;
  const key = createHash('sha256').update(`${INTRA_RECIPE} ${clip ?? 'test-2'} ${st?.size} ${st?.mtimeMs}`).digest('hex').slice(0, 16);
  const stream = path.join(dir, `${key}.h264`), index = path.join(dir, `${key}.json`);
  if (!existsSync(stream) || !existsSync(index)) {
    let src = clip;
    if (!src) {
      log('making the test clip (once)');
      src = path.join(dir, `${key}.mp4`);
      const tmp = `${src}.${process.pid}.mp4`;
      // moving shapes and film grain: about as heavy as real footage
      const ff = Bun.spawnSync(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=10,noise=alls=4:allf=t', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', tmp]);
      if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString().trim()}`);
      renameSync(tmp, src);
    }
    log('packing the clip (once)');
    writeFileSync(index, JSON.stringify(packFile(src, stream)));
  }
  return { name: clip ? path.basename(clip) : 'test picture', index, stream };
}

/** CPU seconds of all processes of the browser so far, by process id (a process can end between two calls). */
export async function cpuTimes(cdp: CDPSession): Promise<Map<number, number>> {
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  return new Map(processInfo.map((p) => [p.id, p.cpuTime]));
}

export async function runFootage(o: FootageBenchOptions, log: (l: string) => void): Promise<FootageBench> {
  const launch = chromeLaunch(); // a bad PVE_CHROME fails here, before the encode
  const p = pack(o.clip, log);
  const ix = JSON.parse(readFileSync(p.index, 'utf8')) as IntraIndex; // (packFile wrote it)
  const files = Bun.serve({
    port: 0,
    hostname: 'localhost',
    fetch: (req) => {
      const file = new URL(req.url).pathname === '/index' ? p.index : p.stream;
      return new Response(Bun.file(file), { headers: { 'access-control-allow-origin': '*' } });
    },
  });
  const urls: FootageRun['pack'] = { index: `http://localhost:${files.port}/index`, stream: `http://localhost:${files.port}/stream` };
  const server = await ensureServer().catch((e: unknown) => { void files.stop(true); throw e; });
  try {
    const browser = await chromium.launch({
      ...launch,
      headless: o.headless,
      args: [`--use-angle=${o.angle}`, '--ignore-gpu-blocklist', '--window-size=1000,720', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(process.env.PVE_CHROME_FLAGS ?? '').split(/\s+/).filter(Boolean)],
    });
    try {
      const page = await (await browser.newContext({ viewport: null })).newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const whole = await browser.newBrowserCDPSession(), cdp = await page.context().newCDPSession(page);
      await cdp.send('Performance.enable');
      let decoders = new Set<string>();
      cdp.on('Media.playerPropertiesChanged', (e) => { for (const q of e.properties) if (q.name === 'kVideoDecoderName') decoders.add(q.value.replaceAll('"', '')); });
      await cdp.send('Media.enable').catch(() => {}); // (only the name of the decoder comes from it)
      await page.goto(`${server.url}/footage.html`);
      await page.waitForFunction(() => (window as unknown as { __footage?: FootagePage }).__footage?.ready, null, { timeout: 60_000 })
        .catch((e: unknown) => { throw new Error(`the test page did not start: ${errors.join(' | ') || String(e)}`); });
      const busy = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')?.value ?? 0;
      const rows: FootageBenchRow[] = [];
      for (const t of TESTS) {
        for (const mode of o.modes) {
          log(`${t.name}: ${mode}`);
          decoders = new Set();
          const run: FootageRun = { pack: urls, mode, clips: t.clips, cuts: t.cuts, seconds: o.seconds };
          const c0 = await cpuTimes(whole), b0 = await busy(), w0 = performance.now();
          const r = await page.evaluate((x) => (window as unknown as { __footage: FootagePage }).__footage.run(x), run);
          const wall = (performance.now() - w0) / 1000, b1 = await busy(), c1 = await cpuTimes(whole);
          let cpu = 0;
          for (const [id, s] of c1) cpu += s - (c0.get(id) ?? 0);
          rows.push({ test: t.name, mode, ...r, cores: cpu / wall, main: (b1 - b0) / wall, decoders: [...decoders] });
        }
      }
      const colour: FootageBench['colour'] = [];
      for (const mode of o.modes) {
        if (mode === 'exact') continue;
        colour.push({ mode, diff: await page.evaluate(([x, m]) => (window as unknown as { __footage: FootagePage }).__footage.compare(x, m), [urls, mode] as const) });
      }
      const fps = ix.fps[0] / ix.fps[1], seconds = ix.frames.length / fps, last = ix.frames.at(-1)!;
      return {
        chrome: browser.version(), platform: process.platform, gpu: await page.evaluate(() => (window as unknown as { __footage: FootagePage }).__footage.gpu),
        clip: { name: p.name, width: ix.width, height: ix.height, fps, seconds, mbits: ((last[0] + last[1]) * 8) / seconds / 1e6 },
        rows, colour,
      };
    } finally {
      await browser.close();
    }
  } finally {
    server.stop();
    void files.stop(true);
  }
}

/** The result as text to paste. */
export function formatFootage(r: FootageBench): string {
  const pct = (x: number) => `${Math.round(100 * x)} %`;
  const lines = [
    `Chrome ${r.chrome} on ${r.platform}, ${r.gpu}`,
    `clip: ${r.clip.name}, ${r.clip.width}x${r.clip.height}, ${r.clip.fps.toFixed(2)} fps, ${r.clip.mbits.toFixed(0)} Mbit/s`,
    '',
    table(r.rows.map((x) => [
      x.test, x.mode, `${x.shown}/${x.expected}`, `${x.late}/${x.ticks}`, `${x.drawMs.median.toFixed(1)} / ${x.drawMs.p95.toFixed(1)} / ${x.drawMs.max.toFixed(1)}`,
      pct(x.main), x.cores.toFixed(2), x.mode === 'exact' ? '-' : pct(x.fast), x.decoders.join(', ') || '?',
    ]), ['test', 'mode', 'frames shown', 'late ticks', 'draw ms med/p95/max', 'page thread', 'CPU cores', 'on the live path', 'decoder']),
    '',
    ...r.colour.map(({ mode, diff }) => (diff ? `colour, ${mode} against exact: mean ${diff.mean.toFixed(2)}, 99 % of the values within ${diff.p99}, max ${diff.max}, of 255 levels (${diff.frames} frames)` : `colour, ${mode}: this way did not run here`)),
  ];
  if (r.rows.some((x) => x.mode === 'gpu' && x.fast < 0.5)) lines.push('', 'gpu: most frames came from the exact path, so this Chrome gave no decoder of the graphics card (or it was too slow).');
  return lines.join('\n');
}
