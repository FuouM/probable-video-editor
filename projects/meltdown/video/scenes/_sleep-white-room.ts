// "Sleep", 2:05.8 to 2:21.1, pre-chorus 2: a window in spring, and one free curtain. The wind blows it to the other side with each line (the director),
// and it has the words of the line on it.
//   125.82  the bank of cloud runs down with the drums, and on the loud hit it is the closed curtain (_sleep-tug-cloud.ts)
//   127.27  it is open, on the left. The inner self has the end of Rin's bow, and pulls on the snares (_sleep-tug-ribbon.ts)
//   129.64  the wind turns, and the curtain goes over to the right
//   132.36  the bow is open
//   135.45  the words are like foam: each kana comes up in small bubbles
//   137.27  the drums and the wind stop. Then the words let go, and they are petals. They lie on the floor (the director)
//   140.36  the gust tears the curtain off, and the room goes down in pieces on the drums. The chorus is behind it (`strike` in _sleep-fall.ts)
import { lerp, hypot } from '@pve/engine/util';
import { CLOSED, GUST, OPENS, drawCloth, on, rings, shape, tonesAt, tornRings, weave, windAt } from './_sleep-tug-cloth';
import { FLOOR, SET_GONE, behind, cameraAt, emptyRoom, roomPage, setDown, sunlight } from './_sleep-tug-room';
import { flight, pair } from './_sleep-tug-ribbon';
import { H, Hand, W, hash, ramp, soft, type Kana, type Kit, type P2 } from './_sleep-kit';
import { english } from './_sleep-type';
import { melting, stairs } from './_sleep-stairs';
import { kana } from './_sleep-white-cloth';

export { GUST };
const UP = 127.5, INK = '#40327c', PALE = '#f8fbf0', PLUM = '#64348c';

// ---- the words ---------------------------------------------------------------------------------------------------------------------------
/** The lines on the curtain: how many kana are in the first row, when the line leaves, and where the wind takes it. */
const LINES = [
  { line: 26, cut: 6, off: 129.36, way: 1, plum: false }, { line: 27, cut: 5, off: 132.26, way: -1, plum: false }, { line: 28, cut: 7, off: 135.18, way: 1, plum: true }, { line: 29, cut: 8, off: 138.73, way: 0, plum: true },
] as const;
type Said = (typeof LINES)[number];
/** The middle of the words on the cloth, and how much the cloth leans there. The words go with it, and they keep their distance in its folds. */
function middle(): { x: number; y: number; lean: number; tilt: number } { const [x, y] = on(0.5, 0.4), [a, b] = on(0.22, 0.4), [c, d] = on(0.78, 0.4), [e, f] = on(0.5, 0.16); return { x: Math.max(74, Math.min(W - 74, x)), y, lean: Math.max(-0.6, Math.min(0.6, (x - e) / Math.max(8, y - f))), tilt: Math.max(-0.3, Math.min(0.3, (d - b) / Math.max(30, Math.abs(c - a)))) }; }
function place(l: Said, i: number, n: number): P2 { const low = i >= l.cut, count = low ? n - l.cut : l.cut, m = low ? i - l.cut : i, x = (m - (count - 1) / 2) * 17, row = low ? 5 : -15, c = middle(); return [c.x + x + row * c.lean, c.y + row + x * c.tilt]; }
/** One small petal of the tree, far away in the air. */
function petal(p: Hand, x: number, y: number, way: number, c: string) { const f = ((Math.floor(way) % 3) + 3) % 3; if (f === 0) { p.rect(x, y, 3, 2, c); p.dot(x + 2, y + 1, '#eca4c8'); } else if (f === 1) { p.rect(x, y, 2, 2, c); p.dot(x, y + 1, '#eca4c8'); } else { p.dot(x, y, c); p.rect(x + 1, y + 1, 2, 1, c); } }
/** A petal of the cherry tree from near, in five ways of turning: it has a notch at its wide end, and it is thin when we see its edge. */
const BLOSSOM = [['a..a', 'aaba', 'abbs', '.bs.'], ['.aa.', 'abba', 'bbs.', '.sba'], ['....', '.aab', 'abbs', '....'], ['.sb.', 'sbba', 'abaa', 'a..a'], ['.aa.', 'abba', '.sbb', 'abs.']] as const, TREE = [{ a: '#fcd4e2', b: '#f6acca', s: '#d98cb8' }, { a: '#ffffff', b: '#fde0ea', s: '#eeaccc' }] as const;
const blossom = (p: Hand, x: number, y: number, way: number, n: number) => p.spr(BLOSSOM[((Math.floor(way) % 5) + 5) % 5]!, TREE[n & 1]!, x, y);
/** One bubble of foam with a hard edge. */
function bubble(p: Hand, x: number, y: number, r: number) { x = Math.round(x); y = Math.round(y); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = hypot(a, b); if (d < r + 0.4) p.dot(x + a, y + b, r > 1 && d > r - 0.6 ? '#8c94d0' : a + b > r * 0.7 ? '#dcd4f4' : '#ffffff'); } if (r > 1) p.dot(x - 1, y - 1, '#f8bcd8'); }
/** "Like foam": each kana comes up out of small bubbles. Most of them pop at once. At both ends of the last words, "awa no you" (`side`), there is a heap of foam until they let go. */
function foam(k: Kit, p: Hand, t: number, q: Kana, i: number, [x, y]: P2, l: Said, side: number) {
  const g = k.glyph(q.ch), stays = i >= l.cut, X = x - g.w / 2, Y = y - g.h / 2;
  for (let n = 0; n < (side ? 24 : stays ? 10 : 7); n++) {
    const keeps = stays && n > 6, at = q.at - 0.03 + n * 0.014, s = t - at, end = keeps ? l.off + i * 0.035 + hash(i, n, 9) * 0.2 - at : 0.2 + hash(i, n, 10) * 0.42; if (s < 0 || s > end + 0.07) continue;
    const far = 16 * hash(i, n, 11) ** 1.4, [a, b] = keeps ? n < 10 ? [((n - 7 + hash(i, n, 11)) / 3) * g.w, g.h + 1 - hash(i, n, 12) * 2] : [side < 0 ? -3 - far : g.w + 3 + far, g.h + 1 - hash(i, n, 12) * 13 * (1 - far / 19)] : g.at[Math.floor(hash(i, n, 13) * g.at.length)]!, big = keeps ? (n < 10 || far > 11 ? 2 : 2 + Math.floor(hash(i, n, 14) * 2.6)) : 2 + Math.floor(hash(i, n, 14) * 1.99), up = 16 * Math.max(0, Math.min(s, end) - 0.15) * hash(i, n, 15), u = X + a + Math.round(Math.sin(s * 4 + n) * 0.8), v = Y + b - (keeps ? 0 : up);
    if (s > end) { for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.dot(u + c * (big + 1), v + d * (big + 1), '#8c94d0'); } else bubble(p, u, v, Math.max(1, Math.round(big * Math.min(1, s / 0.08))));
  }
}
/** The last words let go of the cloth, one after the other. Each kana is a few petals that come down in their own time. They lie apart on the floor. */
function falling(k: Kit, p: Hand, t: number, q: Kana, i: number, [x, y]: P2, off: number) {
  const g = k.glyph(q.ch), blown = (Math.max(0, t - GUST[0]) / 0.36) ** 1.6 * 260, X = Math.round(x - g.w / 2), Y = Math.round(y - g.h / 2), since = (a: number, b: number) => t - off - i * 0.035 - hash(a, b, i) * 0.35;
  for (const [a, b] of g.at) if (since(a, b) <= 0) p.rect(X + a - 1, Y + b - 1, 3, 3, PALE); for (const [a, b] of g.at) if (since(a, b) <= 0) p.dot(X + a, Y + b, PLUM);
  for (let n = 0; n < 6; n++) {
    const s = t - off - i * 0.035 - n * 0.08, from: P2 = [X + hash(i, n, 5) * g.w, Y + hash(i, n, 6) * g.h]; if (s <= 0) continue;
    const down = FLOOR + 5 + hash(i, n, 1) * 30 - from[1], fall = Math.min(down, 40 * s + 130 * s * s), lies = fall >= down, spread = (hash(i, n, 2) - 0.5) * 44; blossom(p, from[0] + spread * Math.min(1, s) + (lies ? 0 : Math.sin(s * 5 + n) * 4 * Math.min(1, s * 2, (down - fall) / 12)) - blown * (0.6 + hash(i, n, 3)), from[1] + fall - blown * 0.16 * hash(i, n, 4), lies && !blown ? n + i : s * 7 + n + i, n);
  }
}
/** The English of a line under its kana. Each phrase has its own rows. */
function meaning(k: Kit, p: Hand, t: number, l: Said) {
  const c = middle(), line = k.lines[l.line]!; let y = c.y + 17; (line.written?.phrases ?? []).forEach((_, i) => { y += 9 * english(p, line, t, c.x + 17 * c.lean, y, { color: l.plum ? PLUM : INK, edge: PALE, align: 'middle', wide: l.line === 27 ? 110 : 126, lead: 9, only: [i], by: l.off - 0.4 }).length; });
}
function words(k: Kit, p: Hand, t: number) {
  for (const l of LINES) {
    const all = k.kana(l.line); if (t < all[0]!.at - 0.02 || t > l.off + (l.way ? 1 : 9)) continue;
    all.forEach((q, i) => { const at = place(l, i, all.length); if (t < q.at - 0.017) return; if (!l.way && t > l.off) falling(k, p, t, q, i, at, l.off); else kana(k, p, q.ch, at[0], at[1] - Math.round(3 * Math.sin(Math.PI * ramp(t, q.at, q.at + 0.16))), { c: l.plum ? PLUM : INK, edge: PALE, gone: ramp(t, l.off + i * 0.008, l.off + 0.2 + i * 0.008), way: l.way || 1 }); });
    if (!l.way) all.forEach((q, i) => foam(k, p, t, q, i, place(l, i, all.length), l, i === l.cut ? -1 : i === all.length - 1 ? 1 : 0)); if (t < l.off) meaning(k, p, t, l);
  }
}

// ---- small life --------------------------------------------------------------------------------------------------------------------------
/** How far the wind has blown up to `t`, in dots: the sum of `windAt` in steps of a tenth of a second. */
let way: Float32Array | null = null;
function blownTo(t: number): number { if (!way) { way = new Float32Array(160); for (let i = 1; i < 160; i++) way[i] = way[i - 1]! + windAt(OPENS + (i - 0.5) * 0.1) * 0.1; } const a = Math.max(0, Math.min(158.99, (t - OPENS) * 10)), n = Math.floor(a); return lerp(way[n]!, way[n + 1]!, a - n); }
/** Some petals of the cherry tree in the air. They go with the wind, and come down when it stops. */
function loose(p: Hand, t: number) { const far = blownTo(Math.min(t, GUST[0])), torn = 900 * Math.max(0, t - GUST[0]) ** 1.5; for (let i = 0; i < 16; i++) { const x = (((hash(i, 80) * 360 + far * (0.3 + hash(i, 81) * 0.25)) % 360) + 360) % 360 - 20 - torn, y = (hash(i, 82) * 190 + (t - OPENS) * (7 + hash(i, 83) * 8)) % 176 + Math.sin(t * 2 + i) * 4; petal(p, x, y, t * 4 + i, i % 3 ? '#f8bcd4' : '#fde4ec'); } }

// ---- all of it ---------------------------------------------------------------------------------------------------------------------------
let room: Hand | null = null, air: Hand | null = null;
/** What is left of the room in the gust, over the place of the chorus that is on the page: its pieces, the torn curtain and the petals. */
export function roomDown(k: Kit, p: Hand, t: number) {
  if (t > SET_GONE) return; const own = (room ??= new Hand()), fly = (air ??= new Hand()), [cx, cy] = cameraAt(t).map(Math.round) as [number, number];
  roomPage(own); own.dots.set(emptyRoom()); shape(GUST[0]); sunlight(own); setDown(p, t, own.dots, -cx, -cy);
  shape(t, -cx, -cy); drawCloth(p, t, tonesAt(0), (x, y) => behind(x + cx, y + cy)); tornRings(p);
  fly.t = t; fly.dots.fill(0); words(k, fly, t); loose(fly, t); for (let y = cy; y < H; y++) for (let x = cx; x < W; x++) { const c = fly.dots[y * W + x]!; if (c) p.dots[(y - cy) * W + x - cx] = c; }
}
/** The two of them in the gust, on the floor of the page: it has gone down by `cameraAt`. */
export function pairOff(k: Kit, p: Hand, t: number) { const own = (room ??= new Hand()), cy = Math.round(cameraAt(t)[1]); own.t = t; own.dots.set(p.dots.subarray(0, (H - cy) * W), cy * W); pair(k, own, t); p.dots.set(own.dots.subarray(cy * W), 0); }
/** All of it at `t`, from the break to the gust. */
export function windowRoom(k: Kit, p: Hand, t: number) {
  p.t = t; if (t < CLOSED) { stairs(k, p, t); return; }
  p.dots.set(roomPage(p)); shape(t); sunlight(p); rings(p, t);
  // the curtain opens in front of the two, and when its hem has gone up over them, they are in front of it
  const shown = t > UP, bright = soft(ramp(t, OPENS, OPENS + 0.3)); if (t > OPENS && !shown) pair(k, p, t); drawCloth(p, t, tonesAt(0), (x, y) => behind(x, y) * bright);
  if (t < CLOSED + 0.3) melting(k, p, t);
  if (shown) pair(k, p, t); if (t > OPENS) loose(p, t);
  words(k, p, t);
}
export const warmRoom = (k: Kit) => { roomPage(new Hand()); weave(); flight(); blownTo(OPENS); const p = new Hand(); for (let t = GUST[0] + 0.02; t < SET_GONE; t += 0.1) roomDown(k, p, t); };
