// What pixel Rin does: her clips, and `perform`, which plays a list of cues. A clip has no direction: each cue says which
// way she faces. Her feet carry her (`strideOf`), so a step never slides. Bow, hair and hem trail behind her by themselves,
// and she blinks. All of it is a function of time.
import { celAt, momentOf, onBeat, trail, travel, type Clip, type Dot, type Rows } from '@pve/engine/sprite';
import { hash } from '@pve/engine/util';
import { crownOf, pixelRin, strideOf, type Arm, type Leg, type Mouth, type PixelPose, type Reach, type Way } from './_pixel-rin';

type C = Clip<PixelPose>;
const once = (...cels: C['cels']): C => ({ cels });
/** The same cels with right and left changed: the second half of a walk. */
const other = (cels: C['cels']): C['cels'] => cels.map((c) => ({ ...c, pose: { ...c.pose, ...(c.pose.legs && { legs: [c.pose.legs[1], c.pose.legs[0]] as const }), ...(c.pose.arms && { arms: [c.pose.arms[1], c.pose.arms[0]] as const }) } }));
const both = <T,>(v: T): readonly [T, T] => [v, v];
const REST: Arm = [0, 6, 4], STAND: Leg = [0, 0, 'flat'], SQUAT: Leg = [50, 85, 'flat'], DEEP: Leg = [75, 125, 'flat'];

const WALK: C['cels'] = [
  { on: 'step', pose: { legs: [[30, 4, 'heel'], [-26, 8, 'toe']], arms: [[-26, 8, 4], [26, 22, 4]] } },
  { pose: { legs: [[22, 18, 'flat'], [-24, 34, 'toe']], arms: [[-20, 8, 4], [20, 20, 4]] } },
  { pose: { legs: [[4, 4, 'flat'], [4, 58, 'toe']], arms: [[-6, 8, 4], [6, 12, 4]] } },
  { pose: { legs: [[-12, 0, 'flat'], [30, 44, 'flat']], arms: [[14, 14, 4], [-14, 6, 4]] } },
];
const RUN: C['cels'] = [
  { on: 'step', pose: { lean: 3, legs: [[34, 22, 'heel'], [-20, 78, 'toe']], arms: [[-52, 70, 6], [40, 80, 6]] } },
  { pose: { lean: 3, legs: [[18, 40, 'flat'], [10, 100, 'toe']], arms: [[-34, 70, 6], [24, 80, 6]] } },
  { pose: { lean: 3, legs: [[-24, 12, 'toe'], [54, 80, 'flat']], arms: [[30, 80, 6], [-36, 60, 6]] } },
  { pose: { lean: 3, air: 3, go: 5, legs: [[-46, 34, 'toe'], [56, 50, 'flat']], arms: [[44, 80, 6], [-54, 60, 6]] } },
];
const SIT: PixelPose = { seat: 0 };
const HUG: PixelPose = { ...SIT, sink: 1, nod: 1, eyes: 'shut' };
/** Both hands on the ear units, a hand on the cord, a hand at an eye. */
const EARS = both<Reach>([8, 0, -8]), CORD: Reach = [1, 13, -10], WIPE: Reach = [3, 6, -7];
const WAVE: Arm = [0, 8, 128];

export const ACTS = {
  /** She stands and breathes. */
  idle: { loop: 0, cels: [{ hold: 9, pose: {} }, { hold: 2, pose: { sink: 1, arms: both<Arm>([0, 8, 8]) } }, { hold: 7, pose: { sink: 1, arms: both<Arm>([2, 8, 6]) } }, { hold: 2, pose: { arms: both<Arm>([0, 6, 6]) } }] },
  walk: { loop: 0, cels: [...WALK, ...other(WALK)] },
  run: { loop: 0, fps: 14, cels: [...RUN, ...other(RUN)] },
  /** Asleep on her feet, with her arms in front of her. */
  sleepwalk: { loop: 0, fps: 8, cels: [...WALK, ...other(WALK)].map((c, i) => ({ ...c, pose: { ...c.pose, eyes: 'shut' as const, mouth: i % 8 < 4 ? 'small' as const : 'o' as const, head: [i % 8 < 4 ? 0 : 1, i % 4 === 1 ? 1 : 0] as const, arms: [[84 + (i % 4 === 1 ? 6 : 0), 6, -4], [76 + (i % 4 === 1 ? 6 : 0), 6, -4]] as const } })) },
  jump: once(
    { hold: 2, pose: { legs: both(SQUAT), lean: 1, arms: both<Arm>([-40, 10, 8]), sink: 1 } }, { on: 'leave', pose: { legs: both<Leg>([-10, 4, 'toe']), arms: both<Arm>([60, 20, 30]), go: 2 } },
    { pose: { air: 7, go: 4, legs: [[24, 50, 'hang'], [-10, 50, 'hang']], arms: both<Arm>([20, 10, 100]), eyes: 'wide' } }, { hold: 2, pose: { air: 11, go: 4, legs: [[40, 80, 'hang'], [10, 80, 'hang']], arms: both<Arm>([10, 10, 112]), eyes: 'wide', mouth: 'o' } },
    { pose: { air: 8, go: 4, legs: [[30, 50, 'hang'], [0, 40, 'hang']], arms: both<Arm>([0, 10, 120]), mouth: 'o' } }, { pose: { air: 2, go: 3, legs: [[16, 10, 'hang'], [4, 10, 'hang']], arms: both<Arm>([0, 10, 125]) } },
    { hold: 2, on: 'land', pose: { go: 0, legs: both(DEEP), lean: 2, sink: 1, arms: both<Arm>([30, 10, 40]), eyes: 'squeeze' } }, { pose: { go: 0, legs: both(SQUAT), lean: 1, arms: both<Arm>([10, 10, 20]) } }, { pose: { go: 0 } }),
  /** She falls through the dream: it repeats, and the scene moves the picture. */
  drift: { loop: 0, cels: [{ hold: 3, pose: { air: 8, legs: [[34, 60, 'hang'], [6, 40, 'hang']], arms: both<Arm>([10, 14, 122]), bow: [0, -1], hem: 0, eyes: 'half' } }, { hold: 3, pose: { air: 9, legs: [[28, 66, 'hang'], [12, 34, 'hang']], arms: both<Arm>([10, 20, 114]), bow: [0, -1], hem: 1, eyes: 'half' } }, { hold: 3, pose: { air: 8, legs: [[20, 60, 'hang'], [20, 40, 'hang']], arms: both<Arm>([10, 14, 106]), bow: [1, -1], hem: 0, eyes: 'half' } }, { hold: 3, pose: { air: 7, legs: [[26, 52, 'hang'], [12, 48, 'hang']], arms: both<Arm>([10, 10, 114]), bow: [0, -1], hem: -1, eyes: 'half' } }] },
  sit: { loop: 4, cels: [{ hold: 2, pose: { legs: both(SQUAT), lean: 1 } }, { hold: 2, pose: { legs: both(DEEP), lean: 2, arms: both<Arm>([-20, 10, 10]) } }, { on: 'land', hold: 2, pose: { ...SIT, sink: 2, eyes: 'shut' } }, { hold: 2, pose: { ...SIT, sink: 1 } }, { hold: 10, pose: SIT }, { hold: 9, pose: { ...SIT, sink: 1 } }] },
  /** From sitting: she puts her head on her knees. */
  hug: { loop: 2, cels: [{ hold: 2, pose: { ...SIT, nod: 1, eyes: 'down' } }, { hold: 2, pose: { ...HUG, eyes: 'half' } }, { hold: 12, pose: HUG }, { hold: 10, pose: { ...HUG, sink: 2 } }] },
  stand: once({ hold: 2, pose: { ...SIT, eyes: 'half' } }, { hold: 2, pose: { legs: both(DEEP), lean: 3, arms: both<Arm>([40, 10, 6]) } }, { pose: { legs: both(SQUAT), lean: 1 } }, { pose: { head: [0, -1] } }, { pose: {} }),
  /** On the floor, seen from above. */
  sleep: { loop: 0, cels: [{ hold: 12, pose: { lie: 1, eyes: 'shut', arms: [[60, 80, 10], REST], legs: [[10, 30], [0, 6]] } }, { hold: 10, pose: { lie: 1, eyes: 'shut', mouth: 'small', arms: [[64, 84, 12], REST], legs: [[10, 30], [0, 6]] } }] },
  look: { loop: 0, cels: [{ hold: 7, pose: {} }, { hold: 1, pose: { eyes: 'half' } }, { hold: 9, pose: { look: 1 } }, { hold: 1, pose: { eyes: 'half' } }, { hold: 9, pose: { look: -1 } }, { hold: 1, pose: { eyes: 'half' } }] },
  lookUp: { loop: 2, cels: [{ hold: 2, pose: { eyes: 'half' } }, { hold: 2, pose: { nod: -1, head: [0, -1] } }, { hold: 14, pose: { nod: -1, head: [-1, 0], mouth: 'small' } }, { hold: 9, pose: { nod: -1, head: [-1, 0], sink: 1, mouth: 'small' } }] },
  /** The lamp cord: she reaches, holds, and pulls. The hand is 13 dots in front of her and 31 over the floor. */
  pull: once({ hold: 2, pose: { nod: -1 } }, { hold: 2, pose: { nod: -1, arms: [REST, [80, 10]] } }, { hold: 3, pose: { nod: -1, legs: both<Leg>([-4, 0, 'toe']), arms: [[-10, 6, 6], REST], reach: [null, CORD], go: 0 } }, { on: 'pull', hold: 2, pose: { legs: both<Leg>([28, 50, 'flat']), sink: 1, arms: [[-30, 6, 6], REST], reach: [null, [1, 11, -3]], eyes: 'squeeze', go: 0 } }, { hold: 2, pose: { legs: both<Leg>([14, 26, 'flat']), arms: [[-10, 6, 6], [60, 30]], nod: -1, go: 0 } }, { hold: 6, pose: { nod: -1, go: 0 } }),
  wave: { loop: 1, cels: [{ hold: 2, pose: { arms: [[0, 40, 70], REST] } }, { hold: 3, pose: { arms: [WAVE, REST], eyes: 'happy', mouth: 'smile' } }, { hold: 3, pose: { arms: [[0, 8, 108], REST], head: [0, 0], sink: 1, eyes: 'happy', mouth: 'smile' } }] },
  /** She sings to the beat. `perform` takes the shape of her mouth from the cue. */
  sing: { loop: 0, cels: [{ on: 'step', hold: 2, pose: { legs: both<Leg>([12, 24, 'flat']), sink: 1, arms: [[30, 70, 20], [30, 70, 20]], go: 0 } }, { hold: 2, pose: { arms: [[36, 60, 34], [36, 60, 34]], go: 0 } }, { hold: 2, pose: { head: [0, -1], arms: [[30, 40, 60], [30, 40, 60]], go: 0 } }, { hold: 2, pose: { arms: [[36, 60, 40], [36, 60, 40]], go: 0 } }] },
  dance: { loop: 0, cels: [
    { on: 'step', hold: 2, pose: { legs: [[30, 60, 'flat'], [30, 60, 'flat']], sink: 1, arms: [[0, 60, 80], [0, 20, 20]], hem: 1, go: 0 } }, { hold: 2, pose: { legs: [STAND, [40, 80, 'hang']], arms: [[0, 10, 122], [0, 10, 40]], hem: -1, eyes: 'happy', mouth: 'smile', go: 0 } },
    { on: 'step', hold: 2, pose: { legs: [[30, 60, 'flat'], [30, 60, 'flat']], sink: 1, arms: [[0, 20, 20], [0, 60, 80]], hem: -1, go: 0 } }, { hold: 2, pose: { legs: [[40, 80, 'hang'], STAND], arms: [[0, 10, 40], [0, 10, 122]], hem: 1, eyes: 'happy', mouth: 'smile', go: 0 } }] },
  /** She rubs an eye and yawns. */
  yawn: { loop: 0, cels: [{ hold: 5, pose: { eyes: 'half' } }, { hold: 2, pose: { eyes: 'half', mouth: 'small', head: [0, -1] } }, { hold: 6, pose: { eyes: 'shut', mouth: 'a', nod: -1, reach: [[2, 6, -3], null] } }, { hold: 2, pose: { eyes: 'shut', mouth: 'small', reach: [[3, 6, -5], null] } }, { hold: 5, pose: { eyes: 'half', reach: [WIPE, null], sink: 1 } }] },
  /** Both hands on her chest, and the air does not come. */
  breath: { loop: 0, cels: [{ hold: 5, pose: { reach: both<Reach>([1, 3, 4]), eyes: 'squeeze', mouth: 'o', sink: 1, legs: both<Leg>([12, 24, 'flat']), go: 0 } }, { hold: 4, pose: { reach: both<Reach>([1, 3, 3]), eyes: 'half', mouth: 'small', head: [0, -1], go: 0 } }, { hold: 5, pose: { reach: both<Reach>([1, 3, 4]), eyes: 'shut', mouth: 'o', sink: 2, nod: 1, legs: both<Leg>([18, 36, 'flat']), go: 0 } }] },
  /** She hangs on something over her, such as balloons, and kicks. */
  hang: { loop: 0, cels: [{ hold: 4, pose: { air: 0, legs: [[24, 40, 'hang'], [-6, 20, 'hang']], reach: [[5, 2, -15], null], arms: both<Arm>([0, 10, 20]), nod: -1, go: 0 } }, { hold: 4, pose: { legs: [[10, 40, 'hang'], [10, 30, 'hang']], reach: [[5, 2, -15], null], arms: both<Arm>([0, 14, 34]), nod: -1, hem: 1, go: 0 } }, { hold: 4, pose: { legs: [[-6, 20, 'hang'], [24, 40, 'hang']], reach: [[5, 2, -15], null], arms: both<Arm>([0, 10, 26]), nod: -1, hem: -1, go: 0 } }] },
  /** One turn on her toes. */
  spin: { cels: ([0, 1, 2, 3, 4, 5, 6, 7, 0] as const).map((way, i) => ({ hold: i === 0 || i === 8 ? 3 : 1, pose: { way, legs: i === 0 || i === 8 ? both(SQUAT) : [[4, 0, 'toe'], [24, 70, 'hang']] as const, arms: both<Arm>([0, 8, i === 0 || i === 8 ? 30 : 78]), hem: i % 2 ? 1 : 0, go: 0 } })) },
  /** The ringing in her ears. */
  ears: { loop: 3, cels: [{ hold: 2, pose: { eyes: 'wide' } }, { hold: 1, pose: { arms: both<Arm>([20, 90, 40]), eyes: 'squeeze' } }, { hold: 3, pose: { reach: EARS, legs: both<Leg>([24, 46, 'flat']), sink: 1, head: [0, 1], eyes: 'squeeze', mouth: 'frown', go: 0 } }, { hold: 2, pose: { reach: EARS, legs: both<Leg>([18, 36, 'flat']), nod: 1, eyes: 'squeeze', mouth: 'frown', hair: 1, go: 0 } }, { hold: 2, pose: { reach: EARS, legs: both<Leg>([18, 36, 'flat']), sink: 1, nod: 1, eyes: 'squeeze', mouth: 'frown', hair: -1, go: 0 } }] },
  cry: { loop: 0, cels: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ hold: 3, pose: { ...(k > 4 && { reach: [WIPE, null] as const }), eyes: 'sad' as const, tear: k, mouth: k % 2 ? 'frown' as const : 'small' as const, sink: k % 2, nod: 1 as const, arms: both<Arm>([10, 20, 4]) } })) },
  /** She trips, falls on her face, and stays there. */
  trip: once({ hold: 1, pose: { lean: 2, legs: [[36, 30, 'toe'], [-30, 40, 'toe']], arms: both<Arm>([40, 10, 30]), eyes: 'wide', go: 3 } }, { hold: 1, pose: { lean: 5, air: 1, go: 5, legs: [[-30, 20, 'hang'], [-44, 30, 'hang']], arms: both<Arm>([95, 0, 10]), eyes: 'wide', mouth: 'o' } }, { on: 'land', hold: 2, pose: { way: 2, lie: 1, go: 5, arms: both<Arm>([150, 0]), eyes: 'squeeze', legs: [[-20, 40], [0, 20]] } }, { hold: 14, pose: { way: 2, lie: 1, go: 0, arms: both<Arm>([150, 0]), eyes: 'shut' } }),
} satisfies Record<string, C>;
export type ActName = keyof typeof ACTS;

export interface Act {
  /** Seconds in the shot. */
  at: number; act: ActName; way?: Way;
  /** Where she stands when it starts. Without it she goes on from where the act before left her. */
  x?: number; y?: number;
  /** Seconds of a beat: her steps fall on it. */
  beat?: number;
  /** What the clip does not say or says differently: `{ arms, hold: 'umbrella' }` on a walk. */
  with?: Partial<PixelPose>;
  /** Her mouth at a time of the shot, for a song. */
  mouth?: (t: number) => Mouth;
}
export interface Drawn { rows: Rows; pose: PixelPose; x: number; y: number; air: number; /** What came on with this drawing. */ on?: string }

/** How far a step in each direction moves her in the picture. The floor is seen from a little above. */
const go = (way: Way, n: number): Dot => [Math.round(n * Math.sin((way * Math.PI) / 4)), Math.round(n * Math.cos((way * Math.PI) / 4) * 0.5)];
const clipOf = (a: Act): C => ACTS[a.act];
const fpsOf = (a: Act) => (a.beat ? onBeat(clipOf(a), a.beat) : clipOf(a).fps ?? 12);
function bare(acts: readonly Act[], t: number) {
  let x = 160, y = 150, way: Way = 2, k = 0; while (k < acts.length - 1 && acts[k + 1]!.at <= t) k++;
  for (let i = 0; ; i++) {
    const a = acts[i]!, clip = clipOf(a); way = a.way ?? way; x = a.x ?? x; y = a.y ?? y;
    const m = momentOf(clip, (i < k ? acts[i + 1]!.at : t) - a.at, fpsOf(a)), [dx, dy] = go(way, travel(clip, m.n, strideOf)); x += dx; y += dy;
    if (i === k) { const pose: PixelPose = { ...celAt(clip, m.n).pose, ...a.with }; pose.way = (((way + (pose.way ?? 0) - (a.act === 'trip' && pose.way ? way > 4 ? -4 : way : 0)) % 8) + 8) % 8 as Way; return { a, m, pose, x, y }; }
  }
}
/** Rin at `t` seconds of the shot. Draw `rows` with her feet at (x, y). */
export function perform(acts: readonly Act[], t: number, seed = 0): Drawn {
  const { a, m, pose, x, y } = bare(acts, t), rate = fpsOf(a), left = (pose.way ?? 0) > 4 ? -1 : 1;
  const at = (ago: number): Dot => { const s = ago ? bare(acts, Math.max(acts[0]!.at, t - ago / rate)) : { pose, x, y }, c = crownOf(s.pose); return [s.x + c[0] * left, s.y + c[1]]; };
  const [bx, by] = trail(at, 1, 0.5, 1), [hx] = trail(at, 1, 0.34, 1), p: PixelPose = { ...pose };
  if (!p.lie) { p.bow ??= [bx * left, by]; p.hair ??= hx * left; p.hem ??= hx * left; }
  if (a.mouth) p.mouth = a.mouth(t);
  // a blink now and then, sometimes two
  const slot = Math.floor(t / 2.6), u = t - slot * 2.6 - hash(slot, seed, 3) * 1.8; if ((p.eyes ?? 'open') === 'open' && u >= 0 && (u < 0.13 || (hash(slot, seed, 5) < 0.3 && u > 0.26 && u < 0.38))) p.eyes = 'shut';
  return { rows: pixelRin(p), pose: p, x, y, air: p.air ?? 0, ...(m.cel.on && m.since < 1 / rate && { on: m.cel.on }) };
}
/** The mouth for a vowel of the words. */
export const mouthFor = (vowel: string | undefined): Mouth => (vowel === 'a' ? 'a' : vowel === 'o' || vowel === 'u' ? 'o' : vowel === 'i' || vowel === 'e' ? 'i' : 'none');
