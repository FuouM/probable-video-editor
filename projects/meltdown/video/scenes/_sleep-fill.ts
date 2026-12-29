// The break of the drums that comes back seven times in the song: one bar, always the same, and a crash after it. "Sleep" has
// one idea for it, so that the eye learns it: the next place is there, but it is dark, and the drums switch it on.
//   16th    0     1   3   4      6      8      10     12        16      18
//   drums   kick  s   s   both   s      both   tom    snare     crash
//   picture rush ............................ STOP .......... GO .......... THERE
// One more part of the place lights up on each hit from beat 2 on. The loud hit of beat 3 has the largest part.
// The view does not move in the hold, so each light can be seen. Both moves end at their highest speed.
import { struck } from './_midi';
import { BAR, ramp } from './_sleep-kit';

const STEP = BAR / 16;
interface Fill {
  /** Beat 3: the loud hit, with the open hat. The rush stops dead. */
  stop: number;
  /** The five hits that switch the lights on, from beat 2 to beat 4. */
  lights: readonly number[];
  /** Beat 4: the second move starts. */
  go: number;
  /** The end of the second move. It goes on through the crash, to the middle of the first beat. */
  there: number;
}
/** All of them, found by the snare on the 16ths 1, 3, 4, 6 and 8: 0:30.5, 0:53.8, 1:30.9, 2:05.8, 2:42.9, 4:56.0, 5:19.3. */
const FILLS: readonly Fill[] = (() => {
  const snare = struck('snare', 0, Infinity), hits = (t: number) => snare.some((s) => Math.abs(s - t) < 0.02);
  return snare.map((s) => s - STEP).filter((at) => [1, 3, 4, 6, 8].every((n) => hits(at + n * STEP))).map((at) => ({ stop: at + 8 * STEP, lights: [4, 6, 8, 10, 12].map((n) => at + n * STEP), go: at + 12 * STEP, there: at + BAR + 2 * STEP }));
})();
/** The break that is nearest to `t`. */
export const fillNear = (t: number): Fill => FILLS.reduce((a, b) => (Math.abs(b.stop - t) < Math.abs(a.stop - t) ? b : a));

/** The first move, 0 to 1. It starts at `from`, before the break, gets faster and faster, and is cut off on beat 3. */
export const rushIn = (t: number, f: Fill, from: number): number => ramp(t, from, f.stop) ** 3;
/** How many of the five lights are on. */
export const lightsOn = (t: number, f: Fill): number => f.lights.filter((at) => t >= at - 0.004).length;
/** The second move, 0 to 1: from beat 4, faster and faster, and cut off in the first beat of the next bar. */
export const goThrough = (t: number, f: Fill): number => ramp(t, f.go, f.there) ** 2.4;
