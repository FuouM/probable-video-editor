// "Sleep", 4:18.2 to 4:34.2, in her room: they become friends and joke around (the director). All times are hits of the drums.
//   258.18  they stand up. The inner self keeps the quilt and pulls it over her head
//   260.36  the crash: a ghost of patchwork jumps up next to Rin. Rin laughs, and pulls the quilt off. It flies to the bed
//   264.36  the cushion hits Rin, 265.09 it hits the inner self, and then both pull at it. On 266.00 it bursts
//   266.55  they sit in the feathers and laugh until they are out of breath
//   268.73  the inner self takes one end of her ribbon and ties it into the hair of Rin. The other end stays in hers: they share it (the director)
//   270.36  the last crash: the bow stands. In the silence the water is round their feet
//   273.45  the glass gets its first crack. She takes the hand of Rin and runs (_sleep-out.ts)
import { blend, abgr } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { bond, knotAt, tiedOther } from './_sleep-bond';
import { OTHER_INKS, ribbon } from './_sleep-other';
import { anchorsOf, type Leg, type PixelPose, type Reach } from './_pixel-rin';
import type { Place } from '@pve/engine/dotcast';
import { stand, type Actor } from './_cast';
import { bubble } from './_sleep-noise-things';
import { onBed } from './_sleep-quiet-room';
import { small } from './_sleep-type';
import { CRASH, FLEES, starts } from './_sleep-run-way';
import { H, W, breath, depthSpace, hash, held, jolt, lit, ramp, rin, slam, soft, type Hand, type Inks, type P2 } from './_sleep-kit';

const RISE = 258.18182, BOO = 260.36364, PULL = 262.54545, LAND = 263.27273, BOP = 264.36364, BACK = 265.09091, TUGS = [265.45455, 265.54545, 265.63636, 265.72727, 265.81818] as const, BURST = 266, DROP = 266.54545, OFF = 268.72727, GIVES = 269.45455, BOW = 270.36364, SEES = 271.45, STAND = 272.36364, RUNS = FLEES;
export const SEAT_Y = 147, HERS = 150, OTHERS = 172;
export interface Figure { pose: PixelPose; x: number; y: number; air?: number }
/** The light of the oil lamp on the two and on the quilt, as long as it is with them on the raft: they stand up in it, and it goes with the flame. */
export interface Lamplight { rin: Inks; fire: Place; quilt: (c: string, x: number, y: number) => string }
const giggle = (t: number, seed: number) => (Math.floor(t * 9 + seed * 3) % 3 === 0 ? 1 : 0), hop = (t: number, at: number, d: number, n: number) => { const u = ramp(t, at, at + d); return Math.round(4 * n * u * (1 - u)); };
const rising = (up: number): readonly [Leg, Leg] => [[70 * (1 - up), 120 * (1 - up), 'flat'], [70 * (1 - up), 120 * (1 - up), 'flat']];
/** Four drawings of a quick step. */
const STEPS: readonly (readonly [Leg, Leg])[] = [[[34, 10, 'heel'], [-30, 20, 'toe']], [[8, 8, 'flat'], [10, 74, 'hang']], [[-30, 20, 'toe'], [34, 10, 'heel']], [[10, 74, 'hang'], [8, 8, 'flat']]];
const stepAt = (t: number) => STEPS[Math.floor(t * 11) % 4]!;
/** Both pull. */
const pulls = (t: number, x: number, way: 2 | 6): Figure => ({ x: x + TUGS.reduce((n, at, i) => n + (i % 2 ? 3 : -3) * soft(ramp(t, at, at + 0.07)), 0), y: SEAT_Y, pose: { way, lean: -2, legs: [[30, 12, 'heel'], [-14, 30, 'flat']], reach: [[1, 11, 3], [1, 11, 3]], eyes: 'squeeze', mouth: 'smile', blush: true } });
/** Then there is nothing to pull at, and they fall `far` dots away from each other. */
function drops(t: number, x: number, far: number, more: Partial<PixelPose>): Figure {
  const u = ramp(t, BURST, DROP), fall = soft(u);
  return { x: x + far * fall, y: SEAT_Y, air: Math.round(9 * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u)), pose: { lean: -3, legs: [[lerp(30, 88, fall), lerp(12, 90, fall), 'hang'], [lerp(-14, 80, fall), lerp(30, 90, fall), 'hang']], arms: [[70, 20, 60], [70, 20, 60]], eyes: 'wide', mouth: 'o', hem: 1, ...more } };
}

function rinIn(t: number): Figure {
  const T = held(t, 15), y = SEAT_Y;
  if (t < BOO) { const up = soft(ramp(held(t, 12), RISE, RISE + 0.55)); return { x: HERS - 4 * up, y, pose: { way: 0, legs: rising(up), eyes: t > 259.64 ? 'open' : 'happy', mouth: 'smile', blush: true, nod: t > 259 && t < 259.64 ? -1 : 0, sink: up < 1 ? 0 : breath(t, 0) } }; }
  if (t < 262.18) { // she jumps, and then she has to laugh
    const u = soft(ramp(t, BOO, BOO + 0.3)), laughs = t > 261.09; return { x: HERS - 4 - 12 * u, y, air: hop(t, BOO, 0.3, 11), pose: { way: 1, legs: u < 1 ? [[30, 60, 'hang'], [16, 50, 'hang']] : [[8, 0, 'flat'], [-10, 4, 'flat']], arms: laughs ? [[26, 118, 6], [10, 20, 8]] : [[30, 40, 66], [30, 40, 66]], lean: laughs ? 0 : -2, eyes: laughs ? 'happy' : 'wide', mouth: laughs ? (giggle(t, 0) ? 'a' : 'smile') : 'o', hair: u < 1 ? 2 : 0, hem: u < 1 ? 1 : 0, sink: laughs ? giggle(t, 0) : 0, blush: laughs } };
  }
  if (t < BOP) { // she gets hold of the quilt and throws it behind her
    const near = slam(t, 262.45, 0.27), pull = soft(ramp(t, PULL, PULL + 0.3)), rest = soft(ramp(t, LAND, LAND + 0.3)); return { x: lerp(134, 146, near) - 4 * pull, y, pose: { way: pull > 0.5 && t < LAND ? 0 : 1, lean: near > 0.4 && pull < 0.3 ? 3 : 0, legs: near > 0 && near < 1 ? stepAt(t) : [[14, 6, 'flat'], [-14, 6, 'flat']], arms: pull <= 0 ? [[82 * near, 10, 4], [78 * near, 10, 4]] : [[lerp(150, 6, rest), 10, lerp(70, 6, rest)], [lerp(120, 8, rest), 10, lerp(50, 6, rest)]], eyes: 'happy', mouth: pull > 0 && t < LAND ? 'a' : 'smile', blush: true, look: t > LAND ? 1 : 0, sink: t > LAND ? breath(t, 0) : 0 } };
  }
  if (t < BACK) { // the cushion hits her. She has it, and swings
    const s = t - BOP, hit = s < 0.2, swing = ramp(t, 264.73, BACK) ** 2; return { x: 142 - 5 * soft(ramp(t, BOP, BOP + 0.12)) + 11 * swing, y, pose: { way: 1, lean: hit ? -3 : Math.round(3 * swing), legs: hit ? [[24, 10, 'heel'], [-8, 10, 'flat']] : [[16, 8, 'flat'], [-20, 14, 'toe']], reach: hit ? [[4, 8, -6], [4, 8, -6]] : [[3, lerp(-3, 12, swing), lerp(-18, -4, swing)], [3, lerp(-3, 12, swing), lerp(-18, -4, swing)]], eyes: hit ? 'squeeze' : 'happy', mouth: hit ? 'o' : 'a', hair: hit ? 2 : 0, blush: true } };
  }
  if (t < DROP) return t < BURST ? pulls(t, 146, 2) : drops(t, 143, -5, { way: 1, hair: 2 });
  if (t < STAND) {
    const near = soft(ramp(T, 268, 268.5)), x = lerp(138, HERS, near); if (t < OFF) { const calm = t > 267.82; return { x, y, pose: { way: 0, seat: 0, sink: calm ? breath(t * 1.6, 0) : giggle(t, 0), nod: !calm && Math.floor(t * 2.2) % 3 === 0 ? -1 : 0, head: [0, 0], eyes: calm ? 'open' : 'happy', look: calm ? 1 : 0, mouth: calm ? 'smile' : giggle(t, 1) ? 'a' : 'smile', blush: true } }; }
    if (t < BOW) return { x, y, pose: { way: 0, seat: 0, look: t < 269.2 ? 1 : 0, nod: t > 269.36 ? 1 : 0, sink: t > 269.36 ? 1 : 0, eyes: t < 269.2 ? 'open' : 'shut', mouth: 'smile', blush: true } };
    const sees = t > SEES; return { x, y, pose: { way: 0, seat: 0, look: sees ? 0 : t > 270.8 ? 1 : 0, nod: sees ? 1 : 0, sink: breath(t, 0), eyes: sees ? 'down' : t < 270.75 ? 'wide' : 'happy', mouth: sees ? 'small' : 'smile', blush: !sees, bow: [0, t < BOW + 0.35 ? -1 : 0] } };
  }
  const up = soft(ramp(T, STAND, STAND + 0.45)); if (t < RUNS) return { x: HERS, y, pose: { way: up < 1 ? 0 : 4, legs: rising(up), look: 0, sink: 0, eyes: 'wide', mouth: 'o', reach: [null, [8, 1, 8]], bow: [0, 0] } };
  const s = t - RUNS; return { x: HERS + starts(t, 116, RUNS + 0.04), y, pose: { way: 2, lean: s > 0.12 ? 4 : 1, legs: s > 0.1 ? stepAt(t) : [[14, 6, 'flat'], [-20, 20, 'toe']], reach: [[1, -6, 6], [1, 12, 2]], hair: -2, bow: [-2, 0], hem: -1, eyes: 'wide', mouth: 'o' } };
}
function otherIn(t: number): Figure {
  const T = held(t, 15), y = SEAT_Y;
  if (t < BOO) { const up = soft(ramp(held(t, 12), RISE + 0.12, 258.9)); return { x: OTHERS - 1, y, pose: { way: 0, legs: rising(up), eyes: 'happy', mouth: 'smile', blush: true, reach: up > 0.6 ? [[7, 2, -20], [7, 2, -20]] : [null, null] } }; }
  if (t < PULL) { const lands = [BOO, 260.72727, 261.45455, 261.81818, 262.18182], n = lands.findLastIndex((at) => t >= at); return { x: OTHERS - 1 - 3 * soft(ramp(t, BOO, BOO + 0.25)) - 1.5 * n + (n % 2 ? 2 : -2), y, air: hop(t, lands[n]!, 0.26, n ? 5 : 10), pose: { way: 0 } }; }
  if (t < 263.5) { const s = t - PULL; return { x: 163 + 4 * soft(ramp(t, PULL, PULL + 0.25)), y, pose: { way: 0, look: -1, arms: s < 0.35 ? [[20, 20, 96], [20, 20, 96]] : [[30, 120, 8], [10, 14, 8]], eyes: 'happy', mouth: s < 0.35 || giggle(t, 1) ? 'a' : 'smile', hair: s < 0.2 ? 2 : 0, sink: s > 0.4 ? giggle(t, 1) : 0, blush: true } }; }
  if (t < BOP) { // she fetches the cushion, and comes back with it
    const there = soft(ramp(t, 263.5, 263.82)), back = slam(t, BOP, 0.32), low = Math.sin(Math.PI * ramp(t, 263.75, 264.05)), x = lerp(lerp(167, 193, there), 166, back); return { x, y, pose: { way: there < 1 || low > 0.3 ? 2 : 6, lean: low > 0.3 ? 6 : 3, legs: (there > 0 && there < 1) || back > 0 ? stepAt(t) : [[36 * low, 60 * low, 'flat'], [20 * low, 50 * low, 'flat']], reach: low > 0.3 ? [[2, 11, 10], [2, 11, 10]] : t > 263.95 ? [[2, lerp(-3, 12, back), lerp(-18, -5, back)], [2, lerp(-3, 12, back), lerp(-18, -5, back)]] : [null, null], eyes: 'happy', mouth: 'smile', blush: true } };
  }
  if (t < BACK) return { x: 166 + 2 * soft(ramp(t, BOP, BOP + 0.3)), y, pose: { way: 7, legs: [[10, 4, 'flat'], [-10, 4, 'flat']], arms: [[28, 118, 6], [8, 12, 8]], eyes: 'happy', mouth: giggle(t, 0) ? 'a' : 'smile', sink: giggle(t, 0), blush: true } };
  if (t < TUGS[0]) return { x: 168 + 5 * soft(ramp(t, BACK, BACK + 0.12)), y, pose: { way: 7, lean: t < BACK + 0.2 ? -3 : 0, legs: [[24, 10, 'heel'], [-8, 10, 'flat']], reach: [[3, 9, -4], [3, 9, -4]], eyes: t < BACK + 0.2 ? 'squeeze' : 'happy', mouth: t < BACK + 0.2 ? 'o' : 'smile', hair: 2, blush: true } };
  if (t < DROP) return t < BURST ? pulls(t, 174, 6) : drops(t, 175, 5, { way: 7 });
  if (t < STAND) {
    const near = soft(ramp(T, 268, 268.5)), x = lerp(180, OTHERS, near), KNEES: Reach = [2, 7, 3]; if (t < OFF) { const calm = t > 267.82; return { x, y, pose: { way: 0, seat: 0, sink: calm ? breath(t * 1.6, 0.5) : giggle(t, 1), nod: !calm && Math.floor(t * 2.2 + 1) % 3 === 0 ? -1 : 0, eyes: calm ? 'open' : 'happy', look: calm ? -1 : 0, mouth: calm ? 'smile' : giggle(t, 0) ? 'a' : 'smile', blush: true } }; }
    const off = soft(ramp(T, OFF, OFF + 0.25)) * (1 - soft(ramp(T, 269, 269.25))), u = soft(ramp(T, 269.1, GIVES)) * (1 - soft(ramp(T, BOW + 0.1, BOW + 0.45))), turns = Math.sin(ramp(T, GIVES, BOW - 0.12) * Math.PI * 4) * 1.5, to = (a: Reach, b: Reach, q: number): Reach => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)], sees = t > SEES;
    return { x: x - 2 * u, y, pose: { way: u > 0.4 ? 7 : 0, seat: Math.round(4 * u), reach: off > 0.02 ? [to(KNEES, [5, 0, -14], off), to(KNEES, [5, 0, -14], off)] : u > 0.02 ? [to(KNEES, [2, 14, -10 - turns], u), to(KNEES, [2, 14, -12 + turns], u)] : [KNEES, KNEES], look: t > BOW + 0.5 && !sees ? -1 : 0, nod: sees ? 1 : 0, eyes: t < 269 ? 'shut' : t < BOW ? 'open' : sees ? 'down' : 'happy', mouth: sees ? 'small' : 'smile', blush: !sees } };
  }
  const up = soft(ramp(T, STAND, STAND + 0.45)); if (t < RUNS) return { x: OTHERS, y, pose: { way: up < 1 ? 0 : t > 273 ? 7 : 4, legs: rising(up), eyes: 'wide', mouth: 'small', reach: [[8, 1, 8], null] } };
  return { x: OTHERS + starts(t, 118), y, pose: { way: 2, lean: 4, legs: stepAt(t + 0.05), reach: [[1, 10, 4], [1, -13, 2]], eyes: 'open', mouth: 'a', bow: [-2, 0], hem: -1 } };
}

// ---- the things ---------------------------------------------------------------------------------------------------------------------
export const QUILT = ['#4c64b4', '#6c84d0', '#3c50a0', '#5c5cac', '#4470b8'] as const;
/** One dot of the quilt at (u, v) of its cloth. */
const patch = (u: number, v: number) => ((((v % 6) + 6) % 6) === 5 || (((u % 7) + 7) % 7) === 6 ? QUILT[2] : QUILT[(Math.floor(u / 7) * 2 + Math.floor(v / 6) * 3 + 200) % 5]!);
/** A piece of the quilt that hangs over something: its sides, the row of its top in the middle, its lower edge, and how round its top is. `slip` moves its patches to the side. */
function drape(p: Hand, x0: number, x1: number, top: number, base: number, roundness: number, tone: (c: string, x: number, y: number) => string, wave = 0, slip = 0) {
  const mid = (x0 + x1) / 2, half = (x1 - x0) / 2; for (let x = Math.round(x0); x <= Math.round(x1); x++) { const e = Math.min(1, Math.abs(x - mid) / half), a = Math.round(top + roundness * (1 - Math.sqrt(Math.max(0, 1 - e ** 2.6)))), b = Math.round(base + (Math.sin(x * 0.8 + wave) > 0.2 ? 0 : -1)), side = x === Math.round(x0) || x === Math.round(x1); for (let y = a - 1; y <= b; y++) p.dot(x, y, tone(y === a - 1 || y === b || side ? '#1c1c48' : y === a ? '#b4c4f4' : Math.sin(x * 0.55) > 0.72 && y > top + 14 ? QUILT[2] : patch(x - Math.round(mid) + 70 - slip, y - Math.round(top) + 60), x, y)); }
}
/** She pulls the quilt off both and over her own head, from 4:18.2 on. Then she is a ghost, with a bow. */
function ghost(p: Hand, t: number, B: Figure, tone: (c: string) => string, lamp?: Lamplight) {
  if (t >= PULL) return; const u = soft(ramp(held(t, 20), RISE, 259)), up = soft(ramp(held(t, 20), 258.6, 259.45)), x = B.x, y = B.y - (B.air ?? 0), arms = t > BOO ? 1 : 0;
  drape(p, lerp(HERS - 12, x - 12, u), lerp(OTHERS + 13, x + 12, u), lerp(SEAT_Y - 10, y - 43, up), lerp(SEAT_Y, y - 3, up), lerp(4, 9, up), lamp?.quilt ?? tone, t * 6, Math.round(8 * (1 - u))); if (up < 1) return;
  // two arms under the cloth, held high, and a face of two round holes
  if (arms) { const w = Math.floor(t * 8) % 2; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = Math.round(x + s * (11 + i)), h = 9 - Math.round(i * 0.3), b = Math.round(y - 26 - i * 0.9 + (s > 0 ? w : 1 - w)); p.rect(a, b - 1, 1, h + 2, tone('#1c1c48')); if (i < 8) p.rect(a, b, 1, h - (i > 5 ? 2 : 0), tone(patch(a - Math.round(x) + 70, b & 7))); } }
  for (const s of [-1, 1]) { const a = Math.round(x + s * 5 - 1); p.rect(a - 1, y - 32, 4, 5, tone('#1c1c48')); p.rect(a, y - 33, 2, 7, tone('#1c1c48')); p.rect(a, y - 32, 1, 2, tone('#ffe08c')); p.rect(a - 1 + s * 3, y - 25, 3, 1, tone('#f0a0b8')); }
  const [kx, ky] = [Math.round(x), Math.round(y - 45)]; for (const s of [-1, 1]) { p.poly([[kx, ky], [kx + s * 7, ky - 4], [kx + s * 7, ky + 3]], tone('#1c1c48')); p.poly([[kx + s, ky], [kx + s * 6, ky - 3], [kx + s * 6, ky + 2]], tone('#fbf8ff')); } p.rect(kx - 1, ky - 1, 3, 3, tone('#a8a8e0'));
}
/** The quilt is not on her bed while she wears it: the sheet is there, and the wall behind it. */
export function bareBed(p: Hand, t: number, tone: (c: string) => string) {
  if (t >= LAND) return;
  for (let x = 34; x < 92; x++) { for (let y = 106; y < 117; y++) p.dots[y * W + x] = p.dots[(y - 24) * W + x]!; p.rect(x, 117, 1, 1, tone('#0c1030')); p.rect(x, 118, 1, 5, tone(x % 17 < 2 ? '#8c9cd4' : '#a4b4e4')); p.rect(x, 118, 1, 1, tone('#ccd8f8')); p.rect(x, 123, 1, 9, tone('#6c7cc0')); p.rect(x, 132, 1, 1, tone('#0c1030')); }
  { const pale = abgr('#a0b4f4'); p.each(76, 118, 16, 14, (v, x, y) => (onBed(x, y) ? blend(v, pale, 11) : v)); }
  // her sheep sits on the sheet. It hops when the quilt comes, and sits on it then
  const u = ramp(t, LAND - 0.4, LAND); p.spr(['...www....', '..wwwwww..', '.wwwwwwkk.', 'wwwwwwkkkk', 'wwwwwwkekk', '.wwwwwwkk.', '..kw..kw..'], { w: tone('#dce4fc'), k: tone('#5c5c8c'), e: tone('#f4f8ff') }, 70, Math.round(117 - 4 * u - 9 * Math.sin(Math.PI * u)));
}
/** It flies over to the bed, turns once in the air, and lies down on the hit. */
function thrown(p: Hand, t: number, tone: (c: string) => string) {
  if (t < PULL || t >= LAND) return; const u = ramp(t, PULL, LAND), v = soft(u), cx = lerp(160, 63, v), cy = lerp(126, 119, u) - 46 * 4 * u * (1 - u) * 0.62, half = lerp(12, 29, soft(ramp(u, 0.1, 0.9))), high = lerp(34, 14, soft(ramp(u, 0, 0.8)));
  for (let i = -Math.round(half); i <= half; i++) { const w = Math.sin(i * 0.16 - t * 11) * 5 * (1 - u * u), a = Math.round(cy - high / 2 + w), b = Math.round(cy + high / 2 + Math.sin(i * 0.2 - t * 9 + 1) * 4 * (1 - u * u)), edge = Math.abs(i) >= Math.round(half); for (let y = a; y <= b; y++) p.dot(cx + i, y, tone(edge || y === a || y === b ? '#1c1c48' : y === a + 1 ? '#b4c4f4' : patch(i + 70, y - a + 60))); }
}
/** The cushion, with its middle at (x, y). `a` turns it, in quarter steps of 22 degrees. */
export function cushion(p: Hand, x: number, y: number, a: number, tone: (c: string) => string, wide = 1) {
  const q = Math.round(a / 0.3927) * 0.3927, c = Math.cos(q), s = Math.sin(q), hw = 10 * wide, hh = 6 / wide; for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) { const u = i * c + j * s, v = -i * s + j * c, e = (Math.abs(u / hw) ** 3.2 + Math.abs(v / hh) ** 2.6) ** 0.36, ear = Math.abs(u) > hw - 2.6 && Math.abs(v) > hh - 2.6 && Math.abs(u) < hw + 0.6 && Math.abs(v) < hh + 0.6; if (e > 1.1 && !ear) continue; const lightOn = v / hh + (u / hw) * 0.35; p.dot(x + i, y + j, tone(e > 0.96 ? '#2c3068' : lightOn < -0.35 ? '#fbfcff' : lightOn > 0.5 ? '#9ca8e0' : hypot(u, v) < 1.2 ? '#f0a0b8' : '#d4dcf8')); }
}
const FLOOR_AT: P2 = [207, 145];
function cushionAt(t: number, A: Figure, B: Figure): { x: number; y: number; a: number; wide?: number } | null {
  if (t >= BURST) return null; const hands = (f: Figure): P2 => { const [, h] = anchorsOf(f.pose).hands; return [f.x + h[0], f.y - (f.air ?? 0) + h[1]]; };
  if (t < 263.95) return { x: FLOOR_AT[0], y: FLOOR_AT[1], a: 0 };
  if (t < BOP) { const [x, y] = hands(B), u = soft(ramp(t, 263.95, 264.1)), hit = slam(t, BOP, 0.32); return { x: lerp(FLOOR_AT[0], x - 2 - 5 * hit, u), y: lerp(FLOOR_AT[1], y - 6 + 5 * hit, u), a: -1.2 * hit }; }
  if (t < BACK) { const [x, y] = hands(A), hit = ramp(t, 264.73, BACK) ** 2, first = 1 - soft(ramp(t, BOP, BOP + 0.1)); return { x: x + 2 + 5 * hit + 4 * first, y: y - 5 + 4 * hit, a: 1.2 * hit - 1.2 * first }; }
  const [x0, y0] = hands(A), [x1, y1] = hands(B), u = soft(ramp(t, BACK + 0.12, BACK + 0.3)), n = TUGS.filter((at) => t >= at).length; return { x: lerp(x0 + 6, (x0 + x1) / 2, u), y: lerp(y0 - 1, (y0 + y1) / 2, u), a: 1.2 * (1 - u), wide: 1 + 0.05 * n };
}
/** The feathers: a few on each hit, and all of them when it bursts. They fall slowly, and when the water comes they swim on it. */
const FEATHERS = Array.from({ length: 110 }, (_, i) => { const at = i < 7 ? BOP : i < 14 ? BACK : BURST, a = hash(i, 401) * 6.283, v = 20 + hash(i, 402) * (at === BURST ? 150 : 60); return { at, x: at === BOP ? 146 : at === BACK ? 170 : 160, y: 122, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75 - 46, floor: 129 + hash(i, 403) * 44, sway: hash(i, 404) * 6.283, big: hash(i, 405) < 0.62 }; });
function feathers(p: Hand, t: number, depth: number, front: boolean, tone: (c: string) => string) {
  FEATHERS.forEach((f, i) => { const s = t - f.at; if (s < 0 || s > 2.2 + 3.6 * hash(i, 407) || (f.floor > SEAT_Y) !== front) return; const e = (1 - Math.exp(-s * 3.4)) / 3.4, fall = Math.max(0, s - 0.25) * (13 + 9 * hash(i, 406)), free = f.y + f.vy * e + fall, rest = f.floor - depth, down = free >= rest, swing = down ? 0 : Math.sin(s * 2.3 + f.sway) * 4 * Math.min(1, s), x = f.x + f.vx * e + swing + (down && depth > 1 ? Math.sin(t * 1.1 + f.sway) * 1.5 : 0), y = Math.min(free, rest) + (down && depth > 1 ? Math.round(Math.sin(t * 2 + f.sway) * 0.6) : 0), tilt = down ? 0 : Math.sin(s * 2.3 + f.sway + 1.2) > 0 ? 1 : -1; p.rect(x - 1, y, 3, 1, tone('#ffffff')); if (f.big) { p.rect(x - 1, y + 1, 3, 1, tone('#c8d4fc')); p.dot(x - 2, y + tilt, tone('#ffffff')); p.rect(x + 2, y - tilt, 2, 1, tone('#e4ecff')); } });
}

// ---- the water in the room ------------------------------------------------------------------------------------------------------------
/** How deep the water is, in dots: it starts as a thin sheet on the floor, and at the crash it is at their knees. */
const deepAt = (t: number) => 15 * ramp(t, 267.6, 273.6) ** 1.5;
const DEEP = abgr('#1c54a8'), PALE = abgr('#8cd0f8'), GLINT = abgr('#d8f4ff');
/** Where the keyboard is in her room: under the window, and from the time that the water can carry it, on the water (the director). It rises with the water, goes up and down, tilts, and drifts, and
 *  more and more before the glass breaks. The middle of it, and its angle. */
export function floats(t: number): { x: number; y: number; a: number } {
  const d = deepAt(t), k = soft(ramp(d, 4, 7)), wild = 1 + 1.3 * soft(ramp(t, FLEES, CRASH)), T = held(t, 24); return { x: 160.5 + k * (7 * Math.sin((T - 270) * 0.42) + 1.5 * Math.sin(T * 1.1)), y: 118 - Math.max(0, d - 4) + k * wild * 1.3 * Math.sin(T * 2.3), a: k * wild * (0.055 * Math.sin(T * 1.7) + 0.03 * Math.sin(T * 2.9)) };
}
/** The water over the floor. A thing that stands in the room is in the water only up to its own line: the bed, the desk and the chair. */
function water(p: Hand, t: number) {
  const wet = ramp(t, 266.2, 268.9), d = deepAt(t); if (wet <= 0) return; const T = held(t, 12), low = Math.round(d);
  for (let x = 0; x < W; x++) { const foot = x < 100 ? 142 : x > 239 && x < 264 ? 151 : x > 230 ? 143 : 124, from = foot - low; for (let y = from; y < H; y++) { const far = hypot((x - 160) / 190, (y - 126) / 62) - 0.05 * Math.sin(x * 0.2 + y * 0.3); if (far > wet * 1.15) continue; const i = y * W + x, edge = wet < 1 && far > wet * 1.15 - 0.014, line = Math.sin(x * 0.07 + y * 0.5 + T * 1.7) + Math.sin(x * 0.033 - y * 0.21 - T * 1.1); if (y === from && low > 0) { p.dots[i] = PALE; continue; } p.dots[i] = edge ? PALE : line > 1.78 ? blend(p.dots[i]!, GLINT, 20) : line > 1.6 ? blend(p.dots[i]!, PALE, 11) : blend(p.dots[i]!, DEEP, Math.min(21, 6 + low)); } }
}
/** Draws a figure that stands in the water: what is under the line is blue, and there is a small wave round her. */
function wading(p: Hand, t: number, y: number, draw: () => void) {
  const d = Math.round(deepAt(t)); if (d < 1) { draw(); return; } const keep = p.dots.slice((y - d) * W, Math.min(H, y + 6) * W); draw(); let x0 = W, x1 = 0; for (let j = 0; j < d + 3; j++) for (let x = 0; x < W; x++) { const i = (y - d + j) * W + x; if (p.dots[i] !== keep[j * W + x]) { if (j < 2) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } p.dots[i] = blend(p.dots[i]!, DEEP, 15); } }
  if (x1 > x0) { const w = Math.floor(t * 5) % 2; for (let x = x0 - 3 - w; x <= x1 + 3 + w; x++) if (x < x0 || x > x1 || (x + Math.floor(t * 6)) % 5 < 3) p.dots[(y - d) * W + x] = GLINT; }
}

// ---- all of it --------------------------------------------------------------------------------------------------------------------------
const NIGHTRIN = lit('#6c84d8', 0.22);
/** The end of the ribbon in the hands of the inner self goes round the hair of Rin, and the bow stands on the crash. */
function shares(p: Hand, t: number, A: Figure, B: Figure) {
  const [X, Y] = knotAt(A.pose, A.x, A.y), k1 = knotAt(B.pose, B.x, B.y), T = held(t, 15); if (t < OFF + 0.2) return;
  if (t < BOW) { const hand: P2 = (() => { const [a, b] = anchorsOf(B.pose).hands[0]; return [B.x + a, B.y + b]; })(), wrap = ramp(T, GIVES, BOW - 0.1); ribbon(p, k1, hand, { sag: 5, wave: 1, t: T, wide: 3, color: '#fdfaff', dark: '#a8a8e0' }); if (wrap <= 0) ribbon(p, hand, [hand[0] - 9, hand[1] + 9], { sag: 1, wave: 1, t: T }); else { const q = wrap * Math.PI * 2; ribbon(p, hand, [X + 1, Y], { sag: 2, wave: 0.6, t: T }); ribbon(p, [X, Y], [X - 9, Y + 2 + Math.sin(q) * 5], { sag: 2, wave: 0.8, t: T }); for (let i = 0; i < 20 * wrap; i++) p.dot(X + Math.cos(i * 0.32) * 4, Y - 1 + Math.sin(i * 0.32) * 2, '#fbf8ff'); } return; }
  bond(p, t, [X + 3, Y], [k1[0] - 2, k1[1]], lerp(11, 8, ramp(t, RUNS, RUNS + 0.4)), 1.2); const s = t - BOW, r = 8 + 9 * soft(ramp(s, 0, 0.5)); if (s < 0.8) for (const [x, y] of [[X, Y], k1]) for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3, n = Math.round(4 * (1 - s / 0.8)); for (let q = 0; q <= n; q++) p.dot(x! + Math.cos(a) * (r + q), y! - 3 + Math.sin(a) * (r + q) * 0.8, q > 2 ? '#8ca4f0' : i % 2 ? '#fff4c8' : '#ffffff'); }
}
const space = depthSpace();
/** The two of them and their things, over the room. `tone` is the light: warm while the lamp is there, and then the night. */
export function friends(p: Hand, t: number, tone: (c: string) => string, shade: (f: Figure, actor: Actor, k: number) => void, lamp?: Lamplight) {
  if (t >= CRASH) { water(p, t); return; } // they are a part of the run then
  const A = rinIn(t), B = otherIn(t), depth = deepAt(t), fly = (f: Figure) => f.y - (f.air ?? 0), add = (name: string, z: number, rank: number, draw: () => void) => space.add({ name, z, rank, direct: true, draw }), c = cushionAt(t, A, B), mine = t >= BOW;
  const dry = 1 - ramp(depth, 1, 8), hid = t < PULL && t >= 259.45, put = (f: Figure, actor: Actor) => { if (lamp) stand(p, f.x, fly(f), actor, lamp.fire); else actor(p, f.x, fly(f)); };
  water(p, t); shade(A, (q, a, b) => rin(q, { ...A.pose, bare: true }, a, b), 0.55 * dry); shade(B, (q, a, b) => { if (hid) ghost(q, t, { ...B, x: a, y: b }, tone); else tiedOther(q, B.pose, a, b, t, { fade: 0, inks: OTHER_INKS }); }, 0.5 * dry);
  for (const front of [false, true]) add(front ? 'the feathers before them' : 'the feathers behind them', front ? SEAT_Y + 26 : SEAT_Y - 18, 0, () => feathers(p, t, depth, front, tone));
  add('other', SEAT_Y, 0, () => wading(p, t, B.y, () => { if (t >= PULL || t < 259.45) put(B, (q, a, b) => tiedOther(q, B.pose, a, b, t, { fade: 0, inks: OTHER_INKS })); }));
  space.add({ name: 'ghost', on: 'other', direct: true, draw: () => ghost(p, t, B, tone, lamp) });
  add('rin', SEAT_Y, 1, () => wading(p, t, A.y, () => put(A, (q, a, b) => rin(q, mine ? A.pose : { ...A.pose, bare: true }, a, b, lamp?.rin ?? NIGHTRIN)))); add('ribbon', SEAT_Y, 2, () => shares(p, t, A, B));
  // the cushion lies on the floor behind them, and then it is in their hands
  if (c) add('cushion', t < 263.5 ? FLOOR_AT[1] : SEAT_Y, 3, () => cushion(p, c.x, c.y, c.a, tone, c.wide)); add('quilt', SEAT_Y, 4, () => thrown(p, t, tone)); space.draw(p);
  if (t >= BOO && t < 261.4) { const u = Math.min(1, (t - BOO) / 0.12), x = 199, y = 99 + jolt(t, BOO + 0.02, 2); bubble(p, x, y, Math.round(30 * u), Math.round(13 * u), [B.x + 8, 112]); if (u === 1) small(p, 'boo!', x - 10, y - 4, '#4c3c74'); }
}
/** When this part has the two of them, and when they run. */
export const PLAY = { from: RISE, runs: RUNS } as const;
