// "Sleep", break 5 and interlude 2, 2:42.9 to 3:06: the deep dream. One long view along a boardwalk, with no cut:
//   2:42.9  the white cloth sinks into dark water. The poles stay, and the five hits switch on what is between them
//   2:44.4  the festival over the water: stalls, lanterns and fireworks, and people of the dream at their small routines
//   2:50.2  the Other Self goes ahead and drops the ribbon in knots, and Rin picks them up. A train goes over the water
//   2:56.0  the boardwalk goes up through clocks, doors and windows. Cloud lies on both sides of it, so nothing is high
//   3:01.8  the end of the boardwalk. The Other Self turns a telescope to the moon
//   3:04.7  she looks into it, and we cut to what she sees (_sleep-drift-moon.ts): the shell of the cannon hits the moon, and the moon is the clock of the bridge
// What plays what: kick and snare are Rin's steps, each bell is a lamp on the wire, the low bell is a knot, the hats are the
// stars, the snare also moves the hands of the clocks and the oars, `air` is the mist, and `pad` is the light of the sky.
import { lighted, shine, veil } from '@pve/engine/dotlight';
import { abgr, blend, bright } from '@pve/engine/dotpage';
import { countUpTo, lerp, hypot } from '@pve/engine/util';
import { far } from './_hand-life';
import { disc } from './_sleep-city';
import { alarm, angler, bedBoat, bench, booth, clock, cuckoo, cupBoat, farPane, guest, koi, lantern, lonelyDoor, napCat, paneWalk, phoneBox, plop, raft, seaTrain, skyDoor, skyPane, stall, stroller, sweeper, tub, umbrellaSheep, whale, winder } from './_sleep-drift-things';
import { AIRS, BREAK, CRASH, END, GOES, HATS, HORIZON, LAMPS_ON, LOOKS, PAD, RISE, SNARES, UNIT, WATER, camX, camY, deck, keyed, otherAt, passing, rinAt, swell } from './_sleep-drift-way';
import { cardOf, coverOf, hang, onCard } from './_sleep-drift-photo';
import { FIRES as SHOT, cannonAt, moon, moonAt, scope, shell } from './_sleep-drift-moon';
import { SKY_W, cloudAt, lay, wire, world } from './_sleep-drift-world';
import { goThrough, lightsOn } from './_sleep-fill';
import { FIGURES, H, Hand, W, clamp01, depthSpace, dither, hash, held, jolt, lit, mix, ramp, rin, slam, soft, type Kit, type P2 } from './_sleep-kit';
import { OTHER_INKS, other, otherPose, ribbon } from './_sleep-other';
import { anchorsOf, type PixelPose } from './_pixel-rin';
import { ACTS } from './_pixel-rin-acts';
import type { Place } from '@pve/engine/dotcast';
import { stand } from './_cast';
import { stroll } from './_people';
import type { Part } from './_sleep-stage';
import { dropping, landing, type Who } from './_sleep-dive';
import { INTO_PHOTO, fall, lastWords, memories, plunge, type Into } from './_sleep-fall';
import { beatOf, eyeAt, nearTo } from './_sleep-penrose';

// ---- the sky and the water ----------------------------------------------------------------------------------------------------
/** The six levels of the sky in each unit: deep blue, violet, rose, and dark again round the warm door. */
const SKIES = [['#070a26', '#0c1238', '#141e50', '#1d2f6c', '#2c4a8c', '#4c70b0'], ['#0b0828', '#130f3c', '#201a56', '#322b74', '#4c4294', '#7864b4'], ['#130c34', '#22154c', '#381f66', '#56307c', '#7c4890', '#b070a4'], ['#0f0a2e', '#1b1146', '#2c1a5c', '#442a72', '#664084', '#9c609c']] as const;
function sky(p: Hand, t: number) {
  const u = keyed(t, [[UNIT[0] + 3.4, 0], [UNIT[1] + 1.4, 1], [UNIT[2] - 0.6, 1], [UNIT[2] + 2.8, 2], [UNIT[3] - 0.4, 2], [UNIT[3] + 2.6, 3]]), a = SKIES[Math.floor(u)]!, b = SKIES[Math.min(3, Math.floor(u) + 1)]!, light = swell(PAD, t), ink = a.map((c, i) => abgr(mix(mix(c, b[i]!, u % 1), '#b8b0f0', light * 0.05 * i))), at = Math.min(SKY_W - W, Math.max(0, Math.round((camX(t) - camX(CRASH)) * 0.05 + 3))), up = Math.round(camY(t) * 0.12), s = world().sky, d = p.dots;
  for (let y = 0; y < H; y++) { const o = Math.max(0, Math.min(H - 1, y + up)) * SKY_W + at; for (let x = 0; x < W; x++) d[y * W + x] = ink[s[o + x]!]!; }
  // stars: each hat lights some of them
  const n = countUpTo(HATS, t), s0 = n ? t - HATS[n - 1]! : 9;
  for (let i = 0; i < 150; i++) { const x = ((hash(i, 1) * 360 - camX(t) * 0.05) % 340 + 340) % 340 - 10, y = hash(i, 2) ** 1.4 * 92 - up, hot = s0 < 0.12 && hash(i, n, 3) < 0.14, c = hot ? '#ffffff' : ['#5c70b8', '#8c9cdc', '#c8c0f0', '#e8d8c0'][i % 4]!; p.dot(x, y, c); if (hot) { p.rect(x - 1, y, 3, 1, c); p.rect(x, y - 1, 1, 3, c); } }
  fireworks(p, t, up);
}
/** The festival over the town: a rocket goes up before each pad chord and on each third snare, and opens on it. The water has all of them too. */
const BURSTS = [...PAD.map((at) => ({ at, big: 1 })), ...SNARES.filter((_, i) => i % 3 === 1).map((at) => ({ at, big: 0.62 }))].filter((b) => b.at > CRASH - 0.1 && b.at < 184.5);
const FIRES = [['#ffd878', '#f08c5c'], ['#ff9cc0', '#b85ca8'], ['#8ce4e0', '#4c8cc8'], ['#d0b4ff', '#7c64d0'], ['#fff0c0', '#e0a860']] as const;
function fireworks(p: Hand, t: number, up: number) {
  BURSTS.forEach((b, n) => {
    const s = t - b.at, x = Math.round(passing(t, b.at, 36 + hash(n, 81) * 220, 0.12)), y = 20 + hash(n, 82) * 24 - up, [hot, cool] = FIRES[n % 5]!; if (s < -0.7 || s > 2.4) return;
    if (s < 0) { const u = 1 + s / 0.7, q = 84 - (84 - y) * (1 - (1 - u) ** 2); for (let i = 0; i < 7; i++) if (dither(i, n, 1 - i / 8)) p.dot(x + Math.round(Math.sin(i + t * 20) * 0.6), q + i * 2, i < 2 ? '#fff4d0' : cool); return; }
    // each ray is a streak that starts white, gets its colour, bends down and goes out dot by dot
    const R = (18 + 24 * b.big) * (1 - Math.exp(-s * 3.6)), drop = 6.5 * s * s, many = Math.round(16 * b.big + 10), old = ramp(s, 0.7, 2.3); if (s < 0.09) { disc(p, x, y, 2 * b.big + 1, '#ffffff'); p.rect(x - 7, y, 15, 1, hot); p.rect(x, y - 7, 1, 15, hot); } if (s < 1.1) shine(p, x, y, 34 + R, hot, 0.42 * (1 - s / 1.1) ** 1.6);
    for (const [far, k] of [[1, 0], [0.62, 1], [0.32, 2]] as const) for (let i = 0; i < many; i++) { if (k === 2 && i & 1) continue; const a = ((i + k * 0.5) / many) * 6.2832 + n, own = far * (0.92 + 0.16 * hash(n, i, k, 84)), c = Math.cos(a), q = Math.sin(a); for (let j = 0; j < 7; j++) { const u = 1 - j * 0.075; if (R * own * u < 2 || hash(n, i, j, 83 + k) < old * 1.15 - j * 0.02) continue; p.dot(x + c * R * own * u, y + q * R * own * u + drop * u * u, j === 0 ? (s < 1.2 ? '#ffffff' : hot) : j < 3 ? hot : k === 1 ? mix(cool, hot, 0.4) : mix(cool, '#1c1c50', (j - 3) * 0.1 + old * 0.3)); } if (s > 0.9 && s < 2.2 && Math.floor(t * 9 + i * 3) % 5 === 0) p.dot(x + c * R * own + 1, y + q * R * own + drop + 2, '#fff8e0'); }
  });
}
/** The sky and the town again in the water, broken by small waves, and the way of the moon on it. */
function mirror(p: Hand, t: number, y0: number, u: number) {
  const d = p.dots, w = held(t, 8) * 2, deep = abgr(mix('#0a1240', '#1c1244', u)), light = abgr('#7c94e0');
  for (let y = Math.max(0, y0); y < H; y++) { const n = y - y0, from = Math.max(0, y0 - 1 - Math.floor(n * 0.86)), k = Math.min(20, 9 + (n >> 3)), s = Math.round(Math.sin(n * 0.9 + w) * (0.6 + n * 0.035)); for (let x = 0; x < W; x++) { const v = d[from * W + Math.max(0, Math.min(W - 1, x + s + (((x >> 3) + n) & 1)))]!; d[y * W + x] = blend(v, deep, k); } }
  p.rect(0, y0, W, 1, mix('#5c74c8', '#a878b8', u));
  { const x = Math.round(moonAt(t).x), c = abgr('#fff0c8'); for (let n = 3; n < H - y0; n += 2) { const out = 4 + n * 0.16, s = Math.sin(n * 2.1 + w * 1.4); if (s < -0.35) continue; const a = Math.round(x + Math.sin(n * 1.3 + w) * 2 - out * (0.5 + 0.5 * s)), b = Math.round(out * (1 + s)); for (let q = Math.max(0, a); q < Math.min(W, a + b); q++) d[(y0 + n) * W + q] = blend(d[(y0 + n) * W + q]!, c, Math.max(4, 15 - (n >> 3))); } }
  for (let i = 0; i < 46; i++) { const n = hash(i, 51) ** 1.5 * 96 + 2, long = 2 + n * 0.09, x = ((hash(i, 52) * 360 - camX(t) * (0.24 + n * 0.007)) % 350 + 350) % 350 - 12; if (Math.sin(w * 0.9 + i * 2.3) > -0.1) for (let q = 0; q < long; q++) { const a = Math.round(x + q), b = y0 + Math.round(n); if (a >= 0 && a < W && b >= 0 && b < H) d[b * W + a] = blend(d[b * W + a]!, light, 13); } }
}
/** Mist in flat long pieces. */
function mist(p: Hand, t: number, y: number, h: number, k: number, c: string, z: number) {
  k *= 1 - ramp(t, GOES - 0.9, GOES - 0.05); if (k < 0.04) return; const s = held(t, 12) * 5 + camX(t) * z; veil(p, 0, y, W, h, c, (i, j) => { const e = 1 - Math.abs((j - y) / h - 0.5) * 2, n = Math.sin((i + s) * 0.028 + j * 0.16) + Math.sin((i + s * 1.6) * 0.051 - j * 0.23 + 2); return 0.8 * k * e * Math.max(0, 0.42 + 0.34 * n); });
}

// ---- what floats in the sky from the third unit on --------------------------------------------------------------------------
interface Float { kind: 'pane' | 'door' | 'clock' | 'alarm' | 'cuckoo'; /** Where it is in the last picture. */ x: number; y: number; r: number; i: number }
/** They all go at one speed, so none of them comes over another one, and none of them crosses the moon. */
const SLOW = 0.4, FLOATS: readonly Float[] = ([
  ['clock', -112, 42, 13, 1], ['pane', -78, 84, 0, 1], ['door', -46, 46, 14, 2], ['alarm', -12, 92, 10, 2], ['clock', 36, 30, 15, 2], ['door', 20, 78, 14, 3], ['pane', 82, 52, 0, 4], ['cuckoo', 60, 94, 0, 0],
  ['pane', 232, 92, 0, 0], ['door', 264, 98, 14, 0], ['clock', 298, 94, 12, 3], ['pane', 305, 34, 0, 5],
] as const).map(([kind, x, y, r, i]) => ({ kind, x, y, r, i }));
/** The place of a floating thing: it comes up out of the water, and then it bobs. */
function placed(f: Float, t: number, n: number): P2 { const up = ramp(t, 174.6 + n * 0.3, 177.4 + n * 0.3); return [Math.round(passing(t, 185, f.x, SLOW)), Math.round(f.y - (camY(t) - camY(185)) * 0.2 + (1 - soft(up)) * 130 + Math.sin(held(t, 6) * 1.1 + n * 1.9) * 2)]; }
/** The hands of all clocks go on by one hour mark on each snare, and swing a little too far. */
function ticks(t: number): number { const n = countUpTo(SNARES, t), at = SNARES[n - 1]; return n + (at === undefined ? 0 : jolt(t, at, 3) * 0.09); }
/** The windows of the town go up first, small and many. They come up behind the houses, and they go up behind the moon. */
function townWindows(p: Hand, t: number) {
  if (t < 174.4) return;
  for (let i = 0; i < 30; i++) { const from = 174.4 + hash(i, 61) * 4.6, u = soft(ramp(t, from, from + 3.4)); if (u <= 0) continue; const x = ((i * 12.4 - (camX(t) - 380) * 0.2) % 372 + 372) % 372 - 26, y = 78 - camY(t) * 0.3 - u * (12 + hash(i, 64) * 96) + Math.sin(held(t, 5) + i) * 1.5; farPane(p, x, y, i, 0.5 - u * 0.25); }
}
function floats(p: Hand, t: number) {
  if (t < 174.4) return; const tick = ticks(t), sn = countUpTo(SNARES, t), out = clamp01(1 - (t - (SNARES[sn - 1] ?? 0) - 0.35) / 0.12);
  FLOATS.forEach((f, n) => {
    const [x, y] = placed(f, t, n), r = f.r; if (x < -40 || x > W + 40 || y > H + 40) return; const on = (sn + n) % 3 === 0;
    if (f.kind === 'pane') skyPane(p, x, y, f.i, t); else if (f.kind === 'clock') clock(p, x, y, r, tick, f.i, 0.15); else if (f.kind === 'alarm') alarm(p, x, y, r, t, tick, f.i); else if (f.kind === 'cuckoo') cuckoo(p, x, y, t, tick, sn % 2 ? out : 0);
    else skyDoor(p, x, y + r, r, Math.round(r * 1.75), f.i, on ? soft(ramp(t, SNARES[sn - 1]! - 0.02, SNARES[sn - 1]! + 0.2)) : 0);
  });
}

/** The water at the boardwalk, cut open: a clear line of light, the shadow of the boardwalk over it, and all that is below it lies under water. */
const DEPTH = ['#2460a0', '#1c4c8c', '#163c78', '#102c60'].map(abgr);
function under(p: Hand, t: number, cx: number, cy: number) {
  const L = WATER - cy, w = held(t, 8), d = p.dots, shade = abgr('#0a1038'), line = abgr('#e0f0ff'), low = abgr('#7cb0e8'), glint = abgr('#68a8dc'); if (L >= H + 12) return;
  for (let y = Math.max(0, L - 12); y < Math.min(H, L); y++) for (let x = 0; x < W; x++) d[y * W + x] = blend(d[y * W + x]!, shade, 13);
  for (let x = 0; x < W; x++) {
    const X = x + cx, up = Math.round(0.8 * Math.sin(X * 0.07 + w * 1.6) + 0.5 * Math.sin(X * 0.19 - w * 2.1));
    for (let y = Math.max(0, L + up); y < H; y++) { const n = y - L - up, v = n / 7, q = Math.min(3, Math.floor(v)), c = DEPTH[Math.min(3, q + (dither(X, y, v - q) ? 1 : 0))]!; d[y * W + x] = n === 0 ? line : n === 1 ? low : n < 12 && Math.sin(X * 0.11 + n * 0.5 + w) + Math.sin(X * 0.047 - w * 0.7 + n * 0.3) > 1.35 ? blend(c, glint, 14 - n) : c; }
  }
}

// ---- on the water ----------------------------------------------------------------------------------------------------------------
const TRAIN = UNIT[1];
function water(k: Kit, p: Hand, t: number) {
  const down = -camY(t) * 0.55 + 60 * soft(ramp(t, 176.4, 179.4)), at = (sx: number, z: number) => passing(t, CRASH, sx, z), n = countUpTo(SNARES, t), pull = 1 - soft(ramp(t, SNARES[n - 1] ?? 0, (SNARES[n - 1] ?? 0) + 0.7));
  if (t > TRAIN - 0.3 && t < TRAIN + 6.4) seaTrain(p, -30 + (t - TRAIN) * 96, HORIZON + 7, t);
  // far away somebody goes over the water as if it was a street
  for (let i = 0; i < 8; i++) { const dir = i & 1 ? 1 : -1, x = Math.round(at(30 + i * 62, 0.3) + dir * (held(t, 5) - CRASH) * 4), y = Math.round(HORIZON + 10 + (i % 3) * 3 + down * 0.6), c = ['#e8909c', '#8cd0d8', '#f0c878', '#b8a8f0'][i % 4]!; if (x < -9 || x > W + 9) continue; far(p, x, y, '#4c58a0', '#241c4c', i); p.rect(x, y - 13, 1, 5, '#a8a0d8'); p.rect(x - 2, y - 15, 5, 1, mix(c, '#ffffff', 0.4)); p.rect(x - 4, y - 14, 9, 2, c); p.rect(x - 4, y + 2, 9, 1, '#5c74c8'); p.rect(x - 1, y + 4, 3, 1, mix(c, '#1c2458', 0.5)); }
  const seen = (x: number, w: number, draw: () => void) => { if (x > -w && x < W + w) draw(); };
  const X = [at(58, 0.5) + 6 * Math.min(4, n * 0.4), at(152, 0.42), at(246, 0.5), at(330, 0.44), at(394, 0.5), at(474, 0.5), at(544, 0.52), at(330, 0.5)].map(Math.round), y = (a: number) => Math.round(a + down);
  seen(X[1]!, 60, () => whale(p, X[1]!, y(101), t, soft(ramp(t, 166.2, 166.6)) * (1 - soft(ramp(t, 167.8, 168.6))) + soft(ramp(t, TRAIN, TRAIN + 0.3)) * (1 - ramp(t, TRAIN + 1.2, TRAIN + 2))));
  seen(X[3]!, 34, () => phoneBox(p, X[3]!, y(108), t)); seen(X[0]!, 34, () => cupBoat(p, X[0]!, y(111), t, pull)); seen(X[2]!, 34, () => bedBoat(p, X[2]!, y(110), t));
  seen(X[4]!, 34, () => tub(p, X[4]!, y(112), t)); seen(X[5]!, 50, () => raft(k, p, X[5]!, y(114), t, n)); seen(X[6]!, 40, () => cupBoat(p, X[6]!, y(110), t, pull, 1));
}

// ---- the lamps --------------------------------------------------------------------------------------------------------------------------
const GLOWS = ['#ffd070', '#7ce8d8', '#ff9cb8', '#a0b4ff', '#ffb070', '#d0a0ff'] as const;
/** The light of the lamps on what is behind them. */
function lampLight(p: Hand, t: number, cx: number, cy: number) { LAMPS_ON.forEach((l, i) => { const x = Math.round(l.x - cx), s = t - l.at; if (s < -0.004 || x < -40 || x > W + 40) return; const hot = clamp01(1 - s / 0.6); shine(p, x, wire(l.x) - cy + l.long + 4, 25 + hot * 12, GLOWS[i % 6]!, 0.6 + hot * 0.3); }); }
/** The buoys on the wire. Each is dark until its bell rings. Later in the way they are watches on chains. */
function lamps(p: Hand, t: number, cx: number, cy: number) {
  LAMPS_ON.forEach((l, i) => {
    const X = l.x - cx; if (X < -20 || X > W + 20) return; const s = t - l.at, on = s >= -0.004, light = on ? 0.86 + 0.14 * clamp01(1 - s / 0.6) : 0, sway = Math.round(Math.sin(held(t, 8) * 1.5 + i * 0.9) * (on && s < 1.2 ? 2 : 1)), top = wire(l.x) - cy, y = Math.round(top + l.long + 4), x = Math.round(X + sway), c = GLOWS[i % 6]!, hot = on ? clamp01(1 - s / 0.6) : 0, body = on ? mix(c, '#ffffff', 0.15 + hot * 0.6) : mix(mix(c, '#fff4e0', 0.3), '#5c5898', 0.55);
    p.line(X, top, x, y - 5, '#9c94d0');
    if (l.x > RISE.from + 40) { p.rect(x - 1, y - 7, 3, 3, '#e0b060'); disc(p, x, y, 5, '#141440'); disc(p, x, y, 4, on ? '#ffd880' : '#a08898'); disc(p, x, y, 3, body); p.line(x, y, x, y - 2, '#38285c'); p.line(x, y, x + (Math.floor(ticks(t) + i) % 2 ? 2 : -2), y, '#38285c'); }
    else lantern(p, x, y, hot > 0 ? mix(c, '#ffffff', hot * 0.5) : c, light);
    // the light runs down as a drop and makes a ring on the wood, and it lies on the water
    if (on && s < 1.1) { const u = s / 0.42, end = deck(l.x) - cy - 1; if (u < 1) { const q = y + 6 + (end - y - 6) * u * u; p.rect(x, q, 1, 3, c); p.dot(x, q + 2, '#ffffff'); } else plop(p, x, end, s - 0.42, mix(c, '#ffffff', 0.3)); }
    if (on && cloudAt(l.x) < 0.1) { const y0 = WATER - cy, v = abgr(c); for (let j = 1; j < 5; j++) if ((j + i + Math.floor(t * 6)) % 4) p.rect(X - 5 + j + Math.round(Math.sin(j * 1.9 + t * 3 + i) * 2), y0 - j * 2, 10 - j * 2, 1, mix(c, '#101848', 0.3 + j * 0.06)); p.each(X - 16, y0 + 1, 33, H, (o, a, b) => { const u = (b - y0) / 26, w = 6 + 9 * u, e = 1 - Math.abs(a - X) / w; return e <= 0 || u >= 1 ? o : lighted(o, v, 0.42 * (1 - u) * Math.min(1, e * 2), a, b); }); }
  });
}

/** What the buoys that are on do to everybody under them: each one has its own colour, and it is strong when its bell has just rung. */
const lanternLight = (t: number, cx: number, cy: number): Place => ({ lamps: LAMPS_ON.flatMap((l, i) => { const x = l.x - cx, s = t - l.at; return s < 0 || x < -70 || x > W + 70 ? [] : [{ at: [x, wire(l.x) - cy + l.long + 4] as const, color: GLOWS[i % 6]!, r: 86, k: 0.62 + 0.3 * clamp01(1 - s / 0.6) }]; }) });

// ---- the two ----------------------------------------------------------------------------------------------------------------------------------
/** They come into this place through the photo, from over the boardwalk: the inner self on the loud hit of the break, and Rin when the view starts to go in
 *  (the director: they jump into the photo). She lands on the crash. Before that the boardwalk is empty. */
const COME: Record<Who, readonly [from: number, lands: number]> = { she: [BREAK.stop, BREAK.stop + 0.3], me: [BREAK.go, CRASH] }, HIGH = 50, KNEES = 0.24;
/** How high she is over the boardwalk. She goes through the photo at its middle, which does not move when the photo gets larger, so she never slows down.
 *  Before she is in the photo she is on the same line, higher up. */
const fallTo = (who: Who, t: number) => { const [a, b] = COME[who], u = (t - a) / (b - a); return HIGH * (u < 0 ? 1 - 0.9 * u + 0.5 * u * u : 1 - 0.9 * u - 0.1 * u * u); }, highOf = (who: Who, t: number) => Math.round(Math.max(0, fallTo(who, t)));
/** The pose of somebody who comes down or lands, or null when she is there. */
const arrives = (who: Who, t: number): PixelPose | null => { const b = COME[who][1]; return t < b ? dropping(who, t) : t < b + KNEES ? landing(who, ramp(t, b, b + KNEES)) : null; };
/** Some dust where she lands. */
function dust(p: Hand, who: Who, t: number, x: number, y: number) { const s = t - COME[who][1]; if (s > 0 && s < 0.4) for (let i = 0; i < 8; i++) { const k = i & 1 ? 1 : -1, r = (6 + 26 * hash(i, 91)) * Math.sqrt(s * 2.5); p.rect(x + k * r, y - 1 - 9 * s * hash(i, 92), s < 0.2 ? 2 : 1, 1, '#c8d4ff'); } }
const WALK: readonly PixelPose[] = ACTS.walk.cels.map((c) => c.pose), GLOW = lit('#5c6cd0', 0.14);
/** The light line round both of them in the dream: the drawing in one colour, a dot to each side and up. */
const RIM = Object.fromEntries(Object.keys(OTHER_INKS).map((c) => [c, '#e0e8ff'])), ROUND = [[-1, 0], [1, 0], [0, -1]] as const;
/** Her inks with a dark line, which is between her and that edge. */
const SELF = { ...OTHER_INKS, o: '#1c2260', D: '#3c4898', b: '#fdfaff', B: '#b4b4ec' };
/** The Other Self goes ahead without a sound. Her steps do not need the drums. */
function double(p: Hand, t: number, cx: number, cy: number) {
  if (t < COME.she[0]) return; const x = otherAt(t), high = highOf('she', t), y = deck(x) - high, still = otherAt(t) - otherAt(t - 0.1) < 0.5, X = Math.round(x - camX(t)); // the camera goes with her: a camera that is rounded first makes her shake
  const back = t > 173.3 && t < 174 || t > 178.9 && t < 179.6;
  const pose: PixelPose = still ? { way: 2, eyes: 'half', ...(t > LOOKS + 0.7 ? { nod: -1, lean: 2, eyes: 'open', reach: [[0, 12, -3], [0, 8, 3]] } : t > LOOKS - 0.4 && { nod: -1, eyes: 'open', reach: [[0, 13, 1], null] }) } : { ...WALK[Math.floor(x / 3.1) % 8]!, way: 2, eyes: 'half', hair: -1, bow: [-1, 1], ...(t > LOOKS && { nod: -1, eyes: 'open', reach: [[0, 12, -1], null] }) };
  if (back) pose.look = 2; const comes = arrives('she', t); if (comes) { for (const key of Object.keys(pose)) delete pose[key as keyof PixelPose]; Object.assign(pose, comes); dust(p, 'she', t, X, deck(x) - cy); } const hair = { t, at: (T: number): P2 => [otherAt(T), deck(otherAt(T)) - highOf('she', T)], wind: (T: number) => -14 + 10 * Math.sin(T * 1.1) };
  // the ribbon that she took from Rin is her bow now, and its long ends fly behind her
  for (const q of [0, 1]) { const [kx, ky] = anchorsOf(otherPose(pose, t, hair)).knot, hx = X + kx - 1, hy = Math.round(y - cy) + ky; ribbon(p, [hx - 25 - q * 9, hy + 3 + q * 5 + Math.sin(held(t, 10) * 2 + q) * 3], [hx, hy], { sag: 2, wave: 2.6, t: -held(t, 12) - q, wide: 3 - q, color: '#fdfaff', dark: '#8c9cec' }); }
  for (const [a, b] of ROUND) other(p, pose, X + a, y - cy + b, { fade: 0, inks: RIM, hair });
  other(p, pose, X, y - cy, { fade: 0, inks: SELF, hair });
}
function lead(p: Hand, t: number, cx: number, cy: number) {
  if (t < COME.me[0]) return; const r = rinAt(t), y = deck(r.x) - cy, high = highOf('me', t), end = r.there, X = r.x - cx, w = WALK[r.cel]!;
  const eyes = t < 165.2 ? 'half' : (t * 0.37) % 1 < 0.05 ? 'shut' : 'open', pose: PixelPose = end ? { way: 2, nod: -1, eyes: 'open', mouth: 'small', arms: [[-14, 8, 6], t > 185.86 ? [62, 14] : [0, 6, 4]], sink: Math.floor(held(t, 2)) % 2 } : r.still > 0.12 ? { ...w, way: 2, eyes, bow: [0, 0] } : { ...w, way: 2, air: r.air, eyes, hair: r.air ? -2 : -1, bow: [r.air ? -2 : -1, r.air > 1 ? -1 : 0], hem: r.air ? -1 : 0 };
  const comes = arrives('me', t); if (comes) { p.each(X - 9, y - 1, 19, 3, (v, a, b) => (hypot((a - X) / 9, (b - y) / 2) < 1 - high / 100 ? blend(v, abgr('#1c1c58'), 18) : v)); for (const [a, b] of ROUND) rin(p, comes, X + a, y - high + b, RIM); rin(p, comes, X, y - high, GLOW); dust(p, 'me', t, X, y); return; }
  pose.bare = true; if (t > 167.2 && t < 168.4 || t > 179.8 && t < 180.7) pose.look = -2;
  p.each(X - 9, y - 1, 19, 3, (v, a, b) => (hypot((a - X) / 9, (b - y) / 2) < 1 ? blend(v, abgr('#1c1c58'), 18) : v)); for (const [a, b] of ROUND) rin(p, pose, X + a, y + b, RIM); stand(p, X, y, (q, a, b) => rin(q, pose, a, b, GLOW), lanternLight(t, cx, cy));
}

// ---- the end of the boardwalk ----------------------------------------------------------------------------------------------------------------------
/** A telescope for all, a plant and a cat. The Other Self turns the telescope to the moon. */
function lookout(p: Hand, t: number, cx: number, cy: number) {
  const x = END - cx, y = deck(END) - cy; if (x > W + 60 || y > H + 80) return;
  const m = moonAt(t), to = Math.atan2(m.y - (y - 36), m.x - x), a = lerp(-0.1, to, slam(t, LOOKS, 0.5)) + jolt(t, LOOKS, 2) * 0.02, c = Math.cos(a), s = Math.sin(a), at = (u: number): P2 => [x + c * u, y - 36 + s * u];
  for (const [w, ink] of [[4, '#141440'], [2, '#a87068']] as const) for (const f of [-11, 11, 1]) p.line(x, y - 33, x + f, y - (f === 1 ? 3 : 0), ink, w);
  const tube = (u: number, v: number, w: number, ink: string) => p.line(...at(u), ...at(v), ink, w);
  tube(-14, 22, 10, '#141440'); tube(-17, -13, 6, '#141440'); tube(-16, -13, 4, '#e8b458'); tube(-12, 8, 6, '#5c8cc0'); tube(9, 20, 8, '#4c74ac'); tube(18, 21, 8, '#e8b458'); tube(4, 6, 7, '#e8b458'); { const [i, j] = at(4); p.line(i - c * 14 + s * 2, j - s * 14 - c * 2, i + c * 2 + s * 2, j + s * 2 - c * 2, '#a8d0f0'); }
  disc(p, x, y - 34, 3, '#141440'); disc(p, x, y - 34, 2, '#e8b458');
  p.box(x + 46, y - 9, 11, 10, '#141440', '#c86c5c'); p.rect(x + 46, y - 10, 11, 2, '#e08c74'); for (const [i, h] of [[0, 15], [3, 22], [6, 18], [9, 12]] as const) p.path([[x + 51, y - 10], [x + 48 + i * 0.8, y - 10 - h * 0.6], [x + 44 + i * 1.7 + (held(t, 2) % 1 ? 1 : 0), y - 10 - h]], i & 1 ? '#5cac8c' : '#3c7c78', 2);
  napCat(p, x + 66, y + 1, t); shell(p, t); cannon(p, t, x + 112, y);
}
/** The cannon of the festival, and the man who has lit it. It fires on the snare, and its smoke stays for a moment. */
function cannon(p: Hand, t: number, man: number, foot: number) {
  const g = cannonAt(t); if (g.x > W + 40) return; const s = t - SHOT, back = s < 0 ? 0 : 5 * Math.exp(-s * 6), x = Math.round(g.x - g.c * back), y = Math.round(g.y - g.s * back * 0.4), at = (u: number): P2 => [x + g.c * u, y + g.s * u], tube = (u: number, v: number, w: number, ink: string, off = 0) => { const a = at(u), b = at(v); const h = (q: P2, v: number): P2 => [q[0] - g.s * v, q[1] + g.c * v]; p.poly([h(a, off - w / 2), h(b, off - w / 2), h(b, off + w / 2), h(a, off + w / 2)], ink); };
  guest(p, man, foot, 1, s < 0 ? 'point' : 'clap', undefined);
  tube(-9, 25, 15, '#141440'); tube(20, 26, 18, '#141440'); disc(p, ...at(-8), 7, '#141440'); disc(p, ...at(-8), 6, '#5c4c94'); tube(-8, 24, 13, '#5c4c94'); tube(-8, 24, 3, '#9484d0', -4); tube(-6, 24, 3, '#3c3470', 5); tube(21, 25, 16, '#e8b458'); tube(6, 8, 14, '#e8b458'); disc(p, ...at(-15), 2, '#e8b458');
  disc(p, x, foot - 7, 8, '#141440'); disc(p, x, foot - 7, 7, '#a87068'); disc(p, x, foot - 7, 5, '#4c3460'); for (let i = 0; i < 4; i++) { const a = i * 0.7854; p.line(x - Math.cos(a) * 6, foot - 7 - Math.sin(a) * 6, x + Math.cos(a) * 6, foot - 7 + Math.sin(a) * 6, '#a87068'); } disc(p, x, foot - 7, 2, '#e8b458');
  // the fuse burns down to the barrel, and then the shot
  const [fx, fy] = at(-9), left = clamp01(-s / 1.3); if (s < 0) { p.line(fx + 5, fy, fx + 5 + left * 8, fy - left * 7, '#e8dcc8'); const a = fx + 5 + left * 8, b = fy - left * 7, i = Math.floor(t * 16) % 3; p.rect(a - 1, b - 1, 3, 3, '#ffe890'); p.dot(a + i, b - 3, '#ffb050'); p.dot(a - 2, b - 1 - i, '#fff8e0'); return; }
  const [mx, my] = at(BARREL_END); if (s < 0.1) { disc(p, mx, my, 9, '#ffb868'); disc(p, mx, my, 6, '#fff0b8'); } if (s < 1) for (let i = 0; i < 11; i++) { const v = (6 + 22 * hash(i, 71)) * (1 - Math.exp(-s * 4)), a = Math.atan2(g.s, g.c) + (hash(i, 72) - 0.5) * 2.4, r = (3 + 4 * hash(i, 73)) * (1 - s) + 0.5; disc(p, mx + Math.cos(a) * v, my + Math.sin(a) * v - s * 5, r, mix(i & 1 ? '#e8dcf4' : '#c4b4e0', '#6c5ca4', s)); }
}
const BARREL_END = 27;

// ---- the people at the back of the boardwalk and in front ---------------------------------------------------------------------------------------------
/** The lanes of the boardwalk: a lane at the back has a smaller number. */
const space = depthSpace();
function folkBehind(k: Kit, p: Hand, t: number, cx: number, cy: number) {
  const at = (name: string, x: number, w: number, draw: (q: Hand, X: number, Y: number) => void, lane = 4) => { const X = Math.round(x) - cx; if (X > -w && X < W + w) space.add({ name, z: -lane, direct: true, draw: () => stand(p, X, deck(x) - lane - cy, (q, a, b) => { draw(q, a, b); }, place) }); }, place = lanternLight(t, cx, cy);
  // his cup goes up when she comes past
  const by = rinAt(t).x, toast = soft(ramp(by, 205, 225)) * (1 - soft(ramp(by, 268, 290)));
  // those who walk are on the lane at the back, behind the stalls (they went through them)
  for (const [i, x0, from] of [[0, 330, CRASH], [1, 452, CRASH], [2, 560, 168], [3, 700, 171], [0, 800, 174]] as const) { const s = stroll('walk', (t - from) * 15); at(`walker ${x0}`, x0 - s.x, 20, (q, x, y) => stroller(q, x, y, i, t, s.cel), 8); }
  at('pane', 846 - (held(t, 11) - 179) * 17, 30, (q, x, y) => paneWalk(q, x, y, t, ticks(t)), 8);
  at('apples', 44, 40, (q, x, y) => booth(q, x, y, t, 'apples')); at('bench', 206, 44, (q, x, y) => bench(q, x, y, t, toast)); at('fish', 304, 44, (q, x, y) => booth(q, x, y, t, 'fish')); at('sweeper', 366, 40, (q, x, y) => sweeper(q, x, y, t)); at('stall', 440, 36, (q, x, y) => stall(q, x, y, t)); at('masks', 522, 40, (q, x, y) => booth(q, x, y, t, 'masks')); at('umbrella', 602, 34, (q, x, y) => umbrellaSheep(k, q, x, y, t)); at('door', 652, 32, (q, x, y) => lonelyDoor(q, x, y, t)); at('winder', 712, 34, (q, x, y) => winder(q, x, y, t, ticks(t)));
  // the guests: each of them looks at something
  for (const [x, i, name, way] of [[86, 0, 'eat', 'left'], [150, 1, 'point', 'left'], [346, 2, 'clap', undefined], [478, 3, 'gaze', undefined], [562, 4, 'laugh', 'left']] as const) at(`guest ${x}`, x, 20, (q, a, b) => guest(q, a, b, i, name, way), 3);
  space.draw(p);
}
function folkFront(p: Hand, t: number, cx: number, cy: number) {
  const X = 250 - cx; if (X > -50 && X < W + 40) { const u = (t - 167.27273) / 1.5; stand(p, X, deck(250) - cy + 3, (q, x, y) => angler(q, x, y, t, u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI)), lanternLight(t, cx, cy)); }
  // slippers that somebody left, and a small kettle that boils for nobody
  for (const [x, c] of [[62, '#e88ca0'], [71, '#e88ca0']] as const) { const a = x - cx, y = deck(x) - cy; p.box(a - 1, y - 2, 9, 4, '#141440', c); p.rect(a + 4, y - 2, 3, 2, '#fff0e8'); }
  { const a = 584 - cx, y = deck(584) - cy, s = Math.floor(t * 3) % 3; if (a > -20 && a < W + 20) { p.rect(a - 7, y - 11, 14, 12, '#141440'); p.rect(a - 6, y - 10, 12, 9, '#d8747c'); p.rect(a - 6, y - 10, 3, 9, '#f0a8a0'); p.path([[a + 6, y - 5], [a + 10, y - 9]], '#d8747c', 2); p.path([[a - 5, y - 11], [a, y - 16], [a + 5, y - 11]], '#141440'); p.rect(a - 5, y, 10, 1, '#ffd070'); p.rect(a + 11 + s, y - 13 - s * 3, 3, 2, '#e8e8ff'); p.rect(a + 13 + s, y - 19 - s * 2, 2, 2, '#b8b8e8'); } }
}

// ---- all of it, in the order of its depth --------------------------------------------------------------------------------------------------------------------
interface View { t: number; cx: number; cy: number; hor: number; u: number }
/** The parts from back to front. `light` is the hit of the break that switches a part on. */
const LAYERS: readonly { light: number; draw: (k: Kit, p: Hand, v: View) => void }[] = [
  { light: 0, draw: (k, p, { t }) => { sky(p, t); townWindows(p, t); moon(k, p, t); } },
  { light: 0, draw: (_k, p, { t, cx, hor }) => { const w = world(), x = cx - camX(CRASH), beam = abgr('#ffe8b0'); lay(p, w.hills, x * 0.13 + 6, HORIZON - hor); lay(p, w.village, x * 0.24 + 10, HORIZON - hor); for (let i = 0; i < 2; i++) { const a = Math.round(76 + i * 318 - x * 0.24 - 20), b = hor - 39, on = Math.sin(t * 1.1 + i * 2); if (on > 0) for (const s of [-1, 1]) p.each(s > 0 ? a + 4 : a - 74, b - 9, 70, 19, (v, x2, y2) => { const q = Math.abs(x2 - a), e = Math.abs(y2 - b) / (1 + q / 8); return e >= 1 ? v : lighted(v, beam, 0.55 * on * (1 - q / 74) * (1 - e * e), x2, y2); }); } } },
  { light: -1, draw: (_k, p, { t, hor, u }) => { mirror(p, t, hor, u); mist(p, t, hor - 11, 20, 0.35 + 0.65 * swell(AIRS, t), mix('#5470bc', '#b880b8', u), 0.3); } },
  { light: 0, draw: (_k, p, { t }) => floats(p, t) },
  { light: 3, draw: (k, p, { t }) => water(k, p, t) },
  { light: 1, draw: (_k, p, { t, cx, cy }) => lampLight(p, t, cx, cy) },
  { light: -1, draw: (_k, p, { t, cx, cy }) => under(p, t, cx, cy) },
  { light: 2, draw: (_k, p, { t, cx, cy, u }) => { mist(p, t, 104 - cy * 0.5, 26, 0.14 + 0.4 * swell(AIRS, t), mix('#4864b0', '#a878bc', u), 0.6); lay(p, world().boards, cx, cy); } },
  { light: 3, draw: (_k, p, { t, cy }) => { if (t < 176) for (const [i, x0, y, s, v] of [[0, -120, 170, CRASH - 0.6, 62], [1, -60, 171, CRASH + 2.4, 50], [0, -60, 170, 171.4, 66]] as const) koi(p, Math.round(x0 + (t - s) * v), y - cy, t, i); } },
  { light: 1, draw: (_k, p, { t, cx, cy }) => lamps(p, t, cx, cy) },
  { light: 4, draw: (k, p, { t, cx, cy }) => folkBehind(k, p, t, cx, cy) },
  { light: -1, draw: (_k, p, { t, cx, cy }) => { for (const [rank, [name, draw]] of ([['telescope', lookout], ['other', double], ['rin', lead]] as const).entries()) space.add({ name, z: 0, rank, direct: true, draw: () => draw(p, t, cx, cy) }); space.draw(p); } },
  { light: 4, draw: (_k, p, { t, cx, cy }) => folkFront(p, t, cx, cy) },
  { light: 2, draw: (_k, p, { t, cx, cy, u }) => { lay(p, world().front, cx, cy); mist(p, t, 158, 26, (0.12 + 0.36 * swell(AIRS, t)) * u, '#c0a8e0', 1.3); } },
];
const viewAt = (t: number): View => ({ t, cx: Math.round(camX(t)), cy: camY(t), hor: Math.round(HORIZON - camY(t) * 0.3), u: soft(ramp(t, UNIT[1] + 3, UNIT[2] + 2.6)) });
/** A colour of a part that is still off: a blue shape, almost without light. */
const unlit = (v: number) => { const l = bright(v); return (0xff000000 | ((28 + (l >> 2)) << 16) | ((10 + (l >> 3)) << 8) | (8 + (l >> 4))) >>> 0; };
const before = new Uint32Array(W * H);
function draw(k: Kit, p: Hand, t: number, on: number) {
  p.t = t; p.dots.fill(0); const v = viewAt(t), hotInk = abgr('#dce4ff'); // the first parts are compared with an empty page, not with the last frame
  for (const { light, draw: part } of LAYERS) {
    const hot = light >= 0 && light < on && t - BREAK.lights[light]! < 0.07 && t < CRASH; if (light < on && !hot) { part(k, p, v); continue; }
    const d = p.dots, old = before; old.set(d); part(k, p, v); for (let i = 0; i < d.length; i++) { const c = d[i]!; if (c !== old[i]) d[i] = hot ? blend(c, hotInk, 8) : unlit(c); }
  }
}

// ---- the way in: the photo of a festival ------------------------------------------------------------------------------------------------
/** The last line of the chorus goes on into the break, on the same spiral as in the fall (`lastWords` in _sleep-fall.ts). Its kana go past the photo and dissolve. */
const WASHED = CRASH;
/** One of the instant photos is this place. It is dark, and the drums switch its lights on. Then we go into it. */
function wayIn(k: Kit, p: Hand, t: number) {
  // the photo hangs in the middle of the spiral at one place, and the view comes to it: it gets larger as the beams do, all the time, until it is the page
  const card = cardOf(nearTo(beatOf(t), PLACE), eyeAt(t)); fall(k, p, t, true, coverOf(card)); if (card.wide < 0.012) { plunge(p, k.fine!, t); lastWords(k, p, t, WASHED, false); return; }
  // the picture has the 30 frames a second of the video. The studio draws 60 pages a second, so each second one takes the picture that is there
  const o = photo ??= new Hand(), at = t >= DARK ? held(t, 30) : DARK; FIGURES.keep(o, at !== shown, () => { draw(k, o, at, t >= DARK ? lightsOn(at, BREAK) : 0); shown = at; });
  p.t = t; hang(p, k.fine!, o.dots, card);
  // the two fall into it. They go through its surface over the place where they land, and their fall in it is the same one. Each of them stays outside
  // until the picture has her: its first one that is not before her time (`inIt`)
  const cx = Math.round(camX(t)), cy = camY(t), spot = (X: number, high: number): P2 => onCard(card, X - cx - W / 2, deck(X) - cy - high - H / 2);
  const into: Into = (who) => { const X = who === 'she' ? otherAt(t) : rinAt(t).x, [x, y] = spot(X, fallTo(who, t)); return { x, y, a: card.tilt, size: card.wide, at: inIt(COME[who][0]), door: spot(X, HIGH) }; };
  plunge(p, k.fine!, t, into); lastWords(k, p, t, WASHED, goThrough(t, BREAK) > 0.6);
}
/** The beat when the view is at the photo: at the end of the break, in the middle of the first beat. Until `DARK` its picture is one dark
 *  drawing, because it is small. */
const PLACE = beatOf(BREAK.there), DARK = 162.7, inIt = (t: number) => Math.ceil(t * 30 - 1e-6) / 30 - 1e-7;
let photo: Hand | null = null, /** The time of the picture on it. */ shown = NaN;

/** The part at the time `t`. The bridge starts while we look through the telescope, so it is drawn here up to the crash. */
export function drift(k: Kit, p: Hand, t: number) { if (t < BREAK.there) { wayIn(k, p, t); return; } if (t >= GOES) { scope(k, p, t); return; } draw(k, p, t, 5); if (t < WASHED + 0.6) lastWords(k, p, t, WASHED, true); }
export const DRIFT: Part = { from: INTO_PHOTO, to: 186, shots: [{ at: INTO_PHOTO, name: 'drift', draw: (k, q) => drift(k, k.page, q.t) }], /** The way in is drawn a few times, so that its first frame is not a slow one. */ warm(k, ctx) { world(); if (ctx.start >= INTO_PHOTO && ctx.start < BREAK.there) memories(); for (let t = Math.max(INTO_PHOTO, ctx.start); t < BREAK.there; t += 0.6) wayIn(k, k.page, t); } };
