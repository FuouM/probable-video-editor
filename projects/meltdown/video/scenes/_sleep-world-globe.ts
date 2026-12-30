// "Sleep", 5:00 to 5:15: the small round world with her city on it (the director: "zoom from inside room -> apartment complex -> the world"). It is one place,
// drawn as pages of dots for five distances. All of it is in the units of the houses of the morning (_sleep-morning-house.ts): her window is 80 units
// wide. The world is a ball with the radius R, and her house stands on its top. We look at the ball from the side, so a thing that stands
// more to the front is lower on the page and leans to its own side of the ball.
//   near     0.16 dots for a unit: the houses round hers. Two pages: what is behind her house, and what is before it
//   city     0.04
//   town     0.0224
//   coast    0.0125: the whole ball
//   half     0.0125 / 1.75
//   world    0.0125 / 3.5
// Each page is the same drawing at another size, and only her house is made from the page before (`Shrink`). So a thing that is on two pages has the same shape
// and the same place on both. From the town on, a house is plain: a wall, a side in the shade and a light roof, in whole dots, so that the city is sharp from far (the director).
import { inDepth } from '@pve/engine/dotdepth';
import { DotPage, abgr, blend } from '@pve/engine/dotpage';
import { Hand, W, H, dither, hash, lerp, mix, pickOf } from './_sleep-kit';
import { DotShrink } from '@pve/engine/dotscale';
import { near, type Now } from './_sleep-morning-house';
import { hypot } from '@pve/engine/util';

export const R = 15000;
/** The point of the ground under the middle of her house. */
export const GROUND = { x: 624, y: 900 } as const;
/** A page: its size, the dots for one unit, and where the middle of the ball is on it. */
export interface Spec { w: number; h: number; s: number; cx: number; cy: number }
export const NEAR: Spec = { w: 1400, h: 696, s: 0.16, cx: 700, cy: 2683.2 }, CITY: Spec = { w: 1120, h: 416, s: 0.04, cx: 560, cy: 684.8 }, TOWN: Spec = { w: 628, h: 330, s: (0.04 * 628) / 1120, cx: 314, cy: (684.8 * 628) / 1120 }, COAST: Spec = { w: 441, h: 441, s: 0.0125, cx: 220, cy: 222 }, HALF: Spec = { w: 252, h: 252, s: 0.0125 / 1.75, cx: 220 / 1.75, cy: 222 / 1.75 }, WORLD: Spec = { w: 126, h: 126, s: 0.0125 / 3.5, cx: 220 / 3.5, cy: 222 / 3.5 };
/** The pages from the city to the world, each about half as large as the one before. */
export const LEVELS: readonly Spec[] = [CITY, TOWN, COAST, HALF, WORLD];
/** Where the page before lies on a page. */
const IN_CITY = { x: 385, y: 14, w: 350, h: 174 } as const, IN_TOWN = { x: 0, y: 0, w: 628, h: 233 } as const, IN_COAST = { x: 45, y: 8, w: 350, h: 130 } as const;
/** The railway goes through the city on arches, this far to the front of her house. Its rails are RAIL units high. */
export const TRACK = 640, RAIL = 118;
/** The big wheel and the lighthouse of the harbour: where they stand (as `Thing`), and in units over their feet the hub of the wheel and the lamp. What moves on them is drawn
 *  by the shader of the ball (_sleep-world-view.ts), in the dots of the page that is shown. So it is a part of them at every size (the director: it did not stay with them). */
export const WHEEL = { x: -7350, d: 700, r: 560, hub: 700 } as const, LIGHTHOUSE = { x: -9050, d: 420, lamp: 990 } as const;
/** The middle of the river at `x` units to the right of her house. */
const riverAt = (x: number) => 1230 + 150 * Math.sin(x / 1700 + 0.6);
/** The city goes this far to each side, as an angle. On the left it ends at the harbour. */
const LEFT = -0.45, RIGHT = 0.47;

// ---- the ground ---------------------------------------------------------------------------------------------------------------------
/** The last square of the net of each `seed` (0 to 255), with its four corners: the next dot is nearly always in the same one. */
const netI = new Float64Array(256).fill(NaN), netJ = new Float64Array(256), net = new Float64Array(1024);
const value = (x: number, y: number, seed: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), n = seed * 4; if (netI[seed] !== i || netJ[seed] !== j) { netI[seed] = i; netJ[seed] = j; net[n] = hash(i, j, seed); net[n + 1] = hash(i + 1, j, seed); net[n + 2] = hash(i, j + 1, seed); net[n + 3] = hash(i + 1, j + 1, seed); } return lerp(lerp(net[n]!, net[n + 1]!, a), lerp(net[n + 2]!, net[n + 3]!, a), b) * 2 - 1; };
const rough = (a: number, b: number, seed: number) => value(a * 5, b * 5, seed) * 0.6 + value(a * 13, b * 13, seed + 1) * 0.28 + value(a * 37, b * 37, seed + 2) * 0.12;
/** The lands: middle and size, in parts of the radius, the first one with her city. */
const LANDS = [[0.2, 0.86, 0.69, 0.42], [0.46, -0.36, 0.36, 0.27], [-0.56, -0.02, 0.17, 0.1], [-0.26, -0.58, 0.24, 0.12], [-0.04, 0.16, 0.09, 0.05], [0.78, 0.2, 0.09, 0.07]] as const;
/** How far in the land a place is: over 0 is land. And which land it is. */
function landAt(a: number, b: number): { in: number; which: number } {
  let best = -9, which = 0; for (let i = 0; i < LANDS.length; i++) { const [x, y, w, h] = LANDS[i]!, q = 1 - hypot((a - x) / w, (b - y) / h); if (q > best) { best = q; which = i; } } return { in: best > -0.5 ? best + rough(a, b, 71) * 0.24 : best, which };
}
const INK = Object.fromEntries(Object.entries({ deep: '#3f7cc8', sea: '#4c94d8', shallow: '#68b4e4', lagoon: '#94d8ec', foam: '#e8f8ff', sand: '#f6dfae', sand2: '#e8c890', grass: '#98cc78', grass2: '#84bc6c', wood: '#5fa066', wood2: '#4c8a5c', field: '#d8d880', field2: '#b8d078', field3: '#eccb7c', street: '#cfc4bc', street2: '#beb2b4', green: '#8cc078', desert: '#f0cc90', desert2: '#e0b078', ice: '#f4faff', ice2: '#d4e4f8', river: '#64acdc', river2: '#a0d8f0' }).map(([n, c]) => [n, abgr(c)])) as Record<string, number>;
/** The colour of the ground at the place (a, b) of the disc, -1 to 1 with b up. (i, j) is the dot, and `x` and `d` are the units to the right of her house and to the front. */
function groundAt(a: number, b: number, x: number, d: number, i: number, j: number): number {
  const ang = x / R, inCity = ang > LEFT && ang < RIGHT && d < 4500 * Math.sqrt(Math.max(0, 1 - (ang / 0.52) ** 2)) + value(x / 700, 3, 77) * 420 + value(x / 230, 4, 78) * 160;
  if (inCity && d < 2600) { const r = d - riverAt(x); if (Math.abs(r) < 92) return Math.abs(r) > 74 ? INK.sand! : hash(Math.floor(x / 90), Math.floor(d / 26), 5) < 0.2 ? INK.river2! : INK.river!; }
  const edge = Math.sqrt(Math.max(0, 1 - a * a - b * b));
  if (b < -0.8 + rough(a, b, 91) * 0.12) return dither(i, j, 0.5 + rough(a * 2, b * 2, 92)) ? INK.ice! : INK.ice2!;
  const { in: q, which } = landAt(a, b);
  if (q < 0 && !inCity) { // the sea: shallow at the land, small waves that shine
    const wave = hash(Math.floor(x / 420 + (Math.floor(d / 190) & 1) * 0.5), Math.floor(d / 190), 6) < 0.16 && ((x / 420 + (Math.floor(d / 190) & 1) * 0.5) % 1 + 1) % 1 < 0.45 && ((d / 190) % 1 + 1) % 1 < 0.42; if (q > -0.02) return INK.foam!; if (q > -0.075) return INK.lagoon!; const w = q > -0.16 ? 2 : edge > 0.5 + value(a * 6, b * 6, 81) * 0.3 ? 0 : 1; return wave ? [INK.sea!, INK.shallow!, INK.lagoon!][w]! : w === 2 ? INK.shallow! : w === 1 ? INK.sea! : INK.deep!;
  }
  if (inCity) return hash(Math.floor(x / 260), Math.floor(d / 230), 7) < 0.3 ? INK.green! : (d % 230) > 180 ? INK.street2! : INK.street!;
  if (q < 0.055) return q < 0.02 && dither(i, j, 0.5) ? INK.sand2! : INK.sand!;
  const n = rough(a * 1.7, b * 1.7, 61); if (which === 1 && n + (b + 0.36) * 1.2 < 0.12) return Math.sin(b * 150 + Math.sin(a * 30) * 2) > 0.55 ? INK.desert2! : INK.desert!;
  // fields before the hills, in long pieces
  if (which === 0 && a > 0.4 + n * 0.12 && d > 1500 && d < 5200 && n < 0.16) { const p = Math.floor((x + d * 0.4) / 700), r = Math.floor(d / 430), h = hash(p, r, 8), c = h < 0.3 ? INK.field! : h < 0.55 ? INK.field2! : h < 0.75 ? INK.field3! : INK.grass!; return ((d % 430) + 430) % 430 < 60 ? INK.grass2! : (Math.floor(d / 86) & 1) && h < 0.75 ? blend(c, INK.grass2!, 7) : c; }
  return n > 0.16 ? (dither(i, j, (n - 0.16) * 3) ? INK.wood2! : INK.wood!) : dither(i, j, 0.5 + n * 2) ? INK.grass2! : INK.grass!;
}

// ---- things that stand on it ------------------------------------------------------------------------------------------------------------------
const flat = new DotPage(520, 460);
/** A thing in units, with its foot at (0, 0) and up as positive. A part that is smaller than half a dot is not there. */
class Pen {
  s = 1; seed = 0; /** A drawing for far away. */ plain = false; private ox = 0;
  start(s: number, w: number, h: number) { this.s = s; this.ox = Math.ceil((w * s) / 2) + 2; const a = Math.min(flat.w, this.ox * 2 + 2), b = Math.min(flat.h, Math.ceil(h * s) + 3); for (let y = 0; y < b; y++) flat.dots.fill(0, (flat.h - 1 - y) * flat.w, (flat.h - 1 - y) * flat.w + a); return { ox: this.ox, w: a, h: b }; }
  box(x: number, y: number, w: number, h: number, c: string) { const { s } = this, a = Math.round(x * s), b = Math.round((x + w) * s), d = Math.round(y * s), e = Math.round((y + h) * s); if (b > a && e > d) flat.rect(this.ox + a, flat.h - e, b - a, e - d, c); }
  /** A box that has at least one dot. */
  bit(x: number, y: number, w: number, h: number, c: string) { const { s } = this; flat.rect(this.ox + Math.round(x * s), flat.h - Math.round(y * s) - Math.max(1, Math.round(h * s)), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c); }
  /** Rows from `y` up: `side(u)` gives the left and the right edge at the part u of the height. */
  rows(y: number, h: number, side: (u: number) => readonly [number, number], c: string | ((u: number, v: number, x: number, y: number) => string)) { const { s } = this, a = Math.round(y * s), n = Math.round((y + h) * s) - a; for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, [l, r] = side(u), x0 = Math.round(l * s), x1 = Math.round(r * s); if (typeof c === 'string') flat.rect(this.ox + x0, flat.h - 1 - a - j, x1 - x0, 1, c); else for (let i = x0; i < x1; i++) flat.dot(this.ox + i, flat.h - 1 - a - j, c(u, (i - x0 + 0.5) / (x1 - x0), i, j)); } }
  /** A round thing. The light comes from the upper right. */
  ball(x: number, y: number, r: number, c: string, hi: string, lo: string) { const { s } = this, q = r * s; if (q < 0.9) { this.bit(x - r, y - r, r * 2, r * 2, c); return; } const X = x * s, Y = y * s; for (let j = Math.floor(Y - q); j <= Y + q; j++) for (let i = Math.floor(X - q); i <= X + q; i++) { const u = (i + 0.5 - X) / q, v = (j + 0.5 - Y) / q; if (u * u + v * v < 1 + (hash(i, j, this.seed) - 0.5) * 0.3) flat.dot(this.ox + i, flat.h - 1 - j, u + v > 0.55 ? hi : u + v < -0.5 ? lo : c); } }
}
const pen = new Pen();
/** Where a thing stands on the page: its foot, its turn, how much it is pressed down, and the box of dots that it can touch, `room` dots wider than it is. */
function spot(p: DotPage, { s, cx, cy }: Spec, x: number, d: number, w: number, h: number, room: number) {
  const a = x / R, far = R - d, sin = Math.sin(a), cos = Math.cos(a), px = cx + far * s * sin, py = cy - far * s * cos, up = Math.max(0.35, far / R), hw = (w * s) / 2 + room, hh = h * s * up + room;
  return { sin, cos, px, py, up, x0: Math.max(0, Math.floor(Math.min(px - hw * cos, px - hw * cos + hh * sin))), x1: Math.min(p.w - 1, Math.ceil(Math.max(px + hw * cos, px + hw * cos + hh * sin))), y0: Math.max(0, Math.floor(py - hh * cos - hw * Math.abs(sin))), y1: Math.min(p.h - 1, Math.ceil(py + hw * Math.abs(sin) + 1)) };
}
/** Puts a thing on the page: `x` is its way round the ball from her house, `d` how far to the front, `w` and `h` its size in units. */
function stand(p: DotPage, q: Spec, x: number, d: number, w: number, h: number, draw: (p: Pen) => void, tone?: (v: number) => number) {
  const { sin, cos, px, py, up, x0, x1, y0, y1 } = spot(p, q, x, d, w, h, 2); if (x0 > x1 || y0 > y1) return;
  const f = pen.start(q.s, w, h); draw(pen);
  for (let y = y0; y <= y1; y++) for (let i = x0; i <= x1; i++) { const dx = i + 0.5 - px, dy = y + 0.5 - py, u = Math.floor(dx * cos + dy * sin + f.ox), v = Math.floor((dx * sin - dy * cos) / up); if (u < 0 || v < 0 || u >= f.w || v >= f.h) continue; const c = flat.dots[(flat.h - 1 - v) * flat.w + u]!; if (c) p.dots[y * p.w + i] = tone ? tone(c) : c; }
}
/** A house on a page for far away: it is drawn four times as fine, and each dot of the page takes the colour that covers the most of it, or none when less than half
 *  of it is covered. So a house has the same place, size and shape on all pages, right to half a dot. */
function house(p: DotPage, q: Spec, x: number, d: number, w: number, h: number, draw: (p: Pen) => void, tone?: (v: number) => number) {
  const { sin, cos, px, py, up, x0, x1, y0, y1 } = spot(p, q, x, d, w, h, 1); if (x0 > x1 || y0 > y1) return;
  const f = pen.start(q.s * 4, w, h); draw(pen);
  for (let y = y0; y <= y1; y++) for (let i = x0; i <= x1; i++) {
    let many = 0, full = 0; for (let k = 0; k < 16; k++) { const dx = i + ((k & 3) + 0.5) / 4 - px, dy = y + ((k >> 2) + 0.5) / 4 - py, u = Math.floor((dx * cos + dy * sin) * 4 + f.ox), v = Math.floor(((dx * sin - dy * cos) / up) * 4); if (u < 0 || v < 0 || u >= f.w || v >= f.h) continue; const c = flat.dots[(flat.h - 1 - v) * flat.w + u]!; if (!c) continue; full++; let j = 0; while (j < many && inks[j] !== c) j++; if (j === many) { inks[many] = c; votes[many++] = 1; } else votes[j]!++; }
    if (full < 8) continue; let best = 0; for (let j = 1; j < many; j++) if (votes[j]! > votes[best]!) best = j; const c = inks[best]!; p.dots[y * p.w + i] = tone ? tone(c) : c;
  }
}
const inks = new Uint32Array(16), votes = new Uint8Array(16);
const LINE = '#6c4c68', HAZE = '#ecb8b4', PAINTS = [['#f8e0c4', '#e4c0a8'], ['#e6e0ee', '#c8bed8'], ['#f0b8a0', '#d49488'], ['#f6e8d0', '#dcc4b0'], ['#d8e6ea', '#b0c4d4'], ['#f4cca8', '#d8a490'], ['#ecd0dc', '#ccaac4'], ['#d2e6d8', '#a8c8bc'], ['#fcecb8', '#e4c894'], ['#e89c88', '#c87c7c']] as const;
const ROOFS = [['#e0705c', '#b85458', '#f49c7c'], ['#e8945c', '#c07050', '#fcc084'], ['#6490b8', '#4c709c', '#90b8d8'], ['#6cac98', '#50887c', '#9cd0b4'], ['#b8749c', '#905880', '#dca0c0'], ['#8c80c0', '#6c609c', '#b4a8dc']] as const, GLASS = ['#8cc8e4', '#6ca4d0', '#c8ecf4', '#fff0b4', '#5c84b4', '#a8dcec', '#f8c8c0'] as const;
const thick = (p: Pen) => (p.s > 0.03 ? Math.max(6, 1 / p.s) : 0);
/** The edge of a house. From near it is a thin dark line. A page of the city has only whole dots for it, so there it is soft. */
const edgeOf = (p: Pen, low: string) => (p.s > 0.1 ? LINE : mix(LINE, low, 0.2));
/** The mean of the colours of all panes, and the wall of a house from far: it has the colour that the wall and its windows have together from near. */
const PANE = '#a4bcd0', wallOf = (wall: string, low: string, panes: number) => mix(mix(wall, low, 0.14), PANE, panes);
/** A house from far, drawn in quarters of a dot (`house`): the same shape as from near. While there is a place for them, it has windows and a soft edge, in whole dots. */
function far(p: Pen, x: number, w: number, h: number, wall: string, low: string, seed: number, side: number, floors: number) {
  const dot = 4 / p.s, fine = p.s > 0.07, l = fine ? dot * 0.8 : 0, rows = floors > 2 && fine; if (fine) p.box(x, 0, w, h, mix(LINE, low, 0.42)); p.box(x + l, 0, w - l * 2, h - l, wallOf(wall, low, rows ? 0.08 : 0.2)); p.box(x + l, 0, fine ? w * side : Math.max(dot, w * 0.2), h - l, fine ? low : mix(low, LINE, 0.48)); p.box(x + l, h - l - dot * 0.75, w - l * 2, dot * 0.75, mix(wall, '#ffffff', fine ? 0.45 : 0.2));
  if (rows) for (let j = 0, y = dot; y < h - 2.5 * dot; y += 2 * dot, j++) for (let i = 0, a = x + l + w * side + dot * 0.4; a < x + w - l - dot * 0.8; a += 2 * dot, i++) p.box(a, y, dot, dot, pickOf(GLASS, hash(i, j, seed)));
}
/** A block of flats. A floor is 75 units high and a window has 100, so on each page they have whole dots. */
function block(p: Pen, seed: number, cols: number, floors: number) {
  const w = cols * 100 + 24, h = floors * 75 + 26, x = -w / 2, [wall, low] = pickOf(PAINTS, hash(seed, 11)), LINE = edgeOf(p, low), light = mix(wall, '#ffffff', 0.55), kind = Math.floor(hash(seed, 12) * 4), l = thick(p);
  if (p.s > 0.02) { // the roof: a tank, the house of the stairs, an aerial, a garden, a sign
    const q = Math.floor(hash(seed, 13) * 6), a = x + w * (0.2 + hash(seed, 14) * 0.4); if (q === 0) { p.box(a, h, 90, 95, LINE); p.box(a + l, h + 20, 90 - l * 2, 75 - l, '#b8d8e4'); } else if (q === 1) { p.box(a, h, 110, 65, LINE); p.box(a + l, h, 110 - l * 2, 65 - l, wall); } else if (q === 2) for (let i = 0; i < cols; i++) p.ball(x + 60 + i * 100, h + 20, 38, '#7cbc6c', '#a8dc88', '#5c9c60'); else if (q === 3) { p.bit(a, h, 7, 130, LINE); p.bit(a - 34, h + 105, 75, 7, LINE); p.bit(a - 22, h + 75, 50, 7, LINE); } else if (q === 4 && cols > 3) { p.box(x + w / 2 - 130, h, 260, 100, LINE); p.box(x + w / 2 - 130 + l, h + 14, 260 - l * 2, 86 - l, pickOf(['#e87888', '#6cb0dc', '#f4c050', '#78c0a0'], hash(seed, 15))); p.box(x + w / 2 - 80, h + 45, 160, 25, '#ffffff'); }
  }
  if (p.plain) { far(p, x, w, h, wall, low, seed, 0.12, floors); return; }
  p.box(x, 0, w, h, l ? LINE : wall); p.box(x + l, 0, w - l * 2, h - l, wall); p.box(x + l, 0, w * 0.1, h - l, low); if (kind === 3) p.box(x + w * 0.62, 0, w * 0.38 - l, h - l, mix(wall, '#ffffff', 0.3)); p.box(x + l, h - l - Math.max(18, l), w - l * 2, Math.max(18, l), light);
  if (p.s > 0.02) for (let j = 0; j < floors; j++) { if (kind !== 1) p.box(x + l, j * 75 + 4, w - l * 2, 9, kind === 0 ? light : low); for (let i = 0; i < cols; i++) { const c = pickOf(GLASS, hash(i, j, seed)), a = x + 32 + i * 100, b = j * 75 + 24; if (kind === 2) { p.box(a - 14, b - 8, 88, 58, low); p.box(a - 14, b - 12, 88, 24, light); p.box(a, b + 12, 60, 34, c); } else { p.box(a - 6, b - 6, 72, 54, low); p.box(a, b, 60, 44, c); if (p.s > 0.1) { p.box(a + 27, b, 7, 44, light); if (hash(i, j, seed + 1) < 0.35) p.box(a, b, 20, 44, pickOf(['#f4a8a0', '#f8dca0', '#a8c8e8', '#ffffff'], hash(i, seed, j + 2))); if (hash(i, j, seed + 3) < 0.2) p.box(a - 4, b - 14, 40, 20, pickOf(['#7cbc6c', '#f49cac', '#ffffff'], hash(i, j, seed + 4))); } } } }
  else p.box(x + w * 0.55, h * 0.25, w * 0.3, h * 0.4, mix(wall, '#7ca8cc', 0.45));
  if (p.s > 0.02) { p.box(-26, 0, 52, 44, LINE); p.box(-18, 0, 36, 38, '#8c6c80'); }
}
/** A small house with a gable. */
function cottage(p: Pen, seed: number, w: number) {
  const [roof, dark, high] = pickOf(ROOFS, hash(seed, 21)), [wall, low] = pickOf(PAINTS, hash(seed, 22)), h = 95 + hash(seed, 23) * 40, l = thick(p), up = 74, x = -w / 2, LINE = edgeOf(p, low); if (hash(seed, 24) < 0.4) { p.box(w * 0.18, h, 26, up + 8, dark); }
  p.box(x + 10, 0, w - 20, h, l ? LINE : wall); p.box(x + 10 + l, 0, w - 20 - l * 2, h, wall); p.box(x + 10 + l, 0, 24, h, low);
  p.rows(h - 8, up, (u) => [x - 8 + u * w * 0.36, -x + 8 - u * w * 0.36], (u, v) => (u < 0.16 ? dark : v > 0.6 ? high : v < 0.12 ? dark : roof)); if (p.s > 0.02) { p.box(x + 38, 34, 52, 40, low); p.box(x + 44, 38, 40, 32, pickOf(GLASS, hash(seed, 25))); p.box(w * 0.08, 0, 38, 62, dark); if (w > 230) { p.box(w * 0.08 + 56, 34, 40, 36, pickOf(GLASS, hash(seed, 26))); } }
}
const LEAVES = [['#74b468', '#a4d884', '#558f5c'], ['#88c070', '#b8e08c', '#649c60'], ['#5fa468', '#8ccc80', '#457f58'], ['#f0a8b8', '#ffd0d4', '#d08099']] as const;
const tree = (p: Pen, seed: number, r: number) => { const [c, hi, lo] = LEAVES[hash(seed, 31) < 0.1 ? 3 : Math.floor(hash(seed, 32) * 3)]!; p.seed = seed; p.box(-7, 0, 14, r * 0.8, '#7c5c50'); p.ball(0, r * 1.35, r, c, hi, lo); };
const pine = (p: Pen, seed: number, h: number) => { const c = hash(seed, 33) < 0.5 ? '#4c8c60' : '#5c9c64'; p.rows(0, h, (u) => [-(1 - u) * h * 0.3 - 8, (1 - u) * h * 0.3 + 8], (_u, v) => (v > 0.6 ? '#84c078' : c)); };
function mountain(p: Pen, seed: number, w: number, h: number) {
  const jag = (u: number, s: number) => (hash(Math.floor(u * 9), seed, s) - 0.5) * w * 0.05 * (1 - u); p.rows(0, h, (u) => [-(w / 2) * (1 - u) ** 1.25 + jag(u, 1) - 20, (w / 2) * (1 - u) ** 1.15 + jag(u, 2) + 20], (u, v, i) => { const ridge = 0.5 + Math.sin(u * 14 + seed) * 0.05, snow = u > 0.6 + 0.09 * Math.sin(v * 17 + seed), lit = v > ridge; return snow ? (lit ? '#ffffff' : '#c4d4f0') : u < 0.22 + 0.05 * Math.sin(v * 21) ? (lit ? '#74b070' : '#568f68') : lit ? ((i + Math.floor(u * 40)) % 7 === 0 ? '#c0a8b4' : '#b098b0') : '#8478a4'; });
}
function tower(p: Pen, seed: number, h: number) { // glass, high
  const w = 260 + hash(seed, 41) * 160, l = thick(p), c = pickOf(['#9cc0dc', '#b4b8dc', '#a8d0d4', '#d0b8d0'], hash(seed, 42)), low = mix(c, '#5c5c98', 0.3), LINE = edgeOf(p, low), top = () => { if (hash(seed, 43) < 0.5) p.bit(-6, h, 14, 170, LINE); else p.box(-w / 4, h, w / 2, 70, low); }; if (p.plain) { far(p, -w / 2, w, h, mix(c, '#ffffff', 0.22), low, seed, 0.3, 0); top(); return; } p.box(-w / 2, 0, w, h, l ? LINE : c); p.box(-w / 2 + l, 0, w - l * 2, h - l, c); p.box(-w / 2 + l, 0, w * 0.3, h - l, low); if (p.s > 0.02) for (let j = 0; j * 75 < h - 80; j++) p.box(-w / 2 + l, j * 75 + 20, w - l * 2, 26, mix(c, '#ffffff', j % 3 === 0 ? 0.55 : 0.3)); top();
}
/** The tall thin mast of the city, red and white. */
function mast(p: Pen) { const thin = Math.max(14, 0.55 / p.s); p.rows(0, 1500, (u) => [-190 * (1 - u) ** 2.2 - thin, 190 * (1 - u) ** 2.2 + thin], (u, v) => (Math.floor(u * 9) & 1 ? (v > 0.5 ? '#ffffff' : '#e0d4e0') : v > 0.5 ? '#f4806c' : '#d05c64')); p.box(-120, 560, 240, 70, '#fff4e4'); p.box(-60, 1010, 120, 50, '#fff4e4'); p.bit(-6, 1500, 12, 240, '#f4806c'); }
function wheel(p: Pen) { // the big wheel at the harbour, only its legs. The wheel itself turns (_sleep-world-view.ts)
  const y = WHEEL.hub; p.rows(0, y, (u) => [-260 * (1 - u) - 22, -260 * (1 - u) + 30], '#f0f0f8'); p.rows(0, y, (u) => [260 * (1 - u) - 30, 260 * (1 - u) + 22], '#d4d0e4');
}
function lighthouse(p: Pen) { p.box(-150, 0, 420, 130, '#fff4e4'); p.box(-150, 110, 420, 60, '#e0705c'); p.rows(0, 900, (u) => [-105 + u * 40, 105 - u * 40], (u, v) => (Math.floor(u * 5) & 1 ? (v > 0.45 ? '#f4806c' : '#c85860') : v > 0.45 ? '#ffffff' : '#d8d4e8')); p.box(-95, 900, 190, 30, LINE); p.box(-60, 930, 120, 120, '#fff0a0'); p.rows(1050, 90, (u) => [-85 * (1 - u), 85 * (1 - u)], '#d05c64'); }
function ship(p: Pen, seed: number, w: number) { const c = pickOf(['#e0705c', '#4c74a8', '#50887c', '#8c6c98'], hash(seed, 51)); p.rows(0, w * 0.16, (u) => [-w * (0.42 + u * 0.08), w * (0.42 + u * 0.08)], c); p.box(-w * 0.44, w * 0.15, w * 0.88, w * 0.03, '#ffffff'); if (hash(seed, 52) < 0.5) { p.box(-w * 0.38, w * 0.17, w * 0.2, w * 0.2, '#ffffff'); p.box(-w * 0.34, w * 0.36, w * 0.08, w * 0.09, '#f4c050'); for (let i = 0; i < 5; i++) p.box(-w * 0.13 + i * w * 0.11, w * 0.17, w * 0.1, w * (0.08 + (i % 3) * 0.04), pickOf(['#f4806c', '#6cb0dc', '#ffd460', '#8cd0a0'], hash(seed, i, 53))); } else { p.bit(-6, w * 0.17, 12, w * 0.62, LINE); p.rows(w * 0.2, w * 0.56, (u) => [14, 14 + (1 - u) * w * 0.36], '#ffffff'); p.rows(w * 0.2, w * 0.46, (u) => [-14 - (1 - u) * w * 0.26, -14], '#ffe0c8'); } }
function mill(p: Pen) { p.rows(0, 420, (u) => [-90 + u * 34, 90 - u * 34], (_u, v) => (v > 0.4 ? '#fff4e4' : '#dcc8c4')); p.rows(420, 90, (u) => [-66 * (1 - u), 66 * (1 - u)], '#c86c5c'); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) for (let i = 2; i < 24; i++) p.bit(a * i * 12 - 8, 420 + b * i * 12 - 8, 22, 22, i % 2 ? '#ffffff' : '#e8d8dc'); }
function arches(p: Pen) { p.box(-100, 0, 200, RAIL, '#c8a8b0'); p.box(-72, 0, 144, 58, '#7c6484'); p.rows(58, 26, (u) => [-72 * Math.sqrt(1 - u * u), 72 * Math.sqrt(1 - u * u)], '#7c6484'); p.box(-100, RAIL - 16, 200, 16, '#ecd4cc'); p.bit(-100, RAIL, 8, 16, '#8c7490'); }
function bridge(p: Pen) { p.box(-85, -110, 170, 220, '#e8dccc'); p.box(-85, -110, 14, 220, '#a88c94'); p.box(71, -110, 14, 220, '#fff8ec'); }

interface Thing { x: number; d: number; w: number; h: number; draw: (p: Pen) => void; /** It stands behind the edge of the ball. */ back?: boolean; /** A house: from far it is made by `house`. */ home?: boolean; /** Only the pages with at least this many dots for a unit draw it. */ from?: number }
/** All that stands on the ball, from the back to the front. */
let things: readonly Thing[] | null = null;
function all(): readonly Thing[] {
  if (things) return things; const out: Thing[] = [], put = (t: Thing) => out.push(t);
  // behind the edge: the high houses in the haze. Low ones behind her house, so that her roof is free
  for (let i = 0; i < 74; i++) { const x = -6400 + i * 178 + hash(i, 101) * 90, off = Math.abs(x), h = off < 1500 ? 520 + hash(i, 102) * 260 : off < 2300 ? 560 + hash(i, 102) * 520 : 650 + hash(i, 102) ** 2 * 1250 * (1 - off / 11000); put({ x, d: 60 + hash(i, 103) * 40, w: 520, h: h + 200, back: true, home: true, draw: hash(i, 104) < 0.4 && off > 1500 ? (p) => tower(p, i + 500, h) : (p) => block(p, i + 500, 2 + Math.floor(hash(i, 105) * 3), Math.max(4, Math.floor(h / 75))) }); }
  put({ x: -3350, d: 70, w: 420, h: 1780, back: true, draw: mast });
  for (const [a, w, h, s] of [[0.6, 2500, 1300, 1], [0.7, 3000, 1900, 2], [0.8, 3200, 2050, 3], [0.9, 2700, 1500, 4], [1, 2400, 1150, 5]] as const) put({ x: a * R, d: 250 - Math.abs(a - 0.8) * 200, w: w + 200, h: h + 50, back: true, draw: (p) => mountain(p, s, w, h) });
  for (const [a, d, w, h, s] of [[0.66, 900, 2000, 900, 6], [0.77, 1100, 2300, 1050, 7], [0.9, 1300, 1900, 800, 8]] as const) put({ x: a * R, d, w: w + 200, h: h + 50, draw: (p) => mountain(p, s, w, h) });
  // the rows of the city
  for (let r = 0; r < 20; r++) {
    const d = r * 215 + (r > 3 ? 30 : 0), high = Math.sqrt(Math.max(0, 1 - (d / 4700) ** 2)), a0 = LEFT * R * high + hash(r, 110) * 200, a1 = RIGHT * R * high; let x = a0;
    for (let n = 0; x < a1 && n < 400; n++) {
      const seed = 1000 + r * 401 + n, q = hash(seed, 111), mid = Math.abs(x) < 1500, low = (mid && d < 1100) || (d > TRACK && d < TRACK + 330), rail = d > TRACK - 90 && d < TRACK + 150, wide = 200 + Math.floor(hash(seed, 112) * 3) * 45; let w = wide;
      if (r === 0 && x > -1500 && x < 1500) { x = 1500; continue; }
      if (Math.abs(d - riverAt(x)) < 175) { if (hash(seed, 113) < 0.6) put({ x: x + 60, d: d - 60 + (d < riverAt(x) ? -20 : 90), w: 120, h: 130, draw: (p) => tree(p, seed, 40) }); x += 160; continue; }
      if (rail || q < 0.13) { const m = rail ? 1 : 3; for (let i = 0; i < m; i++) { const R0 = (rail ? 30 : 42) + hash(seed, i, 114) * 26; put({ x: x + i * 85 + 40, d: d + hash(seed, i, 115) * 60, w: 260, h: 260, draw: (p) => tree(p, seed + i * 7, R0) }); } w = m * 85 + 30; }
      else if (low || q < 0.5) put({ x: x + w / 2, d, w: w + 40, h: 260, home: true, draw: (p) => cottage(p, seed, wide) });
      else { const cols = 3 + Math.floor(hash(seed, 116) * 5), f = 3 + Math.floor(hash(seed, 117) * 5) + (hash(seed, 118) < 0.12 ? 5 : 0); w = cols * 100 + 24; put({ x: x + w / 2, d, w: w + 20, h: f * 75 + 260, home: true, draw: (p) => block(p, seed, cols, f) }); }
      if (hash(seed, 119) < 0.5) put({ x: x + w + 28, d: d + 26, w: 120, h: 130, draw: (p) => tree(p, seed + 3, 30 + hash(seed, 120) * 14) }); x += w + 34 + hash(seed, 121) * 60;
    }
  }
  for (let x = -6600; x < 6900; x += 200) put({ x, d: TRACK, w: 208, h: 140, draw: arches }); for (const x of [-5200, -3500, -2050, -620, 1150, 2700, 4300, 5800]) put({ x, d: riverAt(x) + 100, w: 200, h: 220, from: 0.02, draw: bridge });
  // the harbour on the left, the beach, ships
  put({ x: WHEEL.x, d: WHEEL.d, w: 1300, h: 1340, draw: wheel }); put({ x: LIGHTHOUSE.x, d: LIGHTHOUSE.d, w: 560, h: 1160, draw: lighthouse });
  for (const [x, d, w] of [[-8300, 1500, 620], [-10300, 900, 760], [-11300, 2300, 700], [-9600, 2900, 520], [-8300, 4300, 640], [-10900, 4600, 560], [-6000, 6700, 700], [-2400, 7600, 640], [2600, 7900, 720], [-12600, 1500, 540]] as const) put({ x, d, w: w * 1.1, h: w * 0.85, draw: (p) => ship(p, Math.round(d), w) });
  // the land before the city: villages, single houses, trees, and the woods as trees
  for (let i = 0; i < 520; i++) { const x = (hash(i, 191) - 0.5) * 0.86 * R, d = 3900 + hash(i, 192) * 3300, wood = value(x / 1100, d / 700, 193) > 0.15; if (d < 4500 * Math.sqrt(Math.max(0, 1 - (x / R / 0.52) ** 2)) + 250) continue; const f = 1 - d / R; if (landAt(Math.sin(x / R) * f, Math.cos(x / R) * f).in < 0.09) continue; const seed = 6000 + i; if (!wood && hash(i, 194) < 0.36) put({ x, d, w: 380, h: 260, home: true, draw: (p) => cottage(p, seed, 260) }); else if (wood && hash(i, 195) < 0.6) put({ x, d, w: 260, h: 380, draw: (p) => pine(p, seed, 220 + hash(i, 196) * 130) }); else put({ x, d, w: 260, h: 260, draw: (p) => tree(p, seed, 62 + hash(i, 196) * 26) }); }
  // the woods, the mills and the small houses on the right
  for (let i = 0; i < 230; i++) { const a = 0.48 + hash(i, 131) * 0.46, d = 200 + hash(i, 132) ** 0.8 * 4600; if (a > 0.6 && d < 1150) continue; if (landAt(Math.sin(a) * (1 - d / R), Math.cos(a) * (1 - d / R)).in < 0.1) continue; const h = 190 + hash(i, 133) * 170; put({ x: a * R, d, w: 260, h: h + 20, draw: hash(i, 134) < 0.7 ? (p) => pine(p, i, h) : (p) => tree(p, i, 90) }); }
  for (const [a, d] of [[0.53, 1500], [0.58, 2200], [0.52, 3000]] as const) put({ x: a * R, d, w: 660, h: 760, draw: mill }); for (let i = 0; i < 16; i++) { const a = 0.49 + hash(i, 141) * 0.2, d = 1300 + hash(i, 142) * 2600; put({ x: a * R, d, w: 400, h: 260, home: true, draw: (p) => cottage(p, 900 + i, 280) }); }
  // the far lands: palms, pines, small houses, and a mountain with a little cloud of its own
  const far = (n: number, x: number, y: number, rx: number, ry: number, seed: number, draw: (i: number) => (p: Pen) => void, w: number, h: number) => { for (let i = 0; i < n; i++) { const a = x + (hash(i, seed) - 0.5) * 2 * rx, b = y + (hash(i, seed + 1) - 0.5) * 2 * ry; if (landAt(a, b).in < 0.12) continue; put({ x: Math.atan2(a, b) * R, d: R * (1 - hypot(a, b)), w, h, draw: draw(i) }); } };
  far(26, 0.46, -0.36, 0.3, 0.22, 151, (i) => (i % 3 ? (p) => tree(p, i, 170) : (p) => cottage(p, 950 + i, 420)), 500, 460); far(8, -0.56, -0.02, 0.14, 0.08, 161, (i) => (p) => pine(p, i, 420), 400, 440); far(12, -0.26, -0.58, 0.2, 0.09, 171, (i) => (p) => pine(p, i, 420), 400, 440);
  return things = inDepth(out.map((t, i) => ({ ...t, name: `thing ${i}`, z: t.back ? t.d - 1e6 : t.d })));
}
/** The mark of a dot of a thing that is high: its alpha is 254 and not 255. The air at the edge of the ball lies on the ground, and not on these (_sleep-world-view.ts).
 *  A page that is made from a larger one takes whole dots of it, so it has the marks too. */
const raised = (v: number) => ((v & 0xffffff) | 0xfe000000) >>> 0, HIGH = 600;
/** Draws the ball and what stands on it. `layer` takes only what is behind her house or before it. */
function paintBall(q: Spec, layer: 'all' | 'back' | 'front' = 'all', hers?: Uint32Array): DotPage {
  const p = new DotPage(q.w, q.h), { s, cx, cy } = q, haze = abgr(HAZE), tone = (v: number) => blend(v, haze, 13); pen.plain = s < 0.03; const set = (t: Thing, how?: (v: number) => number) => { (pen.plain && t.home ? house : stand)(p, q, t.x, t.d, t.w, t.h, t.draw, how); };
  if (layer !== 'front') for (const t of all()) if (t.back && s >= (t.from ?? 0)) { const c = Math.abs(t.x) < 8000 ? tone : (v: number) => v; set(t, pen.plain ? (v) => raised(c(v)) : c); }
  if (layer === 'back') return p;
  for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < q.w; x++, i++) { const dx = x + 0.5 - cx, dy = cy - y - 0.5, far = hypot(dx, dy); if (far < R * s) p.dots[i] = groundAt(dx / (R * s), dy / (R * s), Math.atan2(dx, dy) * R, R - far / s, x, y); }
  // her house stands behind all that is more to the front
  if (hers) over(p.dots, hers); for (const t of all()) if (!t.back && s >= (t.from ?? 0)) set(t, pen.plain && t.h > HIGH ? raised : undefined); pen.plain = false; return p;
}

// ---- her house on the page -----------------------------------------------------------------------------------------------------------------------
const LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
/** The houses of the morning with 0.16 dots for a unit: each dot has the mean of the units in it, as the GPU shows them. */
function houses(now: Now): DotPage {
  const out = new DotPage(NEAR.w, NEAR.h), { s } = NEAR, x0 = -520, x1 = 1740, y0 = -74, y1 = 1010, sum = new Float32Array(NEAR.w * NEAR.h * 4), p = new Hand();
  for (let y = y0; y < y1; y += H) for (let x = x0; x < x1; x += W) { p.dots.fill(0); near(p, 304, x, y, now); for (let j = 0, i = 0; j < H; j++) { const b = Math.floor((y + j + 0.5 - GROUND.y - R) * s + NEAR.cy); for (let q = 0; q < W; q++, i++) { const v = p.dots[i]!, o = (b * NEAR.w + Math.floor((x + q + 0.5 - GROUND.x) * s + NEAR.cx)) * 4; if (!v) continue; sum[o] = sum[o]! + LIN[v & 255]!; sum[o + 1] = sum[o + 1]! + LIN[(v >> 8) & 255]!; sum[o + 2] = sum[o + 2]! + LIN[(v >> 16) & 255]!; sum[o + 3] = sum[o + 3]! + 1; } } }
  // (the mean of many small things is a dull colour, so it goes a little away from the colour of the wall)
  const back = (v: number, wall: number) => Math.max(0, Math.min(255, Math.round(wall + (v ** (1 / 2.2) * 255 - wall) * 1.4))); for (let i = 0; i < out.dots.length; i++) { const n = sum[i * 4 + 3]!; if (n > 17) out.dots[i] = (0xff000000 | (back(sum[i * 4 + 2]! / n, 196) << 16) | (back(sum[i * 4 + 1]! / n, 214) << 8) | back(sum[i * 4]! / n, 236)) >>> 0; } return out;
}
export interface Globe { back: DotPage; front: DotPage; /** The pages of LEVELS. */ levels: readonly DotPage[]; /** On the page of the city: 1 where something stands before the railway. */ cover: Uint8Array }
const over = (to: Uint32Array, from: Uint32Array) => { for (let i = 0; i < to.length; i++) if (from[i]) to[i] = from[i]!; };
function lay(to: DotPage, dots: Uint32Array, { x, y, w, h }: { x: number; y: number; w: number; h: number }) { for (let j = 0; j < h; j++) to.dots.set(dots.subarray(j * w, j * w + w), (y + j) * to.w + x); }
/** The house alone, `dots` with the size of one page, on the place `at` of another one. */
function moved(dots: Uint32Array, w: number, h: number, to: Spec, at: { x: number; y: number; w: number; h: number }): Uint32Array { const p = new DotPage(to.w, to.h); lay(p, new DotShrink(w, h, at.w, at.h).of(dots), at); return p.dots; }
const halfOf = (p: DotPage, to: Spec): DotPage => { const out = new DotPage(to.w, to.h); out.dots.set(new DotShrink(p.w, p.h, to.w, to.h).of(p.dots)); return out; };
/** All pages, made once at load. */
export function globe(now: Now): Globe {
  const back = paintBall(NEAR, 'back'), front = paintBall(NEAR, 'front'), hers = houses(now), whole = new Uint32Array(back.dots); over(whole, hers.dots); over(whole, front.dots);
  const city = paintBall(CITY); lay(city, new DotShrink(NEAR.w, NEAR.h, IN_CITY.w, IN_CITY.h).of(whole), IN_CITY); const alone = moved(hers.dots, NEAR.w, NEAR.h, CITY, IN_CITY);
  const town = paintBall(TOWN, 'all', moved(alone, CITY.w, CITY.h, TOWN, IN_TOWN)), coast = paintBall(COAST, 'all', moved(alone, CITY.w, CITY.h, COAST, IN_COAST)), half = halfOf(coast, HALF);
  const hides = new DotPage(CITY.w, CITY.h); for (const t of all()) if (!t.back && t.d > TRACK + 5 && t.d < TRACK + 1100 && t.x > -7000 && t.x < 7000) stand(hides, CITY, t.x, t.d, t.w, t.h, t.draw);
  return { back, front, levels: [city, town, coast, half, halfOf(half, WORLD)], cover: Uint8Array.from(hides.dots, (v) => (v ? 1 : 0)) };
}
