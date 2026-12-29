// The city behind the run of "Sleep" (_sleep-run.ts) is a C that is open to us (the director): its streets bend up at the back, and come back upside down over
// the top of the page. Its lower part is not there, because that is the place of the roofs, the road and the water of the run (the director): the city comes up
// behind the horizon. All of it rolls like the belt of a treadmill (the director), up the bend and over us. The view goes along it with the two, so what is near
// goes past faster (parallax).
// The music plays its windows: _sleep-run-play.ts.
// It is all of this until the merge, because until then this is a dream (the director).
// A house keeps the number of its windows all the way, and each window is set on whole dots, so nothing glitters.
import { abgr, blend } from '@pve/engine/dotpage';
import { BEAT, H, W, clamp01, hash, mix, ramp, soft, type Hand } from './_sleep-kit';
import { breaksAt, stageAt, type Hat, type Voice } from './_sleep-run-play';
import { CRASH, camOf } from './_sleep-run-way';
import { hypot } from '@pve/engine/util';

/** The eye is EYE over the street, and its horizon is the row of the sea of _sleep-one-place.ts. A thing at the distance FOCUS has the size of the page. */
const EYE = 100, FOCUS = 190, ROW = 108, MID = W / 2;
/** The street is flat up to BEND, goes round with the radius TURN, and then comes back to us over our heads. */
const BEND = 820, TURN = 215, HALF = Math.PI * TURN, ROOFED = BEND + HALF;
/** From one row of houses to the next, how deep a house is, and from one avenue to the next with the width of the avenue. */
const STEP = 135, DEEP = 92, BLOCK = 456, ROAD = 108, LOT = (BLOCK - ROAD) / 3;

/** A place on the street in the picture from the side: how far away (z) and how high (y). `h` is over the street. */
function bent(s: number, h: number): readonly [z: number, y: number] { if (s <= BEND) return [s, h]; if (s >= ROOFED) return [2 * BEND + HALF - s, 2 * TURN - h]; const a = (s - BEND) / TURN; return [BEND + (TURN - h) * Math.sin(a), TURN - (TURN - h) * Math.cos(a)]; }
/** The way back: the place on the street and the height over it. */
function flat(z: number, y: number): readonly [s: number, h: number] { if (z <= BEND) return y < TURN ? [z, y] : [2 * BEND + HALF - z, 2 * TURN - y]; const dz = z - BEND, dy = TURN - y; return [BEND + TURN * Math.atan2(dz, dy), TURN - hypot(dz, dy)]; }
/** How far the belt has rolled: an even pace of one row of houses in each bar (the director). When the two get slower it does too, and it comes to rest
 *  when the arch breaks down, so that no piece moves into another one. */
const PACE = STEP / (BEAT * 4), SLOWS = 284.2, SLOW = 286.4;
const rolled = (t: number) => { const s = Math.min(t, SLOW), u = Math.max(0, s - SLOWS); return PACE * (s - CRASH - (u * u) / (2 * (SLOW - SLOWS))); };
/** The same place on the page: its row, its size there, and its height. */
interface Spot { row: number; m: number; y: number }
/** How far the piece that is drawn now has fallen. */
let fell = 0;
const spot = (s: number, h: number): Spot => { const [z, y0] = bent(s, h), y = y0 - fell, m = FOCUS / z; return { row: ROW - (y - EYE) * m, m, y }; };

// ---- the houses ------------------------------------------------------------------------------------------------------------------------------
const WALLS = [['#2c3680', '#5464b4', '#1d2560'], ['#383a88', '#6a68bc', '#262462'], ['#28407c', '#5078b0', '#1a2a58'], ['#443a80', '#8068b4', '#2c245c']].map(([a, b, c]) => [abgr(a!), abgr(b!), abgr(c!)] as const);
const LEAF = ['#3c7864', '#64a880'].map(abgr), POOL = ['#58b8d8', '#a8ecf4'].map(abgr), LAMP = abgr('#ffd48c');
/** What the page has at each dot: its colour without the haze, its size (a near thing is larger), how much it shines through the haze (0 to 32), the depth of
 *  its piece, and 1 where a piece falls into the water. */
const ink = new Uint32Array(W * H), size = new Float32Array(W * H), shines = new Uint8Array(W * H), depth = new Float32Array(W * H), falls = new Uint8Array(W * H);

/** `paint` sets it for a window that is on. */
let shine = 0;
/** The piece that is drawn now. `own` is its depth as a size on the page, rounded as `depth` stores it, because the two are compared: a nearer piece covers a farther one as a whole, so two pieces never cut each other. For
 *  the bend that still stands it is 0, and there each dot has its own depth. `free` is for a piece that falls into the water before the horizon, and `last` the lowest row of that water. */
let own = 0, free = false, last = H;
/** True when a dot of the size `m` is in front of what is there, and not under the water. */
const shows = (n: number, y: number, m: number) => !(own < depth[n]! || (own === depth[n]! && m < size[n]!) || (free && y + 0.5 > Math.min(last, ROW + EYE * m)));
/** A face that is as wide as the house, from the edge `a` to the edge `b`. `paint` gets the dot from the left, the width there, and the way from a to b (0 to 1). */
function strip(a: Spot, b: Spot, x0: number, x1: number, paint: (i: number, wide: number, q: number) => number) {
  const top = Math.max(0, Math.ceil(Math.min(a.row, b.row) - 0.5)), end = Math.min(free ? H : ROW, Math.ceil(Math.max(a.row, b.row) - 0.5));
  for (let y = top; y < end; y++) {
    const u = (y + 0.5 - a.row) / (b.row - a.row), m = a.m + (b.m - a.m) * u, q = (u * b.m) / m, left = Math.round(MID + x0 * m), wide = Math.round((x1 - x0) * m);
    for (let x = Math.max(0, left); x < Math.min(W, left + wide); x++) { const n = y * W + x; if (!shows(n, y, m)) continue; size[n] = m; depth[n] = own; falls[n] = free ? 1 : 0; shine = 0; ink[n] = paint(x - left, wide, q); shines[n] = shine; }
  }
}
/** The side of a house that looks to the middle of the page, at `x` from it. */
function side(c: readonly Spot[], x: number, paint: (s: number, h: number, m: number) => number) {
  const rows = c.map((q) => q.row), top = Math.max(0, Math.ceil(Math.min(...rows) - 0.5)), end = Math.min(free ? H : ROW, Math.ceil(Math.max(...rows) - 0.5));
  for (let y = top; y < end; y++) {
    let l = Infinity, r = -Infinity; for (let i = 0; i < 4; i++) { const a = c[i]!, b = c[(i + 1) % 4]!, v = y + 0.5; if (a.row <= v === b.row <= v) continue; const X = MID + x * (a.m + ((b.m - a.m) * (v - a.row)) / (b.row - a.row)); l = Math.min(l, X); r = Math.max(r, X); }
    for (let X = Math.max(0, Math.round(l)); X < Math.min(W, Math.round(r)); X++) { const m = (X + 0.5 - MID) / x, n = y * W + X; if (m <= 0 || !shows(n, y, m)) continue; const [s, h] = flat(FOCUS / m, EYE + (ROW - y - 0.5) / m + fell); size[n] = m; depth[n] = own; falls[n] = free ? 1 : 0; shine = 0; ink[n] = paint(s, h, m); shines[n] = shine; }
  }
}
/** Soft noise along a line, 0 to 1. */
const rough = (x: number, seed: number) => { const i = Math.floor(x), u = soft(x - i); return hash(i, seed, 444) * (1 - u) + hash(i + 1, seed, 444) * u; };
/** The same for places that follow each other closely: it keeps the two ends of the last step. */
let stepAt = NaN, stepOf = NaN, endA = 0, endB = 0;
const closely = (x: number, seed: number) => { const i = Math.floor(x), u = soft(x - i); if (i !== stepAt || seed !== stepOf) { stepAt = i; stepOf = seed; endA = hash(i, seed, 444); endB = hash(i + 1, seed, 444); } return endA * (1 - u) + endB * u; };
/** How much a place behind the last roof is calm, 0 to 1: there the foam is low, small and as dark as the sea, so that the two are easy to see (the director). */
const calmAt = (x: number) => (own <= BEHIND_ROOF + 0.01 ? soft(ramp(Math.abs(x - MID), 88, 58)) : 0);
const CALM = abgr('#4460ac');
/** How long the foam of a piece lies on the water. */
const FOAMS = 1.9;
/** The water that a piece throws up (the director), `s` seconds after it touched the water: a crown behind it and one before it, drops, a jet where it went under, and foam that spreads and tears.
 *  `line` is the row of the water there, `wide` the width of the piece, `m` the size of a thing there, and `strong` how hard it falls in. All of it falls as fast as the city does. */
function splash(x: number, line: number, wide: number, m: number, s: number, seed: number, strong: number) {
  const end = free ? H : ROW, near = Math.fround(own + 1e-4), behind = Math.fround(own - 1e-4), half = wide / 2;
  const put = (a: number, b: number, w: number, h: number, c: number, at: number) => { for (let y = Math.max(0, Math.round(b)); y < Math.min(end, Math.round(b) + h); y++) for (let X = Math.max(0, Math.round(a)); X < Math.min(W, Math.round(a) + w); X++) { const n = y * W + X; if (at < depth[n]!) continue; const calm = calmAt(X); ink[n] = calm ? blend(c, CALM, Math.round(23 * calm)) : c; size[n] = m; depth[n] = at; falls[n] = free ? 1 : 0; shines[n] = 26; } };
  // the foam on the sea, with a ring that runs out from it
  if (free) { const out = 1 - Math.exp(-2.4 * s), rx = half * (0.9 + 0.7 * out) + 4, ry = Math.max(2, rx * 0.16), old = ramp(s, 0.5, FOAMS); for (let b = -Math.ceil(ry); b <= ry; b++) { const Y = Math.round(line + b); if (Y < 0 || Y >= end) continue; for (let a = Math.max(-Math.ceil(rx), Math.floor(-x) - 1); a <= Math.min(rx, W - x); a++) { const X = Math.round(x + a), e = b / ry; if (X < 0 || X >= W || near < depth[Y * W + X]!) continue; const d = Math.sqrt((a / rx) ** 2 + e * e); if (d > 1) continue; const k = 0.8 * closely((a + 900) / (6 + 12 * m) + b * 1.3, seed) + 0.2 * rough(a / 2 + b * 5 + 700, seed + 9); if (k > 0.4 + 0.5 * old + 0.15 * d) put(x + a, line + b, 1, 1, k > 0.66 + 0.3 * old ? SPRAY[1]! : SPRAY[2]!, near); else if (d > 0.93 && s < 1.6 && hash(Math.round(a) >> 2, seed, 445) < 0.7 - 0.4 * s) put(x + a, line + b, 1, 1, SPRAY[1]!, near); } } }
  // water that is thrown up is foam, as that of the wave: balls that fly up and out and get smaller. The shades of all of them are under the light of all of them
  const throws = (from: number, reach: number, v0: number, out: number, many: number, at: number, salt: number) => {
    const balls: [x: number, y: number, r: number][] = []; for (let i = 0; i < many; i++) {
      const h = (k: number) => hash(i, seed + salt, 450 + k), a = ((i + h(0)) / many) * 2 - 1, age = s - from - 0.1 * h(1); if (age < 0) continue; const v = v0 * (0.4 + 0.75 * h(2)) * Math.sqrt(1 - 0.65 * a * a), up = (v * age - (FALLS * age * age) / 2) * m, life = (age * FALLS) / (2 * v); if (up < -2) continue;
      const X = x + a * reach + a * out * (0.5 + h(4)) * m * age, calm = calmAt(X), size0 = (6 + 10 * h(3)) * m * Math.min(1, 0.4 + age * 9) * (1 - 0.88 * Math.min(1, life)) * (1 - 0.4 * calm); if (size0 >= 0.6) balls.push([X, line - up * (1 - 0.6 * calm), size0]);
    }
    for (const [dx, dy, k, ink0] of [[0.05, 0.25, 1.04, 3], [0, 0, 0.98, 2], [-0.06, -0.2, 0.82, 1], [-0.1, -0.42, 0.56, 0]] as const) for (const [a, b, r0] of balls) { const R = r0 * k, X = Math.round(a + dx * r0), Y = Math.round(b + dy * r0); if (R < 0.7) { if (k > 0.8) put(X, Y, 1, 1, SPRAY[ink0]!, at); continue; } for (let q = -Math.floor(R); q <= R; q++) { const w = Math.floor(Math.sqrt(R * R + R * 0.6 - q * q)); if (Y + q <= line + 1) put(X - w, Y + q, w * 2 + 1, 1, SPRAY[ink0]!, at); } }
  };
  const count = free ? Math.round(5 + wide * 0.34) : 5; throws(0, half, 190 * strong, 60, count, behind, 0); throws(0.05, half * 1.1, 115 * strong, 110, count, near, 20); if (free && wide > 14) throws(0.36, half * 0.22, 235 * strong, 30, 9, near, 40);
  // drops: they go higher than the sheets, and to the sides
  const many = free ? Math.round(Math.min(34, 6 + wide * 0.45) * (1 - 0.7 * calmAt(x))) : 5; for (let i = 0; i < many; i++) { const v = hash(i, seed, 441), to = hash(i, seed, 442) * 2 - 1, late = 0.12 * hash(i, seed, 443), age = s - late; if (age < 0) continue; const up = ((90 + 150 * v) * strong * age - (FALLS * age * age) / 2) * m; if (up < 0) continue; const n = Math.max(1, Math.round((v > 0.75 ? 6 : v > 0.4 ? 4 : 2) * m * (1 - 0.4 * age))); const X = x + to * half + to * (60 + 90 * hash(i, seed, 446)) * m * age; if (own > BEHIND_ROOF + 0.01 && Math.abs(X - MID) < 74) continue; /* (no drop flies past in front of the two) */ put(X, line - up, n, n, i % 3 ? SPRAY[0]! : SPRAY[1]!, i % 2 ? near : behind); }
}
const SPRAY = ['#f0f6ff', '#c0d8f8', '#8cb0e8', '#6488d0'].map(abgr);
type Tone = readonly [wall: number, edge: number, dark: number];
const WHITE_HOT = abgr('#fffdf0');
/** One box on the street, from s0 to s1, from h0 to h1, and from x0 to x1 (from the middle of the view). Its windows are those of `voice` and of the hat. */
function box(s0: number, s1: number, h0: number, h1: number, x0: number, x1: number, tone: Tone, voice: Voice, hat: Hat | null, seed: number, rooms: boolean, roof: number, t: number) {
  const a = spot(s0, h0), b = spot(s0, h1), c = spot(s1, h1), d = spot(s1, h0), [, , dark] = tone, near = Math.max(a.m, b.m, c.m, d.m), far = Math.min(a.m, b.m, c.m, d.m); if (MID + x1 * far < 0 || MID + x0 * far > W) return;
  const { lamp, share, pop, played } = voice, wall = played ? blend(tone[0], lamp![0]!, 12) : tone[0], edge = played ? blend(tone[1], lamp![0]!, 25) : tone[1], hot = Math.round(28 * pop);
  /** The window `i`, `j` of the face `f`: with the lamp of its house, with the hat, or dark. */
  const pane = (i: number, j: number, f: number): number => {
    const v = hash(i * 7 + f, j, seed + 3); if (hat && !played && v >= hat.from && v < hat.to && (hat.only < 0 || seed % 4 === hat.only)) { shine = 32; return hat.ink; }
    if (!lamp || hash(i, j + f * 31, seed) >= share) return dark; shine = played ? 38 : 16 + Math.round(16 * pop); return blend(lamp[(i + j * 2 + seed) % lamp.length]!, WHITE_HOT, hot);
  };
  // the wall that looks to us: the front of a house on the ground, and the back of one that hangs over us
  for (const [p, q, f] of [[a, b, 0], [d, c, 1]] as const) {
    if (seen(p, q) !== (f === 0)) continue; const tall = Math.abs(p.row - q.row), floors = Math.max(1, Math.round((h1 - h0) / 23)), cols = Math.max(1, Math.round((x1 - x0 - 6) / 22)), lot = tall / floors, high = Math.max(1, Math.round(lot * 0.52)), clear = Math.round(32 * ramp(lot, 1.8, 3.6)), gap = tall - floors * lot * 0.96;
    strip(p, q, x0, x1, (i, wide, v) => {
      const up = v * tall; if (up > tall - 1) return edge; if (i === 0 || i === wide - 1) return f ? wall : edge; if (!rooms || !clear) return wall;
      const each = (wide - 2) / cols, glass = Math.max(2, Math.round(each * 0.54)), col = Math.min(cols - 1, Math.floor((i - 1) / each)), k = i - 1 - Math.round(col * each + (each - glass) / 2), down = Math.floor(tall - up - gap), j = Math.min(floors - 1, Math.floor(down / lot)), n = down - Math.round(j * lot + lot * 0.18);
      return k >= 0 && k < glass && n >= 0 && n < high ? blend(wall, pane(col, j, f), clear) : wall;
    });
  }
  // the roof with its skylights. Some have a garden or a pool in one half
  if (seen(b, c)) {
    const tall = Math.abs(b.row - c.row), light = blend(wall, edge, 21), half = tall / 2, cols = Math.max(2, Math.round((x1 - x0) / 28)), high = Math.max(1, Math.round(half * 0.48)), clear = Math.round(32 * ramp(half, 2.4, 4.4)), own = roof === 1 || roof === 2;
    strip(b, c, x0, x1, (i, wide, v) => {
      const j = v * tall; if (j < 1 || j > tall - 1 || i === 0 || i === wide - 1) return edge; const u = i / wide, row = v < 0.5 ? 0 : 1;
      if (own && row) { if (u < 0.14 || u > 0.86 || v > 0.88) return light; return roof === 1 ? LEAF[hash(Math.floor(u * 15), Math.floor(v * 9), seed) < 0.4 ? 1 : 0]! : POOL[Math.floor(u * 20 + v * 9 + t * 3) % 5 ? 0 : 1]!; }
      if (!rooms || !clear) return light; const each = (wide - 4) / cols, glass = Math.max(2, Math.round(each * 0.62)), col = Math.min(cols - 1, Math.max(0, Math.floor((i - 2) / each))), k = i - 2 - Math.round(col * each + (each - glass) / 2), n = Math.floor(j) - Math.round(row * half + (half - high) / 2);
      return k >= 0 && k < glass && n >= 0 && n < high ? blend(light, pane(col, row, 3), clear) : light;
    });
  }
  // the lower side of the ground of a piece that is loose: earth with stones, and two pipes that broke
  if (h0 < 0 && seen(d, a)) {
    const tall = Math.abs(a.row - d.row), earth = blend(wall, dark, 10), stone = blend(wall, edge, 9), pipe = blend(wall, edge, 24);
    strip(d, a, x0, x1, (i, wide, v) => { const j = v * tall, u = i / wide; if (j < 1 || j > tall - 1 || i === 0 || i === wide - 1) return edge; if (Math.abs(u - 0.3) * wide < 1.2 || Math.abs(u - 0.72) * wide < 0.8) return pipe; return hash(Math.floor(u * 11), Math.floor(v * 6), Math.round(x1 - x0)) < 0.3 ? stone : earth; });
  }
  // the side
  const x = x0 > 0 ? x0 : x1 < 0 ? x1 : 0; if (!x) return; const shade = blend(wall, dark, 20), fine = Math.abs(x) * (a.m - d.m) * (24 / DEEP), clear = Math.round(32 * ramp(Math.abs(fine), 1.6, 3.4)); side([a, b, c, d], x, (s, h) => { if (h1 - h < 1.2 / near) return wall; if (!rooms || !clear) return shade; const u = (s - s0) / 24, v = (h - h0) / 23, i = Math.floor(u), j = Math.floor(v); return u - i > 0.25 && u - i < 0.75 && v - j > 0.3 && v - j < 0.8 && h < h1 - 8 ? blend(shade, blend(pane(i, j, 2), dark, 9), clear) : shade; });
}
/** True when the face from p to q, with its outer side on the left of this way, looks to the eye. */
const seen = (p: Spot, q: Spot): boolean => { const pz = FOCUS / p.m, qz = FOCUS / q.m; return (qz - pz) * (EYE - p.y) - (q.y - p.y) * (0 - pz) > 0; };

/** For each row of the page: the place on the street that it shows, and the size there. */
const STREET = Array.from({ length: ROW + 1 }, (_, y) => { let lo = BEND, hi = ROOFED + 700; for (let i = 0; i < 40; i++) { const s = (lo + hi) / 2, q = spot(s, 0); if (q.row > y + 0.5) lo = s; else hi = s; } return { s: lo, ...spot(lo, 0) }; });
const PAVE = abgr('#171c4c'), LANE = abgr('#4c5cb4'), KERB = abgr('#c89c90'), WHITE = abgr('#fff0c4'), RED = abgr('#ff7890');
/** The C breaks down at the boat (the director), and the sky is behind it. Its pieces are the houses with the ground under them, and the parts of the avenues. A piece is
 *  `tile`: four for each block, the first one is the avenue. It gets loose on a drum, the part over us first and the horizon last. Then it falls. */
const BREAKS = 284.9, tileOf = (at: number) => { const b = Math.floor(at / BLOCK), q = at - b * BLOCK; return b * 4 + (q < ROAD ? 0 : 1 + Math.min(2, Math.floor((q - ROAD) / LOT))); };
const loose = new Map<number, number>();
/** Seconds since the piece got loose, and below 0 before that. */
function gone(tile: number, r: number, t: number): number { const key = tile * 1000 + r; let at = loose.get(key); if (at === undefined) { const up = clamp01((r * STEP + rolled(286) - BEND) / (HALF + 260)), v = hash(tile, r, 411); at = breaksAt(v < 0.05 ? BREAKS + v * 20 : 285.8 + 3.2 * (1 - up) ** 0.9 + 1.1 * hash(tile, r, 412)); loose.set(key, at); } return t - at; }
const FALLS = 330;
/** The depth just behind the last roof. A piece of the arch that would fall over the two of them goes down there. */
const BEHIND_ROOF = Math.fround(0.41);
/** The streets. The avenues go up the bend and over us, with lamps on both sides and cars, so one can follow the whole C. */
function streets(eye: number, roll: number, t: number) {
  shines.fill(0); depth.fill(0); falls.fill(0); ink.fill(0, W * ROW); size.fill(0, W * ROW);
  for (let y = 0; y < ROW; y++) {
    const { m } = STREET[y]!, s = STREET[y]!.s - roll, below = STREET[y + 1]!.s - roll, r = Math.floor(s / STEP), lampRow = Math.floor(s / 45) !== Math.floor(below / 45), cross = s - Math.floor(s / STEP) * STEP > DEEP;
    for (let x = 0; x < W; x++) { const n = y * W + x, at = eye + (x + 0.5 - MID) / m, b = Math.floor(at / BLOCK); ink[n] = cross && lampRow && Math.floor(at / 58) !== Math.floor((at + 1 / m) / 58) ? LAMP : PAVE; size[n] = m; const road = at - b * BLOCK; if (road < ROAD) ink[n] = LANE; if (t > BREAKS && gone(tileOf(at), r, t) >= 0) { ink[n] = 0; size[n] = 0; } }
    const b0 = Math.floor((eye - MID / m) / BLOCK), b1 = Math.floor((eye + MID / m) / BLOCK); for (let b = b0; b <= b1; b++) {
      if (t > BREAKS && gone(b * 4, r, t) >= 0) continue; const left = Math.round(MID + (b * BLOCK - eye) * m), wide = Math.round(ROAD * m), put = (x: number, c: number) => { if (x >= 0 && x < W) ink[y * W + x] = c; }; for (const x of [left, left + wide - 1]) put(x, lampRow ? LAMP : KERB); if (lampRow) { put(left + 1, LAMP); put(left + wide - 2, LAMP); }
      const long = Math.max(16, 1.6 * Math.abs(s - below)); for (const way of [1, -1]) { const v = s + way * t * 95 + b * 57, i = Math.floor(v / 88), a = v - i * 88; if (hash(i, b, way + 9) < 0.72 && a < long) { const c = way > 0 ? WHITE : RED, X = left + Math.round(wide * (way > 0 ? 0.32 : 0.64)), w = Math.max(1, Math.round(9 * m)); for (let q = 0; q < w; q++) put(X + q, c); } }
    }
  }
}
/** The house at the page column `x` and at the place `up` of the C, at the time `at`. It stays the same one while it rolls on. */
function houseAt(x: number, up: number, at: number): { id: number; r: number } { const roll = rolled(at), r = Math.round((BEND + up * (HALF + 260) - roll - DEEP / 2) / STEP), q = camOf(at) + MID + (x - MID) / spot(r * STEP + roll + DEEP / 2, 60).m, b = Math.floor(q / BLOCK); return { id: b * 3 + Math.max(0, Math.min(2, Math.floor((q - b * BLOCK - ROAD) / LOT))), r }; }
const NOBODY: Voice = { lamp: null, share: 0, pop: 0, played: false };
function build(t: number) {
  const eye = camOf(t) + MID, roll = rolled(t), music = stageAt(t, houseAt); streets(eye, roll, t);
  for (let r = Math.ceil((BEND - DEEP - roll) / STEP); r * STEP + roll < ROOFED + (t > BREAKS ? 640 : 480); r++) {
    const s0 = r * STEP + roll, s1 = s0 + DEEP, m = Math.min(spot(s0, 0).m, spot(s1, 0).m);
    // all of a house is lower than our eyes before the bend, so it comes up from behind the horizon
    const stops = r * STEP + rolled(SLOW), over = (t > BREAKS ? stops : s0) >= ROOFED - 20, depthOf = FOCUS / bent(s0 + DEEP / 2, 0)[0], rest = FOCUS / bent(stops + DEEP / 2, 0)[0];
    for (let b = Math.floor((eye - MID / m) / BLOCK) - 1; b <= Math.floor((eye + MID / m) / BLOCK) + 1; b++) for (let i = -1; i < 3; i++) {
      const age = t > BREAKS ? gone(b * 4 + i + 1, r, t) : -1; fell = age > 0 ? FALLS * 0.5 * age * age : 0; free = over && age > 0;
      // the pieces of one row fall side by side, and each row has its own depth, so no piece falls into another one. A piece of the bend comes off to us, so it
      // is in front of the wall that still stands under it, and a higher one is in front of a lower one
      own = Math.fround(!over ? (age > 0 ? 0.1 + (0.1 * (s0 - BEND + DEEP)) / HALF : 0) : t > BREAKS ? rest : depthOf); last = H;
      if (t > BREAKS && over && rest > BEHIND_ROOF) {
        const q = MID + (b * BLOCK + (i < 0 ? 0 : ROAD + i * LOT) - eye) * rest, w = (i < 0 ? ROAD : LOT) * rest; if (q < 240 && q + w > 84) { if (rest > 0.56) continue; own = BEHIND_ROOF; last = ROW + EYE * own; }
      }
      if (age > 0) {
        // the ground of the piece. A piece over us falls into the water in front of the horizon, and one of the bend goes down behind it
        const x = b * BLOCK + (i < 0 ? 0 : ROAD + i * LOT) - eye, wide = i < 0 ? ROAD : LOT, base = bent(s0 + DEEP / 2, 0)[1], low = Math.min(base, i < 0 ? base : bent(s0 + DEEP / 2, 70)[1]), size0 = over ? own : m, touched = age - Math.sqrt((2 * Math.max(0, low - (over ? 0 : EYE))) / FALLS);
        if (touched > 0 && touched < (over ? FOAMS : 1.4)) splash(MID + (x + wide / 2) * size0, over ? Math.round(ROW + EYE * size0) : ROW, wide * size0, size0, touched, b * 4 + i + r * 31, (over ? 0.85 + 0.35 * hash(b * 4 + i, r, 447) : 0.8) * (i < 0 ? 0.6 : 1)); if (base - fell < (over ? -30 : EYE - 130)) continue;
        box(s0, s0 + STEP, -14, 0, x + 1, x + wide - 1, i < 0 ? PATH : GROUND, NOBODY, null, 1, false, 9, t);
      }
      if (i < 0) continue;
      const id = b * 3 + i, seed = Math.floor(hash(id, r, 401) * 9999), v = hash(id, r, 402), w = LOT * (0.76 + 0.16 * hash(id, r, 403)), x0 = b * BLOCK + ROAD + i * LOT + (LOT - w) / 2 - eye, kind = Math.floor(hash(id, r, 405) * 7), h = 36 + (kind === 0 || kind > 3 ? 38 : 64) * v, tone = WALLS[Math.floor(hash(id, r, 404) * 4)]!, voice = music.house(id, r);
      box(s0, s1, 0, h, x0, x0 + w, tone, voice, music.hat, seed, true, kind, t);
      // a hut or a tank on the roof, and on some a second, smaller house
      if (kind === 0) box(s0 + 18, s1 - 20, h, h + 26, x0 + w * 0.2, x0 + w * 0.76, tone, voice, music.hat, seed + 1, true, 9, t); else if (kind > 3) { const q = kind === 4 ? 0.14 : 0.58; box(s0 + 26, s0 + 52, h, h + 17, x0 + w * q, x0 + w * (q + 0.27), tone, voice, null, seed + 2, false, 9, t); }
    }
  }
  fell = 0; own = 0; free = false;
}
const GROUND = [abgr('#2c3270'), abgr('#6470bc'), abgr('#171c4c')] as const, PATH = [abgr('#4c5cb4'), abgr('#c89c90'), abgr('#2c3270')] as const;

// ---- the picture -----------------------------------------------------------------------------------------------------------------------------
/** The city does not fade (the director): it is there until it breaks down. The last piece of it is gone soon after the two are one. */
const ENDS = 291.6; export const folded = (t: number) => t < ENDS;
const sky = new Uint32Array(W * ROW);
/** The haze of each row: the light at the back of the bend, warm near the horizon. And how much of it is on all of the city. */
const hazes = new Uint32Array(H); let day = 0;
const seenAs = (n: number, y: number) => blend(ink[n]!, hazes[y]!, Math.round((17 * clamp01((FOCUS / size[n]! - 380) / 700) + 5 * day) * (1 - shines[n]! / 38)));
/** Takes the sky and the clouds from the page, and gets the city ready. After this the water and the far roofs are drawn on the page, and `drawFold` finds the dots
 *  that are still empty. */
export function behindFold(p: Hand) {
  const t = Math.max(p.t, CRASH); sky.set(p.dots.subarray(0, W * ROW)); p.dots.fill(0, 0, W * ROW); build(t); day = soft(ramp(t, 279, 287));
  for (let y = 0; y < H; y++) { const low = clamp01(1 - Math.abs(y - 96) / 74); hazes[y] = abgr(mix(mix('#343c8c', '#8468b4', low), mix('#6c70b8', '#f0b0b4', low), day)); }
}
/** Draws the city where the page is empty. `dark` (0 to 32) is how much of `deep` is on the sky. */
export function drawFold(p: Hand, dark = 0, deep = 0) {
  const d = p.dots; for (let y = 0; y < ROW; y++) for (let n = y * W; n < (y + 1) * W; n++) if (!d[n]) d[n] = ink[n] ? seenAs(n, y) : dark ? blend(sky[n]!, deep, dark) : sky[n]!;
}
/** Draws the pieces that fall into the water between the page rows `from` and `to`: a nearer piece is in the water at a lower row. Things that stand in the water at
 *  the row `to` come after this. */
export function fallsBetween(p: Hand, from: number, to: number) {
  if (p.t < BREAKS) return; const d = p.dots, a = (from - ROW) / EYE, b = (to - ROW) / EYE; for (let y = 0; y < H; y++) for (let n = y * W; n < (y + 1) * W; n++) { const q = depth[n]!; if (falls[n] && q > a && q <= b) d[n] = seenAs(n, y); }
}
