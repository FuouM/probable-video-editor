// "Sleep", the bridge: the things in the noise. The clocks and the programmes are drawn from shapes in world dots through a `Pen`, so each one is
// sharp at each distance of the view: the clocks on the wall, and what the televisions show. And the bubbles of laughter, and the tuning forks.
import { disc } from './_sleep-city';
import { small, smallWide } from './_sleep-type';
import { dither, hash, held, mix, pickOf, type Hand, type P2 } from './_sleep-kit';

const TAU = Math.PI * 2;
/** Draws in world dots: (0, 0) is at (x, y) of the page, and a world dot is `s` dots. `tone` puts each colour in the light of the place. `thick` is the scale for the width of lines:
 *  in a zoom it is the scale at the end, because a width that follows `s` jumps from 1 dot to 2 (the director). */
export class Pen {
  constructor(readonly p: Hand, readonly x: number, readonly y: number, readonly s: number, readonly tone: (c: string) => string = (c) => c, readonly thick = s) {}
  rect(x: number, y: number, w: number, h: number, c: string) { const a = Math.round(this.x + x * this.s), b = Math.round(this.y + y * this.s); this.p.rect(a, b, Math.max(1, Math.round(this.x + (x + w) * this.s) - a), Math.max(1, Math.round(this.y + (y + h) * this.s) - b), this.tone(c)); }
  disc(x: number, y: number, r: number, c: string) { disc(this.p, Math.round(this.x + x * this.s), Math.round(this.y + y * this.s), Math.max(0.5, r * this.s), this.tone(c)); }
  line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1) { this.p.line(this.x + x0 * this.s, this.y + y0 * this.s, this.x + x1 * this.s, this.y + y1 * this.s, this.tone(c), Math.max(1, Math.round(w * this.thick))); }
  poly(pts: readonly P2[], c: string) { this.p.poly(pts.map(([x, y]): P2 => [Math.round(this.x + x * this.s), Math.round(this.y + y * this.s)]), this.tone(c)); }
  /** Another pen that starts at (x, y) of this one. */
  at(x: number, y: number, n = 1) { return new Pen(this.p, this.x + x * this.s, this.y + y * this.s, this.s * n, this.tone, this.thick * n); }
}
/** A point round (0, 0): 0 degrees is up, and it goes clockwise. */
export const round = (deg: number, r: number): P2 => [Math.sin((deg / 360) * TAU) * r, -Math.cos((deg / 360) * TAU) * r];

// ---- the clocks ----------------------------------------------------------------------------------------------------------
const WOOD = ['#a8683c', '#7c4c3c', '#c88c50', '#5c7ca4', '#c8545c', '#4c8c7c', '#8c6cac', '#d8a04c'] as const, FACES = ['#f4e8cc', '#e4ecf4', '#ffe8b8', '#f4d8d0'] as const;
/** The hands of a small clock. They are all at ten to five, more or less. */
function hands(q: Pen, r: number, sec: number, i: number, ink = '#2c2440') {
  const m = 300 + Math.round((hash(i, 21) - 0.5) * 4) * 6, h = 120 + m / 12; q.line(0, 0, ...round(h, r * 0.5), ink, r > 13 ? 2 : 1); q.line(0, 0, ...round(m, r * 0.72), ink); q.line(0, 0, ...round(sec, r * 0.84), '#e8503c'); q.rect(-0.5, -0.5, 1, 1, '#e8503c');
}
function face(q: Pen, r: number, i: number) { q.disc(0, 0, r, pickOf(FACES, hash(i, 22))); if (r * q.s > 4) for (let n = 0; n < 12; n++) { const [x, y] = round(n * 30, r * 0.84); q.rect(x - 0.5, y - 0.5, n % 3 ? 1 : 1.6, n % 3 ? 1 : 1.6, n % 3 ? '#a898a0' : '#54486c'); } }
/** One clock of the wall, its middle at (0, 0) of the pen, as wide as `r` to each side. `sec` is where its second hand is, `swing`
 *  (-1 to 1) its pendulum, and `out` (0 to 1) the bird of a cuckoo clock. */
export function clock(q: Pen, r: number, i: number, sec: number, swing: number, out: number) {
  const c = pickOf(WOOD, hash(i, 23)), dark = mix(c, '#1a1230', 0.5), light = mix(c, '#fff0c8', 0.4), kind = Math.floor(hash(i, 24) * 8);
  if (kind === 0) { // an alarm clock: two bells and a hammer
    for (const s of [-1, 1]) { q.line(s * r * 0.4, r * 0.7, s * r * 0.75, r * 1.05, dark, 2); q.disc(s * r * 0.55, -r * 0.82, r * 0.34, dark); q.disc(s * r * 0.55, -r * 0.88, r * 0.28, '#d8a850'); q.rect(s * r * 0.55 - r * 0.2, -r * 1.05, r * 0.2, 1, '#ffe8a0'); } q.rect(-0.5 + swing, -r * 1.15, 1.5, r * 0.4, dark);
    q.disc(0, 0, r * 0.92, dark); q.disc(-0.5, -0.5, r * 0.84, c); q.disc(0, 0, r * 0.68, dark); face(q, r * 0.64, i); hands(q, r * 0.64, sec, i);
  } else if (kind === 1) { // a cuckoo clock: a house with a roof, and a bird that comes out
    const w = r * 0.78; q.line(-w * 0.4, r * 0.7, -w * 0.4 , r * (1.1 + 0.05 * swing), '#8c7c98'); q.line(w * 0.4, r * 0.7, w * 0.4, r * (1.24 - 0.05 * swing), '#8c7c98'); q.rect(-w * 0.4 - 1, r * 1.08, 3, 4, '#7c5438'); q.rect(w * 0.4 - 1, r * 1.22, 3, 4, '#7c5438');
    q.rect(-w, -r * 0.45, w * 2, r * 1.2, dark); q.rect(-w + 1, -r * 0.45, w * 2 - 2, r * 1.2 - 1, c); q.rect(-w + 1, -r * 0.45, 1, r * 1.2 - 1, light);
    q.poly([[-w - r * 0.28, -r * 0.35], [0, -r * 1.15], [w + r * 0.28, -r * 0.35]], dark); q.poly([[-w - r * 0.08, -r * 0.42], [0, -r * 1], [w + r * 0.08, -r * 0.42]], mix(c, '#c8545c', 0.5)); q.line(-w - r * 0.2, -r * 0.38, 0, -r * 1.12, light);
    q.rect(-r * 0.2, -r * 0.72, r * 0.4, r * 0.34, '#1a1230'); if (out > 0) { q.rect(-r * 0.12, -r * 0.62, r * 0.24 + out * r * 0.3, r * 0.2, '#ffd85c'); q.rect(r * 0.12 + out * r * 0.3, -r * 0.56, 1.5, 1.5, '#f07838'); q.rect(out * r * 0.3, -r * 0.6, 1, 1, '#1a1230'); }
    const f = q.at(0, r * 0.2); f.disc(0, 0, r * 0.52, dark); face(f, r * 0.46, i); hands(f, r * 0.46, sec, i);
  } else if (kind === 2) { // a square clock of a kitchen
    q.rect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, dark); q.rect(-r * 0.9, -r * 0.9, r * 1.8 - 1, r * 1.8 - 1, c); q.rect(-r * 0.9, -r * 0.9, r * 1.8 - 1, 1, light); q.rect(-r * 0.9, -r * 0.9, 1, r * 1.8 - 1, light); q.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4, dark); q.rect(-r * 0.66, -r * 0.66, r * 1.32, r * 1.32, pickOf(FACES, hash(i, 22)));
    for (let n = 0; n < 4; n++) { const [x, y] = round(n * 90, r * 0.55); q.rect(x - 1, y - 1, 2, 2, '#54486c'); } hands(q, r * 0.7, sec, i);
  } else if (kind === 3) { // a cat: its eyes and its tail go with the pendulum
    const f = '#3c3464'; q.line(r * 0.2, r * 0.8, r * (0.3 + 0.35 * swing), r * 1.4, f, 2); q.poly([[-r * 0.75, -r * 0.5], [-r * 0.62, -r * 1.12], [-r * 0.1, -r * 0.72]], f); q.poly([[r * 0.75, -r * 0.5], [r * 0.62, -r * 1.12], [r * 0.1, -r * 0.72]], f); q.disc(0, -r * 0.4, r * 0.62, f); q.disc(0, r * 0.4, r * 0.62, f); q.rect(-r * 0.6, -r * 0.62, 1, r * 0.4, '#7c70b0');
    for (const s of [-1, 1]) { q.disc(s * r * 0.26, -r * 0.5, r * 0.18, '#ffe48c'); q.rect(s * r * 0.26 - 0.5 + swing * r * 0.08, -r * 0.58, 1.4, r * 0.2, '#1a1230'); } q.rect(-0.5, -r * 0.24, 1.5, 1, '#ff9cb0'); q.rect(-r * 0.3, -r * 0.1, r * 0.6, 2, '#e8503c'); const b = q.at(0, r * 0.42); face(b, r * 0.46, i); hands(b, r * 0.46, sec, i);
  } else if (kind === 4) { // rays of brass round it, as in an old living room
    for (let n = 0; n < 16; n++) q.line(...round(n * 22.5, r * 0.55), ...round(n * 22.5, r * (n % 2 ? 0.92 : 1.12)), n % 2 ? '#a87038' : '#e8b858'); q.disc(0, 0, r * 0.62, dark); face(q, r * 0.54, i); hands(q, r * 0.54, sec, i);
  } else if (kind === 5) { // the clock of a school: the face, and under it a box with a pendulum
    const w = r * 0.42; q.rect(-w - 1, r * 0.5, w * 2 + 2, r * 0.85, dark); q.rect(-w, r * 0.5, w * 2, r * 0.8, c); q.rect(-w + 1.5, r * 0.6, w * 2 - 3, r * 0.6, '#1e1838'); q.line(0, r * 0.5, swing * w * 0.55, r * 1.02, '#d8a850'); q.disc(swing * w * 0.55, r * 1.04, r * 0.12, '#ffd878'); q.disc(0, 0, r * 0.88, dark); q.disc(-0.5, -0.5, r * 0.82, c); face(q, r * 0.68, i); hands(q, r * 0.68, sec, i);
  } else { // a plain one
    q.disc(0, 0, r * 0.98, dark); q.disc(-0.5, -0.5, r * 0.9, c); q.disc(-r * 0.12, -r * 0.12, r * 0.78, light); face(q, r * 0.76, i); hands(q, r * 0.76, sec, i);
  }
}

// ---- the programmes ------------------------------------------------------------------------------------------------------
/** The size of a programme in world dots. */
const SET = { gw: 110, gh: 88 } as const;
/** The host: a small man with a large quiff, a yellow jacket and a bow tie. (0, 0) of the pen is between his feet. `pose`: 0 shows
 *  something with an open hand, 1 has both arms up, 2 leans to us and winks. */
function host(q: Pen, pose: number, two: number, f = 1) {
  const o = '#2c1c40', skin = '#ffd8b8', hair = '#6c3450', coat = '#ffd048', shade = '#d89030', up = two ? 1 : 0, hx = pose === 2 ? 2 * f : 0, hy = -31 + up;
  for (const s of [-1, 1]) { q.rect(s * 3 - 2, -10, 4, 9, o); q.rect(s * 3 - 1, -10, 2, 8, '#4c4c94'); q.rect(s * 3 - (s < 0 ? 4 : 1), -2, 5, 2, o); }
  // the far arm, the jacket with its lapels, and the bow tie
  const arm = (s: number, x: number, y: number, ex: number, ey: number) => { for (const [c, w] of [[o, 5], [coat, 3]] as const) { q.line(s * 6, -20 + up, ex, ey, c, w); q.line(ex, ey, x, y, c, w); } q.disc(x, y, 2.4, o); q.disc(x, y, 1.6, skin); };
  if (pose === 1) { arm(-1, -14, -35 + up * 3, -12, -24); arm(1, 14, -35 - up * 3 + 3, 12, -24); } else if (pose === 0) { arm(f, f * 17, -25 - up * 2, f * 11, -17); arm(-f, -f * 7, -10, -f * 10, -14); } else { arm(-f, -f * 7, -11, -f * 10, -15); arm(f, f * 11, -29 - up * 2, f * 12, -18); q.rect(f * 11 - 0.5, -34 - up * 2, 1.5, 4, skin); }
  q.rect(-8, -23 + up, 16, 15 - up, o); q.rect(-9, -20 + up, 18, 11 - up, o); q.rect(-7, -22 + up, 14, 13 - up, coat); q.rect(3, -22 + up, 4, 13 - up, shade); q.poly([[-3, -23 + up], [4, -23 + up], [0.5, -13]], '#fff8f0'); q.rect(-4, -23 + up, 3, 4, '#f0506c'); q.rect(1, -23 + up, 3, 4, '#f0506c'); q.rect(-1, -22 + up, 2, 2, '#a82c50'); q.rect(-0.5, -12, 1, 1, shade); for (let n = 0; n < 3; n++) q.rect(-6, -18 + n * 4, 13, 0.7, shade);
  // the head with the quiff, happy eyes, red cheeks and a smile
  q.disc(hx, hy, 9.4, o); q.disc(hx, hy + 0.5, 8.4, skin); q.disc(hx - 8.6, hy + 2, 1.6, skin); q.disc(hx + 8.6, hy + 2, 1.6, skin); q.rect(hx - 8, hy - 7, 16, 4, hair); q.disc(hx - f * 1, hy - 9, 5.4, o); q.disc(hx + f * 4, hy - 10, 4.6, o); q.disc(hx - f * 1, hy - 8.6, 4.6, hair); q.disc(hx + f * 4, hy - 9.6, 3.8, hair); q.rect(hx + f * 3 - 1, hy - 12, 3, 1, '#c87c8c');
  for (const s of [-1, 1]) { const x = hx + s * 3.6 + f * 0.8; if (pose === 2 && s === f) q.rect(x - 1.5, hy, 3.4, 0.9, o); else { q.rect(x - 1.6, hy, 1, 1.4, o); q.rect(x - 0.6, hy - 1, 1.4, 1, o); q.rect(x + 0.8, hy, 1, 1.4, o); } q.rect(hx + s * 5.6 - 1 + f * 0.6, hy + 2.6, 2.4, 1.4, '#ff9c94'); }
  q.rect(hx - 2.4 + f * 0.8, hy + 3, 5, two ? 1.4 : 2.8, '#8c2c48'); if (!two) q.rect(hx - 1.6 + f * 0.8, hy + 3, 3.4, 0.9, '#ffffff');
}
/** What the channel `n` shows, in 110 x 88 world dots. The same host is in each of them. */
export function channel(q: Pen, n: number, t: number) {
  const two = Math.floor(t * 4) % 2, w = SET.gw, h = SET.gh;
  if (n === 0) { // the stage: a curtain, a lamp, and an empty card where his words are
    q.rect(0, 0, w, h, '#2c6c94'); for (let i = 0; i < 11; i++) { q.rect(i * 10, 0, 5, 64, '#3c8cac'); q.rect(i * 10 + 5, 0, 1, 64, '#1c4c7c'); } for (let i = 0; i < 6; i++) q.disc(9 + i * 18.4, 0, 9, i % 2 ? '#f0a0b4' : '#f8d0c8'); q.rect(0, 64, w, 24, '#184470'); q.rect(0, 64, w, 1, '#a8f0f0'); q.poly([[30, 0], [48, 0], [66, 66], [16, 66]], '#58b4c4'); for (let i = 0; i < 3; i++) q.rect(16 - i * 3, 66 + i * 2, 50 + i * 6, 1, '#58b4c4');
    q.line(88, 34, 80, 70, '#142c54', 2); q.line(88, 34, 98, 70, '#142c54', 2); q.rect(73, 16, 30, 24, '#142c54'); q.rect(74, 17, 28, 22, '#fff8e8'); q.rect(74, 37, 28, 2, '#c8d0dc'); host(q.at(41, 68, 1.12), 0, two);
  } else if (n === 1) { // near: he leans to us, before a wheel of light
    q.rect(0, 0, w, h, '#58c4c8'); for (let i = 0; i < 12; i += 2) { const a = i * 30 + Math.floor(t * 3) * 5; q.poly([[60, 46], [60 + round(a, 100)[0], 46 + round(a, 100)[1]], [60 + round(a + 30, 100)[0], 46 + round(a + 30, 100)[1]]], '#a8ecdc'); } host(q.at(58, 110, 2.15), 2, two);
  } else if (n === 2) { // the weather: it is night in the whole country
    q.rect(0, 0, w, h, '#1c4c84'); for (let i = 0; i < 7; i++) { q.rect(0, i * 13 + 4, w, 1, '#285c98'); q.rect(i * 17 + 6, 0, 1, h, '#285c98'); } q.poly([[88, 8], [102, 6], [98, 18], [86, 20]], '#6cd4a4'); q.poly([[90, 22], [96, 24], [82, 48], [62, 56], [58, 50], [78, 40]], '#6cd4a4'); q.poly([[44, 56], [56, 56], [52, 70], [42, 68]], '#6cd4a4'); q.rect(60, 60, 9, 4, '#6cd4a4');
    for (const [x, y] of [[93, 12], [84, 34], [66, 48], [49, 60]] as const) { q.disc(x, y - two, 5, '#ffe89c'); q.disc(x + 2.6, y - 1.6 - two, 4, '#1c4c84'); } host(q.at(22, 70, 1.12), 0, two);
  } else if (n === 3) { // near, from the other side, and stars
    q.rect(0, 0, w, h, '#3c5cb0'); for (let i = 0; i < 15; i++) { const x = hash(i, 71) * w, y = (hash(i, 72) * h + Math.floor(t * 4) * 2) % h; q.rect(x - 2, y, 5, 1, '#a8f0f0'); q.rect(x, y - 2, 1, 5, '#a8f0f0'); } q.disc(46, 34, 34, '#58b4c4'); host(q.at(46, 108, 2.1), 2, 1 - two, -1);
  } else if (n === 5) { // no picture: one line that moves as the noise does
    q.rect(0, 0, w, h, '#0c1c34'); for (let i = 1; i < 6; i++) { q.rect(0, i * 15, w, 1, '#143450'); q.rect(i * 18, 0, 1, h, '#143450'); } for (let x = 0; x < w; x += 2) q.rect(x, 44 + Math.sin(x * 0.24 - held(t, 15) * 9) * 17 * Math.sin((x / w) * Math.PI), 2.6, 3, '#a8fff0');
  } else if (n === 6) { // the test picture
    ['#f4f0e4', '#f0d060', '#60d0d0', '#70c870', '#d070c0', '#e86c5c', '#5070d0'].forEach((c, i) => q.rect(i * 15.8, 0, 16, 60, c)); q.rect(0, 60, w, 28, '#20284c'); q.rect(8, 66, 30, 14, '#f4f0e4'); q.disc(80, 73, 9, '#f4f0e4'); q.disc(80, 73, 6, '#20284c');
  } else if (n === 7) { // snow, and nothing else
    q.rect(0, 0, w, h, '#4c5478'); const f = Math.floor(held(t, 12) * 12); for (let i = 0; i < 150; i++) q.rect(hash(i, f) * w, hash(i, f, 1) * h, 3 + hash(i, f, 2) * 6, 2.4, i % 3 ? '#c8d0ec' : '#242a48');
  } else if (n === 8) { // a fish that is alone
    q.rect(0, 0, w, h, '#2c84b4'); q.rect(0, 70, w, 18, '#e8cc94'); for (let i = 0; i < 4; i++) q.line(14 + i * 27, 72, 18 + i * 27 + Math.sin(held(t, 6) * 2 + i) * 4, 44, '#3ca47c', 4); const x = w / 2 + Math.sin(held(t, 10) * 0.8) * 30, f = Math.cos(held(t, 10) * 0.8) > 0 ? 1 : -1; q.poly([[x - f * 14, 38], [x - f * 28, 28], [x - f * 28, 48]], '#f08c3c'); q.disc(x, 38, 14, '#f8a848'); q.disc(x + f * 6, 35, 3, '#ffffff'); q.disc(x + f * 7, 35, 1.6, '#2c2040');
  } else if (n === 9) { // a sheep that jumps over a fence, and again
    q.rect(0, 0, w, h, '#28346c'); q.rect(0, 62, w, 26, '#3c8470'); q.disc(88, 16, 9, '#fff0b8'); for (const x of [46, 60]) q.rect(x, 46, 4, 26, '#e8d8c0'); q.rect(40, 52, 32, 4, '#e8d8c0'); const u = (held(t, 10) * 0.55) % 1, x = -10 + u * 130, y = 58 - Math.max(0, Math.sin((u - 0.2) * 5.2)) * 34; for (const [a, b] of [[-7, 0], [0, -3], [7, 0], [0, 4]] as const) q.disc(x + a, y + b, 8, '#fffaf0'); q.disc(x + 14, y - 2, 5, '#4c3c5c'); for (const a of [-6, 6]) q.rect(x + a, y + 8, 3, 7, '#4c3c5c');
  } else if (n === 10) { // a bowl of noodles that steams
    q.rect(0, 0, w, h, '#d8604c'); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) q.disc(30 + i * 13 + Math.sin(held(t, 6) * 2 + j * 0.6 + i) * 3, 40 - j * 5, 2.4, '#f8c4ac'); q.disc(55, 50, 33, '#fff4e0'); q.rect(20, 30, 70, 21, '#d8604c'); q.rect(20, 48, 70, 5, '#f8d890'); q.disc(42, 49, 6, '#fffaf0'); q.disc(42, 49, 3, '#f8a848'); q.rect(60, 42, 16, 8, '#3c5c4c'); q.line(66, 46, 98, 18, '#7c4438', 3); q.line(72, 48, 104, 22, '#7c4438', 3);
  } else if (n === 11) { // an old game with two bats
    q.rect(0, 0, w, h, '#101c30'); for (let i = 0; i < 9; i++) q.rect(54, i * 10 + 2, 2, 5, '#8cf0c8'); const a = Math.abs(((held(t, 15) * 1.1) % 2) - 1), b = Math.abs(((held(t, 15) * 0.8 + 0.3) % 2) - 1); q.rect(12 + a * 84, 10 + b * 66, 5, 5, '#c8ffe8'); q.rect(6, b * 60 + 4, 4, 20, '#8cf0c8'); q.rect(100, b * 56 + 8, 4, 20, '#8cf0c8');
  } else { // he waves with both arms, and paper falls
    q.rect(0, 0, w, h, '#285c94'); for (let i = 0; i < 6; i++) q.poly([[i * 22 - 4, 0], [i * 22 + 8, 0], [i * 22 + 2, 14]], ['#ff9cb0', '#ffe48c', '#8cf0d8'][i % 3]!); q.rect(0, 66, w, 22, '#1c4070'); q.rect(0, 66, w, 1, '#a8f0f0'); for (let i = 0; i < 24; i++) q.rect(hash(i, 73) * w, (hash(i, 74) * 90 + held(t, 8) * (14 + hash(i, 75) * 12)) % h, 2, 2, ['#ff9cb0', '#ffe48c', '#8cf0d8', '#ffffff'][i % 4]!); host(q.at(55, 70, 1.12), 1, two);
  }
}
// ---- the laughter --------------------------------------------------------------------------------------------------------
/** A bubble with its middle at (x, y), and a tail that goes to the point `to`. */
export function bubble(p: Hand, x: number, y: number, w: number, h: number, to: P2 | null, c = '#fff8ec', shade = '#c8bce0', o = '#1c1434') {
  const X = Math.round(x - w / 2), Y = Math.round(y - h / 2), n = Math.min(4, Math.floor(h / 4)), body = (g: number, col: string) => { for (let j = -g; j < h + g; j++) { const e = Math.min(j + g, h + g - 1 - j), cut = e < n ? n - Math.round(Math.sqrt(n * n - (n - e) * (n - e))) : 0; p.rect(X - g + cut, Y + j, w + g * 2 - cut * 2, 1, col); } };
  const tail = (g: number, col: string) => { if (!to) return; const s = Math.sign(to[0] - x) || 1, down = to[1] > y; for (let j = 0; j < 5 + g; j++) p.rect(x + s * (w * 0.2 + j) - (g ? 1 : 0), down ? Y + h - 1 + j : Y - j, Math.max(1, 5 - j) + g * 2, 1, col); };
  body(1, o); tail(1, o); body(0, c); if (h > 9) p.rect(X + n, Y + h - 2, w - n * 2, 2, shade); tail(0, c);
}
const LAUGHS = ['ha', 'haha', 'hee', 'ha!', 'ho ho', 'heh', '~', 'haha!'] as const;
/** A small bubble with a laugh in it. `n` is its size, 0 to 1. A wave is a laugh too. */
export function laugh(p: Hand, x: number, y: number, n: number, i: number, to: P2 | null, t: number) {
  const s = LAUGHS[Math.floor(hash(i, 91) * LAUGHS.length)]!, wave = s === '~', w = wave ? 19 : smallWide(s) + 8, c = pickOf(['#fff8ec', '#ffe8c0', '#d8f4f4', '#f8dce8'], hash(i, 92)); if (n < 0.45) { disc(p, x, y, 1 + n * 7, '#1c1434'); disc(p, x, y, n * 7, c); return; }
  const hop = Math.floor(t * 3 + hash(i, 93) * 7) % 4 === 0 ? 1 : 0; bubble(p, x, y - hop, Math.round(w * Math.min(1, n)), 13, to, c, mix(c, '#8c7cc0', 0.35)); if (n < 0.9) return;
  if (wave) for (let q = 0; q < 13; q++) p.rect(x - 6 + q, y - hop - 1 + Math.round(Math.sin(q * 1.05) * 1.6), 1, 2, '#4c3c74'); else small(p, s, x - w / 2 + 4, y - hop - 4, '#4c3c74');
}

// ---- the ringing ---------------------------------------------------------------------------------------------------------
/** A tuning fork of steel that stands on (x, y), `h` high and `w` between its bars. `hum` (0 to 1) moves the bars, and leaves their trace as dots. */
export function fork(p: Hand, x: number, y: number, h: number, w: number, hum: number, t: number, dim: number) {
  const tone = (c: string) => mix(c, '#0c0c26', dim), o = tone('#1c2048'), mid = tone('#7c94cc'), hi = tone('#e8f8ff'), lo = tone('#4c5c9c'), foot = Math.round(h * 0.36), top = y - h, arch = y - foot, side = Math.floor(t * 10) % 2 ? 1 : -1, thick = w > 13 ? 4 : 3;
  p.rect(x - 3, arch, 6, foot, o); p.rect(x - 2, arch, 4, foot - 1, mid); p.rect(x - 2, arch, 1, foot - 1, hi); p.rect(x + 1, arch, 1, foot - 1, lo); disc(p, x, y - 1, 4, o); disc(p, x, y - 2, 3, mid);
  const R = w / 2 + thick / 2; for (let j = 0; j <= R + 1; j++) { const a = Math.sqrt(Math.max(0, (R + 1) ** 2 - j * j)), b = Math.sqrt(Math.max(0, (R - thick) ** 2 - j * j)); for (const s of [-1, 1]) { const x0 = s < 0 ? x - a : x + b, n = a - b; p.rect(x0, arch - R + j + thick - 1, n, 1, j > R - 1 ? o : s < 0 ? mid : lo); } }
  const low = arch - R + thick; for (let j = top; j < low; j++) { const u = (low - j) / (low - top), out = hum * 3.4 * u * u; for (const s of [-1, 1]) {
    const cx = x + s * w / 2 + side * s * out; if (out > 0.6) for (let q = -4; q <= 4; q++) if (dither(Math.round(x + s * w / 2) + q, j, 0.5 * hum * u)) p.rect(x + s * w / 2 + q, j, 1, 1, lo);
    p.rect(cx - thick / 2 - 1, j, thick + 2, 1, o); if (j > top) { p.rect(cx - thick / 2, j, thick, 1, mid); p.rect(cx - thick / 2, j, 1, 1, hi); p.rect(cx + thick / 2 - 1, j, 1, 1, lo); }
  } }
}
