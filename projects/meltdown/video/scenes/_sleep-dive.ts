// How Rin and her inner self fall, in chorus 2 of "Sleep" (_sleep-fall.ts) and into the photo of the festival (_sleep-drift.ts). The director asked for more
// drawings here. Each of them has a leap, a glide or a reach, a view from behind with her arms to the middle, a roll with her knees up, a drop with her feet first, and a landing.
import type { PixelPose, Way } from './_pixel-rin';
import { BEAT, held, ramp, soft } from './_sleep-kit';

export type Who = 'she' | 'me';
export interface Cel { pose: PixelPose; /** Radians that she rolls more than she turns. */ roll: number }
type Move = 'leap' | 'glide' | 'back' | 'inward' | 'roll' | 'lost';
/** What each of them does, from which beat on. */
const MOVES: Record<Who, readonly (readonly [beat: number, move: Move])[]> = {
  she: [[33, 'leap'], [35.5, 'glide'], [39, 'inward'], [44, 'roll'], [46, 'back'], [50, 'inward'], [55, 'glide'], [58, 'back']],
  me: [[34.7, 'leap'], [37.5, 'glide'], [41, 'inward'], [46, 'roll'], [48, 'glide'], [52, 'inward'], [57, 'lost'], [59, 'glide']],
};
/** The drawing at the beat `b`. Between two of them she turns by one more direction, so that she is never just another picture. */
/** Her drawing at the beat `b`. When one move follows another, her own roll goes over softly, so that she does not jerk (the director). */
export function celOf(who: Who, b: number, t: number): Cel {
  const c = drawn(who, b, t), at = MOVES[who].findLast(([from]) => b >= from)?.[0]; if (at === undefined || at === MOVES[who][0]![0] || b - at > 1.5) return c;
  const T = t - (b - at) * BEAT, gap = drawn(who, at - 1e-4, T).roll - drawn(who, at, T).roll; return { ...c, roll: c.roll + (gap - Math.round(gap / (Math.PI * 2)) * Math.PI * 2) * (1 - soft((b - at) / 1.5)) };
}
function drawn(who: Who, b: number, t: number): Cel {
  const list = MOVES[who], i = Math.max(0, list.findLastIndex((m) => b >= m[0])), [from, move] = list[i]!, hers = who === 'she', T = held(t, 12), s = Math.sin(T * 5 + (hers ? 1 : 0)), c = Math.sin(T * 4.1 + 2), u = b - from, bare = !hers;
  // from behind, with her face and her arms to the middle
  if (move === 'inward') return { roll: 0.1 * Math.sin(t * 5 + (hers ? 1 : 0)), pose: { way: u < 0.4 ? 3 : 4, bare, legs: [[8 + 12 * s, 30, 'hang'], [-8 - 12 * s, 36, 'hang']], arms: [[0, 6, 150 + 5 * c], [0, 6, 156 - 5 * c]], hair: s > 0 ? 1 : -1, bow: [0, -1], hem: 1 } };
  if (move === 'leap') return { roll: 0, pose: { way: u < 1.6 ? 2 : hers ? 1 : 2, bare, lean: 2, legs: [[84 - 12 * u, 62, 'hang'], [-44 + 8 * u, 26, 'toe']], arms: [[-50, 20, 20], [146, 8, 10]], hair: -2, bow: [-1, u < 0.8 ? 1 : -1], hem: 1, eyes: hers ? 'happy' : 'wide', mouth: hers ? 'smile' : 'a' } };
  if (move === 'roll') return { roll: Math.PI * 2 * soft(ramp(u, 0, 2)), pose: { way: ((hers ? 1 : 2) + Math.floor(ramp(u, 0, 2) * 7.99)) % 8 as Way, bare, legs: [[104, 122, 'hang'], [94, 118, 'hang']], arms: [[74, 70, 8], [70, 76, 8]], hair: 1, bow: [0, 1], hem: 1, eyes: 'squeeze', mouth: 'small' } };
  if (move === 'back') return { roll: 0, pose: { way: u < 0.4 ? 0 : 7, look: 1, legs: [[-14 + 10 * c, 50, 'hang'], [20 + 10 * s, 26, 'hang']], arms: [[24, 16, 60 + 8 * s], [30, 16, 110 + 10 * c]], bow: [0, -1], hem: 1, eyes: 'happy', mouth: 'smile' } };
  if (move === 'lost') return { roll: -0.3 * soft(ramp(u, 0, 1)), pose: { way: 1, bare, legs: [[30 + 10 * s, 56, 'hang'], [-14 - 10 * c, 40, 'hang']], arms: [[10, 30, 80 + 8 * c], [96, 6, 14]], hair: 2, bow: [0, -1], hem: 1, eyes: 'wide', mouth: 'o' } };
  return hers ? { roll: 0, pose: { way: u < 0.4 ? 2 : 1, legs: [[12 + 10 * s, 34, 'hang'], [-10 - 8 * c, 40, 'hang']], arms: [[62 + 8 * s, 40, 34], [62 - 8 * c, 40, 34]], bow: [0, -1], hem: 1, eyes: 'open', mouth: 'smile' } }
    : { roll: 0, pose: { way: u < 0.4 ? 3 : 2, bare, legs: [[4 + 14 * s, 30, 'hang'], [-8 - 12 * s, 34, 'hang']], arms: [[-20, 30, 30], [10, 10, 150 + 6 * c]], hair: -2, bow: [0, -1], hem: 1, eyes: 'open', mouth: 'small' } };
}
/** With her feet first: her arms, her skirt and her hair go up. */
export const dropping = (who: Who, t: number): PixelPose => { const s = Math.sin(held(t, 12) * 9); return { way: who === 'she' ? 1 : 2, bare: who === 'me', legs: [[16 + 5 * s, 40, 'hang'], [-6 - 5 * s, 54, 'hang']], arms: [[20, 14, 126 + 8 * s], [20, 14, 132 - 8 * s]], hair: 2, bow: [0, -1], hem: 2, eyes: who === 'she' ? 'happy' : 'wide', mouth: who === 'she' ? 'smile' : 'a' }; };
/** She lands: deep in her knees, and up again. `u` is 0 to 1. */
export const landing = (who: Who, u: number): PixelPose => { const k = 1 - u; return { way: 2, bare: who === 'me', lean: Math.round(2 * k), sink: Math.round(2 * k), legs: [[56 * k, 96 * k, 'flat'], [44 * k, 86 * k, 'flat']], arms: [[-30 * k, 20, 30 * k + 4], [40 * k, 20, 20 * k + 4]], bow: [0, u < 0.4 ? 1 : 0], hem: u < 0.5 ? 1 : 0, eyes: u < 0.6 ? 'squeeze' : 'open' }; };
