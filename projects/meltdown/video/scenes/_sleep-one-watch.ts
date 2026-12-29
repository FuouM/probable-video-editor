// "Sleep", 4:50.2 to 4:52.5: what the keyboard is in the end (the director: explain the watch in the merge, and do something with the piano). An octave has 12 keys, and
// a watch has 12 hours. The two are one, so the keyboard is hers now too: it breaks into the 12 keys of an octave, and they stand round her as the hours.
//   290.18  the kick of the merge: the keyboard shines
//   290.36  the chord: it breaks into its keys
//   290.73, 290.91, 291.09   each chord sets four hours. After that a chord lights its own notes, each at its hour: C is at 12
//   291.27  the hands come and turn fast, and the case goes round. They stand on the time that her watch has in the next part
//   292.00  the snare: the dial closes, and on the kick of 292.36 it is the watch on her wrist
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { chords } from './_midi';
import { H, W, clamp01, hash, mix, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { round } from './_sleep-noise-things';
import { slung } from './_sleep-keys';
import { clockOf } from './_sleep-world-clock';

const SHINES = 290.18182, LOOSE = 290.36364, SETS = [290.72727, 290.90909, 291.09091] as const, TURNS = 291.27273, CASE = 291.63636, CLOSES = 292;
/** From here on the watch is on her wrist. */
const WORN = 292.36364;
/** The middle of the dial, behind her, and how far out the hours are. */
const MID: P2 = [160, 110], FAR = 29, FLY = 0.32;
const DARK = '#141a44', GOLD = '#e8b058', BROWN = '#5c3830', CREAM = '#fff8ec', BLACKS = new Set([1, 3, 6, 8, 10]);
/** The notes of the piano, each at the hour of its key. */
const NOTES = chords('piano', TURNS - 0.01, WORN).flatMap((c) => c.notes.map((n) => ({ at: c.at, len: n.len, hour: n.midi % 12 })));
/** How much the key at this hour shines, 0 to 1. */
const shines = (hour: number, t: number) => NOTES.reduce((v, n) => (n.hour === hour && t >= n.at - 0.004 ? Math.max(v, 1 - ramp(t, n.at + n.len, n.at + n.len + 0.16)) : v), 1 - ramp(t, setAt(hour) + 0.08, setAt(hour) + 0.3) - (t < setAt(hour) ? 1 : 0));
/** The first chord sets 12, 3, 6 and 9, and the next two set the hours after them. */
const setAt = (hour: number) => SETS[hour % 3]!;

/** A flat bar with its middle at (x, y). It lies along `deg` (0 is up). */
function bar(p: Hand, x: number, y: number, deg: number, long: number, wide: number, c: string) {
  const a = (deg / 180) * Math.PI, s = Math.sin(a), k = Math.cos(a), r = Math.ceil(long / 2 + wide), X = Math.round(x), Y = Math.round(y);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i * s - j * k) <= long / 2 && Math.abs(i * k + j * s) <= wide / 2) p.dot(X + i, Y + j, c);
}
function key(p: Hand, x: number, y: number, deg: number, hour: number, n: number, glow: number) {
  const black = BLACKS.has(hour), long = (hour % 3 ? 7 : 9) * n, wide = 3 * n; if (long < 2) { p.rect(x, y, 1, 1, GOLD); return; }
  bar(p, x, y, deg, long + 2, wide + 2, DARK); bar(p, x, y, deg, long, wide, mix(black ? '#5464bc' : CREAM, black ? '#a4f0ff' : '#7ce4ff', glow));
}
/** Where a key is on the keyboard, which leans on the pole with its middle at (x, y). */
const onBoard = (hour: number, [x, y]: P2): P2 => [x - (hour - 5.5) * 0.85, y + (hour - 5.5) * 1.6];

/** The keyboard where it leans, until it breaks. */
export function shining(p: Hand, t: number, at: P2) {
  if (t >= LOOSE) return; const w = t < SHINES ? 0 : t < SHINES + 0.06 ? 1 : 0.25 + 0.75 * ramp(t, LOOSE - 0.1, LOOSE); slung(p, ...at, (c) => (w ? mix(c, '#ffffff', w) : c), -1);
}
/** The dial and its keys, behind her. `wrist` is the place it closes on. */
export function dial(p: Hand, t: number, board: P2, wrist: P2) {
  if (t < LOOSE || t >= WORN) return; const shut = ramp(t, CLOSES, WORN) ** 1.7, x = lerp(MID[0], wrist[0], shut), y = lerp(MID[1], wrist[1], shut), n = 1 - 0.93 * shut, beat = Math.max(0, ...SETS.map((at) => (t >= at ? Math.exp((at - t) * 12) : 0))), r = (FAR + 2 * beat) * n;
  // the case goes round once, and the face is behind it
  const done = soft(ramp(t, TURNS, CASE)), edge = (FAR + 8) * n, face = abgr('#fff0d0'), rim = abgr(GOLD), low = abgr(BROWN); if (done > 0) for (let j = -Math.ceil(edge) - 1; j <= edge + 1; j++) for (let i = -Math.ceil(edge) - 1; i <= edge + 1; i++) {
    const q = hypot(i, j), X = Math.round(x) + i, Y = Math.round(y) + j; if (q > edge + 1 || X < 0 || X >= W || Y < 0 || Y >= H || (((Math.atan2(i, -j) / Math.PI / 2) % 1) + 1) % 1 > done) continue; const at = Y * W + X; p.dots[at] = q > edge ? low : q > edge - 2.4 ? rim : q > edge - 3.4 ? low : blend(p.dots[at]!, face, 18);
  }
  for (let h = 0; h < 12; h++) {
    const at = setAt(h), out = round(h * 30, r), b = onBoard(h, board), up = soft(ramp(t, LOOSE, LOOSE + 0.14)), from: P2 = [b[0] + up * (hash(h, 701) - 0.5) * 18, b[1] - up * (7 + 12 * hash(h, 702)) + up * Math.sin(t * 9 + h) * 1.2], u = ramp(t, at - FLY, at), go = u * u * (2.2 - 1.2 * u);
    key(p, lerp(from[0], x + out[0], go), lerp(from[1], y + out[1], go) - 22 * Math.sin(Math.PI * clamp01(go)), lerp(-29 + up * 40 * (hash(h, 703) - 0.5), h * 30 + (h > 6 ? -360 : 0), go), h, n, u < 1 ? 0.35 * (1 - u) : shines(h, t));
  }
  // the hands: they turn fast, get slower, and stand on the time of the watch
  if (t < TURNS) return; const m = clockOf(CLOSES) - 60 * 5 * (1 - ramp(t, TURNS, CLOSES)) ** 2.4, grows = soft(ramp(t, TURNS, TURNS + 0.12)); for (const [deg, long, w] of [[m / 2, 17, 3], [m * 6, 24, 2]] as const) { const [a, b] = round(deg, (long * grows * n) / 2); if (long * n < 3) continue; bar(p, x + a, y + b, deg, long * grows * n + 2, w * n + 2, DARK); bar(p, x + a, y + b, deg, long * grows * n, Math.max(1, w * n), '#6c64b8'); }
}
/** The watch on her wrist, with its middle at (x, y): small while her arm hangs down, and with its strap when she holds it up. A light runs over it when it gets there. */
export function worn(p: Hand, t: number, [X, Y]: P2, held: number) {
  if (t < WORN) return; const x = Math.round(X), y = Math.round(Y);
  if (held < 0.9) { p.rect(x - 1, y - 1, 3, 3, GOLD); p.dot(x, y, '#fff8e0'); } else { p.rect(x - 2, y - 2, 5, 5, BROWN); p.rect(x - 1, y - 2, 3, 5, GOLD); p.rect(x - 2, y - 1, 5, 3, GOLD); p.rect(x - 1, y - 1, 3, 3, '#fff8e0'); p.dot(x, y, BROWN); }
  const s = t - WORN; if (s < 0.32) { const n = Math.round(9 * (1 - s / 0.32)); for (let i = 1; i <= n; i++) p.cross(x, y, i, i > 4 ? '#ffe8a8' : '#ffffff'); for (let i = 0; i < 8; i++) { const [a, b] = round(i * 45 + 22, 5 + 44 * s); p.rect(x + a, y + b, s < 0.16 ? 2 : 1, s < 0.16 ? 2 : 1, i % 2 ? '#fff4c8' : GOLD); } }
}
