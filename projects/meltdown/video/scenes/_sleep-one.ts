// "Sleep", 4:45.8 to 4:53.5: the goodbye, the pull, and the merge (the director). Both are on the last roof, and the water is calm. The inner self goes back step by
// step and waves: "a morning without me". Rin runs, gets hold of her hand, and pulls her back. The pull goes on as a whirl in the ribbon, and they are
// one Rin. The ribbon is hers now, and it is very long. The keyboard is the watch on her wrist now (_sleep-one-watch.ts), and she looks at it.
// The place is in _sleep-one-place.ts, and the cloth and the times are in _sleep-one-ribbon.ts.
import { lerp } from '@pve/engine/util';
import { bond, knotAt, tiedOther } from './_sleep-bond';
import { slung } from './_sleep-keys';
import { H, W, breath, depthSpace, dither, hash, held, jolt, lit, mix, mixed, ramp, rin, soft, type Hand, type Inks, type Kit, type P2 } from './_sleep-kit';
import { ROOF, place, warmth } from './_sleep-one-place';
import { behindFold, drawFold, fallsBetween, folded } from './_sleep-run-fold';
import { drawWash, sea } from './_sleep-run-wave';
import { BEATS, mergeLight, streamers, taut, whirl } from './_sleep-one-ribbon';
import { skyEnglish, skyWords } from './_sleep-one-sky';
import { dial, shining, worn } from './_sleep-one-watch';
import { OTHER_INKS } from './_sleep-other';
import { anchorsOf, type Leg, type PixelPose, type Way } from './_pixel-rin';
import { under } from './_sleep-shadow';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';

const { crash, look, back, wave, grab, yank, one: merged, open, watch } = BEATS;
/** Where their feet are, where each of them starts, and where the one Rin stands. */
const Y = 140, HERS = 136, OTHERS = 176, MID = 160;
/** Her steps to the edge, each one on a snare, and the start of the run of Rin. */
const STEPS = [back, 287.63636, 288.36364] as const, EDGE = 203, RUNS = 288.30, WINDS = 289.2;
/** The place of the watch on the page. The next part goes into it. */
const WATCH: P2 = [151, 116];
interface Figure { pose: PixelPose; x: number; y: number; air: number }

const PACE: readonly (readonly [Leg, Leg])[] = [[[34, 10, 'heel'], [-30, 20, 'toe']], [[8, 8, 'flat'], [10, 74, 'hang']], [[-30, 20, 'toe'], [34, 10, 'heel']], [[10, 74, 'hang'], [8, 8, 'flat']]];

const HOLDS: PixelPose = { way: 2, reach: [[1, 13, 1], [1, 4, 3]] }, HELD: PixelPose = { way: 6, reach: [[1, 2, 4], [1, 13, 1]] };

function otherAt(t: number): Figure {
  const n = STEPS.filter((at) => t >= at - 0.3).length, x = STEPS.reduce((q, at) => q + ((EDGE - OTHERS) / 3) * soft(ramp(t, at - 0.3, at)), OTHERS), at = STEPS[n - 1] ?? 0, step = n > 0 && t < at, T = held(t, 12);
  if (t < grab) {
    const waves = soft(ramp(T, wave - 0.2, wave + 0.1)), w = Math.floor(t * 5.5) % 2, sea = t > look && t < 286.72;
    return { x, y: Y, air: 0, pose: { way: sea || waves > 0 ? 7 : 6, look: sea ? 1 : 0, legs: step ? [[-22, 14, 'toe'], [20, 6, 'heel']] : [[0, 0, 'flat'], [0, 0, 'flat']], ...(waves > 0 ? { reach: [[lerp(6, w ? 15 : 18, waves), lerp(1, 0, waves), lerp(7, w ? -6 : -4, waves)], null] as const, arms: [[0, 6, 4], [0, 6, 6]] as const } : { arms: [[0, 6, 4], [0, 6, 4]] as const }), sink: step ? 0 : breath(t, 0.5), eyes: sea ? 'half' : t > 288.4 ? 'shut' : t > 286.72 ? 'happy' : 'open', mouth: t > 286.72 ? 'smile' : 'small' } };
  }
  // her hand is held. She looks up, and then she flies
  const pull = pulled(t), s = t - grab; return { x: lerp(EDGE, MID + 11, pull), y: Y, air: Math.round(9 * Math.sin(Math.PI * pull)), pose: { ...HELD, lean: pull > 0 ? 5 : s < 0.1 ? -2 : 1, legs: pull > 0.02 && pull < 1 ? [[-34, 40, 'hang'], [-16, 30, 'hang']] : [[14, 4, 'heel'], [-10, 6, 'flat']], eyes: 'wide', mouth: 'o', hair: pull > 0 ? 2 : 0, bow: [pull > 0 ? 2 : 0, 0], hem: pull > 0 ? 1 : 0 } };
}
/** How far the pull has brought her, 0 to 1. It is over on the kick. */
const pulled = (t: number) => ramp(t, WINDS + 0.03, yank) ** 2;
const handOf = (pose: PixelPose, n: 0 | 1): P2 => { const h = anchorsOf(pose).hands[n]; return [h[0], h[1]]; };
function rinAt(t: number, B: Figure): Figure {
  const T = held(t, 12);
  if (t < RUNS) { const sad = t > back, out = soft(ramp(T, 287.8, 288.1)); return { x: HERS, y: Y, air: 0, pose: { way: 2, lean: Math.round(2 * out), legs: [[0, 0, 'flat'], [0, 0, 'flat']], ...(out > 0.02 ? { reach: [[1, 1 + 10 * out, 9 - 7 * out], null] as const } : { arms: [[0, 6, 4], [0, 6, 4]] as const }), sink: breath(t, 0), eyes: sad ? (t > wave ? 'wide' : 'sad') : 'open', mouth: t > wave ? 'o' : 'small' } }; }
  // both hands meet: she stands where her hand is in the hand of the other one
  const pull = pulled(t), pose: PixelPose = { ...HOLDS, lean: t < grab ? 4 : Math.round(lerp(4, -4, soft(ramp(t, WINDS - 0.1, yank)))), legs: t < grab ? PACE[Math.floor((t - RUNS) * 11) % 4]! : pull > 0 ? [[36, 20, 'heel'], [-20, 44, 'flat']] : [[34, 26, 'flat'], [-32, 14, 'toe']], hair: t < grab ? -2 : 1, bow: [t < grab ? -2 : 1, 0], hem: t < grab ? -1 : 0, eyes: t < WINDS ? 'open' : 'squeeze', mouth: t < WINDS ? 'a' : 'i' };
  const h = handOf(pose, 0), g = handOf(B.pose, 1), at = B.x + g[0] - h[0], u = ramp(t, RUNS, grab); return { x: t < grab ? lerp(HERS, EDGE + handOf({ ...HELD, lean: -2, legs: [[14, 4, 'heel'], [-10, 6, 'flat']] }, 1)[0] - h[0], u ** 1.3) : at, y: Y, air: 0, pose };
}

// ---- how they are drawn ---------------------------------------------------------------------------------------------------------------------
const RIN_INKS: readonly Inks[] = [0, 1, 2, 3, 4].map((i) => lit(mix('#8c94e0', '#ffd8a0', i / 4), 0.16)), OTHER: readonly Inks[] = [0, 1, 2, 3, 4].map((i) => mixed(OTHER_INKS, '#fff0dc', i * 0.04));
const step = (t: number) => Math.min(4, Math.round(warmth(t) * 4));
const space = depthSpace();
const DUSK = '#1c1c50', shadow = (p: Hand, x: number, air = 0) => under(p, x, Y, air, DUSK);
const addRin = (p: Hand, t: number, f: Figure) => space.add({ name: 'rin', z: f.y, rank: 1, direct: true, draw: () => rin(p, f.pose, f.x, f.y - f.air, RIN_INKS[step(t)]!) });
/** The inner self with the keyboard on her back. From the first wave on, some of her dots get loose and go to the light. The pull brings them back. */
function addOther(p: Hand, t: number, f: Figure, keys: boolean) {
  const gone = 0.27 * soft(ramp(t, wave, grab)) * (1 - soft(ramp(t, grab + 0.05, yank - 0.05))), left = (f.pose.way ?? 0) > 4, front = f.pose.way === 7, board = () => slung(p, f.x + (left ? 7 : -7), f.y - f.air - 19, undefined, left ? -1 : 1);
  if (keys) space.add({ name: 'keyboard', on: 'other', under: front, direct: true, draw: board }); space.add({ name: 'other', z: f.y, direct: true, draw: () => tiedOther(p, f.pose, f.x, f.y - f.air, t, { fade: 0, inks: OTHER[step(t)]!, gone, spark: '#ffe4a4', drift: [46, -52] }) });
}
/** The strap slips off in the pull. The keyboard drops where she stood, and leans on the pole there, until it breaks into its keys. */
const droppedAt = (t: number): P2 => { const u = ramp(t - (WINDS + 0.1), 0, 0.3); return [lerp(EDGE + 4, 211, u), Y - 19 + 9 * u * u - jolt(t, WINDS + 0.4, 2)]; };
function dropped(p: Hand, t: number) { if (t >= WINDS + 0.1) shining(p, t, droppedAt(t)); }
/** Both in one whirl round the middle. `u` is 0 to 1. */
function whirling(p: Hand, t: number, u: number) {
  const a = u * Math.PI * 2.5, r = 16 * (1 - soft(ramp(u, 0.15, 1))), mid = lerp(155, MID, soft(u)), way = (q: number): Way => (((Math.round(q / (Math.PI / 4)) % 8) + 8) % 8) as Way, body = (q: number, from: number): Figure => ({ x: mid + Math.cos(q) * r, y: Y + Math.round(Math.sin(q) * r * 0.22), air: Math.round(3 * Math.sin(Math.PI * u)), pose: { way: way(from + a), legs: [[24, 50, 'toe'], [-16, 40, 'hang']], reach: [[1, 12, 1], [1, 12, 1]], hair: 2, bow: [0, -1], hem: 1, eyes: u < 0.2 ? 'wide' : 'shut', mouth: 'smile', blush: true } }), A = body(Math.PI + a, Math.PI / 2), B = body(a, Math.PI * 1.5);
  shadow(p, A.x, A.air); shadow(p, B.x, B.air);
  // where one is over the other when they change places, the dots of the two mix: they are on the way to one Rin
  const over = ramp(Math.sin(a), -0.75, 0.75), body0 = Y - 64, first = body0 * W, end = (Y + 14) * W; let bare: Uint32Array, both: Uint32Array;
  space.add({ name: 'rin', z: Y, direct: true, draw: () => { bare = p.dots.slice(first, end); rin(p, A.pose, A.x, A.y - A.air, RIN_INKS[step(t)]!); both = p.dots.slice(first, end); } });
  space.add({ name: 'other', z: Y, rank: 1, direct: true, draw: () => { tiedOther(p, B.pose, B.x, B.y - B.air, t, { fade: 0, inks: OTHER[step(t)]! }); for (let i = 0; i < both.length; i++) if (both[i] !== bare[i] && !dither(i % W, body0 + Math.floor(i / W), over)) p.dots[first + i] = both[i]!; } });
  // the ribbon between their knots gets shorter, and is a part of the whirl
  if (u < 0.5) space.add({ name: 'ribbon', z: Y + 10, direct: true, draw: () => taut(p, t, knotAt(A.pose, A.x, A.y - A.air), knotAt(B.pose, B.x, B.y - B.air), 0.2 + u) });
}
/** The one Rin. For a moment she still has dots of the night in her. */
function alone(p: Hand, t: number) {
  const T = held(t, 12), s = t - merged, lifts = soft(ramp(T, watch, watch + 0.4)), pose: PixelPose = { way: 0, legs: s < 0.35 ? [[30 * (1 - s / 0.35), 50 * (1 - s / 0.35), 'flat'], [20 * (1 - s / 0.35), 40 * (1 - s / 0.35), 'flat']] : [[0, 0, 'flat'], [0, 0, 'flat']], ...(lifts > 0 ? { reach: [[lerp(5, WRIST[0], lifts), lerp(1, WRIST[1], lifts), lerp(9, WRIST[2], lifts)], null] as const } : { arms: [[0, 8, 14 - 8 * ramp(s, 0, 0.8)], [0, 8, 14 - 8 * ramp(s, 0, 0.8)]] as const }), sink: lifts > 0 ? 0 : breath(t, 0), eyes: lifts > 0.5 ? 'left' : t < open ? 'shut' : t < 292.3 ? 'open' : 'happy', nod: lifts > 0.5 ? 1 : 0, mouth: 'smile', blush: true, hair: Math.floor(T * 2) % 3 === 0 ? 1 : 0, bow: [0, s < 0.3 ? -1 : 0], hem: Math.floor(T * 3) % 2 };
  const hand = handOf(pose, 0), up = handOf({ ...pose, reach: [WRIST, null], arms: undefined }, 0), wrist: P2 = [MID + hand[0] + (WATCH[0] - MID - up[0]) * lifts, Y + hand[1] + (WATCH[1] - Y - up[1]) * lifts - 2 * (1 - lifts)];
  shadow(p, MID); dial(p, t, droppedAt(t), wrist); const knot = knotAt(pose, MID, Y); streamers(p, t, knot, soft(ramp(t, merged - 0.05, 291.1)));
  const keep = p.dots.slice((Y - 62) * W, (Y + 2) * W); tiedOther(p, pose, MID, Y, t, { fade: 0, inks: OTHER[4]! }); const night = p.dots.slice((Y - 62) * W, (Y + 2) * W); p.dots.set(keep, (Y - 62) * W); rin(p, pose, MID, Y, RIN_INKS[step(t)]!);
  const left = 0.8 * (1 - ramp(s, 0, 1.4)); if (left > 0) p.each(MID - 28, Y - 62, 57, 64, (v, i, j) => { const n = night[(j - Y + 62) * W + i]!; return n !== keep[(j - Y + 62) * W + i] && dither(i, j, left) ? n : v; });
  worn(p, t, wrist, lifts); if (lifts > 0.9) { const [x, y] = WATCH, g = t - watch - 0.45; if (g > 0 && g < 0.5) { const n = Math.round(5 * Math.sin((g / 0.5) * Math.PI)); for (let i = 1; i <= n; i++) p.cross(x + 1, y - 1, i, i > 3 ? '#ffe8a8' : '#ffffff'); } }
}
/** The place that her hand goes to, so that the watch is at WATCH. */
const WRIST = [8, 0, -3] as const;

// ---- the words ------------------------------------------------------------------------------------------------------------------------------
/** Line 52 is light of the morning on the water, and the ripples move and break it. Line 53 is in the sky (_sleep-one-sky.ts). */
function words(k: Kit, p: Hand, t: number) {
  const T = held(t, 12), off = 289.42, go = ramp(t, off, off + 0.4), sea = k.kana(52);
  if (go < 1) sea.forEach((c, i) => {
    const s = t - c.at; if (s < -0.017) return; const g = k.glyph(c.ch), x = MID + (i - (sea.length - 1) / 2) * 27, dots = (add: number, ink: string) => { for (const [a, b] of g.at) { if (go && hash(a, b, i) < go) continue; for (let e = 0; e < 1.25; e += 0.5) { const y = 151 + Math.round(b * 1.25 + e) + add, sway = Math.round(Math.sin(y * 0.42 - T * 2.6 + i)); p.rect(Math.round(x - g.w * 0.6 + a * 1.2) + sway + (add ? 1 : 0), y, 2, 1, ink); } } };
    dots(1, '#343c80'); dots(0, s < 0.16 ? '#ffe890' : i % 2 ? '#fff0d8' : '#fff6e8');
  });
  if (t >= crash && t < off) english(p, k.lines[52]!, t, MID, 171, { color: '#fff4e4', edge: '#2c3474', align: 'middle' });
  skyEnglish(k, p, t);
}

/** The page of this part at `t`. It is good until 294.6: the next part goes from it into the watch. */
export function one(k: Kit, p: Hand, t: number) {
  p.t = t; const dream = folded(t); if (dream) { place(p, t, 0, (q) => { skyWords(k, q, t); behindFold(q); }, sea); drawFold(p); drawWash(p, t, ROOF.water, H); } else place(p, t, 0, (q) => skyWords(k, q, t));
  if (t < yank) {
    dropped(p, t); const B = otherAt(t), A = rinAt(t, B), tight = soft(ramp(t, back - 0.3, RUNS)), a = knotAt(A.pose, A.x, A.y - A.air), b = knotAt(B.pose, B.x, B.y - B.air); shadow(p, A.x, A.air); shadow(p, B.x, B.air); addOther(p, t, B, t < WINDS + 0.1); addRin(p, t, A);
    space.add({ name: 'ribbon', z: Y, rank: 2, direct: true, draw: () => { /* it is one ribbon that gets tight, and `taut` takes it when it is straight (the director: it changed in one frame) */ if (t < RUNS) bond(p, t, a, b, 8, 1.4, tight); else taut(p, t, a, b, 1 - ramp(t, RUNS, grab) * 0.8); } }).draw(p);
  } else {
    dropped(p, t); mergeLight(p, t, MID, Y - 20); const u = ramp(t, yank, merged), w = u < 1 ? u : 1 + ramp(t, merged, merged + 0.6); if (w < 2) for (const front of [false, true]) space.add({ name: front ? 'the ribbon before them' : 'the ribbon behind them', z: front ? Y + 20 : Y - 20, direct: true, draw: () => whirl(p, t, MID, Y, w, front) });
    if (u < 1) whirling(p, t, u); else space.add({ name: 'the one', z: Y, direct: true, draw: () => alone(p, t) }); space.draw(p);
  }
  if (dream) fallsBetween(p, ROOF.water, Infinity);
  words(k, p, t);
}
export const ONE: Part = { from: crash, to: 293.45455, shots: [{ at: crash, name: 'one', draw: (k, q) => one(k, k.page, q.t) }] };
