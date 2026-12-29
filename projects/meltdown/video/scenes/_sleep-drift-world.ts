// The still parts of "drift" (_sleep-drift.ts), drawn once: the sky, the town on the water, the boardwalk with its clouds, the
// plants in the water. A strip is longer than the page, and the camera takes its piece of it.
import { clock } from './_sleep-drift-things';
import { END, HORIZON, RISE, WATER, deck } from './_sleep-drift-way';
import { H, Hand, LAMPS, W, clamp01, dither, hash, mix, ramp, soft, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

interface Strip { w: number; h: number; /** The place of its upper left dot. */ x: number; y: number; d: Uint32Array }
/** A page that looks at another place. (`within` cuts all that is left of its zero point and over it, and the boardwalk goes there.) */
class Look extends Hand {
  left = 0; top = 0;
  override dot(x: number, y: number, c: string) { super.dot(Math.round(x) - this.left, Math.round(y) - this.top, c); }
  override rect(x: number, y: number, w: number, h: number, c: string) { super.rect(Math.round(x) - this.left, Math.round(y) - this.top, w, h, c); }
}
function strip(a: Look, x: number, y: number, w: number, h: number, draw: (p: Hand) => void): Strip {
  const d = new Uint32Array(w * h);
  for (let oy = 0; oy < h; oy += H) for (let ox = 0; ox < w; ox += W) {
    a.dots.fill(0); a.left = x + ox; a.top = y + oy; draw(a);
    for (let j = 0; j < Math.min(H, h - oy); j++) d.set(a.dots.subarray(j * W, j * W + Math.min(W, w - ox)), (oy + j) * w + ox);
  }
  return { w, h, x, y, d };
}
/** Lays a strip on the page. (cx, cy) of the strip's world is the upper left corner of the page. */
export function lay(p: Hand, s: Strip, cx: number, cy: number) {
  const dx = Math.round(cx) - s.x, dy = Math.round(cy) - s.y, a = Math.max(0, -dx), b = Math.min(W, s.w - dx), out = p.dots, d = s.d;
  for (let y = Math.max(0, -dy); y < Math.min(H, s.h - dy); y++) { const o = y * W, i = (y + dy) * s.w + dx; for (let x = a; x < b; x++) { const v = d[i + x]!; if (v) out[o + x] = v; } }
}

// ---- the sky: a level for each dot, and the colours of the levels change with the time ----------------------------------------
export const SKY_W = W + 60;
function skyLevels(): Uint8Array {
  const s = new Uint8Array(SKY_W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < SKY_W; x++) {
    const way = 20 + x * 0.13 + Math.sin(x * 0.021) * 9, n = Math.sin(x * 0.09 + y * 0.13) + Math.sin(x * 0.043 - y * 0.21 + 2) + Math.sin(x * 0.17 + 1) * 0.5, milk = Math.max(0, 1.5 * Math.exp(-(((y - way) / 15) ** 2)) + n * 0.32 * Math.exp(-(((y - way) / 20) ** 2)));
    const v = Math.min(4.95, 4.1 * Math.min(1, y / (HORIZON + 26)) ** 1.25 + milk), q = Math.floor(v); s[y * SKY_W + x] = q + (dither(x, y, v - q) ? 1 : 0);
  }
  return s;
}

// ---- far away: hills like blankets, and a small town on legs ------------------------------------------------------------------------
function hills(p: Hand) {
  for (let i = 0; i < 9; i++) { const x = i * 62 + hash(i, 3) * 20 - 20, r = 34 + hash(i, 4) * 24, h = 10 + hash(i, 5) * 13; for (let q = -r; q <= r; q++) { const y = Math.round(h * Math.cos((q / r) * 1.57) ** 1.3); p.rect(x + q, HORIZON - y, 1, y, i & 1 ? '#22306c' : '#1c285e'); p.dot(x + q, HORIZON - y, '#4c60a8'); if (y > 5 && Math.floor(q + 99) % 17 === 0) p.path([[x + q, HORIZON - y + 1], [x + q + 3, HORIZON - 2]], '#2c3c7c'); } }
}
function village(p: Hand) {
  const lit = (n: number) => mix(LAMPS[Math.floor(n * 7.99)]!, '#ffd890', 0.45);
  for (let i = 0; i < 38; i++) {
    const x = Math.round(i * 14.5 + hash(i, 11) * 6) - 12, w = 9 + Math.floor(hash(i, 12) * 7), h = 9 + Math.floor(hash(i, 13) * 17), up = 4 + Math.floor(hash(i, 14) * 5), base = HORIZON + 1, top = base - up - h, c = ['#2a326e', '#322c68', '#243870'][i % 3]!; if (i % 9 === 5) continue;
    for (const a of [1, w >> 1, w - 2]) p.rect(x + a, base - up, 1, up + 1, '#161c4c'); p.rect(x - 1, base - up, w + 2, 1, '#4c58a0'); p.rect(x, top, w, h, c); p.rect(x, top, 1, h, mix(c, '#8ca0e8', 0.35));
    if (i % 4 === 0) for (let q = 0; q < 5; q++) p.rect(x - 1 + q, top - q, w + 2 - q * 2, 1, q ? '#44346c' : '#6858a0'); else if (i % 4 === 1) { p.rect(x + 2, top - 4, 4, 4, c); p.rect(x + 2, top - 5, 4, 1, '#6c7cc8'); } else if (i % 4 === 2) { p.rect(x + (w >> 1), top - 7, 1, 7, '#4c58a0'); p.rect(x + (w >> 1) - 1, top - 5, 3, 1, '#4c58a0'); } else p.rect(x - 1, top - 1, w + 2, 2, '#5c68b0');
    for (let b = 0; b * 5 + 4 < h; b++) for (let a = 0; a * 4 + 3 < w; a++) { const n = hash(i, a, b); p.rect(x + 2 + a * 4, top + 2 + b * 5, 2, 3, n < 0.5 ? lit(n * 2) : '#1a2056'); }
    // a line of washing to the next house, and a boat
    if (i % 3 === 0) { const y = base - up - 3; for (let q = 0; q < 8; q++) p.dot(x + w + q, y + (q > 2 && q < 6 ? 1 : 0), '#4c58a0'); p.rect(x + w + 2, y + 1, 2, 3, '#c8a0c0'); p.rect(x + w + 5, y + 1, 1, 2, '#a0c0e0'); }
  }
  // a lighthouse that nobody has switched off
  for (const x of [66, 384]) { for (let y = 0; y < 34; y++) { const w = 2 + Math.floor(y / 11); p.rect(x - w, HORIZON - 34 + y, w * 2 + 1, 1, Math.floor(y / 6) & 1 ? '#8c5c88' : '#a8a4d0'); } p.rect(x - 4, HORIZON - 36, 9, 2, '#4c4884'); p.rect(x - 2, HORIZON - 41, 5, 5, '#fff0b0'); p.rect(x - 3, HORIZON - 43, 7, 2, '#8c5c88'); p.rect(x, HORIZON - 45, 1, 2, '#8c5c88'); }
}

// ---- the boardwalk --------------------------------------------------------------------------------------------------------------------------
export const X0 = -70, X1 = END + 190, Y0 = -110;
/** How much cloud there is round the boardwalk: none over the water, and a soft floor on both sides where it goes up. */
export const cloudAt = (x: number) => soft(ramp(x, RISE.from - 70, RISE.from + 90));
function puff(p: Hand, x: number, y: number, r: number, near: boolean, low = 0) {
  const [edge, body, light, top] = near ? ['#5c509c', '#8074bc', '#a898d8', '#d8c8f0'] as const : ['#443c84', '#6058a4', '#7c74c0', '#b0a4e0'].map((c) => mix(c, '#241c54', low * 0.24)) as [string, string, string, string], R = Math.ceil(r);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = hypot(i, j); if (d > r) continue; const l = (-i * 0.45 - j * 0.9) / r + (1 - d / r) * 0.3; p.dot(x + i, y + j, d > r - 1.1 && l > 0.55 ? top : dither(x + i, y + j, (l - 0.18) * 2.2) ? light : dither(x + i, y + j, (l + 0.62) * 1.7) ? body : edge); }
}
/** Weed under the water. Some reeds come out of it, and none is as high as the boardwalk. */
function growth(p: Hand) {
  for (let i = 0; i < 13; i++) { const x = X0 + 22 + i * 40 + Math.round(hash(i, 31) * 12); if (x > RISE.from - 40) break; for (let q = 0; q < 6; q++) { const out = q === 2 && i % 2 === 0, h = out ? 34 : 9 + hash(i, q) * 11, b = out ? 2 : (hash(i, q, 1) - 0.5) * 7, X = x + q * 3; p.path([[X, 192], [X + b * 0.3, 192 - h * 0.6 - 8], [X + b, 180 - h + 2]], q & 1 ? '#1c6478' : '#2c8488', q % 3 ? 1 : 2); if (out) { p.path([[X + 1, WATER], [X + b, 150]], '#58a890', 1); p.rect(X + b - 1, 148, 3, 5, '#a87068'); } } }
}
/** Lily pads and flowers. They lie on the line of the water. */
function pads(p: Hand) {
  for (let i = 0; i < 7; i++) { const x = X0 + 56 + i * 80; if (x > RISE.from - 50) break; for (const [a, r] of [[-7, 9], [11, 7]] as const) { p.rect(x + a - r, WATER - 1, r * 2, 1, '#8cd8b0'); p.rect(x + a - r + 1, WATER, r * 2 - 2, 1, '#3c8c80'); p.rect(x + a - r + 3, WATER + 1, r * 2 - 6, 1, '#246070'); }
    if (i % 2 === 0) for (const [dx, c] of [[-4, '#e890b8'], [4, '#e890b8'], [-2, '#ffb8d0'], [2, '#ffb8d0'], [0, '#ffe8d8']] as const) p.poly([[x + dx - 3 - 7, WATER - 2], [x + dx * 1.6 - 7, WATER - 10 + Math.abs(dx)], [x + dx + 3 - 7, WATER - 2]], c); }
}
/** The posts of the wire, each with its foot on the boardwalk. */
const POSTS: readonly number[] = [...Array.from({ length: 12 }, (_, i) => -10 + i * 80).filter((x) => x < END - 60), END + 78];
const topOf = (x: number) => deck(x) - 91, KNOBS: readonly P2[] = [[-170, topOf(-170)], [-90, topOf(-90)], ...POSTS.map((x): P2 => [x, topOf(x)]), [X1 + 40, topOf(X1)]];
/** The height of the wire at `x`. */
export function wire(x: number): number { let i = 0; while (i < KNOBS.length - 2 && KNOBS[i + 1]![0] <= x) i++; const a = KNOBS[i]!, b = KNOBS[i + 1]!, u = clamp01((x - a[0]) / (b[0] - a[0])); return Math.round(a[1] + (b[1] - a[1]) * u + 36 * u * (1 - u)); }
function boards(p: Hand) {
  for (let x = RISE.from - 80; x < X1; x += 13) { const a = cloudAt(x), i = Math.round(x), r = 11 + hash(i, 1) * 10; if (a > 0.03) { puff(p, x, deck(x) - 3 + (1 - a) * 50 + hash(i, 2) * 5, r, false); puff(p, x + 6, deck(x) + 14 + (1 - a) * 40, 16, false); } }
  for (let x = X0; x < X1; x++) {
    const y = deck(x), up = y - deck(x + 1), n = Math.floor(x / 7), wood = ['#6470b0', '#5a66a6', '#6c78ba', '#606aac'][Math.floor(hash(n, 21) * 4)]!, dark = mix(wood, '#241f58', 0.5);
    for (let j = -8; j <= 2; j++) { const q = x + ((j + 8) >> 2), m = ((q % 7) + 7) % 7, k = Math.floor(q / 7), w = ['#6470b0', '#5a66a6', '#6c78ba', '#606aac'][Math.floor(hash(k, 21) * 4)]!; p.rect(x, y + j, 1, 1, m === 0 ? '#343c7c' : j === -8 ? '#98a4e0' : hash(q, j, 5) < 0.07 ? mix(w, '#343c7c', 0.45) : m === 1 && j < 0 ? mix(w, '#a8b4f0', 0.3) : w); }
    p.rect(x, y + 3, 1, 1, '#98a4e0'); p.rect(x, y + 4, 1, 3, dark); p.rect(x, y + 7, 1, 1, '#141440'); if (up) p.rect(x, y - 8, 1, 11, '#3c4488');
    if (((x % 7) + 7) % 7 === 0) p.rect(x, y + 3, 1, 4, '#242860'); if (((x % 7) + 7) % 7 === 3 && hash(n, 8) < 0.5) p.dot(x, y + 5, '#c8d0f8');
  }
  growth(p);
  // legs in the water, and the row of small poles with a rope along the back. Under the water a leg is blue and stands a little to the side
  for (let x = X0 + 4; x < RISE.from + 60; x += 40) { const y = deck(x); const h = WATER - y - 7; p.rect(x - 1, y + 7, 8, h, '#12123c'); p.rect(x, y + 7, 6, h, '#403c7c'); p.rect(x, y + 7, 2, h, '#6c6cb0'); p.rect(x, WATER - 2, 6, 2, '#2c5c74'); p.rect(x + 1, WATER, 6, 40, '#1c3c78'); p.rect(x + 1, WATER, 2, 40, '#2c5494'); p.rect(x - 4, WATER, 14, 1, '#e0f0ff'); p.rect(x - 2, WATER + 1, 10, 1, '#7cb0e8'); }
  pads(p);
  for (let x = X0 + 24; x < X1 - 44; x += 40) { const y = deck(x) - 8, z = deck(x + 40) - 8; for (let i = 0; i <= 40; i++) { const u = i / 40; p.rect(x + i, y - 9 + (z - y) * u + 16 * u * (1 - u), 1, 1, '#b8b0e0'); } p.rect(x - 2, y - 12, 5, 13, '#141440'); p.rect(x - 1, y - 11, 3, 12, '#6058a0'); p.rect(x - 1, y - 11, 1, 12, '#9c94d8'); p.rect(x - 1, y - 12, 3, 1, '#d0c8f8'); }
  // the tall posts and the wire, and on each post one more idea: a sign, a nest, a mirror, a boot, a tap that drips
  for (let x = X0; x < X1; x++) p.dot(x, wire(x), '#8c84c4');
  POSTS.forEach((x, i) => {
    const y = deck(x) - 7, t = topOf(x), box = (dx: number, dy: number, w: number, h: number, c: string) => p.rect(x + dx, t + dy, w, h, c); p.rect(x - 2, t, 5, y - t, '#141440'); p.rect(x - 1, t, 3, y - t, '#544c94'); p.rect(x - 1, t, 1, y - t, '#8c84cc'); p.rect(x - 3, t - 2, 7, 2, '#a098d8'); p.rect(x - 4, y - 3, 9, 4, '#3c3878'); p.rect(x - 4, y - 3, 9, 1, '#8c84cc');
    for (let j = 14; j < y - t; j += 17) p.rect(x - 2, t + j, 5, 1, '#383478');
    if (i % 5 === 0) { box(-13, 24, 24, 9, '#141440'); box(-12, 25, 21, 7, '#c89c9c'); box(-14, 27, 2, 3, '#c89c9c'); box(-9, 27, 3, 1, '#5c3c64'); box(-5, 28, 7, 1, '#5c3c64'); box(-9, 30, 11, 1, '#5c3c64'); box(-7, 36, 21, 8, '#141440'); box(-6, 37, 18, 6, '#90a8c8'); box(12, 39, 2, 2, '#90a8c8'); box(-2, 40, 9, 1, '#3c3c70'); }
    else if (i % 5 === 1) { box(-7, -7, 15, 5, '#8c6474'); box(-8, -5, 17, 2, '#6c4860'); box(-4, -10, 4, 4, '#f0d890'); box(1, -10, 4, 4, '#f0d890'); box(-3, -9, 1, 1, '#141440'); box(3, -9, 1, 1, '#141440'); }
    else if (i % 5 === 2) { box(3, 28, 9, 12, '#141440'); box(4, 29, 7, 10, '#e0b080'); box(5, 30, 5, 8, '#a8d8f0'); box(5, 30, 2, 3, '#f0fcff'); }
    else if (i % 5 === 3) { box(3, 34, 5, 7, '#d87078'); box(3, 40, 9, 4, '#d87078'); box(3, 43, 9, 1, '#fff0e8'); box(4, 30, 1, 4, '#58a884'); box(6, 29, 1, 5, '#58a884'); box(3, 27, 3, 3, '#ffd878'); box(6, 26, 3, 3, '#ff9cb8'); }
    else { box(3, 40, 7, 2, '#d8b878'); box(8, 42, 2, 3, '#d8b878'); box(5, 38, 1, 2, '#d8b878'); box(3, 37, 5, 1, '#d87078'); }
  });
}
/** The clouds in front of the boardwalk. She walks behind them, so there is no edge. Each row is darker than the one behind it,
 *  and things that nobody misses lie in them. */
function frontClouds(p: Hand) {
  const foot = (x: number, low: number) => deck(x) + low + (1 - cloudAt(x)) * 34, from = RISE.from - 76;
  for (let x = from; x < X1; x++) { const y = Math.round(foot(x, 24)); if (cloudAt(x) > 0.03) for (let j = 0; j < 120; j++) p.dot(x, y + j, dither(x, y + j, j / 46) ? dither(x, y + j, (j - 40) / 50) ? '#221c50' : '#382f70' : '#4c428c'); }
  const lost = (x: number, i: number) => {
    const y = Math.round(foot(x, 46 + (i % 3) * 13)), box = (dx: number, dy: number, w: number, h: number, c: string) => p.rect(x + dx, y + dy, w, h, c), k = i % 6;
    if (k === 0 || k === 3) { box(-8, -15, 16, 18, '#1c1444'); box(-7, -14, 14, 16, '#b8a0cc'); box(-5, -12, 10, 12, k ? '#f0a890' : '#ffd078'); box(-5, -12, 10, 3, '#fff0c0'); box(0, -12, 1, 12, '#b8a0cc'); box(-5, -7, 10, 1, '#b8a0cc'); if (!k) { box(2, -5, 3, 5, '#6c4470'); box(2, -7, 2, 2, '#6c4470'); } }
    else if (k === 1) clock(p, x, y - 4, 10, i * 3, i, 0.12);
    else if (k === 2) { box(-4, -16, 1, 16, '#d8c8f0'); box(-3, -16, 9, 6, '#e88ca0'); box(-3, -13, 9, 1, '#fff0e8'); box(-12, -4, 15, 6, '#5c7cc0'); box(-12, -5, 15, 1, '#a8c0f0'); }
    else if (k === 4) { box(-9, -7, 18, 8, '#1c1444'); box(-8, -6, 16, 7, '#c89878'); box(-8, -3, 16, 1, '#8c5c5c'); box(-1, -4, 3, 3, '#ffe08c'); for (let q = 0; q < 4; q++) box(-6 + q * 4, -9 - (q & 1) * 3, 1, 2, '#ffe8a0'); }
    else { box(-7, -11, 14, 12, '#1c1444'); box(-6, -10, 12, 10, '#8cb0d8'); box(-5, -13, 3, 4, '#8cb0d8'); box(2, -13, 3, 4, '#8cb0d8'); box(-3, -6, 2, 1, '#28305c'); box(2, -6, 2, 1, '#28305c'); box(-1, -4, 2, 1, '#e890a8'); }
  };
  for (const [low, r, c] of [[34, 17, 0], [52, 15, 1], [70, 16, 2]] as const) {
    for (let i = 0; from + 40 + i * 43 < X1; i++) if (i % 3 === c) lost(from + 40 + i * 43, i * 5 + c);
    for (let x = from + c * 5; x < X1; x += 12) if (cloudAt(x) > 0.03) puff(p, x + 4, foot(x, low + hash(x, 9) * 6), r - hash(x, 8) * 5, false, c);
  }
  for (let x = from; x < X1; x += 11) if (cloudAt(x) > 0.03) puff(p, x, foot(x, 17) + hash(x, 6) * 5, 9 + hash(x, 5) * 6, true);
}
let made: { sky: Uint8Array; hills: Strip; village: Strip; boards: Strip; front: Strip } | null = null;
/** All strips. They are made at the first call. */
export function world() {
  if (!made) { const a = new Look(); made = { sky: skyLevels(), hills: strip(a, 0, 0, 460, HORIZON + 1, hills), village: strip(a, 0, 0, 530, HORIZON + 3, village), boards: strip(a, X0, Y0, X1 - X0, 300, boards), front: strip(a, X0, Y0, X1 - X0, 330, frontClouds)  }; }
  return made;
}
