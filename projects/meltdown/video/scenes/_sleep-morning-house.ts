// "Sleep", 4:57 to 5:20: the house of the intro in the morning. The rooms are those of the climb (`ROOMS` of _sleep-house.ts)
// in day light, and some that only the morning has. The world is in dots of the facade: a flat is 104 x 60, the roof of her
// house is at y 0 and its left edge at x 0. On its left is a lane, and over the lane the house with the lamp that was on all
// night. `near` draws it dot for dot on a page. `Street` is the same world on the GPU, for each size of the view.
import { abgr } from '@pve/engine/dotpage';
import * as THREE from 'three';
import { DotView } from '@pve/engine/dotview';
import type { SceneCtx } from '@pve/engine/scene';
import { H, Hand, W, type P2 } from './_hand';
import { bird, washingOn } from './_hand-life';
import { perform, person, resident, type Look } from './_people';
import { disc } from './_sleep-city';
import { knot } from './_sleep-other';
import { bicycle, papered, ROOMS, steam } from './_sleep-house';
import { BAR, hash, haze, held, mix, pickOf, ramp, shade, soft } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const INK = '#2c1830', RW = 80, RH = 42, FEET = 40;
export const BAY = 104, FLOOR = 60, LANE = 88;

// ---- the houses -----------------------------------------------------------------------------------------------------------
interface Paint { wall: string; low: string; line: string; slab: string; under: string; rail: string; top: string }
interface House { x: number; cols: number; /** The floor at which its roof is. */ top: number; paint: Paint }
/** Hers, the one over the lane, and a lower one on the right. */
const HOUSES: readonly House[] = [
  { x: 0, cols: 12, top: 0, paint: { wall: '#f6dabc', low: '#e6bea6', line: '#80566c', slab: '#fdebd2', under: '#d4a498', rail: '#ac808a', top: '#fff8e6' } },
  { x: -LANE - 4 * BAY, cols: 4, top: 1, paint: { wall: '#e2dcea', low: '#c8bcd6', line: '#5c5078', slab: '#f6f2f4', under: '#aca0c0', rail: '#8c84ac', top: '#ffffff' } },
  { x: 12 * BAY + 60, cols: 4, top: 4, paint: { wall: '#eeb098', low: '#d09084', line: '#74485c', slab: '#fcd4b8', under: '#b87874', rail: '#94606c', top: '#fff0dc' } },
];
/** Her flat and the lamp: house, column, floor. */
export const HERS = { house: 0, c: 0, r: 4 } as const, LAMP = { house: 1, c: 3, r: 4 } as const;
/** The corner of a window in the world. */
export const windowOf = (f: { house: number; c: number; r: number }): P2 => [HOUSES[f.house]!.x + f.c * BAY + 12, f.r * FLOOR + 7];
const CLOTHS = ['#e8a08c', '#f4d8a0', '#a8c4b0', '#d8a8c4', '#9cb8dc', '#f8ecd4', '#e8bc78', '#c8a890'] as const;
/** The cloth of her curtains. */
const HER_CLOTH = '#e8b48c';

// ---- rooms of the morning ---------------------------------------------------------------------------------------------------
type Draw = (p: Hand, t: number) => void;
/** The same people as in the climb: their number in the house, and the wall that their coat was chosen for. */
const same = (n: number, wall: string, age: 'child' | 'grown' = 'grown') => resident(1000 + n, { wall, age });
const COOK = same(0, '#f0b04c'), PUPIL = same(1, '#a8603c', 'child'), GAZER = same(8, '#2c5090', 'child'), AWAKE = resident(1409, { wall: '#8c7cb4', age: 'grown', extra: ['glasses'], wear: 'sweater' });
const others = new Map<number, Look>(), other = (n: number, wall: string): Look => { let l = others.get(n); if (!l) others.set(n, (l = resident(n, { wall, age: 'grown' }))); return l; };
/** The back wall and the floor in day light. */
function back(p: Hand, c: string, floor: string, kind: 'stripes' | 'tiles' | 'boards' | 'dots') {
  const d = mix(c, INK, 0.1); p.rect(0, 0, RW, 34, c); papered(p, kind, d, mix(c, INK, 0.24));
  p.rect(0, 32, RW, 2, mix(c, '#ffffff', 0.4)); p.rect(0, 34, RW, 8, floor); p.rect(0, 38, RW, 1, mix(floor, INK, 0.2)); for (let i = 0; i < 6; i++) { p.rect(6 + i * 15, 35, 1, 3, mix(floor, INK, 0.2)); p.rect(13 + i * 15, 39, 1, 3, mix(floor, INK, 0.2)); }
}
/** The man with the pan. All night he washed it, and now there is an egg in it. It turns over once in each bar. */
const egg: Draw = (p, t) => {
  back(p, '#f8d088', '#c08854', 'tiles'); p.rect(2, 7, 27, 1, INK); for (const [x, r] of [[6, 2], [22, 2]] as const) { p.rect(x, 7, 1, 4, INK); disc(p, x, 12 + r, r + 1, INK); disc(p, x, 12 + r, r, '#a87c5c'); }
  const u = (t / BAR) % 1, up = u < 0.36 ? Math.sin((u / 0.36) * Math.PI) : 0, tip = u < 0.1 ? 2 : 0, me = person(p, 25, FEET, COOK, { way: 'left', on: [[17, 25 - tip], null], eyes: up ? undefined : 'happy', mouth: up > 0.2 ? 'o' : 'smile', late: true });
  p.rect(0, 28, 34, 14, INK); p.rect(0, 27, 35, 2, '#fff8e8'); p.rect(0, 30, 33, 12, '#d8a064'); for (const x of [1, 12, 23]) { p.rect(x, 31, 10, 11, '#e8b478'); p.rect(x + 4, 32, 3, 1, INK); } p.rect(3, 26, 13, 1, '#5c5464'); p.rect(5, 25, 9, 1, '#6cb0f0');
  p.rect(3, 23 - tip, 12, 2, '#4c4458'); p.line(15, 23 - tip, 20, 22 - tip, INK, 2); const y = Math.round(21 - tip - up * 15), wide = up && u > 0.09 && u < 0.27 ? 1 : 3; p.rect(9 - wide, y, wide * 2 + 1, 2, '#ffffff'); p.rect(8, y - (wide > 1 ? 1 : 0), 3, 2, '#ffb830'); me.arms();
  // the table for one, with the sun on it
  p.rect(44, 29, 32, 2, INK); p.rect(44, 28, 32, 2, '#fff4e0'); p.rect(47, 31, 2, 10, INK); p.rect(71, 31, 2, 10, INK); p.rect(49, 26, 9, 2, '#a8d0e8'); p.box(51, 23, 5, 3, '#e0a058', '#fff0c0'); p.rect(62, 24, 5, 4, '#e8705c'); p.rect(67, 25, 1, 2, '#e8705c'); steam(p, 63, 22, '#ffffff'); p.rect(71, 23, 3, 5, '#a8d0e8'); p.rect(72, 18, 1, 5, '#5c9c4c'); disc(p, 72, 17, 1, '#f490a4');
  p.rect(44, 5, 30, 1, INK); for (let i = 0; i < 6; i++) p.rect(46 + i * 5, 1 + (i & 1), 3, 4 - (i & 1), ['#e8705c', '#fff8e8', '#6ca88c', '#f0b04c', '#6c94c8', '#fff8e8'][i]!); p.box(56, 9, 9, 10, INK, '#fff8e8'); p.rect(57, 10, 7, 2, '#e8705c');
};
/** The child of the torch goes to school. The bag is nearly as large as the child, and the lunch box comes at the last moment. */
const school: Draw = (p, t) => {
  back(p, '#f8c0a8', '#b87860', 'dots'); p.box(3, 4, 17, 37, INK, '#8cc0b0'); p.rect(6, 8, 11, 12, '#b8dcd0'); p.rect(6, 23, 11, 14, '#7cb0a0'); p.rect(16, 21, 1, 3, '#ffe08c'); p.rect(24, 7, 13, 1, INK); for (const [x, c] of [[25, '#f0c84c'], [31, '#6c94c8']] as const) { p.rect(x, 8, 5, 9, c); p.rect(x - 1, 10, 1, 5, c); p.rect(x + 5, 10, 1, 5, c); }
  p.rect(62, 24, 16, 17, INK); p.rect(63, 25, 14, 16, '#c88c5c'); p.rect(63, 30, 14, 1, INK); p.rect(63, 35, 14, 1, INK); p.box(65, 18, 6, 6, '#ffffff', '#8cc4e8'); p.rect(73, 20, 3, 4, '#e8705c'); p.path([[74, 20], [73, 14], [76, 12]], '#5c9c4c'); p.box(45, 5, 11, 9, INK, '#fff4d0'); disc(p, 50, 9, 2, '#f0a04c');
  const u = (t / (BAR * 2)) % 1, given = u > 0.45, hop = given && u < 0.75 ? [0, 2, 0, 2][Math.floor((u - 0.45) * 16) % 4]! : 0, give = soft(ramp(u, 0.15, 0.4)) * (given ? 1 - soft(ramp(u, 0.5, 0.65)) : 1), mum = person(p, 55, FEET, other(1433, '#f8c0a8'), { way: 'left', lean: 1 + give, on: [[50 - give * 8, 25], null], eyes: 'happy', mouth: 'smile', late: true });
  const x = 33, y = FEET - hop, kid = person(p, x, y, PUPIL, { way: 'right', on: given ? [[x + 6, y - 9], null] : [[x + 7, y - 14], [x + 6, y - 13]], eyes: 'happy', mouth: hop ? 'o' : 'smile', late: true }); p.box(x - 11, y - 17, 9, 11, INK, '#d8485c'); p.rect(x - 10, y - 16, 7, 4, '#f07080'); p.dot(x - 7, y - 11, '#ffe08c'); kid.arms();
  const [bx, by] = given ? [x + 5, y - 8] : [48 - give * 8, 24]; p.box(bx, by, 7, 5, INK, '#8cc4e8'); p.rect(bx + 3, by, 1, 5, '#ffffff'); mum.arms();
};
/** The cat that waited at the door for the whole night. Somebody came home, and there is a warm place on the floor. */
const home: Draw = (p, t) => {
  back(p, '#c8b4e4', '#a88c94', 'stripes'); p.box(62, 4, 15, 36, INK, '#a888b8'); p.rect(65, 8, 9, 11, '#c0a4cc'); p.rect(65, 22, 9, 13, '#9878a8'); p.rect(64, 21, 1, 3, '#ffe08c'); p.rect(56, 6, 1, 8, INK); p.rect(53, 8, 6, 13, '#e8a45c'); p.rect(55, 7, 3, 2, '#e8a45c');
  p.rect(3, 14, 22, 1, INK); for (let i = 0; i < 8; i++) p.rect(4 + i * 2, 8 + (i % 3), 2, 6 - (i % 3), ['#e8705c', '#fff8e8', '#6c94c8', '#f0b04c', '#6ca88c', '#d88cb0', '#fff8e8', '#6c94c8'][i]!); p.rect(5, 21, 18, 12, '#5c4c64'); p.rect(7, 23, 14, 8, '#8c98b8'); p.line(9, 30, 15, 24, '#c8d4ec', 2); p.rect(3, 33, 22, 7, '#a87860'); p.rect(3, 33, 22, 1, '#d8a888');
  // the light lies on the floor, and the cat lies in it. Its tail goes up and down
  p.poly([[27, 34], [56, 34], [50, 42], [18, 42]], '#ffe8a0'); const b = p.beat(6, 1.4), pet = p.beat(4, 2), me = person(p, 51, 41, other(1421, '#c8b4e4'), { way: 'left', sit: 1, nod: 1, eyes: 'happy', mouth: 'smile', on: [[41 - (pet & 1) * 2, 33 + (pet > 2 ? 1 : 0)], null], late: true });
  const c = '#3c2c48'; p.rect(27, 37, 16, 4, c); p.rect(29, 36, 12, 1, c); p.rect(22, 34, 6, 6, c); p.dot(22, 33, c); p.dot(27, 33, c); p.dot(23, 37, '#ffe08c'); p.dot(26, 37, '#ffe08c'); p.path([[43, 39], [46, 38], [47, 36 - (b < 2 ? b : b === 2 ? 1 : 0)]], c); p.rect(24, 40, 4, 1, c); me.arms(); if ((t * 0.6) % 2 < 1) { const u = (t * 0.6) % 1, y = Math.round(29 - u * 8); p.dot(29, y, '#f07088'); p.dot(31, y, '#f07088'); p.rect(29, y + 1, 3, 1, '#f07088'); p.dot(30, y + 2, '#f07088'); }
};
export interface Lamp { /** 1 while the lamp is on. */ on: number; pull: number; /** 0 to 1: the sun in the room. */ sun: number; wave: boolean }
/** The room of the lamp: a table with a cold cup, a book that is read to its end, and somebody who was awake too. */
function lampRoom(p: Hand, _t: number, o: Lamp) {
  const wall = mix(mix('#5c5488', '#8c7cb4', 0.4 * (1 - o.on)), '#d8c4dc', o.sun), glows = o.on > 0; back(p, wall, mix('#4c4070', '#b08c9c', o.sun), 'boards'); p.rect(48, 6, 27, 1, INK); for (let i = 0; i < 9; i++) p.rect(49 + i * 3, 1 + (i % 2), 2, 5 - (i % 2), ['#d87464', '#e8dcc0', '#6c94b8', '#e0a850', '#749c84', '#a884b0', '#e8dcc0', '#d87464', '#6c94b8'][i]!); p.box(51, 11, 10, 12, INK, '#8cb4d0'); p.poly([[52, 22], [55, 16], [59, 22]], '#6ca088'); p.box(66, 13, 7, 7, INK, '#fff4d8');
  if (glows) haze(p, 0, 0, RW, RH, '#ffd880', (x, y) => 1.3 - hypot(x - 22, (y - 12) * 1.2) / 27);   else if (o.sun > 0) shade(p, 0, 0, RW, RH, '#fff0b8', 0.5 * o.sun, (x, y) => { const s = x + y * 0.7; return (s > 50 && s < 72) || (s > 77 && s < 88); });
  p.rect(22, 0, 1, 6, INK); p.rect(19, 6, 7, 1, '#e8705c'); p.rect(17, 7, 11, 2, '#e8705c'); p.rect(16, 9, 13, 1, '#a84850'); p.rect(20, 10, 5, 1, glows ? '#ffffff' : '#c8b8c8'); p.rect(21, 11, 3, 1, glows ? '#fffbe0' : '#a89cb0'); const cord = 15 + Math.round(o.pull * 4); p.rect(26, 10, 1, cord - 10, INK); p.dot(26, cord, '#ffe08c');
  const late = !o.wave && glows, me = person(p, 36, FEET, AWAKE, o.wave ? { way: 'front', hands: [null, [9 + p.beat(2, 3) * 3, 26 - p.beat(2, 3)]], eyes: 'happy', mouth: 'smile', late: true } : { way: 'left', on: [[late ? 27 : 28, cord + 1], null], nod: 0, late: true });
  p.rect(2, 30, 24, 2, INK); p.rect(2, 29, 24, 2, mix('#a87868', '#e8c09c', o.sun)); p.rect(4, 32, 2, 9, INK); p.rect(22, 32, 2, 9, INK); p.rect(5, 26, 10, 3, '#6c94b8'); p.rect(5, 26, 10, 1, '#ffffff'); p.rect(17, 25, 4, 4, '#fff4e0'); p.rect(21, 26, 1, 2, '#fff4e0'); me.arms(); p.rect(64, 34, 10, 7, '#c87460'); p.path([[69, 34], [65, 25]], '#6c9c64', 2); p.path([[69, 34], [70, 22]], '#548850', 2); p.path([[69, 34], [74, 27]], '#6c9c64', 2);
}

// ---- the rooms of the night in day light -------------------------------------------------------------------------------------
/** The wall that each of ROOMS has at night, to put another paper on it. '' is a room that only makes sense in the dark. */
const WALLS = ['#9cc8a0', '#e08a3c', '#f0dca0', '', '#f0b04c', '#1c4c64', '', '#d88c94', '', '#ecd49c', '#c8a0d8', '#4ca0a0', '#d8943c', '', '#a8cc88', '#c86c5c', '#e4b878', '#5c88c0', '#dcc864', '#e8a0b0', '#8cc4c8', '#b46c50', '#f0c8a0', '#7c9c84', '#5c6494', '#d8b060', '#b8c890', '#a8b8dc', '', '#f0b8b0', '#c8b0d0'];
const DAY = WALLS.flatMap((w, i) => (w ? [i] : [])), PAPERS = ['#f8c8a0', '#c8e0b8', '#fce8b8', '#f4bcc0', '#b8dcf0', '#dcc4ec', '#f8b4a0', '#a8d8d0', '#f8d89c', '#e0e4a8', '#fcd0c0', '#b8c4f0', '#ecb8d0', '#f0e4d4'] as const;
type Thing = 'pots' | 'washing' | 'quilt' | 'machine' | 'bicycle' | 'cat' | 'birds' | 'boots' | 'crates' | 'none';
type Out = 'stretch' | 'drink' | 'hang' | 'beat' | 'gaze' | 'sees' | 'hum' | 'wave' | 'water';
interface Flat { id: number; room: number | Draw; paper: string; flip: boolean; rail: 0 | 1 | 2 | 3 | 'none'; things: readonly [Thing, Thing]; out?: Out; cloth: string; lut: Map<number, number>; sunny: Map<number, number> }
const lutOf = (room: number | Draw, paper: string): Map<number, number> => {
  const m = new Map<number, number>(); m.set(abgr('#fff0b8'), abgr(paper)); m.set(abgr('#fffbe0'), abgr('#e4d8d0')); if (typeof room !== 'number') return m;
  const w = WALLS[room]!; m.set(abgr(w), abgr(paper)); m.set(abgr(mix(w, INK, 0.12)), abgr(mix(paper, '#a86478', 0.16))); m.set(abgr(mix(w, INK, 0.3)), abgr(mix(paper, '#a86478', 0.34))); return m;
};
const flatOf = (id: number, room: number | Draw, things: readonly [Thing, Thing], out?: Out, more: Partial<Flat> = {}): Flat => { const paper = more.paper ?? pickOf(PAPERS, hash(id, 301)); return { id, room, paper, flip: hash(id, 302) < 0.5, rail: Math.floor(hash(id, 303) * 4) as Flat['rail'], things, cloth: pickOf(CLOTHS, hash(id, 304)), ...(out && { out }), ...more, lut: lutOf(room, paper), sunny: new Map() }; };
const THINGS: readonly Thing[] = ['pots', 'washing', 'quilt', 'machine', 'bicycle', 'cat', 'birds', 'boots', 'crates', 'none', 'pots', 'washing', 'quilt'], OUTS: readonly Out[] = ['stretch', 'drink', 'hang', 'beat', 'gaze', 'hum', 'water'];
/** How many different flats each house has. */
const KINDS = [72, 24, 16] as const, BASE = [0, 72, 96] as const, ALL = 112;
const FLATS: readonly Flat[] = Array.from({ length: ALL }, (_, id) => {
  const i = Math.floor(hash(id, 305) * 13), out = hash(id, 306) < 0.3 ? pickOf(OUTS, hash(id, 307)) : undefined; return flatOf(id, DAY[(id * 7 + Math.floor(id / 12) * 3) % DAY.length]!, [THINGS[i]!, out ? 'none' : THINGS[(i + 1 + Math.floor(hash(id, 308) * 11)) % 13]!], out);
});
/** The flats that the view goes past, by house, column and floor. The rooms of the climb are here again, from the top down. */
const PLACED = new Map<string, Flat>(([
  [0, 0, 0, 27, ['none', 'crates'], 'sees', { flip: false }], [0, 1, 0, 22, ['quilt', 'none'], 'beat', { flip: false }], [0, 2, 0, 26, ['pots', 'none'], 'drink', {}], [0, 0, 1, 20, ['machine', 'birds'], undefined, {}], [0, 1, 1, 2, ['none', 'pots'], 'stretch', {}], [0, 2, 1, 19, ['bicycle', 'cat'], undefined, {}],
  [0, 0, 2, egg, ['pots', 'boots'], undefined, { flip: false, rail: 0 }], [0, 1, 2, school, ['none', 'machine'], undefined, { flip: false, rail: 0 }], [0, 2, 2, 7, ['washing', 'none'], 'hang', { flip: true, rail: 0 }],
  [0, 0, 3, 1, ['quilt', 'birds'], undefined, { flip: false, rail: 2 }], [0, 1, 3, home, ['boots', 'pots'], undefined, { flip: false, rail: 0 }], [0, 2, 3, 14, ['none', 'pots'], 'water', { flip: false, rail: 0 }],
  [0, 1, 4, 18, ['crates', 'cat'], undefined, { flip: false }], [0, 2, 4, 15, ['pots', 'quilt'], undefined, { rail: 2 }], [0, 0, 5, 16, ['pots', 'cat'], undefined, { flip: false, rail: 0 }], [0, 1, 5, 21, ['boots', 'machine'], 'stretch', {}],
  [1, 3, 2, 24, ['pots', 'machine'], undefined, { rail: 0 }], [1, 3, 1, 23, ['quilt', 'none'], 'hum', { rail: 0 }], [1, 3, 3, 25, ['none', 'pots'], 'hum', { rail: 0 }], [1, 3, 5, 12, ['bicycle', 'quilt'], undefined, { rail: 2 }], [1, 2, 4, 9, ['crates', 'washing'], undefined, { flip: false, rail: 0 }], [1, 2, 3, 29, ['cat', 'pots'], undefined, {}], [1, 2, 5, 11, ['machine', 'none'], 'gaze', { rail: 0 }],
] as [number, number, number, number | Draw, [Thing, Thing], Out | undefined, Partial<Flat>][]).map(([house, c, r, room, things, out, more], i) => [`${house} ${c} ${r}`, flatOf(400 + i, room, things, out, more)]));
/** The number of the flat in KINDS. Equal ones are far from each other. */
const kindAt = (house: number, c: number, r: number): number => { const n = HOUSES[house]!.cols, k = KINDS[house]!, rows = k / n, turnOf = Math.floor(r / rows); return BASE[house]! + ((r % rows) * n + ((c + turnOf * 5) % n)) % k; };
const placed = [...PLACED.entries()];
const flatAt = (house: number, c: number, r: number): Flat => PLACED.get(`${house} ${c} ${r}`) ?? FLATS[kindAt(house, c, r)]!;

/** A thing on a balcony in the morning. Its floor is at 55. */
function thing(p: Hand, what: Thing, x: number, t: number, seed: number, front: boolean) {
  const y = 55, b = p.beat(2, 1.5, seed);
  if ((what === 'cat' || what === 'birds' || what === 'quilt') !== front) return;
  if (what === 'pots') for (let i = 0; i < 3; i++) { const X = x + 1 + i * 7, w = p.beat(2, 1.2, i + seed); p.rect(X, y - 5, 6, 5, i & 1 ? '#e8885c' : '#c86850'); p.rect(X, y - 5, 6, 1, '#ffc090'); p.path([[X + 2, y - 5], [X + 1 + w, y - 11 - (i & 1) * 3]], '#5cac5c', 2); p.path([[X + 3, y - 5], [X + 5, y - 9]], '#3c8c54', 2); disc(p, X + 1 + w, y - 12 - (i & 1) * 3, 1, ['#fff0a0', '#f8788c', '#ffffff'][(i + seed) % 3]!); }
  else if (what === 'washing') { p.rect(5, 7, 94, 1, '#a08094'); for (let i = 0; i < 3; i++) { const X = x + 1 + i * 9, w = p.beat(3, 1.4, i + seed) - 1, c = ['#ffffff', '#f49098', '#8cc0e8', '#ffdc80'][(i + seed) % 4]!, d = mix(c, '#a08cc0', 0.4), kind = (i + seed) % 3; p.dot(X + 1, 6, '#e8705c'); p.dot(X + 5, 6, '#e8705c');
    if (kind === 0) { p.rect(X - 1, 8, 9, 4, c); p.rect(X + 1 + (w > 0 ? 1 : 0), 12, 5, 7, c); p.rect(X + 5 + (w > 0 ? 1 : 0), 10, 1, 9, d); } else if (kind === 1) { p.rect(X, 8, 7, 3, c); p.rect(X + (w < 0 ? -1 : 0), 11, 3, 10, c); p.rect(X + 4 + (w > 0 ? 1 : 0), 11, 3, 10, c); p.rect(X + 3, 9, 1, 3, d); } else { p.rect(X, 8, 7, 14 + w, c); p.rect(X, 18 + w, 7, 1, d); p.rect(X + 6, 8, 1, 14 + w, d); } } }
  else if (what === 'machine') { p.rect(x, y - 15, 21, 15, '#8c7c94'); p.rect(x + 1, y - 14, 19, 12, '#f4f0ec'); p.rect(x + 1, y - 14, 19, 1, '#ffffff'); disc(p, x + 8, y - 8, 5, '#9c94b0'); const a = held(t, 8) * 5; p.line(x + 8 - Math.cos(a) * 4, y - 8 - Math.sin(a) * 4, x + 8 + Math.cos(a) * 4, y - 8 + Math.sin(a) * 4, '#d8d4e0', 2); for (let i = 0; i < 4; i++) p.rect(x + 15, y - 12 + i * 2, 4, 1, '#b8b0c0'); }
  else if (what === 'bicycle') bicycle(p, x, y, '#5c5470', '#e84c5c', '#8c8498', '#5c4458', '#d8a868');
  else if (what === 'boots') { for (const X of [x + 4, x + 10]) { p.rect(X, y - 6, 3, 5, '#f8c848'); p.rect(X, y - 2, 5, 2, '#f8c848'); p.rect(X, y - 6, 3, 1, '#fff0b0'); } }
  else if (what === 'crates') { for (const [a, c, h] of [[0, '#d89868', 0], [1, '#7cb0d0', 0], [0, '#7cb0d0', 1]] as const) { const X = x + 1 + a * 11 + h * 4, Y = y - 8 - h * 8; p.rect(X, Y, 10, 8, '#80566c'); for (const j of [0, 3, 6]) p.rect(X, Y + j, 10, 2, c); } for (const a of [7, 10, 13]) disc(p, x + a, y - 18, 1, '#f8943c'); }
  else if (what === 'cat') { const c = pickOf(['#fff8f0', '#e8a058', '#5c4c64'], hash(seed, 9)), X = x + 4; p.rect(X, 39, 13, 4, c); p.rect(X + 1, 38, 11, 1, c); p.rect(X - 4, 36, 6, 5, c); p.dot(X - 4, 35, c); p.dot(X + 1, 35, c); p.dot(X - 3, 39, INK); p.dot(X, 39, INK); p.path([[X + 12, 41], [X + 15, 44], [X + 15, 48 + b]], c); }
  else if (what === 'birds') for (let i = 0; i < 3; i++) { const X = x + 3 + i * 6, h = p.beat(7, 3, i + seed) < 2 ? 1 : 0; p.rect(X - 2, 40, 5, 3, '#a87858'); p.rect(X - 1, 38 - h, 3, 4, '#a87858'); p.rect(X - 1, 41, 3, 2, '#fff0dc'); p.dot(X + (i & 1 ? 2 : -2), 39 - h, '#f8a040'); }
  else if (what === 'quilt') { const c = pickOf(['#f49cac', '#8cc4e8', '#fff4e0', '#a8dcb0'], hash(seed, 8)); p.rect(x - 2, 42, 25, 14 - b, mix(c, INK, 0.45)); p.rect(x - 1, 41, 23, 14 - b, c); for (let i = 0; i < 8; i++) p.rect(x + 1 + (i % 4) * 6, 44 + (i >> 2) * 5, 3, 2, mix(c, '#ffffff', 0.55)); p.rect(x - 1, 41, 23, 1, '#ffffff'); }
}
/** Somebody on the balcony. The rail comes over the legs. */
function outside(p: Hand, f: Flat, t: number) {
  const x = 74, y = 54, me = f.out === 'sees' ? GAZER : other(1500 + f.id, f.paper);
  if (f.out === 'stretch' || f.out === 'hum') perform(p, x, y, me, f.out); else if (f.out === 'wave') perform(p, x, y, me, 'wave'); else if (f.out === 'gaze') perform(p, x, y, me, 'gaze'); else if (f.out === 'drink') { perform(p, x, y, me, 'drink', 'left'); }
  else if (f.out === 'hang') { const b = p.beat(4, 1.6, f.id), w = p.beat(2, 1.2); p.rect(54, 8, 12, 15 + w, '#ffffff'); p.rect(54, 20 + w, 12, 1, '#b8a8d0'); p.rect(65, 8, 1, 15 + w, '#c8c0e0'); person(p, x, y, me, { way: 'left', on: [[67, 13 + (b === 1 ? 2 : 0)], [70, 12]], eyes: 'happy' }); p.rect(82, 48, 13, 7, '#d8a868'); p.rect(83, 46, 11, 3, '#8cc0e8'); }
  else if (f.out === 'beat') { const b = p.beat(4, 3, f.id), hit = b === 1, a = hit ? [48, 41] : [62, 22]; person(p, x, y, me, { way: 'left', lean: hit ? 2 : 0, on: [[65, hit ? 33 : 25], null], eyes: hit ? 'shut' : undefined, mouth: hit ? 'o' : undefined }); p.line(65, hit ? 33 : 25, a[0]!, a[1]!, '#d8a058'); p.rect(a[0]! - 5, a[1]! - 2, 8, 4, '#d8a058'); if (b === 2) for (let i = 0; i < 5; i++) p.dot(36 + i * 3, 36 - (i % 3) * 2, '#ffffff'); }
  // the boy who folds planes sees the one of Rin go past, and waves to it
  else if (f.out === 'sees') { const b = p.beat(2, 3); person(p, x, y, me, { way: 'right', on: [[x + 8 + b * 2, 27 - b], null], eyes: 'happy', mouth: 'o' }); }
  else if (f.out === 'water') { const b = p.beat(2, 3); person(p, x - 14, y, me, { way: 'right', nod: 1, eyes: 'happy', on: [[x - 6, 38], null] }); p.rect(x - 6, 36, 7, 6, '#5c9cd0'); p.path([[x + 1, 40], [x + 5, 36]], '#5c9cd0', 2); for (let i = 0; i < 5; i++) p.dot(x + 6 + (i >> 1), 37 + ((i * 3 + b * 2) % 9), '#d8f4ff'); }
}
/** Curtains that hang down over the window. `open` 0 is closed, and 1 leaves a strip on each side. */
function curtains(p: Hand, cloth: string, open: number, t: number, seed: number) {
  const half = Math.round(40 - 31 * open), fold = mix(cloth, '#a05c74', 0.35), light = mix(cloth, '#fff8e0', 0.45), w = open > 0.4 ? p.beat(3, 1.2, seed) - 1 : 0;
  for (const s of [0, 1]) for (let i = 0; i < half; i++) { const x = s ? RW - 1 - i : i, tail = open > 0.4 ? Math.round((i / half) * w) : 0, c = i % 5 === 0 ? fold : i % 5 === 3 ? light : cloth; p.rect(x, 0, 1, RH - (i & 1), c); if (tail) p.rect(x + (s ? -1 : 1), 26, 1, 14, c); }
  p.rect(0, 0, RW, 1, mix(cloth, INK, 0.5));
}
const lift = (v: number, k: number, [r, g, b]: readonly [number, number, number]) => (0xff000000 | (Math.round(((v >> 16) & 255) * (1 - k) + b * k) << 16) | (Math.round(((v >> 8) & 255) * (1 - k) + g * k) << 8) | Math.round((v & 255) * (1 - k) + r * k)) >>> 0;
const AIR = [255, 236, 208] as const, SUN = [255, 236, 156] as const, old = new Uint32Array(RW * RH);
/** The dots of a room in the day: another paper, lamps off, more air, and the sun that comes in from the right. */
function inDay(p: Hand, f: Flat) {
  p.each(0, 0, RW, RH, (v, x, y) => (old[y * RW + x] = v)); p.each(0, 0, RW, RH, (_v, x, y) => {
    const v = old[y * RW + (f.flip ? RW - 1 - x : x)]!, s = x + y * 0.7, sun = (s > 46 && s < 64) || (s > 68 && s < 80), memo = sun ? f.sunny : f.lut; let c = memo.get(v);
    // (dark dots stay dark in the sun, so that the people keep their lines)
    if (c === undefined) { const own = f.lut.get(v), bright = ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 255; c = sun ? lift(own ?? v, 0.06 + 0.4 * bright ** 1.6, SUN) : lift(v, 0.03 + 0.14 * bright, AIR); memo.set(v, c); } return c;
  });
}
/** One flat with its corner at (x, y). `open` is how far its curtains are open. With `mask` the dots behind the glass get half of the alpha,
 *  so that the GPU can close the curtains. `inside` draws a room of its own, without the light of the day. */
function bay(p: Hand, x: number, y: number, house: number, c: number, f: Flat, t: number, open = 1, mask = false, inside?: () => void, out?: () => void, front?: () => void, high = 37) {
  if (x >= W || y >= H || x <= -BAY || y <= -FLOOR) return; const m = HOUSES[house]!.paint;
  p.within(x, y, BAY, FLOOR, () => {
    p.rect(0, 0, BAY, FLOOR, m.wall); for (let i = 0; i < 5; i++) { const a = hash(i, f.id, 1) * 100, h = 6 + hash(i, f.id, 2) * 30; haze(p, a, 3, 3, Math.ceil(h), m.low, (_x, j) => 0.7 - (j / h) * 0.6); }
    haze(p, 0, 0, BAY, 9, m.under, (_x, j) => 1.1 - j / 8); p.rect(0, 0, BAY, 1, m.line);
    p.box(9, 4, 86, 48, m.line, m.top); p.rect(11, 6, 82, 44, m.line);
    p.within(12, 7, RW, RH, () => {
      if (inside) inside(); else { if (typeof f.room === 'number') ROOMS[f.room]!(p, { t, hit: Infinity, z: -9 }); else f.room(p, t); inDay(p, f); }
      if (mask) p.each(0, 0, RW, RH, (v) => (v & 0xffffff) | 0x80000000);
      if (!inside) curtains(p, f.cloth, open, t, f.id);
      // the glass slides behind the other pane, and the sky is in it
      const s = 40; if (!out) p.rect(s, 0, 2, RH, m.top); if (!out) p.rect(s + 2, 0, 1, RH, m.line); if (!out) for (const [a, n, h] of [[8, 3, 15], [14, 1, 11]] as const) for (let j = 0; j < h; j++) p.rect(s - a - (j >> 1), j + 2, n, 1, '#ffffff');
    });
    p.rect(0, 51, BAY, 4, m.under); p.rect(8, 52, 88, 3, mix(m.under, '#fff0c0', 0.4)); f.things.forEach((w, i) => thing(p, w, i ? 74 : 8, t, f.id + i, false)); if (f.out) outside(p, f, t);
    // (for the GPU: what is behind Rin has three quarters of the alpha, and the rail that is in front of her has all of it)
    if (mask && out) p.each(0, 0, BAY, FLOOR, (v) => (v >>> 24 === 255 ? ((v & 0xffffff) | 0xc0000000) >>> 0 : v)); out?.();
    p.rect(0, 55, BAY, 5, m.slab); p.rect(0, 55, BAY, 1, '#ffffff'); p.rect(0, 58, BAY, 1, m.low); p.rect(0, 59, BAY, 1, m.line);
    // a high rail: its top bar is at the chest of somebody who stands behind it
    const railed = f.rail !== 'none'; if (railed) for (let i = 7; i < 98; i += f.rail ? 15 : 5) p.rect(i, high, 1, 55 - high, m.rail);
    if (f.rail === 1) { p.rect(6, 46, 92, 9, m.low); p.rect(6, 46, 92, 1, m.top); for (let i = 10; i < 94; i += 12) { p.rect(i, 48, 8, 2, m.under); p.rect(i, 51, 8, 2, m.under); } } else if (f.rail === 2) { haze(p, 7, 46, 90, 8, '#b0e0e8', () => 0.7); p.rect(6, 45, 92, 1, m.rail); } else if (f.rail === 3) { for (let i = 0; i < 92; i++) { p.dot(6 + i, 46 + (i % 8), m.rail); p.dot(6 + i, 46 + ((800 - i) % 8), m.rail); } p.rect(6, 45, 92, 1, m.rail); }
    if (railed) { p.rect(5, high, 94, 2, m.rail); p.rect(5, high, 94, 1, m.top); } p.within(0, high - 43, BAY, FLOOR + 43 - high, () => f.things.forEach((w, i) => thing(p, w, i ? 74 : 8, t, f.id + i, true))); front?.();
    // the wall between two balconies, and the drain on each third one
    p.rect(0, 1, 4, 54, m.wall); p.rect(3, 1, 1, 54, m.low); p.rect(4, 1, 1, 54, m.line); p.rect(100, 1, 4, 54, mix(m.wall, '#ffffff', 0.4)); p.rect(99, 1, 1, 54, m.line);
    if (c % 3 === 0) { p.rect(0, 0, 5, FLOOR, m.line); p.rect(1, 0, 3, FLOOR, m.under); p.rect(1, 0, 1, FLOOR, m.top); p.rect(0, 14, 6, 2, m.rail); p.rect(0, 44, 6, 2, m.rail); }
  });
}
const HER_FLAT = flatOf(440, 0, ['pots', 'boots'], undefined, { rail: 0 }), LAMP_FLAT = flatOf(441, 0, ['none', 'pots'], undefined, { rail: 0 });
/** Her flat with an empty veranda, for the view that goes through its rail. */
const HER_BARE: Flat = { ...HER_FLAT, rail: 'none', things: ['none', 'none'] };
/** A page of her room four times as small, as it is behind her window. */
export function quarterOf(page: Uint32Array): Uint32Array {
  const out = new Uint32Array(RW * RH); for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { let r = 0, g = 0, b = 0; for (let i = 0; i < 16; i++) { const v = page[(y * 4 + (i >> 2)) * W + x * 4 + (i & 3)]!; r += (v & 255) ** 2; g += ((v >> 8) & 255) ** 2; b += ((v >> 16) & 255) ** 2; } out[y * RW + x] = (0xff000000 | (Math.round(Math.sqrt(b / 16)) << 16) | (Math.round(Math.sqrt(g / 16)) << 8) | Math.round(Math.sqrt(r / 16))) >>> 0; } return out;
}
/** The rail of her veranda is at the chest of Rin, who is taller than the people here. The ribbon is tied to it. */
const HER_RAIL = 31;
function tied(p: Hand, t: number) { const x = 30, y = HER_RAIL + 1, s = held(t, 8); for (const [a, n] of [[-1, 15], [1, 19]] as const) for (let j = 0; j < n; j++) { const X = x + a * 2 + Math.round((j / n) * (3 * a + 5 * Math.sin(s * 2.4 + j * 0.4 + a))); p.rect(X, y + j, 2, 1, '#ffffff'); p.dot(X + 2, y + j, '#c8a8c8'); } knot(p, x, y + 3, '#ffffff', '#c8a8c8'); }
/** What is not the same all the time, for `near`. */
export interface Now { lamp: Lamp; /** Draws on her closed curtains, 80 x 42 dots. */ curtain?: (p: Hand) => void; /** With it her window is open, and this room of 80 x 42 dots is behind it. */ room?: Uint32Array; /** Who stands on her veranda, in dots of the flat. */ veranda?: (p: Hand) => void }
function special(p: Hand, x: number, y: number, t: number, who: 'her' | 'lamp', now: Now) {
  if (who === 'lamp') bay(p, x, y, LAMP.house, LAMP.c, LAMP_FLAT, t, 1, false, () => lampRoom(p, t, now.lamp));
  else bay(p, x, y, HERS.house, HERS.c, HER_FLAT, t, 1, false, () => { const { room } = now; if (room) p.each(0, 0, RW, RH, (_v, i, j) => room[j * RW + i]!); curtains(p, HER_CLOTH, room ? 1 : 0, t, 3); now.curtain?.(p); }, () => now.veranda?.(p), () => tied(p, t), HER_RAIL);
}

// ---- the roofs ----------------------------------------------------------------------------------------------------------------
const ROOF_H = 72;
/** What stands on the roof of a house, over y 0. `x0` is where the page is in the world. The things are those that were black at 0:05. */
function roof(p: Hand, house: number, x0: number, y0: number, t: number) {
  const h = HOUSES[house]!, m = h.paint, w = h.cols * BAY, base = h.top * FLOOR - y0, X = (x: number) => h.x + x - x0; if (base <= 0 || base > H + ROOF_H) return;
  const box = (x: number, y: number, bw: number, bh: number, c: string) => { p.rect(X(x) - 1, base + y - 1, bw + 2, bh + 1, m.line); p.rect(X(x), base + y, bw, bh, c); p.rect(X(x), base + y, bw, 1, '#ffffff'); p.rect(X(x) + bw - 5, base + y + 1, 5, bh - 1, mix(c, '#fff4c0', 0.6)); };
  for (let i = 0; i <= w; i += 13) p.rect(X(i), base - 15, 1, 12, m.rail); p.rect(X(0), base - 16, w, 2, m.rail); p.rect(X(0), base - 16, w, 1, m.top);
  if (house === 0) {
    // the tank, the house of the stairs, washing, the garden, and aerials
    for (const o of [26, 700]) { for (const a of [2, 22, 42]) p.rect(X(o + a), base - 18, 3, 18, m.under); box(o, -56, 48, 38, '#b8d4e0'); p.rect(X(o), base - 46, 48, 1, '#8cb0c4'); p.rect(X(o), base - 30, 48, 1, '#8cb0c4'); for (let j = 0; j < 9; j++) p.rect(X(o + 52), base - 54 + j * 6, 6, 1, m.rail); p.rect(X(o + 52), base - 56, 1, 56, m.rail); p.rect(X(o + 58), base - 56, 1, 56, m.rail); }
    box(236, -44, 66, 44, m.wall); p.rect(X(250), base - 32, 18, 32, m.line); p.rect(X(251), base - 31, 16, 31, '#8cb8b0'); p.rect(X(264), base - 18, 1, 4, '#ffe08c'); p.rect(X(278), base - 32, 16, 12, m.line); p.rect(X(279), base - 31, 14, 10, '#a8d8f4'); box(960, -40, 60, 40, m.wall);
    for (const [a, b] of [[100, 226], [340, 520], [800, 940]] as const) { p.rect(X(a), base - 34, 2, 34, m.rail); p.rect(X(b), base - 34, 2, 34, m.rail); p.t = t; washingOn(p, (u) => [X(a + (b - a) * u), base - 33 + Math.round(4 * u * (1 - u) * 3)], Math.floor((b - a) / 22), ['#ffffff', '#f49098', '#8cc0e8', '#ffdc80', '#ffffff'], a, 2); p.path([[X(a), base - 34], [X((a + b) / 2), base - 31], [X(b), base - 34]], m.line); }
    for (let i = 0; i < 9; i++) { const x = 560 + i * 14; p.rect(X(x), base - 8, 10, 8, '#c86850'); p.path([[X(x + 5), base - 8], [X(x + 3 + (i % 3)), base - 16 - (i % 4) * 3]], '#5cac5c', 3); disc(p, X(x + 3 + (i % 3)), base - 18 - (i % 4) * 3, 2, ['#f8788c', '#fff0a0', '#ffffff'][i % 3]!); }
    for (const [x, n] of [[322, 5], [640, 4], [1080, 6], [1180, 5]] as const) { p.rect(X(x), base - 62, 1, 62, m.line); for (let i = 0; i < n; i++) p.rect(X(x) - 9 + i, base - 61 + i * 4, 19 - i * 2, 1, m.line); }
  } else { box(house === 1 ? 250 : 60, -40, 56, 40, m.wall); for (const x of [40, 180, 360]) { p.rect(X(x), base - 54, 1, 54, m.line); for (let i = 0; i < 4; i++) p.rect(X(x) - 8 + i, base - 53 + i * 4, 17 - i * 2, 1, m.line); } for (let i = 0; i < 6; i++) { const x = 100 + i * 14; disc(p, X(x), base - 8, 5, i & 1 ? '#7cbc6c' : '#5ca45c'); } }
  p.rect(X(-4), base - 4, w + 8, 4, m.slab); p.rect(X(-4), base - 4, w + 8, 1, '#ffffff'); p.rect(X(-4), base - 1, w + 8, 1, m.line);
}

/** The world with the point (x0, y0) of it in the corner of the page, one dot for one dot. The sky must be there before. */
export function near(p: Hand, t: number, x0: number, y0: number, now: Now): void {
  p.t = t; x0 = Math.round(x0); y0 = Math.round(y0);
  HOUSES.forEach((h, house) => { const a = Math.max(0, Math.floor((x0 - h.x) / BAY)), b = Math.min(h.cols - 1, Math.floor((x0 + W - h.x) / BAY)); if (a > b) return; roof(p, house, x0, y0, t);
    for (let r = Math.max(h.top, Math.floor(y0 / FLOOR)); r * FLOOR < y0 + H; r++) for (let c = a; c <= b; c++) { const x = h.x + c * BAY - x0, y = r * FLOOR - y0; if (house === HERS.house && c === HERS.c && r === HERS.r) special(p, x, y, t, 'her', now); else if (house === LAMP.house && c === LAMP.c && r === LAMP.r) special(p, x, y, t, 'lamp', now); else bay(p, x, y, house, c, flatAt(house, c, r), t); } });
  // the edges of the lane: the houses have a side
  for (const [x, w, c] of [[-6, 6, '#c89c98'], [-LANE, 5, '#fff6e8']] as const) if (x - x0 > -w && x - x0 < W) for (let y = Math.max(0, (x > -20 ? 0 : FLOOR) - y0); y < H; y++) p.rect(x - x0, y, w, 1, (y + y0) % FLOOR > 54 ? mix(c, INK, 0.25) : c);
}

// ---- the same world on the GPU ----------------------------------------------------------------------------------------------------
const COLS = 20, ROWS = 24, ROOF_X = -520, ROOF_W = 2280;
/** One view of the world. (x, y) is the point in the middle of the picture, and `s` is how many dots of the page one dot of the facade has. */
export interface StreetView { t: number; x: number; y: number; s: number; /** How far down the sun has come (`sunAt`), and where the band of light is. */ sun: number; band: number; /** Her curtains, 0 closed to 1 open. At 0.775 a strip of cloth is on each side, as in `near`. Behind them is the page `room`. */ open: number; /** True shows the page `rin` in her window, behind the rail. */ rin?: boolean; /** True until somebody switches the lamp off. */ lamp: boolean }

/** The sizes of the view between which the rail of her veranda gets clear. */
const CLEAR = [1.02, 2.1] as const, f1 = (n: number) => n.toFixed(3);
const FRAG = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uFlats; uniform sampler2D uCells, uRoof, uSky, uPage, uRoom, uRin; uniform vec3 uCam, uCloth[9]; uniform float uSun, uBand, uOpen, uT, uLampOff, uWho;
uniform vec3 uGold, uShade, uFold;
// dupe-ok an 8 x 8 pattern (that of the engine is 4 x 4)
float bayer(ivec2 c) { int n = 0; for (int i = 0; i < 3; i++) { int x = (c.x >> i) & 1, y = (c.y >> i) & 1; n += ((x ^ y) * 2 + y) << (2 * (2 - i)); } return (float(n) + 0.5) / 64.0; }
/** The point q of a drawing in its dots. A dot that is larger than a sample is a hard square, and of small ones it is the mean. */
vec2 hard(vec2 q, float n) { return floor(q) + 0.5 + (fract(q) - 0.5) * smoothstep(0.6, 1.2, n); }
vec4 page(sampler2D s, vec2 q, vec2 size, float n) { q = hard(q, n); return textureGrad(s, q / size, vec2(n * 0.5 / size.x, 0.0), vec2(0.0, n * 0.5 / size.y)); }
vec3 world(vec2 d) {
  vec2 q = uCam.xy + (d - vec2(160.0, 90.0)) / uCam.z; float n = 1.0 / uCam.z / 6.0, grain = bayer(ivec2(floor(d))); vec3 sky = texture(uSky, vec2(d.x / 320.0, 1.0 - d.y / 180.0)).rgb;
  float x0 = 0.0, top = 0.0; int col = 0, cols = 12;
  if (q.x < ${-LANE}.0) { x0 = ${HOUSES[1]!.x}.0; top = ${HOUSES[1]!.top * FLOOR}.0; col = 12; cols = 4; } else if (q.x > ${HOUSES[2]!.x - 4}.0) { x0 = ${HOUSES[2]!.x}.0; top = ${HOUSES[2]!.top * FLOOR}.0; col = 16; cols = 4; }
  float v = q.y - q.x * 0.25 + 312.0, see = 0.0; vec3 a, room = vec3(0.0); float x = q.x - x0;
  if (q.y < top) { if (q.y < top - ${ROOF_H}.0) return sky; vec4 r = page(uRoof, vec2(q.x - ${ROOF_X}.0, q.y - top + ${ROOF_H}.0), vec2(${ROOF_W}.0, ${ROOF_H}.0), n); if (r.a < 0.4) return sky; a = r.rgb / r.a; }
  else {
    int c = int(floor(x / ${BAY}.0)), row = int(floor(q.y / ${FLOOR}.0)); if (c < 0 || c >= cols) return sky; vec2 f = vec2(x - float(c) * ${BAY}.0, q.y - float(row) * ${FLOOR}.0); vec4 cell = texelFetch(uCells, ivec2(col + c, row), 0); int kind = int(cell.r * 255.0 + 0.5), cloth = int(cell.g * 255.0 + 0.5); bool her = cloth == 8, fixedOpen = cell.b > 0.9; if (fixedOpen) kind += int(uLampOff);
    vec2 uv = hard(f, n) / vec2(${BAY}.0, ${FLOOR}.0), dx = vec2(n * 0.5 / ${BAY}.0, 0.0), dy = vec2(0.0, n * 0.5 / ${FLOOR}.0); vec4 s = textureGrad(uFlats, vec3(uv, float(kind * 2 + (her ? 0 : int(floor(uT * 1.4 + cell.a * 8.0)) & 1))), dx, dy); a = s.rgb;
    // the curtains open when the sun has come to the window
    vec2 mid = vec2(x0 + (float(c) + 0.5) * ${BAY}.0, (float(row) + 0.5) * ${FLOOR}.0); float open = her ? uOpen : fixedOpen ? 1.0 : cell.b > 0.4 ? 0.0 : clamp((uSun - (mid.y - mid.x * 0.25 + 312.0) - cell.a * 70.0) / 60.0, 0.0, 1.0), behind = clamp((1.0 - s.a) * 2.0, 0.0, 1.0), side = abs(f.x - 52.0);
    if (her) {
      // her window is open: the page of her room, the cloth at its sides, the things on the veranda, Rin, and the rail. The view goes
      // through the rail, so all that stands on the veranda gets clear before it is there, and keeps its place (the director: as in video games).
      // The sill under the window does the same a moment later. The room has its own light, so it goes over the shade of the morning
      float gone = smoothstep(${f1(CLEAR[0])}, ${f1(CLEAR[1])}, uCam.z), sill = smoothstep(2.3, 3.5, uCam.z); vec2 r = f - vec2(12.0, 7.0); bool wide = r.x >= 0.0 && r.x < 80.0 && r.y >= 0.0, hole = wide && r.y < 42.0;
      vec3 clear = gone > 0.0 ? textureGrad(uFlats, vec3(uv, float((kind + 3) * 2)), dx, dy).rgb : a; bool veil = side > open * 40.0, thing = s.a > 0.62;
      if (wide && r.y < 45.0) {
        if (veil) { float w = fract((r.x < 40.0 ? r.x : 79.99 - r.x) / 5.0) * 5.0; room = w < 1.0 ? mix(uCloth[8], uFold, 0.35) : w >= 3.0 && w < 4.0 ? mix(uCloth[8], vec3(1.0), 0.3) : uCloth[8]; if (hole) clear = room; else clear = mix(clear, room, sill); }
        else { vec2 q4 = hard(r * 4.0, n * 4.0) / vec2(320.0, 180.0); room = textureGrad(uRoom, vec2(q4.x, 1.0 - q4.y), vec2(n * 2.0 / 320.0, 0.0), vec2(0.0, n * 2.0 / 180.0)).rgb; see = hole ? (thing ? gone : 1.0) : sill; }
      }
      if (hole && !thing) a = clear; else if (!hole || veil) a = mix(a, clear, gone);
      if (uWho > 0.5 && s.a < 0.87) { vec4 who = textureLod(uRin, vec2(d.x / 320.0, 1.0 - d.y / 180.0), 0.0); if (who.a > 0.5) return who.rgb; }
      if (see >= 1.0) return room;
    } else if (side > open * 40.0) { float w = fract(f.x / 5.0) * 5.0; vec3 k = mix(uCloth[cloth], uFold, w < 1.0 ? 0.35 : 0.0); a = mix(a, w > 3.0 && w < 4.0 ? mix(k, vec3(1.0), 0.3) : k, behind); }
    if (fixedOpen) { vec2 r = f - vec2(12.0, 7.0); if (r.x > 0.0 && r.x < 80.0 && r.y > 0.0 && r.y < 40.0) return a * 1.05; }
  }
  // the shade of the morning is violet. The sun has an edge of dots, and in front of it goes a band of light in three steps
  float sunny = step(grain * 46.0, uSun - v); vec3 c = mix(a * uShade + vec3(0.012, 0.008, 0.035), a * vec3(1.05, 1.0, 0.93), sunny);
  float far = uBand - v - grain * 90.0; if (far > 0.0 && far < 330.0) { float k = floor((1.0 - far / 330.0) * 3.0 + grain * 0.9) / 3.0; c = mix(c, uGold, 0.62 * k); }
  return mix(c, room, see);
}
void main() {
  vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0); vec4 top = texture(uPage, vUv); if (top.a > 0.5) { fragColor = vec4(top.rgb, 1.0); return; }
  vec3 sum = vec3(0.0); for (int i = 0; i < 4; i++) sum += world(d + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0); fragColor = vec4(sum / 4.0, 1.0);
}`;
function sheet(dots: Uint32Array, w: number, h: number, flat: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(dots.buffer), w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.colorSpace = THREE.SRGBColorSpace; t.flipY = !flat; t.magFilter = flat ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = flat ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; t.generateMipmaps = flat; t.needsUpdate = true; return t;
}

export class Street {
  /** What is behind the houses, what is in her window, and Rin in dots of the picture. The caller draws them before `over`. */
  readonly sky = new Hand(); readonly room = new Hand(); readonly rin = new Hand();
  private skyTex = sheet(this.sky.dots, W, H, false); private rinTex = sheet(this.rin.dots, W, H, false); private roomTex: THREE.DataTexture;
  private pass: DotView<Record<string, THREE.Texture>>;
  constructor(ctx: SceneCtx) {
    const a = new Hand(), near = placed.map(([key], i) => [key, ALL + i] as const), names = new Map(near), her = ALL + near.length, lamp = her + 1, bare = lamp + 2, n = bare + 1, size = BAY * FLOOR, dots = new Uint32Array(size * n * 2);
    const keep = (o: number) => { for (let y = 0; y < FLOOR; y++) dots.set(a.dots.subarray(y * W, y * W + BAY), o + y * BAY); }, houseOf = (kind: number) => (kind < BASE[1] ? 0 : kind < BASE[2] ? 1 : 2);
    for (let i = 0; i < n; i++) for (const second of [0, 1]) {
      const t = (a.t = i * 0.37 + (second ? 0.6 : 0)), o = (i * 2 + second) * size;
      if (i === her) bay(a, 0, 0, HERS.house, HERS.c, HER_FLAT, t, 1, true, () => a.rect(0, 0, RW, RH, HER_CLOTH), () => {}, () => tied(a, t), HER_RAIL); else if (i === bare) bay(a, 0, 0, HERS.house, HERS.c, HER_BARE, t, 1, true, () => a.rect(0, 0, RW, RH, HER_CLOTH), () => {}); else if (i >= lamp) { const off = i > lamp; bay(a, 0, 0, LAMP.house, LAMP.c, LAMP_FLAT, t, 1, false, () => lampRoom(a, t, { on: off ? 0 : 1, pull: 0, sun: off ? 1 : 0, wave: off })); }
      else { const p = placed[i - ALL], house = p ? Number(p[0][0]) : houseOf(i); bay(a, 0, 0, house, i, p ? p[1] : FLATS[i]!, t, 1, true); } keep(o);
    }
    const flats = new THREE.DataArrayTexture(new Uint8Array(dots.buffer), BAY, FLOOR, n * 2); Object.assign(flats, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); ctx.renderer.initTexture(flats);
    const kinds = new Uint8Array(COLS * ROWS * 4); HOUSES.forEach((h, house) => { const col = [0, 12, 16][house]!; for (let r = 0; r < ROWS; r++) for (let c = 0; c < h.cols; c++) { const i = (r * COLS + col + c) * 4, isHer = house === HERS.house && c === HERS.c && r === HERS.r, isLamp = house === LAMP.house && c === LAMP.c && r === LAMP.r, late = !names.has(`${house} ${c} ${r}`) && hash(house, c, r) < 0.07; kinds[i] = isHer ? her : isLamp ? lamp : names.get(`${house} ${c} ${r}`) ?? kindAt(house, c, r); kinds[i + 1] = isHer ? 8 : CLOTHS.indexOf(flatAt(house, c, r).cloth as (typeof CLOTHS)[number]); kinds[i + 2] = isLamp ? 255 : late ? 128 : 0; kinds[i + 3] = Math.floor(hash(house, c, r, 5) * 255); } });
    const cells = new THREE.DataTexture(kinds, COLS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType); cells.needsUpdate = true;
    const tops = new Uint32Array(ROOF_W * ROOF_H); for (let x = 0; x < ROOF_W; x += W) HOUSES.forEach((h, house) => { a.dots.fill(0); roof(a, house, ROOF_X + x, h.top * FLOOR - ROOF_H, 0); for (let y = 0; y < ROOF_H; y++) for (let i = 0; i < W && x + i < ROOF_W; i++) { const v = a.dots[y * W + i]!; if (v) tops[y * ROOF_W + x + i] = v; } });
    this.roomTex = sheet(this.room.dots, W, H, false); this.roomTex.magFilter = THREE.LinearFilter; this.roomTex.minFilter = THREE.LinearMipmapLinearFilter; this.roomTex.generateMipmaps = true;
    this.pass = new DotView(ctx, FRAG, { uFlats: flats, uCells: cells, uRoof: sheet(tops, ROOF_W, ROOF_H, true), uSky: this.skyTex, uRoom: this.roomTex, uRin: this.rinTex }, { uPage: null, uCam: new THREE.Vector3(), uCloth: [...CLOTHS, HER_CLOTH].map((c) => new THREE.Color(c)), uFold: new THREE.Color('#a05c74'), uGold: new THREE.Color('#ffe49c'), uShade: new THREE.Vector3(0.36, 0.3, 0.56), uSun: 0, uBand: -1e4, uWho: 0, uOpen: 0, uT: 0, uLampOff: 0 });
  }
  over(page: THREE.Texture, v: StreetView): THREE.Texture {
    this.skyTex.needsUpdate = true; if (v.open > 0) this.roomTex.needsUpdate = true; if (v.rin) this.rinTex.needsUpdate = true;
    return this.pass.draw({ uPage: page, uCam: [v.x, v.y, v.s], uSun: v.sun, uBand: v.band, uWho: v.rin ? 1 : 0, uOpen: v.open, uLampOff: v.lamp ? 0 : 1, uT: v.t });
  }
  dispose() { this.pass.dispose(); }
}
/** Birds that cross the morning, `n` of them, in a loose group whose first one is at (x, y). */
export function flock(p: Hand, x: number, y: number, n: number, c: string) { for (let i = 0; i < n; i++) bird(p, Math.round(x - i * 9 - hash(i, 91) * 6), Math.round(y + (i & 1 ? 1 : -1) * i * 2.4 + Math.sin(p.t * 2 + i) * 1.5), c, i, true); }
