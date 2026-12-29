// Pixel Rin from near: head and shoulders, 140 dots tall, on the same dot grid and in the inks of the small one, for a
// close shot. The same faces and mouths as `_pixel-rin.ts`. Her face turns a little (`turn`), and hair and bow trail.
// Kagamine Rin (c) Crypton Future Media, INC. 2007, CC BY-NC (piapro.net).
import { Dots, type Dot, type Rows } from '@pve/engine/sprite';
import type { Eyes, Mouth } from './_pixel-rin';

export interface CloseUp {
  eyes?: Eyes; mouth?: Mouth;
  /** Her face from the left (-1) to the right (1) of the picture. */
  turn?: number;
  /** Up (-1) or down (1). */
  nod?: number;
  /** Dots that the chest sinks. */
  sink?: number;
  /** The ends of her hair, and the bow, in dots. */
  sway?: number; bow?: number;
  /** The first drops, 0 to 1 on their way down. */
  tear?: number; blush?: boolean;
}
export const CLOSE_W = 141, CLOSE_H = 142;
const C = 70;

const cache = new Map<string, Rows>();
/** Draw it with the middle of its last row at the lower edge of the picture. */
export function pixelRinClose(p: CloseUp = {}): Rows {
  const key = JSON.stringify(p); let r = cache.get(key);
  if (!r) { r = build(p); if (cache.size > 600) cache.clear(); cache.set(key, r); }
  return r;
}
function build(p: CloseUp): Rows {
  const g = new Dots(CLOSE_W, CLOSE_H), q = new Dots(CLOSE_W, CLOSE_H), sink = p.sink ?? 0, turn = p.turn ?? 0, nod = p.nod ?? 0, sway = p.sway ?? 0;
  const lay = (edge?: string, inner = edge) => { g.lay(q, edge, inner); q.clear(); };
  // the ends of the hair move, the crown does not. `f` is how much a point goes with the turn of the face
  const hair = (x: number, y: number, f = 0): Dot => [C + x + turn * f + sway * Math.max(0, (y - 60) / 40) ** 1.5, y + sink + nod * f * 0.3];
  const at = (x: number, y: number, f = 5): Dot => [Math.round(C + x + turn * f), Math.round(y + sink + nod * f * 0.5)];
  const both = (draw: (s: 1 | -1) => void) => { draw(-1); draw(1); };

  // the hair behind her
  q.shape([hair(0, 21), hair(27, 26), hair(43, 46), hair(47, 72), hair(48, 94), hair(53, 105), hair(53, 105), hair(42, 102), hair(38, 109), hair(38, 109), hair(30, 101), hair(0, 98), hair(-30, 101), hair(-38, 109), hair(-38, 109), hair(-42, 102), hair(-53, 105), hair(-53, 105), hair(-48, 94), hair(-47, 72), hair(-43, 46), hair(-27, 26)],
    (x, y) => (y > 84 + sink + 5 * Math.sin(x * 0.9) ? 'D' : 'H')); lay('o');

  // neck and clothes
  const s = sink;
  q.shape([[C - 9, 92 + s], [C + 9, 92 + s], [C + 10, 126 + s], [C - 10, 126 + s]], (_x, y) => (y < 107 + s ? 'S' : 's'), false); lay('o');
  q.shape([[C - 12, 109 + s], [C - 12, 109 + s], [C - 34, 116 + s], [C - 46, 126 + s], [C - 51, 150], [C - 51, 150], [C + 51, 150], [C + 51, 150], [C + 46, 126 + s], [C + 34, 116 + s], [C + 12, 109 + s], [C + 12, 109 + s], [C, 128 + s]],
    (x, y) => (Math.abs(x - C) > 35 && Math.abs(x - C) < 37 && y > 126 + s ? 'K' : (x + C) % 6 === 0 && y > 122 + s ? 'G' : 'g')); lay('o');
  // (an open collar: her neck shows down to the bow)
  q.shape([[C - 12, 112 + s], [C - 7, 112 + s], [C, 123 + s], [C + 7, 112 + s], [C + 12, 112 + s], [C + 17, 150], [C - 17, 150]], (x) => (x < C - 10 ? 'B' : 'w'), false); lay('G');
  both((k) => { q.shape([[C + k * 2, 125 + s], [C + k * 2, 125 + s], [C + k * 12, 108 + s], [C + k * 18, 113 + s], [C + k * 9, 128 + s]], (_x, y) => (y > 122 + s ? 'H' : 'y')); lay('o'); });
  both((k) => { q.shape([[C + k, 126 + s], [C + k * 13, 120 + s], [C + k * 16, 129 + s], [C + k * 12, 134 + s], [C + k, 129 + s]], (_x, y) => (y > 130 + s ? 'H' : 'y')); lay('o'); q.shape([[C + k, 129 + s], [C + k * 5, 129 + s], [C + k * 11, 146], [C + k * 5, 143]], 'y', false); lay('o'); });
  q.shape([[C - 3, 124 + s], [C + 4, 124 + s], [C + 4, 131 + s], [C - 3, 131 + s]], 'y', false); lay('o');
  // the mended place on her coat
  q.shape([[C - 45, 131 + s], [C - 38, 129 + s], [C - 37, 138 + s], [C - 44, 140 + s]], 'x', false); lay('K'); for (const [a, b] of [[-46, 134], [-36, 133], [-41, 141], [-42, 128]] as const) g.set(C + a, b + s, 'y');

  // the face
  q.shape([at(-33, 48, 3), at(-34, 70, 3), at(-30, 84, 3), at(-16, 97, 4), at(0, 103, 4), at(16, 97, 4), at(30, 84, 3), at(34, 70, 3), at(33, 48, 3), at(0, 36, 3)], 's'); lay('o', 'D');
  const face = (x: number, y: number, c: string) => { const [a, b] = at(x, y, 6); if (g.has(a, b)) g.set(a, b, c); };
  // the shade of the fringe on her forehead
  for (let x = -31; x <= 31; x++) for (let y = 48; y < 57 + 2 * Math.sin(x * 0.5); y++) face(x, y, 'S');
  const e = p.eyes ?? 'open', gaze = e === 'left' ? -2 : e === 'right' ? 2 : 0;
  both((k) => {
    const cx = k * 17, put = (x: number, y: number, c: string) => face(cx + k * x, y, c);
    const lash = (y: number, bend: number) => { for (let x = -7; x <= 8; x++) { const v = Math.round(y + bend * ((x * x) / 49)); put(x, v, 'E'); put(x, v - 1, 'E'); } };
    if (e === 'shut' || e === 'happy' || e === 'squeeze') {
      if (e === 'squeeze') for (let x = -6; x <= 7; x++) for (const w of [0, 1]) { put(x, Math.round(76 - (x + 6) * 0.45) + w, 'E'); put(x, Math.round(76 + (x + 6) * 0.4) + w, 'E'); }
      else { lash(e === 'happy' ? 72 : 80, e === 'happy' ? 6 : -4); if (e === 'shut') { put(9, 76, 'E'); put(-4, 82, 'E'); put(4, 82, 'E'); } }
    } else {
      const tall = e === 'half' || e === 'down' ? 5 : e === 'wide' ? 11 : 9, mid = 74, top = e === 'half' || e === 'down' ? mid : mid - tall, end = mid + 9;
      for (let y = top; y <= end; y++) for (let x = -7; x <= 7; x++) if ((x / 7.6) ** 2 + ((y - mid) / 10.5) ** 2 <= 1) put(x, y, y < top + 3 ? 'B' : 'u');
      const small = e === 'wide' ? 4 : 5.4, gy = e === 'down' ? 78 : e === 'sad' ? 75 : mid + nod;
      for (let y = top; y <= end; y++) for (let x = -7; x <= 7; x++) { const X = cx + x + gaze, r = (x / small) ** 2 + ((y - gy) / (small * 1.55)) ** 2; if (r <= 1) face(X, y, r > 0.72 || y < gy - 3 ? 'E' : (x / 2) ** 2 + ((y - gy) / 3.4) ** 2 < 1 ? 'E' : y > gy + 3 ? 'T' : 'e'); }
      for (const [x, y] of [[-3, -5], [-2, -5], [-3, -4], [-2, -4], [-3, -3], [2, 4], [3, 4]] as const) if (gy + y > top) face(cx + x + gaze, gy + y, 'u');
      // upper lashes, thicker at the outer end
      for (let x = -7; x <= 9; x++) { const v = Math.round(top + (e === 'sad' ? 0.35 * (x + 2) : e === 'half' || e === 'down' ? 0.02 * x * x : 0.055 * x * x)); put(x, v, 'E'); put(x, v - 1, 'E'); if (x > 3) put(x, v - 2, 'E'); }
      put(9, top + 4, 'E'); put(10, top + 3, 'E'); for (let x = -3; x <= 4; x++) put(x, end + 1, 'S');
    }
    // brows show through the hair
    const brow = e === 'sad' ? 0.4 : e === 'squeeze' ? -0.4 : e === 'wide' || e === 'happy' ? -0.05 : 0.08, by = e === 'wide' || e === 'happy' ? 55 : e === 'squeeze' ? 62 : 58;
    for (let x = -5; x <= 6; x++) face(cx + k * x, Math.round(by + brow * (x + 1) + 0.03 * x * x), 'D');
    if (p.blush) for (let x = -4; x <= 4; x++) { face(k * 25 + x, 87, x & 1 ? 'n' : 'S'); face(k * 25 + x, 88, x & 1 ? 'S' : 'n'); }
    if (p.tear !== undefined) { const y = 85 + Math.round(p.tear * 13); for (let j = 84; j <= y; j++) put(1, j, j > y - 4 ? 'T' : 'B'); put(0, y, 'T'); put(2, y, 'T'); put(1, y + 1, 'T'); put(0, y - 1, 'u'); }
  });
  face(turn > 0.3 ? 1 : turn < -0.3 ? -1 : 0, 84, 'S'); face(turn > 0.3 ? 2 : turn < -0.3 ? -2 : 1, 85, 'S');
  // the plaster on her cheek
  for (let i = -5; i <= 5; i++) for (let j = -2; j <= 1; j++) face(-23 + i, 90 + j - Math.round(i * 0.35), Math.abs(i) < 2 ? 'y' : 'x');
  // the mouth
  const m = p.mouth ?? 'none', lip = (x: number, y: number, c: string) => face(x, y, c), oval = (rx: number, ry: number, cy: number) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const r = (x / (rx + 0.3)) ** 2 + (y / (ry + 0.3)) ** 2; if (r <= 1) lip(x, cy + y, r > 0.62 ? 'M' : y > ry * 0.3 ? 'n' : 'm'); } };
  if (m === 'none') for (let x = -3; x <= 3; x++) lip(x, 93, 'm');
  else if (m === 'small') for (let x = -1; x <= 2; x++) lip(x, 93, 'M');
  else if (m === 'a') { for (let y = 0; y <= 8; y++) { const w = Math.round(8 * Math.sqrt(1 - (y / 8.6) ** 2)); for (let x = -w; x <= w; x++) lip(x, 89 + y, y === 0 || Math.abs(x) === w || y === 8 ? 'M' : y === 1 ? 'u' : y > 5 ? 'n' : 'm'); } }
  else if (m === 'o') oval(3, 4, 93); else if (m === 'i') { for (let x = -6; x <= 6; x++) for (let y = 0; y < 4; y++) lip(x, 91 + y, y === 0 || y === 3 || Math.abs(x) === 6 ? 'M' : 'u'); }
  else if (m === 'smile') for (let x = -6; x <= 6; x++) lip(x, Math.round(94 - x * x * 0.07), 'M');
  else for (let x = -5; x <= 5; x++) lip(x, Math.round(91 + x * x * 0.1), 'M');

  // the hair in front: the crown, then the locks of the fringe and the long sides
  const tone = (y0: number) => (x: number, y: number) => { const v = y - sink, w = v - (43 + 0.006 * (x - C) ** 2 + 1.8 * Math.sin((x - C) * 0.75)); return w > 0 && w < 4 && Math.abs(x - C) < 32 && Math.abs(x - C + 4) > 5 && Math.abs(x - C - 19) > 2 ? 'l' : v > y0 ? 'H' : 'h'; };
  const lock = (pts: readonly Dot[], shade: number) => { q.shape(pts.map(([x, y]) => hair(x, y, 6)), tone(shade)); const old = g.a.slice(); lay('D');
    // the locks part near their ends only: over the forehead the hair is one mass
    for (let i = 0; i < old.length; i++) { const y = Math.floor(i / CLOSE_W) - sink; if (y < 53 && g.a[i] === 68 && old[i] !== 68) g.a[i] = y < 47 ? old[i]! : 72; } };
  both((k) => { q.shape([hair(k * 27, 40, 2), hair(k * 41, 48, 2), hair(k * 45, 70), hair(k * 43, 92), hair(k * 38, 106), hair(k * 38, 106), hair(k * 35, 96), hair(k * 30, 100), hair(k * 30, 100), hair(k * 31, 76, 3)], (x, y) => (y > 90 + sink || (x - C) * k < 32 ? 'H' : 'h')); lay('o', 'D'); });
  // ear units on the hair, the far one is smaller
  both((k) => {
    const x = C + k * 42 + turn * 2, y = 66 + s, w = Math.round(6 - k * turn * 2);
    q.shape([[x - w, y - 8], [x, y - 11], [x + w, y - 8], [x + w, y + 8], [x, y + 11], [x - w, y + 8]], (a) => ((a - x) * k > 1 ? 'q' : 'Q')); lay('o');
    q.shape([[x + k * 1 - 2, y - 5], [x + k * 1 + 2, y - 5], [x + k * 1 + 2, y + 5], [x + k * 1 - 2, y + 5]], 'y', false); lay('Q');
  });

  q.shape([hair(0, 21), hair(26, 26), hair(41, 45), hair(41, 58), hair(30, 60, 2), hair(0, 50, 3), hair(-30, 60, 2), hair(-41, 58), hair(-41, 45), hair(-26, 26)], tone(99)); lay('o', 'h');
  lock([[30, 34], [38, 56], [35, 80], [35, 80], [29, 66], [20, 46]], 70); lock([[-30, 34], [-38, 56], [-34, 79], [-34, 79], [-29, 66], [-20, 46]], 70);
  lock([[18, 30], [31, 50], [27, 65], [27, 65], [17, 56], [8, 44]], 59); lock([[-20, 30], [-31, 50], [-24, 66], [-24, 66], [-16, 54], [-8, 44]], 59);
  lock([[-12, 30], [-18, 52], [-13, 63], [-13, 63], [-5, 54], [0, 40]], 57); lock([[12, 30], [17, 52], [13, 62], [13, 62], [4, 54], [0, 40]], 57);
  lock([[-7, 30], [-7, 54], [2, 67], [2, 67], [7, 52], [8, 30]], 59);
  // she has the pins on her left side
  for (const [x, y] of [[21, 50], [23, 56]] as const) { const [a, b] = hair(x, y, 6); q.limb([[Math.round(a) - 5, Math.round(b) + 2], [Math.round(a) + 5, Math.round(b) - 2]], 2, () => 'w'); lay('D'); }
  // the hair that was cut short under the band is darker
  q.shape([hair(-19, 26), hair(0, 22), hair(19, 26), hair(13, 32), hair(0, 30), hair(-13, 32)], (_x, y) => (y > 29 + sink ? 'H' : 'D')); lay();

  // the bow
  const b = Math.min(1, p.bow ?? 0), tip = (k: 1 | -1, x: number, y: number): Dot => [C + k * x - sway * 0.4, y + sink - b * (x / 26)];
  both((k) => { const w = k > 0 ? 1.08 : 1;
    q.shape([tip(k, 2, 24), tip(k, 10 * w, 8), tip(k, 22 * w, 1), tip(k, 31 * w, 5), tip(k, 30 * w, 16), tip(k, 18 * w, 25)], (x, y) => { const u = (x - C) * k; return u < 9 || y - sink + b > 19 - 0.1 * u || (u < 21 && Math.abs(y - sink - (24 - u * 0.65)) < 1) ? 'B' : 'b'; }); lay('o');
    for (const j of [0, 2, 4]) { const [x, y] = tip(k, 32 * w, 6 + j * 2); if (j !== 2 || k > 0) g.set(Math.round(x), Math.round(y), k > 0 ? 'o' : 'B'); } });
  q.shape([[C - 5, 18 + s], [C + 5, 18 + s], [C + 6, 27 + s], [C - 6, 27 + s]], (x) => (x > C + 1 ? 'B' : 'b')); lay('o');
  return g.rows();
}
