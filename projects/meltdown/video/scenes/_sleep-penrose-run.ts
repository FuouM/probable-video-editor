// How the two run on the spiral of chorus 2 (_sleep-penrose.ts). The page goes with them, so a foot on the floor moves back by the same dots as the
// floor does, and their legs follow that foot, also through the corners. A foot lands on each half beat, and there is no jump at a corner. In the middle of a beam they hop to its other strip (the director).
import { lerp, hypot } from '@pve/engine/util';
import type { Leg, PixelPose } from './_pixel-rin';
import { clamp01, held } from './_sleep-kit';
import { SPAN, floorAt, hopOf, type View } from './_sleep-penrose';

/** Where the ankle is from the hip: forward, and down. */
export type Foot = readonly [f: number, d: number];
/** The foot lands `AHEAD` dots in front of the hip and leaves the floor as many dots behind it. */
const AHEAD = 6, THIGH = 5, SHIN = 6;
/** The leg that puts the ankle on a dot. */
export function legTo([f, d]: Foot, foot: Leg[2]): Leg {
  const r = Math.min(10.98, hypot(f, d)), deg = 180 / Math.PI, knee = Math.acos((THIGH ** 2 + SHIN ** 2 - r * r) / (2 * THIGH * SHIN)), up = Math.acos((THIGH ** 2 + r * r - SHIN ** 2) / (2 * THIGH * r));
  return [(Math.atan2(f, d) + up) * deg, 180 - knee * deg, foot];
}
export type Key = readonly [at: number, f: number, d: number];
export function along(keys: readonly Key[], u: number): Foot { let i = 0; while (i < keys.length - 2 && u > keys[i + 1]![0]) i++; const a = keys[i]!, b = keys[i + 1]!, k = clamp01((u - a[0]) / (b[0] - a[0])); return [Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))]; }
/** The way of a foot through the air: back and up, under the body, and forward to the next step. */
const SWING: readonly Key[] = [[0, -6, 9], [0.14, -8, 7], [0.34, -6, 4], [0.6, 2, 4], [0.82, 8, 6], [1, 6, 9]];
/** How the one with the view `v` runs at the beat `beat`. `on` is where she is on the way at a beat, and `lead` is the foot that is ahead of the other
 *  runner's: 0 or 1. A foot lands on each half beat and stays on its place of the floor, also when the floor turns under it at a corner. `down` is how many
 *  dots her feet are under the place of her body. */
export function runAt(beat: number, v: View, on: (b: number) => number, lead: 0 | 1, t: number): { pose: PixelPose; down: number } {
  const b = beat * 2, way = (step: number) => on(step / 2), pace = Math.max(14, SPAN * v.zoom * (on(beat + 0.25) - on(beat - 0.25))), ahead = AHEAD / pace, stay = 2 * ahead, over = (q: number): Foot => { const [x, y] = floorAt(v, q); return [x - v.feet[0], y - v.feet[1]]; };
  const feet = [0, 1].map((k) => {
    const leg = (k + lead) % 2, n = Math.floor((b - leg) / 2 + 1e-6) * 2 + leg, s = b - n;
    if (s <= stay) { const [f, d] = over(way(n + ahead)); return { foot: [Math.round(f), Math.round(d + (Math.abs(f) < 3 ? 8 : 9))] as Foot, kind: (f > 3 ? 'heel' : f < -3 ? 'toe' : 'flat') as Leg[2], on: true }; }
    const [f, d] = along(SWING, (s - stay) / (2 - stay)); return { foot: [f, d + Math.round(over(way(b + f / pace))[1])] as Foot, kind: 'toe' as Leg[2], on: false };
  });
  const free = !feet.some((q) => q.on), w = clamp01(((b % 1) - stay) / (1 - stay)), up = free ? Math.round(3 * Math.sin(Math.PI * w)) : 0, low = Math.max(...feet.map((q) => Math.min(11, q.foot[1])));
  const u = hopOf(on(beat)); if (u > 0) { // the hop: one leg pushes, both come up, and the first one goes forward to land
    const up2 = 4 * u * (1 - u), first = lead ? 1 : 0, front = legTo(along([[0, 2, 9], [0.4, 6, 4], [1, 6, 9]], u), u > 0.8 ? 'heel' : 'hang'), rear = legTo(along([[0, -6, 9], [0.5, -5, 5], [1, -5, 7]], u), 'toe'), legs = first ? [rear, front] as const : [front, rear] as const;
    return { down: -Math.round(12 * up2 * Math.min(1.3, v.zoom)), pose: { way: 2, lean: 2, legs, arms: [[-30, 50, 20], [40, 60, 20]], hair: u < 0.5 ? 1 : -2, bow: [-1, u < 0.5 ? 1 : -1], hem: u > 0.4 ? 1 : 0 } };
  }
  const arm = (k: number) => [Math.round(-feet[k]!.foot[0] * 6), 76, 6] as const, h = held(t, 12);
  return { down: low - 9 - up, pose: { way: 2, lean: 3, legs: [legTo(feet[0]!.foot, feet[0]!.kind), legTo(feet[1]!.foot, feet[1]!.kind)], arms: [arm(0), arm(1)], hair: -1, bow: [-1, 0], hem: Math.round(Math.sin(h * 9)) } };
}
