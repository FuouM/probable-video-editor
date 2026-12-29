// The piano and the drums on the spiral of chorus 2 in "Sleep" (_sleep-penrose.ts). Each beam is a row of keys: the notes of a chord press their places on
// it, the low ones at the left. On the first beams the places are small lamps under the edge of the floor, and in the city they are houses: the whole house glows (the director), its windows go on
// together, and then off one by one. No house moves (the director).
// A kick runs down the spiral as a wave of lamps and windows, and a snare as a wave of light on their edges. All of it is a function of the song time.
import { clamp01 } from './_sleep-kit';
import { chords, struck } from './_midi';

const FROM = 140, TO = 166, CHORDS = chords('piano', FROM, TO), KICKS = struck('kick', FROM, TO), SNARES = struck('snare', FROM, TO);
/** How long a key stays down, how much later the next beam plays it, and how many beams a wave of the drums goes in a second. */
const HOLD = 0.5, LATE = 0.022, RUNS = 15;
/** The place of a note on a beam, from -6 to 5. */
const placeOf = (midi: number) => (midi < 45 ? -6 + (midi % 3) : Math.min(5, Math.round((midi - 54) / 2)));
/** How much each place is pressed, 1 on the hit and 0 when it is up again, on a beam that is `deep` beams down. `first` is the entry of the place 0. */
export function keysAt(t: number, deep: number, out: Float32Array, first: number): Float32Array {
  out.fill(0); const at = t - LATE * Math.max(0, deep); for (let i = CHORDS.length - 1; i >= 0; i--) { const c = CHORDS[i]!, s = at - c.at; if (s < 0) continue; if (s > HOLD) break; const k = (1 - s / HOLD) ** 1.5; for (const n of c.notes) { const q = placeOf(n.midi) + first; if (k > out[q]!) out[q] = k; } } return out;
}
/** The wave of a drum on a beam that is `deep` beams down: it starts near us and gets weaker on its way in. */
function wave(hits: readonly number[], t: number, deep: number): number { let most = 0; for (let i = hits.length - 1; i >= 0; i--) { const s = t - hits[i]!; if (s < 0) continue; if (s > 0.8) break; most = Math.max(most, clamp01(1 - Math.abs(deep - s * RUNS) / 1.6) * (1 - s / 0.8)); } return most; }
export const kickAt = (t: number, deep: number) => wave(KICKS, t, deep), snareAt = (t: number, deep: number) => wave(SNARES, t, deep);
