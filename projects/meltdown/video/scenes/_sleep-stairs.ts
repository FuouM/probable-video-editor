// "Sleep", 1:42.5 to 2:05.8, verse 2: the stairs that go up for ever (the director: the stairs of Escher). She falls asleep one level deeper.
//   102.55  far away a tower comes up from behind the horizon, a floor on each hit of the piano. Her inner self stands on it, very small, and Rin looks on
//   103.45  the five drums of the fill bring the place round it, brick by brick, from the edges to the tower. Then it is the place of the stairs, and the inner
//           self is there from the first moment (the director), in the colours of the night, and without a ribbon
//   104.36  she goes up: first a step on each snare, and from 106.18 on, with the line about the steps, one on each beat
//   109.82  the walls go away, and all of it stands between the clouds of old Japanese pictures, in the twilight (_sleep-tug-cloud.ts)
//   109.85  the crowded place goes down out of the picture, slowly, until 118.6, and most clouds go away (the director: it was too crowded with the sun)
//   115.64  the wet sun, alone behind the loop. Rin follows her on the same loop, and is always some steps behind
//   121.45  the stairs get soft and run, and the bank of cloud runs down and is a curtain. The inner self stops, and Rin comes up to her
import { abgr, blend } from '@pve/engine/dotpage';
import { chords, struck } from './_midi';
import type { PixelPose } from './_pixel-rin';
import { ACTS } from './_pixel-rin-acts';
import { hotOf, inksAt, letter, rain, rays, sky, sun, tears, there } from './_sleep-dusk-fx';
import { cloudMap, melted, meltedAt } from './_sleep-dusk-set';
import { birds, flock } from './_sleep-flock';
import { TREADS, brick, drawProps, maze, shaft, stage, standing, towers, willLeave, type Prop } from './_sleep-maze';
import { BAR, H, Hand, W, clamp01, depthSpace, dither, glow, hash, jolt, lit, mix, ramp, rin, slam, soft, type Kana, type Kit, type P2 } from './_sleep-kit';
import { OTHER_INKS, other } from './_sleep-other';
import { HORIZON } from './_sleep-coast';
import { shore } from './_sleep-shore';
import { bank, faraway, farClouds, flowAt, frontClouds, kumo, landing, midClouds, nearClouds } from './_sleep-tug-cloud';
import { CLOSED } from './_sleep-tug-cloth';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';
import { hypot } from '@pve/engine/util';

const FROM = 102.54545, CRASH = 104, CLOUDS = CRASH + 4 * BAR, SUN = CRASH + 8 * BAR, MELT = CRASH + 12 * BAR, TO = 125.81818;

let spare: Hand | null = null, before: Hand | null = null;
function pages() { if (spare) return; spare = new Hand(); before = new Hand(); maze(); cloudMap(); kumo(); sunkAt(TO); flock(); }
/** How far the place has gone down behind them, in dots: one step of 6 for each step of the inner self. */
const climbed = (t: number) => { const a = otherOn(t); return (a.count + soft(a.u)) * 6; };

// ---- who walks ---------------------------------------------------------------------------------------------------------------
const N = TREADS.length, CALMER = struck('snare', 109.4, 123.7), WALK = ACTS.walk.cels.map((c) => c.pose), FACE = [1, 7, 5, 3] as const;
/** Drums that a foot can follow: two hits that are too near to each other are one step, so nobody skips a step (the director). */
const paced = (...hits: (readonly number[])[]) => { const out: number[] = []; for (const at of hits.flat().sort((a, b) => a - b)) if (!out.length || at - out.at(-1)! > 0.33) out.push(at); return out; };
const STEPS = paced(struck('snare', 104.2, 106), struck('kick', 106.1, 109.3), struck('snare', 106.1, 109.3), CALMER);
/** Which tread somebody is on at `t` (with a fraction while the foot is in the air), from tread `from`. */
function on(t: number, from: number, list: readonly number[]) { let n = 0; while (n < list.length && list[n]! <= t) n++; const next = list[n], u = next === undefined ? 0 : ramp(t, next - Math.min(0.34, (next - (list[n - 1] ?? 0)) * 0.95), next); return { n: from + n + u, u, count: n }; }
function placeOf(n: number): { x: number; y: number; f: number } { const a = Math.floor(n), u = n - a, p = TREADS[((a % N) + N) % N]!, q = TREADS[(((a + 1) % N) + N) % N]!, last = a % N === N - 1; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u - Math.sin(Math.PI * u) * (last ? 6 : 3), f: u > 0.5 ? q.f : p.f }; }
/** She ends on the step LAST, at the front corner of the loop. */
const LAST = 19, ENDS = STEPS.filter((a) => a < MELT + 1.2).length, HERS = (((LAST - ENDS) % N) + N) % N;
const otherOn = (t: number) => on(t, HERS, STEPS.slice(0, ENDS));
/** Rin comes in after the walls have gone. At the end the inner self stands, and Rin takes the steps that are left between them. */
const RIN_STEPS = (() => { const own = CALMER.filter((a) => a > 110.2 && a < 125.2), fast = struck('kick', MELT, 125.2); return paced(own, fast); })(), MINE = HERS + ENDS - 1 - RIN_STEPS.length;
const rinOn = (t: number) => on(t, MINE, RIN_STEPS);
/** When the twilight comes the crowded place goes down out of the picture, as slowly as the light goes, and the loop is alone with the sun (the director: it was too
 *  crowded). It glides, with a small push on each step of the inner self (the director: large quick steps were too fast). The last roofs go down under the sun. */
const LEAVES = STEPS.filter((a) => a > 109.9 && a < 118.5), FIRST = LEAVES[0]! - 0.34, GONE = LEAVES.at(-1)! + 0.4; let way = 0;
const sunkAt = (t: number) => { if (t <= FIRST) return 0; way ||= willLeave(Math.round(climbed(FIRST))) + 8; const u = ramp(t, FIRST, GONE), glide = u < 0.2 ? (u * u) / 0.36 : (u - 0.1) / 0.9; return way * (0.75 * glide + 0.25 * LEAVES.reduce((n, at) => n + soft(ramp(t, at - 0.34, at + 0.2)), 0) / LEAVES.length); };
/** How far the clouds near the loop have gone down: all the time, and a bit more on each step of the inner self. */
const climbs = (t: number) => 21 * (t - 114) + 6 * STEPS.reduce((n, at) => n + (at > 114 ? soft(ramp(t, at - 0.34, at + 0.2)) : 0), 0);
const stride = (o: { u: number; count: number }): PixelPose => (o.u > 0 ? WALK[(o.count * 4 + Math.min(3, Math.floor(o.u * 4))) % 8]! : {});
const old = new Uint32Array(W * H);
/** Something on the stairs. `y` is where it touches them: what is further down in the picture is nearer to us. */
interface Thing { name: string; y: number; draw: () => void }
const space = depthSpace();
/** The two, and all that they can be behind or in front of (the director: depth): the kana on the stairs, the pots and the posts. `at` gives where a point of the
 *  loop is now: the melting steps take the two down with them. `front` draws pots and posts once more, over who is behind them. */
function figures(k: Kit, p: Hand, t: number, at: (q: P2) => P2, front: (list: readonly Prop[]) => void) {
  const stands = (n: number) => { const q = placeOf(n), [x, y] = at([q.x, q.y]); return { x, y, f: q.f }; }, a = otherOn(t), A1 = stands(a.n), b = rinOn(t), B = stands(b.n), meets = t > 123.7, breath = Math.floor(t * 1.2) % 2;
  const list: Thing[] = [{ name: 'other', y: A1.y, draw: () => { const hot = clamp01(1 - (t - (STEPS[a.count - 1] ?? 0)) / 0.3); if (hot > 0 && t < CLOUDS) glow(p, A1.x, A1.y, 17, '#a8b8ff', 0.6 * hot, 0.5); p.each(A1.x - 9, A1.y - 2, 18, 5, (v, x, y) => (hypot((x - A1.x) / 9, (y - A1.y) / 2.4) < 1 ? blend(v, abgr('#3c2458'), 15) : v)); other(p, { bare: true, ...stride(a), way: meets ? 1 : FACE[A1.f]!, eyes: meets ? 'open' : 'half', sink: a.u ? 0 : breath }, A1.x, A1.y, { fade: 0, inks: OTHER_INKS }); } }, { name: 'rin', y: B.y, draw: () => { if (t < 109.9) return; const up = ramp(t, 109.9, 110.5); if (up < 1) old.set(p.dots); p.each(B.x - 9, B.y - 2, 18, 5, (v, x, y) => (hypot((x - B.x) / 9, (y - B.y) / 2.4) < 1 ? blend(v, abgr('#3c2458'), 15) : v)); rin(p, { ...stride(b), way: meets && !b.u ? 5 : FACE[B.f]!, eyes: 'open', mouth: k.mouth(t), sink: b.u ? 0 : breath, look: t > 110.6 && t < 112 ? 1 : 0 }, B.x, B.y, lit('#f0a088', 0.14)); if (up < 1) p.each(B.x - 24, B.y - 60, 48, 66, (v, x, y) => (dither(x, y, up) ? v : old[y * W + x]!)); } }];
  // each pot or post is on the page already, so it is drawn again only over somebody who is behind it
  const near = standing().map((q) => ({ q, y: at([q.x, q.y])[1] })).filter(({ y }) => y > Math.min(A1.y, t < 109.9 ? 999 : B.y));
  for (const { name, y, draw } of [...list, ...kanaOn(k, p, t)]) space.add({ name, z: y, direct: true, draw });
  space.between((_p, from, to) => { const some = near.filter((q) => q.y > from && q.y <= to).map(({ q }) => q); if (some.length) front(some); }).draw(p);
}

// ---- all of it -----------------------------------------------------------------------------------------------------------------
const TOPS = ['#f0c8a8', '#e8b8a4', '#f4d0ac', '#ecc0a8'];
/** The runs on the edges of the steps. They are on the page before it melts, so they sink with the steps that they come from (the director). */
function drips(p: Hand, melt: number) {
  for (const [i, s] of TREADS.entries()) for (let q = 0; q < 3; q++) { const x = Math.round(s.x - 13 + q * 10 + hash(i, q) * 4), l = Math.round((8 + hash(i, q, 1) * 22) * clamp01(melt * 1.6 - hash(i, q, 2) * 0.5)); if (l < 2) continue; const y = Math.round(s.y + 7 - Math.abs(x + 2 - s.x) / 2), c = mix(TOPS[s.f]!, '#5c2c5c', 0.12); p.rect(x - 1, y - 1, 7, 2, c); p.rect(x, y, 5, l, c); p.rect(x + 1, y + l, 3, 1, c); p.rect(x + 1, y, 1, l, '#fbdcc0'); }
}
function scene(k: Kit, p: Hand, t: number) {
  pages(); p.t = t; const opens = slam(t, CLOUDS, 0.7), dusky = soft(ramp(t, 111.9, SUN)), melt = soft(ramp(t, MELT + 0.4, TO + 0.4)), ink = inksAt(0.25 + 0.75 * dusky);
  const down = climbed(t), left = sunkAt(t); if (opens < 1) shaft(p, t, down);
  if (opens > 0) { // the bricks go from the middle outwards, and there is the sky
    const o = spare!; o.t = t; sky(o, ink, 0.02, 0.84); const high = 215 * (1 - soft(ramp(t, SUN - 1.8, SUN))), m = soft(ramp(t, MELT - 0.1, TO)); if (high < 215) { sun(o, t, high, m); if (m < 0.05) rays(o, t, high, m); tears(o, t, MELT - 0.7); } birds(o, t); faraway(o, t, dusky, Math.max(0, climbs(t))); farClouds(o, t, dusky); midClouds(o, t, dusky);
    if (opens < 1) { const r = opens * 215; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = brick(x, y)[0]; if (d < r) p.dots[y * W + x] = o.dots[y * W + x]!; else if (d < r + 9) p.dots[y * W + x] = blend(p.dots[y * W + x]!, abgr('#ffd8b0'), 20); } } else p.dots.set(o.dots);
  }
  // the towers and the loop. At the end they run down as ice cream does
  const day = opens * (0.5 + 0.5 * dusky), sunk = melt * 0.6, draw = (q: Hand) => { towers(q, t, down, day, left); if (t > 109.6) nearClouds(q, t, dusky, climbs); stage(q, t, day, dusky, left); if (melt > 0) drips(q, melt); };
  if (melt > 0) melted(p, 0, 0, W, 0, H, sunk, 9, draw); else draw(p);
  // the bank is behind the two of them until it runs down
  const banked = t > 109.1 && t < MELT; if (banked) bank(p, t, dusky); if (t < MELT) words(k, p, t);
  figures(k, p, t, (q) => meltedAt(q, 0, W, H, sunk, 9), (list) => { const again = (q: Hand) => drawProps(q, list, t, day, dusky, left); if (melt > 0) melted(p, 0, 0, W, 0, H, sunk, 9, again); else again(p); });
  frontClouds(p, t, dusky, climbs);
  if (t >= MELT) { bank(p, t, dusky); words(k, p, t); }
}
/** When the foot of the inner self is on tread `n` for the first time after `from`. */
const treadsOn = (n: number, from: number) => STEPS.find((at, i) => at > from && (HERS + i + 1) % N === n) ?? 1e9;
/** One kana that stands on the tread `n`, `up` dots over its place. On the treads 11 and 12 it is in front of the pot. */
const stands = (k: Kit, p: Hand, t: number, q: Kana, n: number, up: number, gone = 0, drift: P2 = [0, 20]): Thing => { const { x, y } = TREADS[n]!; return { name: `kana ${q.ch} ${q.at} on ${n}`, y: up < 0 ? H + y : n === 11 || n === 12 ? y + 14 : y - 0.5, draw: () => letter(k, p, q.ch, x, y - 9 - Math.round(up), mix('#fff0dc', '#ffffff', hotOf(t, q)), '#4c3068', gone, drift) }; };
/** The kana on the stairs: one on each step, and they are read from the left (the director: on the wall under the steps they were not good). */
function kanaOn(k: Kit, p: Hand, t: number): Thing[] {
  const out: Thing[] = [], first = ramp(t, 106.1, 106.45); if (first < 1) k.kana(18).forEach((q, i) => { if (there(t, q)) out.push(stands(k, p, t, q, i, t - q.at < 0.08 ? 1 : 0, first)); });
  // the sound of steps: each kana hops up on the next step, from the left corner along the back. She comes round, and a kana jumps off when she steps on it
  if (t > 106 && t < 109.75) k.kana(19).forEach((q, i) => { const n = (21 + i) % N, gone = ramp(t, Math.min(109.4, treadsOn(n, 107) - 0.3), Math.min(109.4, treadsOn(n, 107) - 0.3) + 0.3), s = t - q.at; if (there(t, q) && gone < 1) { const it = stands(k, p, t, q, n, 6 * Math.sin(Math.PI * ramp(s, 0, 0.2)) + 5 * gone, gone, [0, -16]); out.push(gone ? { ...it, y: it.y + 14 } : it); } }); // (it jumps off before her, and she does not go through it)
  // the sky falls through the window: the kana fall on the steps at the front. With "fall" they all go off the edge, and "ochiru" lands where they were
  if (t > 111.96 && t < 115.7) {
    const all = k.kana(21), FALLS = all.length - 3, falls = all[FALLS]!.at; all.forEach((q, i) => {
      if (!there(t, q)) return; const last = i >= FALLS, n = last ? 14 - (i - FALLS) : 17 - i, off = last ? 114.95 + (i - FALLS) * 0.05 : falls - 0.04 + Math.abs(n - 13) * 0.035, s = t - off, u = ramp(t - q.at, 0, 0.16), up = s > 0 ? 14 * s - 520 * s * s : 56 * (1 - u * u); if (up > -90) out.push(stands(k, p, t, q, n, s > 0 && up >= 0 ? 0 : up));
    });
  }
  return out;
}
/** The words that are on the bank of cloud, and the English. They are as far away as the bank is, so the two are in front of them until it runs down. */
function words(k: Kit, p: Hand, t: number) {
  const en = (line: number, x: number, y: number, off: number, o: { only?: readonly number[] } = {}) => { if (t < off) english(p, k.lines[line]!, t, x, y, { color: '#fff4dc', edge: '#3c2050', align: 'middle', ...o }); };
  const mid = (i: number, n: number, g: number) => 160 + (i - (n - 1) / 2) * g;
  en(18, 160, 8, 106.1);
  if (t > 106.1) en(19, 160, 8, 109.4);
  // from here on the words lie on the bank of cloud at the top, one line after the other (the director: with a low cloud too it was too crowded)
  const put = (line: number, y: number, g: number, off: number, from: number, sway = 1, fall = 0, drift: P2 = [0, 20], under = 10, goes = 0.35) => {
    if (t < from) return; const all = k.kana(line), gone = ramp(t, off, off + goes); if (gone >= 1) return; all.forEach((q, i) => { if (!there(t, q)) return; const s = t - q.at; letter(k, p, q.ch, mid(i, all.length, g), y + (i & 1) * sway - fall * (1 - Math.min(1, s / 0.2)) ** 2 + jolt(t, q.at, 2), mix(INK, '#d83c70', hotOf(t, q)), PAPER, gone, drift); });
    if (t < off) english(p, k.lines[line]!, t, 160, y + under, { color: INK, edge: PAPER, align: 'middle' });
  };
  put(20, 15, 21, 111.96, 109.4); if (t > 112.32 && t < 114.95) english(p, k.lines[21]!, t, 160, 12, { color: INK, edge: PAPER, align: 'middle' }); put(22, 15, 25, 117.95, 114.95, 1, 0, [40, -26]); put(23, 15, 22, 121.08, 117.95, 1, 0, [0, -24], 10, 0.14); // (the next line is sung at once, in the same place)
  melting(k, p, t);
}
const INK = '#54285c', PAPER = '#fff2ea', RUN = '#a07cb4';
/** The two runs on a kana that is `m` (0 to 1) melted, `long` dots at the most: a stroke goes on below its lowest dot, each in its own time, with
 *  a drop at its end. They have the pale colour `RUN`: nobody reads them as strokes, and they are never red. */
function runsOf(k: Kit, ch: string, seed: number, long: number, m: number): P2[] {
  const g = k.glyph(ch), low = new Map<number, number>(), out: P2[] = []; for (const [a, b] of g.at) low.set(a, Math.max(low.get(a) ?? 0, b));
  const from: number[] = []; for (const a of [...low.keys()].filter((q) => low.get(q)! >= g.h * 0.6).sort((q, r) => hash(seed, q, 71) - hash(seed, r, 71))) if (from.length < 2 && from.every((q) => Math.abs(q - a) > 4)) from.push(a);
  from.forEach((a, i) => { const n = Math.round(long * (i ? 0.55 : 1) * clamp01(m * 1.5 - 0.25 - 0.25 * hash(seed, a, 72))), y = low.get(a)!; for (let j = 1; j <= n; j++) out.push([a, y + j]); if (n > 4) out.push([a + 1, y + n - 1], [a + 1, y + n]); });
  return out;
}
/** The words of the melt (the director: they move with it). They are on the bank of cloud while it runs down. Each kana starts to sink when it is sung, by the
 *  same flow and in its own way, and its strokes get runs. The English goes down under it, word by word. On the loud hit all of it runs down and is gone. */
export function melting(k: Kit, p: Hand, t: number) {
  const gone = ramp(t, CLOSED + 0.02, CLOSED + 0.24); if (gone >= 1 || t < 121.2) return;
  for (const [line, y, g] of [[24, 14, 25], [25, 54, 23]] as const) {
    // (a run is long at both sides, and short over the English)
    const all = k.kana(line).map((q, i, { length }) => { const on = there(t, q), m = on ? Math.max(0, 1 - Math.exp((flowAt(q.at) - flowAt(t)) / 45)) : 0, x = 160 + (i - (length - 1) / 2) * g, long = Math.abs(x - 160) > (line === 24 ? 72 : 84) ? 13 : 4; return { q, i, on, x, m, long, sink: m * (3 + 6 * hash(i, line, 73)), run: m * long }; });
    for (const { q, i, on, x, m, long, sink } of all) if (on) letter(k, p, q.ch, x, y + landing(t) + Math.round(sink) + jolt(t, q.at, 2), mix(INK, '#d83c70', hotOf(t, q)), PAPER, gone, [0, 60], 1, runsOf(k, q.ch, i + line, long, m), RUN);
    if (!gone) english(p, k.lines[line]!, t, 160, y + landing(t) + 10, { color: INK, edge: PAPER, align: 'middle', sink: (x0, x1) => all.reduce((n, c) => (c.x + 9 > x0 && c.x - 9 < x1 ? Math.max(n, c.sink + c.run) : n), 0) });
  }
}
// ---- the tower on the horizon ------------------------------------------------------------------------------------------------------
/** The four hits of the piano before the verse, and the five drums of the fill. On each hit of the piano the tower comes further up from behind the horizon
 *  (the director: it appears there, far away, and no stairs near her). The drums bring the bricks of the night place from the edges, and the tower is the last thing
 *  that we see of the sea. */
const RISES = chords('piano', FROM - 0.05, 103.2).map((c) => c.at), FILL = [...struck('kick', 103.4, 103.9), ...struck('snare', 103.4, 103.9), ...struck('perc', 103.4, 103.9)].sort((a, b) => a - b);
/** The floors from the top: half the width, the height, and the wall with its light side. The colours are those of the loop. */
const FLOORS = [[5, 9, '#644478', '#a070a8'], [9, 11, '#54488c', '#8478c0'], [14, 11, '#5c4080', '#9c70b0'], [19, 12, '#484084', '#7c74c0']] as const, SPIRE = 9, TOWER_X = 160;
/** How many dots of it are over the horizon. */
const highAt = (t: number) => { let high = 0, sum = SPIRE; FLOORS.forEach(([, h], i) => { const from = high; sum += h; const s = t - RISES[i]!; if (s > 0) high = from + (sum - from) * (s < 0.16 ? 1 - (1 - s / 0.16) ** 2 : 1) + (s < 0.16 ? 0 : 2 * Math.sin(Math.min(1, (s - 0.16) / 0.2) * Math.PI)); }); return high; };
function tower(p: Hand, t: number) {
  const high = highAt(t); if (high <= 0) return; const top = Math.round(HORIZON - high), X = TOWER_X, hits = RISES.filter((a) => t >= a).length, hot = clamp01(1 - (t - RISES[hits - 1]!) / 0.35);
  const put = (x: number, y: number, w: number, h: number, c: string) => { const end = Math.min(HORIZON, y + h); if (end > y) p.rect(x, y, w, end - y, c); };
  // its spire with a lamp, and the inner self on the roof under it, very small
  put(X, top, 1, SPIRE, '#b0a0d8'); put(X - 1, top - 1, 3, 3, mix('#ffe6a0', '#ffffff', hot)); let y = top + SPIRE;
  put(X + 2, y - 5, 2, 2, '#8cb0f8'); put(X + 2, y - 3, 2, 3, '#5c80e0');
  FLOORS.forEach(([w, h, wall, light], i) => {
    // each floor is a box with an edge, a light side to the moon, and windows
    put(X - w - 1, y, w * 2 + 3, 2, light); put(X - w - 1, y, w * 2 + 3, 1, '#c8c0f0'); put(X - w, y + 2, w * 2 + 1, h - 2, wall); put(X - w, y + 2, 1, h - 2, '#b8c8f4'); put(X + w, y + 2, 1, h - 2, '#b8c8f4'); put(X + (w >> 1), y + 2, w - (w >> 1), h - 2, mix(wall, '#241a48', 0.35));
    // stairs go up over its front, on each floor the other way, so it is a way that goes up without an end
    const way = i % 2 ? 1 : -1; for (let q = -w + 1; q < w; q++) { const Y = y + h - 1 - Math.floor(((way * q + w) / (2 * w)) * (h - 3)); put(X + q, Y, 1, 2, q & 1 ? '#e8d8f8' : '#b8a4dc'); }
    for (let q = -w + 3; q < w - 1; q += 5) { const Y = y + (way * q > 0 ? h - 5 : 4), on = hash(i, q, 87) < 0.75; put(X + q, Y, 2, 3, on ? mix('#ffd890', '#fffbe0', i < hits ? hot : 0) : '#1c143c'); }
    y += h;
  });
  // white water at its foot when it comes up, and its picture in the sea
  const wide = FLOORS[Math.max(0, hits - 1)]![0]; for (let q = -wide - 5; q <= wide + 5; q++) if (hash(q, Math.floor(t * 12), 88) < 0.35 + 0.65 * hot) p.rect(X + q, HORIZON - (hot > 0.5 && q & 1 ? 1 : 0), 1, 1, '#f4fcff');
  for (let d = 2; d < high * 0.9; d += 2) { let w = 1, sum = SPIRE; const at = high - d; for (const [f, h] of FLOORS) { if (at > sum) w = f; sum += h; } const sway = Math.round(Math.sin(d * 0.7 + t * 3) * (1 + d * 0.05)); p.each(X - w + sway, HORIZON + d, w * 2, 1, (v, x, Y) => (hash(x >> 2, Y, Math.floor(t * 5)) < 0.72 ? blend(v, abgr(d % 6 === 2 ? '#8c74b8' : '#3c3070'), 19) : v)); }
}
export function stairs(k: Kit, p: Hand, t: number) {
  if (t >= CRASH) { scene(k, p, t); rain(p, t, H, FROM, CLOUDS); return; }
  pages(); const n = FILL.filter((at) => t >= at - 0.004).length, sea = (q: Hand) => { shore(k, q, t); tower(q, t); };
  if (!n) sea(p);
  else {
    const edges = [245, 176, 128, 84, 46, -12], open = edges[n - 1]! + (edges[n]! - edges[n - 1]!) * slam(t, FILL[n - 1]!, 0.08), o = before!, line = abgr('#d8e8ff'); scene(k, p, t); sea(o);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = brick(x, y, 48)[0], i = y * W + x; if (d < open) p.dots[i] = o.dots[i]!; else if (d < open + 9 && open > 0) p.dots[i] = blend(p.dots[i]!, line, 14); }
  }
  p.t = t; rain(p, t, H, FROM, CLOUDS);
}

export const STAIRS: Part = { from: FROM, to: TO, warm: () => pages(), shots: [{ at: FROM, name: 'stairs', draw: (k, q) => stairs(k, k.page, q.t) }] };
