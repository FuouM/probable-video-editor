// The things in the picture of "Sleep", 1:41 to 2:07 (_sleep-dusk.ts): the house over the veranda with its metal stairs, the pots, the
// furniture of her room, the sky as steps of colour, and how a thing gets soft and melts.
import { abgr, blend } from '@pve/engine/dotpage';
import { sag } from './_hand-life';
import { disc } from './_sleep-city';
import { H, Hand, W, bayer, clamp01, dither, hash, haze, mix, soft, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** The room is higher than the picture: the view goes down by `PAN` dots from the glass to the floor. The floor starts at `SILL`, seen from there. */
export const PAN = 84, SILL = 96;
const GROUND = SILL + PAN;

// ---- the sky -----------------------------------------------------------------------------------------------------------
const SW = 640, SH = 240;
/** Long soft clouds, 0 to 255, that go on over each edge. It is made once. */
let clouds: Uint8Array | null = null;
export function cloudMap(): Uint8Array {
  if (clouds) return clouds; const m = new Uint8Array(SW * SH), octaves = [[80, 24, 0.55], [40, 12, 0.28], [16, 6, 0.17]] as const;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    let v = 0; for (const [i, [a, b, k]] of octaves.entries()) {
      const u = x / a, w = y / b, x0 = Math.floor(u), y0 = Math.floor(w), fx = soft(u - x0), fy = soft(w - y0), n = SW / a, o = SH / b, at = (q: number, r: number) => hash(q % n, r % o, 60 + i);
      v += k * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
    }
    m[y * SW + x] = Math.round(255 * clamp01((v - 0.22) / 0.56));
  }
  return (clouds = m);
}
export const cloudAt = (m: Uint8Array, x: number, y: number) => m[(((Math.round(y) % SH) + SH) % SH) * SW + (((Math.round(x) % SW) + SW) % SW)]!;
/** Dusk in steps, from its dark to its light. The clouded one is cooler. */
export const DUSK = ['#51407c', '#644687', '#7c4f8c', '#965b8e', '#b0698c', '#c87a8a', '#dd8e88', '#eea488', '#f8bb8e', '#fdd29e', '#fee6bc'] as const;
export const CLOUDED = ['#40386c', '#4b4078', '#584a82', '#67548a', '#785f90', '#8a6b94', '#9c7896', '#b08898', '#c49a9c', '#d6aea4', '#e6c4b2'] as const;
/** The step of a light `v` (0 to 1) at a dot. Only a narrow border between two steps is dots. */
export const stepOf = (v: number, n: number, x: number, y: number) => { const a = clamp01(v) * (n - 1), f = Math.floor(a); return Math.min(n - 1, f + ((a - f - 0.5) * 2 + 0.5 > bayer(x, y) ? 1 : 0)); };

// ---- behind the glass --------------------------------------------------------------------------------------------------
/** The stairs: 13 steps, one for each kana of the line and one for each kick and snare of it. */
const stepX = (i: number) => 17 + i * 20, stepY = (i: number) => 116 - i * 6;
/** What does not move behind the glass: the sky, the town, the house with its doors, and the stairs. */
export function veranda(p: Hand) {
  const m = cloudMap(), ink = DUSK.map(abgr);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = 0.12 + y / 158 + (cloudAt(m, x + 90, y * 1.6 + 20) / 255 - 0.5) * 0.34; p.dots[y * W + x] = ink[stepOf(v, ink.length, x, y)]!; }
  // the far town in two rows, with its light on the roofs
  for (const [row, c, top] of [[0, '#b8708e', 106], [1, '#8c5684', 118]] as const) for (let i = 0; i < 26; i++) {
    const w = 9 + Math.floor(hash(i, row, 3) * 10), x = i * 13 - 6 + hash(i, row) * 5, h = Math.floor(hash(i, row, 1) * 20), y = top - h + 6;
    p.rect(x, y, w, H, c); p.rect(x, y, w, 1, row ? '#c88494' : '#e09c94'); if (hash(i, row, 7) < 0.3) { p.rect(x + 2, y - 5, 1, 5, c); p.rect(x, y - 5, 5, 1, c); }
    for (let b = 0; b < 7; b++) for (let a = 0; a * 3 + 4 < w; a++) if (hash(i, a, b, row) < 0.34) p.rect(x + 2 + a * 3, y + 3 + b * 4, 1, 2, hash(i, a, b, 9) < 0.55 ? '#ffd890' : '#6c4478');
  }
  // the poles and their wires, with birds
  for (const [x, y] of [[8, 62], [112, 46]] as const) { p.rect(x, y, 2, H, '#5c3c68'); p.rect(x - 6, y + 4, 14, 1, '#5c3c68'); p.rect(x - 4, y + 9, 10, 1, '#5c3c68'); p.rect(x + 3, y + 11, 4, 7, '#6c4474'); for (const q of [-6, 7]) p.rect(x + q, y + 2, 1, 2, '#e8b0a0'); }
  for (let i = 0; i < 3; i++) { sag(p, [2 + i * 6, 66 + (i >> 1) * 5], [106 + i * 6, 50 + (i >> 1) * 5], 7, '#74486f'); sag(p, [106 + i * 6, 50 + (i >> 1) * 5], [226, 20 + i * 5], 6, '#74486f'); }
  // the wing of the house: three floors of doors, with a walk in front of each
  const X = 188; p.rect(X, 0, W, H, '#7c5078'); p.rect(X, 0, 3, H, '#c07c88'); p.rect(X + 3, 0, 2, H, '#98607e'); haze(p, X + 5, 0, W - X, H, '#6a4470', (x, y) => 0.15 + ((x - X) / 132) * 0.5 + (y % 46 < 14 ? 0.22 : 0));
  for (let f = 0; f < 4; f++) {
    const y = 46 * f + 40; for (let i = 0; i < 3; i++) {
      const x = X + 12 + i * 44, on = hash(f, i, 12) < 0.6, door = ['#5c7c88', '#a85c68', '#6c7c68', '#8c6c94'][(f + i) % 4]!;
      p.rect(x - 1, y - 31, 16, 31, '#4c3058'); p.rect(x, y - 30, 14, 30, door); p.rect(x, y - 30, 14, 1, mix(door, '#ffe0c0', 0.5)); p.rect(x + 2, y - 26, 10, 9, mix(door, '#40284c', 0.2)); p.rect(x + 2, y - 14, 10, 10, mix(door, '#40284c', 0.2)); p.rect(x + 11, y - 16, 2, 2, '#ffe0a0'); p.rect(x + 5, y - 35, 4, 3, '#ffe8b0');
      haze(p, x - 5, y - 36, 24, 14, '#ffd090', (a, b) => 0.7 * (1 - hypot(a - x - 6, (b - y + 34) * 1.3) / 13));
      p.box(x + 18, y - 27, 21, 17, '#4c3058', on ? '#ffd080' : '#59406e'); if (on) { p.rect(x + 19, y - 26, 19, 4, '#ffe8b0'); p.rect(x + 21 + i, y - 18, 4, 7, '#c88060'); p.rect(x + 31, y - 15, 5, 4, '#a86878'); } else p.rect(x + 20, y - 25, 6, 1, '#8c6c94');
      for (let q = 0; q < 5; q++) p.rect(x + 20 + q * 4, y - 26, 1, 15, '#5c3c64'); if ((f + i) % 2) { p.rect(x + 19, y - 8, 17, 8, '#c8a0a8'); p.rect(x + 21, y - 6, 6, 5, '#7c5474'); p.rect(x + 29, y - 6, 5, 1, '#7c5474'); }
    }
    p.rect(X, y, W, 4, '#a86c84'); p.rect(X, y, W, 1, '#e09c94'); p.rect(X, y + 4, W, 3, '#523460');
  }
  // the stairs: posts to the ground, then for each step its metal tread and a panel under it, where a kana can be
  for (const i of [2, 5, 8, 11]) { p.rect(stepX(i) + 8, stepY(i), 3, H, '#4c3058'); p.rect(stepX(i) + 8, stepY(i), 1, H, '#a86c84'); }
  for (let i = 0; i < 13; i++) { const x = stepX(i), y = stepY(i); p.rect(x, y, 20, 21, '#33244e'); p.rect(x + 1, y + 3, 18, 17, '#44305f'); p.rect(x + 1, y + 3, 18, 1, '#5a3f70'); p.rect(x + 1, y + 19, 18, 1, '#2b1e44'); p.rect(x, y, 20, 2, '#d8909a'); p.rect(x, y, 20, 1, '#f8c0a4'); for (let q = 0; q < 6; q++) p.rect(x + 1 + q * 3, y + 1, 2, 1, '#a86c84'); }
  // its hand rail
  for (let i = 0; i < 13; i++) { const x = stepX(i), y = stepY(i); p.rect(x + 3, y - 20, 1, 20, '#8c5878'); p.rect(x + 13, y - 23, 1, 23, '#8c5878'); }
  p.line(stepX(0), stepY(0) - 19, W, stepY(12) - 37, '#4c3058', 3); p.line(stepX(0), stepY(0) - 20, W, stepY(12) - 38, '#f0b0a0');
}
/** A pair of warm prints of small shoes on step `i`. `hot` is 1 when they come and goes down to 0. */
export function prints(p: Hand, i: number, y: number, hot: number) {
  const x = stepX(i) + 3, a = stepY(i) - y, c = mix('#ffb070', '#fff6d0', hot);
  haze(p, x - 6, a - 12, 27, 14, '#ffc080', (q, r) => (0.3 + 0.5 * hot) * (1 - hypot((q - x - 7) / 13, (r - a) / 12)));
  for (const s of [0, 7]) { p.rect(x + s, a - 3, 6, 3, '#a85050'); p.rect(x + s, a - 2, 2, 2, c); p.rect(x + s + 3, a - 3, 3, 3, c); p.dot(x + s + 5, a - 1, '#fffbe8'); }
}
/** The rail of the veranda, behind the pots. */
export function rail(p: Hand, y: number) {
  const top = 138 - y; for (let x = 2; x < W; x += 8) { p.rect(x, top, 2, 34, '#53365f'); p.rect(x, top, 1, 34, '#a06880'); }
  p.rect(0, top - 1, W, 4, '#53365f'); p.rect(0, top - 1, W, 1, '#f0b0a0'); p.rect(0, top, W, 1, '#b87888');
}
const potX = (i: number) => 61 + i * 24;
const POTS = ['#b8605c', '#5c7c90', '#c07c58', '#7c6494', '#a8586c', '#688474', '#b86c54', '#6470a0', '#b05c60', '#7c6c84'] as const;
/** A pot with a plant. `open` (0 to 1) is its flower. The ground of the pots is at `y`. */
export function pot(p: Hand, i: number, y: number, t: number, open: number) {
  const x = potX(i), c = POTS[i]!, w = Math.round(Math.sin(t * 1.4 + i * 1.9) * 0.8), top = y - 21, high = headY(i, y);
  p.path([[x, top], [x + w * 0.4, (top + high) / 2], [x + w, high]], '#4c6c5c', 2); for (const s of [-1, 1]) { p.path([[x, top], [x + s * 5, top - 4 - (i & 1)], [x + s * 9, top - 2]], '#5c8468', 2); p.path([[x, top - 1], [x + s * 6, top - 6]], '#80a878'); }
  if (open < 0.05) { p.rect(x + w - 1, high - 2, 3, 5, '#6c9470'); p.rect(x + w - 1, high - 3, 3, 1, '#e8b85c'); }
  else { const r = 2 + Math.round(open * 3); for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.283; p.line(x + w, high, x + w + Math.cos(a) * r, high + Math.sin(a) * r * 0.8, q % 2 ? '#ffd45c' : '#f0a840'); } p.rect(x + w - 1, high - 1, 3, 2, '#fff0a0'); }
  p.rect(x - 10, top, 20, 21, '#3c2648'); p.rect(x - 10, top + 1, 20, 3, mix(c, '#ffe0c0', 0.35)); p.rect(x - 9, top + 4, 18, 15, c); p.rect(x - 9, top + 4, 2, 15, mix(c, '#ffe0c0', 0.3)); p.rect(x + 7, top + 4, 2, 16, mix(c, '#3c2648', 0.4)); p.rect(x - 8, top + 19, 16, 1, mix(c, '#3c2648', 0.4));
}
/** How high the head of plant `i` is. */
const headY = (i: number, y: number) => y - 40 - [2, -2, 3, 0, 4, 1, 3, -1, 4, 0][i]!;
/** A ball of dandelion seeds, `r` from 0 to 1. */
export function puff(p: Hand, x: number, y: number, r: number, seed: number) {
  const R = 11.5 * r; p.each(x - 13, y - 13, 27, 27, (v, a, b) => { const d = hypot(a - x, b - y); return d < R - 2.5 ? CREAMY : d < R && dither(a, b, 1.25 - (d - R + 2.5) / 3) ? PALE : v; });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + hash(seed, 1), q = R + (i % 2); p.rect(x + Math.cos(a) * q, y + Math.sin(a) * q, 1, 1, i % 3 ? '#fff8ec' : '#f4c8c0'); }
}
const CREAMY = abgr('#fff2e0'), PALE = abgr('#f8d8cc');

// ---- the room ----------------------------------------------------------------------------------------------------------
/** The floor, from `SILL` down: old boards with the light of the window on them. */
export function boards(p: Hand) {
  p.fill('#6c4260'); let y = SILL; for (let j = 0; y < H; j++) {
    const h = 6 + j * 2, c = mix('#93606c', '#5a3858', j / 8); p.rect(0, y, W, h, c); p.rect(0, y, W, 1, mix(c, '#ffc8a0', 0.3)); p.rect(0, y + h - 1, W, 1, '#432a4a');
    for (let q = 0; q < 6; q++) p.rect(hash(q, j) * W, y, 1, h, '#432a4a'); for (let q = 0; q < 26; q++) p.rect(hash(q, j, 1) * W, y + 2 + Math.floor(hash(q, j, 2) * (h - 3)), 6 + hash(q, j, 3) * 22, 1, mix(c, q % 2 ? '#432a4a' : '#ffc8a0', 0.14)); y += h;
  }
  haze(p, 40, SILL, 250, 60, '#c88884', (a, b) => (Math.abs(a - 164) < 118 - (b - SILL) * 0.1 && Math.abs(a - 164) > 3 ? 0.62 - (b - SILL) / 75 : 0));
  // a round rug, the slippers, and what she drew when she could not sleep
  const inks = ['#4c3060', '#d89080', '#8c5480', '#f0c094', '#a8648c', '#5c7ca0', '#c0dce0'];
  inks.forEach((c, i) => { const rx = [66, 65, 60, 47, 44, 27, 12][i]!; for (let j = -24; j <= 24; j++) { const half = rx * Math.sqrt(Math.max(0, 1 - (j / (rx * 0.36)) ** 2)); if (half > 0) p.rect(160 - half, 143 + j, half * 2, 1, c); } });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, x = 160 + Math.cos(a) * 53, z = 143 + Math.sin(a) * 19; p.rect(x - 1, z - 1, 3, 2, i % 2 ? '#ffe0b0' : '#e88c84'); } for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; p.rect(160 + Math.cos(a) * 35 - 1, 143 + Math.sin(a) * 12.5, 3, 1, '#ffd8c0'); }
  for (const x of [88, 100]) { p.box(x, 161, 9, 13, '#432a4a', '#e8a0a0'); p.rect(x + 1, 162, 7, 5, '#fff0e4'); p.rect(x + 3, 168, 3, 4, '#c87888'); }
  p.poly([[196, 158], [220, 155], [225, 169], [200, 173]], '#432a4a'); p.poly([[196, 157], [219, 154], [224, 167], [200, 171]], '#fff0e4'); disc(p, 209, 162, 4, '#f0907c'); p.line(203, 167, 217, 165, '#6c84b0'); p.line(226, 150, 238, 160, '#432a4a', 3); p.line(226, 150, 236, 158, '#e8b45c', 2);
}
/** The frame of the glass door and its sill, with the rail over it. */
export function frame(p: Hand, y: number, posts = true) {
  if (posts) for (const x of [36, 286]) { p.rect(x, -y, 4, GROUND, '#3c2648'); p.rect(x, -y, 1, GROUND, '#b87888'); p.rect(x + 1, -y, 1, GROUND, '#6c4460'); }
  if (posts) p.rect(33, 100 - y, 3, 14, '#d8a090'); p.rect(0, -y, W, 4, '#3c2648'); p.rect(0, 3 - y, W, 1, '#8c5874');
  p.rect(0, 170 - y, W, 10, '#4a2e50'); p.rect(0, 170 - y, W, 1, '#d8909a'); p.rect(0, 171 - y, W, 1, '#7c5068'); p.rect(0, 179 - y, W, 1, '#2c1c38');
}

/** Drips that hang from an edge, as from ice cream: they have a round end. `m` is how far they are. */
export function drips(p: Hand, x0: number, x1: number, y: number, long: number, m: number, c: string, light: string, n: number) {
  for (let i = 0, x = x0; x < x1 - 2; i++) { const w = 3 + Math.floor(hash(i, n, 1) * 3), l = Math.round(long * clamp01(m * 1.7 - hash(i, n) * 0.7) * (0.35 + 0.65 * hash(i, n, 2))); if (l > 0) { p.rect(x, y, w, l, c); p.rect(x + 1, y + l, w - 2, 1, c); p.rect(x, y, 1, Math.max(1, l - 1), light); if (l > 5) p.dot(x + 1, y + l - 2, '#fff4e0'); } x += w + 1 + Math.floor(hash(i, n, 3) * 3); }
}
/** Pages to melt on, one for a thing and one for what stands on it. */
const spare: Hand[] = [];
/** How high the column `x` of a melted thing still is, 1 to 0: each column sinks in its own time. */
const stays = (x: number, m: number, n: number) => { const u = x / 11 + n * 9, a = Math.floor(u), f = soft(u - a), z = hash(a, n, 21) * (1 - f) + hash(a + 1, n, 21) * f; return 1 - clamp01(m * 1.4 - z * 0.4) ** 1.5; }, WIDER = 0.3;
/** Where a point of a thing is when it is `m` melted: somebody who stands there goes down with it. The same numbers as for `melted`. */
export const meltedAt = ([x, y]: P2, x0: number, x1: number, base: number, m: number, n: number): P2 => { if (m <= 0) return [x, y]; const cx = (x0 + x1) / 2, X = cx + (x - cx) * (1 + WIDER * m); return [X, base - (base - y) * stays(X, m, n)]; };
/** Draws a thing that stands on `base` between x0 and x1, `m` (0 to 1) melted: each column of it sinks in its own time, and it gets wider. */
export function melted(p: Hand, deep: number, x0: number, x1: number, top: number, base: number, m: number, n: number, draw: (q: Hand) => void) {
  if (m <= 0) { draw(p); return; } if (m >= 1) return; const s = (spare[deep] ??= new Hand()), S = s.dots; s.t = p.t; S.fill(0); draw(s);
  const cx = (x0 + x1) / 2, wide = 1 + WIDER * m; for (let x = Math.max(0, Math.floor(cx - (cx - x0) * wide)); x < Math.min(W, cx + (x1 - cx) * wide); x++) {
    const k = stays(x, m, n), sx = Math.round(cx + (x - cx) / wide); if (k <= 0.02 || sx < 0 || sx >= W) continue;
    for (let y = Math.max(0, base - Math.ceil((base - top) * k)); y < Math.min(H, base); y++) { const r = Math.round(base - (base - y) / k); if (r < 0) continue; const v = S[r * W + sx]!; if (v) p.dots[y * W + x] = v; }
  }
}
/** A lace curtain between x0 and x1, down to `base`. What is behind it stays as a quiet shape. */
export function lace(p: Hand, x0: number, x1: number, base: number, t: number) {
  const pale = abgr('#f8dcd8'), shade = abgr('#a87898');
  for (let y = 0; y < base; y++) { const s = Math.sin(t * 1.1 + y * 0.03) * 1.4 * (y / H); for (let x = Math.max(0, Math.round(x0 + s)); x < Math.min(W, x1); x++) { const i = y * W + x, f = Math.sin((x - s) * 0.78), hole = ((x + (y >> 3) * 4) & 7) < 2 && (y & 7) < 2; p.dots[i] = blend(p.dots[i]!, f > 0.1 ? pale : shade, hole ? 4 : y > base - 5 ? 26 : f > 0.75 ? 17 : f > 0.1 ? 11 : 12); } }
}
/** A boat of paper, and a star that floats. */
export function boat(p: Hand, x: number, y: number, c = '#fff4e8') { p.spr(['.....w......', '....wws.....', '...wwsss....', 'w..wwsss..ww', 'wwwwwssswwws', '.wwwwwwwwss.', '..wwwwwsss..'], { w: c, s: mix(c, '#a06c94', 0.4) }, x, y); }
export function star(p: Hand, x: number, y: number, c = '#ffe08c') { p.spr(['...y...', '..yYy..', 'yyYYYyy', '.yYYYy.', '..yyyo.', '.yo.yo.'], { y: c, Y: '#fff4c8', o: mix(c, '#a05c70', 0.5) }, x, y); }
