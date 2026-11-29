// The hits of the hi-hat stem (`(Hh)`) as Lyric-Sync's beatsync now finds them: each hit's own level, also over the
// ringing tail of the hit before it (`generated/features.hat.json`, `beatsync features <mix> --hat <Hh stem>`). The
// hat track of `features.json` gives the rise of a hit over that tail, so its strengths do not follow the stem.
import doc from '../../generated/features.hat.json';

/** The hits: [time s, strength 0..1], sorted by time. */
export const HATS = doc.onsets.hat as [number, number][];

/** The index after the last hit at or before `t`. */
function after(t: number): number {
  let lo = 0, hi = HATS.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (HATS[m]![0] <= t) lo = m + 1; else hi = m;
  }
  return lo;
}

/** How strong the hats ring at time `t`: the largest strength × exp(-age / `decay`) of the hits up to `t` (0..1). */
export function hatAt(t: number, decay = 0.035): number {
  let v = 0;
  for (let i = after(t) - 1; i >= 0; i--) {
    const [at, s] = HATS[i]!, age = t - at;
    if (age > decay * 5) break;
    v = Math.max(v, s * Math.exp(-age / decay));
  }
  return v;
}
