// "Sleep", 4:33.45 to 4:34.9: the window of her room breaks, and the cry breaks with it (the director). Each of the four panes is hit by one drum. The glass breaks as glass does: lines go out
// from the hit, and rings join them. So each pane is a set of real pieces, and the cracks are the edges of the pieces. Water shoots through the holes in bows. On the crash the same
// pieces fly out of the frame. The cry grows on each drum, and on the crash it goes to pieces too.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp } from '@pve/engine/util';
import { H, W, clamp01, hash, held, jolt, ramp, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { CRASH, FLEES } from './_sleep-run-way';

/** The cymbal of the cry and the three snares after it. */
export const HITS = [FLEES, 273.63636, 273.81818, 274] as const;
/** How fast all that flies falls, in dots a second for each second. */
const G = 560;

// ---- the glass --------------------------------------------------------------------------------------------------------------------
interface Pane { x0: number; x1: number; y0: number; y1: number; /** Where the drum hits it. */ at: P2 }
/** In dots of the room, in the order of the hits. */
const PANES: readonly Pane[] = [{ x0: 163, x1: 202, y0: 51, y1: 105, at: [180, 79] }, { x0: 118, x1: 158, y0: 20, y1: 48, at: [141, 37] }, { x0: 163, x1: 202, y0: 20, y1: 48, at: [187, 31] }, { x0: 118, x1: 158, y0: 51, y1: 105, at: [135, 73] }];
/** The rings round a hit, and into how many pieces each ring goes. */
const RINGS = [4, 11, 21, 34, 99] as const, PARTS = [1, 7, 11, 12, 15] as const;
interface Piece { cx: number; cy: number; r: number; pane: number; ring: number; edge: boolean }
/** The piece that each dot of the room belongs to (0 is no glass), and all pieces, from 1 on. */
const { MAP, PIECES } = (() => {
  const MAP = new Int16Array(W * H), sums = new Map<number, { n: number; x: number; y: number; dots: P2[]; edge: boolean }>(), ids = new Map<number, number>(), PIECES: (Piece | null)[] = [null];
  PANES.forEach((q, i) => { for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) {
    const dx = x + 0.5 - q.at[0], dy = y + 0.5 - q.at[1], a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) * (1 + 0.13 * Math.sin(a * 3 + i * 2) + 0.07 * Math.sin(a * 7 + i)), ring = RINGS.findIndex((r) => d < r), n = PARTS[ring]!;
    let k = 0; if (n > 1) { const u = (a / (Math.PI * 2) + 1) * n; k = Math.floor(u); if (u - k < 0.42 * hash(k % n, i, ring > 1 ? 1 : 0) + 0.05 * hash(k % n, ring, i)) k--; k = (k + n) % n; }
    const key = i * 1000 + ring * 40 + k; let id = ids.get(key); if (!id) { id = PIECES.length; ids.set(key, id); PIECES.push({ cx: 0, cy: 0, r: 0, pane: i, ring, edge: false }); sums.set(id, { n: 0, x: 0, y: 0, dots: [], edge: false }); }
    MAP[y * W + x] = id; const s = sums.get(id)!; s.n++; s.x += x; s.y += y; s.dots.push([x, y]); if (x === q.x0 || x === q.x1 || y === q.y0 || y === q.y1) s.edge = true;
  } });
  for (const [id, s] of sums) { const p = PIECES[id]!; p.cx = s.x / s.n; p.cy = s.y / s.n; p.edge = s.edge; p.r = Math.max(...s.dots.map(([x, y]) => Math.hypot(x - p.cx, y - p.cy))); } return { MAP, PIECES: PIECES as Piece[] };
})();
const LINE = abgr('#f2fcff'), SHADE = abgr('#10246c'), WHITE = abgr('#ffffff'), SPRAY = abgr('#a8e0ff'), BODY = abgr('#4c9ce4');
/** How far the cracks of pane `i` go from its hit: they jump out on the hit, and a bit more on each hit after it. */
const reach = (i: number, t: number) => HITS.reduce((n, at, k) => n + (k < i ? 0 : (k === i ? 26 : 17) * ramp(t, at, at + 0.07) ** 0.5), 0) + (t > HITS[3] ? 40 * ramp(t, HITS[3], CRASH) ** 2 : 0);
/** True when the hole is open: the middle of each hit falls out at once, and more pieces round it on the hits after it. */
const fallen = (id: number, t: number) => { const q = PIECES[id]!, since = HITS.filter((at, k) => k >= q.pane && t >= at + 0.03).length; return since > 0 && (q.ring === 0 || (q.ring === 1 && hash(id, 71) < 0.2 * (since - 1))); };
/** The cracks in the glass, and the water that shoots through the holes. In the room. */
export function cracks(p: Hand, t: number) {
  PANES.forEach((q, i) => {
    const s = t - HITS[i]!; if (s < 0) return; const far = reach(i, t), hits = HITS.filter((at) => t >= at).length;
    p.each(q.x0, q.y0, q.x1 - q.x0 + 1, q.y1 - q.y0 + 1, (v, x, y) => {
      const at = y * W + x, id = MAP[at]!, d = Math.hypot(x - q.at[0], y - q.at[1]); if (d > far) return v; if (fallen(id, t)) return Math.sin(d * 1.9 - t * 60 + Math.atan2(y - q.at[1], x - q.at[0]) * 5) > 0.2 ? WHITE : SPRAY;
      const other = [MAP[at + 1]!, MAP[at + W]!].find((n) => n && n !== id); if (other) { const ringed = PIECES[other]!.ring !== PIECES[id]!.ring; if (!ringed || hash(Math.min(id, other), Math.max(id, other)) < 0.3 + 0.2 * (hits - i)) return LINE; }
      // each piece leans a little, so it has a light of its own, and there is a dark line next to a crack
      if (MAP[at - 1]! && MAP[at - 1] !== id) return blend(v, SHADE, 14); const lean = hash(id, 72); return lean > 0.62 ? blend(v, SPRAY, Math.round((lean - 0.6) * 22)) : lean < 0.25 ? blend(v, SHADE, 9) : v;
    });
    // the white star of the hit
    if (s < 0.1) for (let k = 0; k < 9; k++) { const a = k * 0.698 + i, n = (7 + 9 * hash(k, i, 73)) * (1 - s / 0.1); p.line(q.at[0], q.at[1], q.at[0] + Math.cos(a) * n, q.at[1] + Math.sin(a) * n, '#ffffff', k % 3 ? 1 : 2); }
  });
  PANES.forEach((_q, i) => jet(p, t, i));
}
/** Where the water of each hole goes: its speed, and the row of the water in the room where it comes down. */
const JETS = [{ v: [46, -34], down: 150 }, { v: [-58, -20], down: 141 }, { v: [84, -26], down: 158 }, { v: [-34, -48], down: 162 }] as const;
function jet(p: Hand, t: number, i: number) {
  const { v: [vx, vy], down } = JETS[i]!, [x0, y0] = PANES[i]!.at, age = t - HITS[i]! - 0.02; if (age < 0) return; const end = (-vy + Math.sqrt(vy * vy + 2 * G * (down - y0))) / G, far = Math.min(end, age), strong = 1 + 0.25 * HITS.filter((at) => t >= at).length;
  // the water leaves the hole at another strength from moment to moment, and what has left it goes on as it was
  const place = (s: number): P2 => { const born = t - s, k = strong * (1 + 0.05 * Math.sin(born * 17 + i) + 0.02 * Math.sin(born * 43)); return [x0 + vx * k * s, y0 + vy * k * s + (G * s * s) / 2]; };
  for (const [wide, c, holes] of [[2, '#4c9ce4', 0], [0, '#a8e0ff', 0.08], [-1.5, '#ffffff', 0.3]] as const) for (let s = 0; s < far; s += 0.003) { const u = s / end, [x, y] = place(s), born = Math.floor((t - s) * 70); if (hash(born, i, 74) < holes + 0.5 * Math.max(0, u - 0.55)) continue; const n = Math.max(1, Math.round((3.2 + 3.4 * u + wide) * strong * 0.75)); p.rect(x - n / 2, y - n / 4, n, Math.max(1, n / 2), c); }
  // drops that leave the bow, and the splash where it comes down
  for (let k = 0; k < 16; k++) { const life = 0.3 + 0.25 * hash(k, i, 75), n = Math.floor(age / life + hash(k, i, 76)), s = (age / life + hash(k, i, 76) - n) * life, a = x0 + (vx * 1.3 + (hash(k, n, 77) - 0.5) * 110) * s, b = y0 + (vy + (hash(k, n, 78) - 0.5) * 120) * s + (G * s * s) / 2; if (n > 0 && b < down) p.rect(a, b, k % 4 ? 1 : 2, 2, k % 3 ? '#a8e0ff' : '#ffffff'); }
  if (age < end) return; const [X] = place(end); for (let k = 0; k < 22; k++) { const life = 0.2 + 0.16 * hash(k, i, 79), n = Math.floor(age / life + hash(k, i, 80)), s = (age / life + hash(k, i, 80) - n) * life, a = X + (hash(k, n, 81) - 0.5) * 150 * s, b = down - (40 + 90 * hash(k, n, 82)) * s + (G * s * s) / 2; if (b < down + 2) p.rect(a, b, k % 3 ? 1 : 2, k % 3 ? 2 : 1, '#ffffff'); }
  const T = Math.floor(t * 16); for (let k = 0; k < 9; k++) p.rect(X - 9 + hash(k, T, 83) * 16, down - 1 + hash(k, T, 84) * 3, 3 + hash(k, T, 85) * 4, 1, k % 2 ? '#ffffff' : '#a8e0ff');
}
const DARK = abgr('#2c70c4');
/** Soft noise, 0 to 1, in lumps of the size 1. */
function lumps(x: number, y: number, seed: number): number { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j); return lerp(lerp(hash(i, j, seed), hash(i + 1, j, seed), u), lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u), v); }
/** From the crash on there is no glass: water comes through the frame at us. A few pieces stay in it. (ox, oy) is where the room is on the page. */
export function gush(p: Hand, t: number, ox: number, oy: number) {
  const s = Math.max(0, t - CRASH), T = held(t, 24); p.each(ox + 117, oy + 19, 87, 88, (v, X, Y) => {
    const x = X - ox, y = Y - oy, id = MAP[y * W + x]!, dx = x - 160, dy = (y - 62) * 1.05, d = Math.hypot(dx, dy); if (id) { const q = PIECES[id]!; if (q.edge && q.ring > 1 && hash(id, 86) < 0.24) return MAP[y * W + x + 1] !== id || MAP[y * W + x - W] !== id ? LINE : blend(v, SPRAY, 7); }
    // the cross of the frame breaks too: only its ends stay
    if (!id && (d > 34 + 9 * hash(x >> 2, y >> 2, 87) || s < 0.02)) return v;
    // it boils: lumps of foam that come at us, so they go out from the middle and get larger
    const q = Math.log(d + 6) * 3.2 - T * 9, u = (dx / (d + 6)) * 3.4, w = (dy / (d + 6)) * 3.4, k = 0.62 * lumps(u + 9, w + q, 1) + 0.38 * lumps(u * 2.6 + 4, w * 2.6 + q * 2.1, 2) + 0.1 * (hash(x, y, Math.floor(T * 24)) - 0.5); return k > 0.56 ? WHITE : k > 0.47 ? LINE : k > 0.38 ? SPRAY : k > 0.28 ? BODY : DARK;
  });
}
/** The pieces fly out of the frame, each one turns, gets nearer to us, and falls out of the picture (the director: they were gone all at once in the air). Draw it over the wave. */
export function pieces(p: Hand, t: number, ox: number, oy: number) {
  for (let id = 1; id < PIECES.length; id++) {
    const q = PIECES[id]!, s = t - CRASH - 0.0006 * Math.hypot(q.cx - 160, q.cy - 62); if (s < 0 || (q.edge && q.ring > 1 && hash(id, 86) < 0.24)) continue;
    const h = (n: number) => hash(id, n, 88), k = 1 + (0.6 + 1.5 * h(1)) * Math.min(s, 0.95), r = Math.ceil(q.r * k) + 1, x = ox + q.cx + ((q.cx - 160) * 3.4 + 190 * h(2) - 10) * s, y = oy + q.cy + ((q.cy - 70) * 2.6 - 110 * h(3)) * s + (G * s * s) / 2; if (y - r > H || y + r < 0 || x + r < 0 || x - r > W) continue;
    const a = (h(4) - 0.5) * 15 * s, c = Math.cos(a), n = Math.sin(a), turn = Math.cos((h(5) * 9 + 3) * s), thin = Math.max(0.3, Math.abs(turn)), X = Math.round(x), Y = Math.round(y), shine = Math.abs(turn) > 0.9 && s > 0.05 ? 15 : 7;
    const on = (i: number, j: number) => MAP[Math.round(q.cy + (-i * n + j * c) / k) * W + Math.round(q.cx + (i * c + j * n) / (k * thin))] === id;
    p.each(X - r, Y - r, r * 2 + 1, r * 2 + 1, (v, i, j) => { i -= X; j -= Y; if (!on(i, j)) return v; return on(i - 1, j) && on(i, j - 1) ? (on(i + 1, j) && on(i, j + 1) ? blend(v, SPRAY, shine) : blend(v, BODY, 20)) : LINE; });
  }
}

// ---- the cry ------------------------------------------------------------------------------------------------------------------------
/** The place of each kana in the room, and the size of its dots from hit to hit. "Kya" is short, and "a" gets louder until the glass breaks. */
const CRY = [{ x: 139, y: 27, sizes: [3, 3, 3, 3] }, { x: 184, y: 27, sizes: [3, 3, 3, 3] }, { x: 256, y: 55, sizes: [4, 4, 5, 6] }] as const;
const sizeAt = (i: number, t: number) => CRY[i]!.sizes[Math.max(0, HITS.findLastIndex((at) => t >= at))]!;
/** How the voice shakes it: two dots to and fro, more and more. */
const shakes = (i: number, t: number): P2 => { const n = Math.floor(t * 30), k = i < 2 ? 1 : 1 + 1.6 * ramp(t, 273.6, CRASH); return [Math.round((hash(n, i, 91) - 0.5) * 2 * k), Math.round((hash(n, i, 92) - 0.5) * 2 * k)]; };
export function cry(k: Kit, p: Hand, t: number) {
  const all = k.kana(48), loud = all[2]!; if (t < all[0]!.at - 0.017) return;
  // the air round "a" tears: long points in all directions, new ones all the time, and longer on each drum
  if (t >= loud.at - 0.017) { const { x, y } = CRY[2]!, n = sizeAt(2, t), T = Math.floor(t * 15), kick = Math.max(0, ...HITS.map((at) => (t >= at ? Math.exp((at - t) * 11) : 0))), points = (grow: number): P2[] => Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, out = i % 2 ? 7.4 * n + grow : 9.6 * n + grow + (5 + 24 * hash(i, T, 93)) * (0.5 + 0.8 * kick); return [x + Math.cos(a) * out * 1.12, y + Math.sin(a) * out * 0.92]; }); p.poly(points(3), '#7cd8f4'); p.poly(points(0), '#12236c'); }
  all.forEach((c, i) => {
    const s = t - c.at, q = CRY[i]!; if (!q || s < -0.017) return; const n = sizeAt(i, t), [a, b] = shakes(i, t), last = HITS.findLast((at) => t >= at && at >= c.at - 0.02) ?? c.at, hit = jolt(t, Math.max(last, c.at) - 0.01, i === 2 ? 5 : 3);
    // a second one in the colour of the water shakes against it
    k.put(p, c.ch, q.x - a * 2, q.y - b * 2 + hit, i === 2 ? '#f0a0c0' : '#7cd8f4', n, '#12236c'); k.put(p, c.ch, q.x + a, q.y + b + hit, '#ffffff', n, '#12236c');
  });
}
/** On the crash each dot of the cry is a piece of its own. It flies away from the middle of the cry, and falls. */
export function cryFlies(k: Kit, p: Hand, t: number, ox: number, oy: number) {
  k.kana(48).forEach((c, i) => {
    const q = CRY[i]; if (!q) return; const n = q.sizes[3]!, g = k.glyph(c.ch); g.at.forEach(([a, b], m) => {
      const h = (u: number) => hash(m, i, u), s = Math.max(0, t - CRASH - 0.05 * h(94)); const dx = (a - g.w / 2) * n, dy = (b - g.h / 2) * n, x = ox + q.x + dx + (dx * 5 + (h(95) - 0.35) * 220) * s, y = oy + q.y + dy + (dy * 5 - 170 * h(96)) * s + (G * s * s) / 2, r = Math.max(1, Math.round(n * (1 - s * (1.1 + 1.6 * h(98))))); if (y > H) return;
      p.rect(x, y, r, r, m % 4 === 0 && s > 0 ? (i === 2 ? '#f8c0d4' : '#a8e0ff') : '#ffffff');
    });
  });
}
/** How the cry shakes the room, in dots: a jolt on each hit, and a tremble that gets stronger until the crash. */
export const trembles = (t: number): number => (t < HITS[0] ? 0 : HITS.reduce((n, at) => n + jolt(t, at, 4), 0) + Math.round((hash(Math.floor(t * 30), 97) - 0.5) * lerp(1, 3.4, soft(clamp01((t - HITS[0]) / (CRASH - HITS[0]))))));
