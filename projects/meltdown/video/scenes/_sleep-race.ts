// "Sleep", 1:20.7 to 1:26.5: "into the core". A marble race, seen from behind Rin (the director). Five lanes of water go down between the hanging houses to the
// core, which is the light at the end of all of them.
//   80.73  the race: she sits in a swim ring in the middle lane. An arch of lamps goes past on each snare, and the marbles overtake
//   84.55  the lanes end at a line of chequers. On "to" she jumps off the end, and the marbles go with her
//   86.55  the core is water. She dives into it on the crash (_sleep-baptism.ts)
// One thing of size 1 is as large as its drawing at the depth 1. `far` is the depth: a thing at `far` 2 is half as large.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp } from '@pve/engine/util';
import { since, struck } from './_midi';
import type { PixelPose } from './_pixel-rin';
import { H, W, clamp01, depthSpace, dither, glow, hash, held, lit, mix, ramp, rin, soft, type Hand } from './_sleep-kit';
import { SEA, block, bubbleAt, falling, heart, toLight } from './_sleep-sink';
import { waterAt } from './_sleep-water';

const RACE = 80.72727, LEAP = 84.54545, HIT = 86.54545;
const HZ = 62, CAM = 106, WIDE = 112, LANES = 5, HER = 1.16, SPEED = 5.2, WET = lit('#5ca4ec', 0.12);
/** How far the core is when she jumps, and when she is in it. */
const AWAY = 7, INTO = 0.4;
/** How far the view has gone. After the jump it flies on at the speed of the race and gets slower, until it is at the core. */
const gone = (t: number) => (t < LEAP ? SPEED * (t - RACE) : SPEED * (LEAP - RACE) + (AWAY - INTO) * (1 - (1 - clamp01((t - LEAP) / (HIT - LEAP))) ** ((SPEED * (HIT - LEAP)) / (AWAY - INTO))));
/** How far the core is. It stands in the same space as the houses, so a house is always on the same side of it (the director: they looked odd at the jump). */
const toCore = (t: number) => AWAY + gone(LEAP) - gone(t);
/** Where the middle of the lanes is, to the side: they wind down in long bends. */
const bend = (s: number) => 150 * Math.sin(s * 0.36) + 50 * Math.sin(s * 0.17 + 1);
const END = gone(LEAP) + HER, GATES = struck('snare', RACE + 0.2, LEAP + 0.05).filter((at, i, all) => !i || at - all[i - 1]! > 0.5).map((at) => gone(at) + 0.92);
const MARBLE = [['#f06c6c', '#a83454'], ['#ffd060', '#c87830'], ['#fff4dc', '#b0a4d8'], ['#8ce0b0', '#2c8c80'], ['#c8a0f4', '#7450b8'], ['#ff9ccc', '#c04488']] as const;

/** A glass marble with a stripe. It rolls: the stripe goes over it and comes back from below. */
export function ball(p: Hand, x: number, y: number, r: number, i: number, roll: number) {
  if (r < 1) { p.dot(x, y, MARBLE[i % 6]![0]); return; } const [a, b] = MARBLE[i % 6]!, c = abgr(a), d = abgr(b), line = abgr('#142c6c'), white = abgr('#ffffff'), low = abgr('#2c4c9c'), R = Math.ceil(r) + 1, cr = Math.cos(roll), sr = Math.sin(roll), X = Math.round(x), Y = Math.round(y);
  p.each(X - R, Y - R, R * 2 + 1, R * 2 + 1, (v, i2, j2) => {
    const u = (i2 - X) / r, w = (j2 - Y) / r, q = u * u + w * w; if (q > (1 + 1.1 / r) ** 2) return v; if (q > 1) return line; const z = Math.sqrt(1 - q), up = w * cr - z * sr, wave = up + 0.22 * Math.sin(u * 3 + i);
    if ((u + 0.38) ** 2 + (w + 0.44) ** 2 < 0.05) return white; const base = Math.abs(wave) < 0.24 ? d : c; return w + u * 0.5 > 0.62 ? blend(base, low, 11) : w + u * 0.4 < -0.55 ? blend(base, white, 9) : base;
  });
}

// ---- the houses at the two sides ----------------------------------------------------------------------------------------------------
const BW = 84, BH = 220; let houses: Uint32Array[] | null = null;
const TONES = [['#28509c', '#6ca4e8', '#183470'], ['#1e3c84', '#5488d0', '#142a60'], ['#345ca4', '#7cb0ec', '#1e3c7c']] as const;
export function warmRace() {
  houses ??= TONES.map((ink, i) => { const d = new Uint32Array(BW * BH); block((x, y, w, h, c) => { for (let j = Math.max(0, Math.round(y)); j < Math.min(BH, y + h); j++) for (let q = Math.max(0, Math.round(x)); q < Math.min(BW, x + w); q++) d[j * BW + q] = c; }, 8, 74, [66, 55, 66][i]!, 11, ink, 0.7, i * 5 + 3); return d; });
}
/** How far the lanes and the core are at each dot of the page. A house is only drawn where it is nearer (the director: the houses were always behind the core). */
const deep = new Float32Array(W * H), plain = new Uint32Array(W * H);
interface Thing { name: string; far: number; draw: () => void }
const space = depthSpace();
/** Draws the things from far to near. (A `z` is in dots, and 1 of `far` is about 100 of them.) */
function inOrder(p: Hand, things: readonly Thing[]) { for (const { name, far, draw } of things) space.add({ name, z: -far * 100, direct: true, draw }); space.draw(p); }
/** The colour of the water between us and a thing at `far`. */
const deepTo = abgr('#7cc4f4'), hazeAt = (far: number) => Math.round(26 * clamp01((far - 1.5) / 15));
function house(p: Hand, i: number, x: number, y: number, far: number) {
  const d = houses![i % 3]!, k = 1 / far, x0 = Math.round(x - (BW / 2) * k), y0 = Math.round(y), n = hazeAt(far); if (x0 > W || x0 + BW * k < 0) return;
  for (let j = Math.max(0, y0); j < Math.min(H, y0 + BH * k); j++) for (let q = Math.max(0, x0); q < Math.min(W, x0 + BW * k); q++) { if (far > deep[j * W + q]! || (far > 11 && !dither(q, j, (17 - far) / 6))) continue; const v = d[Math.min(BH - 1, Math.floor((j - y0 + 0.5) * far)) * BW + Math.min(BW - 1, Math.floor((q - x0 + 0.5) * far))]!; if (v) p.dots[j * W + q] = n ? blend(v, deepTo, n) : v; }
}

// ---- the lanes ----------------------------------------------------------------------------------------------------------------------
const LANE_INK = MARBLE.slice(0, 5).map(([c]) => abgr(mix(c, '#8cd0f8', 0.5))), RUN = ['#e8faff', '#a4dcfa', '#64b0ec', '#3c84d4'].map(abgr), RIM = abgr('#f4fdff'), UNDER = abgr('#2c60b0');
/** What the view knows of the way at `t`: where the middle of it is, and how much it leans in the bend. */
interface Way { t: number; s: number; here: number; lean: number; cy: number }
const wayAt = (t: number): Way => { const s = gone(t); return { t, s, here: bend(s + HER), lean: 15 * Math.sin((s + HER) * 0.36) * (1 - ramp(t, LEAP, LEAP + 0.5)), cy: lerp(HZ, 90, soft(ramp(t, LEAP, HIT))) }; };
/** A place over the lanes on the page: `u` is -1 to 1 from the left rim to the right one, and `up` is how high it is. */
const spot = (q: Way, u: number, far: number, up = 0) => { const x = 160 + (bend(q.s + far) - q.here + u * WIDE) / far; return { x, y: q.cy + (CAM - up) / far + (q.lean * (x - 160)) / 160 * Math.min(1, 1.7 / far) }; };
function lanes(p: Hand, q: Way) {
  const flow = held(q.t, 20) * 1.6; for (let y = Math.floor(HZ) - 14; y < H; y++) for (let x = 0; x < W; x++) {
    // the page leans in a bend, more near us
    const d0 = y - q.cy, d = d0 - ((q.lean * (x - 160)) / 160) * clamp01((d0 * 1.7) / CAM); if (d < 4.2) continue; const far = CAM / d, s = q.s + far; if (s > END) continue; const u = ((x + 0.5 - 160) * far - bend(s) + q.here) / WIDE, a = Math.abs(u); if (a > 1.13) continue; const i = y * W + x; let c: number;
    if (a > 1) c = a < 1.05 ? RUN[1]! : a < 1.1 ? RIM : UNDER;
    else {
      const l = ((u + 1) / 2) * LANES, n = Math.min(LANES - 1, Math.floor(l)), v = l - n, side = Math.abs(v - 0.5) * 2, wide = 0.035 * Math.max(1, far * 0.7);
      if (v < wide || v > 1 - wide) c = Math.floor(s * 2.5) % 2 ? RIM : RUN[0]!;
      else { const run = hash(Math.floor((s + flow * (0.5 + 0.4 * hash(n, 3))) * 2.2 + hash(n, Math.floor(v * 5)) * 7), Math.floor(v * 5), n), t0 = 1.9 - side * side * 1.5 - (run > 0.74 ? 1.5 : run > 0.5 ? 0.5 : 0), k = Math.floor(t0); c = RUN[Math.max(0, Math.min(3, k + (dither(x, y, t0 - k) ? 1 : 0)))]!; c = blend(c, LANE_INK[n]!, 16); }
      // the end: a line of chequers
      if (s > END - 0.62) c = (Math.floor((s - END) * 6.4) + Math.floor((u + 1) * 10)) & 1 ? abgr('#1c3478') : RIM;
    }
    const f = Math.round(24 * clamp01((far - 3) / 15)); p.dots[i] = f ? blend(c, HAZE, f) : c; deep[i] = far;
  }
}
const HAZE = abgr('#c4ecff');
/** An arch with a string of lamps. It goes over us on a snare. */
function gate(p: Hand, q: Way, far: number, n: number) {
  const a = spot(q, -1.14, far), b = spot(q, 1.14, far), tall = 128 / far, w = Math.max(1, Math.round(4 / far)), f = hazeAt(far) / 32, c = mix('#e8f4ff', '#7cc4f4', f), d = mix('#3c5cac', '#7cc4f4', f);
  for (const e of [a, b]) { p.rect(e.x - w, e.y - tall, w * 2, tall, d); p.rect(e.x - w, e.y - tall, w, tall, c); for (let j = 0; j < 5; j++) p.rect(e.x - w, e.y - tall + (j * tall) / 5, w * 2, Math.max(1, tall / 14), mix(MARBLE[(n + j) % 6]![0], '#7cc4f4', f)); }
  for (let i = 0; i <= 12; i++) { const u = i / 12, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - tall - Math.sin(u * Math.PI) * (26 / far), r = 5 / far; if (i < 12) { const u2 = (i + 1) / 12; p.line(x, y, lerp(a.x, b.x, u2), lerp(a.y, b.y, u2) - tall - Math.sin(u2 * Math.PI) * (26 / far), d, w); } if (far < 6) glow(p, x, y + r, r * 2.6, '#ffe8b0', 0.5); p.blob(x, y + r, Math.max(0.6, r), Math.max(0.6, r), mix((i + n) & 1 ? '#fff0b8' : '#ffc4dc', '#7cc4f4', f * 0.6), 1, 0.004, false); }
}
/** The others in the race: the lane, how far they are in front of her, and how they gain on her and fall back. */
const RACERS = [[0, 0.5, 0.75, 1.1], [1, 1.7, 1, 0.8], [3, 0.25, 0.42, 1.4], [4, 1.1, 0.95, 0.9], [2, 2.6, 0.9, 0.7], [1, 4.4, 1.3, 0.6], [3, 3.6, 1.2, 0.9], [0, 5.5, 1.4, 0.7], [4, 6.6, 1.6, 0.6]] as const;
const racer = (i: number, t: number) => { const [lane, ahead, much, fast] = RACERS[i]!; return { u: ((lane + 0.5) / LANES) * 2 - 1, far: Math.max(0.72, HER + ahead + much * Math.sin((Math.min(t, LEAP) - RACE) * fast * 2 + i * 1.9)) }; };
/** When each marble gets to the end of the lanes. The last ones go off it with her. */
const OFF = RACERS.map((_r, i) => { let t = RACE; while (t < LEAP && gone(t) + racer(i, t).far < END) t += 1 / 240; return Math.min(t, LEAP); });
/** Where a marble is, from the start to the core. It gives way when it goes past her, so that it does not go through her ring. It rolls off the end, goes up, and flies on in front of her: it is one way, so it is always there (the director:
 *  they went away at the end and came back at the jump). `z` is how far it is, and `air` is how long it flies. */
function marbleAt(q: Way, i: number) {
  const { t } = q, { u, far } = racer(i, t), off = OFF[i]!, air = Math.max(0, t - off), s = Math.max(0, t - LEAP), z = far * (1 - 0.3 * soft(ramp(s, 0, 0.8))) + s * (0.5 + 0.9 * hash(i, 81)), fly = (2 * air) / (HIT - off);
  const wide = (bend(q.s + far) - q.here) * (1 - soft(ramp(s, 0, 0.8))) + (u + 0.05 * Math.sin(t * 5 + i) * (1 - ramp(air, 0, 0.5))) * WIDE * (1 + 1.1 * s) + 34 * Math.sin(i * 3) * s + Math.sign(u) * 7 * soft(clamp01(1.6 - Math.abs(far - HER) * 3)), x = 160 + wide / z, up = (50 + 250 * hash(i, 82)) * fly * (1.15 - 0.55 * fly);
  return { x, y: q.cy + (CAM * (1 - 0.36 * s) - up) / z + ((q.lean * (x - 160)) / 160) * Math.min(1, 1.7 / z), z, air, roll: -(q.s + far) * 2.6 - t - 5 * s };
}
function marble(p: Hand, q: Way, i: number, { x, y, z, air, roll }: ReturnType<typeof marbleAt>) {
  const r = 15.5 / z; if (!air) p.each(Math.floor(x - r * 1.2), Math.floor(y - r * 0.3), Math.ceil(r * 2.4), Math.ceil(r * 0.7), (v, a, b) => (((a - x) / (r * 1.2)) ** 2 + ((b - y) / (r * 0.35)) ** 2 < 1 ? blend(v, UNDER, 14) : v));
  ball(p, x, y - r * 0.9, r, i, roll); const big = z < 1.6 ? 2 : 1;
  // drops: from the water of the lane, and some that fly with it
  if (air < 0.3) for (let j = 0; j < 6; j++) { const v = (q.t * 5 + hash(i, j)) % 1; p.rect(x + (j & 1 ? 1 : -1) * r * (0.7 + v * 0.7), y - Math.sin(v * 3.1) * r * 0.7, big, big, '#f4fdff'); }
  else for (let j = 1; j < 4; j++) p.dot(x + (x - 160) * 0.03 * j, y + j * r * 0.8, '#d8f4ff');
}
/** A swim ring round (x, y): the half behind her, or the half in front of her. */
function floatRing(p: Hand, x: number, y: number, front: boolean, turn = 0, size = 1) {
  for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283, s = Math.sin(a); if (front ? s < 0 : s >= 0) continue; const X = x + Math.cos(a) * 17 * size, Y = y + s * 6 * size; p.blob(X, Y, 4 * size, 3.4 * size, '#142c6c', 1, 0.004, false); }
  for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283, s = Math.sin(a); if (front ? s < 0 : s >= 0) continue; const X = x + Math.cos(a) * 17 * size, Y = y + s * 6 * size, stripe = Math.floor(((a + turn) / 6.283) * 8 + 8) & 1; p.blob(X, Y, 3 * size, 2.4 * size, stripe ? '#ff9cb8' : '#fff4f0', 1, 0.004, false); if (size > 0.6) p.dot(X, Y - 2 * size, '#ffffff'); }
}
const SNARES = struck('snare', RACE, LEAP), KICKS = struck('kick', RACE, HIT);
function racing(p: Hand, q: Way, houses: readonly Thing[]) {
  const { t } = q, hit = SNARES.findLast((a) => t >= a) ?? -9, joy = t - hit < 0.36, bump = KICKS.some((a) => t >= a && t < a + 0.09) ? 2 : 0;
  const all: Thing[] = GATES.map((s, n) => ({ name: `gate ${n}`, far: s - q.s, draw: () => gate(p, q, s - q.s, n) }));
  RACERS.forEach((_r, i) => { const m = marbleAt(q, i); all.push({ name: `marble ${i}`, far: m.z, draw: () => marble(p, q, i, m) }); });
  all.push({ name: 'rin', far: HER, draw: () => {
    // she sits in the ring, leans into the bend, and throws her arms up on the snares. Before the end she gets up
    const e = spot(q, 0.06 * Math.sin(t * 2.3), HER), x = Math.round(e.x), y = Math.round(e.y) - bump, up = t > LEAP - 0.3, turn = Math.round(q.lean / 9), pose: PixelPose = up ? { way: 4, legs: [[50, 90, 'flat'], [44, 86, 'flat']], arms: [[-50, 20, 20], [-50, 20, 20]], lean: 2, bow: [0, 1] } : { way: turn > 0 ? 3 : turn < 0 ? 5 : 4, seat: 0, ...(joy ? { arms: [[0, 10, 132], [0, 10, 140]] as const } : { reach: [[9, 2, 4], [9, 2, 4]] as const }), bow: [-turn * 2, joy ? -1 : 0], hair: -turn * 2 };
    for (let i = 0; i < 22; i++) { const v = (t * 4.4 + hash(i, 5)) % 1, k = i & 1 ? 1 : -1; p.rect(x + k * (16 + v * 26), y + 6 - Math.sin(v * 2.6) * (6 + hash(i, 6) * 15) + v * 12, v < 0.5 ? 3 : 2, v < 0.5 ? 2 : 1, i % 3 ? '#f4fdff' : '#a8e0fc'); }
    floatRing(p, x, y, false, t * 1.5); rin(p, pose, x, y + (up ? 0 : 2), WET); floatRing(p, x, y + 1, true, t * 1.5);
  } });
  inOrder(p, [...all.filter((a) => a.far > 0.66 && a.far < 22), ...houses]);
}

// ---- the jump -----------------------------------------------------------------------------------------------------------------------------
/** She is in the air for two seconds. She goes up over all of it, turns over once, opens her arms, and goes down head first. */
function jumping(p: Hand, q: Way, houses: readonly Thing[]) {
  const { t } = q, s = t - LEAP, u = s / (HIT - LEAP);
  inOrder(p, [...RACERS.map((_r, i): Thing => { const m = marbleAt(q, i); return { name: `marble ${i}`, far: m.z, draw: () => marble(p, q, i, m) }; }), ...houses]);
  floatRing(p, 160 + 74 * s / (1 + s * 0.7), 150 - 150 * s + 78 * s * s, false, s * 7, 1 / (1 + s * 0.8)); floatRing(p, 160 + 74 * s / (1 + s * 0.7), 150 - 150 * s + 78 * s * s, true, s * 7, 1 / (1 + s * 0.8));
  const rise = 1 - (1 - clamp01(u / 0.36)) ** 2, down = soft(ramp(u, 0.42, 1)), y = lerp(lerp(140, 58, rise), 92, down), x = 160 + 5 * Math.sin(s * 2), over = soft(ramp(u, 0.12, 0.56)), dive = soft(ramp(u, 0.56, 0.78)), size = lerp(lerp(1, 1.2, rise), 0.34, ramp(u, 0.45, 1) ** 1.25);
  const pose: PixelPose = u < 0.1 ? { way: 4, legs: [[10, 20, 'hang'], [-20, 40, 'hang']], arms: [[0, 6, 150], [0, 6, 156]], bow: [0, 1], hem: 1 } : u < 0.5 ? { way: 4, legs: [[70, 110, 'hang'], [62, 104, 'hang']], arms: [[60, 40, 40], [60, 40, 40]], bow: [0, -1] } : dive < 0.6 ? { way: 4, legs: [[8, 24, 'hang'], [-10, 34, 'hang']], arms: [[0, 6, 96], [0, 6, 100]], bow: [0, -1] } : { way: 4, legs: [[2, 8, 'hang'], [-3, 10, 'hang']], arms: [[0, 4, 168], [0, 4, 172]], bow: [0, 1] };
  falling(p, t, x, y, pose, over * 6.283 + dive * 3.1416, size, WET);
}
export function race(p: Hand, t: number) {
  warmRace(); p.t = t; const q = wayAt(t), s = t - LEAP, open = ramp(t, LEAP + 0.25, HIT), away = toCore(t), core = 140 / away, beat = Math.exp(-since('kick', t) * 7), shines = 1.15 + 0.5 * ramp(t, RACE, LEAP) + 1.6 * open;
  // the water, and the light of the core in it
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = Math.hypot(x + 0.5 - 160, (y + 0.5 - q.cy) * 1.1), l = Math.min(6.6, 2.4 + r / 48), n = Math.floor(l); p.dots[y * W + x] = toLight(SEA[Math.min(7, n + (dither(x, y, l - n) ? 1 : 0))]!, r / shines, beat, x, y); }
  deep.fill(1e9); const hang: Thing[] = []; for (let i = 19; i >= 0; i--) { const first = i * 1.15 + hash(i, 91) * 0.5, far = ((((first - q.s) % 23) + 23) % 23) + 0.55, side = i & 1 ? 1 : -1, x = 160 + ((bend(q.s + far) - q.here) * (1 - soft(ramp(s, 0, 0.8))) + side * (190 + 130 * hash(i, 92))) / far; hang.push({ name: `house ${i}, time ${Math.floor((first - q.s) / 23)}`, far, draw: () => house(p, i, x, q.cy - (170 + 60 * hash(i, 93)) / far, far) }); }
  // the core: a heart of light. When she jumps it opens, and it is a round water that we see from above
  if (s > 0) { const R = core * soft(ramp(s, 0, 0.4)); p.each(Math.floor(160 - R - 3), Math.floor(q.cy - R - 3), Math.ceil(R * 2 + 6), Math.ceil(R * 2 + 6), (v, x, y) => { const dx = x + 0.5 - 160, dy = y + 0.5 - q.cy, r = Math.hypot(dx, dy); if (r > R + 2) return v; deep[y * W + x] = away; return r > R - 1 ? RIM : waterAt((dx / R) * 150, (dy / R) * 150, t, 1.1 - 0.35 * (r / R), x, y); }); }
  plain.set(p.dots); heart(p, 160, q.cy, s < 0 ? 10 + 2.5 * ramp(t, RACE, LEAP) : core * lerp(0.625, 0.18, soft(ramp(s, 0.2, 1.7))), t); for (let i = 0; i < plain.length; i++) if (p.dots[i] !== plain[i]) deep[i] = away;
  lanes(p, q); if (s < 0) racing(p, q, hang);
  for (let i = 0; i < 26; i++) { const v = (t * (s > 0 ? 0.55 : 1.1) + hash(i, 95)) % 1, a = hash(i, 96) * 6.283, r = 24 + 230 * v * v; if (Math.sin(a) < 0.5 || s > 0) bubbleAt(p, 160 + Math.cos(a) * r, q.cy + Math.sin(a) * r, 0.6 + v * v * (3 + 4 * hash(i, 97))); }
  if (s >= 0) jumping(p, q, hang);
}
