// The places of the run in "Sleep" (_sleep-run.ts): the open gallery of her house, the roofs of the city, the houses behind them, and the road of giant
// piano keys. The drawings that do not change are made once at load, on wide pages in world dots.
import { DotPage, abgr, blend } from '@pve/engine/dotpage';
import { aerial } from './_sleep-city';
import { H, W, bayer, clamp01, dither, hash, held, mix, pickOf, ramp, soft, type Hand, type Kit } from './_sleep-kit';
import { CRASH, DOOR_X, GALLERY, HITS, KEYS, PACE, RISEN, SINKS, ROAD, ROOF_B, ROOF_C, TANK, camOf, drowned, toeOf, keyRow, lastHit, swell, timeOf } from './_sleep-run-way';
import { sine } from './_sleep-water';
import { hypot } from '@pve/engine/util';

/** A wide page that starts at the world place `left`. 0 is empty. */
class Strip extends DotPage {
  constructor(readonly left: number, w: number) { super(w, H); }
  block(x: number, y: number, w: number, h: number, c: string) { this.rect(x - this.left, y, w, h, c); }
  ball(x: number, y: number, r: number, c: string) { for (let j = -Math.floor(r); j <= r; j++) { const q = Math.floor(Math.sqrt(r * r + r * 0.6 - j * j)); this.block(x - q, y + j, q * 2 + 1, 1, c); } }
  way(pts: readonly (readonly [number, number])[], c: string, w = 1) { this.path(pts.map(([x, y]) => [x - this.left, y] as const), c, w); }
  /** Puts it on the page of the view, whose left edge is at the world place `cam`. */
  over(p: Hand, cam: number, down = 0, low = H) { const o = Math.round(cam) - this.left; for (let y = Math.max(0, down); y < low; y++) for (let x = Math.max(0, -o); x < Math.min(W, this.w - o); x++) { const v = this.dots[(y - down) * this.w + x + o]!; if (v) p.dots[y * W + x] = v; } }
}

// ---- the gallery ---------------------------------------------------------------------------------------------------------------------------
/** The lamps under the ceiling, 40 dots apart. The last nine have the kana of line 49. */
const LAMP0 = 58, LAMP_GAP = 40, TOP = 66, LAMP_Y = 82; export const lampAt = (i: number) => LAMP0 + i * LAMP_GAP;
const DOORS = [['#3c7480', '#64a4a8', '#24485c'], ['#94506c', '#c47c90', '#5c3050'], ['#587c5c', '#8cb088', '#345044'], ['#7c6440', '#b4945c', '#4c3c34'], ['#5c5c9c', '#8c8ccc', '#38386c']] as const;
let gallery: Strip | null = null;
/** When the water gets each of these lamps. After that it stays dark. */
const offs = new Map<number, number>();
function goesOut(i: number) { let at = offs.get(i); if (at === undefined) { at = CRASH; while (at < 279 && toeOf(at) + camOf(at) < lampAt(i) - 6) at += 1 / 120; offs.set(i, at); } return at; }
function door(s: Strip, x: number, y: number, i: number) {
  const [c, l, d] = DOORS[i % DOORS.length]!; s.block(x - 2, y - 53, 29, 53, '#23234e'); s.block(x - 1, y - 52, 27, 52, '#6c6aac'); s.block(x, y - 50, 25, 50, d); s.block(x + 1, y - 49, 23, 49, c); s.block(x + 1, y - 49, 1, 49, l); s.block(x + 1, y - 49, 23, 1, l); s.block(x + 23, y - 49, 1, 49, d);
  for (const [a, b] of [[4, 44], [4, 20]] as const) { s.block(x + a, y - b, 16, b > 30 ? 20 : 15, d); s.block(x + a + 1, y - b + 1, 15, b > 30 ? 19 : 14, mix(c, d, 0.35)); }
  s.block(x + 9, y - 40, 7, 9, '#23234e'); s.block(x + 10, y - 39, 5, 7, hash(i, 5) < 0.5 ? '#ffdc94' : '#54609c'); s.block(x + 8, y - 25, 9, 2, l); s.block(x + 20, y - 27, 2, 6, '#e8d8a0'); s.block(x + 20, y - 27, 1, 6, '#fff4cc');
  s.block(x - 9, y - 40, 6, 5, '#e8e4f8'); s.block(x - 8, y - 38, 4, 1, '#5c5898'); s.block(x - 8, y - 32, 3, 4, '#a8a4cc'); s.dot(x - 7 - s.left, y - 31, '#ff9478'); s.block(x + 2, y - 1, 21, 1, '#8c7064');
  if (i % 3 === 1) { s.ball(x + 12, y - 44, 4, '#54906c'); s.ball(x + 12, y - 44, 2, mix(c, d, 0.35)); s.block(x + 11, y - 40, 3, 2, '#e8607c'); }
}
function pane(s: Strip, x: number, y: number, i: number) {
  const on = hash(i, 7) < 0.6, glass = on ? pickOf(['#ffd88c', '#ffe8b0', '#f8b880'], hash(i, 8)) : '#2c3470'; s.block(x - 1, y - 48, 36, 25, '#23234e'); s.block(x, y - 47, 34, 23, '#7c7ab8'); s.block(x + 2, y - 45, 30, 19, glass); s.block(x + 16, y - 45, 2, 19, '#7c7ab8');
  if (on) { if (i % 2) { s.block(x + 3, y - 45, 6, 19, mix(glass, '#c86c64', 0.45)); s.block(x + 26, y - 45, 6, 19, mix(glass, '#c86c64', 0.45)); } else { s.ball(x + 9, y - 30, 3, '#5c8c6c'); s.block(x + 7, y - 28, 5, 3, '#b0684c'); s.block(x + 23, y - 45, 1, 5, '#6c4c54'); s.block(x + 21, y - 40, 5, 3, '#c86c4c'); } } else for (let q = 0; q < 9; q++) { s.dot(x + 5 + q - s.left, y - 28 - q, '#4c5898'); s.dot(x + 21 + q - s.left, y - 28 - q, '#4c5898'); }
  for (let q = 0; q < 7; q++) s.block(x + 2 + q * 5, y - 49, 1, 27, '#a09cd0'); s.block(x, y - 36, 34, 1, '#a09cd0'); s.block(x - 2, y - 23, 38, 2, '#9490c8'); s.block(x - 2, y - 21, 38, 1, '#23234e');
}
function stuff(s: Strip, x: number, y: number, i: number) {
  const o = '#1c1c40'; switch (i % 5) {
    case 0: s.block(x, y - 23, 22, 23, o); s.block(x + 1, y - 22, 20, 21, '#d4d4f0'); s.block(x + 1, y - 22, 20, 5, '#a8a8d8'); s.block(x + 3, y - 20, 6, 1, '#4c5094'); s.block(x + 16, y - 20, 2, 2, '#ff9c84'); s.ball(x + 11, y - 9, 6, '#7c80bc'); s.ball(x + 11, y - 9, 4, '#343c80'); s.way([[x + 8, y - 8], [x + 11, y - 6], [x + 14, y - 9]], '#94c8f0'); s.block(x + 5, y - 28, 9, 5, '#e88c9c'); s.block(x + 5, y - 28, 9, 1, '#ffb8bc'); s.block(x + 7, y - 31, 5, 3, '#fff0e4'); break;
    case 1: for (const [a, h, c, l] of [[0, 11, '#b0644c', '#4c8c6c'], [10, 7, '#c8845c', '#64a878'], [19, 9, '#8c5474', '#548c5c']] as const) { s.block(x + a, y - 7, 8, 7, c); s.block(x + a - 1, y - 8, 10, 2, mix(c, '#ffe0c0', 0.3)); for (let q = 0; q < 5; q++) s.way([[x + a + 4, y - 8], [x + a - 1 + q * 2.4, y - 8 - h - (q % 2) * 4 + Math.abs(q - 2) * 2]], q % 2 ? l : mix(l, '#1c3850', 0.35), 2); if (h > 8) { s.ball(x + a + 1, y - 14 - h / 3, 1, '#ffb0c4'); s.ball(x + a + 7, y - 12 - h / 2, 1, '#ffe4a0'); } } break;
    case 2: { const ring = (a: number) => { for (let q = 0; q < 34; q++) s.dot(a + Math.cos(q * 0.185) * 7 - s.left, y - 7 + Math.sin(q * 0.185) * 7, '#c4c4e8'); s.block(a, y - 7, 1, 1, '#ffffff'); }; ring(x + 7); ring(x + 26); s.way([[x + 7, y - 7], [x + 12, y - 16], [x + 23, y - 16], [x + 16, y - 7], [x + 7, y - 7]], '#e87078'); s.way([[x + 12, y - 16], [x + 16, y - 7]], '#e87078'); s.way([[x + 26, y - 7], [x + 22, y - 19], [x + 26, y - 20]], '#e8e4f8'); s.block(x + 9, y - 19, 6, 2, '#4c3448'); s.block(x + 25, y - 18, 7, 6, '#c89468'); break; }
    case 3: for (const [a, h, c] of [[0, 0, '#d8a050'], [13, 0, '#5c8cb8'], [6, 9, '#e0c070']] as const) { s.block(x + a, y - 9 - h, 12, 9, o); for (let q = 0; q < 3; q++) s.block(x + a + 1, y - 8 - h + q * 3, 10, 2, c); } s.block(x + 9, y - 24, 2, 6, '#8cd0a0'); s.block(x + 13, y - 24, 2, 6, '#8cd0a0'); break;
    default: s.block(x + 2, y - 14, 9, 14, '#7c80bc'); s.block(x + 1, y - 15, 11, 2, '#b0b0e0'); for (const [a, c] of [[3, '#e87078'], [6, '#64b4c4'], [9, '#ffd884']] as const) { s.way([[x + a, y - 5], [x + a, y - 25]], c, 2); s.way([[x + a, y - 26], [x + a + 2, y - 28]], '#e8e4f8'); } s.block(x + 16, y - 5, 6, 5, '#f0d060'); s.block(x + 23, y - 5, 6, 5, '#f0d060'); s.block(x + 16, y - 9, 3, 4, '#f0d060'); s.block(x + 23, y - 9, 3, 4, '#f0d060');
  }
}
function buildGallery() {
  const x0 = -190, end = GALLERY.to, s = gallery = new Strip(x0, end - x0 + 14); for (let x = x0; x < end; x++) for (let y = 0; y < H; y++) { const f = y < 58 ? y + 9 : y < 141 ? y - TOP : y - 158, k = 0.5 + 0.5 * sine(x * 0.045 + y * 0.03) * sine(y * 0.09 + 1); s.dots[y * s.w + x - x0] = blend(abgr('#474788'), abgr('#2f2f66'), Math.min(32, Math.round(Math.max(0, 14 - f * 1.4) + (dither(x, y, k * 0.6) ? 6 : 0)))); }
  for (const y of [57, 140, 223]) {
    for (let i = 0; x0 + i * 92 < end; i++) { const x = x0 + 6 + i * 92; if (x + 28 < end && !(y === 140 && Math.abs(x - DOOR_X) < 40)) door(s, x + 10, y + 1, i * 3 + y); if (x + 80 < end) pane(s, x + 46, y + 1, i * 5 + y); if (x + 78 < end) stuff(s, x + 47, y + 1, i + Math.floor(y / 57)); s.block(x + 40, y - 74, 3, 75, '#6462a4'); s.block(x + 40, y - 74, 1, 75, '#9490cc'); s.block(x + 39, y - 50, 5, 2, '#3c3a78'); s.block(x + 39, y - 14, 5, 2, '#3c3a78'); }
    // (the door of Rin is in the wall at DOOR_X, so there is no other door next to it)
    // the slab with its edge, its drains and stains
    s.block(x0, y + 1, end - x0 + 3, 1, '#c0bcf0'); s.block(x0, y + 2, end - x0 + 3, 8, '#7472b4'); s.block(x0, y + 9, end - x0 + 3, 2, '#3c3a78'); s.block(x0, y + 11, end - x0, 5, '#1f1f4a'); for (let x = x0 + 10; x < end; x += 23) { s.block(x, y + 3, 1, 6, '#5c5aa0'); if (hash(x, 3) < 0.5) for (let j = 0; j < 5; j++) s.block(x + 4 + (j >> 2), y + 3 + j, 5 - j, 1, '#6866a8'); }
  }
  // the rail of the floor above
  s.block(x0, 34, end - x0, 2, '#a8a4dc'); s.block(x0, 36, end - x0, 1, '#3c3a78'); for (let x = x0; x < end; x += 5) s.block(x, 37, 1, 20, '#8480bc');
  // the end of the house: a pillar, and the edge that they jump from
  s.block(end - 5, 0, 8, 131, '#5c5aa0'); s.block(end - 5, 0, 1, 131, '#8c88c8'); s.block(end + 1, 0, 2, 131, '#b0ace4'); for (const y of [57, 140, 223]) s.block(end - 7, y + 1, 12, 9, '#8c88c8'); s.each(end - 4 - x0, 66, 6, 75, () => 0);
}
/** The light of a lamp round its middle, in 32nds. */
const RX = 34, RY = 62; let pool: Uint8Array | null = null;
function lampLight(p: Hand, X: number, k: number) {
  if (!pool) { pool = new Uint8Array(RX * 2 * RY); for (let y = 0; y < RY; y++) for (let x = 0; x < RX * 2; x++) { const v = 13 * (1 - hypot((x - RX + 0.5) / RX, (y - 14) / 50)); pool[y * RX * 2 + x] = Math.max(0, Math.floor(v / 2 + bayer(x, y)) * 2); } }
  const c = abgr('#ffc07c'), light = pool; p.each(X - RX, TOP + 2, RX * 2, RY + 10, (v, x, y) => { const j = y - TOP - 2; if (j >= RY) return v; const n = light[j * RX * 2 + x - (X - RX)]!; return n ? blend(v, c, Math.round(n * k)) : v; });
}
/** The gallery with its lamps. Each lamp of the last nine shows its kana when it is sung, and it goes out when the water gets it (the director). */
export function drawGallery(k: Kit, p: Hand, t: number) {
  const cam = camOf(t); if (cam > GALLERY.to + 14) return; gallery!.over(p, cam); const kana = k.kana(49);
  for (let i = -6; i < kana.length; i++) {
    const X = lampAt(i) - cam, s = i < 0 ? 9 : t - kana[i]!.at; if (X < -30 || X > W + 34) continue; const left = goesOut(i) - t, on = s >= -0.017 && left > 0 && !(left > 0.07 && left < 0.12), sway = Math.round(1.6 * sine(t * 5 + i * 1.3)), y = LAMP_Y - (s > 0 && s < 0.09 ? 2 : 0);
    if (on) lampLight(p, X, s < 0.12 ? 1.5 : 1); p.rect(X - 6, TOP + 1, 1, 6, '#23234e'); p.rect(X + 6, TOP + 1, 1, 6, '#23234e');
    const x = X + sway; p.box(x - 11, y - 11, 22, 22, '#1c1c40', on ? (s < 0.12 ? '#ffffff' : '#ffeeb8') : '#4c4c8c', on ? '#ffffff' : '#7472b4'); p.rect(x - 10, y + 9, 20, 1, on ? '#f0b870' : '#38387c'); if (on && i >= 0) k.put(p, kana[i]!.ch, x, y, '#4c1c50');
  }
}

// ---- the washing in front of the city (_sleep-run-fold.ts) ------------------------------------------------------------------------------------
/** It goes down when the sea is there. */
export const drawWashing = (k: Kit, p: Hand, t: number) => p.within(0, 0, W, 124, () => washing(k, p, t, Math.round(118 * ramp(t, 280.95, 282.1) ** 1.7)));
/** The washing on a line between two high masts of the city. The first eight kana of line 50 are on it. The line goes more slowly than the ground, so it
 *  can be read for a long time. */
const LINE = 0.3, CLOTH = ['#f4f4ff', '#ffeef0', '#e4f4ff', '#fff6dc'] as const, HANG = 25;
function washing(k: Kit, p: Hand, t: number, down: number) {
  const kana = k.kana(50).slice(0, 8), x0 = Math.round(152 - (camOf(t) - camOf(278)) * LINE), T = held(t, 15), y0 = 30 + down, w = kana.length * HANG; if (x0 > W + 30 || x0 + w < -30) return; const rope = (x: number) => y0 + Math.round(5 * Math.sin((Math.PI * (x - x0 + 14)) / (w + 28)));
  for (const X of [x0 - 14, x0 + w + 14]) { p.rect(X - 1, y0 - 8, 3, 120, '#161c4c'); p.rect(X, y0 - 8, 1, 120, '#7c8cd0'); p.rect(X - 6, y0 - 5, 13, 1, '#7c8cd0'); } for (let x = x0 - 14; x < x0 + w + 14; x++) p.dot(x, rope(x), '#a8b4ec');
  kana.forEach((c, i) => {
    const s = t - c.at, on = s > -0.017, X = x0 + i * HANG + 2, flap = 1 + (s > 0 ? 3 * Math.exp(-s * 5) : 0), col = on ? CLOTH[i % 4]! : mix(CLOTH[i % 4]!, '#5c68b0', 0.55), dark = mix(col, '#7078c0', 0.45), lift = (b: number) => Math.round((b / 25) ** 1.5 * flap * 1.5 * sine(T * 5 + i * 1.7)), top = rope(X + 11) + 1;
    for (let b = 0; b < 25; b++) { const l = lift(b); p.rect(X + l, top + b, 22, 1, col); p.rect(X + l + 20, top + b, 2, 1, dark); } for (let a = 0; a < 22; a++) { const n = sine(a * 0.5 + T * 4 + i) > 0 ? 1 : 0; p.rect(X + a + lift(25), top + 25, 1, n, col); p.dot(X + a + lift(25), top + 24 + n, dark); }
    p.rect(X + 2, top - 2, 1, 4, '#ffb070'); p.rect(X + 19, top - 2, 1, 4, '#ffb070'); if (on) k.put(p, c.ch, X + 11 + lift(12), top + 12 - (s < 0.08 ? 1 : 0), s < 0.12 ? '#e8508c' : '#2c2c78');
  });
}

// ---- the roofs ---------------------------------------------------------------------------------------------------------------------------------
let roofs: Strip | null = null; const ROOFS0 = 460;
function house(s: Strip, f: { from: number; to: number; y: number }, wall: string, edge: string, dark: string, seed: number) {
  const { from, to, y } = f, w = to - from; s.block(from + 2, y + 1, w - 4, H, wall); s.block(from + 2, y + 1, 2, H, mix(wall, dark, 0.6)); s.block(to - 5, y + 1, 3, H, mix(wall, edge, 0.5)); s.block(from, y + 1, w, 4, mix(wall, edge, 0.7)); s.block(from, y + 1, w, 1, '#c4ccff'); s.block(from, y + 5, w, 1, dark); for (let x = from + 6; x < to; x += 13) s.dot(x - s.left, y + 3, dark);
  for (let r = 0; r < 3; r++) for (let c = 0; c * 15 + 19 < w; c++) { const X = from + 7 + c * 15, Y = y + 9 + r * 15, on = hash(c, r, seed) < 0.55, l = pickOf(['#ffd890', '#ffb888', '#a8dcf4', '#ffe8b8'], hash(r, c, seed + 1)); s.block(X - 1, Y - 1, 12, 11, dark); s.block(X, Y, 10, 9, on ? l : '#1c2454'); s.block(X + 5, Y, 1, 9, dark); if (on && c % 2) s.block(X, Y, 3, 9, mix(l, '#c06478', 0.5)); s.block(X - 2, Y + 11, 14, 1, edge); }
}
function buildRoofs() {
  const s = roofs = new Strip(ROOFS0, ROAD - ROOFS0 + 4), M = ['#3c4890', '#7c8cd0', '#202a64'] as const;
  // the tank of the first roof: they land on its lid
  const a = TANK, mid = (a.from + a.to) / 2; house(s, { from: a.from - 10, to: a.to + 10, y: 162 }, M[0], M[1], M[2], 3); for (const x of [a.from + 7, mid - 2, a.to - 10]) { s.block(x, a.y + 22, 3, 11, M[2]); s.block(x, a.y + 22, 1, 11, M[1]); } s.block(a.from + 3, a.y + 4, a.to - a.from - 6, 20, '#5c74b4'); for (let x = a.from + 3; x < a.to - 3; x++) { const u = (x - a.from) / (a.to - a.from); s.block(x, a.y + 4, 1, 20, mix('#304484', '#8cb0e4', Math.max(0, Math.sin(u * 3.1)) ** 1.6 * (dither(x, 0, 0.5) ? 1 : 0.92))); } for (const y of [9, 16, 23]) s.block(a.from + 3, a.y + y, a.to - a.from - 6, 1, '#2c3c78'); s.block(a.from, a.y + 1, a.to - a.from, 3, '#7c98d0'); s.block(a.from, a.y + 1, a.to - a.from, 1, '#dce8ff'); s.block(a.from, a.y + 4, a.to - a.from, 1, '#2c3c78'); for (let j = 0; j < 14; j++) s.block(a.to - 14, a.y + 5 + j * 2, 6, 1, '#c4d4f8'); s.block(a.to - 14, a.y + 4, 1, 28, '#c4d4f8'); s.block(a.to - 9, a.y + 4, 1, 28, '#c4d4f8');
  // the second roof: the hut of the stairs with its lamp, a small garden, a fan, a dish
  const b = ROOF_B, y = b.y + 1; s.block(b.from + 8, y - 37, 30, 37, '#141a48'); s.block(b.from + 9, y - 36, 28, 36, '#48549c'); s.block(b.from + 6, y - 39, 34, 4, '#8c9cdc'); s.block(b.from + 6, y - 36, 34, 1, '#202a64'); s.block(b.from + 15, y - 27, 15, 27, '#202a64'); s.block(b.from + 16, y - 26, 13, 26, '#8c5470'); s.block(b.from + 16, y - 26, 13, 1, '#c47c8c'); s.block(b.from + 26, y - 14, 2, 3, '#ffe8a0'); s.block(b.from + 19, y - 22, 7, 6, '#ffdc94'); s.block(b.from + 20, y - 33, 5, 3, '#fff4cc');
  for (let i = 0; i < 4; i++) { const X = b.from + 46 + i * 9; s.block(X, y - 5, 8, 5, i % 2 ? '#a8604c' : '#b8785c'); for (let q = 0; q < 4; q++) s.way([[X + 4, y - 5], [X + 1 + q * 2, y - 10 - ((i + q) % 3) * 3]], q % 2 ? '#64a880' : '#3c7864', 2); s.ball(X + 2 + (i % 3) * 2, y - 15 + (i % 2) * 2, 1, i % 2 ? '#ffb0c4' : '#ffe4a0'); }
  s.block(b.to - 30, y - 16, 22, 16, '#141a48'); s.block(b.to - 29, y - 15, 20, 14, '#a4acdc'); s.block(b.to - 29, y - 15, 20, 1, '#dce4ff'); s.ball(b.to - 21, y - 8, 5, '#38448c'); s.block(b.to - 13, y - 12, 2, 1, '#38448c'); s.block(b.to - 13, y - 9, 2, 1, '#38448c'); aerial((q, r, c, d) => s.block(q, r, c, d, '#8c9cdc'), b.to - 5, y, -43); house(s, b, M[0], M[1], M[2], 8);
  // the third roof: crates and a lamp
  const c = ROOF_C, z = c.y + 1; for (const [X, h, col] of [[c.from + 41, 0, '#d89c54'], [c.from + 56, 0, '#5c8cb8'], [c.from + 48, 9, '#b86c74']] as const) { s.block(X, z - 9 - h, 14, 9, '#141a48'); for (let q = 0; q < 3; q++) s.block(X + 1, z - 8 - h + q * 3, 12, 2, col); } s.block(c.from + 10, z - 48, 2, 48, '#8c9cdc'); s.block(c.from + 7, z - 50, 9, 2, '#8c9cdc'); s.block(c.from + 13, z - 48, 5, 4, '#fff0b8'); s.block(c.from + 18, z - 14, 14, 14, '#38448c'); s.block(c.from + 18, z - 14, 14, 1, '#a4b4ec'); s.block(c.from + 21, z - 11, 8, 8, '#202a64'); house(s, c, M[0], M[1], M[2], 12);
}
export function drawRoofs(p: Hand, t: number) {
  const cam = camOf(t); if (cam + W < ROOFS0 || cam > ROAD) return; roofs!.over(p, cam); const T = held(t, 12);
  // two lamps shine
  for (const [x, y, r] of [[ROOF_B.from + 22, ROOF_B.y - 28, 30], [ROOF_C.from + 15, ROOF_C.y - 44, 34]] as const) { const X = x - cam, c = abgr('#ffcc88'); p.each(X - r, y - r, r * 2, r * 2, (v, a, b) => { const n = Math.floor(5 * (1 - hypot(a - X, b - y) / r) + bayer(a, b)); return n > 0 ? blend(v, c, n * 3) : v; }); }
  // the fan turns, and the cat looks at them, runs away over the roofs, before the water comes
  { const x = ROOF_B.to - 21 - cam, y = ROOF_B.y - 7; for (let q = 0; q < 3; q++) p.line(x, y, x + Math.cos(T * 11 + q * 2.1) * 4, y + Math.sin(T * 11 + q * 2.1) * 4, '#c4d0f8'); }
  const s = t - 278.6, X = ROOF_B.from + 104 + Math.max(0, s) * 330, leap = ramp(X, ROOF_B.to - 8, ROOF_C.from + 6), off = ramp(X, ROOF_C.to - 6, ROOF_C.to + 60), y = X < ROOF_B.to - 8 ? ROOF_B.y : ROOF_B.y + (ROOF_C.y - ROOF_B.y) * leap - 48 * leap * (1 - leap) - 48 * off * (1 - off); if (off < 1) p.spr(s < 0 ? CAT_SITS[Math.floor(t * 3) % 2]! : (leap > 0 && leap < 1) || off > 0 || Math.floor(s * 14) % 2 ? CAT_LEAPS : CAT_RUNS, { o: '#10143c', b: '#fff0dc', c: '#f0a868', e: '#8cf0c0' }, X - cam, y);
}
const CAT_SITS = [['..o.o.....', '.obobo....', '.obbbo....', '.oebeo..o.', '.obbbo..co', '..occboco.', '..obbbbco.', '..obobbo..'], ['..o.o.....', '.obobo....', '.obbbo..o.', '.oebeo.oco', '.obbbo..co', '..occboco.', '..obbbbco.', '..obobbo..']], CAT_LEAPS = ['o............o.o', 'co..........obob', '.oco.ooooooobbbb', '..occbbccbbbbeb.', '...obbbbbbbbbbo.', '..obbo.....obbo.', '.obo.........obo'], CAT_RUNS = ['.o...........o.o', '.co.........obob', '..co.ooooooobbbb', '...ccbbccbbbbeb.', '....obbbbbbbbbo.', '.....obbobbo....', '......obobo.....'];

// ---- the road of keys --------------------------------------------------------------------------------------------------------------------------
/** The row where the road stands in the water. */
const LEVEL = 163;
/** The keys are seen from the front, as a player sees them. They run on the white part, at its front edge. */
const DEEP = 21, FACE = 15, BLACKS = [true, true, false, true, true, true, false] as const, LIGHTS = ['#7ce4ff', '#ffd878', '#e8a4ff', '#ff9cb0'] as const;
const lightOf = (k: number, t: number) => { const h = lastHit(k, t); return h ? { by: h.by, s: t - h.at } : null; };
/** One white key with its middle at x and the row of the feet at y. `glow` is 0 to 1. */
function whiteKey(p: Hand, x: number, y: number, c: string, glow: number, day: number) {
  const top = mix(mix('#b4bcec', '#dcd8f4', day), c, 0.8 * glow), back = mix(top, '#5c68b8', 0.35), face = mix(mix('#7c88cc', '#a8a4d8', day), c, 0.62 * glow), a = x - PACE / 2;
  p.rect(a, y - DEEP + 2, PACE, DEEP + FACE + 2, '#1c2460'); p.rect(a + 1, y - DEEP + 3, PACE - 1, 7, back); p.rect(a + 1, y - DEEP + 10, PACE - 1, DEEP - 10, top); p.rect(a + 1, y, PACE - 1, 2, mix(top, '#ffffff', 0.6)); p.rect(a + 1, y + 2, PACE - 1, FACE, face); p.rect(a + 1, y + 2, PACE - 1, 1, mix(face, '#ffffff', 0.35)); p.rect(a + PACE - 2, y - DEEP + 3, 2, DEEP + FACE - 1, mix(face, '#3c4898', 0.4)); p.rect(a + 1, y + FACE - 1, PACE - 1, 3, mix(face, '#283478', 0.55));
}
function blackKey(p: Hand, x: number, y: number, glow: number) { const c = mix('#2c3470', '#9c84f0', glow * 0.7), top = y - DEEP; p.rect(x - 7, top - 2, 14, 17, '#0c1034'); p.rect(x - 6, top - 1, 12, 11, c); p.rect(x - 6, top - 1, 12, 1, '#8c9ce4'); p.rect(x - 6, top - 1, 1, 11, mix(c, '#8c9ce4', 0.5)); p.rect(x - 6, top + 10, 12, 4, '#181e50'); p.rect(x - 6, top + 10, 12, 1, mix(c, '#8c9ce4', 0.7)); p.rect(x - 4, top + 1, 2, 6, '#6c7cc8'); }
/** The road. A key comes up out of the water, goes down under a foot or a note, and shines. The wave breaks the last ones, and `broken` gives them back. */
export function drawRoad(p: Hand, t: number): { x: number; y: number; k: number; s: number }[] {
  const cam = camOf(t), day = soft(ramp(t, 281, 284.4)), broken: { x: number; y: number; k: number; s: number }[] = []; if (cam + W < ROAD || t < timeOf(31.4)) return broken; const first = Math.max(0, Math.floor((cam - ROAD) / PACE) - 1), last = Math.min(KEYS - 1, Math.floor((cam + W - ROAD) / PACE)); const row = (k: number) => { const u = ramp(t, RISEN(k) - 0.22, RISEN(k)); return u <= 0 ? 999 : keyRow(k, t) + Math.round(46 * (1 - u) ** 1.6 - 5 * Math.sin(Math.PI * clamp01((t - RISEN(k)) / 0.22)) + 56 * ramp(t, SINKS(k), SINKS(k) + 0.5) ** 2); }, at = (k: number) => ROAD + k * PACE + PACE / 2 - cam;
  p.within(0, 0, W, LEVEL, () => { for (let k = first; k <= last; k++) {
    const x = at(k), y = row(k), s = drowned(x - 6, t); if (y > LEVEL + DEEP) continue; if (s > 0) { broken.push({ x, y, k, s }); continue; } const l = lightOf(k, t), glow = l ? Math.exp(-l.s * (l.by === 2 ? 2.6 : 1.7)) : 0; whiteKey(p, x, y, l ? LIGHTS[l.by] : '#ffffff', glow, day);
    // its light on the water under it
    if (glow > 0.08) { const c = abgr(LIGHTS[l!.by]); p.each(x - 11, y + FACE + 3, 22, LEVEL + 14 - y - FACE - 3, (v, a, b) => (dither(a, b, glow * (1 - (b - y - FACE) / 26) * (0.55 + 0.45 * sine(b * 1.1 + t * 6))) ? blend(v, c, 14) : v)); }
  }
  for (let k = first; k < last; k++) { const x = at(k) + PACE / 2; if (!BLACKS[k % 7] || drowned(x - 14, t) > 0 || row(k + 1) > LEVEL + DEEP) continue; const l = lightOf(k, t); blackKey(p, x, Math.round((row(k) + row(k + 1)) / 2), l && l.by === 2 ? Math.exp(-l.s * 4) : 0); }
  });
  // the water moves where a key comes out of it or goes into it
  for (let k = first; k <= last; k++) { const y = row(k); if (y < LEVEL - FACE + 3 || y > LEVEL + DEEP + 8) continue; const x = at(k); for (let a = -15; a <= 15; a++) if (sine(a * 0.8 + t * 14 + k) > -0.2) p.rect(x + a, LEVEL - 1 + (Math.abs(a) > 11 ? 1 : 0), 1, 2, '#e8f6ff'); }
  return broken;
}
/** A key that the wave has broken off: it flies up, turns, and falls. */
export function drawBroken(p: Hand, list: readonly { x: number; y: number; k: number; s: number }[]) {
  for (const { x, y, k, s } of list) { const Y = y - (95 + 50 * hash(k, 51)) * s + 230 * s * s, X = x + (24 + 34 * hash(k, 52)) * s, a = s * (2.4 + 2.5 * hash(k, 53)) * (k % 2 ? 1 : -1), c = Math.cos(a), q = Math.sin(a); if (Y > H + 20 || s > 0.9) continue; for (let j = -18; j <= 18; j++) for (let i = -18; i <= 18; i++) { const u = i * c + j * q, v = -i * q + j * c; if (Math.abs(u) > 11 || Math.abs(v) > 13) continue; const edge = Math.abs(u) > 10 || Math.abs(v) > 12; p.dot(X + i, Y - 4 + j, edge ? '#1c2460' : v > 3 ? (v > 10 ? '#4c58a8' : '#8c98d8') : v > 1.6 ? '#ffffff' : '#ccd4fc'); } }
}
/** The light that a hit throws up: a few small stars. */
export function sparks(p: Hand, t: number) {
  const cam = camOf(t); for (const h of HITS) { const s = t - h.at; if (s < 0) break; if (s > 0.8) continue; const x = ROAD + h.k * PACE + PACE / 2 - cam; if (x < -20 || x > W + 20 || drowned(x, t) > 0) continue; const c = LIGHTS[h.by], y = swell(h.k, t); for (let i = 0; i < 4; i++) { const a = x + (hash(h.k, i, h.at) - 0.5) * (12 + 34 * s), b = y - 2 - (70 * s - 48 * s * s) * (0.4 + 0.7 * hash(i, h.k)); if (hash(i, h.k, 9) < s) continue; p.dot(a, b, s < 0.25 ? '#ffffff' : c); if (i < 2 && s < 0.4) { p.dot(a - 1, b, c); p.dot(a + 1, b, c); p.dot(a, b - 1, c); p.dot(a, b + 1, c); } } }
}
export function warmSet() { if (gallery) return; buildGallery(); buildRoofs(); }
