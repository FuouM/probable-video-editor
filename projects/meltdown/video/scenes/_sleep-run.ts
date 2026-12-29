// "Sleep", 4:34.2 to 4:45.8, the first half of chorus 3: the run from the flood (the director: inner takes rin hand and run for it as wave crashes in). One way to
// the right, without a cut. The inner self runs in front and pulls Rin along, and a huge wave follows them.
//   274.18  they run out of her door, and the wave takes her room (_sleep-out.ts). The open gallery of her house: its lamps have the words, and go out when the water gets them
//   277.09  on the stab they jump out of the house, before the city that bends up and comes back over them (_sleep-run-fold.ts), down to a tank on a roof. They land on the kick of 277.82
//   278.55  the second roof, with a garden and a cat. The washing over the city has the words
//   279.64  the third roof. The wave throws the keyboard of her room out of the picture on 278.55, it comes back, the inner self catches it on 279.82, and has it on her back on 280.73 (_sleep-run-item.ts)
//   280.00  a road of giant piano keys comes up out of the water. Each step is a key, and the piano plays on the others. The wave breaks the last ones
//   284.40  the last roof, before dawn (_sleep-one-place.ts). The wave falls over at 284.00. They get slower and let go, and the water gets calm
//   285.82  both stand still
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, clamp01, hash, ramp, soft, type Hand, type Kana, type Kit } from './_sleep-kit';
import { ROOF, place } from './_sleep-one-place';
import { drawBroken, drawWashing, drawGallery, drawRoad, drawRoofs, sparks, warmSet } from './_sleep-run-set';
import { behindFold, drawFold, fallsBetween } from './_sleep-run-fold';
import { thrown } from './_sleep-run-item';
import { drawTwo } from './_sleep-run-two';
import { CRASH, DOOR_X, GALLERY, JUMPS, KEYS, PACE, RISEN, ROAD, ROOF_D, camOf, groundAt, placeOf, stepAt, timeOf } from './_sleep-run-way';
import { dry, isWave, underWave } from './_sleep-run-barrel';
import { drawFar, drawFoam, drawSurf, drawWash, drawWave, sea, splash, warmWave } from './_sleep-run-wave';
import { behindThem, bursts, wades } from './_sleep-out';
import { lastRoom } from './_sleep-quiet';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';

const TO = 285.81818;
/** The sky and the open sea are those of the last roof from the start, only much darker: the deep night turns into the blue hour. */
const DEEP = abgr('#090d30'), darkAt = (t: number) => Math.round(12 * (1 - soft(ramp(t, 277.5, 283.6))));
/** It leaves the empty dots empty: the city goes there. The wave has its own light. */
function night(p: Hand, t: number) { const k = darkAt(t); if (!k) return; const d = p.dots; for (let i = 0; i < W * H; i++) if (d[i] && !isWave(d, i)) d[i] = blend(d[i]!, DEEP, k); }

// ---- the words --------------------------------------------------------------------------------------------------------------------------------
/** A kana of the road: a note of light that jumps up out of a key when it is sung, and then hangs over the road. */
interface Row { line: number; from: number; to: number; x: number; y: number; gap: number; off: number }
const ROWS: readonly Row[] = [{ line: 50, from: 8, to: 12, x: 234, y: 46, gap: 24, off: 282.28 }, { line: 51, from: 0, to: 9, x: 74, y: 26, gap: 24, off: 285.46 }, { line: 51, from: 9, to: 17, x: 86, y: 58, gap: 24, off: 285.55 }];
/** They go to the left more slowly than the ground, and stop with it. */
const drift = (r: Row, t: number) => (camOf(t) - camOf(r.line === 50 ? 281 : 284.2)) * (r.line === 50 ? 0.3 : 0.06);
function note(k: Kit, p: Hand, t: number, r: Row, c: Kana, i: number, flies: boolean) {
  const s = t - c.at; if (s < 0 !== flies) return; const gone = ramp(t, r.off + i * 0.01, r.off + 0.17 + i * 0.01); if (s < -0.12 || gone >= 1) return; const x = Math.round(r.x + i * r.gap - drift(r, t)), low = 132, u = clamp01(1 + s / 0.12), up = u * u * (2.2 - 1.2 * u), y = s < 0 ? Math.round(low + (r.y - low) * up) : r.y - (s < 0.05 ? 2 : s < 0.1 ? 1 : 0);
  if (s < 0) { for (let q = 4; q < 34; q++) if (y + q < low && (q < 12 || (y + q) % 3)) p.rect(x - (q < 9 ? 1 : 0), y + q, q < 9 ? 3 : 1, 1, q < 9 ? '#fff6d0' : q < 20 ? '#ffd890' : '#9ce4ff'); for (let q = -5; q <= 5; q++) p.rect(x - (5 - Math.abs(q)) * (Math.abs(q) > 2 ? 0.3 : 0.8), y + q, 1 + 2 * Math.round((5 - Math.abs(q)) * (Math.abs(q) > 2 ? 0.3 : 0.8)), 1, '#ffffff'); return; }
  if (s < 0.3) for (let q = 0; q < 8; q++) { const a = q * 0.785, d = 9 + s * 38; p.rect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2, q % 2 ? '#fff0b0' : '#9ce4ff'); }
  if (!gone) { k.put(p, c.ch, x, y, s < 0.14 ? '#fff0a0' : '#ffffff', 1, '#1c2468'); return; } const g = k.glyph(c.ch); for (const [a, b] of g.at) { const h = hash(a, b, i); if (h > gone) p.dot(x - g.w / 2 + a + 6 * gone * (h - 0.5), y - g.h / 2 + b - 20 * gone * h, h > 0.5 ? '#ffffff' : '#ffe8c0'); }
}
/** The notes on their way up. They come out of the keys, so they are behind the two. */
function rising(k: Kit, p: Hand, t: number) { for (const r of ROWS) k.kana(r.line).slice(r.from, r.to).forEach((c, i) => note(k, p, t, r, c, i, true)); }
function words(k: Kit, p: Hand, t: number) {
  const look = { color: '#f4f6ff', edge: '#1c2468' };
  // line 49: the kana are on the lamps (drawGallery). The English is on the edge of the floor under them
  if (t > CRASH - 0.02 && t < 277.75) english(p, k.lines[49]!, t, Math.max(Math.round(188 - 16 * (t - CRASH) - Math.max(0, t - 277.09) * 60), DOOR_X + 10 - camOf(t)), 153, look);
  // line 50: the washing has the first part (drawWashing), and the road the second one
  if (t > 277.9 && t < 280.9) { const x = Math.round(196 - (camOf(t) - camOf(278)) * 0.18); if (x > 40) english(p, k.lines[50]!, t, x, 68, { ...look, only: [0] }); }
  for (const r of ROWS) { const all = k.kana(r.line).slice(r.from, r.to); if (t < all[0]!.at - 0.2 || t > r.off + 0.5) continue; all.forEach((c, i) => note(k, p, t, r, c, i, false)); if (t < r.off) english(p, k.lines[r.line]!, t, Math.round(r.x + ((all.length - 1) / 2) * r.gap - drift(r, t)), r.y + 11, { ...look, align: 'middle', only: [r.line === 50 ? 1 : r.from ? 0 : 1] }); }
}

// ---- what their feet do ----------------------------------------------------------------------------------------------------------------------
function landings(p: Hand, t: number) {
  const cam = camOf(t); for (const j of JUMPS) for (const who of [0, 1] as const) { const x = placeOf(who, j.to) + 6; splash(p, x - cam, groundAt(x, t), t - timeOf(j.to), 14, 0.7, '#dce4ff'); }
  for (let k = 0; k < KEYS; k += 1) splash(p, ROAD + k * PACE + 12 - cam, 160, t - RISEN(k) + 0.12, 16, 1.5);
  // small drops from the wet floor under each step
  const n = Math.floor(stepAt(t)); for (let m = n - 1; m <= n; m++) for (const who of [0, 1] as const) { if (m < 0 || m > 61 || JUMPS.some((j) => m > j.from && m < j.to)) continue; const x = placeOf(who, m) + 4, s = t - timeOf(m), y = groundAt(x, t); for (let i = 0; i < 4; i++) { const a = x - cam - (10 + 40 * hash(i, m, who)) * s, b = y - 60 * s * hash(i, m, 5) + 190 * s * s; if (b < y + 1 && s < 0.3) p.dot(a, b, '#dcecff'); } }
}
const below = new Uint32Array(W * H);
/** What `draw` paints is in the corridor of the house: the floor and the wall under it are in front of it. */
function inside(p: Hand, cam: number, draw: () => void) { const wide = Math.min(W, GALLERY.to - cam), d = p.dots; if (wide <= 0) { draw(); return; } below.set(d); draw(); for (let y = GALLERY.y + 1; y < H; y++) d.set(below.subarray(y * W, y * W + wide), y * W); }
let room: Uint32Array | null = null;
function run(k: Kit, p: Hand, t: number) {
  const cam = camOf(t), dx = ROOF_D.from - cam - 92; dry(); p.t = t;
  // (until the end of the house is on the page, the house hides all that is behind it)
  if (cam + W > GALLERY.to - 8) { place(p, Math.max(t, 270), Math.max(0, dx), behindFold, sea); night(p, t); drawFold(p, darkAt(t), DEEP); }
  if (t < 284) underWave(p, () => drawWashing(k, p, t)); drawWash(p, t, ROOF.water, H); if (cam < GALLERY.to + 14) drawGallery(k, p, t); underWave(p, () => drawRoofs(p, t)); inside(p, cam, () => drawFar(p, t, ROOF.water, H));
  const broken = drawRoad(p, t); drawSurf(p, t); behindThem(p, room!, t); drawWave(p, t); thrown(p, t); drawBroken(p, broken); sparks(p, t);
  bursts(k, p, t); drawFoam(p, t); landings(p, t); rising(k, p, t); wades(p, t, () => drawTwo(p, t)); fallsBetween(p, ROOF.water, Infinity);
  words(k, p, t);
}
export const RUN: Part = { from: CRASH, to: TO, warm: (k) => { warmSet(); warmWave(); room ??= lastRoom(k); }, shots: [{ at: CRASH, name: 'run', draw: (k, q) => run(k, k.page, q.t) }] };
