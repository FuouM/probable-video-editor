// "Sleep", 4:44 to 4:54.6: the scenery of the goodbye and the merge. The sky before dawn, the wide water, and the last roof.
import { shine } from '@pve/engine/dotlight';
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, depthSpace, dither, hash, mix, ramp, soft, type Hand } from './_sleep-kit';
import { sine } from './_sleep-water';

/** The line where the sky meets the water, and the place in the east where the sun comes up. */
const FAR = 108, EAST = 238;
/** The last roof: its top, its two ends, and the water at its wall. */
export const ROOF = { y: 141, from: 92, to: 228, water: 150 } as const;
/** The light of the morning, 0 to 1. The sun itself stays under the line until the end of the part. */
export const warmth = (t: number) => soft(ramp(t, 284, 294));

const blends = (a: readonly string[], b: readonly string[], k: number) => a.map((c, i) => blend(abgr(c), abgr(b[i]!), k));
const SKY = [['#141a4c', '#232c6c', '#40448c', '#7460a4', '#b880a8', '#e8a8a8'], ['#5478c0', '#88a0d8', '#c0b4dc', '#f0c0c0', '#fcd0a0', '#ffe8b0']] as const;
const SEA = [['#a888b8', '#6468a8', '#3c4c94', '#28387c', '#1c2a64'], ['#fcdcb8', '#d8b8cc', '#98a8d4', '#6c8cc4', '#5078b4']] as const;

/** The sky without its clouds only changes with the step `k` of the light, so it is drawn once for each step. */
const still = new Uint32Array(W * FAR); let stillAt = -1;
function sky(p: Hand, k: number) {
  if (stillAt === k) { p.dots.set(still); return; }
  const ink = blends(SKY[0], SKY[1], k), d = p.dots;
  for (let y = 0; y < FAR; y++) for (let x = 0; x < W; x++) {
    // the light is lowest and strongest in the east
    const v = Math.max(0, Math.min(4.99, (y / FAR) ** 1.35 * 4.9 - Math.abs(x - EAST) * 0.0032 + 0.12 * sine(x * 0.021 + y * 0.08))), n = Math.floor(v);
    d[y * W + x] = ink[n + (dither(x, y, v - n) ? 1 : 0)]!;
  }
  const stars = 1 - k / 32; for (let i = 0; i < 70; i++) if (hash(i, 3) < stars) p.dot(hash(i, 1) * W, hash(i, 2) ** 1.4 * 78, i % 5 ? '#8c9ce0' : '#f4f6ff');
  shine(p, EAST, FAR + 6, 120, '#ffc880', 0.3 + 0.5 * (k / 32), 0.75); still.set(d.subarray(0, W * FAR)); stillAt = k;
}
/** Long flat clouds. Those that are low are slower, as they are farther away. The light comes from under them. */
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ x: hash(i, 11) * 440, y: 26 + i * 8.2, w: 58 + hash(i, 12) * 74, h: 13 - i * 1.1, v: 2.6 - i * 0.24 }));
function clouds(p: Hand, t: number, k: number) {
  const body = blend(abgr('#4c4c94'), abgr('#f0c4cc'), k), under = blend(abgr('#c088b0'), abgr('#fff0c4'), k);
  CLOUDS.forEach((c, i) => {
    const x0 = ((c.x + (t - 284) * c.v) % 440) - 90;
    for (let a = 0; a < c.w; a++) {
      const x = Math.round(x0) + a; if (x < 0 || x >= W) continue; const u = a / c.w, high = c.h * Math.sin(Math.PI * u) * (0.62 + 0.26 * sine(a * 0.19 + i * 2) + 0.12 * sine(a * 0.47 + i)), y0 = Math.round(c.y);
      for (let j = 0; j < high; j++) { const at = (y0 - j) * W + x; if (dither(x, y0 - j, Math.min(1, 2.4 - (j / Math.max(1, high)) * 1.5))) p.dots[at] = j < 1.5 ? under : blend(p.dots[at]!, body, j > high - 1.5 ? 14 : 25); }
    }
  });
}
function water(p: Hand, t: number, k: number, dx: number) {
  const ink = blends(SEA[0], SEA[1], k), light = blend(abgr('#d8b0d0'), abgr('#fff4d0'), k), d = p.dots;
  for (let y = FAR; y < H; y++) {
    // `q` is the row of the waves: they are flat and near each other far out, and higher near us
    const n = y - FAR, z = 900 / (n + 7), q = 30 * Math.log(n + 7), v0 = Math.min(3.99, (n / (H - FAR)) ** 0.62 * 4), calm = Math.min(1, n / 12);
    for (let x = 0; x < W; x++) {
      const X = (x - 160) * z * 0.055 - dx * 0.65, s = sine(X * 0.24 + sine(q * 0.7 + t * 0.5) * 2.2 + t * 0.35) + sine(q * 1.7 - t * 1.1 + sine(X * 0.17) * 1.6);
      const v = Math.max(0, Math.min(3.99, v0 - s * 0.32 * calm)), i = Math.floor(v), road = Math.abs(x - EAST) < 10 + n * 0.55 + 7 * s;
      d[y * W + x] = s > (road ? 0.75 : 1.72) && calm > 0.15 ? light : ink[i + (dither(x, y, v - i) ? 1 : 0)]!;
    }
  }
  p.rect(0, FAR, W, 1, k > 16 ? '#ffe8c8' : '#d8a4b8');
}

/** The roofs that still look out of the water, the far ones first. `y` is the water at the wall. */
interface Top { x: number; y: number; w: number; h: number; kind: number }
const TOPS: readonly Top[] = [
  ...Array.from({ length: 15 }, (_, i) => ({ x: 2 + i * 22 + hash(i, 31) * 17, y: FAR + 2 + Math.floor(hash(i, 32) * 3), w: 5 + Math.floor(hash(i, 33) * 13), h: 1 + Math.floor(hash(i, 34) * 7), kind: Math.floor(hash(i, 35) * 4) })),
  { x: 22, y: 120, w: 25, h: 9, kind: 1 }, { x: 78, y: 117, w: 19, h: 6, kind: 0 }, { x: 127, y: 119, w: 22, h: 5, kind: 2 }, { x: 197, y: 118, w: 18, h: 7, kind: 3 }, { x: 286, y: 121, w: 28, h: 10, kind: 1 },
  { x: 12, y: 139, w: 46, h: 13, kind: 2 }, { x: 266, y: 136, w: 40, h: 9, kind: 0 },
];
/** Houses that stand in the water on the way. The view goes past them in the run, and all of them are gone when it stops. */
const PASSED: readonly Top[] = Array.from({ length: 17 }, (_, i) => ({ x: -56 - i * 43 - hash(i, 41) * 16, y: [124, 133, 128, 142][i % 4]! + Math.floor(hash(i, 42) * 4), w: 24 + Math.floor(hash(i, 43) * 22), h: 9 + Math.floor(hash(i, 44) * 15), kind: Math.floor(hash(i, 45) * 4) })).sort((a, b) => a.y - b.y);
/** The width after which the far roofs are the same again. */
const AGAIN = 420;
const numbered = (list: readonly Top[]) => list.map((r, i) => ({ i, r })), MINE = numbered(TOPS), ALL = numbered([...TOPS, ...PASSED].sort((a, b) => a.y - b.y)); // (the number of a roof is the seed of its windows)
const space = depthSpace();
/** Draws what falls into the water between two rows of the page, before the things that stand nearer. */
type Between = (p: Hand, from: number, to: number) => void;
function tops(p: Hand, t: number, k: number, dx: number, between?: Between) {
  const g = k / 32;
  // (the far roofs are one row: no water is drawn between them. On one row the later one is in front)
  for (const { i, r } of dx > 0 ? ALL : MINE) space.add({ name: `roof ${i}`, z: Math.max(124, r.y), rank: i, direct: true, draw: () => {
    const near = Math.min(1, (r.y - FAR) / 32), tone = (night: string, day: string) => mix(mix(night, day, g), mix('#a47cac', '#f8ccb8', g), 0.6 * (1 - near)), wall = tone('#28306c', '#a88cac'), edge = tone('#5c64a8', '#fce0c8'), dark = tone('#181e50', '#785c8c'), moved = r.x + dx * (0.12 + 0.38 * near), x = Math.round(r.x < 0 ? moved : ((((moved + 80) % AGAIN) + AGAIN) % AGAIN) - 80), y = r.y, s = near > 0.6 ? 2 : 1; if (x > W + 4 || x + r.w < -4) return;
    // its picture in the water, broken by the slow waves
    for (let j = 1; j <= r.h * 1.3; j++) if (sine(j * 1.3 + i + t * 1.5) > -0.45) p.rect(x + sine(j * 0.8 + t * 1.2 + i) * 1.4, y + j, r.w, 1, mix(wall, mix('#3c4c94', '#98a8d4', g), 0.5));
    p.rect(x, y - r.h, r.w, r.h + 1, wall); p.rect(x + r.w - s, y - r.h, s, r.h + 1, edge); p.rect(x - 1, y - r.h - s, r.w + 2, s, edge);
    if (near > 0.2) for (let c = 0; c * 6 + 5 < r.w; c++) if (r.h > 6) { p.rect(x + 3 + c * 6, y - r.h + 3, 3, 3, hash(i, c) < 0.35 ? '#ffe0a0' : dark); }
    const top = y - r.h - s, ax = x + Math.round(r.w * 0.7), up = Math.round(4 + near * 12);
    if (r.kind !== 3) { p.rect(ax, top - up, 1, up, dark); for (let q = 0; q < (near > 0.2 ? 3 : 1); q++) p.rect(ax - 3 + q, top - up + q * 2, 7 - q * 2, 1, dark); }
    if (r.kind === 1 || r.kind === 3) { const w = Math.round(4 + near * 9), h = Math.round(3 + near * 6); p.rect(x + 2, top - h, w, h, wall); p.rect(x + 2, top - h, w, 1, edge); p.rect(x + 1 + w, top - h, 1, h, edge); }
    p.rect(x - 2, y + 1, r.w + 4, 1, tone('#8c98d8', '#fff0dc'));
  } });
  if (between) space.between((q, from, to) => { if (to > 124) between(q, from > 124 ? from : FAR, to === Infinity ? ROOF.water : to); });
  space.draw(p);
}
/** The last roof and its house, down to the lower side of the page. Its middle is free for the two. A tank stands at its left end, and an aerial at its right end.
 *  `dx` moves all of it to the right. Its left end is a clean edge at `ROOF.from + dx`. */
function roof(p: Hand, t: number, dx: number) {
  const { y, from, to, water: low } = ROOF, g = warmth(t), D = Math.round(dx), w = to - from + 1, c = (a: string, b: string) => mix(a, b, g), box = (x: number, top: number, wide: number, high: number, ink: string) => p.rect(x + D, top, wide, high, ink), wall = c('#38407c', '#b894a8'), dark = c('#20265c', '#80607c'), edge = c('#8c90cc', '#ffe8cc'), slab = c('#5860a0', '#dcb4b0');
  // the house under the water: the waves break it, and it gets weaker with the depth
  for (let j = 1; low + j < H; j++) if (sine(j * 0.9 - t * 1.4) > -0.6) box(from + 2 + sine(j * 0.6 + t) * 2, low + j, w - 4, 1, mix(wall, c('#28387c', '#6c8cc4'), Math.min(0.9, 0.35 + j * 0.035)));
  box(from + 2, y + 3, w - 4, low - y - 2, wall); for (let x = from + 9; x < to - 8; x += 15) { box(x, y + 4, 8, 4, dark); box(x, y + 4, 8, 1, c('#141a48', '#604868')); }
  box(to - 4, y + 3, 2, low - y - 2, edge); box(from, y, w, 3, slab); box(from, y, w, 1, edge); box(from, y + 3, w, 1, dark); for (let x = from + 17; x < to; x += 17) box(x, y + 1, 1, 1, dark);
  // the tank, with a ladder
  box(97, y - 5, 2, 5, dark); box(110, y - 5, 2, 5, dark); box(95, y - 19, 19, 14, wall); box(96, y - 20, 17, 1, edge); box(95, y - 14, 19, 1, dark); box(95, y - 9, 19, 1, dark); box(112, y - 19, 2, 14, edge); for (let j = 0; j < 9; j++) box(100, y - 18 + j * 2, 4, 1, slab);
  // the aerial, and its wire that the wind moves
  box(221, y - 33, 1, 33, dark); box(222, y - 33, 1, 33, edge); for (let q = 0; q < 4; q++) box(214 + q, y - 32 + q * 4, 16 - q * 2, 1, q % 2 ? slab : edge); for (let x = 113; x < 221; x += 1) { const u = (x - 113) / 108; p.dot(x + D, y - 17 - 13 * u + 9 * 4 * u * (1 - u) * (1 + 0.07 * sine(t * 1.6)), dark); }
  // the water at the wall
  for (let x = from; x < to + 4; x++) { const h = sine(x * 0.13 + t * 1.8) + sine(x * 0.057 - t * 1.1); box(x, low + Math.round(h * 0.6), 1, h > 0.7 ? 2 : 1, c('#b0b8ec', '#fffaf0')); }
}
/** The sky before dawn, the wide water with the roofs that are left, and the last roof with nobody on it. Good from 284.0 to 294.6. `dx` is for a camera that
 *  still comes from the left: the last roof is `dx` dots to the right, the far roofs and the water less, and the sky stays.
 *  `behind` is called when only the sky and its clouds are there, and `between` before each thing that stands nearer in the water. */
export function place(p: Hand, t: number, dx = 0, behind?: (p: Hand) => void, between?: Between) {
  p.t = t; const k = Math.round(warmth(t) * 32);
  sky(p, k); clouds(p, t, k); behind?.(p); water(p, t, k, dx); tops(p, t, k, dx, between); roof(p, t, dx);
}
