// "Sleep", 0:36.9 to 0:43.0, bars 27 to 30: the wet street is the coffee in a cup. She floats on it with her blanket, she is
// the hand of a clock, and the city comes out of the rim, with the sheep on its roofs. All in one view (the director).
import type { DotDepth } from '@pve/engine/dotdepth';
import { abgr, blend, spun } from '@pve/engine/dotpage';
import { lerp } from '@pve/engine/util';
import { TAU } from './_hand-life';
import { struck } from './_midi';
import { pixelRin, type PixelPose } from './_pixel-rin';
import type { Shot } from './_show';
import { DIAL, H, LAMPS, NIGHT, W, bar, clamp01, depthSpace, dither, glow, hash, held, jolt, lit, mix, ramp, slam, soft, type Hand, type Inks, type Kit, type Rows } from './_sleep-kit';
import { COLD_ROAD, COLD_WET, CURB, city, lone, soaked } from './_sleep-city';
import { SMALL, bend, perch, placed, sheep, town, type Bent } from './_sleep-town';
import { english } from './_sleep-type';

const DEG = Math.PI / 180;
/** One move from the street to the cup (the director: no cut and no stop). It starts softly in "tsumetasa" (TILT), gets faster and faster,
 *  and ends on the first beat of bar 27 (RIM). In it the view turns down into the water and goes back out of the cup. She comes
 *  up on "ne" (UP), on the way. */
const TILT = 36.4, UP = 37.63636, RIM = bar(27), move = (t: number) => ramp(t, TILT, RIM) ** 2.6;
/** "gozen" starts on GO, and on NI she is at the 2. */
const GO = 39.09091, NI = 39.63636;
/** From TURNS_TO on the cup becomes the lamp (_sleep-lamp.ts). */
export const TURNS_TO = 42.9;
/** "te": the view is wide, and the rim is as large as the planet of the next shot. */
const WIDE = 40.36364; export const FAR = (SMALL * 0.66) / 68;

/** A heavy thing that has landed goes `n` too far, once, and comes back. `s` is the seconds since it landed. */
const settle = (s: number, n: number) => (s <= 0 || s >= 0.4 ? 0 : n * Math.sin((s / 0.4) * Math.PI) * (1 - s / 0.4) * 1.7);

// ---- the table ---------------------------------------------------------------------------------------------------------
// All of it is measured from the middle of the cup, in dots of the near view. `R` is the radius of the cup with its rim.
export const R = 68, POT = R - 10;
type Ink = number;
const night = (c: string, k = 0.3) => abgr(mix(c, '#1c2058', k)), SHADE = abgr('#0c0a1c');
interface Thing { x: number; y: number; r: number; /** How tall it is, and how wide at each part of its height (1 is all of `r`). */ h: number; shape?: (v: number) => number; /** The colour of its side, when it is not the one of its edge. */ side?: Ink; /** It is hollow: how deep it is, and how wide inside at its rim and at its ground. */ hollow?: readonly [deep: number, rim: number, ground: number]; /** The way that its handle goes. */ grip?: number; ink: (r: number, a: number, x: number, y: number, t: number) => Ink }
const step = (a: number, n: number) => ((a / TAU) * n + n * 4) % n;
/** The china of the cup: shade, body, light, and the dark line inside the rim. */
export const CHINA = ['#6c6c98', '#a8a8cc', '#dcdcf0', '#3c3c64'].map((c) => abgr(c));
const PIE = ['#7c4830', '#d89c5c', '#f4d890', '#c88c48', '#e04468', '#ffa0b0', '#fff4e0'].map((c) => night(c)), BISCUIT = ['#a8683c', '#ecc884', '#f8dc9c', '#5c3428'].map((c) => night(c, 0.2)), DISC = ['#0c0a18', '#1c1830', '#2c2848', '#b84458', '#f0d0a0'].map((c) => abgr(c)), JAM = ['#8c94b8', '#c8d0e8', '#54587c'].map((c) => abgr(c)), RING = ['#7c3c48', '#f090a8', '#ffc4d0', '#c87c4c'].map((c) => night(c, 0.25)), LEMON = ['#d8a83c', '#f8f0c0', '#f8d860'].map((c) => night(c, 0.25)), CAKE = ['#8c5434', '#e8b068', '#f8d088', '#fff4d0'].map((c) => night(c, 0.25));
const parasol = (c: string, d: string): Thing['ink'] => { const I = [c, d, '#f0e4d0', '#2c1c34'].map((q) => night(q, 0.2)); return (r, a) => { const q = step(a, 8), f = Math.abs((q % 1) - 0.5); return r > 1 - 0.09 * (1 - f * 2) ? 0 : r < 0.1 ? I[3]! : f > 0.45 ? I[3]! : r > 0.72 && r < 0.8 ? I[2]! : I[Math.floor(q) & 1]!; }; };
const ball = (v: number) => Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2)), cone = (v: number) => 1 - v * 0.98, soft3 = (v: number) => 0.82 + 0.18 * ball(v);
const drop = (x: number, y: number, c: string): Thing => { const I = [mix(c, NIGHT.black, 0.35), c, mix(c, '#ffffff', 0.6)].map((q) => abgr(q)); return { x, y, r: 4.5, h: 9, shape: ball, ink: (_r, _a, dx, dy) => (dx + dy < -3 ? I[2]! : dx + dy > 3 ? I[0]! : I[1]!) }; };
const cherry = (r: number, a: number, at: number, n: number, size: number, ink: Ink, shine: Ink): Ink => { const q = step(a, n), f = ((q % 1) - 0.5) * (TAU / n) * at, d = r - at, e = Math.hypot(f, d); return e > size ? 0 : f + d < -size * 0.5 && e < size * 0.75 ? shine : ink; };
const GRIP = { out: 13, thick: 3.2 } as const;
/** What lies there is round, and it is what was round in the first city. The ferris wheel is a tart with twelve cherries, the moon
 *  is a biscuit, the umbrellas are paper umbrellas, and the lanterns are sweets. The tart and the biscuit lie exactly where the
 *  wheel and the moon are in the water. */
const THINGS: readonly Thing[] = [
  { x: -98, y: -24, r: 30, h: 13, side: PIE[1]!, ink: (r, a) => (r > 28 ? PIE[0]! : r > 25 ? PIE[1]! : cherry(r, a, 21, 12, 3.4, PIE[4]!, PIE[5]!) || (r < 4 ? PIE[6]! : Math.abs((step(a + TAU / 24, 12) % 1) - 0.5) > 0.5 - 0.6 / r ? PIE[3]! : PIE[2]!)) },
  { x: 82, y: -11, r: 14, h: 7, shape: soft3, ink: (r, _a, x, y) => (r > 12.4 ? BISCUIT[0]! : Math.hypot(x + 3, y - 3) < 2.6 || Math.hypot(x - 4, y + 4) < 2.2 || Math.hypot(x - 5, y - 5) < 1.6 || Math.hypot(x + 5, y + 5) < 1.8 ? BISCUIT[3]! : x + y < -6 ? BISCUIT[2]! : BISCUIT[1]!) },
  { x: 176, y: -72, r: 46, h: 2, ink: (r, a, _x, _y, t) => (r < 2 ? DISC[4]! : r < 15 ? (step(a - held(t, 12) * 3.4, 2) < 0.3 && r > 6 ? DISC[4]! : DISC[3]!) : r > 43 || Math.floor(r / 7) & 1 ? DISC[0]! : Math.abs(((a + 0.7) % Math.PI) / Math.PI) < 0.09 ? DISC[2]! : DISC[1]!) },
  { x: -160, y: -80, r: 34, h: 38, shape: (v) => 0.62 + 0.38 * Math.sin(Math.min(1, v * 1.15) * Math.PI / 2), side: CHINA[2]!, hollow: [32, 28, 19], grip: Math.PI * 0.2, ink: (r, _a, x, y) => (r > 28 ? (x + y < 0 ? CHINA[2]! : CHINA[1]!) : r > 25 ? CHINA[3]! : Math.abs(r - 15) < 1 ? PIE[0]! : x + y > 0 ? CHINA[1]! : CHINA[0]!) },
  { x: 140, y: 74, r: 28, h: 20, shape: cone, ink: (r, a) => parasolTeal(r / 28, a, 0, 0, 0) }, { x: -130, y: 66, r: 23, h: 17, shape: cone, ink: (r, a) => parasolRed(r / 23, a, 0, 0, 0) },
  { x: -70, y: -138, r: 24, h: 8, ink: (r, a) => (r > 21.5 ? LEMON[0]! : r > 19 || Math.abs((step(a, 10) % 1) - 0.5) > 0.5 - 0.9 / r ? LEMON[1]! : LEMON[2]!) },
  { x: 74, y: -132, r: 28, h: 17, shape: soft3, ink: (r, a, x, y) => (r < 8 ? 0 : r > 25 || r < 10.5 ? RING[3]! : hash(Math.floor(x / 4), Math.floor(y / 4), 3) < 0.16 && (Math.floor(x) & 3) < 2 ? CAKE[3]! : Math.sin(a * 5) * 1.5 + r > 24 ? RING[3]! : x + y < -12 ? RING[2]! : RING[1]!) },
  { x: -236, y: 6, r: 48, h: 24, shape: (v) => (v < 0.2 ? 1 : 0.655), ink: (r, _a, x, y) => (r > 41 ? CHINA[1]! : r > 39 ? CHINA[0]! : r > 32 ? CHINA[2]! : r > 29 ? CAKE[0]! : Math.max(Math.abs(x + 3), Math.abs(y - 2)) < 6 ? CAKE[3]! : x + y < -14 ? CAKE[2]! : CAKE[1]!) },
  { x: 248, y: 14, r: 32, h: 11, side: JAM[1]!, ink: (r, _a, x, y) => (r > 29 ? JAM[2]! : r > 25 ? JAM[1]! : r > 23 ? JAM[2]! : (x + y) % 9 < 1 ? JAM[1]! : JAM[0]!) },
  { x: 40, y: 140, r: 24, h: 8, shape: soft3, ink: (r, _a, x, y) => (r > 22 ? BISCUIT[0]! : hash(Math.floor(x / 5), Math.floor(y / 5), 9) < 0.24 ? BISCUIT[3]! : x + y < -8 ? BISCUIT[2]! : BISCUIT[1]!) },
  { x: -62, y: 146, r: 28, h: 12, shape: (v) => 0.6 + 0.4 * v, side: CHINA[2]!, ink: (r, _a, x, y) => (r > 26 ? CHINA[3]! : r > 22 ? CHINA[2]! : x + y < 0 ? CHINA[0]! : CHINA[1]!) },
  { x: 232, y: 136, r: 30, h: 9, ink: (r, a, _x, _y, t) => (r > 27 ? DISC[4]! : r > 25 ? DISC[3]! : cherry(r, a, 21, 12, 1.4, DISC[3]!, DISC[3]!) || (r < 18 && Math.abs(step(a - held(t, 2) * 0.4, 1)) < 0.03 ? DISC[0]! : CHINA[2]!)) },
  ...([[-136, 6, 0], [-118, 22, 1], [-98, 34, 2], [104, 24, 3], [124, 14, 4], [142, 0, 5], [100, -52, 6], [-84, 74, 7], [92, 70, 8], [-30, -84, 1], [30, -86, 3], [-190, 60, 2], [196, 40, 5], [0, 104, 6], [-20, 110, 4]] as const).map(([x, y, i]) => drop(x, y, ['#ffb84c', '#ff8c9c', '#ffe48c', '#7cd8c8', '#ff9c54', '#c8a4ff', '#ffd070', '#8cc4ff', '#ffa4c0'][i]!)),
];
const parasolTeal = parasol('#2c7c8c', '#58b0b8'), parasolRed = parasol('#b04058', '#e08088');
const WOOD = ['#2a2146', '#2f2650', '#261d40', '#1a1432', '#3a3060', '#40509c'].map(abgr);
const HANDLE = Math.PI * 0.22, HC = Math.cos(HANDLE), HS = Math.sin(HANDLE);
const MOONLIGHT = abgr('#7c94e0'), DARK = abgr('#0a0a20');
/** The dots of the row `y` that are inside a circle: from the first one to the one after the last. */
const chord = (cx: number, cy: number, r: number, y: number): readonly [number, number] => { const q = r * r - (y + 0.5 - cy) ** 2; if (q <= 0) return [0, 0]; const w = Math.sqrt(q); return [Math.max(0, Math.ceil(cx - w)), Math.min(W, Math.floor(cx + w))]; };
/** Where the table ends behind its middle. From above that is out of the picture, so its edge comes in from the top while the view tilts. */
const backOf = (flat: number) => 190 + 34 * flat ** 6;
/** The table as a floor in the depth: `flat` (0 to 1) is how much of its depth one sees, 1 from straight above. It has its middle at
 *  (cx, cy), and it gives back the row of its far edge. `hole` is the radius round the middle where something covers it: no wood is
 *  worked out there. */
export function floorOf(p: Hand, cx: number, cy: number, z: number, flat: number, dim: number, hole = 0): number {
  const k = Math.round(dim * 21), deep = z * flat, top = Math.ceil(cy - backOf(flat) * deep), front = cy + 172 * deep, face = abgr('#1c1634'), lip = abgr('#4a3f74'), clear = Math.round(32 * clamp01((deep * 27 - 1) / 5)), d = p.dots;
  // A seam is thinner than a dot when the view is far or low. So a dot is a seam when one goes through it anywhere: each seam is there once, in
  // each frame, and no seam comes and goes while the view tilts. The lower the view, the softer they are
  for (let y = Math.max(0, top); y < H; y++) {
    if (y > front) { d.fill(y < front + 1 ? (k ? blend(lip, DARK, k) : lip) : k ? blend(face, DARK, k) : face, y * W, y * W + W); continue; }
    const Y0 = (y - cy) / deep + 400, Y1 = (y + 1 - cy) / deep + 400, Y = (Y0 + Y1) / 2, n = Math.floor(Y / 27), f = Y - n * 27, seam = Math.floor(Y0 / 27) !== Math.floor(Y1 / 27) || f < 1.1, off = 900 + hash(n, 121) * 150, g = Math.floor(f / 3), grain = deep > 0.3 && (deep < 1 ? Math.floor(Y0 / 3) !== Math.floor(Y1 / 3) : f % 3 < 1), shift = hash(n, g) * 90, [from, to] = chord(cx, cy, hole, y); let was = NaN, base = 0;
    for (let x = 0; x < W; x++) {
      if (x >= from && x < to) { x = to - 1; continue; }
      const X0 = (x - cx) / z + off, X1 = (x + 1 - cx) / z + off, X = (X0 + X1) / 2 - off, l = Math.floor(X1 / 150); if (l !== was) { was = l; base = WOOD[Math.floor(hash(n, l, 5) * 3)]!; }
      let c = seam || Math.floor(X0 / 150) !== l || X1 - l * 150 < 1.1 ? blend(base, WOOD[3]!, clear) : grain && hash(n, g, Math.floor((X + shift) / 34)) < 0.09 ? WOOD[4]! : base; const a = X + 150 - (Y - 400) * 0.24, b = Y - 340 + X * 0.13; if (a > 0 && a < 96 && b > 0 && b < 118 && Math.abs(a - 48) > 2 && Math.abs(b - 58) > 2) c = blend(c, MOONLIGHT, 6); d[y * W + x] = k ? blend(c, DARK, k) : c;
    }
  }
  return top;
}
/** What lies on the table, with its height: each thing is a stack of round slices, as the lamp is. The table from above is drawn
 *  here too (`cos` 0), so nothing changes when the view starts to tilt. The shade on the sides comes with the tilt. `light` gives a colour
 *  the light of its place. It adds them to `space`, where the middle of the table is 0: what stands there has a `rank` below 1. */
export function standing(space: DotDepth<Hand>, t: number, cx: number, cy: number, z: number, sin: number, cos: number, light: (v: number, x: number, y: number) => number) {
  const side = Math.min(1, cos * 2.2), here = THINGS.map((o, i) => ({ o, i })).filter(({ o }) => !(cx + (o.x + o.r + 16) * z < 0 || cx + (o.x - o.r) * z > W || cy + (o.y + o.r) * z * sin < 0 || cy + (o.y - o.r) * z * sin - o.h * z * cos > H));
  for (const front of [false, true]) space.add({ name: front ? 'the shadows before it' : 'the shadows behind it', z: front ? 0 : -1e6, rank: 1, glass: true, draw: (p) => { for (const { o } of here) { if (o.y < 0 === front) continue; const X = cx + (o.x + 3) * z, Y = cy + (o.y + 4) * z * sin, R = o.r * z, ry = Math.max(0.6, R * sin); p.each(Math.floor(X - R), Math.floor(Y - ry), Math.ceil(R * 2) + 2, Math.ceil(ry * 2) + 2, (v, x, y) => (((x + 0.5 - X) / R) ** 2 + ((y + 0.5 - Y) / ry) ** 2 < 1 ? blend(v, SHADE, 20) : v)); } } });
  for (const { o, i: n0 } of here) space.add({ name: `thing ${n0}`, z: o.y, rank: 2, direct: true, draw: (p) => {
    const X = cx + o.x * z, Y = cy + o.y * z * sin, tall = o.h * z * cos, above = cos < 0.01, n = above ? 0 : Math.max(o.shape ? 10 : 1, Math.ceil(tall)), up = n ? tall / n : 0, toUs = o.grip !== undefined && Math.sin(o.grip) > 0; if (o.grip !== undefined && !toUs) handle(p, o, X, Y, z, sin, cos, light);
    for (let i = 0; i <= n; i++) {
      const v = n ? i / n : 1, w = (above ? 1 : (o.shape?.(v) ?? 1)) * o.r, rx = w * z, ry = Math.max(0.6, rx * sin), y0 = Y - i * up; if (rx < 0.5) continue; const last = i === n, more = last ? 0 : (o.shape?.((i + 1) / n) ?? 1) * o.r * z, moreY = Math.max(0.6, more * sin); if (more >= rx && up < 0.02) continue;
      p.each(Math.floor(X - rx), Math.floor(y0 - ry), Math.ceil(rx * 2) + 2, Math.ceil(ry * 2) + 2, (old, x, y) => {
        const nx = (x + 0.5 - X) / rx, ny = (y + 0.5 - y0) / ry, e = nx * nx + ny * ny; if (e >= 1 || (more > 0.5 && ((nx * rx) / more) ** 2 + ((ny * ry + up) / moreY) ** 2 < 0.96)) return old; const dx = nx * w, dy = ny * w, far = Math.sqrt(e) * w;
        // the inside of a hollow thing: its ground, which comes to us in the picture when the view goes down, or the far wall over it
        if (last && o.hollow && far < o.hollow[1]) { const [deep, rim, ground] = o.hollow, low = dy - (deep * cos) / Math.max(0.12, sin), at = Math.hypot(dx, low); if (at < ground || side < 0.02) return light(o.ink(at, Math.atan2(low, dx) + Math.PI, dx, low, t), x, y); return light(blend(o.ink(far, Math.atan2(ny, nx) + Math.PI, dx, dy, t), blend(CHINA[1]!, SHADE, Math.round(4 + 9 * clamp01(0.5 - dx / rim))), Math.round(32 * Math.min(1, side * 2.5))), x, y); }
        // a dot that the next slice would cover from above is on the wall, and a wall has the colour of the edge, not the picture of the top
        const wall = !last && far * z < more, a = Math.atan2(ny, nx) + Math.PI, c = wall ? o.side ?? o.ink(more / z - 0.01, a, (dx / (far || 1)) * (more / z), (dy / (far || 1)) * (more / z), t) : o.ink(far, a, dx, dy, t); if (!c) return old;
        return light(last || !wall ? c : blend(c, SHADE, Math.round((nx < -0.75 ? 9 : nx < -0.35 ? 2 : nx < 0.3 ? 6 : nx < 0.7 ? 11 : 16) * side)), x, y);
      });
    }
    if (toUs) handle(p, o, X, Y, z, sin, cos, light);
  } });
}
/** The handle of a cup: a loop that stands on the way out from its middle. From above it is a short bar. */
function handle(p: Hand, o: Thing, X: number, Y: number, z: number, sin: number, cos: number, light: (v: number, x: number, y: number) => number) {
  const c = Math.cos(o.grip!), s = Math.sin(o.grip!), T = Math.max(1, GRIP.thick * z); for (const pass of [0, 1]) for (let i = 0; i <= 40; i++) {
    const a = (i / 40 - 0.5) * Math.PI * 1.1, out = o.r * 0.9 + Math.cos(a) * (GRIP.out + o.r * 0.1 - GRIP.thick), h = o.h * 0.55 + Math.sin(a) * o.h * 0.3, x = X + out * c * z, y = Y + out * s * z * sin - h * z * cos; if (Math.hypot(out * c, out * s) < o.r * 0.97 && s > 0 && cos < 0.3) continue;
    const r = pass ? T * 0.55 : T; p.each(Math.round(x - r), Math.round(y - r), Math.max(1, Math.round(r * 2)), Math.max(1, Math.round(r * 2)), (_v, a2, b2) => light(CHINA[pass ? 2 : 1]!, a2, b2));
  }
}
const space = depthSpace();
/** The table when the view is still: one page for each place of the view. */
const pages = new Map<string, Uint32Array>();
/** Everything round the cup, whose middle is at (cx, cy), from straight above. `dim` (0 to 1) is how dark it is, for the lights of the city.
 *  The cup is drawn over it, so there is no table under the cup, and none at all while the cup fills the view. */
function table(p: Hand, t: number, cx: number, cy: number, z: number, still: boolean, dim: number) {
  if (Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) < R * z) return;
  const k = Math.round(dim * 21), key = `${z.toFixed(4)} ${cy}`, kept = still ? pages.get(key) : undefined, as = (v: number) => v;
  if (kept) p.dots.set(kept); else {
    floorOf(p, cx, cy, z, 1, 0, R * z - 1); const X = cx + 5 * z, Y = cy + 7 * z, far = (R + 1) * z; p.each(Math.floor(X - far), Math.floor(Y - far), Math.ceil(far * 2) + 2, Math.ceil(far * 2) + 2, (v, x, y) => (Math.hypot(x + 0.5 - X, y + 0.5 - Y) < far ? blend(v, SHADE, 20) : v));
    standing(space, t, cx, cy, z, 1, 0, as); space.draw(p); if (still) pages.set(key, p.dots.slice());
  }
  if (k) for (let i = 0; i < p.dots.length; i++) p.dots[i] = blend(p.dots[i]!, DARK, k);
  // the handle of the cup
  { const n = Math.ceil(28 * z), X = Math.round(cx + (R + 6) * HC * z), Y = Math.round(cy + (R + 6) * HS * z); p.each(X - n, Y - n, n * 2, n * 2, (v, a, b) => { const x = (a + 0.5 - cx) / z, y = (b + 0.5 - cy) / z, u = x * HC + y * HS - R - 6, w = -x * HS + y * HC; if (Math.hypot(u / 14, w / 13) >= 1 || Math.hypot(u / 8, w / 7) <= 1) return v; const c = w < -7 || u > 9 ? CHINA[2]! : CHINA[1]!; return k ? blend(c, DARK, k) : c; }); }
  // the record turns, and the pocket watch ticks
  for (const [o, far] of [[THINGS[2]!, 15], [THINGS[12]!, 18]] as const) { const n = Math.ceil((far + 1) * z), X = Math.round(cx + o.x * z), Y = Math.round(cy + o.y * z); p.each(X - n, Y - n, n * 2, n * 2, (v, a, b) => { const x = (a + 0.5 - cx) / z - o.x, y = (b + 0.5 - cy) / z - o.y, r = Math.hypot(x, y); if (r >= far) return v; const c = o.ink(r, Math.atan2(y, x) + Math.PI, x, y, t); return k ? blend(c, DARK, k) : c; }); }
}

// ---- the cup -----------------------------------------------------------------------------------------------------------
/** How she turns: time, degrees, and degrees a second. One swing with the clock on "nemu", one swing back on "renai" that goes on
 *  into a run-up, and from there one long swing through "gozen" that comes to the 2 at its highest speed, goes too far, and
 *  comes to rest (the director: smooth, with momentum, no steps). After that she is the hour hand, and goes a quarter
 *  of an hour on each snare (the director: the hands go with the music). */
const TURNS: readonly (readonly [number, number, number])[] = [[UP, -4, 0], [37.87, 25, 0], [38.04, 19, 0], [38.33, 22, 0], [38.62, -35, 0], [38.78, -30, 0], [39.04, -40, 0], [NI, 62, 330], [39.8, 82, 0], [40.04, 55, 0], [40.26, 60, 0]];
/** One tick of a hand at `at`: it is there on the hit, goes a little too far, and comes back. */
const tick = (t: number, at: number, d: number) => d * ramp(t, at - 0.055, at) ** 2 + settle(t - at, d * 0.2);
const HITS = [...new Set([...struck('kick', GO - 0.02, 43.2), ...struck('snare', GO - 0.02, 43.2)])].sort((a, b) => a - b).filter((at, i, all) => !i || at - all[i - 1]! > 0.02), SNARES = struck('snare', 40.3, 43.2);
function hour(t: number): number { return swing(t) + SNARES.reduce((n, at) => n + tick(t, at, 7.5), 0); }
function swing(t: number): number {
  const n = TURNS.findIndex(([at]) => t < at); if (n <= 0) return n ? TURNS.at(-1)![1] : TURNS[0]![1]; const [a, x, v] = TURNS[n - 1]!, [b, y, w] = TURNS[n]!, d = b - a, u = (t - a) / d, q = u * u, c = q * u;
  return (2 * c - 3 * q + 1) * x + (c - 2 * q + u) * d * v + (3 * q - 2 * c) * y + (c - q) * d * w;
}
/** The minute hand: it ticks on the voice. On "ji" and "su" it goes from the 12 to the 2, and then each sung kana takes it to the next sheep,
 *  once round in the whole line. */
function minute(k: Kit, t: number): number {
  const kana = k.kana(3), ji = k.kana(2).at(-1)!.at; return tick(t, ji, 30) + kana.reduce((n, c, i) => n + tick(t, c.at, i ? 360 / 13 : 30), 0);
}
const BREW = ['#3a1f2a', '#46262c', '#5c3430', '#8c5838', '#b8845c', '#d8b48c', '#241420'].map(abgr);
/** The coffee. Each jerk sends a ring over it, and the milk turns slowly. */
export function brew(x: number, y: number, r: number, t: number, rings: readonly number[]): Ink {
  if (r > POT - 3) return BREW[(Math.floor(x * 0.7) + Math.floor(y * 0.7)) & 1 ? 3 : 2]!;
  for (const at of rings) { const s = t - at, far = 14 + s * 74; if (Math.abs(r - far) < 1.1 * (1 - s) + 0.3) return BREW[3]!; }
  const a = Math.atan2(y, x), m = Math.sin(a * 2 + r * 0.13 - t * 0.7 + Math.sin(r * 0.21) * 0.5); if (r > 16 && m > 0.93) return BREW[4]!; if (r > 12 && m > 0.84) return BREW[3]!;
  return r > POT - 7 ? BREW[2]! : BREW[x + y < 0 ? 1 : 0]!;
}
/** The china round the coffee at the place (x, y) of the cup, `r` from its middle: the rim with its line, and the dark line inside it. The
 *  lamp starts as the same rim (_sleep-lamp.ts). (X, Y) is the dot of the page. */
export const china = (x: number, y: number, r: number, X: number, Y: number): Ink => (r <= POT + 3 ? CHINA[3]! : r > R - 1.2 ? CHINA[0]! : x + y < -R * 0.5 ? CHINA[2]! : x + y > R * 0.7 ? CHINA[1]! : dither(X, Y, 0.5 - (x + y) / R / 1.4) ? CHINA[2]! : CHINA[1]!);
/** The cup from above: the water or the coffee, the rim with the marks of the clock, and who is in it. `water` is a page with the
 *  reflection, which goes away in dots. */
export function cup(k: Kit, p: Hand, t: number, cx: number, cy: number, z: number, water: Uint32Array | null = null) {
  const gone = ramp(t, RIM + 0.05, RIM + 0.9), hits = [UP, 38.4, NI, 40].filter((at) => t >= at && t < at + 0.7);
  const x0 = Math.max(0, Math.floor(cx - R * z)), y0 = Math.max(0, Math.floor(cy - R * z)), x1 = Math.min(W, Math.ceil(cx + R * z) + 1), y1 = Math.min(H, Math.ceil(cy + R * z) + 1);
  p.each(x0, y0, x1 - x0, y1 - y0, (v, X, Y) => {
    const x = (X + 0.5 - cx) / z, y = (Y + 0.5 - cy) / z, r = Math.hypot(x, y); if (r >= R) return v;
    if (r > POT) return china(x, y, r, X, Y);
    return water && !dither(X, Y, gone) ? water[Y * W + X]! : brew(x, y, r, t, hits);
  });
  if (t >= RIM) { floats(k, p, t, cx, cy, z); return; } if (t < UP - 0.12) return;
  // on the way out she is as near as the rim is: she is drawn once, and then larger
  const a = k.a, up = ramp(t, UP - 0.12, UP + 0.03); a.dots.fill(0); a.t = t; floats(k, a, t, 160, 92, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = a.dots[Math.min(H - 1, Math.max(0, Math.floor((y + 0.5 - cy) / z + 92))) * W + Math.floor((x + 0.5 - cx) / z + 160)]!; if (v && dither(x, y, up)) p.dots[y * W + x] = v; }
}
/** The marks of the clock, she and her blanket, the long cat and the spoon. */
export function floats(k: Kit, p: Hand, t: number, cx: number, cy: number, z: number) {
  const ang = hour(t), turn = ang * DEG, shut = soft(ramp(t, 39.04, NI));
  if (t > GO) for (let i = 0; i < 60; i++) { if (t < GO + i * 0.0091) break; const a = (i / 60) * TAU, s = Math.sin(a) * z, c = -Math.cos(a) * z; if (i % 5 === 0) p.line(cx + s * 61.5, cy + c * 61.5, cx + s * 65.5, cy + c * 65.5, '#a83c58', z > 0.8 ? 2 : 1); else if (z > 0.8) p.dot(cx + s * 63.5, cy + c * 63.5, '#6c5488'); }
  // all twelve numbers are a 2, in milk
  if (t > GO) for (let i = 0; i < 12; i++) { if (t < GO + i * 0.0455) break; const a = (i / 12) * TAU; spun(p, TWO, { w: i === 2 ? '#ffc870' : '#e8d0b0' }, 3, 5, cx + Math.sin(a) * 50 * z, cy - Math.cos(a) * 50 * z, 0, z); }
  if (shut < 1) { const x = Math.round(DIAL.x + Math.sin(turn) * 19), y = Math.round(92 - Math.cos(turn) * 19), dim = (c: string) => mix(c, '#4c3038', shut); p.blob(x + 1, y + 2, 21, 12, dim('#241420'), 5, 0.05, false); p.blob(x, y, 21, 12, dim('#c8cce8'), 5, 0.05, false); p.blob(x - 3, y + 1, 14, 8, dim('#b0b4d8'), 6, 0.05, false); p.path([[x - 18, y - 4], [x - 13, y - 1]], dim('#8c94c4')); p.path([[x + 18, y + 4], [x + 13, y + 2]], dim('#8c94c4')); }
  // the long cat lies on the water, and then it is the minute hand
  const toy = (-90 * (1 - shut) + settle(t - NI, 9) + minute(k, t)) * DEG, tx = lerp(cx + 27, cx, shut), ty = lerp(cy - 41, cy + 4 * z, shut);
  // the spoon is the second hand. It ticks on each kick and each snare
  if (t > GO) { const a = (270 + HITS.reduce((n, at) => n + tick(t, at, 30), 0)) * DEG, s = Math.sin(a) * z, c = -Math.cos(a) * z, x1 = cx + s * 44, y1 = cy + c * 44; p.line(cx - s * 12, cy - c * 12, x1, y1, '#c8d0e8'); for (let i = 0; i < 9; i++) { const w = Math.sin(((i + 1) / 10) * Math.PI) * 3.6 * z; for (let q = -w; q <= w; q += 0.7) p.dot(x1 + s * i - (c / z) * q, y1 + c * i + (s / z) * q, q < 0 ? '#f4f8ff' : '#a0a8d0'); } }
  const flat = (inks: Inks) => Object.fromEntries(Object.keys(inks).map((c) => [c, '#241420'])); spun(p, LONG, flat(LONG_INKS), 5, 57, tx + 1, ty + 2, toy, z); spun(p, LONG, LONG_INKS, 5, 57, tx, ty, toy, z);
  if (t < NI + 0.03) {
    const pose: PixelPose = t < RIM + 0.02 ? { eyes: 'half', arms: [[0, 8, 40], [0, 8, 100]] } : t < 38.33 ? { eyes: 'shut', mouth: 'a', reach: [[3, 6, -2], null], arms: [[0, 6, 4], [0, 10, 100]] } : { eyes: t < 38.62 ? 'half' : 'shut', arms: [[0, 8, 20], [0, 8, 100]] };
    spun(p, pixelRin(pose), lit('#4c64b0', 0.16), 28, 45 + 16 * shut, DIAL.x, 90 + 2 * shut, turn); quilt(k, p, t, turn);
  } else { const top = pixelRin({ eyes: t > 40 ? 'open' : t > NI + 0.1 ? 'wide' : 'half' }).slice(0, 44); spun(p, top, lit('#4c64b0', 0.16), 28, 61, cx, cy, turn, z); gift(p, cx, cy, turn, z, ramp(t, NI, NI + 0.16), Math.min(1.25, ramp(t, NI + 0.12, NI + 0.24) * 1.25) - 0.25 * ramp(t, NI + 0.24, NI + 0.32)); }
  // "gozen niji" lies on the lower half of the coffee, with its English under it. When the view goes back, the words get smaller with the cup
  // (the director), and sink on the way
  const left = 1 - ramp(t, 40.12, 40.4); if (t > GO - 0.03 && left > 0) {
    const far = z < 1, o = far ? k.a : p, down = far ? 0 : cy - 92; if (far) { o.dots.fill(0); o.t = t; }
    const dim = (c: string) => mix('#46262c', c, left);
    for (const [i, c] of k.kana(2).filter((q) => q.word > 0).entries()) { const up = ramp(t, c.at - 0.03, c.at + 0.12); if (up <= 0) continue; const hot = clamp01(1 - (t - c.at - 0.12) / 1.2), x = 123 + i * 18 + (i > 2 ? 4 : 0), y = 114 + down, ink = LAMPS[[0, 5, 2, 4, 1][i]!]!; glow(p, cx + (x - 160) * z, cy + (y - down - 92) * z, 13 * z, ink, (0.24 * up + hot * 0.2) * left); voiced(k, o, c.ch, x, y, dim(mix(ink, '#ffffff', 0.4 + hot * 0.5)), dim('#1c1020')); }
    english(o, k.lines[2]!, t, 160, 128 + down, { color: dim('#fff0c8'), edge: dim('#1c1020'), align: 'middle', only: [1] });
    if (far) p.each(Math.floor(cx - R * z), Math.floor(cy - R * z), Math.ceil(R * 2 * z) + 1, Math.ceil(R * 2 * z) + 1, (v, x, y) => o.dots[Math.floor((y + 0.5 - cy) / z + 92) * W + Math.floor((x + 0.5 - cx) / z + 160)] || v);
  }
}

// ---- she and her blanket ----------------------------------------------------------------------------------------------
const PATCH = ['#7c4458', '#3c5c80', '#80683c', '#4c4884', '#3c7068'] as const, THREAD = ['#ffb0a0', '#a8dcff', '#ffe08c', '#d8bcff', '#a4f0cc'] as const;
const TWO: Rows = ['.wwwww.', 'wwwwwww', 'ww...ww', '.....ww', '....www', '...www.', '..www..', '.www...', 'www....', 'wwwwwww', 'wwwwwww'];
/** The long toy cat. It is a bolster, and later the minute hand. Its middle column is 5, its feet are on the last row. */
const LONG: Rows = ['.oo.....oo.', 'oaao...oaao', 'oapaoooapao', 'oaaabababao', 'oaaaaaaaaao', 'oaeeaaaeeao', 'oaaaappaaao', 'ocaaawaaaco', '.oaaaaaaao.', '..orrrrro..', '..oaaaaao..', '.oaaaaaaao.', 'oaaoaaaoaao', 'oaao.w.oaao', '.oowwwwwoo.', ...Array.from({ length: 8 }, () => ['..oawwwao..', '..oawwwao..', '..obwwwbo..', '..oawwwao..', '..obwwwbo..']).flat(), '..oaaaaao..', '.oaaaaaaao.', 'oaaooooaaao', 'oaao..oaao.', '.oo....oo..'];
const LONG_INKS: Inks = { o: '#2c1c3c', a: '#e8a468', b: '#b06c4c', w: '#f4e4d0', p: '#e88c94', c: '#f0a8a0', e: '#4c2c40', r: '#5c9ca8' };
/** The quilt over her: five patches in a fan round a point above her head. `axis` turns it with her (radians). Then it wraps her
 *  as a gift: the left wing folds over her, then the right one, and one sees the paper inside. Then it is tight. */
const PAPER = ['#f4e0c8', '#e07c90', '#dcc4a8'].map(abgr);
/** The gift paper at a point that is `side` and `along` from her middle: small flowers. */
const paperAt = (side: number, along: number): Ink => { const a = Math.floor(side + 40), b = Math.floor(along + 40), q = (a + (Math.floor(b / 6) & 1) * 4) % 8, w = b % 6; return (q === 3 && w > 0 && w < 4) || (w === 2 && q > 1 && q < 5) ? PAPER[1]! : side > 7 ? PAPER[2]! : PAPER[0]!; };
/** The parcel: `ribbon` (0 to 1) goes round it, and then `bow` (0 to 1) opens on it. */
function gift(p: Hand, cx: number, cy: number, angle: number, z: number, ribbon: number, bow: number) {
  const s = Math.sin(angle), c = Math.cos(angle), n = Math.ceil(28 * z), I = ['#f0506c', '#b02c50', '#ffb0b8', '#1c1636'].map(abgr);
  p.each(Math.round(cx) - n, Math.round(cy) - n, n * 2 + 1, n * 2 + 1, (v, X, Y) => {
    const dx = (X - cx) / z, dy = (Y - cy) / z, side = dx * c + dy * s, along = -dx * s + dy * c, d = Math.abs(side), e = bow > 0 ? Math.hypot((d - 5.5 * bow) / (5.5 * bow), (along + 9 + d * 0.3) / (4.4 * bow)) : 9;
    if (bow > 0 && d < 2.2 && Math.abs(along + 9) < 2.4) return I[2]!; if (e < 1) return e > 0.74 && z > 0.7 ? I[3]! : e > 0.4 ? I[0]! : I[1]!;
    const edge = Math.min(11.5 - d, along + 22, 9 - along); if (edge <= 0) return v; if (edge < 1.2 / Math.max(z, 0.6)) return I[3]!;
    if (d < 1.8 && along + 22 < 31 * ribbon * 1.6) return d > 1 ? I[1]! : I[0]!; if (Math.abs(along + 7) < 1.8 && side + 11.5 < 23 * (ribbon * 1.6 - 0.6)) return Math.abs(along + 7) > 1 ? I[1]! : I[0]!; return paperAt(side, along);
  });
}
function quilt(k: Kit, p: Hand, t: number, axis: number) {
  const tight = soft(ramp(t, 39.3, NI + 0.03)), folds = [soft(ramp(t, 39.06, 39.3)), soft(ramp(t, 39.2, 39.44))] as const;
  const far = 43 + 25 * tight, ox = DIAL.x + Math.sin(axis) * far, oy = 90 - Math.cos(axis) * far, kana = k.kana(2).filter((c) => c.word === 0), lite = kana.map((c) => ramp(t, c.at - 0.03, c.at + 0.12)), ink = PATCH.map((c, i) => { const l = mix(c, '#ffe8c8', lite[i]! * 0.12); return [l, mix(l, '#ffffff', 0.12), mix(l, NIGHT.black, 0.3), mix(l, '#ffffff', 0.45)].map(abgr); }), hem = abgr('#e0dcf0'), hem2 = abgr('#a8a4cc'), line = abgr('#1c1636'), wide = 0.315, bx = -Math.sin(axis), by = Math.cos(axis);
  /** Where a point across the quilt (0 is the middle, 1 is a patch) lies: 0 to 5 on the patches, or on the paper of a wing. */
  const across = (m: number): { q: number; back: boolean } | null => {
    for (const side of [1, -1] as const) { const c = Math.cos(folds[side > 0 ? 1 : 0] * Math.PI); if (Math.abs(c) < 0.06) continue; const u = (m * side - 0.5) / c; if (u >= 0 && u < 2 && (c < 0 || m * side > 0.5)) return { q: side > 0 ? 3 + u : 2 - u - 1e-6, back: c < 0 }; }
    return Math.abs(m) <= 0.5 ? { q: m + 2.5, back: false } : null;
  };
  p.each(DIAL.x - 76, 30, 153, 130, (v, x, y) => {
    const dx = x - ox, dy = y - oy, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy) + axis; if (dy * by + dx * bx < 0) return v;
    // the edge of the fan, and the edge of the parcel. While it gets tight one goes over into the other
    const side = -dx * by + dy * bx, along = dx * bx + dy * by - far, top = 48 + Math.sin(a * 9 + 1) * 1.2 * (1 - tight), end = 99.5 + Math.sin(a * 13 + axis * 6) * 1.8 * (1 - tight) - Math.abs(a) * 17, m = a / wide, on = across(m); if (!tight && !on) return v;
    const fan = Math.min(r - top, end - r, on ? 9 : -4), box = Math.min(11.5 - Math.abs(side), along + 22, 9 - along), in1 = fan + (box - fan) * tight; if (in1 <= 0) return v; if (in1 < 1.2) return line; if (tight > 0.5) return paperAt(side, along);
    const { q, back } = on ?? { q: 2.5, back: true };
    if (back) { const w = Math.abs(m) % 2; return w < 0.04 ? line : paperAt(side, along); }
    const n = Math.floor(q), f = q - n, c = ink[n]!; if (f * wide * r < 1.1 && n) return (Math.floor(r) & 3) < 2 ? c[3]! : line; if (r < top + 5) return r < top + 4 ? hem : hem2; if (q < 0.06 || q > 4.94) return line;
    // the bump of her legs, and the print of each patch
    if (along < 25) { if (Math.abs(side + 7) < 1.6) return c[2]!; if (Math.abs(side - 4) < 2.4) return c[1]!; }
    if (r > end - 5 && r < end - 3.6) return (Math.floor(q * 24) & 3) < 2 ? c[3]! : c[0]!;
    return n === 0 ? ((x & 3) === 0 && (y & 3) === 0 ? c[1]! : c[0]!) : n === 1 ? ((x + y) % 6 === 0 ? c[1]! : c[0]!) : n === 2 ? ((x >> 2) + (y >> 2)) & 1 ? c[1]! : c[0]! : n === 3 ? (y % 5 === 0 ? c[1]! : c[0]!) : (x + y * 2) % 7 === 0 ? c[1]! : c[0]!;
  });
  // the kana are sewn on, and a name tape under them has the English. When the quilt closes the kana sink into the cloth, and
  // the tape goes in from both ends
  const gone = ramp(t, 38.94, 39.05); if (gone >= 1) return;
  { const half = Math.round(40 * (1 - soft(ramp(t, 38.92, 39.05)))), x = half; p.within(160 - Math.round(Math.sin(axis) * 44) - half, 0, half * 2, H, () => { p.rect(x - 38, 128, 78, 11, '#1c1636'); p.rect(x - 39, 126, 78, 12, '#d8d0e4'); p.rect(x - 39, 137, 78, 1, '#a098bc'); for (const e of [-38, 36]) for (let q = 0; q < 3; q++) p.rect(x + e, 128 + q * 3, 2, 1, '#c06878'); english(p, k.lines[2]!, t, x, 128, { color: '#34285c', align: 'middle', only: [0] }); }); }
  kana.forEach((c, i) => { const a = (i - 2) * wide - axis, x = ox + Math.sin(a) * 66, y = oy + Math.cos(a) * 66 + 2, up = lite[i]!, hot = up * clamp01(1 - (t - c.at - 0.12) / 1.4), cloth = mix(PATCH[i]!, '#ffe8c8', 0.12); if (up > 0) glow(p, x, y, 15, THREAD[i]!, (0.24 * up + hot * 0.2) * (1 - gone)); if (up > 0) k.put(p, c.ch, x, y, mix(mix(mix(PATCH[i]!, '#ffffff', 0.32), mix(THREAD[i]!, '#ffffff', 0.35 + hot * 0.5), up), cloth, gone), 1, mix('#1c1636', cloth, gone)); });
}
/** The dots of a kana with clear strokes of its voice (go, ze, gi), from its corner. */
export function dotsOf(k: Kit, ch: string): { at: readonly (readonly [number, number])[]; w: number; h: number } { const [base, mark] = ch.normalize('NFD'), g = k.glyph(base!); if (!mark) return g; return { at: [...g.at, ...[0, 1].flatMap((n) => [[0, 0], [1, 1], [1, 2], [2, 3]].map(([a, b]) => [g.w - 1 + n * 3 + a!, -3 - n + b!] as const))], w: g.w, h: g.h }; }
/** A small kana with an outline. The two strokes of a voiced one (go, ze, ji) run together in the font, so they are drawn here. */
function voiced(k: Kit, p: Hand, ch: string, x: number, y: number, c: string, edge: string) {
  const [base, mark] = ch.normalize('NFD'); k.put(p, base!, x - (mark ? 1 : 0), y, c, 1, edge); if (!mark) return;
  const dots = [0, 1].flatMap((n) => [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2], [2, 2]].map(([a, b]) => [x + 4 + n * 4 + a!, y - 8 - n + b!] as const)); for (const [a, b] of dots) p.rect(a - 1, b - 1, 3, 3, edge); for (const [a, b] of dots) p.dot(a, b, c);
}

// ---- the shot ----------------------------------------------------------------------------------------------------------
/** The reflection in the cup. It moves until the view is still, and then it stays as it is while the coffee comes. */
const mirror = new Uint32Array(W * H); let last: Uint32Array | null = null;
/** The reflection in the still view. `_sleep-lamp.ts` asks for it at load, so that it costs no slow frame when the rim lands. */
export function lastWater(k: Kit, p: Hand): Uint32Array { if (!last) { water(k, p, RIM); last = p.dots.slice(); } return last; }
/** From this share of the move on the cup and its table are drawn over the water. */
const INSIDE = 0.3;
/** Where the rim is at `t`, as the street that the town stands on. Its first lot is at the 2 of the clock. */
export function globe(t: number): Bent { const u = slam(t, WIDE, 0.3), z = ((t < RIM ? Math.exp(1.66 * (1 - move(t))) : lerp(1, FAR, u)) * R) / SMALL; return { c: -41, rho: SMALL, z, x: 160, y: lerp(92, 98, u) + jolt(t, RIM, 2) + jolt(t, WIDE) - SMALL * z, shut: 1 }; }
/** The whole table at `t`, up to TURNS_TO. */
export function cupPage(k: Kit, p: Hand, t: number) {
  const b = globe(t), z = (b.z * SMALL) / R, cy = b.y + SMALL * b.z, wide = slam(t, WIDE, 0.3), kana = k.kana(3); p.t = t;
  table(p, t, 160, cy, z, (t > RIM + 0.36 && wide === 0) || t > WIDE + 0.36, Math.max(0.55 * ramp(t, 39.95, 40.1), 0.8 * wide));
  if (t > 39.7) { town(k.a, t, kana); bend(p, k.a, b); }
  cup(k, p, t, 160, cy, z, t < RIM + 0.9 ? mirror : null); if (t < 39.7) return;
  for (let i = 12; i >= 0; i--) { const h = perch(t, i, kana), s = h && placed(b, h.s, h.h, 13); if (s) sheep(k, p, s.x, s.y + (t > kana[i]!.at + 0.7 && Math.floor(t * 1.4 + hash(i, 5) * 2) % 2 ? 1 : 0), s.a, i, h.u, t >= kana[i]!.at - 0.02 ? kana[i]!.ch : '', 1); }
  english(p, k.lines[3]!, t, 160, 6, { color: '#f0ecff', edge: '#0a0a20', align: 'middle' });
}
/** The view turns down from the cold street into its reflection. The street goes up out of the picture, and the city hangs
 *  upside down in the still water, a little to the left, so that its wheel and its moon come to their places on the table. The
 *  reflection does not get smaller when the view goes back, because what it shows is far away. When the table is there (`INSIDE`), one
 *  sees the water only in the cup, and only those dots are worked out. The water takes nothing from the city below its curb. */
function water(k: Kit, p: Hand, t: number) {
  k.b.within(0, 0, W, CURB + 2, () => city(k, k.b, t)); const u = move(t), b = u > INSIDE ? globe(t) : null, cy = b ? b.y + SMALL * b.z : 0, seen = b ? (POT * SMALL * b.z) / R + 4 : 0, line = Math.round(lerp(CURB, -38, u)), d = CURB - line, pan = Math.round(26 * u), src = k.b.dots, m = lerp(1.75, 1, u), wave = lerp(1, 0.55, u), still = soft(ramp(t, TILT, TILT + 1)), calm = Math.round(still * 32), t8 = held(t, 6) * 2.2, wet = abgr('#0c1c44'), SKY = ['#0d1933', '#0b1630', '#09132c'].map(abgr), halo = abgr('#213c69'), to = p.dots;
  // over the top of the page the sky goes on in its own colour, with the rest of the light of the moon, and it gets a little darker
  const above = (x: number, y: number, sx: number, sy: number) => { if (hash(x, y, 77) < 0.004) return blend(SKY[0]!, 0xffffe0c0, 16); if (dither(sx, sy & 3, 0.7 * (1 - Math.hypot(sx - 268, sy - 21) / 30))) return halo; const g = Math.min(1.99, Math.max(0, (-sy - 8) / 32)), n = Math.floor(g); return SKY[dither(x, y, g - n) ? n + 1 : n]!; };
  for (let y = 0; y < H; y++) for (let [x, end] = b ? chord(160, cy, seen, y) : [0, W]; x < end; x++) {
    if (y < line + 2) { to[y * W + x] = src[(y + d) * W + Math.min(W - 1, x + pan)]!; continue; }
    const q = y - line - 2, sy = CURB - 2 - Math.floor(q * m + 0.2) /* (so that not every fourth row steps in the first frame) */, a = x + pan + Math.round(Math.sin(y * 1.3 + t8) * (0.6 + Math.min(q, 40) * lerp(0.06, 0.03, still)) * wave), sx = a >= W ? 2 * W - 1 - a : Math.max(0, a);
    // it starts as the wet street of the city, with its pools and its road, and gets still
    const v = sy >= 0 ? src[sy * W + sx]! : above(x, y, sx, sy), w = blend(v, wet, 7); to[y * W + x] = calm < 32 ? blend(soaked(v, x + pan, q, COLD_WET, COLD_ROAD), w, calm) : w;
  }
  p.within(-pan, -d, W + pan, H + d, () => lone(p, t, held(t, 12)));
}
export const CUP: readonly Shot<Kit>[] = [{ at: TILT, name: 'the cup', draw: (k, q) => {
  const p = k.page, t = q.t; if (t < RIM) { water(k, p, t); mirror.set(p.dots); } else if (t < RIM + 0.95) mirror.set(lastWater(k, p)); if (move(t) > INSIDE) cupPage(k, p, t);
} }];
