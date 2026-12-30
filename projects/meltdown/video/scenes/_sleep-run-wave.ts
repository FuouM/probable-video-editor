// The wave in the run of "Sleep" (_sleep-run.ts): a huge curl of water that follows them. The things that Rin was afraid of tumble in it, and it carries
// them off (the director: it washes the fear away). Its shape is in _sleep-run-barrel.ts, and its way in _sleep-run-way.ts (`toeOf`, `crestOf`).
import { abgr, blend } from '@pve/engine/dotpage';
import { disc } from './_sleep-city';
import { H, Hand, W, hash, held, ramp, soft, type P2 } from './_sleep-kit';
import { Pen, clock, laugh } from './_sleep-noise-things';
import { BASE, HORIZON, TIP_STEP, asWave, drawBarrel, seen, waveAt, waveSpot, type Wave } from './_sleep-run-barrel';
import { fallsBetween } from './_sleep-run-fold';
import { FALLEN, LANDINGS, camOf, floorAt, through } from './_sleep-run-way';
import { foamAt, sine } from './_sleep-water';

const NEAR = abgr('#2458a8'), WHITE = abgr('#ffffff');

// ---- the fears --------------------------------------------------------------------------------------------------------------------------------
const SIZE = 34; let things: readonly Uint32Array[] = [];
/** What tumbles in it: clocks, a television, laughter, dark scribbles. Each one is drawn once, on a small tile. */
function buildThings() {
  const h = new Hand(), take = (draw: () => void) => { h.dots.fill(0); draw(); const out = new Uint32Array(SIZE * SIZE); for (let y = 0; y < SIZE; y++) out.set(h.dots.subarray(y * W, y * W + SIZE), y * SIZE); return out; }, c = SIZE / 2;
  things = [
    ...[3, 11, 6].map((i) => take(() => clock(new Pen(h, c, c, 1), 11, i, i * 40, 0.4, 0.5))),
    take(() => { h.box(c - 13, c - 9, 26, 20, '#241c3c', '#a8643c', '#e09c64'); h.rect(c - 10, c - 6, 15, 13, '#1c2c4c'); for (let q = 0; q < 16; q++) h.rect(c - 10 + hash(q, 1) * 12, c - 6 + hash(q, 2) * 12, 3, 1, q % 3 ? '#c8d8f0' : '#6c88b8'); h.rect(c + 7, c - 5, 3, 3, '#f0d8a0'); h.rect(c + 7, c, 3, 2, '#5c3428'); h.line(c, c - 9, c - 6, c - 15, '#c0c8e8'); h.line(c, c - 9, c + 6, c - 15, '#c0c8e8'); }),
    take(() => { for (let q = 0; q < 26; q++) h.line(c + Math.cos(q * 2.4) * 11, c + Math.sin(q * 1.9) * 9, c + Math.cos(q * 2.4 + 2) * 11, c + Math.sin(q * 1.9 + 1.7) * 9, q % 3 ? '#1c1440' : '#5c4c94'); }),
    take(() => laugh(h, c, c, 1, 4, null, 0)), take(() => laugh(h, c, c, 1, 10, null, 0)),
  ];
}
function tumble(p: Hand, n: number, x: number, y: number, a: number, wet: number) {
  const src = things[n]!, c = Math.cos(a), s = Math.sin(a), r = 22, X = Math.round(x), Y = Math.round(y); p.each(X - r, Y - r, r * 2, r * 2, (v, i, j) => { const q = i - X, w = j - Y, u = Math.floor(q * c + w * s + SIZE / 2), k = Math.floor(-q * s + w * c + SIZE / 2); if (u < 0 || k < 0 || u >= SIZE || k >= SIZE) return v; const d = src[k * SIZE + u]!; return d ? blend(d, NEAR, wet) : v; });
}
const LIFE = 1.75, OVER = 0.62, HALF_HIGH = 11;
/** Each one goes up in the wall of the wave and over with its lip. It falls to the floor before it and lands on a kick or a snare (the director), hops once, and the foot of the wave takes it
 *  again and carries it out of the picture. Where there is no floor it falls into the water. */
function fears(p: Hand, w: Wave, front: boolean) {
  for (let i = 0; i < LANDINGS.length; i++) {
    const { at, x: place, snare } = LANDINGS[i]!, s = w.t - at + LIFE, u = s / LIFE, age = w.t - at; if (u < 0 || age > 2 || u > OVER !== front) continue;
    const up = soft(ramp(u, 0, OVER)), fall = ramp(u, OVER, 1), n = (i * 3) % 7, turn = (at_: number) => i + at_ * (i % 2 ? 2.6 : -2.2), there = place - camOf(w.t), row = floorAt(place, w.t);
    if (age < 0) { const m = 1.02 + 0.12 * hash(i, 76), q = waveSpot(w, 5 + (TIP_STEP - 6) * up, m), low = (row ?? BASE + 6) - HALF_HIGH; tumble(p, n, q.x - 6 + (there - q.x + 6) * fall, fall ? q.y + (low - q.y) * fall * fall : q.y, turn(s), Math.round(13 * (1 - up) + 3)); continue; }
    // It is down: `k` is how far the foot of the wave is past it. The water lifts it and takes it along, until it is out of the picture (the director: no foam on it, and it does not go into the floor).
    const roll = 26 * Math.min(age, 0.4), x = there + roll, hop = ramp(age, 0, 0.22), y = (row ?? BASE) - HALF_HIGH - 4 * (snare ? 10 : 6) * hop * (1 - hop), a = turn(LIFE) + age * 3; splash(p, there, row ?? BASE - 6, age, snare ? 22 : 13, row === null ? 1.5 : snare ? 1 : 0.6);
    // where there is no floor it sinks
    if (row === null) { p.within(0, 0, W, Math.round(surfOf(x, w.t)), () => tumble(p, n, x, y + 100 * age, a, 3)); continue; }
    // the water of the end of the wave lies on the last ones
    if (w.t > FALLEN + 0.5) continue; const k = soft(ramp(w.toe + 10 - x, 0, 80)); tumble(p, n, x, y - 22 * k * (1 - soft(ramp(w.t, FALLEN + 0.1, FALLEN + 0.34))), a, Math.round(3 + 13 * k));
  }
}

// ---- the foam --------------------------------------------------------------------------------------------------------------------------------
/** The rows that the drops and the foam of one part of the wave are on, for `asWave`. */
let upper = H, under = 0;
const mark = (from: number, to: number) => { if (from < upper) upper = Math.floor(from); if (to > under) under = Math.ceil(to); };
/** Balls of foam that touch are one cloud: the shadows of all of them are under the light of all of them. */
const PUFFS = 320, puffs = new Float32Array(PUFFS * 3); let many = 0;
function puff(x: number, y: number, r: number) { if (r < 0.7 || many === PUFFS || x < -r || x > W + r || y > H + r) return; puffs[many * 3] = x; puffs[many * 3 + 1] = y; puffs[many * 3 + 2] = r; many++; }
function drawPuffs(p: Hand) {
  const layer = (dx: number, dy: number, k: number, c: string) => { for (let i = 0; i < many; i++) { const r = puffs[i * 3 + 2]!; disc(p, Math.round(puffs[i * 3]! + dx * r), Math.round(puffs[i * 3 + 1]! + dy * r), r * k, c); } };
  for (let i = 0; i < many; i++) { const y = puffs[i * 3 + 1]!, r = puffs[i * 3 + 2]! * 1.4 + 3; mark(y - r, y + r); }
  layer(0.05, 0.25, 1.04, '#4c86cc'); layer(0, 0, 0.98, '#94c8f0'); layer(-0.06, -0.2, 0.82, '#d4eefc'); layer(-0.1, -0.42, 0.56, '#ffffff'); many = 0;
}
/** The foam at the foot of the part of the wave with a size from `from` to `to`. It comes up before the wall, rolls back into it, and is gone. */
function boil(w: Wave, from: number, to: number, count: number, seed: number, lo = from, hi = to) {
  for (let i = 0; i < count; i++) { const life = 0.5 + 0.4 * hash(i, seed, 1), a = w.t / life + hash(i, seed, 2), n = Math.floor(a), u = a - n, m = from * (to / from) ** ((i + hash(i, seed, n)) / count); if (m < lo || m >= hi) continue; const q = waveSpot(w, 0, m), k = m * (0.3 + 0.7 * w.foam); puff(q.x + (15 * (1 - u) - 22 * u + 14 * (hash(i, n, seed, 4) - 0.5)) * k, q.y - (2 + 17 * Math.sin(Math.PI * u * 0.8) * hash(i, n, seed, 5)) * k, (2.5 + 6 * hash(i, n, seed, 3)) * Math.sin(Math.PI * u) * k); }
}
/** Water that jumps up from the foot of the wave, each time at its own moment and place. */
function bursts(p: Hand, w: Wave) {
  for (let lane = 0; lane < 3; lane++) { const every = 0.83 + 0.24 * lane, a = w.t / every + hash(lane, 90), n = Math.floor(a), s = (a - n) * every - 0.1 * hash(lane, n, 94); if (s < 0 || s > 0.73) continue; const m = 0.95 + 0.6 * hash(lane, n, 91), tall = (0.35 + 0.65 * hash(lane, n, 95)) * w.big, q = waveSpot(w, 0, m), x0 = q.x + 6, y0 = q.y; for (let i = 0; i < 34; i++) { const v = hash(i, lane, n, 92), side = hash(i, lane, n, 93) - 0.42, x = x0 + side * 110 * s * (1.2 - v * 0.6), y = y0 - (70 + 200 * v) * tall * s + 300 * s * s, r = (v > 0.6 ? 3 : 2) - Math.floor(s * 4); if (y < y0 + 4) p.rect(x, y, Math.max(1, r), Math.max(1, r), i % 3 ? '#f0faff' : '#94d0f8'); } }
}
/** Drops that come off the edge of the lip and fall into the water before it. */
function drips(p: Hand, w: Wave, from: number, to: number, count: number, seed: number, lo = from, hi = to) {
  if (w.big < 0.1 || w.t > FALLEN - 0.15) return; for (let i = 0; i < count; i++) { const life = 0.55 + 0.2 * hash(i, seed, 11), a = w.t / life + hash(i, seed, 12), n = Math.floor(a), s = (a - n) * life, m = from * (to / from) ** hash(i, n, seed, 13); if (m < lo || m >= hi) continue; const q = waveSpot(w, TIP_STEP, m), y = q.y + (10 * s + 210 * s * s) * m, x = q.x + (hash(i, n, seed, 14) * 5 + 26 * s) * m; if (y > HORIZON + (BASE - HORIZON) * m) continue; const r = Math.max(1, Math.round((hash(i, n, seed, 15) > 0.6 ? 2 : 1) * m)); mark(y - 1, y + r + 2); p.rect(x, y, r, r + (s > 0.2 ? 1 : 0), i % 3 ? '#e8f6ff' : '#8cccf4'); }
}

// ---- its end ---------------------------------------------------------------------------------------------------------------------------------
/** The water that the lip throws up where it falls, for the sizes from `from` to `to`. It keeps a part of the pace of the wave. */
function crash(p: Hand, t: number, from: number, to: number) {
  if (t < FALLEN - 0.05 || t > FALLEN + 1.5) return; const w = waveAt(FALLEN), back = (camOf(t) - camOf(FALLEN)) * 0.55;
  for (let i = 0; i < 420; i++) {
    const m = 0.4 * 4.5 ** hash(i, 101); if (m < from || m >= to) continue; const v = hash(i, 103), s = t - FALLEN + 0.03 - 0.0009 * Math.max(0, 190 / m - 190) - 0.22 * hash(i, 102) * (1 - v); if (s < 0) continue; const q = waveSpot(w, TIP_STEP, m), cloud = i % 3 === 0 && m > 0.72;
    const x = q.x + (-back + ((hash(i, 104) - 0.4) * 80 * s) / (1 + s)) * m, y = q.y - ((cloud ? 90 + 150 * v : 130 + 240 * v) * s - (cloud ? 160 : 250) * s * s) * m; if (y > q.y + 2) continue;
    if (cloud) puff(x, y, (2.5 + 6 * hash(i, 105)) * m * Math.min(1, s * 9) * (1 - ramp(s, 0.35, 1.05))); else { const r = Math.max(1, Math.round((3 - 3 * s) * m * (0.5 + 0.5 * hash(i, 106)))); mark(y - 1, y + r + 2); p.rect(x, y, r, r, i % 4 ? '#f0faff' : '#94d0f8'); }
  }
}
/** The foam that it leaves lies on the sea. It runs on past the roof, gets slower, and tears until it is gone. This is the part between two rows of the page. */
export function drawWash(p: Hand, t: number, from: number, to: number) {
  if (t < FALLEN || t > WASHED) return; const d = p.dots, cam = camOf(t), T = held(t, 15), old = ramp(t, FALLEN + 0.5, WASHED);
  const front = through([[FALLEN, 96], [284.6, 116], [285.6, 226], [WASHED, 262]], t);
  for (let y = Math.max(HORIZON + 5, Math.round(from)); y < Math.min(H, Math.round(to)); y++) {
    const m = (y + 0.5 - HORIZON) / (BASE - HORIZON), z = 190 / m, far = Math.max(0, z - 190), edge = front - (far * far) / 1900 + 11 * sine(z * 0.045 + T * 0.7) + 5 * sine(z * 0.13 - T);
    for (let x = 0; x < W; x++) { const X = (x + 0.5 - W / 2) / m + W / 2, q = edge - X; if (q < 0) break; const f = foamAt((X + cam) * 1.7, z * 2.1, t, 0, Math.min(1, 0.5 + 0.5 * old + 0.0012 * q), 0.5 * old * old + (q < 7 ? -0.3 * (1 - old) : 0.24)); if (f) d[y * W + x] = blend(f, DUSK, 5); }
  }
}
const DUSK = abgr('#a898e0');
/** What lies on the sea and what falls into it, between two rows of the page. */
export const sea = (p: Hand, from: number, to: number) => { drawWash(p, p.t, from, to); drawFar(p, p.t, from, to); fallsBetween(p, from, to); };
/** When the last of the foam is gone: the two stand on the roof then. */
export const WASHED = 287.7;

// ---- the wave --------------------------------------------------------------------------------------------------------------------------------
/** The size where the far part ends and the near part begins, and the largest and the smallest size that the page has. */
const CUT = 0.93, FAR = 0.28, CLOSE = 4.6;
/** The part of the wave that goes through the sea between two rows of the page. The far houses that stand in that sea cut it, and it cuts them (the director). */
export function drawFar(p: Hand, t: number, from: number, to: number) {
  const w = waveAt(t); if (!seen(w)) return; const size = (row: number) => (row - HORIZON) / (BASE - HORIZON), lo = Math.max(FAR, size(from)), hi = Math.min(CUT, size(to)); if (lo >= hi) return;
  drawBarrel(p, w, lo, hi + 0.012); asWave(p, () => { upper = H; under = 0; drips(p, w, 0.5, CUT, 26, 21, lo, hi); boil(w, 0.42, CUT, 40, 22, lo, hi); crash(p, t, lo, hi); drawPuffs(p); return [upper, under]; });
}
/** The part in front of them, with the things that go up in it. */
export function drawWave(p: Hand, t: number) { const w = waveAt(t); if (!seen(w)) return; drawBarrel(p, w, CUT, CLOSE); fears(p, w, false); }
/** What lies before it: the foam at its foot, and the spray. */
export function drawFoam(p: Hand, t: number) {
  const w = waveAt(t); if (!seen(w)) return; drips(p, w, CUT, 1.9, 44, 23); bursts(p, w); fears(p, w, true); boil(w, CUT, 1.75, 54, 24); crash(p, t, CUT, 9);
  drawPuffs(p);
}
/** The water that stands between the houses, and before the wall under the gallery (the director: it was missing there). Its top is where the wave has its foot. It comes up a bit, and at the end it goes down and is calm. `y` of its top at the page place x. */
const surfOf = (x: number, t: number) => { const up = soft(ramp(t, 276, 280)), calm = soft(ramp(t, 283.4, 285.1)), a = 3 * (1 - calm); return 171 - 10 * up + 40 * calm + a * (sine((x + camOf(t)) * 0.047 + t * 2) + 0.5 * sine((x + camOf(t)) * 0.11 - t * 3)); };
export function drawSurf(p: Hand, t: number) {
  if (t > 285.1) return; const T = held(t, 15), cam = camOf(t), deep = abgr('#1c3c88'), pale = abgr('#8cc8f4'), d = p.dots;
  for (let x = 0; x < W; x++) { const s = surfOf(x, t); for (let y = Math.max(0, Math.floor(s)); y < H; y++) { const i = y * W + x, q = y - s; if (q < 1.4) { d[i] = WHITE; continue; } const f = foamAt(x + cam, y * 2.4, t, 0, 0.84 + q * 0.012); d[i] = f && q < 14 ? f : sine((x + cam) * 0.06 + q * 0.5 + T * 3) > 0.93 ? pale : blend(d[i]!, deep, Math.min(24, 13 + (q >> 1))); } }
}
/** A splash at (x, y) that began `s` seconds ago. */
export function splash(p: Hand, x: number, y: number, s: number, n: number, high = 1, c = '#e8f6ff') { if (s < 0 || s > 0.5) return; for (let i = 0; i < n; i++) { const a = (hash(i, n, 74) - 0.5) * 2, b = y - (110 * s * (0.5 + 0.5 * hash(i, 75)) - 230 * s * s) * high; if (b > y + 1) continue; const at: P2 = [x + a * 74 * s, b]; p.rect(at[0], at[1], i % 3 || s > 0.25 ? 1 : 2, i % 3 || s > 0.25 ? 1 : 2, i % 4 ? c : '#94d0f8'); } }
export function warmWave() { if (!things.length) buildThings(); }
