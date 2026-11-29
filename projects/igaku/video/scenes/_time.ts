// The beat grid of the song: 170 BPM in 4/4 from the pickup bar (the first downbeat of the beat grid). A leaf module:
// every plate and every kit module can import it without a cycle.
import type { AudioData } from '@pve/engine/audio';

/** A bar and a beat of the song, in seconds. */
export const BAR = 240 / 170;
export const BEAT = 60 / 170;

/** The start of bar n, counted from 0: `barAt(a, 0)` is the pickup bar (b1 of the sheets, 0.347 s), `barAt(a, 1)` the
 *  first full downbeat (b2, 1.759 s). Bar N of the sheets is `barAt(a, N - 1)`. */
export const barAt = (a: AudioData, n: number) => a.downbeats[0]! + n * BAR;
/** Key times by the user's bar and beat, both counted from 1 (as an NLE and the pve still labels count them):
 *  `barBeat(a)(8, 3)` is bar 8 beat 3, that is `barAt(a, 7) + 2 * BEAT`. */
export const barBeat = (a: AudioData) => (bar: number, beat: number) => barAt(a, bar - 1) + (beat - 1) * BEAT;

/**
 * The cut slot of t on the bar grid (`per` bars long: 1 a bar, 0.5 a half bar): its index from the first downbeat, its
 * start time and how far into it t is (0..1). Cuts land on these slots, never on the kick.
 */
export function slot(audio: AudioData, t: number, per = 1): { i: number; at: number; u: number } {
  const len = BAR * per, d0 = audio.downbeats[0] ?? 0;
  const i = Math.floor((t - d0) / len + 1e-6);
  return { i, at: d0 + i * len, u: (t - d0 - i * len) / len };
}
