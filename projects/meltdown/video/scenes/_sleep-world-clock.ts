// The time on her watch at 4:54 of "Sleep": the hands go to the time of the sunrise, 6:47, and stand dead on the snare.
import { ramp } from './_sleep-kit';

/** The snare on which the hands are there. */
export const DIAL_AT = 295.63636;
const FROM = 294.18182;
/** Minutes. They start slowly, and they are at their fastest when they stop. */
export const clockOf = (t: number): number => { const u = ramp(t, FROM, DIAL_AT); return 242 + 165 * (u < 0.35 ? (u * u) / 0.91 : (0.7 * u - 0.1225) / 0.91) / ((0.7 - 0.1225) / 0.91); };
