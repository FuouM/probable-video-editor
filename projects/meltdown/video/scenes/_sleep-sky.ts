// "Sleep", 0:00 to 0:08.7: the stars that turn out to be windows, and the drum break that brings the rooms.
import { abgr } from '@pve/engine/dotpage';
import { bird } from './_hand-life';
import { played, struck } from './_midi';
import type { Cue, Shot } from './_show';
import { CLIMB, climbPage } from './_sleep-house';
import { CREAM, H, LAMPS, NIGHT, W, bar, clamp01, dither, glow, hash, held, jolt, mix, pickOf, ramp, ring, slam, soft, turn, type Hand, type Kit } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const AMBER = '#f0b04c';

// ---- 1 and 2: the stars and the break ------------------------------------------------------------------------------
// Sky, roofs and windows are in one picture of 320 x 230 dots. The camera shows 180 rows of it. It drops 46 on the first drum.
const TALL = 230, TILT = 46, LANDS = 7.27273;
const DEEP = ['#07060f', '#08081a', '#0b0c26', '#0f1236', '#151a4a', '#1f2860', '#33407c'].map(abgr);
const TOWN = ['#07060f', '#191640', '#2c1f54', '#482a5e', '#6c3c62', '#94565e', '#b87858'].map(abgr);
/** How deep blue each dot of the sky is: black on top, blue in the middle, and black again where the roofs wait. */
const BLUE = new Float32Array(W * TALL), WARM = new Float32Array(W * TALL);
for (let y = 0; y < TALL; y++) for (let x = 0; x < W; x++) {
  const river = Math.abs(y - 66 + x * 0.2 + Math.sin(x * 0.045) * 7), cloud = Math.sin(x * 0.07 + y * 0.11) * Math.sin(x * 0.031 - y * 0.06);
  BLUE[y * W + x] = (3.6 * soft(ramp(y, -10, 64)) + Math.max(0, 1 - river / 24) * (0.9 + cloud * 0.8)) * (1 - soft(ramp(y, 58, 97)));
  // the light of the town stands behind the roofs, higher in two places
  WARM[y * W + x] = 5.4 * clamp01(1 - (134 - y) / (52 + 20 * Math.sin(x * 0.021 + 0.4) + 7 * Math.sin(x * 0.06))) ** 1.35;
}
interface Star { at: number; x: number; y: number; c: string; low: boolean; /** How bright it is, 0 to 1. Most stars are weak. */ mag: number }
/** The low notes are on the places of windows, in the order of the notes. */
const WINDOWS = [[192, 156], [22, 168], [232, 156], [112, 156], [152, 172]] as const;
/** One star for each piano note. They are anywhere in the sky, as real stars are: some are close together, and there are
 *  empty places. Each one takes the best of a few random places, so that no two fall on each other. */
const STARS: readonly Star[] = (() => {
  const out: Star[] = [], tint = ['#cfe0ff', '#b4ccff', '#f4f6ff', '#fff4d8', '#ffdcb0', '#cfe0ff']; let window = 0;
  played('piano', 0, 7.2).forEach((n, i) => {
    const c = pickOf(tint, hash(i, 51)), mag = hash(i, 52) ** 1.6; if (n.midi < 45) { const [x, y] = WINDOWS[window++]!; out.push({ at: n.at, x, y, c: '#ffe8c0', low: true, mag: 0.8 }); return; }
    let x = 0, y = 0, best = -1;
    for (let k = 0; k < 4; k++) { const a = Math.round(12 + hash(i, k, 53) * 296), b = Math.round(8 + hash(i, k, 54) * 92), room = Math.min(60, ...out.filter((s) => !s.low).map((s) => hypot(s.x - a, s.y - b))); if (room > best) { best = room; x = a; y = b; } }
    out.push({ at: n.at, x, y, c, low: false, mag });
  });
  return out;
})();
/** The break has ten moments with a drum. The first one lands the camera, and the other nine bring one room each. */
const HITS: readonly number[] = [...new Set((['kick', 'snare', 'perc'] as const).flatMap((d) => struck(d, LANDS + 0.01, 8.7)))].sort((a, b) => a - b);
/** Which room of the 3 x 3 comes on which hit: column and row. The pan in the middle is the last one. */
const ROOM_OF = [[0, 0], [2, 2], [2, 0], [0, 2], [1, 0], [1, 2], [0, 1], [2, 1], [1, 1]] as const, ACROSS = [0, 108, 212, W] as const, DOWN = [0, 61, 121, H] as const;
/** When the pipes start to come up between the rooms: just before the last drum. */
const PIPES = CLIMB - 0.36;
interface Pane { x: number; y: number; w: number; h: number; c: string; who: number }
const SMALL = { w: 13, h: 9 }, MIDDLE = { w: 19, h: 14 };

/** The sky of the piano: far stars, thin haze, and the light of the town by `town` (0..1). */
function sky(p: Hand, t: number, cam: number, town: number) {
  const a = new Float32Array(W), b = new Float32Array(W), s = held(t, 6);
  for (let x = 0; x < W; x++) { a[x] = Math.sin(x * 0.034 + s * 0.23) * 0.62; b[x] = Math.sin(x * 0.083 - s * 0.31) * 0.34; }
  let row = -1, u = 0, v = 0;
  p.each(0, 0, W, H, (_old, x, j) => {
    const y = j + cam; if (y !== row) { row = y; u = Math.sin(y * 0.09 + s * 0.12); v = Math.sin(y * 0.21 - s * 0.2); }
    const i = y * W + x, w = WARM[i]! * town;
    if (w > 0) { const n = Math.floor(w), k = n + (dither(x, y, w - n) ? 1 : 0); if (k > 0) return TOWN[Math.min(6, k)]!; }
    const q = BLUE[i]! + town * 2.6 * soft((y - 58) / 40), z = q + (a[x]! * u + b[x]! * v) * Math.min(1, q), n = Math.floor(z); return z <= 0 ? DEEP[0]! : DEEP[Math.min(6, n + (dither(x, y, z - n) ? 1 : 0))]!;
  });
  // the far stars. Some of them blink
  for (let i = 0; i < 150; i++) { const x = Math.floor(hash(i, 41) * W), near = i % 3 === 0, y = Math.floor(near ? 66 - x * 0.2 + (hash(i, 42) - 0.5) * 34 : hash(i, 42) * 92); if (y > 0 && turn(t, 9, 2, i)) p.dot(x, y - cam, mix('#141a48', '#8c9cd8', hash(i, 43) ** 2)); }
}
/** How wide the ring of a low note is after `age` seconds. It takes 2.6 s and gets slower. */
const spread = (age: number) => 3 + (1 - (1 - age / 2.6) ** 2) * 70;
/** One note: a cross of light that opens like a flower, as large as the star is bright, and then a dot that twinkles. A
 *  low note also has two flat rings, as on water. */
function star(p: Hand, t: number, s: Star, gone: number) {
  const age = t - s.at; if (age < 0) return;
  if (s.low) for (const [late, k] of [[0, 1], [0.6, 0.55]] as const) { const u = (age - late) / 2.6; if (u >= 0 && u < 1) ring(p, s.x, s.y, Math.round(spread(age - late)), mix('#1c2458', s.c, k * (1 - u) ** 1.7), 0.4, u * 0.5 + (1 - k) * 0.2, Math.round(s.at * 100) + late * 10); }
  if (gone >= 1) return;
  // a ring of a later note lifts it by one dot
  const y = s.y - (STARS.some((o) => o.low && o.at > s.at && t - o.at < 1.4 && Math.abs(hypot(s.x - o.x, (s.y - o.y) / 0.4) - spread(t - o.at)) < 6) ? 1 : 0);
  // (a weak star ends as one dot, and a bright one as a cross of three or five)
  const open = 5 + Math.round(6 * s.mag), rest = s.mag < 0.3 ? 0 : s.mag < 0.75 ? 1 : 2, big = age < 0.3 ? 1 + Math.round((open - 1) * soft(age / 0.3)) : age < 1.5 ? Math.round(open - (open - rest) * soft((age - 0.3) / 1.2)) : turn(t, 5, 2, s.x) ? rest : Math.max(0, rest - 1), mid = mix('#1c2458', s.c, 0.62), low = mix('#1c2458', s.c, 0.3);
  if (age < 1.6 && !s.low) glow(p, s.x, y, open + 4, mix('#1c2458', s.c, 0.3), 0.5 * soft(age / 0.3) * (1 - soft(age / 1.6)));
  for (let i = big; i > 0; i--) { const c = i > big * 0.66 ? low : i > big * 0.33 ? mid : s.c; p.cross(s.x, y, i, c); }
  if (big > 4) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { p.dot(s.x + i, y + j, s.c); if (big > 7) p.dot(s.x + i * 2, y + j * 2, mid); }
  p.dot(s.x, y, age < 1.6 ? '#ffffff' : mix('#1c2458', s.c, 0.55 + 0.45 * s.mag));
}
/** Somebody behind glass, as a dark shape: 0 nobody, 1 a person, 2 a cat, 3 a plant, 4 a lamp and a table. */
function shape(p: Hand, w: number, h: number, who: number, c: string, t: number, seed: number) {
  const s = h / 9, m = Math.round(w * 0.36), nod = turn(t, 6, 2, seed) === 0 ? 1 : 0;
  if (who === 1) { const r = Math.round(2 * s), head = Math.round(3 * s), body = Math.round(1.8 * s), top = h - body - head - 1 + nod; p.rect(m - r + 1, top - 1, r * 2 - 1, h, c); p.rect(m - r, top, r * 2 + 1, head, c); p.rect(m - r - 1, h - body, r * 2 + 3, body, c); }
  else if (who === 2) { const x = w - 11; p.rect(x, h - 4, 6, 4, c); p.rect(x - 2, h - 6 + nod, 4, 4, c); p.dot(x - 2, h - 7 + nod, c); p.dot(x + 1, h - 7 + nod, c); p.path([[x + 5, h - 2], [x + 8, h - 3], [x + 8, h - 5 - nod * 2]], c); }
  else if (who === 3) { p.rect(m - 2, h - 3, 5, 3, c); p.path([[m, h - 3], [m - 3, h - 7]], c); p.path([[m, h - 3], [m + 1 + nod, h - 8]], c); p.path([[m, h - 3], [m + 4, h - 6]], c); }
  else if (who === 4) { p.rect(m, 0, 1, 2, c); p.rect(m - 2, 2, 5, 1, c); p.rect(m - 4, h - 3, 10, 1, c); p.rect(m - 3, h - 3, 1, 3, c); p.rect(m + 4, h - 3, 1, 3, c); }
}
/** The light round a window, and the lit window with its middle at (x, y). `k` is how bright it is. The light of all windows
 *  comes first, so that it does not lie on the glass of another one. */
const halo = (p: Hand, a: Pane, k: number) => glow(p, a.x, a.y, a.w * 1.5, mix('#14132c', a.c, 0.45), 0.6 * k, 0.8);
function pane(p: Hand, a: Pane, t: number, k: number) {
  const x = a.x - (a.w >> 1), y = a.y - (a.h >> 1), c = mix('#14132c', a.c, k), dark = mix(a.c, NIGHT.black, 0.78);
  p.box(x - 1, y - 1, a.w + 2, a.h + 2, mix(c, NIGHT.black, 0.6), c); p.rect(x, y, a.w, Math.max(2, a.h >> 2), mix(c, CREAM, 0.45 * k)); p.rect(x - 2, y + a.h, a.w + 4, 1, mix(c, NIGHT.wall, 0.45));
  p.within(x, y, a.w, a.h, () => shape(p, a.w, a.h, a.who, dark, t, a.x));
  const n = Math.round(a.w / 6), cloth = mix(c, '#5c3850', 0.4); for (let i = 0; i < n; i++) { p.rect(x + i, y, 1, a.h, i & 1 ? cloth : mix(cloth, NIGHT.black, 0.25)); p.rect(x + a.w - 1 - i, y, 1, a.h, i & 1 ? cloth : mix(cloth, NIGHT.black, 0.25)); }
  p.rect(x + (a.w >> 1), y, 1, a.h, dark);
}
/** The roofs and the walls. `see` is how well the eye sees in the dark: at 0 all of it is as black as the sky. */
function roofs(p: Hand, t: number, see: number) {
  const c = (to: string, k = 1) => mix(NIGHT.black, to, see * k), line = c('#2c2b58'), edge = c('#3c3b74');
  // the town behind: low roofs with very small lights, a chimney, a pylon, a crane that blinks
  p.rect(0, 131, W, TALL, c('#110f29')); for (let i = 0; i < 27; i++) { const x = i * 12 - 4 + hash(i, 5) * 5, y = 116 + Math.floor(hash(i, 6) * 13), w = 9 + Math.floor(hash(i, 7) * 9); p.rect(x, y, w, TALL, c('#141230')); p.rect(x, y, w, 1, c('#241f48')); if (i % 4 === 1) p.rect(x + 3, y - 4, 1, 4, c('#141230')); for (let q = 0; q < 8; q++) if (hash(i, q, 8) < 0.42 && turn(t, 23, 1, i * 8 + q)) p.rect(x + 2 + (q & 1) * 4, y + 3 + (q >> 1) * 4, 2, 1, mix(NIGHT.black, pickOf(LAMPS, hash(i, q, 9)), see * 0.62)); }
  p.path([[60, 128], [64, 98], [68, 128]], c('#1c1a40')); p.path([[57, 106], [71, 106]], c('#1c1a40')); p.path([[59, 112], [69, 112]], c('#1c1a40')); p.path([[62, 118], [67, 110]], c('#1c1a40'));
  // the long block: ten bays, six floors that we see
  p.rect(62, 128, 200, 98, c('#0f0e24')); p.rect(60, 126, 204, 3, c('#1b1a3c')); p.rect(60, 126, 204, 1, line);
  for (let x = 63; x < 262; x += 5) p.rect(x, 121, 1, 5, line); p.rect(62, 121, 200, 1, line);
  // on the roof: the tank, the stairs house with its lamp, the aerials, a line of washing that somebody forgot
  for (const x of [82, 90, 98, 104]) p.rect(x, 116, 1, 10, c('#201f48')); p.path([[82, 125], [90, 117], [98, 125], [104, 117]], c('#201f48')); p.rect(80, 101, 27, 15, c('#17163a')); p.rect(82, 99, 23, 2, c('#17163a')); p.rect(82, 99, 23, 1, edge); p.rect(80, 106, 27, 1, c('#24234e')); p.rect(80, 112, 27, 1, c('#24234e')); p.rect(104, 101, 1, 15, line); p.rect(109, 99, 1, 27, line); p.rect(112, 99, 1, 27, line); for (let y = 101; y < 126; y += 3) p.rect(109, y, 4, 1, line);
  p.rect(176, 108, 32, 18, c('#17163a')); p.rect(174, 106, 36, 2, c('#24234e')); p.rect(174, 106, 36, 1, edge); p.rect(182, 113, 9, 13, c('#0b0a1c')); p.rect(182, 113, 9, 1, line); p.dot(189, 120, line); p.rect(196, 113, 7, 5, c('#0b0a1c')); p.rect(186, 110, 2, 2, mix(NIGHT.black, AMBER, see * (turn(t, 13, 3, 4) ? 0.9 : 0.4)));
  for (const [x, y, n] of [[138, 100, 4], [222, 96, 5], [240, 108, 3]] as const) { p.rect(x, y, 1, 126 - y, c('#24234e')); for (let i = 0; i < n; i++) p.rect(x - 6 + i, y + i * 3, 12 - i * 2, 1, c('#2c2b58')); }
  p.path([[142, 114], [152, 116], [164, 114]], line); p.rect(142, 113, 1, 13, line); p.rect(164, 113, 1, 13, line); for (let i = 0; i < 3; i++) p.rect(146 + i * 6 + turn(t, 2, 1.5, i), 116, 4, 5 + (i & 1), c('#34305c'));
  for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) {
    const n = j * 10 + i, x = 62 + i * 20, y = 140 + j * 16, d = hash(n, 31); p.box(x + 3, y - 5, 15, 11, c('#1b1a3c'), c('#0a0a1c')); if (d < 0.35) p.rect(x + 4, y - 4, 5, 9, c('#15143a')); else if (d < 0.55) p.rect(x + 12, y - 4, 5, 9, c('#191638')); p.path([[x + 13, y - 3], [x + 10, y + 1]], c('#1e2250')); p.rect(x + 10, y - 4, 1, 9, c('#1b1a3c'));
    // each bay has its small balcony, and most have something on it
    p.rect(x + 1, y + 9, 18, 2, c('#201f48')); p.rect(x + 1, y + 4, 18, 1, c('#2c2b58')); for (let q = 0; q < 6; q++) p.rect(x + 2 + q * 3, y + 5, 1, 4, c('#1d1c40'));
    const o = Math.floor(hash(n, 32) * 6); if (o === 0) { p.rect(x + 12, y + 4, 6, 5, c('#34345c')); p.rect(x + 13, y + 5, 3, 3, c('#17163a')); } else if (o === 1) { p.rect(x + 3, y + 3, 5, 5 + turn(t, 2, 1.5, n), c('#3a3058')); p.rect(x + 9, y + 3, 4, 4, c('#2a3a5c')); } else if (o === 2) { p.rect(x + 3, y + 2, 1, 2, c('#28504c')); p.rect(x + 6, y + 1, 1, 3, c('#28504c')); p.rect(x + 5, y + 2, 3, 1, c('#28504c')); }
  }
  for (const x of [101, 161, 221]) { p.rect(x, 129, 2, 97, c('#24234e')); for (let y = 139; y < TALL; y += 16) p.rect(x - 1, y, 4, 1, line); }
  // the house on the left, nearer
  p.rect(0, 148, 60, 78, c('#0c0b1e')); p.rect(0, 146, 62, 3, c('#24234e')); p.rect(0, 146, 62, 1, edge); p.rect(59, 149, 1, 77, line); p.rect(8, 138, 14, 8, c('#17163a')); p.rect(8, 138, 14, 1, line); p.rect(14, 132, 1, 6, line); p.rect(12, 132, 5, 1, line); p.rect(33, 149, 2, 77, c('#1b1a3c'));
  for (const y of [168, 192, 216]) for (const x of [22, 46]) { p.box(x - 10, y - 8, 21, 16, c('#201f48'), c('#090919')); p.rect(x, y - 7, 1, 14, c('#201f48')); p.path([[x + 6, y - 5], [x + 2, y + 2]], c('#1e2250')); p.rect(x - 11, y + 8, 23, 2, c('#2c2b58')); for (let q = 0; q < 3; q++) if (hash(x, y, q) < 0.6) { p.rect(x - 8 + q * 7, y + 5, 4, 3, c('#4c3048')); p.path([[x - 6 + q * 7, y + 5], [x - 7 + q * 7 + turn(t, 2, 1, q + x), y + 1]], c('#28504c')); } }
  // the house on the right is next to us
  p.rect(268, 108, 52, 118, c('#0a0a1a')); p.rect(265, 105, 55, 4, c('#24234e')); p.rect(265, 105, 55, 1, edge); p.rect(268, 109, 1, 117, line); p.rect(271, 109, 3, 117, c('#1b1a3c')); for (let y = 118; y < TALL; y += 23) p.rect(270, y, 5, 2, line);
  p.rect(288, 88, 1, 17, line); p.path([[280, 90], [297, 86]], line); p.path([[282, 94], [295, 91]], line); p.poly([[302, 105], [306, 94], [317, 99], [314, 105]], c('#201f48'));
  for (const y of [136, 182]) { p.rect(277, y - 16, 38, 32, c('#24234e')); p.rect(279, y - 14, 34, 28, c('#080816')); p.rect(296, y - 14, 1, 28, c('#24234e')); for (let q = 0; q < 6; q++) p.rect(279 + q, y - 14, 1, 28, c(q & 1 ? '#1d1838' : '#15122c')); p.path([[309, y - 11], [301, y + 3]], c('#1e2250')); p.path([[311, y - 7], [306, y + 2]], c('#1e2250')); p.rect(275, y + 16, 45, 3, c('#34336a')); p.rect(275, y + 19, 45, 1, c('#0a0a1a')); }
  p.rect(280, 192, 6, 5, c('#5c3850')); p.path([[283, 192], [281, 186], [279, 184]], c('#30584c')); p.path([[283, 192], [286, 185 - turn(t, 2, 1.5, 3)]], c('#30584c'));
}
/** The break: each drum slams one room of the climb over the dark house. After the last one the pipes, the lift shaft and
 *  the slabs shoot up between the rooms, from left to right, and hit the top on the crash. */
function slams(k: Kit, p: Hand, t: number) {
  if (t < HITS[0]!) return; const o = k.b; o.dots.fill(0); climbPage(o, t, false);
  HITS.forEach((at, i) => {
    const u = clamp01((t - at + 0.034) / 0.1), spot = ROOM_OF[i]; if (t < at - 0.004 || !spot) return;
    const [c, r] = spot, x0 = ACROSS[c]!, y0 = DOWN[r]!, w = ACROSS[c + 1]! - x0, h = DOWN[r + 1]! - y0, dx = Math.round((w / 2) * 0.5 * (1 - u)), dy = Math.round((h / 2) * 0.5 * (1 - u)) , y = y0 + jolt(t, at, 2);
    p.rect(x0 + dx, y + dy, w - dx * 2, h - dy * 2, NIGHT.black); p.within(x0 + dx + 2, y + dy + 2, w - dx * 2 - 4, h - dy * 2 - 4, () => p.each(0, 0, w - dx * 2 - 4, h - dy * 2 - 4, (_v, a, b) => o.dots[Math.min(H - 1, y0 + dy + 2 + b) * W + x0 + dx + 2 + a]!));
  });
  if (t <= PIPES) return; climbPage(k.a, t);
  const front = [0.14, 0.07, 0].map((late) => Math.round(H * (1 - slam(t, CLIMB - late, 0.2)))); p.each(0, 0, W, H, (v, x, y) => { const f = front[x < 60 ? 0 : x < 180 ? 1 : 2]!; return y >= f ? k.a.dots[y * W + x]! : v; });
}
/** 0:00 to 0:08.7. The notes put the stars in the sky, the low ones are windows, and the drums bring the rooms. */
function night(k: Kit, q: Cue) {
  const p = k.page, t = q.t, cam = Math.round(TILT * slam(t, LANDS, 0.45)) + jolt(t, LANDS, 3), town = soft(ramp(t, 5.6, 6.8)), see = soft(ramp(t, 5.6, 6.6));
  p.t = t; sky(p, t, cam, town);
  p.within(0, -cam, W, TALL, () => {
    for (const s of STARS) if (!s.low) star(p, t, s, 0);
    if (see) roofs(p, t, see);
    // the low stars get square, one on each half beat, and are windows with a warm lamp
    const lit: (readonly [Pane, number])[] = []; STARS.filter((s) => s.low).forEach((s, i) => {
      const u = ramp(t, bar(5, 1 + i / 2) - 0.03, bar(5, 1 + i / 2) + 0.08); star(p, t, s, u); if (!u) return;
      const big = s.x < 60 ? MIDDLE : SMALL, w = 1 + 2 * Math.round(((big.w - 1) / 2) * soft(u)), h = 1 + 2 * Math.round(((big.h - 1) / 2) * soft(u)); lit.push([{ x: s.x, y: s.y, w, h, c: mix(s.c, i % 2 ? AMBER : '#e08a3c', u * 0.8), who: u === 1 ? [3, 1, 4, 1, 2][i]! : 0 }, 0.55 + 0.3 * u]);
    });
    for (const [a, k] of lit) halo(p, a, k); for (const [a, k] of lit) pane(p, a, t, k);
    if (see > 0.4) for (let i = 0; i < 5; i++) bird(p, 84 + i * 5, 99, mix(NIGHT.black, '#34305c', see), i);
  });
  slams(k, p, t);
}

export const SKY: readonly Shot<Kit>[] = [{ at: 0, name: 'stars and the break', draw: night }];
