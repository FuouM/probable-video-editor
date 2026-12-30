// A page of large dots (pixel art), drawn on the CPU: each dot is one packed colour, so a shape has hard edges from the start
// and a scene can read and change the dots itself. Nothing here is smooth: soft light is a dither or a colour step.
//   DotPage     the page: dots, boxes, lines, polygons, sprites, a clip box, and a function over a box of dots.
//   abgr, mix, blend, toward, bright, bayer, dither   colours as text and as packed dots, and the 4 x 4 pattern.
//   turned, spun   a drawing of letters at any angle and size: `turned` as it is, `spun` with whole lines for a face.
//   dotTexture  the dots for the GPU as they are. This is much faster than a canvas on the way.
// For figures of letters with joints use `sprite`, and `DotPage.spr` puts them on the page. Light is in `dotlight`, figures in a place
// with lamps and shadows in `dotcast`, who is in front of whom in `dotdepth`, and buildings in `dotsolid`. A picture in another size is in `dotscale`,
// a zoom on the GPU in `dotview`, a page as text in `dottext`, and the check for faults of one frame in `dotpops`.
import * as THREE from 'three';
import type { Rows } from './sprite';
import { H, W } from './gl';
import { clamp01, hypot } from './util';

/** A letter of a drawing and its colour. A letter that is not here is empty. */
export type DotInks = Readonly<Record<string, string>>;
export type DotPoint = readonly [number, number];

const packed = new Map<string, number>();
// (a shape asks for one colour many times)
let lastText = '', lastDot = 0;
/** A colour `#rrggbb` as a dot of a page holds it (a uint32 of an ImageData). */
export const abgr = (c: string): number => {
  if (c === lastText) return lastDot;
  let v = packed.get(c);
  if (v === undefined) {
    const n = parseInt(c.slice(1), 16);
    packed.set(c, (v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0));
  }
  lastText = c;
  return (lastDot = v);
};

// the inks of one drawing by the code of their letter. A drawing asks for an ink on each dot, and this asks the table of the scene once for each letter
const INK = new Uint32Array(256), KNOWN = new Uint32Array(256);
let drawing = 0;
/** The ink of the letter `code` as a dot, or 0 for a letter without one. Count `drawing` up before each drawing. */
function inkOf(inks: DotInks, code: number): number {
  if (code < 256 && KNOWN[code] === drawing) return INK[code]!;
  const c = inks[String.fromCharCode(code)], v = c ? abgr(c) : 0;
  if (code < 256) {
    KNOWN[code] = drawing;
    INK[code] = v;
  }
  return v;
}

/** The results of `mix`: by the first colour, by the second one, and by the step. */
const mixed = new Map<string, Map<string, string[]>>();
/** The colour `a` moved toward `b` by `k` (0..1), in 32 steps. Colours are `#rrggbb`, and each result is worked out once. */
export function mix(a: string, b: string, k: number): string {
  const s = Math.round(clamp01(k) * 32);
  let from = mixed.get(a);
  if (!from) mixed.set(a, (from = new Map()));
  let steps = from.get(b);
  if (!steps) from.set(b, (steps = new Array<string>(33).fill('')));
  let c = steps[s]!;
  if (!c) {
    const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
    c = steps[s] = '#' + [1, 3, 5].map((i) => Math.round((at(a, i) * (32 - s) + at(b, i) * s) / 32).toString(16).padStart(2, '0')).join('');
  }
  return c;
}

/** The dot `v` moved toward the dot `w` by `k` of 32. It is fast enough for each dot of a page. */
export const blend = (v: number, w: number, k: number): number => {
  const a = v & 0xff00ff, b = v & 0xff00;
  return (0xff000000 | ((a + ((((w & 0xff00ff) - a) * k) >> 5)) & 0xff00ff) | ((b + ((((w & 0xff00) - b) * k) >> 5)) & 0xff00)) >>> 0;
};

/** The dot `v` moved toward the dot `w` by `k` (0..1), rounded for each channel. `blend` is faster and has 32 steps. */
export function toward(v: number, w: number, k: number): number {
  const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
  return (0xff000000 | (Math.round(b + (((w >> 16) & 255) - b) * k) << 16) | (Math.round(g + (((w >> 8) & 255) - g) * k) << 8) | Math.round(r + ((w & 255) - r) * k)) >>> 0;
}

/** How bright a dot looks, 0 to 255. */
export const bright = (v: number): number => ((v & 255) * 5 + ((v >> 8) & 255) * 8 + ((v >> 16) & 255) * 3) >> 4;

/** The colours of a drawing in a light: each one moved toward `to` by `k` (0..1). */
export function inksIn(inks: DotInks, to: string, k: number): DotInks {
  const at = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return Object.fromEntries(Object.entries(inks).map(([n, c]) => [n, '#' + [0, 1, 2].map((i) => Math.round(at(c, i) + (at(to, i) - at(c, i)) * k).toString(16).padStart(2, '0')).join('')]));
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The place of a dot in the 4 x 4 pattern, 0 to 1. The shader function is `bayer4`. */
export const bayer = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;
/** True for the share `k` (0..1) of the dots, in an even pattern: soft light with hard dots. */
export const dither = (x: number, y: number, k: number): boolean => k > bayer(x, y);

/** A drawing turned by `angle` (radians, clockwise) round its point (ax, ay), which lands on (x, y), `size` times as large. */
export function turned(p: DotPage, rows: Rows, inks: DotInks, ax: number, ay: number, x: number, y: number, angle: number, size = 1): void {
  const c = Math.cos(angle) / size, s = Math.sin(angle) / size, r = Math.ceil(hypot(rows[0]!.length, rows.length) * size);
  drawing++;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const row = rows[Math.round(ay - i * s + j * c)], at = Math.round(ax + i * c + j * s);
    if (row === undefined || !(at >= 0 && at < row.length)) continue;
    const v = inkOf(inks, row.charCodeAt(at));
    if (v) p.put(x + i, y + j, v);
  }
}

const grown = new WeakMap<Rows, Rows>();
/** A drawing four times as large, its slants kept: each step makes 2 x 2 dots of one, and a corner takes the colour that goes round it. */
function grow(rows: Rows): Rows {
  let out = grown.get(rows);
  if (out) return out;
  out = rows;
  for (let n = 0; n < 2; n++) {
    const from: Rows = out, big: string[] = [];
    from.forEach((row, y) => {
      let a = '', b = '';
      for (let x = 0; x < row.length; x++) {
        const c = row[x]!, u = from[y - 1]?.[x] ?? c, d = from[y + 1]?.[x] ?? c, l = row[x - 1] ?? c, e = row[x + 1] ?? c, slant = u !== d && l !== e;
        a += (slant && l === u ? l : c) + (slant && u === e ? e : c);
        b += (slant && l === d ? l : c) + (slant && d === e ? e : c);
      }
      big.push(a, b);
    });
    out = big;
  }
  grown.set(rows, out);
  return out;
}

/** `turned` for a figure with a face: it reads the dots from the grown drawing, so that the lines of the face stay whole. Keep the drawing: it
 *  is grown once. */
export function spun(p: DotPage, rows: Rows, inks: DotInks, ax: number, ay: number, x: number, y: number, angle: number, size = 1): void {
  const big = grow(rows), c = Math.cos(angle) / size, s = Math.sin(angle) / size;
  const r = Math.ceil(hypot(Math.max(ax, rows[0]!.length - ax), Math.max(ay, rows.length - ay)) * size);
  drawing++;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const row = big[Math.floor((ay + 0.5 - i * s + j * c) * 4)], at = Math.floor((ax + 0.5 + i * c + j * s) * 4);
    if (row === undefined || !(at >= 0 && at < row.length)) continue;
    const v = inkOf(inks, row.charCodeAt(at));
    if (v) p.put(x + i, y + j, v);
  }
}

/** The dots as a texture of hard squares, the first row on top. Set `needsUpdate` after each change of the dots. */
export function dotTexture(dots: Uint32Array, w: number, h: number): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(dots.buffer, dots.byteOffset, dots.byteLength), w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = true;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

/** A page of w x h dots. Coordinates are dots, and each shape lands on full dots. */
export class DotPage {
  /** The dots, row by row. 0 is empty. */
  readonly dots: Uint32Array;
  // what `within` sets: where (0, 0) is, and the dots that can change
  private ox = 0;
  private oy = 0;
  private x0 = 0;
  private y0 = 0;
  private x1: number;
  private y1: number;
  private canvas: { c: CanvasRenderingContext2D; img: ImageData } | null = null;
  constructor(readonly w: number, readonly h: number) {
    this.dots = new Uint32Array(w * h);
    this.x1 = w;
    this.y1 = h;
  }

  fill(c: string) {
    this.dots.fill(abgr(c));
  }

  dot(x: number, y: number, c: string) {
    this.put(x, y, abgr(c));
  }
  /** `dot` with a packed colour (`abgr`). */
  put(x: number, y: number, v: number) {
    x = Math.round(x) + this.ox;
    y = Math.round(y) + this.oy;
    if (x >= this.x0 && x < this.x1 && y >= this.y0 && y < this.y1) this.dots[y * this.w + x] = v;
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    const ax = Math.round(x) + this.ox, ay = Math.round(y) + this.oy, a = Math.max(this.x0, ax), b = Math.min(this.x1, ax + Math.ceil(w)), end = Math.min(this.y1, ay + Math.ceil(h)), v = abgr(c);
    if (a >= b) return;
    // (the edge of `within` can lie in a dot, and `fill` leaves that dot out)
    const { dots } = this, W = this.w, wide = Math.floor(b) - a;
    // (the call of `fill` costs more than a short row)
    if (wide > 24) for (let j = Math.max(this.y0, ay); j < end; j++) dots.fill(v, j * W + a, j * W + a + wide);
    else for (let j = Math.max(this.y0, ay); j < end; j++) for (let k = j * W + a, last = k + wide; k < last; k++) dots[k] = v;
  }

  /** Draws in a box of the page: (0, 0) is its corner, and nothing goes over its edge. */
  within(x: number, y: number, w: number, h: number, draw: () => void) {
    const { ox, oy, x0, y0, x1, y1 } = this, ax = ox + Math.round(x), ay = oy + Math.round(y);
    this.ox = ax;
    this.oy = ay;
    this.x0 = Math.max(this.x0, ax);
    this.y0 = Math.max(this.y0, ay);
    this.x1 = Math.min(this.x1, ax + w);
    this.y1 = Math.min(this.y1, ay + h);
    if (this.x0 < this.x1 && this.y0 < this.y1) draw();
    this.ox = ox;
    this.oy = oy;
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
  }

  /** Changes the dots of the box by `f`, which gets the packed colour of each dot and its place. */
  each(x: number, y: number, w: number, h: number, f: (v: number, x: number, y: number) => number) {
    const { dots } = this;
    this.bands(x, y, w, h, (o, a, b, j) => {
      for (let i = a; i < b; i++) dots[o + i] = f(dots[o + i]!, i, j);
    });
  }
  /** The rows of the box that can change, for a loop of your own: `f` gets each row `y` once, and its dots are `dots[o + x]` for `x` from `a` up to `b`
   *  (not in it). A loop over a large box is faster with this than with `each`, which calls its function for each dot. */
  bands(x: number, y: number, w: number, h: number, f: (o: number, a: number, b: number, y: number) => void) {
    const { ox, oy } = this, ax = Math.round(x) + ox, ay = Math.round(y) + oy, a = Math.max(this.x0, ax), b = Math.ceil(Math.min(this.x1, ax + w)), end = Math.min(this.y1, ay + h);
    if (a < b) for (let j = Math.max(this.y0, ay); j < end; j++) f(j * this.w + ox, a - ox, b - ox, j - oy);
  }

  /** A line of a square brush of `w` dots. */
  line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(w / 2);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, w, w, c);
  }

  path(pts: readonly DotPoint[], c: string, w = 1) {
    for (let i = 1; i < pts.length; i++) this.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c, w);
  }

  /** A filled polygon (even-odd), row by row. */
  poly(pts: readonly DotPoint[], c: string) {
    const ys = pts.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const xs: number[] = [];
      pts.forEach(([ax, ay], i) => {
        const [bx, by] = pts[(i + 1) % pts.length]!;
        if (ay <= y !== by <= y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) this.rect(Math.round(xs[i]!), y, Math.round(xs[i + 1]!) - Math.round(xs[i]!), 1, c);
    }
  }

  /** A drawing of letters (`sprite`) with the middle of its last row at (x, y). */
  spr(rows: Rows, inks: DotInks, x: number, y: number, flip = false) {
    const w = rows[0]!.length, x0 = Math.round(x - w / 2), y0 = Math.round(y) - rows.length + 1;
    drawing++;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]!;
      for (let i = 0; i < row.length; i++) {
        const v = inkOf(inks, row.charCodeAt(i));
        if (v) this.put(x0 + (flip ? w - 1 - i : i), y0 + j, v);
      }
    }
  }

  /** A box of w x h dots, its outline of one dot included. With `top` the upper row inside the outline has a colour of its own. */
  box(x: number, y: number, w: number, h: number, line: string, c: string, top?: string) {
    this.rect(x, y, w, h, line);
    this.rect(x + 1, y + 1, w - 2, h - 2, c);
    if (top) this.rect(x + 1, y + 1, w - 2, 1, top);
  }
  /** Four dots, `n` dots away from (x, y): right, left, down and up. */
  cross(x: number, y: number, n: number, c: string) {
    this.dot(x + n, y, c);
    this.dot(x - n, y, c);
    this.dot(x, y + n, c);
    this.dot(x, y - n, c);
  }
  /** A drawing of letters with its upper left corner at (x, y). `spr` puts one on its feet. */
  rows(rows: Rows, inks: DotInks, x: number, y: number, flip = false) {
    drawing++;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]!;
      for (let i = 0; i < row.length; i++) {
        const v = inkOf(inks, row.charCodeAt(flip ? row.length - 1 - i : i));
        if (v) this.put(x + i, y + j, v);
      }
    }
  }

  /** Draws the page over the full frame of a canvas, with hard dots. A scene that shows only the page uses `dotTexture`. */
  show(c: CanvasRenderingContext2D) {
    if (!this.canvas) {
      const cv = document.createElement('canvas');
      cv.width = this.w;
      cv.height = this.h;
      this.canvas = { c: cv.getContext('2d')!, img: new ImageData(new Uint8ClampedArray(this.dots.buffer as ArrayBuffer), this.w, this.h) };
    }
    this.canvas.c.putImageData(this.canvas.img, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.canvas.c.canvas, 0, 0, W, H);
  }
}
