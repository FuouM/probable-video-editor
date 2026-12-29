// The run of "Sleep" (_sleep-run.ts): the way of the two through the world, and what is under their feet. All places are world dots. The view moves
// with them, so a place `x` is on the page at `x - camOf(t)`.
//   steps 0 to 16    the gallery of her house
//   steps 16 to 20   the great jump on the stab, down to the tank on a roof
//   steps 21 to 24, 27 to 30   two more jumps. Each one lands on a stab or a snare
//   steps 32 to 57   the road of piano keys: each step is one key
//   step 58          they get slower on the last roof, and stand
import { BEAT, clamp01, ramp, soft } from './_sleep-kit';
import { chords } from './_midi';
import { sine } from './_sleep-water';

/** A foot lands on each half beat: that is a step. Steps count from the crash. */
export const CRASH = 274.18182, STEP = BEAT / 2, stepAt = (t: number) => (t - CRASH) / STEP, timeOf = (n: number) => CRASH + n * STEP;
/** Dots of one step, which is also the width of a white key. And how far Rin runs behind the inner self. */
export const PACE = 24, BEHIND = 24;
/** The jumps: from the step of the push to the step of the landing, how high, and how many dots they go farther than running does. */
export const JUMPS = [{ from: 16, to: 20, high: 20, more: 36 }, { from: 21, to: 24, high: 11, more: 24 }, { from: 27, to: 30, high: 11, more: 24 }] as const;
/** The part of a step that a foot stays on the ground: it lands 7 dots before her body and leaves 7 dots behind it. */
export const REACH = 7, STAY = (2 * REACH) / PACE;
export const jumpAt = (n: number) => JUMPS.find((j) => n >= j.from + STAY && n < j.to);
/** They get slower from this step on, evenly, and stand after `dots` more dots. */
export const BRAKE = 58; const slow = (n: number, dots: number) => { const u = Math.min(n - BRAKE, (2 * dots) / PACE); return u <= 0 ? PACE * u : PACE * u - (PACE * PACE * u * u) / (4 * dots); };
const run = (n: number, dots: number) => PACE * BRAKE + slow(n, dots) + JUMPS.reduce((s, j) => s + j.more * soft(ramp(n, j.from + STAY, j.to)), 0);
/** Where the inner self (0) and Rin (1) are at a step, and when they stand. */
export const GOES = [54, 38] as const, STANDS = GOES.map((d) => BRAKE + (2 * d) / PACE) as readonly number[];
export const placeOf = (who: 0 | 1, n: number) => run(n, GOES[who]) - (who ? BEHIND : 0);
/** How fast she is, as a part of her full pace. */
export const paceOf = (who: 0 | 1, n: number) => clamp01(1 - (n - BRAKE) / (STANDS[who]! - BRAKE));
/** The left edge of the page. The view stops when the last roof is where the next part has it. */
export const camOf = (t: number) => Math.round(t < CRASH ? leaves(t) : run(stepAt(t), 46) - 168 - LAG * (1 - soft(ramp(t, CRASH, CRASH + 0.95))));
/** The way out of her room (_sleep-out.ts): they run on the cymbal of the cry, and the outer side of her wall is at DOOR_X. The page is as wide as the room. In the crash the view is LAG dots
 *  behind them, and it gets there in the gallery. */
export const FLEES = 273.45455, DOOR_X = 30; const LAG = 30;
/** From standing to the pace of the run: `far` dots until the crash, from `at` on. */
export const starts = (t: number, far: number, at = FLEES) => { const u = ramp(t, at, CRASH), v = (PACE / STEP) * (CRASH - at); return far * u * u * (3 - 2 * u) + v * u * u * (u - 1); };
const leaves = (t: number) => { const rest = DOOR_X - 320; return rest + starts(t, -168 - LAG - rest); };
export const KEYS = 25;

// ---- the wave ----------------------------------------------------------------------------------------------------------------------------
type Knot = readonly [at: number, v: number];
/** A soft way through points in time. */
export function through(knots: readonly Knot[], t: number) { let i = 0; while (i < knots.length - 2 && t > knots[i + 1]![0]) i++; const a = knots[i]!, b = knots[i + 1]!; return a[1] + (b[1] - a[1]) * soft(ramp(t, a[0], b[0])); }
/** Where the foot of the wave is on the page, and the row of its crest. It comes near in the gallery, falls back at each jump, and breaks when the last roof
 *  is in sight: it falls over from BREAKS to FALLEN, which is the last kana of "you ni" (the director), and what is left of it gets low and stays behind. */
export const BREAKS = 283.5, FALLEN = 284;
export const toeOf = (t: number) => through([[273.95, -90], [274.18, -4], [274.42, 36], [275.27, 54], [276, 44], [277.09, 62], [277.8, 42], [278.54, 74], [279.09, 78], [279.7, 48], [281.1, 82], [282, 64], [282.7, 76], [BREAKS, 70], [FALLEN, 46], [284.2, 34], [285.35, -62]], t);
export const crestOf = (t: number) => through([[273.95, 168], [274.18, 74], [274.44, 22], [275.6, 16], [277.09, 6], [278, 22], [279.6, 12], [281.3, 10], [282.3, 34], [BREAKS, 40], [FALLEN, 70], [284.42, 122], [285, 148], [285.55, 170]], t);
/** What the wave throws down lands on each beat: a kick, then a snare. `x` is the place in the world, before its foot. */
export const LANDINGS: readonly { at: number; x: number; snare: boolean }[] = Array.from({ length: 25 }, (_, i) => { const at = timeOf(4 + 2 * i); return { at, x: camOf(at) + Math.round(toeOf(at)) + 28, snare: i % 2 === 1 }; });
/** The time of a thing at the page place x since the foot of the wave went over it, in seconds. Below 0 the wave has not got it yet. */
export const drowned = (x: number, t: number) => (toeOf(t) - x) / (PACE / STEP);

// ---- the ground --------------------------------------------------------------------------------------------------------------------------
/** What they run on. `y` is the row of their feet. */
interface Floor { from: number; to: number; y: number }
export const GALLERY: Floor = { from: -400, to: 398, y: 140 }, TANK: Floor = { from: 486, to: 554, y: 131 }, ROOF_B: Floor = { from: 606, to: 722, y: 145 }, ROOF_C: Floor = { from: 774, to: 846, y: 138 }, ROOF_D: Floor = { from: 1446, to: 1583, y: 140 };
const FLOORS = [GALLERY, TANK, ROOF_B, ROOF_C, ROOF_D] as const;
/** The road goes from the edge of the third roof to the last roof. */
export const ROAD = ROOF_C.to; export const keyAt = (x: number) => Math.floor((x - ROAD) / PACE);
/** When key `k` has come up out of the water: the first one on the stab, and then one after the other, faster than they run. */
export const RISEN = (k: number) => timeOf(32) + k * 0.05;
/** When key `k` goes down into the calm water again, behind them. The wave breaks the first ones long before that. */
export const SINKS = (k: number) => timeOf(33 + k) + 0.46 + 0.3 * Math.max(0, 19 - k);
/** The hits on the keys: a foot of the inner self (0), a foot of Rin (1), a note of the piano (2), or a thing that the wave throws down (3). */
export interface Hit { at: number; k: number; by: 0 | 1 | 2 | 3 }
export const HITS: readonly Hit[] = [
  ...Array.from({ length: KEYS }, (_, k): Hit[] => [{ at: timeOf(32 + k), k, by: 0 }, { at: timeOf(33 + k), k, by: 1 }]).flat(),
  // a high note is farther to the right, as on a piano, and always before them or under them
  ...chords('piano', timeOf(32) - 0.01, timeOf(58)).flatMap((c) => { const k0 = keyAt(placeOf(0, stepAt(c.at)) + REACH); return c.notes.map((q): Hit => ({ at: c.at, k: k0 + Math.round((q.midi - 44) / 3.4), by: 2 })); }),
  ...LANDINGS.map((l): Hit => ({ at: l.at, k: keyAt(l.x), by: 3 })),
].filter((h) => h.k >= 0 && h.k < KEYS).sort((a, b) => a.at - b.at);
const ON: readonly (readonly Hit[])[] = Array.from({ length: KEYS }, (_, k) => HITS.filter((h) => h.k === k));
/** The last hit on key `k`. */
export const lastHit = (k: number, t: number, by?: Hit['by']) => ON[k]!.findLast((h) => h.at <= t + 1e-4 && (by === undefined || h.by === by));
/** How many dots key `k` is down now. */
function downOf(k: number, t: number) { let d = 0; for (const h of ON[k]!) { const s = t - h.at; if (s < 0) break; const deep = h.by === 2 ? 2 : 3, stay = h.by === 2 ? 0.14 : 0.1; d = Math.max(d, deep * (s < 0.04 ? s / 0.04 : s < stay ? 1 : clamp01(1 - (s - stay) / 0.14))); } return d; }
/** The row of the feet on key `k`. The road lies on the water, so it goes up and down slowly. Both ends of it are still. */
export const swell = (k: number, t: number) => 140 + 3.4 * sine(k * 0.62 - t * 1.9) * Math.min(1, k / 5, (KEYS - 1 - k) / 5) - 2 * Math.max(0, 1 - k / 3);
export const keyRow = (k: number, t: number) => Math.round(swell(k, t) + downOf(k, t));
/** The row of the feet at the place x. */
export function groundAt(x: number, t: number): number { const y = floorAt(x, t); if (y === null) throw new Error(`no floor at ${x}`); return y; }
/** The same, and null where there is only water. */
export function floorAt(x: number, t: number): number | null { const k = keyAt(x); if (k >= 0 && k < KEYS) return keyRow(k, t); return FLOORS.find((q) => x >= q.from && x < q.to)?.y ?? null; }
