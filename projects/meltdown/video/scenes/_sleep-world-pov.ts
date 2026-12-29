// What Rin sees under her arm when she looks at her watch (_sleep-world-watch.ts), at 4:53.8 of "Sleep": it is her own view, so it goes down (the director). The top
// of the page is away from her. There is the water, seen from above, then the edge of the last roof with small waves at it, and near her the slabs of the
// roof with the tips of her shoes.
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, dither, hash, held, type Hand } from './_sleep-kit';
import { sine, waterAt } from './_sleep-water';

/** The row of the edge of the roof at the page place x. It is not quite level, because her head is not. */
const edgeAt = (x: number) => 27 - x * 0.045, LEDGE = 7, SLAB = 58, DEEP = 46;
const STONE = ['#a88ca8', '#bca0b0', '#ccb0b4'].map(abgr), SEAM = abgr('#80687c'), LIT = abgr('#e8ccc0'), LIP = ['#ffe8cc', '#dcb4b0', '#906c88'].map(abgr), GLOW = abgr('#ffc8a0'), FOAM = abgr('#fffaf0'), PALE = abgr('#c4dcf4');
let floor: Uint32Array | null = null;
/** The roof does not move, so it is drawn once. */
function roofFloor(): Uint32Array {
  if (floor) return floor; floor = new Uint32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = y - edgeAt(x); if (q < 0) continue; const i = y * W + x; if (q < LEDGE) { floor[i] = LIP[q < 1.5 ? 0 : q < LEDGE - 2 ? 1 : 2]!; continue; }
    // slabs: each has its own shade, a dark seam, and a light upper edge
    const v = q - LEDGE, row = Math.floor(v / DEEP), b = v % DEEP, X = x + y * 0.045 + (row % 2) * (SLAB / 2) + 20, a = X % SLAB, n = Math.floor(X / SLAB); if (a < 1 || b < 1) { floor[i] = SEAM; continue; } if (a < 2 || b < 2) { floor[i] = LIT; continue; }
    const shade = 0.75 + 0.6 * hash(n, row, 5) + 0.3 * sine(x * 0.05 + 2 * sine(y * 0.04)), s = Math.floor(shade), c = STONE[Math.min(2, s + (dither(x, y, shade - s) ? 1 : 0))]!; floor[i] = hash(x, y, 8) > 0.988 ? SEAM : c;
  }
  return floor;
}
/** One shoe from above, with its tip at (x, y): a light sole all round, a round toe cap, and crossed laces. `way` is 1 for the shoe on the right. */
function shoe(p: Hand, x: number, y: number, way: number) {
  // it is widest at the ball of the foot, and leans out a little
  const wide = (j: number, r: number, long: number) => Math.round((r - 0.05 * Math.max(0, j - 16)) * Math.sqrt(1 - Math.max(0, 1 - (j + 0.5) / long) ** 2.2)), mid = (j: number) => x - Math.round(way * j * 0.07);
  const layer = (top: number, r: number, long: number, ink: (j: number) => string) => { for (let j = 0; y + top + j < H; j++) { const w = wide(j, r, long); p.rect(mid(j) - w, y + top + j, w * 2 + 1, 1, ink(j)); } };
  layer(0, 17, 15, () => '#2c2444'); layer(1, 16, 14, (j) => (j < 3 ? '#fff4ec' : '#dccce0')); layer(4, 13, 12, () => '#2c2444'); layer(5, 12, 11, (j) => (j < 10 ? '#6c6884' : '#4c4a64'));
  for (let j = 0; j < 4; j++) p.rect(mid(j) - 6 + j, y + 8 + j, 5 - j, 1, '#9c98b4');
  for (let a = -11; a <= 11; a++) p.dot(mid(16) + a, y + 16 + Math.round((a * a) / 50), '#2c2444');
  // the tongue, and the laces over it
  for (let j = 20; y + j < H; j++) p.rect(mid(j) - 5, y + j, 11, 1, '#383650'); for (let j = 21; y + j < H + 4; j += 5) for (let a = -6; a <= 6; a++) { p.dot(mid(j) + a, y + j + Math.round(a / 4), '#f0e8f4'); p.dot(mid(j) + a, y + j - Math.round(a / 4), '#f0e8f4'); }
}
export function under(p: Hand, t: number) {
  const d = p.dots, stone = roofFloor(), T = held(t, 12); d.set(stone);
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) {
    const q = edgeAt(x) - y; if (q <= 0) break; const i = y * W + x, lap = 3.5 + 1.6 * sine(x * 0.11 + T * 1.7) + 1.1 * sine(x * 0.043 - T * 1.1);
    // at the wall the water goes up and down, and there is a thin line of foam round it
    d[i] = q < lap && q > lap - 1.4 ? FOAM : q < lap ? PALE : blend(waterAt(x * 1.3 + 40, y * 1.5 - t * 3, t, 0.62, x, y), GLOW, 7);
  }
  // the shoes, each on its own soft shadow
  for (const [x, y, way] of [[255, 143, -1], [293, 146, 1]] as const) { p.each(x - 14, y + 3, 36, H - y - 3, (v, a, b) => (dither(a, b, 0.5) ? blend(v, SEAM, 16) : v)); shoe(p, x, y, way); }
}
export function warmUnder() { roofFloor(); }
