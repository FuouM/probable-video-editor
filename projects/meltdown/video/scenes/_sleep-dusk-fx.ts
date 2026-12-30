// The weather of verse 2 in "Sleep" (_sleep-stairs.ts): the sky in steps, rain on the glass, and the wet sun.
import { abgr, blend } from '@pve/engine/dotpage';
import { chords } from './_midi';
import { DUSK as SKY, CLOUDED, SILL, stepOf } from './_sleep-dusk-set';
import { BAR, H, W, clamp01, dither, hash, held, mix, ramp, soft, type Hand, type Kana, type Kit, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const TO = 125.81818, CRASH = 104, SUN = CRASH + 8 * BAR, MELTS = CRASH + 12 * BAR;
/** How the pad breathes: 0 to 1, up with each chord and slowly down. */
const PAD = chords('pad', SUN - 0.1, TO + 2).map((c) => c.at);
function breath(t: number) { const n = PAD.findLastIndex((a) => t >= a); if (n < 0) return 0; const s = t - PAD[n]!; return (n ? 0.45 : 0) + (n ? 0.55 : 1) * soft(ramp(s, 0, 0.45)) - 0.55 * soft(ramp(s, 0.6, 1.45)) * (n < PAD.length ? 1 : 0); }

/** Kana with an outline. `gone` (0 to 1) takes it apart dot by dot, and `drift` is where its dots go. `more` are dots that it has besides its own, in the colour `own`. */
export function letter(k: Kit, p: Hand, ch: string, x: number, y: number, c: string, edge: string, gone = 0, drift: P2 = [0, 0], n = 1, more: readonly P2[] = [], own = c) {
  if (gone <= 0 && !more.length) { k.put(p, ch, x, y, c, n, edge); return; } if (gone >= 1) return; const g = k.glyph(ch), x0 = Math.round(x - (g.w * n) / 2), y0 = Math.round(y - (g.h * n) / 2);
  const all = more.length ? [...g.at, ...more] : g.at; for (const pass of [0, 1]) for (const [i, [a, b]] of all.entries()) { const u = clamp01(gone * 1.6 - hash(a, b, 31) * 0.6); if (u >= 1 || hash(a, b, 32) < u * 0.8) continue; const q = x0 + a * n + drift[0] * u * u * (0.5 + hash(a, b, 33)), r = y0 + b * n + drift[1] * u * u * (0.5 + hash(a, b, 34)); if (pass) p.rect(q, r, n, n, i < g.at.length ? c : own); else if (u <= 0) p.rect(q - 1, r - 1, n + 2, n + 2, edge); }
}
/** 1 when a kana is sung, 0 a moment later. */
export const hotOf = (t: number, q: Kana, d = 0.6) => clamp01(1 - (t - q.at) / d);
export const there = (t: number, q: Kana) => t >= q.at - 0.017;

const palettes = new Map<number, number[]>();
/** The sky in steps: 0 clouded, 1 dusk. */
export const inksAt = (k: number) => { const n = Math.round(clamp01(k) * 32); let v = palettes.get(n); if (!v) palettes.set(n, (v = SKY.map((c, i) => abgr(mix(CLOUDED[i]!, c, n / 32))))); return v; };
/** The sky in flat steps, over the whole page: from its dark at the top to its light in the middle, and a bit darker again below, where there is only air.
 *  Its clouds are drawings of their own (_sleep-tug-cloud.ts). */
export function sky(p: Hand, ink: readonly number[], low: number, high: number) { for (let y = 0; y < H; y++) { const v = y < SILL ? low + ((high - low) * y) / SILL : high - (0.42 * (y - SILL)) / (H - SILL); for (let x = 0; x < W; x++) p.dots[y * W + x] = ink[stepOf(v, ink.length, x, y)]!; } }

// ---- rain on the glass ---------------------------------------------------------------------------------------------------
/** It begins at `from` and stops at `to`: no drop comes after that, and each one that is there goes on to its own end (the director: they were cut off). */
export function rain(p: Hand, t: number, end: number, from: number, to: number) {
  const h = held(t, 15);
  for (let i = 0; i < 90; i++) { const x = Math.floor(hash(i, 161) * W), y = Math.floor(hash(i, 162) * end), life = (t * 0.22 + hash(i, 163)) % 1, came = t - life / 0.22; if (life > 0.9 || came < from || came >= to) continue; const v = p.dots[Math.min(H - 1, y) * W + x]!, wet = Math.min(1, life / 0.06, (0.9 - life) / 0.2), b = i % 5 === 0 && wet > 0.6 ? 2 : 1; if (y + b >= end) continue; p.each(x, y, b, b + 1, () => blend(v, WET, Math.round(13 * wet))); p.each(x, y, 1, 1, () => blend(v, SHINY, Math.round(32 * wet))); p.each(x, y + b + 1, b, 1, (q) => blend(q, DARK, Math.round(9 * wet))); }
  // some run down, wait, and run again, and they leave a wet line
  for (let i = 0; i < 15; i++) {
    const long = 2.2 + hash(i, 164) * 2, c = h / long + hash(i, 165), n = Math.floor(c), f = c - n, came = h - f * long; if (came < from || came >= to) continue; const x0 = Math.floor(hash(i, n, 166) * W), y = Math.round((f + Math.sin(f * 18) * 0.035) * (end + 72)) - 10, tail = 22 + Math.floor(hash(i, n, 167) * 26);
    p.each(x0, y - tail, 1, tail, (v, x, r) => (r < end && r >= 0 && dither(x, r, 1 - (y - r) / tail + 0.2) ? blend(v, WET, 11) : v)); if (y < end - 2) { p.rect(x0, y - 1, 2, 3, '#f0c4c4'); p.dot(x0, y - 1, '#fff6ec'); p.dot(x0 + 1, y + 2, '#a87090'); }
  }
}
const SHINY = abgr('#ffeadc'), WET = abgr('#ffdcd0'), DARK = abgr('#40305c');

// ---- the chords of the pad ----------------------------------------------------------------------------------------------------
/** Each chord of the pad is one batch of rays, and each note of it is a ray at both sides of the sun: a high note is a steep one (the director: the ethereal chords,
 *  and long bands did not look good). A batch grows out, stays in its place, and fades there while the next one grows (the director: it must not go back in). The
 *  rays are gold, soft and uneven, and they are only at the sides: they are light in the haze, not stripes. The last ones are gone before the sun melts. */
const RAYS = chords('pad', SUN - 0.1, MELTS - 0.1).flatMap((c, batch) => c.notes.flatMap((n, i) => [0, 1].map((side) => { const seed = n.midi * 7 + batch * 131; return { side, at: n.at + i * 0.09, end: n.at + n.len, turn: -7 + (n.midi - 57) * 2.7 + (hash(seed, side, 203) - 0.5) * 6, wide: 1.7 + 2.1 * hash(seed, side, 204), long: 60 + 60 * hash(seed, side, 205), seed }; })));
const PALE = abgr('#fffbe0');
/** For each dot: its angle over the level line through the middle of the sun, in degrees, and how far it is from there. */
let polar: { turn: Float32Array; far: Float32Array } | null = null;
const polarOf = () => (polar ??= { turn: Float32Array.from({ length: W * H }, (_, i) => (Math.atan2(SILL - Math.floor(i / W), Math.abs((i % W) + 0.5 - 160)) * 180) / Math.PI), far: Float32Array.from({ length: W * H }, (_, i) => hypot((i % W) + 0.5 - 160, SILL - Math.floor(i / W))) });
export function rays(p: Hand, t: number, high: number, m: number) {
  const { turn, far } = polarOf(), rx = 100 * (1 + 0.75 * m), ry = 100 * (1 - 0.8 * m), mid = SILL - high + 100 - ry + 26 * m, list: { side: number; at: number; wide: number; to: number; k: number }[] = [];
  for (const r of RAYS) {
    const s = t - r.at, fades = 1 - soft(ramp(t, r.end - 0.45, r.end + 0.6)); if (s <= 0 || fades <= 0) continue; const hot = soft(ramp(s, 0, 0.4)) * Math.exp(-Math.max(0, s - 0.4) * 0.8);
    list.push({ side: r.side, at: r.turn + 0.7 * Math.sin(t * 0.7 + r.seed), wide: r.wide * (0.85 + 0.25 * soft(ramp(s, 0, 0.6))), to: 96 + r.long * soft(ramp(s, 0, 0.9)), k: (8 + 8 * hot) * fades });
  }
  if (!list.length) return;
  for (let y = 30; y < 140; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, f = far[i]!; if (f < 60 || hypot((x - 160) / rx, (mid - y) / ry) < 1) continue; const a = turn[i]!, side = x < 160 ? 0 : 1; let k = 0;
    for (const r of list) { if (r.side !== side || f > r.to) continue; const d = Math.abs(a - r.at) / r.wide; if (d < 1) k += r.k * Math.min(1, (1 - d) * 2.2) * Math.min(1, (r.to - f) / 45); }
    // (three steps of light, and dots only where one step goes over to the next)
    if (k > 0) { const v = k / 5, n = Math.floor(v) + (dither(x, y, (v % 1) * 1.8 - 0.4) ? 1 : 0); if (n) p.dots[i] = blend(p.dots[i]!, PALE, Math.min(20, n * 5)); }
  }
}

// ---- the sun -------------------------------------------------------------------------------------------------------------
const FIRE = ['#ffa880', '#ff9474', '#fc806c', '#f66e66', '#ee5e64', '#e45264', '#d84866', '#ca4068', '#b83a6c'].map(abgr), HALO = abgr('#ffd8a0'), TEAR = abgr('#fff4dc'), SHINE = abgr('#ffc09c');
/** How far the edge of the sun hangs down in each column when it melts. */
const sags = new Float64Array(W);
/** The wet sun hangs whole in the air: there is no water under the stairs (the director). `high` is how many dots it is over its place, and `m` melts it: it goes down and gets wide, and its
 *  lower edge never comes up (the director: it melted up). */
export function sun(p: Hand, t: number, high: number, m: number) {
  const R = 100, rx = R * (1 + 0.75 * m), ry = R * (1 - 0.8 * m), low = R - ry + 26 * m, k = breath(t), light = [0, 1, 2, 3, 4, 5].map((i) => Math.round((1 - (1 - 0.04 - 0.11 * k) ** i) * 32));
  if (m > 0) for (let x = 0; x < W; x++) sags[x] = (9 + Math.sin(x * 0.11 + 1) * 6 + Math.sin(x * 0.29) * 4 + Math.sin(x * 0.47 + 2) * 2) * m;
  else sags.fill(0);
  for (let y = 0; y < H; y++) {
    const d = SILL - high + low - y; for (let x = 0; x < W; x++) {
      const a = x - 160, sag = sags[x]!, r = hypot(a / rx, (d + sag) / ry), i = y * W + x;
      if (r < 1) { // flat steps from its light top to its red foot, and a soft light at its upper left
        const v = 0.5 - d / ry / 2, s = stepOf(0.24 + v * 0.8 - (r > 0.9 ? 0.06 : 0) - 0.06 * k, FIRE.length, x, y); p.dots[i] = r > 0.9 && r < 0.93 && a < -30 && d > 24 && m < 0.1 ? SHINE : FIRE[s]!;
      } else { const v = (1 - (r - 1) / 0.95) * 5; if (v > 0) { const n = Math.floor(v) + (dither(x, y, (v % 1) * 1.6 - 0.3) ? 1 : 0); if (n) p.dots[i] = blend(p.dots[i]!, HALO, light[Math.min(5, n)]!); } }
    }
  }
}
/** The tears of the sun: thick drops that run down over it on the glass and fall into the air under it, one on each pad chord and between. No new one
 *  comes after `to`, and the last ones fall to their end. */
export function tears(p: Hand, t: number, to: number) {
  for (let i = 0; i < 5; i++) {
    const x = 84 + i * 36 + Math.round(hash(i, 181) * 6), n = (t - SUN - 0.5) / BAR - hash(i, 182) * 1.8, c = (n % 2) / 2; if (n < 0 || t - (n % 2) * BAR >= to) continue; const top = SILL - Math.sqrt(Math.max(0, 96 * 96 - (x - 160) ** 2)) * 0.62, y = Math.round(top + (H + 40 - top) * c * c), tail = Math.min(y - top, 34);
    p.each(x, y - tail, 2, tail, (v, a, b) => (dither(a, b, 1.1 - (y - b) / 40) ? blend(v, TEAR, a === x ? 20 : 11) : v)); p.rect(x - 1, y - 2, 4, 4, '#ffeccc'); p.rect(x, y + 2, 2, 1, '#ffd0ac'); p.rect(x, y - 3, 2, 1, '#ffeccc'); p.dot(x, y - 1, '#ffffff'); p.dot(x + 2, y + 1, '#ee8c84');
  }
}
