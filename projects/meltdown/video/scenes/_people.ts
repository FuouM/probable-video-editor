// The people of "Sleep", everybody but Rin: about 28 dots tall, with joints. `resident(seed)` makes somebody up (age, hair,
// clothes, colours), `person` draws them in a pose, and `ACTS` has poses that need no furniture. A pose says where the
// hands are, and the elbows follow. `napping` and `inBed` are the same people when they sleep. The board is `people.ts`.
import { Dots, momentOf, onBeat, quarter, type Clip, type Dot, type Rows } from '@pve/engine/sprite';
import { hash } from '@pve/engine/util';
import type { Hand, Inks, P2 } from './_hand';
import { mix } from './_sleep-kit';

export type Facing = 'front' | 'back' | 'left' | 'right';
export type Hair = 'short' | 'bob' | 'long' | 'tail' | 'bun' | 'curly' | 'bald' | 'twin';
export type Wear = 'sweater' | 'shirt' | 'stripes' | 'hoodie' | 'apron' | 'dress' | 'coat' | 'skirt';
export type Extra = 'glasses' | 'beard' | 'cap' | 'beret' | 'band' | 'phones' | 'party' | 'scarf' | 'pack' | 'blush';
/** Who somebody is. It does not change, so make it once and not in each frame. */
export interface Look {
  seed: number; hair: Hair; wear: Wear; extra: readonly Extra[];
  /** Dots more or less than an adult: a child is -5. */
  tall: number;
  colors: { hair: string; skin: string; coat: string; trim: string; legs: string; line: string; /** Hat, headphones. */ extra: string };
}
export interface Pose {
  way?: Facing;
  /** Where the hands are, from the feet: forward and up. From the side the first hand is the near one, else the one on the
   *  left of the picture (then forward is away from the middle). null hangs. */
  hands?: readonly [P2 | null, P2 | null];
  /** The same as points of the page, for hands on a thing. */
  on?: readonly [P2 | null, P2 | null];
  /** Sits: how high the seat is over the feet. Up to 2 is the floor. */
  sit?: number;
  /** Dots that the shoulders are in front of the hips (from the side), and how far the head hangs. */
  lean?: number; nod?: number;
  /** A step, -1 to 1. */
  step?: number;
  /** Where the shoes are, forward and up from the point they stand on, near one first (from the side only). The knees follow. */
  feet?: readonly [P2, P2];
  /** Dots that the hips are lower, on bent knees. */
  dip?: number;
  /** Dots that the whole body is over the ground. */
  air?: number;
  /** Dots that hair, scarf and hem fly forward. Below 0 they trail. */
  sway?: number;
  /** Without it they blink now and then. */
  eyes?: 'open' | 'shut' | 'happy' | 'down';
  mouth?: 'o' | 'smile';
  /** The arms are drawn by the function that `person` gives back, after the table. */
  late?: boolean;
}

// ---- who lives here -----------------------------------------------------------------------------------------------------
const LINE = '#2c1830';
const HAIRS = ['#38242c', '#5c3428', '#7c4428', '#a84c34', '#2c2438', '#8c6c3c'], GREYS = ['#b8b0a8', '#e4dce0', '#8c8494'], SKINS = ['#f4d0b0', '#ecc4a4', '#dca884', '#b87c5c', '#8c5844'];
const COATS = ['#4c7484', '#d86c5c', '#e8dcc0', '#5c5494', '#7c9c5c', '#f0b04c', '#6c9cb4', '#c84c5c', '#8c6c9c', '#3c6c74', '#e8a0b0'], LEGS = ['#3c3450', '#4c4870', '#5c3c4c', '#2c3454', '#54604c'];
const of = <T>(list: readonly T[], ...n: number[]): T => list[Math.min(list.length - 1, Math.floor(hash(...n) * list.length))]!;
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), apart = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.abs(p[0]! - q[0]!) * 0.6 + Math.abs(p[1]! - q[1]!) + Math.abs(p[2]! - q[2]!) * 0.5; };
type Over = Partial<Omit<Look, 'seed' | 'colors'>> & { colors?: Partial<Look['colors']>; /** The wall behind them: the coat stands out from it. */ wall?: string; /** For a place that only a child, or no child, fits. */ age?: 'child' | 'grown' };
/** Somebody, made up from a seed. `over` fixes what is known about them. */
export function resident(seed: number, over: Over = {}): Look {
  const { wall, colors, age: fits, ...rest } = over, age = hash(seed, 1), child = fits ? fits === 'child' : age < 0.16, old = !child && age > 0.8, wear = rest.wear ?? of(['sweater', 'shirt', 'stripes', 'hoodie', 'apron', 'dress'] as const, seed, 2);
  const coats = [3, 4, 5, 6].map((n) => of(COATS, seed, n)), coat = colors?.coat ?? (wall ? coats.reduce((a, b) => (apart(b, wall) > apart(a, wall) ? b : a)) : coats[0]!);
  const extra: Extra[] = []; if (hash(seed, 7) < (old ? 0.5 : 0.18)) extra.push('glasses'); if (!child && wear !== 'dress' && hash(seed, 8) < 0.22) extra.push('beard'); else if (hash(seed, 9) < 0.14) extra.push(of(['cap', 'beret', 'band', 'phones'] as const, seed, 10));
  const bearded = (rest.extra ?? extra).includes('beard');
  return {
    seed, wear, extra, tall: child ? -5 : Math.floor(hash(seed, 11) * 4) - 1, hair: bearded ? of(old ? ['short', 'bald'] as const : ['short', 'short', 'curly'] as const, seed, 12) : of(old ? ['short', 'bun', 'bald', 'curly'] as const : ['short', 'bob', 'long', 'tail', 'bun', 'curly'] as const, seed, 12), ...rest,
    colors: { hair: old ? of(GREYS, seed, 13) : of(HAIRS, seed, 13), skin: of(SKINS, seed, 14), coat, trim: apart(coat, '#fff4e0') > 150 ? '#fff4e0' : '#c84c5c', legs: of(LEGS, seed, 15), line: LINE, extra: of(['#c84c3c', '#2c3c54', '#f0b04c', '#4c9c94'], seed, 16), ...colors },
  };
}
/** The same person as a shadow of one colour. */
export const shadowOf = (l: Look, c: string): Look => ({ ...l, colors: { hair: c, skin: c, coat: c, trim: c, legs: c, line: c, extra: c } });

const inked = new WeakMap<Look, Inks>();
function inksOf(l: Look): Inks {
  let i = inked.get(l); if (i) return i; const c = l.colors, d = (a: string, k = 0.32) => mix(a, c.line, k);
  inked.set(l, (i = { o: c.line, h: c.hair, H: d(c.hair), l: c.hair === c.line ? c.hair : mix(c.hair, '#fff0d8', 0.3), s: c.skin, S: d(c.skin, 0.24), e: c.line, c: c.coat, C: d(c.coat), w: c.trim, g: '#e4f0f8', b: mix(c.skin, '#e8586c', 0.4), k: c.legs, K: d(c.legs), r: d(c.legs, 0.6), x: c.extra, X: d(c.extra) })); return i;
}

// ---- heads --------------------------------------------------------------------------------------------------------------
// 9 dots wide without the outline (10 from the side, for the nose), 10 rows. The side looks to the right. Eyes, mouth and
// hats come over it.
type View = 'front' | 'side' | 'back';
const CUT: Record<View, Rows> = {
  front: ['..hhhhh..', '.hhhhhhh.', 'hhllhhhhh', 'hhlhhhhhh', 'hhhshhhsh', 'hssssssSh', 'sssssssss', 'Sssssssss', '.sssssss.', '..SsssS..'],
  side: ['..hhhhh..', '.hhhhhhh.', 'hhhllhhhh', 'hhhlhhhhh', 'hhhhhhhhs', 'hhhhhssss', 'hhhssssss', 'Hhhsssssss', '.HHssssss.', '...Ssss...'],
  back: ['..hhhhh..', '.hhhhhhh.', 'hhhllhhhh', 'hhlhhhhhh', 'hhhhhhhhh', 'hhhhhhhhh', 'shhhhhhhs', 'SHhhhhhHS', '.HHhHhHH.', '..SsssS..'],
};
const BOB: Record<View, Rows> = {
  front: ['..hhhhh..', '.hhhhhhh.', 'hhllhhhhh', 'hhlhhhhhh', 'hhhhshhhh', 'hhsssssHh', 'hsssssssh', 'hsssssssh', 'hhsssssHh', 'HhSsssSHh'],
  side: ['..hhhhh..', '.hhhhhhh.', 'hhhllhhhh', 'hhlhhhhhh', 'hhhhhhhhh', 'hhhhhhsss', 'hhhhhssss', 'hhhhhsssss', 'HhhhHssss.', 'HHhhHss...'],
  back: ['..hhhhh..', '.hhhhhhh.', 'hhhllhhhh', 'hhlhhhhhh', 'hhhhhhhhh', 'hhhhhhhhh', 'hhhhhhhhh', 'hhHhhhHhh', 'hHhhHhhHh', 'HhHhHhHhH'],
};
const BALD: Record<View, Rows> = {
  front: ['..sssss..', '.sssssss.', 'ssSssssss', 'sssssssss', 'hsssssssh', 'hsssssssh', 'sssssssss', 'Sssssssss', '.sssssss.', '..SsssS..'],
  side: ['..sssss..', '.sssssss.', 'sssssssss', 'sssssssss', 'hhhssssss', 'hhhhsssss', 'hhhssssss', 'Hhhsssssss', '.HHssssss.', '...Ssss...'],
  back: ['..sssss..', '.sssssss.', 'sssssssss', 'sssssssss', 'hhsssssHh', 'hhhhhhhhh', 'shhhhhhhs', 'SHhhhhhHS', '.HHhHhHH.', '..SsssS..'],
};
/** The head on its own grid of 17 x 19 dots. Its upper left dot is at (3, 6). */
const HX = 3, HY = 6;
function headOf(l: Look, view: View, eyes: NonNullable<Pose['eyes']>, mouth: Pose['mouth']): Dots {
  const d = new Dots(17, 19), side = view === 'side', put = (x: number, y: number, c: string) => d.set(HX + x, HY + y, c), box = (x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); }, has = (e: Extra) => l.extra.includes(e);
  d.stamp((l.hair === 'bald' ? BALD : l.hair === 'short' || l.hair === 'tail' || l.hair === 'bun' || l.hair === 'twin' ? CUT : BOB)[view], HX, HY);
  if (l.hair === 'bun') { const x = side ? 0 : 3; box(x, -3, 3, 1, 'h'); box(x - 1, -2, 5, 2, 'h'); put(x, -2, 'l'); box(x, 0, 3, 1, 'H'); }
  if (l.hair === 'curly') for (const [x, y] of [[1, 0], [4, -1], [7, 0], [-1, 3], [-1, 6], ...(side ? [[2, -1]] : [[9, 3], [9, 6]])] as const) { put(x, y, 'h'); put(x + (x < 4 ? 1 : -1), y, 'h'); }
  if (view !== 'back') {
    for (const x of side ? [7] : [2, 6]) {
      if (eyes === 'open') { put(x, 6, 'e'); put(x, 7, 'e'); } else if (eyes === 'down') { put(x, 6, 'S'); put(x, 7, 'e'); }
      else if (eyes === 'shut') { put(x, 7, 'e'); put(x + (x === 2 ? -1 : 1), 7, 'e'); } else { put(x, 6, 'e'); put(x + (x === 2 ? -1 : 1), 7, 'e'); }
    }
    const mx = side ? 7 : 4; if (has('beard')) { if (side) { box(4, 8, 5, 1, 'h'); box(4, 9, 4, 2, 'h'); put(4, 7, 'h'); } else { box(1, 8, 7, 1, 'h'); box(2, 9, 5, 2, 'h'); put(1, 7, 'h'); put(7, 7, 'h'); } put(mx, 8, mouth === 'o' ? 'e' : 'S'); } else if (mouth === 'o') { put(mx, 8, 'e'); put(mx, 9, 'S'); } else if (mouth === 'smile') { put(mx, 9, 'S'); put(mx - 1, 8, 'S'); if (!side) put(mx + 1, 8, 'S'); }
    if (has('blush')) { if (side) put(6, 8, 'b'); else { put(1, 8, 'b'); put(7, 8, 'b'); } }
    if (has('glasses')) { if (side) { box(3, 6, 3, 1, 'o'); box(6, 5, 3, 1, 'o'); put(6, 7, 'o'); put(6, 6, 'g'); put(8, 6, 'g'); put(8, 7, 'o'); } else for (const x of [1, 5]) { box(x, 5, 3, 1, 'o'); box(x, 8, 3, 1, 'o'); put(x === 1 ? 1 : 7, 6, 'g'); } if (!side) put(4, 6, 'o'); }
  }
  if (has('band')) { box(0, 2, 9, 1, 'x'); if (view !== 'front') { put(-1, 3, 'x'); put(-2, 4, 'x'); } }
  if (has('cap')) { box(2, -1, 5, 1, 'x'); box(1, 0, 7, 1, 'x'); box(0, 1, 9, 2, 'x'); box(side ? 6 : 0, 3, side ? 6 : 9, 1, 'X'); }
  if (has('beret')) { box(1, -2, 7, 1, 'x'); box(-1, -1, 10, 2, 'x'); box(0, 1, 9, 1, 'X'); put(4, -3, 'x'); }
  if (has('phones')) { box(2, -1, 5, 1, 'x'); put(1, 0, 'x'); put(7, 0, 'x'); if (side) { box(3, 1, 1, 5, 'x'); box(2, 5, 3, 4, 'x'); put(3, 6, 'X'); } else { box(0, 1, 1, 4, 'x'); box(8, 1, 1, 4, 'x'); box(-1, 5, 2, 4, 'x'); box(8, 5, 2, 4, 'x'); } }
  if (has('party')) for (let j = 0; j < 5; j++) box(4 - (j >> 1), j - 5, 1 + (j >> 1) * 2, 1, j & 1 ? 'w' : 'x');
  return d;
}

// ---- the figure ---------------------------------------------------------------------------------------------------------
const GW = 57, GH = 58, CX = 28, FOOT = 50, LIMB = 4.8;
interface Drawn { body: readonly [number, number, string][]; arms: readonly [number, number, string][]; hands: readonly [Dot, Dot]; head: Dot }
const listOf = (d: Dots): [number, number, string][] => { const out: [number, number, string][] = []; d.rows().forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') out.push([i - CX, j - FOOT, row[i]!]); }); return out; };
const cache = new Map<string, Drawn>();

/** The person looks to the right here. (0, 0) is where they stand. */
function build(l: Look, view: View, q: { hands: readonly [Dot | null, Dot | null]; sit: number | null; lean: number; nod: number; step: number; feet: readonly [Dot, Dot] | null; dip: number; sway: number; eyes: NonNullable<Pose['eyes']>; mouth: Pose['mouth'] }): Drawn {
  const g = new Dots(GW, GH), part = new Dots(GW, GH), side = view === 'side', lay = (on = g, inner = 'o') => { on.lay(part, 'o', inner); part.clear(); }, at = (x: number, y: number): Dot => [CX + Math.round(x), FOOT + Math.round(y)];
  const legs = 8 + Math.floor(l.tall / 2.4), n = 9 + l.tall - Math.floor(l.tall / 2.4), hip = q.sit === null ? -legs + q.dip : -q.sit - 1, top = hip - n + 1, dress = l.wear === 'dress', bare = dress || l.wear === 'skirt', long = bare ? 's' : 'k', lean = (j: number) => Math.round(q.lean * (1 - j / n));

  // legs: two dots wide and a shoe
  const leg = (pts: readonly Dot[], far: boolean, toe: -1 | 0 | 1) => { part.limb(pts, 2, (i) => (far ? long.toUpperCase() : bare && i < 2 ? 'C' : long)); const [x, y] = pts.at(-1)!; for (let i = toe < 0 ? -1 : 0; i < (toe > 0 ? 3 : 2); i++) part.set(x + i, y, 'r'); lay(); };
  if (q.sit !== null && q.sit <= 2) { if (side) { leg([at(0, -1), at(8, -1), at(8, -2)], true, 0); leg([at(0, -1), at(7, -1), at(7, -2)], false, 0); } else { for (let i = -6; i <= 6; i++) for (let j = Math.abs(i) > 4 ? -1 : -2; j <= 0; j++) part.set(...at(i, j), Math.abs(i) < 2 ? 'r' : long); lay(); } }
  else if (q.sit !== null && side) { leg([at(-1, hip), at(5, hip), at(5, 0)], true, 1); leg([at(-1, hip), at(4, hip), at(4, 0)], false, 1); }
  else if (side && q.feet) {
    // two bones as long as each other: the knee goes forward when the shoe is near the hip
    for (const k of [1, 0] as const) { const [fx, fy] = q.feet[k], hx = k ? 0 : -1, dx = fx - hx, dy = fy - hip, far = Math.hypot(dx, dy) || 1, bend = Math.sqrt(Math.max(0, ((legs + 1) / 2) ** 2 - (far * far) / 4)); leg([at(hx, hip), at((hx + fx) / 2 + (dy / far) * bend, (hip + fy) / 2 - (dx / far) * bend), at(fx, fy)], k === 1, 1); }
  } else if (side) { const s = q.step * 3; leg([at(0, hip), at(0.5 - s * 0.4, hip / 2), at(-s, s > 0 ? -1 : 0)], true, 1); leg([at(-1, hip), at(s * 0.6, hip / 2), at(s - 1, s < 0 ? -1 : 0)], false, 1); }
  else { leg([at(-3, hip), at(-3, q.step > 0.3 ? -1 : 0)], false, -1); leg([at(2, hip), at(2, q.step < -0.3 ? -1 : 0)], false, 1); }

  const ARM = l.tall < -3 ? 4 : LIMB;
  // arms: the hand goes where the pose says, as far as it can, and the elbow hangs down and out
  const arm = (k: 0 | 1, on: Dots) => {
    const out = k ? 1 : -1, sx = side ? lean(1) - 1 + (k ? 1 : 0) : k ? 4 : -5, sy = top + 1, to = q.hands[k] ?? [sx + (side ? 1 : 0), sy + ARM * 2], dx = to[0] - sx, dy = to[1] - sy, far = Math.hypot(dx, dy) || 1, r = Math.min(far, ARM * 2), hx = sx + (dx / far) * r, hy = sy + (dy / far) * r;
    // (from the front a short way is an arm that points at us, so the elbow stays near the line)
    let nx = -dy / far, ny = dx / far; if (side ? ny < 0 || (Math.abs(ny) < 0.35 && nx > 0) : nx * out < 0) { nx = -nx; ny = -ny; }
    const b = Math.min(side ? 3.2 : 2, Math.sqrt(Math.max(0, ARM * ARM - (r * r) / 4))), pts = [at(sx, sy), at((sx + hx) / 2 + nx * b, (sy + hy) / 2 + ny * b), at(hx, hy)] as const, steps = (i: 0 | 1) => Math.max(Math.abs(pts[i + 1]![0] - pts[i]![0]), Math.abs(pts[i + 1]![1] - pts[i]![1])), all = steps(0) + steps(1), dark = side && k === 1;
    part.limb(pts, 2, (i) => (i >= all - 1 ? (dark ? 'S' : 's') : i === all - 2 && l.wear !== 'sweater' ? 'w' : dark ? 'C' : l.wear === 'stripes' && i % 4 > 1 ? 'w' : 'c')); lay(on, 'C'); return [pts[2][0] - CX, pts[2][1] - FOOT] as Dot;
  };
  const hands: [Dot, Dot] = [[0, 0], [0, 0]]; if (side) hands[1] = arm(1, g); else if (view === 'back') { hands[0] = arm(0, g); hands[1] = arm(1, g); }

  // the coat: narrow at the neck, round at the shoulders
  const half = side ? 2 : 3;
  if (dress) part.skirt(CX + 0.5 + (q.sit !== null && side ? 2 : 0), FOOT + hip - 1, q.sit === null ? 6 : 3, [half + 0.5, half + 2.5], q.sway, (i, j) => (j === (q.sit === null ? 5 : 2) ? 'w' : i % 3 === 1 ? 'C' : 'c'));
  for (let j = 0; j < n; j++) for (let i = -half; i <= half; i++) {
    if (j === 0 && Math.abs(i) > half - 1) continue; let c = i === -half || (j === n - 1 && !dress) ? 'C' : 'c';
    if (l.wear === 'stripes' && j % 4 > 1) c = 'w'; if (l.wear === 'shirt' && view === 'front' && i === 0 && j % 2) c = 'w'; if (l.wear === 'hoodie' && (j < 2 || (view === 'front' && j === n - 3 && Math.abs(i) < 3))) c = 'C';
    if (l.wear === 'coat') { if (side ? i === half && j > 1 : view === 'front' && Math.abs(i) < 2 && j > 1) c = side || i ? 'C' : 'w'; if (j === 1 && view === 'front' && Math.abs(i) === 1) c = 'w'; }
    if (l.wear === 'skirt' && j > n - 3) c = j === n - 2 ? 'x' : 'X';
    if (l.wear === 'apron') { if (view === 'front' && Math.abs(i) < 3 && j > 2) c = 'w'; if (side && i > 0 && j > 2) c = 'w'; if (view === 'back' && (j === n - 4 || Math.abs(i) === j - 1)) c = 'w'; }
    if (j === 0 && l.wear !== 'hoodie') c = 'w'; part.set(...at(i + (side ? lean(j) : 0), top + j), c);
  }
  if (l.wear === 'apron' && view !== 'back' && q.sit === null) for (let j = 0; j < 4; j++) for (let i = side ? 0 : -3; i <= 3; i++) part.set(...at(i, hip + 1 + j), j === 3 ? 'C' : 'w');
  // the tails of a long coat, and a skirt
  if ((l.wear === 'coat' || l.wear === 'skirt') && (q.sit === null || !side)) { const coat = l.wear === 'coat', m = q.sit === null ? (coat ? 5 : 4) : 2; for (let j = 0; j < m; j++) { const r = half + (j > 1 ? 1 : 0) + (coat ? 0 : j > 0 ? 1 : 0), dx = Math.round((q.sway * j) / m); for (let i = -r; i <= r; i++) if (!(coat && view === 'front' && i === 0 && j > 1)) part.set(...at(i + dx, hip + 1 + j), coat ? (i === -r || j === m - 1 ? 'C' : 'c') : (i + j) % 3 ? 'x' : 'X'); } }
  lay();
  if (l.extra.includes('pack')) { if (side) { for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) part.set(...at(-half - 4 + i + lean(j), top + 2 + j), j === 3 || i === 0 ? 'X' : 'x'); lay(); } else if (view === 'back') { for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) part.set(...at(i, top + 2 + j), j === 3 || j === 6 ? 'X' : 'x'); lay(); } else for (let j = 1; j < 5; j++) for (const i of [-2, 2]) g.set(...at(i, top + j), 'X'); }

  // the head, and the hair that hangs over the coat
  const hx = CX - 4 + (side ? lean(0) + Math.ceil(q.nod / 2) : 0), hy = FOOT + top - 9 + q.nod, head = headOf(l, view, q.eyes, q.mouth);
  if (l.hair === 'tail' && view !== 'back') { part.limb(side ? [[hx - 1, hy + 3], [hx - 3 + q.sway / 2, hy + 6], [hx - 2 + q.sway * 1.6, hy + 11 - Math.abs(q.sway)]] : [[hx + 9, hy + 3], [hx + 10 + q.sway, hy + 9]], 2, (i) => (i > 5 ? 'H' : 'h')); lay(); }
  const twin = (x: number, out: number) => { part.limb([[x, hy + 4], [x + out + q.sway / 2, hy + 8], [x + out / 2 + q.sway * 1.6, hy + 14 - Math.abs(q.sway)]], 2, (i, a) => (i < 1 ? 'x' : a || i > 8 ? 'H' : 'h')); lay(); };
  if (l.hair === 'twin') { if (side) twin(hx + 1, -2); else { twin(hx - 1, -2); twin(hx + 9, 2); } }
  part.stamp(head.rows(), hx - HX, hy - HY); lay();
  if (l.extra.includes('scarf')) { for (let i = side ? 1 : 0; i < (side ? 8 : 9); i++) for (let j = 0; j < 2; j++) if (j || (i > 0 && i < 8)) part.set(hx + i, hy + 9 + j, (i + j) % 4 === 0 ? 'X' : 'x'); part.limb(side ? [[hx + 1, hy + 10], [hx - 1 + q.sway, hy + 13], [hx - 1 + q.sway * 2, hy + 17 - Math.abs(q.sway) * 2]] : [[hx + 6, hy + 11], [hx + 6 + q.sway, hy + 16]], 2, (i) => (i % 4 === 3 ? 'X' : 'x')); lay(g, 'X'); }
  if (l.hair === 'long') { const m = Math.min(6, n - 1); for (let j = 0; j < m; j++) for (let i = 0; i < 9; i++) if (view === 'back' ? i > (j > m - 2 ? 1 : 0) && i < (j > m - 2 ? 7 : 8) : side ? i < 3 : (i < 2 || i > 6) && j < 4) part.set(hx + i + (side || view === 'back' ? Math.round((q.sway * j) / m) : 0), hy + 9 + j, (i + j) % 3 === 0 ? 'H' : 'h'); lay(g, 'H'); }
  if (l.hair === 'tail' && view === 'back') { part.limb([[hx + 3, hy + 5], [hx + 3, hy + 14]], 3, (i, a) => (a === 2 || i > 7 ? 'H' : 'h')); lay(g, 'H'); }

  const over = new Dots(GW, GH); if (view !== 'back') { // on a grid that knows the body, so that the edge over the coat is soft
    const on = new Dots(GW, GH); on.a.set(g.a); hands[0] = arm(0, on); if (!side) hands[1] = arm(1, on); on.a.forEach((v, i) => { if (v !== g.a[i]) over.a[i] = v; });
  }
  return { body: listOf(g), arms: listOf(over), hands, head: [hx + 4 - CX, hy + 5 - FOOT] };
}

/** Where the hands and the middle of the head of a drawing are, and `arms`, which draws the arms again over a table. */
export interface Held { hands: readonly [P2, P2]; head: P2; arms: () => void }
/** Draws somebody whose feet are at (x, y). Gives back where the hands got to (a tool goes there), the middle of the head,
 *  and `arms`, which draws the arms again over a table. */
export function person(p: Hand, x: number, y: number, l: Look, pose: Pose = {}): Held {
  x = Math.round(x); y = Math.round(y) - Math.round(pose.air ?? 0); const way = pose.way ?? 'front', view: View = way === 'front' || way === 'back' ? way : 'side', f = way === 'left' ? -1 : 1;
  const hand = (k: 0 | 1): Dot | null => { const on = pose.on?.[k], h = pose.hands?.[k]; return on ? [Math.round(on[0] - x) * f, Math.round(on[1] - y)] : h ? [Math.round(h[0]) * (view === 'side' || k ? 1 : -1), -Math.round(h[1])] : null; };
  const foot = ([a, b]: P2): Dot => [Math.round(a), -Math.round(b)], eyes = pose.eyes ?? ((p.t * 0.31 + hash(l.seed, 21)) % 1 < 0.05 ? 'shut' : 'open'), q = { hands: [hand(0), hand(1)] as const, sit: pose.sit ?? null, lean: Math.round(pose.lean ?? 0), nod: Math.round(pose.nod ?? 0), step: Math.round((pose.step ?? 0) * 3) / 3, feet: pose.feet ? ([foot(pose.feet[0]), foot(pose.feet[1])] as const) : null, dip: Math.round(pose.dip ?? 0), sway: Math.round((pose.sway ?? 0) * (view === 'side' ? 1 : f)), eyes, mouth: pose.mouth }, key = JSON.stringify([l.hair, l.wear, l.extra, l.tall, view, q]);
  let d = cache.get(key); if (!d) { d = build(l, view, q); if (cache.size > 3000) cache.clear(); cache.set(key, d); }
  const inks = inksOf(l), put = (dots: Drawn['body']) => { for (const [i, j, c] of dots) p.dot(x + i * f, y + j, inks[c]!); }, to = ([i, j]: Dot): P2 => [x + i * f, y + j], { body, arms } = d; put(body); if (!pose.late) put(arms);
  return { hands: [to(d.hands[0]), to(d.hands[1])], head: to(d.head), arms: () => put(arms) };
}

// ---- asleep ---------------------------------------------------------------------------------------------------------------
const heads = new Map<string, Rows>();
function sleeper(l: Look, view: View, turns = 0): Rows {
  const key = JSON.stringify([l.hair, l.extra, view, turns]); let r = heads.get(key);
  if (!r) { const d = new Dots(17, 19); d.lay(headOf({ ...l, extra: l.extra.filter((e) => e === 'beard' || e === 'band') }, view, 'shut', undefined), 'o'); heads.set(key, (r = quarter(d.rows(), turns))); } return r;
}
/** Asleep with the head on folded arms, on a table whose top is at y. With `floor` the legs under it show. */
export function napping(p: Hand, x: number, y: number, l: Look, floor?: number): void {
  const b = p.beat(2, 0.9, l.seed), k = inksOf(l); p.rect(x - 7, y - 5 - b, 15, 5 + b, k.o!); p.rect(x - 6, y - 4 - b, 13, 4 + b, k.C!);
  if (floor !== undefined) for (const a of [-3, 2]) { p.rect(x + a - 1, y + 4, 4, floor - y - 3, k.o!); p.rect(x + a, y + 4, 2, floor - y - 4, k.k!); }
  p.rows(sleeper(l, 'front'), k, x - 4 - HX, y - 13 - b - HY); // the near arm lies over the chin
  p.rect(x - 9, y - 3, 19, 3, k.o!); p.rect(x - 8, y - 4, 17, 1, k.o!); p.rect(x - 8, y - 3, 17, 2, k.c!); p.rect(x - 8, y - 1, 17, 1, k.C!); p.rect(x + 5, y - 3, 3, 2, k.s!);
}
/** Asleep on the floor under a blanket, `w` dots long, on the back: the head on a pillow, and a hill that breathes. */
export function inBed(p: Hand, x: number, y: number, w: number, l: Look, cover = l.colors.coat, left = true): void {
  const b = p.beat(2, 0.9, l.seed), k = inksOf(l), hx = left ? x : x + w - 12, a = left ? x + 10 : x, n = w - 10; p.rect(x, y - 2, w, 3, '#d8d4e0'); p.rect(hx, y - 4, 12, 4, k.o!); p.rect(hx + 1, y - 4, 10, 3, '#f0ecf4');
  const rows = sleeper(l, 'side', 3); p.rows(rows, k, left ? hx + 1 - HY : hx + 11 + HY - rows[0]!.length, y - 14 - (rows.length - 13 - HX), !left);
  for (let i = 0; i < n; i++) { const u = (left ? i : n - 1 - i) / (n - 1), h = Math.round(4 + Math.sin(u * 3) * (3 + b) + (u > 0.8 ? 2 : 0)); p.rect(a + i, y - h, 1, h + 1, i % 7 < 2 ? mix(cover, '#fff4d8', 0.25) : cover); p.dot(a + i, y - h, k.o!); }
}

// ---- what they do -----------------------------------------------------------------------------------------------------------
type Cels = Clip<Pose>['cels'];
/** What an act has in the hand. */
type Hold = 'cup' | 'book' | 'phone' | 'broom' | 'umbrella' | 'box' | 'fan' | 'candy';
interface Act extends Clip<Pose> { way: Facing; hold?: Hold; /** Dots that the body goes with each cel, so that the shoe on the ground stays there. */ go?: readonly number[] }
/** The second half of a walk: the same drawings with the other foot and the other hand. */
const half = (cels: Cels): Cels => [...cels, ...cels.map(({ pose: { feet, hands, step, ...rest }, ...c }) => ({ ...c, pose: { ...rest, ...(feet && { feet: [feet[1], feet[0]] as const }), ...(hands && { hands: [hands[1], hands[0]] as const }), ...(step !== undefined && { step: -step }) } }))];
const pace = (near: P2, far: P2, swing: number, dip: number, sway: number, on?: string) => ({ ...(on && { on }), pose: { feet: [near, far] as const, dip, sway, hands: [[1 - swing, 8 + Math.abs(swing) * 0.25], [1 + swing, 8 + Math.abs(swing) * 0.25]] as const } });
const rush = (near: P2, far: P2, swing: number, air: number, dip: number, on?: string) => ({ ...(on && { on }), pose: { feet: [near, far] as const, dip, air, sway: -2, lean: 2, hands: [[1 - swing, 12 + (swing < 0 ? 3 : 0)], [1 + swing, 12 + (swing > 0 ? 3 : 0)]] as const } });
const still = (fps: number, ...cels: (Pose & { hold?: number })[]): Clip<Pose> => ({ loop: 0, fps, cels: cels.map(({ hold, ...pose }) => ({ pose, ...(hold && { hold }) })) });
/** Acts for one person anywhere. Each one is a clip of poses (packages/engine/src/sprite.ts). A cel that says `step` can fall on the beat. */
export const ACTS = {
  stand: { way: 'front', ...still(2, { hold: 5 }, { hold: 4, dip: 0, nod: 1 }) },
  walk: { way: 'right', loop: 0, fps: 10, go: [2, 1, 2, 1, 2, 1, 2, 1], cels: half([pace([3, 0], [-3, 1], 4, 1, -1, 'step'), pace([1, 0], [-2, 3], 3, 1, 0), pace([0, 0], [0, 2], 0, 0, 0), pace([-2, 0], [2, 1], -3, 0, -1)]) },
  run: { way: 'right', loop: 0, fps: 12, go: [3, 4, 3, 3, 4, 3], cels: half([rush([3, 0], [-5, 4], 5, 0, 1, 'step'), rush([0, 0], [0, 4], 1, 0, 2), rush([-4, 1], [4, 3], -5, 2, 0)]) },
  /** A child that hops from one foot to the other. */
  skip: { way: 'right', loop: 0, fps: 10, go: [2, 2, 3, 2, 2, 3], cels: half([{ on: 'step', pose: { feet: [[2, 0], [-2, 3]], dip: 1, hands: [[-3, 10], [5, 12]], eyes: 'happy', mouth: 'smile' } }, { pose: { feet: [[0, 0], [2, 5]], dip: 0, hands: [[-1, 9], [3, 10]], eyes: 'happy', mouth: 'smile' } }, { pose: { feet: [[-3, 0], [4, 4]], air: 4, sway: -1, hands: [[5, 15], [-4, 13]], eyes: 'happy', mouth: 'o' } }]) },
  /** On the spot toward us or away from us, for a way that goes into the picture. */
  come: { way: 'front', loop: 0, fps: 7, cels: half([{ on: 'step', pose: { step: 1, dip: 1, hands: [[4, 9], [2, 12]] } }, { pose: { step: 0, hands: [[4, 8], [4, 8]] } }]) },
  wave: { way: 'front', ...still(6, { hands: [null, [8, 24]], mouth: 'smile', eyes: 'happy' }, { hands: [null, [10, 23]], mouth: 'smile', eyes: 'happy' }, { hands: [null, [11, 21]], mouth: 'smile', eyes: 'happy', hold: 2 }, { hands: [null, [10, 23]], mouth: 'smile', eyes: 'happy' }) },
  cheer: { way: 'front', ...still(8, { hands: [[6, 18], [6, 18]], dip: 1, eyes: 'happy', mouth: 'smile', hold: 2 }, { hands: [[8, 24], [8, 24]], eyes: 'happy', mouth: 'o' }, { hands: [[7, 26], [7, 26]], air: 3, eyes: 'happy', mouth: 'o', hold: 2 }, { hands: [[9, 23], [9, 23]], eyes: 'happy', mouth: 'o' }) },
  clap: { way: 'front', ...still(8, { hands: [[1, 16], [1, 16]], eyes: 'happy', mouth: 'smile' }, { hands: [[4, 17], [4, 17]], eyes: 'happy', mouth: 'smile' }, { hands: [[5, 17], [5, 17]], nod: 1, eyes: 'happy', mouth: 'smile' }, { hands: [[4, 17], [4, 17]], eyes: 'happy', mouth: 'smile' }) },
  drink: { way: 'right', hold: 'cup', ...still(4, { hands: [[7, 14], null], hold: 10 }, { hands: [[7, 17], null], eyes: 'down' }, { hands: [[7, 19], null], eyes: 'shut', hold: 5 }, { hands: [[7, 16], null], eyes: 'happy', mouth: 'smile', hold: 3 }) },
  read: { way: 'right', hold: 'book', ...still(3, { hands: [[7, 14], [8, 14]], nod: 1, eyes: 'down', hold: 9 }, { hands: [[7, 14], [5, 16]], nod: 1, eyes: 'down' }, { hands: [[7, 14], [8, 14]], nod: 1, eyes: 'down', hold: 6 }, { hands: [[7, 14], [8, 14]], eyes: 'happy', mouth: 'smile', hold: 3 }) },
  phone: { way: 'front', hold: 'phone', ...still(3, { hands: [null, [1, 14]], nod: 1, eyes: 'down', hold: 7 }, { hands: [[1, 13], [1, 14]], nod: 1, eyes: 'down', hold: 2 }, { hands: [null, [1, 14]], nod: 1, eyes: 'happy', mouth: 'smile', hold: 4 }) },
  hum: { way: 'front', ...still(4, { nod: 0, eyes: 'happy', mouth: 'smile', hands: [[6, 9], [6, 9]] }, { nod: 1, dip: 1, eyes: 'happy', mouth: 'smile', hands: [[6, 9], [6, 10]] }, { nod: 0, eyes: 'happy', mouth: 'o', hands: [[6, 9], [6, 9]] }, { nod: 1, dip: 1, eyes: 'happy', mouth: 'o', hands: [[6, 10], [6, 9]] }) },
  stretch: { way: 'front', ...still(5, { hold: 3 }, { hands: [[7, 18], [7, 18]], eyes: 'shut' }, { hands: [[7, 24], [7, 24]], eyes: 'shut', mouth: 'o' }, { hands: [[5, 27], [5, 27]], nod: -1, eyes: 'shut', mouth: 'o', hold: 6 }, { hands: [[8, 21], [8, 21]], eyes: 'shut' }, { hands: [[6, 11], [6, 11]], dip: 1, eyes: 'happy', mouth: 'smile', hold: 5 }) },
  yawn: { way: 'right', ...still(4, { eyes: 'down', hold: 8 }, { hands: [[6, 15], null], eyes: 'shut' }, { hands: [[6, 18], null], nod: -1, eyes: 'shut', mouth: 'o', hold: 5 }, { hands: [[5, 13], null], nod: 1, eyes: 'shut', hold: 2 }) },
  gaze: { way: 'back', ...still(2, { nod: -1, hold: 6 }, { nod: 0, hold: 2 }, { nod: -1, step: 0.7, hold: 5 }) },
  dance: { way: 'front', loop: 0, fps: 6, cels: [{ on: 'step', pose: { dip: 1, step: 1, hands: [[9, 20], [8, 10]], sway: 1, eyes: 'happy', mouth: 'smile' } }, { pose: { air: 1, hands: [[8, 23], [9, 13]], eyes: 'happy', mouth: 'smile' } }, { on: 'step', pose: { dip: 1, step: -1, hands: [[8, 10], [9, 20]], sway: -1, eyes: 'happy', mouth: 'smile' } }, { pose: { air: 1, hands: [[9, 13], [8, 23]], eyes: 'happy', mouth: 'o' } }] },
  sweep: { way: 'right', hold: 'broom', ...still(6, ...[0, 1, 2, 3, 3, 1].map((s, i) => ({ lean: 1 + (i > 1 && i < 5 ? 1 : 0), hands: [[5 + s, 11], [6 + s, 16]] as const, nod: 1, eyes: 'down' as const, sway: i > 1 && i < 5 ? 1 : 0 }))) },
  /** Speaks and moves a hand, then listens and nods. Two who start at different seconds have a conversation. */
  talk: { way: 'right', ...still(5, { hands: [[7, 14], null], mouth: 'o' }, { hands: [[8, 16], null] }, { hands: [[7, 17], null], mouth: 'o', nod: -1 }, { hands: [[6, 13], null] }, { mouth: 'smile', hold: 3 }, { nod: 1, eyes: 'happy', mouth: 'smile' }, { mouth: 'smile', hold: 3 }) },
  laugh: { way: 'right', ...still(8, { hands: [[3, 12], [3, 13]], lean: 1, nod: 1, eyes: 'happy', mouth: 'o' }, { hands: [[3, 12], [3, 13]], lean: 2, nod: 2, dip: 1, eyes: 'happy', mouth: 'o' }) },
  point: { way: 'right', ...still(3, { hands: [[9, 21], null], nod: -1, mouth: 'o', hold: 4 }, { hands: [[9, 22], null], nod: -1, mouth: 'smile', hold: 3 }) },
  bow: { way: 'right', ...still(6, { hold: 6 }, { lean: 2, nod: 1, eyes: 'shut' }, { lean: 5, nod: 4, eyes: 'shut', hands: [[5, 9], [5, 9]], hold: 6 }, { lean: 2, nod: 1, eyes: 'shut' }) },
  carry: { way: 'right', hold: 'box', loop: 0, fps: 8, go: [2, 1, 2, 1, 2, 1, 2, 1], cels: half([pace([3, 0], [-3, 1], 0, 1, 0, 'step'), pace([1, 0], [-2, 3], 0, 1, 0), pace([0, 0], [0, 2], 0, 0, 0), pace([-2, 0], [2, 1], 0, 0, 0)]).map((c) => ({ ...c, pose: { ...c.pose, lean: -1, hands: [[7, 9], [8, 9]] as const } })) },
  umbrella: { way: 'right', hold: 'umbrella', ...still(2, { hands: [[3, 15], null], hold: 6 }, { hands: [[3, 15], [7, 15]], nod: -1, hold: 3 }) },
  fan: { way: 'front', hold: 'fan', ...still(7, { hands: [null, [6, 15]], eyes: 'shut', mouth: 'smile' }, { hands: [null, [7, 16]], eyes: 'shut', mouth: 'smile' }) },
  eat: { way: 'right', hold: 'candy', ...still(4, { hands: [[7, 15], null], hold: 4 }, { hands: [[6, 18], null], eyes: 'happy', mouth: 'o', hold: 2 }, { hands: [[7, 15], null], eyes: 'happy', mouth: 'smile', hold: 2 }, { hands: [[7, 15], null], nod: 1, eyes: 'happy', mouth: 'smile', hold: 2 }) },
  /** On a bench 7 dots high, with feet that swing. */
  sit: { way: 'front', ...still(3, { sit: 7, hands: [[3, 11], [3, 11]], hold: 5 }, { sit: 7, hands: [[3, 11], [3, 11]], nod: 1, eyes: 'happy', mouth: 'smile', hold: 3 }) },
  /** On the ground, looking up. */
  picnic: { way: 'front', ...still(3, { sit: 1, hands: [[8, 4], [3, 6]], nod: -1, hold: 6 }, { sit: 1, hands: [[8, 4], [5, 12]], eyes: 'happy', mouth: 'smile', hold: 3 }) },
  shiver: { way: 'front', ...still(10, { hands: [[1, 15], [1, 13]], nod: 1, eyes: 'shut' }, { hands: [[2, 15], [0, 13]], nod: 1, eyes: 'shut' }) },
} satisfies Record<string, Act>;
export type ActName = keyof typeof ACTS;
export interface Doing {
  /** Turns the acts that are seen from a side. Acts from the front take it too, when you want them from a side or from behind. */
  way?: Facing;
  /** Seconds of a beat: the steps of the act fall on it. */
  beat?: number;
  /** The second at which the act starts. Without it everybody has a place of their own in the loop. */
  since?: number;
  /** The number of the cel, for a body that a path moves (`stroll`). */
  cel?: number;
  /** What the pose says differently. */
  more?: Pose; hold?: Hold | null;
}
/** The pose of an act at `t`. */
export function poseOf(name: ActName, t: number, seed = 0, o: Doing = {}): Pose {
  const a: Act = ACTS[name]; if (o.cel !== undefined) return { ...a.cels[((o.cel % a.cels.length) + a.cels.length) % a.cels.length]!.pose, ...o.more };
  const fps = o.beat && a.cels.some((c) => c.on === 'step') ? onBeat(a, o.beat) : a.fps ?? 12; return { ...momentOf(a, o.since === undefined ? t + 60 + (o.beat ? 0 : hash(seed, 77) * 9) : t - o.since, fps).cel.pose, ...o.more };
}
/** A thing in the hand. `hands` are the hands of the drawing, and `f` is 1 for a body that looks to the right. */
function holdThing(p: Hand, l: Look, thing: Hold, [[ax, ay], [bx, by]]: Held['hands'], y: number, f: number): void {
  const o = l.colors.line, x = l.colors.extra;
  if (thing === 'cup') { p.rect(ax - 1 + f, ay - 3, 4, 4, o); p.rect(ax + f, ay - 3, 2, 3, '#fff4e0'); }
  else if (thing === 'book') { const a = f > 0 ? ax : ax - 6; p.box(a, ay - 6, 7, 8, o, x); p.rect(f > 0 ? a + 1 : a + 4, ay - 5, 2, 6, '#fff4e0'); p.rect(a + 3, ay - 5, 1, 6, mix(x, o, 0.35)); }
  else if (thing === 'phone') { p.box(bx - 1, by - 4, 4, 5, o, '#a8e0f0'); }
  else if (thing === 'broom') { p.line(bx, by - 5, ax + 2 * f, y - 3, '#c89858'); p.rect(ax + 2 * f - 2, y - 3, 6, 3, '#d8b070'); }
  else if (thing === 'box') { const a = f > 0 ? ax - 3 : ax - 6; p.box(a, ay - 8, 10, 9, o, '#c8925c', '#ecc088'); p.rect(a + 4, ay - 7, 2, 7, '#ecdcb0'); }
  else if (thing === 'fan') { p.line(bx, by, bx + 1, by - 3, '#c89858'); for (const [r, c] of [[4, o], [3, '#fff4e0']] as const) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) p.dot(bx + 1 + i, by - 6 + j, c); p.rect(bx - 2, by - 5, 7, 2, x); p.rect(bx - 1, by - 3, 5, 1, x); }
  else if (thing === 'candy') { p.line(ax + f, ay, ax + f, ay - 4, '#fff4e0'); p.box(ax + f - 2, ay - 8, 5, 5, o, '#e8584c'); p.dot(ax + f - 1, ay - 7, '#ffd0c0'); }
  else canopy(p, ax, ay, 12, 11, x, o);
}
/** An open umbrella of radius `r` with its handle at (x, y). Its hem is `up` dots over the hand. */
export function canopy(p: Hand, x: number, y: number, up: number, r: number, c: string, line = LINE): void {
  const deep = Math.round(r * 0.66), top = y - up - deep; p.line(x, y, x, y - up, '#d8c0c8');
  for (const o of [1, 0]) for (let j = 0; j <= deep; j++) { const w = Math.round(Math.sqrt(1 - (1 - j / deep) ** 2) * r) + o; for (let q = -w; q <= w; q++) p.dot(x + q, top + j - (o && !j ? 1 : 0), o ? line : j === 0 || (j < deep * 0.5 && q < -w * 0.25 && q > -w * 0.7) ? mix(c, '#fff0d8', 0.55) : Math.abs(Math.floor((q / Math.max(1, w)) * 2.5 + 0.5)) % 2 ? mix(c, '#fff0d8', 0.2) : j > deep * 0.6 ? mix(c, line, 0.3) : c); }
  for (let q = -r; q <= r; q += Math.max(4, Math.round(r / 2))) p.rect(x + q - (q > 0 ? 1 : 0), top + deep + 1, 2, 1, mix(c, line, 0.4)); p.rect(x, top - 3, 1, 3, line);
}
/** The hands of a short one are lower: the acts are made for an adult. */
const fit = (pose: Pose, tall: number): Pose => { if (tall > -4 || !pose.hands) return pose; const low = (q: P2 | null): P2 | null => q && [q[0] * 0.85, q[1] * (1 + tall / 19)]; return { ...pose, hands: [low(pose.hands[0]), low(pose.hands[1])] }; };
/** Somebody who does an act, with the thing in the hand. The last argument is a pose, or all of `Doing`. */
export function act(p: Hand, x: number, y: number, l: Look, name: ActName, o: Doing = {}): Held {
  const a: Act = ACTS[name], way = o.way ?? a.way, pose = { ...fit(poseOf(name, p.t, l.seed, o), l.tall), way }, held = person(p, x, y, l, pose), hold = o.hold === undefined ? a.hold : o.hold; if (hold) holdThing(p, l, hold, held.hands, y - (pose.air ?? 0), way === 'left' ? -1 : 1); return held;
}
/** The same with only a side and a pose. */
export function perform(p: Hand, x: number, y: number, l: Look, name: ActName, way?: 'left' | 'right', more: Pose = {}): void { const side = ACTS[name].way === 'right'; act(p, x, y, l, name, { more, ...(side && way && { way }) }); }
/** A body on its way: `gone` dots after its start it is at `x` dots with cel `cel`. Both come from the way, so no shoe slides. */
export function stroll(name: 'walk' | 'run' | 'skip' | 'carry', gone: number): { x: number; cel: number } {
  const { go } = ACTS[name], lap = go.reduce((a, b) => a + b, 0), laps = Math.floor(gone / lap); let x = laps * lap, cel = 0; while (cel < go.length - 1 && x + go[cel]! <= gone) x += go[cel++]!; return { x, cel };
}
