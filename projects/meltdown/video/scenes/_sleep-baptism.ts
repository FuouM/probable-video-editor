// "Sleep", 1:26.5 to 1:37.2: "then I feel as if all would be forgiven". The baptism (the director), seen from straight above.
//   86.55  she comes down in the water. The ink of the letter is still round her
//   88.91  she goes under. On "yurusareru" the light comes up, she comes up with it, and the ink goes away from her
//   90.20  the water takes her to a beach that is full of old things
//   90.91  a great wave comes in, faster and faster. It comes down on the crash and washes all of it away (the director)
//   93.40  the water goes back, the sand is clean, and the view turns in three dimensions, from above to the shore (the director). She sits up
// The ground is one plane. The shore of interlude 1 (_sleep-shore.ts) is what a level camera sees of it, so the turn ends on that picture. A place on the
// ground is (X, Z) in dots: X to the right, and Z away from the camera of the shore. FLAT / Z is its row under the horizon there.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import type { PixelPose } from './_pixel-rin';
import { disc } from './_sleep-city';
import { fillNear } from './_sleep-fill';
import { H, Hand, W, clamp01, dither, glow, hash, haze, held, jolt, lit, ramp, rin, ring, soft, type Kit } from './_sleep-kit';
import { ball } from './_sleep-race';
import { F, FLAT, HORIZON, at, atShore, boat, dune, type View } from './_sleep-coast';
import { MOONLIT, across, bells, columns, crab, edge, ground, knees, leaked, mirrorAt, moonShadow, moonlit, seaAt, shadowAt, sits, skyAt, surf, swell, warmShore } from './_sleep-shore';
import { bubbleAt, falling, words } from './_sleep-sink';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';
import { foamAt, waterAt } from './_sleep-water';

const HIT = 86.54545, UNDER = 88.90909, RISE = 89.45455, BREAK = fillNear(91), CRASH = 92.36364, TILT = 93.4, SHORE_AT = 97.2, SITS = 95, CRAB = 94.95;
const HER_X = -48;
const nightAt = (t: number) => soft(ramp(t, 90.6, 91.5));

// ---- the camera -----------------------------------------------------------------------------------------------------------------------
/** It is over her until the water goes back. Then it goes down on an arc round her, and looks up as it goes, until it is level. */
function viewAt(t: number): View {
  const q = soft(ramp(t, TILT, SHORE_AT - 0.05)), look = (1 - q) * 1.570796, low = Math.atan(100 / F), up = lerp(1.570796, low, q), r = lerp(F, hypot(F, 100), q), her = lerp(560, F, soft(ramp(t, 90.1, 92.1)));
  return { q, cx: HER_X * (1 - q), cy: r * Math.sin(up), cz: her - r * Math.cos(up), row: lerp(90, HORIZON, q) + jolt(t, CRASH, 4), sin: Math.sin(look), cos: Math.cos(look) };
}
const herZ = (t: number) => lerp(560, F, soft(ramp(t, 90.1, 92.1)));

// ---- the ground -----------------------------------------------------------------------------------------------------------------------------
/** The end of the water, in rows of the shore. It is calm, then the great wave goes over all of the sand, and then it is the edge of the shore. */
function endAt(x: number, t: number): number {
  if (t < BREAK.go) return 150 + Math.sin(x * 0.04) * 4 + Math.sin(x * 0.013 - t) * 5 + 2 * Math.sin(t * 2.2); return t < CRASH ? 150 + (BREAK.go - t) * -40 : edge(x, t);
}
/** The end of the water for each column before the crash, and the foam of the last `field`: after the crash it lies over all things (`wave`). */
const calm = columns(() => 0), foam = new Uint32Array(W * H);
function field(p: Hand, t: number, v: View) {
  const T = held(t, 12), night = nightAt(t), clean = t > CRASH ? 1 : 0, holy = soft(ramp(t, RISE - 0.1, RISE + 0.5)) * (1 - night), hz = herZ(t), light0 = lerp(0.7 + 0.26 * holy - 0.24 * soft(ramp(t, UNDER - 0.1, UNDER + 0.3)) * (1 - ramp(t, RISE - 0.1, RISE + 0.2)), 0.3, night), top = v.q, damp = abgr('#1c2658'), sea = t < CRASH ? null : seaAt(t), ends = sea ? sea.ends : columns((x) => endAt(x, t), calm);
  // the great wave covers the first rows, so nothing is drawn there
  for (let y = t > COMES && t < CRASH ? Math.max(0, Math.floor(frontAt(t) - 8)) : 0; y < H; y++) {
    const b = -(y - v.row) / F, dy = -v.sin + b * v.cos; if (dy > -1e-4) { const from = v.row - (F * v.sin) / v.cos; for (let x = 0; x < W; x++) p.dots[y * W + x] = skyAt(x, Math.floor(HORIZON - (from - y))); continue; }
    const s = v.cy / -dy, Z = v.cz + s * (v.cos + b * v.sin), d = FLAT / Math.max(1, Z), yf = HORIZON + d;
    for (let x = 0; x < W; x++) {
      const X = v.cx + ((x - 160) / F) * s, xf = 160 + (X * d) / 100, i = y * W + x, e = across(ends, xf);
      if (yf <= e) {
        const f = surf(xf, yf, e, t); foam[i] = f; if (f) { p.dots[i] = f; continue; }
        // the sea. From above it is deep and full of light, and at the shore it has swells and the way of the moon
        const r = Math.sqrt((X - HER_X) * (X - HER_X) + (Z - hz) * (Z - hz)), a = top < 0.999 ? waterAt(X, Z, t, light0 + 0.3 * holy * clamp01(1 - r / 110) + 0.12 * clamp01(1 - r / 90), x, y) : 0, w = top > 0.001 ? swell(xf, yf, e, t, x, y) : 0; p.dots[i] = top <= 0.001 ? a : top >= 0.999 ? w : blend(a, w, Math.min(32, Math.floor(top * 32 + 0.5 + (dither(x, y, 0.5) ? 0.5 : 0))));
      } else {
        foam[i] = 0; let c = ground(xf, yf, x, y); const wet = yf < (sea ? across(sea.wet, xf) : e + 5); if (!clean) c = blend(c, STAIN, stainAt(X, Z, x, y)); if (wet) { c = blend(c, damp, 9); if (top > 0) c = blend(c, mirrorAt(xf, yf), Math.round(9 * top ** 3)); if (top < 1 && hash(Math.floor(X / 2), Math.floor(Z / 2), Math.floor(T * 2)) > 0.985) c = blend(c, PALE, Math.round(20 * (1 - top))); } p.dots[i] = t > CRASH ? leaked(c, xf, yf, t) : c;
      }
    }
  }
}
const PALE = abgr('#a8d0ec'), STAIN = abgr('#0c0e28');
/** Dark blots on the sand before the wave: the ink of all that was written and not said. */
const BLOTS = Array.from({ length: 9 }, (_, i) => [HER_X - 150 + hash(i, 1) * 300, 96 + hash(i, 2) * 88, 11 + hash(i, 3) * 17] as const);
function stainAt(X: number, Z: number, x: number, y: number): number { let k = 0; for (const [a, b, r] of BLOTS) { const u = X - a, w = Z - b, q = u * u + w * w, m = r * 1.16 + 4; if (q > m * m) continue; const d = Math.sqrt(q) + Math.sin(Math.atan2(w, u) * 5 + a) * r * 0.16; if (d < r) k = Math.max(k, 17); else if (d < r + 4 && dither(x, y, 0.5)) k = Math.max(k, 9); } return k; }

// ---- the old things ---------------------------------------------------------------------------------------------------------------------------
const LINE = '#141a3c';
/** What lies on the sand, seen from above: a clock, the letter, a photo, a page of the calendar, a cup, an umbrella, a book, a marble. */
function thing(p: Hand, kind: number, x: number, y: number, seed: number) {
  x = Math.round(x); y = Math.round(y); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return; const a = hash(seed, 5) * 6.283;
  const card = (w: number, h: number, c: string) => { p.rect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 3, LINE); p.rect(x - w / 2, y - h / 2, w, h, c); };
  if (kind === 0) { disc(p, x, y + 1, 10, LINE); disc(p, x, y, 9, '#c8905c'); disc(p, x, y, 7, '#f0ead8'); for (let i = 0; i < 12; i += 3) p.dot(x + Math.cos(i * 0.5236) * 6, y + Math.sin(i * 0.5236) * 6, LINE); p.line(x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5, LINE); p.line(x, y, x + Math.cos(a * 3) * 3, y + Math.sin(a * 3) * 3, '#c84c5c', 2); }
  else if (kind === 1) { card(20, 13, '#dce4fc'); p.line(x - 10, y - 6, x, y + 1, '#8c9cd8'); p.line(x + 9, y - 6, x, y + 1, '#8c9cd8'); p.rect(x - 1, y, 3, 3, '#6c8cf0'); }
  else if (kind === 2) { card(15, 18, '#d8d4e8'); p.rect(x - 5, y - 7, 11, 10, ['#6c9cb4', '#c88878', '#7c9c84'][seed % 3]!); p.rect(x - 5, y, 11, 3, '#3c4870'); p.rect(x - 1, y - 4, 3, 4, '#f0d0a0'); }
  else if (kind === 3) { card(17, 20, '#c0cae8'); p.rect(x - 7, y - 9, 15, 7, '#4c4478'); for (let i = 0; i < 12; i++) p.rect(x - 6 + (i % 4) * 4, y + (i >> 2) * 3, 2, 2, i < 9 ? '#d04458' : '#8494c8'); }
  else if (kind === 4) { disc(p, x, y + 1, 9, LINE); disc(p, x, y, 8, '#e8e4f0'); disc(p, x, y, 5, '#a8b4d8'); disc(p, x, y, 4, '#4c3040'); p.rect(x + 8, y - 1, 4, 3, '#e8e4f0'); }
  else if (kind === 5) { for (let j = -15; j <= 15; j++) for (let i = -15; i <= 15; i++) { const r = hypot(i, j), n = Math.floor(((Math.atan2(j, i) + a) / 6.283) * 8 + 16), in1 = 14 - 2.4 * Math.abs(Math.sin((((Math.atan2(j, i) + a) / 6.283) * 8) * 3.1416)) ** 3; if (r <= in1 + 1) p.dot(x + i, y + j, r > in1 ? LINE : n & 1 ? '#d8586c' : '#a83c5c'); } p.rect(x - 1, y - 1, 2, 2, '#f0dca0'); }
  else if (kind === 6) { card(22, 15, '#e8dcc0'); p.rect(x, y - 7, 1, 15, '#8c7c94'); for (let j = 0; j < 4; j++) { p.rect(x - 9, y - 5 + j * 3, 7, 1, '#7c7898'); p.rect(x + 3, y - 5 + j * 3, 6 - (j % 2) * 2, 1, '#7c7898'); } }
  else ball(p, x, y, 6 + hash(seed, 6) * 2, seed, a);
}
const THINGS: readonly (readonly [kind: number, X: number, Z: number])[] = [[5, -168, 172], [0, -122, 158], [1, -92, 128], [7, -140, 118], [2, -60, 146], [3, -22, 122], [6, -104, 176], [4, 4, 160], [7, -38, 164], [0, 66, 132], [2, 34, 118], [1, 38, 166], [5, 92, 158], [7, 14, 136], [3, 104, 118], [7, 72, 174], [6, -176, 122], [2, -138, 188]];

// ---- the great wave -------------------------------------------------------------------------------------------------------------------------------
/** The great wave comes from above, faster and faster. On the crash it is the first wave of the shore, and its foam is the foam of the sea there (`surf`). For a
 *  moment it still lies over her and over all that is on the sand. */
const COMES = 90.95, frontAt = (t: number) => -12 + 300 * ramp(t, COMES, CRASH) ** 3.6, front = new Float64Array(W);
function wave(p: Hand, t: number, v: View) {
  if (t < COMES || t > 92.9) return; const before = frontAt(t), T = held(t, 15);
  if (t >= CRASH) { for (let i = 0; i < foam.length; i++) if (foam[i]) p.dots[i] = foam[i]!; }
  else for (let x = 0; x < W; x++) front[x] = before + Math.sin(x * 0.045 + T * 1.3) * 5 + Math.sin(x * 0.13 - T * 4) * 2.5 + 4 * hash(x >> 2, Math.floor(T * 8));
  if (t < CRASH) for (let y = 0; y < Math.min(H, before + 21); y++) {
    const b = -(y - v.row) / F, dy = -v.sin + b * v.cos; const s = v.cy / -dy, Z = v.cz + s * (v.cos + b * v.sin);
    for (let x = 0; x < W; x++) {
      const X = v.cx + ((x - 160) / F) * s, i = y * W + x, n = front[x]! - y; if (n < -9) continue; if (n < 0) p.dots[i] = blend(p.dots[i]!, STAIN, Math.round(12 * (1 + n / 9))); else p.dots[i] = n < 5 ? WHITE : foamAt(X, Z, t, -before * 0.9, 0) || WHITE;
    }
  }
  if (t < CRASH + 0.5) for (let i = 0; i < 60; i++) { const u = (T * 2.6 + hash(i, 31)) % 1, x = hash(i, 32) * W, y0 = t < CRASH ? before : 170 - 150 * hash(i, 33); p.rect(x + (hash(i, 34) - 0.5) * 30 * u, y0 - 4 + 26 * u - 30 * u * (1 - u), u < 0.5 ? 2 : 1, 2, '#ffffff'); }
}
const WHITE = abgr('#ffffff');

// ---- her, the ink, and the flowers ------------------------------------------------------------------------------------------------------------------
const INKS = [0, 0.1, 0.2, 0.3, 0.42, 0.54].map((k) => lit('#4c98e4', k)), NIGHT = Array.from({ length: 9 }, (_, i) => lit('#8cb0f0', (0.16 * i) / 8));
const RESTS = (t: number): PixelPose => { const s = Math.sin(held(t, 6) * 1.3), q = Math.sin(held(t, 6) * 0.9 + 1); return { way: 0, legs: [[8 + 3 * s, 14, 'hang'], [-4 - 3 * q, 12, 'hang']], arms: [[8, 14, 78 + 7 * q], [8, 14, 84 - 7 * s]], bow: [Math.round(s), 0], eyes: 'shut', mouth: t > RISE + 0.3 ? 'smile' : 'none', ...(t > RISE + 0.3 && { blush: true }) }; };
/** How deep she is under the water, 0 to 1: after the jump, and then in the baptism. */
const under = (t: number) => Math.max(1 - soft(ramp(t, HIT + 0.2, 87.5)), soft(ramp(t, UNDER - 0.15, UNDER + 0.3)) * (1 - soft(ramp(t, RISE - 0.12, RISE + 0.3))));
function her(p: Hand, t: number, v: View) {
  const { x, y } = at(v, HER_X, herZ(t)), u = under(t), T = held(t, 12), breath = Math.sin(t * 1.4) * 1.5, washed = soft(ramp(t, RISE, RISE + 1.1));
  // the ink that is round her, and how it goes
  if (t < 91.4) for (let i = 0; i < 13; i++) { const a = i * 0.483 + hash(i, 41), r = 13 + 12 * hash(i, 42) + washed * (95 + 90 * hash(i, 43)), X = x + Math.cos(a + washed * 0.7) * r * 1.2, Y = y + Math.sin(a + washed * 0.7) * r, R = (10 + 6 * hash(i, 44)) * (1 + washed * 0.6); haze(p, X - R, Y - R, R * 2, R * 2, '#2440a0', (b, c) => { const d = hypot(b - X, c - Y) / R + 0.13 * Math.sin(b * 0.5 + c * 0.4 + T * 2); return d < 1 ? 0.8 * (1 - d ** 2) * (1 - washed) * soft(ramp(t, 86.7, 87.4)) * 1.5 : 0; }); }
  for (const [a, k] of [[HIT, 1], [RISE, 1.15], [RISE + 0.18, 0.7]] as const) { const s = t - a; if (s < 0 || s > 1.5) continue; for (const q of [0, 0.16, 0.34]) if (s > q) ring(p, x, y, 10 + (s - q) * 150 * k, s < 0.5 ? '#ffffff' : '#c4ecff', 1, 0.1 + (s - q) * 0.5, 3); }
  if (t > RISE - 0.05 && t < 91.6) glow(p, x, y, 62 + 6 * Math.sin(t * 3), '#fff8dc', 0.55 * soft(ramp(t, RISE - 0.05, RISE + 0.25)) * (1 - nightAt(t)));
  if (t < BREAK.lights[0]!) { const s = since(t); if (s < 0.9) ring(p, x, y, 24 + s * 26, '#d8f4ff', 1, 0.3 + s * 0.6, 5); }
  // on the water, she looks to us
  if (t < CRASH) { const inks = nightAt(t) > 0 ? NIGHT[Math.round(8 * nightAt(t))]! : INKS[Math.round(5 * u)]!, turn = lerp(lerp(3.14, 1.75, soft(ramp(t, HIT, 87.8))) + 0.05 * Math.sin(t), 1.5708, soft(ramp(t, 90.2, 92.2))); falling(p, t, x, y + breath, RESTS(t), turn, 1 - 0.2 * u, inks); if (u > 0.1) for (let i = 0; i < 12; i++) { const w = (t * 0.9 + hash(i, 51)) % 1; bubbleAt(p, x + (hash(i, 52) - 0.5) * 40 * (0.4 + w), y + (hash(i, 53) - 0.5) * 40 * (0.4 + w), (0.6 + 3 * hash(i, 54)) * Math.sin(w * 3.14) * u); } return; }
  // the water is gone, and the wave took her smile (the director: she is too happy here). She lies there, opens her eyes, gets up, and turns to the sea. Each drawing has her true size (the director: she was squashed)
  const s = t - SITS, flat = s < 0.12, X = Math.round(x), Y = Math.round(y), shade = ramp(t, 94.2, 94.8) * 0.5, rx = flat ? 27 : 13, ry = lerp(9, 2.4, flat ? v.q : 1); shadowAt(p, X, Y, rx, ry, shade * 0.9);
  if (flat) rin(p, { lie: 1, eyes: s < -0.5 ? 'shut' : 'half', arms: [[60, 60 + 6 * (p.beat(2, 1.2) ? 1 : 0), 10], [0, 6, 4]], legs: [[10, 30], [0, 6]] }, X, Y + Math.round(8 * (1 - v.q)), MOONLIT);
  else if (s < 0.42) falling(p, t, X + (s < 0.27 ? 7 : 3), Y - (s < 0.27 ? 12 : 17), { way: 6, seat: 0, lean: -3, eyes: 'half', bow: [1, 1] }, s < 0.27 ? 0.95 : 0.42, 1, MOONLIT);
  else { const pose: PixelPose = s < 1.05 ? { way: 6, seat: 0, sink: s < 0.55 ? 1 : 0, eyes: s < 0.75 ? 'half' : 'open', bow: [0, s < 0.55 ? 1 : 0] } : s < 1.17 ? { way: 5, seat: 0, eyes: 'open', bow: [1, 0] } : sits(t); moonShadow(p, t, pose, X, Y, v.q * soft(ramp(s, 0.42, 1.2))); moonlit(p, pose, X, Y, soft(ramp(s, 0.42, 1.2))); }
}
const since = (t: number) => { const b = t - HIT; return b < 0 ? 9 : b % 1.4545454; };
/** A white water flower, seen from above. It opens when its syllable is sung, and the kana is in the middle of it. */
function flower(k: Kit, p: Hand, ch: string, x: number, y: number, s: number, seed: number, t: number) {
  if (s < -0.12) return; const open = s < 0 ? 0.35 : s < 0.1 ? 1.12 : 1, a0 = seed * 1.7 + 0.04 * Math.sin(held(t, 6) * 1.2 + seed), pink = seed % 3 === 1; x = Math.round(x + Math.sin(held(t, 8) * 1.1 + seed) * 1.2); y = Math.round(y + Math.cos(held(t, 8) * 0.9 + seed * 2) * 1.2);
  disc(p, x + 3, y + 4, 12 * open, '#1c5078'); disc(p, x + 2, y + 3, 11 * open, '#3c9484');
  for (const [n, r, w, c, e] of [[8, 9, 5, pink ? '#ffd8e8' : '#e4ecff', '#8c98d8'], [8, 6.5, 4.6, pink ? '#fff0f6' : '#fbfdff', '#b8c0ec']] as const) for (const g of [1, 0]) for (let i = 0; i < n; i++) { const a = a0 + ((i + (n === 8 && r < 8 ? 0.5 : 0)) / n) * 6.283; disc(p, x + Math.cos(a) * r * open, y + Math.sin(a) * r * open, w * open + g * 0.9, g ? e : c); }
  if (s >= 0) { disc(p, x, y, 8.4, s < 0.12 ? '#ffffff' : '#fff8dc'); k.put(p, ch, x, y, s < 0.18 ? '#d8486c' : '#2c3478'); }
}
function flowers(k: Kit, p: Hand, t: number) {
  if (t < UNDER - 0.2 || t > CRASH) return; const all = k.kana(17), half = 9; all.forEach((c, i) => { const low = i >= half, n = low ? all.length - half : half, j = low ? i - half : i, x = 160 + (j - (n - 1) / 2) * 31, y = low ? 144 + (j % 2) * 3 : 28 + (j % 2) * 4; flower(k, p, c.ch, x, y, t - c.at, i, t); });
}

export function baptism(k: Kit, p: Hand, t: number) {
  warmShore(k.b); p.t = t; const v = viewAt(t); field(p, t, v);
  if (v.cos > 0.2) knees(p, Math.round(v.row - (F * v.sin) / v.cos));
  if (t < CRASH) for (const [i, [kind, X, Z]] of THINGS.entries()) { const e = at(v, X, Z); thing(p, kind, e.x, e.y, i); }
  // the boat and the grass stand on the sand, and the camera finds them
  if (t > 90.3) boat(p, v, t < CRASH ? 0 : soft(clamp01((edge(262, t) - 158) / 16)), t); if (t > CRASH) bells(p, t, (x, y) => atShore(v, x, y));
  const things = () => { if (t < 90.3) return; dune(p, t, v, (x, y) => t > BREAK.go && y < endAt(x, t)); const c = atShore(v, 196, 172); // the crab digs itself out when the water is gone: first its eyes, and some sand flies
    const dug = soft(ramp(t, CRAB, CRAB + 0.7)), base = Math.round(c.y) + 2; if (dug > 0) { const deep = Math.round(9 * (1 - dug)), hop = t < CRAB + 0.5 && p.beat(2, 9) ? 1 : 0; p.within(0, 0, W, Math.min(H, base), () => p.within(Math.round(c.x) - 196 + hop, base - 174 + deep, W * 2, H * 2, () => crab(p, t))); if (dug < 1) for (let i = 0; i < 9; i++) { const u = (t * 2.4 + hash(i, 72)) % 1; p.rect(c.x + (hash(i, 73) - 0.5) * 22 * (0.4 + u), base - 1 - 12 * u * (1 - u) * (0.5 + hash(i, 74)), 1, 1, i & 1 ? '#6c74a8' : '#40487c'); } } };
  if (t < CRASH) things(); flowers(k, p, t); her(p, t, v); if (t >= CRASH) things();
  wave(p, t, v);
  if (t < HIT + 0.45) haze(p, 0, 0, W, H, '#f4fdff', () => 1 - ramp(t, HIT, HIT + 0.42)); if (t < 89.4) words(k, p, t);
  const l = k.lines[17]!; if (t > l.start - 0.1 && t < CRASH + 0.05) english(p, l, t, 160, 168, { color: '#f4fbff', edge: '#16306c', align: 'middle' });
}
export const BAPTISM: Part = { from: HIT, to: SHORE_AT, warm: (k) => warmShore(k.b), shots: [{ at: HIT, name: 'baptism', draw: (k, q) => baptism(k, k.page, q.t) }] };
