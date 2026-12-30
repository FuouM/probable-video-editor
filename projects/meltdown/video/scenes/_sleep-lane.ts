// "Sleep", 0:53.1 to 1:09.1: the break and pre-chorus 1 (the director: she wants to speak, and nothing comes out).
//   53.10  still the shelf: this part starts before its first move does. The monkeys take their hands away, and she falls asleep
//   53.27  the view goes into the dark photo on the string, slowly and then faster. The drums develop it, and the hall is in it. On "ki" its
//          picture is the whole page
//   54.73  the hall of curtains of the version Fall (_sleep-hall.ts). She walks past her memories, which are large shadows on the cloth
//   55.27  the choir comes in: somebody says the words that she cannot say. Her bubble is blue as the night, and it comes from behind the right
//          edge of the page. The bubble of Rin stays empty
//   57.3   there the voice comes from: a letter lies on the floor, where it is night. It does not move. She comes to it
//   60.55  line 10: the lead and the choir sing all of it together, so the letter says all of it. She goes down on one knee and picks it up
//   63.27  a cut on the kick (the director: no zoom): the letter from near. Its flap swings up, and we see its lining
//   63.45  on the next kick the page is pulled out while the envelope drops away, and its lower half folds down. Line 11 is the ink. The choir is ink that comes through from the back
//   65.27  nothing plays. The ink runs, until the letter is water
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { struck } from './_midi';
import { anchorsOf, strideOf, type PixelPose } from './_pixel-rin';
import { BEAT, H, Hand, W, clamp01, dither, hash, held, lit, mix, ramp, rin, slam, soft, type Kit } from './_sleep-kit';
import { fillNear, lightsOn } from './_sleep-fill';
import { shine as shineOn } from '@pve/engine/dotlight';
import { dust, hall, night, nightAt, warmHall } from './_sleep-hall';
import { radiance } from './_sleep-light';
import { reduced } from '@pve/engine/dotscale';
import { COOL, DARK_PHOTO, LAMP, NOOK, PHOTO, PHOTO_PAPER, PEG, bareWall, coolAt, heat, shelf, shelfWords, written, NOTE } from './_sleep-shelf';
import { laid } from './_sleep-shadow';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';

const FROM = 53.1, CUT = 54.70909, STOP = 61.81818, FAIL = 63.27273, HUSH = 65.27273, TO = 68.36364;
/** The level of the lamp when the view came to the shelf. Its flame is out by now. */
const LAMP_LEVEL = 1;

// ---- how she goes ---------------------------------------------------------------------------------------------------------
/** A long step that goes with the drums: her foot lands on the beat and her body goes down with it, and then she goes up and over it fast. */
const HALF: readonly PixelPose[] = [
  { legs: [[42, 8, 'heel'], [-36, 10, 'toe']], arms: [[-40, 14, 4], [40, 30, 4]], sink: 1, bow: [0, 1], hem: 0 },
  { legs: [[30, 24, 'flat'], [-30, 44, 'toe']], arms: [[-28, 12, 4], [28, 26, 4]], sink: 1, bow: [-1, 1], hem: -1 },
  { legs: [[4, 4, 'flat'], [16, 74, 'toe']], arms: [[-4, 10, 4], [6, 16, 4]], head: [0, -1], bow: [0, -1], hem: 0 },
  { legs: [[-18, 0, 'toe'], [46, 56, 'flat']], arms: [[24, 22, 4], [-24, 8, 4]], head: [0, -1], bow: [0, -1], hem: 1 },
];
const other = <T,>([a, b]: readonly [T, T]): readonly [T, T] => [b, a], WALK = [...HALF, ...HALF.map((c) => ({ ...c, legs: other(c.legs!), arms: other(c.arms!) }))], STEPS = WALK.map((c, i) => strideOf(WALK[(i + WALK.length - 1) % WALK.length]!, c)), LAP = STEPS.reduce((a, b) => a + b, 0);
/** The beat of the song on which she is at the cut, and which part of a beat each drawing of a step starts at. */
const FIRST = Math.floor(CUT / BEAT), PARTS = [0, 0.34, 0.56, 0.78] as const;
const beatOf = (t: number) => t / BEAT + 1e-4, celOf = (t: number) => { const b = beatOf(Math.min(t, STOP)), n = Math.floor(b); return (n - FIRST) * 4 + PARTS.findLastIndex((at) => b - n >= at); };
const wentAt = (t: number) => { const n = celOf(t); let x = Math.floor(n / WALK.length) * LAP; for (let i = 1; i <= n % WALK.length; i++) x += STEPS[i]!; return x; };
/** True for a moment on each beat: she nods with the drums when she stands, too. */
const onBeat = (t: number) => beatOf(t) % 1 < 0.4;
/** Where she stands in front of the letter, in dots of the hall. */
const GROUND = 146, THERE_AT = 471, START = THERE_AT - wentAt(STOP), END = THERE_AT - 133, BEGIN = START - 171;
/** The view waits for her first, and then it goes ahead to the letter and gets there with her. */
const viewAt = (t: number) => lerp(BEGIN, END, soft(ramp(t, CUT, STOP + 0.36) ** 1.5));
const herX = (t: number) => Math.round(START + wentAt(t) - viewAt(t));

// ---- words --------------------------------------------------------------------------------------------------------------------
/** Line 9 is light on the floor, and it stays at its place there. Line 8 is shadow on the cloth (_sleep-hall.ts). The English of both lies on the floor. */
const LIGHT_AT = 285, LIGHT_GOES = 60.42;
function onFloor(k: Kit, p: Hand, t: number, view: number) {
  if (t < 57.6) { english(p, k.lines[8]!, t, BEGIN + 66 - view, SAID_Y, SAID); return; }
  const all = k.kana(9), away = ramp(t, LIGHT_GOES, 60.7); if (away >= 1) return;
  for (const [c, off] of [['#4c2830', 1], ['#fffdf0', 0]] as const) all.forEach((q, i) => { const s = t - q.at; if (s < -0.017) return; const g = k.glyph(q.ch), x = Math.round(LIGHT_AT + i * 16.4 - view) - (g.w >> 1), y = 160 - (g.h >> 1) - Math.round(3 * Math.sin(Math.PI * ramp(s, 0, 0.17))); for (const [m, n] of g.at) if (away === 0 || dither(x + m, y + n, 1 - away)) { p.dot(x + m, y + n + off, c); if (off) p.dot(x + m + 1, y + n + off, c); } });
  // (the light is sung first, and there it is also the first word)
  if (away === 0) { english(p, k.lines[9]!, t, LIGHT_AT - 6 - view, SAID_Y, { ...SAID, only: [1] }); english(p, k.lines[9]!, t, LIGHT_AT + 24 - view, SAID_Y, { ...SAID, only: [0], by: LIGHT_GOES - 0.3 }); }
}
/** A speech bubble: its middle, how large it is, the mouth that it comes from, and where its tail starts (-0.5 left to 0.5 right). */
interface Talk { line: string; body: string; low: string; tail: number }
const HERS: Talk = { line: '#7c4850', body: '#fffdf6', low: '#f0dcd0', tail: -0.2 }, INNER: Talk = { line: '#8c9ce0', body: '#2c3478', low: '#3c4898', tail: 0 };
function bubble(p: Hand, x: number, y: number, w: number, h: number, mx: number, my: number, { line, body, low, tail }: Talk) {
  const all = (g: number, c: string) => { for (let j = -h / 2 - g; j <= h / 2 + g; j++) { const v = Math.abs(j) / (h / 2 + g), in1 = Math.round(9 * Math.max(0, v - 0.55) ** 2 * 5); p.rect(x - w / 2 - g + in1, y + j, w + g * 2 - in1 * 2, 1, c); } p.poly([[x + w * tail - 5 - g, y + h / 2 - 1], [x + w * tail + 5 + g, y + h / 2 - 1], [mx, my + g]], c); };
  all(1, line); all(0, body); p.rect(x - w / 2 + 5, y + h / 2 - 2, w - 12, 1, low);
}
/** What she tries: a small bubble comes, has nothing in it, and shuts again. */
const TRIES = [56.36364, 59.27273, 61.09091] as const;
function tries(p: Hand, t: number, x: number) {
  for (const at of TRIES) { const s = t - at; if (s < 0 || s > 0.95) continue; const u = s < 0.12 ? 0.7 : s < 0.62 ? 1 : 1 - ramp(s, 0.62, 0.95), n = Math.floor((s - 0.12) / 0.14); if (u < 0.2) return; bubble(p, x + 5 + 9 * u, 118 - 28 * u, Math.round(28 * u), Math.round(15 * u), x + 9, GROUND - 28, HERS); if (u === 1) for (let i = 0; i < 3; i++) p.rect(x + 6 + i * 6, 90 - (i === n ? 1 : 0), 2, 2, i <= n ? '#7c4850' : '#e8d0c8'); }
}

// ---- the letter that speaks ---------------------------------------------------------------------------------------------------------
/** How she picks it up, drawing by drawing. She is on her knee when the voice is there ("ga"). She touches it on the kick, it comes off the floor,
 *  she stands up with it on the snare, and she holds it until the last kick. */
const KNEE = { way: 2, legs: [[88, 88, 'flat'], [6, 92, 'toe']], nod: 1, eyes: 'down', mouth: 'none' } as const, TOUCH = 62.54545, PEEL = 62.72727, UP = 62.90909, HOLD: PixelPose['reach'] = [[2, 9, 5], [1, 9, 5]];
const PICKS: readonly (readonly [at: number, pose: PixelPose])[] = [
  [62.12, { way: 2, legs: [[34, 60, 'flat'], [14, 46, 'toe']], arms: [[20, 20, 4], [-20, 10, 4]], lean: 2, nod: 1, bow: [0, -1], eyes: 'down', mouth: 'none' }],
  [62.18182, { way: 2, legs: [[62, 78, 'flat'], [12, 74, 'toe']], reach: [[2, 8, 8], [1, 5, 8]], lean: 3, nod: 1, bow: [0, -1], hem: 1, eyes: 'down', mouth: 'none' }],
  [62.25, { ...KNEE, reach: [[2, 6, 8], [1, 6, 6]], lean: 3, sink: 1, bow: [0, 1] }],
  [62.36364, { ...KNEE, reach: [[2, 6, 8], [1, 6, 6]], lean: 3 }],
  [62.47, { ...KNEE, reach: [[2, 9, 10], [1, 6, 6]], lean: 4 }],
  [TOUCH, { ...KNEE, reach: [[2, 9, 12], [1, 6, 6]], lean: 5, sink: 1, bow: [0, 1] }],
  [PEEL, { ...KNEE, reach: [[2, 10, 8], [1, 9, 9]], lean: 4 }],
  [UP, { way: 2, legs: [[62, 78, 'flat'], [12, 74, 'toe']], reach: [[2, 9, 6], [1, 9, 6]], lean: 2, nod: 1, bow: [0, 1], eyes: 'down', mouth: 'none' }],
  [UP + 0.07, { way: 2, legs: [[24, 40, 'flat'], [8, 34, 'toe']], reach: [[2, 9, 5], [1, 9, 5]], lean: 1, nod: 1, bow: [0, 1], hem: 1, eyes: 'down', mouth: 'none' }],
  [UP + 0.14, { way: 2, reach: [[2, 9, 3], [1, 9, 3]], head: [0, -1], bow: [0, -1], hem: -1, eyes: 'down', mouth: 'none' }],
  [UP + 0.24, { way: 2, reach: HOLD, sink: 1, nod: 1, eyes: 'down', mouth: 'none' }],
];
/** The letter lies there. From `PEEL` on it is in her hand, so it goes where the drawing has her hand. */
const LIES = 491;
const handOf = (t: number) => anchorsOf(herPose(t)).hands[0];
function letterAt(t: number): readonly [x: number, y: number] { if (t < PEEL) return [LIES - viewAt(t), GROUND + 2]; const [a, b] = handOf(t), x = herX(t); return t < UP ? [x + a + 6, GROUND + 1] : [x + a + 5, GROUND + b + 4]; }
/** The choir: it comes in after the first words of a line, and says the rest of it. `rows` is how many kana are in its first row. */
const CHOIR = [{ line: 8, from: 55.27273, to: 57.63636, row: 6 }, { line: 9, from: 58.54545, to: 60.52, row: 4 }, { line: 10, from: 60.54545, to: FAIL + 0.02, row: 7 }] as const;
const choirOf = (k: Kit, line: number, from: number) => k.kana(line).filter((c) => c.at >= from - 0.02);
/** The letter on the floor, seen as the floor is. It is as wide as in her hands. */
function flat(p: Hand, x: number, y: number) { p.spr(['.....oooooooooooooo', '....owlwwwwwwwwwlwo', '...owwwllwwwwwllwo.', '..owwwwwwlssslwwwo.', '.owwwwwwwwssswwwo..', 'owwwwwwwwwwwwwwwo..', 'ooooooooooooooooo..', '.dddddddddddddddd..'], { o: '#4858b0', w: '#f4f6ff', l: '#a4b4ec', s: '#6c8cf0', d: '#283078' }, x, y); }
/** It comes off the floor: her hand has its upper left corner, and the other end still lies there. */
function lifted(p: Hand, x: number, y: number) { p.spr(['ooo............', 'owwooo.........', 'olwwwwooo......', 'owlwwwwwwooo...', '.olllwwwwwwwooo', '.owwwlsswwwwllo', '.owwwwsslllllwo', '..owwwwwwwwwwo.', '...oooowwwwwwo.', '.......ooooooo.'], { o: '#4858b0', w: '#f4f6ff', l: '#a4b4ec', s: '#6c8cf0' }, x, y); }
function envelope(p: Hand, x: number, y: number) { p.spr(['ooooooooooooo', 'olwwwwwwwwwlo', 'owllwwwwwllwo', 'owwwllwllwwwo', 'owwwwssswwwwo', 'owwwwssswwwwo', 'owwlwwwwwlwwo', 'owlwwwwwwwlwo', 'ooooooooooooo'], { o: '#5c6cc0', w: '#f4f6ff', l: '#a4b4ec', s: '#6c8cf0' }, x, y); }
/** Her words. The bubble comes from behind the right edge, and then its tail goes with the letter. */
function voice(k: Kit, p: Hand, t: number) {
  if (t < CHOIR[0].from - 0.14 || t >= FAIL) return; const far = t < 58, open = far ? slam(t, CHOIR[0].from, 0.14) * (1 - ramp(t, 57.45455, CHOIR[0].to)) : slam(t, CHOIR[1].from, 0.14) * (1 - ramp(t, 63.17, FAIL - 0.01)); if (open <= 0.05) return;
  const [lx, ly] = letterAt(t), near = clamp01((334 - lx) / 150), w = far ? 118 : lerp(102, 134, soft(ramp(t, 60.4, 60.6))), h = 44, mx = Math.min(334, lx), my = lx < 334 ? ly - 8 : 118, x = lerp(mx, 315 - w / 2, open), y = lerp(my, 42, open); bubble(p, x, y, Math.round(w * open), Math.round(h * open), mx, my, { ...INNER, tail: lerp(0.34, -0.3, near) });
  if (open < 1) return; const c = CHOIR.findLast((q) => t >= q.from - 0.02)!, all = choirOf(k, c.line, c.from), gone = c.line === 9 ? ramp(t, 60.45, c.to) : 0;
  all.forEach((q, i) => { const s = t - q.at; if (s < -0.017) return; const low = i >= c.row ? 1 : 0, col = low ? i - c.row : i, hop = Math.round(4 * Math.sin(Math.PI * ramp(s, 0, 0.17))); k.put(p, q.ch, x - w / 2 + 16 + col * 17, y - 10 + low * 20 - hop, mix(s < 0.12 ? '#8cc8ff' : '#eef2ff', INNER.body, gone)); });
}

const SAID = { color: '#fffaf0', edge: '#5c2c34' } as const, /** All English of the hall is at one height (the director). */ SAID_Y = 171;

/** Her colours, from the afternoon to the night. */
const LIGHTS = [0, 1, 2, 3, 4, 5].map((i) => lit(mix('#ffc878', '#6c84e0', i / 5), 0.14 + 0.014 * i));
function herPose(t: number): PixelPose {
  const n = celOf(t), walk = WALK[n % WALK.length]!, tries1 = TRIES.some((a) => t >= a && t < a + 0.62), down = onBeat(t) ? 1 : 0;
  if (t < STOP) return { ...walk, way: 2, ...(n % 8 === 4 && { nod: 1 }), eyes: tries1 ? 'open' : 'half', mouth: tries1 ? 'small' : 'none' };
  return PICKS.findLast(([at]) => t >= at - 1e-3)?.[1] ?? { way: 2, sink: down, nod: 1, bow: [0, down], eyes: 'down', mouth: 'none' };
}
function walk(k: Kit, p: Hand, t: number) {
  // in "afureru" the light overflows
  const view = Math.floor(viewAt(t)), x = herX(t), [lx, ly] = letterAt(t), here = lx < W + 20; p.t = t; hall(k, p, t, view, soft(ramp(t, 58.4, 59.27273))); dust(p, t, view, (i, n) => hash(i, 60 + n));
  laid(p, t, (q, a, b) => rin(q, herPose(t), a, b), x, GROUND, '#4c2430', 0.62, -0.6, 0.5); // (it lies as the light of the windows does)
  night(p, view); onFloor(k, p, t, view);
  // its light gets stronger when she touches it, and when the words are back in it
  const felt = Math.max(ramp(t, TOUCH, TOUCH + 0.04) * (1 - ramp(t, TOUCH + 0.04, UP)), soft(ramp(t, FAIL - 0.1, FAIL))), inks = LIGHTS[Math.round(5 * nightAt(view, x + 8))]!; if (here) shineOn(p, lx, ly - 3, Math.round(28 + 8 * felt), '#5c80ff', 0.42 + 0.3 * felt, 0.7);
  if (here && t < PEEL) flat(p, lx, ly); rin(p, herPose(t), x, GROUND, inks); if (t >= PEEL) { (t < UP ? lifted : envelope)(p, lx, ly); const [a, b] = handOf(t); p.rect(x + a, GROUND + b, 2, 2, inks.s!); }
  tries(p, t, x); voice(k, p, t); if (t > 60.5) english(p, k.lines[10]!, t, END + 168 - view, SAID_Y, { ...SAID, edge: '#1c2050', align: 'middle' });
}

// ---- the letter ---------------------------------------------------------------------------------------------------------------
let paper: Uint32Array | null = null;
/** The page of the letter, with the lines that she wrote before. They are too small to read. */
function letterPage(p: Hand) {
  p.fill('#fbf3e0'); for (let i = 0; i < 900; i++) p.dot(hash(i, 1) * W, hash(i, 2) * H, i % 3 ? '#f4e8d0' : '#fffaf0');
  for (let y = 22; y < H; y += 24) for (let x = 14; x < W - 14; x++) if (x % 3) p.dot(x, y + 5, '#e4b8a8'); p.rect(W >> 1, 0, 1, H, '#ecdcc0'); p.rect((W >> 1) + 1, 0, 1, H, '#fffcf4'); p.rect(0, 90, W, 1, '#ecdcc0'); p.rect(0, 91, W, 1, '#fffcf4');
  const scrawl = (y: number, a: number, b: number, s: number) => { for (let x = a; x < b; ) { const w = 5 + Math.floor(hash(x, y, s) * 5); for (let i = 0; i < 4; i++) p.line(x + hash(x, i, 3) * w, y - 5 + hash(x, i, 4) * 9, x + hash(x, i, 5) * w, y - 5 + hash(x, i, 6) * 9, '#5c6494'); x += w + 3; } };
  scrawl(20, 20, 74, 1); scrawl(44, 34, 292, 2); scrawl(164, 34, 178, 3);
  // printed flowers in two corners
  for (const [x, y, c] of [[296, 14, '#f0a8a8'], [306, 24, '#f8d080'], [284, 8, '#a8c4dc'], [14, 168, '#f0a8a8'], [26, 174, '#f8d080'], [8, 156, '#a8c4dc']] as const) { for (let i = 0; i < 5; i++) p.blob(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3, 3, c, 1, 0.004, false); p.blob(x, y, 2, 2, '#fffaf0', 1, 0.004, false); }
  p.rect(0, 0, W, 2, '#d8b890'); p.rect(0, 0, 2, H, '#d8b890'); p.rect(W - 2, 0, 2, H, '#c8a47c'); p.rect(0, H - 2, W, 2, '#c8a47c');
}
/** The drops: when, and where. The snares of the last bar, the loud one, and then a few in the silence. */
const DROPS: readonly (readonly [at: number, x: number, y: number, r: number])[] = [
  ...struck('snare', 63.6, HUSH - 0.05).slice(0, 4).map((at, i) => [at, [92, 236, 60, 180][i]!, [58, 40, 122, 150][i]!, 15] as const), [HUSH, 160, 88, 30], [65.99, 268, 112, 20], [66.55, 108, 104, 22], [67.1, 214, 74, 24], [67.55, 40, 60, 24], [67.9, 290, 150, 26],
];
const wet = new Float32Array(W * H), WASH = ['#e4ecf0', '#c0dcf0', '#8cc0ec', '#5c9ce0', '#3c7cd0'].map(abgr);
const rough = (x: number, y: number) => Math.sin(x * 0.13 + y * 0.07) * 1.6 + Math.sin(y * 0.19 - x * 0.05) * 1.6 + Math.sin(x * 0.41 + y * 0.33) * 0.8;
/** How far each dot is from the middle of each drop, with the rough edge of wet paper. It is made once. */
let away: Float32Array[] = [];
const awayFrom = () => DROPS.map(([, x, y]) => Float32Array.from({ length: W * H }, (_, n) => { const i = n % W, j = (n / W) | 0; return hypot(i - x, j - y) - rough(i, j); }));
/** Line 11 in two rows, twice as large. All that was sung is ink, and where the page is wet the ink runs. */
function letter(k: Kit, p: Hand, t: number) {
  p.dots.set(paper!); const flood = soft(ramp(t, 66.1, TO + 0.2));
  // how far each dot is inside the nearest wet place
  wet.fill(-99); DROPS.forEach(([at, , , r], q) => { const s = t - at; if (s < 0) return; const R = r * (0.45 + 0.55 * (1 - Math.exp(-s * 3))) * (1 + 0.09 * s) + 190 * flood ** 2.4, from = away[q]!; for (let n = 0; n < W * H; n++) { const d = R - from[n]!; if (d > wet[n]!) wet[n] = d; } });
  // (how strong the water is has steps, and each step goes over dot by dot: all of the page at once was a jump)
  const deep = 0.4 + 3.2 * flood, thick = 15 + 17 * flood, step = Math.floor(thick), over = thick - step; for (let n = 0; n < W * H; n++) { const d = wet[n]!; if (d <= 0) continue; const x = n % W, y = (n / W) | 0, v = d < 1.5 ? 1.2 + flood * 1.6 : d < 3 ? 0.6 + flood * 2 : deep + 0.35 * Math.sin(x * 0.07 + y * 0.12 + t * 1.2), a = Math.max(0, Math.min(4, Math.floor(v) + (dither(x, y, v - Math.floor(v)) ? 1 : 0))); p.dots[n] = blend(p.dots[n]!, WASH[a]!, step + (over > 0 && dither(x + 1, y + 2, over) ? 1 : 0)); }
  const all = k.kana(11), DARK = abgr('#2c3470'), RUN = abgr('#4868b8');
  // the choir is the same words on the back of the page, and they come through the paper
  const pale = abgr('#a4b8f0'); all.forEach((c, i) => {
    if (i < 4 || t < c.at - 0.017) return; const g = k.glyph(c.ch), x0 = Math.round((i >= 7 ? 34 + (i - 7) * 38 : 46 + i * 36) - g.w) + 4, y0 = (i >= 7 ? 116 : 72) - g.h + 4, on = Math.round(24 * ramp(t, c.at, c.at + 0.2) * (1 - flood));
    for (const [a, b] of g.at) for (let q = 0; q < 4; q++) { const n = (y0 + b * 2 + (q >> 1)) * W + x0 + a * 2 + (q & 1); if (n >= 0 && n < W * H) p.dots[n] = blend(p.dots[n]!, pale, on); }
  });
  all.forEach((c, i) => {
    const s = t - c.at; if (s < -0.017) return; const low = i >= 7, X = low ? 34 + (i - 7) * 38 : 46 + i * 36, y = low ? 116 : 72, g = k.glyph(c.ch), x0 = Math.round(X - g.w), y0 = Math.round(y - g.h), wrote = ramp(s, -0.02, 0.12);
    for (const [a, b] of g.at) {
      if (a / g.w > wrote * 1.3) continue; const qx = x0 + a * 2, qy = y0 + b * 2, d = wet[Math.min(H - 1, Math.max(0, qy)) * W + Math.min(W - 1, Math.max(0, qx))]!;
      if (d <= 0) { p.rect(qx, qy, 2, 2, '#2c3470'); continue; }
      // the ink runs: down, to the sides, and thinner and thinner
      const h = hash(qx >> 1, i, 3), run = Math.min(70, d * 1.1) * h * h * (0.35 + flood), thin = flood * 1.5 - 0.35 - h * 0.35; for (let r = 0; r <= run + 1; r++) for (let e = 0; e < 2; e++) { const xx = Math.round(qx + e + Math.sin(r * 0.12 + qx) * 1.2), yy = qy + r; if (xx < 0 || xx >= W || yy < 0 || yy >= H || !dither(xx, yy, 1.05 - (r / (run + 2)) * 0.75 - Math.max(0, thin))) continue; const n = yy * W + xx; p.dots[n] = blend(p.dots[n]!, r < 2 ? DARK : RUN, r < 2 ? 28 : 21); }
    }
  });
  for (const [at, x, y, r] of DROPS) { const s = t - at; if (s > -0.16 && s < 0) { const h = 60 * (-s / 0.16); p.rect(x - 1, y - h - 5, 3, 7, '#4c94e0'); p.rect(x, y - h - 4, 1, 4, '#f0fcff'); } else if (s >= 0 && s < 0.3) for (let i = 0; i < 9; i++) { const a = i * 0.698 + x, q = r * (0.7 + 2.2 * s); p.rect(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8 - 26 * s * (1 - s / 0.3), 2, 2, '#8cc4f0'); } }
  // light on the water, when the page is under it
  if (flood > 0.45) for (let i = 0; i < 40; i++) if (hash(i, Math.floor(held(t, 6) * 3 + i), 5) < flood * 0.7) p.rect(hash(i, 8) * W, hash(i, 9) * H, 4 + hash(i, 10) * 12, 1, '#d8f4ff');
  if (t < 67.6) english(p, k.lines[11]!, t, 160, 145, { color: '#3c447c', edge: '#fbf3e0', align: 'middle' });
}

// ---- it opens --------------------------------------------------------------------------------------------------------------------
/** The parts of the one move: the flap, the page that comes out, the envelope that drops, and the lower half of the page. `OPEN` is the end of it. */
const FLAP = [FAIL - 0.02, FAIL + 0.16], PULL = [FAIL + 0.09, FAIL + 0.28], DROP = [FAIL + 0.13, FAIL + 0.55], FOLD = [FAIL + 0.24, FAIL + 0.55], OPEN = FOLD[1]!;
/** The envelope from so near that it is wider than the picture (the director: only the envelope): its edges, its top, and how long its flap is. */
const ENV = { l: -13, r: 333, top: 78, flap: 74 } as const, RIM = '#4858b0', LINING = '#6c80dc';
/** The letter opens. The page in it is the page of the next shot in its true size, folded in the middle, so nothing changes when it is out. */
function opens(k: Kit, p: Hand, t: number) {
  const M = W / 2, { l: L, r: R } = ENV, T = ENV.top + Math.round(150 * ramp(t, DROP[0]!, DROP[1]!) ** 1.5), off = Math.round(86 * (1 - soft(ramp(t, PULL[0]!, PULL[1]!))));
  // the floor of the hall at night, with the light of the window on it
  p.fill('#2c3880'); for (let y = 12; y < H; y += 42) p.rect(0, y, W, 2, '#222c6c'); p.poly([[96, 0], [250, 0], [190, H], [10, H]], '#7c94e0'); p.poly([[168, 0], [174, 0], [104, H], [96, H]], '#2c3880'); shineOn(p, M, 100, 150, '#5c80ff', 0.6, 0.8);
  // the flap turns round the upper edge, toward us and over. It goes a little too far and comes back
  const s = t - FLAP[1]!, a = Math.PI * soft(ramp(t, FLAP[0]!, FLAP[1]!)) - (s > 0 ? 0.5 * Math.exp(-s * 16) * Math.sin(s * 34) : 0), up = Math.cos(a) < 0;
  const at = (x: number, v: number): [number, number] => { const z = 300 / (300 - v * Math.sin(a)); return [M + (x - M) * z, 90 + (T + v * Math.cos(a) - 90) * z]; }, tip = at(M, ENV.flap);
  const flap = (c: string) => { p.poly([[L, T], [R, T], tip], c); p.line(L, T, tip[0], tip[1], RIM, 2); p.line(R, T, tip[0], tip[1], RIM, 2); };
  // stars on the lining, and a pale border along its edge
  const star = (x: number, y: number, n: number) => { p.dot(x, y, '#e4ecff'); if (n % 3 === 0) for (const [m, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.dot(x + m, y + q, '#a8b8f8'); };
  p.rect(L - 2, T, R - L + 4, H, RIM); p.rect(L, T + 2, R - L, H, mix(LINING, RIM, 0.45));
  // the lining goes on inside, and it is darker the deeper it is
  for (let y = 0; y < 72; y++) for (let x = 0; x < W; x++) if (dither(x, T + 2 + y, y / 90)) p.dot(x, T + 2 + y, RIM);
  for (let j = 0; j < 6; j++) for (let i = -10; i <= 10; i++) star(Math.round(M + (i + (j & 1) / 2) * 17), T + 8 + j * 12, i + j * 2 + 30);
  if (up) {
    flap(mix(LINING, '#a8b8f4', Math.abs(Math.cos(a)))); const e = at(M, ENV.flap - 7), b = at(L + 32, 0), c = at(R - 32, 0); p.line(b[0], b[1], e[0], e[1], '#c4d0fa'); p.line(c[0], c[1], e[0], e[1], '#c4d0fa');
    for (let j = 0; j < 5; j++) { const v = 7 + j * 12, wide = (1 - v / ENV.flap) * (M - L) - 22; for (let i = -9; i <= 9; i++) { const x = (i + (j & 1) / 2) * 17; if (Math.abs(x) < wide) { const [X, Y] = at(M + x, v); star(Math.round(X), Math.round(Y), i + j * 2 + 30); } } }
  }
  // the upper half of the page, and under it the lower half, which was behind it and swings down
  letter(k, k.b, t); const page = k.b.dots, fold = 90 + off; for (let y = Math.max(0, off); y < Math.min(H, fold); y++) p.dots.set(page.subarray((y - off) * W, (y - off + 1) * W), y * W);
  const pocket = () => {
    // the front of it: the two sides, and the lower part over them with a shadow under its edge
    p.poly([[L, T + 2], [M, T + 70], [R, T + 2], [R, H + 90], [L, H + 90]], '#e6ebff'); p.poly([[M, T + 58], [L, T + 158], [L, H + 90], [R, H + 90], [R, T + 158]], '#c0ccf6'); p.poly([[M, T + 61], [L, T + 161], [L, H + 90], [R, H + 90], [R, T + 161]], '#f6f8ff');
    p.line(L, T + 2, M, T + 70, '#fbfcff', 2); p.line(R, T + 2, M, T + 70, '#fbfcff', 2); p.line(L, T, M, T + 68, '#8c9ce4'); p.line(R, T, M, T + 68, '#8c9ce4');
    for (let i = 0; i < 160; i++) { const x = Math.floor(hash(i, 41) * W), y = T + 20 + Math.floor(hash(i, 42) * 130); if (y > T + 8 + (1 - Math.abs(x - M) / (M - L)) * 70) p.dot(x, y, i % 2 ? '#d8e0fc' : '#fdfeff'); }
  };
  if (t < FOLD[0]!) pocket();
  else {
    pocket(); const u = ramp(t, FOLD[0]!, FOLD[1]!), b = 1.5 * (1 - soft(u)) ** 1.4, c = Math.cos(b), n = Math.sin(b), shade = abgr('#6c78b0'), dim = Math.round(20 * n);
    for (let y = fold; y < H; y++) { const v = y - fold + 0.5, on = (v * 260) / (260 * c - v * n); if (on >= 90 || on < 0) break; const z = 260 / (260 + on * n), row = (90 + Math.floor(on)) * W; for (let x = 0; x < W; x++) { const X = Math.floor(M + (x + 0.5 - M) / z); if (X >= 0 && X < W) p.dots[y * W + x] = blend(page[row + X]!, shade, dim); } }
  }
  // the flap is still over the front: its shadow falls on it, and the seal goes with it
  if (!up) {
    const lift = Math.sin(a), low = T + ENV.flap * Math.cos(a) + 4 + 8 * lift; p.poly([[L, T + 2], [R, T + 2], [M, low]], '#a4b4ec'); flap(mix('#fdfeff', '#c4d0fa', lift));
    const [sx, sy] = at(M, ENV.flap - 6), ry = 12 * Math.cos(a); if (ry >= 1) { p.blob(sx, sy, 13, ry + 1, RIM, 1, 0.004, false); p.blob(sx, sy, 12, ry, '#6c8cf0', 1, 0.004, false); if (ry > 5) { p.blob(sx, sy, 7, ry * 0.6, '#5474dc', 1, 0.004, false); p.rect(sx - 7, sy - ry * 0.6, 5, 2, '#d8e4ff'); } }
  }
}

// ---- through the photo ----------------------------------------------------------------------------------------------------------
/** One move that starts slowly and gets faster and faster (the director). It ends when the picture of the photo is as large as the page, so the
 *  frame goes out by itself and there is no second move. */
const BREAK = fillNear(CUT), INTO = 53.27273, THERE = 54.72727, LARGE = W / PHOTO.w, page = new Uint32Array(W * H), said = new Hand(), column = new Int16Array(W), NOTHING = new Uint8Array(W * H);
/** The point of the wall that does not move while the view goes in. */
const FIX = { x: (LARGE * PHOTO.x) / (LARGE - 1), y: (LARGE * PHOTO.y) / (LARGE - 1) } as const;
/** The view goes into the photo that was dark. Each hit of the break develops it, and its paper gets light with it. */
function photo(k: Kit, p: Hand, t: number) {
  const s = LARGE ** (ramp(t, INTO, THERE) ** 2.1), n = lightsOn(t, BREAK), ready = [0, 0.3, 0.6, 0.92, 1, 1][n]!, near = (s - 1) / (LARGE - 1), atX = (v: number) => FIX.x + (v - FIX.x) * s, atY = (v: number) => FIX.y + (v - FIX.y) * s; if (n) walk(k, k.a, Math.max(t, CUT)); shelf(k, p, t, LAMP_LEVEL, true); page.set(p.dots); p.t = t; said.dots.fill(0); shelfWords(k, said, t, true);
  // the wall with all that is on it, and then its light, so that the dots of the light do not get larger
  const cool = abgr(COOL); for (let x = 0; x < W; x++) column[x] = Math.min(W - 1, Math.max(0, Math.floor(FIX.x + (x + 0.5 - FIX.x) / s)));
  for (let y = 0; y < H; y++) { const wy = FIX.y + (y + 0.5 - FIX.y) / s, b = Math.min(H - 1, Math.max(0, Math.floor(wy))) * W; for (let x = 0; x < W; x++) { const q = b + column[x]!, c = page[q]!; p.dots[y * W + x] = c === bareWall[q] && dither(x, y, coolAt(FIX.x + (x + 0.5 - FIX.x) / s - 0.5, wy - 0.5)) ? cool : c; } }
  // the glow of the lamp lies over all of it, on the photo too (the director: it was cut off there), and goes away while the view goes in. Only the words on the boards are over it
  const shine = () => {
    radiance(p, t, atX(LAMP.x), atY(LAMP.y), { n: NOOK.n * s, k: 1 - near }); heat(k, p, t, (x, y) => [atX(x), atY(y)], s);
    for (let y = 0; y < H; y++) { const b = Math.min(H - 1, Math.max(0, Math.floor(FIX.y + (y + 0.5 - FIX.y) / s))) * W; for (let x = 0; x < W; x++) { const c = said.dots[b + column[x]!]!; if (c) p.dots[y * W + x] = c; } }
  };
  if (s < 1.02) { shine(); return; }
  // the paper, and on it the end of the line, which is there to read when we come near. Each edge is a place on the wall, rounded alone, so the photo and
  // the wall go as one
  const x0 = atX(PHOTO.x), y0 = atY(PHOTO.y), x1 = atX(PHOTO.x + PHOTO.w), y1 = atY(PHOTO.y + PHOTO.h), X = Math.round(x0), Y = Math.round(y0), w = Math.round(x1) - X, h = Math.round(y1) - Y, line = Math.max(1, Math.round(s * 0.12));
  const sheet = (m: number, low: number, c: string) => { const a = Math.round(x0 - m * s), b = Math.round(y0 - m * s); p.rect(a, b, Math.round(x1 + m * s) - a, Math.round(y1 + low * s) - b, c); }; sheet(3, 5, '#10122c'); sheet(2, 4, mix(PHOTO_PAPER, '#fdf8ec', near * ready));
  { const a = Math.round(atX(PHOTO.x + 7)), b = Math.round(atY(PHOTO.y - 4)); p.rect(a, b, Math.round(atX(PHOTO.x + 9)) - a, Y - b, PEG); }
  if (near > 0.2) p.rect(X - line, Y - line, w + 2 * line, h + 2 * line, '#d8ccc4');
  // (a dot of the page has ink when two of its four points on the note have it, so that small letters do not break, and their edges are hard)
  const words = written(k, t).dots, one = ((PHOTO.w * 0.92) / NOTE.w) * s, left = atX(PHOTO.x + PHOTO.w * 0.04), over = atY(PHOTO.y + PHOTO.h + 0.35);
  p.each(left, over, Math.ceil(NOTE.w * one), Math.ceil(NOTE.h * one), (v, x, y) => { let on = 0, c = 0; for (let e = 0; e < 4; e++) { const i = Math.floor((x + (e & 1 ? 0.75 : 0.25) - left) / one), j = Math.floor((y + (e & 2 ? 0.75 : 0.25) - over) / one), o = i >= 0 && j >= 0 && i < NOTE.w && j < NOTE.h ? words[j * W + i]! : 0; if (o) { on++; c = o; } } return on > (one < 1.5 ? 0 : 1) ? c : v; });
  // its picture: all of the hall, smaller. Each dot has one clear colour of the hall (the director: mixed colours were a blur)
  const f = W / (PHOTO.w * s), dark = abgr(DARK_PHOTO), white = abgr('#fff4e0'), last = n ? BREAK.lights[n - 1]! : -9, hot = Math.round((n < 3 ? 8 : 3) * clamp01(1 - (t - last) / 0.09)), d = Math.round(32 * ready), src = k.a.dots;
  for (let y = Math.max(0, Y); y < Math.min(H, Y + h); y++) { const b = (y + 0.5 - y0) * f; for (let x = Math.max(0, X); x < Math.min(W, X + w); x++) { const a = (x + 0.5 - x0) * f; let c = !n ? dark : reduced(src, W, H, a, b, f, NOTHING); if (d < 32) c = blend(dark, c, d); p.dots[y * W + x] = hot ? blend(c, white, hot) : c; } }
  shine();
}

/** All of it. */
export function lane(k: Kit, p: Hand, t: number) { if (t < THERE) photo(k, p, t); else if (t < FAIL - 1e-3) walk(k, p, t); else if (t < OPEN) opens(k, p, t); else letter(k, p, t); }
function warm(k: Kit) { warmHall(k.a); if (!paper) { away = awayFrom(); letterPage(k.a); paper = k.a.dots.slice(); } }
export const LANE: Part = { from: FROM, to: TO, warm, shots: [{ at: FROM, name: 'lane', draw: (k, q) => lane(k, k.page, q.t) }] };
