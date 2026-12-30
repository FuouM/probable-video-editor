// The town of "Sleep" on a strip that closes on itself, and the sheep that jump over its roofs, each with a kana of
// "subete ga kyuusoku ni kawaru". The strip can lie round a circle: the rim of the cup (_sleep-cup.ts), and the planet in the lamp.
import { abgr } from '@pve/engine/dotpage';
import type { Kana } from '@pve/engine/lyrics';
import { H, LAMPS, W, glow, hash, jolt, mix, ramp, slam, type Hand, type Inks, type Kit, type P2, type Rows } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const TAU = Math.PI * 2;
// The town is a strip of ten lots of 32 dots that closes on itself. `s` is a place along it. The 13 sheep stand on the roofs
// at equal distances, so the line reads from left to right on the street, and round the whole ring when the strip closes.
export const FLOOR = 120;
const LOT = 32, RING = 320, GAP = RING / 13;
/** The radius of the strip when it is closed. */
export const SMALL = RING / TAU;
/** What a lot can be, and how high its roof is. */
const TREE = 0, HOUSE = 1, SHOP = 2, PLAY = 3, SITE = 4, SCHOOL = 5, FLATS = 6, KONBINI = 7, PYLON = 8, TANK = 9, ROOF: readonly number[] = [18, 16, 18, 12, 25, 22, 28, 14, 29, 26];
const LOTS = [TREE, KONBINI, SITE, SHOP, HOUSE, TANK, TREE, PLAY, PYLON, HOUSE] as const;
/** The years go by three times: a larger building comes out of the ground in front of the old one, and lands on a snare. */
const YEARS = [{ lot: 1, at: 41.09091, kind: FLATS }, { lot: 4, at: 41.81818, kind: FLATS }, { lot: 7, at: 42.54545, kind: SCHOOL }] as const;
const grown = (t: number, at: number) => slam(t, at, 0.26), placeOf = (i: number) => (i + 0.5) * GAP;
/** How far lot `j` is out of the ground: it comes up under its first sheep. */
const risen = (t: number, j: number, kana: readonly Kana[]) => { const i = kana.findIndex((_, n) => Math.floor(placeOf(n) / LOT) === j); return slam(t, kana[i]!.at - 0.05, 0.16); };
/** Sheep `i`: its place on the strip, the height of its feet, and `u`, the part of its leap (0 is a landing). It jumps from the
 *  place before it and lands when its kana is sung. Before that it is not there. */
export function perch(t: number, i: number, kana: readonly Kana[]): { s: number; h: number; u: number } | null {
  const at = kana[i]!.at, v = ramp(t, at - 0.24, at); if (v <= 0) return null;
  const j = Math.floor(placeOf(i) / LOT), y = YEARS.find((n) => n.lot === j), roof = Math.max(ROOF[LOTS[j]!]! * risen(t, j, kana), y ? ROOF[y.kind]! * grown(t, y.at) : 0);
  return { s: placeOf(i) - GAP * (1 - v), h: roof * Math.min(1, v * 1.6) + 80 * v * (1 - v), u: v < 1 ? 0.2 + v * 0.7 : t < at + 0.12 ? 0.1 : 0.7 };
}

/** One lot, its left end at x, on the ground at `base`. `old` is the same lot some years later. */
function lot(p: Hand, x: number, base: number, kind: number, old: boolean, t: number, seed: number) {
  const r = (dx: number, up: number, w: number, h: number, c: string) => p.rect(x + dx, base - up, w, h, c), lamp = (i: number) => LAMPS[Math.floor(hash(i, seed, kind) * LAMPS.length)]!, two = Math.floor(t * 1.5 + hash(seed, 3) * 2) % 2;
  const who = (dx: number, c: string, up = 0) => { r(dx, up + 4, 2, 4, c); r(dx, up + 6, 2, 2, '#e8c8a8'); r(dx, up + 7, 2, 1, '#2c2038'); };
  if (kind === TREE) {
    r(15, 9, 3, 9, '#4c3448'); r(12, 1, 9, 1, '#4c3448'); r(18, 11, 4, 1, '#4c3448');
    [4, 7, 9, 10, 10, 9, 10, 8, 5].forEach((w, i) => { r(16 - w, 18 - i, w * 2, 1, i < 3 ? '#4c8c78' : i < 6 ? '#357064' : '#285450'); });
    for (let i = 0; i < 15; i++) r(8 + hash(i, seed) * 17, 17 - hash(i, seed, 1) * 7, 1, 1, old ? '#f0a8b8' : i & 1 ? '#6cac8c' : '#285450');
    if (old) { r(2, 4, 8, 1, '#a07048'); r(3, 3, 1, 3, '#5c4050'); r(8, 3, 1, 3, '#5c4050'); who(5, '#4c78b8', 1); } else { r(25, 7, 1, 5, '#a07048'); r(22, 2, 7, 1, '#a07048'); }
  } else if (kind === HOUSE) {
    r(4, 10, 24, 10, '#c8b49c'); r(4, 3, 24, 3, '#8c6c70'); for (let i = 0; i < 7; i++) r(9 - i, 16 - i, 14 + i * 2, 1, i % 2 ? '#a84c48' : '#c8645c'); r(3, 9, 26, 1, '#5c2c3c');
    r(8, 8, 6, 5, '#f8d070'); r(11, 8, 1, 5, '#8c5c48'); r(8, 6, 6, 1, '#8c5c48'); r(19, 8, 5, 8, '#6c4450'); r(23, 4, 1, 1, '#f8d070');
    if (old) { r(5, 20, 1, 7, '#a0a0b8'); r(3, 20, 5, 1, '#a0a0b8'); r(4, 18, 3, 1, '#a0a0b8'); r(26, 6, 5, 6, '#7c98a8'); r(27, 5, 3, 2, '#d8f0e8'); } else { r(27, 5, 1, 5, '#5c4050'); r(28, 5, 3, 2, '#d88c94'); r(1, 3, 3, 3, '#4c8c78'); }
  } else if (kind === SHOP) {
    r(2, 16, 28, 16, '#7c5c54'); r(1, 18, 30, 5, '#38304c'); r(3, 17, 26, 3, old ? '#544c68' : '#e0a040'); for (let i = 0; i < 5; i++) r(5 + i * 5, 16, 3, 1, old ? '#7c7490' : '#7c3428');
    if (old) { for (let i = 0; i < 6; i++) r(4, 12 - i * 2, 24, 2, i % 2 ? '#8088a0' : '#6c7490'); r(13, 7, 6, 4, '#e8e0cc'); r(14, 6, 4, 1, '#7c3428'); }
    else { r(4, 9, 24, 9, '#f8d078'); for (let i = 0; i < 9; i++) r(1 + i * 3.4, 13, 3, 3 + (i & 1), i & 1 ? '#ece4d8' : '#c04c4c'); who(20, '#5c8ca0', 0); for (let i = 0; i < 3; i++) { r(4 + i * 5, 3, 4, 3, '#8c5c38'); r(4 + i * 5, 4, 4, 1, ['#d84c3c', '#f0a030', '#78b058'][i]!); } }
  } else if (kind === PLAY) {
    r(13, 12, 7, 1, '#f0b04c'); r(13, 11, 1, 11, '#d85c50'); r(19, 11, 1, 3, '#d85c50'); for (let i = 0; i < 3; i++) r(11, 9 - i * 3, 3, 1, '#ecb4a0'); for (let i = 0; i < 10; i++) r(20 + i, 10 - i, 2, 1, '#8cc8d8'); r(30, 1, 2, 1, '#8cc8d8');
    r(1, 11, 9, 1, '#9c9cc0'); r(1, 10, 1, 10, '#7070a0'); r(9, 10, 1, 10, '#7070a0'); const w = two ? 1 : -1; p.line(x + 4, base - 10, x + 4 + w, base - 4, '#9c9cc0'); who(4 + w, '#e8a0b0', 3);
    if (old) { r(22, 14, 1, 14, '#50507c'); r(20, 15, 5, 2, '#fff0c0'); } else { r(22, 1, 6, 1, '#d8b888'); }
  } else if (kind === SITE) {
    const n = old ? 4 : 3; for (let i = 0; i < n; i++) { r(5, 5 + i * 5, 20, 1, '#a8a0b0'); r(6, 4 + i * 5, 18, 4, i === n - 1 ? '#2c2848' : '#3c5c74'); if (i < n - 1) r(7 + i * 5, 4 + i * 5, 4, 3, '#58809c'); } for (const a of [5, 14, 24]) r(a, n * 5 + 1, 1, n * 5 + 1, '#c89048');
    r(27, 25, 2, 25, '#e8a83c'); for (let i = 0; i < 6; i++) r(27 + (i & 1), 23 - i * 4, 1, 1, '#6c4c30'); r(3, 25, 28, 2, '#e8a83c'); for (let i = 0; i < 7; i++) r(4 + i * 4, 24, 2, 1, '#6c4c30'); r(9, 23, 1, 3 + two, '#c8c8d8'); r(7, 20 - two, 5, 2, '#b05c44'); r(30, 26, 2, 1, two ? '#ff6050' : '#6c2c3c'); who(17, '#f0b04c', 11);
  } else if (kind === SCHOOL) {
    r(1, 15, 30, 15, '#a8a098'); r(1, 15, 30, 1, '#d0c8b8'); r(11, 22, 10, 22, '#bcb4a8'); r(10, 22, 12, 2, '#6c5c74'); r(13, 19, 6, 6, '#f4ecd8'); r(16, 18, 1, 2, '#2c2038'); r(16, 17, 2, 1, '#2c2038');
    for (let j = 0; j < 2; j++) for (const a of [3, 7, 22, 26]) r(a, 12 - j * 6, 3, 4, old && hash(a, j, seed) < 0.6 ? '#f8d888' : '#4c6488'); r(14, 7, 4, 7, '#5c4458'); r(14, 7, 4, 1, '#f8d888');
    if (old) { r(28, 23, 1, 8, '#d0d0e0'); r(24, 23 - two, 4, 3, '#d85c60'); } else { who(24, '#38507c'); who(5, '#8c4c5c'); }
  } else if (kind === FLATS) {
    r(3, 28, 26, 28, '#54507c'); r(3, 28, 2, 28, '#6c689c'); r(3, 28, 26, 2, '#7c78ac');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const on = hash(i, j, seed + (old ? 9 : 0)) < 0.62; r(6 + i * 6, 25 - j * 6, 4, 4, on ? lamp(i + j * 4) : '#2c2a50'); r(6 + i * 6, 22 - j * 6, 4, 1, on ? '#8c6458' : '#403c68'); if (on && (i + j + seed) % 4 === 0) r(7 + i * 6 + two, 24 - j * 6, 1, 3, '#2c2038'); }
    r(13, 3, 6, 3, '#f8e0a0'); if (old) { r(22, 14, 5, 2, '#d0d0dc'); r(8, 21, 3, 2, '#e8a0a8'); }
  } else if (kind === KONBINI) {
    r(1, 14, 30, 14, '#e4e4ec'); r(1, 13, 30, 1, '#f08040'); r(1, 12, 30, 1, '#f4f4f0'); r(1, 11, 30, 1, '#48a078'); r(3, 9, 22, 8, '#d0f0f0'); r(3, 9, 22, 1, '#ffffff'); r(13, 9, 1, 9, '#8098b0');
    for (let i = 0; i < 6; i++) r(4 + i * 1.6, 4, 1, 3, lamp(i)); who(17, '#c86c58'); r(26, 8, 4, 8, '#c84850'); r(27, 7, 2, 3, '#f0f8ff');
    if (old) { r(2, 4, 12, 3, '#4880b0'); r(4, 6, 7, 2, '#4880b0'); r(5, 5, 5, 1, '#c8e8f0'); r(4, 1, 2, 1, '#18142c'); r(10, 1, 2, 1, '#18142c'); r(13, 3, 1, 1, '#fff0a0'); }
  } else if (kind === PYLON) {
    for (let y = 0; y < 29; y++) { const w = 3 + Math.round((y / 29) ** 1.5 * 8); r(16 - w, 29 - y, 1, 1, '#a4a8cc'); r(15 + w, 29 - y, 1, 1, '#a4a8cc'); const z = Math.abs((y % 8) - 4) / 4; r(16 - w + z * w * 2, 29 - y, 1, 1, '#6c70a0'); }
    for (const [up, w] of [[27, 11], [20, 13]] as const) { r(16 - w, up, w * 2, 1, '#a4a8cc'); r(16 - w, up - 1, 1, 2, '#e8ecff'); r(15 + w, up - 1, 1, 2, '#e8ecff'); } r(12, 29, 8, 1, '#a4a8cc'); if (two) r(15, 30, 2, 1, '#ff6858');
    if (old) { r(2, 6, 6, 6, '#6c7490'); r(3, 5, 4, 1, '#f8e070'); }
  } else {
    // the water tower. Later somebody has painted a fish on it
    for (const a of [8, 23]) r(a, 15, 2, 15, '#7c6c84'); p.line(x + 9, base - 14, x + 23, base - 2, '#54486c'); p.line(x + 23, base - 14, x + 9, base - 2, '#54486c'); r(7, 26, 18, 2, '#b8c8d0'); r(6, 24, 20, 8, '#8ca4b8'); r(8, 16, 16, 2, '#6c8098'); r(8, 23, 2, 6, '#c8dce4'); r(27, 22, 1, 22, '#7c6c84');
    if (old) { r(13, 22, 7, 4, '#e88c4c'); r(20, 23, 2, 2, '#e88c4c'); r(20, 20, 2, 2, '#e88c4c'); r(14, 21, 1, 1, '#2c2038'); } else { r(12, 21, 9, 1, '#6c8098'); who(3, '#a85c78'); }
  }
}

/** A cat asleep, its tail round its feet. In the second drawing it breathes in. */
const CAT_BODY: Rows = ['.oaaaaaoooaaaaaaaooo...', '.oaaaaaaoaaAaaAaaAaao..', 'oakkakkaoaaAaaAaaAaaao.', 'oaawpwaaoaaaaaaaaaaaaao', '.oawwwaoaaaaaaaaaaaaaao', '..ooooowwaaaaaaaaaaaaAo', '.oAaaAaaAaaAaaaaaaaaAo.', '..ooooooooooooooooooo..'];
const CAT: readonly Rows[] = [['.......................', '..o...o................', '.oao.oao...ooooo.......', ...CAT_BODY], ['..o...o................', '.oao.oao..ooooooo......', '.oaaaaaoooaaaaaaaoo....', ...CAT_BODY]];
const CAT_INKS: Inks = { o: '#5c2c28', a: '#f0a048', A: '#c06c2c', w: '#fff0dc', k: '#5c2c28', p: '#e88080' };
/** Under the street: roots, pipes, and who lives there. */
function soil(p: Hand, t: number) {
  p.rect(0, FLOOR, W, 1, '#8c88b4'); p.rect(0, FLOOR + 1, W, 2, '#4c4a78'); p.rect(0, FLOOR + 3, W, 57, '#4a2f42');
  for (let x = 0; x < W; x++) { const a = (x / W) * TAU; p.rect(x, 147 + Math.round(2 * Math.sin(a * 5)), 1, 40, '#38223a'); p.rect(x, 162 + Math.round(2 * Math.sin(a * 3 + 1)), 1, 20, '#281830'); if (x % 32 < 16) p.dot(x, FLOOR + 1, '#6c6a9c'); p.rect(x, FLOOR + 3, 1, 1 + Math.floor(hash(x >> 1, 4) * 3), '#36304e'); }
  for (let i = 0; i < 90; i++) { const x = hash(i, 11) * W, y = 126 + hash(i, 12) * 44; p.rect(x, y, 1 + (i % 3), 1, i % 4 ? '#5c3c4c' : '#745060'); }
  for (const x of [18, 86, 150, 246, 304]) for (const [a, b] of [[-7, 9], [-2, 15], [5, 11]] as const) p.path([[x, 123], [x + a * 0.4, 123 + b * 0.5], [x + a, 123 + b]], '#7c5450');
  // a pipe with a tap that drips
  for (const [c, o, w] of [['#241830', 0, 5], ['#4c7c84', 0, 3]] as const) p.path([[40, 123], [40, 136 + o], [128, 136 + o], [128, 152], [176, 152]], c, w);
  p.path([[41, 135], [127, 135]], '#8cb8b4'); for (const [x, y] of [[40, 136], [84, 136], [128, 136], [128, 152]] as const) { p.box(x - 3, y - 3, 6, 6, '#241830', '#649ca0'); } p.rect(174, 150, 4, 6, '#649ca0'); p.rect(173, 148, 6, 2, '#d85c50'); { const u = (t * 1.6) % 1; p.rect(175, 157 + u * 8, 1, 2, '#a0e0f0'); p.rect(168, 168, 15, 2, '#4c88a8'); if (u < 0.3) p.rect(172, 167, 7, 1, '#a0e0f0'); }
  // the burrow of a cat: a warm round room with a lamp, a picture and a cushion
  for (const [g, c] of [[2, '#241830'], [1, '#b8845c'], [0, '#8c5c50']] as const) { p.rect(193 - g, 135 - g, 42 + g * 2, 15 + g * 2, c); p.rect(196 - g, 131 - g, 36 + g * 2, 5, c); p.rect(201 - g, 129 - g, 26 + g * 2, 3, c); }
  p.within(193, 131, 42, 19, () => glow(p, 33, 5, 12, '#ffd080', 0.45)); p.rect(226, 129, 1, 5, '#4c3040'); p.rect(224, 134, 5, 3, '#fff0b0'); p.box(200, 132, 6, 5, '#5c3c44', '#8cc0b0'); p.rect(200, 147, 28, 3, '#5c70b0'); p.rect(201, 147, 26, 1, '#8ca0d8'); p.spr(CAT[Math.floor(t * 1.5) % 2]!, CAT_INKS, 213, 147);
  // a treasure, a shell of long ago, a bone, a letter box that nobody finds, a worm
  p.rect(268, 140, 18, 11, '#241830'); p.rect(269, 141, 16, 4, '#b8743c'); p.rect(269, 146, 16, 4, '#8c5430'); p.rect(269, 145, 16, 1, '#ffe070'); p.rect(276, 144, 3, 4, '#f0c040'); for (const [x, y] of [[266, 150], [288, 149], [290, 151]] as const) p.rect(x, y, 2, 1, '#f0c040'); if (Math.floor(t * 3) % 3 === 0) p.path([[280, 137], [282, 139]], '#fff8d0');
  for (let i = 0; i < 40; i++) p.dot(66 + Math.cos(i * 0.42) * i * 0.19, 154 + Math.sin(i * 0.42) * i * 0.17, '#c8a890'); p.rect(104, 161, 10, 2, '#d8d0c8'); for (const x of [103, 113]) { p.rect(x, 160, 2, 1, '#d8d0c8'); p.rect(x, 163, 2, 1, '#d8d0c8'); }
  p.rect(12, 146, 9, 7, '#c85050'); p.rect(12, 145, 9, 1, '#e88078'); p.rect(14, 148, 5, 1, '#3c1828'); const w = Math.floor(t * 3) % 2; p.path([[236, 156], [239, 154 + w], [242, 156 - w], [245, 154 + w]], '#e8a0a0', 2);
}
/** The strip of the town at `t`: nothing (0) where the sky is. The lots come up with the sheep of `kana`. */
export function town(p: Hand, t: number, kana: readonly Kana[]) {
  p.t = t; p.dots.fill(0); soil(p, t);
  p.within(0, 0, W, FLOOR, () => {
    // wires from lot to lot, and a street lamp at each border
    for (let j = 0; j < 10; j++) { if (risen(t, j, kana) < 1) continue; p.rect(j * LOT, 107, 1, 13, '#4c4a78'); p.rect(j * LOT, 107, 4, 1, '#4c4a78'); p.rect(j * LOT + 2, 108, 3, 2, '#fff0b8'); }
    LOTS.forEach((kind, j) => {
      const y = YEARS.find((n) => n.lot === j), g = y ? grown(t, y.at) : 0; const up = risen(t, j, kana); if (up <= 0) return; if (g < 1) lot(p, j * LOT, FLOOR + Math.round((1 - up) * (ROOF[kind]! + 4)), kind, j % 3 === 0, t, j);
      if (y && g > 0) lot(p, j * LOT, FLOOR + Math.round((1 - g) * (ROOF[y.kind]! + 2)) + jolt(t, y.at, 2), y.kind, true, t, j);
    });
  });
  // dust round a building that has landed
  for (const { lot: j, at } of YEARS) { const u = ramp(t, at - 0.1, at + 0.7); if (u > 0 && u < 1) for (let i = 0; i < 12; i++) { const a = i % 2 ? -1 : 1, d = 12 + u * 9 + hash(i, j) * 5; if (hash(i, j, 2) > u) p.rect(j * LOT + 16 + a * d, FLOOR - 1 - hash(i, j, 1) * (2 + u * 7), 2, 1, i & 2 ? '#b8b0cc' : '#8078a4'); } }
}

/** How the strip lies on the page: `c` is the place at the top, `rho` the radius (Infinity is flat), and (x, y) the ground
 *  at the top. `shut` 0..1 pulls the far ends of the strip together on the other side. */
export interface Bent { c: number; rho: number; z: number; x: number; y: number; shut: number }
const along = (b: Bent, a: number) => b.rho * a + b.shut * (RING / 2 - b.rho * Math.PI) * (a / Math.PI) ** 3;
export function bend(p: Hand, a: Hand, b: Bent) {
  const flat = b.rho > 1e5, cy = b.y + b.rho * b.z, deep = abgr('#281830');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let row: number, s: number;
    if (flat) { row = y - Math.round(b.y) + FLOOR; s = x - b.x + b.c; if (row < 80 || row >= H) continue; }
    else { const dx = x + 0.5 - b.x, dy = cy - y - 0.5, up = Math.sqrt(dx * dx + dy * dy) / b.z - b.rho; if (up > 40) continue; row = Math.floor(FLOOR - up); if (row >= H) { p.dots[y * W + x] = deep; continue; } s = b.c + along(b, Math.atan2(dx, dy)); }
    const v = a.dots[row * W + ((Math.floor(s) % W) + W) % W]!; if (v) p.dots[y * W + x] = v;
  }
}
/** Where the point `up` over the ground at place `s` is on the page, with its angle. `more` is dots of the page on top. */
export function placed(b: Bent, s: number, up: number, more: number): { x: number; y: number; a: number } | null {
  let d = s - b.c; if (b.rho > 1e5) return { x: b.x + d, y: b.y - up - more, a: 0 };
  if (b.shut >= 1) d -= Math.round(d / RING) * RING;
  if (Math.abs(d) > along(b, Math.PI) + 1e-6) return null;
  let lo = 0, hi = Math.PI; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (along(b, m) < Math.abs(d)) lo = m; else hi = m; }
  const a = Math.sign(d) * lo, r = (b.rho + up) * b.z + more; return { x: b.x + r * Math.sin(a), y: b.y + b.rho * b.z - r * Math.cos(a), a };
}

/** The wool: a round cloud, flat after a landing (1) and long in a leap (2). */
const WOOL: readonly Rows[] = ([[11.4, 10.4], [12.6, 9.4], [10.8, 11.2]] as const).map(([rx, ry]) => {
  const inside = (x: number, y: number) => hypot(x / rx, y / ry) <= 0.92 + 0.12 * Math.abs(Math.cos(Math.atan2(y, x) * 4.5 + 0.8)), rows: string[] = [];
  for (let y = -12; y <= 12; y++) { let row = ''; for (let x = -13; x <= 13; x++) row += !inside(x, y) ? '.' : !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? 'o' : x * 0.5 + y > 6.5 ? 'S' : 'w'; rows.push(row); }
  return rows;
});
const FLEECE: readonly Inks[] = [{ o: '#2c2648', w: '#f4eff6', S: '#bcb4d8' }, { o: '#2c2648', w: '#fbeee0', S: '#d8b8b8' }, { o: '#2c2648', w: '#e8f0fa', S: '#a8bcdc' }];
/** A sheep with the middle of its wool at (x, y). It looks to the left. Its feet point away from the angle `a`, its kana is always upright.
 *  `light` 0 is a sheep that waits in the dark. */
export function sheep(k: Kit, p: Hand, x: number, y: number, a: number, i: number, u: number, ch: string, light: number) {
  const c = Math.cos(a), s = Math.sin(a), at = (dx: number, dy: number): P2 => [x - dx * c - dy * s, y - dx * s + dy * c], shape = u < 0.16 ? 1 : u < 0.5 ? 2 : 0, low = shape === 1 ? 8 : 10;
  // legs: they fold in the air
  ([[-6, -1], [-2, -2], [3, 2], [7, 1]] as const).forEach(([dx, way]) => { const l = u < 0.16 ? 2 : 4, k2 = u < 0.16 ? 0 : u < 0.55 ? way * 1.4 : way * 0.3; for (let n = 0; n < l; n++) { const [lx, ly] = at(dx + (k2 * n) / l, low + n); p.rect(lx - 1, ly, 2, 2, n === l - 1 ? '#54486c' : '#9c8cb4'); } });
  const wool = FLEECE[i % 3]!; p.spr(WOOL[shape]!, light < 1 ? { o: wool.o!, w: mix('#7874a4', wool.w!, light), S: mix('#5c588c', wool.S!, light) } : wool, x + 0.5, y + 12);
  // the head: dark and mild, with an ear and a shut eye
  const [hx, hy] = at(12.5, 1 + (u < 0.16 ? 2 : 0)); p.rect(hx - 3, hy - 2, 6, 5, '#2c2648'); p.rect(hx - 2, hy - 3, 4, 7, '#2c2648'); p.rect(hx - 2, hy - 2, 4, 5, '#5c5078'); { const [ex, ey] = at(13.5, 1); p.rect(ex - 1, ey, 2, 1, '#f4eff6'); const [tx, ty] = at(10.5, -2); p.rect(tx - 1, ty - 1, 3, 2, '#7c6c94'); }
  if (ch) k.put(p, ch, x + 0.5, y + 0.5, light < 1 ? '#1c1838' : '#241c48');
}
/** A sheep from far away, 9 dots. */
export const LAMB: readonly Rows[] = [['..ooooo..', '.owwwwwoo', 'owwwwwoKo', 'owwwwwoKK', '.oooooooo', '..o...o..'], ['..ooooo..', '.owwwwwoo', 'owwwwwoKo', 'owwwwwoKK', '.oooooooo', '.o.....o.']];
