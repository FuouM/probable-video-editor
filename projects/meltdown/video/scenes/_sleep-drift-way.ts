// The way of "drift" (_sleep-drift.ts): where Rin, the Other Self and the camera are at a time, where the boardwalk is,
// and where each bell has its lamp. All of it comes from the notes and the drums.
import { chords, struck } from './_midi';
import { fillNear, goThrough } from './_sleep-fill';
import { W, clamp01, ramp, soft, type P2 } from './_sleep-kit';

export const FROM = 162.90909, CRASH = 164.36364, BREAK = fillNear(163);
/** The four units of four bars. */
export const UNIT = [CRASH, 170.18182, 176, 181.81818] as const;
/** A value that goes softly from key to key. */
export function keyed(t: number, keys: readonly P2[]): number {
  let i = 0; while (i + 1 < keys.length && keys[i + 1]![0] <= t) i++;
  const a = keys[i]!, b = keys[i + 1]; return b ? a[1] + (b[1] - a[1]) * soft(ramp(t, a[0], b[0])) : a[1];
}

// ---- her steps: a foot lands on each kick and each snare -----------------------------------------------------------------
const STRIDE = 14, HOME = 100, GO = [0, 4, 8, 11, STRIDE], AIR = [0, 1, 3, 2, 0];
const STEPS: readonly number[] = [...struck('kick', CRASH + 0.05, 185.5), ...struck('snare', CRASH + 0.05, 185.5)].sort((a, b) => a - b).filter((t, i, a) => !i || t - a[i - 1]! > 0.09);
/** Dots that her front foot is before her when it lands. At the last step she comes up over that foot, so she never goes back. */
const FOOT_AHEAD = 5, CLOSE = 0.09;
/** Where her feet are on the boardwalk, which of the 8 drawings of the walk it is, and how high the light step is. `there` is true when she
 *  has come to rest at the door. */
export function rinAt(t: number): { x: number; cel: number; air: number; still: number; there: boolean } {
  let n = 0; while (n < STEPS.length && STEPS[n]! <= t) n++;
  const last = n ? STEPS[n - 1]! : CRASH, next = STEPS[n];
  if (next === undefined) { const part = Math.min(3, Math.floor((t - last) / CLOSE)); return { x: HOME + n * STRIDE - [FOOT_AHEAD, 3, 1, 0][part]!, cel: (n * 4 + Math.min(2, part)) % 8, air: 0, still: 0, there: part === 3 }; }
  const part = Math.ceil(ramp(t, next - Math.min(0.3, next - last), next) * 4), go = n === STEPS.length - 1 ? (GO[part]! * (STRIDE - FOOT_AHEAD)) / STRIDE : GO[part]!;
  return { x: HOME + n * STRIDE + Math.round(go), cel: (n * 4 + part) % 8, air: AIR[part]!, still: part ? 0 : t - last, there: false };
}
const RIN_END = HOME + STEPS.length * STRIDE;
/** Where the boardwalk ends for us: a telescope stands there. */
export const END = RIN_END + 68;

// ---- the camera ------------------------------------------------------------------------------------------------------------
/** Where she lies in the last picture of the part before. */
const LIE = 150;
const FPS = 60, N = Math.ceil(26 * FPS), T0 = 163, STILL = CRASH - 0.06;
const steady: readonly number[] = Array.from({ length: N }, (_, i) => { let s = 0; for (let k = -24; k <= 24; k++) s += rinAt(T0 + i / FPS + k / 30).x; return s / 49; });
/** Her place without the steps: what the camera and the Other Self go with. */
export function pace(t: number): number { const u = clamp01((Math.max(t, STILL) - T0) / ((N - 1) / FPS)) * (N - 1), i = Math.min(N - 2, Math.floor(u)); return steady[i]! + (steady[i + 1]! - steady[i]!) * (u - i); }
/** The left edge of the picture on the boardwalk. The view stands still in the hold of the break, and at the door. */
export function camX(t: number): number {
  const x = pace(t) - keyed(Math.max(t, STILL), [[164.3, 98], [169, 84], [175, 84], [179, 104], [182, 96]]);
  return x + (END - W / 2 - x) * soft(ramp(t, 181.4, 184.6)) - (pace(STILL) - 98 + LIE - HOME) * (1 - goThrough(t, BREAK));
}
const LOW = 138, CLIMB = 69, FOOT = 480;
export const RISE = { from: FOOT, to: RIN_END - 86 } as const;
const slope = (x: number) => LOW - CLIMB * soft(ramp(x, RISE.from, RISE.to));
/** The top of the boardwalk under a foot at `x`. Where it goes up it has low broad steps. */
export const deck = (x: number): number => LOW - 3 * Math.round((LOW - slope(x)) / 3);
/** The upper edge of the picture. */
export const camY = (t: number): number => Math.round(slope(pace(t) + 24) - LOW - 30 * soft(ramp(t, 180.2, 184.4)) - 2 * (1 - goThrough(t, BREAK)));
/** Where a thing is that was at `sx` of the picture at the time `at`, and that is so far away that it moves only `z` as fast. */
export const passing = (t: number, at: number, sx: number, z: number): number => sx - (camX(t) - camX(at)) * z;
export const HORIZON = 80;
/** The height of the water at the boardwalk. We see it cut there: its surface lies behind this line, and what is under water is below it. */
export const WATER = 158;

// ---- the Other Self ----------------------------------------------------------------------------------------------------------
/** When she has turned the telescope to the moon, and when we see what she sees: a kick, and the last chord. */
export const LOOKS = 183.09091, GOES = 184.72727;
export function otherAt(t: number): number {
  const x = pace(t) + keyed(t, [[STILL, HOME + 20 - pace(STILL)], [165.7, 56], [169.4, 128], [180.4, 132]]), wait = END - 29;
  return x + (wait - x) * soft(ramp(t, 180.6, 182.6)) + 5 * soft(ramp(t, LOOKS + 0.4, LOOKS + 0.85));
}

// ---- the bells -----------------------------------------------------------------------------------------------------------------
export interface Lamp { at: number; x: number; /** Dots of its string. */ long: number; key: number }
/** Each bell has one lamp on the wire over the boardwalk. A high note hangs high. */
export const LAMPS_ON: readonly Lamp[] = chords('bell', CRASH, 185).map((c, i) => ({ at: c.at, x: Math.round(122 + i * 17.3), long: Math.round(6 + 13 * clamp01((92 - c.notes[0]!.midi) / 24)), key: c.notes[0]!.midi }));
/** How a long chord of `who` swells at `t`, 0 to 1. */
export function swell(list: readonly number[], t: number): number { let at = -1; for (const a of list) if (a <= t) at = a; const s = t - at; return at < 0 ? 0 : 0.35 + 0.65 * soft(ramp(s, 0, 0.5)) * (1 - 0.75 * soft(ramp(s, 0.9, 4))); }
export const PAD: readonly number[] = chords('pad', CRASH - 0.1, 188).map((c) => c.at), AIRS: readonly number[] = chords('air', CRASH - 0.1, 188).map((c) => c.at);
export const SNARES: readonly number[] = struck('snare', CRASH, 187), HATS: readonly number[] = struck('hat', CRASH, 187);
/** How many of the times are over. */
export const count = (list: readonly number[], t: number): number => { let n = 0; for (const a of list) { if (a > t) break; n++; } return n; };
