// The light of the oil lamp in "Sleep", 0:43.6 to 0:55: the steady light round the flame, and the radiance that goes with the
// chords of the pad. The lamp room and the shelf from near use the same light, so one goes over into the other.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { chords } from './_midi';
import { H, W, dither, ramp, soft, type Hand } from './_sleep-kit';

/** How a light lies on the page: `n` is how many times nearer the view is, and `k` (1 to 0) how much of the light there is. Only the rows over
 *  `end` get it. The pattern of its dots starts at the row `pin`, so that it goes with a wall that
 *  moves. `squash` is how low the wall looks from above (1 is from the side). */
export interface Lie { n?: number; k?: number; end?: number; pin?: number; squash?: number }
const RINGS = [34, 58, 86, 118, 154, 196] as const, ringOf = (r: number, lv: number, n: number) => r * (0.42 + lv * 0.0725) * n;
/** What `near` steps of the bright light and `wide` steps of the other one do to a colour, for each pair (near * 5 + wide). */
const stepsOf = (k: number) => Array.from({ length: 15 }, (_, i) => { const a = Math.floor(i / 5), b = i % 5, ka = (1 - 0.169 * k) ** a, kb = (1 - 0.13 * k) ** b; return { keep: ka * kb, add: [[0xff, 0xf0], [0xd8, 0x8c], [0x90, 0x3c]].map(([u, v]) => u! * (1 - ka) * kb + v! * (1 - kb)) }; });
const stepped = (v: number, { keep, add }: ReturnType<typeof stepsOf>[number]) => (0xff000000 | (Math.round(((v >> 16) & 255) * keep + add[2]!) << 16) | (Math.round(((v >> 8) & 255) * keep + add[1]!) << 8) | Math.round((v & 255) * keep + add[0]!)) >>> 0;
const FULL = stepsOf(1);
/** The steady light round (x0, y0): each radius is a ring that moves the colours by one step, and only its border is dots. `lv` (1 to 8) is
 *  how strong the flame is. It has no steps, so the rings go in and out smoothly (the director). */
export function lamplight(p: Hand, x0: number, y0: number, lv: number, { n = 1, end = H, pin = 0, squash = 1 }: Lie = {}) {
  const R = RINGS.map((r) => ringOf(r, lv, n)), rim = 11 * n, far = R[5]! + rim;
  for (let y = 0; y < Math.min(H, end); y++) { const dy = ((y + 0.5 - y0) / squash) ** 2; for (let x = 0; x < W; x++) {
    const m = y * W + x; const d = Math.sqrt((x + 0.5 - x0) ** 2 + dy); if (d >= far) continue;
    let i = 0; for (let r = 5; r >= 0; r--) { const in1 = R[r]! - d; if (in1 <= -rim) break; if (in1 >= rim || dither(x, y - pin, 0.5 + in1 / (2 * rim))) i += r < 2 ? 5 : 1; } if (i) p.dots[m] = stepped(p.dots[m]!, FULL[i]!);
  } }
}

/** The same light on the shelf from near, where it does not move: how many steps each dot gets is made once, and one pass does all of them. */
const steps = new Map<string, Uint8Array>();
export function lamplightStill(p: Hand, x0: number, y0: number, lv: number, k: number, n: number) {
  const key = `${x0} ${y0} ${lv} ${n}`; let m = steps.get(key);
  if (!m) { m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = hypot(x - x0, y - y0); let near = 0, wide = 0; RINGS.forEach((r, i) => { const R = ringOf(r, lv, n); if (d < R + 14 * n && dither(x, y, 0.5 + (R - d) / (22 * n))) { if (i < 2) near++; else wide++; } }); m[y * W + x] = near * 5 + wide; } steps.set(key, m); }
  const part = stepsOf(k); for (let i = 0; i < m.length; i++) if (m[i]) p.dots[i] = stepped(p.dots[i]!, part[m[i]!]!);
}

/** The pad has one chord for each bar, and two chords by turns: C sharp minor 7 and A major 7. */
const PAD = chords('pad', 43.6, 54.2).map((c) => ({ at: c.at, len: Math.max(...c.notes.map((n) => n.len)) }));
const GOLD = abgr('#ffcf78'), ROSE = abgr('#ff9470');
/** How the pad is at `t`: `swell` is 0 to 1 and breathes slowly with each chord, and `gold` is 1 on the major chord. */
export function padAt(t: number): { swell: number; gold: number } | null {
  const n = PAD.findLastIndex((c) => t >= c.at); if (n < 0) return null; const c = PAD[n]!, s = t - c.at, u = soft(ramp(s, 0, 0.7));
  return { swell: lerp(n ? 0.6 : 0, 1, soft(ramp(s, 0, 0.6))) * lerp(1, n === PAD.length - 1 ? 0 : 0.6, soft(ramp(s, c.len * 0.5, c.len))), gold: n % 2 ? u : n ? 1 - u : 0 };
}
/** How far the glow goes, and its steps. */
const REACH = 168, STEPS = 7;
/** The radiance: a glow round the flame at (x0, y0) in steps, brighter and brighter to the flame, with dots from each step to the next one. It
 *  stays where it is (the director: it moved too much). Only its light and its colour breathe with the chords. */
export function radiance(p: Hand, t: number, x0: number, y0: number, { n = 1, k = 1, end = H, pin = 0 }: Lie = {}) {
  const pad = padAt(t); if (!pad || pad.swell * k < 0.02) return; const { swell, gold } = pad, far = REACH * n, ink = blend(ROSE, GOLD, Math.round(gold * 32)), I = [ink & 255, (ink >> 8) & 255, (ink >> 16) & 255] as const;
  // how much light each step is. It is not rounded, so the breath is smooth
  const light = Array.from({ length: STEPS + 2 }, (_, i) => 1 - (1 - 0.058 * swell * k) ** i);
  for (let y = 0; y < Math.min(H, end); y++) { const dy = (y + 0.5 - y0) ** 2; for (let x = 0; x < W; x++) {
    const d = (x + 0.5 - x0) ** 2 + dy; if (d >= far * far) continue; const v = STEPS * (1 - Math.sqrt(d) / far), a = Math.floor(v), q = a + (dither(x, y - pin, (v - a) * 1.5 - 0.25) ? 1 : 0); if (!q) continue;
    const l = light[q]!, m = y * W + x, c = p.dots[m]!, r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; p.dots[m] = (0xff000000 | (((b + (I[2] - b) * l + 0.5) | 0) << 16) | (((g + (I[1] - g) * l + 0.5) | 0) << 8) | ((r + (I[0] - r) * l + 0.5) | 0)) >>> 0;
  } }
}
