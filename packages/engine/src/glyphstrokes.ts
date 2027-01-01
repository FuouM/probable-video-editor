// Kanji whose strokes move on their own: a glyph taken apart along its font outlines. The variable Noto fonts of Japanese
// (and others that are drawn stroke by stroke) keep each stroke as a closed contour that overlaps its neighbours, so a kanji
// comes apart into about 10 strokes with clean ends. A font with merged outlines gives fewer, larger parts, down to one:
// such a glyph moves as a whole. A hole goes with the part that holds it.
//
// API
//   glyphStrokes(font, gid, vars)   -> Stroke[] of a glyph, in an order close to the order of writing. Memoized.
//   addStrokes(batch, set, { x, y, color, p, move })
//                                   adds a text of `setType` (typeset.ts) to a GlyphBatch, each glyph `p` of the way together:
//                                   0 draws nothing, 1 draws the plain glyph (one instance, the same pixels as `addSet`).
//   strokeMoves                     gather (fly in from all sides), stamp (land one by one in writing order),
//                                   scatter (burst and fall: let p run from 1 to 0). A scene can pass its own StrokeMove.
// Give the batch room: a text in motion takes about 10 instances for each kanji.
import type { GlyphAtlas, GlyphBatch, GlyphRef, HbFont, PathCmd } from './hbtext';
import { progressOf, type Progress, type SetGlyph, type SetText } from './typeset';
import { clamp01, ease, hash } from './util';

/** One part of a glyph. Font units, y up. */
export interface Stroke {
  /** The outline about the centre of the stroke, holes included. */
  cmds: PathCmd[];
  /** The centre of its box in the glyph, and the half size of the box. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Its place in the order of writing, and the number of strokes of the glyph. */
  k: number;
  n: number;
}

type Pt = readonly [number, number];
interface Shape { cmds: PathCmd[]; pts: Pt[]; area: number; x0: number; y0: number; x1: number; y1: number }

/** The corners of a closed contour, curves cut into 6 pieces. */
function corners(cmds: readonly PathCmd[]): Pt[] {
  const out: Pt[] = [];
  let x = 0, y = 0;
  for (const c of cmds) {
    if (c[0] === 'Z') continue;
    if (c[0] === 'M' || c[0] === 'L') out.push([c[1], c[2]]);
    else for (let i = 1; i <= 6; i++) {
      const t = i / 6, u = 1 - t;
      out.push(c[0] === 'Q' ? [u * u * x + 2 * u * t * c[1] + t * t * c[3], u * u * y + 2 * u * t * c[2] + t * t * c[4]]
        : [u * u * u * x + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * y + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6]]);
    }
    [x, y] = out[out.length - 1]!;
  }
  return out;
}

function shapeOf(cmds: PathCmd[]): Shape {
  const pts = corners(cmds);
  let area = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  pts.forEach(([x, y], i) => {
    const [a, b] = pts[(i + 1) % pts.length]!;
    area += (x * b - a * y) / 2;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  });
  return { cmds, pts, area, x0, y0, x1, y1 };
}

/** The share of `pts` inside the polygon. */
const inside = (pts: readonly Pt[], poly: readonly Pt[]) => pts.filter(([x, y]) => {
  let n = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i]!, [bx, by] = poly[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) n = !n;
  }
  return n;
}).length / pts.length;

/** Contours as parts: each solid contour with the holes in it. A hole runs the other way round than the largest contour. */
export function partsOf(contours: readonly PathCmd[][]): PathCmd[][] {
  const all = contours.map(shapeOf).filter((s) => s.area !== 0);
  const way = Math.sign(all.reduce((m, s) => (Math.abs(s.area) > Math.abs(m) ? s.area : m), 0));
  const solids = all.filter((s) => s.area * way > 0), parts = solids.map((s) => [...s.cmds]);
  for (const hole of all.filter((s) => s.area * way < 0)) {
    // the smallest part around it, or the one that holds the most of it
    let best = 0, score = -1;
    solids.forEach((s, i) => {
      const share = inside(hole.pts, s.pts), v = share > 0.9 ? 2 + 1 / Math.abs(s.area) : share;
      if (v > score) { best = i; score = v; }
    });
    parts[best]!.push(...hole.cmds);
  }
  return parts;
}

/** How far strokes may reach over the line between the left and the right half, in all (em). */
const SIDE = 0.2;

/**
 * The order of writing, near enough for motion: the left half before the right one, or the top before the bottom, where a
 * line parts the strokes, and in a part that no line parts from the top left down. A line may pass through the tips of
 * strokes, as in a radical that reaches under its neighbour. (The true order of a kanji is not in a font.)
 */
function writingOrder(boxes: readonly Shape[], em: number): number[] {
  const sides = [[(s: Shape) => s.x0, (s: Shape) => s.x1, SIDE], [(s: Shape) => -s.y1, (s: Shape) => -s.y0, 0.06]] as const;
  const tall = (ids: number[]) => Math.max(...ids.map((i) => boxes[i]!.y1)) - Math.min(...ids.map((i) => boxes[i]!.y0));
  const walk = (ids: number[]): number[] => {
    if (ids.length < 2) return ids;
    let best = 1, cut: [number[], number[]] | null = null;
    for (const [lo, hi, tips] of sides) {
      for (const v of ids.flatMap((i) => [lo(boxes[i]!), hi(boxes[i]!)])) {
        const a = ids.filter((i) => lo(boxes[i]!) + hi(boxes[i]!) < 2 * v), b = ids.filter((i) => !a.includes(i));
        if (!a.length || !b.length || (tips === SIDE && Math.min(tall(a), tall(b)) < 0.7 * tall(ids))) continue;
        // what sticks out over the line. With nothing over it, the wider gap is the better line
        const over = a.reduce((n, i) => n + Math.max(0, hi(boxes[i]!) - v), 0) + b.reduce((n, i) => n + Math.max(0, v - lo(boxes[i]!)), 0);
        const cost = (over > 0 ? over : Math.max(...a.map((i) => hi(boxes[i]!))) - Math.min(...b.map((i) => lo(boxes[i]!)))) / (tips * em);
        if (cost < best) { best = cost; cut = [a, b]; }
      }
    }
    if (cut) return [...walk(cut[0]), ...walk(cut[1])];
    const key = (s: Shape) => 0.5 * s.x0 - s.y1;
    return [...ids].sort((a, b) => key(boxes[a]!) - key(boxes[b]!));
  };
  return walk(boxes.map((_, i) => i));
}

const moved = (c: PathCmd, dx: number, dy: number): PathCmd => c.map((v, i) => (i === 0 ? v : (v as number) + (i % 2 ? dx : dy))) as PathCmd;

const cache = new WeakMap<HbFont, Map<string, Stroke[]>>();
const keyOf = (gid: number, vars?: Record<string, number>) => `${gid}:${vars ? Object.keys(vars).sort().map((k) => `${k}=${vars[k]}`).join() : ''}`;

/** The strokes of a glyph, in an order close to the order of writing. */
export function glyphStrokes(font: HbFont, gid: number, vars?: Record<string, number>): Stroke[] {
  let m = cache.get(font);
  if (!m) cache.set(font, (m = new Map()));
  const key = keyOf(gid, vars);
  let r = m.get(key);
  if (!r) {
    const shapes = partsOf(font.contours(gid, vars)).map(shapeOf);
    r = writingOrder(shapes, font.upem).map((i, k, a): Stroke => {
      const s = shapes[i]!, cx = Math.round((s.x0 + s.x1) / 2), cy = Math.round((s.y0 + s.y1) / 2);
      return { cmds: s.cmds.map((c) => moved(c, -cx, -cy)), cx, cy, rx: (s.x1 - s.x0) / 2, ry: (s.y1 - s.y0) / 2, k, n: a.length };
    });
    m.set(key, r);
  }
  return r;
}

const atlasRefs = new WeakMap<GlyphAtlas, Map<string, GlyphRef[]>>();
function refsOf(atlas: GlyphAtlas, font: HbFont, gid: number, vars: Record<string, number> | undefined, strokes: readonly Stroke[]): GlyphRef[] {
  let m = atlasRefs.get(atlas);
  if (!m) atlasRefs.set(atlas, (m = new Map()));
  const key = `${font.id}:${keyOf(gid, vars)}`;
  let r = m.get(key);
  if (!r) m.set(key, (r = strokes.map((s) => atlas.refPath(`stroke:${key}:${s.k}`, s.cmds, font.upem))));
  return r;
}

/** What a move knows about one stroke at a time. */
export interface StrokeAt {
  /** How far this stroke has come: 0 away, 1 in its place. */
  q: number;
  stroke: Stroke;
  glyph: SetGlyph;
  /** From the centre of the glyph to the stroke (em, y down). */
  ux: number;
  uy: number;
  /** A random number in [-1, 1), the same in every frame. Another `j` gives another number. */
  rnd: (j: number) => number;
}
/** Where a stroke is, from its place in the glyph: em of the glyph (y down), radians, a size factor. */
export interface StrokePose { dx?: number; dy?: number; rot?: number; scale?: number; alpha?: number }
export type StrokeMove = (s: StrokeAt) => StrokePose;

export const strokeMoves: Record<'gather' | 'stamp' | 'scatter', StrokeMove> = {
  /** The strokes fly in from all sides, turn into place and settle with a small overshoot. */
  gather: ({ q, ux, uy, rnd }) => {
    const e = 1 - ease.outBack(q, 1.2);
    return { dx: e * (ux * 1.5 + rnd(1) * 0.45), dy: e * (uy * 1.5 + rnd(2) * 0.45), rot: e * rnd(3) * 1.4, alpha: clamp01(q * 5) };
  },
  /** The strokes land one by one, from a little above and a little large. */
  stamp: ({ q, rnd }) => {
    const e = 1 - ease.outCubic(q);
    return { dy: -0.22 * e, rot: 0.25 * e * rnd(1), scale: 1 + 0.45 * e, alpha: clamp01(q * 4) };
  },
  /** The glyph bursts and its strokes fall. Let p run from 1 to 0. */
  scatter: ({ q, ux, uy, rnd }) => {
    const u = 1 - q, out = ease.outCubic(u);
    return { dx: out * (ux * 1.3 + rnd(1) * 0.35), dy: out * (uy * 0.9 - 0.25 + rnd(2) * 0.25) + 1.5 * u * u, rot: u * rnd(3) * 2.6, alpha: clamp01((1 - u) * 3) };
  },
};

export interface AddStrokesOpts {
  /** Where the origin of the SetText stands (px). */
  x: number;
  y: number;
  color: [number, number, number];
  alpha?: number;
  /** How far each glyph is together. On the sung times: `sungAt(charStarts(writtenParts(line)), f.t, 0.4, 0.2)`. */
  p: Progress;
  /** Default `strokeMoves.gather`. */
  move?: StrokeMove;
  /** How much later the last stroke starts than the first, as a share of the time of the glyph (0..1, default 0.5). */
  lag?: number;
  /** Another number gives other random directions. */
  seed?: number;
}

/** Adds a text of `setType` with its glyphs taken apart into strokes. */
export function addStrokes(batch: GlyphBatch, set: SetText, o: AddStrokesOpts) {
  const font = set.font;
  if (!font) throw new Error('addStrokes: the text must be set in an HbFont (setType)');
  const move = o.move ?? strokeMoves.gather, lag = clamp01(o.lag ?? 0.5), alpha = o.alpha ?? 1, seed = o.seed ?? 1;
  for (const g of set.glyphs) {
    const p = progressOf(o.p, g);
    if (p <= 0) continue;
    if (p >= 1) {
      batch.add(batch.atlas.ref(font, g.gid, set.vars), { x: o.x + g.x, y: o.y + g.y, size: g.size, color: o.color, alpha });
      continue;
    }
    const strokes = glyphStrokes(font, g.gid, set.vars), refs = refsOf(batch.atlas, font, g.gid, set.vars, strokes), s = g.size / font.upem;
    strokes.forEach((stroke, k) => {
      const late = stroke.n > 1 ? (lag * k) / (stroke.n - 1) : 0, q = lag < 1 ? clamp01((p - late) / (1 - lag)) : +(p >= late);
      if (q <= 0) return;
      const x = g.x + stroke.cx * s, y = g.y - stroke.cy * s;
      const m: StrokePose = q >= 1 ? {} : move({ q, stroke, glyph: g, ux: (x - g.cx) / g.size, uy: (y - g.cy) / g.size, rnd: (j) => hash(seed, g.k, k, j) * 2 - 1 });
      batch.add(refs[k]!, { x: o.x + x + (m.dx ?? 0) * g.size, y: o.y + y + (m.dy ?? 0) * g.size, size: g.size * (m.scale ?? 1), rot: m.rot, color: o.color, alpha: alpha * (m.alpha ?? 1) });
    });
  }
}
