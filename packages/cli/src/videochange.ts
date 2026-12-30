// `pve frames <video|folder> --changes` and `--flashes`: numbers of a finished picture. ffmpeg (or the PNG decoder, for a folder of stills)
// gives small pictures, and each one is compared with the one before.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { CliError } from './out';
import { decodePng, type Image } from './png';

/** The small pictures: 1 byte for each pixel. */
const W = 160, H = 90, N = W * H;

export interface Small { label: string; t: number; px: Uint8Array }

/** The luma of a picture in W x H cells (the mean of each cell). */
export function shrink(img: Image): Uint8Array {
  const out = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor((x * img.width) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * img.width) / W)), y0 = Math.floor((y * img.height) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * img.height) / H));
    let sum = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = (j * img.width + i) * 4; sum += 0.2126 * img.data[k]! + 0.7152 * img.data[k + 1]! + 0.0722 * img.data[k + 2]!; }
    out[y * W + x] = Math.round(sum / ((x1 - x0) * (y1 - y0)));
  }
  return out;
}

/** The frames of a video file (ffmpeg) or of the PNG files of a folder (in the order of their names, `fps` a second). */
export async function* smallFrames(src: string, o: { from?: number; to?: number; fps?: number } = {}): AsyncGenerator<Small> {
  if (statSync(src).isDirectory()) {
    const names = readdirSync(src).filter((f) => f.toLowerCase().endsWith('.png') && !f.endsWith('.diff.png')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (!names.length) throw new CliError({ rule: 'frames', message: `no PNG files in ${src}` });
    for (const [i, name] of names.entries()) yield { label: name, t: i / (o.fps ?? 30), px: shrink(decodePng(readFileSync(path.join(src, name)))) };
    return;
  }
  const probe = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'default=nw=1:nk=1', src], { stdout: 'pipe', stderr: 'pipe' });
  const [a, b] = probe.stdout.toString().trim().split('/').map(Number), fps = a! / (b || 1);
  if (probe.exitCode !== 0 || !(fps > 0)) throw new CliError({ rule: 'frames', message: `ffprobe cannot read ${src}: ${probe.stderr.toString().trim()}` });
  const from = o.from ?? 0;
  const ff = Bun.spawn(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-ss', String(from), ...(o.to !== undefined ? ['-t', String(o.to - from)] : []), '-i', src, '-vf', `fps=${fps},scale=${W}:${H}:flags=area:out_range=pc,format=gray`, '-f', 'rawvideo', '-'], { stdout: 'pipe', stderr: 'pipe' });
  const err = new Response(ff.stderr).text();
  let rest = new Uint8Array(N), filled = 0, n = 0;
  for await (const chunk of ff.stdout) {
    for (let i = 0; i < chunk.length;) {
      const k = Math.min(N - filled, chunk.length - i);
      rest.set(chunk.subarray(i, i + k), filled);
      filled += k; i += k;
      if (filled < N) continue;
      const t = from + n++ / fps;
      yield { label: `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`, t, px: rest };
      rest = new Uint8Array(N); filled = 0;
    }
  }
  if ((await ff.exited) !== 0) throw new CliError({ rule: 'frames', message: `ffmpeg failed: ${(await err).trim()}` });
}

/** How much a frame differs from the one before: the mean difference (0..255), and the box of the cells over 24 levels in 1920x1080 px. */
export interface Change { label: string; t: number; mean: number; box: [number, number, number, number] | null }
export function changeOf(was: Small, now: Small): Change {
  let sum = 0, x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < N; i++) {
    const d = Math.abs(now.px[i]! - was.px[i]!);
    sum += d;
    if (d > 24) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const k = 1920 / W;
  return { label: now.label, t: now.t, mean: sum / N, box: x1 < 0 ? null : [x0 * k, y0 * k, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k] };
}

const LIGHT = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/**
 * The large light changes. A cell changes when its relative luminance goes up or down by 0.1 or more from its last turn and the darker of the
 * two is under 0.8 (the general flash of WCAG 2.3.1). A frame where a quarter of the cells change in one way is a large change. Two large
 * changes in opposite ways are a flash.
 */
export class FlashMeter {
  private readonly turn = new Float32Array(N);
  private started = false;
  private last = 0;
  readonly changes: number[] = [];
  add({ t, px }: Small): void {
    let up = 0, down = 0;
    for (let i = 0; i < N; i++) {
      const l = LIGHT[px[i]!]!, was = this.turn[i]!;
      if (!this.started) this.turn[i] = l;
      else if (l - was >= 0.1 && was < 0.8) { up++; this.turn[i] = l; }
      else if (was - l >= 0.1 && l < 0.8) { down++; this.turn[i] = l; }
    }
    this.started = true;
    const way = up >= N / 4 ? 1 : down >= N / 4 ? -1 : 0;
    if (way && way !== this.last) { this.changes.push(t); this.last = way; }
  }
  /** The spans of one second with more than `most` flashes, joined where they touch. */
  spans(most = 3): { from: number; to: number; flashes: number }[] {
    const out: { from: number; to: number; flashes: number }[] = [];
    for (let i = 0, j = 0; i < this.changes.length; i++) {
      while (j < this.changes.length && this.changes[j]! - this.changes[i]! <= 1) j++;
      const flashes = (j - i) >> 1, from = this.changes[i]!, to = this.changes[j - 1]!, last = out.at(-1);
      if (flashes <= most) continue;
      if (last && from <= last.to) { last.to = to; last.flashes = Math.max(last.flashes, flashes); } else out.push({ from, to, flashes });
    }
    return out;
  }
}
