// The moon of "drift" (_sleep-drift.ts), and the view through the telescope into the bridge (_sleep-noise.ts).
// The moon sleeps with a night cap on. The festival has a cannon, and it shoots a brass shell to the moon, as in the old film (the director). We cut to what the
// Other Self sees in the telescope: the shell lands in the eye of the moon, and its cap flies off. A ripple goes out from the eye, and behind it the moon
// is the clock of the song. The shell falls out of it (the director). The stars become the other clocks (the director), and the round picture opens until it
// is the page: the wall of clocks of the bridge.
import { abgr, blend } from '@pve/engine/dotpage';
import { shine } from '@pve/engine/dotlight';
import { R, clocks, dial, dialEnglish, paper } from './_sleep-bridge-studio';
import { CRASH as LANDS } from './_sleep-bridge-view';
import { CRASH, END, GOES, PAD, UNIT, camX, camY, deck, passing, swell } from './_sleep-drift-way';
import { disc } from './_sleep-city';
import { Pen } from './_sleep-noise-things';
import { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { H, Hand, W, dither, hash, held, jolt, lerp, mix, ramp, soft, type Kit, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** The radius of the moon in the sky, and what this is as a size of the clock. */
const SMALL = 15, FAR = SMALL / R;
/** The cannon fires on a snare, the moon wakes up when the shell is near, and the shell lands on the next snare. */
export const FIRES = 184; const HIT = 185.45455, WAKES = 185.02;
/** The ripple that makes the clock, and when the second hand starts to go: both on a beat. */
const RIPPLE = [185.81818, 186.6] as const, SWINGS = 186.18182;
/** The eye that it hits, from the middle of the moon. The bob of the second hand is there when the clock comes: its angle and its distance on the clock. */
const EYE: P2 = [5.5, 2], BOB = [90 + (Math.atan2(EYE[1], EYE[0]) * 180) / Math.PI, Math.hypot(...EYE) / FAR] as const;
/** Its size at the start of the view through the telescope. */
const SEEN = 0.42;

/** The moon at `t`: its middle, its size `n` (1 is the size in the bridge), and how much larger it is than in the sky. After `GOES` it is what one sees
 *  in the telescope: a hand holds it, so it moves a little until it is still. */
export function moonAt(t: number): { x: number; y: number; n: number; near: number } {
  if (t < GOES) return { x: Math.round(passing(t, CRASH, 290, 0.03)), y: 31 - Math.round(camY(t) * 0.12), n: FAR, near: 1 };
  const s = t - GOES, n = SEEN ** (1 - ramp(t, GOES, LANDS) ** 1.6), e = (n - SEEN) / (1 - SEEN), finds = Math.exp(-s * 3.2), hand = (1 - e) ** 2;
  return { x: W / 2 - 22 * finds + 2.4 * Math.sin(s * 2.3) * hand - jolt(t, HIT, 3), y: lerp(88, 80, e) - jolt(t, HIT, 3) + 15 * finds + 1.8 * Math.sin(s * 3.1) * hand, n, near: n / FAR };
}
/** How a thing goes on a page: `z` times as large, and with the dot (x, y) of the large picture at the corner of the page. */
interface Page { z: number; x: number; y: number }
const WHOLE: Page = { z: 1, x: 0, y: 0 };
const moonOn = (t: number, g: Page) => { const m = moonAt(t); return { x: m.x * g.z - g.x, y: m.y * g.z - g.y, n: m.n * g.z, near: m.near * g.z }; };
/** How much of the night sky is the paper of the wall. */
const paperAt = (t: number) => ramp(moonAt(t).n, 0.5, 0.96);

// ---- what one sees in the telescope ----------------------------------------------------------------------------------------------------------------
const NIGHT = ['#130c34', '#1c1244', '#2a1a58', '#3c2570'].map(abgr), GLASS = { x: W / 2, y: 88, r: 80 } as const;
const lens = new HalfDots(W, H);
/** The round picture from the last chord to the crash. The moon, all clocks and the edge of the tube get larger slowly, and with whole dots their round edges jitter (the director), so they
 *  are in half dots. The bridge starts with the same drawing (`clockPage` in _sleep-bridge-studio.ts), so no clock changes its shape there (the director). */
export function scope(k: Kit, p: Hand, t: number) {
  const { x, y, n } = moonAt(t), day = paperAt(t), sky = { paper: day, grown: (i: number) => 0.06 + 0.94 * soft(ramp(t, 184.9 + hash(i, 91) * 1.5, 186 + hash(i, 91) * 1.5)) }, d = p.dots, open = GLASS.r + 125 * ramp(t, 186.2, LANDS - 0.04) ** 2.2; p.t = t;
  // the night: it is lighter near the moon. Each star goes with the moon and away from it
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = Math.max(0, 3 - hypot(i - x, j - y) / (62 * (n / SEEN))), q = Math.floor(v); d[j * W + i] = NIGHT[Math.min(3, q + (dither(i, j, v - q) ? 1 : 0))]!; }
  for (let i = 0; i < 170; i++) { if (hash(i, 7) < day * 1.4) continue; const a = x + (hash(i, 1) - 0.5) * 300 * (n / SEEN), b = y + (hash(i, 2) - 0.5) * 230 * (n / SEEN); p.dot(a, b, ['#5c70b8', '#8c9cdc', '#c8c0f0', '#e8d8c0'][i % 4]!); }
  paper(p, x, y, n, sky);
  moonLight(p, t); lens.all(d); k.fine = lens; const half = lens.dots;
  for (const oy of [0, H]) for (const ox of [0, W]) { for (let j = 0; j < H; j++) d.set(half.subarray((oy + j) * W2 + ox, (oy + j) * W2 + ox + W), j * W); clocks(p, t, x * 2 - ox, y * 2 - oy, n * 2, sky, true); moon(k, p, t, { z: 2, x: ox, y: oy }); for (let j = 0; j < H; j++) half.set(d.subarray(j * W, (j + 1) * W), (oy + j) * W2 + ox); }
  // (the page must have the picture that `lens` has as its base)
  d.set(lens.base); englishOn(k, t, x, y, n);
  // the inside of the tube: dark, with a thin line of light on the glass
  const dark = abgr('#07050f'), rim = abgr('#3c3470'), glint = abgr('#a8b4f0');
  if (open < 200) for (let j = 0; j < H2; j++) {
    const y1 = (j + 0.5) / 2 - GLASS.y, reach = (R1: number) => Math.sqrt(Math.max(0, R1 * R1 - y1 * y1)) * 2, clear = reach(open - 9), all = reach(open + 1.5), mid = GLASS.x * 2, from = Math.floor(mid - clear) + 1, to = Math.ceil(mid + clear) - 1, x0 = Math.max(0, Math.floor(mid - all) - 1), x2 = Math.min(W2, Math.ceil(mid + all) + 1);
    // the dark outside of the tube, and then only the dots near its edge
    half.fill(dark, j * W2, j * W2 + x0); half.fill(dark, j * W2 + x2, (j + 1) * W2);
    for (let i = x0; i < x2; i++) { if (i === from && to > from) i = to; const x1 = (i + 0.5) / 2 - GLASS.x, r = hypot(x1, y1); if (r < open - 9) continue; const o = j * W2 + i, a = r < open + 1.5 ? Math.atan2(y1, x1) : 0; half[o] = r >= open + 1.5 ? dark : r >= open ? (Math.abs(a + 2.3) < 0.42 || Math.abs(a - 0.85) < 0.2 ? glint : rim) : blend(half[o]!, dark, Math.floor(((r - open + 9) / 9) * 5) * 4); }
  }
}

/** Its face. One dot of the pen is a dot of the moon in the sky. */
function face(q: Pen, t: number) {
  const breath = held(t, 1.2) % 2 < 1 ? 0 : 1, awake = t >= WAKES, hurt = t >= HIT;
  q.disc(0, 0, SMALL, '#f0e4c8'); q.disc(1, 1, 13, '#fff6dc'); q.disc(-8, 6, 2, '#e4d0b8'); q.rect(9, 7, 2, 1, '#e4d0b8'); q.rect(-10, 4, 3, 1, '#f0b8b0'); q.rect(8, 4, 3, 1, '#f0b8b0');
  // after the hit it squeezes the other eye shut, and the shell is in this one
  if (hurt) { for (const [a, b] of [[-6, 0], [-5, 1], [-4, 2], [-5, 3], [-6, 4]] as const) q.rect(a, b, 2, 1, '#5c4c78'); }
  else for (const s of [-5, 4]) if (awake) { q.rect(s, 0, 3, 4, '#5c4c78'); q.rect(s, 0, 1, 1, '#ffffff'); } else { q.rect(s, 2, 4, 1, '#8c7890'); q.rect(s - 1, 1, 1, 1, '#8c7890'); q.rect(s + 4, 1, 1, 1, '#8c7890'); }
  if (hurt) { for (let i = 0; i < 6; i++) q.rect(-4 + i, 8 + (i & 1), 1, 1, '#a86c84'); } else if (awake) q.rect(-1, 6, 3, 3, '#c88c94'); else q.rect(-1, 7, 3, 1 + breath, '#c88c94');
}
/** The rows of the cap from its band up: the left and the right end of each. It goes round the head, and its tail falls to the right. */
const CAP: readonly (readonly [number, number])[] = [[-13, 13], [-13, 13], [-12, 13], [-12, 13], [-11, 13], [-10, 13], [-9, 13], [-7, 13], [-5, 14], [-3, 15], [-1, 16], [2, 17], [5, 17], [8, 16]];
function cap(q: Pen, t: number) {
  CAP.forEach(([a, b], i) => { for (let x = a; x < b; x++) q.rect(x, -10 - i, 1, 1, x < a + 2 ? '#5c70c8' : (((i + (x >> 2)) % 6) + 6) % 6 < 3 ? '#7088e0' : '#a8b8f8'); });
  q.rect(14, -18, 4, 5, '#7088e0'); q.rect(15, -15, 4, 3, '#a8b8f8'); q.disc(17, -10 + (held(t, 1.2) % 2 < 1 ? 0 : 1), 3, '#f4f0ff');
  q.rect(-14, -10, 28, 3, '#f4f0ff'); q.rect(-15, -9, 2, 3, '#f4f0ff'); q.rect(13, -9, 2, 3, '#f4f0ff'); q.rect(-13, -7, 26, 1, '#c8c0e8');
}

// ---- the shot ----------------------------------------------------------------------------------------------------------------------------------------
/** The cannon stands on the boardwalk, to the right of the telescope: its axle on the page, and the way its barrel points. */
const CANNON = END + 138, BARREL = 25;
export function cannonAt(t: number): { x: number; y: number; c: number; s: number } { const x = CANNON - Math.round(camX(t)), y = deck(CANNON) - camY(t) - 14, m = moonAt(Math.min(t, GOES - 1e-3)), a = Math.atan2(m.y - y, m.x - x); return { x, y, c: Math.cos(a), s: Math.sin(a) }; }
/** Where the shell is at `t`, from the middle of the moon and in dots of the sky. It gets smaller on its way, because it goes away from us. */
function shellAt(t: number): { x: number; y: number; r: number } {
  const T = Math.min(t, GOES - 1e-3), g = cannonAt(T), m = moonAt(T), u = ramp(t, FIRES, HIT) ** 0.8; return { x: lerp(g.x + g.c * BARREL - m.x, EYE[0], u), y: lerp(g.y + g.s * BARREL - m.y, EYE[1], u), r: lerp(4.6, 2.5, u) };
}
/** The shell on its way and in the eye, with its smoke. When the ripple starts it gets loose, turns over and falls out of the picture. */
export function shell(p: Hand, t: number, g = WHOLE) {
  const loose = Math.max(0, t - RIPPLE[0]); if (t < FIRES || loose > 1.4) return; const m = moonOn(t, g), z = g.z, q = m.near, now = shellAt(t), from = shellAt(FIRES), way = Math.atan2(EYE[1] - from.y, EYE[0] - from.x) + 0.1 * Math.sin((t - HIT) * 34) * (t > HIT ? Math.exp(-(t - HIT) * 9) : 0) + 3.4 * loose, c = Math.cos(way), s = Math.sin(way);
  for (let i = 11; i > 0; i--) { const T = t - i * 0.045; if (T < FIRES || T > HIT) continue; const a = shellAt(T), old = i / 11 + ramp(t, HIT, HIT + 0.5); if (old < 1.05) disc(p, Math.round(m.x + (a.x - c * 6) * q + Math.sin(i * 2.4 + Math.floor(T * 20)) * 1.5 * z), Math.round(m.y + (a.y - s * 6) * q), Math.max(0.6, a.r * q * (0.75 - old * 0.5)), mix('#e8dcf4', '#5c4c94', Math.min(1, old))); }
  const r = now.r * q, long = r * 4, first = Math.atan2(EYE[1] - from.y, EYE[0] - from.x), half = loose > 0 ? long / 2 : 0, x = m.x + now.x * q + (c - Math.cos(first)) * half + 22 * loose * z, y = m.y + now.y * q + (s - Math.sin(first)) * half + (150 * loose - 14) * loose * z; // it turns round its middle
  if (y > H + long * 1.5) return; const at = (u: number, v: number): P2 => [x - c * u - s * v, y - s * u + c * v], part = (a: number, b: number, l: number, h: number, ink: string) => p.poly([at(a, l), at(b, l), at(b, h), at(a, h)], ink);
  // a pointed nose, a body of brass with two bands and a round window, and three fins
  const N = Math.min(long * 0.42, r * 1.7), O = '#3c2030', hull = (g: number, ink: string) => p.poly([at(-g, 0), at(N * 0.3, r * 0.62 + g), at(N, r + g), at(long + g, r * 0.86 + g), at(long + g, -r * 0.86 - g), at(N, -r - g), at(N * 0.3, -r * 0.62 - g)], ink);
  for (const v of [-1, 1]) { p.poly([at(long * 0.62, v * r * 0.6), at(long * 1.16, v * (r * 1.75 + z)), at(long * 1.16, v * r * 0.4)], O); p.poly([at(long * 0.7, v * r * 0.6), at(long * 1.1, v * r * 1.5), at(long * 1.08, v * r * 0.4)], '#d8587c'); }
  hull(z, O); hull(0, '#e8a840'); part(N, long, r * 0.3, r * 0.86, '#b87838'); part(N * 0.9, long, -r * 0.7, -r * 0.35, '#fff0b0'); part(N, N + Math.max(z, r * 0.3), -r, r, '#8c5428'); part(long - Math.max(z, r * 0.4), long, -r * 0.86, r * 0.86, '#8c5428');
  if (r > 2.6 * z) { const w = at((N + long) / 2 + 0.5, 0); disc(p, ...w, Math.max(1.6 * z, r * 0.46), O); disc(p, ...w, Math.max(0.6 * z, r * 0.46 - z), '#a8ecf4'); }
}
/** Crumbs of the moon and small stars, when the shell lands. */
function crumbs(p: Hand, t: number, x: number, y: number, z: number) {
  const s = t - HIT; if (s < 0 || s > 0.9) return; for (let i = 0; i < 22; i++) { const a = hash(i, 41) * 6.2832, v = 40 + 70 * hash(i, 42), X = x + Math.cos(a) * v * s * z, Y = y + (Math.sin(a) * v * s - 30 * s + 130 * s * s) * z, w = (s < 0.5 && i % 3 ? 2 : 1) * z; p.rect(X, Y, w, w, i % 4 ? '#fff6dc' : '#ffd070'); }
}

const side = new Hand();
/** The English on the clock. Its letters keep their size and have whole dots, but they go with the clock in half dots: in whole dots they moved at other times than the clock, and shook on it (the director). */
function englishOn(k: Kit, t: number, x: number, y: number, n: number) {
  if (n <= 0.85) return; side.t = t; side.dots.fill(0); dialEnglish(k, side, t, W / 2, 0, 1); const X = Math.round(x * 2) - W, Y = Math.round((y + 32 * n - 32) * 2);
  for (let j = 24; j < 64; j++) for (let i = W / 2 - 70; i < W / 2 + 70; i++) { const c = side.dots[j * W + i]!, a = X + i * 2, b = Y + j * 2; if (c && a >= 0 && b >= 0 && a < W2 - 1 && b < H2 - 1) lens.whole(b * W2 + a, c); }
}
/** The moon while the ripple goes over it: behind the ripple it is the clock. */
function rippled(k: Kit, p: Hand, t: number, x: number, y: number, n: number, arm: readonly [number, number], z: number) {
  const r = R * n, hx = x + EYE[0] * (n / FAR), hy = y + EYE[1] * (n / FAR), far = (r + hypot(hx - x, hy - y) + 10 * z) * ramp(t, ...RIPPLE) ** 0.85, light = abgr('#ffffff'), gold = abgr('#e8b058'), low = abgr('#d8b88c');
  side.t = t; side.dots.fill(0); dial(k, new Pen(side, x, y, n), t, true, arm);
  for (let j = Math.max(0, Math.floor(y - r - 3 * z)); j < Math.min(H, y + r + 6 * z); j++) for (let i = Math.max(0, Math.floor(x - r - 3 * z)); i < Math.min(W, x + r + 5 * z); i++) {
    const a = Math.atan2(j - hy, i - hx), q = (far - hypot(i - hx, j - hy)) / z + 0.8 * Math.sin(a * 5 + t * 9), o = j * W + i; if (q > 0) { const v = side.dots[o]!; if (v) p.dots[o] = v; } if (q > -3 && q < 4 && hypot(i - x, j - y) < r) p.dots[o] = q > 2 ? low : q > 0 ? gold : q > -2 ? light : blend(p.dots[o]!, low, 16);
  }
}
/** The light of the moon on the sky. */
function moonLight(p: Hand, t: number) { const { x, y, near } = moonAt(t), light = (0.42 + swell(PAD, t) * 0.3) * (1 - paperAt(t)); if (light > 0.02) shine(p, x, y, 43 + SMALL * near, mix('#6478d0', '#c884c0', ramp(t, UNIT[1], UNIT[2] + 3)), light); }
/** The moon and its cap, and its light. In the telescope the light is already there: it is soft, so it needs no half dots. */
export function moon(k: Kit, p: Hand, t: number, g = WHOLE) {
  const { x, y, n, near } = moonOn(t, g), z = g.z, u = ramp(t, SWINGS, LANDS) ** 1.5, arm = [lerp(BOB[0], 360, u), lerp(BOB[1], 44, soft(u))] as const;
  if (g === WHOLE) moonLight(p, t);
  if (t < RIPPLE[1]) face(new Pen(p, x, y, near), t); if (t >= RIPPLE[1]) dial(k, new Pen(p, x, y, n), t, true, arm); else if (t > RIPPLE[0]) rippled(k, p, t, x, y, n, arm, z);
  // the hit throws the cap up and to the left, away from the shell
  const s = Math.max(0, t - HIT), X = x - 105 * s * z, Y = y + (190 * s - 75) * s * z;
  if (Y < H + 60 * z) cap(new Pen(p, X, Y, near), t); if (t >= GOES) shell(p, t, g); crumbs(p, t, x + EYE[0] * near, y + EYE[1] * near, z);
}
