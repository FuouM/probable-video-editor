// The hall of curtains of pre-chorus 1 ("Sleep", _sleep-lane.ts): tall windows with a thin cloth from the ceiling to the floor. The sun is
// behind it, so the walls are in the shade. The shadows on the cloth are the sprite of Rin, in the same dots as she has (the director). They are one
// story: two girls play, they have one umbrella, one pushes the other on a swing, Rin hides a letter behind her back, and the other one goes away. In front of the last
// window it is night.
import { abgr, blend } from '@pve/engine/dotpage';
import type { Rows } from './_hand';
import { anchorsOf, pixelRin, PIXEL_H, PIXEL_W, strideOf, type PixelPose } from './_pixel-rin';
import { ACTS } from './_pixel-rin-acts';
import { lighted, veil } from '@pve/engine/dotlight';
import { otherPose } from './_sleep-other';
import { BEAT, H, W, bayer, clamp01, held, lerp, mix, ramp, type Hand, type Kit } from './_sleep-kit';

/** One window with its half of the walls next to it. The cloth starts at CLOTH.x of it. */
export const BAY = 120, FLOOR = 118;
const CLOTH = { x: 12, w: 96, top: 14 } as const, MID = CLOTH.x + CLOTH.w / 2, LONG = BAY * 7, inks = (...c: string[]) => c.map(abgr);
/** Where the night starts: at the pillar in front of the fifth window. */
const NIGHT_AT = BAY * 4;

// ---- the walls and the floor, which never change -------------------------------------------------------------------------------------
const WOOD = inks('#3c2028', '#5c3430', '#7c4838', '#9c6040', '#c0804c'), BOARDS = inks('#7c4634', '#87503a', '#925a3e', '#5c3230'), SUN = inks('#f8d088', '#ffe0a0', '#ffecb8');
/** How much sun a dot of the floor gets, 0 to 1: the window lies on it, slanted to the left, with its bars and its round top. */
function sunOn(x: number, d: number): number {
  const c = MID - 2 - d * 0.6, half = 33 + d * 0.1, u = (x - c) / half, end = d < 34 ? 1 : Math.sqrt(Math.max(0, 1 - ((d - 34) / 17) ** 2)); if (d < 4 || Math.abs(u) > end || Math.abs(x - c) < 1.2 || Math.abs(d - 16) < 0.8 || Math.abs(d - 33) < 0.8) return 0; return 1;
}
let page: Uint32Array | null = null;
function build(p: Hand): Uint32Array {
  const out = new Uint32Array(LONG * H), wood = (n: number) => WOOD[Math.max(0, Math.min(4, n))]!;
  for (let y = 0; y < H; y++) for (let X = 0; X < LONG; X++) {
    const x = X % BAY; let c: number;
    if (y >= FLOOR) { // boards that go to us, all with one slant, because the view goes along the wall
      const d = y - FLOOR, a = X + d * 0.3, n = Math.floor(a / 13), seam = a / 13 - n < 0.08, cross = (Math.floor(d * 0.9 + ((n * 37) % 23)) % 23) === 0 && d > 4; c = seam || cross ? BOARDS[3]! : BOARDS[((n * 7) % 3 + 3) % 3]!; if (d < 2) c = WOOD[0]!; else if (sunOn(x, d)) c = SUN[seam || cross ? 0 : ((n * 7) % 3 + 3) % 3 === 1 ? 2 : 1]!;
    } else if (y < 9) c = y === 8 ? wood(0) : y === 7 ? wood(3) : y > 3 ? (Math.floor(X / 4) & 1 ? wood(1) : wood(2)) : y === 3 ? wood(3) : wood(1);
    else { // the pillar between two windows, with its grooves, its head and its foot
      const q = x < BAY / 2 ? x : x - BAY, foot = y > FLOOR - 12, head = y < 20, a = Math.abs(q); c = a > 11 ? wood(0) : foot || head ? (y === FLOOR - 12 || y === 19 ? wood(4) : y === FLOOR - 1 ? wood(0) : a > 10 ? wood(1) : wood(2)) : a > 8 ? wood(1) : a === 8 ? wood(q < 0 ? 3 : 1) : (q + 8) % 4 === 0 ? wood(1) : q < -2 ? wood(3) : wood(2);
    }
    out[y * LONG + X] = c;
  }
  // a small lamp of glass on each pillar. They are off, it is afternoon
  for (let b = 1; b < 7; b++) { p.dots.fill(0); const x = 40; p.rect(x - 1, 58, 3, 12, '#3c2028'); p.rect(x - 1, 58, 2, 11, '#c8944c'); p.path([[x, 66], [x + 1, 70], [x, 72]], '#c8944c'); p.blob(x, 53, 5, 6, '#3c2028', 1, 0.004, false); p.blob(x, 53, 4, 5, '#d8b088', 1, 0.004, false); p.rect(x - 2, 50, 2, 3, '#fff0cc'); p.rect(x - 3, 58, 7, 2, '#8c5c38'); for (let y = 40; y < 80; y++) for (let i = 30; i < 50; i++) { const v = p.dots[y * W + i]!; if (v) out[y * LONG + b * BAY + i - 40] = v; } }
  return out;
}

// ---- the shadows ------------------------------------------------------------------------------------------------------------------------
/** What is on one cloth: 0 to 8 for each dot. */
const shade = new Uint8Array(CLOTH.w * H);
const mark = (x: number, y: number, v: number) => { if (x >= 0 && x < CLOTH.w && y >= 0 && y < H) shade[y * CLOTH.w + x] = v; };
function box(x: number, y: number, w: number, h: number, v = 8) { const X = Math.round(x), Y = Math.round(y); for (let b = Y; b < Y + h; b++) for (let a = X; a < X + w; a++) mark(a, b, v); }
function line(x0: number, y0: number, x1: number, y1: number, v = 8) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) mark(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), v); }
function stamp(rows: Rows, x: number, y: number, flip = false) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') mark(Math.round(x) + (flip ? r.length - 1 - i : i), Math.round(y) + j, Number(r[i])); }); }
/** How dark each ink of Rin is as a shadow: the line round her is the darkest, and her face lets the most light through. */
const DARK: Readonly<Record<string, number>> = { o: 8, h: 5, H: 7, D: 7, l: 4, b: 3, B: 5, w: 4, q: 7, u: 4, Q: 7, s: 3, S: 4, x: 5, E: 7, e: 6, z: 3, n: 5, y: 5, t: 6 };
const girls = new Map<string, Uint8Array>();
/** The sprite of Rin as a shadow, or that of the inner self: she is the other girl of the story. */
function sprite(pose: PixelPose, friend: boolean): Uint8Array {
  const key = `${friend} ${JSON.stringify(pose)}`; let g = girls.get(key); if (g) return g;
  const rows = pixelRin(friend ? otherPose({ ...pose, bare: true }) : pose); g = new Uint8Array(PIXEL_W * PIXEL_H);
  for (let y = 0; y < PIXEL_H; y++) for (let x = 0; x < PIXEL_W; x++) { const c = rows[y]![x]!; if (c !== '.' && c !== ' ') g[y * PIXEL_W + x] = DARK[c] ?? 7; }
  if (girls.size > 400) girls.clear(); girls.set(key, g); return g;
}
function figure(pose: PixelPose, x: number, y: number, friend = false) { const g = sprite(pose, friend), x0 = Math.round(x) - (PIXEL_W >> 1), y0 = Math.round(y) - PIXEL_H + 1; for (let j = 0; j < PIXEL_H; j++) for (let i = 0; i < PIXEL_W; i++) { const v = g[j * PIXEL_W + i]!; if (v) mark(x0 + i, y0 + j, v); } }

const LEAF: readonly Rows[] = [['.33..', '34433', '.333.'], ['..33.', '33443', '.333.'], ['.3.', '343', '343', '.3.']], TUFT: Rows = ['...3333....', '.33444333..', '3344333443.', '33333344333', '.344333333.', '..33.3333..'];
/** A tree behind the window: its trunk stands at one side, and its branch goes over the top with leaves. The leaves move with the wind, a dot at a time. */
function tree(t: number, seed: number, right: boolean, trunk = true) {
  const X = (x: number, w = 1) => (right ? CLOTH.w - x - w : x); if (trunk) for (let y = 24; y < FLOOR + 2; y++) { const w = 7 + (y > 108 ? Math.round((y - 108) / 3) : 0), x = 13 + Math.round(Math.sin(y * 0.07 + seed) * 1.5) - (w >> 1); box(X(x, w), y, w, 1, 3); if ((y + seed) % 7 < 4) box(X(x + 2), y, 1, 1, 4); }
  for (let i = 0; i < 62; i++) box(X(12 + i, 1), 37 - Math.round(i * 0.12 - Math.sin(i * 0.13) * 2), 1, i < 24 ? 3 : i < 46 ? 2 : 1, 4);
  for (let i = 0; i < 8; i++) { const x = 6 + ((i * 23 + seed * 5) % 62), y = 21 + ((i * 7 + seed * 3) % 9), s = Math.round(Math.sin(held(t, 6) * 1.1 + i * 0.9 + seed)); stamp(TUFT, X(x + s, 11), y, right); }
  for (let i = 0; i < 9; i++) { const x = 16 + ((i * 17 + seed * 11) % 56), y = 36 + ((i * 5 + seed) % 8), s = Math.round(Math.sin(held(t, 6) * 1.4 + i * 1.7) * 0.8), l = LEAF[(i + seed) % 3]!; stamp(l, X(x + s, l[0]!.length), y, i % 2 > 0); }
  // one leaf that falls
  const u = (t * 0.16 + seed * 0.37) % 1, l = LEAF[Math.floor(t * 3 + seed) % 3]!; stamp(l, X(34 + 22 * u + Math.sin(u * 16) * 6, l[0]!.length), 44 + u * 72);
}
const FEET = FLOOR, WALK = ACTS.walk.cels.map((c) => c.pose), STEPS = WALK.map((c, i) => strideOf(WALK[(i + WALK.length - 1) % WALK.length]!, c));
/** She goes away in line 10, with two steps on each beat. */
const GOES = 61.09091, wentOff = (n: number) => { let x = 0; for (let i = 1; i <= n; i++) x += STEPS[i % WALK.length]!; return x; };
const onBeat = (t: number) => (t / BEAT + 1e-4) % 1 < 0.4, both = <T,>(v: T): readonly [T, T] => [v, v];
/** Where a hand of a figure is on the cloth. */
const handOf = (pose: PixelPose, x: number, y: number, n: 0 | 1 = 0) => { const [a, b] = anchorsOf(pose).hands[n]; return [Math.round(x) + a, Math.round(y) + b] as const; };
/** The umbrella of the two, open: its cloth lets some light through, and its ribs and its edge are dark. `r` is half of its width. */
const TOP = 61, RIM = 74, WIDE = 26;
/** The row of the cloth of the umbrella at `x` dots from its pole. */
const roofAt = (x: number) => TOP + Math.round((RIM - TOP) * (1 - Math.sqrt(Math.max(0, 1 - (x / (WIDE + 0.5)) ** 2))));
function umbrella(X: number, hand: number) {
  for (let x = -WIDE; x <= WIDE; x++) { const y0 = roofAt(x), u = (Math.abs(x) % 13) / 13, y1 = RIM + 1 - Math.round(2.4 * Math.sin(Math.PI * u)); for (let y = y0; y <= y1; y++) mark(X + x, y, y === y0 || y === y1 || Math.abs(x) === WIDE ? 8 : 5); }
  for (const s of [-1, 0, 1]) for (let i = 0; i <= 40; i++) { const u = i / 40, x = Math.round(s * 13 * Math.sin(u * 1.5708)), y = Math.round(lerp(TOP, RIM, 1 - Math.cos(u * 1.5708))); mark(X + x, y, 8); }
  box(X, TOP - 3, 1, 3, 8); box(X, RIM - 1, 1, hand + 5 - RIM, 8); box(X - 2, hand + 4, 3, 1, 8); mark(X - 2, hand + 3, 8);
}
/** Rain behind the window. It stops on the umbrella, jumps off it, and runs from its two ends. */
function rain(t: number, X: number) {
  for (let i = 0; i < 84; i++) {
    const long = 100, y = 20 + ((i * 37.7 + t * 170) % long), x = ((i * 41.3 + Math.floor((i * 37.7 + t * 170) / long) * 29) % 112) - (y - 20) * 0.14, d = Math.round(x) - X, over = Math.abs(d) <= WIDE, end = over ? roofAt(d) : FEET + 1;
    for (let q = 0; q < 6; q++) if (y + q < end) mark(Math.round(x), Math.round(y) + q, 5); if (y + 6 >= end && y < end + 5) { const n = y + 6 - end > 5 ? 2 : 1; mark(Math.round(x) - n, end - n, 6); mark(Math.round(x) + n, end - n, 6); }
  }
  for (const s of [-1, 1]) for (const o of [0, 0.5]) { const u = (t * 1.375 + o + (s > 0 ? 0.25 : 0)) % 1, y = RIM + 2 + u * u * (FEET - RIM - 2); box(X + s * WIDE, y, 1, 2, 7); if (u > 0.93) for (const q of [-2, 2]) mark(X + s * WIDE + q, FEET - 2, 6); }
}
/** The letter: its flap, and the heart that closes it. */
const LETTER: Rows = ['8888888888888', '8844444444488', '8484444444848', '8448474748448', '8444877784448', '8444447444448', '8444444444448', '8444444444448', '8888888888888'];
const STORY: readonly ((t: number) => void)[] = [
  // a game with their hands: they meet high, and then low, one time on each beat
  (t) => { const n = Math.floor(t / BEAT + 1e-6), u = t / BEAT - n, high = (n & 1) === 0, hands = both(u < 0.2 ? [1, 6, high ? -3 : 1] as const : [1, 10, high ? -7 : 2] as const), bob = u < 0.2 ? 1 : 0; tree(t, 1, true); figure({ way: 2, reach: hands, sink: bob, eyes: 'happy' }, 28, FEET); figure({ way: 6, reach: hands, sink: bob, eyes: 'happy' }, 50, FEET, true); },
  // rain, and one umbrella over the two (the director). Rin holds it with both hands, and the other one puts her hand out for the drops
  (t) => {
    const a = onBeat(t) ? 1 : 0, me: PixelPose = { way: 2, reach: both([1, 9, 1] as const), sink: a, eyes: 'happy' }, [hx, hy] = handOf(me, 36, FEET); tree(t, 6, true); rain(t, hx);
    figure({ way: 2, reach: [[1, 10, -2], null], sink: a, nod: -1 }, 60, FEET, true); umbrella(hx, hy); figure(me, 36, FEET);
  },
  // Rin is on the swing, and the other one pushes her
  (t) => { const w = Math.sin(t * 2.4), on = Math.cos(t * 2.4), x = Math.round(58 + 13 * w), y = FEET - 3 - Math.round(5 * w * w), shin = on > 0.3 ? 46 : on < -0.3 ? 104 : 78; tree(t, 4, false); figure({ way: 2, reach: both(w < -0.35 ? [2, 10, 1] as const : [2, 7, 4] as const), lean: w < -0.35 ? 1 : 0 }, 25, FEET, true); const me: PixelPose = { way: 2, air: 11, legs: both([84, shin, 'hang'] as const), reach: both([2, 5, -3] as const), eyes: 'happy', hair: on > 0.3 ? -1 : on < -0.3 ? 1 : 0 }, [hx, hy] = handOf(me, x, y); figure(me, x, y); for (const q of [0, 1]) line(57 + q * 3, 33, hx + q, hy, 7); for (const q of [0, 1]) line(hx + q, hy, x + 5 - q, y - 14, 8); box(x - 6, y - 14, 13, 2, 8); },
  // Rin hides a letter behind her back, and holds it with both hands (the director). The other one looks out for something else
  (t) => { const a = Math.floor(t * 1.4) % 2, me: PixelPose = { way: 2, reach: both([1, -8, 7] as const), nod: 1, sink: a }, [hx, hy] = handOf(me, 40, FEET); tree(t, 7, true); stamp(LETTER, hx - 11, hy - 5); figure(me, 40, FEET); figure({ way: 2, nod: -1, sink: 1 - a }, 66, FEET, true); },
  // she goes away, out of the window
  (t) => { const n = Math.max(0, Math.floor((t - GOES) / (BEAT / 4) + 1e-6)); tree(t, 9, false); figure(t < GOES ? { way: 2, nod: 1, sink: Math.floor(t * 1.4) % 2 } : { ...WALK[n % WALK.length]!, way: 2, nod: 1 }, 52 + wentOff(n), FEET, true); },
  (t) => tree(t, 12, true),
];

/** Line 8 is shadow on the cloth of the first two windows (the director): its rows, by the kana that they start with. */
const WRITTEN = [{ window: 0, from: 0, to: 3, x: 54, y: 48 }, { window: 0, from: 3, to: 6, x: 54, y: 66 }, { window: 1, from: 6, to: 9, x: 48, y: 31 }, { window: 1, from: 9, to: 14, x: 48, y: 48 }] as const;
function written(k: Kit, t: number, window: number) {
  const all = k.kana(8), away = ramp(t, 58, 58.8); if (away >= 1) return;
  for (const row of WRITTEN) if (row.window === window) for (let i = row.from; i < row.to; i++) {
    const c = all[i]!, s = t - c.at; if (s < -0.017) continue; const g = k.glyph(c.ch), v = Math.round(8 * Math.min(ramp(s, -0.05, 0.1), 1 - away)), x = Math.round(row.x + (i - (row.from + row.to - 1) / 2) * (row.to - row.from > 3 ? 15 : 17) - g.w / 2), y = Math.round(row.y - g.h / 2) - Math.round(3 * Math.sin(Math.PI * ramp(s, 0, 0.17)));
    if (v) for (const [m, n] of g.at) mark(x + m, y + n, v);
  }
}

// ---- the cloth ------------------------------------------------------------------------------------------------------------------------------
const SHEER = inks('#a4643c', '#bc7c44', '#d49c58', '#e8bc74', '#f4d490', '#fae6b0', '#fef4d0', '#fffcec'), DIM = abgr('#6c3028');
/** How bright the window behind the cloth is at a dot of it: the round top, and the bars. */
function pane(i: number, y: number): number { const x = Math.abs(i - CLOTH.w / 2 + 0.5), edge = y < 48 ? 36 * Math.sqrt(Math.max(0, 1 - ((48 - y) / 26) ** 2)) : 36; return clamp01((edge - x) / 5 + 0.5) * (x < 1.6 || Math.abs(y - 48) < 1.1 || Math.abs(y - 82) < 1.1 ? 0.55 : 1); }
const PANES = Float32Array.from({ length: CLOTH.w * H }, (_, n) => pane(n % CLOTH.w, (n / CLOTH.w) | 0));
/** The wind in the cloth of window `b`, 0 to 1. It is slow, it goes from window to window, and it does not know the drums (the director). */
const windAt = (t: number, b: number) => 0.5 + 0.32 * Math.sin(t * 0.9 - b * 0.8) + 0.18 * Math.sin(t * 0.53 - b * 1.3 + 2);
/** The hall with its cloths and the words on them, `view` dots from its start. `over` (0 to 1) is how much more light there is. */
export function hall(k: Kit, p: Hand, t: number, view: number, over: number) {
  const v = Math.floor(view); for (let y = 0; y < H; y++) { const r = y * LONG, a = Math.min(W, LONG - v); p.dots.set(page!.subarray(r + v, r + v + a), y * W); }
  for (let b = Math.floor(v / BAY); b * BAY - v < W && b < STORY.length; b++) {
    const x0 = b * BAY + CLOTH.x - v; if (x0 + CLOTH.w < 0) continue; shade.fill(0); STORY[b]!(t); written(k, t, b); const wind = windAt(t, b);
    for (let i = 0; i < CLOTH.w; i++) {
      const X = x0 + i; if (X < 0 || X >= W) continue; const u = i / CLOTH.w, seam = Math.abs(i - CLOTH.w / 2 + 0.5) < 1, wave = Math.sin(i * 0.62 + 0.9 * Math.sin(i * 0.11 + b) + Math.sin(t * 0.8 + b + u * 4) * 0.6), fold = wave + 0.4 * Math.sin(i * 1.31 + b * 2 - t * 0.7), foot = FLOOR + 1 + Math.round(Math.sin(u * 9 - t * 2 + b) * (0.4 + wind * 1.4) + (wave > 0.3 ? 1 : 0));
      for (let y = CLOTH.top; y <= foot; y++) {
        const deep = (y - CLOTH.top) / (FLOOR - CLOTH.top), move = fold * deep * (0.5 + wind * 0.9), a = Math.max(0, Math.min(CLOTH.w - 1, Math.round(i + move))), n = y * CLOTH.w + a, m = y * CLOTH.w + Math.max(0, Math.min(CLOTH.w - 1, i + Math.round(fold * deep * wind * 0.45))), light = 1.1 + PANES[n]! * 3.7 + fold * (0.75 - 0.2 * PANES[n]!) + over * 0.7 - (y < 19 ? (19 - y) * 0.3 : 0) - (seam ? 1.2 : 0) - (y > foot - 2 ? 1.5 : 0);
        let c = SHEER[Math.max(0, Math.min(7, Math.floor(light + 0.35 + 0.3 * bayer(X, y))))]!; const s = shade[m]!; if (s) c = blend(c, DIM, Math.round(s * 3.1)); p.dots[y * W + X] = c;
      }
    }
    // the rod with its rings
    p.rect(x0 - 3, CLOTH.top - 2, CLOTH.w + 6, 3, '#5c3430'); p.rect(x0 - 3, CLOTH.top - 2, CLOTH.w + 6, 1, '#e0a45c'); for (const x of [x0 - 5, x0 + CLOTH.w + 2]) { p.rect(x, CLOTH.top - 3, 4, 5, '#c8944c'); p.dot(x + 1, CLOTH.top - 2, '#fff0cc'); } for (let i = 4; i < CLOTH.w; i += 8) p.rect(x0 + i, CLOTH.top - 2, 2, 4, '#f0c078');
  }
  // the floor has wax on it: it shows the cloth over it, weakly
  for (let y = FLOOR + 2; y < FLOOR + 40; y++) { const from = (2 * FLOOR - y) * W, k = Math.round(9 * (1 - (y - FLOOR) / 40)); if (k) for (let x = 0; x < W; x++) p.dots[y * W + x] = blend(p.dots[y * W + x]!, p.dots[from + x]!, k); }
  // the air in the light: flat beams from each window to the floor
  const warm = abgr('#ffc468'); {
    const { dots } = p, bright = 0.13 + 0.16 * over;
    p.bands(0, 30, W, H - 30, (o, x0, x1, y) => {
      for (let x = x0; x < x1; x++) {
        // how far it is from the middle of its window. (This is the rest of a division, and `%` is slow for a number like this)
        const at = x + v + (y - 60) * 0.6 - MID, r = at - Math.trunc(at / BAY) * BAY + BAY * 1.5, a = (r >= BAY * 2 ? r - BAY * 2 : r >= BAY ? r - BAY : r) - BAY / 2;
        const k = bright * clamp01(1.5 - Math.abs(a) / 26);
        if (k > 0.003) dots[o + x] = lighted(dots[o + x]!, warm, k, x, y);
      }
    });
  }
  if (over > 0) veil(p, 0, FLOOR + 4, W, 52, '#fff8dc', (x, y) => 0.5 * over * sunOn((((x + v) % BAY) + BAY) % BAY, y - FLOOR));
}

// ---- the night ---------------------------------------------------------------------------------------------------------------------------------
const TONES = [[0, '#0e1036'], [0.3, '#222a66'], [0.55, '#3c54a4'], [0.8, '#7c9ae4'], [1, '#dceaff']] as const, nights = new Map<number, number>();
/** A colour of the afternoon in the light of the moon. */
function atNight(v: number): number {
  let c = nights.get(v); if (c === undefined) { const l = ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 255, i = Math.max(1, TONES.findIndex(([at]) => at >= l)), [a, from] = TONES[i - 1]!, [b, to] = TONES[i]!; if (nights.size > 20000) nights.clear(); nights.set(v, (c = abgr(mix(from, to, (l - a) / (b - a))))); } return c;
}
/** How much night there is at a place of the page, 0 to 1 in ten steps. */
export const nightAt = (view: number, x: number) => Math.round(10 * clamp01((x + view - NIGHT_AT + 22) / 46)) / 10;
export function night(p: Hand, view: number) { const from = Math.max(0, Math.floor(NIGHT_AT - 24 - view)); for (let x = from; x < W; x++) { const n = Math.round(32 * nightAt(view, x)); if (n) for (let i = x; i < W * H; i += W) p.dots[i] = blend(p.dots[i]!, atNight(p.dots[i]!), n); } }
export const warmHall = (p: Hand) => { page ??= build(p); };
/** Song time in small steps, for the motes of dust. */
export const dust = (p: Hand, t: number, view: number, at: (i: number, n: number) => number) => { for (let i = 0; i < 50; i++) { const y = 24 + (((at(i, 1) * 130 - t * (2 + at(i, 2) * 3)) % 130) + 130) % 130, x = (((at(i, 3) * W * 1.2 - view * (0.8 + at(i, 4) * 0.5) + Math.sin(t + i) * 3) % (W * 1.2)) + W * 1.2) % (W * 1.2); p.dot(x, y, Math.sin(held(t, 12) * 2 + i) > 0.2 ? '#fffdf0' : '#ffd890'); } };
