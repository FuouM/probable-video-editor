// Figures in a place, on a page of dots (`dotpage`): the light of the lamps, a shadow on the floor and a mirror image in a wet one, for
// one figure or for a crowd.
//
// An actor is a function that draws something with its feet at (x, y). `DotCast.cut` draws it on a page of its own and takes its dots,
// so light, shadow and mirror work for all that a page can draw, and no actor has to know the place.
//   DotCast      cut, stand (one actor in a place) and troupe (many, from the back to the front).
//   lightOn, putCut, castShadow, castMirror   the steps on their own, for a scene that has its own order of drawing.
import { DotPage, abgr, toward, type DotPoint } from './dotpage';
import { hypot } from './util';

/** Draws a figure or a thing with its feet at (x, y), and can say where its hands are. */
export type DotActor<P extends DotPage = DotPage> = (p: P, x: number, y: number) => { hands: readonly [DotPoint, DotPoint] } | void;

/** The room for one actor, in dots from its feet: to each side, up and down. */
export interface CutBox { readonly x: number; readonly up: number; readonly down: number }

/** The dots of one actor in its box. 0 is empty. The hands are measured from the feet. */
export interface Cutout { box: CutBox; dots: Uint32Array; hands: readonly [DotPoint, DotPoint] | null }

/** A lamp of the place, or the moon. */
export interface Lamp {
  /** Where it is on the page. A lamp that is far away (`r` left out) lights everybody the same. */
  at: DotPoint; color: string; r?: number;
  /** How strong it is on the side that looks to it (default 0.6). */
  k?: number;
}
export interface Air {
  lamps: readonly Lamp[];
  /** The colour of the air: everybody goes toward it by `k`, and more at the back. */
  air?: { color: string; k: number; back?: number };
  /** The side away from the light goes toward this colour (default a dark blue). */
  dark?: string;
}
export interface Shade {
  color?: string; k?: number;
  /** Dots to the side for each dot of height, and how long it is: 0.5 is half as long as the figure. Below 0 it falls away from us. */
  lean?: number; long?: number;
}
export interface Wet {
  color?: string; k?: number;
  /** Its length, 1 is as long as the figure. */
  long?: number;
  /** Dots that the water moves it. */
  wave?: number;
  /** Only here is the floor wet. */
  where?: (x: number, y: number) => boolean;
}
/** A place that figures stand in. */
export interface Place extends Air {
  shade?: Shade | false; wet?: Wet;
  /** The rows of the floor from the back to the front, for the air. */
  floor?: DotPoint;
}
/** One of a troupe. The feet decide who is in front. */
export interface DotPlayer<P extends DotPage = DotPage> {
  actor: DotActor<P>; x: number; y: number;
  /** Nothing of the place falls on it: a lamp, a screen. */
  plain?: boolean;
  /** No shadow and no mirror, for one on the water or in the air. */
  loose?: boolean;
  /** Dots that it is over the floor, so its shadow stays below. */
  air?: number;
}

/** The empty dots round a drawing in `lightOn`: it looks 3 dots far. */
const EDGE = 3;
let around = new Uint8Array(0);

/** Light on a figure as a pixel artist puts it: the row of dots next to the outline on the side of the lamp takes its colour, the next row
 *  takes a little of it, and the row on the other side gets dark. The outline itself warms up toward the lamp. `back` (0..1) is how far
 *  at the back of the place it stands. */
export function lightOn(c: Cutout, x: number, y: number, { lamps, air, dark = '#14102c' }: Air, back = 0): Cutout {
  const { dots, box } = c, cw = box.x * 2, ch = box.up + box.down, out = new Uint32Array(dots), night = abgr(dark);
  // the drawing with an empty edge of EDGE dots, so that a look past its side needs no test
  const W = cw + EDGE * 2;
  if (around.length < W * (ch + EDGE * 2)) around = new Uint8Array(W * (ch + EDGE * 2));
  const full = around;
  let top = ch, end = 0, left = cw, right = 0;
  for (let j = 0; j < ch; j++) for (let i = 0, n = j * cw, q = (j + EDGE) * W + EDGE; i < cw; i++, n++, q++) {
    if (!dots[n]) {
      full[q] = 0;
      continue;
    }
    full[q] = 1;
    if (j < top) top = j;
    end = j + 1;
    if (i < left) left = i;
    if (i >= right) right = i + 1;
  }
  full.fill(0, 0, EDGE * W);
  full.fill(0, (ch + EDGE) * W, (ch + EDGE * 2) * W);
  for (let j = EDGE; j < ch + EDGE; j++) for (let i = 0; i < EDGE; i++) full[j * W + i] = full[(j + 1) * W - 1 - i] = 0;
  if (air) {
    const to = abgr(air.color), k = air.k + (air.back ?? 0) * back;
    for (let n = 0; n < out.length; n++) if (out[n]) out[n] = toward(out[n]!, to, k);
  }
  for (const l of lamps) {
    const dx = l.at[0] - x, dy = l.at[1] - (y - 18), far = hypot(dx, dy) || 1;
    const k = (l.k ?? 0.6) * (l.r === undefined ? 1 : Math.max(0, 1 - far / l.r) ** 0.8);
    if (k < 0.04) continue;
    const sx = Math.abs(dx) > far * 0.38 ? Math.sign(dx) : 0, sy = Math.abs(dy) > far * 0.5 ? Math.sign(dy) : 0, ink = abgr(l.color);
    if (!sx && !sy) continue;
    // one dot toward the lamp, on the row and down the column. Without a side to look at, a dot looks at itself, and it is there
    const a = sx, b = sy * W;
    for (let j = top; j < end; j++) for (let i = left, n = j * cw + left, q = (j + EDGE) * W + EDGE + left; i < right; i++, n++, q++) {
      if (!full[q]) continue;
      const u = !full[q + a] || !full[q + b] ? 0.2 : !full[q + a * 2] || !full[q + b * 2] ? 1 : !full[q + a * 3] || !full[q + b * 3] ? 0.28 : 0;
      if (u) out[n] = toward(out[n]!, ink, u * k);
      else if (sx && !full[q - a * 2] && full[q - a]) out[n] = toward(out[n]!, night, 0.3 * k);
    }
  }
  return { ...c, dots: out };
}

/** Puts a figure on the page with its feet at (x, y). */
export function putCut(p: DotPage, { box, dots }: Cutout, x: number, y: number): void {
  const cw = box.x * 2, ch = box.up + box.down;
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < ch; j++) {
    const b = y - box.up + j;
    if (b < 0 || b >= p.h) continue;
    for (let i = 0; i < cw; i++) {
      const v = dots[j * cw + i]!, a = x - box.x + i;
      if (v && a >= 0 && a < p.w) p.dots[b * p.w + a] = v;
    }
  }
}

/** The shadow of a figure on the floor. It is the figure itself, laid flat, with hard edges. */
export function castShadow(p: DotPage, { box, dots }: Cutout, x: number, y: number, { color = '#0c0a20', k = 0.45, lean = 0.5, long = 0.4 }: Shade = {}): void {
  const cw = box.x * 2, ink = abgr(color), n = Math.floor(box.up * Math.abs(long)), dir = long < 0 ? -1 : 1;
  x = Math.round(x);
  y = Math.round(y);
  for (let q = 0; q < n; q++) {
    const up = Math.floor((q + 0.5) / Math.abs(long)), b = y + dir * q, row = box.up - up;
    if (b < 0 || b >= p.h) continue;
    const dx = Math.round(lean * up);
    for (let i = 0; i < cw; i++) {
      const a = x - box.x + i + dx;
      if (dots[row * cw + i] && a >= 0 && a < p.w) p.dots[b * p.w + a] = toward(p.dots[b * p.w + a]!, ink, k * (1 - 0.35 * (q / n)));
    }
  }
}

/** The figure upside down in a wet floor at the time `t`: broken by small waves, and weaker with each row. */
export function castMirror(p: DotPage, { box, dots }: Cutout, x: number, y: number, t: number, { color = '#141030', k = 0.42, long = 0.5, wave = 1, where }: Wet = {}): void {
  const cw = box.x * 2, ink = abgr(color), n = Math.floor(box.up * long);
  x = Math.round(x);
  y = Math.round(y);
  for (let q = 1; q < n; q++) {
    const b = y + q, row = box.up - Math.floor(q / long);
    if (b >= p.h || row < 0 || b % 4 === 0) continue;
    const dx = Math.round(Math.sin(b * 1.3 + Math.floor(t * 6) * 0.4) * wave * (0.5 + q * 0.06));
    for (let i = 0; i < cw; i++) {
      const v = dots[row * cw + i]!, a = x - box.x + i + dx;
      if (!v || a < 0 || a >= p.w || b < 0 || (where && !where(a, b))) continue;
      p.dots[b * p.w + a] = toward(p.dots[b * p.w + a]!, toward(v, ink, 0.35), k * (1 - q / n));
    }
  }
}

/** A shadow goes away from the strongest lamp near it: the `lean` of a shadow at `x`. */
export function leanOf(lamps: readonly Lamp[], x: number): number {
  let best = 0, k = 0;
  for (const l of lamps) {
    const d = x - l.at[0], q = (l.k ?? 0.6) * (l.r === undefined ? 0.5 : Math.max(0, 1 - Math.abs(d) / l.r));
    if (q > k) {
      k = q;
      best = Math.max(-0.9, Math.min(0.9, d / 60));
    }
  }
  return best;
}

/** Draws actors in a place. `make` gives the page that they are cut on: a page of the class that the actors draw on, larger than the box. It
 *  is made with the first actor. */
export class DotCast<P extends DotPage & { t: number }> {
  private stage: P | null = null;
  constructor(private readonly make: () => P, readonly box: CutBox = { x: 48, up: 72, down: 8 }) {}

  /** Draws an actor alone at the time `t`, and gives its dots. It is no wider and no higher than the box. */
  cut(t: number, actor: DotActor<P>): Cutout {
    const { box } = this, s = (this.stage ??= this.make()), cw = box.x * 2, ch = box.up + box.down;
    const fx = s.w >> 1, fy = Math.min(s.h - box.down, Math.max(box.up, Math.round((s.h * 2) / 3))), corner = (fy - box.up) * s.w + fx - box.x;
    s.t = t;
    for (let j = 0; j < ch; j++) s.dots.fill(0, corner + j * s.w, corner + j * s.w + cw);
    const held = actor(s, fx, fy), dots = new Uint32Array(cw * ch), at = ([x, y]: DotPoint): DotPoint => [x - fx, y - fy];
    for (let j = 0; j < ch; j++) dots.set(s.dots.subarray(corner + j * s.w, corner + j * s.w + cw), j * cw);
    return { box, dots, hands: held ? [at(held.hands[0]), at(held.hands[1])] : null };
  }

  /** One actor in a place, for a scene that has its own order of drawing. A place without `shade` gives no shadow here. */
  stand(p: P, x: number, y: number, actor: DotActor<P>, place: Place): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < -this.box.x || x > p.w + this.box.x) return;
    const c = lightOn(this.cut(p.t, actor), x, y, place);
    if (place.wet) castMirror(p, c, x, y, p.t, place.wet);
    if (place.shade) castShadow(p, c, x, y, { lean: leanOf(place.lamps, x), ...place.shade });
    putCut(p, c, x, y);
  }

  /** Draws all of them at `p.t`: first the mirrors and the shadows, then the figures from the back to the front. */
  troupe(p: P, players: readonly DotPlayer<P>[], place: Place): void {
    const { floor = [110, p.h], shade, wet } = place, edge = this.box.x;
    const all = players.filter((q) => q.x > -edge && q.x < p.w + edge).sort((a, b) => a.y - b.y).map((q) => {
      const c = this.cut(p.t, q.actor), back = Math.min(1, Math.max(0, (floor[1] - q.y) / (floor[1] - floor[0])));
      return { ...q, c: q.plain ? c : lightOn(c, q.x, q.y - (q.air ?? 0), place, back) };
    });
    if (wet) for (const q of all) if (!q.loose) castMirror(p, q.c, q.x, q.y, p.t, wet);
    if (shade !== false) for (const q of all) if (!q.loose && !q.plain) castShadow(p, q.c, q.x, q.y, { ...shade, ...(shade?.lean === undefined && { lean: leanOf(place.lamps, q.x) }) });
    for (const q of all) putCut(p, q.c, q.x, q.y - (q.air ?? 0));
  }
}
