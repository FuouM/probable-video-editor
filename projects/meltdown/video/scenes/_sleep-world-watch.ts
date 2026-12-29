// "Sleep", 4:54 to 4:57: her wrist watch from near (the director: "as she look at the watch on her hands, the gears, telling the time is already sunrise").
// It has no closed face: one sees its gears. 14 of them stand in a ring, one for each kana of line 54. A gear drops onto its post when it is sung, and turns
// with the one before it. The last one closes the ring, and then all of them turn together. In the middle the hands go to 6:47, and in the small window a
// disc turns the moon out and the sun in. The gold light goes over the watch from the right, and the hands land with it.
// The picture cuts to it and away from it (the director: a cut, not animated). We see it as she does: her sleeve is on the left, her hand goes up to the right, and her
// wrist is slimmer than the watch. What is not her arm is empty, and what she sees under it is in _sleep-world-pov.ts.
import { DotPage, abgr, blend, bright } from '@pve/engine/dotpage';
import { DIAL_AT, clockOf } from './_sleep-world-clock';
import { clamp01, dither, jolt, lerp, mix, ramp, slam, soft, type Hand, type Kit } from './_sleep-kit';

export const WW = 512, WH = 288;
const CX = WW / 2, CY = WH / 2, TAU = Math.PI * 2, LINE = 54;
// ---- the gears --------------------------------------------------------------------------------------------------------------------
const COUNT = 14, RING = 60, TEETH = 12, SIZE = 33, MID = 16;
const post = (i: number): readonly [number, number] => { const a = (i / COUNT) * TAU - Math.PI / 2 - TAU / COUNT / 2; return [CX + Math.cos(a) * RING, CY + Math.sin(a) * RING]; };
/** The angle of each gear at rest, so that each tooth is in a gap of the next gear. What is left over at the end of the ring is shared by all. */
const REST: readonly number[] = (() => {
  const to = (i: number) => { const [a, b] = post(i), [c, d] = post((i + 1) % COUNT); return Math.atan2(d - b, c - a); }, next = (a: number, i: number) => { const b = to(i); return b + Math.PI - (Math.PI - TEETH * (b - a)) / TEETH; }, at = [0];
  for (let i = 0; i < COUNT; i++) at.push(next(at[i]!, i)); const tooth = TAU / TEETH; let left = (at[COUNT]! - at[0]!) % tooth; if (left > tooth / 2) left -= tooth; if (left < -tooth / 2) left += tooth;
  return at.slice(0, COUNT).map((a, i) => a - (left * i) / COUNT * (i % 2 ? -1 : 1) * 0.5);
})();
/** For each dot of a gear: its angle, and how far it is from the middle. */
const angles = new Float32Array(SIZE * SIZE), fars = new Float32Array(SIZE * SIZE);
for (let j = 0, n = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, n++) { angles[n] = Math.atan2(j - MID, i - MID); fars[n] = Math.hypot(i - MID, j - MID); }
/** How far the ring has turned: one half of a tooth with each kana, a slow way between them, and a fast and even one when the ring is closed. */
function turnOf(t: number, at: readonly number[]): number {
  const tooth = TAU / TEETH, last = at.at(-1)!; let a = 0; for (const q of at) a += slam(t, q + 0.1, 0.13) * tooth * 0.5; return a + Math.max(0, t - at[0]!) * 0.12 + Math.max(0, t - last) ** 1.6 * 1.5;
}
const METAL = [['#6c3820', '#c88434', '#f0b850', '#ffe494', '#fff3d0'], ['#4c4264', '#8c84ac', '#b8b4d4', '#e4e4f8', '#f6f2ff']] as const;
function gear(p: DotPage, i: number, turn: number, drop: number, hot: number, gold: number) {
  const [x, y] = post(i), a = REST[i]! + (i % 2 ? -turn : turn), M = METAL[i % 2]!.map((c) => mix(mix(c, '#7c80c8', 0.3 * (1 - gold)), '#ffffff', hot * 0.55)), [line, low, mid, high, face] = M as [string, string, string, string, string];
  const X = Math.round(x) - MID, Y = Math.round(y - drop) - MID, far = 2 + Math.round(drop * 0.5), dark = abgr('#120c24');
  p.each(X + far, Y + 2 + Math.round(drop * 1.4), SIZE, SIZE, (v, u, w) => { const n = (w - Y - 2 - Math.round(drop * 1.4)) * SIZE + u - X - far; return fars[n]! < 14 ? blend(v, dark, 13) : v; });
  const ink = { line: abgr(line), low: abgr(low), mid: abgr(mid), high: abgr(high), face: abgr(face) }; for (let j = 0, n = 0; j < SIZE; j++) for (let q = 0; q < SIZE; q++, n++) {
    const d = fars[n]!; if (d > 15.6) continue; const w = Math.cos((angles[n]! - a) * TEETH), out = 13.5 + clamp01(w * 1.6 + 0.5) * 2 - 0.6; if (d > out) continue; const light = (q - MID) * 0.6 - (j - MID) * 0.8;
    p.dots[(Y + j) * WW + X + q] = d > out - 1 ? ink.line : d > 11.6 ? (light > 5 ? ink.high : light > -4 ? ink.mid : ink.low) : d > 10.8 ? ink.line : d > 10 && light < -4 ? ink.low : ink.face;
  }
}
/** The empty place of a gear: a ring in the plate, and a post with a ruby. */
function socket(p: DotPage, i: number, gold: number) {
  const at = post(i), [x, y] = at, c = (a: string) => mix(a, '#ffc070', gold * 0.16); for (let q = 0; q < 72; q++) { const a = (q / 72) * TAU; p.dot(x + Math.cos(a) * 11, y + Math.sin(a) * 11, c(Math.sin(a - 0.6) > 0 ? '#5c4c84' : '#1c1638')); }
  for (const [r, a] of [[4, '#1c1638'], [3, '#d8a048'], [2, '#a02c58']] as const) disc(p, x, y, r, c(a)); p.dot(x - 1, y - 1, '#ffb0c8');
}
function disc(p: DotPage, x: number, y: number, r: number, c: string) { for (let j = -r; j <= r; j++) { const h = Math.floor(Math.sqrt(r * r + r * 0.7 - j * j)); p.rect(Math.round(x) - h, Math.round(y) + j, h * 2 + 1, 1, c); } }

// ---- what does not move ---------------------------------------------------------------------------------------------------------------
/** Her arm goes up to the right by this angle. `u` is the way along it to the hand, and `v` goes across it to the little finger. */
const TILT = 0.24, COS = Math.cos(TILT), SIN = Math.sin(TILT), along = (dx: number, dy: number): readonly [number, number] => [dx * COS - dy * SIN, dx * SIN + dy * COS];
/** The edges of the wrist and of the back of her hand: over (-1) and under (1) the middle. */
const edgeOf = (u: number, side: number) => (side < 0 ? 57 + 5 * soft((-u - 30) / 90) + 13 * soft((u - 74) / 60) - 5 * soft((u - 150) / 50) : 57 + 6 * soft((-u - 30) / 90) + 6 * soft((u - 66) / 22) + 11 * soft((u - 100) / 90));
/** How far a place is from the thumb, which starts at the wrist and goes away over the hand: under 0 is in it. */
function thumb(u: number, v: number): number { const [ax, ay, bx, by] = [98, -44, 186, -88], q = clamp01(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)); return Math.hypot(u - lerp(ax, bx, q), v - lerp(ay, by, q)) - (21 - 5 * q); }
/** The end of the sleeve is a round opening, and the sleeve gets wider to the elbow. */
const CUFF = -104, sleeveHigh = (u: number) => 80 + 14 * soft((CUFF - u) / 80), openAt = (v: number, h: number) => CUFF + 9 * Math.sqrt(Math.max(0, 1 - (v / h) ** 2));
/** The page before the sun (0) and in the gold light (1). */
const sheets: DotPage[] = [];
export function warmWatch() { if (!sheets.length) sheets.push(sheet(0), sheet(1)); }
function sheet(gold: 0 | 1): DotPage {
  const p = new DotPage(WW, WH), c = (a: string, k = 0.34) => (gold ? mix(a, '#ffc880', 0.1) : mix(a, '#5450a0', k));
  const skin = ['#c47c84', '#e8a498', '#fbcdb8', '#ffe2d0', '#fff3e4'].map((a) => c(a, 0.2)), rim = c('#7c3c50', 0.2), cloth = ['#26243a', '#36334c', '#4a4662', '#64607e', '#8a86a4'].map((a) => c(a, 0.16)), hide = ['#4c241c', '#74382a', '#985038', '#c07850'].map((a) => c(a));
  // clear steps of light with a narrow edge of dots between them
  const tone = (list: readonly string[], q: number, x: number, y: number) => { const n = Math.floor(q), f = clamp01((q - n - 0.5) * 3.2 + 0.5); return list[Math.max(0, Math.min(list.length - 1, n + (dither(x, y, f) ? 1 : 0)))]!; };
  const hand = (u: number, v: number) => { const e = edgeOf(u, v < 0 ? -1 : 1); return Math.min(e - Math.abs(v), 400); };
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const dx = x + 0.5 - CX, dy = y + 0.5 - CY, [u, v] = along(dx, dy), h = sleeveHigh(u), open = openAt(v, h), au = Math.abs(u), av = Math.abs(v);
    // the sleeve: dark cloth with long folds, a yellow band, and a seam
    if (Math.abs(v) < h && u < open) {
      const b = open - u, k = v / h, fold = 0.62 * Math.sin(b * 0.11 + v * 0.055 + 1.1 * Math.sin(v * 0.03)) + 0.35 * Math.sin(b * 0.05 - v * 0.09); if (h - av < 2.2 || b < 2) { p.dot(x, y, c('#17142a', 0.1)); continue; }
      p.dot(x, y, b < 16 ? (b < 3.4 || b > 14.4 ? c('#94602c', 0.2) : tone(['#b87430', '#e0a43c', '#f8c858', '#ffe89c'].map((a) => c(a, 0.2)), 2.4 - k * 1.5 - (k < -0.8 ? 1 : 0), x, y)) : b < 18.5 ? cloth[0]! : Math.abs(b - 24) < 0.6 && ((v + 200) % 8) < 4.5 ? c('#a8a0c0', 0.2) : tone(cloth, 2.1 - k * 1.25 + fold * Math.min(1, (b - 16) / 26), x, y)); continue;
    }
    // the strap goes over the edge of the case and away round the slim wrist, so one sees only a short piece of it
    if (au < 30 - Math.max(0, av - 84) * 0.25 && av < 97 && av > 70) { const e = 30 - au; p.dot(x, y, e < 1.8 || av > 95 ? c('#38181c') : Math.abs(e - 6) < 0.7 && (av % 4) < 2 ? c('#f0d0a0') : tone(hide, 3.1 - (av - 78) * 0.15 - (u / 30) ** 2 * 0.7, x, y)); continue; }
    const far = hand(u, v), th = thumb(u, v); if (far <= 0 && th > 0) continue;
    // her thumb is before the edge of the hand, with a soft line where it starts
    const edge = Math.max(far, -th); if (edge < 1.8) { p.dot(x, y, rim); continue; } const lineTh = th > -1.2 && th < 0.6 && v > -78 && u > 112 && far > 2;
    let q = 3.45 - Math.max(0, v / edgeOf(u, 1)) ** 1.6 * 1.9 + (v < 0 ? (Math.abs(v) / edgeOf(u, -1)) ** 3 * 0.9 : 0); if (th < 0) q = 3.3 - ((v + 66) / 26) * 0.9 - (u - 140) * 0.002;
    // the two long bones of the hand, the small bone of the wrist, and the shade of the sleeve and of the watch
    if (th >= 0 && u > 96) q += 0.34 * Math.sin((v - (u - 96) * 0.05) * 0.19 + 0.6) * soft((u - 96) / 40); const bone = Math.hypot((u - 88) * 0.9, v - 33); if (bone < 11) q += 0.5 * (1 - bone / 11) * (u - 88 - (v - 33) > 0 ? 1 : -0.6);
    if (u - open < 9 + v * 0.05) q -= 1.7; const wd = Math.hypot(dx + 3, dy - 7); if (wd < 92) q -= 1.5 * Math.min(1, (92 - wd) / 3); if (lineTh) q -= 1.5;
    p.dot(x, y, tone(skin, q, x, y));
  }
  // the lugs hold the strap, and the crown is on the side of the hand
  for (let y = CY - 100; y < CY + 100; y++) for (let x = CX - 110; x < CX + 110; x++) {
    const [u, v] = along(x + 0.5 - CX, y + 0.5 - CY), au = Math.abs(u), av = Math.abs(v); if (au > 30 && au < 42 && av > 60 && av < 85) { const e = Math.min(au - 30, 42 - au, 85 - av); p.dot(x, y, e < 1.4 ? c('#5c2c20') : u > 0 === au > 35 ? c('#ffe08c') : c('#d89c44')); }
    if (u > 82 && u < 97 && av < 11 - (u > 94 ? 2 : 0) && !(u < 87 && av > 6)) p.dot(x, y, u > 95.4 || av > 9.6 ? c('#5c2c20') : Math.floor(v + 20) % 3 === 0 ? c('#8c5828') : v < -3 ? c('#fff0b8') : v < 4 ? c('#f0b850') : c('#c08434'));
  }
  // the case: the gold ring in steps of light, and the plate in it
  const ringOf = ['#7c4824', '#a8682c', '#d0903c', '#f0b850', '#ffd87c', '#fff2bc'].map((a) => c(a)), plate = ['#1e1838', '#2a2348', '#372e5a', '#463a6c'].map((a) => (gold ? mix(a, '#c07858', 0.2) : a));
  for (let y = -86; y <= 86; y++) for (let x = -86; x <= 86; x++) {
    const d = Math.hypot(x, y); if (d > 85.5) continue; const w = Math.atan2(y, x), near = 0.5 + 0.5 * Math.cos(w + 0.95); let o: string;
    if (d > 84.3) o = c('#4c2418'); else if (d > 82) o = ringOf[Math.round(1 + near * 3)]!; else if (d > 79.6) { const q = 1.5 + near * 3.4 + 0.5 * Math.cos(w * 2 + 1.9), n = Math.floor(q); o = ringOf[Math.min(5, n + (dither(x + 99, y + 99, q - n) ? 1 : 0))]!; } else if (d > 77.8) o = ringOf[Math.round(4 - near * 3.4)]!; else if (d > 76.6) o = '#140e28';
    else { // the plate has rows of small round marks, as a good watch has under its gears, and a ring where the gears stand
      const u = ((x + 200) % 9) - 4, v = ((y + 200 + (Math.floor((x + 200) / 9) & 1) * 4) % 9) - 4, m = Math.hypot(u, v), q = 1.15 + (m < 4.3 && m > 2.6 ? (u - v > 1 ? 0.8 : -0.5) : 0) + near * 0.7 - (d > 72 ? 0.8 : 0), n = Math.floor(q); o = plate[Math.max(0, Math.min(3, n + (dither(x + 99, y + 99, q - n) ? 1 : 0)))]!; }
    p.dot(CX + x, CY + y, o);
  }
  for (let q = 0; q < 380; q++) { const a = (q / 380) * TAU; for (const r of [46.5, 74]) p.dot(CX + Math.cos(a) * r, CY + Math.sin(a) * r, Math.sin(a - 0.6) > 0 ? plate[3]! : plate[0]!); }
  for (let i = 0; i < COUNT; i++) socket(p, i, gold); dialPlate(p, gold, c); return p;
}
/** The middle: a cream dial with twelve marks, on a gold ring. */
function dialPlate(p: DotPage, gold: 0 | 1, c: (a: string, k?: number) => string) {
  const R = 41, cream = ['#d8b8a0', '#f0d8b8', '#fff0d4', '#fffae8'].map((a) => c(a, 0.42)), ink = gold ? '#7c3828' : '#3c3468';
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R + 0.3) continue; const near = 0.5 + 0.5 * Math.cos(Math.atan2(y, x) + 0.95), q = 2.2 - d / 40 + near * 0.9, n = Math.floor(q); p.dot(CX + x, CY + y, d > R - 0.8 ? '#4c2418' : d > R - 3 ? c(near > 0.6 ? '#ffe49c' : near > 0.25 ? '#e0a448' : '#a86c30') : cream[Math.max(0, Math.min(3, n + (dither(x + 99, y + 99, q - n) ? 1 : 0)))]!); }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r = 35.5; if (i % 5) p.dot(CX + Math.sin(a) * r, CY - Math.cos(a) * r, c('#c89c80', 0.3)); else for (let j = 0; j < (i % 15 ? 4 : 6); j++) p.rect(CX + Math.sin(a) * (r - j) - (i % 15 ? 0 : 1) + (i % 15 ? 0 : 0.5), CY - Math.cos(a) * (r - j) - (i % 15 ? 0 : 0.5), i % 15 ? 1 : 2, i % 15 ? 1 : 2, ink); }
}

// ---- the middle that moves -------------------------------------------------------------------------------------------------------------------
/** The window of the day over the middle: a disc behind it goes round and brings the sun. */
function dayDisc(p: DotPage, u: number, t: number) {
  const x0 = CX, y0 = CY - 10, r = 15; for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + 0.3) continue; if (d > r - 1 || y === 0) { p.dot(x0 + x, y0 + y, d > r - 1 && x > 2 ? '#ffe08c' : '#b87834'); continue; }
    // the sky of the disc: night, rose and day follow each other round it
    const w = (Math.atan2(x, -y) / Math.PI) * 0.5 + u, q = clamp01(w * 1.3 - 0.12) * 4, n = Math.floor(q), sky = ['#1c2460', '#4c4c9c', '#d088a8', '#ffc890', '#a8d8f0', '#a8d8f0']; p.dot(x0 + x, y0 + y, dither(x + 50, y + 50, q - n) ? sky[n + 1]! : sky[n]!);
  }
  const at = (a: number, far: number): readonly [number, number] => [x0 + Math.sin(a) * far, y0 - Math.cos(a) * far], inside = (x: number, y: number) => Math.hypot(x - x0, y - y0) < r - 1.5 && y < y0;
  const dot = (x: number, y: number, c: string) => { if (inside(x, y)) p.dot(x, y, c); }, ball = (x: number, y: number, s: number, c: string) => { for (let j = -s; j <= s; j++) for (let i = -s; i <= s; i++) if (i * i + j * j <= s * s + 1) dot(Math.round(x) + i, Math.round(y) + j, c); };
  const [mx, my] = at(u * Math.PI, 8); ball(mx, my, 4, '#fff4c8'); ball(mx + 2, my - 1, 3, u < 0.35 ? '#26306c' : '#6c58a0'); for (const [a, f] of [[-0.8, 9], [0.7, 11], [-0.35, 12.5], [1.1, 7]] as const) { const [x, y] = at(a + u * Math.PI, f); dot(x, y, '#ffffff'); }
  const [sx, sy] = at((u - 1) * Math.PI, 7), pulse = Math.floor(t * 4) & 1; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; for (const f of [6.4, i % 2 === pulse ? 7.6 : 6.4]) dot(sx + Math.cos(a) * f, sy + Math.sin(a) * f, '#ffb03c'); } ball(sx, sy, 4, '#ffa830'); ball(sx, sy, 3, '#ffd868');
}
function hands(p: DotPage, t: number, gold: number) {
  const m = clockOf(t), shake = jolt(t, DIAL_AT, 2) * 0.05, ink = gold > 0.5 ? '#5c2430' : '#2c2454', hour = (m / 720) * TAU, min = (m / 60) * TAU + shake;
  const hand = (a: number, long: number, wide: number, c: string, dy = 0) => { const s = Math.sin(a), k = -Math.cos(a); for (let q = -6; q < long; q += 0.5) { const w = q < long * 0.62 ? wide * (0.5 + (q / long) * 0.8) : wide * 1.0 * (1 - (q - long * 0.62) / (long * 0.38)); for (let o = -w; o <= w; o += 0.5) p.dot(CX + s * q - k * o, CY + k * q + s * o + dy, c); } };
  hand(hour, 20, 2.2, '#c8a890', 1); hand(min, 32, 1.6, '#c8a890', 1); hand(hour, 20, 2.2, ink); hand(min, 32, 1.6, ink); disc(p, CX, CY, 3, ink); disc(p, CX, CY, 1, '#ffd868');
}

// ---- the whole page ----------------------------------------------------------------------------------------------------------------------------
/** The gold light goes over the page from the right, and it lands when the hands do. The front is a line that leans. */
export const SWEEP = { from: 294.95, to: 295.72 } as const;
export const frontAt = (t: number) => { const u = ramp(t, SWEEP.from, SWEEP.to); return 760 - 940 * (u * u * (3 - 2 * u)); };
export function watch(k: Kit, p: DotPage, t: number) {
  const [a, b] = sheets as [DotPage, DotPage], front = frontAt(t), out = p.dots;
  if (front > 740) out.set(a.dots); else if (front < -170) out.set(b.dots); else for (let y = 0, i = 0; y < WH; y++) for (let x = 0; x < WW; x++, i++) { const d = x + y * 0.5 - front; out[i] = d < -24 || (d < 24 && !dither(x, y, (d + 24) / 48)) ? a.dots[i]! : b.dots[i]!; }
  const kana = k.kana(LINE), at = kana.map((q) => q.at), turn = turnOf(t, at), goldAt = (x: number, y: number) => soft(clamp01((x + y * 0.5 - front) / 60 + 0.5));
  dayDisc(p, soft(ramp(t, 294.35, DIAL_AT)), t); hands(p, t, goldAt(CX, CY));
  const put = (i: number) => { const s = t - at[i]!, [x, y] = post(i), drop = s < 0 ? (1 - ((s + 0.16) / 0.16) ** 2) * 20 : -jolt(t, at[i]!, 1.5), hot = s < 0 ? 0.6 : clamp01(1 - s / 0.4), gold = goldAt(x, y); gear(p, i, turn, drop, hot, gold); k.put(p as unknown as Hand, kana[i]!.ch, Math.round(x) + 0.5, Math.round(y - drop) + 0.5, mix('#4c1c24', '#a04018', hot * 0.6)); };
  // a gear that is still in the air is over the others
  const there = at.map((q, i) => ({ i, s: t - q })).filter((q) => q.s > -0.16).sort((q, w) => w.s - q.s); for (const { i } of there) put(i);
  for (const { i, s } of there) if (s >= 0 && s < 0.4) { const [x, y] = post(i), u = soft(s / 0.4); for (let j = 0; j < 9; j++) { const w = (j / 9) * TAU + i, d = 15 + 12 * u; p.rect(x + Math.cos(w) * d, y + Math.sin(w) * d, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1, j % 2 ? '#ffffff' : '#ffd860'); } }
  // the glass: a soft line of light at its edge, and two stripes that the light of the sun moves
  { const white = abgr('#ffffff'), move = 130 * soft(ramp(t, SWEEP.from, SWEEP.to)) - 60; p.each(CX - 77, CY - 77, 154, 154, (v, x, y) => { const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy); if (d > 76) return v; const s = dx + dy * 0.7 + move; if (bright(v) < 205 && ((s > 0 && s < 11) || (s > 17 && s < 21))) return blend(v, white, 5); return d > 71 && d < 74 && dx + dy * -1 > 62 && dither(x, y, 0.6) ? blend(v, white, 12) : v; }); }
  // the front of the light itself
  if (front < 740 && front > -300) { const g = abgr('#fff0b0'); p.each(0, 0, WW, WH, (v, x, y) => { const d = x + y * 0.5 - front; if (!v || d < -10 || d > 110) return v; const n = Math.floor((1 - Math.abs(d - 20) / 90) * 3 + (dither(x, y, ((1 - Math.abs(d - 20) / 90) * 3) % 1) ? 0.99 : 0)); return n > 0 ? blend(v, g, Math.min(3, n) * 5) : v; }); }
}
