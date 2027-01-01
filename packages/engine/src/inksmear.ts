// An ink smear: the trail of a fast thing in a drawing on twos or threes. The thing stays sharp, and dry brush strands drag
// out of the side that it came from. They are solid at the thing, tear into strands with the ground between them, and end in
// flecks. All of it is opaque and hard, in one flat colour. Use it in place of motion blur where the picture is ink or cel.
//
// API
//   inkSmear(c, shape, place, at, { fps, color })   fills the smear on a Canvas2D. Call it before you draw the thing.
//   smearShapes(shape, place, at, { fps })          the same smear as closed outlines (px), for another renderer.
//   glyphRings(font.contours(gid), size / font.upem) the shape of a glyph, for a word that slams in.
// `shape` is the outline of the thing and `place(p, t)` puts a point of it on the screen at time t. The smear follows the
// real path of each point from the drawing before to this one: straight for a throw, an arc for a swing (longer far from the
// pivot), nothing for a part that is slow. Ink comes only from the hindmost side: the hole of a ring and the gaps in a kanji
// stay clean.
//
// Hold the thing at the drawing rate, or the smear and the thing do not fit, and motion blur softens both:
//   const at = stepT(f.t, 12);
//   inkSmear(c, HAMMER, place, at, { fps: 12, color: INK });
//   drawHammer(c, at);
// A frame is a pure function of `at`: the strands come from `seed` and from the place on the outline, never from a clock.
import type { PathCmd } from './hbtext';
import { hypot, lerp, noise2, smoothstep } from './util';

/** An outline in the space of the thing: a closed ring of [x, y] points, in either direction. */
export type SmearRing = readonly (readonly [number, number])[];
/** Puts a point of the thing on the screen (px, y down) at time t (s). It must be a pure function. */
export type SmearPlace = (p: readonly [number, number], t: number) => readonly [number, number];

export interface SmearOpts {
  /** The drawings a second: the smear covers the way since the drawing before `at`. */
  fps: number;
  /** The seed of the strands (default 1). */
  seed?: number;
  /** How far back the longest strand goes, in drawings (default 1: to where the thing was). */
  reach?: number;
  /** A point that moved less than this (px) leaves no ink (default 24). Strands have their full length from twice as far. */
  min?: number;
  /** The width of a strand (px, default 7). */
  grain?: number;
}

/** Each outline edge splits into pieces of at most this length, and a strand into steps of `ALONG` (px). */
const ACROSS = 2, ALONG = 8;
/** Places on the path of a point for each drawing of `reach`. */
const SUBSTEPS = 16;
/** The ink starts this far inside the thing (px), so no ground shows between them. */
const TUCK = 2;
/** A piece of the trailing side narrower than this (px) leaves no ink: it would be a hair. */
const NARROW = 4;

/** The way of one point: its places from `at` backward, and the length of the way to each. */
interface Way { x: Float64Array; y: Float64Array; l: Float64Array }

/** A point of the trailing side: its way, and its place a little inside the thing, where its ink starts. */
interface Lane { way: Way; x: number; y: number }

function wayOf(p: readonly [number, number], place: SmearPlace, at: number, back: number, n: number): Way {
  const x = new Float64Array(n + 1), y = new Float64Array(n + 1), l = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const q = place(p, at - (back * k) / n);
    x[k] = q[0]; y[k] = q[1];
    if (k) l[k] = l[k - 1]! + hypot(x[k]! - x[k - 1]!, y[k]! - y[k - 1]!);
  }
  return { x, y, l };
}

/** The point `s` px back on a way, at most its end. */
function along(w: Way, s: number): [number, number] {
  const n = w.l.length - 1;
  s = Math.min(s, w.l[n]!);
  let k = 1;
  while (k < n && w.l[k]! < s) k++;
  const a = w.l[k - 1]!, d = w.l[k]! - a, u = d > 0 ? (s - a) / d : 0;
  return [lerp(w.x[k - 1]!, w.x[k]!, u), lerp(w.y[k - 1]!, w.y[k]!, u)];
}

/** Value noise as 0..1. */
const grainAt = (x: number, y: number, seed: number) => 0.5 + 0.5 * noise2(x, y, seed);

/** How long the strand at `v` is against the others: strands side by side have about the same length, and a few run much
 *  farther. */
function lengthOf(v: number, seed: number): number {
  const far = smoothstep(0.6, 0.82, grainAt(v * 0.55, 0.5, seed + 11));
  return 0.34 + 0.42 * grainAt(v * 0.17, 0.5, seed + 7) + 0.4 * far;
}

/** How much ink (above 0: ink) lies at `v` strands across and `s` strands back, `u` of the length of the strand (0..1). The
 *  hairs of the brush run far along the way, and the ink on them breaks more and more to the end. */
function inkAt(v: number, s: number, u: number, seed: number): number {
  const hairs = 0.34 * grainAt(v * 0.47, s * 0.015, seed + 2) + 0.42 * grainAt(v, s * 0.022, seed) + 0.3 * grainAt(v * 2.1, s * 0.05, seed + 3) - 0.53;
  const breaks = grainAt(v * 0.9, s * 0.2, seed + 5) - 0.5;
  return 1.9 * hairs + (0.15 + 1.25 * u) * breaks + 0.75 * (1 - smoothstep(0, 0.28, u)) - lerp(-0.38, 0.44, u);
}

/** Whether the way of a point comes back to the thing: an edge of `edges` (x0, y0, x1, y1 for each) crosses it. The way goes on
 *  for `more` px after its end, straight away from where the point is now, or ink would fill a gap in the thing that is wider than the move. */
function returns(w: Way, edges: Float64Array, more: number): boolean {
  const n = w.l.length - 1;
  const ux = w.x[n]! - w.x[0]!, uy = w.y[n]! - w.y[0]!, far = more / (hypot(ux, uy) || 1);
  let [ax, ay] = along(w, 1);
  // every second place is enough here
  for (let k = 2; k <= n + 2; k += 2) {
    if (k <= n && w.l[k]! <= 1) continue;
    const bx = k > n ? ax + ux * far : w.x[k]!, by = k > n ? ay + uy * far : w.y[k]!, dx = bx - ax, dy = by - ay;
    for (let i = 0; i < edges.length; i += 4) {
      const p = (edges[i]! - ax) * dy - (edges[i + 1]! - ay) * dx, q = (edges[i + 2]! - ax) * dy - (edges[i + 3]! - ay) * dx;
      if (p > 0 === q > 0) continue;
      const ex = edges[i + 2]! - edges[i]!, ey = edges[i + 3]! - edges[i + 1]!, c = (ax - edges[i]!) * ey - (ay - edges[i + 1]!) * ex, d = (bx - edges[i]!) * ey - (by - edges[i + 1]!) * ex;
      if (c > 0 !== d > 0) return true;
    }
    ax = bx; ay = by;
  }
  return false;
}

/** The area of a ring with its sign: it tells on which side of an edge the thing is. */
function turn(r: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) { const p = r[i]!, q = r[(i + 1) % r.length]!; a += p[0] * q[1] - q[0] * p[1]; }
  return a;
}

/**
 * The smear at the drawing `at` as closed outlines in px, for a nonzero fill. Empty when the thing is slow.
 * `shape` is one ring, or more: parts of their own, or the holes of a glyph (wound against the solid, as fonts do).
 */
export function smearShapes(shape: SmearRing | readonly SmearRing[], place: SmearPlace, at: number, o: SmearOpts): [number, number][][] {
  const rings = (typeof shape[0]?.[0] === 'number' ? [shape] : shape) as readonly SmearRing[];
  const { reach = 1, min = 24, grain = 7, seed = 1 } = o, back = reach / o.fps, n = 2 * Math.max(1, Math.ceil((SUBSTEPS * reach) / 2));
  const out: [number, number][][] = [], now = rings.map((r) => r.map((p) => place(p, at)));
  const side = Math.sign(now.reduce((a, r) => a + turn(r), 0)) || 1;
  const edges = new Float64Array(now.flatMap((q) => q.flatMap((a, i) => [a[0], a[1], ...q[(i + 1) % q.length]!])));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of now) for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const size = hypot(x1 - x0, y1 - y0);
  rings.forEach((ring, ri) => {
    // the outline in short pieces, each node with its way
    const ways: Way[] = [], q = now[ri]!;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!, A = q[i]!, B = q[(i + 1) % ring.length]!, m = Math.ceil(hypot(B[0] - A[0], B[1] - A[1]) / ACROSS);
      for (let j = 0; j < m; j++) ways.push(wayOf([lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m)], place, at, back, n));
    }
    const N = ways.length;
    // the width of each piece across its way: above 0 on the trailing side
    const wide = ways.map((w, i) => {
      const z = ways[(i + 1) % N]!, [bx, by] = along(w, 1), dx = bx - w.x[0]!, dy = by - w.y[0]!, d = hypot(dx, dy);
      return d > 0 ? (side * ((z.y[0]! - w.y[0]!) * dx - (z.x[0]! - w.x[0]!) * dy)) / d : 0;
    });
    // a strand that would run back over the thing leaves no ink
    const hid = ways.map((w, i) => (wide[i]! > 0 || wide[(i + N - 1) % N]! > 0) && returns(w, edges, size));
    for (let i = 0; i < N; i++) if (hid[i] && hid[(i + 1) % N]) wide[i] = 0;
    let first = wide.findIndex((x, i) => x > 0 && wide[(i + N - 1) % N]! <= 0);
    if (first < 0) {
      if (!(wide[0]! > 0)) return; // no side trails
      first = 0; // every side trails: the thing shrinks
    }
    for (let i = 0, run = 0; i < N;) {
      if (wide[(first + i) % N]! <= 0) { i++; continue; }
      const lanes: Lane[] = [], v = [0];
      for (let w = ways[(first + i) % N]!; i < N && wide[(first + i) % N]! > 0; i++) {
        const z = ways[(first + i + 1) % N]!, ex = z.x[0]! - w.x[0]!, ey = z.y[0]! - w.y[0]!, k = (side * TUCK) / hypot(ex, ey);
        if (!lanes.length) lanes.push({ way: w, x: w.x[0]! - ey * k, y: w.y[0]! + ex * k });
        lanes.push({ way: z, x: z.x[0]! - ey * k, y: z.y[0]! + ex * k });
        v.push(v[v.length - 1]! + wide[(first + i) % N]!);
        w = z;
      }
      if (v[v.length - 1]! >= NARROW) sheet(lanes, v, grain, min, seed + ri * 101 + run++ * 17, out);
    }
  });
  return out;
}

/** One unbroken piece of the trailing side: the ink on the grid of its lanes, and the outlines round it. */
function sheet(lanes: readonly Lane[], v: readonly number[], grain: number, min: number, seed: number, out: [number, number][][]) {
  // the longest strand goes nearly all the way back, whatever the noise gives
  const part = v.map((x) => lengthOf(x / grain, seed)), all = Math.max(...part);
  const len = lanes.map(({ way }, i) => { const d = way.l[way.l.length - 1]!; return (d * smoothstep(min, 2 * min, d) * part[i]!) / all; });
  const longest = Math.max(...len);
  if (longest < grain) return;
  // the grid has a border of dry nodes on the same places as the nodes next to it: each outline closes
  const C = lanes.length + 2, R = Math.ceil(longest / ALONG) + 3, ink = new Float64Array(C * R).fill(-1e-3);
  const lane = (i: number) => Math.min(lanes.length - 1, Math.max(0, i - 1)), back = (j: number) => Math.min(R - 3, Math.max(0, j - 1)) * ALONG;
  for (let i = 1; i < C - 1; i++) {
    const l = len[i - 1]!, x = v[i - 1]! / grain;
    for (let j = 1; j < R - 1; j++) {
      const s = back(j);
      if (s < l && l >= ALONG) ink[i * R + j] = s === 0 ? 1 : inkAt(x, s / grain, s / l, seed);
    }
  }
  const rings: [number, number][][] = [], place = (i: number, s: number): readonly [number, number] => (s === 0 ? [lanes[i]!.x, lanes[i]!.y] : along(lanes[i]!.way, s));
  contours(ink, C, R, (i, j, k, m) => {
    const f = ink[i * R + j]! / (ink[i * R + j]! - ink[k * R + m]!);
    const a = place(lane(i), back(j)), b = place(lane(k), back(m));
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  }, rings);
  // dust and hairline gaps go: they are thinner than a brush can draw
  for (const r of rings) if (Math.abs(turn(r)) > grain * grain) out.push(r);
}

/**
 * The outlines where a grid of numbers (`C` columns of `R`) passes 0, with the numbers above 0 always on the same side. `cut`
 * gives the point between two neighbours, the first above 0. The border of the grid must be below 0.
 */
function contours(g: Float64Array, C: number, R: number, cut: (i: number, j: number, k: number, m: number) => [number, number], out: [number, number][][]) {
  // each crossing is an edge of the grid: 2 * node for the edge to the next row, 2 * node + 1 for the one to the next column
  const next = new Map<number, number>(), on = (i: number, j: number) => g[i * R + j]! > 0;
  for (let i = 0; i < C - 1; i++) for (let j = 0; j < R - 1; j++) {
    const code = (on(i, j) ? 1 : 0) | (on(i + 1, j) ? 2 : 0) | (on(i + 1, j + 1) ? 4 : 0) | (on(i, j + 1) ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const at = i * R + j, e = [2 * at + 1, 2 * (at + R), 2 * (at + 1) + 1, 2 * at];
    // walk round the cell: a line comes in where the ink starts and goes out where it ends. A saddle keeps its two inks apart
    for (let s = 0; s < 4; s++) {
      if (code >> s & 1 || !(code >> ((s + 1) % 4) & 1)) continue;
      let z = s + 1;
      while (code >> ((z + 1) % 4) & 1) z++;
      next.set(e[z % 4]!, e[s]!);
    }
  }
  for (const start of next.keys()) {
    const ring: [number, number][] = [];
    for (let e = start, to = next.get(e); to !== undefined; e = to, to = next.get(e)) {
      next.delete(e);
      const i = Math.floor((e >> 1) / R), j = (e >> 1) % R, k = e & 1 ? i + 1 : i, m = e & 1 ? j : j + 1;
      ring.push(on(i, j) ? cut(i, j, k, m) : cut(k, m, i, j));
    }
    if (ring.length > 2) out.push(ring);
  }
}

/** Fills the smear of a thing at the drawing `at` in `color`. Draw the thing after it, at the same `at`. */
export function inkSmear(c: CanvasRenderingContext2D, shape: SmearRing | readonly SmearRing[], place: SmearPlace, at: number, o: SmearOpts & { color: string }) {
  const rings = smearShapes(shape, place, at, o);
  if (!rings.length) return;
  c.beginPath();
  for (const r of rings) {
    r.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
  }
  c.fillStyle = o.color;
  c.fill();
}

/** The outlines of a glyph (`HbFont.contours`, y up) as the shape of a smear: px at `scale` (size / upem), y down, the origin of
 *  the glyph at (0, 0). Curves turn into short lines. */
export function glyphRings(contours: readonly (readonly PathCmd[])[], scale: number): [number, number][][] {
  return contours.map((cmds) => {
    const ring: [number, number][] = [];
    for (const c of cmds) {
      if (c[0] === 'Z') continue;
      const n = c[0] === 'Q' || c[0] === 'C' ? 6 : 1, [px, py] = ring[ring.length - 1] ?? [0, 0], v = (c.slice(1) as number[]).map((x, i) => x * (i % 2 ? -scale : scale));
      for (let k = 1; k <= n; k++) {
        const u = k / n, w = 1 - u;
        ring.push([px, py].map((p, i) => {
          if (c[0] === 'Q') return w * w * p! + 2 * w * u * v[i]! + u * u * v[i + 2]!;
          if (c[0] === 'C') return w * w * w * p! + 3 * w * w * u * v[i]! + 3 * w * u * u * v[i + 2]! + u * u * u * v[i + 4]!;
          return v[i]!;
        }) as [number, number]);
      }
    }
    return ring;
  }).filter((r) => r.length > 2);
}
