// The shape of the wave that follows the two in the run of "Sleep" (_sleep-run-wave.ts): a breaking wave with a hollow inside. It has the perspective of the
// city behind it (_sleep-run-fold.ts). It comes from far out, where it is a low hill, and it passes over the left side of the page, close to us. The part that
// is farther away than the way of the two is behind the houses, and the rest is in front of them.
// It does not follow the music: it moves as water does (the director).
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, clamp01, dither, held, ramp, soft, type Hand } from './_sleep-kit';
import { BREAKS, FALLEN, camOf, crestOf, toeOf } from './_sleep-run-way';
import { foamAt, sine } from './_sleep-water';
import { hypot } from '@pve/engine/util';

/** The row of the horizon, the row of the water where the two are, and the distance to them. There the size is 1. */
export const HORIZON = 108, BASE = 172; const FOCUS = 190, MID = W / 2;

// ---- the wave from the side ------------------------------------------------------------------------------------------------------------------
type Side = readonly (readonly [x: number, y: number])[];
/** From the foot up the wall, to the edge of the lip (TIP), back over the lip to the crest, and down the back. The crest is at the height 1. */
const HILL: Side = [[0.12, 0], [-0.06, 0.1], [-0.2, 0.32], [-0.32, 0.6], [-0.42, 0.84], [-0.48, 0.97], [-0.5, 0.985], [-0.52, 0.995], [-0.56, 1], [-0.85, 0.93], [-1.7, 0.5]],
  CURL: Side = [[0.1, 0], [-0.14, 0.09], [-0.29, 0.32], [-0.29, 0.62], [-0.1, 0.84], [0.23, 0.7], [0.29, 0.79], [0.18, 0.94], [-0.03, 1], [-0.45, 0.96], [-1.7, 0.6]],
  // it has fallen over: the edge of the lip is in the water, and nobody sees the hollow
  SLAM: Side = [[0.1, 0], [-0.1, 0.06], [-0.2, 0.2], [-0.16, 0.36], [0.08, 0.4], [0.5, 0], [0.57, 0.12], [0.42, 0.46], [0.08, 0.72], [-0.45, 0.8], [-1.7, 0.5]],
  // after that it is a low heap of white water
  HEAP: Side = [[0.1, 0], [0.08, 0], [0.06, 0], [0.06, 0], [0.08, 0], [0.12, 0], [0.12, 0.05], [0.04, 0.26], [-0.12, 0.55], [-0.5, 0.8], [-1.7, 0.5]];
const TIP = 5, PARTS = 6, STEPS = (HILL.length - 1) * PARTS;
const smooth = (side: Side, axis: 0 | 1) => Float32Array.from({ length: STEPS + 1 }, (_, n) => {
  const i = Math.min(side.length - 2, Math.floor(n / PARTS)), u = n / PARTS - i, at = (k: number) => side[Math.max(0, Math.min(side.length - 1, k))]![axis], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
});
const HILL_X = smooth(HILL, 0), HILL_Y = smooth(HILL, 1), CURL_X = smooth(CURL, 0), CURL_Y = smooth(CURL, 1), SLAM_X = smooth(SLAM, 0), SLAM_Y = smooth(SLAM, 1), HEAP_X = smooth(HEAP, 0), HEAP_Y = smooth(HEAP, 1);
/** How far it is along the curl to each step, as a part of the height. */
const ALONG = (() => { const out = new Float32Array(STEPS + 2); for (let n = 1; n <= STEPS; n++) out[n] = out[n - 1]! + hypot(CURL_X[n]! - CURL_X[n - 1]!, CURL_Y[n]! - CURL_Y[n - 1]!); out[STEPS + 1] = out[STEPS]!; return out; })();

// ---- the wave in the world -------------------------------------------------------------------------------------------------------------------
/** `big` is how far the lip hangs over, `torn` how much of it is white water after the fall, `heap` how far it has sunk into a heap then, and `foam` how much foam it makes at its foot. */
export interface Wave { t: number; toe: number; high: number; big: number; torn: number; heap: number; foam: number }
export function waveAt(t: number): Wave { const high = BASE - crestOf(t), big = clamp01((high - 26) / 84), torn = soft(ramp(t, FALLEN - 0.08, FALLEN + 0.22)); return { t, toe: toeOf(t), high, big, torn, heap: soft(ramp(t, FALLEN + 0.02, FALLEN + 0.5)), foam: Math.max(big, 0.95 * torn * soft(ramp(high, 3, 40))) }; }
export const seen = (w: Wave) => w.high > 3;
/** How far the lip has fallen at the distance z. It falls near us first, and then farther and farther out. */
const fallen = (t: number, z: number) => ramp(t - 0.0009 * Math.max(0, z - FOCUS), BREAKS, FALLEN) ** 1.9;
/** A place of the wave on the page. `n` is the step from the side, and `m` is the size there: a larger one is nearer to us. */
const spot = { x: 0, y: 0 };
export function waveSpot(w: Wave, n: number, m: number): Readonly<typeof spot> {
  const z = FOCUS / m, far = Math.max(0, z - FOCUS), high = w.high * (1 - soft(ramp(z, 230, 690))) * (1 + 0.035 * sine(z * 0.021 + w.t * 1.3));
  const curl = w.big * (1 - 0.85 * ramp(z, 240, 520)) * (0.9 + 0.1 * sine(z * 0.043 - w.t * 2.1) + 0.06 * sine(z * 0.117 + w.t * 3.3) + 0.07 * sine(w.t * 1.7 + 0.8 * sine(w.t * 0.9))), i = Math.floor(n), u = n - i, j = Math.min(STEPS, i + 1);
  const hx = HILL_X[i]! + (HILL_X[j]! - HILL_X[i]!) * u, hy = HILL_Y[i]! + (HILL_Y[j]! - HILL_Y[i]!) * u, cx = CURL_X[i]! + (CURL_X[j]! - CURL_X[i]!) * u, cy = CURL_Y[i]! + (CURL_Y[j]! - CURL_Y[i]!) * u;
  const down = fallen(w.t, z), x0 = hx + (cx - hx) * curl, y0 = hy + (cy - hy) * curl, x1 = x0 + (SLAM_X[i]! + (SLAM_X[j]! - SLAM_X[i]!) * u - x0) * down, y1 = y0 + (SLAM_Y[i]! + (SLAM_Y[j]! - SLAM_Y[i]!) * u - y0) * down;
  const x = x1 + (HEAP_X[i]! + (HEAP_X[j]! - HEAP_X[i]!) * u - x1) * w.heap, y = y1 + (HEAP_Y[i]! + (HEAP_Y[j]! - HEAP_Y[i]!) * u - y1) * w.heap;
  spot.x = MID + (w.toe - MID - (far * far) / 1900 + high * x) * m; spot.y = HORIZON + (BASE - HORIZON - high * y) * m; return spot;
}
export const TIP_STEP = TIP * PARTS;

// ---- the drawing -----------------------------------------------------------------------------------------------------------------------------
const step = new Float32Array(W * H), size = new Float32Array(W * H), rowA = new Float32Array((STEPS + 1) * 2), rowB = new Float32Array((STEPS + 1) * 2);
/** The dots that the wave has painted in this picture, with their colour: a dot of the page with another colour belongs to something else. */
const painted = new Uint32Array(W * H);
export const dry = () => { painted.fill(0); };
export const isWave = (d: Uint32Array, i: number) => painted[i] !== 0 && painted[i] === d[i];
const before = new Uint32Array(W * H);
/** What `draw` paints is a part of the wave: its foam and its drops. It gives the first row that it paints on, and the row after the last one. */
export function asWave(p: Hand, draw: () => readonly [from: number, to: number]) { const d = p.dots; before.set(d); const [from, to] = draw(), end = Math.min(H, to) * W; for (let i = Math.max(0, from) * W; i < end; i++) { const c = d[i]!; if (c !== before[i]) painted[i] = c; } }
/** What `draw` paints does not cover the wave: the wave has gone over it. */
export function underWave(p: Hand, draw: () => void) { const d = p.dots; before.set(d); draw(); for (let i = 0; i < d.length; i++) if (painted[i] && painted[i] === before[i]) d[i] = before[i]!; }
let top = H, low = -1, left = W, right = -1;
/** One triangle. Each corner has its place, its step, and its size. */
function face(ax: number, ay: number, an: number, am: number, bx: number, by: number, bn: number, bm: number, cx: number, cy: number, cn: number, cm: number) {
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (x0 > x1 || y0 > y1) return;
  if (y0 < top) top = y0; if (y1 > low) low = y1; if (x0 < left) left = x0; if (x1 > right) right = x1; const all = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!all) return;
  const cxa = cx - ax, cya = cy - ay, bxa = bx - ax, bya = by - ay;
  for (let y = y0; y <= y1; y++) { const Y = y + 0.5 - ay, vy = Y * cxa, qy = bxa * Y; let inside = false; for (let x = x0; x <= x1; x++) {
    // (`v` and `q` only rise or only fall along a row, so after the triangle there is no more of it)
    const X = x + 0.5 - ax, v = (X * cya - vy) / all, q = (qy - bya * X) / all; if (v < 0 || q < 0) { if (inside) break; continue; } inside = true; if (v + q > 1) continue;
    const i = y * W + x, m = am + (bm - am) * v + (cm - am) * q; if (m <= size[i]!) continue; size[i] = m; step[i] = an + (bn - an) * v + (cn - an) * q;
  } }
}
const INKS = ['#0b1748', '#10235e', '#163679', '#1d4f98', '#2870b8', '#3c98d4', '#68c0e8', '#a4e2f6', '#dcf8ff'].map(abgr), HAZE = abgr('#54509c'), WHITE = abgr('#ffffff'), EDGE = abgr('#cfeefc');
/** How light the water is at each point of the side: it is dark in the hollow, and the light comes through the thin lip. */
const LIGHT = [2.6, 2.1, 1.1, 1.5, 3.9, 5.9, 5.2, 4.1, 3.3, 2.6, 2];
/** The part of the wave with a size from `from` to `to`. */
export function drawBarrel(p: Hand, w: Wave, from: number, to: number) {
  // (the part before this one has left its sizes in its own box)
  for (let y = top; y <= low; y++) size.fill(0, y * W + left, y * W + right + 1); top = H; low = -1; left = W; right = -1; const cuts = Math.ceil(Math.log(to / from) * 22), put = (row: Float32Array, m: number) => { for (let n = 0; n <= STEPS; n++) { const q = waveSpot(w, n, m); row[n * 2] = q.x; row[n * 2 + 1] = q.y; } };
  let a = rowA, b = rowB, am = from; put(a, am);
  for (let c = 1; c <= cuts; c++) {
    const bm = from * (to / from) ** (c / cuts); put(b, bm);
    for (let n = 0; n < STEPS; n++) { const i = n * 2; face(a[i]!, a[i + 1]!, n, am, a[i + 2]!, a[i + 3]!, n + 1, am, b[i]!, b[i + 1]!, n, bm); face(b[i]!, b[i + 1]!, n, bm, a[i + 2]!, a[i + 3]!, n + 1, am, b[i + 2]!, b[i + 3]!, n + 1, bm); }
    [a, b] = [b, a]; am = bm;
  }
  const d = p.dots, T = held(w.t, 15), flow = w.t * 150, cam = camOf(w.t) * 0.12;
  for (let y = top; y <= low; y++) for (let x = left; x <= right; x++) {
    const i = y * W + x, m = size[i]!; if (!m) continue; const n = step[i]!, k = Math.floor(n), way = ALONG[k]! + (ALONG[k + 1]! - ALONG[k]!) * (n - k), long = way * w.high, z = FOCUS / m + cam, u = n / PARTS, c = Math.min(LIGHT.length - 2, Math.floor(u)), near = clamp01((m - 0.3) / 0.5);
    // the edge of the lip and the crest are white
    if (w.heap < 0.6 && Math.abs(u - TIP - 0.1) < 0.2 + 0.16 * sine(z * 0.19 + T * 3) + 0.12 * sine(z * 0.47 - T * 5)) { painted[i] = d[i] = m < 0.6 ? EDGE : WHITE; continue; }
    if (u > 6.4 && y > 0 && !size[i - W] && !isWave(d, i - W)) { painted[i] = d[i] = EDGE; continue; }
    // foam: long torn lines that the water pulls up the wall, more of it at the foot and on the lip
    const lip = u > TIP, thin = lip ? 0.56 + 0.16 * (u - TIP) : u < 1.2 ? 0.4 + 0.36 * u : 0.86 - 0.08 * Math.max(0, u - 3), open = lip ? 0.2 + 0.16 * sine(z * 0.16 + 0.8 * sine(long * 0.03 - T)) : u < 1.2 ? 0 : 0.1, foam = m > 0.42 ? foamAt(z * 2.6, long * 1.2, w.t, flow * 1.2, thin * (1 - 0.55 * w.torn), open * (1 - w.torn)) : 0;
    if (foam) { painted[i] = d[i] = lip || u < 1.6 ? foam : m > 0.7 ? EDGE : INKS[6]!; continue; }
    // the front of the heap is torn: one sees through its holes
    if (w.heap >= 0.6 && u < 7.2) continue;
    // the water itself, with lines along its way up
    const line = sine(z * 0.23 + 1.6 * sine(long * 0.022 - T * 2.4) + 0.7 * sine(z * 0.061)) + 0.6 * sine(z * 0.071 - long * 0.05 + T * 5);
    const l = Math.max(0, Math.min(7.99, LIGHT[c]! + (LIGHT[c + 1]! - LIGHT[c]!) * (u - c) + 0.62 * near * line + 1.6 * w.torn)), f = Math.floor(l), ink = INKS[f + (dither(x, y, l - f) ? 1 : 0)]!; painted[i] = d[i] = m < 0.9 ? blend(ink, HAZE, Math.round(15 * clamp01((0.9 - m) / 0.6))) : ink;
  }
}
