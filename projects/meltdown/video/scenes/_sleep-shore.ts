// "Sleep", 1:37.2 to 1:42.5, interlude 1: the shore (the director: watched from the shore, very watery). The wave of _sleep-baptism.ts brought her here,
// and the view has turned from above to this place. She sits on the sand in front of the sea. The waves come, break, run up the sand and go back, each in its own time (the director: not with the chords). Each bell is a light on the water.
// Houses stand in the sea, and one window is on. Then it rains, and the rain is on a window.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { castShadow } from '@pve/engine/dotcast';
import { cut } from './_cast';
import { chords } from './_midi';
import { aerial, disc } from './_sleep-city';
import { F, FLAT, HORIZON, LEVEL, boat, byBoat, dune, leak } from './_sleep-coast';
import { foamAt, lace, sine } from './_sleep-water';
import { FIGURES, H, W, clamp01, dither, hash, haze, held, lit, mix, ramp, rin, ring, soft, type Hand, type Kit } from './_sleep-kit';
import { PIXEL_INKS, type PixelPose } from './_pixel-rin';
import type { Part } from './_sleep-stage';

const SAND = 126;
const FROM = 97.2, BELLS = chords('bell', 92.3, 104).map((c, i) => ({ at: c.at, x: 26 + hash(i, 1) * 268, y: HORIZON + 10 + hash(i, 2) * 44 }));
const RAINS = 98.18182;
/** All of her in one light colour: the moon is in front of her, so she has a thin edge of light. */
const EDGE = Object.fromEntries(Object.keys(PIXEL_INKS).map((c) => [c, '#b8dcf8']));
/** The sky with the moon and no houses, and the feet of the houses in the first rows of the sea. */
let plain: Uint32Array | null = null, feet: Uint32Array | null = null;
let still: Uint32Array | null = null, sand: Uint32Array | null = null;
const SKY = ['#070b26', '#0b1236', '#111c4a', '#1a2c62', '#28447e', '#3c629c', '#5c88b8'], SEA = ['#8cb8dc', '#5c8cc4', '#3c68ac', '#284c90', '#1c3874', '#14285c'], DUNE = ['#4c5488', '#40487c', '#363e70', '#2c3462'];
const step = (list: readonly number[], v: number, x: number, y: number) => { const a = Math.max(0, Math.min(list.length - 1.001, v)), n = Math.floor(a); return list[n + (dither(x, y, (a - n - 0.5) * 2 + 0.5) ? 1 : 0)]!; };
/** A block that stands in the sea up to its knees, and leans a little. */
function sunken(p: Hand, x: number, w: number, h: number, lean: number, seed: number) {
  for (let j = 0; j < h; j++) { const X = x + Math.round((j * lean) / 10), y = HORIZON + 3 - j; p.rect(X, y, w, 1, j > h - 3 ? '#6c94c8' : '#22386e'); p.rect(X, y, 1, 1, '#6c94c8'); p.rect(X + w - 2, y, 2, 1, '#182a58'); if (j % 5 > 1 && j < h - 5 && j > 2) for (let q = 3; q + 3 < w; q += 5) { const on = hash(seed, q, Math.floor(j / 5)), warm = seed === 2 && q === 8 && Math.floor(j / 5) === 3; p.rect(X + q, y, 3, 1, warm ? '#ffe09c' : on > 0.8 ? '#6cb0dc' : '#13224c'); } }
  const X = x + Math.round((h * lean) / 10); p.rect(X + 3, HORIZON - h - 2, 6, 5, '#22386e'); aerial((a, b, c, d) => p.rect(a, b, c, d, '#6c94c8'), X + w - 6, HORIZON - h - 7, 10);
}
export function warmShore(p: Hand) {
  if (still) return; const sky = SKY.map(abgr), dune = DUNE.map(abgr);
  p.each(0, 0, W, H, (_v, x, y) => (y < HORIZON ? step(sky, (y / HORIZON) ** 1.3 * 5.2 + 1.5 * Math.max(0, 1 - hypot(x - 160, (y - HORIZON) * 1.2) / 120), x, y) : step(dune, 0.4 + (y - SAND) / 22 + Math.sin(x * 0.05 + y * 0.3) * 0.35, x, y)));
  for (let i = 0; i < 120; i++) { const y = hash(i, 11) ** 1.4 * 44; p.dot(hash(i, 12) * W, y, i % 5 ? '#6c8cc8' : '#e8f4ff'); }
  // the moon of the chorus, and it goes down
  disc(p, 160, HORIZON, 46, '#4c78b4'); disc(p, 160, HORIZON, 40, '#d0e8f8'); disc(p, 158, HORIZON - 2, 37, '#f0f8fc'); for (const [a, b, r] of [[-16, -20, 5], [14, -26, 4], [20, -10, 4], [-26, -8, 3]] as const) disc(p, 160 + a, HORIZON + b, r, '#b8d8ec');
  plain = p.dots.slice(0, HORIZON * W); const before = p.dots.slice(HORIZON * W, (HORIZON + 5) * W);
  sunken(p, 18, 26, 34, 1.2, 1); sunken(p, 52, 19, 22, -0.8, 2); sunken(p, 250, 30, 40, -1.4, 3); sunken(p, 288, 20, 25, 1, 4); sunken(p, 222, 15, 14, 1.8, 5);
  for (const [x, h, l] of [[88, 38, 2.6], [110, 24, -1.5], [212, 31, -2.2]] as const) for (let j = 0; j < h; j++) { const X = x + Math.round((j * l) / 10); p.rect(X, HORIZON + 2 - j, 2, 1, '#1a2c5c'); if (j === h - 4 || j === h - 8) p.rect(X - 6, HORIZON + 2 - j, 14, 1, '#1a2c5c'); } p.path([[98, 24], [130, 40], [205, 31]], '#2c4478'); still = p.dots.slice(); feet = still.slice(HORIZON * W, (HORIZON + 5) * W).map((v, i) => (v === before[i] ? 0 : v));
  // the sand near us: shells, small stones, and nothing that was there before the wave
  for (let i = 0; i < 260; i++) { const y = SAND + 6 + hash(i, 13) * 50; p.rect(hash(i, 14) * W, y, 1 + (i % 3 === 0 ? 1 : 0), 1, i % 4 ? '#262e5a' : '#6c74a8'); }
  for (const [x, y, c] of [[212, 160, '#f0b8b0'], [204, 176, '#e8dcc0'], [44, 158, '#b8c8f0'], [176, 174, '#f0b8b0']] as const) { p.blob(x, y, 5, 3, '#20264c', 1, 0.004, false); p.blob(x, y - 1, 4, 3, c, 1, 0.004, false); for (let q = -2; q <= 2; q++) p.line(x, y + 1, x + q * 2, y - 3, mix(c, '#4c4470', 0.4)); }
  // the sand alone is wider and longer, for the view from above
  for (let y = SAND; y < SAND + WIDE_H; y++) for (let x = 0; x < WIDE_W; x++) wide[(y - SAND) * WIDE_W + x] = x >= 160 && x < 160 + W && y < H ? p.dots[y * W + x - 160]! : hash(x, y, 15) > 0.985 ? speck[hash(x, y, 16) > 0.75 ? 1 : 0]! : step(dune, 0.4 + (y - SAND) / 22 + Math.sin((x - 160) * 0.05 + y * 0.3) * 0.35, x, y);
  sand = p.dots.slice();
}
const WIDE_W = 640, WIDE_H = 200, wide = new Uint32Array(WIDE_W * WIDE_H), speck = ['#262e5a', '#6c74a8'].map(abgr);
/** The sand at (xf, yf) of this picture, also where the picture ends, for the dot (x, y) of the page. */
export const ground = (xf: number, yf: number, x: number, y: number) => { const j = Math.floor(yf + 1e-6) - SAND, i = Math.floor(xf + 1e-6) + 160; return j < 0 ? step(DUNE_INK, 0.4 + Math.sin(xf * 0.05) * 0.35, x, y) : wide[Math.min(WIDE_H - 1, j) * WIDE_W + (((i % WIDE_W) + WIDE_W) % WIDE_W)]!; };
export const skyAt = (x: number, y: number) => still![Math.max(0, Math.min(HORIZON - 1, y)) * W + x]!;
/** The sky in the wet sand. */
export const mirrorAt = (xf: number, yf: number) => { const row = Math.round(HORIZON - (Math.floor(yf + 1e-6) - HORIZON) * 0.7); return row < 0 ? HIGH_SKY : plain![Math.min(HORIZON - 1, row) * W + Math.max(0, Math.min(W - 1, Math.floor(xf + 1e-6)))]!; };
const HIGH_SKY = abgr(SKY[0]!);
const DUNE_INK = DUNE.map(abgr), SEA_INK = SEA.map(abgr), FOAM = abgr('#f4fbff'), PALE = abgr('#a8d0ec'), MOON = abgr('#f0faff');
/** The waves. One comes every PERIOD seconds: its crest stands up far out and comes nearer, it breaks at the sand and runs up fast, and then it goes back
 *  slowly. The great wave of the chorus is the first of them: it goes over all of the sand, and the next one gets up out of its water (the director: no seam). */
export const FIRST = 92.36364; const PERIOD = 4.1, RUN = 1.05, COMES = 2.3, SPEED = 260, big = (n: number) => (n ? 32 * (0.72 + 0.42 * hash(n, 171)) : 215);
interface Wave { n: number; s: number; up: number; come: number }
let waveT = NaN, wave: Wave = { n: 0, s: 0, up: 0, come: 0 };
function waveOf(t: number): Wave { if (t === waveT) return wave; const u = Math.max(0, t - FIRST) / PERIOD, n = Math.floor(u), s = (u - n) * PERIOD; waveT = t; return wave = { n, s, up: !n ? (1 - clamp01((s - 0.3) / (PERIOD - 0.3))) ** 2.3 : s < RUN ? 1 - (1 - s / RUN) ** 2 : 1 - soft((s - RUN) / (PERIOD - RUN)), come: clamp01((s - PERIOD + COMES) / COMES) }; }
const bow = (x: number, n: number) => Math.sin(x * 0.026 + n * 2.3) * 7 + Math.sin(x * 0.061 + n) * 2.5;
const ripple = (x: number, t: number) => Math.sin(x * 0.07 - t * 0.6) * 2 + Math.sin(x * 0.021 + t * 0.3) * 2;
/** Where the water ends on the sand at x. The sand is higher at the boat, so only the great wave gets to it. */
export function edge(x: number, t: number) { const { n, up } = waveOf(t); return SAND - 6 + (n ? Math.min(big(n) + bow(x, n), 40 - 17 * soft(ramp(x, 200, 240))) : big(n) + bow(x, n) * 3) * up + ripple(x, t); }
/** The lines of the sea at one time, for each column from LEFT to the left of the page: the end of the water, how far down the sand is wet, and the next crest.
 *  They are made once for a frame, since each dot of the sea asks for them. `way` is the way of the moon in each second row: its middle and half its width. */
const LEFT = 480, COLS = 1440, now = { t: NaN, T: 0, s: 0, come: 0, flow: 0, thin: 0, open: 0, room: 0, old: 0, fresh: 0, ends: new Float64Array(COLS), wet: new Float64Array(COLS), crest: new Float64Array(COLS), way: new Float64Array(512) };
export function seaAt(t: number) {
  if (now.t === t) return now; const { s, come } = waveOf(t), T = held(t, 12); now.t = t; now.T = T; now.s = s; now.come = come;
  now.flow = flowAt(t); now.thin = ramp(t, 92.42, 96.6) ** 0.42; now.open = 0.95 * ramp(t, 95, 100.5); now.room = t < 96 ? ramp(t, 92.6, 93) : 0; now.old = t < FIRST ? 0.62 : clamp01(s / PERIOD); now.fresh = t < FIRST ? 1 : soft(s / 0.7);
  for (let i = 0; i < COLS; i++) { const x = i - LEFT, e = edge(x, t); now.ends[i] = e; now.wet[i] = wetTo(x, t, e); if (come > 0) now.crest[i] = crestAt(x, t, T, s, come); }
  for (let row = 0; row < 256; row++) { now.way[row * 2] = 160 + (hash(row, 42) - 0.5) * 8; now.way[row * 2 + 1] = 0.35 + 0.9 * hash(row, Math.floor(T * 3 + row * 0.37), 41); }
  return now;
}
/** A line of columns, for `across`. */
export const columns = (at: (x: number) => number, into: Float64Array = new Float64Array(COLS)) => { for (let i = 0; i < COLS; i++) into[i] = at(i - LEFT); return into; };
/** What such a line is at x, between its columns too. */
export const across = (line: Float64Array, x: number) => { const u = Math.max(0, Math.min(COLS - 1.001, x + LEFT)), i = Math.floor(u), a = line[i]!; return a + (line[i + 1]! - a) * (u - i); };
/** A small crab. It goes a few steps to the side at each bell, and lifts a claw. */
export function crab(p: Hand, t: number) {
  let x = 196; const n = BELLS.filter((b) => t >= b.at).length; for (let i = 0; i < n; i++) x += (hash(i, 71) < 0.5 ? -1 : 1) * 7 * soft(ramp(t, BELLS[i]!.at, BELLS[i]!.at + 0.35)); const s = t - (BELLS[n - 1]?.at ?? -9), goes = s < 0.35, k = goes ? Math.floor(s * 20) % 2 : 0, up = s < 0.7 ? 2 : 0, y = 172, X = Math.round(Math.max(178, Math.min(232, x))), c = '#e88c8c', d = '#a85474';
  p.rect(X - 4, y - 4, 9, 5, '#1a2048'); p.rect(X - 3, y - 4, 7, 3, c); p.rect(X - 2, y - 1, 5, 1, d); p.rect(X - 2, y - 4, 4, 1, '#ffc4b4'); for (const f of [-1, 1]) { p.rect(X + f * 2, y - 6, 1, 2, '#1a2048'); p.dot(X + f * 2, y - 6, '#f4f8ff'); for (let i = 0; i < 2; i++) p.dot(X + f * (5 + i), y + ((i + k) & 1), d); p.rect(X + (f > 0 ? 6 : -7), y - 5 - (f > 0 ? up : 0), 2, 2, c); p.dot(X + f * 5, y - 3, d); }
}
/** The colour `c` of the sand at (xf, yf), with the water that runs out of the boat on it. */
export function leaked(c: number, xf: number, yf: number, t: number): number { const Z = FLAT / (yf - HORIZON), n = leak(((xf - 160) * Z) / F, Z, t); return n ? blend(c, n > 1 ? PALE : LEAK, n > 1 ? 24 : 22) : c; }
const LEAK = abgr('#3c68ac');
/** The feet of the houses and of the poles stand in the first rows of the sea, and the water has a light line round them. `row` is where the horizon is. */
export function knees(p: Hand, row = HORIZON) { for (let j = 0; j < 5; j++) for (let x = 0; x < W; x++) { const v = feet![j * W + x]!, y = row + j; if (y < 0 || y >= H) continue; if (v) p.dots[y * W + x] = v; else if (j && feet![(j - 1) * W + x]) p.dots[y * W + x] = PALE; } }
/** How far wave `n` ran up the sand at x: the end of the water at that moment. */
const markOf = (x: number, n: number) => edge(x, FIRST + n * PERIOD + RUN);
/** The larger of two lines, with a round corner of `k` rows where they cross. */
const joined = (a: number, b: number, k = 4) => Math.max(a, b) + Math.max(0, k - Math.abs(a - b)) ** 2 / (4 * k);
/** How far down the sand is wet. Each wave leaves its own mark where its water was, and each mark goes down slowly to the sea as the sand dries. A new wave does not take the
 *  old mark away (the director: the mark was cut where the next wave came). */
const wetTo = (x: number, t: number, e: number) => {
  const { n, s } = waveOf(t); let to = joined(e, 380 - 262 * soft(ramp(t, 94.4, 99.5)) + bow(x, 5));
  for (let m = Math.max(1, n - 1); m <= n; m++) { const age = t - FIRST - m * PERIOD - RUN; to = joined(to, m === n && s < RUN ? e : markOf(x, m) - 3.6 * age); } return to;
};
/** The sea at (xf, yf) of this picture, for the dot (x, y) of the page: swells that come nearer, and the way of the moon on them. Its end is at `e`. */
export function swell(xf: number, yf: number, e: number, t: number, x: number, y: number): number {
  const q = seaAt(t), T = q.T, X = Math.floor(xf + 1e-6), d = Math.floor(yf + 1e-6) - HORIZON, z = 1 / (d + 3), sw = sine(260 * z + T * 1.5 + sine(X * 0.02 * (1 + d * 0.02)) * 1.4 + sine(X * 0.05 + T * 0.4) * 0.4), l = 0.6 + d / 17 - sw * 0.9; let c = step(SEA_INK, l, x, y);
  const row = Math.min(255, d >> 1), way = (d & 1 || d < 26) && Math.abs(X - q.way[row * 2]!) < (30 - d * 0.16) * q.way[row * 2 + 1]!; if (way && (hash(Math.floor(X / 5), row, 43) > 0.16)) c = MOON; else if (sw > 0.93 && hash(Math.floor((X + d * 7) / 9), d, Math.floor(T * 2)) < 0.5) c = PALE;
  // the dark face of the next wave
  if (!(q.come > 0)) return c; const k = across(q.crest, X) - d; return k < 0 && k > -2 - 4 * q.come ? blend(c, SEA_INK[5]!, 18) : c;
}
/** The row under the horizon where the crest of the next wave is. It comes over the ground at its own steady speed, and does not care how the last wave goes
 *  back (the director). It gets to the end of the calm water when its time is there, and runs up the sand at the speed that it has. */
const crestAt = (X: number, t: number, T: number, s: number, come: number) => FLAT / (FLAT / (SAND - 7 - HORIZON) + SPEED * (PERIOD - s)) + ripple(X, t) * come + Math.sin(X * 0.03 + 1.3) * 3 * (1 - come) + Math.sin(X * 0.11 + T * 2) * 0.8;
/** How thick the white of a crest is when it breaks, how far the torn foam goes behind it, and how large the holes in that are. */
const SOLID = 4.2, BREAKS = 11, TORN = 0.52;
/** The crest gets to the line at the end of the water with its lower side, so the two together are this much thicker than the crest. */
const LINE = 1.5;
/** Torn foam at (xf, yf), `off` rows from the edge of its wave, and 0 in a hole. `hole` (0 to 1) is how large the holes are. */
function torn(xf: number, yf: number, off: number, t: number, hole: number): number { if (hole >= 1) return 0; const k = 0.62 * lace(xf * 1.7 + sine(yf * 0.3 + t) * 3, off * 4.2 + 9) + 0.38 * lace(xf * 3.1 + 40, off * 6.5); return k > hole ? (k - hole < 0.1 ? PALE : FOAM) : 0; }
/** How far the water has taken the foam. It came with the great wave, goes out with it, and then goes a bit to the sand and back with each wave. */
export const flowAt = (t: number) => -259 - 40 * (1 - Math.exp(-(t - FIRST) * 3)) + 125 * (1 - Math.exp(-Math.max(0, t - 92.8) / 1.4)) - (waveOf(t).n ? 24 * waveOf(t).up : 0);
/** The foam at (xf, yf) of this picture, and 0 where there is none. It is the same from above and from the shore, so it stays in the turn (the director). */
export function surf(xf: number, yf: number, e: number, t: number): number {
  const q = seaAt(t), { T, come, fresh } = q, X = Math.floor(xf + 1e-6), d = Math.floor(yf + 1e-6) - HORIZON, n = e - HORIZON - d; if (n < 2.5 && n < 1.5 + Math.abs(sine(X * 0.17 + T * 0.4))) return FOAM;
  // the next wave has a white crest that gets thicker until it breaks at the end of the water. There its foam is the foam that runs up the sand: the same
  // net, as thick as it is, so nothing changes when the two waves meet (the director: there was a seam)
  if (come > 0) { const k = across(q.crest, X) - d, thick = 0.6 + (SOLID - 0.6) * come ** 2; if (k >= 0 && k < thick && hash(X >> 1, Math.floor(T * 6), 45) < 0.35 + come) return k < thick * (0.55 + 0.45 * come) ? FOAM : PALE; if (k >= thick && k < SOLID + (BREAKS - SOLID) * come) { const f = torn(xf, yf, -k, t, 1 - (1 - TORN) * come); if (f) return f; } }
  // the foam of the great wave is on all of the water. It tears, its pieces go with the waves and get smaller, and after eight seconds they are gone (the director)
  if (d >= 9 && t >= FIRST && t <= 100.5) {
    const Z = FLAT / Math.max(1, yf - HORIZON), PX = ((xf - 160) * Z) / F; let open = q.open + Math.max(0, 1 - d / 34) * 0.9;
    if (q.room > 0) { const a = PX + 48, b = (Z - F) * 0.9; open += (1.3 * clamp01(1.5 - Math.sqrt(a * a + b * b) / 30) + 1.1 * Math.min(1, byBoat(PX, Z))) * q.room; }
    const raft = foamAt(PX, Z, t, q.flow, q.thin, open); if (raft) return raft;
  }
  // the foam of the last wave lies at the end of the water, and gets torn while the water goes back
  const line = LINE * (1 - fresh), far = BREAKS + line + (38 - BREAKS) * fresh * (t < FIRST ? 0 : 1); if (n >= far) return 0; if (n < (SOLID + LINE) * (1 - fresh)) return FOAM;
  const wide = sine(xf * 0.043 + e * 0.05) + sine(xf * 0.097 + yf * 0.11 + 2); return torn(xf, yf, HORIZON + d - e + line, t, lerp(TORN, 0.1 + q.old * 0.95 + (n / far) * (0.62 + 0.16 * wide), fresh));
}
/** The bells: lights that fall on the water and stay there for a time. `to` gives the place on the page. */
export function bells(p: Hand, t: number, to: (x: number, y: number) => { x: number; y: number } = (x, y) => ({ x, y })) {
  for (const [i, b0] of BELLS.entries()) { const s = t - b0.at; if (s < -0.35 || s > 5) continue; const b = to(b0.x, b0.y); if (b.y < 0 || b.y > H) continue; if (s < 0) { const y = b.y * (1 - (s / 0.35) ** 2); p.rect(b.x, y - 6, 1, 6, '#8cc8f8'); p.dot(b.x, y, '#ffffff'); continue; } const c = i % 3 === 1 ? '#ffe4a0' : '#c4f0ff', k1 = 1 - s / 5; if (s < 1.5) for (const q of [0, 0.3]) if (s > q) ring(p, b.x, b.y, 3 + (s - q) * 22, mix('#3c68ac', c, 1 - s / 1.5), 0.24, 0.1 + s * 0.35, i); haze(p, b.x - 12, b.y - 6, 24, 12, c, (x, y) => k1 * 0.7 * (1 - hypot((x - b.x) / 12, (y - b.y) / 5))); if (s < 0.25) { p.rect(b.x - 6, b.y, 13, 1, '#ffffff'); p.rect(b.x, b.y - 5, 1, 9, '#ffffff'); } p.rect(b.x - 1, b.y, 3, 1, '#ffffff'); }
}
/** She in the light of the moon, with its edge round her. The edge is there by `k`, 0 to 1: it comes up while the view goes down to the sea. */
export function moonlit(p: Hand, pose: PixelPose, x: number, y: number, k = 1) {
  const n = Math.round(32 * k), from = Math.max(0, Math.round(y) - 48) * W, was = n < 32 ? p.dots.slice(from, Math.min(H, Math.round(y) + 4) * W) : null;
  if (n) for (const [i, j] of [[-1, 0], [1, 0], [0, -1]] as const) rin(p, pose, x + i, y + j, EDGE);
  if (n && was) for (let i = 0; i < was.length; i++) if (p.dots[from + i] !== was[i]) p.dots[from + i] = blend(was[i]!, p.dots[from + i]!, n);
  FIGURES.outline('Rin', k); rin(p, pose, x, y, MOONLIT);
}
export const MOONLIT = lit('#a8ccf4', 0.12);
/** She sits and looks at the sea: from behind. */
export const sits = (t: number): PixelPose => ({ way: 4, seat: 0, sink: Math.floor(t * 0.9) % 2, look: t > 96.4 && t < 97.6 ? -1 : 0, nod: t > 98.6 ? -1 : 0, bow: [Math.round(Math.sin(held(t, 12) * 1.3)), 0] });
/** Her shadow on the sand. It is darker than wet sand, so that it does not go when a wave has been there (the director). `rx` and `ry` are its size, and `k` how dark it is. */
export function shadowAt(p: Hand, x: number, y: number, rx = 13, ry = 2.4, k = 0.45) { const c = abgr(DARK); p.each(x - 28, y - 10, 56, 20, (v, a, b) => (hypot((a - x) / rx, (b - y - 0.5) / ry) < 1 ? blend(v, c, Math.round(32 * k)) : v)); }
const DARK = '#141a40';
/** The moon is behind her, so her shadow is she herself and comes toward us on the sand, away from the moon (the director: as in the pull at the ribbon). `low` (0 to 1) is how far the view is down. */
export function moonShadow(p: Hand, t: number, pose: PixelPose, x: number, y: number, low = 1) { if (low > 0.05) castShadow(p, cut(t, (q, a, b) => rin(q, pose, a, b)), x, y + 1, { color: DARK, k: 0.45, lean: -0.42 * low, long: 0.62 * low }); }
export function shore(k: Kit, p: Hand, t: number) {
  warmShore(k.b); p.t = t; p.dots.set(sand!); const damp = abgr('#1c2658'), sea = seaAt(t);
  for (let x = 0; x < W; x++) {
    const e = sea.ends[x + LEFT]!, wet = sea.wet[x + LEFT]!; for (let y = HORIZON; y < Math.min(H, wet + 1); y++) { const i = y * W + x; p.dots[i] = y > e ? blend(blend(p.dots[i]!, damp, 9), mirrorAt(x, y), 9) : surf(x, y, e, t) || swell(x, y, e, t, x, y); }
    if (x >= 160) for (let y = Math.max(SAND - 8, Math.floor(e) + 1); y < H; y++) p.dots[y * W + x] = leaked(p.dots[y * W + x]!, x, y, t);
  }
  p.dots.set(still!.subarray(0, HORIZON * W)); knees(p); bells(p, t);
  // the rings of the rain are on the water and on the sand, so the boat, she and the crab are over them
  const wetAir = soft(ramp(t, RAINS, 100.6)), h = held(t, 20); for (let i = 0; i < 26 * wetAir; i++) { const n = Math.floor(h * 2.4 + hash(i, 24)), s = (h * 2.4 + hash(i, 24)) % 1, x = hash(i, n, 25) * W, q = HORIZON + 6 + hash(i, n, 26) * 108; ring(p, x, q, 1 + s * 6 * (0.4 + (q - HORIZON) / 80), '#a8d4f4', 0.28, s * 0.6, i); }
  boat(p, LEVEL, 0, t);
  // she, from behind
  shadowAt(p, 112, 158); moonShadow(p, t, sits(t), 112, 158); moonlit(p, sits(t), 112, 158);
  crab(p, t); dune(p, t);
  // the rain
  if (wetAir > 0) { for (let i = 0; i < 70 * wetAir; i++) { const z = hash(i, 21), a = (h * (150 + z * 130) + hash(i, 22) * 260) % 230 - 20, x = hash(i, 23) * W; p.rect(x, a, 1, 4 + z * 7, z > 0.6 ? '#a8d0f0' : '#4c74b0'); } }
}
export const SHORE: Part = { from: FROM, to: 102.54545, warm: (k) => warmShore(k.b), shots: [{ at: FROM, name: 'shore', draw: (k, q) => shore(k, k.page, q.t) }] };
