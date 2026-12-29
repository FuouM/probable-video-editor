// The instant photos of chorus 2 (_sleep-fall.ts): what Rin remembers. Each one comes loose in the middle of the spiral and floats to us as a
// real card in space, with a back and a thickness. How much of the card is there follows the depth of its NEAREST corner, as with the falling ceiling
// of "breaked_neuro" (`CeilingFall`), so it melts into the lens and never touches it.
import { abgr, blend } from '@pve/engine/dotpage';
import { cross3, dot3, type V3 } from '@pve/engine/puppet';
import { hash, hypot } from '@pve/engine/util';
import { perform, resident, type ActName } from './_people';
import { disc } from './_sleep-city';
import { Hand, W, clamp01, ramp, type P2 } from './_sleep-kit';
import type { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { DIVE, beatOf, camOf, sizeAt } from './_sleep-penrose';

const PW = 60, PH = 68, IN = { x: 4, y: 4, w: 52, h: 46 } as const;
const MUM = resident(31, { age: 'grown', hair: 'long', wear: 'dress', extra: [] }), DAD = resident(33, { age: 'grown', hair: 'short', wear: 'shirt', extra: [] }), PAL = resident(35, { age: 'child', hair: 'tail', wear: 'dress', extra: [] }), GRAN = resident(41, { age: 'grown', hair: 'bun', wear: 'apron', extra: ['glasses'] });
/** Rin as a small child: yellow hair, and the white ribbon. */
const SMALL = resident(32, { age: 'child', hair: 'bob', wear: 'dress', extra: [], colors: { hair: '#f0c860', skin: '#f8dfd2', coat: '#fff4dc', trim: '#f0a040' } });
function kid(p: Hand, x: number, y: number, a: ActName, way?: 'left' | 'right') { perform(p, x, y, SMALL, a, way); p.rect(x - 4, y - 25, 3, 3, '#ffffff'); p.rect(x + 2, y - 25, 3, 3, '#ffffff'); p.rect(x - 1, y - 23, 3, 2, '#e0e4f4'); }
/** What she remembers. Each picture is 52 x 46 dots, and its ground is at 40. */
const MEMORIES: readonly ((p: Hand) => void)[] = [
  (p) => { p.rect(0, 0, 52, 46, '#f0b878'); p.rect(0, 40, 52, 6, '#a86c4c'); for (let i = 0; i < 6; i++) p.poly([[i * 9, 0], [i * 9 + 8, 0], [i * 9 + 4, 6]], ['#e86c5c', '#5ca4b8', '#f8e0a0'][i % 3]!); perform(p, 11, 41, MUM, 'hum'); kid(p, 40, 41, 'cheer'); p.rect(15, 28, 20, 3, '#fff4e0'); p.rect(17, 31, 2, 10, '#7c4c38'); p.rect(31, 31, 2, 10, '#7c4c38'); p.rect(19, 21, 12, 7, '#fff0f0'); p.rect(19, 23, 12, 2, '#f08ca0'); for (let i = 0; i < 4; i++) { p.rect(20 + i * 3, 18, 1, 3, '#7cb0e0'); p.dot(20 + i * 3, 17, '#ffe080'); } },
  (p) => { p.rect(0, 0, 52, 20, '#8cd0f0'); p.rect(0, 18, 52, 12, '#3c94d0'); p.rect(0, 29, 52, 17, '#f4dca0'); disc(p, 42, 8, 5, '#fff4c0'); for (let i = 0; i < 6; i++) p.rect(i * 9, 21 + (i % 3) * 3, 6, 1, '#d8f4ff'); kid(p, 18, 42, 'hum'); p.rect(28, 36, 6, 6, '#e86c5c'); p.poly([[34, 43], [40, 33], [47, 43]], '#d8b870'); p.rect(38, 30, 1, 4, '#8c5c44'); p.poly([[39, 30], [44, 31], [39, 33]], '#e86c5c'); },
  (p) => { p.rect(0, 0, 52, 46, '#5c3c54'); p.rect(0, 40, 52, 6, '#3c2840'); p.rect(26, 14, 24, 27, '#30202c'); p.rect(24, 25, 26, 3, '#fff4e4'); p.rect(28, 16, 14, 7, '#fff4e4'); perform(p, 10, 41, GRAN, 'read', 'right', { sit: 8 }); kid(p, 21, 38, 'read', 'right'); p.poly([[20, 0], [32, 0], [48, 40], [6, 40]], '#5c3c54'); perform(p, 10, 41, GRAN, 'read', 'right', { sit: 8 }); p.rect(26, 14, 24, 27, '#30202c'); p.rect(24, 25, 26, 3, '#fff4e4'); p.rect(28, 16, 14, 7, '#fff4e4'); kid(p, 21, 38, 'read', 'right'); },
  (p) => { p.rect(0, 0, 52, 46, '#c4d8ec'); p.rect(0, 36, 52, 10, '#f8fcff'); for (let i = 0; i < 26; i++) p.dot(hash(i, 1) * 52, hash(i, 2) * 40, '#ffffff'); disc(p, 37, 34, 8, '#fdfeff'); disc(p, 37, 22, 6, '#fdfeff'); p.dot(35, 21, '#2c3050'); p.dot(39, 21, '#2c3050'); p.rect(36, 23, 4, 1, '#f09050'); p.rect(32, 26, 11, 2, '#e05c5c'); kid(p, 15, 41, 'wave'); },
  (p) => { p.rect(0, 0, 52, 46, '#a8d8b0'); p.rect(0, 0, 52, 18, '#c8ecf0'); for (let i = 0; i < 9; i++) disc(p, i * 7, 12 + (i % 3) * 2, 6, i % 2 ? '#f4b0c8' : '#f8c8d8'); p.rect(0, 38, 52, 8, '#7cb878'); perform(p, 14, 42, DAD, 'walk', 'right'); kid(p, 33, 42, 'wave'); p.rect(39, 25, 5, 10, '#c84c4c'); for (let i = 0; i < 12; i++) p.dot(hash(i, 5) * 52, hash(i, 6) * 40, '#ffe0ec'); },
  (p) => { p.rect(0, 0, 52, 46, '#ffd49c'); p.rect(0, 40, 52, 6, '#b87850'); p.rect(4, 6, 20, 18, '#fff4d8'); p.rect(13, 6, 2, 18, '#c88c60'); p.rect(27, 30, 20, 2, '#c88c60'); p.rect(29, 32, 2, 9, '#a86c4c'); p.rect(43, 32, 2, 9, '#a86c4c'); kid(p, 14, 42, 'hum'); p.spr(['o....o..', 'oaooao..', 'oaaaao..', 'okakao.o', 'oaaaaoao', '.oaaaaao', '.oaaaao.', '.oo.oo..'], { o: '#5c4038', a: '#fff0dc', k: '#2c2030' }, 38, 29); },
  (p) => { p.rect(0, 0, 52, 46, '#20264c'); for (let i = 0; i < 16; i++) p.dot(hash(i, 7) * 52, hash(i, 8) * 24, '#a8b8e8'); p.rect(0, 38, 52, 8, '#343c5c'); kid(p, 16, 42, 'read', 'right'); perform(p, 37, 42, PAL, 'read', 'left'); for (const x of [23, 30]) for (let i = 0; i < 10; i++) { const a = i * 0.628, r = 3 + (i % 3) * 2; p.dot(x + Math.cos(a) * r, 30 + Math.sin(a) * r, i % 2 ? '#ffe080' : '#ffffff'); } },
  (p) => { p.rect(0, 0, 52, 46, '#9cc8e8'); p.rect(0, 30, 52, 16, '#d8b888'); p.rect(8, 6, 2, 36, '#c85c4c'); p.rect(43, 6, 2, 36, '#c85c4c'); p.rect(8, 5, 37, 3, '#c85c4c'); for (const x of [19, 34]) { p.rect(x - 4, 8, 1, 26, '#7c7488'); p.rect(x + 4, 8, 1, 26, '#7c7488'); p.rect(x - 5, 34, 11, 2, '#7c4c38'); } kid(p, 19, 36, 'cheer'); perform(p, 34, 36, PAL, 'cheer'); },
  // the piano at home, a walk in the rain, a story before sleep, and a window of a train
  (p) => { p.rect(0, 0, 52, 46, '#f4d8b8'); p.rect(0, 40, 52, 6, '#a87058'); p.rect(27, 12, 22, 29, '#4c3044'); p.rect(25, 25, 24, 4, '#6c4458'); p.rect(25, 25, 14, 2, '#fff8ec'); p.rect(33, 15, 9, 7, '#fff8ec'); for (let i = 0; i < 3; i++) p.rect(35, 16 + i * 2, 5, 1, '#8c7c94'); p.rect(12, 35, 11, 2, '#8c5c44'); p.rect(14, 37, 1, 4, '#8c5c44'); p.rect(20, 37, 1, 4, '#8c5c44'); kid(p, 17, 38, 'hum', 'right'); for (const [x, y] of [[10, 9], [18, 5], [5, 15]] as const) { p.rect(x, y, 1, 5, '#e07c70'); p.rect(x - 2, y + 4, 3, 2, '#e07c70'); } },
  (p) => { p.rect(0, 0, 52, 46, '#8ca8cc'); p.rect(0, 38, 52, 8, '#6c84b0'); for (let i = 0; i < 34; i++) p.rect(hash(i, 11) * 52, hash(i, 12) * 40, 1, 3, '#c8dcf4'); perform(p, 18, 42, MUM, 'walk', 'right'); kid(p, 34, 42, 'walk', 'right'); disc(p, 25, 10, 15, '#e8646c'); p.rect(8, 11, 36, 15, '#8ca8cc'); perform(p, 18, 42, MUM, 'walk', 'right'); kid(p, 34, 42, 'walk', 'right'); p.rect(25, 10, 1, 18, '#5c4458'); p.rect(4, 43, 44, 1, '#a8c0e4'); },
  (p) => { p.rect(0, 0, 52, 46, '#3c3468'); p.rect(4, 5, 14, 14, '#1c2450'); disc(p, 13, 10, 3, '#fff0b8'); p.rect(10, 5, 1, 14, '#6c5c98'); disc(p, 42, 18, 9, '#6c5480'); p.rect(38, 13, 8, 6, '#ffe09c'); p.rect(41, 19, 2, 12, '#8c6c5c'); p.rect(6, 30, 32, 12, '#7c98dc'); p.rect(6, 26, 4, 18, '#8c5c54'); p.rect(10, 26, 10, 6, '#f4f0ff'); disc(p, 16, 25, 4, '#f0c860'); p.rect(14, 25, 5, 3, '#f8dfd2'); p.rect(13, 20, 2, 2, '#ffffff'); p.rect(17, 20, 2, 2, '#ffffff'); disc(p, 27, 27, 3, '#c89468'); p.dot(25, 24, '#c89468'); p.dot(29, 24, '#c89468'); for (let i = 0; i < 5; i++) p.rect(12 + i * 5, 35 + (i & 1) * 3, 2, 2, '#ffe8a0'); },
  (p) => { p.rect(0, 0, 52, 46, '#5c8c84'); p.rect(4, 4, 44, 24, '#ffd0a0'); p.rect(4, 17, 44, 11, '#6c94b8'); disc(p, 34, 16, 5, '#fff4d0'); p.rect(4, 17, 44, 2, '#e8a88c'); for (let i = 0; i < 5; i++) p.rect(6 + i * 9, 21 + (i & 1) * 2, 6, 1, '#c8e0ec'); p.rect(25, 4, 2, 24, '#e8f0e4'); p.rect(0, 34, 52, 12, '#b8505c'); kid(p, 17, 42, 'hum', 'right'); perform(p, 35, 43, GRAN, 'hum', 'left'); },
];
/** A photo in more than one size, each half as large as the one before it. A small card takes the size that fits, so that it does not flicker. */
interface Page { w: number; h: number; d: Uint32Array }
function half(a: Page): Page {
  const w = a.w >> 1, h = a.h >> 1, d = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 2, g = 2, b = 2; for (const i of [0, 1, a.w, a.w + 1]) { const v = a.d[y * 2 * a.w + x * 2 + i]!; r += v & 255; g += (v >> 8) & 255; b += (v >> 16) & 255; } d[y * w + x] = (0xff000000 | ((b >> 2) << 16) | ((g >> 2) << 8) | (r >> 2)) >>> 0; } return { w, h, d };
}
let photos: Page[][] = [];
/** Draws all photos once. */
export function develop(p: Hand) {
  photos = MEMORIES.map((draw, n) => {
    p.t = n; p.dots.fill(0); p.rect(0, 0, PW, PH, '#fdf8ec'); p.rect(0, PH - 3, PW, 3, '#d0c8d8'); p.within(IN.x, IN.y, IN.w, IN.h, () => draw(p)); for (let i = 0; i < 4; i++) p.rect(14 + i * 8 + hash(n, i) * 3, 57 + hash(n, i, 1) * 3, 4 + hash(n, i, 2) * 3, 1, '#7c84b4');
    const all: Page[] = [{ w: PW, h: PH, d: Uint32Array.from({ length: PW * PH }, (_, i) => p.dots[((i / PW) | 0) * W + (i % PW)]!) }]; while (all.length < 4) all.push(half(all.at(-1)!)); return all;
  });
}

/** Dots from the eye to the page: at the depth 1 a dot of the photo is a dot of the page. The eye looks at the middle of the page. */
const LENS = 150, VX = 160, VY = 90, LENS2 = LENS * 2;
/** Half the thickness of the paper, in the units of the depth. */
const THICK = 0.011, SIDE = abgr('#aab0dc'), SIDE_LOW = abgr('#6c74b8'), BACK = abgr('#4c4a72'), BACK_RIM = abgr('#f4f0ec'), WHITE = abgr('#ffffff'), DIM = abgr('#39408c'), LINE = abgr('#4c5898');
/** From where the light comes: over the left shoulder of the eye. */
const LIGHT: V3 = [-0.42, -0.62, -0.66];
/** For each column of half dots, where a quarter of a half dot to its left and to its right is for the eye. */
const EYE_L = Float64Array.from({ length: W2 }, (_, x) => (x + 0.25 - VX * 2) / LENS2), EYE_R = Float64Array.from({ length: W2 }, (_, x) => (x + 0.75 - VX * 2) / LENS2);
const table = new Uint32Array(W2 * H2), seen = new Uint32Array(PW * PH), QUARTERS: readonly P2[] = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
/** A card with its middle at `c` (depth in c[2]), turned by `yaw`, `pitch` and `roll`. It has a picture, a back and a thickness, and it takes the light as
 *  it turns: a real thing in the space of the triangle (the director). It is drawn in half dots on a table of its own, and then it
 *  goes on the page as thick as `there`. The two pages must have the same picture before (`flush`). The line round it is always one dot thick, and it comes slowly while the card is small, so that it does not pop in (the director). */
function card(p: Hand, half: HalfDots, n: number, c: V3, yaw: number, pitch: number, roll: number) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)], turn = (x: number, y: number): V3 => { const X = x * cr - y * sr, Y = x * sr + y * cr, z = Y * sp; return [X * cy + z * sy, Y * cp, z * cy - X * sy]; };
  const U = turn(1, 0), V = turn(0, 1), N0 = cross3(U, V), front = dot3(c, N0) > 0, N: V3 = front ? N0 : [-N0[0], -N0[1], -N0[2]], w = PW / LENS / 2, h = PH / LENS / 2;
  // `N` goes away from us, so the side that we see is at -THICK, and the other one at +THICK
  const corner = (a: number, b: number, k: number): V3 => [c[0] + U[0] * a + V[0] * b + N[0] * k, c[1] + U[1] * a + V[1] * b + N[1] * k, c[2] + U[2] * a + V[2] * b + N[2] * k], ends = [[-w, -h], [w, -h], [w, h], [-w, h]] as const, near4 = ends.map(([a, b]) => corner(a, b, -THICK)), far4 = ends.map(([a, b]) => corner(a, b, THICK)), all = [...near4, ...far4];
  const near = Math.min(...all.map((q) => q[2])), there = Math.round(clamp01((near - 0.2) / 0.32) * 16) * 2; if (there <= 0) return; const flat = (q: V3): P2 => [VX * 2 + (LENS2 * q[0]) / q[2], VY * 2 + (LENS2 * q[1]) / q[2]], pts = all.map(flat), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W2, Math.ceil(Math.max(...xs)) + 1), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H2, Math.ceil(Math.max(...ys)) + 1); if (x0 >= x1 || y0 >= y1) return;
  const d = table; for (let y = y0; y < y1; y++) d.fill(0, y * W2 + x0, y * W2 + x1);
  // the four sides of the paper: only those that look to us. A side in the light is brighter
  for (let i = 0; i < 4; i++) { const a = near4[i]!, b = near4[(i + 1) % 4]!, out: V3 = i === 0 ? [-V[0], -V[1], -V[2]] : i === 1 ? U : i === 2 ? V : [-U[0], -U[1], -U[2]]; if (dot3(a, out) >= 0) continue; quad(d, [flat(a), flat(b), flat(far4[(i + 1) % 4]!), flat(far4[i]!)], dot3(out, LIGHT) > 0 ? SIDE : SIDE_LOW, x0, y0, x1, y1); }
  const level = Math.max(0, Math.min(3, Math.floor(Math.log2(c[2] / 2)))), fine = c[2] > 1.1, page = photos[n]![level]!, k = dot3(near4[0]!, N), fx = (page.w * LENS) / PW, fy = (page.h * LENS) / PH, lit = dot3([-N[0], -N[1], -N[2]], LIGHT) * -1, shade = Math.round(clamp01(0.62 + lit * 0.5) * 13), shine = PW * (0.5 + yaw * 1.1 + pitch * 0.6);
  const [c1, c2, c3] = c, [n1, n2, n3] = N, [u1, u2, u3] = U, [v1, v2, v3] = V, { w: pw, h: ph, d: from } = page;
  // the picture that we see, with the shine on it, or the back of an instant photo: a dark square in a white edge
  for (let b = 0, i = 0; b < ph; b++) for (let a = 0; a < pw; a++, i++) {
    const A = (a * PW) / pw, B = (b * PH) / ph, inside = A >= IN.x && B >= IN.y && A < IN.x + IN.w && B < IN.y + IN.h; if (!front) { seen[i] = inside ? BACK : BACK_RIM; continue; }
    const s = A + B * 0.45 - shine; seen[i] = inside && ((s > 0 && s < 7) || (s > 10 && s < 13)) ? blend(from[i]!, WHITE, 9) : from[i]!;
  }
  /** Where a point of the page is on the picture, in dots of the picture. */
  const spot = (x: number, y: number): P2 => { const X = (x - VX * 2) / LENS2, Y = (y - VY * 2) / LENS2, m = k / (X * n1 + Y * n2 + n3), q0 = X * m - c1, q1 = Y * m - c2, q2 = m - c3; return [(q0 * u1 + q1 * u2 + q2 * u3) * fx + pw / 2, (q0 * v1 + q1 * v2 + q2 * v3) * fy + ph / 2]; };
  // how far a quarter of a half dot goes on the picture at most. A half dot that is further than this from the edge of its dot of the picture has one colour, so it needs no more points
  let slackA = 0, slackB = 0; if (fine) for (let q = 0; q < 4; q++) { const [x, y] = pts[q]!, [a, b] = spot(x, y); for (const [g, h] of QUARTERS) { const [c, d] = spot(x + g, y + h); slackA = Math.max(slackA, Math.abs(c - a) * 1.3); slackB = Math.max(slackB, Math.abs(d - b) * 1.3); } }
  for (let y = y0; y < y1; y++) {
    const Y = (y + 0.5 - VY * 2) / LENS2, Yn = Y * n2, Yt = (y + 0.25 - VY * 2) / LENS2, Yb = (y + 0.75 - VY * 2) / LENS2;
    for (let x = x0, o = y * W2 + x0; x < x1; x++, o++) {
      const X = (x + 0.5 - VX * 2) / LENS2, m = k / (X * n1 + Yn + n3); if (m <= 0) continue; const q0 = X * m - c1, q1 = Y * m - c2, q2 = m - c3, sa = (q0 * u1 + q1 * u2 + q2 * u3) * fx + pw / 2; if (!(sa >= 0 && sa < pw)) continue; const sb = (q0 * v1 + q1 * v2 + q2 * v3) * fy + ph / 2; if (!(sb >= 0 && sb < ph)) continue;
      const a = Math.floor(sa), b = Math.floor(sb), ga = sa - a, gb = sb - b; let v = seen[b * pw + a]!;
      if (fine && (ga <= slackA || ga >= 1 - slackA || gb <= slackB || gb >= 1 - slackB)) {
        let R = 0, G = 0, B = 0; for (let i = 0; i < 4; i++) {
          const X4 = i & 1 ? EYE_R[x]! : EYE_L[x]!, Y4 = i & 2 ? Yb : Yt, m4 = k / (X4 * n1 + Y4 * n2 + n3), p0 = X4 * m4 - c1, p1 = Y4 * m4 - c2, p2 = m4 - c3, a4 = Math.floor((p0 * u1 + p1 * u2 + p2 * u3) * fx + pw / 2), b4 = Math.floor((p0 * v1 + p1 * v2 + p2 * v3) * fy + ph / 2), e = m4 > 0 && a4 >= 0 && a4 < pw && b4 >= 0 && b4 < ph ? seen[b4 * pw + a4]! : v;
          R += e & 255; G += (e >> 8) & 255; B += (e >> 16) & 255;
        } v = (0xff000000 | ((B >> 2) << 16) | ((G >> 2) << 8) | (R >> 2)) >>> 0;
      }
      d[o] = shade ? blend(v, DIM, shade) : v;
    }
  }
  // the line: all dots of the card that are less than one dot from its outside
  const dark = Math.round(32 * ramp(1 / c[2], 0.12, 0.6)), out = half.dots, free = (x: number, y: number) => x >= x0 && x < x1 && y >= y0 && y < y1 ? !d[y * W2 + x] : x >= 0 && y >= 0 && x < W2 && y < H2, line = shade ? blend(LINE, DIM, shade) : LINE;
  for (let y = y0; y < y1; y++) for (let x = x0, i = y * W2 + x0; x < x1; x++, i++) {
    let v = d[i]!; if (!v) continue;
    if (dark && (x >= x0 + 2 && x < x1 - 2 && y >= y0 + 2 && y < y1 - 2 ? !d[i - 1] || !d[i + 1] || !d[i - W2] || !d[i + W2] || !d[i - 2] || !d[i + 2] || !d[i - 2 * W2] || !d[i + 2 * W2] : free(x - 1, y) || free(x + 1, y) || free(x, y - 1) || free(x, y + 1) || free(x - 2, y) || free(x + 2, y) || free(x, y - 2) || free(x, y + 2))) v = blend(v, line, dark);
    out[i] = there >= 32 ? v : blend(out[i]!, v, there);
  }
  half.coarse(p.dots, x0, y0, x1, y1);
}
/** A flat side with four corners. */
function quad(d: Uint32Array, q: readonly P2[], ink: number, x0: number, y0: number, x1: number, y1: number) {
  const top = Math.max(y0, Math.floor(Math.min(...q.map((a) => a[1])))), low = Math.min(y1 - 1, Math.ceil(Math.max(...q.map((a) => a[1]))));
  for (let y = top; y <= low; y++) { let l = 1e9, r = -1e9; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i]!, [bx, by] = q[(i + 1) % 4]!, lo = Math.max(y, Math.min(ay, by)), hi = Math.min(y + 1, Math.max(ay, by)); if (lo > hi) continue; for (const e of [lo, hi]) { const x = ay === by ? ax : ax + ((bx - ax) * (e - ay)) / (by - ay); l = Math.min(l, x); r = Math.max(r, x); if (ay === by) { l = Math.min(l, bx); r = Math.max(r, bx); } } } for (let x = Math.max(x0, Math.floor(l)); x < Math.min(x1, Math.max(r, Math.floor(l) + 1)); x++) d[y * W2 + x] = ink; }
}

/** The photos hang in the open middle of the spiral, each at its own place: `deep` is how far down, (x, y) how far from the middle, in dots when it is as
 *  large as it was drawn. The view comes to them as it comes to the beams, so they float up and past us in the same space (the director). There is one for each
 *  beam at first. Under the leap there are more and more of them. While the two run, none is at the bottom, where the words are. */
const FAR = 9, LEAP = camOf(DIVE), END = camOf(57);
interface Photo { deep: number; n: number; x: number; y: number; yaw: number; pitch: number; roll: number; over: number }
/** In the fall the photos take turns between the four corners, so two that are near do not lie over each other (the director). */
const CORNERS = [-0.25, 0.75, -0.75, 0.25].map((v) => v * Math.PI);
const PHOTOS: readonly Photo[] = (() => {
  const out: Photo[] = []; for (let deep = -1, i = 0; deep < END; i++) {
    const under = clamp01((deep - LEAP - 2) / (END - LEAP)), wild = deep > LEAP + 4, side = i & 1 ? 1 : -1, a = wild ? CORNERS[i & 3]! + 0.5 * (hash(i, 96) - 0.5) : -Math.PI / 2 + side * ((i & 2 ? 0.35 : 1.4) + 0.1 * hash(i, 96)), r = wild ? 84 + 26 * hash(i, 94) : 84 + 22 * hash(i, 94);
    out.push({ deep, n: (i * 5) % MEMORIES.length, x: Math.cos(a) * r * 1.3, y: Math.sin(a) * r * 0.84, yaw: side * (0.2 + 0.2 * hash(i, 97)), pitch: (hash(i, 98) - 0.4) * 0.3, roll: side * (0.06 + 0.2 * hash(i, 99)), over: side * (1 + 0.8 * hash(i, 95)) }); deep += 1.25 - 0.6 * under;
  } return out;
})();
/** How far away the two are, as a photo that is drawn at this part of its size. What is nearer goes in front of them. */
const THEIRS = 1.2;
/** A knock: when one of the two runs or falls into a photo, the photo gets a push away from her and a spin (the director: they must not go through it). All knocks
 *  are worked out once, before the first frame, so a frame is a function of its time alone. (x, y) is the way, in dots of the photo as it was drawn. */
interface Knock { t: number; x: number; y: number; spin: number; /** Where it was on the page. */ at: P2 }
const knocks: Knock[][] = PHOTOS.map(() => []), HARD = 22, gave = (s: number) => (s <= 0 ? 0 : 1 - Math.exp(-s * HARD));
function moved(i: number, t: number): { x: number; y: number; spin: number } { const f = PHOTOS[i]!; let { x, y } = f, spin = 0; for (const k of knocks[i]!) { const g = gave(t - k.t); x += k.x * g; y += k.y * g; spin += k.spin * (g + 0.06 * Math.max(0, t - k.t)); } return { x, y, spin }; }
/** A body on the page: some points from her feet to her head. */
export type Body = readonly P2[];
/** How far a body is from the paper of a photo, in dots of the page: 0 or less is a touch. A photo starts to move EARLY seconds before that, as the air in front of her pushes it. The photo is `1 / z` as large as it was drawn. */
const THICKNESS = 9, EARLY = 0.08;
function gap(body: Body, x: number, y: number, z: number, roll: number): number { const c = Math.cos(roll), s = Math.sin(roll); let least = 1e9; for (const [a, b] of body) { const u = Math.abs((a - x) * c + (b - y) * s) - PW / 2 / z, v = Math.abs((b - y) * c - (a - x) * s) - PH / 2 / z, d = hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)); if (d < least) least = d; } return least - THICKNESS; }
/** How a photo turns on its way (the director: not all in the same way). Each has one of five ways, and none has the way of the one before it: a leaf that rocks, a
 *  somersault, a turntable that shows its back, a wheel, and a twirl over one corner. `u` is how far away it is (0 where it is as large as it was drawn), and
 *  there each of them slows down and looks to us, so that we see the picture. */
function turned(i: number, u: number, spin: number): { yaw: number; pitch: number; roll: number } {
  const f = PHOTOS[i]!, way = (i * 2 + Math.floor(i / 5)) % 5, s = Math.sign(f.over), g = ((u * Math.abs(u)) / (Math.abs(u) + 0.45)) * Math.abs(f.over), own = hash(i, 92) * 6.3; let { yaw, pitch, roll } = f;
  if (way === 0) { const a = 3.4 * u + own; yaw += 0.65 * Math.sin(a); roll += 0.42 * Math.sin(a + 1.3); pitch += 0.3 * Math.cos(a); }
  else if (way === 1) { pitch += s * 2.3 * g; roll -= 0.25 * u; }
  else if (way === 2) { yaw += s * 2.5 * g; pitch += 0.25 * u; }
  else if (way === 3) { roll += s * 1.7 * g; yaw += 0.35 * u; }
  else { yaw += s * 1.4 * g; pitch -= 1.2 * g; roll += s * 0.8 * g; }
  return { yaw: yaw + 0.7 * spin * (way === 2 ? 1.6 : 1), pitch: pitch + (way === 1 ? 0.9 * spin : 0.4 * Math.abs(spin)), roll: roll + spin };
}
/** The photo `i` at the time `t`: where it is on the page, how far away, and how it is turned. */
function placed(i: number, t: number, [ex, ey]: P2, zoom: number) { const f = PHOTOS[i]!, z = 1 / (sizeAt(beatOf(t), f.deep) * zoom), u = Math.log(z), now = moved(i, t); return { z, u, x: ex + now.x / z, y: ey + now.y / z, ...turned(i, u, now.spin) }; }
/** While they run, a photo gets out of the way as soon as it is in their part of the picture. In the fall, only when it is as near as they are. */
const reach = (t: number) => (beatOf(t) < DIVE ? 4 : 3);
/** `bodies` gives the two at a time, the middle of the spiral, and how near the view is. */
export function settle(from: number, to: number, bodies: (t: number) => { both: readonly Body[]; mid: P2; zoom: number }) {
  for (const k of knocks) k.length = 0;
  for (let t = from; t < to; t += 1 / 60) { const { both, mid, zoom } = bodies(t); PHOTOS.forEach((_f, i) => {
    const q = placed(i, t, mid, zoom); if (q.z > reach(t) || q.z < 0.8) return;
    both.forEach((body, who) => {
      const last = knocks[i]!.at(-1); if ((last && t - last.t < 0.1) || gap(body, q.x, q.y, q.z, q.roll) > 0) return; const [a, c] = body[body.length >> 1]!, far = hypot(q.x - a, q.y - c) || 1;
      // away from her, and a bit outward: there it has room, and it is clear of her when it comes past
      let dx = (q.x - a) / far + (0.5 * (q.x - mid[0])) / 60, dy = (q.y - c) / far + (0.5 * (q.y - mid[1])) / 60; const long = hypot(dx, dy) || 1; dx /= long; dy /= long; const push = Math.max(16, 50 + 34 * q.z - far * q.z);
      knocks[i]!.push({ t: t - EARLY, x: dx * push, y: dy * push, spin: (dx * (who ? 1 : -1) > 0 ? 1 : -1) * (last ? 0.2 : 0.5 + 0.4 * hash(i, 93)), at: [a + dx * 14, c + dy * 14] });
    });
  }); }
}
/** The two pages must have the same picture before (`flush`). The photos round `mid`, the middle of the spiral: the ones behind the two, or with `near` the ones that have come past them. */
export function flights(p: Hand, half: HalfDots, t: number, near: boolean, [ex, ey]: P2, zoom: number) {
  for (let i = PHOTOS.length - 1; i >= 0; i--) {
    const f = PHOTOS[i]!, { z, x, y, yaw, pitch, roll } = placed(i, t, [ex, ey], zoom); if (z > FAR || z < 0.2 || z < THEIRS !== near) continue;
    const grows = z / clamp01(ramp(FAR - z, 0, 2) + 0.08);
    card(p, half, f.n, [((x - VX) * grows) / LENS, ((y - VY) * grows) / LENS, grows], yaw, pitch, roll);
  }
  if (near) for (const list of knocks) for (const k of list) { const s = t - k.t; if (s >= 0 && s < 0.3) for (let i = 0; i < 6; i++) { const a = i * 1.047 + k.t, r = 3 + 60 * s; p.rect(k.at[0] + Math.cos(a) * r, k.at[1] + Math.sin(a) * r, s < 0.15 ? 2 : 1, s < 0.15 ? 2 : 1, i & 1 ? '#ffd070' : '#ffffff'); } }
}
