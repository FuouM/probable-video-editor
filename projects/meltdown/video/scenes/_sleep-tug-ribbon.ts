// The pull at the ribbon in pre-chorus 2 of "Sleep" (_sleep-white-room.ts), and what comes after it. The ribbon is the bow on the head of Rin: its
// loose end goes from her knot to the hands of the inner self, both taken from the drawings of that moment (`anchorsOf`). With each pull a
// piece of the bow comes out of its loops, so the bow gets smaller and the ribbon between the two gets longer. On the last pull it is open.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import type { Rows } from './_hand';
import { anchorsOf, type PixelPose } from './_pixel-rin';
import { ACTS } from './_pixel-rin-acts';
import { depthSpace, hash, held, jolt, lit, mix, ramp, rin, slam, soft, type Hand, type Inks, type Kit, type P2 } from './_sleep-kit';
import { OTHER_INKS, other, otherPose, ribbon, type HairMove } from './_sleep-other';
import { GUST, windAt } from './_sleep-tug-cloth';
import { cameraAt } from './_sleep-tug-room';
import { castShadow, lightOn, putCut, type Cutout } from '@pve/engine/dotcast';
import { cut, type Actor } from './_cast';

/** The pulls, on the snares. The last one, on the kick after them, opens the bow. */
const PULLS = [127.63636, 128.36364, 129.09091, 129.81818, 130.54545, 131.27273, 132] as const, OFF = 132.36364;
const ALL = [...PULLS, OFF], PUTS_ON = 134.18182, TWIRL = [134.54545, 135.27273] as const, FLOOR = 159;
const DAY: Inks = { ...lit('#8c94dc', 0.12), m: '#d08c9c', M: '#7c4c78' }, HERS: Inks = Object.fromEntries(Object.entries(OTHER_INKS).map(([n, c]) => [n, mix(c, '#d8e0f4', n === 'o' ? 0.04 : 0.1)])), WEARS: Inks = { ...HERS, b: '#fffdf6', B: '#c4b8e4' };

/** The light of the chorus on the two (_sleep-fall.ts). It comes up on them while the room goes down, so that nothing on them changes on the first beat of the chorus. */
export const CHORUS_RIN = lit('#d0e0f8', 0.08), CHORUS_OTHER: Inks = { ...OTHER_INKS, b: '#fdfaff', B: '#a8b0e0' };
const dawn = (t: number) => soft(ramp(t, GUST[0] + 0.1, GUST[2] - 0.02)), between = (a: Inks, b: Inks, u: number): Inks => (u <= 0 ? a : u >= 1 ? b : Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n]!, b[n] ?? a[n]!, u)])));

// ---- the bow -----------------------------------------------------------------------------------------------------------------------------
/** The bow on the way from whole to open: the loop on the side of the pull goes first. The knot is column 8 of the last row. */
const BOW: readonly Rows[] = [
  ['..ooo.......ooo..', '.obbbo.....obbbo.', '.obbbbo...obbbbo.', '.obBbbbo.obbbBbo.', '..obBbbbobbbBbo..', '...oobBbbbBboo...', '......oBbBo......'],
  ['..ooo............', '.obbbo....ooo....', '.obbbbo..obbbo...', '.obBbbbo.obbbo...', '..obBbbbobbBo....', '...oobBbbbBo.....', '......oBbBo......'],
  ['..ooo............', '.obbbo...........', '.obbbbo...oo.....', '.obBbbbo.obbo....', '..obBbbbobBo.....', '...oobBbbbo......', '......oBbBo......'],
  ['..ooo............', '.obbbo...........', '.obbbbo..........', '.obBbbbo.........', '..obBbbboo.......', '...oobBbbBo......', '......oBbBo......'],
  ['.................', '..ooo............', '.obbbo...........', '.obBbbo..........', '..obBbboo........', '...oobbbBo.......', '......oBbBo......'],
  ['.................', '.................', '.................', '...ooo...........', '..obBboo.........', '...oobbbBo.......', '......oBbBo......'],
  ['.................', '.................', '.................', '.................', '.................', '......ooo........', '......oBbBo......'],
];
function bow(p: Hand, n: number, inks: Inks, [x, y]: P2, flip = false) { BOW[n]!.forEach((r, j) => [...r].forEach((c, i) => { const ink = inks[c]; if (ink) p.dot(x + (flip ? 8 - i : i - 8), y + j - 6, ink); })); }
/** The satin ribbon through points of the page: a line round it, a light side, and a turn now and then. */
function band(p: Hand, pts: readonly P2[], turn: number) {
  const all: P2[] = []; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1]!, [c, d] = pts[i]!, n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let q = i > 1 ? 1 : 0; q <= n; q++) all.push([Math.round(lerp(a, c, q / n)), Math.round(lerp(b, d, q / n))]); }
  for (const [x, y] of all) p.rect(x - 1, y - 2, 3, 5, '#54488c');
  all.forEach(([x, y], i) => { const s = Math.sin(i * 0.26 + turn), back = s < -0.55; p.rect(x, y - 1, 1, 3, back ? '#c4b8e4' : '#fffdf6'); if (!back) p.dot(x, y + 1, s < 0.1 ? '#c4b8e4' : '#e8e0f4'); });
}

/** The long end of the ribbon in the wind of the run, with a dark line round it so that it stands out from the light. The chorus draws it too. With `like` it has that shape by `k`. */
export function stream(p: Hand, from: P2, to: P2, t: number, wave: number, sag: number, edge = '#5464b0', like?: { at: (u: number) => P2; k: number }) {
  for (const [dy, c, d] of [[-1, edge, edge], [1, edge, edge], [0, '#fffdff', '#b4bce8']] as const) ribbon(p, [from[0], from[1] + dy], [to[0], to[1] + dy], { sag, wave, t: -t * 1.6, wide: 4, color: c, dark: d, ...(like && { like: { k: like.k, at: (u: number): P2 => { const [x, y] = like.at(u); return [x, y + dy]; } } }) });
}

// ---- who does what -----------------------------------------------------------------------------------------------------------------------
/** How far the pulls have brought the ribbon out of the bow, 0 to 8. */
const pulled = (t: number) => ALL.reduce((n, at) => n + ramp(t, at - 0.02, at + 0.08), 0);
/** 0 between two pulls, 1 when the ribbon is tight. She leans back up to the beat, holds, and lets go a little. */
const tense = (t: number) => ALL.reduce((n, at) => Math.max(n, slam(t, at, 0.2) * (1 - soft(ramp(t, at + 0.2, at + 0.42)))), 0);
/** When they run, the page goes with them (`cameraAt`), and these are places on the page. They get to where the chorus has them on its first beat. */
const run = (t: number, from: number, x: number, to: number) => { const c = cameraAt(t)[0]; return t > from ? (to + cameraAt(GUST[2])[0] - x) * ramp(t, from, GUST[2]) ** 1.08 - c : -c; };
const rinX = (t: number) => 110 + 2 * Math.min(1, pulled(t) / 7) - (t > OFF ? 12 * soft(ramp(t, OFF, OFF + 0.26)) : 0) + run(t, GUST[0] + 0.18, 100, 128);
/** Where the inner self stands. She steps back with each pull. When she has the ribbon on, she dances over to Rin. */
const herX = (t: number) => 154 + 6 * pulled(t) + (t > OFF ? 5 * soft(ramp(t, OFF, OFF + 0.2)) : 0) - 59 * soft(ramp(t, ...TWIRL)) + run(t, GUST[0], 148, 246.1);
const RUN = ACTS.run.cels.map((c) => c.pose), legs = (a: number, b: number, c: number, d: number) => [[a, b], [c, d]] as const;
function herPose(t: number, k = Math.round(tense(t) * 4) / 4): PixelPose {
  const breath = Math.floor(t * 1.3) % 2, s = t - OFF;
  if (s < 0) return { bare: true, way: 6, lean: -1 - Math.round(3 * k), reach: [[2, 10 - Math.round(2 * k), 4 - Math.round(2 * k)], [2, 10 - Math.round(2 * k), 4 - Math.round(2 * k)]], legs: legs(14 + 18 * k, 6 + 6 * k, -14 - 8 * k, 8), sink: k > 0.6 ? 1 : breath, eyes: k > 0.6 ? 'squeeze' : 'happy', mouth: k > 0.6 ? 'small' : 'smile' };
  if (s < 0.72) return { bare: true, way: 6, seat: s < 0.14 ? 4 : s < 0.22 ? 0 : s < 0.32 ? 2 : 0, eyes: s < 0.36 ? 'wide' : 'happy', mouth: s < 0.36 ? 'o' : 'smile', reach: [[2, 9, -2], [2, 9, -2]] };
  if (t < 133.82) return { bare: true, way: 6, air: t > 133.27 && t < 133.45 ? 3 : 0, sink: t > 133.45 && t < 133.55 ? 1 : 0, eyes: 'happy', mouth: 'smile', reach: [[2, 9, -1], [2, 9, -1]] };
  if (t < TWIRL[0]) return { way: 7, reach: t < 133.95 ? [[4, 5, -6], [4, 5, -6]] : [[5, 0, -13], [5, 0, -13]], eyes: 'happy', mouth: 'smile', sink: t > PUTS_ON && t < PUTS_ON + 0.1 ? 1 : 0 };
  if (t < TWIRL[1]) { const n = Math.floor(ramp(t, ...TWIRL) * 9.99); return { way: ([7, 6, 5, 4, 3, 2, 1, 0, 7, 7] as const)[n]!, legs: [[4, 0, 'toe'], [24, 70, 'hang']], arms: [[0, 8, 78], [0, 8, 78]], eyes: 'happy', mouth: 'smile' }; }
  if (t < GUST[0]) return { way: t > 140.05 ? 1 : 7, sink: t < TWIRL[1] + 0.1 ? 1 : breath, arms: [[0, 6, 8], [0, 6, 8]], eyes: t < 136.4 || t > 140.05 ? 'happy' : t > 138.7 ? 'down' : 'open', mouth: t < 138.7 || t > 140.05 ? 'smile' : 'none' };
  return { ...RUN[Math.floor(t * 14) % RUN.length]!, way: 2, bow: [-1, 0], eyes: 'happy', mouth: 'smile' };
}
function rinPose(k: Kit | null, t: number, q = Math.round(tense(t) * 4) / 4): PixelPose {
  const breath = Math.floor(t * 1.3 + 0.5) % 2, s = t - OFF, says = k ? k.mouth(t) : 'none' as const;
  // she holds the ribbon in front of her bow with one hand, and has the other arm behind her
  if (s < 0) return { bare: true, way: 2, lean: Math.round(3 * q) - 1, head: [Math.round(q), q > 0.6 ? 1 : 0], reach: [null, [2, 10, -9]], arms: [[-38 - 20 * q, 24, 14], [0, 6, 4]], legs: legs(18 + 10 * q, 4 + 14 * q, -18 - 4 * q, 6), sink: q > 0.6 ? 1 : breath, eyes: q > 0.6 ? 'squeeze' : 'sad', mouth: 'small', hair: -Math.round(q) };
  if (s < 0.34) return { bare: true, way: 2, lean: -3, legs: [[26, 10, 'heel'], [-10, 20, 'flat']], arms: [[40, 20, 40], [20, 20, 60]], eyes: 'wide', mouth: 'o' };
  if (t < 133.3) return { bare: true, way: 0, reach: [[6, 0, -14], [6, 0, -14]], eyes: 'wide', mouth: says, sink: breath };
  if (t < 138.7) return { bare: true, way: 2, lean: t > 135.4 ? 1 : 0, reach: [t > 135.4 ? [3, 9, 1] : null, [2, 11, t > 135.4 ? -2 : 0]], eyes: 'sad', mouth: says, sink: breath };
  if (t < GUST[0] + 0.18) return { bare: true, way: 2, reach: [[2, 8, 3], [2, 8, 3]], nod: 1, eyes: 'down', mouth: 'none', sink: 1 };
  return { ...RUN[(Math.floor(t * 14) + 3) % RUN.length]!, bare: true, way: 2, reach: [null, [2, 12, -3]], eyes: 'wide', mouth: 'o' };
}
const sum = (x: number, [a, b]: P2): P2 => [Math.round(x) + a, FLOOR + b];
const knotOf = (t: number, k?: number): P2 => sum(rinX(t), anchorsOf(rinPose(null, t, k)).knot);
/** The hand of Rin on the ribbon. */
const grip = (t: number, k?: number): P2 => sum(rinX(t), anchorsOf(rinPose(null, t, k)).hands[1]);
const hold = (t: number, k?: number): P2 => { const [a, b] = anchorsOf(otherPose(herPose(t, k))).hands; return sum(herX(t), a[0] < b[0] ? a : b); };
const hersKnot = (t: number): P2 => sum(herX(t), anchorsOf(otherPose(herPose(t))).knot);

// ---- the ribbon when it is free ----------------------------------------------------------------------------------------------------------
/** For so long after the first beat of the chorus the ribbon still flies as in the room, and goes over into the shape that it has there. */
export const GOES_OVER = 0.9;
const LINKS = 24, FPS = 60, FRAMES = Math.ceil((GUST[2] + GOES_OVER - OFF) * FPS) + 2;
let flown: Float32Array | null = null;
/** It hangs from her hands and then from her bow, and the wind of the curtain takes it. It is worked out once, in equal steps. */
export function flight(): Float32Array {
  if (flown) return flown; const out = new Float32Array(FRAMES * LINKS * 2), q = new Float32Array(LINKS * 2), old = new Float32Array(LINKS * 2), dt = 1 / FPS / 3, a = hold(OFF), b = knotOf(OFF - 0.001), all = hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i < LINKS; i++) { const u = i / (LINKS - 1); q[i * 2] = lerp(a[0], b[0], u); q[i * 2 + 1] = lerp(a[1], b[1], u); old[i * 2] = q[i * 2]! - 190 * u * dt; old[i * 2 + 1] = q[i * 2 + 1]! + 150 * u * dt; }
  for (let f = 0; f < FRAMES; f++) {
    out.set(q, f * LINKS * 2);
    for (let s = 0; s < 3; s++) {
      const t = OFF + (f * 3 + s + 1) * dt, w = windAt(t), far = lerp(lerp(all, 38, soft(ramp(t, 133.85, PUTS_ON + 0.1))), 42, soft(ramp(t, GUST[0], GUST[1]))) / (LINKS - 1), pin = t < PUTS_ON ? hold(t) : hersKnot(Math.min(t, GUST[2])); q[0] = pin[0]; q[1] = pin[1]; old[0] = q[0]; old[1] = q[1];
      for (let i = 1; i < LINKS; i++) { const x = q[i * 2]!, y = q[i * 2 + 1]!, vx = (x - old[i * 2]!) / dt, vy = (y - old[i * 2 + 1]!) / dt, gust = 0.75 + 0.35 * Math.sin(t * 7 - i * 0.55), ax = (w * gust - vx) * 2.6, ay = 250 - vy * 2.6 + Math.abs(w) * 0.9 * Math.sin(t * 9 - i * 0.7); old[i * 2] = x; old[i * 2 + 1] = y; q[i * 2] = x + (vx + ax * dt) * dt; q[i * 2 + 1] = Math.min(FLOOR, y + (vy + ay * dt) * dt); }
      for (let pass = 0; pass < 14; pass++) for (let i = 1; i < LINKS; i++) { const n = i * 2, x = q[n]! - q[n - 2]!, y = q[n + 1]! - q[n - 1]!, d = hypot(x, y) || 1e-6; if (d <= far) continue; const c = (d - far) / d, own = i === 1 ? 1 : 0.5; q[n] = q[n]! - x * c * own; q[n + 1] = q[n + 1]! - y * c * own; if (i > 1) { q[n - 2] = q[n - 2]! + x * c * 0.5; q[n - 1] = q[n - 1]! + y * c * 0.5; } }
    }
  }
  return (flown = out);
}

const linksAt = (t: number) => Math.min(FRAMES - 1, Math.floor((t - OFF) * FPS + 1e-4)) * LINKS * 2;
/** Where the point `u` (0 to 1) of the free ribbon is at `t`, from the place of her knot. */
export function flownAt(t: number, u: number): P2 { const l = flight(), f = linksAt(t), i = Math.min(LINKS - 2, Math.floor(u * (LINKS - 1))), v = u * (LINKS - 1) - i, n = f + i * 2; return [lerp(l[n]!, l[n + 2]!, v) - l[f]!, lerp(l[n + 1]!, l[n + 3]!, v) - l[f + 1]!]; }

// ---- in the picture ----------------------------------------------------------------------------------------------------------------------
/** What moves the hair of the inner self. The chorus goes on from it. */
export const HAIR = { at: (t: number): P2 => [herX(t) - 3 * tense(t) * (t < OFF ? -1 : 0), FLOOR], wind: (t: number) => windAt(t) * 0.3 };
const space = depthSpace();
/** The two of them with the ribbon, in front of the curtain. */
export function pair(k: Kit, p: Hand, t: number) {
  // in the run she wears the bow of the chorus, and the light of the window goes with the window
  const x = Math.round(rinX(t)), X = Math.round(herX(t)), dark = abgr('#3c3068'), mine = rinPose(k, t), day = dawn(t), runs = t >= GUST[0], left = Math.round(12 * (1 - day));
  if (left) for (const a of [x, X]) p.each(a - 13, FLOOR - 1, 26, 4, (v, i, j) => (hypot((i - a) / 13, (j - FLOOR - 0.5) / 2.4) < 1 ? blend(v, dark, left) : v));
  const tails = () => { if (t < OFF) return; const l = flight(), f = linksAt(t); if (t >= GUST[1]) { const a = hersKnot(t); stream(p, a, a, held(t, 15), 1, 0, mix('#54488c', '#5464b0', day), { k: 1, at: (u) => { const [e, g] = flownAt(t, 1 - u); return [a[0] + e, a[1] + g]; } }); return; } band(p, Array.from({ length: LINKS }, (_, i): P2 => [l[f + i * 2]!, l[f + i * 2 + 1]!]), t * 2); };
  // the window is behind them: their shadows come toward us on the floor, and their edges are bright
  const lay = (actor: Actor, a: number): Cutout => { const c = lightOn(cut(t, actor), a, FLOOR, { lamps: [{ at: [a < 160 ? a + 60 : a - 60, 40], color: '#f4f8e0', k: 0.4 * (1 - day) }], dark: '#40346c' }); if (day < 1) castShadow(p, c, a, FLOOR + 1, { color: '#3c3068', k: 0.55 * (1 - day), lean: 0.42, long: 0.62 }); return c; };
  const hers = lay((q, a, b) => other(q, { ...herPose(t), bare: !runs }, a, b, { inks: between(runs ? WEARS : HERS, CHORUS_OTHER, day), fade: 0, hair: { ...HAIR, t } }), X), own = lay((q, a, b) => rin(q, mine, a, b, between(DAY, CHORUS_RIN, day)), x);
  space.add({ name: 'other', z: FLOOR, direct: true, draw: () => putCut(p, hers, X, FLOOR) }).add({ name: 'rin', z: FLOOR, rank: 1, direct: true, draw: () => putCut(p, own, x, FLOOR) });
  // the ends of the bow hang behind her head. She ties it: the bow grows out of the knot in the way that it came apart
  if (t >= PUTS_ON) space.add({ name: 'the ends', on: 'other', under: true, direct: true, draw: tails }).add({ name: 'bow', on: 'other', direct: true, draw: () => { if (!runs) bow(p, 6 - Math.min(6, Math.floor((t - PUTS_ON) * 30)), WEARS, hersKnot(t), true); } });
  else space.add({ name: 'ribbon', z: FLOOR, rank: 2, direct: true, draw: () => {
  if (t < OFF) {
    // tight on a pull: a straight line. Between two pulls it is longer than the way from the knot to the hands, so it hangs
    const a = grip(t), b = hold(t), tight = grip(t, 1), top = knotOf(t), far = hold(t, 1), long = hypot(tight[0] - far[0], tight[1] - far[1]), near = grip(t, 0), rest = hold(t, 0), d = Math.min(long, hypot(near[0] - rest[0], near[1] - rest[1])), sag = Math.sqrt(0.375 * d * (long - d)) * (1 - tense(t)), last = ALL.findLast((q) => t >= q) ?? 0, ring = jolt(t, last, 1);
    band(p, Array.from({ length: 17 }, (_, i): P2 => { const u = i / 16; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u) + ring * Math.sin(u * Math.PI * 2)]; }), 0); band(p, [[top[0] + 1, top[1] - 1], [lerp(top[0], a[0], 0.5), lerp(top[1], a[1], 0.5) - (tense(t) > 0.5 ? 0 : 1)], a], 1.4); p.box(a[0] - 2, a[1] - 2, 4, 5, DAY.o!, DAY.s!);
    // what she has already hangs from her hands
    const n = pulled(t), tail = 3 + n * 2.2, sway = windAt(held(t, 20)) * 0.02; band(p, Array.from({ length: 6 }, (_, i): P2 => { const u = i / 5; return [b[0] + 2 + u * u * (sway + Math.sin(t * 5 - u * 3) * 1.5), b[1] + 1 + tail * u]; }), 2); p.rect(b[0] - 1, b[1] - 1, 4, 3, HERS.s!); p.rect(b[0] - 1, b[1] + 2, 4, 1, HERS.o!);
    bow(p, Math.min(6, PULLS.filter((q) => t >= q).length), DAY, top);
    // threads of light at the knot, when a piece comes out
    const s = t - last; if (s < 0.13) for (let i = 0; i < 3; i++) p.rect(top[0] - 9 - i * 2 - s * 30, top[1] - 7 - hash(i, last) * 5 + i * 3, 2, 1, '#fffdf6');
  } else tails();
  } });
  space.draw(p);
}
