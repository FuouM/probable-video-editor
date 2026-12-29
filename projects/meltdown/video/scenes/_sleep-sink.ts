// "Sleep", 1:08.4 to 1:26.5: chorus 1, the fall into her own world (the director). It is slow, as in water.
//   69.09  through the wet letter into deep water: bubbles and foam, and a city that hangs from the ceiling on threads
//   74.00  "mitai": the view turns down in three dimensions (the director), from the sides of the houses to the way between them. The light comes up
//          from below, and it is the end of the way
//   76.00  a tunnel of apartment blocks. The last houses that hang go past her in it, and the fall has one speed all the way (the director: no jump in it). She falls to the light, and in front of her she falls, and in
//          front of her she falls. The light is a heart, and it beats with the kick
//   80.73  through the light: the marble race and the jump (_sleep-race.ts)
//   86.55  the water (_sleep-baptism.ts)
// All kana of the chorus are in bubbles.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot, modWhole } from '@pve/engine/util';
import { chords, since, struck } from './_midi';
import { pixelRin, type PixelPose } from './_pixel-rin';
import { aerial, disc } from './_sleep-city';
import { H, Hand, W, clamp01, dither, glow, hash, haze, held, lit, ramp, ring, soft, type Inks, type Kit, type P2 } from './_sleep-kit';
import { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { LANE, lane } from './_sleep-lane';
import { race, warmRace } from './_sleep-race';
import { Below, type Down } from './_sleep-sink-gpu';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';

const FROM = 68.36364, CRASH = 69.09091, OPEN = 74.90909, SLIDE = 80.72727, TO = 86.54545;
const STABS = chords('stab', CRASH - 0.1, TO + 0.1).map((c) => c.at), KNOCKS = [...struck('kick', FROM - 0.05, CRASH - 0.05), ...struck('snare', FROM, CRASH - 0.05)].sort((a, b) => a - b);

// ---- the city that hangs ----------------------------------------------------------------------------------------------------------
/** Three sheets of hanging blocks, far to near. Each repeats from top to bottom, and is as wide as the tunnel is round. The page shows the first
 *  half of it, and the turn shows the rest. 0 is water. */
interface Sheet { dots: Uint32Array; /** How many rows each dot is below the start of the threads of its block. */ below: Uint16Array; high: number; speed: number; /** How much faster than the wall of the tunnel it goes, when we look down. */ near: number }
let sheets: readonly Sheet[] = [], tube: Uint32Array | null = null;
const TW = 640, TH = 280;
type Put = (x: number, y: number, w: number, h: number, c: number) => void;
const LAMPS = ['#ffe0a0', '#ffc878', '#a8e4f4', '#f4f0c8', '#f0a890'].map(abgr);
/** One block that hangs: its flat foot is at the top, its roof with the tank and the aerial points down. */
export function block(put: Put, x: number, y: number, w: number, floors: number, ink: readonly [string, string, string], lamps: number, seed: number) {
  const [wall, edge, dark] = ink.map(abgr) as [number, number, number], fh = 11, h = floors * fh + 6;
  for (const a of [4, w - 5]) for (let i = 0; i < 74; i++) if ((i + seed) % 6 < 5) put(x + a, y - i, 1, 1, edge); put(x + 2, y - 2, 5, 3, dark); put(x + w - 7, y - 2, 5, 3, dark);
  put(x, y, w, h, wall); put(x, y, 2, h, edge); put(x + w - 2, y, 2, h, dark); put(x - 2, y + h - 3, w + 4, 4, edge); put(x - 2, y + h, w + 4, 1, dark); put(x, y, w, 2, edge);
  put(x + 5, y + h + 1, 9, 8, dark); put(x + 6, y + h + 1, 7, 7, wall); aerial((a, b, c, d) => put(a, b, c, d, edge), x + w - 9, y + h + 13, -12);
  const cols = Math.floor((w - 6) / 11); for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const X = x + 4 + c * 11, Y = y + 4 + f * fh, s = seed * 91 + f * 17 + c, on = hash(s, 1) < lamps, lamp = LAMPS[Math.floor(hash(s, 2) * 5)]!; put(X, Y, 8, 7, on ? lamp : dark); if (on) { put(X, Y, 8, 2, blend(lamp, wall, 10)); const k = Math.floor(hash(s, 3) * 5); if (k === 0) { put(X + 2, Y, 2, 3, dark); put(X + 2, Y + 3, 1, 1, dark); } else if (k === 1) put(X, Y, 2, 7, blend(lamp, dark, 14)); else if (k === 2) { put(X + 4, Y, 3, 2, dark); put(X + 5, Y + 2, 2, 2, dark); } } put(X + 4, Y, 1, 7, wall);
    if (hash(s, 4) < 0.6) { put(X - 1, Y - 2, 10, 1, edge); for (let q = 0; q < 5; q++) put(X - 1 + q * 2, Y - 1, 1, 2, edge); }
  }
}
function pages() {
  if (tube) return;
  const sheet = (high: number, speed: number, near: number, list: readonly (readonly [x: number, y: number, w: number, floors: number])[], ink: readonly [string, string, string], lamps: number): Sheet => {
    const dots = new Uint32Array(TW * high), below = new Uint16Array(TW * high); let start = 0;
    const put: Put = (x, y, w, h, c) => { for (let j = Math.round(y); j < y + h; j++) for (let i = Math.round(x); i < x + w; i++) { const n = (((j % high) + high) % high) * TW + (((i % TW) + TW) % TW); dots[n] = c; below[n] = j - start; } };
    list.forEach(([x, y, w, n], i) => { start = y - 80; block(put, x, y, w, n, ink, lamps, i + high); }); return { dots, below, high, speed, near };
  };
  const far = [[18, 60, 40, 7], [74, 190, 34, 8], [122, 30, 40, 6], [176, 130, 34, 9], [224, 20, 40, 7], [274, 200, 36, 8], [20, 280, 36, 6], [130, 260, 40, 7], [222, 300, 40, 5]] as const;
  sheets = [
    sheet(420, 0.35, 1.1, [...far, ...far.map(([x, y, w, n]) => [x + 320, y + 170, w, n] as const)], ['#3468b8', '#4c84cc', '#2850a0'], 0.35),
    sheet(560, 0.7, 1.3, [[-12, 70, 62, 9], [238, 10, 58, 8], [52, 260, 52, 7], [270, 270, 62, 10], [-20, 380, 58, 8], [212, 440, 46, 6], [360, 70, 62, 9], [470, 10, 58, 8], [530, 260, 52, 7], [400, 270, 62, 10], [480, 380, 58, 8], [360, 440, 46, 6]], ['#244890', '#5c94dc', '#183470'], 0.55),
    sheet(760, 1.35, 1.6, [[-46, 90, 74, 12], [286, 330, 76, 13], [-40, 520, 62, 9], [400, 90, 74, 12], [500, 330, 76, 13], [410, 520, 62, 9]], ['#142a64', '#3c68b4', '#0c1c4c'], 0.7),
  ];
  // the tunnel: four rings of blocks that stand on its wall. Their roofs point to the light
  tube = new Uint32Array(TW * TH).fill(abgr('#0e1c50')); const t = tube, put: Put = (x, y, w, h, c) => { for (let j = Math.round(y); j < y + h; j++) for (let i = Math.round(x); i < x + w; i++) t[(((j % TH) + TH) % TH) * TW + (((i % TW) + TW) % TW)] = c; };
  for (let r = 0; r < 4; r++) { put(0, r * 70, TW, 3, abgr('#3c68b4')); put(0, r * 70 + 3, TW, 2, abgr('#0a1440')); for (let x = r * 23, i = 0; x < TW + r * 23 - 30; i++) { const w = [48, 59, 48, 70, 59][(i + r) % 5]!, room = Math.min(w, TW + r * 23 - x), n = 3 + Math.floor(hash(i, r, 4) * 3), up = n * 11 + 6, tone = [['#28509c', '#6ca4e8', '#183470'], ['#1e3c84', '#5488d0', '#142a60'], ['#345ca4', '#7cb0ec', '#1e3c7c']][(i + r * 2) % 3]!; if (room > 26) hung(put, x, r * 70 - up, room - 6, n, tone as [string, string, string], i * 7 + r); x += w + 4; } }
}
/** A block of the tunnel: it stands on the ring with its foot out and its roof to the light. */
function hung(put: Put, x: number, y: number, w: number, floors: number, ink: readonly [string, string, string], seed: number) {
  const turnedPut: Put = (a, b, c, d, v) => put(a, 2 * y + floors * 11 + 6 - b - d, c, d, v); block((a, b, c, d, v) => { if (b >= y - 1) turnedPut(a, b, c, d, v); }, x, y, w, floors, ink, 0.72, seed);
}

// ---- the water ------------------------------------------------------------------------------------------------------------------------
export const SEA = ['#c4ecfc', '#94d4f8', '#64b0ec', '#4490dc', '#3074c4', '#245cac', '#1c4894', '#16387c'].map(abgr);
/** How far she has fallen, in dots. It goes on all the time, and each stab is a longer breath of it. */
const fallAt = (t: number) => 34 * Math.max(0, t - CRASH) + STABS.reduce((n, at) => n + (at > CRASH ? 46 * soft(ramp(t, at - 0.1, at + 0.9)) : 0), 0) + 60 * (1 - Math.exp(-Math.max(0, t - CRASH) * 2));
function water(p: Hand, t: number, dark = 0) {
  const d = fallAt(t); for (let y = 0; y < H; y++) { const l = clamp01((y * 0.55 + d * 0.62) / 300) * 6.4 + dark, n = Math.floor(l), f = l - n; for (let x = 0; x < W; x++) p.dots[y * W + x] = SEA[Math.min(7, n + (dither(x, y, f) ? 1 : 0))]!; }
}
function hanging(p: Hand, t: number, only = 3, from = 0) {
  const d = fallAt(t); sheets.slice(from, only).forEach(({ dots, high, speed }) => { const o = Math.floor(d * speed + 40); for (let y = 0; y < H; y++) { const r = ((y + o) % high) * TW; for (let x = 0; x < W; x++) { const v = dots[r + x]!; if (v) p.dots[y * W + x] = v; } } });
}
/** The light from above, in slow beams. It gets weaker, the deeper she is. */
function beams(p: Hand, t: number, on = 1) { const k = 0.42 * on * Math.exp(-(t - CRASH) / 5); haze(p, 0, 0, W, H, '#d8f6ff', (x, y) => { const u = x + y * 0.45, v = Math.sin(u * 0.045 + t * 0.3) + 0.6 * Math.sin(u * 0.11 - t * 0.5); return v > 0.4 ? k * (v - 0.2) * (1 - y / 230) : 0; }); }
/** A bubble with its light rim. `r` is its radius. */
export function bubbleAt(p: Hand, x: number, y: number, r: number) {
  if (r < 1.5) { p.dot(x, y, '#d8f6ff'); return; } if (x < -r || x > W + r || y < -r || y > H + r) return; const R = Math.ceil(r) + 1, white = abgr('#f8feff'), rim = abgr('#c4ecff'), low = abgr('#8cc8f4');
  p.each(Math.round(x) - R, Math.round(y) - R, R * 2 + 1, R * 2 + 1, (v, i, j) => { const a = i - Math.round(x), b = j - Math.round(y), d = hypot(a, b); if (d > r + 0.3) return v; if (d > r - 0.8) return a + b < 0 ? white : rim; if (d > r - 2.2 && r > 5) return a + b > r * 0.5 ? low : blend(v, rim, 8); return blend(v, rim, 4); });
  if (r > 3) { p.rect(x - r * 0.5, y - r * 0.55, r > 7 ? 3 : 2, 1, '#ffffff'); p.dot(x - r * 0.6, y - r * 0.3, '#ffffff'); }
}
/** Bubbles and foam of the way in, and later only a few. They go up faster than the city. */
function fizz(p: Hand, t: number, n: number, from = CRASH, to: (x: number, y: number) => readonly [x: number, y: number, size: number] = (x, y) => [x, y, 1]) { for (let i = 0; i < n; i++) { const s = t - from, r = 1 + hash(i, 31) ** 3 * 8, v = 46 + hash(i, 32) * 60, y = H + 14 - ((hash(i, 33) * 210 + s * v + 60) % 210), x = hash(i, 34) * W + Math.sin(s * 2 + i) * 5; if (i < n * 0.35 || s < 2.6 - hash(i, 35)) { const [a, b, k] = to(x, y); if (k > 0.05) bubbleAt(p, a, b, Math.min(22, r * k)); } } }

// ---- her words -------------------------------------------------------------------------------------------------------------------------
/** Where the bubble of kana `i` of `n` is. */
function berth(line: number, i: number, n: number): P2 {
  const gap = Math.min(27, 292 / n), x = 160 + (i - (n - 1) / 2) * gap, bow = Math.sin((x / W) * Math.PI);
  if (line === 12) return [x, 34 - 10 * bow]; if (line === 13) return [x, 146 + 5 * bow]; if (line === 15) return [x, 30 - 8 * bow]; if (line === 16) return [x, 154 + 4 * bow];
  // line 14 goes round the light, and reads from the left in both halves
  const low = i >= 8, u = ((low ? i - 8 : i) + 0.5) / 8, a = Math.PI * (1 - u); return [160 + Math.cos(a) * 134 * (0.9 + 0.1 * Math.sin(a)), 90 + (low ? 1 : -1) * (22 + Math.sin(a) * 45)];
}
const ENGLISH: Readonly<Record<number, P2>> = { 12: [160, 40], 13: [160, 166], 14: [160, 169], 15: [160, 38], 16: [160, 168] };
export function words(k: Kit, p: Hand, t: number) {
  for (const line of [12, 13, 14, 15, 16]) {
    const l = k.lines[line]!, all = k.kana(line), end = l.end + 0.06; if (t < l.start - 0.1 || t > end + 0.5) continue;
    all.forEach((c, i) => {
      const s = t - c.at, [x, y0] = berth(line, i, all.length), y = y0 + Math.round(Math.sin(held(t, 8) * 1.9 + i * 0.9) * 1.3), off = t - end - (i / all.length) * 0.22; if (s < -0.017) return;
      if (off > 0) { if (off < 0.16) for (let q = 0; q < 7; q++) { const a = q * 0.9 + i; p.rect(x + Math.cos(a) * (9 + off * 40), y + Math.sin(a) * (9 + off * 40), 2, 2, '#e8faff'); } return; }
      const r = s < 0.06 ? 7 : s < 0.13 ? 12.5 : 10.6; bubbleAt(p, x, y, r); k.put(p, c.ch, x, y, s < 0.13 ? '#fff0a8' : '#ffffff', 1, '#143478');
    });
    const [x, y] = ENGLISH[line]!; if (t < end + 0.1) english(p, l, t, x, y, { color: '#f0fbff', edge: '#123070', align: 'middle' });
  }
}

// ---- Rin -------------------------------------------------------------------------------------------------------------------------------
let scratch: Hand | null = null; const WET = lit('#5ca4ec', 0.16);
/** Rin turned round her middle, which is at (x, y), and `size` times as large. */
/** With `half` she is on the half dots, so that she turns without a jitter. */
export function falling(p: Hand, t: number, x: number, y: number, pose: PixelPose, angle: number, size: number, inks: Inks = WET, half?: HalfDots) {
  scratch ??= new Hand(); scratch.dots.fill(0); scratch.t = t; scratch.spr(pixelRin(pose), inks, 160, 110); const d = scratch.dots, c = Math.cos(angle) / size, s = Math.sin(angle) / size, r = Math.ceil(34 * size);
  if (half) {
    half.flush(p.dots); const x2 = Math.round(x * 2) / 2, y2 = Math.round(y * 2) / 2, x0 = Math.max(0, (x2 - r) * 2), x1 = Math.min(W2, (x2 + r) * 2), y0 = Math.max(0, (y2 - r) * 2), y1 = Math.min(H2, (y2 + r) * 2);
    for (let h = y0; h < y1; h++) for (let g = x0; g < x1; g++) { const i = g / 2 - 0.25 - x2, j = h / 2 - 0.25 - y2, a = Math.round(160 + i * c + j * s), b = Math.round(90 - i * s + j * c); if (a < 128 || a > 192 || b < 48 || b > 112) continue; const v = d[b * W + a]; if (v) half.dots[h * W2 + g] = v; }
    half.coarse(p.dots, x0, y0, x1, y1); return;
  }
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = Math.round(160 + i * c + j * s), b = Math.round(90 - i * s + j * c); if (a < 128 || a > 192 || b < 48 || b > 112) continue; const v = d[b * W + a], X = Math.round(x + i), Y = Math.round(y + j); if (v && X >= 0 && X < W && Y >= 0 && Y < H) p.dots[Y * W + X] = v; }
}
/** How she falls: on her back, with loose arms and legs, and her hair and her bow go up. */
/** (Over 102 degrees an arm is drawn longer, so that it goes past her head. Her arms stay over it, or they change their length: the director.) */
const LOOSE = (t: number): PixelPose => { const s = Math.sin(held(t, 6) * 2.1), q = Math.sin(held(t, 6) * 1.7 + 1); return { legs: [[24 + 10 * s, 40 + 14 * q, 'hang'], [-4 - 8 * s, 34 - 10 * q, 'hang']], arms: [[14, 14, 113 + 8 * q], [14, 14, 115 - 8 * s]], bow: [0, -1], hem: 0, eyes: t < CRASH + 0.7 ? 'wide' : t < 72 ? 'half' : 'shut', mouth: t < CRASH + 0.7 ? 'o' : 'none' }; };

// ---- the half dots behind her ----------------------------------------------------------------------------------------------------------
/** The houses and the tunnel move slowly, so the GPU draws them again in half dots (_sleep-sink-gpu.ts), under all that comes after them on the page. */
const fine = new HalfDots(W, H); let below: Below | null = null, view: Down | null = null;
function behind(p: Hand, v: Down) { fine.clear(p.dots); view = v; }

// ---- the tunnel ------------------------------------------------------------------------------------------------------------------------
const CX = 160, CY = 90; let radius: Float32Array | null = null, angleOf: Float32Array | null = null;
/** For each dot of the page `Math.exp(radius)` and `ROUND * radius`, for the tunnel round the middle of the page. */
let farOf: Float64Array | null = null, rowOf: Float64Array | null = null;
const HOT = ['#1c50a8', '#3c84dc', '#7cc8fc', '#d4f4ff'].map(abgr);
/** The tunnel is its wall in dots by the logarithm of the distance from the light, so a dot has the same shape near and far. */
const ROUND = TW / 6.283185, LEVEL = Math.log(ROUND);
/** The turn of the view begins on "mi" and goes on for five and a half beats (the director: it was too fast). It is there on a kick. */
const TURNS = 74, DOWN = 76;
/** How far each sheet of houses and the wall of the tunnel have gone, in dots, in steps of 1/240 s. They start as the houses fall, and in the turn the
 *  speed goes over to that of the tunnel, with a little swell and no jump (the director: it was too fast, and then too slow). `PACE` is the speed of the tunnel,
 *  in dots a second where the wall is `ROUND` dots from the light. */
const PACE = 42, SWELL = 26, STEP = 1 / 240; let gone: readonly Float32Array[] | null = null;
function ways(): readonly Float32Array[] {
  if (gone) return gone; const n = Math.ceil((SLIDE + 0.1 - TURNS) / STEP) + 2, out = [0, 1, 2, 3].map(() => new Float32Array(n)), was = sheets.map((s) => fallAt(TURNS) * s.speed);
  for (let s = 0; s < 3; s++) out[s]![0] = was[s]!;
  for (let i = 1; i < n; i++) {
    const t = TURNS + (i - 0.5) * STEP, fall = (fallAt(t + STEP / 2) - fallAt(t - STEP / 2)) / STEP, k = soft(ramp(t, TURNS, DOWN + 0.6)), pulse = STABS.reduce((v, at) => { const u = ramp(t, at - 0.1, at + 0.9); return v + 12 * 6 * u * (1 - u); }, 0), wall = PACE + pulse + SWELL * Math.sin(Math.PI * ramp(t, TURNS, DOWN + 1)) ** 2;
    sheets.forEach((s, j) => { out[j]![i] = out[j]![i - 1]! + lerp(fall * s.speed, wall * s.near, k) * STEP; }); out[3]![i] = out[3]![i - 1]! + lerp(fall * 0.7, wall, k) * STEP;
  }
  return (gone = out);
}
const wayAt = (t: number, which: number) => { const w = ways()[which]!, i = Math.max(0, (t - TURNS) / STEP), n = Math.min(w.length - 2, Math.floor(i)); return lerp(w[n]!, w[n + 1]!, Math.min(1, i - n)); };
/** The houses that hung when the turn began: a house that was not there yet does not come any more. `lastRow` is the last start of threads of each sheet,
 *  and `tails` is how far each sheet goes until its last house is out of the view. */
const lastRow = (s: Sheet) => H + 6 + Math.floor(fallAt(TURNS) * s.speed + 40); let tails: readonly number[] | null = null;
const tailsOf = () => (tails ??= sheets.map((s) => { const from = Math.floor(fallAt(TURNS) * s.speed + 40), last = lastRow(s); let end = from; for (let R = from; R < last + s.high; R++) for (let x = 0; x < TW; x++) { const n = (R % s.high) * TW + x; if (s.dots[n] && R - s.below[n]! <= last) { end = R; break; } } return end - 68; }));
/** How far the wall has come toward us, and how far it is turned. */
const goAt = (t: number, zoom = 1) => wayAt(t, 3) + Math.log(zoom) * ROUND, spinAt = (t: number) => (t - OPEN) * 9 + 500;
/** The light of the end on a dot that is `q` dots from it. */
export function toLight(c: number, q: number, beat: number, x: number, y: number) { const near = 4.3 - (q - 12 - beat * 5) / 17; if (near < 0) return c; const n = Math.floor(near), a = n + (dither(x, y, near - n) ? 1 : 0); return a <= 0 ? c : blend(c, HOT[Math.min(3, a - 1)]!, [0, 5, 13, 24, 32][Math.min(4, a)]!); }
const beatAt = (t: number) => Math.exp(-since('kick', t) * 7);
/** The tunnel over the whole page. `zoom` goes to the light. */
function tunnel(p: Hand, t: number, zoom: number, x0 = CX, y0 = CY) {
  if (!radius) { radius = new Float32Array(W * H); angleOf = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { radius[y * W + x] = Math.log(hypot(x + 0.5 - CX, y + 0.5 - CY)); angleOf[y * W + x] = (Math.atan2(y + 0.5 - CY, x + 0.5 - CX) / 6.283185 + 0.5) * TW; } farOf = Float64Array.from(radius, Math.exp); rowOf = Float64Array.from(radius, (v) => ROUND * v); }
  const go = goAt(t, zoom), spin = spinAt(t), beat = beatAt(t), moved = x0 !== CX || y0 !== CY;
  // the last houses that hang go past in front of the wall, near ones first
  const closer = Math.log(zoom) * ROUND, hang = [2, 1, 0].filter((s) => wayAt(t, s) + closer < tailsOf()[s]!).map((s) => ({ ...sheets[s]!, last: lastRow(sheets[s]!), o: Math.floor(wayAt(t, s) + closer + 40) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let lr = radius[i]!, u = angleOf![i]!, row = rowOf![i]!, far = farOf![i]!; if (moved) { const dx = x + 0.5 - x0, dy = y + 0.5 - y0; lr = Math.log(hypot(dx, dy) + 0.01); u = (Math.atan2(dy, dx) / 6.283185 + 0.5) * TW; row = ROUND * lr; far = Math.exp(lr); }
    const v = modWhole(row - go, TH), w = (u + spin + TW) % TW; let c = 0;
    if (hang.length) { const Y = CY - ROUND * (lr - LEVEL), X = (Math.floor(u - TW / 4 + CX) + TW) % TW; for (const { dots, below, high, last, o } of hang) { const R = Math.floor(Y + o), n = (((R % high) + high) % high) * TW + X; if (dots[n] && R - below[n]! <= last) { c = dots[n]!; break; } } }
    p.dots[i] = toLight(c || tube![(v | 0) * TW + (w | 0)]!, far / zoom, beat, x, y);
  }
  behind(p, { flat: false, deep: 0, wide: ROUND, ways: [0, 1, 2].map((s) => wayAt(t, s) + closer + 40), last: [0, 1, 2].map((s) => (wayAt(t, s) + closer < tailsOf()[s]! ? lastRow(sheets[s]!) : -1)), go: go % TH, spin: spin % TW, front: 1e6, beat, zoom });
}
/** The view turns down, from the sides of the houses to the way between them. The light is straight below us, so it is where all upright lines meet:
 *  `deep` dots under the middle of the page. That is without an end when we look at the houses, and 0 when we look down. Each dot of the page has its
 *  place on the flat city: at first that is the dot itself, and at the end it is the drawing of the tunnel. So nothing jumps at either end. */
function turning(p: Hand, t: number) {
  const e = ramp(t, TURNS, DOWN), deep = ROUND / Math.tan(1.570796 * Math.max(1e-5, soft(e))), wide = Math.max(ROUND, deep), y0 = CY + deep, go = goAt(t), spin = spinAt(t), beat = beatAt(t), front = lerp(-170, 150, e ** 0.62);
  water(p, t); beams(p, t, 1 - e); below?.under.set(p.dots);
  const o = sheets.map((_, i) => Math.floor(wayAt(t, i) + 40)), last = sheets.map(lastRow);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - CX, dy = y + 0.5 - y0, r = Math.sqrt(dx * dx + dy * dy), a = wide * Math.atan2(dx, -dy), up = wide * Math.log(r / wide), Y = CY - up, X = Math.floor(a + CX); let c = 0;
    for (let s = 2; s >= 0 && !c; s--) { const { dots, below, high } = sheets[s]!, R = Math.floor(Y + o[s]!), n = (((R % high) + high) % high) * TW + (((X % TW) + TW) % TW), v = dots[n]!; if (v && R - below[n]! <= last[s]!) c = v; }
    if (!c) {
      // the wall of the tunnel comes out of the water, first where it is deep
      c = p.dots[y * W + x]!; const k = clamp01((front - up) / 80) * 8, m = Math.floor(k) + (dither(x, y, k % 1) ? 1 : 0);
      if (m > 0) { const v = modWhole(up + ROUND * LEVEL - go, TH), w = modWhole(a + TW / 4 + spin, TW); c = blend(c, tube![(v | 0) * TW + (w | 0)]!, Math.min(32, m * 4)); }
    }
    p.dots[y * W + x] = toLight(c, r, beat, x, y);
  }
  behind(p, { flat: false, deep, wide, ways: [0, 1, 2].map((s) => wayAt(t, s) + 40), last, go: go % TH, spin: spin % TW, front, beat, zoom: 1 });
  // the bubbles go the same way, past us
  fizz(p, t, 60, CRASH, (x, y) => { const r = wide * Math.exp((CY - y + (wayAt(t, 1) - wayAt(TURNS, 1)) * 0.4) / wide), a = (x - CX) / wide; return [CX + r * Math.sin(a), y0 - r * Math.cos(a), (r / wide) * (1 - e * e)]; });
  if (deep < 160) { heart(p, CX, y0, 9, t); ahead(p, t, CX, y0); }
}
/** The light at the end of the tunnel is a heart, in clean steps. It beats with the kick. (A power is slow, and it only says something else than the product right at the edge.) */
export function heart(p: Hand, x: number, y: number, size: number, t: number) {
  const s = since('kick', t), beat = s < 0.08 ? 1.22 : s < 0.16 ? 1.08 : 1; for (const [g, c] of [[1.5, '#a8e4ff'], [1.2, '#d8f6ff'], [0.9, '#ffffff']] as const) { const r = size * g * beat, ink = abgr(c); p.each(Math.floor(x - r * 1.3), Math.floor(y - r * 1.3), Math.ceil(r * 2.6), Math.ceil(r * 2.6), (v, i, j) => { const a = (i + 0.5 - x) / r, b = -(j + 0.5 - y) / r + 0.12, q = a * a + b * b - 0.6, tail = a * a * b * b * b * 1.2, near = q * q * q - tail, f = Math.abs(near) > 1e-6 * (1 + Math.abs(tail)) ? near : q ** 3 - tail; return f < 0 ? ink : v; }); }
}
/** Where she is in the tunnel, and the ones in front of her (`n`): her middle and how far she is turned. */
const inTunnel = (t: number, n: number, size: number) => { const a = 2.78 + (t - OPEN) * 0.13 - n * 0.72, r = 62 * size * lerp(0.55, 1, soft(ramp(t, OPEN, OPEN + 0.8))); return { x: Math.cos(a) * r * 1.25, y: -Math.sin(a) * r * 0.86, turn: -0.5 - n * 0.72 + Math.sin(t * 0.6) * 0.1 }; };
/** She, and she, and she: the ones in front of her, round the light at (x0, y0). They are there before we see the light, so they come up with it in the
 *  turn (the director). */
function ahead(p: Hand, t: number, x0: number, y0: number, zoom = 1) { for (let n = 6; n > 0; n--) { const size = 0.5 ** n * zoom; if (size < 0.07 || size > 5) continue; const at = inTunnel(t, n, size); falling(p, t, x0 + at.x, y0 + at.y, { ...LOOSE(t + n * 0.4), eyes: 'shut' }, at.turn, size, WET, fine); } }
function deep(p: Hand, t: number, x0: number, y0: number) {
  const zoom = Math.exp(3.6 * ramp(t, SLIDE - 0.62, SLIDE) ** 2.4); tunnel(p, t, zoom, x0, y0); heart(p, x0, y0, 9 * zoom, t); ahead(p, t, x0, y0, zoom);
  if (zoom <= 5) { const at = inTunnel(t, 0, zoom); falling(p, t, x0 + at.x, y0 + at.y, { ...LOOSE(t), eyes: 'shut' }, at.turn, zoom, WET, fine); }
}

// ---- all of it --------------------------------------------------------------------------------------------------------------------------
/** Foam over the whole picture: each bubble of it is as large as `k` (0 to 1) says. */
export function foam(p: Hand, k: number, up: number) { if (k <= 0) return; for (let i = 0; i < 150; i++) { const x = (i % 15) * 23 + hash(i, 41) * 14 - 8, y = Math.floor(i / 15) * 20 + hash(i, 42) * 10 - 6, r = (9 + hash(i, 43) * 11) * clamp01(k * 1.5 - hash(i, 44) * 0.5); if (r < 1) continue; const Y = y - up * (0.6 + hash(i, 45)); if (Y < -r || Y > H + r) continue; disc(p, x, Y, r + 1, '#94ccf4'); disc(p, x, Y, r, '#d8f2ff'); disc(p, x - r * 0.15, Y - r * 0.15, r * 0.78, '#f4fcff'); } }
export function sink(k: Kit, p: Hand, t: number) {
  p.t = t; pages();
  if (t < CRASH) { // the ink is water, and the drums knock on it
    lane(k, p, t); KNOCKS.forEach((at, i) => { const s = t - at; if (s < 0) return; for (const q of [1, 0.6]) ring(p, [160, 90, 214, 150, 232][i % 5]!, [92, 60, 116, 130, 48][i % 5]!, (8 + s * 95) * q, q === 1 ? '#c4ecff' : '#8cc8f8', 0.8, s, i); }); foam(p, ramp(t, CRASH - 0.3, CRASH) ** 1.6, 0); return;
  }
  if (t >= SLIDE) {
    race(p, t); const s = t - SLIDE; if (s < 0.5) { const r = 20 + 260 * (s / 0.5) ** 0.8; haze(p, 0, 0, W, H, '#ecfaff', (x, y) => clamp01((hypot(x - CX, y - CY) - r) / 40)); }
    const end = ramp(t, TO - 0.2, TO); if (end > 0) haze(p, 0, 0, W, H, '#f4fdff', () => end ** 2); words(k, p, t); return;
  }
  if (t < DOWN) {
    // the light is far below at first, and only its shine comes up
    const e = soft(ramp(t, TURNS, DOWN)), sees = soft(ramp(t, 72, TURNS + 0.2)), at = inTunnel(t, 0, 1), x = 160 + Math.sin(t * 0.8) * 7, y = 92 + 5 * Math.sin(t * 1.1) - 40 * Math.exp(-(t - CRASH) * 3);
    if (t < TURNS) { water(p, t); beams(p, t); below?.under.set(p.dots); hanging(p, t); behind(p, { flat: true, deep: 0, wide: 1, ways: sheets.map((s) => (fallAt(t) * s.speed + 40) % s.high), last: [1e6, 1e6, 1e6], go: 0, spin: 0, front: 0, beat: 0, zoom: 1 }); fizz(p, t, 60); } else turning(p, t);
    if (sees > 0 && e < 1) glow(p, CX, 214 - 14 * sees, 40 + 50 * sees, '#a8e4ff', 0.75 * sees * (1 - e));
    falling(p, t, lerp(x, CX + at.x, e), lerp(y, CY + at.y, e), LOOSE(t), lerp(0.35 * Math.sin((t - CRASH) * 0.7) - 0.1, at.turn, e), 1, WET, fine);
  } else deep(p, t, CX, CY);
  if (t < CRASH + 0.6) foam(p, 1 - ramp(t, CRASH, CRASH + 0.55), 120 * (t - CRASH)); words(k, p, t);
  if (below && view) { const b = below, v = view; k.fine = fine; k.over = (page) => b.look(page, v); }
}

export const SINK: Part = { from: FROM, to: TO, warm: (k, ctx) => { LANE.warm?.(k, ctx); pages(); warmRace(); below?.dispose(); below = new Below(ctx, sheets, tube!, TW, ROUND); }, dispose: () => { below?.dispose(); below = null; }, shots: [{ at: FROM, name: 'sink', draw: (k, q) => sink(k, k.page, q.t) }] };
