// The notes of the song as the composer wrote them (video/midi.json, made by video/midi-json.ts). Times are seconds of the song.
//   played('piano', 19, 24)   the notes that start in the range, in time order
//   chords('piano', 19, 24)   the same, with the notes that start together in one entry
//   struck('snare', a, b)     the times of a drum
//   strokes('hat', a, b)      the times of a drum, each with its strength
//   since('kick', t)          seconds since its last hit (Infinity before the first)
import midi from '../midi.json';

export type Player = keyof typeof midi.notes;
type Drum = keyof typeof midi.hits;
/** `midi` is the pitch, `v` the strength 0..1. */
interface Note { at: number; len: number; midi: number; v: number }
interface Chord { at: number; notes: readonly Note[] }

const all = new Map<Player, readonly Note[]>();
function notesOf(who: Player): readonly Note[] {
  let n = all.get(who);
  if (!n) { n = (midi.notes[who] as (number | string)[][]).map(([at, len, key, v]) => ({ at: Number(at), len: Number(len), midi: Number(key), v: Number(v) })); all.set(who, n); }
  return n;
}
export const played = (who: Player, from: number, to: number): readonly Note[] => notesOf(who).filter((n) => n.at >= from - 1e-4 && n.at < to);
export function chords(who: Player, from: number, to: number): readonly Chord[] {
  const out: { at: number; notes: Note[] }[] = [];
  for (const n of played(who, from, to)) { const last = out.at(-1); if (last && n.at - last.at < 0.012) last.notes.push(n); else out.push({ at: n.at, notes: [n] }); }
  return out;
}
export const strokes = (drum: Drum, from: number, to: number): readonly { at: number; v: number }[] => (midi.hits[drum] as [number, number][]).filter(([at]) => at >= from - 1e-4 && at < to).map(([at, v]) => ({ at, v }));
export const struck = (drum: Drum, from: number, to: number): readonly number[] => strokes(drum, from, to).map((h) => h.at);
export function since(drum: Drum, t: number): number { let last = -Infinity; for (const [at] of midi.hits[drum] as [number, number][]) { if (at > t + 1e-4) break; last = at; } return t - last; }
/** Where hit `n` is in a run of quick hits (less than 0.06 s from one to the next one): 0 for its first one, and -1 when it is in no run. */
export function runAt(hits: readonly { at: number }[], n: number): number {
  const quick = (i: number) => i > 0 && i < hits.length && hits[i]!.at - hits[i - 1]!.at < 0.06; if (!quick(n) && !quick(n + 1)) return -1;
  let step = 0; while (quick(n - step)) step++; return step;
}
