// The clouds of verse 2 in "Sleep" (_sleep-stairs.ts), as in old Japanese pictures (the director): long flat bands with round ends that lie over each
// other, round lobes with a curl in them, a dark line round each layer and a light rim inside it. And the bank of cloud at the top of the page.
// It has the words on it. At 121.45 it gets soft: its lower edge runs down in 13 runs, and these runs are the pleats of the curtain that
// closes on the loud hit of the break (_sleep-tug-cloth.ts). It is the same drawing from the first cloud to the closed curtain.
import { abgr, blend } from '@pve/engine/dotpage';
import { fillNear } from './_sleep-fill';
import { BAR, H, W, clamp01, dither, hash, mix, ramp, slam, soft, type Hand } from './_sleep-kit';
import { CLOSED, PLEATS, TOP, WIDE, pleat, rings, tonesAt } from './_sleep-tug-cloth';
import { step } from './_sleep-white-cloth';
import { hypot } from '@pve/engine/util';

const MELT = 104 + 12 * BAR, HITS = fillNear(126).lights;

// ---- the drawings -----------------------------------------------------------------------------------------------------------------------
/** What a dot of a cloud is. */
const enum C { None, Line, Rim, Body, Shade, Curl }
/** A band from x0 to x1 with round ends, `r` dots to each side of row y. With x0 = x1 it is a round lobe. */
type Band = readonly [x0: number, x1: number, y: number, r: number];
/** A curl: its middle, its radius, and 1 or -1 for the way that it turns. */
type Curl = readonly [x: number, y: number, r: number, way: number, turn?: number];
interface Layer { bands: readonly Band[]; curls?: readonly Curl[] }
interface Cloud { w: number; h: number; art: Uint8Array }
/** Draws the layers of a cloud, the one at the back first. */
function cloud(w: number, h: number, layers: readonly Layer[]): Cloud {
  const art = new Uint8Array(w * h);
  for (const { bands, curls = [] } of layers) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let d = 99, low = 0; for (const [x0, x1, cy, r] of bands) { const q = hypot(Math.max(x0 - x, 0, x - x1), y - cy) - r; if (q < d) { d = q; low = (y - cy) / r; } } if (d > 0) continue;
      art[y * w + x] = d > -1 ? C.Line : d > -2.1 ? C.Rim : low > 0.3 ? C.Shade : C.Body;
    }
    // a curl goes in from the lower side of its lobe, one turn and a half
    for (const [cx, cy, r, way, turn = 1] of curls) for (let i = 0; i <= 150 * turn; i++) { const u = i / 150, a = 1.9 + u * 9.2, q = r * (1 - u * 0.86), x = Math.round(cx + way * Math.cos(a) * q), y = Math.round(cy + Math.sin(a) * q); if (x >= 0 && y >= 0 && x < w && y < h && art[y * w + x]! > C.Rim) art[y * w + x] = C.Curl; }
  }
  return { w, h, art };
}
interface Set { low: Growing; long: Growing; curled: Growing; small: Growing; bank: Cloud; edge: Int16Array }
/** A cloud in GROWS + 1 sizes, from nothing to all of it. Clouds do not slide in (the director): each band starts as a short line and gets long, one layer after the
 *  other, then its lobes swell and the curls turn in. They go away the same way back. */
type Growing = readonly Cloud[];
const GROWS = 36;
const grows = (w: number, h: number, layers: readonly Layer[]): Growing => Array.from({ length: GROWS + 1 }, (_, n) => cloud(w, h, layers.map(({ bands, curls = [] }, i) => {
  const u = n / GROWS, own = (from: number, to: number) => soft(clamp01((u - from) / (to - from))), late = (layers.length - 1 - i) * 0.12, wide = own(late, late + 0.6), high = own(late, late + 0.45), swell = own(0.35 + late, 0.75 + late), turn = own(0.6 + late * 0.8, 0.8 + late * 0.8);
  return { bands: bands.flatMap(([x0, x1, y, r]): Band[] => { if (x0 === x1) return swell > 0 ? [[x0, x1, y + r * (1 - swell), r * swell]] : []; const m = (x0 + x1) / 2; return wide > 0 ? [[m + (x0 - m) * wide, m + (x1 - m) * wide, y, Math.max(1.2, r * high)]] : []; }), curls: turn > 0 ? curls.map(([x, y, r, way]) => [x, y, r, way, turn] as const) : [] };
})));
let drawn: Set | null = null;
export function kumo(): Set {
  if (drawn) return drawn;
  const long = grows(210, 34, [{ bands: [[40, 150, 8, 6]] }, { bands: [[14, 190, 18, 6]] }, { bands: [[60, 128, 27, 5]] }]);
  // the quiet one: no lobe and no curl
  const low = grows(150, 30, [{ bands: [[44, 120, 9, 7]] }, { bands: [[12, 138, 20, 8]] }]);
  const curled = grows(170, 62, [
    { bands: [[22, 120, 40, 8], [96, 96, 26, 14], [116, 116, 33, 10]], curls: [[96, 26, 9, 1]] },
    { bands: [[34, 156, 48, 7], [58, 58, 28, 17], [80, 80, 37, 12], [38, 38, 40, 11]], curls: [[58, 27, 12, 1], [38, 41, 7, -1]] },
    { bands: [[10, 104, 55, 6]] },
  ]);
  const small = grows(116, 44, [{ bands: [[40, 104, 27, 6], [66, 66, 20, 11]], curls: [[66, 20, 7, -1]] }, { bands: [[10, 84, 35, 7], [36, 36, 23, 14], [54, 54, 30, 10]], curls: [[36, 23, 9, 1]] }]);
  const bank = cloud(400, 66, [
    { bands: [[-20, 420, 16, 19], [60, 60, 33, 13], [150, 240, 36, 8], [312, 312, 34, 14], [262, 262, 35, 10]], curls: [[60, 34, 9, 1], [312, 35, 9, -1]] },
    { bands: [[-20, 420, 14, 19], [24, 24, 28, 14], [104, 104, 29, 12], [84, 150, 30, 7], [208, 208, 28, 13], [226, 286, 29, 6], [358, 358, 28, 15], [340, 400, 31, 7]], curls: [[24, 30, 8, -1], [104, 31, 7, 1], [208, 30, 8, 1], [358, 30, 9, -1]] },
  ]);
  // where the bank ends in each column
  const edge = Int16Array.from({ length: bank.w }, (_, x) => { let y = bank.h - 1; while (y > 0 && !bank.art[y * bank.w + x]) y--; return y; });
  return (drawn = { low, long, curled, small, bank, edge });
}

// ---- in the sky --------------------------------------------------------------------------------------------------------------------------
type Inks = readonly [line: string, rim: string, body: string, shade: string, curl: string];
/** The colours at three depths, in the grey evening and in the red one. */
const COLD: readonly Inks[] = [['#6c5a90', '#9c88b0', '#846e9c', '#786294', '#9c88b0'], ['#5c4a84', '#d0bcd4', '#a894bc', '#9480ac', '#6c5890'], ['#54407c', '#f0e4ec', '#cfc0d8', '#b8a6c8', '#7c6498']];
const RED: readonly Inks[] = [['#c06880', '#ffcf9c', '#e8907c', '#dc7c7c', '#ffcf9c'], ['#944c7c', '#ffe8c0', '#f6b494', '#e8948c', '#b4607c'], ['#8c4878', '#fffaf0', '#fbe0d0', '#f4c8bc', '#c07894']];
function put(p: Hand, c: Cloud, x: number, y: number, depth: number, red: number, flip = false) {
  const X = Math.round(x), Y = Math.round(y), ink = COLD[depth]!.map((a, i) => abgr(mix(a, RED[depth]![i]!, red))); for (let j = Math.max(0, -Y); j < Math.min(c.h, H - Y); j++) for (let i = Math.max(0, -X); i < Math.min(c.w, W - X); i++) { const v = c.art[j * c.w + (flip ? c.w - 1 - i : i)]!; if (v) p.dots[(Y + j) * W + X + i] = ink[v - 1]!; }
}
/** How large a cloud is, 0 to 1: it grows from `a` on, and from `b` on it goes away. */
const size = (t: number, a: number, b = 1e9) => Math.min(ramp(t, a, a + 1.7), 1 - ramp(t, b, b + 1.7));
const grown = (p: Hand, c: Growing, u: number, x: number, y: number, depth: number, red: number, flip = false) => { const n = Math.round(GROWS * u); if (n > 0) put(p, c[n]!, x, y, depth, red, flip); };
/** The bands far away: they lie in front of the sun. Most clouds go away before it is there (the director: too crowded), and one low band stays. */
export function farClouds(p: Hand, t: number, red: number) { const c = kumo(), s = t - 116; grown(p, c.long, size(t, 0, 112.9), 176 + s * 1.6, 40, 0, red); grown(p, c.long, size(t, 0, 113.4), -70 + s * 2, 68, 0, red, true); grown(p, c.long, 1, 60 + s * 2.4, 112, 0, red); }
/** The clouds between the sky and the towers. */
export function midClouds(p: Hand, t: number, red: number) { const c = kumo(), s = t - 116; grown(p, c.curled, size(t, 0, 112.6), 206 + s * 3, 40, 1, red); grown(p, c.small, size(t, 0, 113.1), 34 + s * 3.4, 50, 1, red, true); }
/** The clouds between the towers and the loop. When the
 *  crowded place is gone, clouds go down past the loop at its sides, one after the other, so we see that the two still go up (the director: it was static). `climb`
 *  is how far they have climbed, in dots of these clouds. */
const PASSING = [[115.0, 216, 0], [116.2, -66, 1], [117.6, 236, 1], [118.8, -84, 0], [120.1, 210, 0], [121.2, -60, 1]] as const;
export function nearClouds(p: Hand, t: number, red: number, climb: (t: number) => number) {
  const c = kumo(), s = t - 116; grown(p, c.curled, size(t, 109.7, 112.8), -96 + s * 4.2, 64, 2, red, true); grown(p, c.small, size(t, 110.2, 112.4), 246 + s * 4, 92, 2, red);
  for (const [at, x, kind] of PASSING) { if (t < at) break; const y = 52 + climb(t) - climb(at); if (y < H) grown(p, kind ? c.small : c.low, size(t, at), x + (t - at) * (x > 0 ? 3 : -3), y, 2, red, x < 0); }
}

/** Clouds between us and the loop: they go down over its corners (the director: for depth). They are nearer, so they are faster, and each is at the side where
 *  nobody walks at that moment. */
const OVER = [[115.5, -44], [117.9, 176], [120.2, -72]] as const;
export function frontClouds(p: Hand, t: number, red: number, climb: (t: number) => number) {
  const c = kumo(); for (const [at, x] of OVER) { if (t < at) break; const y = 84 + 1.15 * (climb(t) - climb(at)); if (y < H) grown(p, c.curled, Math.min(1, size(t, at - 0.02) * 1.8), x + (t - at) * (x > 0 ? -7 : 7), y, 2, red, x < 0); }
}

// ---- far away ------------------------------------------------------------------------------------------------------------------------------
/** What is behind the crowded place: far roofs, each row one flat colour, in a sea of cloud. It is there from the first moment, and we see it when the place
 *  has gone down (the director: the sunset was a bit empty). It has no windows and no lines, so it is quiet. */
const ROWS = [{ base: 134, tall: 25, wide: 13, seed: 211, cold: '#6c5c90', red: '#dc8484', fog: '#ec9c88' }, { base: 152, tall: 31, wide: 17, seed: 223, cold: '#5c4c84', red: '#bc6480', fog: '#d07c84' }] as const;
let roofs: readonly Uint8Array[] | null = null; const RW = 480;
const roofsOf = () => (roofs ??= ROWS.map(({ tall, wide, seed }) => {
  const top = new Uint8Array(RW), at = (x: number, w: number, h: number) => { for (let i = 0; i < w; i++) { const X = (Math.round(x) + i + RW) % RW; top[X] = Math.max(top[X]!, Math.round(h)); } };
  for (let i = 0; i * wide < RW; i++) {
    const x = i * wide + hash(i, seed) * 5, w = 9 + Math.floor(hash(i, seed, 1) * wide * 0.7), h = 4 + tall * hash(i, seed, 2) ** 1.7, kind = hash(i, seed, 3); at(x, w, h);
    if (kind < 0.3) for (let q = 1; q * 2 < w; q++) at(x + q, w - q * 2, h + q * 2); else if (kind < 0.5) { at(x + (w >> 1), 1, h + 8); at(x + (w >> 1) - 1, 3, h + 3); } else if (kind < 0.65) for (let q = 0; q < 6; q++) at(x + w + q * 2, 2, h - q * 2);
  } return top;
}));
export function faraway(p: Hand, t: number, red: number, climb: number) {
  const s = t - 116; ROWS.forEach((row, i) => {
    // the horizon goes down a little while they climb
    const q = { ...row, base: row.base + Math.round(climb * (0.05 + 0.03 * i)) };
    const top = roofsOf()[i]!, ink = abgr(mix(q.cold, q.red, red)), fog = abgr(mix(q.cold, q.fog, 0.35 + 0.65 * red)), off = Math.round(s * (0.7 + i * 0.6)) + RW * 4;
    // the sea of cloud in front of each row: long round banks, and the feet of the houses go into it
    for (let x = 0; x < W; x++) { const u = x - off * 1.0, sea = q.base + 3 + Math.round(3 * Math.sin(u * 0.031 + i * 2) + 2.2 * Math.abs(Math.sin(u * 0.052 + i)) * -1.6), y0 = q.base - top[(x - off + RW * 40) % RW]!; for (let y = y0; y < H; y++) p.dots[y * W + x] = y >= sea ? fog : y > sea - 9 && dither(x, y, (y - sea + 9) / 10) ? fog : ink; }
  });
}

// ---- the bank, and how it gets a curtain ----------------------------------------------------------------------------------------------------
/** The wall over the rod. */
export const WALL_TOP = '#5a5094';
const PITCH = WIDE.w / PLEATS;
/** How far the runs have come down, in dots: slowly, then with each hit of the break, and the loud hit takes them over the lower edge. */
export function flowAt(t: number): number { const s = Math.max(0, t - MELT); return 4 * s + 3.7 * s * s - (t > 125.9 ? 3.7 * Math.max(0, s - 4.45) ** 2 : 0) + 24 * slam(t, HITS[0]!, 0.13) + 24 * slam(t, HITS[1]!, 0.13) + 90 * slam(t, CLOSED, 0.15); }
/** How far the curtain has come down with its rod, in dots. The words on it come down, too. */
export const landing = (t: number) => Math.round(TOP * slam(t, CLOSED, 0.15));
const ends = new Float32Array(W + 2);
/** The bank of cloud at the top. From 121.45 it runs down, and at `CLOSED` it is the closed curtain. */
export function bank(p: Hand, t: number, red: number): void {
  const c = kumo(), { art, w } = c.bank, drift = 24 - 1.4 * (Math.min(t, MELT) - 116), flow = flowAt(t), folds = soft(ramp(t, MELT + 0.5, 125.2)), whole = soft(ramp(t, 122, 125.7)), high = Math.round(landing(t) - 60 * (1 - soft(ramp(t, 109.2, 109.62)))), k = soft(ramp(t, 124.6, CLOSED)), tones = tonesAt(k - 1);
  const named = COLD[2]!.map((a, i) => mix(a, RED[2]![i]!, red)), ink = named.map(abgr), line = abgr(mix(named[0]!, '#7470ac', k)), rim = tones[5]!, src = (x: number) => Math.max(0, Math.min(w - 1, Math.round(x + drift)));
  // the end of each column: the edge of the cloud, or the run that goes down there. Between two runs the edge is an arch
  for (let x = -1; x <= W; x++) {
    const base = c.edge[src(x)]!, a = (x - WIDE.x) / PITCH, n = Math.floor(a), dx = Math.abs(a - n - 0.5) * PITCH; let end = base;
    if (flow > 0) {
      const own = 1 + (hash(n, 51) - 0.5) * 1.5 * (1 - whole), start = 9 * hash(n, 52), long = Math.max(0, flow - start * (1 - whole)) * own, half = (5 + 3 * hash(n, 53)) * (1 - whole) + (PITCH / 2) * whole, root = c.edge[src(WIDE.x + (n + 0.5) * PITCH)]!;
      if (dx < half) end = Math.max(end, root + long - Math.min(half, long) * (1 - Math.sqrt(Math.max(0, 1 - (dx / half) ** 2)))); else { const r = 1 - (dx - half) / 7; if (r > 0) end = Math.max(end, base + Math.min(9, long * 0.35) * r * r); }
    }
    ends[x + 1] = end + high;
  }
  for (let x = 0; x < W; x++) {
    const end = Math.round(ends[x + 1]!), left = Math.round(ends[x]!), right = Math.round(ends[x + 2]!), s = src(x), base = c.edge[s]!, more = Math.max(0, end - high - base), stop = Math.min(H - 1, end); let from = 0;
    // the row of the page where row `from` of the drawing is. The power is slow, so it is worked out again only for a new row
    const least = base - (more > 0.5 ? 3 : 0), rowOf = () => from + more * (from / base) ** 4;
    let at4 = rowOf();
    for (let y = Math.max(0, high); y <= stop; y++) {
      if (y >= end || y > left || y > right) { p.dots[y * W + x] = line; continue; } if (flow > 1 && (y >= end - 1 || y > left - 1 || y > right - 1)) { p.dots[y * W + x] = rim; continue; }
      // the drawing of the cloud gets longer to its lower edge, as wet paint does, so its lines turn into the lines of the folds
      while (from < least && at4 < y - high) {
        from++;
        at4 = rowOf();
      }
      const v = art[from * w + s]!;
      const flat = v === C.Shade ? 0.6 : v === C.Rim ? 1 : 0.8, at = pleat((x - WIDE.x) / WIDE.w, clamp01((y - TOP) / 182), 0, t), light = flat + (at - flat) * folds; let q = tones[step(light, 6, x, y)]!;
      if (folds < 1 && v) { const own = v === C.Line || v === C.Curl ? ink[v === C.Line ? 0 : 4]! : ink[v - 1]!, keep = 1 - folds; if (keep > 0.97 || (v !== C.Shade && v !== C.Body)) q = blend(q, own, Math.round(keep * 32)); else q = blend(q, own, Math.round(keep * 29)); } p.dots[y * W + x] = q;
    }
  }
  // the loud hit: the rod with its rings comes down with the curtain on it
  if (high > 0) { p.rect(0, 0, W, high, WALL_TOP); p.rect(0, high - 2, W, 3, '#544884'); p.rect(0, high - 2, W, 1, '#e4c890'); if (high === TOP) rings(p, t); }
}
