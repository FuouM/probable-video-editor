// Pixel Rin, the 40 dot figure of the video, with joints. The heads, the coat and the shoes are drawn dot by dot after
// `_hand-lead.ts`. Her arms, legs and skirt follow the pose (`@pve/engine/sprite`), so one pose gives all eight directions.
// Kagamine Rin (c) Crypton Future Media, INC. 2007, CC BY-NC (piapro.net). The clips are in `_pixel-rin-acts.ts`.
import { Dots, quarter, trim, type Dot, type Rows } from '@pve/engine/sprite';
import type { Inks } from './_hand';
import { LEAD_INKS, LEAD_SIT, LEAD_SIT_BACK } from './_hand-lead';

export const PIXEL_INKS: Inks = { ...LEAD_INKS, m: '#a8484c', M: '#6c2434', T: '#8fd2ee', z: '#ffe8a0', n: '#ee9c94', u: '#f4f0ea' };

/** 0 looks at us, 2 to the right, 4 away. 5 to 7 are the left side, mirrored. */
export type Way = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Eyes = 'open' | 'half' | 'shut' | 'happy' | 'wide' | 'sad' | 'left' | 'right' | 'down' | 'squeeze';
export type Mouth = 'none' | 'small' | 'a' | 'o' | 'i' | 'smile' | 'frown';
/** Degrees: `swing` is forward, `bend` is the elbow, `out` is away from the body. */
export type Arm = readonly [swing: number, bend: number, out?: number];
/** Degrees: `swing` is forward, `bend` is the knee. The foot is flat, on its heel, on its toes, or it hangs. */
export type Leg = readonly [swing: number, bend: number, foot?: 'flat' | 'heel' | 'toe' | 'hang'];

export type Reach = readonly [side: number, forward: number, down: number];
export interface PixelPose {
  way?: Way;
  /** Right and left, as she would say it. */
  arms?: readonly [Arm, Arm];
  /** A hand that goes to a point instead, right and left: dots away from her middle, forward, and down from her shoulders. */
  reach?: readonly [Reach | null, Reach | null];
  legs?: readonly [Leg, Leg];
  /** Dots that her shoulders are in front of her hips. */
  lean?: number;
  /** Dots that the chest sinks: a breath, a slump. */
  sink?: number;
  /** The head from its place on the neck: forward and down. */
  head?: Dot;
  /** Her head looks up (-1) or down (1). */
  nod?: -1 | 0 | 1;
  /** The head turned from the body, in steps of `way`. From the side one step does not show (the head there is turned to us already): use -2 for a look at us, and `lookBack` for a look behind her. */
  look?: number;
  /** Dots between the ground and the lowest shoe. */
  air?: number;
  /** Dots that she goes forward when this pose comes on. Without it, `strideOf` reads it from the foot on the ground. */
  go?: number;
  /** She sits with her knees up: dots between the ground and the seat, 0 for the floor. Only `reach` moves her arms then: without it they are round her knees, and with one hand on a point the other one rests on her knee. */
  seat?: number;
  eyes?: Eyes; mouth?: Mouth; tear?: number; blush?: boolean;
  /** Quarter turns: 1 lies with her head to the right. */
  lie?: number;
  /** The loose parts, in dots: hair ends, bow, hem. `drag` of the acts fills them in. */
  hair?: number; bow?: Dot; hem?: number;
  hold?: 'umbrella' | 'cup';
  /** Her ribbon is not there. */
  bare?: boolean;
  /** The inner self: long hair to the hem of her skirt, and no headphones. The angles go from her neck to its ends, in degrees: 0 hangs down,
   *  90 is straight behind her, 150 is up (a fall). `other` in _sleep-other.ts sets them. */
  long?: readonly number[];
  /** Rin's own hair in the wind: it flows out of her bob, half as long. The same angles as for `long`. */
  flow?: readonly number[];
}

// ---- drawings -------------------------------------------------------------------------------------------------------
type Head = { rows: Rows; eyes: readonly Dot[]; mouth: Dot | null; cheeks: readonly Dot[]; tips: number };
// (her headphones are white cups with a gold middle: a dark one looks like a hole in her head)
// There is no head from the side: at this size it is a strip of face with one eye. A body from the side has the head that is turned a little to us (the director: the profile is weird).
const HEADS: Record<HeadView, Head> = {
  front: { tips: 11, eyes: [[4, 9], [11, 9]], mouth: [7, 12], cheeks: [[12, 11]], rows: [
    '...ohDDbBDDho....', '.oohhhDDDDhhhoo..', '.ohhlhhhhhhhhho..', 'ohhllhhhhhwhhhho.', 'ohhhhhhhhhhwhhho.', 'qqhhhhhhwhhhhhqq.', 'quhhshhhhwshhhuq.',
    'quhsshshhssshhuq.', 'oqhssssssssshhqo.', 'ohhssssssssshhho.', 'ohhssssssssshhho.', 'ohhxxssssssSshho.', 'ohhHSssssssSHhho.', '.oHoHSsssSHoHoo..', '.oo.oosssoo.oo...'] },
  three: { tips: 11, eyes: [[7, 9], [13, 9]], mouth: [10, 12], cheeks: [], rows: [
    '...ohDDbBDDho....', '.oohhhDDDDhhhoo..', '.ohhlhhhqhhhhho..', 'ohhllhhqqhhwhhho.', 'ohhhhhhqhhhhwhho.', 'ohhqqqhhhhwhhhho.', 'ohquuuqhhhhwshho.',
    'ohquyuqhshhsssho.', 'ohquuuqsssssssho.', 'ohhqqqhsssssssho.', 'ohHhhhhssssssso..', 'ohHhHhxxsssssso..', 'oHoHHhHSsssssSo..', '.o.oHoHHSsssSo...', '....o.oosssoo....'] },
  rear: { tips: 9, eyes: [], mouth: null, cheeks: [], rows: [
    '...ohDDBbDDho....', '.oohhDDDDDDhhoo..', '.ohhhhhhhhhhhho..', 'ohhhhhhhhhhhhhho.', 'ohhhhlhhhhhhhhho.', 'ohhhllhhhhhqqhho.', 'ohhhhhhhhhquuqho.',
    'ohhHhhhhHhquyqso.', 'ohhHhhhhHhquuqso.', 'ohhHhhHhHhhqqsso.', 'ohHhHhHHhHHhHsSo.', 'oHHhDHHDhHDHHSo..', 'oDoHDoHDHoDHoo...', '.o.oo.oDDo.o.....'] },
  back: { tips: 10, eyes: [], mouth: null, cheeks: [], rows: [
    '...ohDDBbDDho....', '.oohhDDDDDDhhoo..', '.ohhhhhhhhhhhho..', 'ohhhhhhhhhhhhhho.', 'ohhhhhlhhhhhhhho.', 'qqhhhllhhhhhhhqq.', 'quhhhhhhhhhhhhuq.',
    'quhhHhhhhHhhhhuq.', 'oqhhHhhhhHhhHhqo.', 'ohhhHhhHhHhhHhho.', 'ohHhHhHHhHHhHHho.', 'oHHhDHHDhHDHHDHo.', 'oDoHDoHDHoDHoHDo.', '.o.oo.oDDo.o.oo..'] },
};
/** The lower rows of the head of the inner self, from the row `from` on. The bob of Rin has ends of its own: here the hair has none, it goes round the skull
 *  and on into the long hair (the director: the base hair must not be seen). */
const LONG_HEADS: Record<HeadView, { from: number; rows: Rows }> = {
  front: { from: 10, rows: ['.ohssssssssshho..', '.ohxxssssssSsho..', '..oHSssssssSHo...', '...ooSsssSoo.....', '.....osssoo......'] },
  three: { from: 10, rows: ['ohhhhhhssssssso..', '.ohhhhxxsssssso..', '..ohhhHSsssssSo..', '...ooHHHSsssSo...', '.....ooosssoo....'] },
  rear: { from: 7, rows: ['ohhhhhhhhhhhhhso.', 'ohhhhhhhhhhhhhso.', 'ohhhhhhhhhhhhsso.', '.ohhhhhhhhhhHsSo.', '..ohhhhhhhhHHSo..', '...ooHHHHHHooo...', '.....oooooo......'] },
  back: { from: 7, rows: ['ohhhhhhhhhhhhhho.', 'ohhhhhhhhhhhhhho.', 'ohhhhhhhhhhhhhho.', '.ohhhhhhhhhhhho..', '..ohhhhhhhhhho...', '...ooHHHHHHoo....', '.....oooooo......'] },
};
/** The long hair ends in three locks: the middle of each across the hair (-1 to 1), and how far down it goes. */
const LOCKS = [[-0.64, 0.93], [0, 1], [0.64, 0.95]] as const, LONG = 23;
/** Stars in it: how far down, and how far across. */
const STARS = [[0.42, -0.5], [0.5, 0.42], [0.58, -0.12], [0.67, 0.7], [0.72, -0.62], [0.8, 0.14]] as const;
/** The band of her headphones over the top of her head, for a head without the bow: the row of the head, and the dots of it. */
const BAND: Record<HeadView, readonly (readonly [row: number, ...at: number[]])[]> = {
  front: [[0, 4, 5, 6, 7, 8, 9, 10, 11], [1, 3, 12], [2, 2, 13], [3, 1, 14], [4, 1, 14]], back: [[0, 4, 5, 6, 7, 8, 9, 10, 11], [1, 3, 12], [2, 2, 13], [3, 1, 14], [4, 1, 14]],
  three: [[0, 9, 10], [1, 8, 9]], rear: [[0, 7, 8], [1, 8, 9], [2, 9, 10], [3, 10, 11], [4, 11, 12]],
};
/** Where things are fixed to a drawing, in dots from the point that she stands on: the knot of the ribbon, and her right and left hand. */
interface Anchors { knot: Dot; hands: readonly [Dot, Dot] }
const anchors = new WeakMap<Rows, Anchors>();
/** The anchors of a pose that does not lie. Fix a ribbon or a thing in her hands here, and never to a guessed place. */
export function anchorsOf(p: PixelPose): Anchors { const a = anchors.get(pixelRin(p)); if (!a) throw new Error('a figure that lies has no anchors'); return a; }
/** The bow for each height that it lags: up, at rest, down. The knot is column 8 of the last row. */
const BOWS: Record<-1 | 0 | 1, Rows> = {
  [-1]: ['....oo...oo......', '...obbo.obbo.....', '...obbo.obbbo....', '...obbBobBbbo....', '....obBbBbo......', '.....obbBo.......'],
  0: ['....oo...ooo.....', '...obbo.obbbo....', '...obbBobBbbo....', '....oobbbBoo.....'],
  1: ['..ooo.....ooo....', '.obbbo.o.obbbo...', '.obbBBobobBbbo...', '..oooobbBoooo....'],
};
/** The coat without its arms, nine rows, the letters inside the outline. Her head covers the first two rows: the third is
 *  the collar, narrower than the shoulders. */
const COATS: Record<'front' | 'three' | 'side' | 'rear' | 'back', Rows> = {
  front: ['........', '..gwwg..', '.gywwyg.', 'gGyyyyGg', 'ggywywgg', 'ggwyywgg', 'ggwwwwgg', 'gGwwwwGg', 'gGwwwkGg'],
  three: ['........', '..ggww..', '.ggywwy.', 'gGgyyyyg', 'gggywywg', 'ggggyywg', 'gGggwwwg', 'gGggwwwG', 'gGggwwkG'],
  side: ['.......', '..gggw.', '.ggyyyw', 'gGggyyw', 'gggggyw', 'gGgggww', 'gGgggww', 'gGgggww', 'gGgggww'],
  rear: ['........', '..gggg..', '.ggyyyg.', 'ggggyGgg', 'gggggggg', 'gGgggggg', 'gGggggGg', 'gGggggGg', 'gGcgcgGg'],
  back: ['........', '..gggg..', '.gyyyyg.', 'ggGyyGgg', 'gggggggg', 'gggggggg', 'gGggggGg', 'gGggggGg', 'gGcgcgGg'],
};
/** She sits with her arms around her knees. The outline is in the drawing. */
const SEATED: Record<'front' | 'three' | 'side' | 'rear' | 'back', Rows> = {
  front: LEAD_SIT.slice(18),
  three: ['..ooggywwygoo....', '..oggGywyyggo....', '..ogGgooooooo....', '..ogGokkKkkKko...', '..ogxgokKkkKkko..', '..ogGggggggyysgo.', '..okkoosooosoyo..', '..oyyoostootso...', '...oo.oyyooyyo...', '.....orrrorrro...', '.....ooooooooo...'],
  side: ['...oggyyywo......', '..oggggyywoo.....', '..ogGgggwokkoo...', '..ogGgxgookKkyo..', '..ogGgggggoKkso..', '..ogGgggggggyso..', '..okkooooooosso..', '..okKkkKkko.oyo..', '..oyyyyyyyo.oko..', '...ooooooo.orrro.', '...........ooooo.'],
  rear: LEAD_SIT_BACK.slice(18), back: LEAD_SIT_BACK.slice(18),
};
/** The same without those arms, for a pose with `reach`, so that she never has more than two: her skirt lies over her knees. From behind they do not show. */
const FREE: Partial<Record<keyof typeof SEATED, Rows>> = {
  front: ['..ooggywwyggoo...', '...oggwyywggo....', '...ogoooooogo....', '...okkkKkkKko....', '...oyyyyyyyyo....', '....ostooosto....', ...LEAD_SIT.slice(24)],
  three: ['..ooggywwygoo....', '...ogGywyyggo....', '...ogGgoooooo....', '...ogokkKkkKko...', '...oggokKkkKkko..', '..okkkkKkkKkkko..', '..oyyyyyyyyyyyo..', '...ooooostotso...', '......oyyooyyo...', '.....orrrorrro...', '.....ooooooooo...'],
  side: ['...oggyyywo......', '..oggggyywoo.....', '..ogGgggwokkoo...', '..ogGggwookKkyo..', '..ogGggwokkKkso..', '..ogGggokkkoyso..', '..okkoookkoosso..', ...SEATED.side.slice(7)],
};
/** A hand that rests on her knee when she sits. */
const ON_KNEE: Reach = [5, 4, 4];
const VIEW = ['front', 'three', 'side', 'rear', 'back'] as const;
type View = (typeof VIEW)[number];
type HeadView = Exclude<View, 'side'>;
/** Shoes inside the outline. The ankle is the first dot of the first row, on the left. */
const SHOES: Record<'flat' | 'heel' | 'toe' | 'hang' | 'front', Rows> = { flat: ['rr.', 'rrr'], heel: ['rrr', 'rr.'], toe: ['rr.', '.rr'], hang: ['rr', 'rr', '.r'], front: ['rr.', 'rrr'] };
const UMBRELLA: Rows = ['..........o..........', '.......ooowooo.......', '....ooowwlwlwwooo....', '..oowwwllwlwllwwwoo..', '.owwwlllwwlwwlllwwwo.', 'owwllllwwllllwwllllwo', 'olooollooolooollooolo', '.o...oo...o...oo...o.'];

// ---- the figure -----------------------------------------------------------------------------------------------------
/** The drawing is this wide and tall. Her feet are on the last row, under the middle column. */
export const PIXEL_W = 57, PIXEL_H = 62;
const CX = 28, FLOOR = PIXEL_H - 1, UP = 4, FORE = 4, THIGH = 5, SHIN = 6, TRUNK = 9;
const sin = (d: number) => Math.sin((d * Math.PI) / 180), cos = (d: number) => Math.cos((d * Math.PI) / 180);
interface V { s: number; f: number; d: number } // beside her (to her left), forward, down
const REST_ARM: Arm = [0, 6, 4], REST_LEG: Leg = [0, 0, 'flat'];

/** Her joints before they are put on the grid. The hips are at 0. */
function jointsOf(p: PixelPose) {
  const seen = (((p.way ?? 0) % 8) + 8) % 8, flip = seen > 4, way = flip ? 8 - seen : seen, yaw = way * 45, half = way === 2 ? 0 : -0.5;
  // a mirrored figure has her other hand to us, so left and right change places
  const pair = <T,>(v: readonly [T, T]): readonly [T, T] => (flip ? [v[1], v[0]] : v);
  // Her head is 16 dots wide, so her middle is half a dot to the left of the middle column. From the side it is on it.
  // (x to the right of the picture, y down, z to us). From the front her right hand is on the left of the picture.
  const put = (v: V) => { const z = v.f * cos(yaw) - v.s * sin(yaw) * 0.9; return { x: v.s * cos(yaw) + v.f * sin(yaw) + half, y: v.d + z * 0.22, z }; };
  const legs = pair(p.legs ?? [REST_LEG, REST_LEG]).map((l, k) => {
    const s = k ? 2.4 : -2.4, a = l[0], b = l[0] - l[1], hip = { s, f: 0, d: 0 }, knee = { s, f: THIGH * sin(a), d: THIGH * cos(a) }, foot = { s, f: knee.f + SHIN * sin(b), d: knee.d + SHIN * cos(b) };
    return { at: [put(hip), put(knee), put(foot)] as const, foot: l[2] ?? 'flat', k };
  });
  return { flip, way, yaw, half, legs, put, arms: pair(p.arms ?? [REST_ARM, REST_ARM]), reach: pair(p.reach ?? [null, null]) };
}
/** `look` for one who goes to the right and looks back over her shoulder from `from` to `to`: her face passes us on the way there and on the way back. `turn` is how long each pass takes. */
export const lookBack = (t: number, from: number, to: number, turn: number) => (t < from || t >= to ? 0 : t < from + turn || t >= to - turn ? -2 : -3);
/** The way she goes from one pose to the next, in dots forward: the foot that carries her stays on its dot. A pose with
 *  `go` (she is in the air, or she slides) says it itself. */
export function strideOf(from: PixelPose, to: PixelPose): number {
  if (to.go !== undefined) return to.go; if (from.seat !== undefined || to.seat !== undefined || from.air || to.air) return 0;
  // (the depth of each leg is left out: the lower foot is the one that the weight is on)
  const reach = (l: Leg) => ({ f: Math.round(THIGH * sin(l[0]) + SHIN * sin(l[0] - l[1])), d: THIGH * cos(l[0]) + SHIN * cos(l[0] - l[1]) }), a = (from.legs ?? [REST_LEG, REST_LEG]).map(reach), b = (to.legs ?? [REST_LEG, REST_LEG]).map(reach);
  const k = a[0]!.d >= a[1]!.d ? 0 : 1; return a[k]!.f - b[k]!.f;
}
/** Where her head is from where she stands: forward and down, in dots. Her loose parts trail behind this. */
export function crownOf(p: PixelPose): Dot {
  const low = p.seat !== undefined ? p.seat + 4 : Math.max(...jointsOf({ ...p, way: 2 }).legs.map((l) => Math.round(l.at[2].y))) + 2;
  return [(p.lean ?? 0) + (p.head?.[0] ?? 0), (p.sink ?? 0) + (p.head?.[1] ?? 0) - low - (p.air ?? 0)];
}

/** A row of the head where only the hair goes `n` dots to the side. Her cheek, her chin and their line stay (the director: her chin went with her hair). Where the hair leaves the face, its last dot fills the gap. */
function swung(row: string, n: number): string {
  if (!n) return row; const c = [...row], out = c.map(() => '.'); let a = c.findIndex((q) => 'sSx'.includes(q)), b = c.findLastIndex((q) => 'sSx'.includes(q));
  if (a < 0) { a = c.length; b = c.length; } else { while (c[a - 1] === 'o') a--; while (c[b + 1] === 'o') b++; }
  for (let i = 0; i < c.length; i++) { const x = i + n; if (i >= a && i <= b) out[i] = c[i]!; else if (i < a ? x >= 0 && x < a : x > b && x < c.length) out[x] = c[i]!; }
  if (a < c.length) { for (let i = a + n; i < a; i++) out[i] = c[a - 1]!; for (let i = b + 1; i <= b + n; i++) out[i] = c[b + 1]!; } return out.join('');
}

function face(d: Dots, h: Head, x: number, y: number, p: PixelPose) {
  const e = p.eyes ?? 'open', nod = p.nod ?? 0, m = p.mouth ?? 'none';
  h.eyes.forEach(([a, b], k) => {
    const X = x + a, Y = y + b + nod, out = k === 0 ? -1 : 1, put = (i: number, j: number, c: string) => d.set(X + i, Y + j, c);
    if (e === 'open' || e === 'wide') { put(0, 0, 'E'); put(0, 1, 'e'); if (e === 'wide') { put(0, -1, 'E'); put(out, 0, 'u'); put(-out, 0, 'u'); } }
    else if (e === 'half') { put(0, 0, 'S'); put(0, 1, 'E'); }
    else if (e === 'shut') { put(0, 1, 'E'); put(-out, 1, 'E'); }
    else if (e === 'happy') { put(0, 0, 'E'); put(-1, 1, 'E'); put(1, 1, 'E'); }
    else if (e === 'squeeze') { put(-out, 1, 'E'); put(0, 0, 'E'); put(0, 1, 'S'); }
    else if (e === 'sad') { put(0, 0, 'E'); put(0, 1, 'e'); put(out, 0, 'S'); put(-out, -1, 'H'); }
    else if (e === 'down') { put(0, 0, 'S'); put(0, 1, 'E'); put(0, 2, 'e'); }
    else { const s = e === 'left' ? -1 : 1; put(0, 0, 'u'); put(s, 0, 'E'); put(s, 1, 'e'); }
    if (p.tear !== undefined && k === 0) { put(0, 2, 'T'); put(0, 2 + (Math.floor(p.tear) % 3), 'T'); }
    if (p.blush) put(out === -1 ? 0 : 0, 2, 'n');
  });
  if (!h.mouth || m === 'none') return;
  const [a, b] = h.mouth, X = x + a, Y = y + b + Math.min(0, nod), put = (i: number, j: number, c: string) => d.set(X + i, Y + j, c);
  if (m === 'small') { put(0, 0, 'S'); put(1, 0, 'S'); }
  else if (m === 'i') { put(0, 0, 'm'); put(1, 0, 'm'); put(-1, 0, 'S'); }
  else if (m === 'o') { put(0, 0, 'M'); put(0, -1, 'm'); put(1, 0, 'M'); put(1, -1, 'm'); }
  else if (m === 'a') { put(0, 0, 'm'); put(0, -1, 'M'); put(1, 0, 'm'); put(1, -1, 'M'); put(-1, -1, 'M'); put(2, -1, 'M'); }
  else if (m === 'smile') { put(0, 0, 'm'); put(1, 0, 'm'); put(-1, -1, 'S'); put(2, -1, 'S'); }
  else { put(0, -1, 'm'); put(1, -1, 'm'); put(-1, 0, 'S'); put(2, 0, 'S'); }
}

const cache = new Map<string, Rows>();
/** Rin in a pose. Draw it with the middle of its last row where she stands (`Hand.spr`, `Hand.lead`). */
export function pixelRin(p: PixelPose): Rows {
  const key = JSON.stringify(p); let r = cache.get(key);
  if (!r) { r = build(p); if (cache.size > 4000) cache.clear(); cache.set(key, r); }
  return r;
}
function build(p: PixelPose): Rows {
  const g = new Dots(PIXEL_W, PIXEL_H), part = new Dots(PIXEL_W, PIXEL_H), { flip, way, yaw, half, legs, arms, reach: goes, put } = jointsOf(p), view = VIEW[way]!, side = view === 'side';
  const sat = p.seat !== undefined ? ((goes[0] || goes[1]) && FREE[view]) || SEATED[view] : null, reach = sat && sat === FREE[view] ? goes.map((r) => r ?? ON_KNEE) : goes;
  const lay = (inner = 'o') => { g.lay(part, 'o', inner); part.clear(); };
  const low = Math.max(...legs.map((l) => Math.round(l.at[2].y))) + 2, hip = p.seat !== undefined ? FLOOR - p.seat : FLOOR - 1 - low - (p.air ?? 0) + 1;
  const sink = p.sink ?? 0, lean = (p.lean ?? 0) * sin(yaw), sits = sat, top = hip - (sits ? sits.length + 1 : TRUNK + 1) + sink;

  // legs, the far one first
  const order = [...legs].sort((a, b) => a.at[2].z + a.at[1].z - b.at[2].z - b.at[1].z);
  const drawLeg = (l: (typeof legs)[number]) => {
    const pts = l.at.map((q): Dot => [CX + Math.round(q.x), hip + Math.round(q.y)]), steel = l.k === 1, [ax, ay] = pts[2]!;
    part.limb(pts, 1, (n) => (n === (steel ? 9 : 8) ? 'y' : n > 8 ? 'k' : steel && n === 7 ? 't' : 's'));
    const turned = view === 'front' || view === 'back', foot = SHOES[turned ? (l.foot === 'hang' ? 'hang' : 'front') : l.foot];
    part.stamp(foot, turned ? ax - (l.k ? 0 : 2) : ax - 1, ay, { flip: turned && !l.k }); lay();
  };
  if (!sits) order.forEach(drawLeg);

  // the skirt reaches over both knees
  const kx = legs.flatMap((l) => [l.at[1].x]), spread = Math.max(...kx) - Math.min(...kx), mid = (Math.max(...kx) + Math.min(...kx)) / 2 - half;
  const drawSkirt = () => {
    const rows = 6, w0 = side ? 3 : 4, w1 = Math.max(side ? 4 : 4.5, spread / 2 + 2.5);
    part.skirt(CX + half, hip - 1, rows, [w0, w1], (p.hem ?? 0) + mid * 0.45, (i, j) => (j === rows - 1 ? 'y' : i % 3 === 1 ? 'K' : 'k')); lay();
  };
  // arms
  const armOf = (k: number) => {
    const [a, b, out = 0] = arms[k]!, long = cos(a) * cos(out) < -0.2 ? 1.6 : 1, up = UP * long, fore = FORE * long, sgn = k ? 1 : -1, w = side ? 1 : way % 2 ? 4.4 : 5, shoulder = put({ s: sgn * w, f: 0, d: 0 });
    const dir = (x: number, o: number) => ({ s: sgn * sin(o), f: sin(x) * cos(o), d: cos(x) * cos(o) });
    const u = dir(a, out), v = dir(a + b, out * (Math.abs(b) > 60 ? 0.3 : 1)), el = put({ s: sgn * w + up * u.s, f: up * u.f, d: up * u.d }), to = reach[k], hand = to ? put({ s: sgn * to[0], f: to[1], d: to[2] }) : put({ s: sgn * w + up * u.s + fore * v.s, f: up * u.f + fore * v.f, d: up * u.d + fore * v.d });
    // the elbow of a hand on a point hangs under the middle of the way, and the more the arm is stretched forward the less it hangs
    if (to) { const hang = 2 * Math.min(1, Math.max(0, (UP + FORE + 3 - Math.hypot(to[1], Math.min(Math.abs(to[2]), Math.abs(to[1])))) / 3)), m = put({ s: sgn * (w + to[0]) * 0.5 + sgn * hang, f: to[1] * 0.5, d: to[2] * 0.5 + hang }); el.x = m.x; el.y = m.y; el.z = m.z; }
    // an arm is two dots wide, from its joint to the right. It starts one row under the collar, and `reach` counts from the collar
    const at = (q: { x: number; y: number }, point = false): Dot => [CX + Math.round(q.x + lean * 0.9 - (side ? (point ? 0 : 1) : 0.5)), top + (point ? 2 : 3) + Math.round(q.y)];
    return { pts: [at(shoulder), at(el), at(hand, !!to)] as const, z: hand.z + el.z * 0.5 + shoulder.z, high: hand.y < -4, k };
  };
  const two = [armOf(0), armOf(1)];
  const drawArm = (a: (typeof two)[number]) => {
    const [s, e, h] = a.pts, n = Math.max(Math.abs(e[0] - s[0]), Math.abs(e[1] - s[1])) + Math.max(Math.abs(h[0] - e[0]), Math.abs(h[1] - e[1]));
    part.limb([s, e, h], 2, (i, q) => (i >= n && n > 0 ? (a.k ? 't' : 's') : i === n - 1 ? 'y' : a.k === 0 && i === 3 && q === 0 ? 'x' : 'g')); lay('G');
  };
  const back = two.filter((a) => (side ? a.k === 1 : a.z < -0.6 && !a.high)), over = two.filter((a) => a.high && !back.includes(a)), body = two.filter((a) => !back.includes(a) && !over.includes(a));
  if (view === 'back' || view === 'rear') for (const a of over.splice(0)) back.push(a);
  // turned a little, the far arm is behind her head when she lifts it at her side (a wave, a hand on her ear). Hands over her head or in front of her stay in front
  if (view === 'three') { const i = over.findIndex((a) => { const r = reach[a.k]; return a.z < -0.6 && !!r && r[1] < 2 && r[2] > -10; }); if (i >= 0) back.push(...over.splice(i, 1)); }

  /** The long hair is one mass that starts in the middle of her skull, as wide as the head, so there is no seam. It is behind her from the front, and
   *  over her coat from behind. From the side it falls down her back, in line with the back of her head, so that her coat and her arm can be seen. Each dot looks for the nearest point of the middle line, so the dots of a lock stay together when it moves. */
  const drawHair = () => {
    const flow = p.long ?? p.flow; if (!flow) return; const last = flow.length - 1, short = !p.long, n = short ? 28 : LONG * 2, parts = short ? 0.38 : 0.7, line: { x: number; y: number; dx: number; dy: number; half: number }[] = [], root = side ? 5.6 : view === 'three' ? 6.8 : 7.2, low = side ? 4.6 : view === 'three' ? 7 : 7.8;
    let x = CX - 0.5 + lean + (p.head?.[0] ?? 0) * (side ? 1 : sin(yaw)) + (side ? -2 : view === 'three' ? -1 : view === 'rear' ? -0.5 : 0), y = top - (short ? 7 : 5) + (p.head?.[1] ?? 0), x0 = x, x1 = x, y0 = y, y1 = y;
    for (let i = 0; i <= n; i++) {
      const u = i / n, s = Math.max(0, u * 1.15 - 0.15) * last, k = Math.min(last - 1, Math.floor(s)), a = flow[k]! + (flow[k + 1]! - flow[k]!) * (s - k), blows = Math.min(1, Math.abs(a) / 70);
      const hangs = side && !short ? 1 - blows : 0, r = root - 0.6 * hangs, l = low - 1.6 * hangs, down = Math.min(1, u * 2);
      line.push({ x: x - (r - l) * down * hangs, y, dx: -sin(a), dy: cos(a), half: short ? 5.6 - 1.4 * u : r + (l - r) * down - blows * 2.2 * Math.sin(Math.PI * Math.min(1, u * 1.3)) }); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); x -= sin(a) / 2; y += cos(a) / 2;
    }
    for (let Y = Math.max(1, Math.floor(y0 - 9)); Y <= Math.min(FLOOR - 1, y1 + 9); Y++) for (let X = Math.max(1, Math.floor(x0 - 9)); X <= Math.min(PIXEL_W - 2, x1 + 9); X++) {
      let near = 1e9, at = 0; for (let i = 0; i <= n; i++) { const q = line[i]!, d = (X - q.x) ** 2 + (Y - q.y) ** 2; if (d < near) { near = d; at = i; } }
      const q = line[at]!, u = at / n, side2 = (X - q.x) * q.dy - (Y - q.y) * q.dx, v = side2 / q.half; if (near > q.half * q.half || (at === n && near > side2 * side2 + 0.5)) continue;
      // the ends: each lock gets thinner to its tip, so the gaps between them open
      if (u > parts && !LOCKS.some(([mid, end]) => u <= end && Math.abs(v - mid) < 0.36 - 0.24 * ((u - parts) / (end - parts)) ** (short ? 0.8 : 1.5))) continue;
      const strand = Math.abs(Math.abs(v) - 0.34) * q.half < 0.5; part.set(X, Y, u > 0.9 ? 'D' : u > 0.8 ? (strand ? 'D' : 'H') : strand && u > 0.34 ? 'H' : u > 0.4 && u < 0.52 && Math.abs(v + 0.66) * q.half < 0.55 ? 'l' : 'h');
    }
    if (p.long) for (const [u, v] of STARS) { const q = line[Math.round(u * n)]!, X = Math.round(q.x + q.dy * v * q.half), Y = Math.round(q.y - q.dx * v * q.half); if (part.has(X, Y)) part.set(X, Y, 'z'); }
    lay();
  };

  // head
  let knot: Dot = [CX, top];
  const drawHead = () => {
    const seenWay = way + (flip ? -1 : 1) * (p.look ?? 0), hw = ((seenWay % 8) + 8) % 8, hf = hw > 4, seen = VIEW[hf ? 8 - hw : hw]!, hv = seen === 'side' ? 'three' : seen, h = HEADS[hv], nod = p.nod ?? 0;
    const hx = CX - 8 + Math.round(lean + (p.head?.[0] ?? 0) * (side ? 1 : sin(yaw))), hy = top - 13 + (p.head?.[1] ?? 0) - (hv === 'back' || hv === 'rear' ? 0 : 1) + (hv === 'front' || hv === 'three' ? 1 : 0);
    // (the page of the head has `room` on each side, so that hair that swings keeps its line)
    const own = new Dots(PIXEL_W, PIXEL_H), room = 3, w = 16 + 2 * room, edge = '.'.repeat(room), trailing = p.hair ?? 0, long = p.long !== undefined;
    knot = [hx + 8, hy + 1];
    // the inner self has hair over her ears, no headphones, and no ends of a bob
    const rows = long ? [...h.rows.slice(0, LONG_HEADS[hv].from).map((r) => [...r].map((c, i) => ('quy'.includes(c) ? (i === 0 || r[i + 1] === '.' ? 'o' : 'h') : c)).join('')), ...LONG_HEADS[hv].rows] : h.rows;
    own.stamp(rows.map((r, j) => swung(edge + r + edge, long || j < h.tips ? 0 : Math.round(trailing * (hf ? -1 : 1) * Math.min(1, (j - h.tips + 1) / 2)))), 0, 8);
    face(own, h, room, 8, p);
    const [bx, by] = p.bow ?? [0, 0], bow = BOWS[Math.max(-1, Math.min(1, by)) as -1 | 0 | 1];
    if (!p.bare) own.stamp(bow, room, 8 - bow.length + (nod < 0 ? 1 : 0), { shift: (j) => (j < bow.length - 1 ? bx * (hf ? -1 : 1) : 0) });
    let crown = own.rows().map((s) => s.slice(0, w));
    // without the bow: hair where its knot and its shadow were, and the line that closes the top of her head
    if (p.bare) crown = crown.map((s, j) => (j === 7 ? (edge + h.rows[0]!.slice(0, 16) + edge).replace(/[^.]/g, 'o').replace(/^(\.*)o(.*)o(\.*)$/, '$1.$2.$3') : j === 8 || j === 9 ? s.replace(/[bBD]/g, 'h') : j === 10 ? s.replace(/hhhhh/, 'hllhh') : s));
    if (p.bare && !long) for (const [j, ...at] of BAND[hv]) crown[8 + j] = [...crown[8 + j]!].map((c, i) => (at.includes(i - room) ? 'q' : c)).join('');
    // the line round her head stops where the long hair goes on
    if (long || p.flow) crown = crown.map((s, j) => (j < 10 ? s : [...s].map((c, i) => ((c === 'o' || c === 'H' || (c === 'D' && j > 15)) && 'hHDlz'.includes(String.fromCharCode(g.a[(hy - 7 + j) * PIXEL_W + hx - room + (hf ? w - 1 - i : i)]!)) ? 'h' : c)).join('')));
    g.stamp(crown, hx - room, hy - 8 + 1, { flip: hf });
  };

  const onTop = view === 'rear' || view === 'back' || side; if (!onTop) drawHair();
  for (const a of back) if (!sits || reach[a.k]) drawArm(a);
  const coat = COATS[view], coatAt = CX - (side ? 3 : 4);
  if (sits) g.stamp(sits, CX - 8, hip - sits.length + 1);
  else { drawSkirt(); part.stamp(coat, coatAt, top + 1, { shift: (j) => lean * (1 - j / 8) }); lay(); }
  // from the side her long hair is behind her near arm, or the arm would start at the edge of the hair
  const bared = side && !!p.long, drawBody = () => { for (const a of body) if (!sits || reach[a.k]) drawArm(a); };
  if (!bared) drawBody();
  if (onTop) drawHair();
  if (bared) drawBody();
  const [ux, uy] = two[0]!.pts[2]; if (p.hold === 'umbrella') for (let j = 1; j < 27; j++) g.set(ux, uy - j, 'q');
  drawHead();
  if (p.hold === 'umbrella') g.stamp(UMBRELLA, ux - 10, uy - 33);
  for (const a of over) if (!sits || reach[a.k]) drawArm(a);

  let rows = g.rows(); if (flip) rows = rows.map((s) => [...s].reverse().join(''));
  if (!p.lie) {
    const at = ([x, y]: Dot): Dot => [(flip ? PIXEL_W - 1 - x : x) - CX, y - FLOOR], hand = (k: number): Dot => at(two.find((a) => a.k === k)!.pts[2]); anchors.set(rows, { knot: at(knot), hands: flip ? [hand(1), hand(0)] : [hand(0), hand(1)] }); return rows;
  }
  const t = trim(quarter(rows, p.lie)), pad = Math.floor((PIXEL_W - t[0]!.length) / 2);
  return [...Array.from({ length: PIXEL_H - t.length }, () => '.'.repeat(PIXEL_W)), ...t.map((s) => ('.'.repeat(pad) + s).padEnd(PIXEL_W, '.'))];
}
