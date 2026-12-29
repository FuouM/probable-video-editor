// Light on a page of dots (`dotpage`). A dot cannot be half bright on a coarse grid, so light is a pattern of dots or a step of colour.
//   haze, glow   one flat colour in a pattern: fog, sparks, a halo from far.
//   veil, shine  the same in LIGHT steps, with dots only between one step and the next one: soft light from near.
//   shade        all colours of a box move toward one colour: a lamp that goes off, a wall in blue light.
//   DotLights    all the lights of a page, collected first and put on it at once, also on the GPU.
import { DotPage, abgr, bayer, toward } from './dotpage';
import { hypot } from './util';

/** Colour `c` over a box, as thick as `k(x, y)` says (0..1), in the 4 x 4 pattern. */
export function haze(p: DotPage, x: number, y: number, w: number, h: number, c: string, k: (x: number, y: number) => number): void {
  const v = abgr(c), { dots } = p;
  p.bands(x, y, w, h, (o, a, b, j) => {
    for (let i = a; i < b; i++) if (k(i, j) > bayer(i, j)) dots[o + i] = v;
  });
}

/** A round pattern of dots in one colour, thinner to its edge. `flat` is its height for a width of 1. */
export function glow(p: DotPage, x: number, y: number, r: number, c: string, k = 0.7, flat = 1): void {
  const v = abgr(c), { dots } = p;
  p.bands(x - r, y - r * flat, r * 2, Math.ceil(r * 2 * flat), (o, a, b, j) => {
    const e = (j - y) / flat;
    for (let i = a; i < b; i++) if (k * (1 - hypot(i - x, e) / r) > bayer(i, j)) dots[o + i] = v;
  });
}

/** Moves all colours of a box toward `to` by `k` (0..1). `where` limits it. */
export function shade(p: DotPage, x: number, y: number, w: number, h: number, to: string, k: number, where?: (x: number, y: number) => boolean): void {
  const ink = abgr(to), memo = new Map<number, number>(), { dots } = p;
  // (dots of one colour lie next to each other)
  let last = -1, now = 0;
  p.bands(x, y, w, h, (o, a, b, j) => {
    for (let i = a; i < b; i++) {
      if (where && !where(i, j)) continue;
      const v = dots[o + i]!;
      if (v !== last) {
        last = v;
        const c = memo.get(v);
        if (c === undefined) memo.set(v, (now = toward(v, ink, k)));
        else now = c;
      }
      dots[o + i] = now;
    }
  });
}

/** Light has this many steps from nothing to full. The dots only go from one step to the next one, so they are soft. */
export const LIGHT = 10;

/** The dot `v` with the light `c` on it, as strong as `k` (0..1), at the place (x, y). Light makes a colour brighter, and never flat. */
export function lighted(v: number, c: number, k: number, x: number, y: number): number {
  const n = Math.floor(k * LIGHT + bayer(x, y));
  return n <= 0 ? v : litBy(v, c, n);
}
/** The dot `v` with `n` steps of the light `c`. */
function litBy(v: number, c: number, n: number): number {
  const k = n / LIGHT, r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
  // (`+ 0.5 | 0` is `Math.round` for all colours and steps, and many times as fast)
  return (0xff000000 | ((b + ((c >> 16) & 255) * k * (1 - b / 255) + 0.5) | 0) << 16 | ((g + ((c >> 8) & 255) * k * (1 - g / 255) + 0.5) | 0) << 8 | ((r + (c & 255) * k * (1 - r / 255) + 0.5) | 0)) >>> 0;
}

/** How strong a light is at the part `d` (0 to 1) of its radius. */
export const fades = (d: number): number => (d >= 1 ? 0 : (1 - d) ** 1.4);

/** A light that gets weaker as `(1 - d) ** power` from its middle (`d` is 0) to its edge (1), for a loop over dots. A power is slow. But a dot only asks which step of the light it
 *  has, and nearly always the two values of a table next to `d` give the same step. Only where they do not, the power is worked out. */
export class Falloff {
  private static readonly FINE = 2048;
  private readonly most: Float64Array;
  private readonly least: Float64Array;
  constructor(readonly power: number) {
    const n = Falloff.FINE, at = (i: number) => Math.max(0, 1 - i / n) ** power;
    this.most = Float64Array.from({ length: n + 1 }, (_, i) => at(i) + 1e-9);
    this.least = Float64Array.from({ length: n + 1 }, (_, i) => at(i + 1) - 1e-9);
  }
  /** `Math.floor(k * (1 - d) ** power + add)`, for `d` from 0 up to 1 (not 1 itself). */
  floor(k: number, d: number, add: number): number {
    const i = Math.floor(d * Falloff.FINE), n = Math.floor(k * this.most[i]! + add);
    return n === Math.floor(k * this.least[i]! + add) ? n : Math.floor(k * (1 - d) ** this.power + add);
  }
}
const soft = new Falloff(1.4);
/** The steps of a light that is `k * fades(d)` strong on a dot with the place `at` in the pattern. */
const stepsAt = (k: number, d: number, at: number): number => (d >= 0 && d < 1 ? soft.floor(k * LIGHT, d, at) : Math.floor(k * fades(d) * LIGHT + at));

/** Soft light round a point: `glow` with the steps of `lighted`. */
export function shine(p: DotPage, x: number, y: number, r: number, c: string, k = 0.6, flat = 1): void {
  const v = abgr(c), { dots } = p;
  let last = -1, steps = 0, now = 0;
  p.bands(x - r, y - r * flat, r * 2, Math.ceil(r * 2 * flat), (o, a, b, j) => {
    const e = (j + 0.5 - y) / flat;
    for (let i = a; i < b; i++) {
      const d = hypot(i + 0.5 - x, e) / r;
      if (d >= 1) continue;
      const n = stepsAt(k, d, bayer(i, j)), old = dots[o + i]!;
      if (n <= 0) continue;
      if (old !== last || n !== steps) now = litBy((last = old), v, (steps = n));
      dots[o + i] = now;
    }
  });
}

/** Soft colour over a box: `haze` in steps, so that dots are only between one step and the next one. */
export function veil(p: DotPage, x: number, y: number, w: number, h: number, c: string, k: (x: number, y: number) => number): void {
  const to = abgr(c), { dots } = p;
  let last = -1, steps = 0, now = 0;
  p.bands(x, y, w, h, (o, a, b, j) => {
    for (let i = a; i < b; i++) {
      const n = Math.min(LIGHT, Math.floor(k(i, j) * LIGHT + bayer(i, j)));
      if (n <= 0) continue;
      const v = dots[o + i]!;
      if (v !== last || n !== steps) now = toward((last = v), to, (steps = n) / LIGHT);
      dots[o + i] = now;
    }
  });
}

/** A box: its corner, its width and its height. */
export type DotBox = readonly [x: number, y: number, w: number, h: number];

/** All the lights of one page. Each dot has the sum of the colours and how much light it is. `dark` is the page that they fall on: a dot
 *  gets light when it still has the colour that it has there. */
export class DotLights {
  private readonly sum: Float32Array;
  readonly dark: Uint32Array;
  constructor(readonly w: number, readonly h: number) {
    this.sum = new Float32Array(w * h * 4);
    this.dark = new Uint32Array(w * h);
  }

  /** Starts again on the page `p`. */
  start(p: DotPage): void {
    this.sum.fill(0);
    this.dark.set(p.dots);
  }

  /** No light falls on this box. */
  shut([x, y, w, h]: DotBox): void {
    const W = this.w;
    for (let b = Math.max(0, y); b < Math.min(this.h, y + h); b++) this.dark.fill(0, b * W + Math.max(0, x), b * W + Math.min(W, x + w));
  }

  /** The box is a room of its own: the lights so far are not in it, and new ones fall on what `p` shows there now. */
  room(p: DotPage, [x, y, w, h]: DotBox): void {
    for (let b = Math.max(0, y); b < Math.min(this.h, y + h); b++) {
      const o = b * this.w;
      this.sum.fill(0, (o + x) * 4, (o + x + w) * 4);
      this.dark.set(p.dots.subarray(o + x, o + x + w), o + x);
    }
  }

  /** Adds a light round (x, y), `flat` times as high as it is wide. It stays in the box. */
  add(x: number, y: number, r: number, c: string, k: number, flat = 1, [bx, by, bw, bh]: DotBox = [0, 0, this.w, this.h]): void {
    const { sum, w: W } = this, ink = abgr(c), R = ink & 255, G = (ink >> 8) & 255, B = (ink >> 16) & 255;
    const x1 = Math.min(W, bx + bw, Math.ceil(x + r)), y1 = Math.min(this.h, by + bh, Math.ceil(y + r * flat));
    for (let b = Math.max(0, by, Math.floor(y - r * flat)); b < y1; b++) for (let a = Math.max(0, bx, Math.floor(x - r)); a < x1; a++) {
      const d = hypot(a + 0.5 - x, (b + 0.5 - y) / flat) / r;
      if (d >= 1) continue;
      const n = k * fades(d), m = (b * W + a) * 4;
      if (n <= 0) continue;
      sum[m] = sum[m]! + R * n;
      sum[m + 1] = sum[m + 1]! + G * n;
      sum[m + 2] = sum[m + 2]! + B * n;
      sum[m + 3] = sum[m + 3]! + n;
    }
  }

  /** The colour of the light at dot `i`, when its amount `n` is not 0. */
  private ink(i: number, n: number): number {
    const { sum } = this;
    return Math.round(sum[i * 4]! / n) | (Math.round(sum[i * 4 + 1]! / n) << 8) | (Math.round(sum[i * 4 + 2]! / n) << 16);
  }

  /** Puts the lights on the page. */
  fall(p: DotPage): void {
    for (let i = 0; i < p.dots.length; i++) {
      const n = this.sum[i * 4 + 3]!;
      if (n > 0 && p.dots[i] === this.dark[i]) p.dots[i] = lighted(p.dots[i]!, this.ink(i, n), Math.min(1, n), i % this.w, (i / this.w) | 0);
    }
  }

  /** Gives the lights to the GPU: `out` gets the colour, with its amount as the alpha, and the page gets the alpha 0 where light falls. */
  give(p: DotPage, out: Uint32Array): void {
    for (let i = 0; i < out.length; i++) {
      const n = this.sum[i * 4 + 3]!;
      out[i] = n > 0 ? (this.ink(i, n) | (Math.round(255 * Math.min(1, n)) << 24)) >>> 0 : 0;
      if (p.dots[i] === this.dark[i]) p.dots[i] = (p.dots[i]! & 0xffffff) >>> 0;
    }
  }
}
