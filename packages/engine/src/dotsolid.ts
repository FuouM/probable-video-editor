// Solids on a page of dots (`dotpage`), seen from a corner. A place is a list of boxes on a grid, and each dot knows how near it is, so the
// order of the boxes does not matter. A step along x, one along y and one up end where they started. That is why a wall can be a floor, and
// why a triangle can close that does not close.
//   Solid        box, put (a box in the axes of somebody who stands in his own way), stairs, arches, tower, tribar. `done` gives the sheet.
//   Sheet        the material and the tone of each dot, and how near it is. The scene has the colours, so one sheet has many lights.
// Draw a place once, at load, and put its sheet on the page for each frame.
import { hash } from './util';

export type Cell = readonly [x: number, y: number, z: number];
/** The axes of somebody who stands here: along, across and up. */
export type Stand = readonly [Cell, Cell, Cell];
const X: Cell = [1, 0, 0], Y: Cell = [0, 1, 0], Z: Cell = [0, 0, 1], neg = (v: Cell): Cell => [-v[0], -v[1], -v[2]];
/** The three ways to stand, in every direction, and the same three upside down (from 9 on). */
export const STANDS: readonly Stand[] = [[X, Y, Z], [Y, X, Z], [neg(X), Y, Z], [neg(Y), X, Z], [Y, Z, X], [Z, Y, X], [neg(Y), Z, X], [Z, X, Y], [X, Z, Y], [neg(Z), X, Y], [X, Y, neg(Z)], [neg(Y), X, neg(Z)]];

/** One cell is a cube of 8 x 8 dots in the picture: x goes right and down, y left and down, z up. */
const U = 4;
/** Where a cell is in the picture, in dots. */
export const cellToDot = (v: Cell): readonly [number, number] => [(v[0] - v[1]) * U, (v[0] + v[1]) * 2 - v[2] * U];
/** The cell that is seen at the dot (x, y) and is `near` steps to us. */
export function dotToCell(x: number, y: number, near: number): Cell {
  const z = Math.round((2 * near - y) / 6), d = Math.round(x / U), a = Math.round((near - z + d) / 2);
  return [a, a - d, z];
}

/** Each material has this many tones: top, left and right, and each of them plain, light (an edge) and dark (in a shade). */
export const TONES = 9;
const TOP = 0, LEFT = 3, RIGHT = 6;
/** What a dot shows: 0 is nothing, and the rest is `material * TONES + tone + 1`. `near` is larger for a dot that is nearer to us. */
export interface Sheet { w: number; h: number; ink: Uint8Array; near: Int16Array }
/** A flight that somebody can walk on: where the first step is, how it goes on, and how many steps it has. */
export interface Flight { at: Cell; stand: Stand; run: number; steps: number }

export class Solid {
  readonly ink: Uint8Array;
  readonly near: Int16Array;
  readonly flights: Flight[] = [];
  /** With this, boxes are not drawn. It keeps the smallest distance of their corners to a point of the sheet. */
  probe: { x: number; y: number; far: number } | null = null;
  /** 1 to 3: top, left and right. 0 is nothing. And which plane it is. */
  private readonly face: Uint8Array;
  private readonly plane: Int16Array;

  /** With `wrap`, the sheet goes on over its edges. Its width is then a multiple of 8, and its height one of 12. The cell (0, 0, 0) is at
   *  the dot (ox, oy). */
  constructor(readonly w: number, readonly h: number, private readonly wrap = true, private readonly ox = 0, private readonly oy = 0) {
    this.ink = new Uint8Array(w * h);
    this.near = new Int16Array(w * h).fill(-32768);
    this.face = new Uint8Array(w * h);
    this.plane = new Int16Array(w * h);
  }

  private set(x: number, y: number, near: number, face: number, plane: number, ink: number) {
    const { w, h } = this;
    if (this.wrap) {
      x = ((x % w) + w) % w;
      y = ((y % h) + h) % h;
    } else if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (near < this.near[i]!) return;
    this.near[i] = near;
    this.face[i] = face;
    this.plane[i] = plane;
    this.ink[i] = ink;
  }

  /** A box from the cell `at`, `size` cells large, of material `m`. `open` leaves its top away: something that we do not see is on it. */
  box(at: Cell, size: Cell, m: number, open = false) {
    const [x0, y0, z0] = at, [a, b, c] = size, x1 = x0 + a - 1, y1 = y0 + b - 1, z1 = z0 + c - 1, base = m * TONES + 1;
    if (a < 1 || b < 1 || c < 1) return;
    if (this.probe) {
      const q = this.probe;
      for (let i = 0; i < 27; i++) {
        const v = cellToDot([x0 + (a * (i % 3)) / 2, y0 + (b * (Math.floor(i / 3) % 3)) / 2, z0 + (c * Math.floor(i / 9)) / 2]);
        q.far = Math.min(q.far, Math.hypot(v[0] + this.ox - q.x, v[1] + this.oy - q.y));
      }
      return;
    }
    const px = (x: number, y: number) => (x - y) * U + this.ox, py = (x: number, y: number, z: number) => (x + y) * 2 - z * U + this.oy;
    if (!open) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const left = px(x, y), top = py(x, y, z1), n = x + y + z1;
      for (let j = 0; j < 4; j++) {
        const k = j === 0 || j === 3 ? 1 : 3;
        for (let i = -k; i < k; i++) this.set(left + i, top + j, n, 1, z1, base + TOP);
      }
    }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const left = px(x, y1), top = py(x, y1, z), n = x + y1 + z;
      for (let i = -4; i < 0; i++) {
        const s = i === -4 ? 2 : i === -1 ? 4 : 3;
        for (let j = 0; j < 4; j++) this.set(left + i, top + s + j, n, 2, y1, base + LEFT);
      }
    }
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
      const left = px(x1, y), top = py(x1, y, z), n = x1 + y + z;
      for (let i = 0; i < 4; i++) {
        const s = i === 3 ? 2 : i === 0 ? 4 : 3;
        for (let j = 0; j < 4; j++) this.set(left + i, top + s + j, n, 3, x1, base + RIGHT);
      }
    }
  }

  /** A box in the axes of somebody who stands in his own way: along, across, up. */
  put(at: Cell, stand: Stand, from: Cell, size: Cell, m: number) {
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (let q = 0; q < 3; q++) {
      let a = at[q]!, b = at[q]!;
      for (let k = 0; k < 3; k++) {
        const s = stand[k]![q]!;
        if (s > 0) {
          a += from[k]!;
          b += from[k]! + size[k]! - 1;
        } else if (s < 0) {
          a -= from[k]! + size[k]! - 1;
          b -= from[k]!;
        }
      }
      lo[q] = a;
      hi[q] = b;
    }
    this.box([lo[0]!, lo[1]!, lo[2]!], [hi[0]! - lo[0]! + 1, hi[1]! - lo[1]! + 1, hi[2]! - lo[2]! + 1], m);
  }

  /** Light on the edges to us, and shade where one thing stands on or behind another. Call it once, after the last box. */
  done(): Sheet {
    const { w, h, near, face, plane, ink, wrap } = this, out = ink.slice();
    const at = (x: number, y: number) => (wrap ? (((y % h) + h) % h) * w + (((x % w) + w) % w) : x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, f = face[i]!;
      if (!f) continue;
      const n = near[i]!, up = at(x, y - 1), l = at(x - 1, y), r = at(x + 1, y), up2 = at(x, y - 3);
      const over = (q: number, by: number) => q >= 0 && near[q]! > n + by, other = (q: number) => q < 0 || face[q] !== f || plane[q] !== plane[i];
      let tone = 0;
      if (f === 1) {
        if (over(l, 3) || over(r, 3) || (up2 >= 0 && face[up2]! > 1 && near[up2]! >= n - 2 && other(up2))) tone = 2;
        else if (other(at(x, y + 1)) || other(l) || other(r)) tone = 1;
      } else if (up >= 0 && face[up] === 1 && near[up]! <= n + 1) tone = 1;
      else if (over(up, 3) || over(at(x, y - 4), 4) || over(f === 2 ? at(x - 3, y) : at(x + 3, y), 4)) tone = 2;
      else if (other(f === 2 ? r : l) && !over(f === 2 ? r : l, 1)) tone = 1;
      else if (other(at(x, y + 1))) tone = 2;
      out[i] = ink[i]! + tone;
    }
    return { w, h, ink: out, near };
  }

  /** Steps with a slab under them that is `thick` cells high, posts and a rail (0 for no rail). `run` cells along for one cell up. */
  stairs(at: Cell, d: Stand, steps: number, run: number, wide: number, m: number, rail: number, thick = 2) {
    for (let i = 0; i < steps; i++) {
      this.put(at, d, [i * run, 0, i - thick + 1], [run, wide, thick], m);
      if (rail && i % 3 === 0) this.put(at, d, [i * run, 0, i + 1], [1, 1, 4], rail);
      if (rail) this.put(at, d, [i * run, 0, i + 4], [run, 1, 1], rail);
    }
    const mid = wide >> 1, across = d[1];
    if (!this.probe) this.flights.push({ at: [at[0] + across[0] * mid, at[1] + across[1] * mid, at[2] + across[2] * mid], stand: d, run, steps });
  }

  /** A bridge on arches, `long` cells, with its way on top at 0. `drop` is how high its legs are. */
  arches(at: Cell, d: Stand, long: number, wide: number, drop: number, m: number, rail: number) {
    const bay = 7;
    this.put(at, d, [0, 0, -1], [long, wide, 1], m);
    for (let i = 0; i + 2 <= long; i += bay) {
      this.put(at, d, [i, 0, -drop], [2, wide, drop - 1], m);
      if (i + bay + 2 > long) continue;
      this.put(at, d, [i + 2, 0, -2], [bay - 2, wide, 1], m);
      this.put(at, d, [i + 2, 0, -3], [1, wide, 1], m);
      this.put(at, d, [i + bay - 1, 0, -3], [1, wide, 1], m);
    }
    if (rail) for (let i = 0; i < long; i += 2) this.put(at, d, [i, 0, 0], [1, 1, 2], rail);
  }

  /** Windows and doors in the walls of a box: thin boxes in the wall itself, two cells wide. The share `some` of the places has one. It is lit
   *  in one of the `glow` materials, or `dark`. */
  windows(at: Cell, size: Cell, seed: number, glow: readonly number[], dark: number, some = 0.55) {
    const [x, y, z] = at, [a, b, c] = size;
    for (let k = 2; k + 3 < c; k += 5) {
      for (let i = 1; i + 2 < a; i += 4) if (hash(seed, i, k) < some) this.box([x + i, y + b - 1, z + k], [2, 1, 3], hash(seed, i, k, 3) < 0.6 ? glow[(seed + i + k) % glow.length]! : dark);
      for (let j = 1; j + 2 < b; j += 4) if (hash(seed, j, k, 1) < some) this.box([x + a - 1, y + j, z + k], [1, 2, 3], hash(seed, j, k, 4) < 0.6 ? glow[(seed + j + k + 1) % glow.length]! : dark);
    }
  }

  /** A tower with windows, an edge at its top and a roof in steps. It is `a` cells wide and `c` high. */
  tower(at: Cell, a: number, c: number, m: number, roof: number, seed: number, glow: readonly number[], dark: number, top: 'roof' | 'teeth' | 'dome' = 'roof') {
    const [x, y, z] = at;
    this.box(at, [a, a, c], m);
    this.windows(at, [a, a, c], seed, glow, dark);
    this.box([x - 1, y - 1, z + c], [a + 2, a + 2, 1], m);
    if (top === 'teeth') {
      for (let i = -1; i <= a; i += 2) for (const [p, q] of [[i, a], [a, i], [i, -1], [-1, i]] as const) this.box([x + p, y + q, z + c + 1], [1, 1, 1], m);
      return;
    }
    const n = Math.ceil(a / 2), step = top === 'dome' ? 1 : 2;
    for (let i = 0; i < n; i++) this.box([x + i, y + i, z + c + 1 + i * step], [a - i * 2, a - i * 2, step], roof);
    this.box([x + (a >> 1), y + (a >> 1), z + c + 1 + n * step], [1, 1, 3], roof);
  }

  /** A triangle that cannot be: three beams along x, y and up that come back to where they started. `long` is a side, and `t` how thick it is.
   *  The last beam goes on `long` steps behind itself, at its middle, and nobody can see it. */
  tribar(at: Cell, long: number, t: number, m: readonly [number, number, number]) {
    const [x, y, z] = at, half = long >> 1;
    this.box([x, y, z], [long, t, t], m[0]);
    this.box([x + long, y, z], [t, long, t], m[1]);
    this.box([x + long, y + long, z], [t, t, long - half], m[2], true);
    this.box([x, y, z - half], [t, t, half], m[2], true);
  }
}
