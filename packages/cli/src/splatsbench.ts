// `pve splats`: the same clip as Gaussian splats and as video, on this computer: the load, playback, a jump and the memory, for
// 1, 4 and 8 copies on screen. An experiment beside `pve footage` (footagebench.ts), on the page app/splats.html.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { SplatsKind, SplatsPage, SplatsPlay, Spread } from '../../../app/src/splats-page';
import { ensureServer, ROOT } from './browser';
import { chromeLaunch } from './chrome';
import { cpuTimes, pack } from './footagebench';
import { table } from './out';
import { vram } from './serve';

const ASSETS = path.join(ROOT, 'projects/igaku/video/assets');
const KINDS: readonly SplatsKind[] = ['splats', 'cpu', 'gpu', 'exact'];

const WAY: Record<SplatsKind, string> = { splats: 'splats gpu', cpu: 'splats cpu', gpu: 'video gpu', exact: 'video exact' };

export interface SplatsBenchOptions { copies: readonly number[]; seconds: number; angle: string; headless: boolean; half: boolean }

export interface SplatsBenchRow extends SplatsPlay {
  kind: SplatsKind;
  copies: number;
  loadMs: number;
  /** A frame of a run without pauses: the wait for its decode, its picture, and the copy to the screen. */
  stepMs: { wait: number; picture: number; screen: number };
  gpuMs: Spread | null;
  jumpMs: Spread;
  /** CPU cores that all processes of Chrome used in playback. */
  cores: number;
  /** MB that Chrome and the graphics card use more than with an empty page, in playback. Null: not known on this computer. */
  ramMb: number | null;
  vramMb: number | null;
}

export interface SplatsBench {
  chrome: string;
  platform: string;
  gpu: string;
  size: string;
  /** Threads of the splats on the CPU. */
  threads: number;
  /** Bytes of the splats, of the WebM, and of the pack that the page decodes. */
  bytes: { splats: number; webm: number; pack: number };
  rows: SplatsBenchRow[];
}

/** The memory of these processes in MB, without what they share with others. Null when the system does not say. */
function ram(pids: readonly number[]): number | null {
  if (process.platform === 'win32') {
    const r = Bun.spawnSync(['powershell', '-NoProfile', '-Command', `(Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum`], { stdout: 'pipe', stderr: 'ignore' });
    const n = Number(r.stdout.toString().trim());
    return n > 0 ? n / 2 ** 20 : null;
  }
  if (process.platform !== 'linux') return null;
  let kb = 0;
  for (const p of pids) {
    try { kb += Number(/^RssAnon:\s+(\d+)/m.exec(readFileSync(`/proc/${p}/status`, 'utf8'))?.[1] ?? 0); } catch { /* the process ended */ }
  }
  return kb > 0 ? kb / 1024 : null;
}

/** The clip at half its size, made once. */
function halfClip(webm: string): string {
  const dir = path.join(ROOT, 'out/cache/footage-bench'), file = path.join(dir, `teto-half-${statSync(webm).size}.webm`);
  if (existsSync(file)) return file;
  mkdirSync(dir, { recursive: true });
  // (the decoder of ffmpeg's own VP9 loses the alpha)
  const ff = Bun.spawnSync(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-c:v', 'libvpx-vp9', '-i', webm, '-vf', 'scale=960:540', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '30', '-b:v', '0', file]);
  if (ff.exitCode !== 0) throw new Error(`ffmpeg failed: ${ff.stderr.toString().trim()}`);
  return file;
}

export async function runSplats(o: SplatsBenchOptions, log: (l: string) => void): Promise<SplatsBench> {
  const launch = chromeLaunch(), webm = path.join(ASSETS, 'teto-clip.webm'), splats = path.join(ASSETS, 'teto-splats.bin');
  const p = pack(o.half ? halfClip(webm) : webm, log);
  const names: Record<string, string> = { '/splats': splats, '/index': p.index, '/stream': p.stream };
  const files = Bun.serve({
    port: 0,
    hostname: 'localhost',
    fetch(req) {
      const file = names[new URL(req.url).pathname], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'range' };
      if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
      if (!file) return new Response(null, { status: 404, headers: cors });
      const range = /^bytes=(\d+)-(\d+)$/.exec(req.headers.get('range') ?? '');
      if (!range) return new Response(Bun.file(file), { headers: cors });
      const a = Number(range[1]), b = Number(range[2]);
      return new Response(Bun.file(file).slice(a, b + 1), { status: 206, headers: { ...cors, 'content-range': `bytes ${a}-${b}/${statSync(file).size}` } });
    },
  });
  const at = (name: string) => `http://localhost:${files.port}/${name}`;
  const server = await ensureServer().catch((e: unknown) => { void files.stop(true); throw e; });
  try {
    const rows: SplatsBenchRow[] = [];
    let gpu = '', chrome = '', threads = 0;
    for (const copies of o.copies) {
      for (const kind of KINDS) {
        log(`${copies} on screen: ${WAY[kind]}`);
        // a new browser for each row: memory and compiled shaders of the row before do not count
        const browser = await chromium.launch({
          ...launch,
          headless: o.headless,
          args: [`--use-angle=${o.angle}`, '--ignore-gpu-blocklist', '--window-size=1000,720', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(process.env.PVE_CHROME_FLAGS ?? '').split(/\s+/).filter(Boolean)],
        });
        try {
          chrome = browser.version();
          const page = await (await browser.newContext({ viewport: null })).newPage(), whole = await browser.newBrowserCDPSession();
          const errors: string[] = [];
          page.on('pageerror', (e) => errors.push(e.message));
          page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
          await page.goto(`${server.url}/splats.html${o.half ? '?scale=0.5' : ''}`);
          await page.waitForFunction(() => (window as unknown as { __splats?: SplatsPage }).__splats?.ready, null, { timeout: 60_000 })
            .catch((e: unknown) => { throw new Error(`the test page did not start: ${errors.join(' | ') || String(e)}`); });
          gpu = await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.gpu);
          threads = await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.threads);
          await page.waitForTimeout(500);
          const memory = async () => ({ ram: ram([...(await cpuTimes(whole)).keys()]), vram: vram()?.used ?? null });
          const m0 = await memory();
          const loadMs = await page.evaluate((x) => (window as unknown as { __splats: SplatsPage }).__splats.open(x), { kind, copies, splats: at('splats'), index: at('index'), stream: at('stream') });
          // the first second starts the decoders: it does not count
          await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.play(1));
          const c0 = await cpuTimes(whole), w0 = performance.now();
          const played = await page.evaluate((s) => (window as unknown as { __splats: SplatsPage }).__splats.play(s), o.seconds);
          const wall = (performance.now() - w0) / 1000, c1 = await cpuTimes(whole), m1 = await memory();
          let cpu = 0;
          for (const [id, s] of c1) cpu += s - (c0.get(id) ?? 0);
          const stepMs = await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.steps());
          const gpuMs = await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.cost(40));
          const jumpMs = await page.evaluate(() => (window as unknown as { __splats: SplatsPage }).__splats.jumps(30));
          if (errors.length) throw new Error(`the test page logged an error: ${errors.join(' | ')}`);
          const more = (a: number | null, b: number | null) => (a === null || b === null ? null : b - a);
          rows.push({ kind, copies, loadMs, ...played, stepMs, gpuMs, jumpMs, cores: cpu / wall, ramMb: more(m0.ram, m1.ram), vramMb: more(m0.vram, m1.vram) });
        } finally {
          await browser.close();
        }
      }
    }
    return { chrome, platform: process.platform, gpu, threads, size: o.half ? '960x540' : '1920x1080', bytes: { splats: statSync(splats).size, webm: statSync(webm).size, pack: statSync(p.stream).size }, rows };
  } finally {
    server.stop();
    void files.stop(true);
  }
}

/** The result as text to paste. */
export function formatSplats(r: SplatsBench): string {
  const mb = (b: number) => `${(b / 1e6).toFixed(1)} MB`, two = (s: Spread | null) => (s ? `${s.median.toFixed(1)} / ${s.p95.toFixed(1)}` : '?'), whole = (x: number | null) => (x === null ? '?' : x.toFixed(0));
  const lines = [
    `Chrome ${r.chrome} on ${r.platform}, ${r.gpu}`,
    `clip: Teto, ${r.size} with transparency, 60 frames at 30 fps. Splats ${mb(r.bytes.splats)}, WebM ${mb(r.bytes.webm)}, video pack ${mb(r.bytes.pack)}`,
    '',
    table(r.rows.map((x) => [
      String(x.copies), WAY[x.kind], x.loadMs.toFixed(0), `${x.shown}/${x.expected}`, `${x.late}/${x.ticks}`, two(x.pageMs), `${x.stepMs.wait.toFixed(1)} + ${x.stepMs.picture.toFixed(1)}`, x.stepMs.screen.toFixed(1), two(x.gpuMs), two(x.jumpMs),
      x.cores.toFixed(2), whole(x.ramMb), whole(x.vramMb),
    ]), ['on screen', 'way', 'load ms', 'frames shown', 'late ticks', 'page ms', 'decode + picture ms', 'screen ms', 'GPU ms', 'jump ms', 'CPU cores', 'RAM MB', 'VRAM MB']),
    '',
    `ms: median / 95th percentile, for all copies together. decode + picture: the mean of a run through the clip without pauses (screen: the copy to the screen). splats cpu: drawn by ${r.threads} threads of the CPU, without the graphics card. Memory: more than an empty page. VRAM needs an NVIDIA card.`,
  ];
  if (r.rows.some((x) => x.kind === 'gpu' && x.live < 0.5)) lines.push('video gpu: most frames came from the exact path, so this Chrome gave no decoder of the graphics card (or it was too slow).');
  return lines.join('\n');
}
