// "Sleep", 4:57 to 5:15: what lives round the houses and the round world, in dots of the picture: the sky with the sun, the moon and the stars, the clouds that go
// round the world, the words of line 55, a train, balloons, birds, and the paper plane that flies in front of us on the way home.
// A thing has its place in the world (`onBall`), so it goes the same way as the pages of the ball when the view moves.
import { abgr, blend } from '@pve/engine/dotpage';
import { bird } from './_hand-life';
import { disc } from './_sleep-city';
import { PATH, BACK, CRASH, DOOR, HOUSE, ballIn, onBall, seen, viewAt, type View } from './_sleep-world-view';
import { CITY, GROUND, R, RAIL, TRACK, type Globe } from './_sleep-world-globe';
import { H, W, clamp01, dither, hash, held, jolt, lerp, mix, ramp, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { HERS, windowOf } from './_sleep-morning-house';
import { MAKERS, SONG, TITLE, banner } from './_sleep-credits';
import type { V3 } from '@pve/engine/puppet';
import { INTO, along, flies, roomWay, sizeOf } from './_sleep-plane';
import { english } from './_sleep-type';
import { hypot } from '@pve/engine/util';

const TAU = Math.PI * 2, LINE = 55, [HX, HY] = windowOf(HERS);
/** How far the view is out: 0 at the houses, 1 when the whole ball is there. */
const outOf = (s: number) => soft(ramp(-Math.log(s), -Math.log(0.022), -Math.log(0.0046)));

// ---- the sky ------------------------------------------------------------------------------------------------------------------------
/** The colour between two dots. `blend` has 32 steps, and on the whole sky one sees each of them. */
const between = (a: number, b: number, u: number) => { let c = 0xff000000; for (let i = 0; i < 24; i += 8) c |= Math.round(lerp((a >> i) & 255, (b >> i) & 255, u)) << i; return c >>> 0; };
const pack = (...c: string[]) => c.map(abgr), DAWN = pack('#6ca4e4', '#88bcf0', '#a8d0f4', '#c8e0f0', '#ecead8', '#fce0b4', '#fccc9c', '#f8b494'), SPACE = pack('#141a48', '#1e2860', '#30407c', '#50589c', '#8470b0', '#c490b4', '#f4b8a8', '#ffe0ac'), DAY = pack('#5ca8ec', '#70b6f2', '#88c6f6', '#a2d4f8', '#bae2fa', '#d0ecfa', '#e4f4f8', '#f4f8ec'), HIGH = pack('#1c3c88', '#28529c', '#3a6cb4', '#5488c8', '#78a8dc', '#a0c8ec', '#c8e2f4', '#f0f4e4');
/** The light of the sun in the sky, from the distance to it. */
const NEAR_SUN = Float32Array.from({ length: 420 }, (_, d) => 7.4 * Math.exp(-d / 62)), LOW_SUN = Float32Array.from({ length: 420 }, (_, d) => 2.6 * Math.exp(-d / 46));
/** Where the sun is at a time. It is so far away that the zoom does not move it (the director: it moved around a lot): it comes up behind the city, and goes up a
 *  little to the right, slowly, with no turn. The houses and the ball come before it and leave it free again. */
const SUN = PATH([[300, 205, 109], [303, 208, 103], [305, 210, 98], [307, 215, 90], [309, 233, 68], [311, 255, 44], [313.6, 273, 25], [316, 280, 16]]);
const sunIn = (t: number): { x: number; y: number; r: number } => { const [x, y] = SUN(Math.log(t)); return { x, y, r: 12 }; };
export function sky(p: Hand, v: View, t: number) {
  p.t = t; const far = outOf(v.s), late = soft(ramp(t, 307.3, 309)), sun = sunIn(t), d = p.dots, ink = DAWN.map((c, i) => between(between(c, DAY[i]!, late), between(SPACE[i]!, HIGH[i]!, late), far)), low = lerp(132, 172, ramp(-Math.log(v.s), -Math.log(0.05), -Math.log(0.013)));
  for (let y = 0, i = 0; y < H; y++) { const deep = (y / low) * 7 * (1 - far) + far * 0.5, dy = (y - sun.y) ** 2; for (let x = 0; x < W; x++, i++) { const q = Math.min(419, Math.sqrt((x - sun.x) ** 2 + dy)) | 0, k = Math.min(6.99, deep + NEAR_SUN[q]! * far * (1 - 0.35 * late) + LOW_SUN[q]! * (1 - far)), n = k | 0; d[i] = ink[dither(x, y, k - n) ? n + 1 : n]!; } }
  const ball = ballIn(v);
  if (far > 0.02) { // the stars are far behind the ball, so they move less than it
    for (let i = 0; i < 92; i++) { const m = hash(i, 63), g = 1 + 0.35 * (1 - far), x = 160 + (hash(i, 61) * 340 - 170) * g, y = 90 + (hash(i, 62) * 196 - 98) * g; if (hash(i, 64) > far * 1.4 * (1 - 0.55 * late) || hypot(x - sun.x, y - sun.y) < 46) continue; const c = Math.floor(t * 1.5 + m * 9) % 6 === 0 ? '#8c9cd8' : m > 0.5 ? '#ffffff' : '#c8d8ff'; p.dot(x, y, c); if (m > 0.88) p.cross(x, y, 1, '#8ca0e0'); }
    // the moon, and the side of it that the sun shines on
    const g = 1 + 1.6 * (1 - far), mx = 160 + (50 - 160) * g, my = 90 + (104 - 90) * g - 6 * ramp(t, 306, 309), r = 12, L = Math.atan2(sun.y - my, sun.x - mx), [cx, cy] = [Math.cos(L), Math.sin(L)], dark = ['#48508c', '#3c4480'].map((c) => mix(c, '#6c94cc', late));
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const f = hypot(i, j); if (f > r + 0.2) continue; const lit = i * cx + j * cy > -Math.sqrt(Math.max(0, r * r - (i * cy - j * cx) ** 2)) * 0.25, hole = [[-4, -3, 3], [3, 4, 3.4], [5, -4, 2], [-3, 6, 2]].some(([a1, b1, r1]) => hypot(i - a1!, j - b1!) < r1!); p.dot(mx + i, my + j, lit ? (hole ? '#dcd4e4' : f > r - 1 ? '#fff0d0' : '#fffaf0') : dark[hole ? 1 : 0]!); }
    // the air round the ball
    if (ball.r < 260) { const air = between(abgr('#8cb8ff'), abgr('#a8dcff'), late), wide = 5 + ball.r * 0.05; p.each(0, 0, W, H, (o, x, y) => { const e = hypot(x + 0.5 - ball.x, y + 0.5 - ball.y) - ball.r; if (e < -2 || e > wide) return o; const k = (1 - e / wide) ** 1.5 * 6 * far, n = k | 0; return blend(o, air, (n + (dither(x, y, k - n) ? 1 : 0)) * 4); }); }
  }
  const { x, y, r } = sun, white = abgr('#ffffff'), warm = abgr('#fff0b0'), s = held(t, 12); for (let i = 0; i < 12; i++) { const a1 = (i / 12) * TAU + s * 0.06, long = (i & 1 ? 25 : 32) + 3 * Math.sin(s * 1.6 + i * 2.1); for (let q = r + 5; q < long; q++) { const X = Math.round(x + Math.cos(a1) * q), Y = Math.round(y + Math.sin(a1) * q), w = 1.6 * (1 - (q - r) / 24); p.each(X, Y, w > 0.8 ? 2 : 1, w > 0.8 ? 2 : 1, (o) => blend(o, warm, 15)); } }
  p.each(x - r - 3, y - r - 3, r * 2 + 7, r * 2 + 7, (o, i, j) => { const f = hypot(i - Math.round(x), j - Math.round(y)); return f < r - 1 ? white : f < r + 0.5 ? warm : f < r + 3 && dither(i, j, 0.5) ? warm : o; });
}

// ---- the clouds of the round world ----------------------------------------------------------------------------------------------------------
/** A cloud with a flat foot, turned by `a`. Its foot is at (x, y), and `w` is how wide it is. The sun comes from the right and a little from below. */
function cloud(p: Hand, x: number, y: number, w: number, a: number, seed: number, late: number) {
  if (x < -w || x > W + w || y < -w || y > H + w) return; if (w < 3) return; const n = 5, c = Math.cos(a), s = Math.sin(a), balls = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return [(u - 0.5) * w * 0.8, w * (0.07 + 0.11 * Math.sin(u * Math.PI) * (0.6 + 0.6 * hash(i, seed)))] as const; }), high = w * 0.3, r = Math.ceil(w * 0.55), top = '#ffffff', mid = mix('#fbe4e8', '#ffffff', late * 0.7), foot = mix('#f0b4b4', '#cce0f4', late), gold = mix('#ffd8a0', '#e8f2fc', late);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u = i * c + j * s, h = i * s - j * c; if (h < 0 || h > high) continue; let near = 9; for (const [bx, br] of balls) near = Math.min(near, hypot(u - bx, h - br * 0.55) / br); if (near > 1) continue; p.dot(Math.round(x) + i, Math.round(y) + j, w > 13 && h < w * 0.028 + 0.9 ? foot : h < w * 0.065 + 1.2 ? (u > 0 ? gold : mid) : near > 0.82 && u < -w * 0.1 ? mid : top); }
}
/** (From far they are a little larger, so that they are still clouds.) Where they start on their way round the ball, how high they are, how wide, and if they go behind the ball. The last ones are over the sea in front of us. */
const CLOUDS = [[-0.42, 2150, 0, 1900], [-0.13, 2700, 0, 1500], [0.19, 2300, 0, 2100], [0.55, 2900, 0, 1700], [0.98, 1900, 0, 2300], [-0.86, 2300, 0, 2500], [-1.35, 1700, 0, 2300], [1.5, 2200, 0, 2600], [2.1, 1900, 0, 2400], [-2, 2100, 0, 2700], [-0.75, 900, 5200, 2600], [0.12, 900, 6600, 3000], [0.9, 900, 7400, 2800], [-1.7, 900, 7600, 3000], [2, 900, 5600, 2600]] as const;
export function clouds(p: Hand, v: View, t: number) {
  if (v.s > 0.1) return; const late = soft(ramp(t, 307.3, 309)), grow = 1 + 1.1 * outOf(v.s); CLOUDS.forEach(([a, up, d, w], i) => { const x = (a + (t - 304) * (d ? 0.035 : 0.022)) * R, [X, Y] = onBall(v, x, d, up); cloud(p, X, Y, w * v.s * grow, (x / R) * (d ? 0.25 : 1), i, late); });
}

// ---- the city lives ---------------------------------------------------------------------------------------------------------------------------
/** What stands before the railway, on the page of the city: 1 is a dot that hides a train. */
let cover: Uint8Array | null = null;
export const warmLife = (g: Globe) => { cover = g.cover; };
/** A train on the arches. `x` is where its front is, and `way` is 1 to the right. */
function train(p: Hand, v: View, x: number, way: 1 | -1, c: string) {
  if (v.s < 0.025) return; // with less than 3 dots it has no windows and is only a line (the director: it looks odd)
  const long = 1650, n = Math.ceil(long * v.s * 1.3), high = Math.max(1, Math.round(100 * v.s)); for (let i = 0; i <= n; i++) {
    const u = (i / n) * long, X = x - way * u; if (Math.abs(X) > 6500) continue; const [a, b] = onBall(v, X, TRACK, RAIL), car = (u % 330) / 330, gap = car > 0.95; for (let j = 0; j < high; j++) {
      const px = Math.round(a), py = Math.round(b) - 1 - j, q = seenBack(v, px + 0.5, py + 0.5), cx = Math.floor((q[0] - GROUND.x) * CITY.s + CITY.cx), cy = Math.floor((q[1] - GROUND.y - R) * CITY.s + CITY.cy); if (cx >= 0 && cy >= 0 && cx < CITY.w && cy < CITY.h && cover![cy * CITY.w + cx]) continue;
      const h = j / high; if (gap && h > 0.3) continue; p.dot(px, py, gap ? '#4c3c5c' : h >= 0.78 ? '#ffffff' : h >= 0.4 && high > 2 ? (((u % 110) / 110) < 0.62 ? '#5c84b4' : '#ffffff') : (high > 2 ? h < 0.26 : high === 2 && !j) ? c : u < 60 ? '#ffe08c' : '#f4f0f8');
    } }
}
const seenBack = (v: View, x: number, y: number): P2 => [v.x + (x - 160) / v.s, v.y + (y - 90) / v.s];
function balloon(p: Hand, x: number, y: number, h: number, c: readonly [string, string, string]) {
  const r = h * 0.4; if (r < 1.2) { p.rect(x, y - 2, 2, 2, c[0]); return; } for (let j = -Math.ceil(r); j <= r * 1.35; j++) { const k = j < 0 ? 1 - (j / r) ** 2 : 1 - (j / (r * 1.4)) ** 2, half = r * Math.sqrt(Math.max(0, k)); if (j > r * 1.05) continue; for (let i = -Math.round(half); i <= Math.round(half); i++) { const u = i / Math.max(1, half); p.dot(x + i, y - h * 0.6 + j, Math.abs(u) < 0.22 ? c[1] : u > 0.62 ? c[2] : Math.abs(u) < 0.6 ? c[0] : c[1]); } }
  const b = Math.max(2, Math.round(h * 0.13)); if (h > 9) { p.line(x - r * 0.4, y - h * 0.18, x - b / 2, y, '#8c6478'); p.line(x + r * 0.4, y - h * 0.18, x + b / 2 - 1, y, '#8c6478'); } p.rect(x - b / 2, y - 1, b, b, '#a86c4c');
}
/** A thick bunch of round balloons, as the one that lifts the house in "Up" (the director). Its strings run together at (x, y), and `k` is its size. */
const BUNCH = Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 46), u = Math.cos(a) * q, v = Math.sin(a) * q; return { x: u * 25 * (1 - 0.28 * Math.max(0, v)), y: -27 + v * 17, r: 4.3 + 1.5 * hash(i, 231), c: Math.floor(hash(i, 232) * 8), deep: hash(i, 233) }; }).sort((a, b) => a.deep - b.deep);
const PARTY = [['#f4606c', '#c43c58', '#ffb8b8'], ['#ffa04c', '#d87438', '#ffd8a0'], ['#ffd84c', '#dca838', '#fff6b8'], ['#7cd070', '#4ca45c', '#ccf4b8'], ['#54b8ec', '#3884c4', '#c0ecff'], ['#7c8cf0', '#5460c0', '#ccd4ff'], ['#c47ce4', '#9450b4', '#f0ccff'], ['#ff8cc0', '#d05c98', '#ffd4e8']] as const;
function bunch(p: Hand, x: number, y: number, k: number, t: number, seed: number) {
  const s = held(t, 12), sway = Math.sin(s * 0.9 + seed) * 1.2 * k; if (k > 0.5) for (const b of BUNCH) if (b.deep > 0.55) p.line(x, y, x + b.x * k * 0.9 + sway, y + (b.y + 4) * k, '#a890a8');
  for (const b of BUNCH) { const X = Math.round(x + b.x * k + sway), Y = Math.round(y + b.y * k), q = b.r * k, [c, lo, hi] = PARTY[(b.c + seed * 3) % 8]!; if (q < 1) { p.rect(X, Y, q > 0.6 ? 2 : 1, q > 0.6 ? 2 : 1, c); continue; } disc(p, X, Y, q, lo); disc(p, X + q * 0.16, Y - q * 0.2, q * 0.8, c); if (q > 2) p.rect(X + q * 0.2, Y - q * 0.55, Math.max(1, Math.round(q * 0.3)), Math.max(1, Math.round(q * 0.25)), hi); if (q > 3) p.dot(X, Y + Math.round(q) + 1, lo); }
}
/** A flock has its place in the world all the time: `x` units round the ball from her house, `d` to the front and `up` over the ground. So it comes into the picture and leaves
 *  it only as the view and its own way take it (the director: no flock may disappear). From far the birds are smaller and nearer to each other, down to one dot. */
interface Flock { n: number; seed: number; d: number; x: (t: number) => number; up: (t: number) => number; near: string; far: string }
const FLOCKS: readonly Flock[] = [
  { n: 7, seed: 0, d: 300, x: (t) => 1500 + (t - 302) * 230, up: () => 1950, near: '#7c5c84', far: '#f0dcec' },
  { n: 5, seed: 20, d: 900, x: (t) => -8300 + (t - 303) * 640, up: () => 1500, near: '#ffffff', far: '#ffffff' },
  { n: 6, seed: 40, d: 200, x: (t) => 1900 - (t - 312) * 1350, up: (t) => 1750 + 90 * Math.sin(t * 0.7), near: '#6c6494', far: '#e8ecff' },
  // these go past her window when the view comes to it
  { n: 3, seed: 60, d: 0, x: (t) => DOOR[0] - GROUND.x + (314.1 - t) * 350, up: () => GROUND.y - DOOR[1] + 95, near: '#fffaf4', far: '#e8ecff' },
];
function birds(p: Hand, v: View, t: number) {
  const k = Math.min(2, Math.sqrt(v.s / 0.04)), out = outOf(v.s);
  for (const f of FLOCKS) {
    const x = f.x(t), way = Math.sign(f.x(t + 1) - x), [X, Y] = onBall(v, x, f.d, f.up(t)), c = mix(f.near, f.far, out); if (Math.abs(x) > 1.5 * R || X < -90 || X > W + 90 || Y < -40 || Y > H + 40) continue;
    for (let i = 0; i < f.n; i++) {
      const a = Math.round(X - way * (i * 9 + hash(i + f.seed, 91) * 6) * k), b = Math.round(Y + ((i & 1 ? 1 : -1) * i * 2.4 + Math.sin(t * 2 + i)) * k), wide = 3.2 * k * (0.9 + 0.2 * hash(i + f.seed, 92)); if (wide > 2.5) { bird(p, a, b, c, i + f.seed, true); continue; }
      const flap = Math.floor(t * 5 + hash(i + f.seed, 93) * 2) % 2; p.dot(a, b, c); if (wide > 1.3) { p.dot(a - 1, b - flap, c); p.dot(a + 1, b - flap, c); }
    }
  }
}
export function life(p: Hand, v: View, t: number) {
  p.t = t; const s = held(t, 12), { s: S } = v;
  if (S < 0.2 && S > 0.0036) {
    train(p, v, t < 306 ? -5200 + (t - 301.4) * 2500 : 5600 - (t - 308.6) * 2300, t < 306 ? 1 : -1, t < 306 ? '#f0705c' : '#4cb08c'); if (t > 306) train(p, v, -4600 + (t - 309.2) * 2700, 1, '#f0a03c');
    // the big wheel turns
    const n = 12, r = 560; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.35, [x, y] = onBall(v, -7350 + Math.cos(a) * r, 700, 640 + Math.sin(a) * r), q = Math.max(1, Math.round(95 * S)); p.rect(x - q / 2, y - q / 2, q, q, ['#6cc0dc', '#ffd460', '#f4806c', '#8cd0a0'][i % 4]!); }
    // the light of the lighthouse goes round, and somebody flies over the harbour
    if (S < 0.03) { const [x, y] = onBall(v, -9050, 420, 1010), on = Math.sin(t * 4.32) > 0.55 && t < 307; if (on) for (let i = 1; i < 9; i++) if (i < 3 || i & 1) { p.dot(x - i, y, '#fff4b0'); p.dot(x + i, y, '#fff4b0'); } }
  }
  birds(p, v, t);
  if (t > BACK) { // later in the morning. Nothing of it is there from far (the director): the balloons come out of the city while the view flies in, and the bunches on the flight to her house
    const up = (i: number, a: number) => a * (0.4 + 0.6 * here) + (t - 308) * (50 + Math.min(i, 3) * 10) + Math.sin(s * 0.8 + i * 2) * 30, sized = (at: number, to: number) => (S < at ? S / at : Math.max(1, S / to)), come = (a: number, b: number) => soft(ramp(Math.log(S), Math.log(a), Math.log(b))), here = come(0.011, 0.03), there = come(0.05, 0.12), k = sized(0.0395, 0.047) * here, [hx, hy] = seen(v, ...DOOR);
    ([[-2800, 300, 1700, 640, ['#f4806c', '#fff0dc', '#c85c6c']], [620, 100, 2420, 600, ['#6cb8dc', '#f0f8ff', '#4c84b8']], [2150, 200, 1830, 640, ['#ffd060', '#fff6dc', '#e09c4c']], [2130, 300, 430, 640, ['#a48cd8', '#f4e8ff', '#7c68b0']], [-2300, 300, 150, 640, ['#68b890', '#ecfff0', '#3c8458']]] as const).forEach(([x, d, a, h, c], i) => { const q = i > 2 ? Math.max(1, k) ** 0.25 : 1, [X0, Y0] = onBall(v, x + (t - 308) * 60, d, up(i, a)), X = hx + (X0 - hx) * q, Y = hy + (Y0 - hy) * q; // (the last two are a little nearer to us)
      if (here > 0.03 && X > -90 * k && X < W + 90 * k && Y < H + 90 * k && Y > -60 * k * q) { balloon(p, X, Y, h * S * q * here, c); banner(p, t, [X, Y], SONG[i]!, c[0], c[2], k * q); } });
    // two bunches of balloons over the roof of her house. From far they are only dots
    ([[-40, 425, ['#ec7ca0', '#fff0f4', '#c04c70']], [800, 435, ['#78c08c', '#f2fff0', '#3c8458']]] as const).forEach(([x, a, c], i) => { const [X, Y] = onBall(v, DOOR[0] - GROUND.x + x, 0, GROUND.y - DOOR[1] + a + Math.sin(s * 0.9 + i * 2) * 8); if (Y < -60 * Math.max(1, S / 0.185)) return; if (there < 0.03) return; const k2 = sized(0.15, 0.185) * there; banner(p, t, [X, Y], MAKERS[i]!, c[0], c[2], k2); bunch(p, X, Y, k2, t, i); });
  }
}
/** The paper plane comes round the world and flies home ahead of us. Over the city it is as far from us as the houses are, and then it goes into her room (_sleep-plane.ts). */
const FLY = along([[307.3, -24, 74, -30], [307.9, 60, 46, -34], [308.6, 126, 38, -36], [309.2, 196, 62, -28], [309.9, 214, 92, 4], [310.5, 168, 74, 26], [311.2, 104, 50, 12], [311.9, 128, 34, -24], [312.6, 206, 44, -32], [313.3, 252, 74, -2], [313.8, 206, 104, 26], [314.3, 132, 86, 18], [314.7, 90, 70]]);
const flight = (t: number): V3 => { const a = FLY(t), u = soft(ramp(t, INTO, 314.6)); if (u <= 0) return a; const [x, y, z] = roomWay(t), b = seen(viewAt(t), HX + x / 4, HY + y / 4); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], z, u)]; };
export function plane(p: Hand, t: number) { if (t >= 307.3) flies(p, flight, t, sizeOf(t), 307.3); }

// ---- the words of line 55 -------------------------------------------------------------------------------------------------------------------------
/** One kana as a cloud: white above, with the light of the sun under it, and a soft dark edge so that it can be read. `n` is the size of its dots, 1 to 3. */
function cloudKana(k: Kit, p: Hand, ch: string, x: number, y: number, n: number, seed: number, hot: number, gone: number) {
  const g = k.glyph(ch), x0 = Math.round(x - (g.w * n) / 2), y0 = Math.round(y - (g.h * n) / 2), at = (a: number) => Math.round(a * n), e = Math.max(1, Math.round(n * 0.9)), there = (i: number, j: number) => gone <= 0 || hash(i, j, seed) > gone * 1.15, lift = (i: number, j: number) => (gone > 0 ? Math.round(gone * 14 * hash(i, j, 3)) : 0);
  for (const [a, b] of g.at) if (there(a, b)) { const u = y0 - lift(a, b), puff = n > 1.3 ? hash(a >> 1, b >> 1, seed) * 2.2 : 0; p.rect(x0 + at(a) - e - (puff > 1.5 ? 1 : 0), u + at(b) - e, at(a + 1) - at(a) + e * 2 + (puff > 1.8 ? 1 : 0), at(b + 1) - at(b) + e * 2 + (puff > 1 ? 1 : 0), '#4c5498'); }
  for (const [a, b] of g.at) if (there(a, b)) p.rect(x0 + at(a), y0 - lift(a, b) + at(b), at(a + 1) - at(a), at(b + 1) - at(b), hot > 0.5 ? '#ffe894' : b > g.h * 0.8 ? '#ffc88c' : b > g.h * 0.62 ? '#ffe6c0' : '#ffffff');
}
/** Their places in the sky of her window, in dots of the room, and in the wide sky. */
const inWindow = (i: number): P2 => [136 + (i % 3) * 23, i < 3 ? 31 : 53], inSky = (i: number): P2 => [25 + i * 30, 27]; // (as clouds they go round the earth: the row bends more, the smaller it gets)
export function words(k: Kit, p: Hand, t: number) {
  if (t > 307.95) return; const out = soft(ramp(t, HOUSE - 0.16, HOUSE + 0.34)), away = ramp(t, 307.42, BACK + 0.24) ** 1.6, v = viewAt(Math.min(HOUSE - 0.16, Math.max(CRASH + 0.5, t))), kana = k.kana(LINE), ball = ballIn(viewAt(t)), round = Math.max(118, ball.y - 27);
  kana.forEach(({ ch, at }, i) => {
    // (the third one is sung with the cut to her room, and it is there only after it)
    if (t < at - 0.01 || (i > 1 && t < CRASH)) return; const s = t - at, small = 'っゃゅょ'.includes(ch), [flat, b0] = inSky(i), turn = (flat - 160) / round, a = 160 + Math.sin(turn) * round, b = b0 + (1 - Math.cos(turn)) * round, bob = s > 0.6 && !away ? Math.round(Math.sin(held(t, 6) * 1.1 + i * 0.8) * (out > 0.5 ? 1 : 0)) : 0; let x = a, y = b + (small ? 5 : 0), n = 2;
    if (out < 1 && i < 6) { const [rx, ry] = inWindow(i), open = seen(v, HX + rx / 4, HY + ry / 4), fly = i < 3 ? soft(ramp(t, at + 0.02, CRASH + 0.42)) : 1, from: P2 = i < 2 ? [24 + i * 25, 60] : [150, 62], X = lerp(from[0], open[0], fly), Y = lerp(from[1], open[1], fly) - (i < 3 ? Math.sin(fly * Math.PI) * 10 : 0) + (small ? 3 : 0); /* the two rows go to their sides first, and then the lower one goes up next to the upper one. So they do not go through each other */ x = lerp(X, a, out ** 0.35); y = lerp(Y, y, i > 2 ? out ** 4 : out); n = 1 + out; }
    const pop = s < 0.3 ? Math.round(jolt(t, at - 0.01, 2)) : 0; if (away) { x = 160 + (x - 160) * (1 + away * 0.9); y = y - away * 34; n = 2 + Math.round(away * 2) / 2; } cloudKana(k, p, ch, x, y - bob - pop, n, i, clamp01(1 - s / 0.24), away);
  });
  if (away < 0.9) english(p, k.lines[LINE]!, t, 160, 166 + away * 16, { color: '#fffaf0', edge: '#4c4888', align: 'middle', wide: 300 });
}
/** The name of the song, in clouds as the line before it. The wind takes it when the view goes on. */
export function title(k: Kit, p: Hand, t: number) {
  const away = ramp(t, TITLE.off, TITLE.off + 0.4) ** 1.4; if (away >= 1) return; [...TITLE.text].forEach((ch, i) => { const s = t - TITLE.at - i * 0.18; if (s < 0) return; const bob = s > 0.6 && !away ? Math.round(Math.sin(held(t, 6) * 1.1 + i * 0.8)) : 0; cloudKana(k, p, ch, 26 + i * 35 + Math.round((t - TITLE.at) * 1.5), 23 - bob - away * 20 - Math.round(jolt(t, TITLE.at + i * 0.18 - 0.01, 2)), 2, 20 + i, clamp01(1 - s / 0.24), away); });
}
