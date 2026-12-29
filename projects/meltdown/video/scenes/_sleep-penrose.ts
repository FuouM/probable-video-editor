// The place of chorus 2 in "Sleep" (_sleep-fall.ts): a spiral of impossible triangles, after a sketch of the director. Each thick beam is RHO times as large as the one before it and turned by 120 degrees, so the way goes inward for ever.
// Far down, the beams are a city: houses stand on all of them, each with its own up (the director: more complex, like a city).
// The beam with the number k has a face to walk on (its inner strip) and a face below it (its outer strip). At each corner the inner strip of a
// beam goes over into the outer strip of the next beam, as one flat face. That is why the triangle is impossible.
// This file has the way of the two and of the view. The drawing is in _sleep-penrose-draw.ts. All of it is computed for each dot, in the units of the beam that is the floor now: its inner edge is 1 from the middle of the spiral.
import { lerp } from '@pve/engine/util';
import { BEAT, clamp01, soft, ramp, type P2 } from './_sleep-kit';

/** How wide the two strips are. The place is WIDE times as wide as it is tall. With the square root of 3 the steep beams are at exactly 45 degrees, so each step of an
 *  edge is one dot. At another slope the steps are uneven, and they crawl along the edge when the view moves (the director). */
export const STEP = 0.36, FRONT = 0.5, MID = 1 + STEP, OUT = MID + FRONT, WIDE = Math.sqrt(3), RHO = 0.72;
export const COS = Math.cos(Math.PI / 6), THIRD = (Math.PI * 2) / 3;

// ---- the way of the two, and of the view ------------------------------------------------------------------------------------------------------
// Both of them run on one way without an end. At a corner the inner strip of a beam goes over into the outer strip of the next beam, and they go straight
// on over it (the director drew this). On each beam they hop from its outer strip, with the windows, to its inner one, and so on inward for ever. The inner
// self is half a beam ahead, so each of them is always on another face (the director). A place on the way is a number: 2.5 is the middle of the third beam. The view
// does not turn (the director: that was dizzying). It gets nearer as fast as the two run inward, so they go round the middle at the same distance.
/** The first beat of the chorus. A time in beats counts from 1, as the bars do: 1, 5, 9 are bars. */
const ONE = 141.09091;
export const beatOf = (t: number) => (t - ONE) / BEAT + 1, timeOf = (beat: number) => ONE + (beat - 1) * BEAT;
/** Beats on one beam: a corner is on each bar line (the director: they run faster, and down the spiral faster). */
export const LONG = 4;
/** The three parts (the director). First we go along with Rin, near her. At `OUTWARD` we go back and see the whole spiral. At `DIVE`, the crash of the second
 *  half, the two jump into the middle, and we fall down into the spiral with them, faster and faster. */
const OUTWARD = 6, WHOLE = 11.5; export const DIVE = 33;
/** Where Rin is on the way at the beat `b`. Near her the beam is long, so it takes her two bars. After that a corner is on each bar line. */
export function wayOf(b: number): number { if (b >= 9) return 1 + (b - 9) / LONG; const u = (b - 1) / 8, m0 = 0.8, m1 = 2, d = 0.92; return 0.08 + m0 * u + (3 * d - 2 * m0 - m1) * u * u + (m0 + m1 - 2 * d) * u * u * u; }
/** Where the view is on the way. It is with Rin until the leap. Then it falls about nine times as fast as she ran (the director: much faster). */
const FALLS = 2.3, COMES = 1.15, eased = (b: number, from: number, to: number) => { const u = clamp01((b - from) / (to - from)); return (to - from) * (u ** 3 - u ** 4 / 2) + Math.max(0, b - to); };
export const camOf = (b: number) => wayOf(b) + (FALLS - 1 / LONG) * eased(b, DIVE, DIVE + 3.5);
/** The photo of the festival falls too, so we come to it more slowly than to the beams: there is time to see it. The spiral keeps its full speed to the end (the director). */
export const nearTo = (b: number, there: number) => RHO ** (chase(there) - chase(b)), chase = (b: number) => camOf(b) - (FALLS - COMES) * eased(b, 54, 60);
/** How many times nearer the view is than when it shows the whole spiral. */
const zoomAt = (b: number) => 2.3 ** (1 - soft(ramp(b, OUTWARD, WHOLE)));
/** The lines of their feet on the inner and on the outer strip, in units from the middle, dots of one unit when they are at the middle of a beam, and
 *  where the middle is on the page. */
const INNER = 1 + STEP * 0.55, OUTER = MID + FRONT * 0.45, UNIT = 33, MIDDLE: P2 = [160, 92];
/** The ends of the way on a beam: its two corners. */
const endL = (r: number) => -(INNER / r + 0.5 * OUTER) / COS, endR = (r: number) => (OUTER * r + 0.5 * INNER) / COS;
/** Dots of the page that they run on one beam. */
export const SPAN = (WIDE * UNIT * (endR(RHO) - endL(RHO)) * Math.log(1 / RHO) * Math.sqrt(RHO)) / (1 - RHO);
export interface View {
  /** The beam that is the floor, and how far the turn to the next one is (0 to 1). */
  side: number; turn: number; rho: number; unit: number;
  /** How many beams further in the view is, from `side`, and how many times nearer it is than for the whole spiral. */
  deep: number; zoom: number;
  /** The middle of the spiral on the page. */
  mid: P2;
  /** Where the one who runs is on the way, how far all of it has turned (in beams), and where her feet are on the page. */
  q: number; turned: number; feet: P2;
}
/** In the middle of a beam they hop from its outer strip to its inner one (the director: a small jump, no gliding). They land on the third beat of the bar.
 *  0 to 1 in the hop, and 0 when both feet run. */
const HOP = [0.34, 0.5] as const;
export const hopOf = (q: number) => { const u = ramp(q - Math.floor(q), HOP[0], HOP[1]); return u >= 1 ? 0 : u; };
/** A place on the way with sharp corners, in the units of the beam `side`. */
function sharp(q: number, r: number, side: number): P2 {
  const i = Math.floor(q), f = q - i, x = lerp(endL(r), endR(r), r > 0.9995 ? f : (1 - r ** f) / (1 - r)), y = lerp(OUTER, INNER, ramp(f, HOP[0], HOP[1])), n = i - side, a = -n * THIRD, k = r ** n, c = Math.cos(a) * k, s = Math.sin(a) * k; return [x * c - y * s, x * s + y * c];
}
/** The way itself: at each corner it goes round in an arc on the flat face, from BEND before the corner to BEND after it. The arc is shorter than the two
 *  straight pieces, so the pieces before and after it are a bit longer: she never gets slower at a corner (the director: it was slow and clunky). */
const BEND = 0.05, ARC = 0.034;
function local(q: number, r: number, side: number): P2 {
  const c = Math.round(q), d = q - c, m = Math.abs(d); if (m >= ARC) return sharp(c + Math.sign(d) * (BEND + ((m - ARC) * (0.5 - BEND)) / (0.5 - ARC)), r, side);
  const a = sharp(c - BEND, r, side), o = sharp(c, r, side), b = sharp(c + BEND, r, side), u = d / ARC / 2 + 0.5, w = 1 - u; return [a[0] * w * w + 2 * o[0] * u * w + b[0] * u * u, a[1] * w * w + 2 * o[1] * u * w + b[1] * u * u];
}
/** Where Rin is on the page while we go along with her: as in the room before (_sleep-white-room.ts). */
const NEAR: P2 = [128, 136];
/** How far a body has turned, in beams. She is upright on a beam, and at a corner she turns to the next one in one stride, on the beat. */
const turnedAt = (q: number) => { const c = Math.round(q); return c - 1 + soft(clamp01((q - c) / 0.18 + 0.5)); };
/** What somebody at the place `q` sees as upright, with her feet at `feet`. She is drawn in this view, and then put on her beam. */
export function viewOf(q: number, zoom: number, feet: P2): View {
  const rho = RHO;
  const turned = turnedAt(q), side = Math.floor(turned), turn = turned - side, unit = UNIT * zoom * rho ** (side + 0.5 - q), v: View = { side, turn, rho, unit, zoom, deep: turn, mid: [0, 0], q, turned, feet }, [x, y] = onPage(v, local(q, rho, side)); v.mid = [feet[0] - x, feet[1] - y]; return v;
}
function onPage(v: View, [x, y]: P2): P2 { const a = v.turn * THIRD, c = Math.cos(a) * v.unit, s = Math.sin(a) * v.unit; return [v.mid[0] + WIDE * (x * c - y * s), v.mid[1] + x * s + y * c]; }
/** Where a place on the way is on the page. */
export const floorAt = (v: View, q: number): P2 => onPage(v, local(q, v.rho, v.side));
/** The angle of a body on the page. The place is wider than it is tall, so its walls are a bit steeper. */
export const angleOf = (turned: number) => { const a = -turned * THIRD, d = Math.atan2(Math.sin(a), WIDE * Math.cos(a)) - a; return a + d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; };
/** The view of the page at `t`. After three beams the spiral is the same again, so `side` goes on by three. */
export function viewAt(t: number): View {
  const b = beatOf(t), q = wayOf(b), c = camOf(b), zoom = zoomAt(b), side = 3 * Math.floor(c / 3), v: View = { side, turn: 0, rho: RHO, unit: UNIT * zoom * RHO ** (side + 0.5 - c), zoom, deep: c - side, mid: [0, 0], q, turned: turnedAt(q), feet: [0, 0] };
  const [x, y] = floorAt(v, q), out = soft(ramp(b, OUTWARD, WHOLE)), at = (near: number, all: number) => lerp(near, all, out); v.mid = b > WHOLE ? MIDDLE : [at(NEAR[0] - x, MIDDLE[0]), at(NEAR[1] - y, MIDDLE[1])]; return v;
}
/** The middle of the spiral on the page: the photos come out of it. */
export const eyeAt = (_t: number): P2 => MIDDLE;
/** How large a thing is that hangs in the spiral at the depth `at` (a number of the way): 1 when the view is there. All that is in this space gets
 *  larger by this one rule: the beams, the photos, and at last the festival. */
export const sizeAt = (b: number, at: number) => RHO ** (at - camOf(b));
