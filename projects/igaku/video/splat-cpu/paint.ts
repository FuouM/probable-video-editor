// Experiment: a splat clip drawn on the CPU (splat.c as WebAssembly, on some threads), for a computer without a good graphics card. The
// page gets a texture as from footage: `prepare` awaits a frame, `texture` uploads it. It draws the plain clip, without the melt.
import * as THREE from 'three';
import { splatFloats, unpackSplats, type SplatHead } from './unpack';
import type { FromWorker, ToWorker } from './worker';

/** Half of the logical cores, 1 to 8: the page and the browser need the others. */
export const THREADS = Math.min(8, Math.max(1, navigator.hardwareConcurrency >> 1));

interface Job { left: number; parts: FromWorker[]; done: (p: FromWorker[]) => void }
const jobs = new Map<number, Job>();
let nextJob = 0, nextClip = 0;
let pool: Promise<Worker[]> | null = null;

/** The threads of the page, shared by its clips. */
const threads = () => (pool ??= (async () => {
  const module = await WebAssembly.compileStreaming(fetch(new URL('./splat.wasm', import.meta.url)));
  return Array.from({ length: THREADS }, (_, me) => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const j = jobs.get(e.data.job)!;
      j.parts.push(e.data);
      if (--j.left) return;
      jobs.delete(e.data.job);
      j.done(j.parts);
    };
    w.onerror = (e) => console.error(`splat worker: ${e.message}`);
    w.postMessage({ type: 'start', module, me, of: THREADS } satisfies ToWorker);
    return w;
  });
})());

/** Frames that stay drawn: a live loop can show the frame of its last wait (and each wait draws the next one ahead). */
const KEEP = 6;

export class SplatPaint {
  /** The picture: sRGB bytes with premultiplied alpha, row 0 at the top. */
  readonly tex: THREE.DataTexture;
  private readonly frames = new Map<number, Promise<FromWorker[]> | FromWorker[]>();
  private readonly buf: Uint32Array;
  private last: FromWorker[] = [];
  private shown = -1;

  private constructor(readonly head: SplatHead, private readonly workers: Worker[], private readonly id: number, private readonly scale: number) {
    const w = Math.round(head.w * scale), h = Math.round(head.h * scale), bytes = new Uint8Array(w * h * 4);
    this.buf = new Uint32Array(bytes.buffer);
    this.tex = new THREE.DataTexture(bytes, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
  }

  static async load(url: string, scale = 1): Promise<SplatPaint> {
    const [s, workers] = await Promise.all([unpackSplats(url), threads()]), clip = nextClip++, floats = splatFloats(s), { n, w, h } = s.head;
    for (const t of workers) t.postMessage({ type: 'clip', clip, n, w, h, floats } satisfies ToWorker);
    return new SplatPaint(s.head, workers, clip, scale);
  }

  private start(frame: number): Promise<FromWorker[]> | FromWorker[] {
    let f = this.frames.get(frame);
    if (!f) {
      const job = nextJob++;
      const p = new Promise<FromWorker[]>((done) => jobs.set(job, { left: this.workers.length, parts: [], done }));
      for (const t of this.workers) t.postMessage({ type: 'draw', job, clip: this.id, frame, scale: this.scale } satisfies ToWorker);
      this.frames.set(frame, (f = p));
      void p.then((parts) => { if (this.frames.has(frame)) this.frames.set(frame, parts); });
      for (const k of this.frames.keys()) if (this.frames.size > KEEP && k !== frame) this.frames.delete(k);
    }
    return f;
  }

  has(frame: number) { return Array.isArray(this.frames.get(frame)); }

  /** Null when `frame` is drawn. `next`: a frame to draw ahead. */
  prepare(frame: number, next?: number): Promise<void> | null {
    const f = this.start(frame);
    if (next !== undefined) this.start(next);
    return Array.isArray(f) ? null : f.then(() => {});
  }

  texture(frame: number): THREE.Texture {
    if (frame === this.shown) return this.tex;
    const parts = this.frames.get(frame), w = this.tex.image.width;
    if (!Array.isArray(parts)) throw new Error(`splats: frame ${frame} is not drawn: await prepare first`);
    const each = (list: FromWorker[], row: (at: number, cols: number, p: FromWorker, o: number) => void) => {
      for (const p of list) for (let i = 0, o = 0; i < p.bands.length; i += 4) {
        const [top, rows, a, cols] = p.bands.subarray(i, i + 4) as unknown as [number, number, number, number];
        for (let y = top; y < top + rows; y++, o += cols) row(y * w + a, cols, p, o);
      }
    };
    each(this.last, (at, cols) => this.buf.fill(0, at, at + cols));
    each(parts, (at, cols, p, o) => this.buf.set(p.pixels.subarray(o, o + cols), at));
    this.last = parts;
    this.shown = frame;
    this.tex.needsUpdate = true;
    return this.tex;
  }
}
