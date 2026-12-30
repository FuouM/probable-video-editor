// The place of the stairs in "Sleep", verse 2 (_sleep-stairs.ts): a shaft without an end, full of stairs, bridges and towers that stand in every
// way, and in its middle the loop that goes up for ever. The place goes down behind the loop by one step for each step on it.
import { abgr, blend } from '@pve/engine/dotpage';
import { played, struck } from './_midi';
import { H, W, clamp01, dither, hash, held, mix, turned, type Hand, type P2 } from './_sleep-kit';
import { Solid, STANDS, TONES, cellToDot, dotToCell, type Cell, type Sheet } from '@pve/engine/dotsolid';
import { thing, type Dress } from './_sleep-iso';
import { LAMB } from './_sleep-town';
import { hypot } from '@pve/engine/util';

// ---- the loop ---------------------------------------------------------------------------------------------------------------------------
/** Four flights: 9, 9, 3 and 3 steps, each one cell higher than the one before it. The 25th is on the 1st: 24 cells up are 24 cells back. */
const RUN = 4, WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const, FLIGHTS = [9, 9, 3, 3] as const, X0 = 110, Y0 = 60, DEEP = 7;
interface Tread { x: number; y: number; f: number; cell: Cell }
export const TREADS: readonly Tread[] = (() => { const out: Tread[] = []; let a = 0, b = 0; for (const [f, n] of FLIGHTS.entries()) for (let i = 0; i < n; i++) { const cell: Cell = [a * RUN, b * RUN, out.length], [x, y] = cellToDot(cell); out.push({ x: X0 + x, y: Y0 + y + RUN * 2, f, cell }); a += WAYS[f]![0]; b += WAYS[f]![1]; } return out; })();

// ---- the materials ----------------------------------------------------------------------------------------------------------------------
const enum M { Sand, Rose, Plum, Dark, Kick, Snare, Hat, Rail, Red, Teal, Green, Gold }
const DRESS: Dress = { stones: [M.Sand, M.Rose, M.Plum], glow: [M.Kick, M.Snare, M.Hat], roof: [M.Red, M.Teal, M.Gold], dark: M.Dark, rail: M.Rail, green: M.Green };
/** Top, left and right of each material: at night, and in the dusk. */
const NIGHT = [['#8478c0', '#54488c', '#3a3068'], ['#a070a8', '#644478', '#442c5c'], ['#6480bc', '#3e5088', '#2a3464'], ['#2c2254', '#241a48', '#1c143c'], ['#4c3c70', '#4c3c70', '#403264'], ['#4c3c70', '#4c3c70', '#403264'], ['#4c3c70', '#4c3c70', '#403264'], ['#b0a0d8', '#8478b4', '#685c98'], ['#b05c84', '#7c3c68', '#582a54'], ['#4c98a8', '#30687c', '#224c64'], ['#5c9484', '#3c6c68', '#2c5058'], ['#c09870', '#8c6860', '#644858']] as const;
const DUSK = [['#f8d4ac', '#b87890', '#784c80'], ['#f0b0a4', '#a85c7c', '#6c3c70'], ['#d8a8b8', '#8c6094', '#58407c'], ['#5c3868', '#48285c', '#3c2050'], ['#ffd890', '#ffd890', '#ffc078'], ['#ffd890', '#ffd890', '#ffc078'], ['#ffd890', '#ffd890', '#ffc078'], ['#fff0d0', '#d89c94', '#a8708c'], ['#e87464', '#b04c5c', '#7c3458'], ['#78a8a0', '#4c7888', '#3c5478'], ['#94b078', '#5c8468', '#446060'], ['#ffc460', '#d08850', '#985c54']] as const;
const HITS = [struck('kick', 101, 126), struck('snare', 101, 126), struck('hat', 101, 126)];
const lastHit = (list: readonly number[], t: number) => { let lo = 0, hi = list.length; while (lo < hi) { const q = (lo + hi) >> 1; if (list[q]! <= t) lo = q + 1; else hi = q; } return lo ? t - list[lo - 1]! : 9; };
/** The windows of the loop in the dusk: a dark room, and this light on a hit of its drum. They were bright all the time, so the drums did not show (the director: too
 *  faint). */
const DARK_ROOM = '#74405f', LAMP = '#fff3b4';
/** The colours of all materials: `day` 0 is night and 1 is dusk, and all of it goes to the colour `to` by `far`. A third of the windows lights up
 *  with the kick, a third with the snare, a third with the hats. */
function inks(t: number, day: number, to: string, far: number, lamps = 0.6, lamp = 0): Uint32Array {
  const out = new Uint32Array(NIGHT.length * TONES + 1); for (let m = 0; m < NIGHT.length; m++) for (let f = 0; f < 3; f++) {
    let c = mix(NIGHT[m]![f]!, DUSK[m]![f]!, day); if (m >= M.Kick && m <= M.Hat) c = mix(c, '#ffe6a0', Math.max(0.25, clamp01(1.25 - lastHit(HITS[m - M.Kick]!, t) * 3.4)) * (1 - day * 0.25)); const glows = m >= M.Kick && m <= M.Hat; const lit = glows ? clamp01(1.3 - lastHit(HITS[m - M.Kick]!, t) * 3) : 0; if (glows && lamp > 0) c = mix(c, mix(DARK_ROOM, LAMP, lit), lamp);
    for (let e = 0; e < 3; e++) out[m * TONES + f * 3 + e + 1] = abgr(mix(e === 0 || glows ? c : e === 1 ? mix(c, mix('#c8c0ff', '#fff0d0', day), f ? 0.42 : 0.5) : mix(c, mix('#140e34', '#3c1c50', day), 0.42), to, glows ? far * lamps * (1 - lamp * lit) : far));
  } return out;
}
/** Fog (the director: for depth, and so that the place behind the loop is quiet): the further away a dot is, the more it has the colour of the air. In FOG
 *  steps, from `thin` for the nearest things to `thick` for the ones far down. */
const FOG = 6, fogged = (t: number, day: number, air: string, thin: number, thick: number) => Array.from({ length: FOG }, (_, i) => inks(t, day, air, thin + ((thick - thin) * i) / (FOG - 1), 0.9));
/** The step of the fog for each dot of a sheet. */
const range = ({ ink, near }: Sheet): P2 => { let lo = 1e9, hi = -1e9; for (let i = 0; i < ink.length; i++) if (ink[i]) { lo = Math.min(lo, near[i]!); hi = Math.max(hi, near[i]!); } return [lo, hi]; };
function depths({ ink, near }: Sheet, [lo, hi]: P2): Uint8Array { return Uint8Array.from(ink, (v, i) => (v ? Math.min(FOG - 1, Math.floor(((hi - near[i]!) / (hi - lo)) * FOG)) : 0)); }

// ---- the sheets -------------------------------------------------------------------------------------------------------------------------
interface Walk { x: number; y: number; dx: number; dy: number; steps: number; a: number; near: number; dn: number }
interface Place extends Sheet { walks: readonly Walk[]; fog: Uint8Array }
/** The flights where a lamb can go, as places in the picture. */
function walksOf(s: Solid, sheet: Sheet, far = range(sheet)): Place {
  const walks = s.flights.filter((_, i) => i % 3 === 0).map((f): Walk => { const u = f.stand[2], a = f.stand[0], p = cellToDot([f.at[0] + u[0], f.at[1] + u[1], f.at[2] + u[2]]), d = cellToDot([a[0] * f.run + u[0], a[1] * f.run + u[1], a[2] * f.run + u[2]]), up = cellToDot(u), sum = (v: Cell) => v[0] + v[1] + v[2]; return { x: p[0], y: p[1] + 4, dx: d[0], dy: d[1], steps: f.steps, a: Math.atan2(up[0], -up[1]), near: sum(f.at), dn: sum(a) * f.run + sum(u) }; }); return { ...sheet, walks, fog: depths(sheet, far) };
}
/** The wall of the shaft: things everywhere. */
function wall(): Place { const s = new Solid(W, 360); let n = 0; for (let y = 0; y < 360; y += 40) for (let x = 0; x < W; x += 40) { n++; thing(s, dotToCell(x + ((y / 40) & 1) * 20 + hash(n, 1) * 16, y + hash(n, 2) * 20, Math.floor(hash(n, 3) * 46)), n * 7 + 3, DRESS); } return walksOf(s, s.done()); }
/** What stays when the wall is gone: towers and stairs at both sides, which leave the middle to the sky. */
const SIDE = (() => { const out: { x: number; y: number; near: number; n: number }[] = []; let n = 0; for (let y = 0; y < 360; y += 45) for (const x of [-8, 22, 300, 326]) { n++; out.push({ x: x + hash(n, 4) * 14 - 7, y: y + ((n * 17) % 40), near: 60 + Math.floor(hash(n, 6) * 30), n }); } return out; })();
const sideThing = (s: Solid, q: (typeof SIDE)[number], y: number) => thing(s, dotToCell(q.x, y, q.near), q.n * 11 + 5, DRESS);
function sides(): Place { const s = new Solid(W, 360); for (const q of SIDE) sideThing(s, q, q.y); return walksOf(s, s.done()); }
/** The same towers when they go down out of the picture (the director: too crowded with the sun). `down` is how far they are at that moment. Only what is seen under
 *  the bank of cloud then is in it, and each thing is whole, so nothing is cut and nothing new comes from above. The rows start `LIFT` dots higher. */
const LIFT = 720, UNDER = 34;
function leaving(down: number, like: Sheet): Place & { top: number } {
  const s = new Solid(W, 1440); let top = 1e9;
  for (const q of SIDE) {
    const one = new Solid(W, 1440); sideThing(one, q, q.y + LIFT); let a = 1e9, b = -1e9; for (let i = 0; i < one.ink.length; i++) if (one.ink[i]) { const y = Math.floor(i / W) - LIFT; a = Math.min(a, y); b = Math.max(b, y); }
    for (let turn = -2; turn <= 1; turn++) { const move = turn * 360 + down; if (b + move <= UNDER || a + move >= H) continue; sideThing(s, q, q.y + LIFT + turn * 360); top = Math.min(top, a + move); }
  } return { ...walksOf(s, s.done(), range(like)), top };
}
/** One step of the loop: the tread, and the wall under it with an arch or a window. */
function tread(s: Solid, i: number) {
  const q = TREADS[i]!, g = DRESS.glow;
  const [x, y, z] = q.cell, stone = [M.Sand, M.Rose, M.Sand, M.Plum][q.f]!; s.box([x, y, z - DEEP], [RUN, RUN, DEEP + 1], stone);
  const lower = z - DEEP; for (const [side, on] of [[0, q.f === 1 || i === 8], [1, q.f === 2 || q.f === 1 || i === 17 || q.f === 0]] as const) { void on; const at = (u: number, k: number, w: number, h: number, m: number) => side ? s.box([x + u, y + RUN - 1, lower + k], [w, 1, h], m) : s.box([x + RUN - 1, y + u, lower + k], [1, w, h], m); if (i % 2) at(1, 2, 2, 4, g[(i >> 1) % 3]!); else { at(0, 2, 1, 3, M.Dark); at(1, 2, 2, 4, M.Dark); at(3, 2, 1, 3, M.Dark); } }
}
/** The steps with something on them, a pot or a lamp on a post, and the place in the step where it stands. */
const POTS = [4, 12, 20], POSTS = [0, 9, 18, 21], HAS = [...POTS, ...POSTS], inStep = (i: number) => (i === 12 ? RUN - 1 : 0);
function prop(s: Solid, i: number) {
  const [x, y, z] = TREADS[i]!.cell, g = DRESS.glow, pot = i === 4 || i === 20 ? M.Red : i === 12 ? M.Teal : -1, dx = inStep(i); if (pot >= 0) { s.box([x + dx, y, z + 1], [1, 1, 2], pot); s.box([x + dx, y, z + 3], [1, 1, 2], M.Green); }
  if (POSTS.includes(i)) { s.box([x, y, z + 1], [1, 1, 7], M.Rail); s.box([x, y, z + 8], [1, 1, 2], g[i % 3]!); }
}
/** What stands behind the loop: two towers, a dome and a flight. */
function behind(s: Solid) { const g = DRESS.glow; s.tower([-14, -10, -2], 7, 17, M.Rose, M.Red, 5, g, M.Dark); s.tower([-24, -12, -8], 6, 14, M.Plum, M.Teal, 8, g, M.Dark, 'dome'); s.tower([28, -16, 2], 6, 16, M.Rose, M.Teal, 12, g, M.Dark); s.stairs([-14, -3, 3], STANDS[1]!, 9, 1, 4, M.Sand, M.Rail); }
/** 1 for the dots of the loop that show a thing behind it. */
function backOf(all: Sheet, over = 0): Uint8Array { const s = new Solid(W, 210 + over, false, X0, Y0 + over); behind(s); return Uint8Array.from(all.ink, (v, i) => (v && s.ink[i] && s.near[i] === all.near[i] ? 1 : 0)); }
/** The loop, with a castle that hangs under it, towers behind it, and stairs that go nowhere. `way` is the loop itself, and `rest` is all that crowds it. The sheet starts `over` dots
 *  over the picture: the tops of the towers are there, and we see them when the towers go down (the director: they were cut). */
const OVER = 160;
function loop(way: boolean, rest: boolean, over = 0): Sheet {
  const s = new Solid(W, 210 + over, false, X0, Y0 + over), g = DRESS.glow; if (rest) behind(s);
  if (way) for (const i of TREADS.keys()) { tread(s, i); prop(s, i); }
  if (!rest) return s.done();
  // under the front: rooms along the two sides that we see, each floor a little smaller. The middle of the loop stays open
  for (const [i, m] of [M.Rose, M.Sand, M.Plum, M.Rose].entries()) { const z = 6 - i * 5, o = 14 + i * 5, w = 40 - o - i; for (const [at, size] of [[[o, 36 - i, z], [w, 4, 5]], [[36 - i, o, z - 1], [4, w, 5]]] as const) { s.box(at, size, m); s.windows([at[0], at[1], z - 1], [size[0], size[1], 6], 60 + i, g, M.Dark, 0.8); } }
  // in the middle: a second loop, too small for anybody, a flight that goes down from the way, and a tower with a flag
  s.tribar([4, 4, -16], 15, 3, [M.Sand, M.Rose, M.Plum]); s.stairs([22, 4, -7], STANDS[3]!, 7, 1, 3, M.Rose, M.Rail); s.tower([17, 15, -12], 4, 9, M.Plum, M.Red, 31, g, M.Dark); s.arches([6, 24, -5], STANDS[0]!, 16, 3, 7, M.Rose, M.Rail);
  for (const [x, y, a, c, roof] of [[36, 6, 4, 9, M.Teal], [36, 18, 4, 12, M.Red], [12, 36, 4, 9, M.Gold], [24, 36, 4, 12, M.Teal]] as const) { const z = Math.floor((x + y) / 4) - DEEP; s.box([x, y, z - c], [a, a, c], M.Plum); s.windows([x, y, z - c], [a, a, c], x + y, g, M.Dark, 0.9); for (let i = 0; i < 2; i++) s.box([x + i, y + i, z - c - 2 - i * 2], [a - i * 2, a - i * 2, 2], roof); }
  s.stairs([40, 10, -6], STANDS[11]!, 8, 1, 4, M.Sand, M.Rail); s.stairs([10, 40, -2], STANDS[10]!, 8, 1, 4, M.Rose, M.Rail); s.stairs([44, 2, 3], STANDS[4]!, 9, 2, 3, M.Plum, M.Rail);
  return s.done();
}
/** The dots of the top of each step, so that a step can get light alone. */
const tops = (all: Sheet): Int32Array[] => TREADS.map((_, i) => { const s = new Solid(W, 210, false, X0, Y0); tread(s, i); const at: number[] = []; for (let n = 0; n < s.ink.length; n++) if (s.ink[n] && all.ink[n] && s.near[n] === all.near[n] && (all.ink[n]! - 1) % TONES < 3) at.push(n); return Int32Array.from(at); });
export interface Prop { x: number; y: number; at: Int32Array }
const props = (all: Sheet): Prop[] => HAS.map((i) => { const s = new Solid(W, 210, false, X0, Y0), [a, b, c] = TREADS[i]!.cell, [x, y] = cellToDot([a + inStep(i) + 1, b + 1, c + 1]); prop(s, i); const at: number[] = []; for (let n = 0; n < s.ink.length; n++) if (s.ink[n] && all.ink[n] && s.near[n] === all.near[n]) at.push(n); return { x: X0 + x, y: Y0 + y, at: Int32Array.from(at) }; });
interface Loop extends Sheet { back: Uint8Array; tops: Int32Array[] }
let places: { wall: Place; sides: Place; loop: Loop; way: Loop; rest: Loop; props: readonly Prop[] } | null = null, last: ReturnType<typeof leaving> | null = null;
export function maze() { if (places) return places; const as = (way: boolean, rest: boolean, over = 0): Loop => { const s = loop(way, rest, over); return { ...s, back: rest ? backOf(s, over) : new Uint8Array(s.ink.length), tops: way ? tops(s) : [] }; }, all = as(true, true); return (places = { wall: wall(), sides: sides(), loop: all, way: as(true, false), rest: as(false, true, OVER), props: props(all) }); }
/** The towers that go down, from the moment when the place has gone `down` dots. It returns how far they must go to be out of the picture. */
export const willLeave = (down: number): number => H - Math.min((last ??= leaving(down, maze().sides)).top, restTop());
/** The highest dot of the things round the loop. */
let highest = NaN;
const restTop = () => (Number.isNaN(highest) ? (highest = Math.floor(maze().rest.ink.findIndex((v) => v > 0) / W) - OVER) : highest);
/** The pots and the posts on the page of the stage, where `y` is their foot. Who is on the stairs goes before or behind them by it. */
export const standing = (): readonly Prop[] => maze().props;
/** Draws some of them once more, over somebody who is behind them. The colours are those of `stage`. */
export function drawProps(p: Hand, list: readonly Prop[], t: number, day: number, sun: number, sunk: number) { const all = placed(sunk), ink = inks(t, day, SHADE, DIM * sun, 0.6, day), way = maze().way; for (const { at } of list) for (const n of at) if (n < p.dots.length && (sunk <= 0 || all.ink[n] === way.ink[n])) p.dots[n] = ink[all.ink[n]!]!; }

// ---- the piano ---------------------------------------------------------------------------------------------------------------------------------
// The cut piano plays the light on the steps (the director). The loop has 24 steps, as two octaves have notes: each step up is a semitone, and the stairs go up
// for ever. The steps do not move (the director: the light is enough). The drums play the windows.
// Each new chord starts SHIFT steps further round the loop, so the same chord never lights the same steps twice in a row (the director).
const OCTAVE = 12, FADES = 0.1, SHIFT = 5, PIANO = (() => { let n = 0, last = -9; return played('piano', 101, 126.5).map((q) => { if (q.at - last > 0.04) { n++; last = q.at; } return { ...q, move: n * SHIFT }; }); })();
/** The light on each step, 0 to 1. A note lights its own step and the same note one octave further, as long as it sounds, and a bit of the steps beside them. */
function lightAt(t: number): Float32Array {
  const out = new Float32Array(TREADS.length); for (const { at, len, midi, v, move } of PIANO) {
    if (at > t) break; const over = t - at - len; if (over > FADES) continue; const on = (0.7 + 0.3 * v) * (over > 0 ? 1 - over / FADES : 1);
    for (let o = 0; o < out.length; o += OCTAVE) for (const [d, k] of [[0, 1], [-1, 0.3], [1, 0.3]] as const) { const i = (midi + move + o + d + out.length) % out.length; out[i] = Math.max(out[i]!, on * k); }
  } return out;
}

// ---- into the picture -------------------------------------------------------------------------------------------------------------------
/** Puts a sheet on the page. Each dot takes its colour from the list of `ink` that `fog` names. */
function lay(p: Hand, s: Sheet, down: number, ink: readonly Uint32Array[], fog: Uint8Array, ground = 0) {
  const d = p.dots, off = ((Math.round(-down) % s.h) + s.h) % s.h; for (let y = 0; y < H; y++) { let i = ((y + off) % s.h) * W; for (let q = y * W, end = q + W; q < end; q++, i++) { const v = s.ink[i]!; if (v) d[q] = ink[fog[i]!]![v]!; else if (ground) d[q] = ground; } }
}
/** Lambs that go up and down on the flights, also on those that are walls or ceilings to us. */
function lambs(p: Hand, s: Place, down: number, t: number, wool: string, line: string) {
  s.walks.forEach((w, n) => {
    const c = held(t, 6) * (0.05 + hash(n, 71) * 0.05) + hash(n, 72), u = c % 1, i = u * (w.steps - 1), k = Math.floor(i), f = Math.min(1, (i - k) * 2), x = (((w.x + w.dx * (k + f)) % W) + W) % W, y = (((w.y + w.dy * (k + f) + down) % s.h) + s.h) % s.h; if (y > H + 10) return;
    const near = w.near + w.dn * i + 6, seen = s.near[((Math.round(y - down) % s.h + s.h) % s.h) * W + Math.min(W - 1, Math.round(x))]!; if (seen > near + 4) return; const left = Math.cos(w.a) * w.dx + Math.sin(w.a) * w.dy < 0, rows = LAMB[Math.floor(t * 4 + n) % 2]!;
    turned(p, left ? rows.map((q) => [...q].reverse().join('')) : rows, { o: line, w: n % 5 === 0 ? '#f0c8d8' : wool, K: '#2c2048' }, 4, 6, x, y, w.a);
  });
}
/** The air at night and in the dusk. */
const AIR = ['#332b6a', '#e09c94'] as const;
/** The shaft: `down` is how far they have climbed, in dots. */
export function shaft(p: Hand, t: number, down: number) { const s = maze().wall; lay(p, s, down * 0.5, fogged(t, 0, AIR[0], 0.5, 0.96), s.fog, abgr(AIR[0])); lambs(p, s, down * 0.5, t, '#8c84c0', '#3a3274'); }
export function towers(p: Hand, t: number, down: number, day: number, sunk: number) { const s = sunk > 0 ? last! : maze().sides; if (sunk > 0) { down += sunk - LIFT; if (sunk >= H - last!.top) return; } lay(p, s, down, fogged(t, day, mix(AIR[0], AIR[1], day), 0.34, 0.8), s.fog); lambs(p, s, down, t, mix('#d0c8f0', '#fff0dc', day), mix('#2c2458', '#6c3c60', day)); }
/** The shade of the loop against the sun, and how strong it is. */
const SHADE = '#4c2458', DIM = 0.34;
const now: Loop = { w: W, h: 210, ink: new Uint8Array(W * 210), near: new Int16Array(0), back: new Uint8Array(W * 210), tops: [] };
/** The shade where the rooms touch the loop. It is in the drawing of both together, and in none of the two alone. For each dot of a part: how it looks while the
 *  parts are together, or 0 where that is the same. A dot of the rooms that the loop hides is in its shade, too. When the rooms go down, the shade gets
 *  weaker with the gap over `FADE` dots (the director: it was gone at once). */
const FADE = 44; let shades: { way: Uint8Array; rest: Uint8Array } | null = null;
function shadesOf() {
  if (shades) return shades; const { loop: all, way, rest } = maze(), a = new Uint8Array(way.ink.length), b = new Uint8Array(rest.ink.length), kind = (v: number) => Math.floor((v - 1) / 3), up = OVER * W;
  way.ink.forEach((v, n) => { if (v && all.ink[n] !== v && kind(all.ink[n]!) === kind(v)) a[n] = all.ink[n]!; });
  rest.ink.forEach((v, q) => { const n = q - up; if (!v || n < 0) return; const w = all.ink[n]!; if (w !== v && kind(w) === kind(v) && !way.ink[n]) b[q] = w; else if (way.ink[n] && !rest.back[q]) b[q] = kind(v) * 3 + 3; });
  return (shades = { way: a, rest: b });
}
const shade = new Uint8Array(W * 210);
/** The loop when all that crowds it has gone down by `sunk` dots. It goes down in its own place, so a thing behind the steps stays behind them.
 *  The rooms are in one plane with the wall of the steps, so a thing must be clearly nearer to be in front of it (the director: their windows came through). */
function placed(sunk: number): Loop {
  const { loop: all, way, rest } = maze(); if (sunk < 1) return all; const o = Math.round(sunk); if (o >= H - restTop()) return way;
  const dim = shadesOf(); shade.set(dim.way); now.ink.set(way.ink); now.back.fill(0); now.tops = way.tops; const less = o / 4; for (let n = Math.max(0, o - OVER) * W; n < now.ink.length; n++) { const q = n + (OVER - o) * W, v = rest.ink[q]!; if (v && (!way.ink[n] || rest.near[q]! - less > way.near[n]! + 1.5)) { now.ink[n] = v; now.back[n] = rest.back[q]!; shade[n] = dim.rest[q]!; } } return now;
}
export function stage(p: Hand, t: number, day: number, sun: number, sunk: number) {
  const all = placed(sunk), { back, tops: steps } = all, own = maze().way.ink, d = p.dots, gold = abgr(mix('#fff0b0', '#fffef4', day)); const list = [inks(t, day, SHADE, DIM * sun, 0.6, day), inks(t, day, mix(AIR[0], AIR[1], day), 0.55, 0.9)]; lay(p, all, 0, list, back);
  if (sunk >= 1 && sunk < FADE) { const k = Math.round(32 * (sunk / FADE)); for (let n = 0; n < d.length; n++) { const v = shade[n]!; if (v) d[n] = blend(list[back[n]!]![v]!, d[n]!, k); } }
  const light = lightAt(t); steps.forEach((at, i) => { const k = Math.round(27 * light[i]!); if (k) for (const n of at) if (n < d.length && (sunk < 1 || all.ink[n] === own[n])) d[n] = blend(d[n]!, gold, k); });
}
/** Which bricks of the shaft are gone: from the middle outwards. `middle` is its row. */
export const brick = (x: number, y: number, middle = 86): P2 => { const b = Math.floor(y / 9), a = Math.floor((x + (b & 1 ? 8 : 0)) / 16); return [hypot(a * 16 - 160, b * 9 - middle) + hash(a, b, 7) * 34, dither(x, y, 0.5) ? 1 : 0]; };
