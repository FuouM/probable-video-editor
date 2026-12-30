// What is on the beach of the bridge of "Sleep" (_sleep-bridge-beach.ts): Rin, the inner self, the laughter, and the wave that is a wind (the director).
// The wind comes out of the televisions and goes to the left. All of it takes the same `blow`: the lines, the sand, the papers and both of them.
// Everything here is drawn round (ox, oy), the place of the point (0, 0) of the beach: on the page of the beach first, and from AGAIN on, on the
// page of the video, where the two stay as large as they are.
import { abgr } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import type { Arm, Leg, PixelPose, Reach } from './_pixel-rin';
import { fades, lighted } from '@pve/engine/dotlight';
import { W, depthSpace, hash, held, jolt, lit, mix, ramp, rin, slam, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { middleOf, onTelly } from './_sleep-bridge-beach';
import { AGAIN, AIR, ALLEGRO, CRASH, CUT, HEAVY, LAUGHS, OFF, SHORE, blow, passed, swell, viewAt } from './_sleep-bridge-view';
import { fork, laugh } from './_sleep-noise-things';
import { OTHER_INKS, blown, other } from './_sleep-other';
import { english } from './_sleep-type';

/** The place of a point of the beach on the page. */
type At = (x: number, y: number) => P2;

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
/** The two lines that her shoes leave in the sand when the wind pushes her. */
function tracks(p: Hand, t: number, ox: number, oy: number) {
  STEPS.forEach((at) => { const s = t - at - BACK; if (s < 0 || at === LAST) return; const a = herAt(Math.min(t, at + BACK + 0.62)), b = herAt(at + BACK), old = ramp(s, 1.2, 2.6); if (old >= 1) return; for (const e of [-1, 2]) { const x0 = Math.round(a[0]) + 5, x1 = Math.round(b[0]) + 6, y0 = Math.round((a[1] + b[1]) / 2) + e - 1; for (let x = x0; x < x1; x++) if (hash(x, y0) >= old) { p.dot(ox + x, oy + y0, '#2a2450'); if (hash(x, e) > 0.6) p.dot(ox + x, oy + y0 + 1, '#8478b4'); } } });
}
const shadow = (p: Hand, x: number, y: number, r: number) => { for (let j = -2; j < 3; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); p.rect(x - w, y + j, w * 2, 1, '#2c2656'); } };
const EARS: Reach = [8, 0, -8], /** Both hands on her ears when she is turned a little to the right. Her left arm is the far one: it is behind her head, and its hand comes out at the side (the director). */ TURNED: readonly [Reach, Reach] = [[4, -1, -7], [11, 0, -6]], WITH_IT = { ...OTHER_INKS, b: '#fdfaff', B: '#b4b4ec' }, HID = Array.from({ length: 9 }, (_, i) => Object.fromEntries(Object.entries(WITH_IT).map(([n, c]) => [n, mix(c, n === 'b' ? '#8c98d8' : '#232a68', (i / 8) * 0.72)])));
/** The inner self. Before the televisions are one she sits in the dark between them: "I just can't see". Then the light of the wave falls on her.
 *  She covers her ears, with her face to the wind, so her hair flows behind her (the director: from the front it was a weird pose, and an arm over her face is weird too). */
function herself(p: Hand, t: number, ox: number, oy: number) {
  const [x, y] = THERE, seen = ramp(t, ALLEGRO - 0.05, ALLEGRO + 0.2), looks = t > LAST - 0.1, shake = Math.round((hash(Math.floor(t * 8), 5) - 0.5) * 1.7 * swell(t) * (looks ? 0 : seen)), wind = (T: number) => -(8 + 190 * blow(T)); shadow(p, ox + x, oy + y, 15);
  other(p, looks ? { way: 0, look: -1, seat: 0, reach: [[11, 2, -3], EARS], eyes: 'open', mouth: 'small' } : { way: 1, seat: 0, reach: TURNED, eyes: 'shut', sink: t < ALLEGRO ? 0 : Math.floor(held(t, 8) * 1.5) % 2, mouth: t < ALLEGRO ? 'none' : 'small' }, ox + x + shake, oy + y, { fade: 0, inks: HID[Math.round(8 * (1 - seen))]!, hair: { t, at: () => [x, y], wind } });
}
function lead(p: Hand, t: number, ox: number, oy: number) { const [x, y] = herAt(t); tracks(p, t, ox, oy); shadow(p, ox + x, oy + y, t < STANDS ? 11 : 9); rin(p, { ...herPose(t), bare: true, ...(t >= STANDS - 0.3 && { flow: flowAt(t) }) }, ox + Math.round(x), oy + Math.round(y), lit(t < AGAIN ? '#5c8cd8' : '#7c74c8', 0.13)); }

// ---- the wind ----------------------------------------------------------------------------------------------------------------------------
/** From AGAIN on the light of the wave is rose: 0 to 1. */
const late = (t: number) => ramp(t, AGAIN, AGAIN + 0.25);
/** Where a gust comes from, and the height that it gets to. */
const COURSES = [{ from: 9, to: 58 }, { from: 7, to: 106 }, { from: 14, to: 140 }, { from: 8, to: 84 }, { from: 12, to: 124 }, { from: 4, to: 98 }, { from: 14, to: 168 }, { from: 6, to: 60 }] as const;
/** The gusts: each chord sends some, one after the other, out of the middle of a television. */
const GUSTS: { at: number; from: number; to: number; ph: number; big: boolean; /** How high it flies over the sand. */ up: number }[] = AIR.filter((c) => c.at > ALLEGRO - 0.1).flatMap((c, n) => { const len = c.notes[0]!.len, many = Math.round(3 + len * 2.2); return Array.from({ length: many }, (_, i) => ({ at: c.at + (i / many) * len * 0.92, ...COURSES[(i * 3 + n) % COURSES.length]!, ph: hash(n, i, 41) * 6.3, big: i % 3 === 0, up: 6 + 24 * hash(n, i, 46) })); });
/** The first ones come with the edge of the wind, and take the laughter. */
GUSTS.push(...([[0, 9, 34, true], [0.03, 14, 96, false], [0.05, 5, 12, true], [0.08, 4, 62, false], [0.12, 6, 30, true]] as const).map(([at, from, to, big], i) => ({ at: OFF + 0.02 + at, from, to, ph: i * 1.7, big, up: 6 + i * 5 })));
/** Which part of the wind to draw: what flies over the sand from the row `lo` to the row `hi` of the page. So it goes behind one who stands nearer to us, and before one who is farther away (the director). */
interface Depth { lo: number; hi: number }
const among = (at: At, { lo, hi }: Depth, ground: number) => { const y = at(0, ground)[1]; return y > lo && y <= hi; };
/** Where the feet of the two are on the page. */
let feet: readonly P2[] = [];
/** The same for the dots from X to X + w on the row Y of the page: over the body of one of the two the wind is always behind her. A line that came from behind her and went on before her
 *  went through her (the director). */
function flies(at: At, { lo, hi }: Depth, ground: number, X: number, Y: number, w = 1) { let y = at(0, ground)[1]; for (const [a, b] of feet) if (y > b && Y <= b && X + w > a - 26 && X < a + 16) y = b; return y > lo && y <= hi; }
/** The place on the sand under a gust that is seen at the height `y`: over the sea it has none, and it stays behind the televisions there. */
const under = (g: (typeof GUSTS)[number], y: number) => y + g.up * ramp(y, 96, 108);
/** One long clean line that ends in a curl. It gets thinner at both ends. It is low over the sand, so it
 *  goes behind the televisions (the director: it ran over them) and the forks, and round the two. */
function gust(p: Hand, t: number, g: (typeof GUSTS)[number], at: At, z: Depth) {
  const s = t - g.at; if (s < 0 || s > 1.75) return; const from = middleOf(g.from), way = g.big ? 250 : 190, long = g.big ? 150 : 100, curl = g.big ? 7 : 5, turns = 30, run = way + turns, head = run * Math.min(1, 1 - (1 - s / 1.05) ** 2 * (s < 1.05 ? 1 : 0)), tail = Math.max(0, head - long, run * ramp(s, 0.75, 1.75) ** 1.4), c = mix('#dcf8ff', '#ffe0ec', late(t)), low = mix('#6c9ce0', '#b070c0', late(t));
  const path = (d: number): P2 => { const u = Math.min(1, d / way), x = from[0] - Math.min(d, way), y = lerp(from[1], g.to, soft(u)) + Math.sin(u * 8 + g.ph) * 4 * Math.min(1, u * 3); if (d <= way) return [x, y]; const a = ((d - way) / turns) * 7.4, r = curl * (1 - a / 9.6); return [x - Math.sin(a) * r, y - curl + Math.cos(a) * r]; };
  for (const [k, off, less] of (g.big ? [[0, 0, 0], [1, 5, 0.3], [2, -5, 0.55]] : [[0, 0, 0], [1, 4, 0.45]]) as [number, number, number][]) {
    // a band: thinner lines go next to the first one, without a curl
    let last: P2 | null = null; const d0 = tail + (head - tail) * less * 0.7, d1 = k ? Math.min(way, head) - (head - tail) * less * 0.4 : head; for (let d = d0; d <= d1; d += 1) { const [x, y] = path(d), q = at(x, y + off), X = Math.round(q[0]), Y = Math.round(q[1]); if (last && last[0] === X && last[1] === Y) continue; last = [X, Y]; const ground = under(g, y + off); if (!flies(at, z, ground, X, Y)) continue; const row = (j: number, ink: string) => { if (!hidden(t, x, y + off + j, ground)) p.dot(X, Y + j, ink); }, thick = Math.min(d - tail, head - d + 4) > 22 && d < way; row(0, k ? low : c); if (thick && !k) { row(1, g.big ? c : low); if (g.big) row(2, low); } }
  }
}
/** The loose papers: the height in the picture, and the place on the sand that each one flies over. Two are far away over the sea, and the last ones are near to us. */
const PAPERS = [[58, 60], [104, 112], [156, 176], [74, 76], [134, 152], [92, 104], [168, 192]] as const;
/** Sand that flies low over the ground, foam from the edge of the sea, and loose papers. */
function loose(p: Hand, t: number, at: At, z: Depth) {
  const k = blow(t); if (k < 0.05) return; const T = t - ALLEGRO, one = 1 / (at(1, 0)[0] - at(0, 0)[0]), dots = (X: number, Y: number, w: number, c: string, x: number, y: number, ground: number) => { for (let i = 0; i < w; i++) if (!hidden(t, x + i * one, y, ground)) p.dot(X + i, Y, c); };
  for (let i = 0; i < 54; i++) { if (hash(i, 31) > k * 1.15) continue; const v = 170 + hash(i, 32) * 150, x = 395 - ((T * v + hash(i, 33) * 470) % 470), y = 96 + hash(i, 34) * 104 + Math.sin(x * 0.03 + i) * 2, ground = y + 9 * hash(i, 47), [X, Y] = at(x, y), w = 3 + Math.round(10 * k * hash(i, 35)); if (flies(at, z, ground, X, Y, w)) dots(Math.round(X), Math.round(Y), w, i % 3 ? '#a898d0' : '#e0d4f0', x, y, ground); }
  if (among(at, z, 60)) for (let i = 0; i < 26; i++) { const s = (T * (1.1 + hash(i, 36)) + hash(i, 37)) % 1; if (hash(i, Math.floor(T * (1.1 + hash(i, 36)) + hash(i, 37)), 38) > k) continue; const x = -60 + hash(i, 39) * 460 - s * 34, y = 87 - Math.sin(s * Math.PI) * (6 + 9 * hash(i, 40)), [X, Y] = at(x, y); dots(Math.round(X), Math.round(Y), i % 3 ? 1 : 2, '#e4f0ff', x, y, 60); }
  for (const [i, [high, ground]] of PAPERS.entries()) { if (!among(at, z, ground)) continue; const v = 105 + i * 13, d = T * v + i * 71 - 40; if (d < 0) continue; const x = 350 - (d % 460), y = high + Math.sin(x * 0.045 + i * 2) * 9, [X, Y] = at(x, y), n = Math.floor(T * 9 + i) % 4, inks = { o: '#3c3c80', w: '#f8f6ff', l: '#a4b0e4' } as const, x0 = Math.round(X) - 4, y0 = Math.round(Y) - 2; [['.oooooo.', 'owwwwwwo', 'owllllwo', 'owwwwwwo', '.oooooo.'], ['...ooo..', '.oowwwo.', 'owwllwo.', 'owwwoo..', '.ooo....'], ['........', 'oooooooo', 'owwwwwwo', 'oooooooo', '........'], ['.ooo....', '.owwoo..', '.owllwwo', '..owwwwo', '...oooo.']][n]!.forEach((row, b) => { for (let a = 0; a < row.length; a++) if (row[a] !== '.') dots(x0 + a, y0 + b, 1, inks[row[a] as keyof typeof inks], x + (a - 4) * one, y + (b - 2) * one, ground); }); }
}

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
/** All of it at `t`. `at` gives a place of the beach on the page: for what comes from the televisions, when they get farther than the two. */
export function wind(k: Kit, p: Hand, t: number, ox: number, oy: number, at: At) {
  if (t < CRASH) return; const on = t > ALLEGRO;
  const air = (lo: number, hi: number) => { const z = { lo, hi }; if (on) loose(p, t, at, z); if (t > OFF) for (const g of GUSTS) gust(p, t, g, at, z); };
  // from the back to the front: the wind goes between the two of them, and round each one
  const hers = oy + THERE[1], mine = oy + herAt(t)[1], here = t > SHORE - 0.5; feet = here ? [[ox + THERE[0], hers], [ox + herAt(t)[0], mine]] : [];
  space.add({ name: 'other', z: hers, direct: true, draw: () => { if (here) herself(p, t, ox, oy); } }).add({ name: 'rin', z: mine, rank: 1, direct: true, draw: () => { if (here) lead(p, t, ox, oy); } });
  space.add({ name: 'laughter', on: mine < hers ? 'rin' : 'other', under: true, direct: true, draw: () => laughter(k, p, t, ox, oy) }).between((_p, lo, hi) => air(lo, hi)).draw(p);
  if (t > LAST) ember(p, t);
}
/** Two tuning forks stand in the sand: the foot, how high and how wide, and when each comes up. They do not touch a television. */
const FORKS = [[41, 122, 84, 12, 212], [270, 126, 90, 13, 213.45455]] as const, /** How high the sand is round a fork. What is as low as that goes before it in one piece (the director: the heap cut the wind). */ HEAP = 4;
/** True where something that stands nearer to us than `ground` is at a place of the beach: a television or a fork. */
function hidden(t: number, x: number, y: number, ground: number): boolean {
  for (const [X, foot, h, w, at] of FORKS) { if (foot <= ground + HEAP || y >= foot || t < at) continue; const low = foot + 8 + (1 - slam(t, at + 0.05, 0.3)) * h, top = low - h, arch = low - Math.round(h * 0.36), d = Math.abs(x - X), R = w / 2 + 1.5, j = y - (arch - R + 2);
    // its two arms, the round part under them, and the handle, as `fork` draws them
    if (y >= top && ((j < 1 ? Math.abs(d - w / 2) < 3 : j <= R + 1.5 && d <= Math.sqrt(Math.max(0, (R + 1.5) ** 2 - j * j)) && d >= Math.sqrt(Math.max(0, (R - 3) ** 2 - j * j))) || (y >= arch && d < 3.5))) return true; }
  return onTelly(t, x, y, ground);
}
/** Each chord strikes the forks. They belong to the beach. */
export function forks(p: Hand, t: number, ox: number, oy: number) {
  if (t < ALLEGRO) return; const c = AIR.findLast((x) => x.at <= t)!; for (const [x, y, h, w, at] of FORKS) { const up = slam(t, at + 0.05, 0.3); if (up <= 0) continue; p.within(0, 0, 400, oy + y, () => fork(p, ox + x, oy + y + 8 + (1 - up) * h, h, w, Math.exp((c.at - t) * 1.1), t, 0.12)); for (let i = -13; i < 11; i++) { const high = Math.round(4.2 * Math.max(0, 1 - Math.abs(i < 0 ? i / 14 : i / 11) ** 1.7) + 0.4 * Math.sin(i * 0.9)), top = oy + y + 1 - high; for (let j = 0; j < high + 2; j++) p.rect(ox + x + i, top + j, 1, 1, j === 0 && high > 1 ? '#a094cc' : j < 2 ? '#7468a4' : j < 4 ? '#5c5088' : '#524780'); } }
}
