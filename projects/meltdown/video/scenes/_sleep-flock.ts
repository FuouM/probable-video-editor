// The birds in the sunset of verse 2 in "Sleep" (_sleep-stairs.ts): a flock far away, as starlings in the evening (the director: birds that each go their own way
// looked unnatural). It is a flock of boids, as in the video "sardine": each bird keeps a small distance to the others, flies as its neighbours fly, and stays
// with them, and all of them follow a point that swings through the sky. On the chord at 1:57.1, with "scatters", they burst apart, and then they find each
// other again. While the sun melts they go with the chords of the pad (the director): on each chord the flock opens and swoops to the other side, and then it draws
// together until the next one. The flock is made once at load, in steps of 1/60 s, so a frame depends only on its time.
import { abgr } from '@pve/engine/dotpage';
import { mulberry32 } from '@pve/engine/util';
import { chords } from './_midi';
import { H, W, clamp01, hash, mix, ramp, soft, type Hand } from './_sleep-kit';

const FROM = 115.2, TO = 126.2, MELT = 121.45455, APART = 117.09091, HZ = 60, N = 90;
/** Where the flock goes, in dots of the picture: it comes from behind the roofs at the right, turns over the sun, and from the melt on it goes from side to side with the
 *  chords at 121.45, 122.91 and 124.36. At last it goes up behind the curtain. */
const WAY = [[115.2, 352, 112], [116.0, 296, 92], [116.6, 254, 66], [117.09, 222, 64], [117.9, 236, 76], [118.7, 284, 84], [119.4, 288, 74], [120.1, 254, 68], [120.8, 236, 62], [121.45, 214, 64], [122.0, 136, 62], [122.5, 78, 72], [122.91, 78, 80], [123.4, 122, 74], [123.9, 216, 80], [124.36, 276, 92], [124.9, 290, 86], [125.4, 252, 58], [126.2, 190, 30]] as const;
/** The point that they follow: a smooth way through all points of `WAY`. */
function lead(t: number): readonly [x: number, y: number] {
  const i = Math.max(0, Math.min(WAY.length - 2, WAY.findLastIndex(([at]) => t >= at))), at = (n: number) => WAY[Math.max(0, Math.min(WAY.length - 1, n))]!, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], u = clamp01((t - b[0]) / (c[0] - b[0]));
  const go = (k: 1 | 2) => { const m = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * (c[0] - b[0]), n = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * (c[0] - b[0]); return (2 * u ** 3 - 3 * u * u + 1) * b[k] + (u ** 3 - 2 * u * u + u) * m + (3 * u * u - 2 * u ** 3) * c[k] + (u ** 3 - u * u) * n; }; return [go(1), go(2)];
}
const PADS = chords('pad', 118, 125.5).map((c) => c.at);
/** How much the flock opens: at once on a chord, and less and less after it. In the melt it opens far. */
const opens = (t: number) => { const at = PADS.findLast((a) => t >= a); return at === undefined ? 0 : ramp(t, at, at + 0.08) * Math.exp(-(t - at) * 4.4) * (at > MELT - 0.05 ? 1 : 0.25); };
/** x, y and the depth of each bird at each step. */
let baked: Float32Array | null = null;
export function flock(): Float32Array {
  if (baked) return baked; const steps = Math.ceil((TO - FROM) * HZ) + 1, out = new Float32Array(steps * N * 3), rnd = mulberry32(2711), p = new Float32Array(N * 3), v = new Float32Array(N * 3), f = new Float32Array(N * 3), dt = 1 / HZ;
  for (let i = 0; i < N; i++) { p[i * 3] = 350 + rnd() * 74; p[i * 3 + 1] = 112 + (rnd() - 0.5) * 26 + rnd() * 6; p[i * 3 + 2] = (rnd() - 0.5) * 36; v[i * 3] = -62 - rnd() * 14; v[i * 3 + 1] = (rnd() - 0.5) * 16; v[i * 3 + 2] = (rnd() - 0.5) * 16; }
  for (let k = 0; k < steps; k++) {
    out.set(p, k * N * 3); const t = FROM + k * dt, [lx, ly] = lead(t + 0.25), burst = t >= APART ? Math.exp(-(t - APART) * 5) : 0, alone = t >= APART ? 1 - soft(ramp(t, APART + 0.35, APART + 1.3)) : 0, open = opens(t), near = (1 - 0.9 * alone) * (1 - 0.85 * open);
    let mx = 0, my = 0, mz = 0; for (let i = 0; i < N; i++) { mx += p[i * 3]! / N; my += p[i * 3 + 1]! / N; mz += p[i * 3 + 2]! / N; }
    for (let i = 0; i < N; i++) {
      const a = i * 3, x = p[a]!, y = p[a + 1]!, z = p[a + 2]!; let sx = 0, sy = 0, sz = 0, ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, n = 0;
      for (let j = 0; j < N; j++) { if (j === i) continue; const b = j * 3, dx = p[b]! - x, dy = p[b + 1]! - y, dz = p[b + 2]! - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 300) continue; if (d2 < 110) { const w = 1 / (d2 + 6); sx -= dx * w; sy -= dy * w; sz -= dz * w; } ax += v[b]!; ay += v[b + 1]!; az += v[b + 2]!; cx += dx; cy += dy; cz += dz; n++; }
      // the three rules, and then the way of the flock. Birds at different depths are at different points of it, so the flock folds as a cloth does
      let fx = 330 * sx, fy = 330 * sy, fz = 330 * sz; if (n) { fx += near * (3.4 * (ax / n - v[a]!) + 2.2 * (cx / n)); fy += near * (3.4 * (ay / n - v[a + 1]!) + 2.2 * (cy / n)); fz += near * (3.4 * (az / n - v[a + 2]!) + 2.2 * (cz / n)); }
      const fold = t * 2.1 + z * 0.09, tx = lx + 20 * Math.sin(fold) + (hash(i, 301) - 0.5) * 40, ty = ly + 12 * Math.cos(fold * 0.8 + x * 0.03) + (hash(i, 309) - 0.5) * 22; fx += near * 5.5 * (tx - x) * (1 - 0.6 * alone); fy += near * (7 * (ty - y) - 1.6 * v[a + 1]!) + (y < 44 && t < 124.9 ? 9 * (44 - y) * near : 0); if (t > 119) fx += x < 22 ? 14 * (22 - x) : x > W - 22 ? 14 * (W - 22 - x) : 0; fz += near * 3 * (20 * Math.sin(t * 1.4 + x * 0.04) - z);
      // the burst: away from the middle of the flock, each bird with its own strength
      if (burst > 0.01) { const ox = x - mx + (hash(i, 302) - 0.5) * 12, oy = y - my + (hash(i, 303) - 0.5) * 8, oz = z - mz, r = Math.hypot(ox, oy, oz) + 1, w = (760 + 620 * hash(i, 304)) * burst; fx += (ox / r) * w * 1.25; fy += (oy / r + 0.25) * w * 0.8; fz += (oz / r) * w; }
      if (open > 0.01) { const ox = x - mx, oy = y - my, oz = z - mz, r = Math.hypot(ox, oy, oz) + 4, w = (820 + 460 * hash(i, 310)) * open; fx += (ox / r) * w * 1.2; fy += (oy / r) * w * 0.8; fz += (oz / r) * w; }
      f[a] = fx; f[a + 1] = fy; f[a + 2] = fz;
    }
    for (let i = 0; i < N; i++) { const a = i * 3; for (let q = 0; q < 3; q++) v[a + q] = v[a + q]! + f[a + q]! * dt; const s = Math.hypot(v[a]!, v[a + 1]!, v[a + 2]!), most = 112 + 40 * Math.max(burst, open) + (t > MELT ? 45 : 0), c = s > most ? most / s : s < 42 ? 42 / Math.max(s, 1) : 1; for (let q = 0; q < 3; q++) { v[a + q] = v[a + q]! * c; p[a + q] = p[a + q]! + v[a + q]! * dt; } }
  }
  return (baked = out);
}
/** A bird is a few dots: its body, and wings that are up, level and down. A far bird has only the wings that such a small thing has. */
const NEAR = [[[-2, -1], [-1, 0], [1, 0], [2, -1]], [[-2, 0], [-1, 0], [1, 0], [2, 0]], [[-2, 1], [-1, 0], [1, 0], [2, 1]]] as const, FAR = [[[-1, -1], [1, -1]], [[-1, 0], [1, 0]], [[-1, 1], [1, 1]]] as const;
const INK = [0, 1, 2, 3].map((i) => abgr(mix('#4c1f4a', '#a4505f', i / 3)));
export function birds(p: Hand, t: number) {
  if (t < FROM || t >= TO - 0.05) return; const d = flock(), u = (t - FROM) * HZ, k = Math.floor(u), w = u - k, dot = (x: number, y: number, c: number) => { if (x >= 0 && x < W && y >= 0 && y < H) p.dots[y * W + x] = c; };
  for (let i = 0; i < N; i++) {
    const a = (k * N + i) * 3, b = a + N * 3, x = d[a]! + (d[b]! - d[a]!) * w, y = d[a + 1]! + (d[b + 1]! - d[a + 1]!) * w, z = d[a + 2]!, up = (d[b + 1]! - d[a + 1]!) * HZ, X = Math.round(x), Y = Math.round(y); if (X < -3 || X > W + 3) continue;
    // it beats its wings when it goes up, and glides for a moment when it goes down
    const beat = t * (6.5 + 2 * hash(i, 305)) + hash(i, 306), glide = up > 6 && hash(i, Math.floor(t * 1.7 + hash(i, 307)), 308) < 0.6, pose = glide ? 1 : [0, 1, 2, 1][Math.floor((beat % 1) * 4)]!, c = INK[Math.max(0, Math.min(3, Math.floor((18 - z) / 10)))]!;
    dot(X, Y, c); for (const [m, n] of z > 5 ? NEAR[pose]! : FAR[pose]!) dot(X + m, Y + n, c);
  }
}
