// "Sleep", 5:14.9 to the end (the director): in her room Rin sleeps, and the inner self plays the keyboard for her. One picture, no cut.
//   5:14.9  she plays the real notes of the piano. The white ribbon goes from the bow of Rin over the quilt and the floor to her bow
//   5:14.9  line 56: each sung kana comes out of the keys as a light and flies over the bed
//   5:14.9  the paper plane comes in with us and lands on the chair at 5:17.1 (_sleep-plane.ts)
//   5:19.3  the last drum break: on each hit one more bird lands on the sill. 5:20.7 the last chord, and its light goes along the ribbon to Rin
//   5:22.5  she lifts her hands, gets up and goes to the bed. She is there when the last chord ends (5:26.5)
//   5:27.3  she tucks in the arm of Rin, pulls the quilt up over her, sits down against the bed, and falls asleep too. Then nothing moves but their breath
// The keyboard is in _sleep-home-keys.ts, and Rin and the small life of the room are in _sleep-home-room.ts.
import { chords } from './_midi';
import { anchorsOf, strideOf, type PixelPose, type Reach } from './_pixel-rin';
import { ACTS } from './_pixel-rin-acts';
import { knotAt, tiedOther } from './_sleep-bond';
import { laid } from './_sleep-shadow';
import { KEYS, LAST, PRESSES, herKeyboard, keyAt, sparks, type Press } from './_sleep-home-keys';
import { QUILT, armOut, birds, glint, sleeper, steam, warmBed, warmth } from './_sleep-home-room';
import { BEAT, clamp01, depthSpace, held, lerp, mix, ramp, slam, soft, through, type Hand, type Inks, type Kit, type P2, type Rows } from './_sleep-kit';
import { OTHER_INKS } from './_sleep-other';
import { inRoom } from './_sleep-plane';
import { ROOM, bedroom, warmRoom } from './_sleep-quiet-room';
import type { Part } from './_sleep-stage';
import { inksIn } from '@pve/engine/dotpage';

const FROM = 314.90909, AAA = 56, STABS = chords('stab', FROM, 321).map((c) => c.at);
/** The last chord, and her last action: each step is on a beat of the song, which goes on in silence. */
const END = LAST.at, LOOKS = END + BEAT * 2, LIFTS = END + BEAT * 5, STANDS = LIFTS + BEAT * 2, GOES = STANDS + BEAT, STEP = 1 / 12;
/** Her light colours, a little warmer in the sun. */
const SUNNY: Inks = { ...inksIn(OTHER_INKS, '#ffe4b8', 0.16), m: '#e08ca4', M: '#a85c84' };

// ---- where she is -----------------------------------------------------------------------------------------------------------------
/** The floor under her stool, and her place at the bed. */
const STOOL: P2 = [149, 141], WALK = ACTS.walk.cels.map((c) => c.pose as PixelPose);
/** Where she is after `n` drawings of the walk: the foot on the floor stays on its dot. */
const STEPS: readonly number[] = (() => { const x = [STOOL[0]]; while (x.at(-1)! > 62) { const n = x.length; x.push(x[n - 1]! - strideOf(n === 1 ? {} : WALK[(n - 2) % 8]!, WALK[(n - 1) % 8]!)); } return x; })();
const THERE = GOES + STEPS.length * STEP, PULLS = Math.ceil((THERE + 0.5 - END) / BEAT) * BEAT + END, TURNS = PULLS + BEAT * 2, SITS = TURNS + BEAT, DOZES = SITS + BEAT * 2, SLEEPS = DOZES + BEAT;
const SEAT: P2 = [45, 148], BY_BED = STEPS.at(-1)!;
/** Here she is past the left end of the keyboard. She comes nearer to us only then, and before she is at the bed, so that she goes round both and through none. */
const CLEAR = 113;
/** The row of the floor that she is on at `x`, on her way from the stool to the bed. */
const rowAt = (x: number) => lerp(STOOL[1], SEAT[1], clamp01((CLEAR - x) / 14));
function placeOf(t: number): P2 {
  if (t < GOES) return STOOL; const n = Math.floor((t - GOES) / STEP + 1e-6), x = STEPS[Math.min(STEPS.length - 1, n)]!;
  // the bed is nearer to us than the stool, so she comes down the floor between the two
  if (t < TURNS) return [x - Math.round((QUILT.down - quiltAt(t)) * 0.75), Math.round(rowAt(x))]; return [t < TURNS + 0.12 ? BY_BED - 9 : t < TURNS + 0.24 ? BY_BED - 14 : SEAT[0], SEAT[1]];
}

// ---- how she plays ------------------------------------------------------------------------------------------------------------------
const SITTING = { way: 7, legs: [[80, 82, 'flat'], [80, 82, 'flat']] } as const satisfies PixelPose;
/** The chords that she plays with all of her body: 2 with a stab of the song, and 1 when both hands come down together. */
const STRONG: readonly { at: number; power: 1 | 2 }[] = [...new Set(PRESSES.flatMap((h) => h.map((q) => q.at)))].sort((a, b) => a - b).flatMap((at): { at: number; power: 1 | 2 }[] => { const stab = at === END || STABS.some((s) => Math.abs(s - at) < 0.03), both = PRESSES.every((h) => h.some((q) => Math.abs(q.at - at) < 0.03)); return stab ? [{ at, power: 2 }] : both ? [{ at, power: 1 }] : []; });
/** How her body goes with the music (the director: a better playing animation): she draws back before a strong chord, falls into it, and comes up again.
 *  Between them she sways slowly from side to side with the phrase. */
function feels(t: number): { lean: number; sink: number; nod: -1 | 0 | 1; sway: number; back: number } {
  const T = held(t, 15), n = STRONG.findLastIndex((q) => q.at <= t + 1e-3), last = STRONG[n], next = STRONG[n + 1], s = last ? t - last.at : 9, d = next ? next.at - t : 9, big = last?.power === 2, sway = Math.sin(((T - FROM) / BEAT / 8) * Math.PI * 2);
  if (next?.power === 2 && d < 0.26 && s > 0.16) return { lean: -2, sink: 0, nod: -1, sway, back: 1 }; if (s < (big ? 0.2 : 0.1)) return { lean: big ? 3 : 1, sink: big ? 2 : 1, nod: 1, sway, back: 0 }; if (s < (big ? 0.34 : 0.2)) return { lean: big ? 2 : 1, sink: 1, nod: big ? 1 : 0, sway, back: 0 };
  return { lean: sway > 0.35 ? 1 : sway < -0.6 ? -1 : 0, sink: Math.abs(((T - FROM) / BEAT) % 1) < 0.3 ? 1 : 0, nod: 0, sway, back: 0 };
}
/** Where a hand is over the keys. It goes to the next keys in the time before their note, in an arc, and it is the highest before a strong chord. `up` is in dots. */
function handOver(hand: readonly Press[], t: number): { mid: number; down: number; up: number } {
  const n = hand.findLastIndex((q) => q.at <= t + 1e-3), now = hand[n], next = hand[n + 1]; if (!now) return { mid: next!.mid, down: 0, up: 2 };
  const off = now === LAST || now.at === LAST.at ? LIFTS : Math.min(now.off, next ? next.at - 0.09 : 1e9), from = next ? Math.max(off, next.at - 0.34) : 1e9, go = next ? soft(ramp(t, from, next.at - 0.03)) : 0, down = t < off ? 1 : 0;
  const strong = next && STRONG.find((q) => Math.abs(q.at - next.at) < 0.03)?.power, high = strong === 2 ? 10 : strong === 1 ? 6 : 4, u = next ? ramp(t, from, next.at) : 0, up = down ? 0 : next && u > 0 ? Math.max(u < 0.5 ? 2 : 0, high * Math.sin(Math.PI * u ** 0.8)) : 2;
  return { mid: next ? lerp(now.mid, next.mid, go) : now.mid, down, up: Math.round(up) };
}
const tops = new Map<string, number>();
/** The `reach` that puts a hand of a figure in three quarters to the left on a dot of the page. `side` is 1 for her right hand. */
function reachTo(pose: PixelPose, [x, y]: P2, side: 1 | -1, [fx, fy]: P2): Reach {
  const key = JSON.stringify(pose); let top = tops.get(key); if (top === undefined) { top = anchorsOf({ ...pose, reach: [[0, 0, 0], null] }).hands[0][1]; tops.set(key, top); }
  const f = 7, k = Math.SQRT1_2, s = (fx - x + 1 - f * k) / k, z = f * k - s * 0.9 * k; return [s * side, f, y - fy - top - z * 0.22];
}
/** When she looks over at Rin while she plays. */
const GLANCES = [315.6, 318.55] as const;
interface Her { pose: PixelPose; at: P2; hands: readonly [P2, P2] | null }
function her(k: Kit, t: number): Her {
  const at = placeOf(t), s = held(t, 12), blink = (Math.floor(t * 6) % 17) === 3;
  if (t < STANDS) {
    const plays = t < LIFTS + 0.02, body = feels(t), mouth = k.mouth(t), rests = t > END + 0.34, glad = GLANCES.some((q) => t >= q && t < q + 1), still = t > LOOKS;
    const pose: PixelPose = { ...SITTING, sink: rests ? (plays ? 1 : 0) : body.sink, lean: rests ? 0 : body.lean, nod: rests ? 0 : body.nod, head: rests ? [0, 0] : [body.sway > 0.6 ? 1 : body.sway < -0.35 ? -1 : 0, 0], look: still || glad ? -1 : 0, bow: [0, rests ? 0 : body.back ? 1 : body.sink === 2 ? -1 : 0], eyes: still ? (t < LOOKS + 0.7 || blink ? 'half' : 'happy') : glad ? (blink ? 'shut' : 'open') : t < END ? (body.back ? 'half' : body.sink === 2 ? 'happy' : 'shut') : 'half', mouth: t < FROM || t > END || mouth === 'none' ? 'smile' : mouth };
    const lift = soft(ramp(t, LIFTS, LIFTS + 0.4)), hands = ([0, 1] as const).map((h): P2 => { const { mid, up: high } = handOver(PRESSES[h], t), [x, y] = keyAt(mid), lap: P2 = [at[0] + (h ? 3 : -7), at[1] - 11], up = Math.sin(lift * Math.PI) * 4; return [Math.round(lerp(x, lap[0], lift)), Math.round(lerp(y - 1 - high, lap[1], lift) - up)]; }) as unknown as [P2, P2];
    return { pose: { ...pose, reach: [reachTo(pose, hands[0], 1, at), reachTo(pose, hands[1], -1, at)] }, at, hands: lift < 0.5 ? hands : null };
  }
  if (t < GOES) { const u = ramp(t, STANDS, STANDS + 0.3); return { at, hands: null, pose: u < 0.4 ? { way: 7, lean: 3, legs: [[60, 70, 'flat'], [60, 70, 'flat']], arms: [[20, 20, 8], [20, 20, 8]], eyes: 'open', mouth: 'smile' } : u < 1 ? { way: 7, lean: 1, legs: [[26, 40, 'flat'], [26, 40, 'flat']], arms: [[8, 10, 6], [8, 10, 6]], eyes: 'open', mouth: 'smile' } : { way: 6, eyes: 'open', mouth: 'smile' } }; }
  if (t < THERE) { const n = Math.floor((t - GOES) / STEP + 1e-6); return { at, hands: null, pose: n < 1 ? { way: 6, mouth: 'smile' } : { ...WALK[(n - 1) % 8]!, way: 6, eyes: blink ? 'shut' : 'open', mouth: 'smile' } }; }
  if (t < TURNS) { // she takes the edge of the quilt with both hands, pulls it up to the chin of Rin, and looks at her. We see her from the front side,
    // so that her hair is behind her and both arms can be seen from the shoulder to the hand (the director: an arm without a body)
    const gone = soft(ramp(t, PULLS + 0.5, PULLS + 0.68)), takes = soft(ramp(held(t, 15), THERE + 0.1, THERE + 0.4)) * (1 - gone), edge = quiltAt(t), pulls = t > PULLS + 0.05 && t < PULLS + 0.4, step = (QUILT.down - edge) / (QUILT.down - QUILT.up);
    const pose: PixelPose = { way: 7, lean: Math.round((pulls ? 3 : 2) * takes), sink: takes > 0.5 ? 1 : 0, nod: takes > 0.5 && !pulls ? 1 : 0, look: gone > 0.5 ? -1 : 0, legs: takes < 0.05 ? [[0, 0, 'flat'], [0, 0, 'flat']] : [[(18 - 8 * step) * takes, 12 * takes, 'flat'], [(-6 - 14 * step) * takes, 10 * takes, step > 0.5 ? 'toe' : 'flat']], eyes: pulls ? 'shut' : t < PULLS ? 'open' : 'happy', mouth: 'smile', blush: t > PULLS + 0.4 };
    const from = anchorsOf({ ...pose, arms: [[4, 8, 6], [4, 8, 6]] }).hands, to = (h: 0 | 1): P2 => { const y = h ? 126 : 130; return [Math.round(lerp(at[0] + from[h][0], edge + 2, takes)), Math.round(lerp(at[1] + from[h][1], y, takes))]; };
    if (takes < 0.05) return { pose: { ...pose, arms: [[4, 8, 6], [4, 8, 6]] }, at, hands: null }; return { pose: { ...pose, reach: [reachTo(pose, to(0), 1, at), reachTo(pose, to(1), -1, at)] }, at, hands: null };
  }
  if (t < SITS) return { at, hands: null, pose: { way: t < TURNS + 0.24 ? 7 : 0, eyes: 'half', mouth: 'smile' } };
  const d = t - SITS; if (d < 0.3) return { at, hands: null, pose: { way: 0, sink: d < 0.15 ? 0 : 1, legs: d < 0.15 ? [[50, 85, 'flat'], [50, 85, 'flat']] : [[75, 125, 'flat'], [75, 125, 'flat']], arms: [[-10, 10, 14], [-10, 10, 14]], eyes: 'half', mouth: 'smile', long: d < 0.15 ? [6, 8, 12, 18, 26] : [8, 14, 28, 50, 66] } };
  const breath = Math.floor(s * 0.8) & 1; return { at, hands: null, pose: { way: 7, seat: 0, sink: d < 0.5 ? 2 : t < SLEEPS ? 1 : 1 + breath, look: t < DOZES ? 0 : 1, nod: t < DOZES ? 0 : 1, head: [t < DOZES ? 0 : 1, 0], eyes: t < DOZES ? 'happy' : t < SLEEPS ? 'half' : 'shut', mouth: 'smile', blush: true, long: [10, 20, 42, 74, 88] } };
}
const quiltAt = (t: number) => lerp(QUILT.down, QUILT.up, slam(t, PULLS + 0.4, 0.4));

// ---- the ribbon ---------------------------------------------------------------------------------------------------------------------
/** Where the ribbon starts: the bow of Rin on her pillow. */
const RIN: P2 = [24, 117];
/** Over the pillow and the quilt, and down to the floor before the bed. This part lies still. */
const ON_BED: readonly P2[] = [RIN, [30, 124], [40, 127], [52, 127], [66, 126], [77, 129], [84, 138], [92, 150]];
/** On the floor before the keyboard and round it, when she plays (it has two wide waves), and when she took it with her to the bed. */
const FLOOR_A: readonly P2[] = [[104, 159], [119, 163], [133, 172], [152, 174], [168, 169], [181, 171], [191, 163], [184, 152]], FLOOR_B: readonly P2[] = [[106, 160], [121, 167], [138, 171], [155, 172], [171, 171], [184, 165], [185, 155], [171, 151]];
/** The whole way of the ribbon, from the bow of Rin to the bow of the inner self. `bed` is how many dots of it are on the bed and on the floor. */
function wayOf(t: number, k: P2): { dots: P2[]; floor: number } {
  const x = lerp(lerp(STOOL[0], BY_BED, ramp(t, GOES, THERE)), SEAT[0], ramp(t, PULLS, TURNS + 0.3)), y = rowAt(x), go = soft(ramp(STOOL[0] - x, 0, 34)), air = Math.sin(held(t, 10) * 1.3) * (t < SLEEPS ? 1 : 0.4), mid = FLOOR_A.map((a, i): P2 => { const b = FLOOR_B[i]!; return [lerp(a[0], b[0], go), lerp(a[1], b[1], go)]; });
  // from the floor it goes up to her bow. When she walks to the bed, it comes to lie over the keyboard, and on the floor behind her feet
  const off = 122 - x, sits: P2[] = [[181, 146], [176, 137 + air], [171, 127 + air * 2], [166, 118 + air], [161, 112]], fall = soft(ramp(off, 8, 32)), over = (X: number): P2 => [X, 136 + (X - 121) / 6], under = Math.max(x + 17, Math.min(112, x + 47)), near = over(x + 14);
  const trail: P2[] = [over(171), over(Math.max(x + 26, 147)), over(Math.max(x + 21, 123)), [under, lerp(over(under)[1], 152, fall)], [x + 14, lerp(near[1], y - 1, fall)]];
  const tail = sits.map((a, i): P2 => [lerp(a[0], trail[i]![0], go), lerp(a[1], trail[i]![1], go)]), shoulder: P2 = [k[0] + 10, k[1] + lerp(4, 7, go)];
    const lying = through([...ON_BED, ...mid]), rising = through([mid.at(-1)!, ...tail, shoulder, k]); return { dots: [...lying, ...rising.slice(1)], floor: lying.length };
}
/** It is two dots wide with a shade on its lower side, and it is thin where it turns over. */
function lay(p: Hand, t: number, dots: readonly P2[], from: number, to: number) {
  const s = held(t, 10), over = (i: number) => Math.sin(i * 0.11 - s * 0.4), run = ramp(t, END + 0.15, END + 0.15 + BEAT * 4), head = dots.length * (1 - run);
  for (let i = from; i < to; i++) { const [x, y] = dots[i]!, w = over(i) < -0.82 ? 1 : 2; p.rect(Math.round(x), Math.round(y), w + 1, w + 1, '#8478b4'); }
  for (let i = from; i < to; i++) { const [x, y] = dots[i]!, q = over(i), w = q < -0.82 ? 1 : 2, near = run > 0 && run < 1 ? clamp01(1 - Math.abs(i - head) / 16) : 0; p.rect(Math.round(x), Math.round(y), w, w, near > 0 ? mix('#fdfaff', '#ffd860', near) : q < -0.45 ? '#d8d4f8' : '#fffdff'); }
}

// ---- the kana -----------------------------------------------------------------------------------------------------------------------
/** The place of each kana over the bed: they hang in two rows, like the toys over a small bed. */
const placeOver = (i: number): P2 => [15 + i * 13, i & 1 ? 97 : 81];
function kana(k: Kit, p: Hand, t: number) {
  k.kana(AAA).forEach(({ ch, at }, i) => {
    const s = t - at + 0.01, off = 323.0 + i * 0.13; if (s < 0 || t > off + 1.1) return; const u = 1 - (1 - clamp01(s / 2.3)) ** 1.7, [x0, y0] = keyAt(handOver(PRESSES[0], at).mid), [x1, y1] = placeOver(i), up = soft(s / 0.4), w = held(t, 10), arc = i & 1 ? 8 : 38; // two that are sung close together take two ways
    const x = lerp(x0, x1, u), y = lerp(y0 - 9 * up, y1, u) - Math.sin(u * Math.PI) * arc + (u > 0.9 ? Math.round(Math.sin(w * 1.8 + i * 1.3)) : 0);
    if (t > off) { const v = (t - off) / 1.1, g = k.glyph(ch); g.at.forEach(([a, b], n) => { const own = (n * 37 % 23) / 23; if (v < own * 0.5) p.rect(x - g.w / 2 + a, y - g.h / 2 + b, 1, 1, '#fff6d0'); else if (v < own * 0.5 + 0.45 && n % 3 === 0) p.dot(x - g.w / 2 + a + Math.sin(n + v * 5) * 2, y - g.h / 2 + b + (v - own * 0.5) * 34, v > 0.7 ? '#ffd890' : '#fffbe0'); }); return; }
    if (s < 0.09) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]] as const) p.dot(x + a, y + b, '#fffbe0'); return; }
    k.put(p, ch, x, y, s < 0.3 ? '#ffe68c' : '#fffdf2', 1, '#9c5078');
    if (u < 0.96) for (let j = 1; j < 5; j++) { const v = 1 - (1 - clamp01((s - j * 0.07) / 2.3)) ** 1.7; if (s > j * 0.07) p.dot(lerp(x0, x1, v) + 5 - j, lerp(y0 - 9, y1, v) - Math.sin(v * Math.PI) * arc + 11, j & 1 ? '#fffbe0' : '#ffd070'); }
  });
}

/** What moves her hair: her walk, and while she plays the way that her body goes. */
const moves = (t: number): P2 => { const [x, y] = placeOf(t); if (t > END + 0.6) return [x, y]; const u = ramp(t, END + 0.34, END + 0.6), b = feels(t); return [x + (1 - u) * (b.sway * 5 - b.lean * 1.6), y + (1 - u) * b.sink * 1.5]; };
/** The row of the floor where her keyboard stands: she sits behind it, and on the way to the bed she goes in front of it. */
const KEYS_Z = (STOOL[1] + SEAT[1]) / 2, space = depthSpace();
/** The complete last picture. It is good from 5:07 on, because the part before shows it in her window. There the plane is still before the house, so only this part draws it (`plane`). */
export function homeRoom(k: Kit, p: Hand, t: number, plane = false) {
  const glad = t > END + 0.15 + BEAT * 4; bedroom(k, p, t, { dawn: 1, open: 0.3 + 0.025 * Math.sin(held(t, 12) * 0.9), clock: '8:19', high: 9 });
  // the 19th has a small sun, drawn by hand
  { const [a, b] = ROOM.day19; p.rect(a - 1, b - 1, 3, 3, '#ff9c3c'); for (const [i, j] of [[0, -3], [0, 3], [-3, 0], [3, 0], [-2, -2], [2, -2], [-2, 2], [2, 2]] as const) p.dot(a + i, b + j, '#ff9c3c'); }
  birds(p, t); steam(p, t, STABS); sleeper(p, t, quiltAt(t), glad); armOut(p, t, soft(ramp(held(t, 15), PULLS - 0.3, PULLS + 0.12)));
  const { pose, at, hands } = her(k, t), knot = knotAt(pose, ...at), way = wayOf(t, knot);
  // the sun is behind the window: she, her stool and her keyboard throw their shadows toward us. That of the keyboard is under the ribbon and under its stand
  { const X = Math.round(at[0]), Y = t < GOES ? STOOL[1] : Math.round(at[1]), shade = '#6c3c30'; laid(p, t, (q, a, b) => tiedOther(q, pose, a, b, t, { inks: SUNNY, fade: 0, hair: { t, at: moves } }), X, Y, shade, 0.4, (X - 160) / 69, 0.45);
    laid(p, t, (q, a, b) => { for (let i = 0; i < 53; i++) q.rect(a - 26 + i, b - 22 + Math.round(i / 6), 1, 13, shade); for (const [c, d] of [[-14, 14], [14, -14]] as const) q.line(a + c, b - 10, a + d, b, shade, 2); }, KEYS.x + 26, KEYS.y + 31, shade, 0.4, -0.15, 0.4); }
  // the stool
  { const [x, y] = STOOL; p.rect(x - 6, y + 1, 14, 2, '#8c5c40'); for (const a of [-5, 5]) { p.rect(x + a, y - 7, 3, 9, '#4c2c3c'); p.rect(x + a + 1, y - 7, 1, 8, '#d89868'); } p.box(x - 7, y - 9, 16, 4, '#4c2c3c', '#e87c90', '#ffb4b8'); }
  lay(p, t, way.dots, 0, way.floor); space.add({ name: 'other', z: rowAt(at[0]), direct: true, draw: () => tiedOther(p, pose, ...at, t, { inks: SUNNY, fade: 0, hair: { t, at: moves } }) }).add({ name: 'keyboard', z: KEYS_Z, direct: true, draw: () => herKeyboard(p, t, LIFTS) });
  if (hands) space.add({ name: 'hands', on: 'keyboard', direct: true, draw: () => fingers(p, t, hands) }); space.draw(p);
  lay(p, t, way.dots, way.floor - 1, way.dots.length); sparks(p, t); kana(k, p, t); warmth(p, t, ramp(t, 322, 325)); if (plane) inRoom(p, t); glint(p, t, SLEEPS + 0.1);
}
/** Her hands on the keys, over the drawing of the keyboard: small and round, seen from the back. In the air the fingers hang, on the keys they are spread, and high
 *  over the keys before a strong chord they are open. The middle of the wrist is over the middle column. */
const HANDS: Readonly<Record<'air' | 'high' | 'down', Rows>> = {
  air: ['..yyy..', '.osssO.', 'ossssSo', 'osSsSso', '.s.s.s.', '.o.o.o.'], high: ['..yyy..', '.osssO.', 'ossssSo', 'ossssso', 's.s.s.s', 'o.o.o.o'], down: ['..yyy..', '.osssO.', 'ossssSo', 'sososos', 's.s.s.s', 'o.o.o.o'],
}, HAND_INKS: Inks = { y: '#ffd880', s: '#ffe4da', S: '#f4bcbc', o: '#9c5c8c', O: '#c88ca8' };
function fingers(p: Hand, t: number, hands: readonly [P2, P2]) {
  hands.forEach(([x, y], h) => { const { down, up } = handOver(PRESSES[h]!, t), rows = HANDS[down ? 'down' : up > 4 ? 'high' : 'air']; rows.forEach((row, b) => { for (let a = 0; a < 7; a++) { const c = HAND_INKS[row[h ? 6 - a : a]!]; if (c) p.dot(x - 3 + a, y - 3 + b, c); } }); });
}
export const HOME: Part = {
  from: FROM, to: 331.64, shots: [{ at: FROM, name: 'home', draw: (k, q) => homeRoom(k, k.page, q.t, true) }],
  warm: (k) => { warmRoom(); warmBed(k); homeRoom(k, k.a, FROM); },
};
