// "Sleep", 0:08.7 to 0:12.7: the climb along the rooms. The same house goes on to all sides in _sleep-wall.ts.
// The house is one drawing: LAYOUT says who lives where. A bay is 104 x 60 dots and holds a window of 80 x 42 dots, and a
// room is drawn in the dots of its window. Its people are awake until their lamp goes off (`Live.z`), and then they sleep.
import { abgr } from '@pve/engine/dotpage';
import { TAU } from './_hand-life';
import { inBed, napping, person, resident, shadowOf, type Look } from './_people';
import { shine, veil } from '@pve/engine/dotlight';
import type { Shot } from './_show';
import { BAR, H, LAMPS, NIGHT, bar, W, clamp01, hash, haze, held, jolt, lit, mix, pickOf, ramp, shade, slam, soft, type Hand, type Inks, type Kit } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** What a room knows of the song: the time, the seconds since the drum that is for this room (Infinity without one), and
 *  the seconds since its own lamp went off (below 0 while it is on). */
interface Live { t: number; hit: number; z: number }
type Thing = 'machine' | 'washing' | 'pots' | 'bicycle' | 'bucket' | 'crates' | 'dish' | 'cat' | 'quilt' | 'mill' | 'boots' | 'chair' | 'birds';
interface Room { lamp: string; rail: 0 | 1 | 2 | 3; things: readonly Thing[]; /** True for a room with its left side on the right. */ flip?: boolean; /** Where the two panes of glass meet. */ sash: number; draw: (p: Hand, q: Live) => void }
const RW = 80, RH = 42, BAY = 104, FLOOR = 60, FEET = 40;

// ---- what the rooms are made of ---------------------------------------------------------------------------------------
const INK = '#2c1830';
/** The number of the house. Another number moves other people in. */
const HOUSE_NO = 1000;
/** Who lives here, made up from the number of the house, their place in this list and the wall of their room. */
const lives = <K extends string>(walls: Record<K, string>, children: readonly NoInfer<K>[], no = HOUSE_NO, wall?: string) => Object.fromEntries((Object.entries(walls) as [K, string][]).map(([name, own], i) => [name, resident(no + i, { wall: wall ?? own, age: children.includes(name) ? 'child' : 'grown' })])) as Record<K, Look>;
const PLACES = {
  washer: LAMPS[0], reads: '#a8603c', watcher: '#1c4c64', ironer: '#9cc8a0', eats: '#e08a3c', eatsToo: '#e08a3c', painter: '#f0dca0', sewer: '#d88c94', stargazer: '#2c5090', mover: '#ecd49c',
  sings: '#c8a0d8', plays: '#4ca0a0', reader: '#c04c50', sweeper: '#e88c54', gardener: '#a8cc88', leads: '#c86c5c', follows: '#c86c5c', knitter: '#e4b878', driver: '#5c88c0', noodler: '#dcc864', hooper: '#e8a0b0',
  bather: '#8cc4c8', strummer: '#b46c50', baker: '#f0c8a0', white: '#7c9c84', black: '#7c9c84', typist: '#5c6494', caller: '#d8b060', stretcher: '#b8c890', folder: '#a8b8dc', upper: '#6c5890', lower: '#6c5890', blower: '#f0b8b0', dancer: '#c8b0d0',
}, YOUNG = ['reads', 'stargazer', 'folder', 'upper', 'lower', 'blower'] as const;
let WHO = lives(PLACES, YOUNG);
/** The paper that `walls` puts up in place of the one of the room, for the flats that are made from these rooms. */
let paper: { wall: string; floor: string; kind: 'bare' | 'stripes' | 'dots' | 'tiles' | 'boards' } | null = null;
/** A small round thing. */
function disc(p: Hand, x: number, y: number, r: number, c: string) { for (let j = -r; j <= r; j++) { const h = Math.floor(Math.sqrt((r + 0.4) ** 2 - j * j)); p.rect(x - h, y + j, h * 2 + 1, 1, c); } }
/** A box with an outline and a lighter upper edge. */
function box(p: Hand, x: number, y: number, w: number, h: number, c: string, line = INK) { p.box(x, y, w, h, line, c, mix(c, '#fff4d8', 0.35)); }
/** The paper on a back wall in the colour `d`. The boards have lines of `e`. */
export function papered(p: Hand, kind: 'bare' | 'stripes' | 'dots' | 'tiles' | 'boards', d: string, e: string) {
  if (kind === 'stripes') for (let i = 2; i < RW; i += 6) p.rect(i, 0, 2, 33, d);
  else if (kind === 'dots') for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) p.rect(i * 7 + (j & 1) * 3, 2 + j * 6, 2, 1, d);
  else if (kind === 'tiles') { for (let i = 0; i < RW; i += 6) p.rect(i, 12, 1, 21, d); for (let j = 12; j < 33; j += 5) p.rect(0, j, RW, 1, d); }
  else if (kind === 'boards') { p.rect(0, 20, RW, 13, d); for (let i = 3; i < RW; i += 5) p.rect(i, 20, 1, 13, e); }
}
/** The back wall and the floor. `kind` is the paper on it: bare, stripes, dots, tiles, or boards. */
function walls(p: Hand, c: string, floor: string, kind: 'bare' | 'stripes' | 'dots' | 'tiles' | 'boards' = 'bare') {
  if (paper) { c = paper.wall; floor = paper.floor; kind = paper.kind; }
  const d = mix(c, INK, 0.12), e = mix(c, INK, 0.3); p.rect(0, 0, RW, 34, c);
  papered(p, kind, d, e); if (kind === 'boards') p.rect(0, 19, RW, 1, e);
  // the corners get less of the lamp
  veil(p, 0, 0, 12, 33, e, (x) => 0.55 - x / 16); veil(p, RW - 12, 0, 12, 33, e, (x) => 0.55 - (RW - 1 - x) / 16);
  p.rect(0, 32, RW, 2, e); p.rect(0, 34, RW, 8, floor); const f = mix(floor, INK, 0.22); p.rect(0, 34, RW, 1, f); p.rect(0, 38, RW, 1, f); for (let i = 0; i < 6; i++) { p.rect(6 + i * 15, 35, 1, 3, f); p.rect(13 + i * 15, 39, 1, 3, f); }
}
/** A lamp on a cord, with its light in the air until it is off. Just before that its string goes down (`z`, see Live). */
function pendant(p: Hand, x: number, y: number, shadeOf: string, z = -9) {
  if (z < 0) shine(p, x, y + 5, 15, '#fff0b8', 0.75); p.rect(x, 0, 1, y, INK); if (z > -0.6) p.rect(x + 3, y + 4, 1, z > -0.2 && z < 0.1 ? 8 : 5, INK); const bulb = z < 0 ? '#fffbe0' : '#a89cb0';
  p.rect(x - 1, y, 3, 1, INK); p.rect(x - 3, y + 1, 7, 1, shadeOf); p.rect(x - 4, y + 2, 9, 1, shadeOf); p.rect(x - 5, y + 3, 11, 1, mix(shadeOf, INK, 0.3)); p.rect(x - 2, y + 4, 5, 1, bulb); p.rect(x - 1, y + 5, 3, 1, bulb);
}
/** A lamp on a stand. */
function standing(p: Hand, x: number, y: number, h: number, c: string, z = -9) { if (z < 0) shine(p, x, y - h + 4, 14, '#fff0b8', 0.75); p.rect(x, y - h, 1, h, INK); p.rect(x - 2, y - 1, 5, 1, INK); p.rect(x - 2, y - h, 5, 1, c); p.rect(x - 3, y - h + 1, 7, 2, c); p.rect(x - 4, y - h + 3, 9, 2, mix(c, '#fff0b8', 0.4)); }
function frame(p: Hand, x: number, y: number, w: number, h: number, c: string, seed: number) { p.box(x, y, w, h, INK, c); p.rect(x + 1, y + h - 2 - Math.floor(h / 3), w - 2, Math.floor(h / 3), mix(c, INK, 0.4)); p.dot(x + 2 + Math.floor(hash(seed, 4) * (w - 4)), y + 2, '#fff4d8'); }
/** Books that stand in a row, and some that lean. */
function books(p: Hand, x: number, y: number, w: number, seed: number, high = 6) {
  for (let i = 0, a = x; a < x + w - 1; i++) { const b = 1 + Math.floor(hash(i, seed) * 2.4), h = high - Math.floor(hash(i, seed, 1) * 3); if (hash(i, seed, 3) > 0.1) { const c = ['#a8443c', '#3c6c74', '#d8b464', '#54487c', '#e4d8bc', '#5c7c4c'][Math.floor(hash(i, seed, 2) * 6)]!; p.rect(a, y - h, Math.min(b, x + w - a), h, c); p.dot(a, y - h + 1, mix(c, '#fff4d8', 0.5)); } a += b + (hash(i, seed, 5) < 0.15 ? 1 : 0); }
}
/** Two wisps of steam. */
export function steam(p: Hand, x: number, y: number, c = '#fff8ec') { const b = p.beat(3, 3, x); for (let i = 0; i < 4; i++) { p.dot(x + ((i + b) & 1), y - i * 2, c); p.dot(x + 3 - ((i + b) & 1), y - i * 2 - 1, c); } }
/** The letters that come out of somebody who sleeps. */
function zed(p: Hand, x: number, y: number, z: number, seed = 0) { const u = (z * 0.7 + seed) % 1, a = Math.round(x + u * 5), b = Math.round(y - u * 9), c = '#ffffff'; if (z > 0.3 && u < 0.85) { p.rect(a, b, 4, 1, c); p.dot(a + 2, b + 1, c); p.dot(a + 1, b + 2, c); p.rect(a, b + 3, 4, 1, c); } }
/** A cat that sits, 9 dots tall, and its tail. */
function cat(p: Hand, x: number, y: number, c: string, seed: number, ear = false) { p.rect(x - 2, y - 5, 5, 5, c); p.rect(x - 3, y - 2, 7, 2, c); p.rect(x - 2, y - 8, 5, 3, c); p.dot(x - 2, y - 9, c); if (!ear) p.dot(x + 2, y - 9, c); else p.dot(x + 3, y - 8, c); const s = p.beat(4, 2, seed); p.path([[x + 3, y - 1], [x + 6, y - 1], [x + 7, y - 3 - (s === 1 ? 2 : s === 2 ? 1 : 0)]], c); }
/** Which of the `n` drawings of a habit shows. Nobody in this house is quick: 2 drawings a second at most. */
export const swap = (n: number, fps: number, t: number, off = 0) => Math.floor(t * Math.min(2, fps) + off) % n;

// ---- the rooms --------------------------------------------------------------------------------------------------------
/** One pan, and all the time in the world. The wall is the colour that the window of the shot before has. */
const pan: Room['draw'] = (p, q) => {
  walls(p, LAMPS[0], '#a8683c'); const b = swap(4, 6, q.t), dx = [0, 2, 3, 1][b]!, dy = [0, -1, 0, 1][b]!;
  p.rect(2, 7, 27, 1, INK); for (const [x, r] of [[6, 3], [14, 4], [22, 2]] as const) { p.rect(x, 7, 1, 4, INK); disc(p, x, 12 + r - 1, r, INK); disc(p, x, 12 + r - 1, r - 1, '#7c5848'); p.dot(x - 1, 11 + r - 1, '#d8a878'); } p.rect(27, 8, 1, 6, INK); p.rect(26, 14, 3, 2, INK);
  pendant(p, 34, 5, '#c84c3c'); const me = person(p, 23, FEET, WHO.washer, { way: 'left', lean: 1, eyes: 'down', on: [[12 + dx * 0.7, 23 + dy], [15, 26]], late: true });
  // the sink, the pan and the foam
  p.rect(0, 28, 34, 14, INK); p.rect(0, 27, 35, 2, '#f4e4c0'); p.rect(0, 30, 33, 12, '#c88c50'); for (const x of [1, 12, 23]) { p.rect(x, 31, 10, 11, '#d89c5c'); p.rect(x + 4, 32, 3, 1, INK); } p.path([[3, 27], [3, 20], [8, 20], [8, 22]], '#8c98a0', 1); if (b < 3) p.rect(8, 23, 1, 4, '#d8f0f8');
  disc(p, 11, 22, 5, INK); disc(p, 11, 22, 4, '#5c5464'); p.dot(9, 20, '#a8a0b0'); p.line(6, 24, 1, 26, INK, 2); me.arms(); disc(p, me.hands[0][0] - 1, me.hands[0][1], 1, '#fff8ec'); for (let i = 0; i < 5; i++) { const u = (held(q.t, 6) * 0.4 + hash(i, 6)) % 1; p.dot(6 + hash(i, 3) * 10, 19 - u * 10, '#fff8ec'); }
  // the cold box with its magnets, the bottles, and a calendar
  box(p, 62, 9, 15, 32, '#e8dcc4'); p.rect(62, 19, 15, 1, INK); p.rect(64, 13, 1, 4, INK); p.rect(64, 23, 1, 6, INK); p.rect(69, 12, 3, 3, '#c84c3c'); p.rect(71, 22, 4, 5, '#fff8ec'); p.dot(73, 21, '#3c6c74'); box(p, 64, 3, 11, 6, '#b87c48'); frame(p, 50, 9, 8, 10, '#fff4d8', 1); p.rect(51, 10, 6, 2, '#c84c3c');
  p.rect(48, 31, 11, 10, INK); p.rect(49, 32, 9, 9, '#7c9c74'); p.rect(50, 27, 3, 4, '#5c8c5c'); p.rect(55, 28, 2, 3, '#a8443c');
};
/** A child reads under the table with a torch. The lamp of the room is off. */
const torch: Room['draw'] = (p, q) => {
  walls(p, '#34407c', '#2c2c58', 'dots'); const b = swap(9, 3, q.t) === 0 ? 1 : 0;
  frame(p, 7, 5, 12, 9, '#6c7cb4', 3); frame(p, 22, 8, 8, 8, '#8c6c94', 7); { p.rect(62, 4, 14, 30, '#1c2048'); p.rect(63, 5, 12, 29, '#26306a'); p.rect(65, 19, 1, 2, '#c8b078'); p.rect(62, 33, 14, 1, '#f0c060'); }
  // under the cloth it is warm
  p.rect(12, 20, 45, 21, '#a8603c'); veil(p, 12, 20, 45, 21, '#f0c060', (x, y) => 1.25 - hypot(x - 33, (y - 32) * 1.3) / 19); shine(p, 34, 36, 26, '#f0a850', 0.35, 0.4); const me = person(p, 28, 40, WHO.reads, { way: 'right', sit: 1, nod: 1, eyes: 'down', on: [[36, 36], [38, 36]], late: true });
  p.poly([[36, 36], [44, 31 + b], [45, 35 + b], [37, 40]], '#fff4d0'); p.rect(39, 35, 5, 1, '#c8a878'); me.arms(); p.rect(48, 37, 6, 3, INK); p.rect(47, 36, 2, 5, '#fff8d8'); p.poly([[47, 36], [47, 41], [40, 39], [40, 34]], '#fff0b0');
  p.rect(16, 38, 6, 3, '#c89860'); p.dot(17, 37, INK); p.dot(20, 37, INK); p.rect(17, 34, 4, 4, '#c89860'); p.dot(18, 35, INK); p.dot(20, 35, INK);
  // the table, its cloth, and what is on it
  p.rect(8, 18, 53, 3, INK); p.rect(9, 18, 51, 1, '#8c98cc'); for (let i = 0; i < 53; i++) { const d = i < 9 || i > 42 ? 12 + (i % 5 < 2 ? 1 : 0) : 2 + ((i >> 2) & 1); p.rect(8 + i, 20, 1, d, i % 6 < 3 ? '#5c6cac' : '#4c5894'); }
  p.rect(26, 12, 7, 6, '#7c8cc0'); p.path([[29, 12], [28, 7], [26, 5]], '#54789c'); p.path([[30, 12], [32, 8]], '#54789c'); disc(p, 26, 5, 1, '#d08ca8'); disc(p, 32, 7, 1, '#d08ca8'); p.rect(42, 15, 9, 3, '#7c8cc0'); disc(p, 45, 13, 1, '#a87450'); disc(p, 48, 14, 1, '#a87450');
};
/** A large tank, five fish, and one who looks at them every night. */
const tank: Room['draw'] = (p, q) => {
  walls(p, '#1c4c64', '#183448', 'boards'); const t = held(q.t, 6); if (q.z < 0) shine(p, 38, 16, 38, '#3c98a8', 0.6, 0.7);
  p.rect(10, 28, 56, 13, INK); p.rect(11, 29, 54, 12, '#5c4454'); p.rect(37, 30, 1, 11, INK); p.rect(34, 34, 2, 1, '#c8a878'); p.rect(40, 34, 2, 1, '#c8a878'); p.rect(12, 5, 52, 23, '#0c2c3c'); p.rect(13, 8, 50, 19, '#4cc0c8'); p.rect(13, 8, 50, 2, '#c8f8f0'); veil(p, 13, 16, 50, 11, '#2c88a4', (_x, y) => (y - 15) / 12); p.rect(12, 4, 52, 3, '#38546c'); p.rect(20, 6, 36, 1, '#fffbe0');
  p.rect(13, 25, 50, 2, '#d8b878'); for (let i = 0; i < 12; i++) p.dot(14 + hash(i, 6) * 48, 25, '#8c7450'); for (const [x, h, k] of [[17, 13, 1], [20, 9, 2], [55, 12, 3], [59, 15, 4], [57, 7, 5]] as const) for (let j = 0; j < h; j++) p.rect(x + Math.round(Math.sin(j * 0.6 + t * 2 + k)), 24 - j, 2, 1, j & 2 ? '#2c7c54' : '#3c9c5c');
  p.rect(38, 19, 9, 6, '#a88c94'); p.rect(38, 17, 2, 2, '#a88c94'); p.rect(42, 17, 2, 2, '#a88c94'); p.rect(45, 17, 2, 2, '#a88c94'); p.rect(41, 22, 3, 3, INK);
  for (let i = 0; i < 5; i++) { const v = 3 + hash(i, 3) * 4, u = (t * v + hash(i, 4) * 72) % 72, back = u > 36, x = Math.round(20 + (back ? 72 - u : u)), y = Math.round(12 + i * 2.4 + Math.sin(t + i)), c = ['#f08c3c', '#f8e4a8', '#e8604c', '#fff4e4', '#f0b04c'][i]!; p.rect(x - 2, y, 5, 2, c); p.dot(back ? x + 3 : x - 3, y - 1, c); p.dot(back ? x + 3 : x - 3, y + 2, c); p.dot(back ? x - 1 : x + 1, y, INK); }
  for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1; p.dot(29 + (i & 1), 24 - u * 15, '#e8fffc'); } if (q.z < 0) person(p, 71, FEET, WHO.watcher, { way: 'left', on: [[64, 22 + p.beat(2, 0.4)], null] });
};
/** Shirt after shirt. The iron goes over the board and back. */
const iron: Room['draw'] = (p, q) => {
  walls(p, '#9cc8a0', '#7c8c5c', 'stripes'); const k = [0, 2, 5, 8, 5, 2][swap(6, 6, q.t)]!;
  p.rect(3, 6, 30, 1, INK); for (const [x, c] of [[6, '#fff8ec'], [15, '#7ca0c0'], [24, '#e8b0a0']] as const) { p.dot(x + 2, 7, INK); p.rect(x - 1, 9, 8, 3, c); p.rect(x, 9, 6, 12, c); p.rect(x + 3, 10, 1, 10, mix(c, INK, 0.25)); p.rect(x, 20, 6, 1, mix(c, INK, 0.3)); }
  pendant(p, 48, 4, '#e8dcc0'); const x = 25 + k, me = person(p, 47, FEET, WHO.ironer, { way: 'left', lean: k < 5 ? 2 : 1, eyes: 'down', on: [[x + 7, 24], [39, 27]], late: true }); p.rect(14, 28, 34, 3, INK); p.rect(15, 28, 32, 2, '#c8a0d8'); p.rect(12, 28, 3, 2, INK); p.line(20, 31, 38, 41, INK, 2); p.line(38, 31, 20, 41, INK, 2); p.rect(18, 26, 22, 2, '#fff8ec'); p.rect(19, 30, 8, 5, '#fff8ec');
  p.path([[x + 9, 23], [56, 27], [66, 33]], INK); p.rect(x, 24, 9, 2, '#54607c'); p.rect(x + 2, 22, 7, 2, '#c84c3c'); me.arms(); if (p.beat(4, 1) === 0) { p.rect(x - 2, 20, 2, 2, '#fff8ec'); p.rect(x - 5, 17, 3, 2, '#fff8ec'); p.dot(x - 1, 17, '#fff8ec'); }
  p.rect(60, 30, 16, 11, INK); p.rect(61, 31, 14, 10, '#c89860'); for (let i = 0; i < 4; i++) p.rect(61, 33 + i * 2, 14, 1, '#a87848'); for (let i = 0; i < 4; i++) p.rect(62 + (i & 1), 28 - i * 2, 12 - (i & 1), 2, ['#fff8ec', '#7ca0c0', '#e8b0a0', '#fff8ec'][i]!); frame(p, 62, 7, 11, 9, '#f0dca0', 9);
};
/** Two at dinner. On their snare the glasses meet, slowly. */
const dinner: Room['draw'] = (p, q) => {
  walls(p, '#e08a3c', '#8c4838', 'boards'); const clink = Math.min(soft(ramp(q.hit, 0, 0.35)), 1 - soft(ramp(q.hit, 1.1, 1.6))), b = p.beat(4, 1, 5);
  frame(p, 5, 5, 14, 10, '#7ca0a0', 2); frame(p, 60, 4, 9, 12, '#f0dca0', 5); p.rect(71, 8, 6, 1, INK); p.rect(72, 5, 2, 3, '#5c7c4c'); p.rect(75, 4, 1, 4, '#c84c5c');
  // they lean over the table, and the glasses go up from the cloth until they touch
  p.rect(17, 22, 2, 19, INK); p.rect(17, 34, 12, 2, INK); p.rect(61, 22, 2, 19, INK); p.rect(51, 34, 12, 2, INK); const lean = 1 + clink * 2, up = 25 - clink * 4, at = { sit: 7, lean, late: true, eyes: clink === 1 ? 'happy' as const : undefined };
  pendant(p, 40, 9, '#f0dca0'); const a = person(p, 25, 41, WHO.eats, { ...at, way: 'right', nod: b === 0 ? 1 : 0, on: [[33 + clink * 4, up], [31, 27]] }), c = person(p, 55, 41, WHO.eatsToo, { ...at, way: 'left', nod: b === 2 ? 1 : 0, on: [[47 - clink * 4, up], [49, 27]] });
  p.rect(24, 28, 33, 3, INK); p.rect(24, 28, 33, 1, '#fff8ec'); for (let i = 0; i < 33; i++) p.rect(24 + i, 29, 1, 3 + ((i >> 1) & 1), i % 6 < 3 ? '#fff8ec' : '#d85c4c'); p.rect(28, 32, 2, 9, INK); p.rect(51, 32, 2, 9, INK);
  p.rect(36, 23, 9, 5, INK); p.rect(37, 24, 7, 4, '#5c6cac'); p.rect(35, 25, 11, 1, INK); steam(p, 39, 21); p.rect(27, 26, 6, 2, '#fff8ec'); p.rect(48, 26, 6, 2, '#fff8ec'); p.rect(28, 25, 4, 1, '#7c9c4c'); p.rect(49, 25, 4, 1, '#d8a43c');
  for (const [s, w] of [[1, a], [-1, c]] as const) { const [hx, hy] = w.hands[0]; p.rect(hx + (s > 0 ? 0 : -2), hy - 4, 3, 5, '#e8f0f0'); p.rect(hx + (s > 0 ? 0 : -2), hy - 2, 3, 2, '#a83c50'); w.arms(); } if (clink === 1) { p.dot(40, 14, '#fffbe0'); p.dot(37, 15, '#fffbe0'); p.dot(43, 15, '#fffbe0'); }
};
/** A painter, and the picture that is never ready. */
const paint: Room['draw'] = (p, q) => {
  walls(p, '#f0dca0', '#a87c54'); const b = swap(5, 4, q.t), dx = [0, 2, 4, 3, 1][b]!, dy = [0, -2, 0, 3, 4][b]!;
  for (const [x, y, w, h, c] of [[52, 4, 12, 9, '#7ca0c0'], [67, 7, 9, 12, '#c86c5c'], [54, 27, 15, 12, '#4c7c74'], [63, 23, 12, 16, '#d8a04c']] as const) frame(p, x, y, w, h, c, x); p.rect(56, 31, 6, 4, '#a8d0a8');
  pendant(p, 40, 3, '#5c8c8c'); p.line(17, 6, 9, 41, INK); p.line(19, 6, 27, 41, INK); p.line(18, 30, 18, 38, INK); box(p, 5, 8, 27, 21, '#fff8ec'); p.rect(7, 10, 23, 17, '#34407c'); disc(p, 22, 15, 3, '#fff0b8'); p.poly([[7, 27], [7, 21], [13, 18], [20, 23], [30, 20], [30, 27]], '#2c6c6c'); p.rect(10, 22, 3, 3, '#f0b04c'); p.rect(15, 24, 2, 2, '#f0b04c'); p.rect(7, 29, 23, 1, INK);
  const me = person(p, 42, FEET, WHO.painter, { way: 'left', on: [[32 + dx * 0.6, 21 + dy], [36, 29]], late: true }), [[bx, by], [cx, cy]] = me.hands; p.rect(cx - 5, cy - 1, 9, 3, INK); p.rect(cx - 5, cy - 2, 8, 3, '#b87c48'); p.dot(cx - 4, cy - 2, '#c84c3c'); p.dot(cx - 2, cy - 2, '#fff8ec'); p.dot(cx, cy - 1, '#3c6cac'); me.arms(); p.line(bx, by - 1, bx - 5, by - 3, INK); p.rect(bx - 7, by - 4, 2, 2, '#f0b04c');
  for (const [x, c] of [[33, '#c84c3c'], [37, '#4c78b8'], [2, '#d8a43c']] as const) { p.rect(x, 37, 4, 4, '#d8d0c0'); p.rect(x, 37, 4, 1, c); p.dot(x + 1, 39, c); } p.dot(30, 39, '#4c78b8'); p.rect(20, 40, 2, 1, '#c84c3c');
};
/** The television is on, and nobody looks at it. The cat waits for the door. Later the screen is off, and it still waits. */
const telly: Room['draw'] = (p, q) => {
  walls(p, '#443468', '#302448', 'stripes'); const f = p.beat(3, 1.5, 2), out = q.z >= 0, glowOf = out ? '#1c1834' : ['#7cb4e8', '#8cc0ec', '#74a8e0'][f]!; if (!out) shine(p, 29, 22, 34, glowOf, 0.62, 0.75);
  p.box(12, 31, 36, 9, INK, '#7c5468'); p.rect(29, 32, 1, 7, INK); p.rect(24, 35, 3, 1, '#d8b464'); p.rect(33, 35, 3, 1, '#d8b464'); p.line(27, 10, 22, 3, INK); p.line(30, 10, 36, 4, INK); box(p, 15, 10, 27, 21, '#5c4c64'); p.box(17, 12, 18, 16, INK, glowOf);
  // a cook on the screen shows a cake
  if (!out) { p.rect(18, 23, 16, 4, '#4c6c9c'); p.rect(23, 16, 5, 5, '#f8e0d0'); p.dot(24, 17, INK); p.dot(26, 17, INK); p.rect(22, 13, 7, 3, '#fff8ff'); p.rect(22, 21, 7, 3, '#fff8ff'); p.rect(30, 20 - (f & 1), 3, 3, '#e87c9c'); } p.dot(38, 14, '#f0b04c'); p.rect(37, 18, 3, 1, INK); p.rect(37, 21, 3, 1, INK); p.dot(38, 25, '#e84c4c');
  cat(p, 52, 31 + 9, '#1c1428', 3, p.beat(7, 1) === 0); p.dot(51, 33, '#f0d060'); p.dot(53, 33, '#f0d060'); // its bowl, the door with light under it, the umbrella
  p.rect(43, 38, 6, 2, '#c85c5c'); p.box(62, 4, 15, 36, INK, '#6c4c70'); p.rect(65, 8, 9, 11, '#5c4064'); p.rect(65, 22, 9, 13, '#5c4064'); p.rect(74, 21, 1, 3, '#f0d060'); p.rect(63, 39, 13, 1, '#f0b04c'); veil(p, 58, 40, 22, 2, '#f0b04c', () => 0.6); frame(p, 47, 5, 11, 8, '#8c7cb0', 6); p.rect(3, 6, 8, 34, '#543c64'); books(p, 4, 15, 6, 5, 5); books(p, 4, 24, 6, 6, 5); p.rect(3, 15, 8, 1, INK); p.rect(3, 24, 8, 1, INK); p.rect(4, 29, 5, 5, '#a86c5c');
};
/** The sewing machine takes stitch after stitch. */
const sew: Room['draw'] = (p, q) => {
  walls(p, '#d88c94', '#8c5054', 'dots'); const up = swap(2, 2, q.t) * 2;
  p.rect(3, 7, 24, 1, INK); p.rect(3, 14, 24, 1, INK); for (let i = 0; i < 6; i++) { const c = ['#c84c3c', '#f0b04c', '#4c8c74', '#5c6cac', '#fff8ec', '#a85c94'][i]!; p.rect(4 + i * 4, 3, 2, 4, c); p.rect(5 + i * 4, 10, 2, 4, ['#5c6cac', '#fff8ec', '#c84c3c', '#a85c94', '#f0b04c', '#4c8c74'][i]!); }
  // the dress that it will be
  p.rect(69, 34, 1, 7, INK); p.rect(65, 40, 9, 1, INK); p.rect(68, 9, 3, 3, '#a87848'); p.rect(65, 12, 9, 8, '#4c9c94'); p.rect(66, 19, 7, 2, '#f0dca0'); for (let j = 0; j < 14; j++) p.rect(65 - (j >> 1), 21 + j, 9 + (j >> 1) * 2, 1, j % 5 === 4 ? '#f0dca0' : '#4c9c94'); p.line(65, 13, 63, 18, '#4c9c94', 2);
  // one hand turns the wheel, the other one leads the cloth
  const a = Math.floor(q.t * 2) * 0.8, wx = 37 + Math.cos(a) * 2, wy = 18 + Math.sin(a) * 2; pendant(p, 36, 3, '#a83c50'); p.rect(44, 35, 13, 2, INK); const me = person(p, 48, 41, WHO.sewer, { way: 'left', sit: 6, lean: 2, eyes: 'down', on: [[37, 26 - (up >> 1)], [wx + 2, wy]], late: true }); p.rect(6, 28, 42, 3, INK); p.rect(6, 28, 42, 1, '#d8a878'); p.rect(9, 31, 2, 10, INK); p.rect(43, 31, 2, 10, INK); p.rect(52, 37, 2, 4, INK);
  p.rect(16, 25, 22, 3, INK); p.rect(17, 17, 5, 9, INK); p.box(17, 16, 19, 5, INK, '#3c4c5c'); p.rect(22, 18, 9, 1, '#f0c860'); p.rect(18, 21 - up, 2, 5, '#d8e0e8'); disc(p, 37, 18, 3, INK); p.dot(wx, wy, '#f0c860');
  p.poly([[8, 27], [30, 25], [30, 28], [8, 28]], '#4c9c94'); for (let i = 0; i < 8; i++) p.rect(7 + i, 28, 1, 8 + ((i + (up >> 1)) & 1) * 2, i & 2 ? '#4c9c94' : '#3c847c'); me.arms();
};
/** A child looks at the stars and notes each one. */
const scope: Room['draw'] = (p, q) => {
  walls(p, '#2c5090', '#28386c'); const look = q.hit > 2.2; shine(p, 63, 24, 26, '#e8a45c', 0.6);
  p.rect(38, 3, 25, 17, '#14204c'); p.rect(37, 2, 27, 1, '#d8c890'); for (let i = 0; i < 14; i++) p.dot(40 + hash(i, 4) * 21, 5 + hash(i, 5) * 13, i % 3 ? '#a8c0f0' : '#fff4c0'); p.path([[43, 8], [48, 6], [53, 10], [58, 8], [59, 14]], '#5c78b8'); disc(p, 71, 8, 4, '#e8c888'); p.line(65, 9, 77, 7, '#c88c6c');
  // the table, the red lamp, the globe
  p.rect(54, 28, 24, 2, INK); p.rect(56, 30, 1, 11, INK); p.rect(75, 30, 1, 11, INK); p.rect(62, 26, 3, 2, INK); p.path([[63, 26], [66, 20], [61, 18]], INK); p.poly([[57, 17], [63, 16], [63, 20], [57, 21]], '#e8604c'); p.rect(57, 21, 6, 1, '#fff0b8'); disc(p, 72, 23, 4, '#4c9cb8'); p.rect(70, 21, 3, 2, '#7cb06c'); p.rect(72, 24, 2, 2, '#7cb06c'); p.rect(71, 27, 4, 1, INK); books(p, 58, 41, 14, 4, 7);
  p.rect(26, 37, 14, 4, INK); p.rect(27, 37, 12, 1, '#c84c5c'); p.rect(26, 39, 14, 1, '#e8dcc0'); const me = person(p, 33, 36, WHO.stargazer, look ? { way: 'left', lean: 1, eyes: 'shut', on: [[25, 27], null], late: true } : { way: 'right', nod: 1, eyes: 'down', on: [[40 + p.beat(2, 2), 25], [39, 27]], late: true });
  p.line(14, 26, 8, 41, INK); p.line(14, 26, 20, 41, INK); p.line(14, 26, 14, 40, INK); p.line(5, 13, 24, 26, INK, 6); p.line(5, 13, 23, 25, '#e8e4dc', 4); p.line(4, 12, 7, 14, '#c84c3c', 4); p.line(17, 21, 19, 22, '#5c78b8', 4); p.line(23, 25, 26, 25, INK, 3);
  if (!look) { p.poly([[37, 24], [45, 22], [46, 27], [38, 29]], '#fff8ec'); p.line(me.hands[0][0], me.hands[0][1] - 3, me.hands[0][0] + 1, me.hands[0][1], INK); } me.arms(); if (p.beat(5, 3, 2) === 0) p.dot(3, 5, '#fff4c0');
};
/** Somebody moved in today. Everything is still in a box. Later they sleep between the boxes. */
const boxes: Room['draw'] = (p, q) => {
  walls(p, '#ecd49c', '#b08858'); const c = '#c08c50', k = q.z < -0.6 ? swap(4, 2.4, q.t) : 0; if (q.z < 0) shine(p, 38, 9, 17, '#fffbe0', 0.9); p.rect(38, 0, 1, 6, INK); disc(p, 38, 8, 2, '#fffbe0');
  const carton = (x: number, y: number, w: number, h: number, s: number) => { box(p, x, y, w, h, s & 1 ? c : '#cc9c60'); p.rect(x + (w >> 1) - 1, y + 1, 2, h - 2, '#e8c890'); if (s === 2) { p.rect(x + 3, y + 5, 3, 3, '#a8443c'); p.rect(x + 2, y + 4, 1, 1, '#a8443c'); } if (s === 3) p.rect(x + 2, y + h - 4, 4, 1, INK); };
  frame(p, 23, 10, 9, 7, '#fff8ec', 8); p.dot(46, 11, INK); p.rect(45, 14, 10, 7, mix('#ecd49c', '#fff8ec', 0.4)); carton(2, 25, 19, 16, 2); carton(4, 13, 14, 12, 3); carton(6, 5, 10, 8, 1); carton(59, 27, 19, 14, 1); carton(62, 16, 13, 11, 2); p.path([[69, 16], [68, 11], [65, 9]], '#5c7c4c'); p.path([[69, 16], [71, 10]], '#5c7c4c'); p.path([[69, 16], [73, 13]], '#5c7c4c'); p.rect(67, 13, 5, 3, '#a85c48');
  if (q.z >= 0) { inBed(p, 22, 40, 35, WHO.mover); zed(p, 34, 24, q.z); return; }
  const lift = [0, 1, 1, 0][k]!, x = 34 + [0, 0, 5, 5][k]!, by = lift ? 21 : 29, tired = q.z > -0.6, me = person(p, x, FEET, WHO.mover, { way: 'right', lean: lift ? 0 : 3, nod: lift ? 0 : 2, on: [[x + 7, by + (lift ? 7 : 3)], [x + 9, by + (lift ? 7 : 1)]], late: true, eyes: tired ? 'shut' : undefined, mouth: tired ? 'o' : undefined }); carton(x + 6, by, 13, 11, 3); me.arms();
};
/** The mobile over the cot turns slowly, to a soft song. Later both sleep. */
const cot: Room['draw'] = (p, q) => {
  walls(p, '#c8a0d8', '#8c6c94', 'stripes'); const out = q.z >= 0; for (let i = 0; i < 5; i++) { const x = 5 + i * 15, y = 4 + (i & 1) * 5; p.rect(x, y, 3, 1, '#f0e0f4'); p.rect(x + 1, y - 1, 1, 3, '#f0e0f4'); }
  standing(p, 5, 40, 24, '#f0b04c', q.z); p.rect(11, 29, 12, 12, INK); p.rect(12, 30, 10, 11, '#e8dcc0'); p.rect(12, 35, 10, 1, INK); p.rect(16, 32, 2, 1, INK); p.rect(16, 37, 2, 1, INK); p.rect(14, 25, 4, 4, '#c89860'); p.dot(14, 24, '#c89860'); p.dot(17, 24, '#c89860'); p.dot(15, 26, INK); p.dot(17, 26, INK);
  // the cot: the far bars, the child, the near bars
  const rock = out ? 0 : p.beat(2, 1.4); p.rect(44, 20, 32, 2, '#fff4e4'); for (let i = 0; i < 10; i++) p.rect(45 + i * 3, 22, 1, 13, '#b090bc'); p.rect(46, 30, 28, 5, '#fff8ff'); disc(p, 51, 29, 3, '#ecc4a4'); p.dot(50, 26, '#6c4030'); p.rect(55, 28, 17, 4, '#f0c878'); p.dot(50, 29, INK); p.dot(52, 29, INK);
  if (!out) { const w = p.beat(2, 3, 5); p.line(55, 28, 56 + w, 24, '#ecc4a4', 2); p.line(58, 28, 60 - w, 25, '#ecc4a4', 2); } for (let i = 0; i < 8; i++) p.rect(45 + i * 4, 22 + 5, 1, 9, '#fff4e4'); p.rect(43, 26, 34, 2, '#fff4e4'); p.rect(43, 35, 34, 2, '#e4d0e0'); p.rect(43 + rock, 20, 2, 20, '#fff4e4'); p.rect(75 + rock, 20, 2, 20, '#fff4e4'); p.rect(42 + rock, 40, 36, 1, INK);
  { const a = out ? 0.6 : Math.floor(q.t / (BAR / 4)) * 0.25; p.path([[74, 20], [74, 4], [60, 4]], INK); p.rect(50, 7, 21, 1, INK); p.rect(60, 4, 1, 3, INK); for (let i = 0; i < 4; i++) { const u = Math.cos(a + (i * TAU) / 4), x = Math.round(60 + u * 9), y = 11 + (i & 1) * 2; p.rect(x, 8, 1, y - 8, INK); const c = ['#f0b04c', '#e8604c', '#fff4c0', '#4c9cb8'][i]!; if (i & 1) { p.rect(x - 1, y, 3, 3, c); } else { p.rect(x - 1, y + 1, 4, 2, c); p.dot(x, y, c); } } }
  if (out) { person(p, 32, 41, WHO.sings, { way: 'right', sit: 1, lean: 2, nod: 2 + p.beat(2, 0.9), eyes: 'shut', on: [[42, 35], null] }); zed(p, 40, 17, q.z); } else { const sings = q.z < -0.6; person(p, 35, FEET, WHO.sings, { way: 'right', lean: 1, nod: sings ? p.beat(2, 1.4) : 0, on: [[44 + rock, 25], null], eyes: sings ? undefined : 'shut', mouth: sings && p.beat(3, 1.4) === 2 ? undefined : 'o' }); if (q.z < -0.6 && p.beat(3, 1.4) !== 2) { const u = p.beat(3, 3); p.rect(43, 12 - u, 1, 4, '#5c3c6c'); p.rect(41, 15 - u, 2, 2, '#5c3c6c'); } }
};
/** The keys go all night, and nobody else hears them. Then a head is on the keys. */
const keys: Room['draw'] = (p, q) => {
  walls(p, '#4ca0a0', '#34585c'); const out = q.z >= 0, s = swap(2, 2, q.t);
  frame(p, 4, 3, 12, 15, '#f0b04c', 4); disc(p, 10, 9, 3, '#c84c5c'); frame(p, 19, 5, 10, 8, '#fff8ec', 5); p.line(21, 11, 24, 7, '#c84c5c'); p.line(24, 7, 27, 11, '#3c6c74'); pendant(p, 44, 2, '#f0dca0', q.z); p.rect(70, 8, 1, 33, INK); p.rect(66, 40, 9, 1, INK); disc(p, 70, 26, 6, INK); disc(p, 70, 26, 5, '#c87c3c'); disc(p, 70, 19, 5, INK); disc(p, 70, 19, 4, '#c87c3c'); disc(p, 70, 24, 2, INK); p.rect(69, 5, 3, 11, INK); p.rect(68, 3, 5, 3, '#7c4c34');
  // the speaker and its lights
  box(p, 1, 22, 13, 19, '#3c3450'); disc(p, 7, 34, 4, INK); disc(p, 7, 34, 1, '#8c84a8'); disc(p, 7, 26, 2, INK); p.rect(4, 16, 9, 6, INK); for (let i = 0; i < 4; i++) p.dot(5 + i * 2, 18, (i + Math.floor(q.t * 2)) % 4 && !out ? '#a8f0a0' : '#34585c');
  // (first a stretch, then sleep)
  const wide = q.z > -0.6, me = out ? null : person(p, 49, FEET, WHO.plays, wide ? { way: 'left', hands: [[-4, 27], [3, 28]], eyes: 'shut', mouth: 'o' } : { way: 'left', lean: 1, nod: s, on: [[42 - s * 2, 27 + s], [39 + s * 2, 28 - s]], mouth: s ? 'o' : undefined, late: true }); p.rect(18, 28, 30, 5, INK); p.rect(19, 29, 28, 1, '#c84c5c'); p.rect(19, 30, 28, 2, '#fff8ec'); for (let i = 0; i < 9; i++) p.rect(20 + i * 3, 30, 1, 1, INK); p.line(22, 33, 42, 41, INK, 2); p.line(42, 33, 22, 41, INK, 2); p.path([[18, 31], [15, 35], [14, 30]], INK);
  if (!me) { napping(p, 40, 28, WHO.plays, 41); zed(p, 50, 16, q.z); } else if (!wide) me.arms();
};
/** A wall of books. A page turns, and later the book is on the face of its reader. */
const reader: Room['draw'] = (p, q) => {
  walls(p, '#d8943c', '#7c4430'); const out = q.z >= 0; p.rect(0, 0, 50, 34, '#6c3c2c'); for (let j = 0; j < 4; j++) { books(p, 2, 8 + j * 8, 22, j + 2, 7); books(p, 26, 8 + j * 8, 22, j + 9, 7); p.rect(0, 8 + j * 8, 50, 1, '#a86840'); } p.rect(24, 0, 2, 34, '#a86840'); p.rect(49, 0, 2, 35, '#a86840'); p.line(12, 1, 6, 41, '#e8bc74', 2); p.line(20, 1, 14, 41, '#e8bc74', 2); for (let j = 0; j < 6; j++) p.rect(8 + (5 - j), 5 + j * 6, 8, 1, '#e8bc74'); standing(p, 73, 40, 30, '#fff0c0', q.z);
  frame(p, 55, 4, 11, 9, '#a8c0a0', 3); // the chair with the reader
  const b = p.beat(2, 0.9); p.box(37, 19, 27, 22, INK, '#a83c44'); p.rect(40, 22, 21, 12, '#c04c50'); p.rect(41, 34, 19, 4, '#c04c50'); const y = q.z > -0.6 ? 26 : 28; person(p, 50, 41, WHO.reader, { sit: 6, nod: q.z < -0.6 ? 1 : 0, eyes: out ? 'shut' : 'down', on: out ? [[44, 34], [56, 34]] : [[42, y + 4], [58, y + 4]] }); p.box(36, 27, 6, 13, INK, '#c04c50'); p.box(59, 27, 6, 13, INK, '#c04c50');
  if (out) { p.poly([[43, 20 + b], [50, 17 + b], [57, 20 + b], [57, 26 + b], [50, 23 + b], [43, 26 + b]], '#3c6c74'); p.line(43, 26 + b, 50, 23 + b, '#fff8ec'); p.line(57, 26 + b, 50, 23 + b, '#fff8ec'); zed(p, 60, 15, q.z); return; }
  const turn = q.t % 1.6 < 0.4 ? 1 + Math.floor((q.t % 1.6) / 0.2) : 0, SKIN = WHO.reader.colors.skin; p.poly([[41, y], [50, y + 2], [50, y + 8], [41, y + 6]], '#3c6c74'); p.poly([[59, y], [50, y + 2], [50, y + 8], [59, y + 6]], '#3c6c74'); p.rect(42, y - 1, 17, 1, '#fff8ec'); if (turn) p.line(50, y + 1, turn === 1 ? 55 : 46, y - 4, '#fff8ec', 2); p.rect(40, y + 3, 2, 3, SKIN); p.rect(59, y + 3, 2, 3, SKIN); p.rect(66, 32, 8, 1, INK); p.rect(69, 33, 1, 8, INK); p.rect(67, 29, 4, 3, '#fff8ec'); steam(p, 67, 27);
};
/** The curtains are closed. The light behind them draws somebody with a broom for a partner, and a cat. */
const CLOTH = '#e88c54', sweeps = (cloth: string) => shadowOf(WHO.sweeper, mix(cloth, '#5c2c44', 0.78)), SWEEPS = sweeps(CLOTH);
const drawn: Room['draw'] = (p, q) => {
  const out = q.z >= 0, c = paper?.wall ?? CLOTH, who = paper ? sweeps(c) : SWEEPS, dark = who.colors.coat; p.rect(0, 0, RW, RH, c); if (!out) shine(p, 43, 10, 34, '#ffdc90', 0.95, 0.8);
  const k = q.z > -0.7 ? 0 : swap(4, 165 / 60, q.t), x = 30 + [0, 4, 8, 4][k]!;
  // the folds: darker on one side, and a gap where they meet
  for (let i = 0; i < RW; i += 5) { const w = p.beat(2, 0.8, i), f = mix(c, '#8c3c4c', 0.45); haze(p, i, 0, 2, RH, f, () => 0.5); p.rect(i, 0, 1, RH, f); p.rect(i + 3, 0, 1, 3, INK); p.rect(i, 40 - w, 4, 1, f); } p.rect(0, 0, RW, 1, INK); p.rect(0, 1, RW, 1, '#d8b464');  for (let i = 0; i < 16; i++) { const a = 2 + (i * 5) % RW, b = 6 + ((i * 11) % 32); p.dot(a, b, '#ffd4a0'); p.dot(a + 1, b + 1, '#ffd4a0'); }
  // the shadows on the cloth, with the folds in them
  if (!out) { const pulls = q.z > -0.7; person(p, x, FEET - (k & 1), who, pulls ? { way: 'right', on: [[x + 9, 14], null] } : { way: 'right', step: [1, 0, -1, 0][k]!, lean: k & 1, on: [[x + 10, 19 + (k & 1)], [x + 10, 25]] }); if (pulls) p.rect(x + 9, 0, 1, 14, dark); else { p.line(x + 11 + (k & 1), 8, x + 12 - (k & 1), 34, dark); p.rect(x + 9 - (k & 1), 34, 7, 5, dark); } p.rect(58, 32, 17, 2, dark); p.rect(65, 34, 2, 8, dark); cat(p, 65, 32, dark, 7, p.beat(7, 1, 3) === 0); p.each(0, 2, 50, 38, (v, a) => (v === abgr(dark) && a % 5 === 0 ? abgr(mix(dark, c, 0.22)) : v)); }
  p.rect(50, 2, 1, 40, mix(c, '#8c3c4c', 0.7)); p.rect(51, 2, 1, 40, '#ffe8a8');
};
/** More plants than room, and water for each. Later somebody sleeps under the leaves. */
const plants: Room['draw'] = (p, q) => {
  walls(p, '#a8cc88', '#7c8454', 'tiles'); const out = q.z >= 0, g = ['#2c6c4c', '#3c8450', '#5c9c4c'] as const; pendant(p, 30, 2, '#fff8ec', q.z);
  const leaf = (x: number, y: number, n: number, r: number, s: number, low = 0) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.08 + (0.84 * i) / Math.max(1, n - 1)), w = p.beat(2, 1.5, i + s), ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r + w + low; p.path([[x, y], [x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.8], [ex, ey]], g[(i + s) % 3]!); p.rect(ex - 1, ey - 1, 3, 2, g[(i + s) % 3]!); } };
  const pot = (x: number, y: number, w: number, c: string) => { p.rect(x - w, y - 5, w * 2 + 1, 2, c); p.rect(x - w + 1, y - 3, w * 2 - 1, 3, mix(c, INK, 0.2)); };
  p.rect(0, 15, 22, 1, INK); p.rect(46, 13, 32, 1, INK); for (const [x, y, s, c] of [[5, 15, 1, '#c86c4c'], [15, 15, 2, '#5c7cac'], [51, 13, 3, '#fff0d0'], [61, 13, 4, '#c86c4c'], [72, 13, 5, '#5c7cac']] as const) { pot(x, y, 3, c); leaf(x, y - 5, 5, 6, s); } for (const x of [48, 58, 75]) for (let j = 0; j < 9 + (x % 5); j++) p.rect(x + ((j >> 1) & 1), 14 + j, 1 + (j & 1), 1, g[j % 3]!);
  pot(8, 41, 6, '#c86c4c'); leaf(8, 36, 7, 14, 6); pot(67, 41, 7, '#8c5c84'); leaf(67, 36, 9, 15, 8, out ? 2 : 0); disc(p, 60, 24, 2, '#f0a0b4'); disc(p, 72, 22, 2, '#f0a0b4'); pot(54, 41, 3, '#fff0d0'); p.rect(53, 28, 3, 8, '#3c8450'); p.dot(52, 30, '#fff8ec'); p.dot(56, 33, '#fff8ec'); p.rect(53, 26, 3, 2, '#e8604c');
  if (out) { inBed(p, 17, 40, 33, WHO.gardener); zed(p, 29, 24, q.z, 0.4); return; }
  const b = p.beat(2, 3), pour = q.z < -0.6 && p.beat(6, 1.4) > 0; person(p, 33, FEET, WHO.gardener, { way: 'right', nod: b & (pour ? 1 : 0), on: [[41, 21], null] }); p.box(41, 20, 8, 7, INK, '#4c9cb8'); p.path([[49, 25], [53, 20]], '#4c9cb8', 2); p.path([[41, 22], [39, 20], [44, 18]], '#4c9cb8'); if (pour) for (let i = 0; i < 6; i++) p.rect(54 + (i >> 1) + ((i + b) & 1), 20 + ((i * 3 + b * 2) % 11), 1, 2, '#d8f4ff');
};
/** A record and a slow dance. When it ends, they sleep where they sit. */
const dance: Room['draw'] = (p, q) => {
  walls(p, '#c86c5c', '#7c3c44', 'stripes'); const a = WHO.leads, c = WHO.follows, out = q.z >= 0, k = swap(4, 165 / 120, q.t);
  frame(p, 24, 4, 12, 9, '#5c7c94', 2); frame(p, 60, 5, 8, 7, '#f0dca0', 5); standing(p, 73, 40, 28, '#f0b04c', q.z); p.rect(2, 26, 19, 15, INK); p.rect(3, 27, 17, 14, '#8c5038'); books(p, 4, 40, 15, 12, 8); p.rect(3, 30, 17, 1, INK); box(p, 4, 21, 15, 5, '#5c3c4c'); p.rect(5, 20, 10, 1, INK); if (!out) p.rect(6 + (Math.floor(q.t * 3) % 8), 20, 2, 1, '#e8a0a0'); p.line(17, 19, 13, 19, '#e8e4dc'); p.poly([[14, 17], [21, 4], [24, 12]], '#e8b454'); p.poly([[15, 16], [21, 7], [22, 11]], '#a86c34'); p.line(17, 20, 15, 16, INK);
  if (out) { p.box(27, 27, 42, 14, INK, '#4c8c8c'); p.rect(30, 24, 36, 6, '#4c8c8c'); const b = p.beat(2, 0.9); person(p, 40, 42, a, { way: 'right', sit: 7, lean: 2, nod: 1 + b, eyes: 'shut' }); person(p, 55, 42, c, { way: 'left', sit: 7, lean: 2, nod: 2 + b, eyes: 'shut' }); p.rect(29, 34, 38, 6, '#5ca09c'); zed(p, 46, 13, q.z); return; }
  // four drawings: they turn round each other
  const x = 48 + [0, 1, 0, -1][k]!, y = FEET - (k & 1); const order = k < 2 ? [a, c] : [c, a], lx = k & 1 ? 6 : 7, s = [1, 0, -1, 0][k]!; person(p, x + lx, y, order[1]!, { way: 'left', step: s, eyes: 'shut', on: [[x - lx + 2, y - 15], [x - 2, y - 11]] }); person(p, x - lx, y, order[0]!, { way: 'right', step: -s, eyes: 'shut', on: [[x + lx - 3, y - 11 - (k & 1)], [x + 1, y - 17]] }); if (p.beat(3, 1.4) > 0) { const u = p.beat(4, 3); p.rect(27 + u, 14 - u, 1, 4, INK); p.rect(25 + u, 17 - u, 2, 2, INK); }
};
/** The warm table, the oranges, and a cat that has the best place. */
const warm: Room['draw'] = (p, q) => {
  walls(p, '#e4b878', '#a89458', 'boards'); const out = q.z >= 0, b = p.beat(2, 2.5); pendant(p, 40, 4, '#fff8ec', q.z); p.rect(4, 4, 15, 28, '#8c5c3c'); p.rect(5, 5, 13, 12, '#fff0d0'); p.rect(11, 5, 1, 12, '#8c5c3c'); p.rect(5, 11, 13, 1, '#8c5c3c'); p.rect(5, 19, 13, 5, '#b07c50'); p.rect(5, 26, 13, 5, '#b07c50'); p.rect(10, 21, 3, 1, INK); p.rect(10, 28, 3, 1, INK); disc(p, 28, 10, 4, INK); disc(p, 28, 10, 3, '#fff8ec'); p.rect(28, 8, 1, 3, INK); p.dot(29, 10, INK); p.rect(24 + Math.round(Math.sin(Math.floor(q.t / (BAR / 2)) * Math.PI + 0.5) * 2) + 4, 16, 1, 5, INK); p.rect(26 + (Math.floor(q.t / (BAR / 2)) & 1) * 3, 20, 3, 2, '#d8a43c'); frame(p, 62, 5, 13, 11, '#c84c3c', 6);
  const tired = q.z > -0.6, me = out ? null : person(p, 38, 36, WHO.knitter, { sit: 1, on: [[34, 25 + b], [43, 26 - b]], eyes: tired ? 'shut' : 'down', mouth: tired ? 'o' : 'smile', late: true }); if (out) napping(p, 38, 28, WHO.knitter);
  // the quilt over the table, its top, and the things on it
  p.poly([[17, 30], [60, 30], [68, 41], [9, 41]], INK); p.poly([[18, 30], [59, 30], [66, 41], [11, 41]], '#b8483c'); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) p.rect(16 + i * 6 + (j & 1) * 3, 32 + j * 3, 3, 2, (i + j) & 1 ? '#e8b454' : '#f0dcc0'); p.rect(15, 27, 47, 3, INK); p.rect(16, 27, 45, 1, '#d8a070');
  p.rect(20, 24, 9, 3, '#8c5c3c'); for (const [x, y] of [[21, 23], [24, 23], [27, 23], [23, 21], [26, 21]] as const) p.rect(x - 1, y - 1, 3, 2, '#f08c2c'); if (me) { p.rect(35, 24, 8, 5, '#4c9c94'); p.rect(36, 25, 6, 1, '#8cc8b8'); me.arms(); p.line(34, 24 + b, 41, 22, '#e8e4dc'); p.line(43, 25 - b, 36, 22, '#e8e4dc'); p.path([[42, 26], [48, 26], [51, 25]], '#4c9c94'); disc(p, 53, 24, 2, '#4c9c94'); } else zed(p, 45, 17, q.z, 0.2);
  p.rect(66, 35 + p.beat(2, 0.9, 6), 10, 5, '#f4e8d8'); p.rect(64, 36, 13, 4, '#f4e8d8'); disc(p, 65, 36, 2, '#e8a45c'); p.dot(63, 33, '#e8a45c'); p.dot(67, 33, '#e8a45c'); p.path([[76, 39], [71, 41], [66, 40]], '#e8a45c');
};
/** A railway goes round the table. At night the train sleeps in the tunnel. */
const train: Room['draw'] = (p, q) => {
  walls(p, '#5c88c0', '#48547c', 'dots'); const out = q.z >= 0, tired = q.z > -0.6; frame(p, 4, 4, 17, 11, '#a8d0c0', 3); p.rect(6, 10, 13, 2, INK); p.rect(8, 8, 5, 3, '#c84c3c'); p.rect(56, 11, 21, 1, INK); for (const [x, c] of [[57, '#c84c3c'], [64, '#4c8c5c'], [71, '#f0b04c']] as const) { p.rect(x, 7, 5, 3, c); p.rect(x + 3, 5, 2, 2, c); p.dot(x, 10, INK); p.dot(x + 4, 10, INK); } pendant(p, 40, 3, '#f0b04c', q.z);
  const me = out ? null : person(p, 51, 39, WHO.driver, { on: [[45, 27 - (p.beat(6, 1.5) === 0 ? 2 : 0)], [57, 26]], eyes: tired ? 'shut' : undefined, mouth: tired ? 'o' : 'smile', late: true }); if (out) napping(p, 51, 27, WHO.driver);
  // the hills, the village and the track
  p.rect(3, 26, 72, 3, INK); p.rect(3, 26, 72, 1, '#7cb06c'); p.rect(3, 29, 72, 5, '#8c5c44'); p.rect(3, 33, 72, 1, INK); p.rect(7, 34, 2, 7, INK); p.rect(69, 34, 2, 7, INK); p.poly([[6, 26], [10, 18], [16, 15], [22, 19], [26, 26]], '#4c8c5c'); p.poly([[10, 19], [16, 15], [19, 17], [14, 20]], '#7cb06c'); p.rect(20, 20, 5, 6, INK);
  for (const [x, c] of [[29, '#e8dcc0'], [37, '#e8b0a0'], [63, '#f0dca0']] as const) { p.rect(x, 22, 6, 4, c); p.rect(x - 1, 20, 8, 2, '#a8443c'); p.rect(x + 1, 19, 4, 1, '#a8443c'); p.rect(x + 2, 23, 2, 2, out ? INK : '#fffbe0'); } p.rect(71, 20, 1, 6, INK); p.rect(70, 19, 3, 3, Math.floor(q.t / (BAR * 2)) & 1 ? '#e84c3c' : '#5ce07c');
  // behind the hill, over the table, and back in front of it
  const u = out ? 0.02 : (held(q.t, 8) * 0.16) % 1, front = u < 0.55, L = 66; for (let i = 0; i < 4; i++) { const x = front ? 6 + (u / 0.55) * (L + 14) - i * 6 : 72 - ((u - 0.55) / 0.45) * (L + 12) + i * 6; if (x < 4 || x > 71) continue; const y = front ? 28 : 24, c = i ? (i & 1 ? '#f0b04c' : '#4c8c8c') : '#2c2438'; if (!front && x < 25) continue; p.rect(x - 2, y - 3, 5, 3, c); p.dot(x - 1, y - 2, '#fffbe0'); p.dot(x + 1, y - 2, i ? '#fffbe0' : c); if (!i) { p.rect(x + (front ? 1 : -1), y - 5, 1, 2, c); p.dot(x + (front ? 0 : 1), y - 7 - p.beat(2, 5), '#f4f0ff'); p.dot(x + (front ? -2 : 3), y - 8, '#f4f0ff'); } }
  if (me) { me.arms(); p.rect(56, 25, 6, 3, '#2c3454'); p.dot(58, 25, '#e84c3c'); } else zed(p, 57, 17, q.z, 0.6);
};
/** Late noodles under the clock. The kettle never rests. */
const noodles: Room['draw'] = (p, q) => {
  walls(p, '#dcc864', '#8c7444', 'tiles'); const out = q.z >= 0, k = swap(6, 3, q.t), up = k > 0 && k < 4 && q.z < -0.6, h = up ? 21 : 25; p.rect(0, 11, 20, 1, INK); for (const [x, c] of [[1, '#c84c3c'], [6, '#fff8ec'], [11, '#4c8c74'], [15, '#d88c3c']] as const) { p.rect(x, 6, 4, 5, c); p.rect(x, 5, 4, 1, INK); p.rect(x + 1, 8, 2, 1, INK); }
  disc(p, 30, 8, 5, INK); disc(p, 30, 8, 4, '#fff8ec'); p.line(30, 8, 30, 5, INK); p.line(30, 8, 32, 9, INK); p.dot(30, 8, '#c84c3c'); pendant(p, 48, 3, '#4c8c74', q.z); // the hob with the kettle
  p.box(1, 27, 21, 14, INK, '#c8ccd0'); p.box(4, 32, 15, 6, INK, '#e8a45c'); p.dot(6, 30, INK); p.dot(10, 30, INK); p.dot(14, 30, '#c84c3c'); p.rect(4, 26, 9, 1, '#4c78b8'); p.box(4, 20, 9, 6, INK, '#c84c3c'); p.path([[13, 23], [16, 20]], INK, 2); p.path([[5, 20], [6, 17], [11, 17], [12, 20]], INK); if (!out) steam(p, 16, 18); p.rect(15, 16 + 8, 6, 3, '#8c98a0');
  frame(p, 62, 8, 12, 14, '#f0a08c', 3); p.rect(64, 10, 8, 1, '#c84c3c'); p.rect(64, 13, 5, 1, INK); const me = out ? null : person(p, 46, 41, WHO.noodler, { sit: 8, on: [[41, 28], [54, h]], eyes: q.z > -0.6 ? 'shut' : up ? 'down' : 'happy', mouth: up || q.z > -0.6 ? 'o' : undefined, late: true }); if (out) { napping(p, 46, 30, WHO.noodler, 41); zed(p, 54, 21, q.z, 0.3); } p.rect(28, 30, 40, 3, INK); p.rect(28, 30, 40, 1, '#c89860'); p.rect(31, 33, 2, 8, INK); p.rect(63, 33, 2, 8, INK);
  const bx = out ? 60 : 46; p.rect(bx - 5, 25, 11, 2, INK); p.rect(bx - 4, 25, 9, 1, '#fff0b0'); p.rect(bx - 4, 27, 9, 2, '#c84c3c'); p.rect(bx - 2, 29, 5, 1, '#c84c3c'); if (!me) { p.rect(bx - 5, 24, 11, 1, '#e8e4dc'); return; } steam(p, 60, 22); if (up) for (let i = 0; i < 2; i++) p.rect(45 + i, h - (k > 2 ? 2 : 0), 1, 25 - h + (k > 2 ? 0 : 1), '#fff0b0'); p.line(47, h, 56, h - 3, INK); p.line(47, h + 1, 56, h - 1, INK); me.arms();
  p.rect(34, 24, 3, 6, '#4c8c74'); p.rect(35, 22, 1, 2, INK); p.rect(59, 26, 4, 4, '#e8f0f0');
};
/** A hoop and ten minutes. After the ten minutes somebody lies there. */
const hoop: Room['draw'] = (p, q) => {
  walls(p, '#e8a0b0', '#a86474', 'dots'); const out = q.z >= 0, k = swap(4, (165 / 60) * 1, q.t), s = [-2, 0, 2, 0][k]!; frame(p, 5, 4, 13, 14, '#7cc0c0', 3); disc(p, 11, 10, 3, '#fff0b8'); frame(p, 21, 7, 8, 7, '#c8a0d8', 6); pendant(p, 58, 2, '#fff8ec', q.z);
  p.box(58, 24, 20, 17, INK, '#fff4e4'); p.rect(59, 30, 18, 1, INK); p.rect(59, 35, 18, 1, INK); for (const y of [27, 32, 37]) p.rect(66, y, 4, 1, '#c84c6c'); p.box(60, 12, 11, 12, INK, '#c8e4f0'); p.line(62, 21, 67, 14, '#fff8ff'); p.rect(73, 19, 4, 5, '#f0b04c'); p.path([[75, 19], [74, 14], [76, 12]], '#4c8c5c'); p.box(4, 31, 11, 10, INK, '#8c6cb0'); disc(p, 9, 29, 3, '#fff4e4'); p.dot(6, 26, '#fff4e4'); p.dot(7, 25, '#fff4e4'); p.dot(12, 26, '#fff4e4'); p.dot(11, 25, '#fff4e4'); p.dot(8, 29, INK); p.dot(10, 29, INK);
  if (out) { for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; p.dot(50 + Math.cos(a) * 6, 27 + Math.sin(a) * 13, i % 8 < 4 ? '#f0e04c' : '#e84c6c'); } inBed(p, 16, 40, 37, WHO.hooper); zed(p, 28, 24, q.z, 0.1); return; }
  const tired = q.z > -0.6, hy = tired ? 38 : 28 + (k & 1), ring = (from: number, to: number) => { for (let i = from; i < to; i++) { const a = (i / 60) * TAU; p.rect(37 - s + Math.cos(a) * 15, hy + Math.sin(a) * 3 + (tired ? 0 : Math.cos(a) * s * 0.7), 1, 2, (i + k * 4) % 10 < 5 ? '#f0e04c' : '#e84c6c'); } }; ring(30, 60);
  person(p, 37 + s, FEET, WHO.hooper, tired ? { hands: [[8, 8], [8, 8]], nod: 1, eyes: 'shut', mouth: 'o' } : { hands: [[12, 21 + (k & 1)], [12, 21 + (k & 1)]], step: s / 2, eyes: 'happy', mouth: 'smile' }); ring(0, 30);
};

// ---- rooms that only the house from far away has ------------------------------------------------------------------------
/** A bath at midnight, with a duck. */
const bath: Room['draw'] = (p) => {
  walls(p, '#8cc4c8', '#5c8490', 'tiles'); pendant(p, 40, 2, '#fff8ec'); box(p, 62, 6, 13, 17, '#c8e4f0'); p.line(64, 20, 71, 9, '#fff8ff'); p.rect(60, 25, 17, 3, '#fff8ec'); p.rect(66, 28, 5, 13, '#d8dce4'); p.rect(4, 10, 12, 1, INK); p.rect(5, 11, 10, 13, '#f0a0b4'); p.rect(5, 20, 10, 1, '#fff8ec');
  person(p, 30, 42, WHO.bather, { sit: 7, eyes: 'happy', mouth: 'smile' }); p.rect(16, 26, 41, 15, INK); p.rect(17, 27, 39, 12, '#fff8f0'); p.rect(17, 36, 39, 3, '#d8d0dc'); p.rect(15, 25, 43, 2, '#fff8f0'); for (let i = 0; i < 9; i++) disc(p, 19 + i * 4.4, 25 - (i % 3 === 1 ? 1 : 0) - p.beat(2, 1.5, i), 2, i & 1 ? '#ffffff' : '#d8f0f8'); p.rect(44, 19, 6, 4, '#f8d048'); p.rect(47, 16, 4, 4, '#f8d048'); p.rect(51, 18, 2, 1, '#e8783c'); p.dot(49, 17, INK); p.path([[56, 25], [56, 20], [53, 20]], '#8c98a0', 2); steam(p, 24, 13); steam(p, 38, 11);
};
/** Six strings and one song. */
const guitar: Room['draw'] = (p) => {
  walls(p, '#b46c50', '#643c3c', 'boards'); frame(p, 6, 4, 11, 13, '#f0b04c', 2); frame(p, 20, 7, 10, 8, '#4c8c8c', 5); standing(p, 73, 40, 29, '#f0dca0'); box(p, 3, 25, 15, 16, '#443850'); disc(p, 10, 34, 4, INK); p.dot(5, 27, '#e84c4c'); box(p, 54, 28, 12, 13, '#8c5c3c'); for (let i = 0; i < 5; i++) p.rect(55 + i * 2, 25, 1, 3, ['#c84c3c', '#e8dcc0', '#4c9cb8', '#f0b04c', '#e8dcc0'][i]!);
  p.rect(32, 33, 16, 2, INK); p.rect(34, 35, 2, 6, INK); p.rect(44, 35, 2, 6, INK); const b = p.beat(2, 2), me = person(p, 39, 41, WHO.strummer, { sit: 7, eyes: 'happy', on: [[34, 28 + b], [52, 23]], late: true }); p.line(38, 27, 55, 21, INK, 3); p.line(39, 27, 55, 21, '#d8a060'); disc(p, 36, 29, 5, INK); disc(p, 36, 29, 4, '#e0a04c'); disc(p, 40, 28, 3, '#e0a04c'); disc(p, 37, 29, 1, INK); me.arms(); const u = p.beat(5, 3); p.rect(60, 16 - u, 1, 4, '#fff0b8'); p.rect(58, 19 - u, 2, 2, '#fff0b8');
};
/** A cake for somebody who does not know it yet. */
const bake: Room['draw'] = (p) => {
  walls(p, '#f0c8a0', '#a8685c', 'tiles'); pendant(p, 34, 3, '#c84c5c'); p.rect(0, 10, 22, 1, INK); for (let i = 0; i < 4; i++) box(p, 1 + i * 5, 4, 4, 6, ['#fff8ec', '#d88c94', '#7ca0a0', '#e8c46c'][i]!); box(p, 58, 17, 20, 24, '#d8dce4'); p.box(61, 24, 14, 11, INK, '#f0983c'); p.rect(65, 29, 6, 4, '#a85c34'); p.rect(65, 28 - p.beat(2, 1), 6, 1, '#d8a060'); for (let i = 0; i < 3; i++) p.dot(63 + i * 5, 20, INK);
  const k = p.beat(4, 2), me = person(p, 44, FEET, WHO.baker, { way: 'left', nod: 1, eyes: 'down', on: [[33 + [0, 2, 3, 1][k]!, 21 + (k & 1)], [30, 25]], late: true }); p.rect(4, 29, 34, 12, INK); p.rect(5, 30, 32, 11, '#b87850'); p.rect(3, 28, 36, 2, '#fff4e0'); p.poly([[24, 22], [37, 22], [34, 28], [27, 28]], '#4c9cb8'); p.rect(24, 22, 13, 1, '#a8d8e8'); me.arms(); p.line(me.hands[0][0], me.hands[0][1], me.hands[0][0] - 2, 22, INK);
  p.rect(7, 23, 14, 5, '#fff8f0'); p.rect(9, 19, 10, 4, '#f4a8b8'); p.rect(9, 19, 10, 1, '#fff8f0'); for (let i = 0; i < 3; i++) p.dot(10 + i * 4, 18, '#c84c3c');
};
/** The game began on a Sunday. */
const chess: Room['draw'] = (p) => {
  walls(p, '#7c9c84', '#5c4c44', 'stripes'); frame(p, 6, 5, 15, 10, '#d8b464', 1); frame(p, 58, 6, 10, 12, '#a85c54', 7); disc(p, 72, 8, 4, INK); disc(p, 72, 8, 3, '#fff8ec'); p.rect(72, 6, 1, 3, INK); pendant(p, 40, 4, '#f0dca0'); for (const x of [16, 62]) { p.rect(x, 20, 2, 21, INK); p.rect(x > 40 ? x - 11 : x, 34, 13, 2, INK); }
  const b = p.beat(5, 0.8), a = person(p, 25, 41, WHO.white, { way: 'right', sit: 7, lean: 2, nod: 1, eyes: 'down', on: b === 0 ? [[36, 23], [30, 27]] : [[31, 20], [30, 27]], late: true }), c = person(p, 55, 41, WHO.black, { way: 'left', sit: 7, lean: 2, nod: b === 2 ? 0 : 1, eyes: 'down', on: [[49, 20], [50, 27]], late: true }); p.rect(27, 28, 27, 2, INK); p.rect(39, 30, 3, 9, INK); p.rect(35, 39, 11, 2, INK); for (let i = 0; i < 9; i++) p.rect(31 + i * 2, 26, 2, 2, i & 1 ? '#fff0d0' : '#5c3c34'); for (const [x, h, w] of [[33, 3, 1], [36, 4, 1], [39, 2, 0], [43, 5, 0], [46, 3, 0]] as const) p.rect(x, 26 - h, 2, h, w ? '#fffbe8' : '#34283c'); a.arms(); c.arms();
};
/** One more page before morning. The paper is higher than the lamp. */
const desk: Room['draw'] = (p) => {
  walls(p, '#5c6494', '#38385c', 'bare'); shine(p, 30, 20, 26, '#a8d8e8', 0.7); p.rect(58, 4, 19, 37, '#443c5c'); for (let j = 0; j < 4; j++) { books(p, 59, 12 + j * 9, 17, j + 20, 7); p.rect(58, 12 + j * 9, 19, 1, INK); } for (let i = 0; i < 5; i++) p.rect(6 + i * 6, 4 + (i & 1) * 3, 4, 4, ['#f8e48c', '#f4a8b8', '#a8d8c0', '#f8e48c', '#a8c8f0'][i]!);
  const b = p.beat(2, 2), me = person(p, 45, 41, WHO.typist, { way: 'left', sit: 7, lean: 2, nod: p.beat(7, 1) === 0 ? 3 : 1, on: [[36 + b, 26], [38 - b, 26]], late: true }); p.rect(41, 34, 13, 2, INK); p.rect(47, 36, 2, 5, INK); p.rect(4, 28, 38, 2, INK); p.rect(4, 28, 38, 1, '#c89860'); p.rect(6, 30, 2, 11, INK); p.rect(38, 30, 2, 11, INK); p.box(20, 14, 14, 11, INK, '#c8f0f4'); for (let i = 0; i < 4; i++) p.rect(22, 16 + i * 2, 4 + ((i * 5 + b) % 6), 1, '#5c84ac'); p.rect(26, 25, 3, 3, INK); p.rect(34, 27, 7, 1, '#e8e4dc'); me.arms(); for (let i = 0; i < 8; i++) p.rect(7 + (i % 3), 26 - i * 2, 9, 2, i & 1 ? '#fff8ec' : '#d8d0dc');
};
/** The cord is long enough for the whole flat, and so is the story. */
const phone: Room['draw'] = (p) => {
  walls(p, '#d8b060', '#8c5048', 'dots'); pendant(p, 54, 3, '#4c8c74'); frame(p, 30, 5, 9, 11, '#c86c5c', 3); frame(p, 6, 6, 12, 8, '#7ca0c0', 8); p.box(5, 25, 14, 16, INK, '#8c5c3c'); p.rect(8, 21, 8, 4, '#c84c3c'); disc(p, 12, 22, 1, '#fff8ec'); p.rect(60, 28, 18, 13, INK); p.rect(61, 29, 16, 9, '#5c8c8c'); p.rect(61, 23, 5, 8, '#5c8c8c');
  const x = 40 + [0, 3, 6, 3][p.beat(4, 1.2)]!, s = p.beat(2, 1.2); for (let i = 0; i < 24; i++) { const u = i / 23; p.dot(16 + (x - 12) * u, 23 + Math.sin(u * Math.PI) * 14 + (i & 1), INK); } person(p, x, FEET, WHO.caller, { way: 'right', step: s ? 0.7 : 0, eyes: 'happy', mouth: p.beat(3, 2) ? 'o' : 'smile', on: [[x + 4, 16], [x + 10, 21 + s * 3]] }); p.line(x + 3, 14, x + 4, 19, '#c84c3c', 2);
};
/** Slow breath, one foot on the ground. */
const stretch: Room['draw'] = (p) => {
  walls(p, '#b8c890', '#b08c60', 'bare'); disc(p, 40, 15, 13, '#f4e4a8'); const b = p.beat(2, 0.8); p.rect(20, 40, 41, 2, '#7c5c9c'); person(p, 40, FEET - b, WHO.stretcher, { eyes: 'shut', mouth: 'smile', hands: [[3, 34], [3, 34]] }); p.rect(66, 34, 9, 7, '#c8705c'); for (const [x, y] of [[62, 22], [66, 16], [71, 14], [75, 18], [78, 24]] as const) p.path([[70, 34], [x, y + b]], '#3c8450', 2); p.rect(5, 36, 11, 5, '#7c5c9c'); disc(p, 5, 38, 2, '#a88cc4'); p.rect(4, 30, 3, 5, '#a8d8e8'); p.rect(6, 6, 9, 14, '#fff4e0'); disc(p, 10, 12, 3, '#e08a5c');
};
/** Paper planes on threads. One of them wants to go. */
const planes: Room['draw'] = (p) => {
  walls(p, '#a8b8dc', '#6c6490', 'stripes'); for (const [i, x] of [8, 22, 36, 52, 68].entries()) { const y = 8 + ((i * 7) % 11) + p.beat(2, 0.9, i); p.rect(x, 0, 1, y, '#7c84b0'); p.poly([[x - 5, y + 2], [x + 6, y], [x - 2, y + 5]], '#ffffff'); p.line(x - 4, y + 2, x + 5, y, '#8c94c0'); }
  const me = person(p, 38, 41, WHO.folder, { sit: 7, eyes: 'down', on: [[34, 28 - p.beat(2, 2)], [42, 28]], late: true }); p.rect(20, 30, 37, 3, INK); p.rect(20, 30, 37, 1, '#d8a878'); p.rect(23, 33, 2, 8, INK); p.rect(52, 33, 2, 8, INK); p.poly([[34, 29], [44, 26], [40, 30]], '#ffffff'); me.arms(); for (let i = 0; i < 4; i++) p.rect(47, 29 - i, 7, 1, i & 1 ? '#ffffff' : '#c8d0e8'); for (const [x, y] of [[8, 39], [15, 40], [64, 39], [73, 40]] as const) { p.rect(x, y - 1, 3, 2, '#ffffff'); p.dot(x + 1, y, '#a8b0d0'); } standing(p, 73, 40, 20, '#f0b04c');
};
/** Two beds, one over the other, and a torch between them. */
const bunk: Room['draw'] = (p) => {
  walls(p, '#6c5890', '#443c60', 'dots'); shine(p, 28, 14, 20, '#f8e4a0', 0.85); { const y = p.beat(2, 2); p.path([[24, 18], [26, 11 - y], [27, 15]], '#4c3c6c', 2); p.path([[31, 18], [30, 11 - y], [29, 15]], '#4c3c6c', 2); disc(p, 28, 19, 3, '#4c3c6c'); }
  person(p, 60, 25, WHO.upper, { way: 'left', sit: 1, eyes: 'happy', on: [[51, 13], null] }); person(p, 60, 42, WHO.lower, { way: 'left', sit: 1, nod: 0, mouth: 'o', on: [[50, 30], null] }); p.poly([[50, 12], [50, 16], [42, 19], [42, 9]], '#f8e4a0'); for (const y of [22, 38]) { p.rect(40, y, 38, 4, '#b87850'); p.rect(40, y, 38, 1, '#e0a878'); p.rect(66, y - 4, 11, 4, y > 30 ? '#e8705c' : '#5c9cb8'); } p.rect(39, 6, 2, 35, INK); p.rect(77, 6, 2, 35, INK); for (let i = 0; i < 6; i++) p.rect(33, 12 + i * 5, 6, 1, '#e0a878'); p.rect(32, 8, 1, 33, '#b87850'); box(p, 4, 29, 17, 12, '#c84c5c'); cat(p, 12, 29, '#f0d8b0', 4);
};
/** Someone blew up a balloon for each year. */
const balloons: Room['draw'] = (p) => {
  walls(p, '#f0b8b0', '#a86c7c', 'bare'); const c = ['#e8604c', '#f8d048', '#4c9cb8', '#7cb06c', '#a87cc0', '#fff4e4', '#f08cac']; for (let i = 0; i < 17; i++) { const x = 5 + ((i * 23) % 72), y = 5 + ((i * 5) % 12) + p.beat(2, 0.7, i); p.rect(x, y + 4, 1, 9 + (i % 5), '#c88c94'); disc(p, x, y, 4, c[i % 7]!); p.rect(x - 2, y - 2, 1, 2, '#ffffff'); }
  const big = 3 + p.beat(4, 1); person(p, 36, FEET, WHO.blower, { way: 'right', eyes: 'shut', mouth: 'o', on: [[43, 22], null] }); disc(p, 45 + big, 21, big, '#e8604c'); p.dot(44 + big, 19, '#ffffff'); box(p, 58, 32, 14, 9, '#5c9cb8'); p.rect(64, 32, 2, 9, '#f8d048'); disc(p, 63, 30, 1, '#f8d048'); disc(p, 67, 30, 1, '#f8d048'); for (let i = 0; i < 6; i++) p.rect(6 + i * 9, 39 + (i & 1), 2, 1, c[i]!);
};
/** The bar on the wall, the mirror, and the same four steps. */
const ballet: Room['draw'] = (p) => {
  walls(p, '#c8b0d0', '#a87c60', 'boards'); p.box(20, 3, 50, 28, INK, '#d8e4f4'); p.line(24, 27, 38, 6, '#ffffff', 2); p.line(58, 27, 67, 12, '#ffffff'); p.rect(4, 24, 73, 2, '#8c5c44'); for (const x of [8, 72]) p.rect(x, 26, 2, 4, '#8c5c44'); const k = p.beat(4, 1.2), up = [0, 1, 0, 1][k]!, x = 42 + [0, 2, 0, -2][k]!; person(p, x + 5, FEET - 7 - up, shadowOf(WHO.dancer, '#a8b4d4'), { way: 'left', hands: [[9, 28], [-6, 20]] });
  p.rect(21, 30, 48, 2, INK); person(p, x, FEET - up, WHO.dancer, { way: 'right', step: up ? 0.9 : 0, eyes: 'shut', hands: [[9, 30], [-8, 20]] }); p.rect(5, 34, 9, 7, '#5c4468'); disc(p, 9, 36, 2, '#e8b454'); p.path([[72, 5], [74, 10], [72, 14]], '#f08cac', 2);
};

// ---- her room ---------------------------------------------------------------------------------------------------------
export const NAVY = '#0c1030';
const SHEET = '#a4b4e4', QUILT = '#4c64b4';
export const MOONLIT: Inks = lit('#6c84d8', 0.22);
/** What hangs on her wall, in dots of the room. `_sleep-zoom.ts` draws the same things from near, 8 times as large, so both
 *  drawings must keep these places: the paper of the calendar, its picture, and the first day of its grid (2 dots a day). */
export const ON_WALL = { paper: { x: 57, y: 2, w: 15, h: 19 }, picture: { x: 58, y: 3, w: 13 }, days: { x: 58, y: 11 }, photos: [[36, 2], [39, 11], [47, 8]], star: [52, 2] } as const;
/** What the photos show in 3 x 3 dots: a cat, two friends, and a mountain with the moon. The colours are those of the near photos (_sleep-near-wall.ts),
 *  so the fine pictures only get sharp in the zoom. */
const PHOTOS = [
  ['#8c9ad2', '#6474b8', '#8c9ad2', '#7c8cc8', '#dce4f8', '#7c8cc8', '#94a2d6', '#dce4f8', '#94a2d6'],
  ['#5c4870', '#685078', '#685078', '#b4887c', '#685078', '#d8b478', '#7c78a8', '#80607c', '#dca08c'],
  ['#4c78a4', '#6488b8', '#c0c4b0', '#5c80b0', '#8ca4dc', '#6080b0', '#7490cc', '#7c98d4', '#7490cc'],
] as const;
/** The picture of the calendar in 13 x 7 dots, made from the shot that it shows. */
export const small = { city: null as readonly number[] | null };
/** Another picture on the calendar: 13 x 7 dots, and the light that falls from it on the wall (_sleep-piano.ts). */
export interface Pads { dots: readonly number[]; light: string | null }
/** Her room without her: blue, with the moon on the wall. The days up to `crossed` have a red cross on the calendar, and
 *  the last one got it `s` seconds ago. The piano plays the crosses of the days in `played`,
 *  and the drums play the picture with `pads`. */
export function herRoom(p: Hand, t: number, crossed = 9, s = 9, played: readonly number[] = [], pads: Pads | null = null) {
  p.rect(0, 0, RW, 34, '#1c2454'); for (let i = 3; i < RW; i += 7) p.rect(i, 0, 1, 32, '#202a60'); p.rect(0, 32, RW, 10, '#141a40'); p.rect(0, 32, RW, 1, NAVY);
  // the moon comes through the glass and lies on the wall, with the shadow of the frame in it
  p.poly([[20, 0], [58, 0], [72, 32], [34, 32]], MOON); p.line(39, 0, 53, 32, '#1c2454', 2); p.line(26, 14, 64, 14, '#1c2454', 2);
  // the shelf: books, a plush sheep, and a clock with green numbers
  p.rect(2, 12, 17, 1, '#4c5ca4'); for (let i = 0; i < 4; i++) p.rect(3 + i * 2, 6 + (i & 1), 2, 6 - (i & 1), ['#54488c', '#3c6c94', '#7c5484', '#4c5ca4'][i]!); p.rect(12, 8, 6, 4, '#8c9cd0'); p.rect(11, 8, 2, 3, NAVY); p.rect(13, 7, 4, 1, '#8c9cd0'); p.rect(3, 23, 11, 6, NAVY); p.rect(5, 25, 2, 3, '#5cd8b0'); if (Math.floor(t * 2) & 1) { p.dot(8, 25, '#5cd8b0'); p.dot(8, 27, '#5cd8b0'); } p.rect(10, 25, 2, 3, '#5cd8b0'); p.rect(2, 29, 13, 12, '#2c3870'); p.rect(2, 29, 13, 1, '#4c5ca4'); p.rect(7, 33, 3, 1, NAVY);
  // photos, a paper star, and the calendar with the picture of the city
  for (const [i, [x, y]] of ON_WALL.photos.entries()) { p.rect(x, y, 5, 6, '#b8c4e8'); p.dot(x + 2, y - 1, '#5460a0'); PHOTOS[i]!.forEach((c, n) => p.dot(x + 1 + (n % 3), y + 1 + Math.floor(n / 3), c)); } { const [x, y] = ON_WALL.star; p.rect(x, 0, 1, y, '#5468b4'); p.dot(x, y, '#c0ccf0'); p.rect(x - 2, y + 1, 5, 1, '#c0ccf0'); p.rect(x - 1, y + 2, 3, 1, '#a4b4e4'); p.dot(x - 2, y + 3, '#a4b4e4'); p.dot(x + 2, y + 3, '#a4b4e4'); }
  const { paper: c, picture, days } = ON_WALL; p.rect(c.x + 1, c.y + 1, c.w, c.h, '#10163a'); p.rect(c.x, c.y, c.w, c.h, PAPER); p.each(picture.x, picture.y, 13, 7, (_v, x, y) => (pads?.dots ?? small.city)?.[(y - picture.y) * 13 + x - picture.x] ?? abgr(y < 6 ? '#54386c' : y < 9 ? '#b88478' : '#2c2450'));
  for (let d = 1; d <= 31; d++) p.dot(days.x + (d % 7) * 2, days.y + Math.floor(d / 7) * 2, d <= crossed ? CROSS : '#8494c8');
  for (const d of played) p.rect(days.x + (d % 7) * 2, days.y + Math.floor(d / 7) * 2, 2, 2, HOT);
  // the new cross is large for a moment
  if (s >= 0 && s < 0.3) { const x = days.x + (crossed % 7) * 2, y = days.y + Math.floor(crossed / 7) * 2, r = s < 0.18 ? 2 : 1, n = Math.min(r * 2 + 1, 1 + Math.floor(s * 60)); for (let i = 0; i < n; i++) p.dot(x - r + i, y + r - i, '#f04c5c'); if (s > 0.07) for (let i = 0; i < r * 2 + 1; i++) p.dot(x - r + i, y - r + i, '#f04c5c'); }
}
/** Two streaks of light on the glass of her window, over a page that starts at column `left` of her room, `n` times as large. */
export function glare(p: Hand, left = 0, n = 1) { shade(p, 0, 0, W, H, '#ffffff', 0.12, (x, y) => { const s = Math.floor(x / n) + Math.floor(y / n) + left - 44; return (s > 0 && s < 7) || (s > 9 && s < 12); }); }
export const PAPER = '#c0cae8', CROSS = '#d04458', HOT = '#ff2848', MOON = '#30428a';
/** Her bed. Its top is at 31, and the pillow is on the left. */
export function bed(p: Hand, pillow = true) { p.rect(16, 30, 62, 12, NAVY); p.rect(17, 31, 60, 5, SHEET); p.rect(17, 31, 60, 1, '#ccd8f8'); p.rect(17, 36, 60, 6, '#34448c'); for (let i = 0; i < 6; i++) p.rect(24 + i * 10, 33 + (i & 1), 4, 1, '#8c9cd4'); if (pillow) cushion(p, 26, 29); }
export function cushion(p: Hand, x: number, y: number) { p.rect(x - 9, y - 3, 19, 6, NAVY); p.rect(x - 8, y - 4, 17, 8, NAVY); p.rect(x - 8, y - 3, 17, 6, '#dce4fc'); p.rect(x - 8, y + 1, 17, 2, '#a4b4e4'); p.dot(x - 6, y - 1, '#a4b4e4'); }
/** A blanket in a heap, from x0 to x1, `high` in the middle. */
export function heap(p: Hand, x0: number, x1: number, high: number, base = 34) { for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), h = Math.round(Math.sin(Math.pow(u, 0.8) * Math.PI) * high * (0.85 + 0.15 * Math.sin(u * 17)) + 2); p.rect(x, base - h, 1, h + 3, x % 9 < 3 ? '#6c84d0' : x % 9 === 5 ? '#3c50a0' : QUILT); p.dot(x, base - h, NAVY); p.dot(x, base - h + 1, '#8ca0e4'); } }
/** In the climb her window is dark, and there is only a hill under the blanket. */
const hill: Room['draw'] = (p, q) => { herRoom(p, q.t); bed(p); heap(p, 22, 74, 11 + p.beat(2, 0.9), 36); p.rect(21, 22, 5, 3, MOONLIT.b!); p.rect(24, 24, 5, 3, MOONLIT.B!); };

// ---- the house --------------------------------------------------------------------------------------------------------
const HER: Room = { lamp: '#3c4c94', rail: 0, sash: 77, things: ['boots'], draw: hill };
const room = (lamp: string, rail: Room['rail'], sash: number, things: readonly Thing[], draw: Room['draw']): Room => ({ lamp, rail, sash, things, draw });
/** From the lowest floor to the highest. The climb starts at the pan. */
const LAYOUT: readonly (readonly [Room, Room, Room])[] = [
  [room('#9cc8a0', 1, 55, ['bucket', 'boots'], iron), room('#e08a3c', 0, 72, ['pots', 'boots'], dinner), room('#f0dca0', 3, 49, ['crates', 'birds'], paint)],
  [room('#5c6cb0', 0, 60, ['bicycle'], torch), room('#f0b04c', 0, 44, ['machine', 'bucket'], pan), room('#4cb0b8', 2, 66, ['dish', 'pots'], tank)],
  [room('#7c94d0', 3, 59, ['cat', 'machine'], telly), room('#d88c94', 2, 58, ['quilt', 'birds'], sew), room('#6c84c0', 0, 48, ['boots', 'mill'], scope)],
  [room('#ecd49c', 0, 57, ['crates', 'machine'], boxes), room('#c8a0d8', 0, 28, ['washing', 'bucket'], cot), room('#4ca0a0', 1, 60, ['dish', 'machine'], keys)],
  [room('#d8943c', 2, 33, ['cat', 'pots'], reader), room('#e88c54', 0, 50, ['machine', 'pots'], drawn), room('#a8cc88', 0, 44, ['pots', 'birds'], plants)],
  [room('#c86c5c', 0, 35, ['quilt', 'machine'], dance), HER, room('#e4b878', 3, 58, ['washing', 'cat'], warm)],
  [room('#5c88c0', 1, 34, ['bicycle', 'mill'], train), room('#dcc864', 3, 24, ['chair', 'machine'], noodles), room('#e8a0b0', 0, 55, ['washing'], hoop)],
];
const FAR_ROOMS: readonly Room[] = [room('#8cc4c8', 1, 58, [], bath), room('#e0905c', 0, 50, [], guitar), room('#f0c8a0', 0, 40, [], bake), room('#a8c89c', 2, 56, [], chess), room('#7c8cd0', 3, 55, [], desk), room('#e8c06c', 0, 26, [], phone), room('#c8d898', 1, 62, [], stretch), room('#a8b8dc', 2, 60, [], planes), room('#9c80c8', 0, 24, [], bunk), room('#f0b8b0', 3, 54, [], balloons), room('#d0b8d8', 0, 17, [], ballet)];
const KINDS: readonly Room[] = [...LAYOUT.flat().filter((r) => r !== HER), ...FAR_ROOMS];
/** All rooms, for the board. The first nine never go dark in the video, and the last eleven are only seen from far away. */
export const ROOMS: readonly Room['draw'][] = KINDS.map((r) => r.draw);
/** The things on a balcony, on its floor (55). The first one is on the left and the second on the right. */
/** A bicycle against the rail, its left side at x. */
export function bicycle(p: Hand, x: number, y: number, wheel: string, frame: string, bar: string, saddle: string, basket: string) {
  for (const X of [x + 6, x + 23]) for (let i = 0; i < 24; i++) p.dot(X + Math.cos((i / 24) * TAU) * 6, y - 7 + Math.sin((i / 24) * TAU) * 6, wheel);
  p.path([[x + 6, y - 7], [x + 11, y - 15], [x + 21, y - 15], [x + 14, y - 7], [x + 6, y - 7]], frame); p.path([[x + 14, y - 7], [x + 11, y - 16]], frame);
  p.path([[x + 23, y - 7], [x + 20, y - 18], [x + 23, y - 19]], bar); p.rect(x + 9, y - 18, 5, 2, saddle); p.rect(x + 22, y - 17, 6, 5, basket);
}
function thing(p: Hand, what: Thing, x: number, t: number, seed: number, lamp: string) {
  const b = p.beat(2, 2, seed), pale = '#8c88b4', dark = NIGHT.line, y = 55;
  if (what === 'machine') { p.box(x, y - 15, 21, 14, dark, pale, '#b4b0d4'); p.rect(x + 2, y - 1, 3, 1, dark); p.rect(x + 16, y - 1, 3, 1, dark); disc(p, x + 8, y - 8, 5, '#34305c'); if (swap(2, 10, t, seed * 0.3)) { p.rect(x + 4, y - 9, 9, 2, '#7c78ac'); p.rect(x + 7, y - 12, 2, 9, '#7c78ac'); } else { p.line(x + 5, y - 11, x + 11, y - 5, '#7c78ac', 2); p.line(x + 11, y - 11, x + 5, y - 5, '#7c78ac', 2); } p.rect(x + 7, y - 9, 2, 2, pale); for (let i = 0; i < 4; i++) p.rect(x + 15, y - 12 + i * 2, 4, 1, '#5c5888'); p.dot(x + 17, y - 4, '#5ce07c'); }
  else if (what === 'washing') { p.rect(4, 7, 96, 1, dark); for (let i = 0; i < 3; i++) { const X = x + 1 + i * 9, w = p.beat(3, 1.6, i + seed) - 1, c = ['#c8c4e0', '#8c6ca0', '#6c94b4', '#d8b48c'][(i + seed) % 4]!, d = mix(c, NIGHT.wall, 0.35), kind = (i + seed) % 3; p.dot(X + 1, 6, '#e8c46c'); p.dot(X + 5, 6, '#e8c46c');
    if (kind === 0) { p.rect(X - 1, 8, 9, 4, c); p.rect(X + 1, 8, 5, 4, c); p.rect(X + 1 + (w > 0 ? 1 : 0), 12, 5, 6, c); p.rect(X + 5 + (w > 0 ? 1 : 0), 10, 1, 8, d); p.rect(X + 2, 8, 3, 1, d); } else if (kind === 1) { p.rect(X, 8, 7, 3, c); p.rect(X + (w < 0 ? -1 : 0), 11, 3, 9, c); p.rect(X + 4 + (w > 0 ? 1 : 0), 11, 3, 9, c); p.rect(X + 3, 9, 1, 3, d); } else { p.rect(X, 8, 7, 13 + w, c); p.rect(X, 17 + w, 7, 1, d); p.rect(X, 19 + w, 7, 1, d); p.rect(X + 6, 8, 1, 13 + w, d); } } }
  else if (what === 'pots') for (let i = 0; i < 3; i++) { const X = x + 1 + i * 7, w = p.beat(2, 1.5, i + seed); p.rect(X, y - 5, 6, 5, i & 1 ? '#7c4c5c' : '#94584c'); p.rect(X, y - 5, 6, 1, '#b4746c'); p.path([[X + 2, y - 5], [X + 1 + w, y - 10 - (i & 1) * 3]], '#4c7c64', 2); p.path([[X + 3, y - 5], [X + 5, y - 9]], '#3c6454', 2); if (i !== 1) disc(p, X + 1 + w, y - 11 - (i & 1) * 3, 1, i ? '#d88c94' : '#e8c46c'); }
  else if (what === 'bicycle') bicycle(p, x, y, '#a8a4cc', '#c85c5c', '#a8a4cc', dark, '#a8845c');
  else if (what === 'bucket') { p.rect(x + 8, y - 7, 8, 7, '#5c84ac'); p.rect(x + 8, y - 7, 8, 1, '#94bcd8'); p.path([[x + 8, y - 7], [x + 12, y - 11], [x + 15, y - 7]], pale); p.line(x + 14, y - 1, x + 19, y - 23, '#a8845c'); p.rect(x + 18, y - 26, 4, 4, '#c8c4e0'); }
  else if (what === 'crates') { for (const [a, c, h] of [[0, '#8c6450', 0], [1, '#4c7494', 0], [0, '#4c7494', 1]] as const) { const X = x + 1 + a * 11 + h * 4, Y = y - 8 - h * 8; p.rect(X, Y, 10, 8, dark); p.rect(X, Y, 10, 2, c); p.rect(X, Y + 3, 10, 2, c); p.rect(X, Y + 6, 10, 2, c); } disc(p, x + 9, y - 18, 1, '#e8a45c'); disc(p, x + 12, y - 18, 1, '#e8a45c'); }
  else if (what === 'birds') for (let i = 0; i < 3; i++) { const X = x + 3 + i * 5 + (i > 1 ? 3 : 0), h = p.beat(9, 2, i + seed) < 2 ? 1 : 0; p.rect(X - 2, 39, 5, 4, dark); p.rect(X - 1, 38 - h, 3, 4, dark); p.rect(X - 1, 40, 3, 3, '#a89cc8'); p.dot(X, 38 - h, '#a89cc8'); p.dot(X + (i & 1 ? 2 : -2), 39 - h, '#e8a45c'); }
  else if (what === 'dish') { p.rect(x + 9, y - 14, 2, 14, '#5c5888'); disc(p, x + 9, y - 19, 7, dark); disc(p, x + 9, y - 19, 6, '#a8a4cc'); disc(p, x + 8, y - 20, 4, '#c8c4e0'); p.line(x + 9, y - 19, x + 15, y - 24, dark); p.rect(x + 15, y - 26, 2, 3, '#c85c5c'); }
  else if (what === 'cat') { const X = x + 9; cat(p, X, 42, '#141024', seed, p.beat(7, 1, seed) === 0); p.dot(X - 1, 35, mix(lamp, '#ffffff', 0.4)); p.dot(X + 1, 35, mix(lamp, '#ffffff', 0.4)); }
  else if (what === 'mill') { const a = held(t, 4) + seed; p.rect(x + 11, y - 22, 1, 12, '#a8a4cc'); for (let i = 0; i < 4; i++) p.rect(x + 11 + Math.cos(a + i * 1.57) * 4 - 1, y - 23 + Math.sin(a + i * 1.57) * 4 - 1, 3, 3, i & 1 ? '#d88c94' : '#e8c46c'); p.dot(x + 11, y - 23, dark); }
  else if (what === 'boots') { for (const X of [x + 4, x + 10]) { p.rect(X, y - 6, 3, 5, '#d8a84c'); p.rect(X, y - 2, 5, 2, '#d8a84c'); p.rect(X, y - 6, 3, 1, '#f0d088'); } }
  else if (what === 'chair') { p.line(x + 3, y, x + 14, y - 9, pale); p.line(x + 14, y, x + 3, y - 9, pale); p.rect(x + 2, y - 10, 13, 2, '#7c5c8c'); p.line(x + 14, y - 9, x + 18, y - 21, pale); p.rect(x + 15, y - 20, 3, 9, '#7c5c8c'); }
  else { p.rect(x - 2, 42, 25, 13, dark); p.rect(x - 1, 41, 23, 13 - b, '#8c5c84'); for (let i = 0; i < 8; i++) p.rect(x + 1 + (i % 4) * 6, 44 + (i >> 2) * 5, 3, 2, '#d8a8b8'); p.rect(x - 1, 41, 23, 1, '#c890b0'); }
}
/** The seconds that a lamp needs to go off. */
const FADE = 0.2;
/** One bay: concrete, the window with its room, the balcony with its things, and the rail in front of all. */
function bay(p: Hand, x: number, y: number, r: Room, q: Live, seed: number) {
  if (y > H || y <= -FLOOR) return;
  p.within(x, y, BAY, FLOOR, () => {
    const off = clamp01(q.z / FADE), on = 1 - off, lamp = mix(r.lamp, NIGHT.edge, off), near = mix(NIGHT.wall2, lamp, 0.4); p.rect(0, 0, BAY, FLOOR, NIGHT.wall2);
    // the wall is old: long stains under the slab, patches, a crack
    for (let i = 0; i < 9; i++) { const a = hash(i, seed, 1) * 100, h = 6 + hash(i, seed, 2) * 40; haze(p, a, 3, 3, h, NIGHT.wall, (_x, j) => 0.8 - (j / h) * 0.6); } p.path([[97, 8], [99, 14], [96, 19], [98, 25]], NIGHT.wall); for (let i = 0; i < 5; i++) p.rect(hash(i, seed, 3) * 100, 4 + hash(i, seed, 4) * 48, 3, 1, '#2c2b58');
    p.rect(0, 0, BAY, 3, NIGHT.line); veil(p, 0, 3, BAY, 3, NIGHT.line, () => 0.5); // the shadow of the slab over it, and the light that the window gives
    if (r.lamp !== HER.lamp) { p.rect(12, 3, 80, 1, mix(NIGHT.line, lamp, 0.4 - off * 0.28)); veil(p, 3, 8, 7, 44, lamp, (a) => (on * a) / 22); veil(p, 94, 8, 7, 44, lamp, (a) => (on * (103 - a)) / 28); }
    p.box(9, 4, 86, 48, NIGHT.line, r.lamp === HER.lamp ? '#4c5498' : near); p.rect(11, 6, 82, 44, NIGHT.line);
    p.within(12, 7, RW, RH, () => {
      // the people stay as they are until the room is dark. Then they sleep
      r.draw(p, { ...q, z: q.z < 0 ? q.z : q.z < FADE ? -0.01 : q.z - FADE }); if (off) shade(p, 0, 0, RW, RH, '#0c1036', off * 0.72);
      if (r.flip) { const old = new Uint32Array(RW * RH); p.each(0, 0, RW, RH, (v, a, j) => (old[j * RW + a] = v)); p.each(0, 0, RW, RH, (_v, a, j) => old[j * RW + RW - 1 - a]!); }
      // two panes that slide. The left one has a reflection
      p.rect(r.sash, 0, 2, RH, NIGHT.line); p.rect(r.sash + 2, 0, 1, RH, near); if (r.lamp !== HER.lamp) shade(p, 0, 0, Math.min(r.sash, 44), RH, '#ffffff', 0.14 - off * 0.09, (a, j) => { const s = a + j - 36; return (s > 0 && s < 7) || (s > 9 && s < 12); });
    });
    // the floor of the balcony and its things
    p.rect(0, 51, BAY, 4, NIGHT.wall); p.rect(8, 52, 88, 3, mix(NIGHT.wall, lamp, 0.3 - off * 0.25)); veil(p, 14, 52, 76, 3, lamp, (a) => on * 0.34 * (1 - Math.abs(a - 52) / 44)); const put = (over: boolean) => r.things.forEach((w, i) => { if (['cat', 'machine', 'birds'].includes(w) === over) thing(p, w, i ? 76 : 6, q.t, seed + i, lamp); }); put(false);
    p.rect(0, 55, BAY, 5, '#34336c'); p.rect(0, 55, BAY, 1, mix('#4c4a90', lamp, on * 0.35)); p.rect(0, 59, BAY, 1, NIGHT.line); for (let i = 0; i < 6; i++) if (hash(i, seed, 6) < 0.6) p.rect(hash(i, seed, 7) * 98, 56, 2 + (i & 1), 2 + hash(i, seed, 8) * 3, '#28275a');
    // the rail
    const bar = '#5c5a9c', top = mix('#8480c4', lamp, on * 0.35);
    if (r.rail === 0) for (let i = 7; i < 98; i += 5) p.rect(i, 45, 1, 10, bar);
    else if (r.rail === 1) { p.rect(6, 46, 92, 9, '#3a3974'); p.rect(6, 46, 92, 1, '#4c4a90'); for (let i = 10; i < 94; i += 12) { p.rect(i, 48, 8, 2, NIGHT.line); p.rect(i, 51, 8, 2, NIGHT.line); } }
    else if (r.rail === 2) { haze(p, 7, 46, 90, 8, '#5c7cac', () => 0.62); for (let i = 6; i < 99; i += 15) p.rect(i, 45, 2, 10, bar); p.rect(6, 53, 92, 1, bar); }
    else { for (let i = 0; i < 92; i++) { p.dot(6 + i, 46 + (i % 8), '#4c4a88'); p.dot(6 + i, 46 + ((800 - i) % 8), '#4c4a88'); } for (let i = 6; i < 99; i += 23) p.rect(i, 45, 1, 10, bar); }
    p.rect(5, 43, 94, 2, bar); p.rect(5, 43, 94, 1, top); put(true); // the machines hang on the rail, and a cat sits on it
    // the wall that divides the balconies
    p.rect(0, 3, 4, 52, '#1f1e44'); p.rect(4, 3, 1, 52, NIGHT.line); p.rect(100, 3, 4, 52, '#2c2b5c'); p.rect(99, 3, 1, 52, NIGHT.line);
  });
}
/** The slit of the shaft at (x, y), `h` dots high. The floor of the lift is `lift` dots below its upper edge. */
function slit(p: Hand, x: number, y: number, h: number, lift: number) {
  p.rect(x, y, 6, h, '#12122e'); p.rect(x + 2, y, 1, h, '#24234e'); p.rect(x + 5, y, 1, h, '#24234e');
  p.within(x, y, 6, h, () => { p.rect(0, lift - 30, 6, 1, '#7470b0'); shine(p, 3, lift - 15, 30, '#f0dca0', 0.5); p.rect(0, lift - 26, 6, 25, '#f0dca0'); p.rect(0, lift - 26, 6, 1, '#fffbe0'); p.rect(2, lift - 11, 3, 10, '#5c4468'); p.rect(2, lift - 16, 3, 5, '#38242c'); });
}
/** What goes up and down the whole house: the drain with its brackets, the cables, the lift in its shaft. */
function shafts(p: Hand, top: number, floors: number, first: number, lift: number) {
  for (let f = 0; f < floors; f++) {
    const y = top - f * FLOOR, s = first + f; if (y > H || y < -FLOOR) continue;
    for (const x of [1, 105, 1 + STRIP_W]) { p.rect(x, y, 5, FLOOR, NIGHT.line); p.rect(x + 1, y, 3, FLOOR, '#4c4a80'); p.rect(x + 1, y, 1, FLOOR, '#7470b0'); p.rect(x - 1, y + 14, 7, 2, '#5c5a9c'); p.rect(x - 1, y + 44, 7, 2, '#5c5a9c'); if (s % 2 && x === 105) p.rect(x, y + 30, 5, 3, '#6460a4'); }
    // cables that somebody hung on hooks, one of them loose
    p.path([[114, y], [113, y + 12], [115, y + 18], [114, y + 36], [112, y + 44], [114, y + FLOOR]], NIGHT.black); p.path([[116, y], [116, y + 40], [113 + (s % 2) * 3, y + 48], [116, y + FLOOR]], '#5c5a9c'); p.rect(113, y + 17, 4, 1, '#7470b0');
    // a pipe of the next flat joins, and the box with the meters
    p.path([[112, y + 9], [109, y + 12]], '#4c4a80', 3); if (s % 3 === 1) { p.box(111, y + 22, 5, 9, NIGHT.line, '#7c78ac'); p.dot(113, y + 25, '#e8604c'); }
    // the shaft: a slit on each floor. The lamp of the lift goes past behind it
    p.rect(205, y, 14, FLOOR, NIGHT.line); p.rect(206, y, 12, FLOOR, '#201f48'); p.rect(206, y, 1, FLOOR, '#3a3978'); p.rect(206, y + 55, 12, 3, '#34336c'); p.rect(208, y + 10, 8, 36, NIGHT.line); slit(p, 209, y + 11, 34, lift - y - 11); if (s % 2) p.rect(207, y + 48, 10, 1, '#4c4a88');
  }
}

// ---- shot 3: the climb --------------------------------------------------------------------------------------------------
export const CLIMB = bar(7);
/** The camera goes up one floor on the first kick of each bar, and holds. */
const FLOORS = [bar(8), bar(9)] as const;
/** Which room answers which snare: the glasses of the dinner, and the child who notes a star. */
const ANSWERS: readonly (readonly [id: number, at: number])[] = [[1, bar(7, 2)], [8, bar(8, 4)]];
/** The seconds since the snare of room `id`, or Infinity. */
const sinceAnswer = (id: number, t: number) => t - (ANSWERS.find((a) => a[0] === id && a[1] <= t)?.[1] ?? -Infinity);
/** The bay of the pan has its upper edge here at first, so the page shows three floors of three rooms. */
const START = 61;
/** The floor of the lift at the start of the climb, in dots below the upper edge of the lowest floor, and a place where nobody sees it. */
export const LIFT_FROM = 40;
const NO_LIFT = -99;
/** How many dots the lift has gone up at `t`. It goes up all the time, a little faster than we do. */
export const liftUp = (t: number) => Math.round((t - CLIMB) * 26);
/** The facade of the climb at song time `t`. Without `between` it has no pipes and no lift. */
export function climbPage(p: Hand, t: number, between = true): void {
  p.t = t; const cam = jolt(t, CLIMB, 4) + FLOORS.reduce((s, at) => s + Math.round(FLOOR * slam(t, at, 0.3)) + jolt(t, at), 0);
  for (let f = 0; f < LAYOUT.length; f++) for (let c = 0; c < 3; c++) bay(p, 4 + c * BAY, START + (1 - f) * FLOOR + cam, LAYOUT[f]![c]!, { t, hit: sinceAnswer(f * 3 + c, t), z: -9 }, f * 3 + c);
  if (!between) return; shafts(p, START + FLOOR + cam, 7, 0, START + FLOOR + LIFT_FROM - liftUp(t) + cam);
  // the edges of the houses next to it, as the wall shows them (_sleep-wall.ts), so that nothing changes when the view goes back
  for (let y = 0; y < H; y++) { const o = y * W; p.dots.copyWithin(o, o + STRIP_W, o + STRIP_W + 4); p.dots.copyWithin(o + STRIP_W + 4, o + 4, o + 8); }
}

// ---- the same house from far away -----------------------------------------------------------------------------------------
/** A strip is one floor of one house: three bays with what goes up and down between them. */
export const STRIP_W = 3 * BAY, STRIP_H = FLOOR, STRIPS = 80;
/** The slit of the shaft in a strip: x, y, width and height. The strips have no lift, because _sleep-wall.ts moves it. */
export const SLIT = [205, 11, 6, 34] as const;
/** The picture of the lift and its light, `LIFT_H` dots high. Its floor is at `LIFT_FOOT`. The alpha is 0 where the slit is dark. */
export const LIFT_H = 64, LIFT_FOOT = 48;
export function liftArt(a: Hand): Uint32Array {
  const out = new Uint32Array(SLIT[2] * LIFT_H), dark = (slit(a, 0, 0, LIFT_H, NO_LIFT), a.dots.slice(0, SLIT[2])); slit(a, 0, 0, LIFT_H, LIFT_FOOT);
  for (let y = 0; y < LIFT_H; y++) for (let x = 0; x < SLIT[2]; x++) { const v = a.dots[y * W + x]!; out[y * SLIT[2] + x] = v === dark[x] ? (v & 0xffffff) >>> 0 : v; } return out;
}
/** Takes the strip that is on page `a` to `out`, from dot `o` on. */
function keep(a: Hand, out: Uint32Array, o: number) { for (let y = 0; y < STRIP_H; y++) out.set(a.dots.subarray(y * W + 4, y * W + 4 + STRIP_W), o + y * STRIP_W); }
/** Floor `f` of the house of the climb, as it is at `t`. */
export function ownStrip(a: Hand, f: number, t: number, out: Uint32Array, o: number) {
  a.t = t; LAYOUT[f]!.forEach((r, c) => bay(a, 4 + c * BAY, 0, r, { t, hit: sinceAnswer(f * 3 + c, t), z: -9 }, f * 3 + c)); shafts(a, 0, 1, f, NO_LIFT); keep(a, out, o);
}
export const FLOORS_OF_HOUSE = LAYOUT.length;
const PAPERS = [['#e8a45c', '#8c4838'], ['#9cc8a0', '#7c8c5c'], ['#f0dca0', '#a87c54'], ['#d88c94', '#8c5054'], ['#8cb8d8', '#5c6484'], ['#c8a0d8', '#7c6494'], ['#e0785c', '#7c3c44'], ['#4ca0a0', '#34585c'], ['#e4b878', '#a87c58'], ['#c8d08c', '#7c8454'], ['#f0b8a8', '#a86c64'], ['#7c8cd0', '#48507c'], ['#b87c9c', '#5c3c58'], ['#d8c8b0', '#8c7464']] as const;
/** The papers for rooms that have no lamp on: a torch, a screen, a tank, a telescope. */
const DIM = [['#34407c', '#2c2c58'], ['#443468', '#302448'], ['#1c4c64', '#183448'], ['#54345c', '#342440'], ['#2c5058', '#1c343c']] as const, NO_LAMP = [3, 5, 6, 8];
const ALL_THINGS: readonly Thing[] = ['machine', 'washing', 'pots', 'bicycle', 'bucket', 'crates', 'dish', 'cat', 'quilt', 'mill', 'boots', 'chair', 'birds'], PATTERNS = ['bare', 'stripes', 'dots', 'tiles', 'boards'] as const;
/** The strip that floor `r` (counted down) of house `g` shows. House 0 is the house of the climb. */
export const STRIP_DOWN = 17, STRIP_ACROSS = 31;
const stripAt = (g: number, r: number) => (((STRIP_DOWN * r + STRIP_ACROSS * g) % STRIPS) + STRIPS) % STRIPS;
/** Which of KINDS each flat of the strips is. The flats that are seen from near come first, from the middle on, and each
 *  takes the kind whose nearest equal is the furthest away. */
const KIND_OF: readonly number[] = (() => {
  const out: number[] = [], there: { x: number; y: number; kind: number }[] = [], homes: [number, number][] = [];
  LAYOUT.forEach((rooms, f) => rooms.forEach((r, c) => there.push({ x: c, y: 4 - f, kind: KINDS.indexOf(r) })));
  for (let g = -5; g <= 5; g++) for (let r = -9; r <= 12; r++) if (g || r < -2 || r > 4) homes.push([g, r]);
  homes.sort((a, b) => hypot(a[0] * 3, a[1] - 1.5) - hypot(b[0] * 3, b[1] - 1.5));
  for (const [g, r] of homes) for (let c = 0; c < 3; c++) {
    const n = stripAt(g, r) * 3 + c, x = g * 3 + c; let best = -1;
    if (out[n] === undefined) KINDS.forEach((_k, kind) => { let far = 9 + hash(n, kind, 207); for (const o of there) if (o.kind === kind) far = Math.min(far, hypot(o.x - x, (o.y - r) * 1.2) + hash(n, kind, 207) * 0.5); if (far > best) { best = far; out[n] = kind; } });
    there.push({ x, y: r, kind: out[n]! });
  }
  return Array.from({ length: STRIPS * 3 }, (_, n) => out[n] ?? (n * 7) % KINDS.length);
})();
/** Strip `s` of the rest of the city, in the first or the second drawing. Each flat is one of the rooms, with other people,
 *  another paper, other things on the balcony, and half of them the other way round. */
export function cityStrip(a: Hand, s: number, second: boolean, out: Uint32Array, o: number) {
  const mine = WHO;
  for (let c = 0; c < 3; c++) {
    const n = s * 3 + c, kind = KIND_OF[n]!, r = KINDS[kind]!, dim = NO_LAMP.includes(kind), [wall, floor] = pickOf<readonly [string, string]>(dim ? DIM : PAPERS, hash(n, 201)), flip = hash(n, 202) < 0.5, i = Math.floor(hash(n, 203) * 13);
    WHO = lives(PLACES, YOUNG, HOUSE_NO + 100 * (n + 1), wall); paper = { wall, floor, kind: pickOf(PATTERNS, hash(n, 204)) }; a.t = n * 0.37 + (second ? 0.6 : 0);
    bay(a, 4 + c * BAY, 0, { ...r, flip, lamp: dim ? r.lamp : wall, sash: flip ? RW - 2 - r.sash : r.sash, rail: Math.floor(hash(n, 205) * 4) as Room['rail'], things: [ALL_THINGS[i]!, ALL_THINGS[(i + 1 + Math.floor(hash(n, 206) * 11)) % 13]!] }, { t: a.t, hit: Infinity, z: -9 }, n + 40);
  }
  WHO = mine; paper = null; shafts(a, 0, 1, s, NO_LIFT); keep(a, out, o);
}

export const HOUSE: readonly Shot<Kit>[] = [{ at: CLIMB, name: 'the climb', draw: (k, q) => climbPage(k.page, q.t) }];
