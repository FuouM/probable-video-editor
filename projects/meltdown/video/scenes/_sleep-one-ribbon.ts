// "Sleep", 4:45.8 to 4:54.6: the cloth and the light of the goodbye and the merge. Points go in, and no figure is drawn here.
// The cloth is a line with a width that turns. Where the width lies along the line, the cloth is seen from its edge and is thin.
// All of it is a function of the time alone.
import { shine } from '@pve/engine/dotlight';
import { hash, lerp, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** The times of the part. Each one that is a hit is on a drum. */
export const BEATS = { crash: 285.81818, look: 286.18182, back: 286.90909, wave: 287.27273, grab: 288.72727, yank: 289.45455, one: 290.18182, settle: 290.90909, open: 291.63636, watch: 292.90909 } as const;

const FACE = '#fffdf8', FOLD = '#dcd6f4', BACK = '#b0a8dc', EDGE = '#8c86c4';
interface Cloth { n: number; at: (v: number) => P2; /** The width as a vector, in dots. */ wide: (v: number) => P2; /** Leaves out a part. */ shown?: (v: number) => boolean; /** A winding shows its outer face in front and its inner face, in the shade, behind. */ side?: 'outer' | 'inner' }
/** Draws the cloth from `v` 0 to 1 in `n` steps. Its light comes from how much of its face looks at us. */
function cloth(p: Hand, { n, at, wide, shown, side }: Cloth) {
  let a = at(0); for (let i = 0; i <= n; i++) {
    const v = i / n, b = at((i + 1) / n), [wx, wy] = wide(v), dx = b[0] - a[0], dy = b[1] - a[1], face = (dx * wy - dy * wx) / Math.max(0.001, hypot(dx, dy) * hypot(wx, wy)), m = Math.max(2, Math.ceil(Math.max(Math.abs(wx), Math.abs(wy)) * 2));
    if (!shown || shown(v)) { const c = side ? (side === 'inner' ? BACK : Math.abs(face) < 0.5 ? FOLD : FACE) : face < -0.12 ? BACK : face < 0.5 ? FOLD : FACE; for (let j = 0; j <= m; j++) { const q = j / m - 0.5; p.dot(a[0] + wx * q, a[1] + wy * q, c); } const low = wy >= 0 ? 0.5 : -0.5; p.dot(a[0] + wx * low, a[1] + wy * low + 1, EDGE); }
    a = b;
  }
}

/** The ribbon between two points, from slack (`tension` 0) to tight (1). Its ends are exactly at `a` and `b`. It gives back where the part `v` of it is. */
export function taut(p: Hand, t: number, a: P2, b: P2, tension: number): (v: number) => P2 {
  const long = hypot(b[0] - a[0], b[1] - a[1]), loose = 1 - tension, sag = loose * (4 + long * 0.13), wave = loose * 1.5;
  const at = (v: number): P2 => [lerp(a[0], b[0], v), lerp(a[1], b[1], v) + sag * 4 * v * (1 - v) + wave * Math.sin(v * 8 - t * 3.2) * Math.sin(Math.PI * v)];
  cloth(p, { n: Math.ceil((long + sag * 2) * 2.5) + 1, at, wide: (v) => { const r = loose * 0.9 * Math.sin(v * 9 - t * 2.4); return [3 * Math.sin(r), 3 * Math.cos(r)]; } });
  return at;
}

const TURNS = 3;
/** The ribbon that winds round a middle point, with the feet at (x, y). `u` 0 to 1: it winds up from the feet to the knot and gets nearer.
 *  `u` 1 to 2: its lower end runs up to the knot, and nothing of it is left. `front` draws the half that is nearer to us, so draw false, the figures, and then true. */
export function whirl(p: Hand, t: number, x: number, y: number, u: number, front: boolean) {
  const grown = soft(Math.min(1, u * 1.5)), off = u > 1 ? soft(u - 1) : 0; if (grown <= 0 || off >= 1) return;
  const near = soft(ramp(u, 0.25, 1)), r0 = lerp(44, 11, near), spin = u * 7, from = off, to = Math.max(from, grown), part = (v: number) => lerp(from, to, v), turn = (q: number) => q * Math.PI * 2 * TURNS + spin;
  // the radius goes to nothing at the knot, so that the cloth ends there
  const at = (v: number): P2 => { const q = part(v), a = turn(q), r = r0 * (1 - q ** 5) * (1 + 0.06 * Math.sin(q * 11 - t * 3)); return [x + Math.cos(a) * r, y - 5 - q * 35 + Math.sin(a) * r * 0.24]; };
  cloth(p, { n: Math.ceil(TURNS * 6.3 * r0 * 2.5), at, wide: (v) => { const q = part(v), w = 4.4 * Math.min(1, (1 - v) * 14 + 0.35), r = 0.35 * Math.sin(q * 14 - t * 2.6); return [w * Math.sin(r), w * Math.cos(r)]; }, shown: (v) => Math.sin(turn(part(v))) >= 0 === front, side: front ? 'outer' : 'inner' });
}

/** One end: its length in dots, the way it starts and the way the wind takes it (radians, up is negative), how soon the wind has it, and its own rhythm. */
interface End { long: number; start: number; wind: number; bend: number; wave: number; pace: number; phase: number }
const ENDS: readonly [End, End] = [
  { long: 320, start: -2.6, wind: 0.06, bend: 0.27, wave: 0.46, pace: 1.25, phase: 0.4 },
  { long: 215, start: -0.15, wind: -0.3, bend: 0.2, wave: 0.56, pace: 1.45, phase: 2.6 },
];
const PIECES = 110;
/** The line of one end. Each piece has a direction, and the pieces are put one after the other, so the cloth keeps its length. A wave starts at the knot and
 *  runs to the end: what is farther out does the same thing later, and does more of it. */
function line(e: End, t: number, knot: P2, u: number): P2[] {
  const out: P2[] = [knot]; let [x, y] = knot; const step = (e.long * u) / PIECES, gust = (T: number) => 0.5 * Math.sin(T * 0.83 + e.phase) + 0.3 * Math.sin(T * 1.37 + 1);
  for (let i = 1; i <= PIECES; i++) {
    const s = (i / PIECES) * u, late = t - s * 1.7, w = soft(Math.min(1, s / e.bend)), free = Math.min(1, s * 3.5);
    const a = lerp(e.start, e.wind, w) + free * e.wave * (1 + s * 0.5) * Math.sin(late * e.pace * 2 - s * 6 + e.phase) + free * 0.28 * gust(late);
    x += Math.cos(a) * step; y += Math.sin(a) * step; out.push([x, y]);
  }
  return out;
}
/** The two very long ends of her bow in the wind, from the knot. `u` 0 to 1 is how far they have grown. The first goes up and over her
 *  with the wind, and the second goes to the light. They may cover the words in the sky (the director). */
export function streamers(p: Hand, t: number, knot: P2, u: number) {
  if (u <= 0) return; ENDS.forEach((e, n) => {
    const pts = line(e, t, knot, u), at = (v: number): P2 => { const q = Math.max(0, Math.min(PIECES, v * PIECES)), i = Math.min(PIECES - 1, Math.floor(q)), a = pts[i]!, b = pts[i + 1]!; return [lerp(a[0], b[0], q - i), lerp(a[1], b[1], q - i)]; };
    cloth(p, { n: Math.ceil(e.long * u * 3) + 1, at, wide: (v) => { const s = v * u, w = 2.4 + 3.4 * Math.min(1, s * 5) * Math.min(1, u * 2), r = 0.25 + 0.75 * Math.sin(s * 8 - t * 1.5 + n * 2); return [w * Math.sin(r), w * Math.cos(r)]; } });
  });
}

const MOTES = Array.from({ length: 34 }, (_, i) => ({ a: hash(i, 51) * 6.283, r: 12 + 46 * hash(i, 52), up: 14 + 34 * hash(i, 53), at: BEATS.yank + 0.25 + 1.1 * hash(i, 54) }));
/** The warm light of the merge round (x, y), from the pull to 291.4. It comes in soft steps and has no flash. Draw it before the figure. */
export function mergeLight(p: Hand, t: number, x: number, y: number) {
  const k = soft(ramp(t, BEATS.yank, BEATS.one)) * (1 - soft(ramp(t, BEATS.one + 0.1, 291.3))); if (k > 0) { shine(p, x, y, 104, '#f0a870', 0.42 * k, 0.8); shine(p, x, y, 56, '#ffe0a0', 0.55 * k); }
  // sparks that go up. Each is there for 0.9 s
  for (const m of MOTES) { const s = (t - m.at) / 0.9; if (s <= 0 || s >= 1) continue; const a = m.a + s * 1.4, r = m.r * (0.5 + 0.5 * s), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.6 - m.up * s; p.dot(X, Y, s < 0.6 ? '#fff4c8' : '#f4c890'); if (s > 0.15 && s < 0.5) p.dot(X + 1, Y, '#ffe0a0'); }
}
