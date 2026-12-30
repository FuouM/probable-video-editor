// The first two levels of the bridge of "Sleep" (_sleep-bridge-view.ts): the wall with the clock of the song, and the studio of the TV show
// that has this wall at its back. The clock and the wall are drawn from shapes, so they have the same shapes at both sizes.
// The host is a sheep in a yellow suit with a lamp for a hat, and its guest is a fish in a bowl. Line 37 is in lamps on the desk of the host.
import { abgr, blend } from '@pve/engine/dotpage';
import { disc } from './_sleep-city';
import { shine } from '@pve/engine/dotlight';
import { clamp01, hash, held, jolt, mix, ramp, slam, soft, H, Hand, W, type Inks, type Kit, type P2, type Rows } from './_sleep-kit';
import { CLOCK, CRASH, FINE, HEAVY, HOST, KICKS, LABEL, SIZES, STUDIO, paint, passed } from './_sleep-bridge-view';
import { DotShrink } from '@pve/engine/dotscale';
import { Pen, clock, round } from './_sleep-noise-things';
import { english, smallWide } from './_sleep-type';
import { hypot } from '@pve/engine/util';

// ---- the wall of clocks ----------------------------------------------------------------------------------------------------
const BIG = 222, S = 1 / 1.15; export const R = 66;
interface Hung { x: number; up: number; r: number }
/** The clocks of the wall: the large ones first, and then smaller ones in the holes that are left. */
const HUNG: readonly Hung[] = (() => {
  const out: Hung[] = []; let n = 0;
  for (const [r, tries] of [[25, 500], [19, 700], [14, 1100], [10, 1500], [7, 1600]] as const) for (let i = 0; i < tries; i++, n++) {
    const x = (hash(n, 11) - 0.5) * 860, up = 14 + r + hash(n, 12) * (318 - r); if (Math.abs(x) < 90 + r && up < 176 + r) continue; if (hypot(x, up - BIG) < 80 + r * 1.2) continue;
    if (out.every((q) => hypot(q.x - x, (q.up - up) * 0.92) > (q.r + r) * 1.17 + 1)) out.push({ x, up, r });
  }
  return out;
})();
/** More of them round these, up to the ceiling. One sees them only from far, in the telescope. */
const MORE: readonly Hung[] = (() => {
  const out: Hung[] = []; for (const [r, tries] of [[25, 700], [18, 1100], [12, 1700]] as const) for (let i = 0; i < tries; i++) { const x = (hash(i, r, 15) - 0.5) * 1900, up = 14 + r + hash(i, r, 16) * 620; if (Math.abs(x) < 440 + r && up < 334 + r) continue; if (out.every((q) => hypot(q.x - x, (q.up - up) * 0.92) > (q.r + r) * 1.3 + 4)) out.push({ x, up, r }); }
  return out;
})();
const ALL: readonly Hung[] = [...HUNG, ...MORE];
/** The way to the wall from the night: how much of the sky is its paper, and how far each clock has grown from a star. */
interface Sky { paper: number; grown: (i: number) => number }
/** The paper of the wall, the clock of the song at (cx, cy). `n` is how large it is: 1 from near, and 1/3 in the dots of the studio. */
export function paper(p: Hand, cx: number, cy: number, n: number, sky?: Sky) {
  const q = new Pen(p, cx, cy, S * n);
  if (!sky) { q.rect(-640, -420, 1280, 900, mix('#2c2c60', '#101230', 0.16)); for (let x = -40; x < 40; x++) q.rect(x * 16, -420, 8, 900, mix('#34346c', '#121434', 0.16)); }
  else if (sky.paper > 0) { const inks = [mix('#34346c', '#121434', 0.16), mix('#2c2c60', '#101230', 0.16)].map(abgr), k = Math.round(sky.paper * 32); for (let x = 0; x < W; x++) { const c = inks[Math.floor((x + 0.5 - cx) / (8 * S * n)) & 1]!; for (let i = x; i < p.dots.length; i += W) p.dots[i] = blend(p.dots[i]!, c, k); } }
  const print = ramp(n, 0.45, 1); if (print > 0) { const sig = mix(mix('#2c2c60', '#101230', 0.16), mix('#484888', '#16183c', 0.16), print); for (let j = -8; j < 14; j++) for (let i = -26; i < 27; i++) { const x = cx + (i * 16 + 4) * S * n, y = cy + (BIG - (j * 24 + (i & 1 ? 12 : 0))) * S * n; p.rect(x, y - 1, 1, 3, sig); p.rect(x - 1, y, 3, 1, sig); } }
}
/** The clocks of the wall. They change only on a snare. With `half` the page has half dots: `n` is two times as large, and (cx, cy) goes from the corner of the part of it that is on `p`. */
export function clocks(p: Hand, t: number, cx: number, cy: number, n: number, sky?: Sky, half = false) {
  const beat = passed(HEAVY, t), s = beat ? t - HEAVY[beat - 1]! : 9, hit = s < 0.07 ? 1 : 0, out = s < 0.5 && beat % 2 ? 1 : 0, base = '#282852', z = half ? 2 : 1;
  for (const [i, c] of (sky ? ALL : HUNG).entries()) {
    const g = sky ? sky.grown(i) : 1; if (g <= 0) continue;
    const x = cx + c.x * S * n, y = cy + (BIG - c.up) * S * n, r = c.r * S * n * g; if (sky && (Math.abs(x - cx) > (W / 2) * z + r * 2 || cy - y > (H / 2) * z + r * 2)) continue; if (half && (x < -r * 4 || x > W + r * 4 || y < -r * 4 || y > H + r * 4)) continue; const k = Math.round(clamp01(0.16 + (hypot(c.x, c.up - BIG) / 420) * 0.55) * (sky ? 0.3 + 0.7 * sky.paper : 1) * 24) / 24; if (r < 1.3 * z) { const star = i % 3 ? '#ffe8c0' : '#c8c8f8'; if (c.r > 18) { p.rect(x - z, y, 3 * z, z, mix(star, '#4c4084', 0.45)); p.rect(x, y - z, z, 3 * z, mix(star, '#4c4084', 0.45)); } p.rect(x, y, z, z, star); continue; } new Pen(p, x + 2 * n * g, y + 3 * n * g, S * n * g).disc(0, 0, c.r, mix(base, '#0c0c24', 0.6));
    if (r < (sky ? 2.4 * z : 2.4)) { p.box(x - z, y - z, 3 * z, 3 * z, mix('#8c5840', '#14163c', k), mix('#e8dcc8', '#14163c', k)); continue; }
    clock(new Pen(p, x, y, S * n * g, (q2) => mix(q2, '#14163c', k), S * (sky ? z : n)), c.r, i, (Math.floor(hash(i, 13) * 12) + beat) * 30 + hit * 9, beat % 2 ? 1 : -1, hash(i, 14) < 0.6 ? out : 0);
  }
}
/** What the wall shows at `t`, as a key: it is the same picture until the next snare. */
const wallKey = (t: number) => { const n = passed(HEAVY, t), s = n ? t - HEAVY[n - 1]! : 9; return `${n} ${s < 0.07} ${s < 0.5}`; };

/** Where the hands of the clock are, in degrees. The second hand goes one heavy notch on each snare. */
function handsAt(t: number) { const n = passed(HEAVY, t), m = 300 + (t - CRASH) * 0.35; return { m, h: 120 + m / 12, second: (n + slam(t, HEAVY[n] ?? Infinity, 0.09)) * 30 + jolt(t, HEAVY[n - 1] ?? CRASH, 3) * 2.2 }; }
/** The wheel of the clock in the studio, where a tooth of the large one is smaller than a dot: its two places, with the teeth straight and with the teeth across. Computed teeth made another blot on each kick (the director).
 *  On the beach it is only 5 dots wide, so it stands still there. */
const WHEEL: readonly [Rows, Rows] = [
  ['..ddddd..', '.dddyddd.', 'dddyyyddd', 'ddyyyyydd', 'dyyydyygd', 'ddyyyygdd', 'dddyggddd', '.dddgddd.', '..ddddd..'],
  ['..ddddd..', '.ddddddd.', 'ddyydyydd', 'ddyyyyydd', 'dddydyddd', 'ddyyyygdd', 'ddyydggdd', '.ddddddd.', '..ddddd..'],
], WHEEL_INKS: Inks = { d: '#2c2044', y: '#f0bc60', g: '#b87838' };
/** The wheel at a middle size: 8 teeth round (x, y), and with `odd` half a tooth further. It asks for each dot what is there, so both places are even to all sides. */
function wheel(p: Hand, x: number, y: number, n: number, odd: number) {
  const R1 = 10.5 * n, reach = Math.ceil(R1); for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
    const far = hypot(a, b); if (far > R1 + 0.3) continue; const turn = Math.PI / 4, at = Math.atan2(b, a) - (odd * turn) / 2, off = Math.abs(Math.sin(at - Math.round(at / turn) * turn)) * far, u = far / n;
    p.dot(x + a, y + b, far > R1 - 0.75 ? '#b87838' : u < 1.6 || (u > 3 && (u < 5.2 || (u < 8.2 && off < 0.8))) ? '#e8b058' : '#2c2044');
  }
}
/** The clock of the song: the large clock of the wall. It is the other side of the moon of _sleep-drift-moon.ts. Its second hand has a
 *  brass bob. `q` is at its middle, in dots of a clock with the radius 66. */
export function dial(k: Kit, q: Pen, t: number, words: boolean, arm?: readonly [deg: number, long: number]) {
  const { m, h, second } = handsAt(t), kana = k.kana(36), near = q.s > 0.5;
  q.disc(2, 4, R + 1, '#0c0a20'); q.disc(0, 0, R, '#3c2030'); q.disc(-0.5, -0.5, R - 1, '#b87838'); q.disc(-1.5, -1.5, R - 3, '#e8b058'); q.disc(0, 0, R - 5, '#7c4830'); q.disc(0, 0, R - 6.5, '#d8b88c'); q.disc(0.6, 1, R - 8, '#fff0cc');
  for (let i = 0; i < 40; i++) q.rect(...round(285 + i * 2.2, R - 2.6), 1, 1, '#fff0b0');
  if (near) for (let i = 0; i < 60; i++) { const [x, y] = round(i * 6, R - 10.5); q.rect(x - 0.5, y - 0.5, 1, 1, '#b89878'); }
  for (let i = 0; i < 12; i++) for (let m = 0; m < (i % 3 ? 3 : 5); m++) { const [x, y] = round(i * 30, R - 10 - m); q.rect(x - 1, y - 1, 2, 2, '#8c6450'); }
  // a small window with wheels that turn a tooth on each kick
  if (near && q.s < 1) wheel(q.p, Math.round(q.x), Math.round(q.y - 21 * q.s), q.s, passed(KICKS, t) & 1);
  else if (near) { q.disc(0, -21, 10.5, '#b87838'); q.disc(0, -21, 9.4, '#2c2044'); { const m = passed(KICKS, t); for (let i = 0; i < 8; i++) { const [a, b] = round(i * 45 + m * 22.5, 6.6); q.rect(a - 1.2, b - 22.2, 2.4, 2.4, '#e8b058'); } q.disc(0, -21, 4.8, '#e8b058'); q.disc(0, -21, 3, '#2c2044'); q.disc(0, -21, 1.2, '#e8b058'); } }
  else { const x = Math.round(q.x), y = Math.round(q.y - 21 * q.s); WHEEL[q.s > 0.4 ? passed(KICKS, t) & 1 : 0]!.forEach((row, b) => [...row].forEach((c, a) => { if (c !== '.') q.p.dot(x + a - 4, y + b - 4, WHEEL_INKS[c]!); })); }
  // ten to five, and the minutes go on with the song
  for (const [a, len, w] of [[h, 27, 5], [m, 40, 3]] as const) { q.line(...round(a + 180, 7), ...round(a, len), '#241c3c', w); q.line(...round(a, 8), ...round(a, len - 3), '#5c5488', w - 2); }
  // before the crash `arm` says where the second hand is
  const deg = arm ? arm[0] : second, [bx, by] = round(deg, arm ? arm[1] : 44), [tx, ty] = round(deg + 180, 13);
  if (near) q.line(tx, ty, bx, by, '#5c2c28', 3); q.line(tx, ty, bx, by, '#f0b84c', 1.4); q.disc(bx, by, 6.4, '#5c2c28'); q.disc(bx, by, 5.4, '#e8a840'); q.disc(bx - 1, by - 1, 3.4, '#ffe08c'); q.rect(bx - 2.6, by - 3, 2, 1.4, '#fffbe0'); if (near) { q.disc(0, 0, 4, '#5c2c28'); q.disc(-0.4, -0.4, 2.6, '#ffd070'); } else { const x = Math.round(q.x), y = Math.round(q.y); q.p.rect(x - 1, y - 1, 3, 3, '#5c2c28'); q.p.dot(x, y, '#ffd070'); }
  if (!words || q.s < 0.4) return;
  kana.forEach((c, i) => { const s = t - c.at; if (s < -0.017) return; const [x, y] = round(243 + i * 26, R - 21); const n = Math.max(1, Math.round(q.s)); k.put(q.p, c.ch, q.x + x * q.s, q.y + y * q.s - (s < 0.08 ? 2 * n : 0), s < 0.3 ? '#c83c40' : '#2c2048', n, '#fff0cc'); });
}
/** The English on the clock with its middle at (x, y), which is `n` times as large as in the bridge. */
export function dialEnglish(k: Kit, p: Hand, t: number, x: number, y: number, n: number) { if (n > 0.85) english(p, k.lines[36]!, t, x, y + 32 * n, { color: '#54307c', edge: '#fff0cc', align: 'middle', wide: 90, lead: 10 }); }
const WALL_W = FINE.w / 2, WALL_H = FINE.h / 2, wallFine = { key: '', dots: new Uint32Array(FINE.w * FINE.h), whole: new Uint32Array(WALL_W * WALL_H) };
/** Puts a whole dot on a page of half dots. */
const whole = (out: Uint32Array, X: number, Y: number, c: number) => { const o = Y * 2 * FINE.w + X * 2; out[o] = out[o + 1] = out[o + FINE.w] = out[o + FINE.w + 1] = c; };
/** The page of the clock at `t`: the paper and the English in whole dots, and all clocks in half dots, as in the telescope (`scope` in _sleep-drift-moon.ts). */
export function clockPage(k: Kit, out: Uint32Array, t: number) {
  const key = wallKey(t), [x, y] = FINE.at, X = x / 2, Y = y / 2; if (wallFine.key !== key) { wallFine.key = key; paint(k.a, wallFine.whole, WALL_W, WALL_H, null, (p) => paper(p, X, Y, 1)); const d = k.a.dots, to = wallFine.dots; for (let j = 0, i = 0; j < WALL_H; j++) for (let a = 0; a < WALL_W; a++, i++) whole(to, a, j, wallFine.whole[i]!);
    for (let v = 0; v < FINE.h; v += H) for (let u = 0; u < FINE.w; u += W) { for (let j = 0; j < H; j++) d.set(to.subarray((v + j) * FINE.w + u, (v + j) * FINE.w + u + W), j * W); clocks(k.a, t, x - u, y - v, 2, undefined, true); for (let j = 0; j < H; j++) to.set(d.subarray(j * W, (j + 1) * W), (v + j) * FINE.w + u); } }
  out.set(wallFine.dots); paint(k.a, out, FINE.w, FINE.h, out, (p) => dial(k, new Pen(p, x, y, 2), t, true), [x - 140, y - 140, x + 144, y + 148]);
  const p = k.a; p.dots.fill(0); dialEnglish(k, p, t, W / 2, 60, 1); for (let j = 60; j < 134; j++) for (let i = W / 2 - 70; i < W / 2 + 70; i++) { const c = p.dots[j * W + i]!; if (c) whole(out, X + i - W / 2, Y + j - 60, c); }
}

// ---- the studio ----------------------------------------------------------------------------------------------------------------------------
const FOOT = 142, DESK = { x: 58, y: 148, w: 204, h: 42 } as const, O = '#241434';
/** The colour that stands for the wall in the drawings of the studio. Nothing in them has it. It is near the blue of the wall, so that `Shrink` keeps the dark lines that are beside the wall. */
const HOLE = '#2c2c5f', HOLED = abgr(HOLE);
/** A soft light on the wall behind the host and its guest. `z` is how many dots there are for one of the studio, and (x, y) the corner of the part on the page. */
const lightOn = (p: Hand, z: number, x: number, y: number) => { shine(p, 104 * z - x, 110 * z - y, 74 * z, '#6c5cb0', 0.5); shine(p, 226 * z - x, 124 * z - y, 50 * z, '#4c78b0', 0.4); };
/** The wall of the studio without the clock of the song, on a page with `z` dots for one of the studio. It is drawn again on a snare. Only the part over the floor is there. */
class Back {
  readonly w: number; readonly h: number; readonly dots: Uint32Array; private key = '';
  constructor(readonly z: number) { this.w = STUDIO.w * z; this.h = STUDIO.h * z; this.dots = new Uint32Array(this.w * this.h); }
  at(k: Kit, t: number): Uint32Array {
    const key = wallKey(t), { w, z, dots } = this, p = k.a, cx = CLOCK.x * z, cy = CLOCK.y * z, high = Math.ceil(FOOT * z); if (this.key === key) return dots; this.key = key;
    for (let y = 0; y < high; y += H) for (let x = 0; x < w; x += W) { const a = Math.min(W, w - x); paper(p, cx - x, cy - y, z / 3); clocks(p, t, cx - x, cy - y, z / 3, undefined, true); lightOn(p, z, x, y); for (let j = 0; j < Math.min(H, high - y); j++) dots.set(p.dots.subarray(j * W, j * W + a), (y + j) * w + x); }
    return dots;
  }
}
/** From the wall of clocks (6 dots for one of the studio) to the dots of the studio was too far, and in the television the clocks were blots (the director). So the studio has a fine wall, and the near television
 *  has one with 2 x 2 dots for one of its picture. The rough one is only for the television on the beach. */
const ROUGH = new Back(1), STUDIO_WALL = new Back(2), NEAR_WALL = new Back((SIZES[0].w * 2) / STUDIO.w);
/** Puts the drawing `before` on a page of a wall with 2 x 2 dots for each of its dots. */
function doubled(before: Uint32Array, w: number, h: number, out: Uint32Array) { for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const c = before[i]!; if (c === HOLED) continue; const o = y * w * 4 + x * 2; out[o] = out[o + 1] = out[o + w * 2] = out[o + w * 2 + 1] = c; } }
/** All that does not move before the wall: the curtains at its sides, and the floor. */
function room(p: Hand) {
  p.rect(0, 0, STUDIO.w, STUDIO.h, HOLE);
  p.rect(0, FOOT - 5, STUDIO.w, 5, '#5c5490'); p.rect(0, FOOT - 5, STUDIO.w, 1, '#8c84c0');
  for (let y = FOOT; y < STUDIO.h; y++) p.rect(0, y, STUDIO.w, 1, y === FOOT ? '#2c1838' : y < 204 ? '#5c3454' : y < 207 ? '#e8b070' : '#2c1838');
  for (let i = -14; i < 15; i++) p.line(160 + i * 14, FOOT + 1, 160 + i * 21, 203, '#4c2848'); p.rect(0, 200, STUDIO.w, 4, '#7c4860'); p.rect(0, 200, STUDIO.w, 1, '#a86c78');
  // the curtains hang at both sides, with a cord of gold, and a border of cloth over them
  for (const f of [0, 1]) for (let i = 0; i < 46; i++) { const x = f ? STUDIO.w - 1 - i : i, fold = i % 9, c = ['#5c1c3c', '#7c2848', '#a83c58', '#c85868', '#b84860', '#a03850', '#8c3050', '#702444', '#541a38'][fold]!, end = i < 34 ? 198 - (fold === 3 ? 0 : 1) : 40 + (46 - i) * 7; p.rect(x, 0, 1, Math.min(end, 199), c); }
  for (const f of [0, 1]) { const x = f ? STUDIO.w - 36 : 0; p.rect(x, 118, 36, 5, '#8c5428'); p.rect(x, 118, 36, 3, '#f0b850'); p.rect(x, 118, 36, 1, '#fff0a8'); }
  for (let x = 0; x < STUDIO.w; x++) { const u = (x % 40) / 40, deep = 22 + Math.round(12 * Math.sin(u * Math.PI)); p.rect(x, 0, 1, deep, x % 40 < 2 ? '#541a38' : (x % 8 < 3 ? '#b84860' : '#8c3050')); p.rect(x, deep, 1, 2, '#f0b850'); p.rect(x, deep + 2, 1, 1, '#8c5428'); }
}
const roomNow = { there: false, dots: new Uint32Array(STUDIO.w * STUDIO.h) };

/** True while the host has its eyes open. */
const looking = (t: number) => Math.floor(t * 1.3) % 5 === 2;
/** The host, its hooves on the desk at (0, 0). `up` (0 to 1) is how high the open hand is, `open` how open its mouth is, `lamp` the light of its hat. */
function sheep(q: Pen, bob: number, up: number, open: number, lamp: number, t: number) {
  const wool = '#fff8ec', low = '#c8bce0', skin = '#fce8d4', coat = '#ffc848', dark = '#d88c30', y = bob;
  // the suit, the shirt and a large bow tie
  q.rect(-19, -30 + y, 38, 34, O); q.rect(-21, -24 + y, 42, 28, O); q.rect(-18, -29 + y, 36, 33, coat); q.rect(-20, -23 + y, 40, 27, coat); q.rect(9, -29 + y, 11, 33, dark); q.rect(-18, -29 + y, 36, 1, '#fff0a0'); q.poly([[-8, -30 + y], [9, -30 + y], [1, -6 + y]], '#fff8f0'); for (const s of [-1, 1]) q.line(s * 9, -29 + y, s * 1.5, -5 + y, '#b87028', 1); q.rect(0, -3 + y, 2, 2, '#b87028');
  // the far arm holds the microphone, and the near one shows us the words
  const arm = (pts: readonly P2[]) => { for (const [c, w] of [[O, 11], [coat, 9]] as const) for (let i = 1; i < pts.length; i++) q.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c, w); };
  arm([[-16, -20 + y], [-27, -11 + y], [-17, -24 + y]]); q.line(-14, -29 + y, -9, -37 + y, O, 5); q.line(-14, -29 + y, -10, -35 + y, '#8c84a8', 3); q.disc(-8, -39 + y, 4.6, O); q.disc(-8, -39 + y, 3.6, '#c8c0dc'); q.rect(-10, -41 + y, 2, 2, '#ffffff'); q.disc(-16, -27 + y, 4.6, O); q.disc(-16, -27 + y, 3.6, '#7c5c74');
  const hx = 36 + 2 * up, hy = -16 - 22 * up + y; arm([[17, -20 + y], [28, -11 - 6 * up + y], [hx - 3, hy + 3]]); q.disc(hx, hy, 5, O); q.disc(hx, hy, 4, '#7c5c74'); q.rect(hx - 1, hy - 5, 2, 4, O);
  // wool all round its head. Its long face comes out of it, with ears that hang to the sides and two small horns
  const puffs: readonly (readonly [number, number, number])[] = [[-15, -42, 7], [-19, -51, 7], [-16, -61, 8], [-7, -67, 9], [6, -68, 9], [16, -61, 8], [19, -51, 7], [15, -42, 7], [-8, -34, 7], [8, -34, 7]];
  for (const [a, b, r] of puffs) q.disc(a, b + y, r + 1, O); for (const [a, b, r] of puffs) { q.disc(a, b + y, r, b > -46 ? low : wool); q.disc(a - 1, b - 1 + y, r - 2, wool); }
  for (const s of [-1, 1]) { q.poly([[s * 10, -56 + y], [s * 26, -53 + y], [s * 33, -44 + y], [s * 25, -43 + y], [s * 10, -48 + y]], O); q.poly([[s * 11, -55 + y], [s * 25, -52 + y], [s * 31, -45 + y], [s * 25, -44 + y], [s * 11, -49 + y]], skin); q.poly([[s * 15, -52 + y], [s * 24, -50 + y], [s * 27, -46 + y], [s * 15, -49 + y]], '#f0a0a8'); }
  for (const s of [-1, 1]) { q.disc(s * 15, -60 + y, 6, O); q.disc(s * 15, -60 + y, 5, '#d8a868'); q.disc(s * 16, -59 + y, 3, O); q.disc(s * 16, -59 + y, 2, '#f0d0a0'); for (const [i, j] of [[-3, -3], [0, -4], [-4, 0]] as const) q.rect(s * (15 + i), -60 + j + y, 1, 1, '#8c5c40'); }
  q.disc(0, -53 + y, 10.6, O); q.rect(-10, -53 + y, 21, 14, O); q.disc(0, -39.5 + y, 10.6, O); q.disc(0, -53 + y, 9.6, skin); q.rect(-9, -53 + y, 19, 14, skin); q.disc(0, -39.5 + y, 9.6, skin); q.disc(0, -38 + y, 7.6, '#fff8f0');
  for (const [a, b, r] of [[-7, -62, 5], [0, -64, 6], [7, -62, 5]] as const) { q.disc(a, b + 1 + y, r, low); q.disc(a, b + y, r, wool); }
  // happy eyes far from each other, red cheeks, a nose and a mouth that goes with the voice
  const looks = looking(t); for (const s of [-1, 1]) { const x = s * 6 + 0.5; if (looks) { q.rect(x - 1, -54 + y, 2, 4, O); q.rect(x - 1, -54 + y, 1, 1, '#ffffff'); } else { q.rect(x - 2, -52 + y, 1, 2, O); q.rect(x - 1, -53 + y, 2, 1, O); q.rect(x + 1, -52 + y, 1, 2, O); } q.rect(x + s - 1.5, -48 + y, 3, 2, '#ffa8a0'); }
  q.rect(-3, -44 + y, 7, 2, '#e07c88'); q.rect(-1, -42 + y, 3, 1, '#e07c88'); q.rect(0, -41 + y, 1, 2, O); if (open > 0) { q.rect(-3, -39 + y, 7, 1 + 4 * open, O); q.rect(-2, -39 + y, 5, 4 * open, '#b84058'); q.rect(-1, -39 + y + 3 * open, 3, 1, '#ff9ca0'); } else { q.rect(-3, -39 + y, 3, 1, O); q.rect(1, -39 + y, 3, 1, O); }
  // the bow tie
  q.poly([[-13, -32 + y], [-1, -27 + y], [-13, -20 + y]], O); q.poly([[15, -32 + y], [3, -27 + y], [15, -20 + y]], O); q.poly([[-12, -30 + y], [-1, -26 + y], [-12, -22 + y]], '#f0506c'); q.poly([[14, -30 + y], [3, -26 + y], [14, -22 + y]], '#f0506c'); q.rect(-1, -29 + y, 4, 6, '#a82c50');
  // the lamp on its head
  q.rect(-1, -78 + y, 3, 5, '#b87838'); const shade = mix('#e0905c', '#fff0b0', lamp), rim = mix('#8c4c48', '#ffc868', lamp); q.poly([[-9, -92 + y], [11, -92 + y], [17, -75 + y], [-15, -75 + y]], O); q.poly([[-7, -91 + y], [9, -91 + y], [15, -76 + y], [-13, -76 + y]], shade); for (const x of [-7, 0, 7]) q.line(x * 0.7 + 1, -91 + y, x * 1.25 + 1, -77 + y, rim); q.rect(-13, -78 + y, 28, 2, rim); q.rect(0, -95 + y, 2, 3, '#e8b058');
}
/** The guest: a fish with a bow tie in a bowl of water, with its own microphone. (0, 0) is the foot of the bowl. */
function fish(q: Pen, t: number, happy: boolean) {
  const s = held(t, 8), x = Math.round(Math.sin(s * 1.3) * 3), y = Math.round(Math.sin(s * 2.1) * 1.5) - (happy ? Math.floor(s * 6) % 2 : 0); q.disc(0, -21, 22, O); q.disc(0, -21, 21, '#c8f0f4'); q.disc(0, -20, 19.4, '#3c88b8'); q.rect(-20, -44, 40, 12, '#33335f'); q.rect(-17, -40, 34, 3, O); q.rect(-16, -39, 32, 2, '#e8fcff'); q.disc(0, -18, 17, '#4c9cc8'); q.rect(-19, -33, 38, 1, '#e8fcff');
  q.poly([[x - 9, -20 + y], [x - 17, -27 + y], [x - 16, -13 + y]], '#e8783c'); q.disc(x, -20 + y, 9.6, '#c85c34'); q.disc(x, -20.5 + y, 8.8, '#f89c48'); q.disc(x + 1, -17 + y, 5.4, '#ffd890'); q.rect(x + 3, -25 + y, 4, 4, '#ffffff'); q.rect(x + 5, -24 + y, 2, 3, O); q.rect(x + 2, -21 + y, 3, 1, '#ff8c84'); q.rect(x + 7, -18 + y, 2, happy ? 2 : 1, '#8c2c48');
  q.poly([[x - 5, -14 + y], [x, -11 + y], [x - 5, -8 + y]], '#6c4cb0'); q.poly([[x + 5, -14 + y], [x, -11 + y], [x + 5, -8 + y]], '#6c4cb0'); q.rect(x - 1, -12 + y, 2, 3, '#c8a8ff'); for (let i = 0; i < 3; i++) { const u = (s * 0.5 + i / 3) % 1; q.rect(9 + Math.sin(u * 9 + i) * 2, -10 - u * 20, 2, 2, '#d8fcff'); } q.rect(-14, -29, 3, 6, '#f0ffff'); q.rect(-11, -32, 4, 2, '#f0ffff'); q.disc(0, -1, 9, O); q.rect(-10, -3, 20, 4, O); q.rect(-9, -3, 18, 2, '#8cc4d8');
}
/** The lamp sign over the guest: a face that laughs. It tells the people when. */
function sign(p: Hand, x: number, y: number, on: boolean, t: number) {
  p.rect(x - 11, 24, 1, y - 38, '#141030'); p.rect(x + 10, 24, 1, y - 38, '#141030'); p.box(x - 19, y - 15, 38, 30, O, on ? '#e85c5c' : '#5c3050'); p.rect(x - 14, y - 10, 28, 20, on ? '#fff4c0' : '#382444'); const c = on ? '#c83c50' : '#6c4c74'; for (const s of [-1, 1]) { p.rect(x + s * 6 - 2, y - 4, 1, 2, c); p.rect(x + s * 6 - 1, y - 5, 2, 1, c); p.rect(x + s * 6 + 1, y - 4, 1, 2, c); } p.rect(x - 6, y + 1, 12, 2, c); p.rect(x - 5, y + 3, 10, 2, c); p.rect(x - 3, y + 5, 6, 1, c);
  const lamp = (i: number, a: number, b: number) => p.rect(x + a, y + b, 2, 2, on && (i + Math.floor(t * 6)) % 2 ? '#fffbe0' : '#a87048'); for (let i = 0; i < 7; i++) { lamp(i, -17 + i * 5.4, -13); lamp(i + 1, -17 + i * 5.4, 11); } for (let i = 1; i < 4; i++) { lamp(i, -17, -13 + i * 6); lamp(i + 1, 15.4, -13 + i * 6); }
}
/** The people before the stage: sheep too, from behind. */
function people(p: Hand, t: number) {
  const beat = passed(HEAVY, t), s = beat ? t - HEAVY[beat - 1]! : 9;
  for (const row of [0, 1]) for (let i = 0; i < 9; i++) { const x = 6 + i * 39 + row * 19, hop = s < 0.24 && (i + row + beat) % 2 ? 2 : 0, y = 231 + row * 15 - hop, c = row ? '#140e28' : '#241a3c', rim = row ? '#3c2c58' : '#6c4c74'; for (const [a, b, r] of [[-8, 2, 7], [8, 2, 7], [0, -4, 9], [0, 14, 15]] as const) { disc(p, x + a, y + b, r + 1, rim); } for (const [a, b, r] of [[-8, 3, 7], [8, 3, 7], [0, -3, 9], [0, 15, 15]] as const) disc(p, x + a, y + b, r + 1, c); for (const f of [-1, 1]) p.rect(x + f * 17 - 4, y + 2, 8, 4, c); }
}
/** Line 37 on the desk: one lit field for each kana, and the English. */
function deskText(k: Kit, p: Hand, t: number) {
  const { x, y } = DESK; k.kana(37).forEach((c, i) => { const X = Math.round(x + 6 + i * 19.3), on = t - c.at, lit1 = on >= -0.017; p.box(X, y + 9, 19, 21, O, lit1 ? (on < 0.12 ? '#ffffff' : '#fff0b8') : '#4c2444'); if (lit1) k.put(p, c.ch, X + 9.5, y + 19.5 - (on < 0.08 ? 1 : 0), on < 0.3 ? '#d83850' : '#4c1c48'); });
  english(p, k.lines[37]!, t, 160, y + 33, { color: '#ffe8c0', edge: '#4c1838', align: 'middle' });
}
/** Only this text, on its own page. It lies over the studio in the near television, so the text is the same drawing there (the director). */
export function labelPage(k: Kit, out: Uint32Array, t: number) { const { x, y, w, h } = LABEL, p = k.b; p.dots.fill(0); p.within(-x, -y, STUDIO.w, STUDIO.h, () => deskText(k, p, t)); p.part(out, w, h); }
/** The kana of the desk in 7 x 7 dots. */
const TINY: Readonly<Record<string, Rows>> = { テ: ['.#####.', '.......', '#######', '...#...', '...#...', '..#....', '.#.....'], レ: ['.#.....', '.#.....', '.#.....', '.#...#.', '.#..#..', '.#.#...', '.##....'], ビ: ['#...#.#', '#......', '#..##..', '###....', '#......', '#......', '.#####.'], の: ['..###..', '.#.#.#.', '#..#..#', '#..#..#', '#.#...#', '.#...#.', '....#..'], し: ['.#.....', '.#.....', '.#.....', '.#.....', '.#.....', '.#...#.', '..###..'], か: ['..#....', '..#..#.', '#####.#', '..#.#.#', '.#..#..', '.#..#..', '#..#...'], い: ['#....#.', '#.....#', '#.....#', '#.....#', '#......', '#.#....', '.#.....'], ゃ: ['.......', '..#.#..', '..####.', '###...#', '..#.##.', '...#...', '...#...'], や: ['.#.#...', '.#..#..', '.#####.', '##....#', '..#..#.', '..###..', '...#...'] };
/** The text of the desk for the beach, in half as many dots: small kana, and a mark for each letter of the English. */
export function farLabel(k: Kit, out: Uint32Array, t: number) {
  const w = LABEL.w / 2, h = LABEL.h / 2, p = k.b, at = (i: number) => Math.round((DESK.x + 6 + i * 19.3 - LABEL.x) / 2), kana = k.kana(37), text = k.lines[37]!.written!.phrases[0]!.text; p.dots.fill(0); p.rect(at(0), 1, at(kana.length) - at(0) + 1, 11, O);
  kana.forEach((c, i) => { const X = at(i) + 1, n = at(i + 1) - at(i) - 1; p.rect(X, 2, n, 9, t >= c.at - 0.017 ? '#fff0b8' : '#4c2444'); if (t >= c.at - 0.017) TINY[c.ch]!.forEach((row, b) => { for (let a = 0; a < 7; a++) if (row[a] === '#') p.rect(X + ((n - 7) >> 1) + a, 3 + b, 1, 1, '#4c1c48'); }); });
  let x = w / 2 - smallWide(text) / 4; for (const ch of text) { const n = (smallWide(ch) + 1) / 2, tall = 'ht'.includes(ch) || ch < 'a' ? 3 : 2; if (ch !== ' ') p.rect(x, 17 - tall, Math.max(1, Math.round(n) - 1), tall, '#e8c8a8'); x += n; } p.part(out, w, h);
}
const front = { at: NaN, dots: new Uint32Array(STUDIO.w * STUDIO.h) };
/** All that is before the wall at `t`, without the words. It has HOLED where one sees the wall. */
function frontAt(k: Kit, t: number): Uint32Array {
  if (front.at === t) return front.dots; front.at = t; if (!roomNow.there) { roomNow.there = true; paint(k.a, roomNow.dots, STUDIO.w, STUDIO.h, null, room); }
  paint(k.a, front.dots, STUDIO.w, STUDIO.h, roomNow.dots, (p) => { p.t = t; show(k, p, t); }); return front.dots;
}
/** Puts the clock of the song on a wall that has `z` dots for one of the studio. */
const hangDial = (k: Kit, out: Uint32Array, z: number, t: number) => { const x = CLOCK.x * z, y = CLOCK.y * z, r = 24 * z; paint(k.a, out, STUDIO.w * z, STUDIO.h * z, out, (p) => dial(k, new Pen(p, x, y, z / 3), t, false), [Math.floor(x - r), Math.floor(y - r), x + r, y + r]); };
const picture = { at: NaN, dots: new Uint32Array(STUDIO.w * STUDIO.h) };
/** The studio at `t` in its own dots, without its words. Each size is made from it, so they all have the same shapes. */
function pictureAt(k: Kit, t: number): Uint32Array {
  const out = picture.dots; if (picture.at === t) return out; picture.at = t; const before = frontAt(k, t); out.set(ROUGH.at(k, t)); hangDial(k, out, 1, t);
  for (let i = 0; i < out.length; i++) if (before[i] !== HOLED) out[i] = before[i]!; return out;
}
const small = SIZES.map(({ w, h }) => new DotShrink(STUDIO.w, STUDIO.h, w, h));
/** The studio in the size `i` of SIZES: the large picture with fewer dots. The page of the first one has 2 x 2 dots for each, for its wall. In the smallest one the faces and the small things are drawn by hand on it (the director). */
export function studioSize(k: Kit, out: Uint32Array, t: number, i: number) {
  if (!i) { out.set(NEAR_WALL.at(k, t)); hangDial(k, out, NEAR_WALL.z, t); doubled(small[0]!.of(frontAt(k, t)), SIZES[0].w, SIZES[0].h, out); return; }
  out.set(small[1]!.of(pictureAt(k, t))); const p = k.b, { w, h } = SIZES[1];
  for (let y = 0; y < h; y++) p.dots.set(out.subarray(y * w, y * w + w), y * W); byHand(p, t); p.part(out, w, h);
}
/** One horn of the host in few dots, and the other one is its mirror. */
const HORN: Rows = ['.oooo.', 'ohhhho', 'ohoPho', 'ohohho', '.ohoo.'], CURL: Inks = { o: O, h: '#d8a868', P: '#f0d0a0' };
/** What gets lost in 150 dots: the eyes and the horns of the host, the hands of the clock, the sign with its cords, and the rim of the bowl. All places are in these dots. */
function byHand(p: Hand, t: number) {
  const dot = (x: number, y: number, c: string) => p.rect(x, y, 1, 1, c), arc = (x: number, y: number, c: string) => { dot(x, y + 1, c); dot(x + 1, y, c); dot(x + 2, y + 1, c); };
  // the host: happy eyes, and now and then they are open
  p.spr(HORN, CURL, 41, 43); p.spr(HORN.map((r) => [...r].reverse().join('')), CURL, 55, 43); p.rect(44, 45, 8, 2, '#fce8d4');
  if (looking(t)) for (const x of [45, 50]) p.rect(x, 45, 1, 2, O); else { arc(44, 45, O); arc(49, 45, O); }
  // the clock: a window with a wheel, two dark hands and the brass one
  const { m, h, second } = handsAt(t), face = '#fff0cc', to = (deg: number, r: number): P2 => { const [x, y] = round(deg, r); return [Math.round(75 + x), Math.round(37 + y)]; };
  disc(p, 75, 37, 7, face); p.rect(74, 32, 3, 3, '#dcb478'); p.rect(74, 33, 3, 1, '#b87838'); p.rect(75, 32, 1, 3, '#b87838'); dot(75, 33, '#2c2044'); p.line(75, 37, ...to(second, 7), '#d89838', 1); const [bx, by] = to(second, 6.4); p.rect(bx - 1, by - 1, 2, 2, '#e8a840'); p.line(75, 37, ...to(m, 6), '#4c4478', 1); p.line(75, 37, ...to(h, 4), '#241c3c', 1); dot(75, 37, '#5c2c28');
  // the sign
  for (const x of [113, 122]) p.rect(x, 13, 1, 11, '#141030'); p.box(109, 24, 18, 14, O, '#e85c5c'); p.rect(112, 27, 12, 8, '#fff4c0'); const lamp = (n: number, x: number, y: number) => dot(x, y, (n + Math.floor(t * 6)) % 2 ? '#fffbe0' : '#a87048'); for (let i = 0; i < 6; i++) { lamp(i, 110 + i * 3, 25); lamp(i + 1, 110 + i * 3, 36); } for (let i = 1; i < 4; i++) { lamp(i, 110, 25 + i * 3); lamp(i + 1, 125, 25 + i * 3); }
  const red = '#c83c50'; arc(113, 28, red); arc(120, 28, red); p.rect(115, 31, 6, 2, red); p.rect(116, 33, 4, 1, red);
  // the bowl
  p.rect(98, 51, 17, 1, O); p.rect(99, 52, 15, 1, '#e8fcff');
}
const texted = new Uint32Array(STUDIO.w * STUDIO.h);
/** The page of the studio at `t`, with 2 x 2 dots for one of the studio: only the wall and its clocks are so fine. */
export function studioPage(k: Kit, out: Uint32Array, t: number) {
  const { w, h } = STUDIO; texted.set(frontAt(k, t)); paint(k.a, texted, w, h, texted, (p) => { p.t = t; deskText(k, p, t); }, [LABEL.x, LABEL.y, LABEL.x + LABEL.w, LABEL.y + LABEL.h]);
  out.set(STUDIO_WALL.at(k, t)); hangDial(k, out, 2, t); doubled(texted, w, h, out);
}
/** All that moves before the wall of the studio, but not its words. */
function show(k: Kit, p: Hand, t: number) {
  const kana = k.kana(37), n = kana.filter((c) => t >= c.at - 0.017).length, last = n ? kana[n - 1]!.at : -9, s = t - last, sings = t < 198.7 && n > 0, laughs = t > 198.3, bob = s < 0.09 ? 1 : 0;
    sign(p, 252, 66, laughs, t);
    // the two of them jump up from behind the desk when the view gets there
    const q = new Pen(p, 102, DESK.y + 1 + 100 * (1 - slam(t, HOST + 0.05, 0.2)) - jolt(t, HOST + 0.05, 3), 1); p.within(0, 0, STUDIO.w, DESK.y, () => sheep(q, laughs ? Math.floor(held(t, 8) * 4) % 2 : bob, soft(clamp01(sings ? 0.25 + 0.75 * (n % 2) : laughs ? 1 : 0.2)), sings && s < 0.24 ? 1 : laughs ? 0.7 : 0, sings ? Math.max(0.35, 1 - s / 0.4) : 0.35, t)); p.within(0, 0, STUDIO.w, DESK.y, () => fish(new Pen(p, 226, DESK.y + 1 + 50 * (1 - slam(t, HOST + 0.16, 0.16)) - jolt(t, HOST + 0.16, 2), 1), t, laughs));
    // the desk: a round edge of brass, its lamps go round on the kicks, and one lit field for each kana
    const { x, y, w, h } = DESK; p.rect(x - 6, y - 2, w + 12, 8, O); p.rect(x - 5, y - 1, w + 10, 5, '#e8a860'); p.rect(x - 5, y - 1, w + 10, 1, '#fff0b8'); p.rect(x - 5, y + 4, w + 10, 1, '#a86440'); p.rect(x - 1, y + 6, w + 2, h + 6, O); p.rect(x, y + 6, w, h + 5, '#7c2c4c'); p.rect(x, y + 6, w, 1, '#4c1838'); p.rect(x, y + h + 8, w, 3, '#c87c50');
    people(p, t);
}

// ---- the studio from far --------------------------------------------------------------------------------------------------------------------
/** The host in few dots, for a small glass. */
const SHEEP: Rows = ['.....LLLLL.....', '....LLLLLLL....', '....yyyyyyy....', '....wwwwwww....', '...wwwwwwwww...', '..wwwwwwwwwww..', '..hHwssssswHh..', 'eewwwosssowwwee', '.eewwcssscwwee.', '...wwsnnnsww...', '....WsssssW....', '....CrrRrrC....', '..CCCrrRrrCCC..', '.CCCCwwRwwCCCC.', 'CCCCCCwwwCCCCCC', 'CCCCCCwwwCCCCCC'];
const FLEECE: Inks = { L: '#d8845c', y: '#ffd070', w: '#fff8ec', W: '#cfc2e4', h: '#e0a860', H: '#8c5440', s: '#fcd8bc', o: '#241434', e: '#e8b8b0', c: '#ff9c98', n: '#e07c88', C: '#ffc848', r: '#f0506c', R: '#a82c50' };
/** The host, the upper left corner of its drawing at (x, y). It waves with one hand, and `talks` opens its mouth. */
export function smallSheep(p: Pick<Hand, 'rect'>, x: number, y: number, wave: number, talks: boolean) {
  // its dark line, and then its dots
  SHEEP.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') { p.rect(x + i - 1, y + j, 3, 1, '#241434'); p.rect(x + i, y + j - 1, 1, 2, '#241434'); } }); p.rect(x + 13, y + 9 - wave, 5, 6, '#241434');
  SHEEP.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]!; if (c !== '.') p.rect(x + i, y + j, 1, 1, FLEECE[c]!); } }); if (talks) p.rect(x + 6, y + 10, 3, 1, '#b84058');
  p.rect(x + 14, y + 12 - wave, 2, 3, '#ffc848'); p.rect(x + 15, y + 10 - wave, 2, 2, '#7c5c74');
}
