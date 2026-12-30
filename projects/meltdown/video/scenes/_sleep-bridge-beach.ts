// The last level of the bridge of "Sleep" (_sleep-bridge-view.ts): a night beach where televisions come ashore. The same code draws it two times:
// all of it in dots of 1, and the part round the first television in dots of 1/3, so a thing has the same place and shape in both.
// Until 210.5 each television has its own programme. From "allegro" on they are one screen: one wave goes through all of them (the director).
import { inDepth } from '@pve/engine/dotdepth';
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { LIGHT, fades, lighted } from '@pve/engine/dotlight';
import { H, W, bayer, clamp01, dither, hash, held, mix, ramp, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { smallSheep } from './_sleep-bridge-studio';
import { AGAIN, AIR, ALLEGRO, BEACH, HEAVY, LAUGHS, NEAR, OFF, SHORE, TO_BEACH, WORDS, blow, paint, passed, swell } from './_sleep-bridge-view';
import { BLADE, KEY, REACHES, asideOf, deepOf, glassOf, onBlade, ornament, pill, roundOf, telly, turnedBy, wheel, wheelOf, type Tv } from './_sleep-bridge-tv';
import { Pen, channel } from './_sleep-noise-things';
import { english } from './_sleep-type';

// ---- the televisions ----------------------------------------------------------------------------------------------------------
const HERO = 6;
const TVS: readonly Tv[] = [
  { x: -39, y: 57, w: 34, h: 29, kind: 2, c: '#3c8c8c', ch: 9, tilt: 0.07, chain: true, sunk: 3, top: [['crab', 0.6]] }, { x: 0, y: 39, w: 31, h: 24, kind: 1, c: '#d88ca0', ch: 11, tilt: -0.05, up: true, top: [['gull', 0.52]] }, { x: -6, y: 65, w: 42, h: 32, kind: 0, c: '#7c64b0', ch: 6, chain: true, sunk: 2, under: true },
  { x: 198, y: 34, w: 33, h: 26, kind: 1, c: '#d8a048', ch: 8, tilt: 0.06, up: true, top: [['vase', 0.3], ['bear', 0.72]] }, { x: 194, y: 62, w: 42, h: 33, kind: 2, c: '#c85058', ch: 9, chain: true, sunk: 2, under: true }, { x: 134, y: 186, w: 38, h: 35, kind: 3, c: '#f0dcb8', ch: 10, tilt: 0.1 },
  { x: 62, y: 36, w: 76, h: 57, kind: 0, c: '#a4643c', ch: -1, chain: true, sunk: 2, top: [['photo', 0.11], ['daruma', 0.82]] },
  { x: 145, y: 56, w: 44, h: 35, kind: 0, c: '#d8c8a0', ch: 7, chain: true, sunk: 2, on: 'star', top: [['neko', 0.83]] }, { x: 240, y: 51, w: 41, h: 31, kind: 0, c: '#3c8c8c', ch: 2, tilt: -0.07, chain: true, rock: true, on: 'weed', top: [['kokeshi', 0.87]] }, { x: 304, y: 62, w: 46, h: 37, kind: 0, c: '#a4643c', ch: 9, tilt: 0.08, chain: true, sunk: 5, top: [['robot', 0.83]] }, { x: 354, y: 55, w: 33, h: 30, kind: 1, c: '#7c64b0', ch: 8, tilt: -0.06, chain: true, sunk: 3, under: true },
  { x: 2, y: 104, w: 30, h: 25, kind: 1, c: '#c85058', ch: 13, tilt: -0.14, sunk: 6, top: [['tapes', 0.52]] }, { x: 229, y: 105, w: 31, h: 26, kind: 3, c: '#e88c64', ch: 14, tilt: 0.14, sunk: 7 }, { x: -46, y: 139, w: 66, h: 50, kind: 0, c: '#3c8c8c', ch: 12, tilt: 0.05, sunk: 6, top: [['cactus', 0.84]] }, { x: 284, y: 138, w: 68, h: 50, kind: 2, c: '#d8a048', ch: 3, tilt: -0.05, sunk: 6, top: [['globe', 0.24], ['radio', 0.62]] },
  // these come into the picture at the end
  { x: -82, y: 63, w: 40, h: 31, kind: 0, c: '#c85058', ch: 10, tilt: -0.05, chain: true, sunk: 3, under: true }, { x: 392, y: 63, w: 41, h: 34, kind: 3, c: '#f0dcb8', ch: 9, tilt: 0.05, chain: true, sunk: 4 }, { x: 358, y: 27, w: 28, h: 25, kind: 1, c: '#c85058', ch: 11, tilt: 0.08, up: true, top: [['matryoshka', 0.5]] }, { x: -74, y: 38, w: 28, h: 23, kind: 1, c: '#d8a048', ch: 8, tilt: 0.04, up: true, top: [['letter', 0.5]] },
  { x: -78, y: 109, w: 36, h: 30, kind: 3, c: '#8cc4b8', ch: 7, tilt: 0.12, sunk: 7 }, { x: 354, y: 108, w: 38, h: 32, kind: 0, c: '#d88ca0', ch: 6, tilt: 0.1, sunk: 7, top: [['duck', 0.84]] }, { x: 46, y: 185, w: 48, h: 40, kind: 1, c: '#d88ca0', ch: 9, tilt: 0.06, top: [['alarm', 0.28], ['teapot', 0.7]] }, { x: 206, y: 188, w: 60, h: 46, kind: 0, c: '#7c64b0', ch: 11, tilt: -0.04, top: [['pinwheel', 0.84]] },
];
/** Where the wheel of the pinwheel is on the beach, and the foot of its television. */
const WHEEL = (() => { const v = TVS.find((q) => wheelOf(q))!, [x, y] = wheelOf(v)!; return { x: v.x + x, y: v.y + y + (v.tilt ?? 0) * (x - v.w / 2), foot: v.y + v.h - (v.sunk ?? 0) }; })();
/** The ones that still come over the sea, far to near: they drift to the shore. They are in the two gaps of the row on the shore, so that no other one hides them (the director). */
const AFLOAT = [{ x: 52, y: 46, w: 8, h: 6, ch: 11 }, { x: 290, y: 46, w: 8, h: 6, ch: 0 }, { x: 44, y: 61, w: 15, h: 12, ch: 10 }, { x: 283, y: 60, w: 15, h: 12, ch: 1 }] as const;
const KEYED = abgr(KEY), TUBE = abgr('#101830');
/** Small programmes with a clear shape, in dots of the glass. The others come from `channel`. */
function small(q: Pen, w: number, h: number, ch: number, t: number): boolean {
  const two = Math.floor(t * 4) % 2, m = Math.round(w / 2);
  if (ch === 10) { // a bowl of noodles that steams
    q.rect(0, 0, w, h, '#c8584c'); q.rect(0, h - 4, w, 4, '#8c3c48'); const y = Math.round(h * 0.52), r = Math.round(Math.min(w * 0.36, h * 0.5)); for (const s of [-1, 0, 1]) for (let j = 0; j < y - 3; j++) if ((j + Math.floor(t * 5) + s * 2 + 60) % 6 < 4) q.rect(m + s * 4 + Math.round(Math.sin(j * 0.8 + held(t, 6) * 2 + s)), y - 3 - j, 1, 1, '#f8c4ac');
    for (let j = 0; j < r * 0.8; j++) { const a = Math.sqrt(1 - (j / (r * 0.86)) ** 2) * r; q.rect(m - a, y + j, a * 2, 1, j > r * 0.5 ? '#d8c8d8' : '#fff4e4'); } q.rect(m - r, y - 2, r * 2, 2, '#ffd878'); q.rect(m - r - 1, y, r * 2 + 2, 1, '#5c7cc0'); q.rect(m - r + 2, y - 3, 3, 2, '#fffaf0'); q.rect(m - r + 3, y - 3, 1, 1, '#f89c40'); q.rect(m + 1, y - 4, 3, 3, '#3c7c5c'); q.line(m + 2, y - 1, m + r + 3, y - r * 0.8, '#5c3040', 1); q.line(m + 4, y - 1, m + r + 4, y - r * 0.55, '#5c3040', 1); return true;
  }
  if (ch === 13) { // a night train on a bridge
    q.rect(0, 0, w, h, '#4c4494'); q.rect(0, h * 0.42, w, h, '#8c60a8'); q.disc(5, 4, 2, '#fff0c0'); const y = Math.round(h * 0.55), s = held(t, 10); for (let i = 0; i < 6; i++) q.rect(((((i * 7 - s * 5) % (w + 8)) + w + 8) % (w + 8)) - 4, y - 5 - hash(i, 81) * 4, 5, 12, '#6c4c98'); q.rect(0, y + 5, w, 1, '#2c2458'); q.rect(0, y + 6, w, 1, '#c8a0d0'); for (let i = 0; i < 6; i++) q.rect(((((i * 6 - s * 12) % (w + 4)) + w + 4) % (w + 4)) - 2, y + 7, 1.5, h, '#2c2458');
    q.rect(1, y - 1, w - 5, 6, '#f4ece0'); q.rect(1, y + 3, w - 5, 1, '#e8604c'); q.rect(w - 4, y, 2, 5, '#f4ece0'); for (let x = 3; x < w - 6; x += 4) q.rect(x, y, 2.5, 2, '#ffe07c'); q.rect(w - 2, y + 3, 2, 1, '#fff8c0'); return true;
  }
  if (ch === 14) { // a rocket goes past a planet with a ring
    q.rect(0, 0, w, h, '#1c1c54'); for (let i = 0; i < 14; i++) q.rect((((hash(i, 82) * w - held(t, 10) * (1 + 3 * hash(i, 84))) % w) + w) % w, hash(i, 83) * h, 1, 1, i % 3 ? '#8c94e0' : '#ffffff'); q.disc(m + 5, h * 0.36, 3.4, '#f0a45c'); q.disc(m + 4.4, h * 0.32, 2.2, '#ffd08c'); q.line(m - 1, h * 0.36 + 2, m + 11, h * 0.36 - 2, '#ffe8b8', 0.67);
    const x = m - 3, y = Math.round(h * 0.66) + two; pill(q, x - 5, y - 2, 9, 4, 1.8, '#f4f4ff'); q.poly([[x + 3, y - 2], [x + 7, y], [x + 3, y + 2]], '#e8506c'); q.disc(x + 0.5, y, 1.1, '#5cb8e8'); for (const s of [-1, 1]) q.poly([[x - 5, y + s * 1.4], [x - 2, y + s * 1.6], [x - 6, y + s * 3.6]], '#e8506c'); q.poly([[x - 5, y - 1.4], [x - 9 - two * 2, y], [x - 5, y + 1.4]], '#ffc850'); return true;
  }
  if (ch === 2 || ch === 3 || ch === 12) { // the host again: the weather, stars, and a day with paper in the air
    const [sky, line] = ch === 2 ? ['#1c4c84', '#2c64a0'] : ch === 3 ? ['#3c4ca8', '#5c74cc'] : ['#285c94', '#3c74ac']; q.rect(0, 0, w, h, sky); for (let x = 3; x < w; x += 6) q.rect(x, 0, 1, h, line);
    if (ch === 2) { q.disc(w - 8, 7, 4, '#ffe89c'); q.disc(w - 6, 6, 3, sky); for (let i = 0; i < 3; i++) q.rect(w - 12 + i * 4, 14 + ((two + i) & 1), 1, 2, '#a8e8ff'); q.rect(w - 14, h - 9, 10, 3, '#6cd4a4'); q.rect(w - 10, h - 12, 5, 3, '#6cd4a4'); }
    else for (let i = 0; i < 16; i++) { const x = Math.floor(hash(i, 73) * w), y = Math.floor((hash(i, 74) * h + held(t, 8) * (3 + hash(i, 75) * 4)) % h); q.rect(x, y, ch === 3 ? 1 : 2, 1, ['#ff9cb0', '#ffe48c', '#8cf0d8', '#ffffff'][i % 4]!); }
    q.rect(0, h - 3, w, 3, '#1c3868'); const n = h > 34 ? 2 : 1; smallSheep(q.at(ch === 2 ? 2 : m - 8 * n, h - 1 - 16 * n - two * (ch === 12 ? 1 : 0), n), 0, 0, two * 2, !!two); return true;
  }
  return false;
}

// ---- the place -----------------------------------------------------------------------------------------------------------------------------
const SEA = 45, NIGHT = ['#0b0d2c', '#10143a', '#171b4c', '#23265f', '#363a7c', '#5058a0'].map(abgr), WET = ['#4c5ca8', '#33469a', '#263a84', '#1d2f6e', '#182858'].map(abgr), SANDS = ['#8c80bc', '#7468a4', '#5c5088', '#524780', '#473d74', '#3a3264', '#2c2652'].map(abgr);
/** Where the water ends. */
const shore = (x: number) => 86 + 4.5 * Math.sin(x * 0.021 + 0.9) + 1.6 * Math.sin(x * 0.07);
const tone = (l: readonly number[], v: number, X: number, Y: number) => { const a = Math.max(0, Math.min(l.length - 1.001, v)), n = Math.floor(a); return l[n + (dither(X, Y, (a - n - 0.5) * 2.4 + 0.5) ? 1 : 0)]!; };
/** The dunes (the director: improve them): long crests, one behind the other, farther apart near us. `rise` is how high each one waves, and `p` where its waves are. */
const DUNES = [{ y: 95, rise: 2.2, f: 0.031, p: 0.4 }, { y: 109, rise: 3.4, f: 0.024, p: 2.6 }, { y: 128, rise: 4.6, f: 0.019, p: 4.4 }, { y: 152, rise: 6, f: 0.016, p: 1.2 }, { y: 184, rise: 7, f: 0.014, p: 3.3 }] as const;
const crestAt = (k: number, x: number) => { const c = DUNES[k]!; return c.y + c.rise * (Math.sin(x * c.f + c.p) + 0.35 * Math.sin(x * c.f * 2.7 + c.p * 2)); }, /** A crest is not equally strong all along: it comes out of the flat sand and goes back into it. */ strong = (k: number, x: number) => 0.45 + 0.55 * Math.sin(x * 0.019 + k * 2.3);
/** How dark the sand is: 0 is the light on a crest, and 7 the darkest. A crest has the light on its near side, and the sand before the next one lies in its shade. */
function sandAt(x: number, y: number): number {
  const d = y - 84; let k = -1; while (k < DUNES.length - 1 && y >= crestAt(k + 1, x)) k++; let v = 2 + d / 32 + 0.2 * Math.sin(x * 0.03 + 2), lit = 0;
  if (k >= 0) { lit = Math.max(0, strong(k, x)) * Math.exp(-(y - crestAt(k, x)) / (4 + k * 1.6)); v -= 1.7 * lit + (lit > 0.5 && y - crestAt(k, x) < 1 ? 0.7 : 0); } if (k < DUNES.length - 1) v += 1.35 * Math.max(0, strong(k + 1, x)) * Math.exp(-(crestAt(k + 1, x) - y) / (3 + k * 1.2));
  // ripples of the wind lie on the side in the light, along the crest
  const c = k >= 0 ? crestAt(k, x) : 84, q = y - c; if (lit > 0.12 && q > 2 && Math.sin((q * 2.1) / (1 + k * 0.16) + 1.1 * Math.sin(x * 0.07 + k)) > 0.72 && Math.sin(x * 0.11 + q * 0.5 + k) > -0.35) v += 0.85; return v;
}
const sand = (x: number, y: number, X: number, Y: number) => tone(SANDS, sandAt(x, y), X, Y);
const ground = (x: number, y: number, X: number, Y: number) => (y < SEA ? tone(NIGHT, (Math.max(0, y + 44) / (SEA + 44)) ** 2.8 * 5, X, Y) : y < shore(x) ? tone(WET, (y - SEA) / 9, X, Y) : sand(x, y, X, Y));

/** Where the beach grass grows (and how many blades it has), and shells (0 and 1) and wood from the sea (2). */
const GRASS = [[51, 95, 7], [291, 96, 6], [191, 95, 5], [-14, 106, 7], [330, 101, 6], [116, 188, 8], [24, 150, 7], [274, 178, 8], [-60, 160, 7], [388, 150, 7]] as const, LEFT = [[153, 101, 0], [214, 101, 1], [262, 146, 1], [38, 148, 0], [126, 172, 2], [256, 190, 0], [36, 206, 1], [-30, 128, 2], [342, 130, 0], [318, 116, 1], [176, 203, 0], [100, 196, 1]] as const;
/** One size of the beach: `n` dots for one, and its corner. `own` says what is on each dot of `base`: 0 the ground, 1 to 200 the glass of a television, HEAP the sand before
 *  a television and the beach grass, where no water comes, and 255 a thing. */
const HEAP = 254;
interface Level { n: number; x: number; y: number; w: number; h: number; base: Uint32Array; own: Uint8Array; /** Where the television on a dot stands, or the one whose sand it is (`footOf`), and 0 where there is none. One on another one stands where that one does. Only `sets` has it. */ foot: Uint8Array; sea: { key: string; dots: Uint32Array }; /** Two dots of the beach over the first heap of sand in each column. No water comes in front of it. */ dry: Int32Array; /** How the light of each glass falls off on the ground round it. */ light: Map<number, Float32Array>; /** Where the water ends in each column with no wave (`shore`). */ beach?: Float64Array; /** The rows with a line of the grid that goes through all glasses. */ lined?: Uint8Array }
type Name = 'near' | 'beach' | 'sets';
/** The ground from near and from far, and all televisions. */
const levels = new Map<Name, Level>();
const MARGIN = 7;
/** The televisions have larger dots than their page: `DOT` x `DOT` for one (the director: with fine dots they did not go with the two). */
const DOT = 3, snap = (v: number) => Math.round(v / DOT) * DOT;
/** Makes the drawing at the upper left of a page `DOT` times as large. */
function grown(p: Hand, w: number, h: number) { const d = p.dots; for (let y = Math.min(H, h) - 1; y >= 0; y--) for (let x = Math.min(W, w) - 1; x >= 0; x--) d[y * W + x] = d[Math.floor(y / DOT) * W + Math.floor(x / DOT)]!; }
/** Where a television stands. One that stands nearer to us is before the others, with its sand. */
const footOf = (v: Tv) => v.y + v.h - (v.sunk ?? 0);
/** The television that `v` stands on. */
const lowerOf = (v: Tv) => TVS.findIndex((w) => w.under && Math.abs(w.y - v.y - v.h) < 9 && Math.abs(w.x + w.w / 2 - v.x - v.w / 2) < 12);
/** The room over a television on the scratch page, for its deep top. */
const ROOM = 16;
/** Where a dot of a television on the scratch page lands on a level. */
const drop = (v: Tv, L: Level, i: number) => snap((v.tilt ?? 0) * (Math.floor(i / DOT) * DOT + DOT / 2 - (MARGIN + v.w / 2) * L.n));
function build(k: Kit, name: Name): Level {
  let L = levels.get(name); if (L) return L; const sets = name === 'sets', n = name === 'beach' ? 1 : NEAR.n, at = name === 'near' ? NEAR : BEACH, w = at.w * n, h = at.h * n; L = { n, x: at.x, y: at.y, w, h, base: new Uint32Array(w * h), own: new Uint8Array(w * h), foot: new Uint8Array(sets ? w * h : 0), sea: { key: '', dots: new Uint32Array(sets ? 0 : w * h) }, dry: new Int32Array(w).fill(h), light: new Map() };
  const { base, own } = L; if (!sets) for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) base[Y * w + X] = ground(L.x + (X + 0.5) / n, L.y + (Y + 0.5) / n, X, Y);
  // a few stars, and shells on the sand
  const spot = (x: number, y: number, c: string, a = 1, dry = false) => { const X = Math.round((x - at.x) * n), Y = Math.round((y - at.y) * n); for (let j = 0; j < n; j++) for (let i = 0; i < Math.round(a * n); i++) if (X + i >= 0 && X + i < w && Y + j >= 0 && Y + j < h) { base[(Y + j) * w + X + i] = abgr(c); if (dry) own[(Y + j) * w + X + i] = HEAP; } };
  if (!sets) for (let i = 0; i < 130; i++) spot(-100 + hash(i, 151) * 520, -60 + hash(i, 152) ** 1.1 * 98, i % 4 ? '#5c68b0' : '#d8e0ff'); if (!sets) for (let i = 0; i < 130; i++) { const x = -100 + hash(i, 153) * 520, y = 98 + hash(i, 154) * 116; spot(x, y, i % 5 ? '#332c5c' : '#a094c8', 1 + (i & 1)); }
  /** The sand of a heap, `q` dots under its top: a light edge, the side in the light, and a soft shade at its foot. `full` is 0 where the heap goes into the flat sand. */
  const heaped = (q: number, full: number, x: number, y: number, X: number, Y: number) => (q < 1 && full > 0.8 ? abgr('#a094cc') : tone(SANDS, sandAt(x, y) - (1.9 * Math.exp(-q / 2.8) - 0.7 * Math.exp(-(((q - 8) / 3) ** 2))) * full + (q > 2 && full > 0.5 && Math.sin(q * 2.2 + 1.3 * Math.sin(x * 0.16)) > 0.8 ? 0.6 : 0), X, Y));
  /** A heap over the foot of a thing: its top at x is `top(x)`. */
  const heap = (x0: number, x1: number, y1: number, top: (x: number) => number, rock: boolean, stands: number, end = (_x: number) => y1) => { for (let X = Math.max(0, Math.round((x0 - at.x) * n)); X < Math.min(w, (x1 - at.x) * n); X++) { const x = at.x + ((sets ? Math.floor(X / DOT) * DOT + DOT / 2 : X + 0.5)) / n, Y0 = sets ? snap((top(x) - at.y) * n) : Math.round((top(x) - at.y) * n), Y1 = Math.round((end(x) - at.y) * n); for (let Y = Math.max(0, Y0); Y < Math.min(h, Y1); Y++) { const y = at.y + (Y + 0.5) / n, i = Y * w + X; const crest = rock && Y >= Y1 - n; base[i] = sets ? 0 : crest ? abgr('#8478b4') : rock ? (Y - Y0 < n ? abgr('#6c70b0') : Math.sin(x * 0.19 + 1.2 * Math.sin(y * 0.3)) > 0.25 ? abgr('#403e78') : abgr('#302e60')) : heaped((Y - Y0) / n, clamp01((y1 - top(x)) / 9), x, y, X, Y); own[i] = rock && !crest ? 255 : HEAP; if (sets) L!.foot[i] = stands; } } };
  const scratch = k.b; for (const { id } of inDepth(TVS.map((v, id) => ({ id, name: `tv ${id}`, ...(v.up ? { on: `tv ${lowerOf(v)}` } : { z: footOf(v) }) })))) {
    const v = TVS[id]!;
    const X0 = Math.round((v.x - at.x - MARGIN) * n), Y0 = Math.round((v.y - at.y - ROOM) * n), foot = footOf(v), mid = v.x + v.w / 2;
    if (v.rock) heap(v.x - 8, v.x + v.w + 9, foot + 13, (x) => foot - 1 + 12 * Math.abs((x - mid) / (v.w / 2 + 9)) ** 3 + 1.2 * Math.sin(x * 0.7), true, foot, (x) => foot + 10 + 1.3 * Math.sin(x * 0.23) + 0.7 * Math.sin(x * 0.61) - 4 * Math.abs((x - mid) / (v.w / 2 + 9)) ** 2);
    // (the first one is higher than the scratch page, so it is drawn in two pieces)
    const wide = (v.w + MARGIN * 2) * n, high = (v.h + ROOM + 1) * n, stands = v.up ? footOf(TVS[lowerOf(v)]!) : foot;
    if (sets) for (let cut = 0; cut < high; cut += H) { scratch.dots.fill(0); telly(new Pen(scratch, (MARGIN * n) / DOT, (ROOM * n - cut) / DOT, n / DOT), v); grown(scratch, wide, H);
    for (let j = 0; j < Math.min(H, high - cut); j++) for (let i = 0; i < Math.min(W, wide); i++) { const c = scratch.dots[j * W + i]!; if (!c) continue; const X = X0 + i, Y = Y0 + cut + j + drop(v, L!, i); if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const m = Y * w + X; L!.foot[m] = stands; if (c === KEYED) { base[m] = TUBE; own[m] = id + 1; } else { base[m] = c; own[m] = 255; } } }
    if (sets) for (let one = 0; one < (v.top?.length ?? 0); one++) onTop(L, scratch, v, one, (m, c) => { base[m] = c; own[m] = 255; L!.foot[m] = stands; });
    // two rods stand in a round foot on its top
    if (sets && v.kind === 0 && !v.under) { const cx = v.x + v.w * 0.42, cy = v.y - deepOf(v) * 0.2 + (v.tilt ?? 0) * (cx - mid), len = v.w * 0.24, put = (x: number, y: number, a: number, b: number, c: string) => { const xx = snap((x - at.x) * n), yy = snap((y - at.y) * n); for (let Y = yy; Y < yy + Math.max(DOT, snap(b * n)); Y++) for (let X = xx; X < xx + Math.max(DOT, snap(a * n)); X++) if (X >= 0 && X < w && Y >= 0 && Y < h) { base[Y * w + X] = abgr(c); own[Y * w + X] = 255; L!.foot[Y * w + X] = stands; } };
      for (const s of [-1, 1]) for (let q = 0; q <= len * n; q++) { const u = q / n, end = u > len - 1.5; put(cx + s * (1 + u * 0.75) - (end ? 0.5 : 0), cy - 2 - u * 0.75 - (end ? 0.5 : 0), end ? 2 : n > 1 ? 0.67 : 1, end ? 2 : n > 1 ? 0.67 : 1, end ? '#f0f4ff' : u < len * 0.5 ? '#7c88bc' : '#a8b4e4'); } put(cx - 3, cy - 2, 6, 3, '#1a1030'); put(cx - 2, cy - 2, 4, 2, '#5c5488'); put(cx - 2, cy - 2, 3, n > 1 ? 0.67 : 1, '#a8a0d0'); }
    // the sand lies higher against its side
    const side = asideOf(v) > 0 ? v.x + v.w + 3.4 : v.x - 3.4; if (v.sunk) {
      // the wind has piled it up at the corners, and it runs out in a long tail to the left, as the wind goes
      const pile = (x: number) => { const over = side > mid ? 5 : 0, a = v.x - (over ? 0 : 5) - x, b = x - v.x - v.w - over, out = a > 0 ? (a / 15) ** 1.6 : b > 0 ? (b / 11) ** 1.8 : 0; return foot + (v.tilt ?? 0) * (Math.max(v.x, Math.min(v.x + v.w, x)) - mid) * 0.5 + 0.5 * Math.sin(x * 0.31 + id) + 0.35 * Math.sin(x * 0.73 + id * 2) - 0.5 - 2.2 * Math.exp(-(((x - v.x + 1) / (v.w * 0.1)) ** 2)) - 1.2 * Math.exp(-(((x - v.x - v.w) / (v.w * 0.09)) ** 2)) + 11 * out - 4 * Math.exp(-(((x - side) / 7) ** 2)); };
      heap(v.x - 20, v.x + v.w + 17, foot + 9, pile, false, foot);
      // the cabinet is darker just over the sand
      if (sets) for (let X = Math.max(0, Math.round((v.x - 5 - at.x) * n)); X < Math.min(w, (v.x + v.w + 6 - at.x) * n); X++) { const Y0 = snap((pile(at.x + (Math.floor(X / DOT) * DOT + DOT / 2) / n) - at.y) * n); for (let j = 1; j <= DOT; j++) { const m = (Y0 - j) * w + X; if (m >= 0 && m < base.length && own[m] === 255 && base[m]) base[m] = blend(base[m]!, 0xff301020, 12); } }
    }
  }
  for (let X = 0; X < w; X++) for (let Y = 0; Y < h; Y++) if (own[Y * w + X] === HEAP) { L.dry[X] = Y - 2 * n; break; }
  // beach grass on the dunes (the water comes in behind it), and what the sea has left: all of it away from the words and from the way of the two
  if (!sets) {
    for (const [x, y, many] of GRASS) { for (let i = 0; i < 9; i++) spot(x - 6 + i, y + (i & 1), '#3c3264', 1, true); for (let i = 0; i < many; i++) { const a = (i - (many - 1) / 2) * 1.2, long = 5 + hash(i, x, 171) * 6; for (let j = 0; j < long; j++) spot(x + a + (a * 0.09 - 0.16) * j * (1 + j * 0.12), y - j, j > long - 2 ? '#a8b8d8' : i % 3 ? '#4c6c8c' : '#345070', 1, true); } }
    for (const [x, y, kind] of LEFT) (kind === 0 ? [[0, 0, '#f4d8e4'], [1, 0, '#f4d8e4'], [2, 0, '#d8a8c8'], [0, -1, '#fff0f4'], [1, -1, '#f4d8e4'], [1, -2, '#fff0f4'], [0, 1, '#332c5c'], [1, 1, '#332c5c'], [2, 1, '#332c5c']] as const : kind === 1 ? [[0, 0, '#e8c8a0'], [1, 0, '#c89c84'], [2, 0, '#e8c8a0'], [3, 0, '#c89c84'], [1, -1, '#fff0d0'], [2, -1, '#e8c8a0'], [0, 1, '#332c5c'], [1, 1, '#332c5c'], [2, 1, '#332c5c'], [3, 1, '#332c5c']] as const : Array.from({ length: 13 }, (_, i) => [[i, Math.round(-i * 0.16), i % 4 === 1 ? '#6c5470' : '#9c7c8c'], [i, Math.round(-i * 0.16) + 1, '#5c4464'], [i, Math.round(-i * 0.16) + 2, '#332c5c']] as const).flat().concat([[8, -2, '#9c7c8c'], [9, -3, '#9c7c8c'], [9, -4, '#6c5470']])).forEach(([a, b, c]) => spot(x + a, y + b, c));
  }
  levels.set(name, L); return L;
}

// ---- the one wave ---------------------------------------------------------------------------------------------------------------------------
/** The middles of the televisions of the chain, from left to right. The wave goes from one to the next. */
const CHAIN: readonly P2[] = TVS.filter((v) => v.chain).map((v): P2 => { const [gx, gy, gw, gh] = glassOf(v); return [v.x + gx + gw / 2, v.y + gy + gh / 2]; }).sort((a, b) => a[0] - b[0]);
function restAt(x: number): number { const n = Math.max(0, Math.min(CHAIN.length - 2, CHAIN.findLastIndex((c) => c[0] <= x))), a = CHAIN[n]!, b = CHAIN[n + 1]!; return lerp(a[1], b[1], soft(clamp01((x - a[0]) / (b[0] - a[0])))); }
const REST = Float32Array.from({ length: BEACH.w + 1 }, (_, i) => restAt(BEACH.x + i));
/** How far the wave is from its middle at x: it runs to the left, and each chord gives it its length. It opens from the first television outward. */
function waveAt(t: number): (x: number) => number {
  if (t < ALLEGRO - 0.02) return () => 0; const n = Math.max(0, AIR.findLastIndex((c) => c.at <= t)), c = AIR[n]!, b = AIR[Math.max(0, n - 1)]!, u = soft(ramp(t, c.at, c.at + 0.22)), long = (q: typeof c) => 25 - (q.notes[1]!.midi - 57) * 0.6, len = long(b) + (long(c) - long(b)) * u, a = 10.5 * (0.34 + 0.66 * swell(t)) * lerp(0.86, 1.08, ramp(t, ALLEGRO, AGAIN));
  return (x) => { const on = clamp01((t - ALLEGRO - Math.abs(x - 94) * 0.0014) / 0.16), k = (Math.PI * 2) / len; return a * on * (Math.sin(x * k + t * 8) * 0.6 + Math.sin(x * k * 1.62 + t * 11.5 + 1) * 0.42 + Math.sin(x * k * 3.1 + t * 17) * 0.16) * (0.8 + 0.2 * Math.sin(x * 0.03 + t * 1.7)); };
}
/** What a glass shows when all of them are one: the wave, the light under it, and thin lines that go on from one glass to the next. */
const SCOPE = { line: abgr('#e8fff8'), rim: abgr('#7ce8e8'), under: ['#2c8cb0', '#20709c', '#185488', '#143c6c'].map(abgr), over: abgr('#0c1c40'), grid: abgr('#16305c') };
const LATE = { line: abgr('#fff4f8'), rim: abgr('#ff9cc4'), under: ['#b0589c', '#844c98', '#583e88', '#383070'].map(abgr), over: abgr('#181440'), grid: abgr('#2c2460') };

// ---- what moves ---------------------------------------------------------------------------------------------------------------------------------
const LIGHTS = ['#5cc8d8', '#7cd8cc', '#5c8cd8', '#84a0f0', '#7cb8f0', '#4c80c8', '#d8d0b0', '#98a4d8', '#5cb0e8', '#6c94d0', '#f09078', '#6cd8b0', '#7ca0e0', '#a88cd8', '#6c78d8'].map(abgr), WAVE = abgr('#64c8f0'), WAVE2 = abgr('#d080c8');
/** How much a glass shows: it falls together to one line on the last loud hit before the ringing. */
export const opened = (t: number) => (t < OFF ? 1 : Math.max(0, 1 - ramp(t, OFF, 210.7)));
/** The water at `t`: a small wave comes in on each heavy snare, and the wind makes short light lines on it. */
function sea(L: Level, t: number): Uint32Array {
  const T = held(t, 12), key = String(T); if (L.sea.key === key) return L.sea.dots; L.sea.key = key; const { n, w, own, base } = L, out = L.sea.dots; out.set(base); const last = HEAVY[passed(HEAVY, T) - 1] ?? 0, s = T - last, tide = 6 * soft(ramp(s, 0, 0.35)) * (1 - soft(ramp(s, 0.45, 1.4))) - 1.5, wind = blow(T), go = T * 7 + 26 * Math.max(0, T - ALLEGRO), pale = abgr('#8ca4ec'), foam = abgr('#e4f0ff'), dim = abgr('#a4b8f0'), wash = abgr('#3c50a0');
  const from = Math.max(0, Math.round((SEA - L.y) * n)), to = Math.min(L.h, Math.round((104 - L.y) * n)), beach = (L.beach ??= Float64Array.from({ length: w }, (_, X) => shore(L.x + (X + 0.5) / n))), edge = Float32Array.from({ length: w }, (_, X) => beach[X]! + tide + 1.1 * Math.sin((L.x + (X + 0.5) / n) * 0.11 + T * 1.3));
  for (let Y = from; Y < to; Y++) { const y = L.y + (Y + 0.5) / n, row = Math.floor(y), d = row - SEA, f = 0.55 / (1 + d * 0.055), ph = hash(row, 5) * 40, up = 0.985 - 0.03 * wind - d * 0.0004; for (let X = 0; X < w; X++) { const i = Y * w + X; if (own[i] || Y >= L.dry[X]!) continue; const e = edge[X]!; if (y > e) continue; const x = L.x + (X + 0.5) / n; if (e - y < 1) out[i] = foam; else if (e - y < 4.5 && hash(Math.floor(x / 2), row, Math.floor(T * 3)) < 0.28 + 0.3 * wind) out[i] = dim; else if (row % 3 !== 1 && Math.sin((x + go) * f * 0.4 + ph) > up) out[i] = pale; else if (y > beach[X]! - 1) out[i] = wash; } }
  return out;
}
/** The light of the room on a glass: a thin band in its upper left corner. It is the curve of the edge itself, a bit further in (the director), and it gets thinner to both ends. A small spot comes after it.
 *  (x, y) is a place of a glass of w x h, in dots of the beach. The shader of _sleep-bridge-view.ts has the same rule for the first glass. */
function sheenAt(x: number, y: number, w: number, h: number, kind: Tv['kind']): boolean {
  const s = Math.min(w, h), m = s * 0.055 + 0.9, T = Math.max(1, s * 0.055);
  if (kind === 3) { const a = 1 - (2 * x) / w, b = 1 - (2 * y) / h; if (a <= 0 && b <= 0) return false; const u = (Math.atan2(b, a) / (Math.PI / 4) - 1) / 0.8, d = (1 - (Math.abs(a) ** 2.7 + Math.abs(b) ** 2.7) ** (1 / 2.7)) * s * 0.5 - m; return d >= 0 && Math.abs(u) < 1 && d < T * (1 - u * u) + 0.3; }
  const G = roundOf(kind), a = m + G; if (x >= a && y >= a) return false;
  const top = x >= a, u = top ? (x - a) / (w * 0.32) : y >= a ? (y - a) / (h * 0.36) : 0, d = top ? y - m : y >= a ? x - m : G - hypot(a - x, a - y); return d >= 0 && (u < 1 ? d < T * (1 - u * u) + 0.3 : top && u > 1.2 && u < 1.42 && d < T * 0.7);
}
/** The glass is round to the front: it is darker at its edge (7 or 13 of 32), and the light of the room lies on it (1). */
function bulge(x: number, y: number, w: number, h: number, kind: Tv['kind']): number {
  const a = (x / w) * 2 - 1, b = (y / h) * 2 - 1, e = Math.min(x, w - x, y, h - y); return sheenAt(x, y, w, h, kind) ? 1 : e < 1 ? 13 : Math.abs(a) ** 4 + Math.abs(b) ** 4 > 1.15 ? 7 : 0;
}
/** What `bulge` does to each dot of a glass: it is always the same. Its dots are as large as those of the picture on the glass. */
const edges = new Map<number, Uint8Array>();
function edgeOf(id: number, w: number, h: number, n: number): Uint8Array { let e = edges.get(id); if (!e) { e = new Uint8Array(w * n * h * n); const mid = (q: number) => Math.floor(q / DOT) * DOT + (DOT >> 1); for (let j = 0; j < h * n; j++) for (let i = 0; i < w * n; i++) { const at = mid(j) * w * n + mid(i); if (at < e.length) e[j * w * n + i] = bulge(((at % (w * n)) + 0.5) / n, (Math.floor(at / (w * n)) + 0.5) / n, w, h, TVS[id]!.kind); } edges.set(id, e); } return e; }
/** A part of a page: its left and upper edge, and the first column and row after it. */
export type Part4 = readonly [x0: number, y0: number, x1: number, y1: number];
/** Draws on one glass, column after column, and gives the part of the page that it is in. `show` gives the colour at a dot of the glass, from its corner, and it gets the place on the level too. */
function onGlass(L: Level, out: Uint32Array, id: number, show: (i: number, j: number, X: number, Y: number) => number, round = true): Part4 {
  const v = TVS[id]!, { n, w, h, own } = L, [gx, gy, gw, gh] = glassOf(v), X0 = Math.round((v.x - L.x - MARGIN) * n), Y0 = Math.round((v.y - L.y - ROOM) * n), a0 = (MARGIN + gx) * n, b0 = (ROOM + gy) * n, edge = edgeOf(id, gw, gh, n);
  for (let i = 0; i < gw * n; i++) { const X = X0 + a0 + i, d = Y0 + b0 + drop(v, L, a0 + i); if (X < 0 || X >= w) continue; for (let j = 0; j < gh * n; j++) { const Y = d + j; if (Y < 0 || Y >= h) continue; const m = Y * w + X; if (own[m] !== id + 1) continue; const c = show(i, j, X, Y), e = round ? edge[j * gw * n + i]! : 0; out[m] = e ? blend(c, e === 1 ? 0xffffeee0 : 0xff180c10, e === 1 ? 9 : e) : c; } }
  const d0 = Y0 + b0 + drop(v, L, a0), d1 = Y0 + b0 + drop(v, L, a0 + gw * n - 1); return [X0 + a0, Math.min(d0, d1), X0 + a0 + gw * n, Math.max(d0, d1) + gh * n];
}
/** The wave that goes through all the glasses at `t`: its place at each dot of a level, and its colours. */
function waveOn(L: Level, t: number) {
  const { n, w } = L, late = ramp(t, AGAIN, AGAIN + 0.25);
  const wave = waveAt(t), dy = Float32Array.from({ length: w + 1 }, (_, X) => wave(L.x + X / n)), pick = (a: number, b: number) => (late <= 0 ? a : late >= 1 ? b : blend(a, b, Math.round(late * 32)));
  const c = { line: pick(SCOPE.line, LATE.line), rim: pick(SCOPE.rim, LATE.rim), over: pick(SCOPE.over, LATE.over), grid: pick(SCOPE.grid, LATE.grid), under: SCOPE.under.map((u, i) => pick(u, LATE.under[i]!)) };
  return { dy, c };
}
/** The noodles on one of them. */
const BOWL = ['..l..l..l..', '...l..l..l.', '..l..l..l..', '.nnnnnnnnn.', '.wwwwwwwww.', '.wwwwwwwww.', '..wwwwwww..', '....www....'] as const;
/** One of the televisions that float, on the scratch page, and its place on a level. */
function floating(L: Level, scratch: Hand, t: number, i: number) {
  const f = AFLOAT[i]!, { n } = L, open = opened(t), late = ramp(t, AGAIN, AGAIN + 0.25);
    const x = f.x + (t - SHORE) * (i & 1 ? 0.12 : -0.1), y = f.y + Math.round(Math.sin(held(t, 6) * 1.3 + i * 2) * 0.8), X = Math.round((x - L.x) * n), Y = Math.round((y - 5 - L.y) * n), W1 = f.w * n, H1 = (f.h + 5) * n;
    scratch.dots.fill(0); const m = n / DOT, q = new Pen(scratch, 0, 0, m), c = ['#c85058', '#3c8c8c', '#d8a048'][i % 3]!; for (const s of [-1, 1]) for (let e = 0; e < 3; e++) q.rect(f.w / 2 + s * (1 + e) - 0.5, 2 - e, 1, 1, '#a8b4e4'); q.rect(1, 3, f.w - 2, 2, mix(c, '#fff4d0', 0.35)); q.rect(1, 3, f.w - 2, 1, '#1a1030'); pill(q, 0, 4, f.w, f.h + 1, 1.5, '#1a1030'); pill(q, 1, 5, f.w - 2, f.h - 1, 1, c); q.rect(2, 5, f.w - 4, 1, mix(c, '#fff4d0', 0.5)); scratch.within(2 * m, 7 * m, (f.w - 4) * m, (f.h - 4) * m, () => { if (open >= 1 && f.ch === 10) { scratch.rect(0, 0, W, H, '#d8604c'); BOWL.forEach((row, j) => { for (let a = 0; a < row.length; a++) if (row[a] !== '.') scratch.dot(a, j, row[a] === 'w' ? '#fff4e0' : row[a] === 'n' ? '#ffd878' : '#f8bca4'); }); } else if (open >= 1) channel(new Pen(scratch, 0, 0, ((f.w - 4) * m) / 110), f.ch, t + i); else { scratch.rect(0, 0, W, H, '#0c1c40'); const wave = waveAt(t); for (let a = 0; a < (f.w - 4) * m; a++) scratch.rect(a, ((f.h - 4) * m) / 2 + wave(x + a / n) * 0.3 * m, 1, n, late > 0 ? '#ffc8dc' : '#c8fff4'); } }); grown(scratch, W1, H1 + 1);
  return { X, Y, W1, H1, deep: f.h + 5 };
}
/** Where each of them was drawn last. */
const floated: { X: number; Y: number; W1: number; H1: number }[] = [];
/** What the page of the televisions shows now. */
const shown: { on: Uint32Array | null; key: string } = { on: null, key: '' };
/** One of the things that stand on a television. `put` gets each of its dots. */
function onTop(L: Level, scratch: Hand, v: Tv, one: number, put: (m: number, c: number) => void) {
  const { n, w, h } = L, wide = REACHES.side * 2 * n, high = (REACHES.up + deepOf(v) + 2) * n, a0 = snap((v.top![one]![1] * v.w - REACHES.side) * n), X0 = Math.round((v.x - L.x) * n) + a0, Y0 = Math.round((v.y - L.y - REACHES.up - deepOf(v)) * n), d = snap((v.tilt ?? 0) * (v.top![one]![1] - 0.5) * v.w * n);
  scratch.dots.fill(0); ornament(new Pen(scratch, -a0 / DOT, ((REACHES.up + deepOf(v)) * n) / DOT, n / DOT), v, one); grown(scratch, wide, high);
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const c = scratch.dots[j * W + i]!, X = X0 + i, Y = Y0 + d + j; if (c && X >= 0 && X < w && Y >= 0 && Y < h) put(Y * w + X, c); }
}
/** All televisions at `t`, on a page of their own that is clear where there is none. They have one drawing for each distance, so they never change (the director). Only what is in `box` is drawn.
 *  It gives the parts of the page that are new, or null for all of it. */
export function setsPage(k: Kit, out: Uint32Array, t: number, box: Part4): Part4[] | null {
  const L = build(k, 'sets'), { n, w, h, own } = L, open = opened(t), scratch = k.b, seen = (x: number, y: number, a: number, b: number) => x < box[2] && x + a > box[0] && y < box[3] && y + b > box[1];
  const ids = [...TVS.keys()].filter((id) => { const v = TVS[id]!; return seen(v.x - 2, v.y - 4, v.w + 4, v.h + 8); }), floats = [...AFLOAT.keys()].filter((i) => { const f = AFLOAT[i]!; return seen(f.x - 6, f.y - 8, f.w + 12, f.h + 12); }), key = `${t} ${ids} ${floats}`, all = shown.on !== out;
  if (!all && shown.key === key) return []; if (all) { shown.on = out; floated.length = 0; out.set(L.base); } shown.key = key; const fresh: Part4[] = [];
  for (const f of floated) { fresh.push([f.X, f.Y, f.X + f.W1, f.Y + f.H1]); for (let j = 0; j < f.H1; j++) for (let a = 0; a < f.W1; a++) { const A = f.X + a, B = f.Y + j; if (A >= 0 && A < w && B >= 0 && B < h && !own[B * w + A]) out[B * w + A] = 0; } } floated.length = 0;
  for (const i of floats) { const q = floating(L, scratch, t, i); floated.push(q); fresh.push([q.X, q.Y, q.X + q.W1, q.Y + q.H1]); for (let j = 0; j < q.H1; j++) for (let a = 0; a < q.W1; a++) { const A = q.X + a, B = q.Y + j, v = scratch.dots[j * W + a]!; if (v && A >= 0 && A < w && B >= 0 && B < h && !own[B * w + A]) out[B * w + A] = v; } }
  if (open > 0) for (const id of ids) {
    const v = TVS[id]!;
    const [, , gw, gh] = glassOf(v), gW = gw * n, gH = gh * n, half = Math.max(n * 0.5, (gH / 2) * open), hot = abgr('#d8fffc'); let show: (i: number, j: number) => number;
    if (id === HERO) {
      // it is black: the GPU puts the studio and the light of the room on it
      fresh.push(onGlass(L, out, id, (_i, j) => (Math.abs(j + 0.5 - gH / 2) >= half ? TUBE : open < 0.4 ? hot : 0xff000000), false)); continue;
    }
    else { const s = (Math.max(gw / 110, gh / 88) * n) / DOT; scratch.dots.fill(TUBE); scratch.within(0, 0, gW, gH, () => { if (!small(new Pen(scratch, 0, 0, n / DOT), gw, gh, v.ch, t + id * 0.7)) channel(new Pen(scratch, (gW / DOT - 110 * s) / 2, (gH / DOT - 88 * s) / 2, s), v.ch, t + id * 0.7); }); grown(scratch, gW, gH); show = (i, j) => scratch.dots[j * W + i]!; }
    fresh.push(onGlass(L, out, id, (i, j) => { const d = Math.abs(j + 0.5 - gH / 2); if (d >= half) return TUBE; if (open < 0.4) return hot; return show(i, j); }));
  } else {
    // one wave: each glass is a window to the same picture
    const { dy, c } = waveOn(L, t), lined = (L.lined ??= Uint8Array.from({ length: h }, (_, Y) => (Math.floor(L.y + (Y + 0.5) / n) % 9 === 0 ? 1 : 0)));
    for (const id of ids) {
      const v = TVS[id]!; let col = -1, lo = 0, hi = 0, bar = false;
      const [gx, gy, , gh] = glassOf(v), mid = v.y + gy + gh / 2, own1 = v.w > 60 && id !== HERO ? 1.3 : 1;
      fresh.push(onGlass(L, out, id, (i, _j, X, Y) => {
        if (i !== col) { col = i; const B = X - (i % DOT), x = L.x + (B + DOT / 2) / n, rest = v.chain ? REST[Math.max(0, Math.min(BEACH.w, Math.round(x - BEACH.x)))]! : mid + (v.tilt ?? 0) * (i / n + gx - v.w / 2), a = rest + dy[Math.max(0, B)]! * own1, b = rest + dy[Math.max(0, Math.min(w, B + DOT))]! * own1; lo = snap((Math.min(a, b) - L.y) * n); hi = Math.max(lo + DOT * 2, snap((Math.max(a, b) - L.y) * n) + DOT); bar = Math.floor(x) % 9 === 0; }
        if (Y > hi) { const deep = (Y + 0.5 - hi) / n / 4.5; return c.under[deep >= 3 ? 3 : Math.min(3, Math.floor(deep + bayer(Math.floor(X / DOT), Math.floor(Y / DOT)) * 0.8))]!; } if (Y >= lo && Y < hi) return c.line; if (DOT < 3 && (Y === lo - 1 || Y === hi)) return c.rim; return bar || lined[Y] ? c.grid : c.over;
      }));
    }
  }
  // the wheel of the pinwheel, over the still drawing
  { const r = BLADE + 1.4; if (seen(WHEEL.x - r, WHEEL.y - r, r * 2, r * 2)) {
    const X0 = snap((WHEEL.x - r - L.x) * n), Y0 = snap((WHEEL.y - r - L.y) * n), size = snap(r * 2 * n); scratch.dots.fill(0); wheel(new Pen(scratch, (r * n) / DOT, (r * n) / DOT, n / DOT), turnedBy(t)); grown(scratch, size, size);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const X = X0 + i, Y = Y0 + j; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const m = Y * w + X; out[m] = scratch.dots[j * W + i]! || L.base[m]!; } fresh.push([X0, Y0, X0 + size, Y0 + size]);
  } }
  return all ? null : fresh;
}
/** The ground at `t`: the sea, the sand and the light on them. It has no alpha, so the GPU knows where a television is before it. */
function shores(k: Kit, L: Level, out: Uint32Array, t: number) {
  const { n, w, h, own } = L, open = opened(t), late = ramp(t, AGAIN, AGAIN + 0.25), scratch = k.b; out.set(sea(L, t));
  // what the water shows of the ones that float
  AFLOAT.forEach((f, i) => {
    if (f.x > L.x + w / n + 6 || f.x + f.w < L.x - 6) return; const { X, Y, W1, H1, deep } = floating(L, scratch, t, i);
    for (let j = H1; j < H1 + 3 * n; j++) for (let a = 0; a < W1; a++) { const A = X + a, B = Y + j; if (A < 0 || A >= w || B < 0 || B >= h) continue; const m = B * w + A; if (!own[m] && (Math.floor(j / n) === deep || (Math.floor(a / n) + Math.floor(t * 5)) % 3)) out[m] = blend(out[m]!, scratch.dots[(H1 - 1 - 2 * n - (j - H1)) * W + a]!, 14); }
  });
  // the light of each glass on the sand and on the water under it
  const hum = 0.55 + 0.45 * swell(t); TVS.forEach((v, id) => {
    const cx = v.x + v.w / 2, y = v.y + v.h - (v.sunk ?? 0), rx = v.w * 0.95, ry = v.h * 0.72, glow = open > 0 ? (id === HERO ? abgr('#f0b078') : LIGHTS[v.ch]!) : late > 0.5 ? WAVE2 : WAVE, k1 = open > 0 ? 0.42 * open : 0.5 * hum * ramp(t, ALLEGRO, ALLEGRO + 0.12), X0 = Math.max(0, Math.round((cx - rx - L.x) * n)), X1 = Math.min(w, Math.round((cx + rx - L.x) * n)), Y0 = Math.max(0, Math.round((y - 5 - L.y) * n)), Y1 = Math.min(h, Math.round((y + ry - L.y) * n)); if (k1 <= 0.02 || X1 <= X0 || Y1 <= Y0) return;
    let far = L.light.get(id); if (!far) { L.light.set(id, (far = new Float32Array((X1 - X0) * (Y1 - Y0)))); for (let Y = Y0, i = 0; Y < Y1; Y++) for (let X = X0; X < X1; X++) { const a = (L.x + (X + 0.5) / n - cx) / rx, b = (L.y + (Y + 0.5) / n - y - 1) / ry; far[i++] = fades(hypot(a, b < 0 ? b * 5 : b)); } }
    for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) { const m = Y * w + X; if (own[m] && own[m] !== HEAP) continue; const kk = k1 * far[(Y - Y0) * (X1 - X0) + X - X0]!; if (kk * LIGHT > 0.03) out[m] = lighted(out[m]!, glow, kk, X, Y); }
  });
  for (let i = 0; i < out.length; i++) out[i]! &= 0xffffff;
}

/** A letter that somebody whom nobody can see draws in the sand with a finger (the director: writing in the sand). It is a groove: the light of the televisions comes from behind it, so its upper edge is in
 *  the shade, and the sand that was pushed out lies round it, light on the lower side. A new stroke is wet. `gone` (0 to 1): the sand fills it. `d` is how many dots of the page a dot of the letter has. */
function wrote(k: Kit, p: Hand, ch: string, x: number, y: number, s: number, gone: number, d = 1) {
  const g = k.glyph(ch), x0 = Math.round(x - (g.w * d) / 2), y0 = Math.round(y - (g.h * d) / 2), many = Math.ceil(g.at.length * ramp(s, -0.03, 0.12)), here = g.at.filter((_, i) => i < many && hash(i, ch.charCodeAt(0)) >= gone * 1.05), dug = new Set(here.map(([a, b]) => b * 64 + a)), wet = 1 - ramp(s, 0.12, 0.7), low = mix('#c4b4ec', '#f0fbff', wet), deep = mix('#211947', '#2c4c88', wet);
  for (const [a, b] of here) p.rect(x0 + a * d - 1, y0 + b * d - 1, d + 2, d + 2, '#6c609c');
  for (const [a, b] of here) if (!dug.has((b + 1) * 64 + a)) p.rect(x0 + a * d, y0 + (b + 1) * d, d, 1, low);
  for (const [a, b] of here) { const X = x0 + a * d, Y = y0 + b * d; p.rect(X, Y, d, d, deep); if (d > 1 && !dug.has((b - 1) * 64 + a)) p.rect(X, Y, d, 1, '#181232'); }
}
/** The English beside it, as a thin line in the sand. */
function scratched(k: Kit, p: Hand, t: number, x: number, y: number, only: number) { english(p, k.lines[38]!, t, x, y, { color: '#17112f', edge: '#8c7ec0', align: 'middle', only: [only] }); }

/** The middle of its kana, from the top of their page (`WORDS`). */
const ROW = 6.6;
/** The first half of line 38 in the sand before the first television, on a page of its own. On the beach
 *  its kana are those of `sandFar`, and the English stays. */
export function sandWords(k: Kit, out: Uint32Array, t: number) {
  const { x, y, w, h, n } = WORDS, p = k.b, mid = (100 - x) * n, row = Math.round(ROW * n), gone = ramp(t, LAUGHS - 0.02, LAUGHS + 0.24); p.dots.fill(0);
  if (gone < 1 && t < TO_BEACH) k.kana(38).slice(0, 7).forEach((c, i) => { if (t >= c.at - 0.017) wrote(k, p, c.ch, mid + (i - 3) * 37, row, t - c.at, gone, 2); }); if (!gone) scratched(k, p, t, mid, row + 18, 0);
  p.part(out, w * n, h * n);
}
/** Its kana on the beach: the same letters at the same place and as large, with one dot where the near page has 2 x 2 (the director: small kana drawn by hand looked bad). */
export function sandFar(k: Kit, out: Uint32Array, t: number) {
  const { x, y, w, h, few: n } = WORDS, p = k.b, gone = ramp(t, LAUGHS - 0.02, LAUGHS + 0.24); p.dots.fill(0);
  if (gone < 1) k.kana(38).slice(0, 7).forEach((c, i) => { if (t >= c.at - 0.017) wrote(k, p, c.ch, (100 - x + ((i - 3) * 37) / 3) * n, ROW * n, t - c.at, gone); });
  p.part(out, w * n, h * n);
}
/** The near page at `t`. `more` draws the two of them, in dots of the beach: they are at
 *  the edge of the picture when the view goes back, before the page of the beach comes. */
export function nearPage(k: Kit, out: Uint32Array, t: number, more: (p: Hand, ox: number, oy: number) => void) {
  const L = build(k, 'near'); shores(k, L, out, t);
  if (t < SHORE - 0.5) return; const p = k.b, n = NEAR.n; p.dots.fill(0); more(p, -L.x, -L.y); for (let b = 0; b < NEAR.h; b++) for (let a = 0; a < NEAR.w; a++) { const v = p.dots[b * W + a]!; if (v) for (let j = 0; j < n; j++) out.fill(v, (b * n + j) * L.w + a * n, (b * n + j) * L.w + a * n + n); }
}
/** The page of all the beach at `t`. `more` draws the two of them, the wind and the words, with (ox, oy) as the place of (0, 0) of the beach. */
export function beachPage(k: Kit, out: Uint32Array, t: number, box: readonly [number, number, number, number], more: (p: Hand, ox: number, oy: number) => void) {
  const L = build(k, 'beach'); shores(k, L, out, t); paint(k.a, out, L.w, L.h, out, (p) => { p.t = t; secondHalf(k, p, t, -L.x, -L.y); more(p, -L.x, -L.y); }, box);
}
/** The second half of line 38 is nearer to us, and so it is larger. */
function secondHalf(k: Kit, p: Hand, t: number, ox: number, oy: number) {
  const kana = k.kana(38).slice(7), gone = ramp(t, LAUGHS - 0.02, LAUGHS + 0.24); if (gone >= 1 || t < SHORE - 0.5) return;
  kana.forEach((c, i) => { if (t >= c.at - 0.017) wrote(k, p, c.ch, ox + 140 + (i - 3.5) * 18, oy + 133, t - c.at, gone); }); if (!gone) scratched(k, p, t, ox + 140, oy + 143, 1);
}
/** True where a television or its sand is at a place of the beach that stands nearer to us than the row `ground`: what is over the sand there is behind it (the director: depth). */
export const onTelly = (t: number, x: number, y: number, ground: number): boolean => { if (WHEEL.foot > ground && onBlade(x - WHEEL.x, y - WHEEL.y, turnedBy(t))) return true; const L = levels.get('sets')!, X = Math.floor((x - L.x + 0.5) * L.n), Y = Math.floor((y - L.y + 0.5) * L.n), v = X >= 0 && Y >= 0 && X < L.w && Y < L.h ? L.foot[Y * L.w + X]! : 0; return v > ground; };
/** Where the middle of the glass of a television is. */
export const middleOf = (id: number): P2 => { const v = TVS[id]!, [gx, gy, gw, gh] = glassOf(v); return [v.x + gx + gw / 2, v.y + gy + gh / 2]; };
export const warmBeach = (k: Kit) => { for (const name of ['near', 'beach', 'sets'] as const) build(k, name); };
