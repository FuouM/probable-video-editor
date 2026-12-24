// The page of `pve footage` (footage.html): plays intra packs in real time with the footage code of the engine, once for each
// way to decode, and measures it. The command (packages/cli/src/footagebench.ts) opens the page, gives it the packs and reads
// the CPU time of Chrome around each run.
import * as THREE from 'three';
import { Footage, FootageLayer, type IntraIndex } from '@pve/engine/footage';
import { setLiveDecode, type LiveDecode } from '@pve/engine/footagelive';
import { FSPass, makeRT } from '@pve/engine/gl';

export interface FootageRun {
  /** Index and stream of each pack to load. */
  pack: { index: string; stream: string };
  mode: LiveDecode;
  /** Clips that play at the same time, each a file of its own. */
  clips: number;
  seconds: number;
  /** A jump to another part of the file each half second. */
  cuts: boolean;
}

export interface FootageRunResult {
  /** Clip frames that showed, of the frames that should. */
  shown: number;
  expected: number;
  /** Time from the start of playback until the first frame shows, ms. */
  firstMs: number;
  /** Page time of a drawn frame (the footage steps and their draw calls), ms. */
  drawMs: { median: number; p95: number; max: number };
  /** Intervals between animation frames, ms, and those over 1.5 refreshes. */
  interval: { median: number; p95: number; max: number };
  late: number;
  ticks: number;
  /** Ticks that drew frames from the GPU path. */
  fast: number;
}

const canvas = document.getElementById('c') as HTMLCanvasElement, now = document.getElementById('now')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1920, 1080, false);
renderer.autoClear = false;
const tile = new FSPass('uniform sampler2D src; void main() { fragColor = vec4(toSRGB(texture(src, vUv).rgb), 1.0); }', { src: { value: null } });

const raf = () => new Promise<number>((r) => requestAnimationFrame(r));
const packs = new Map<string, Promise<{ index: IntraIndex; bytes: Uint8Array }>>();

/** A pack in memory: the run measures the decode, not the disk. */
function load(p: FootageRun['pack']) {
  let l = packs.get(p.stream);
  if (!l) {
    packs.set(p.stream, (l = (async () => {
      const [i, s] = await Promise.all([fetch(p.index), fetch(p.stream)]);
      if (!i.ok || !s.ok) throw new Error(`HTTP ${i.status} and ${s.status} for ${p.index}`);
      return { index: await i.json() as IntraIndex, bytes: new Uint8Array(await s.arrayBuffer()) };
    })()));
  }
  return l;
}

const open = async (p: FootageRun['pack'], name: string) => {
  const { index, bytes } = await load(p);
  return new Footage(index, async (o, n) => bytes.subarray(o, o + n), name);
};

function stat(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b), at = (q: number) => +(s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0).toFixed(2);
  return { median: at(0.5), p95: at(0.95), max: at(1) };
}

async function run(o: FootageRun): Promise<FootageRunResult> {
  now.textContent = `${o.mode}: ${o.clips} clip${o.clips > 1 ? 's' : ''}${o.cuts ? ', with cuts' : ''}`;
  setLiveDecode(o.mode);
  const files = await Promise.all(Array.from({ length: o.clips }, (_, k) => open(o.pack, `clip ${k + 1}`)));
  const layers = files.map((f, k) => {
    const [num, den] = f.index.fps, length = (f.count * den) / num;
    // each clip starts at another place, and a cut goes to a place that is not near
    const remap = (t: number) => ((o.cuts ? Math.floor(t * 2) * length * 0.382 : 0) + t + k * 0.7) % length;
    return new FootageLayer(renderer, f, { offset: 0, remap, repeat: 'loop' });
  });
  const cols = Math.ceil(Math.sqrt(o.clips));
  const draws: number[] = [], intervals: number[] = [];
  // `late`: the time that the page waited for. As Engine.liveTime, it then shows, a little late
  let shown = 0, fast = 0, firstMs = -1, waiting = false, late = NaN, last = await raf();
  // the first frame is ready before the song starts, as the player does at load
  await Promise.all(layers.map((l) => l.prepare(0, 0)));
  const seen = layers.map(() => -1), start = last = await raf();
  let failure: unknown = null;
  for (;;) {
    const at = await raf(), wall = (at - start) / 1000;
    intervals.push(at - last);
    last = at;
    if (wall >= o.seconds) break;
    if (waiting) continue;
    if (failure) throw failure;
    const t0 = performance.now();
    const from = late;
    late = NaN;
    let t = wall;
    const waits = layers.map((l) => l.prepare(t, t, true)).filter((w) => w !== null);
    if (waits.length) {
      waiting = true;
      void Promise.all(waits).catch((e: unknown) => { failure = e; }).finally(() => { waiting = false; late = wall; });
      if (!(from < t)) continue;
      t = from;
    }
    renderer.setRenderTarget(null);
    layers.forEach((l, k) => {
      tile.mat.uniforms.src!.value = l.texture(t);
      renderer.setViewport((k % cols) * (1920 / cols), Math.floor(k / cols) * (1080 / cols), 1920 / cols, 1080 / cols);
      renderer.render(tile.scene, tile.cam);
      const i = l.frame(t);
      if (i !== seen[k]) { shown++; seen[k] = i; }
      if (l.live) fast++;
    });
    draws.push(performance.now() - t0);
    if (firstMs < 0) firstMs = at - start;
  }
  const expected = layers.reduce((n, l) => {
    let c = 0;
    for (let k = 0, b = -1; k < o.seconds * 240; k++) { const i = l.frame(k / 240); if (i !== b) c++; b = i; }
    return n + c;
  }, 0);
  for (const l of layers) l.dispose();
  for (const f of files) f.close();
  const mid = stat(intervals).median;
  return { shown, expected, firstMs, drawMs: stat(draws), interval: stat(intervals), late: intervals.filter((i) => i > 1.5 * mid).length, ticks: intervals.length, fast: draws.length ? fast / (draws.length * o.clips) : 0 };
}

/** The difference between the exact path and `mode`, in levels of 0 to 255 of the picture on the screen, over some frames. */
async function compare(pack: FootageRun['pack'], mode: LiveDecode): Promise<{ mean: number; p99: number; max: number; frames: number } | null> {
  setLiveDecode(mode);
  const f = await open(pack, 'compare'), layer = new FootageLayer(renderer, f, { offset: 0 });
  const w = f.width, h = f.height, rt = makeRT(w, h, { type: THREE.UnsignedByteType, depthBuffer: false, pxScale: 1 });
  const read = (t: number) => {
    tile.mat.uniforms.src!.value = layer.texture(t);
    tile.render(renderer, rt);
    const b = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, b);
    return b;
  };
  const [num, den] = f.index.fps;
  const hist = new Array<number>(256).fill(0);
  let frames = 0;
  for (let k = 0; k < 300 && frames < 4; k++) {
    // steps of one clip frame: playback, so that the live path gets ahead
    const t = ((k + 0.5) * den) / num;
    await layer.prepare(t, t, true);
    if (layer.live && k % 5 === 0) {
      const a = read(t);
      await layer.prepare(t, t);
      const b = read(t);
      for (let i = 0; i < a.length; i++) {
        if (i % 4 === 3) continue;
        hist[Math.abs(a[i]! - b[i]!)]!++;
      }
      frames++;
    }
    await raf();
  }
  layer.dispose();
  rt.dispose();
  f.close();
  if (!frames) return null;
  const n = hist.reduce((x, y) => x + y, 0), mean = hist.reduce((x, y, d) => x + y * d, 0) / n;
  let p99 = 0;
  for (let c = hist[0]!; c < 0.99 * n; c += hist[p99]!) p99++;
  return { mean, p99, max: hist.findLastIndex((x) => x > 0), frames };
}

const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
const api = { ready: true, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), run, compare };
export type FootagePage = typeof api;
(window as unknown as { __footage: FootagePage }).__footage = api;
