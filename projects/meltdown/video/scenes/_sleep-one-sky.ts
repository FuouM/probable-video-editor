// Line 53 of "Sleep", 4:49.6 to 4:53.8 (_sleep-one.ts): its kana are clouds in the sky of the morning (the director). They are as far away as the other clouds, so
// the city, the light and the ribbon are in front of them. Each one swells up when it is sung, and all of them drift slowly with the wind until the cut.
import { disc } from './_sleep-city';
import { clamp01, hash, mix, ramp, soft, type Hand, type Kana, type Kit } from './_sleep-kit';
import { warmth } from './_sleep-one-place';
import { english } from './_sleep-type';

const LINE = 53, FROM = 289.63;
/** The two parts of the line ("ima yori zutto" and "subarashikute"): the first kana, the one after the last, and where the first one is. */
const ROWS = [{ from: 0, to: 7, x: 57, y: 22 }, { from: 7, to: 13, x: 78, y: 65 }] as const, GAP = 34;
/** The size of a dot of the letter. */
const WIDE = 1.8;
/** One kana of balls of cloud. The light comes from the sun under the line: the lower edge is bright, and the upper side is in the mauve shade of the sky. */
function cloudKana(k: Kit, p: Hand, c: Kana, x: number, y: number, s: number, seed: number, day: number) {
  const grow = 0.55 + 0.45 * soft(clamp01(s / 0.2)) + 0.16 * Math.sin(Math.PI * clamp01((s - 0.12) / 0.3)), g = k.glyph(c.ch), x0 = x - (g.w * WIDE) / 2, y0 = y - (g.h * WIDE) / 2, hot = 1 - ramp(s, 0.1, 0.4);
  // tails: thin flat cloud that the wind has pulled out of it
  const out = soft(ramp(s, 0.05, 0.9)); for (let n = 0; n < 3; n++) { const w = Math.round((9 + 12 * hash(seed, n, 1)) * out), a = Math.round(x + 14 * (hash(seed, n, 2) - 0.35)), b = Math.round(y - 5 + n * 10 + 3 * hash(seed, n, 3)); if (w > 1) { p.rect(a - w * 0.6, b, w * 1.6, 1, mix('#b088b8', '#e8bccc', day)); if (n) p.rect(a - w * 0.4, b + 1, w, 1, mix('#e0a8b8', '#ffe2b4', day)); } }
  // `lump` is a larger ball here and there on the upper side
  const layer = (dy: number, more: number, ink: (v: number) => string) => { const inks = [0, 1, 2, 3].map((v) => ink(v / 3)); for (const [a, b] of g.at) { const h = hash(a, b, seed), lump = hash(a, b, seed + 40) > 0.86 ? 1.1 : 0; disc(p, Math.round(x0 + (a + 0.5) * WIDE), Math.round(y0 + (b + 0.5) * WIDE - lump * 0.8) + dy, (0.9 + 1.0 * h + lump) * grow + more, inks[Math.min(3, Math.floor((b / g.h) * 4))]!); } };
  layer(-1, 0.8, (v) => mix(mix('#6c64a8', '#9c84c0', day), '#c49cc4', v * 0.5)); layer(1, 0.7, () => mix(mix('#f0b8a8', '#ffdc98', day), '#ffe070', hot));
  layer(0, 0, (v) => mix(mix(mix('#d8bcdc', '#f4dce8', day), mix('#fce4dc', '#fffcf0', day), 0.25 + 0.75 * v), '#fff0a8', hot));
  // bits that have come off its edge
  for (const [a, b] of g.at) { const h = hash(a, b, seed + 80); if (h > 0.34) continue; const q = h * 90, r = (3 + 3 * hash(a, b, seed + 81)) * out; p.dot(x0 + a * WIDE + Math.cos(q) * r * 1.5, y0 + b * WIDE + Math.sin(q) * r, h < 0.17 ? mix('#e4c4d8', '#fff0e4', day) : mix('#a88cbc', '#e0b8d0', day)); }
}
/** Draw it when only the sky and its clouds are there. */
export function skyWords(k: Kit, p: Hand, t: number) {
  if (t < FROM - 0.02) return; const all = k.kana(LINE), day = warmth(t), drift = Math.round((t - FROM) * 2.2);
  for (const r of ROWS) for (let i = r.from; i < r.to; i++) { const c = all[i]!, s = t - c.at + 0.03; if (s > 0) cloudKana(k, p, c, r.x + (i - r.from) * GAP + drift, r.y + (hash(i, 7) > 0.5 ? 1 : -1), s, i, day); }
}
/** The English is on the water, as that of the line before. */
export function skyEnglish(k: Kit, p: Hand, t: number) { if (t >= FROM - 0.02) english(p, k.lines[LINE]!, t, 160, 171, { color: '#fffdf4', edge: '#2c3474', align: 'middle' }); }
