// The two in the run of "Sleep" (the director: the inner self takes Rin by the hand and runs for it). The inner self is in front. A foot that carries stays on its
// dot of the ground, their hands meet in one point, and the ribbon goes from knot to knot in the wind. At the end they stand as
// the next part (_sleep-one.ts) has them.
import { lerp } from '@pve/engine/util';
import { anchorsOf, lookBack, type Leg, type PixelPose, type Reach } from './_pixel-rin';
import { bond, knotAt, tiedOther } from './_sleep-bond';
import { slung } from './_sleep-keys';
import { blink, HAS, LEAVES, lifts, shines, taken } from './_sleep-run-item';
import { clamp01, depthSpace, held, lit, mix, ramp, rin, soft, type Hand, type Inks, type P2 } from './_sleep-kit';
import { OTHER_INKS, otherPose, type HairMove } from './_sleep-other';
import { under } from './_sleep-shadow';
import { along, legTo, type Foot, type Key } from './_sleep-penrose-run';
import { BRAKE, CRASH, JUMPS, REACH, STANDS, STAY, camOf, floorAt, groundAt, jumpAt, paceOf, placeOf, stepAt, timeOf } from './_sleep-run-way';

/** They let go here. The inner self turns round from `TURNS` on. */
const LETS = 59.3, TURNS = 62;

const planted = (n: number) => !JUMPS.some((j) => n > j.from && n < j.to);
/** The way of a foot through the air: back and up, under the body, and forward. In a jump both legs open. */
const SWING: readonly Key[] = [[0, -7, 8], [0.16, -10, 4], [0.38, -7, 1], [0.6, 3, 2], [0.8, 9, 4], [1, 7, 8]];
const LEADS: readonly Key[] = [[0, -7, 8], [0.16, -9, 5], [0.4, -3, 3], [0.62, 7, 3], [0.85, 10, 4], [1, 7, 8]], TRAILS: readonly Key[] = [[0, 4, 3], [0.2, 9, 3], [0.45, 9, 4], [0.72, -4, 5], [1, -8, 2]], OPENS: readonly Key[] = [[0, 4, 3], [0.25, 10, 2], [0.7, 10, 4], [1, 7, 8]], STAYS: readonly Key[] = [[0, -7, 8], [0.25, -10, 4], [0.75, -9, 3], [1, -8, 2]];
/** The steps in which the inner self looks back at Rin. */
const LOOKS = [[7, 11], [38, 42], [49, 53]] as const;
interface Body { pose: PixelPose; /** On the page. */ x: number; y: number }
/** One of them at the time t, without her hands. */
function body(who: 0 | 1, t: number): Body {
  const n = stepAt(t), at = placeOf(who, n), X = Math.round(at), x = X - camOf(t), v = paceOf(who, n), stand = STANDS[who]!; if (n >= stand) return { pose: { way: 2 }, x, y: 140 };
  const jump = jumpAt(n), ahead = (m: number) => REACH * paceOf(who, m), spot = (m: number) => Math.round(placeOf(who, m) + ahead(m)), legOf = (m: number) => ((m + who) & 1) as 0 | 1;
  // (her legs are bent when she runs, and straight again when she stands)
  const hip = Math.round(lerp(11, 8, Math.min(1, v * 1.6))), last = Math.floor(n + 1e-6), full = v > 0.7;
  const feet = [0, 1].map((leg) => {
    if (jump) { const same = legOf(jump.from) === legOf(jump.to), u = ramp(n, jump.from + STAY, jump.to), back = legOf(jump.from) === leg; return { foot: along(back ? (same ? LEADS : STAYS) : same ? TRAILS : OPENS, u), kind: (u > 0.86 && legOf(jump.to) === leg ? 'heel' : 'hang') as Leg[2], on: false, m: 0 }; }
    let m = last; while (legOf(m) !== leg || !planted(m)) m--; const f = spot(m) - X, stays = Math.max(STAY, Math.min(1.3, STAY / Math.max(0.3, v)));
    if (n - m <= stays + 1e-6 && f >= -REACH - 1) return { foot: [f, hip] as Foot, kind: (full && f > 3 ? 'heel' : full && f < -3 ? 'toe' : 'flat') as Leg[2], on: true, m };
    const u = clamp01((n - m - stays) / (2 - stays)), [a, b] = along(SWING, u), k = Math.min(1, v * 1.2); return { foot: [Math.round(a * k), Math.round(lerp(hip, b, k))] as Foot, kind: 'toe' as Leg[2], on: false, m };
  });
  const low = Math.max(...feet.map((q) => Math.min(11, q.foot[1]))), stands = feet.filter((q) => q.on).sort((a, b) => b.m - a.m)[0]; let y: number;
  if (stands) y = groundAt(spot(stands.m), t) + low - Math.max(...feet.filter((q) => q.on).map((q) => q.foot[1]));
  else { // in the air, from the place of the last step to the place of the next one
    const from = jump ? jump.from : last, to = jump ? jump.to : last + 1, w = ramp(n, from + STAY, to), up = 4 * (jump ? jump.high : 5 * v) * w * (1 - w); y = Math.round(lerp(groundAt(spot(from), Math.min(t, timeOf(from + STAY))), groundAt(spot(to), t), w) - up) + low - hip;
  }
  // the loose parts have four drawings for each step: she lands, goes down, pushes, and flies. The inner self leans into the run and looks back at Rin now
  // and then. Rin is pulled: her head comes later than her body, and her free arm flies behind her
  const fast = Math.min(1, v * 1.4), u = jump ? ramp(n, jump.from + STAY, jump.to) : 0, cel = Math.min(3, Math.floor((n - last) * 4 + 1e-6)), wide = (k: number) => -feet[k]!.foot[0] * 8 * fast, go = (a: number) => Math.round(a * fast);
  const pump = (k: number) => [Math.round(wide(k)), Math.round(lerp(6, 88, fast)), 6] as const, flies = [go(-62 + [0, -14, 6, 22][cel]!), go(26 + 12 * (cel & 1)) + 6, go(16) + 6] as const, calm = n > BRAKE + 1.2;
  const look = who ? 0 : LOOKS.reduce((q, [a, b]) => q + lookBack(n, a, b, 0.4), 0), head = v < 0.5 ? undefined : who ? ([[-1, 0], [-1, 1], [0, 1], [0, 0]] as const)[cel]! : ([[1, 0], [1, 1], [1, 0], [1, 0]] as const)[cel]!;
  return { x, y, pose: { way: 2, lean: go(calm ? 1 : who ? 3 : 4 + (cel === 3 ? 1 : 0)), look, ...(head && { head }), legs: [legTo(feet[0]!.foot, feet[0]!.kind), legTo(feet[1]!.foot, feet[1]!.kind)], arms: jump ? (who ? [[-110 + 50 * u, 20, 20], [80, 16, 8]] : [[70, 20, 8], [130 - 60 * u, 16, 14]]) : [who ? flies : pump(0), pump(1)], hair: v > 0.3 ? (cel < 2 ? -1 : -2) : 0, bow: [v > 0.3 ? -1 : 0, jump ? (u < 0.45 ? 1 : -1) : v > 0.5 ? [0, 1, 0, -1][cel]! : 0], hem: go([1, 0, -1, -2][cel]!) + (jump && u > 0.4 ? 2 : 0) } };
}
/** Puts her hand `k` (0 is the right one) on a point of the page. */
function holds(b: Body, k: 0 | 1, at: P2) {
  const zero: Reach = [3, 0, 0], q = anchorsOf({ way: b.pose.way!, legs: b.pose.legs, lean: b.pose.lean, reach: k ? [null, zero] : [zero, null] }).hands[k], r: Reach = [3, Math.round(at[0]) - b.x - q[0], Math.round(at[1]) - b.y - q[1]], old = b.pose.reach ?? [null, null]; b.pose.reach = k ? [old[0], r] : [r, old[1]];
}
const handOf = (b: Body, k: 0 | 1): P2 => { const q = anchorsOf(b.pose).hands[k]; return [b.x + q[0], b.y + q[1]]; };

interface Two { rin: Body; me: Body; /** How much the wind of the run has the ribbon, 0 to 1. */ wind: number; hair: HairMove }
function twoAt(t: number): Two {
  const n = stepAt(t), me = body(0, t), her = body(1, t), wind = Math.min(1, paceOf(0, n) * 1.5) * soft(ramp(t, timeOf(0), timeOf(2.5))), s = t - timeOf(TURNS), free = soft(ramp(n, LETS, LETS + 1.2));
  // the hands: her left one is in the right one of the inner self
  if (free < 1) {
    const mid: P2 = [Math.round((me.x + her.x) / 2) + 1, Math.round((me.y + her.y) / 2) - 19], to = (b: Body, k: 0 | 1): P2 => { if (!free) return mid; const r = handOf(b, k); return [lerp(mid[0], r[0], free), lerp(mid[1], r[1], free)]; }, a = to(me, 0), b = to(her, 1); holds(me, 0, a); holds(her, 1, b);
  }
  // her free hand goes up to the keyboard over her head
  if (lifts(t)) me.pose = { ...me.pose, look: 0, arms: [me.pose.arms![0], [168, 8, 10]] };
  const wow = n < 3 || (n > 15.6 && n < 18.5); her.pose = { ...her.pose, eyes: wow ? 'wide' : n > 33 && n < 56 ? 'happy' : 'open', mouth: n < 3 ? 'o' : n > 16 && n < 20 ? 'a' : n > 32 && n < 58 ? 'smile' : 'small', blush: n > 32 };
  me.pose = { ...me.pose, eyes: (n > 16 && n < 20) || (n > 31 && n < 38) ? 'happy' : 'open', mouth: n > 31 && n < LEAVES ? 'a' : n > 16 && n < 58 ? 'smile' : 'small', nod: lifts(t) ? -1 : 0 };
  if (s >= 0) me.pose.way = s < 0.06 ? 1 : s < 0.12 ? 0 : s < 0.18 ? 7 : 6;
  // they breathe out when they stand
  if (t > 285.52) her.pose.sink = 1; if (t > 285.72) me.pose.sink = 1;
  return { rin: her, me, wind, hair: { t, at: (T) => [placeOf(0, stepAt(T)), hairRow(T)], wind: (T) => -150 * paceOf(0, stepAt(T)) } };
}
/** The row of her body for her hair: only the jumps, so that a step does not shake it. */
const hairRow = (t: number) => { const n = stepAt(t), j = jumpAt(n); if (!j) return 0; const w = ramp(n, j.from + 0.5, j.to); return -4 * j.high * w * (1 - w); };

/** The keyboard hangs here, from her feet. */
const BACK: P2 = [-7, -19];
// ---- the drawing -------------------------------------------------------------------------------------------------------------------------
/** Seconds of full wind from now to the end, below 0. The waves of the ribbon go faster in the wind, and this keeps their place when it gets less. */
const blew = (t: number) => { const a = timeOf(STANDS[0]! - 3), long = timeOf(STANDS[0]!) - a, d = Math.min(long, Math.max(0, t - a)); return Math.min(0, t - a) + d - (d * d) / (2 * long) - long / 2; };
/** The ribbon from knot to knot. In the wind its long middle flies behind them, and when they stand it hangs, just as `bond` draws it. `part` (0 to 1) is how much of it to
 *  draw, from its middle to its ends. */
function streamer(p: Hand, t: number, a: P2, b: P2, wind: number, part = 1) {
  if (wind <= 0 && part >= 1) { bond(p, t, a, b, 8, 1.4); return; }
  const T = held(t, 15), mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 16], c: P2 = [lerp(mid[0], b[0] - 62, wind), lerp(mid[1], b[1] - 14 + 6 * Math.sin(T * 3.1), wind)], n = Math.ceil(50 + 110 * wind), wave = lerp(1.4, 4.2, wind), F = blew(T);
  for (let i = 0; i <= n; i++) { const u = i / n; if (Math.abs(u - 0.5) * 2 > part) continue; const q = 1 - u, x = q * q * a[0] + 2 * q * u * c[0] + u * u * b[0], y = q * q * a[1] + 2 * q * u * c[1] + u * u * b[1] + wave * Math.sin(u * 9 - T * 5 - F * 6) * Math.sin(Math.PI * u), turn = Math.sin(u * 13 - T * 4 - F * 5), w = Math.max(2, Math.round(3 * (0.45 + 0.55 * Math.abs(turn)))), top = Math.round(y) - (w >> 1); p.rect(x, top, 1, w, turn < -0.2 ? '#a8a8e0' : '#fdfaff'); p.dot(x, top + w, '#a8a8e0'); }
}
/** Her hair in the wind. When she stands it comes to rest, as it is without a wind. */
function combed(pose: PixelPose, t: number, hair: HairMove): PixelPose { const a = otherPose(pose, t, hair), k = soft(ramp(t, 285.55, 285.8)); if (!k) return a; const b = otherPose(pose, t); return { ...a, long: a.long!.map((v, i) => Math.round(lerp(v, b.long![i]!, k) / 2) * 2) }; }
const NIGHTLY = [0, 1, 2, 3, 4].map((i) => lit(mix('#6c84d8', '#8c94e0', i / 4), 0.2 - i * 0.01)), MINE: readonly Inks[] = [0, 1, 2, 3, 4].map((i) => Object.fromEntries(Object.entries(OTHER_INKS).map(([k, c]) => [k, mix(c, '#5c70d0', 0.12 - i * 0.03)])));
const space = depthSpace();
/** Both of them, the ribbon and the keyboard. */
export function drawTwo(p: Hand, t: number) {
  const { rin: her, me, wind, hair } = twoAt(t), n = stepAt(t), day = Math.max(0, Math.min(4, Math.round(ramp(t, 279.5, 284.5) * 4))), pose = combed({ bow: [0, 0], ...me.pose }, t, hair), way = pose.way ?? 2, left = way > 4, white = blink(t), tone = (c: string) => (white ? mix(c, '#ffffff', white / 32) : c), at: P2 = [me.x + (left ? -BACK[0] : BACK[0]), me.y + BACK[1]];
  const load = () => { if (n < HAS) return; if (way === 2 || way === 6) slung(p, ...at, tone, left ? -1 : 1); else slung(p, me.x + (way === 1 ? BACK[0] : way === 7 ? -BACK[0] : 0), me.y + BACK[1], tone, left ? -1 : 1); }; // (its end looks out behind her in three quarters, so that it does not vanish while she turns)
  const a = knotAt(pose, me.x, me.y), b = knotAt(her.pose, her.x, her.y);
  // the ribbon hangs before them when they stand, and in the wind it flies behind them. It slides over their heads from one to the other: its middle, which is between them, is the first to come before them
  const before = Math.max(1 - ramp(t, CRASH, CRASH + 0.17), ramp(t, 285.46, 285.76)); shines(p, t, me.x);
  // their shadows are on the ground, also while they fly over it
  const cam = camOf(t); for (const b of [me, her]) { const y = floorAt(b.x + cam, t); if (y !== null) under(p, b.x, y, Math.max(0, y - b.y), '#14163c', (x) => floorAt(x + cam, t)); }
  // all of them run on one line
  const add = (name: string, rank: number, draw: () => void) => space.add({ name, z: 0, rank, direct: true, draw });
  if (before < 1) add('ribbon behind them', -1, () => streamer(p, t, a, b, wind)); if (before > 0) add('ribbon', 2, () => streamer(p, t, a, b, wind, before)); add('other', 0, () => tiedOther(p, pose, me.x, me.y, t, { fade: 0, inks: MINE[day]!, hair })); add('rin', 1, () => rin(p, her.pose, her.x, her.y, NIGHTLY[day]!));
  space.add({ name: 'keyboard', on: 'other', under: way !== 2 && way !== 6, direct: true, draw: load }).draw(p); taken(p, t, me.x, at);
}
