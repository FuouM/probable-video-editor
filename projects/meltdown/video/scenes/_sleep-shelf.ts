// "Sleep", 0:49.0 to 0:55.3, bars 35 to 38: "if all of it were a lie, that would be really good". The shelf on her wall, with the
// three monkeys that do not see, do not hear and do not say, and Rin next to them, who tries all three (the director). The toys round them play the
// song, each its own instrument (the director). One photo on the string is still dark. It is the way into pre-chorus 1 (_sleep-lane.ts).
import { model } from './_sleep-plane-model';
import { abgr, blend } from '@pve/engine/dotpage';
import { Hand } from './_hand';
import type { PixelPose, Reach } from './_pixel-rin';
import { bar, H, W, clamp01, dither, glow, hash, held, lit, mix, ramp, rin, soft, type Inks, type Kit } from './_sleep-kit';
import { chords, played, strokes, struck } from './_midi';
import { fillNear } from './_sleep-fill';
import { lamplightStill, radiance } from './_sleep-light';
import { reduced } from '@pve/engine/dotscale';
import { english, small } from './_sleep-type';
import { countUpTo, hypot } from '@pve/engine/util';

/** The view is there. */
export const AT_SHELF = 48.909;
/** Where the shelf is on the wall of the lamp room: this box of 107 x 60 dots is the whole picture here, `n` times as large. */
export const NOOK = { x: 212, y: 30, n: 3 } as const;
/** Where the flame of the lamp is, seen from here: far to the left. */
export const LAMP = { x: (160 - NOOK.x) * NOOK.n, y: 92 } as const;
/** The top of the shelf that they sit on, and of the one under it. The front of each board has the kana of one line. */
const SEAT = 88, LOWER = 120, BOARD = 20, PLACES = [50, 110, 170] as const, HER = 236;
/** Each monkey covers what it covers on a word: "subete", "sou", "uso". She goes through all three in the next line. */
const COVER = [48.909, 49.8182, 50.18182] as const, HERS = [51.818, 52.3636, 53.0909, 53.6364] as const;
/** They take their hands away, one after the other on the drums, and look at her. She sits down and falls asleep, before the view goes into the
 *  photo in the break. */
const BREAK = fillNear(bar(38)), START = BREAK.stop - 8 * (60 / 660), OPENS = [START - 0.3636, START - 0.1818, START] as const, NODS = START - 0.0909, SLEEPS = START + 0.0909;

/** The wall from near: the same one as in the lamp room, with finer signs on it. */
const wallPaper = (p: Hand) => {
  p.fill('#1a1c3e'); const N = NOOK.n; for (let x = 208; x < 320; x += 16) p.rect((x - NOOK.x) * N, 0, 8 * N, H, '#1e2146');
  for (let x = 208; x < 320; x += 16) for (let j = -2; j < 5; j++) { const X = (x + 3 - NOOK.x) * N, Y = ((x % 32 ? 9 : 0) + 18 * j + 6 - NOOK.y) * N, c = '#2a2e5c'; p.rect(X, Y + 1, 6, 10, c); p.rect(X + 1, Y - 1, 4, 14, c); p.rect(X - 3, Y + 3, 12, 3, c); p.rect(X - 4, Y + 4, 14, 1, c); p.rect(X + 2, Y + 3, 2, 3, '#363c72'); }
};
/** The boards and the books on them. */
const boards = (p: Hand) => {
  for (const [y, w] of [[SEAT, 304], [LOWER, 292]] as const) { const x = (W - w) / 2; p.rect(x + 2, y + BOARD, w, 4, '#10122c'); p.rect(x, y, w, BOARD, '#4a3448'); p.rect(x, y, w, 2, '#8c6870'); p.rect(x, y + 2, w, 1, '#6c4c58'); p.rect(x, y + BOARD - 2, w, 2, '#2e2034'); for (let i = 0; i < 44; i++) p.rect(x + 2 + hash(i, y) * (w - 24), y + 5 + Math.floor(hash(i, y, 1) * 12), 6 + hash(i, y, 2) * 20, 1, i % 2 ? '#543c50' : '#402c40'); for (const q of [x + 14, x + w - 20]) { p.rect(q, y + BOARD, 6, 9, '#3a2838'); p.rect(q, y + BOARD, 2, 9, '#5c4454'); } }
  for (const [i, x] of [18, 30, 42, 268, 280, 292].entries()) { const h = 8 + (i % 3) * 2; p.rect(x, LOWER - h, 10, h, ['#7c4454', '#3c6474', '#94784c', '#486c5c', '#5c5488', '#7c4454'][i]!); p.rect(x + 2, LOWER - h + 2, 2, h - 3, '#c8a878'); }
};
/** The photo that is not ready: it is wider than the others, and its picture (16 x 9 dots, the shape of the whole page) has its corner here. */
export const PHOTO = { x: 66, y: 21, w: 16, h: 9 } as const;
export const DARK_PHOTO = '#4c4654', PHOTO_PAPER = '#d8d4e8', PEG = '#e0a878';
function darkPhoto(p: Hand) { const { x, y, w, h } = PHOTO; p.box(x - 3, y - 3, w + 6, h + 8, '#10122c', PHOTO_PAPER); p.rect(x, y, w, h, DARK_PHOTO); p.rect(x + 1, y + 1, 4, 1, '#6c6474'); p.rect(x + 7, y - 4, 2, 4, PEG); }
/** The small shelf over the last monkey. */
const HIGH = 36;
/** What else is on her shelf, and on the wall over it (the director: it was a bit empty). What moves is in `alive`. */
function keepsakes(p: Hand) {
  const E = '#10122c', y = SEAT, box = (x: number, b: number, w: number, h: number, c: string, light: string) => { p.rect(x, b - h, w, h, E); p.rect(x + 1, b - h + 1, w - 2, h - 1, c); p.rect(x + 1, b - h + 1, w - 2, 1, light); p.rect(x + 1, b - h + 1, 1, h - 1, light); };
  // a jar for the marbles, and a plant that hangs over the end
  p.box(12, y - 19, 14, 19, E, '#3c4c84'); p.rect(12, y - 22, 14, 4, '#8c6870'); p.rect(12, y - 22, 14, 1, '#c89c90'); p.rect(14, y - 17, 1, 14, '#8ca4e0');
  p.poly([[286, y], [300, y], [302, y - 12], [284, y - 12]], E); p.poly([[287, y - 1], [299, y - 1], [301, y - 11], [285, y - 11]], '#a86850'); p.rect(283, y - 13, 20, 3, '#c88868');
  for (const [x, h, s] of [[286, 26, -1], [293, 34, 0], [300, 24, 1]] as const) { p.path([[293, y - 13], [x, y - h]], '#3c5c54'); for (let i = 0; i < 4; i++) { const X = 293 + ((x - 293) * (i + 1)) / 4 + (i & 1 ? 3 : -3), Y = y - 13 - ((h - 13) * (i + 1)) / 4; p.blob(X + s, Y, 3, 2, i & 1 ? '#4c7c6c' : '#5c9478', 1, 0.004, false); } }
  for (const [x, n] of [[305, 7], [310, 4]] as const) for (let i = 0; i < n; i++) { const X = x + Math.round(Math.sin(i * 1.3 + x) * 1.6), Y = y - 10 + i * 6; p.line(X, Y, X, Y + 6, '#3c5c54'); p.rect(X + (i & 1 ? 1 : -3), Y + 2, 3, 2, i % 3 ? '#4c7c6c' : '#6ca484'); }
  // the lower board: shells, a die and a box. And a small shelf on the wall, for three toys
  { const b = LOWER;
    for (const [x, c] of [[176, '#e8c8b8'], [185, '#c8b8e0']] as const) { p.blob(x, b - 3, 4, 3, E, 1, 0.004, false); p.blob(x, b - 3, 3, 2, c, 1, 0.004, false); p.line(x - 1, b - 5, x, b - 1, mix(c, E, 0.4)); } box(198, b, 7, 7, '#dcd4e4', '#ffffff'); p.dot(200, b - 4, E); p.dot(202, b - 2, E); p.box(216, b - 6, 22, 6, E, '#6c5488', '#a88cc0'); p.rect(225, b - 5, 3, 4, '#f0c860'); p.rect(156, HIGH + 4, 52, 2, E); p.rect(156, HIGH, 52, 4, '#4a3448'); p.rect(156, HIGH, 52, 1, '#8c6870'); for (const x of [162, 200]) p.rect(x, HIGH + 4, 2, 3, '#5c4454'); }
  // hooks under it: a cup, a key, a bag and a closed umbrella
  { const b = LOWER + BOARD + 4; for (const x of [40, 64, 262, 286]) p.rect(x, b, 1, 4, '#8c6870'); p.box(35, b + 4, 11, 10, E, '#a8b4e0'); p.rect(36, b + 7, 9, 2, '#d8705c'); p.rect(46, b + 6, 3, 5, E); p.rect(46, b + 7, 2, 3, '#a8b4e0');
    p.blob(64, b + 6, 3, 3, '#e0b050', 1, 0.004, false); p.dot(64, b + 6, E); p.rect(64, b + 9, 1, 8, '#e0b050'); p.rect(65, b + 14, 2, 1, '#e0b050'); p.rect(65, b + 16, 2, 1, '#e0b050');
    p.path([[286, b + 3], [289, b + 4], [289, b + 7]], '#e0b050', 2); p.poly([[285, b + 7], [293, b + 7], [290, b + 21], [288, b + 21]], E); p.poly([[286, b + 8], [292, b + 8], [289, b + 19]], '#c85c6c'); p.line(289, b + 8, 289, b + 18, '#f0949c'); p.rect(286, b + 12, 6, 1, '#f0c860'); p.poly([[258, b + 4], [266, b + 4], [268, b + 17], [256, b + 17]], E); p.poly([[259, b + 5], [265, b + 5], [267, b + 16], [257, b + 16]], '#4c7c8c'); p.rect(260, b + 10, 4, 3, '#f0c860'); }
  // over them: small photos on a string, and the postcard of a sea
  { const at = (x: number) => 9 + Math.round(9 * Math.sin((x / 150) * Math.PI)); for (let x = 0; x < 150; x++) p.dot(x, at(x), '#6c74a8'); for (const [i, x] of [16, 44, 74, 104, 130].entries()) { if (i === 2) { darkPhoto(p); continue; } const Y = at(x), c = ['#6c9cb4', '#c88878', '#d8b070', '#7c9c84', '#8c7cb8'][i]!; p.box(x - 8, Y + 1, 17, 18, E, '#d8d4e8'); p.rect(x - 5, Y + 4, 11, 9, c); p.rect(x - 5, Y + 10, 11, 3, mix(c, E, 0.4)); if (i === 1) { p.rect(x - 1, Y + 6, 3, 5, '#5c3c4c'); p.rect(x + 3, Y + 7, 2, 4, '#f0c860'); } else if (i === 3) p.poly([[x - 4, Y + 11], [x, Y + 6], [x + 4, Y + 11]], '#4c6c5c'); else p.blob(x + 1, Y + 7, 2, 2, '#fff0c8', 1, 0.004, false); p.rect(x, Y - 1, 2, 4, '#e0a878'); } }
}
/** The small life of the shelf: snow in a glass ball, the plane that she folded on a thread, and a clock that ticks on the kicks.
 *  `later` is the shelf after the raft: the plane is gone from its thread, and the clock has no hands, because _sleep-quiet-room.ts draws them. */
function alive(p: Hand, t: number, later = false) {
  const E = '#10122c', y = SEAT, T = held(t, 8); p.blob(207, y - 13, 11, 11, E, 1, 0.004, false); p.blob(207, y - 13, 10, 10, '#4c68b0', 1, 0.004, false); p.rect(199, y - 8, 17, 4, '#dce8ff'); p.rect(202, y - 14, 5, 6, '#a86050'); p.poly([[201, y - 14], [204, y - 18], [208, y - 14]], '#dce8ff'); p.dot(204, y - 11, '#ffe090'); p.poly([[209, y - 8], [212, y - 16], [215, y - 8]], '#3c7468');
  for (let i = 0; i < 11; i++) { const a = 199 + hash(i, 5) * 16 + Math.sin(T + i), b = y - 21 + ((hash(i, 6) * 13 + T * 2.2) % 13); if (hypot(a - 207, b - y + 13) < 9) p.dot(a, b, '#ffffff'); } p.rect(201, y - 21, 2, 3, '#c8dcff'); p.rect(198, y - 4, 19, 4, E); p.rect(199, y - 4, 17, 3, '#94784c');
  const s = Math.round(Math.sin(T * 0.9) * 3), x = 243 + s, h = 27 + Math.round(Math.sin(T * 0.7)); p.line(243, 0, x, h - 3, '#6c74a8'); if (!later) model(p, x, h, 1.4, [1, -0.1, 0.45 + 0.5 * Math.sin(T * 0.8)], 0, undefined, E);
  p.blob(286, 27, 16, 16, E, 1, 0.004, false); p.blob(286, 27, 14, 14, '#c8b8d8', 1, 0.004, false); p.blob(286, 27, 12, 12, '#e8e4f4', 1, 0.004, false); for (let i = 0; i < 12; i++) p.dot(286 + Math.sin(i * 0.5236) * 10, 27 - Math.cos(i * 0.5236) * 10, '#5c5488'); if (later) return; p.line(286, 27, 286, 18, E); p.line(286, 27, 291, 24, E, 2); { const n = Math.floor((t - 48.909) / (60 / 165)), a = n * 0.5236; p.line(286, 27, 286 + Math.sin(a) * 9, 27 - Math.cos(a) * 9, '#d8586c'); }
}
// ---- the toys play the song ---------------------------------------------------------------------------------------------
const A = 48.3, Z = 55.6, KICKS = struck('kick', A, Z), SNARES = struck('snare', A, Z), HATS = strokes('hat', A, Z), PADS = chords('pad', A, Z).map((c) => c.at), SONG = played('voice', A, Z), PITCHES = [...new Set(SONG.map((n) => n.midi))].sort((a, b) => a - b);
/** How many of the hits are over, and how long ago the last one was. */
const count = (list: readonly number[], t: number) => countUpTo(list, t + 1e-3);
const ago = (list: readonly number[], t: number) => { const n = count(list, t); return n ? t - list[n - 1]! : 9; };
/** 1 on a hit, and 0 after `d` seconds. */
const hit = (list: readonly number[], t: number, d: number) => clamp01(1 - ago(list, t) / d);
const LINE = '#10122c', HAT_TIMES = HATS.map((h) => h.at);
const ballOf = (p: Hand, x: number, y: number, rx: number, ry: number, c: string) => { p.blob(x, y, rx + 1, ry + 1, LINE, 1, 0.004, false); p.blob(x, y, rx, ry, c, 1, 0.004, false); };
function toys(p: Hand, t: number) {
  const kick = hit(KICKS, t, 0.16), snare = hit(SNARES, t, 0.16), nk = count(KICKS, t), ns = count(SNARES, t), nh = count(HAT_TIMES, t), y = SEAT, hat = hit(HAT_TIMES, t, 0.1), loud = (HATS[nh - 1]?.v ?? 0) > 0.7;
  // the marbles jump in their jar on the kicks, and a pinwheel in it turns one step on each hat
  for (let i = 0; i < 13; i++) { const row = Math.floor(i / 4), a = 14 + (i % 4) * 3 - (row & 1), b = y - 3 - row * 3 - Math.round(kick * (row + (i % 2)) * 1.1); p.rect(a, b, 2, 2, ['#e08c78', '#8cc0d0', '#f0c860', '#a8b4f0', '#98c090'][i % 5]!); p.dot(a, b, '#ffffff'); }
  { const cx = 21, cy = y - 36, a0 = (nh - hat ** 2) * 0.42; p.line(cx, cy, cx - 1, y - 21, '#c8a878'); for (let q = 0; q < 4; q++) { const a = a0 + q * 1.5708, at = (d: number, r: number): readonly [number, number] => [cx + Math.cos(a + d) * r, cy + Math.sin(a + d) * r]; p.poly([[cx, cy], at(0, 9), at(0.75, 7)], ['#d8705c', '#f0c860', '#6ca8b8', '#a88cc8'][q]!); p.line(cx, cy, ...at(0, 9), LINE); } p.rect(cx - 1, cy - 1, 2, 2, '#fff4e0'); }
  // the nesting dolls hop in turn on the snares
  for (const [i, [x, r, c]] of ([[80, 5, '#a84c58'], [137, 4, '#4c7c8c']] as const).entries()) { const up = ns % 2 === i ? Math.round(Math.sin(Math.PI * clamp01(ago(SNARES, t) / 0.22)) * 5) : 0, b = y - up, X = x + (up > 2 ? (i ? 1 : -1) : 0); ballOf(p, X, b - r, r, r, c); ballOf(p, X, b - r * 2.5, r - 1, r - 1, c); p.blob(X, b - r * 2.4, r - 2, r - 2, '#ecc8a0', 1, 0.004, false); p.dot(X - 1, b - r * 2.4, LINE); p.dot(X + 1, b - r * 2.4, LINE); p.rect(X - 1, b - r - 1, 3, 2, '#f0c860'); p.dot(X, b - r + 1, '#f0c860'); }
  // a bear of tin plays the snare drum
  { const x = 167, b = HIGH, bob = snare > 0.5 ? 1 : 0; ballOf(p, x, b - 6, 5, 5, '#b04c54'); p.rect(x - 1, b - 10, 2, 5, '#f0c860'); for (const s2 of [-1, 1]) ballOf(p, x + s2 * 4, b - 18 + bob, 1, 1, '#a87850'); ballOf(p, x, b - 14 + bob, 4, 4, '#a87850'); p.rect(x - 2, b - 13 + bob, 4, 2, '#e8c8a0'); p.dot(x - 2, b - 15 + bob, LINE); p.dot(x + 1, b - 15 + bob, LINE); p.dot(x, b - 13 + bob, LINE);
    p.box(x - 6, b - 7, 12, 7, LINE, '#4c7ca8', snare > 0.3 ? '#ffffff' : '#f0e4d0'); for (let q = 0; q < 3; q++) p.line(x - 5 + q * 4, b - 5, x - 3 + q * 4, b - 2, '#f0c860'); for (const s2 of [-1, 1]) { const down = snare > 0.2 && (ns % 2 === (s2 > 0 ? 1 : 0) || ago(SNARES, t) > 9), ex = x + s2 * 7, ey = b - 10; p.line(x + s2 * 4, b - 9, ex, ey, '#b04c54', 2); p.line(ex, ey, x + s2 * (down ? 2 : 6), down ? b - 8 : b - 16, '#f0dcb0'); } }
  // a robot: the hats blink its eyes, and the kicks lift its arms
  { const x = 184, b = HIGH, up = Math.round(kick * 4); p.rect(x - 4, b - 3, 3, 3, LINE); p.rect(x + 2, b - 3, 3, 3, LINE); p.box(x - 6, b - 12, 13, 10, LINE, '#6c9ca8', '#a8d0d4'); p.rect(x - 3, b - 9, 7, 3, '#2c3c5c'); for (let q = 0; q < 3; q++) p.rect(x - 2 + q * 2, b - 8, 1, 1, (nk + q) % 3 === 0 ? '#ff9c6c' : '#5c84a0'); p.box(x - 5, b - 20, 11, 8, LINE, '#8cb8bc'); for (const s2 of [0, 1]) p.rect(x - 2 + s2 * 4, b - 17, 2, 2, hat > 0.2 && (loud || nh % 2 === s2) ? '#fff0a0' : '#2c3c5c'); p.rect(x - 1, b - 14, 3, 1, '#2c3c5c'); p.rect(x, b - 23, 1, 3, LINE); p.rect(x - 1, b - 24, 3, 2, hat > 0.4 && loud ? '#ff8c7c' : '#a84c58'); for (const s2 of [-1, 1]) { const X = x + (s2 < 0 ? -8 : 7); p.rect(X, b - 11 - up, 2, 6 + (up ? 0 : 1), '#8c94a8'); p.rect(X, b - 11 - up + (up ? -2 : 6), 2, 2, '#f0c860'); } }
  // a clown on a spring comes out of its box on the chord of each bar, and goes down again
  { const x = 200, b = HIGH, s2 = ago(PADS, t), out = s2 > 8 ? 0 : clamp01(s2 / 0.07) * (1 - soft(ramp(s2, 0.75, 1.3))), h = Math.round(out * 11 + (out > 0.9 ? Math.sin(s2 * 26) * 2.2 * Math.exp(-s2 * 5) : 0)), w = Math.round(Math.sin(s2 * 14) * 1.6 * out); if (h > 1) { for (let q = 0; q < h; q += 2) p.rect(x - 2 + Math.round((w * q) / h) + ((q >> 1) & 1), b - 10 - q, 4, 1, '#c8ccdc'); const X = x + w, Y = b - 11 - h; ballOf(p, X, Y - 2, 3, 3, '#fff0e0'); p.dot(X - 1, Y - 3, LINE); p.dot(X + 1, Y - 3, LINE); p.dot(X, Y - 2, '#e05c5c'); p.rect(X - 1, Y, 3, 1, '#e05c5c'); p.poly([[X - 3, Y - 5], [X + 3, Y - 5], [X + 1, Y - 10]], '#8c6cc0'); p.dot(X + 1, Y - 10, '#ffe080'); }
    p.box(x - 5, b - 10, 11, 10, LINE, '#c86c4c', '#f0a878'); p.box(x - 2, b - 7, 5, 4, '#f0c860', '#c86c4c'); if (h > 1) p.poly([[x + 5, b - 10], [x + 9, b - 15], [x + 10, b - 14], [x + 6, b - 9]], '#a84c3c'); else p.rect(x - 5, b - 11, 11, 2, '#a84c3c'); }
  // her radio: its two cones go out on the kicks, and its small lights go up and down with the hats
  { const x = 251, b = y; p.rect(x + 3, b - 21, 18, 1, '#8c94b0'); p.rect(x + 3, b - 21, 1, 5, '#8c94b0'); p.rect(x + 20, b - 21, 1, 5, '#8c94b0'); p.box(x, b - 17, 25, 17, LINE, '#9c5468', '#d08c94'); p.rect(x + 8, b - 14, 9, 5, '#2c2444'); for (let q = 0; q < 4; q++) { const n = 1 + Math.floor(hash(q, nh, 3) * 3.9 * (0.4 + 0.6 * hat)); p.rect(x + 9 + q * 2, b - 9 - n, 1, n, n > 3 ? '#ff9c6c' : '#8ce0b0'); } p.rect(x + 9, b - 6, 7, 3, '#e8d8c8'); p.dot(x + 11, b - 5, LINE); p.dot(x + 13, b - 5, LINE); for (const q of [5, 19]) { const R = kick > 0.45 ? 4 : 3; p.blob(x + q, b - 7, 4, 4, LINE, 1, 0.004, false); p.blob(x + q, b - 7, R, R, '#5c5c78', 1, 0.004, false); p.blob(x + q, b - 7, R - 2, R - 2, '#c8ccdc', 1, 0.004, false); } }
  // the train goes one step on each kick, and puffs on the snares
  { const b = LOWER, x = 55 + Math.round((nk - 1 + clamp01(ago(KICKS, t) / 0.09)) * 4), hop = kick > 0.6 ? 1 : 0; for (const [d, c, load] of [[0, '#c89850', '#7c9c5c'], [15, '#4c7c8c', '#e8a8b8']] as const) { p.box(x + d, b - 8, 12, 6, LINE, c); p.rect(x + d + 2, b - 9 - hop, 3, 2, load); p.rect(x + d + 6, b - 9 - hop, 3, 2, '#f0d890'); p.rect(x + d + 12, b - 4, 3, 1, '#8c6870'); }
    p.box(x + 30, b - 11 - hop, 7, 9, LINE, '#a84c58'); p.rect(x + 32, b - 9 - hop, 3, 2, '#ffe0a0'); p.box(x + 36, b - 8 - hop, 11, 6, LINE, '#c86470'); p.rect(x + 42, b - 11 - hop, 3, 4, LINE); for (const q of [1, 8, 16, 23, 31, 36, 42]) { p.rect(x + q, b - 3, 3, 3, LINE); p.dot(x + q + ((nk + q) & 1 ? 0 : 2), b - 2, '#c8b0a0'); }
    const a = ago(SNARES, t); if (a < 0.5) for (let i = 0; i < 3; i++) { const v = a * 2; p.blob(x + 42 - i * 3 - v * 6, b - 11 - v * 2 - i, 1 + v * 1.4, 1 + v, mix('#c8c4dc', '#2c2c50', v), 1, 0.004, false); } }
  // a glockenspiel hangs under the board and plays what she sings
  { const n = PITCHES.length, w = 13, x0 = 160 - (n * w) / 2, top = LOWER + BOARD + 5, at = SONG.findLast((q) => t >= q.at - 0.01); for (const x of [x0 + 6, x0 + n * w - 8]) p.line(x, top - 6, x, top + 3, '#8c6870'); p.rect(x0, top + 2, n * w - 2, 1, '#6c5060'); p.rect(x0, top + 7, n * w - 2, 1, '#6c5060');
    PITCHES.forEach((m, i) => { const on = at?.midi === m ? clamp01(1 - (t - at.at) / 0.3) : 0, long = 12 - Math.round((i / n) * 5), x = x0 + i * w, c = ['#d8705c', '#e89858', '#f0c860', '#9cc070', '#64b0a4', '#6c9cd8', '#8c84d0', '#c084c0'][i % 8]!, yy = top - (on > 0.6 ? 1 : 0); if (on > 0) glow(p, x + 5, yy + 5, 11, c, 0.55 * on); p.box(x, yy, 11, long, LINE, mix(mix(c, '#2c2c50', 0.35), '#ffffff', on * 0.7), mix(c, '#ffffff', 0.35)); }); }
}
const FUR = { dark: '#3c2430', mid: '#8c5c48', light: '#b07c58', face: '#ecc8a0', edge: '#241420', pink: '#e89890' } as const;
/** A small wooden monkey that sits on (x, y). `up` (0 to 1) is how far its hands are at the place `what`: 0 the eyes, 1 the ears, 2 the
 *  mouth. `look` moves its eyes to the side. */
function monkey(p: Hand, x: number, y: number, what: 0 | 1 | 2, up: number, look: number, open: boolean, seed: number) {
  const breath = Math.floor(p.t * 1.2 + seed * 0.4) % 2, hy = y - 32 - breath, tone = (c: string) => mix(c, '#4c64b0', 0.2), D = tone(FUR.dark), M = tone(FUR.mid), L = tone(FUR.light), F = tone(FUR.face), E = tone(FUR.edge);
  const round = (a: number, b: number, rx: number, ry: number, c: string) => { p.blob(a, b, rx + 1, ry + 1, E, 1, 0.004, false); p.blob(a, b, rx, ry, c, 1, 0.004, false); };
  // the tail, the body with its light belly, and the feet
  for (const [c, w] of [[E, 4], [M, 2]] as const) p.path([[x + 11, y - 4], [x + 18, y - 5], [x + 21, y - 11], [x + 17, y - 14]], c, w);
  round(x, y - 11, 12, 11, M); p.blob(x, y - 9, 7, 8, L, 1, 0.004, false); for (const s of [-1, 1]) { round(x + s * 9, y - 3, 5, 3, F); p.rect(x + s * 9 - 1, y - 4, 1, 3, D); p.rect(x + s * 9 + 2, y - 4, 1, 3, D); }
  // the head: ears, fur, and a face like a heart
  for (const s of [-1, 1]) { round(x + s * 15, hy, 4, 5, M); p.blob(x + s * 15, hy, 2, 3, tone(FUR.pink), 1, 0.004, false); } round(x, hy, 14, 12, M); p.rect(x - 3, hy - 14, 2, 3, M); p.rect(x + 1, hy - 15, 2, 4, M); p.blob(x - 5, hy - 1, 6, 6, F, 1, 0.004, false); p.blob(x + 5, hy - 1, 6, 6, F, 1, 0.004, false); p.blob(x, hy + 5, 8, 5, F, 1, 0.004, false);
  for (const s of [-1, 1]) { const ex = x + s * 5 + look; if (open) { p.rect(ex - 1, hy - 3, 3, 4, E); p.dot(ex, hy - 3, '#ffffff'); } else { p.rect(ex - 2, hy - 1, 5, 1, E); marked(ex - 2, hy - 1, 5); p.dot(ex - 2, hy - 2, E); p.dot(ex + 2, hy - 2, E); } p.rect(x + s * 9 - 1, hy + 3, 3, 1, tone(FUR.pink)); }
  p.rect(x - 1 + look * 0.5, hy + 3, 1, 1, D); p.rect(x + 1 + look * 0.5, hy + 3, 1, 1, D); p.rect(x - 2 + look * 0.5, hy + 6, 5, 1, D); marked(x - 1, hy + 6, 3);
  // arms: from the knees to the face, in a small arc
  for (const s of [-1, 1]) { const to = [[x + s * 5, hy - 1], [x + s * 14, hy], [x + s * 3, hy + 6]][what]!, bow = Math.sin(Math.PI * up) * 5, ax = x + s * 9 + (to[0]! - x - s * 9) * up + s * bow, ay = y - 9 + (to[1]! - y + 9) * up, el = [x + s * (15 + 2 * up), y - 12 - 3 * up] as const; for (const [c, w] of [[E, 6], [M, 4]] as const) p.path([[x + s * 10, y - 18], el, [ax, ay]], c, w); round(ax, ay, 4, 3, F); p.rect(ax - 1, ay - 2, 1, 4, D); p.rect(ax + 2, ay - 2, 1, 4, D); }
}
const both = (r: Reach): readonly [Reach, Reach] => [r, r], REST: Reach = [4, 6, 4], AT: readonly Reach[] = [[2, 6, -6], [8, 0, -8], [1, 6, -2]];
/** Her: she looks at them, then she covers her eyes, her ears and her mouth. Then her hands go down. She sits down and falls asleep. */
function her(t: number): PixelPose {
  const n = HERS.findLastIndex((at) => t >= at - 0.12), way = (a: Reach, b: Reach, u: number): Reach => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], from = n > 0 ? AT[n - 1]! : REST, to = n < 0 ? REST : AT[n] ?? REST, u = n < 0 ? 1 : soft(ramp(t, HERS[n]! - 0.12, HERS[n]! + 0.08)), sleeps = t >= SLEEPS;
  return { way: 0, ...(t >= NODS && { seat: 0 }), reach: both(way(from, to, u)), sink: sleeps ? 1 : Math.floor(t * 1.2) % 2, nod: t >= NODS ? 1 : 0, eyes: sleeps ? 'shut' : t >= NODS ? 'half' : n < 0 ? (t > 50.4 ? 'left' : 'down') : n === 0 ? 'shut' : n === 1 ? 'squeeze' : n === 2 ? 'open' : 'sad', mouth: n === 1 ? 'small' : n === 3 && !sleeps ? 'small' : 'none', bow: [0, sleeps ? 1 : 0] };
}
/** The whole picture of the shelf at `t`: who sits there, and the kana on the boards. The last light of the lamp goes away. */
let wall: Uint32Array | null = null;
/** The wall and the boards alone. The cool light lies only on them, because its dots would eat the small things (dots that are the same as here). */
export const bareWall = new Uint32Array(W * H);
/** The cool light of the window over the wall and the toys, when the lamp is out. */
export const COOL = '#34407c', coolAt = (x: number, y: number) => { const d = Math.abs(x - 60 - y * 1.5); return d < 60 ? 0.45 - d / 140 : 0; };
/** Her colours in the light of the window. */
const INKS = lit('#6c84d8', 0.2);
/** The shelf with what never moves on it. It is drawn once, on `p`. */
function wallOf(p: Hand): Uint32Array { if (!wall) { wallPaper(p); paper.set(p.dots); boards(p); bareWall.set(p.dots); keepsakes(p); wall = p.dots.slice(); } return wall; }
const paper = new Uint32Array(W * H);
/** The three monkeys, and she next to them in `inks` (null leaves her out). */
function sitters(p: Hand, t: number, inks: Inks | null) {
  faces.fill(0);
  for (const [i, at] of PLACES.entries()) { const what = i as 0 | 1 | 2, up = soft(ramp(t, COVER[i]! - 0.14, COVER[i]! + 0.06)) * (1 - soft(ramp(t, OPENS[i]! - 0.05, OPENS[i]! + 0.1))), free = t >= OPENS[i]!; p.rect(at - 14, SEAT, 30, 1, '#2e2034'); monkey(p, at, SEAT, what, up, free ? 2 : 0, free || (i > 0 && t > 50.6 && Math.floor(t * 0.7 + i) % 3 > 0), i); }
  if (!inks) return; p.rect(HER - 12, SEAT, 26, 1, '#2e2034'); rin(p, her(t), HER, SEAT, inks); for (let y = SEAT - 29; y < SEAT - 19; y++) for (let x = HER - 7; x < HER + 7; x++) { const v = p.dots[y * W + x]!; if (((v >> 16) & 255) > (v & 255) + 24) faces[y * W + x] = 1; }
  if (t >= SLEEPS) for (let i = 0; i < 3; i++) { const u = (t - SLEEPS) * 0.7 - i * 0.3; if (u > 0 && u < 1) p.spr(['zzz', '..z', '.z.', 'zzz'], { z: mix('#1e2146', '#c8d8ff', 1 - u) }, HER + 16 + u * 14 + Math.sin(u * 6) * 2, SEAT - 34 - u * 24); }
}
/** Where the eyes and the mouths are, in the last drawing of the shelf. */
const faces = new Uint8Array(W * H), marked = (x: number, y: number, w: number) => { const k = Math.round(y) * W + Math.round(x); faces.fill(1, k, k + w); };
let large: Hand | null = null;
/** How many dots the shelf has in the lamp room. */
export const FAR = { w: Math.floor(W / NOOK.n) + 1, h: H / NOOK.n } as const;
/** Dot (x, y) of the shelf in the lamp room, made from its last drawing from near, `src`. */
export const farDot = (src: Uint32Array, x: number, y: number, not?: Uint32Array) => reduced(src, W, H, (x + 0.5) * NOOK.n, (y + 0.5) * NOOK.n, NOOK.n, faces, not);
/** The same shelf from far, in dots of the lamp room. It is the large drawing at `t`, a third as large (the director: the small one was another
 *  drawing, and it did not match in the zoom). With `alone` it is there without the wall and without her. */
export function smallShelf(p: Hand, t: number, alone = false) {
  const o = (large ??= new Hand()); o.t = t; o.dots.set(wallOf(o)); alive(o, t, alone); toys(o, t); sitters(o, t, alone ? null : INKS);
  p.each(NOOK.x, NOOK.y, FAR.w, FAR.h, (v, x, y) => farDot(o.dots, x - NOOK.x, y - NOOK.y, alone ? paper : undefined) || v);
}
/** With `plain`, the light that is made of dots is left out, because dots that get larger are a chessboard. The page gets it when it is large
 *  (_sleep-lane.ts). The words are left out too: they are over the light (`shelfWords`). */
export function shelf(k: Kit, p: Hand, t: number, lv: number, plain = false) {
  p.dots.set(wallOf(p)); alive(p, t); toys(p, t);
  p.t = t; const flame = 1 - soft(ramp(t, 49.2, 50.8)); if (!plain && flame < 1) { const c = abgr(COOL); p.each(0, 0, W, H, (v, x, y) => (v === bareWall[y * W + x] && dither(x, y, coolAt(x, y) * (1 - flame)) ? c : v)); }
  sitters(p, t, INKS);
  // the light of the lamp from the left: the steady one goes out with the flame, and that of the pad goes on
  if (!plain) { if (flame > 0) lamplightStill(p, LAMP.x, 56, lv, flame, NOOK.n); radiance(p, t, LAMP.x, LAMP.y, { n: NOOK.n }); }
  if (!plain) shelfWords(k, p, t);
}
/** The two lines on the boards, with their English. They are always over the light of the lamp, also while the view moves (the director: the text went under the light in one frame). With `plain` they
 *  have no `heat`, for a page that gets larger. */
export function shelfWords(k: Kit, p: Hand, t: number, plain = false) {
  if (!plain) heat(k, p, t); burnt(k, p, t, 6); burnt(k, p, t, 7); if (t < 51.7) english(p, k.lines[6]!, t, 160, 160, SMALL_TEXT); else lastWords(k, p, t);
}
const SMALL_TEXT = { color: '#dce4ff', edge: '#10122c', align: 'middle' } as const;
/** The kana of a line that are on its board, and the middle of each one. */
const onBoard = (k: Kit, line: 6 | 7) => (line === 6 ? k.kana(6) : k.kana(7).slice(0, ON_BOARD)).map((c, i, all) => ({ c, x: 160 + (i - (all.length - 1) / 2) * (line === 6 ? 24 : 23), y: (line === 6 ? SEAT : LOWER) + 10 }));
/** How hot a kana still is, `s` after it is sung: 1 to 0. */
const hotAt = (s: number) => clamp01(1 - s / 0.7);
/** The glow of the kana that were just burnt in. `at` gives the place of a dot of the shelf on the page, and `n` how large the shelf is there. */
export function heat(k: Kit, p: Hand, t: number, at: (x: number, y: number) => readonly [number, number] = (x, y) => [x, y], n = 1) { for (const line of [6, 7] as const) for (const { c, x, y } of onBoard(k, line)) { const s = t - c.at; if (s < -0.017 || s >= 0.7) continue; const [X, Y] = at(x, y + 1); glow(p, X, Y, 13 * n, '#f09050', 0.4 * hotAt(s)); } }
/** The kana of a line are burnt into its board, when they are sung. The first line goes back into the wood before the view moves: into the wood as it is in the light. */
function burnt(k: Kit, p: Hand, t: number, line: 6 | 7) {
  const gone = line === 6 ? soft(ramp(t, 52.6, 53.08)) : 0, y0 = (SEAT - 2) * W, y1 = (SEAT + 22) * W; if (gone >= 1) return; const wood = gone ? p.dots.slice(y0, y1) : null;
  for (const { c, x, y } of onBoard(k, line)) { const s = t - c.at; if (s >= -0.017) k.put(p, c.ch, x, y, mix('#f0dcc0', '#fff8e0', hotAt(s)), 1, '#241420'); }
  if (wood) for (let i = 0; i < wood.length; i++) p.dots[y0 + i] = blend(p.dots[y0 + i]!, wood[i]!, Math.round(gone * 32));
}
/** The second line with its English. It is a part of the wall, so it gets larger with it while the view goes into the photo (the director). Its last kana are
 *  sung on the way: they are not on the board but on the photo (`written`). */
const ON_BOARD = 9;
function lastWords(k: Kit, p: Hand, t: number) { english(p, k.lines[7]!, Math.min(t, k.kana(7)[ON_BOARD]!.at - 0.03), 160, 160, SMALL_TEXT); }
/** The end of the line in ink, on the white edge of the photo that the view goes into: a drawing of `NOTE` dots on a page of its own. */
export const NOTE = { w: 74, h: 17 } as const;
let note: Hand | null = null;
export function written(k: Kit, t: number): Hand { const p = (note ??= new Hand()); p.dots.fill(0); const last = k.kana(7).slice(ON_BOARD); last.forEach((c, i) => { if (t >= c.at - 0.017) k.put(p, c.ch, 8 + i * 17, 8, mix('#3c447c', '#d86c4c', clamp01(1 - (t - c.at) / 0.3))); }); if (t >= last[1]!.at) small(p, 'huh', 57, 6, '#5c6494'); return p; }
