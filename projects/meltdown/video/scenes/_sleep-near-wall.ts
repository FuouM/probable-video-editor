// Her wall from near, for the zoom at 0:29.5 (_sleep-zoom.ts): the photos, the star and the calendar of December 2008. It has S x S dots for one
// dot of the house, and each thing is in the place that it has there (ON_WALL).
import { abgr } from '@pve/engine/dotpage';
import { fades, lighted } from '@pve/engine/dotlight';
import { CROSS, HOT, MOON, ON_WALL, PAPER, glare } from './_sleep-house';
import { CREAM, H, W, type Hand, type P2 } from './_sleep-kit';
import { small } from './_sleep-type';
import { hypot } from '@pve/engine/util';

/** How many dots there are for one dot of the house, and the column of her room where this page starts. */
export const S = 8, LEFT = 34;

/** The corner of day `d` in the grid of the near calendar. */
const dayAt = (d: number): P2 => [(ON_WALL.days.x + (d % 7) * 2 - LEFT) * S - 2, (ON_WALL.days.y + Math.floor(d / 7) * 2) * S];
/** The days of the calendar: the first 18 have a red cross. */
function days(p: Hand) {
  for (let d = 0; d <= 31; d++) { const [a, b] = dayAt(d), c = !d ? '#3c4c94' : d % 7 ? (d > 19 ? '#7c88bc' : '#4c5ca4') : '#b85870'; small(p, d ? String(d) : '12', a + (d && d < 10 ? 3 : 0), b, c); if (!d) p.rect(a, b + 9, 11, 1, c); else if (d < 19) { p.line(a - 1, b + 7, a + 11, b - 1, CROSS, 2); p.line(a - 1, b - 1, a + 11, b + 7, CROSS, 2); } }
  small(p, '2008', dayAt(32)[0] + 6, dayAt(32)[1], '#94a0cc');
}
/** The crosses that the piano plays: hot red squares with a white cross, and red light on the paper round them. */
function playDays(p: Hand, played: readonly number[]) {
  const red = abgr(HOT); for (const d of played) { const x0 = dayAt(d)[0] + 5, y0 = dayAt(d)[1] + 3, r = 24; p.each(x0 - r, y0 - r, r * 2, r * 2, (c, x, y) => lighted(c, red, 0.5 * fades(hypot(x + 0.5 - x0, y + 0.5 - y0) / r), x, y)); }
  for (const d of played) { const [a, b] = dayAt(d); p.rect(a - 2, b - 3, 15, 13, HOT); p.line(a + 1, b + 7, a + 9, b - 1, CREAM, 2); p.line(a + 1, b - 1, a + 9, b + 7, CREAM, 2); }
}
/** Her wall from near. Each thing is in the place of ON_WALL. It is December. */
function wallPage(p: Hand) {
  const X = (x: number) => (x - LEFT) * S, INK = '#0c1030';
  p.fill('#1c2454'); for (let i = 3; i < 80; i += 7) p.rect(X(i), 0, S, H, '#202a60');
  // the moon on the wall, with the shadow of the window frame
  const light = abgr(MOON); p.each(0, 0, W, H, (v, x, y) => { const a = x / S + LEFT - (y / S) * 0.4375; return a > 20 && a < 58 && Math.abs(a - 39) > 1 && Math.abs(y / S - 14) > 1 ? light : v; });
  // photos with tape, a paper star on a thread
  for (const [n, [a, b]] of ON_WALL.photos.entries()) {
    const x = X(a), y = b * S, Y = y + 4; p.rect(x + 3, y + 4, 40, 48, '#141a40'); p.rect(x, y, 40, 48, '#b8c4e8'); p.rect(x + 4, Y, 32, 30, ['#6474b8', '#685078', '#4c78a4'][n]!); p.rect(x + 13, y - 4, 13, 7, '#8c9cd0');
    if (n === 0) { const f = '#dce4f8'; p.rect(x + 10, Y + 18, 20, 12, f); p.rect(x + 12, Y + 11, 14, 10, f); p.poly([[x + 12, Y + 12], [x + 13, Y + 7], [x + 17, Y + 12]], f); p.poly([[x + 21, Y + 12], [x + 25, Y + 7], [x + 26, Y + 12]], f); for (const e of [14, 21]) { p.rect(x + e, Y + 15, 3, 1, INK); p.dot(x + e, Y + 14, INK); p.dot(x + e + 2, Y + 14, INK); } p.rect(x + 18, Y + 17, 2, 1, '#e88c9c'); }
    else if (n === 1) for (const [q, c, hair, coat, h] of [[8, '#d8a484', '#3c2c44', '#5c6cb0', 17], [21, '#ecc4a4', '#e8c060', '#d8586c', 12]] as const) { p.rect(x + q, Y + 30 - h, 9, 9, c); p.rect(x + q, Y + 28 - h, 9, 4, hair); p.rect(x + q - 1, Y + 30 - h, 2, q > 20 ? 7 : 3, hair); p.rect(x + q - 1, Y + 39 - h, 11, h - 9, coat); for (const e of [2, 6]) p.rect(x + q + e, Y + 34 - h, 1, 2, INK); p.rect(x + q + 3, Y + 37 - h, 3, 1, '#a8485c'); if (q > 20) p.rect(x + q + 3, Y + 25 - h, 4, 3, '#ffffff'); }
    else { p.poly([[x + 7, Y + 24], [x + 20, Y + 8], [x + 33, Y + 24]], '#8ca4dc'); p.rect(x + 4, Y + 24, 32, 6, '#5c7cc0'); p.rect(x + 27, Y + 5, 4, 4, '#f0e4b8'); }
  }
  { const [a, b] = ON_WALL.star, x = X(a) + 4, y = b * S; p.rect(x, 0, 1, y, '#5468b4'); p.poly([[x, y], [x + 5, y + 10], [x + 19, y + 11], [x + 9, y + 20], [x + 15, y + 32], [x, y + 25], [x - 15, y + 32], [x - 9, y + 20], [x - 19, y + 11], [x - 5, y + 10]], '#b4c2ec'); p.poly([[x, y + 3], [x + 4, y + 12], [x, y + 22]], '#dce4fc'); }
  // the calendar: its shadow, the paper, the rings, and the frame of the picture, in which the city lies
  const { paper, picture } = ON_WALL, x = X(paper.x), y = paper.y * S, w = paper.w * S, h = paper.h * S; p.rect(x + 6, y + 6, w, h, '#10163a'); p.rect(x, y, w, h, PAPER); p.rect(x + w - 2, y, 2, h, '#a0acd8'); p.rect(x, y + h - 2, w, 2, '#a0acd8');
  p.rect(x + w / 2 - 1, 1, 3, 8, '#8c9cd0'); p.path([[x + w / 2, 5], [x + w / 2 - 13, y]], '#8c9cd0'); p.path([[x + w / 2, 5], [x + w / 2 + 13, y]], '#8c9cd0'); for (let i = 0; i < 14; i++) p.rect(x + 6 + i * 8, y - 3, 3, 7, i % 2 ? '#7484c0' : '#8c9cd0');
  p.rect(X(picture.x) - 1, picture.y * S - 1, picture.w * S + 2, Math.ceil((picture.w * S * H) / W) + 2, INK);
  // the red pencil on its thread
  p.path([[x + w - 4, y + 2], [309, 34], [311, 60]], '#8c9cd0'); p.rect(309, 60, 4, 34, '#d84c5c'); p.rect(309, 60, 1, 34, '#f08c94'); p.rect(309, 60, 4, 3, '#e8c890'); p.poly([[309, 94], [313, 94], [311, 100]], '#e8c890');
  // the light on the glass
  glare(p, LEFT, S);
}

let bare: Uint32Array | null = null;
/** Draws her wall on `p`, while the piano plays the crosses of the days `played`. */
export function nearWall(p: Hand, played: readonly number[]) { if (bare) p.dots.set(bare); else { wallPage(p); days(p); bare = p.dots.slice(); } playDays(p, played); }
