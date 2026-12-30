// What is on the beach of the bridge of "Sleep" (_sleep-bridge-beach.ts): Rin, the inner self, the laughter, and the wave that is a wind (the director).
// The wind comes out of the televisions and goes to the left. All of it takes the same `blow`: the lines, the sand, the papers and both of them.
// Everything here is drawn round (ox, oy), the place of the point (0, 0) of the beach: on the page of the beach first, and from AGAIN on, on the
// page of the video, where the two stay as large as they are.
import { abgr } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import type { Arm, Leg, PixelPose, Reach } from './_pixel-rin';
import { fades, lighted } from '@pve/engine/dotlight';
import { H, W, depthSpace, hash, held, jolt, lit, mix, ramp, rin, slam, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { middleOf, onTelly } from './_sleep-bridge-beach';
import { AGAIN, AIR, ALLEGRO, CRASH, CUT, HEAVY, LAUGHS, OFF, SHORE, blow, lowAt, passed, seenAt, swell, viewAt } from './_sleep-bridge-view';
import { fork, laugh } from './_sleep-noise-things';
import { OTHER_INKS, blown, other } from './_sleep-other';
import { english } from './_sleep-type';

// ---- the two of them --------------------------------------------------------------------------------------------------------------
/** Where Rin sits on the sand, where she gets to, and where the inner self sits. */
const START: P2 = [52, 139], END: P2 = [146, 121], THERE: P2 = [177, 121];
/** She stands up on a heavy snare. From the next one on she goes one step on each, and the wind takes back more than half of it. */
const STANDS = 211.63636, STEPS = HEAVY.filter((at) => at > 213 && at < CUT), LAST = STEPS.at(-1)!, BACK = 0.36;
/** How far she is, in steps: a step is 1, and the wind takes 0.6 of it. The last one she keeps. */
function goneAt(t: number): { u: number; n: number; go: number; slide: number } {
  const n = passed(STEPS.map((at) => at - 0.3), t), at = STEPS[n - 1] ?? 0, go = n ? slam(t, at, 0.3) : 0, slide = n && at < LAST ? soft(ramp(t, at + BACK, at + BACK + 0.62)) : 0; return { u: n ? (n - 1) * 0.4 + go - 0.6 * slide : 0, n, go, slide };
}
const FULL = (STEPS.length - 1) * 0.4 + 1;
const herAt = (t: number): P2 => { const k = goneAt(t).u / FULL; return [START[0] + (END[0] - START[0]) * k, START[1] + (END[1] - START[1]) * k]; };
/** Her hair in the wind: it flows back out of her bob, as the long hair of the inner self does (the director: it only jumped between two drawings). */
const flowAt = (t: number): number[] => blown({ t, at: herAt, wind: (T) => -(8 + 150 * blow(T)) }, -1).map((a) => Math.round(Math.max(4, -a) / 2) * 2);
const SHIELD: readonly [Arm, Arm] = [[78, 66, 0], [60, 74, 0]];
function herPose(t: number): PixelPose {
  if (t < STANDS - 0.3) { const shy = t > OFF; return { way: 4, seat: 0, sink: Math.floor(t * 1.3) % 2, ...(t > 204 && t < LAUGHS && { look: -1 }), ...(shy && { nod: 1 }) }; }
  if (t < STANDS) return { way: 3, legs: [[60, 100, 'flat'], [50, 96, 'toe']], lean: 2, sink: 1 };
  const { n, go, slide } = goneAt(t); if (!n) return { way: 2, lean: 1, hair: 1, eyes: 'wide', arms: [[20, 20, 4], [-12, 10, 4]], hem: -1 };
  const f = n % 2 ? 1 : -1, pair = (a: Leg, b: Leg): readonly [Leg, Leg] => (f > 0 ? [a, b] : [b, a]);
  // the last step: she is upright, and holds out her hand
  if (n === STEPS.length) { const far = t > LAST - 0.04; return { way: 2, lean: far ? 3 : 2, legs: go < 0.5 ? pair([36, 58, 'hang'], [6, 8, 'flat']) : pair([34, 16, 'flat'], [-32, 14, 'toe']), reach: far ? [[1, 13, 1], null] : [null, null], arms: [[62, 20, 0], [-24, 12, 6]], hair: 1, hem: -1, eyes: 'open', mouth: 'small' }; }
  const step = go > 0 && go < 1, sliding = slide > 0 && slide < 1;
  return { way: 2, lean: sliding ? 2 : 4, legs: step && go < 0.55 ? pair([38, 62, 'hang'], [4, 8, 'flat']) : pair([32, 16, 'flat'], [-30, 14, 'toe']), arms: SHIELD, hair: 1, hem: -1, eyes: sliding ? 'squeeze' : 'half', sink: step ? 0 : 1 };
}
/** From AGAIN on the two are on the page of the video, because they do not get smaller, and the beach goes on behind them. This is the place on the beach of a point of theirs at `t`. */
const onBeach = (t: number, [x, y]: P2): P2 => { if (t < AGAIN) return [x, y]; const v = viewAt(t), k = v.w / W; return [v.x + (x - 160) * k, v.y + (y + lowAt(v) - 90) * k]; };
/** The two lines that her shoes leave in the sand when the wind pushes her. */
function tracks(p: Hand, t: number, ox: number, oy: number) {
  STEPS.forEach((at) => { const s = t - at - BACK; if (s < 0 || at === LAST) return; const a = onBeach(at + BACK, herAt(Math.min(t, at + BACK + 0.62))), b = onBeach(at + BACK, herAt(at + BACK)), old = ramp(s, 1.2, 2.6); if (old >= 1) return; for (const e of [-1, 2]) { const x0 = Math.round(a[0]) + 5, x1 = Math.round(b[0]) + 6, y0 = Math.round((a[1] + b[1]) / 2) + e - 1; for (let x = x0; x < x1; x++) if (hash(x, y0) >= old) { p.dot(ox + x, oy + y0, '#2a2450'); if (hash(x, e) > 0.6) p.dot(ox + x, oy + y0 + 1, '#8478b4'); } } });
}
const shadow = (p: Hand, x: number, y: number, r: number, k: number) => { const high = 2.6 * k, n = Math.floor(high); for (let j = -n; j <= n; j++) { const w = Math.round(r * k * Math.sqrt(1 - (j / high) ** 2)); p.rect(x - w, y + j, w * 2, 1, '#2c2656'); } };
/** What the two have on the sand: their shadows, and the marks of her shoes. */
function onSand(p: Hand, t: number, ox: number, oy: number, who: 'other' | 'rin') { const [x, y] = onBeach(t, who === 'rin' ? herAt(t) : THERE); if (who === 'rin') tracks(p, t, ox, oy); shadow(p, ox + x, oy + y, who === 'other' ? 15 : t < STANDS ? 11 : 9, t < AGAIN ? 1 : viewAt(t).w / W); }
const EARS: Reach = [8, 0, -8], /** Both hands on her ears when she is turned a little to the right. Her left arm is the far one: it is behind her head, and its hand comes out at the side (the director). */ TURNED: readonly [Reach, Reach] = [[4, -1, -7], [11, 0, -6]], WITH_IT = { ...OTHER_INKS, b: '#fdfaff', B: '#b4b4ec' }, HID = Array.from({ length: 9 }, (_, i) => Object.fromEntries(Object.entries(WITH_IT).map(([n, c]) => [n, mix(c, n === 'b' ? '#8c98d8' : '#232a68', (i / 8) * 0.72)])));
/** The inner self. Before the televisions are one she sits in the dark between them: "I just can't see". Then the light of the wave falls on her.
 *  She covers her ears, with her face to the wind, so her hair flows behind her (the director: from the front it was a weird pose, and an arm over her face is weird too). */
function herself(p: Hand, t: number, ox: number, oy: number) {
  const [x, y] = THERE, seen = ramp(t, ALLEGRO - 0.05, ALLEGRO + 0.2), looks = t > LAST - 0.1, shake = Math.round((hash(Math.floor(t * 8), 5) - 0.5) * 1.7 * swell(t) * (looks ? 0 : seen)), wind = (T: number) => -(8 + 190 * blow(T));
  other(p, looks ? { way: 0, look: -1, seat: 0, reach: [[11, 2, -3], EARS], eyes: 'open', mouth: 'small' } : { way: 1, seat: 0, reach: TURNED, eyes: 'shut', sink: t < ALLEGRO ? 0 : Math.floor(held(t, 8) * 1.5) % 2, mouth: t < ALLEGRO ? 'none' : 'small' }, ox + x + shake, oy + y, { fade: 0, inks: HID[Math.round(8 * (1 - seen))]!, hair: { t, at: () => [x, y], wind } });
}
function lead(p: Hand, t: number, ox: number, oy: number) { const [x, y] = herAt(t); rin(p, { ...herPose(t), bare: true, ...(t >= STANDS - 0.3 && { flow: flowAt(t) }) }, ox + Math.round(x), oy + Math.round(y), lit(t < AGAIN ? '#5c8cd8' : '#7c74c8', 0.13)); }

// ---- the wind ----------------------------------------------------------------------------------------------------------------------------
/** From AGAIN on the light of the wave is rose: 0 to 1. */
const late = (t: number) => ramp(t, AGAIN, AGAIN + 0.25);
/** What is in the air, on one page. All that is on the beach has one depth, from its start to its end: the row of the sand where it stands, or that it flies over. A larger row is nearer to us. A dot of the
 *  air is seen where nothing nearer is (`hidden`), and no other rule says who is in front. What flies stays higher in the picture than its own row. So where a television is before it, that one goes down
 *  farther than it, and a line can not come out from under a television (the director). `has` says if a depth is in the part that is drawn now, and `dot` gets a place on the beach. */
interface Air { has: (z: number) => boolean; dot: (x: number, y: number, z: number, ink: string) => void }
const airOf = (t: number, lo: number, hi: number, put: (x: number, y: number, ink: string) => void): Air => ({ has: (z) => z > lo && z <= hi, dot: (x, y, z, ink) => { x = Math.round(x); y = Math.round(y); if (!hidden(t, x, y, z)) put(x, y, ink); } });
/** The free rows of the sand, where nothing stands. SEA: behind all televisions. FEET: before those at the sea (they stand at 82 to 95), over the sand at their feet. MIDDLE: before that, and behind the
 *  inner self (121), the forks and the small televisions. NEAR: before all of these, and behind the large televisions near to us. FRONT: just behind those. */
const LANE = { sea: 80, feet: 112, middle: 120, near: 150, front: 176 } as const;
/** What a gust can be in each lane: the televisions that it comes from, and the heights that it gets to. `many` is how often the lane is taken. A gust comes out of the glass, or from behind its television when that
 *  one stands nearer to us than the gust flies. */
const LANES = [
  { z: LANE.sea, from: [3, 4, 7, 8, 9, 10, 16, 17], lo: 6, hi: 66, many: 2 }, { z: LANE.feet, from: [3, 4, 7, 8, 9, 10, 16], lo: 58, hi: 101, many: 3 }, { z: LANE.middle, from: [8, 9, 10, 12, 16, 20], lo: 92, hi: 110, many: 2 },
  { z: LANE.near, from: [9, 12, 14, 16, 20], lo: 100, hi: 140, many: 3 }, { z: LANE.front, from: [12, 14, 20], lo: 130, hi: 166, many: 2 },
] as const, TAKEN = LANES.flatMap((l) => Array.from({ length: l.many }, () => l));
/** A gust: when it starts, its television, the height it gets to, its depth, how far it goes before its curl, how large the curl is, how fast it lives, and its waves. */
interface Gust { at: number; from: number; to: number; z: number; way: number; curl: number; rate: number; ph: number; waves: number; high: number; big: boolean }
/** How long the curl of a gust is, along its line, and how long a gust with the rate 1 lives. */
const TURNS = 30, LIVES = 1.75;
/** How far the front of a gust is on its way of `run` dots, `s` after its start. */
const headAt = (run: number, s: number) => run * Math.min(1, 1 - (1 - s / 1.05) ** 2 * (s < 1.05 ? 1 : 0));
/** The lowest place in the picture of the first line of a gust: the lines next to it and their edge are still higher than its row. */
const floorOf = (g: Gust) => g.z - (g.big ? 7 : 6), heightOf = (g: Gust) => Math.min(g.to, floorOf(g) - g.high);
/** The middle of the curl of a gust. */
const endOf = (g: Gust): P2 => [middleOf(g.from)[0] - g.way, heightOf(g) + Math.sin(g.waves + g.ph) * g.high - g.curl];
/** True when the curl of a gust is in a good place: nothing cuts it (it is before all else, or something hides all of it), and it is never over one of the two, or behind her (the director: a curl never ends on
 *  a face). They stand on the page of the video from AGAIN on, so there they are smaller on the beach. */
function clear(g: Gust): boolean {
  const R = g.curl, r = R + 3, [X, Y] = endOf(g), end = g.at + LIVES / g.rate; let cut = 0;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (hidden(end, X + Math.cos(a) * (R + 1), Y + Math.sin(a) * (R + 1), g.z)) cut++; } if (cut === 16) return true; if (cut) return false;
  for (let s = 0; s <= LIVES; s += 1 / 30) { if (headAt(g.way + TURNS, s) < g.way) continue; const t = g.at + s / g.rate, k = t < AGAIN ? 1 : viewAt(t).w / W; for (const who of [herAt(t), THERE]) { const [x, y] = onBeach(t, who); if (X + r > x - 20 * k && X - r < x + 18 * k && Y + r > y - 40 * k && Y - r < y + 2 * k) return false; } }
  return true;
}
/** The gust with the way nearest to its own one that ends in a good place. Far to the left there is nothing, so there is always one. */
function freed(g: Gust): Gust { const own = g.way; let d = 0; while (own + d < 50 || !clear({ ...g, way: own + d })) d = d > 0 ? -d : 2 - d; return { ...g, way: own + d }; }
/** How much two gusts look like each other: 0 is the same place. */
function apart(a: Gust, b: Gust): number { const [ax, ay] = endOf(a), [bx, by] = endOf(b); return Math.abs(ay - by) / 22 + Math.abs(ax - bx) / 70 + (a.from === b.from ? 0 : 0.8) + (a.z === b.z ? 0 : 0.5); }
let all: Gust[] | null = null;
/** The gusts. Each chord sends some, one after the other. Each one finds its own way: of TRIES ways by chance it takes the one that is least like the RECENT gusts before it (the director: the storm repeated its
 *  places). The first ones come with the edge of the wind, and take the laughter. They need the televisions, so they are made at load (`warmWind`). */
function gusts(): Gust[] {
  if (all) return all; const TRIES = 14, RECENT = 7, made: Gust[] = ([[0, 9, 34, true, LANE.sea], [0.03, 14, 138, false, LANE.front], [0.05, 3, 12, true, LANE.sea], [0.08, 4, 62, false, LANE.sea], [0.12, 6, 30, true, LANE.sea]] as const).map(([at, from, to, big, z], i) => freed({ at: OFF + 0.02 + at, from, to, z, way: big ? 250 : 190, curl: big ? 7 : 5, rate: 1, ph: i * 1.7, waves: 8, high: 4, big }));
  AIR.filter((c) => c.at > ALLEGRO - 0.1).forEach((c, n) => {
    const len = c.notes[0]!.len, many = Math.round(4 + len * 3); for (let i = 0; i < many; i++) {
      const at = c.at + (Math.max(0, i + 0.8 * (hash(n, i, 40) - 0.5)) / many) * len * 0.92, last = made.slice(-RECENT); let best: Gust | null = null, far = -1;
      for (let j = 0; j < TRIES; j++) {
        const by = (q: number) => hash(n * 64 + i, j, q), lane = TAKEN[Math.floor(by(41) * TAKEN.length)]!, big = by(42) < 0.36, g: Gust = { at, from: lane.from[Math.floor(by(43) * lane.from.length)]!, to: lerp(lane.lo, lane.hi, by(44)), z: lane.z, way: 120 + 190 * by(45), curl: Math.round(big ? 6 + 3 * by(46) : 4 + 2 * by(46)), rate: 0.85 + 0.4 * by(47), ph: by(48) * 6.3, waves: 4.5 + 6 * by(49), high: 2 + 4 * by(50), big };
        const u = last.reduce((m, q, e) => Math.min(m, apart(g, q) + 0.25 * (last.length - 1 - e)), Infinity); if (u > far && clear(g)) { far = u; best = g; } else if (!best && j === TRIES - 1) best = freed(g);
      }
      made.push(best!);
    }
  });
  return (all = made.sort((a, b) => a.z - b.z));
}
export const warmWind = () => { gusts(); };
/** One long clean line that ends in a curl. It gets thinner at both ends. */
function gust(air: Air, t: number, g: Gust) {
  const s = (t - g.at) * g.rate; if (s < 0 || s > LIVES || !air.has(g.z)) return; const from = middleOf(g.from), { way, curl } = g, long = g.big ? 150 : 100, low0 = floorOf(g), to = heightOf(g), run = way + TURNS, head = headAt(run, s), tail = Math.max(0, head - long, run * ramp(s, 0.75, LIVES) ** 1.4), c = mix('#dcf8ff', '#ffe0ec', late(t)), low = mix('#6c9ce0', '#b070c0', late(t));
  const path = (d: number): P2 => { const u = Math.min(1, d / way), x = from[0] - Math.min(d, way), y = Math.min(low0, lerp(from[1], to, soft(u)) + Math.sin(u * g.waves + g.ph) * g.high * Math.min(1, u * 3)); if (d <= way) return [x, y]; const a = ((d - way) / TURNS) * 7.4, r = curl * (1 - a / 9.6); return [x - Math.sin(a) * r, y - curl + Math.cos(a) * r]; };
  for (const [k, off, less] of (g.big ? [[0, 0, 0], [1, 5, 0.3], [2, -5, 0.55]] : [[0, 0, 0], [1, 4, 0.45]]) as [number, number, number][]) {
    // a band: thinner lines go next to the first one, without a curl
    const d0 = tail + (head - tail) * less * 0.7, d1 = k ? Math.min(way, head) - (head - tail) * less * 0.4 : head; let X = NaN, Y = NaN;
    for (let d = d0; d <= d1; d += 1) { const [x, y] = path(d), a = Math.round(x), b = Math.round(y + off); if (a === X && b === Y) continue; X = a; Y = b; air.dot(X, Y, g.z, k ? low : c); if (!k && d < way && Math.min(d - tail, head - d + 4) > 22) { air.dot(X, Y + 1, g.z, g.big ? c : low); if (g.big) air.dot(X, Y + 2, g.z, low); } }
  }
}
/** The loose papers: the height in the picture, and the depth. Two are far away over the sea, and the last ones are near to us. */
const PAPERS = [[58, 76], [104, 118], [156, 176], [74, 88], [134, 152], [92, 106], [168, 192]] as const;
const LEAF = [['.oooooo.', 'owwwwwwo', 'owllllwo', 'owwwwwwo', '.oooooo.'], ['...ooo..', '.oowwwo.', 'owwllwo.', 'owwwoo..', '.ooo....'], ['........', 'oooooooo', 'owwwwwwo', 'oooooooo', '........'], ['.ooo....', '.owwoo..', '.owllwwo', '..owwwwo', '...oooo.']] as const, LEAF_INKS = { o: '#3c3c80', w: '#f8f6ff', l: '#a4b0e4' } as const;
/** Sand that flies low over the ground, foam from the edge of the sea, and loose papers. Each time that one comes in again on the right, it has another place. */
function loose(air: Air, t: number) {
  const k = blow(t), T = t - ALLEGRO; if (k < 0.05) return;
  for (let i = 0; i < 54; i++) { if (hash(i, 31) > k * 1.15) continue; const v = 170 + hash(i, 32) * 150, d = T * v + hash(i, 33) * 530, lap = Math.floor(d / 530), x = 430 - (d % 530), y = 96 + hash(i, 34, lap) * 104 + Math.sin(x * 0.03 + i) * 2, z = y + 1 + 9 * hash(i, 47, lap), w = 3 + Math.round(10 * k * hash(i, 35)); if (air.has(z)) for (let j = 0; j < w; j++) air.dot(x + j, y, z, i % 3 ? '#a898d0' : '#e0d4f0'); }
  if (air.has(88)) for (let i = 0; i < 26; i++) { const T1 = T * (1.1 + hash(i, 36)) + hash(i, 37), s = T1 % 1; if (hash(i, Math.floor(T1), 38) > k) continue; const x = -60 + hash(i, 39, Math.floor(T1)) * 480 - s * 34, y = 87 - Math.sin(s * Math.PI) * (6 + 9 * hash(i, 40)); for (let j = 0; j < (i % 3 ? 1 : 2); j++) air.dot(x + j, y, 88, '#e4f0ff'); }
  for (let i = 0; i < PAPERS.length; i++) { const v = 105 + i * 13, d = T * v + i * 71 + 40; if (d < 0) continue; const lap = Math.floor(d / 540), [high, z] = PAPERS[(i + Math.floor(hash(i, lap, 51) * PAPERS.length)) % PAPERS.length]!; if (!air.has(z)) continue; const x = 430 - (d % 540), y = high - 8 * hash(i, lap, 52) + Math.sin(x * 0.045 + i * 2 + lap * 1.9) * 9; LEAF[Math.floor(T * 9 + i) % 4]!.forEach((row, b) => { for (let a = 0; a < row.length; a++) if (row[a] !== '.') air.dot(x + a - 4, y + b - 2, z, LEAF_INKS[row[a] as keyof typeof LEAF_INKS]); }); }
}
/** All that flies at `t`, in one part of the depth. */
function blowing(air: Air, t: number) { if (t > ALLEGRO) loose(air, t); if (t > OFF) for (const g of gusts()) gust(air, t, g); }

// ---- the laughter --------------------------------------------------------------------------------------------------------------------------------
/** Line 39 is in bubbles, one for each kana. They come out of the televisions. */
const ROWS = [{ from: 0, n: 5, x: 97, y: 13 }, { from: 5, n: 5, x: 211, y: 13 }, { from: 10, n: 7, x: 154, y: 32 }] as const, SEATS = [2, 2, 1, 1, 6, 6, 3, 4, 8, 8, 1, 2, 6, 6, 7, 3, 8] as const;
/** Small laughs with no words, from the ones that nobody listens to. */
const SMALL = [[24, 34, 1], [258, 40, 8], [272, 118, 12], [28, 92, 11], [204, 100, 4], [120, 100, 6], [300, 52, 9]] as const;
/** The wind that takes the laughter away (the director: it became a line). Its edge goes over the picture from the right to the left. */
const EDGE = [OFF + 0.02, OFF + 0.14] as const, CLEAR = ALLEGRO + 0.4;
/** How far the wind has moved a thing at (x, y) of the beach at `t`: it starts when the edge gets there, and gets faster. Each thing has its own way up or down. */
function taken(t: number, x: number, y: number): P2 { const s = Math.max(0, t - lerp(EDGE[1], EDGE[0], ramp(x, 13, 284))), own = hash(Math.round(x), Math.round(y), 45); return [-1900 * s * s, (own - 0.55) * 150 * s + 5 * Math.sin(own * 6 + s * 13) * Math.min(1, s * 6) - 5 * Math.sin(own * 6) * Math.min(1, s * 6)]; }
function laughter(k: Kit, p: Hand, t: number, ox: number, oy: number) {
  if (t < LAUGHS || t > CLEAR) return; const kana = k.kana(39), hit = HEAVY[passed(HEAVY, t) - 1] ?? 0;
  SMALL.forEach(([x, y, seat], i) => { const at = LAUGHS + 0.18 + i * 0.42, s = t - at; if (s < 0) return; const from = middleOf(seat), u = 1 - (1 - ramp(s, 0, 0.26)) ** 3; const [a, b] = taken(t, x, y); laugh(p, ox + lerp(from[0], x, u) + a, oy + lerp(from[1], y, u) - jolt(t, hit, 1) + b, u, i + 3, null, t); });
  for (const r of ROWS) for (let i = 0; i < r.n; i++) {
    const c = kana[r.from + i]!, s = t - c.at; if (s < -0.05) continue; const from = middleOf(SEATS[r.from + i]!), u = 1 - (1 - ramp(s, -0.05, 0.13)) ** 2, tx = r.x + (i - (r.n - 1) / 2) * 20.5, x = Math.round(lerp(from[0], tx, u)), y = Math.round(lerp(from[1], r.y, u) - (s < 0.3 ? jolt(s, 0.12, 2) : 0) - ((i + Math.floor(t * 4)) % 4 === 0 && s > 0.5 ? 1 : 0)), R = 9 * (0.4 + 0.6 * u);
    const [a, b] = taken(t, tx, r.y), X = ox + Math.round(x + a), Y = oy + Math.round(y + b); for (const [g, col] of [[1, '#1c1434'], [0, i % 2 ? '#fff8ec' : '#ffeccc']] as const) for (let j = -Math.floor(R) - g; j <= R + g; j++) { const w = Math.floor(Math.sqrt(Math.max(0, (R + 0.6 + g) ** 2 - j * j) * 1.12)); p.rect(X - w, Y + j, w * 2 + 1, 1, col); } if (u >= 1) k.put(p, c.ch, X + 0.5, Y + 0.5, s < 0.35 ? '#d8486c' : '#2c2050');
  }
  const [a, b] = taken(t, 163, 131); for (const [i, x] of [110, 216].entries()) english(p, k.lines[39]!, t, ox + Math.round(x + a), oy + Math.round(131 + b), { color: '#ffe8c8', edge: '#241c4c', align: 'middle', only: [i] });
}

// ---- the words in the wind ---------------------------------------------------------------------------------------------------------------------
// (the last line does not go: the crash cuts it)
const LINES = [{ line: 40, from: ALLEGRO, to: 215.68 }, { line: 41, from: 215.68, to: 222.36 }, { line: 42, from: 222.36, to: 227.3 }, { line: 43, from: 227.3, to: CUT + 9 }] as const;
/** The highest line of the wind carries the words. The English is over them in the empty sky, so that it does not lie on a television. It goes through all of the picture, and it waves as the wind does. */
export function words(k: Kit, p: Hand, t: number) {
  if (t < EDGE[0]) return; const { line, from, to } = LINES.findLast((l) => t >= l.from) ?? LINES[0], kana = k.kana(line), short = line % 2 === 0, hot = mix('#e4fbff', '#ffe4ee', late(t)), low = mix('#6ca4e4', '#c078c0', late(t)), go = ramp(t, to - 0.2, to) ** 2, wave = (x: number, T: number) => ramp(T, ALLEGRO, ALLEGRO + 0.2) * (2.2 * Math.sin(x * 0.045 + T * 3.1) + 1.1 * Math.sin(x * 0.081 + T * 4.4)) * (0.35 + 0.65 * swell(T));
  // it comes in with the edge of the wind, and it is far away over the sea, behind the televisions and their rods
  const v = viewAt(t), away = (x: number, y: number) => !hidden(t, v.x + ((x + 0.5 - 160) * v.w) / W, v.y + ((y + 0.5 - 90) * v.w) / W, 60);
  for (let x = Math.round(W * (1 - ramp(t, ...EDGE))); x < W; x++) { const y = 29 + Math.round(wave(x, t)); if (away(x, y)) p.dot(x, y, hot); if (away(x, y + 1)) p.dot(x, y + 1, low); }
  const drift = -3.2 * (t - from), T = held(t, 20);
  kana.forEach((c, i) => { const s = t - c.at; if (s < -0.05) return; const x0 = (short ? 78 + i * 21 + (i > 3 ? 26 : 0) : 32 + i * 19.6 + Math.max(0, c.word - 1) * 13) + drift + (1 - ramp(s, -0.05, 0.07)) ** 2 * 46 - go * (170 + i * 14); if (x0 < -12) return; k.put(p, c.ch, x0, 18 + wave(x0, T) * 0.9, s < 0.3 ? '#fff4a8' : hot, 1, '#0a0a28'); });
  if (go <= 0) for (const [i, x] of (short ? [108, 218] : [84, 190, 272]).entries()) english(p, k.lines[line]!, t, x + Math.round(drift), 0, { color: mix('#b8e0ff', '#ffc0d8', late(t)), edge: '#0a0a28', align: 'middle', only: [i] });
}
/** The light of the warm dot (0 to 1). */
export const lampAt = (t: number) => 0.55 * ramp(t, LAST, LAST + 0.1);
/** The one warm dot: it lights between their hands on her last step, and it is all that is left. */
export function ember(p: Hand, t: number) {
  if (t < CUT) { const c = abgr('#ffae5c'); p.each(143, 83, 35, 35, (v, x, y) => (v ? lighted(v, c, lampAt(t) * fades(hypot(x - 160, y - 100) / 17), x, y) : v)); for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as const) p.dot(160 + x, 100 + y, Math.floor(t * 3) % 2 ? '#c87c40' : '#a85c38'); } p.rect(159, 100, 3, 1, '#ffb45c'); p.rect(160, 99, 1, 3, '#ffb45c'); p.dot(160, 100, '#fff0c0');
}

const space = depthSpace();
/** The two alone, on the page of the video. All that flies is on the beach, and here only the dots of it that are over a body and nearer to us than she is. */
export function two(p: Hand, t: number, oy: number) {
  const v = viewAt(t), over = (x: number, y: number, ink: string) => { const [a, b] = seenAt(v, x + 0.5, y + 0.5), X = Math.floor(a), Y = Math.floor(b); if (X >= 0 && X < W && Y >= 0 && Y < H && p.dots[Y * W + X]) p.dot(X, Y, ink); };
  space.add({ name: 'other', z: onBeach(t, THERE)[1], direct: true, draw: () => herself(p, t, 0, oy) }).add({ name: 'rin', z: onBeach(t, herAt(t))[1], rank: 1, direct: true, draw: () => lead(p, t, 0, oy) });
  space.between((_p, lo, hi) => { if (lo > -Infinity) blowing(airOf(t, lo, hi, over), t); }).draw(p); if (t > LAST) ember(p, t);
}
/** All that is on the beach at `t`. From AGAIN on the two themselves are on the page of the video (`two`), and all else stays here, so that it goes with the camera (the director). */
export function wind(k: Kit, p: Hand, t: number, ox: number, oy: number) {
  if (t < CRASH) return; const air = (lo: number, hi: number) => blowing(airOf(t, lo, hi, (x, y, ink) => p.dot(ox + x, oy + y, ink)), t);
  if (t >= AGAIN) { onSand(p, t, ox, oy, 'other'); onSand(p, t, ox, oy, 'rin'); air(-Infinity, Infinity); return; }
  const hers = THERE[1], mine = herAt(t)[1], here = t > SHORE - 0.5;
  space.add({ name: 'other', z: hers, direct: true, draw: () => { if (here) { onSand(p, t, ox, oy, 'other'); herself(p, t, ox, oy); } } }).add({ name: 'rin', z: mine, rank: 1, direct: true, draw: () => { if (here) { onSand(p, t, ox, oy, 'rin'); lead(p, t, ox, oy); } } });
  space.add({ name: 'laughter', on: mine < hers ? 'rin' : 'other', under: true, direct: true, draw: () => laughter(k, p, t, ox, oy) }).between((_p, lo, hi) => air(lo, hi)).draw(p);
}
/** Two tuning forks stand in the sand: the foot, how high and how wide, and when each comes up. They do not touch a television. */
const FORKS = [[41, 122, 84, 12, 212], [270, 126, 90, 13, 213.45455]] as const;
/** True where something that stands nearer to us than the depth `z` is at a place of the beach: a television or a fork. The two are not here, because they move: the wind goes between them as they are drawn. */
function hidden(t: number, x: number, y: number, z: number): boolean {
  for (const [X, foot, h, w, at] of FORKS) { if (foot <= z || y >= foot || t < at) continue; const low = foot + 8 + (1 - slam(t, at + 0.05, 0.3)) * h, top = low - h, arch = low - Math.round(h * 0.36), d = Math.abs(x - X), R = w / 2 + 1.5, j = y - (arch - R + 2);
    // its two arms, the round part under them, and the handle, as `fork` draws them
    if (y >= top && ((j < 1 ? Math.abs(d - w / 2) < 3 : j <= R + 1.5 && d <= Math.sqrt(Math.max(0, (R + 1.5) ** 2 - j * j)) && d >= Math.sqrt(Math.max(0, (R - 3) ** 2 - j * j))) || (y >= arch && d < 3.5))) return true; }
  return onTelly(t, x, y, z);
}
/** Each chord strikes the forks. They belong to the beach. */
export function forks(p: Hand, t: number, ox: number, oy: number) {
  if (t < ALLEGRO) return; const c = AIR.findLast((x) => x.at <= t)!; for (const [x, y, h, w, at] of FORKS) { const up = slam(t, at + 0.05, 0.3); if (up <= 0) continue; p.within(0, 0, 400, oy + y, () => fork(p, ox + x, oy + y + 8 + (1 - up) * h, h, w, Math.exp((c.at - t) * 1.1), t, 0.12)); for (let i = -13; i < 11; i++) { const high = Math.round(4.2 * Math.max(0, 1 - Math.abs(i < 0 ? i / 14 : i / 11) ** 1.7) + 0.4 * Math.sin(i * 0.9)), top = oy + y + 1 - high; for (let j = 0; j < high + 2; j++) p.rect(ox + x + i, top + j, 1, 1, j === 0 && high > 1 ? '#a094cc' : j < 2 ? '#7468a4' : j < 4 ? '#5c5088' : '#524780'); } }
}
