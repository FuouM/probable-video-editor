// The room of pre-chorus 2 in "Sleep" (_sleep-white-room.ts): one wide window to a garden in spring, with a cherry tree. It is quiet: large flat
// shapes, no pattern on the wall, and few things. It never changes. The light of the window on the floor is drawn on top, with the shadow of the
// curtain in it. On the drums before the chorus it goes down in pieces, as a stage set (`setDown`).
import { abgr, blend } from '@pve/engine/dotpage';
import { disc } from './_sleep-city';
import { H, W, clamp01, hash, mix, soft, type Hand } from './_sleep-kit';
import { GUST, TOP, on } from './_sleep-tug-cloth';
import { WALL_TOP } from './_sleep-tug-cloud';
import { step } from './_sleep-white-cloth';
import { hypot } from '@pve/engine/util';

/** The room goes down on the drums (the director): the left wall, the right wall, the two halves of the window, each tips over as it falls (`tip`). With the last snare the
 *  boards of the floor go, one after the other from the left, just behind the feet of the two. */
const PIECES = [{ at: 140.36364, from: -W, to: 47, tip: -1 }, { at: 140.54545, from: 273, to: W * 2, tip: 0.7 }, { at: 140.72727, from: 47, to: 160, tip: -1.1 }, { at: 140.81818, from: 160, to: 273, tip: 1.3 }] as const, FLOOR_GOES = 140.90909, SWEEP = 0.3, BOARDS = 16, fallen = (s: number) => (s > 0 ? Math.round(1250 * s * s) : 0);
/** Where the page is in the room. It starts to go along with the two on the first kick, and on the crash it is as fast as in the chorus (dots for each second). */
const PACE = 160;
export const cameraAt = (t: number): readonly [x: number, y: number] => { const s = Math.max(0, t - GUST[0]), T = GUST[2] - GUST[0]; return [s < T ? (PACE * s * s) / (2 * T) : PACE * (s - T / 2), 23 * soft(s / T)]; };
export const SET_GONE = 141.62;
export const WIN = { x: 54, y: 17, w: 212, h: 121 } as const, FLOOR = 142;
const LINE = '#40346c';
function garden(p: Hand) {
  const { w, h } = WIN, sky = ['#84c4c8', '#9cd4cc', '#b8e2d0', '#d4eed8', '#ecf6de', '#f8f6e0'].map(abgr);
  p.each(0, 0, w, h, (_v, x, y) => sky[step(0.02 + y / 84 + 0.2 * clamp01(1 - hypot(x - 74, y - 66) / 90), 6, x, y)]!);
  // clouds with a flat foot, as the ones before the curtain
  for (const [x, y, n] of [[20, 24, 5], [92, 40, 6], [60, 14, 3]] as const) { p.rect(x - 6, y, n * 9 + 8, 5, '#f4f8ec'); for (let i = 0; i < n; i++) disc(p, x + i * 9, y, 4 + Math.round(Math.sin(((i + 0.7) / n) * 3) * 5), '#f4f8ec'); p.rect(x - 4, y + 4, n * 9 + 4, 2, '#cce4dc'); }
  disc(p, 74, 66, 12, '#fcf2cc'); disc(p, 74, 66, 9, '#fefae6');
  for (let x = 0; x < w; x++) { const a = 80 + Math.sin(x * 0.04 + 1) * 6, b = 91 + Math.sin(x * 0.05 + 3) * 4; p.rect(x, a, 1, 60, '#b0b0dc'); p.dot(x, a, '#c8c8ea'); p.rect(x, b, 1, 60, '#94c4bc'); p.dot(x, b, '#b8dcc8'); }
  // three houses over the hedge. One lamp of them stays on
  for (const [x, y, b, c, roof] of [[18, 78, 30, '#ccbcdc', '#9480b8'], [58, 84, 24, '#dccdd8', '#a888b0'], [96, 80, 28, '#bcbce0', '#8484bc']] as const) { p.rect(x, y, b, 40, c); p.rect(x + b - 5, y, 5, 40, mix(c, '#6c64a4', 0.25)); p.poly([[x - 4, y + 1], [x + 5, y - 9], [x + b - 4, y - 9], [x + b + 4, y + 1]], roof); for (let i = 0; i < 2; i++) p.rect(x + 5 + i * 10, y + 5, 5, 6, '#8c94c4'); } p.rect(106, 85, 5, 6, '#ffe08c');
  // the hedge, the grass and a low fence
  for (let i = 0; i < 22; i++) disc(p, i * 10 + 2, 102 + (i % 3), 7, i % 2 ? '#6cb09c' : '#62a494'); p.rect(0, 104, w, 30, '#6cb09c'); p.rect(0, 109, w, 30, '#84c4a0'); for (let i = 0; i < 12; i++) { const x = hash(i, 9) * w, y = 112 + hash(i, 10) * 7; p.rect(x, y, 2, 2, ['#f4a0bc', '#fbe8a0', '#f4f4ec'][i % 3]!); }
  // the cherry tree
  p.path([[186, 124], [184, 92], [178, 72], [166, 58]], '#5c4870', 6); p.path([[183, 88], [196, 66], [206, 52]], '#5c4870', 4); p.path([[185, 122], [183, 92], [177, 73]], '#8c70a0', 2);
  for (let i = 0; i < 40; i++) { const a = hash(i, 20) * 6.28, r = Math.sqrt(hash(i, 21)), x = 182 + Math.cos(a) * r * 38, y = 44 + Math.sin(a) * r * 26; p.blob(x, y, 9 + hash(i, 22) * 4, 7 + hash(i, 23) * 3, i < 14 ? '#d490c0' : i < 28 ? '#f0aecc' : '#f9ccdc', i, 0.1, false); }
  for (let i = 0; i < 40; i++) { const a = hash(i, 24) * 6.28, r = Math.sqrt(hash(i, 25)); p.rect(180 + Math.cos(a) * r * 40, 43 + Math.sin(a) * r * 27, 2, 2, i % 3 ? '#fde8ee' : '#c880b4'); }
}
function walls(p: Hand) {
  p.fill('#685c9c'); for (let x = 0; x < W; x += 32) p.rect(x, 0, 16, FLOOR, '#6c60a0'); p.rect(0, 0, W, TOP, WALL_TOP);
  const { x: X, y: Y, w, h } = WIN, F = '#e0d6ee', S = '#a898cc', D = '#544884'; p.within(X, Y, w, h, () => garden(p));
  // the frame, two thin bars, and the sill
  for (const [x, y, a, b] of [[X - 6, Y - 6, w + 12, 6], [X - 6, Y, 6, h], [X + w, Y, 6, h]] as const) p.rect(x, y, a, b, F); p.rect(X - 7, Y - 7, w + 14, 1, D); p.rect(X - 7, Y, 1, h, D); p.rect(X + w + 6, Y, 1, h, D); p.rect(X, Y, w, 1, S); p.rect(X, Y, 1, h, S);
  p.rect(X + (w >> 1) - 2, Y, 4, h, F); p.rect(X + (w >> 1) + 1, Y, 1, h, S);
  // the floor
  p.rect(0, FLOOR - 4, W, 4, '#544888'); p.rect(0, FLOOR - 4, W, 1, '#8c7cb8'); p.rect(0, FLOOR, W, H - FLOOR, '#544a8c'); for (let i = -14; i < 15; i += 2) p.line(160 + i * 13, FLOOR, 160 + i * 30, H, '#4c4282'); p.rect(X - 6, FLOOR - 4, w + 12, 4, F); p.rect(X - 6, FLOOR - 1, w + 12, 1, S);
}
/** A low cupboard with books, and a plant. They stand on the floor. */
function furniture(p: Hand) {
  p.rect(0, 118, 24, 28, LINE); p.rect(0, 119, 23, 25, '#8c6c9c'); p.rect(0, 119, 23, 2, '#c4a0c0'); p.rect(2, 124, 18, 8, '#7c5c90'); p.rect(2, 134, 18, 8, '#7c5c90'); p.rect(9, 127, 4, 2, '#e8d090'); p.rect(9, 137, 4, 2, '#e8d090'); p.rect(2, 107, 4, 11, '#b85c80'); p.rect(6, 105, 4, 13, '#5c94a4'); p.rect(10, 108, 3, 10, '#d8b870');
  p.box(298, 132, 14, 14, LINE, '#c8747c'); p.rect(299, 133, 12, 2, '#e8a094'); for (const [x, y] of [[292, 118], [298, 108], [306, 104], [313, 112], [317, 121], [303, 119]] as const) { p.line(305, 132, x, y, '#3c7c7c', 1); p.blob(x, y, 5, 3, '#4c9484', x, 0.1, false); p.blob(x - 1, y - 1, 3, 1.6, '#84c8a0', x, 0.1, false); }
}
function rod(p: Hand) {
  p.rect(8, TOP - 2, W - 16, 3, '#544884'); p.rect(8, TOP - 2, W - 16, 1, '#e4c890'); for (const x of [7, W - 8]) { disc(p, x, TOP - 1, 3, '#e4c890'); p.dot(x - 1, TOP - 2, '#fff4d0'); }
}
let still: Uint32Array | null = null, /** The room with nothing on its floor, and only what stands on the floor. */ back: Uint32Array, things: Uint32Array;
/** The page of the room. It is drawn once, on `p`. */
export function roomPage(p: Hand): Uint32Array { if (!still) { p.dots.fill(0); furniture(p); things = p.dots.slice(); walls(p); rod(p); back = p.dots.slice(); furniture(p); still = p.dots.slice(); } return still; }
/** How much light is behind the curtain at a place: the window, and the wall that has none. */
export const behind = (x: number, y: number) => (x > WIN.x && x < WIN.x + WIN.w && y > WIN.y ? 0 : -0.2);
const SUN = abgr('#b4d4d0'), THIN = abgr('#8c90c0');
/** The light of the window on the floor. It goes to the right a little, and where the curtain is in front of the window it is weak. */
export function sunlight(p: Hand) {
  const [a] = on(0, 0.8), [b] = on(1, 0.8), lo = Math.min(a, b), hi = Math.max(a, b); p.each(0, FLOOR, W, H - FLOOR, (v, x, y) => { const d = y - FLOOR, s = (x - 160 - d * 0.5) / (1 + d * 0.012) + 160; if (s < WIN.x || s > WIN.x + WIN.w || Math.abs(s - 160) < 2) return v; const in2 = Math.min(s - lo, hi - s); return blend(v, in2 > 0 ? THIN : SUN, Math.round((in2 > 0 ? 9 : 15) * (1 - soft(d / 60)))); });
}
const RIM = abgr('#a898cc'), CUT = abgr('#443a78'), FACE = abgr('#4a4084'), PLANK = abgr('#544a8c'), GAP = abgr('#4c4282'), THICK = 8;
/** Which board of the floor is at a dot of the room. */
const boardAt = (x: number, y: number) => Math.max(0, Math.min(BOARDS - 1, Math.floor((x - 160) / (13 + (17 * (y - FLOOR)) / (H - FLOOR)) / 2 + BOARDS / 2)));
/** The pieces of the room at `t`, with its upper left corner at (dx, dy). They fall behind the floor and out of the picture. `lit` is the page of the room with the light on its floor. */
export function setDown(p: Hand, t: number, lit: Uint32Array, dx: number, dy: number) {
  // the wall goes on to the right of the page, and nothing hangs there
  const d = p.dots, col = (x: number) => (x < W ? x : x - 32 * Math.ceil((x - W + 1) / 32));
  // what still stands gets a knock from each drum
  const hit = [...PIECES.map((q) => q.at), FLOOR_GOES].findLast((at) => t >= at) ?? 0, knock = t - hit < 0.04 ? 1 : t - hit < 0.08 ? -1 : 0;
  for (const { at, from, to, tip } of PIECES) {
    const s = Math.max(0, t - at), a = tip * 2.4 * s * s, c = Math.cos(a), q = Math.sin(a), mx = Math.max(-60, Math.min(W + 60, (from + to) >> 1)), my = 71, X0 = mx + dx, Y0 = my + dy + fallen(s) + (s ? 0 : knock); if (Y0 - 130 > H) continue;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const u = Math.round((X - X0) * c + (Y - Y0) * q) + mx, v = Math.round((Y - Y0) * c - (X - X0) * q) + my; if (u < from || u >= to || v < -3 || v >= FLOOR) continue;
      d[Y * W + X] = v < 0 ? (s ? RIM : back[col(Math.max(0, u))]!) : s && (u === from || u === to - 1 || v === FLOOR - 1) ? CUT : u < 0 ? back[v * W]! : back[(u >= W - 8 && v < TOP + 4 ? 0 : v) * W + col(u)]!;
    }
  }
  const low = (n: number) => fallen(t - FLOOR_GOES - (SWEEP * n) / BOARDS);
  for (let n = 0; n < BOARDS; n++) {
    const y0 = dy + low(n); if (y0 + FLOOR >= H) continue;
    for (let y = FLOOR; y < H + THICK; y++) { const Y = y + y0; if (Y < 0 || Y >= H) continue; const row = Math.min(y, H - 1), wide = (13 + (17 * (row - FLOOR)) / (H - FLOOR)) * 2, x0 = n ? Math.ceil(160 + (n - BOARDS / 2) * wide) : 0, x1 = n < BOARDS - 1 ? Math.ceil(160 + (n + 1 - BOARDS / 2) * wide) : W * 2; for (let x = Math.max(x0, -dx); x < Math.min(x1, W - dx); x++) d[Y * W + x + dx] = y >= H ? (y < H + 2 ? RIM : x === x0 ? CUT : FACE) : x < W ? lit[y * W + x]! : x === x0 ? GAP : PLANK; }
  }
  // the furniture hops on the drums, and goes with the board under it
  const hop = Math.round(5 * Math.sin(Math.PI * Math.min(1, (t - hit) / 0.16)));
  for (const [x0, x1, foot] of [[0, 30, 12], [280, W, 305]] as const) { const y0 = dy + low(boardAt(foot, FLOOR + 3)) - hop; for (let y = 90; y < 150; y++) for (let x = Math.max(x0, -dx); x < x1; x++) { const v = things[y * W + x]!, Y = y + y0; if (v && Y >= 0 && Y < H) d[Y * W + x + dx] = v; } }
}
/** The page of the room with nothing on its floor. */
export const emptyRoom = () => back;
