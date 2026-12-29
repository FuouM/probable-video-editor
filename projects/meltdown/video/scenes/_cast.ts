// The cast of "Sleep": one way to put figures in a place, for a scene with one of them and for a scene with twenty.
//
// An `Actor` draws one figure or one thing at a point and says where its hands are. `one` makes an actor of somebody from
// _people.ts, `rinDoes` and `otherDoes` make one of Rin and of the inner self, and `duo` makes one of two who do a thing
// together. `troupe` takes a list of them. It draws the ones at the back first, and gives each one its shadow, its mirror
// image on a wet floor, and the light of the lamps of the place. `crowd`, `row` and `parade` make lists.
//
// The light, the shadows and the mirror images are those of the engine (`@pve/engine/dotcast`). The board is `cast.ts`.
import { DotCast, type DotActor, type DotPlayer, type Place } from '@pve/engine/dotcast';
import { act, canopy, person, poseOf, resident, stroll, type ActName, type Doing, type Extra, type Hair, type Held, type Look, type Wear } from './_people';
import { perform as acted, type ActName as RinAct } from './_pixel-rin-acts';
import { anchorsOf, PIXEL_INKS, type PixelPose } from './_pixel-rin';
import { other, otherPose, type OtherLook } from './_sleep-other';
import { Hand, hash, mix, pickOf, rin, type Inks, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** Draws a figure or a thing with its feet at (x, y), at the time of the page. */
export type Actor = DotActor<Hand>;
/** One of a troupe. The feet decide who is in front. */
export type Player = DotPlayer<Hand>;
const CAST = new DotCast(() => new Hand());
/** The dots of one actor alone. */
export const cut = (t: number, actor: Actor) => CAST.cut(t, actor);
/** One actor in a place, for a scene that has its own order of drawing. A place without `shade` gives no shadow here. */
export const stand = (p: Hand, x: number, y: number, actor: Actor, place: Place) => CAST.stand(p, x, y, actor, place);
/** Draws all of them, from the back to the front, with the light, the shadows and the wet floor of the place. */
export const troupe = (p: Hand, players: readonly Player[], place: Place) => CAST.troupe(p, players, place);

// ---- the actors -----------------------------------------------------------------------------------------------------------
/** Somebody of _people.ts who does an act. */
export const one = (l: Look, name: ActName, o: Doing = {}): Actor => (p, x, y) => act(p, x, y, l, name, o);
interface RinDoes { way?: PixelPose['way']; beat?: number; since?: number; with?: Partial<PixelPose>; inks?: Inks }
const drawn = (name: RinAct, t: number, o: RinDoes) => acted([{ at: o.since ?? 0, act: name, x: 0, y: 0, way: o.way ?? 0, ...(o.beat && { beat: o.beat }), ...(o.with && { with: o.with }) }], t).pose;
const handsAt = (pose: PixelPose, x: number, y: number): { hands: readonly [P2, P2] } | void => { if (pose.lie) return; const [a, b] = anchorsOf(pose).hands; return { hands: [[x + a[0], y + a[1]], [x + b[0], y + b[1]]] }; };
/** Rin in one of her acts, on the spot. */
export const rinDoes = (name: RinAct, o: RinDoes = {}): Actor => (p, x, y) => { const pose = drawn(name, p.t, o); rin(p, pose, x, y, o.inks ?? PIXEL_INKS); return handsAt(pose, x, y); };
/** The inner self in the same acts. */
export const otherDoes = (name: RinAct, o: RinDoes & { look?: OtherLook } = {}): Actor => (p, x, y) => { const pose = drawn(name, p.t, { ...o, with: { bare: true, ...o.with } }), look = { fade: 0, ...o.look }; other(p, pose, x, y, look); return handsAt(otherPose(pose, p.t, look.hair), x, y); };

/** What two do together. The first one stands on the left. */
export type Together = 'hands' | 'five' | 'whisper' | 'talk' | 'umbrella' | 'lift' | 'dance' | 'hug';
/** Two of _people.ts who do one thing together: their hands meet at the same dot, and one drawing answers the other. The point is between them. */
export function duo(a: Look, b: Look, what: Together, o: { beat?: number; cel?: number; way?: 'left' | 'right'; color?: string } = {}): Actor {
  const low = Math.min(a.tall, b.tall), reach = 9 + Math.round(low * 0.6);
  return (p, x, y) => {
    const n = o.beat ? Math.floor((p.t / o.beat) * 2 + 1e-6) : Math.floor(p.t * 5 + hash(a.seed, 5) * 9), s = n % 2, to = (dx: number, up: number): P2 => [x + dx, y - up]; let A: Held, B: Held;
    if (what === 'hands' || what === 'umbrella') { // they walk next to each other, in step
      const way = o.way ?? 'right', f = way === 'left' ? -1 : 1, under = what === 'umbrella', gap = under ? 6 : 7, cel = o.cel, pose = (l: Look, k: number) => ({ ...poseOf(cel === undefined ? 'stand' : 'walk', p.t, l.seed, cel === undefined ? {} : { cel: cel + k }), way, eyes: 'happy' as const, mouth: 'smile' as const }), m = to(0, under ? 15 + low : reach), pa = pose(a, 0), pb = pose(b, 4);
      A = person(p, x - gap * f, y, a, { ...pa, on: [under ? m : null, under ? null : m] }); B = person(p, x + gap * f, y, b, { ...pb, on: under ? [null, null] : [null, m] }); if (under) canopy(p, x, A.hands[0][1], 15 + Math.max(a.tall, b.tall) - low, 17, o.color ?? a.colors.extra, a.colors.line);
    } else if (what === 'five') { const hit = n % 8, up = hit === 3 || hit === 4, back = hit === 2, m = to(0, 21 + low), air = up ? 2 : 0; A = person(p, x - 7, y, a, { way: 'right', air, dip: back ? 1 : 0, on: up ? [m, null] : back ? [to(-12, 20), null] : [null, null], eyes: 'happy', mouth: up ? 'o' : 'smile' }); B = person(p, x + 7, y, b, { way: 'left', air, dip: back ? 1 : 0, on: up ? [m, null] : back ? [to(12, 20), null] : [null, null], eyes: 'happy', mouth: up ? 'o' : 'smile' }); if (hit === 3) for (const [i, j] of [[0, -6], [-4, -4], [4, -4]] as const) p.rect(m[0] + i, m[1] + j, 1, 2, '#fff4c0'); }
    else if (what === 'whisper') { const m = to(-1, 20 + low); B = person(p, x + 5, y, b, { way: 'front', eyes: n % 12 > 7 ? 'happy' : 'open', mouth: n % 12 > 7 ? 'smile' : undefined }); A = person(p, x - 7, y, a, { way: 'right', lean: 2, nod: 1, on: [m, null], eyes: 'down', mouth: s ? 'o' : undefined }); }
    else if (what === 'talk') { A = act(p, x - 10, y, a, 'talk', { way: 'right', since: -100 }); B = act(p, x + 10, y, b, 'talk', { way: 'left', since: -101 }); }
    else if (what === 'lift') { const f = o.way === 'left' ? -1 : 1, up = 13 + a.tall - s; B = person(p, x - 4 * f, y - up, b, { way: o.way ?? 'right', sit: 4, hands: [[6, 13], [6, 13]], eyes: 'happy', mouth: s ? 'o' : 'smile' }); A = person(p, x, y, a, { way: o.way ?? 'right', dip: s, hands: [[3, 16], [3, 16]], eyes: 'happy', mouth: 'smile' }); }
    else if (what === 'dance') { const q = n % 4, d = [0, 1, 0, -1][q]!, m1 = to(d, 14 + low), m2 = to(d, 19 + low); A = person(p, x - 7 + d, y, a, { way: 'right', step: d, dip: s, on: [m1, m2], sway: -d, eyes: 'happy', mouth: 'smile' }); B = person(p, x + 7 + d, y, b, { way: 'left', step: -d, dip: s, on: [m1, m2], sway: d, eyes: 'happy', mouth: 'smile' }); }
    else { const calm = Math.floor(p.t * 1.2 + hash(a.seed, 6)) % 2; B = person(p, x + 4, y, b, { way: 'left', nod: 1, lean: 1, on: [to(-4, 13), to(-4, 11)], eyes: 'shut', mouth: 'smile', dip: calm }); A = person(p, x - 4, y, a, { way: 'right', nod: 1, lean: 1, on: [to(5, 14 + Math.round(low / 2)), null], eyes: 'shut', mouth: 'smile', dip: calm }); }
    return { hands: [A.hands[0], B.hands[0]] };
  };
}

// ---- crowds ----------------------------------------------------------------------------------------------------------------
const MORE_WEAR: readonly Wear[] = ['coat', 'coat', 'skirt', 'sweater', 'hoodie', 'dress', 'shirt', 'stripes'], MORE_EXTRA: readonly Extra[] = ['scarf', 'pack', 'blush', 'beret', 'cap', 'phones', 'glasses'], MORE_HAIR: readonly Hair[] = ['short', 'bob', 'long', 'tail', 'bun', 'curly', 'twin', 'twin'];
/** Somebody for a crowd: `resident` with coats, skirts, scarves, bags and two tails of hair. The rooms of the house keep `resident`, so nobody there changes. */
export function passer(seed: number, over: Parameters<typeof resident>[1] = {}): Look {
  const wear = pickOf(MORE_WEAR, hash(seed, 31)), base = resident(seed, { ...over, ...(!over.wear && { wear }) }), beard = base.extra.includes('beard'), extra = [...new Set([...base.extra, ...(hash(seed, 32) < 0.6 ? [pickOf(MORE_EXTRA, hash(seed, 33))] : [])])].filter((e, i, all) => !(['cap', 'beret', 'band', 'phones'].includes(e) && all.findIndex((q) => ['cap', 'beret', 'band', 'phones'].includes(q)) < i));
  return { ...base, extra: over.extra ?? extra, hair: over.hair ?? (beard || base.hair === 'bald' ? base.hair : pickOf(MORE_HAIR, hash(seed, 34))) };
}
/** Everybody in the light of a place: all colours go toward `to`. */
export function inAir(l: Look, to: string, k: number, line = l.colors.line): Look { const c = Object.fromEntries(Object.entries(l.colors).map(([n, v]) => [n, mix(v, to, k)])) as unknown as Look['colors']; return { ...l, colors: { ...c, line } }; }

/** What people do when they only stand around. */
const IDLE: readonly ActName[] = ['stand', 'hum', 'phone', 'drink', 'eat', 'talk', 'laugh', 'point', 'fan', 'wave', 'gaze', 'read'];
interface Crowd { seed?: number; n: number; /** x, y, width and height of the floor that they stand on. */ on: readonly [number, number, number, number]; acts?: readonly ActName[]; /** Dots between two of them (default 15). A row further back counts more. */ gap?: number; beat?: number; free?: (x: number, y: number) => boolean; look?: Parameters<typeof resident>[1] }
const crowds = new Map<string, readonly { x: number; y: number; l: Look; name: ActName; way: 'left' | 'right' }[]>();
/** `n` different people who stand on a floor, and nobody stands in another one. The same seed gives the same crowd at any time. */
export function crowd({ seed = 1, n, on: [x, y, w, h], acts = IDLE, gap = 15, beat, free = () => true, look }: Crowd): Player[] {
  const key = JSON.stringify([seed, n, x, y, w, h, acts, gap, look]); let list = crowds.get(key);
  if (!list) { const out: { x: number; y: number; l: Look; name: ActName; way: 'left' | 'right' }[] = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const a = Math.round(x + hash(seed, i, 1) * w), b = Math.round(y + hash(seed, i, 2) * h); if (!free(a, b) || out.some((q) => hypot(q.x - a, (q.y - b) * 1.6) < gap)) continue; out.push({ x: a, y: b, l: passer(seed * 100 + i, look), name: pickOf(acts, hash(seed, i, 3)), way: a > x + w / 2 ? 'left' : 'right' }); } crowds.set(key, (list = out)); }
  return list.map((q) => ({ x: q.x, y: q.y, actor: one(q.l, q.name, { ...(beat && { beat }), ...(!['stand', 'hum', 'phone', 'fan', 'wave', 'gaze', 'cheer', 'clap', 'dance', 'sit', 'picnic'].includes(q.name) && { way: q.way }) }) }));
}
/** People in a line, such as at a stall. The first one stands at (x, y), and `dx` goes to the next one. */
export const row = (looks: readonly Look[], x: number, y: number, dx: number, name: (i: number) => ActName, o: (i: number) => Doing = () => ({})): Player[] => looks.map((l, i) => ({ x: x + i * dx, y: y + (i % 2), actor: one(l, name(i), { way: dx > 0 ? 'left' : 'right', ...o(i) }) }));
/** Somebody on the way from `x`: `speed` steps on each beat (default 1). The body goes only as far as the shoe pushes, and a shoe on the ground does not move. */
export function parade(l: Look, t: number, o: { from: number; y: number; dir: 1 | -1; at?: number; beat: number; how?: 'walk' | 'run' | 'skip' | 'carry'; hold?: Doing['hold'] }): Player {
  const { how = 'walk', at = 0 } = o, step = how === 'walk' || how === 'carry' ? 6 : how === 'run' ? 10 : 7, { x, cel } = stroll(how, ((t - at) / o.beat) * step); return { x: Math.round(o.from + o.dir * x), y: o.y, actor: one(l, how, { cel, way: o.dir > 0 ? 'right' : 'left', ...(o.hold !== undefined && { hold: o.hold }) }) };
}

// ---- a few things for any place -----------------------------------------------------------------------------------------------
const LINE = '#1a1230';
/** A bench seen from the front, for `sit`: draw the one who sits a dot in front of it. */
export const bench = (w = 34, c = '#a8704c'): Actor => (p, x, y) => { const a = x - (w >> 1); for (const q of [a + 2, a + w - 5]) { p.box(q, y - 7, 3, 8, LINE, mix(c, LINE, 0.4)); } for (const [b, h] of [[y - 15, 4], [y - 9, 4]] as const) { p.box(a, b, w, h, LINE, c, mix(c, '#fff0d8', 0.35)); } };
/** A street lamp. Its light is at (x, y - 45): give the same point to `lamps`. */
export const lampPost = (glow = '#ffd890'): Actor => (p, x, y) => { p.rect(x - 1, y - 40, 3, 41, LINE); p.rect(x, y - 40, 1, 40, '#5c5488'); p.rect(x - 3, y - 2, 7, 3, LINE); p.box(x - 4, y - 50, 9, 11, LINE, glow); p.rect(x - 1, y - 47, 3, 5, '#fffbe8'); p.rect(x - 5, y - 51, 11, 2, LINE); };
/** A small round table with cups. */
export const table = (c = '#e8dcc8'): Actor => (p, x, y) => { p.rect(x - 1, y - 9, 3, 10, LINE); p.rect(x - 5, y, 11, 1, LINE); p.box(x - 11, y - 12, 23, 4, LINE, c); for (const [q, k] of [[-6, '#fff4e0'], [4, '#e8848c']] as const) { p.box(x + q - 1, y - 16, 5, 5, LINE, k); } };
/** Boxes on each other. */
export const crates = (n = 3, c = '#b8805c'): Actor => (p, x, y) => { for (let i = 0; i < n; i++) { const a = x - 12 + (i % 2) * 12 + (i > 1 ? 6 : 0), b = y - 10 - (i > 1 ? 10 : 0); p.box(a - 1, b - 1, 13, 12, LINE, c, mix(c, '#fff0d8', 0.4)); p.line(a + 1, b + 8, a + 9, b + 2, mix(c, LINE, 0.35)); } };
