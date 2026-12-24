// The page of `pve splats` (splats.html): the same clip as Gaussian splats (projects/igaku/video/scenes/_splat.ts) and as video
// (the footage code of the engine), and what each one costs. The command (packages/cli/src/splatsbench.ts) opens a new page for
// each row and calls open, play, steps, cost and jumps in this order. An experiment: it imports the code of a project.
import * as THREE from 'three';
import { FootageLayer, openFootage } from '@pve/engine/footage';
import { setLiveDecode } from '@pve/engine/footagelive';
import { FSPass, PH, PW, SCALE } from '@pve/engine/gl';
import { SplatClip } from '../../projects/igaku/video/scenes/_splat';
import { SplatPaint, THREADS } from '../../projects/igaku/video/splat-cpu/paint';

/** `splats` on the GPU, `cpu`: splats drawn on the CPU, or video: `gpu` as the studio and the player play it, `exact` as an export decodes it. */
export type SplatsKind = 'splats' | 'cpu' | 'gpu' | 'exact';
export interface SplatsOpen { kind: SplatsKind; copies: number; splats: string; index: string; stream: string }
export interface Spread { median: number; p95: number }
export interface SplatsPlay { shown: number; expected: number; late: number; ticks: number; pageMs: Spread; live: number }

/** A copy of the clip. `prepare` is null when the frame at `t` can be drawn now. */
interface Copy {
  prepare(t: number, live: boolean): Promise<void> | null;
  texture(t: number): THREE.Texture;
  frame(t: number): number;
  ready(t: number): boolean;
  live(): boolean;
  /** The picture of the last draw. */
  shown?: THREE.Texture;
}

const canvas = document.getElementById('c') as HTMLCanvasElement, now = document.getElementById('now')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(PW, PH, false);
renderer.autoClear = false;
const gl = renderer.getContext() as WebGL2RenderingContext;
const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
const tile = new FSPass('uniform sampler2D src; void main() { vec4 c = texture(src, vUv); fragColor = vec4(toSRGB(c.rgb + C_BONE * (1.0 - c.a)), 1.0); }', { src: { value: null } });

/** The CPU painter gives sRGB bytes with premultiplied alpha, row 0 on top. */
const bytes = new FSPass('uniform sampler2D src; void main() { vec4 c = texture(src, vec2(vUv.x, 1.0 - vUv.y)); fragColor = vec4(c.rgb + toSRGB(C_BONE) * (1.0 - c.a), 1.0); }', { src: { value: null } });

const raf = () => new Promise<number>((r) => requestAnimationFrame(r));
const spread = (xs: number[]): Spread => {
  const s = [...xs].sort((a, b) => a - b), at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
  return { median: at(0.5), p95: at(0.95) };
};
/** Waits until the GPU has run all that it got: a 1 px read blocks. */
const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

let painted = false;
let copies: Copy[] = [], length = 1, fps = 30;

async function make(o: SplatsOpen, k: number): Promise<Copy> {
  // (each copy is a file of its own for the page, as different clips would be)
  if (o.kind === 'splats') {
    const c = await SplatClip.load(`${o.splats}?copy=${k}`), n = c.head.frames;
    length = n / c.head.fps;
    fps = c.head.fps;
    const frame = (t: number) => Math.floor((t + k * 0.37) * c.head.fps + 1e-6) % n;
    // whole frames, so that both ways show the same pictures
    return { prepare: () => null, texture: (t) => c.render(renderer, { from: (frame(t) + 1e-4) / c.head.fps }), frame, ready: () => false, live: () => true };
  }
  if (o.kind === 'cpu') {
    const c = await SplatPaint.load(`${o.splats}?copy=${k}`, SCALE), n = c.head.frames;
    length = n / c.head.fps;
    fps = c.head.fps;
    const frame = (t: number) => Math.floor((t + k * 0.37) * c.head.fps + 1e-6) % n;
    return { prepare: (t, live) => c.prepare(frame(t), live ? (frame(t) + 1) % n : undefined), texture: (t) => c.texture(frame(t)), frame, ready: (t) => c.has(frame(t)), live: () => true };
  }
  const f = await openFootage({ index: `${o.index}?copy=${k}`, stream: `${o.stream}?copy=${k}` }, `copy ${k + 1}`);
  const [num, den] = f.index.fps;
  length = (f.count * den) / num;
  fps = num / den;
  const l = new FootageLayer(renderer, f, { offset: -k * 0.37, repeat: 'loop' });
  return { prepare: (t, live) => l.prepare(t, t, live), texture: (t) => l.texture(t), frame: (t) => l.frame(t), ready: (t) => f.has(l.frame(t)), live: () => l.live };
}

/** Draws the copies as tiles. `again`: only the tiles, with the pictures of the last draw. */
function draw(t: number, again = false) {
  const cols = Math.ceil(Math.sqrt(copies.length)), w = PW / cols, h = PH / cols;
  const pass = painted ? bytes : tile;
  copies.forEach((c, k) => {
    if (!again) c.shown = c.texture(t);
    pass.u.src!.value = c.shown!;
    renderer.setRenderTarget(null);
    renderer.setViewport((k % cols) * w, PH - (Math.floor(k / cols) + 1) * h, w, h);
    renderer.render(pass.scene, pass.cam);
  });
}

const prepare = async (t: number, live: boolean) => { await Promise.all(copies.map((c) => c.prepare(t, live))); };

/** Loads the copies and draws the first picture. Gives the milliseconds, the shader compile of a new page included. */
async function open(o: SplatsOpen): Promise<number> {
  now.textContent = `${o.kind}: ${o.copies} ${o.copies > 1 ? 'copies' : 'copy'}`;
  painted = o.kind === 'cpu';
  if (o.kind === 'gpu' || o.kind === 'exact') setLiveDecode(o.kind);
  const t0 = performance.now();
  copies = await Promise.all(Array.from({ length: o.copies }, (_, k) => make(o, k)));
  await prepare(0, false);
  draw(0);
  sync();
  return performance.now() - t0;
}

/** Plays in real time, as Engine.liveTime does: a frame that is not ready shows a little late. */
async function play(seconds: number): Promise<SplatsPlay> {
  const page: number[] = [], intervals: number[] = [], seen = copies.map(() => -1);
  let shown = 0, live = 0, waiting = false, from = NaN, failure: unknown = null;
  const start = await raf();
  for (let last = start; ;) {
    const at = await raf(), wall = (at - start) / 1000;
    intervals.push(at - last);
    last = at;
    if (wall >= seconds) break;
    if (failure) throw failure;
    if (waiting) continue;
    const t0 = performance.now(), before = from;
    from = NaN;
    let t = wall;
    const waits = copies.map((c) => c.prepare(t, true)).filter((w) => w !== null);
    if (waits.length) {
      waiting = true;
      void Promise.all(waits).catch((e: unknown) => { failure = e; }).finally(() => { waiting = false; from = wall; });
      if (!(before < t)) continue;
      t = before;
    }
    draw(t);
    page.push(performance.now() - t0);
    copies.forEach((c, k) => {
      const i = c.frame(t);
      if (i !== seen[k]) { shown++; seen[k] = i; }
      if (c.live()) live++;
    });
  }
  const mid = spread(intervals).median;
  return { shown, expected: Math.round(seconds * fps) * copies.length, late: intervals.filter((i) => i > 1.5 * mid).length, ticks: intervals.length, pageMs: spread(page), live: page.length ? live / (page.length * copies.length) : 0 };
}

/**
 * A run through the clip as fast as it goes, one frame after the other: the mean milliseconds of a frame that go into the wait
 * for its decode, into its picture (video: the upload and the colours, splats: all of them), and into the copy to the screen.
 * It works without a timer of the GPU.
 */
async function steps(): Promise<{ wait: number; picture: number; screen: number }> {
  const n = Math.round(length * fps);
  let wait = 0, drawn = 0;
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    await prepare((i + 0.5) / fps, true);
    const t1 = performance.now();
    draw((i + 0.5) / fps);
    sync();
    wait += t1 - t0;
    drawn += performance.now() - t1;
  }
  const t2 = performance.now();
  for (let i = 0; i < n; i++) { draw(0, true); sync(); }
  const screen = (performance.now() - t2) / n;
  return { wait: wait / n, picture: Math.max(0, drawn / n - screen), screen };
}

/** The GPU time of the draw calls of a frame, for `frames` frames that follow each other. Null: this browser has no timer of the GPU. */
async function cost(frames: number): Promise<Spread | null> {
  if (!ext) return null;
  const out: number[] = [];
  for (let i = 0; i < frames; i++) {
    const t = i / fps, q = gl.createQuery()!;
    await prepare(t, true);
    gl.getParameter(ext.GPU_DISJOINT_EXT); // (reading the flag clears it)
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    draw(t);
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    const end = performance.now() + 2000;
    do await raf(); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && performance.now() < end);
    if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT)) out.push((gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6);
    gl.deleteQuery(q);
  }
  return out.length ? spread(out) : null;
}

/** Milliseconds from a jump of the paused playhead until its picture is drawn, for places that are not decoded yet. */
async function jumps(count: number): Promise<Spread> {
  const out: number[] = [];
  let r = 0.5;
  for (let i = 0; i < count; i++) {
    let t = 0;
    for (let k = 0; k < 50; k++) {
      r = (r + 0.6180339887) % 1;
      t = r * length;
      if (!copies.some((c) => c.ready(t))) break;
    }
    await raf();
    const t0 = performance.now();
    await prepare(t, false);
    draw(t);
    sync();
    out.push(performance.now() - t0);
  }
  return spread(out);
}

const info = gl.getExtension('WEBGL_debug_renderer_info');
const api = { ready: true, threads: THREADS, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), open, play, steps, cost, jumps };
export type SplatsPage = typeof api;
(window as unknown as { __splats: SplatsPage }).__splats = api;
