// A thread of the CPU painter (paint.ts): it holds the splats of the clips and draws every `of`-th band of a frame with splat.c.
import { FLOATS } from './unpack';

export type ToWorker =
  | { type: 'start'; module: WebAssembly.Module; me: number; of: number }
  | { type: 'clip'; clip: number; n: number; w: number; h: number; floats: Float32Array }
  | { type: 'draw'; job: number; clip: number; frame: number; scale: number };
/** The bands of a frame: for each one its first row, its rows, its first column and its columns, and the pixels of all, one after the other. */
export interface FromWorker { job: number; bands: Int32Array; pixels: Uint32Array }

interface SplatC {
  memory: WebAssembly.Memory;
  splats: WebAssembly.Global; pixels: WebAssembly.Global; scratch: WebAssembly.Global;
  prepare(n: number, w: number, h: number, scale: number, cut: number): number;
  band(k: number, acc: number): void;
  columns(k: number): number;
}

const BAND = 16, CUT = 5.5;
const clips = new Map<number, Extract<ToWorker, { type: 'clip' }>>();
let c: SplatC | null = null, me = 0, of = 1;
const waiting: ToWorker[] = [];

function draw(m: Extract<ToWorker, { type: 'draw' }>, c: SplatC) {
  const { n, w, h, floats } = clips.get(m.clip)!, W = Math.round(w * m.scale), H = Math.round(h * m.scale), size = n * FLOATS;
  new Float32Array(c.memory.buffer, c.splats.value as number, size).set(floats.subarray(m.frame * size, (m.frame + 1) * size));
  const count = c.prepare(n, W, H, m.scale, CUT);
  if (count < 0) throw new Error('splat.c: the splats of this frame are too large for its lists');
  const bands: number[] = [];
  let total = 0;
  for (let k = me; k < count; k += of) {
    c.band(k, c.scratch.value as number);
    const [a, b] = new Int32Array(c.memory.buffer, c.columns(k), 2) as unknown as [number, number], rows = Math.min(BAND, H - k * BAND);
    if (b <= a) continue;
    bands.push(k * BAND, rows, a, b - a);
    total += rows * (b - a);
  }
  const all = new Uint32Array(c.memory.buffer, c.pixels.value as number, W * H), pixels = new Uint32Array(total);
  for (let i = 0, o = 0; i < bands.length; i += 4) {
    const [top, rows, a, cols] = bands.slice(i, i + 4) as [number, number, number, number];
    for (let y = top; y < top + rows; y++, o += cols) pixels.set(all.subarray(y * W + a, y * W + a + cols), o);
  }
  const out: FromWorker = { job: m.job, bands: Int32Array.from(bands), pixels };
  postMessage(out, { transfer: [out.bands.buffer, pixels.buffer] });
}

function take(m: ToWorker) {
  if (m.type === 'clip') clips.set(m.clip, m);
  else if (m.type === 'draw') draw(m, c!);
}

addEventListener('message', (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === 'start') {
    ({ me, of } = m);
    void WebAssembly.instantiate(m.module, {}).then((i) => {
      c = i.exports as unknown as SplatC;
      waiting.splice(0).forEach(take);
    });
  } else if (c) take(m);
  else waiting.push(m);
});
