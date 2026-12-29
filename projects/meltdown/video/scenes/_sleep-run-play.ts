// How the music plays the city of the run of "Sleep" (_sleep-run-fold.ts). It is the same as on the buildings of the intro (_sleep-wall.ts, _sleep-piano.ts):
// the houses never move, and only their windows play (the director).
//   kick, snare   each one switches the lamps of about three houses in ten. A lamp that comes on is brighter for a moment, and it stays on until another
//                 drum switches it. The kick has gold lamps, and the snare has pink ones
//   hats          single windows, as the stars on her calendar: a strong one is white, a medium one blue, and a soft one dim. The quick ones run
//   piano         each note is one house. It is on at once, white for a moment, and goes off dead at the end of its note, because it is a cut sample
//   the crash     all houses are on for a moment
import { chords, runAt, strokes, struck } from './_midi';
import { hash, ramp } from './_sleep-kit';
import { abgr } from '@pve/engine/dotpage';
import { CRASH } from './_sleep-run-way';

const FROM = CRASH - 0.05, TO = 291, KICKS = struck('kick', FROM, TO), SNARES = struck('snare', FROM, TO), HATS = strokes('hat', FROM, TO), OPEN = struck('openHat', FROM, TO), HIT = 285.81818;
const DRUMS: readonly { at: number; kick: boolean }[] = [...KICKS.map((at) => ({ at, kick: true })), ...SNARES.filter((at) => !KICKS.some((k) => Math.abs(k - at) < 0.02)).map((at) => ({ at, kick: false }))].sort((a, b) => a.at - b.at);
/** The next kick or snare from `at` on: a piece of the city gets loose on a drum. */
export const breaksAt = (at: number) => DRUMS.find((h) => h.at >= at)?.at ?? at;

// ---- the piano -------------------------------------------------------------------------------------------------------------------------------
/** A note and its house: the column of the page, and the place on the C (0 is the horizon, 1 is over us). The lowest note is the lowest one, and the whole hand
 *  walks along the city with the chords. A bass note alone walks along the horizon. */
interface Key { at: number; off: number; x: number; up: number }
const KEYS: readonly Key[] = (() => {
  const walk = [0, 2, 4, 1, 3, 5, 2, 0, 4, 3], out: Key[] = []; let hand = 0;
  chords('piano', FROM, TO).forEach((c, n) => {
    const notes = [...c.notes].sort((a, b) => a.midi - b.midi), whole = notes.length > 2, step = walk[hand % 10]!;
    notes.forEach((m, v) => out.push({ at: c.at, off: c.at + m.len, x: whole ? 112 + ((step * 27 + v * 54 + (m.midi % 3) * 9) % 196) : 116 + ((n * 47) % 190), up: whole ? [0.17, 0.4, 0.62, 0.86][v % 4]! : 0.17 })); if (whole) hand++;
  });
  return out;
})();

// ---- the lamps -------------------------------------------------------------------------------------------------------------------------------
const GOLD = ['#ffd070', '#ffe49c', '#ffb860'].map(abgr), PINK = ['#ff98b8', '#e09cec', '#ffc0b8'].map(abgr), OLD = ['#ffd890', '#ffb888', '#a8dcf4'].map(abgr), PLAYED = ['#ffe8ac', '#fff4cc'].map(abgr), STAR = ['#ffffff', '#9cb8ff', '#6c80cc'].map(abgr);
/** The windows of one house: the colours of its lamp (none when it is dark), how many of its windows are on (0 to 1), how white they are (0 to 1),
 *  and if a note of the piano has it. */
export interface Voice { lamp: readonly number[] | null; share: number; pop: number; played: boolean }
const DARK: Voice = { lamp: null, share: 0, pop: 0, played: false };
/** The hat that sounds: the single windows with a chance between `from` and `to` are on, in the colour `ink`. `only` is for the quick ones: they run along. */
export interface Hat { from: number; to: number; ink: number; only: number }
function hatAt(t: number): Hat | null {
  if (OPEN.some((at) => t >= at - 0.004 && t < at + 0.176)) return { from: 0, to: 0.3, ink: STAR[0]!, only: -1 };
  const n = HATS.findLastIndex((h) => t >= h.at - 0.004), h = HATS[n]; if (!h || t - h.at > 0.065) return null;
  const step = runAt(HATS, n); if (step >= 0) return { from: 0, to: 0.4, ink: STAR[step ? 1 : 0]!, only: step };
  const kind = h.v > 0.7 ? 0 : h.v > 0.5 ? 1 : 2, from = (n % 3) * 0.12; return { from, to: from + [0.12, 0.09, 0.06][kind]!, ink: STAR[kind]!, only: -1 };
}
export interface Stage { house(id: number, r: number): Voice; hat: Hat | null }
/** `find` gives the house that is at the page column `x` and at the place `up` at a time. */
export function stageAt(t: number, find: (x: number, up: number, at: number) => { id: number; r: number }): Stage {
  const n = DRUMS.findLastIndex((h) => t >= h.at - 0.004), played = new Map<number, number>();
  for (const key of KEYS) { if (t < key.at - 0.004 || t >= key.off - 0.004) continue; const { id, r } = find(key.x, key.up, key.at); played.set(id * 1000 + r, key.at); }
  return {
    hat: hatAt(t),
    house(id, r) {
      const note = played.get(id * 1000 + r); if (note !== undefined) return { lamp: PLAYED, share: 1, pop: 1 - ramp(t - note, 0.03, 0.09), played: true };
      // the crash of the boat switches all of them on for a moment
      if (t >= HIT - 0.004 && t < HIT + 0.17) return { lamp: GOLD, share: 1, pop: Math.exp((HIT - t) * 7), played: false };
      // the last drum that touched this house
      const key = id * 31 + r; for (let i = n; i >= 0; i--) if (hash(key, i, 211) < 0.3) { const h = DRUMS[i]!; return hash(key, i, 212) < 0.42 ? { lamp: h.kick ? GOLD : PINK, share: 0.6, pop: Math.exp((h.at - t) * 7), played: false } : DARK; }
      return hash(key, 213) < 0.35 ? { lamp: OLD, share: 0.6, pop: 0, played: false } : DARK;
    },
  };
}
