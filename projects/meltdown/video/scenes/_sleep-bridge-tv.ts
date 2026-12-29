// The televisions on the beach of the bridge of "Sleep" (_sleep-bridge-beach.ts), and what stands on them (the director: improve the televisions and their ornaments).
// Each of them is drawn once, in dots of 1/3 of the beach. On its top are the things that people put on an old television: a lucky cat, a photo of the two, dolls,
// a bear of wood. No two televisions have the same thing (the director).
import { hash, mix, type Inks, type P2, type Rows } from './_sleep-kit';
import { ALLEGRO, CUT, blow } from './_sleep-bridge-view';
import { Pen } from './_sleep-noise-things';
import { hypot } from '@pve/engine/util';

/** A television: its corner and its size in dots of the beach. `kind`: 0 has a panel with two wheels, 1 is small and has a handle, 2 has round corners
 *  and legs, 3 is a ball on a foot. `ch` is its programme. `tilt` is how many dots it goes down for each dot to the right. `chain`: the one wave goes through its middle. */
export interface Tv { x: number; y: number; w: number; h: number; kind: 0 | 1 | 2 | 3; c: string; ch: number; tilt?: number; chain?: boolean; /** How many of its rows are in the sand. */ sunk?: number; rock?: boolean; /** It stands on another one. */ up?: true; /** Another one stands on it, so it has no rods. */ under?: true; /** What the sea or somebody has left on it. */ on?: 'weed' | 'star'; /** What stands on its top, and where: 0 is its left end and 1 its right end. */ top?: readonly (readonly [what: Thing, at: number])[] }
export const KEY = '#010203';
/** The glass of a television, from its corner. The buttons are under it, on the cabinet (the director: they were on the glass). */
export function glassOf({ w, h, kind }: Tv): readonly [x: number, y: number, w: number, h: number] { if (kind === 0) { const m = w > 60 ? 4 : 3, side = Math.round(w * 0.21) + 1; return [m, m, w - m - side, h - m - (h > 48 ? 9 : 6)]; } return kind === 1 ? [3, 3, w - 6, h - 10] : [4, 4, w - 8, h - 14]; }
/** A shape with round corners of the radius `r`. With `round` it is a ball that is a little square. */
export function pill(q: Pen, x: number, y: number, w: number, h: number, r: number, c: string, round = false) {
  const d = 1 / q.s; for (let j = 0; j < h * q.s; j++) { const b = (j + 0.5) * d, e = Math.min(b, h - b), cut = round ? (w / 2) * (1 - (1 - Math.abs((2 * b) / h - 1) ** 2.7) ** (1 / 2.7)) : e < r ? r - Math.sqrt(r * r - (r - e) ** 2) : 0; q.rect(x + cut, y + j * d, w - cut * 2, d, c); }
}
/** How round the corners of a glass are. A television of the kind 3 has a glass that is a ball. */
export const roundOf = (kind: Tv['kind']) => (kind === 2 ? 4 : 2.6);
/** How deep a television is: we see its top, and the side that is nearer to the middle of the beach. */
export const deepOf = ({ h, kind }: Tv) => (kind === 3 ? 8 : h >= 50 ? 14 : kind === 1 ? 9 : 12);
/** How far its back goes to the side. An old television is deep, because of its tube (the director: they were too thin). */
export const asideOf = (v: Tv) => (v.x + v.w / 2 < 160 ? 1 : -1) * deepOf(v) * 0.42;
/** Where a thing stands on its top, and how deep its cloth is: near the front edge. */
const STANDS = 0.16, CLOTH = 4;
export function telly(q: Pen, v: Tv) {
  const { w, h, kind, c } = v, o = '#1a1030', hi = mix(c, '#fff4d0', 0.5), lit = mix(c, '#fff4d0', 0.2), lo = mix(c, '#1a1030', 0.32), low = mix(c, '#1a1030', 0.52), fine = q.s > 2, [gx, gy, gw, gh] = glassOf(v), deep = deepOf(v), dx = asideOf(v), wood = c === '#a4643c';
  const body = kind === 2 ? h - 3 : kind === 3 ? h - 3 : h, r = kind === 2 ? 4 : 2, G = roundOf(kind), knob = (x: number, y: number, R: number, a: number) => { if (R * q.s < 2.4) { q.rect(x - 1.5, y - 1.5, 3, 3, '#6c648c'); q.rect(x - 1.5, y - 1.5, 2, 2, '#c8c0dc'); return; } if (R > 2 && fine) for (let i = 0; i < 12; i++) { const a = i * 0.5236; q.rect(x + Math.sin(a) * (R + 1.5) - 0.17, y - Math.cos(a) * (R + 1.5) - 0.17, 0.34, 0.34, '#7c5450'); } q.disc(x, y, R + 0.8, o); q.disc(x, y, R, '#8c84a8'); q.disc(x - R * 0.15, y - R * 0.15, R * 0.72, '#c8c0dc'); q.line(x, y, x + Math.sin(a) * R * 0.8, y - Math.cos(a) * R * 0.8, '#3c3058', fine ? 0.7 : 1); };
  // the feet
  if (kind === 2) for (const s of [0, 1]) { const x = s ? w - 7 : 7; q.line(x, body - 1, x + (s ? 2 : -2), h - 0.5, o, 3); q.line(x, body - 1, x + (s ? 2 : -2), h - 1, '#c89058', 1); }
  if (kind === 3) { pill(q, w * 0.24, h - 5, w * 0.52, 5, 2, o); pill(q, w * 0.24 + 1, h - 4, w * 0.52 - 2, 3, 1.4, lo); q.rect(w * 0.24 + 2, h - 4, w * 0.52 - 4, 1, lit); }
  // the box: its line, its side and its top, and then its front
  if (kind === 3) { const n = deep * q.s; for (const line of [1, 0]) for (let i = n; i > 0; i--) { const u = i / n, a = 3.4 * u * u; pill(q, dx * u + a - line, a * 0.5 - deep * u - line, w - a * 2 + line * 2, body - a + line * 2, 0, line ? o : u > 0.42 && u < 0.5 ? o : u > 0.5 ? lo : lit, true); } for (let i = 0; i < 4; i++) q.rect(w * 0.36 + dx * 0.7 + i * 2.4, -deep * 0.62, 1.34, 0.67, o); { const x = w / 2 + dx * 0.25, y = -deep * 0.25; for (const s of [-1, 1]) { q.line(x + s, y, x + s * 6, y - 8, '#a8b0dc', fine ? 0.7 : 1); q.disc(x + s * 6, y - 8, 1.2, '#fff0c8'); } q.rect(x - 2, y - 0.6, 4, 2, o); } pill(q, 0, 0, w, body, 0, o, true); pill(q, 1, 1, w - 2, body - 2, 0, low, true); pill(q, 1, 1, w - 2, body - 4, 0, c, true); q.rect(w * 0.26, 2, w * 0.3, 1, hi); q.rect(w * 0.6, 2, 2, 1, hi); }
  else {
    // (behind the front the housing is narrower, but a box of wood is straight. Its lower edge goes back at a flat angle, into the sand: with the angle of the top it seemed to float)
    const low1 = deep * 0.7, n = deep * q.s, inset = (u: number) => (wood || u < 0.36 ? 0 : 1 + 3 * (u - 0.36)); for (let i = n; i >= 0; i--) { const u = i / n, a = inset(u); pill(q, dx * u + a - 1, a * 0.5 - i / q.s - 1, w - a * 2 + 2, body - a * 0.5 + 2 + low1 * u, r + 1, o); }
    for (let i = n; i > 0; i--) {
      const u = i / n, a = inset(u), x = dx * u + a, y = a * 0.5 - i / q.s, wide = w - a * 2, seam = Math.abs(u - 0.36) < 0.6 / n; pill(q, x, y, wide, body - a * 0.5 + low1 * u, r, seam ? o : u > 0.36 ? low : mix(low, c, 0.35)); q.rect(x + r * 0.6, y, wide - r * 1.2, 1 / q.s, seam ? o : u > 0.94 ? lo : u > 0.36 ? mix(c, '#1a1030', 0.1) : u > 0.1 ? lit : hi);
      // slits over the tube
      if (u > 0.5 && u < 0.86 && i % 4 < 2) for (let e = 0; e < 5; e++) q.rect(x + wide * (0.16 + e * 0.145), y, wide * 0.1, 1 / q.s, low);
    }
    pill(q, 0, 0, w, body, r, lo); pill(q, 0, 0, w, body - 1.5, r, c); q.rect(r, 0, w - r * 2, 1, hi); q.rect(0, r + 1, 1, body - r * 2 - 3, lit); q.rect(w - 1, r, 1, body - r * 2, lo);
    if (kind === 1 && !v.top) { const y = -deep * 0.3 - 1, a = w * 0.28 + dx * 0.3, b = w * 0.72 + dx * 0.3; q.rect(a - 1, y - 2, b - a + 2, 3, o); q.rect(a, y - 1, b - a, 1, '#c8c0dc'); q.rect(a + 1, y - 1, b - a - 5, fine ? 0.5 : 1, '#f0ecfc'); q.rect(a - 1, y, 2, deep * 0.6 + 1, o); q.rect(b - 1, y, 2, deep * 0.6 + 1, o); }
  }
  if (kind !== 3) {
    // slits for the warm air in the side, and a line round the front
    const wide = Math.abs(dx) * 0.42 - (wood ? 0 : 0.6), edge = dx > 0 ? w + dx * 0.46 - (wood ? 0 : 0.8) : dx * 0.88 + (wood ? 0 : 1.4); for (let y = body * 0.34; y < body * 0.74; y += 2) q.rect(edge, Math.round(y - deep * 0.6), wide, 0.67, o);
    q.rect(r + 1, 1.7, w - r * 2 - 2, 0.34, lo); q.rect(r + 1, body - 2.6, w - r * 2 - 2, 0.34, lo); q.rect(r + 1, body - 2.2, w - r * 2 - 2, 0.34, lit);
    if (wood) for (const s of [0, 1]) for (const e of [0, 1]) { const x = s ? w - 3.4 : 0.4, y = e ? body - 4 : 0.4; q.rect(x, y, 3, 3, '#b07c3c'); q.rect(x, y, 3, 0.67, '#ffe09c'); q.rect(x + 1, y + 1.2, 0.67, 0.67, o); }
  }
  if (wood) for (let i = 0; i < (fine ? 44 : 16); i++) { const under = i % 2, y = under ? gy + gh + 2 + hash(i, 62) * (body - gy - gh - 4) : 1.6 + hash(i, 62) * 0.8; if (gy + gh + 3 < body || !under) q.rect(3 + hash(i, 61) * (w - 14), y, 3 + hash(i, 63) * 8, fine ? 0.34 : 1, i % 3 ? mix(c, '#1a1030', 0.18) : lit); }
  // the frame of the glass with a light lower lip, and the glass
  const ball = kind === 3; pill(q, gx - 1, gy - 1, gw + 2, gh + 2, G + 1, o, ball); if (ball) q.rect(gx + gw * 0.3, gy + gh + 1, gw * 0.4, 1, hi); else q.rect(gx + 1, gy + gh + 1, gw - 2, fine ? 0.6 : 1, hi); if (!ball) { q.rect(gx + G, gy - 1, gw * 0.34, 0.34, '#6c6490'); q.rect(gx - 1, gy + G, 0.34, gh * 0.3, '#6c6490'); } pill(q, gx, gy, gw, gh, G, KEY, ball);
  if (kind === 0) {
    const x = gx + gw + 2, a = w - x - 2.5, m = x + a / 2, big = Math.max(1.6, a * 0.3), plate = mix(c, '#fff0c8', 0.62); pill(q, x - 0.6, gy - 1, a + 1.2, gh + 2, 1.4, o); pill(q, x, gy - 0.4, a, gh + 0.8, 1, plate); q.rect(x + 0.6, gy - 0.4, a - 1.2, fine ? 0.5 : 1, '#fff8e4');
    knob(m, gy + big + 1.4, big, 0.7); knob(m, gy + big * 3 + 3.4, big, -0.6); const y0 = gy + big * 4 + 6; for (let y = y0; y < gy + gh - 3.4; y += 2) { q.rect(x + 1.2, y, a - 2.4, fine ? 0.8 : 1, '#5c3c44'); if (fine) q.rect(x + 1.2, y + 0.8, a - 2.4, 0.4, '#fff8e4'); } q.rect(Math.round(m) - 1, gy + gh - 2, 2, 1, '#ff7c50');
    for (const e of [0, 1]) q.disc(x + 1.1 + e * (a - 2.2), gy + gh - 0.9, 0.34, '#9c7c68');
    if (body - gy - gh > 4) { q.rect(gx + gw * 0.42, gy + gh + 3, gw * 0.16, 1.4, '#e8b458'); q.rect(gx + gw * 0.42, gy + gh + 3, gw * 0.16, 0.5, '#fff0b0'); }
  } else if (kind === 3) { const y = body - 5; for (const [i, k] of [[-1, '#ff7c50'], [0, '#fff0c8'], [1, '#8ce0d8']] as const) { q.rect(w / 2 + i * 4 - 1.5, y - 0.4, 3, 3, o); q.rect(w / 2 + i * 4 - 0.5, y + 0.6, 1, 1, k); } }
  else { const y = body - (kind === 2 ? 4.6 : 5.2); for (let i = 0; i < w * 0.2; i++) for (const j of [0, 2]) q.rect(gx + 1 + i * 2, y + j, 1, 1, low); for (const [a, k] of [[w - 6, '#fff0c8'], [w - 11, '#e8b458']] as const) { q.disc(a, y + 1.2, 2, o); q.rect(a - 1, y + 0.2, 2, 2, k); } }
  left(q, v, dx);
}

// ---- what the sea and the children have left on it ----------------------------------------------------------------------------------------------------
const INK = '#1a1030';
/** Draws a thing with a dark line round it, so that it is clear before the night. */
function lined(q: Pen, draw: (q: Pen) => void) { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) draw(new Pen(q.p, q.x + i, q.y + j, q.s, () => INK)); draw(q); }
function left(q: Pen, v: Tv, dx: number) {
  const { w, h } = v, deep = deepOf(v), [gx, gy, gw, gh] = glassOf(v);
  // a cloth of lace under what stands on it
  for (const [what, at] of v.top ?? []) if (what === 'vase') { const x = at * w, a = 7; q.rect(x - a + dx * 0.1, -CLOTH, a * 2, CLOTH, '#ece4f8'); for (let e = 0; e < a * 2; e++) q.rect(x - a + e, 0, 1, e % 2 ? 1 : 2, '#fdf8ff'); }
  for (const [what, at] of v.top ?? []) if (what === 'neko') { const x = at * w; pill(q, x - 6 + dx * 0.1, -CLOTH, 12, CLOTH + 0.34, 1, '#8c2c50'); pill(q, x - 6 + dx * 0.1, -CLOTH, 12, CLOTH - 0.8, 1, '#e05878'); } // a cushion
  if (v.on === 'star') { // a starfish that holds on to the corner
    sprite(q, [['....a....', '....a....', '...aba...', 'aaaabaaaa', '.aabbbaa.', '..abbba..', '..aabaa..', '.aaa.aaa.', '.a.....a.'], { a: '#ff8c70', b: '#ffc4a4' }], 6, 6);
  }
  if (v.on === 'weed') for (let i = 0; i < 7; i++) { // it hangs from the top, in two bunches
    const x = Math.round(2 + i * 2 + (i > 3 ? w * 0.48 : 0)), long = 4 + Math.floor(hash(i, 64) * 8); q.rect(x + dx * 0.15, -deep * 0.34, 2, deep * 0.34, '#2c7468'); for (let j = 0; j < long; j++) q.rect(x + Math.round(Math.sin(j * 0.8 + i) * 0.8), j, j < long - 1 ? 2 : 1, 1, j === long - 1 ? '#8cd8b0' : (i + j) % 3 ? '#2c7468' : '#48a08c');
  }
  // stickers under the glass of the first one
  if (w < 70) return; const y = gy + gh + 2.4; if (h - y < 2.6) return; for (const [e, c] of [[0.08, '#ff8ca8'], [0.88, '#ffd860']] as const) ['.h.', 'hyh', '.h.'].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] !== '.') q.rect(Math.round(gx + gw * e) + i, y + j, 1, 1, row[i] === 'h' ? c : '#fff4c8'); });
}

// ---- what stands on it --------------------------------------------------------------------------------------------------------------------------------
export type Thing = 'neko' | 'photo' | 'vase' | 'kokeshi' | 'daruma' | 'gull' | 'crab' | 'tapes' | 'cactus' | 'bear' | 'robot' | 'globe' | 'radio' | 'matryoshka' | 'letter' | 'duck' | 'alarm' | 'teapot' | 'pinwheel';
/** How far each of them goes to the sides and up from its foot. */
export const REACHES = { side: 10, up: 19 } as const;
/** The drawings, in the dots of Rin (the director: with finer dots they did not go with the two). Each is on one television only (the director: no repeats). */
export const THINGS: Record<Thing, readonly [Rows, Inks]> = {
  neko: [['w....w..ww', 'wwwwww..ww', 'oowwww..ww', 'oowwwww.ww', 'wwwwwwwwww', 'wkwwwkw.w.', 'pwwkwwp.w.', 'wwwwwwwww.', '.rrryrrww.', '.wwyywwww.', 'wwwyywwww.', 'wwwwwwwgw.', 'wwwgwwwgg.'], { w: '#fffaf4', o: '#f0a850', p: '#ff9cac', k: '#3c2840', r: '#e04858', y: '#ffd05c', g: '#d4c8e0' }],
  photo: [['lllllllllll', 'bcccccccccb', 'bccycccvccb', 'bcyyycvvvcb', 'bcsyscsvscb', 'bckkkcwwwcb', 'bgkkkgwwwgb', 'bbbbbbbbbbb'], { b: '#a86c40', l: '#f0c088', c: '#8cc8ec', y: '#f4cc5c', v: '#8ca0f4', s: '#ffe4d0', k: '#3c3450', w: '#e4e8ff', g: '#7cc08c' }],
  vase: [['...y.....', '..yoy....', 'r..y..p..', 'rmr.gpmp.', '.r..g.p..', '.g..g.g..', '..g.gg...', '...ggg...', '..bbbbb..', '...bbb...', '..bLbbb..', '.bLbbbbb.', '.bwwwwwb.', '..bbbbb..'], { y: '#ffd05c', o: '#f08040', r: '#ff7c94', m: '#fff0b0', p: '#f4a0e0', g: '#58a884', b: '#6c94dc', L: '#c0dcff', w: '#fdf8ff' }],
  kokeshi: [['..rr.......', '.kkkk......', 'kkkkkk..uu.', 'kssssk.kkkk', 'skssks.kssk', 'ssrrss.ssss', '.ssss...ss.', '.rrrr..uuuu', '.tttt..tttt', '.trrt..tuut', '.trrt..tttt', '.rrrr..uuuu', '.tttt..tttt'], { r: '#d8485c', u: '#4c6cc0', k: '#2c2040', s: '#fce4c4', t: '#f0c890' }],
  daruma: [['..rrrrr..', '.rrrrrrr.', 'rrsssssrr', 'rsssssssr', 'rsksssksr', 'rspskspsr', 'rrsssssrr', 'ryrrrrryr', '.yyrrryy.'], { r: '#d83c4c', s: '#fce4cc', k: '#241434', p: '#ff9cac', y: '#ffd05c' }],
  gull: [['...www........', '..wwwww.......', 'yywkwww.......', '.ywwwwwggg....', '...wwwggggggg.', '..wwwwwgggggdd', '..wwwwwwwggd..', '...wwwwwww....', '.....y..y.....', '....yy.yy.....'], { w: '#fdfaff', g: '#a8b4dc', d: '#5c5c88', k: '#241434', y: '#ffb040' }],
  crab: [['rr..w...w..rr', 'r.r.k...k.r.r', 'rrr.r...r.rrr', '.r.rrrrrrr.r.', '..rrlrrrrrrr.', '..rrrrrrrrr..', '.r.rrkkkrr.r.', 'r..r.r.r.r..r'], { r: '#f0705c', w: '#ffffff', k: '#3c1c30', l: '#ffb09c' }],
  tapes: [['kkkkkkkkkkkk.', 'kwwwwwwwrkkk.', 'kkkkkkkkkkkk.', '.uuuuuuuuuuuu', '.upppppppruuu', '.uuuuuuuuuuuu', 'kkkkkkkkkkkk.', 'kcccccccrkkk.', 'kkkkkkkkkkkk.'], { k: '#3c3860', u: '#5c5890', w: '#fff0c8', p: '#ffb4bc', c: '#a8e4f0', r: '#e04858' }],
  cactus: [['...ppp...', '...pyp...', '...ggg...', 'g..glg...', 'g..glg..g', 'gg.glg..g', '.ggglg.gg', '...glggg.', '...glg...', '..bbbbb..', '..BBBBB..', '...BBB...'], { p: '#ff8cb8', y: '#ffe08c', g: '#4c9c74', l: '#8cd4a0', b: '#e8946c', B: '#c8704c' }],
  bear: [['..b.b.........', '.bbbbb.bbbbb..', '.bkbbbbbhbhbb.', 'llbbbbbbbhbhbb', 's.ssbbbbhbhbbb', 'ssssssbbbbbbbb', 's.ss.bb...dbb.', '.....bb...dbb.', '.....bb...dbb.'], { b: '#7c4c38', h: '#a87050', l: '#a87050', k: '#241434', s: '#f49c90', d: '#5c3428' }],
  robot: [['....r....', '....g....', '..lllll..', '.rbybybr.', '..bbbbb..', '..bkkkb..', '...ggg...', 'bblllllbb', 'b.bryGb.b', 'b.bbbbb.b', 'r.bbbbb.r', '..bb.bb..', '..bb.bb..', '.ddd.ddd.'], { r: '#ff7c6c', g: '#6c84ac', l: '#d8ecff', b: '#8cacd0', y: '#ffe88c', G: '#7ce4a0', k: '#3c4c70', d: '#4c6894' }],
  globe: [['...cccc...', '..cwddddc.', '.cwddwdddc', '.cdddwddwc', '.cdwwwwddc', '.cddryrdwc', '..cwwwwwc.', '..bbbbbbb.', '.bbbyyybbb'], { c: '#a4d4f4', d: '#3c5ca8', w: '#ffffff', r: '#e8785c', y: '#ffd878', b: '#8c4c58' }],
  radio: [['.............w', '............a.', '............a.', '...........a..', '...........a..', '.TTTTTTTTTTTT.', 'tccccctttttttt', 'tckckctcccccct', 'tcckcctccrccct', 'tckckctttttttt', 'tccccctyytyytt', 'tttttttttttttt'], { w: '#ffffff', a: '#c8d0ec', T: '#a4ecd8', t: '#58b0a4', c: '#fff0d4', k: '#7c5c64', r: '#e84c4c', y: '#e8b458' }],
  matryoshka: [['..mmm.......', '.mmmmm......', '.mhhhm......', '.mkskm......', '.msssm...nn.', '..mmm...nssn', '.yyyyy..nssn', 'mmmmmmm..nn.', 'mmyyymm.nnnn', 'mmywymm.npyn', 'mmyyymm.nnnn', 'mmmmmmm.nnnn', '.mmmmm...nn.'], { m: '#c848a0', h: '#6c4438', k: '#2c2040', s: '#fce4c8', y: '#ffd058', w: '#ffffff', n: '#48a878', p: '#ffb0c8' }],
  letter: [['.aaaaaaaaa....', 'aLLLLLLaaaa...', 'appprppaaaaacc', 'appprppaaaaacc', 'aaaaaaaaaaa...', '.aaaaaaaaa....'], { a: '#6cc0bc', L: '#dcfff8', p: '#fff4d8', r: '#e84c5c', c: '#c89060' }],
  duck: [['......yyyy..', '.....yyyyyy.', '.....yyykyoo', '.....yyyyyoo', 'y....yyyyy..', 'yy.yyyyyyyy.', 'yyyyyddyyyy.', '.yyyddyyyyy.', '.yyyyyyyyyy.', '..yyyyyyyy..'], { y: '#ffd848', k: '#2c2040', o: '#f88438', d: '#e8a830' }],
  alarm: [['....kkk....', '.yy..k..yy.', 'yyyy.k.yyyy', '.yybbbbbyy.', '..bwwwwwb..', '.bwwwkwwwb.', '.bwwwkwwwb.', '.bwwwkkkwb.', '.bwwwwwwwb.', '..bwwwwwb..', '...bbbbb...', '..k.....k..'], { k: '#4c4474', y: '#ffc850', b: '#5c8ce0', w: '#fffaf0' }],
  teapot: [['.....uu.......', '...uuuuuu.....', 'ww.wwwwwww..ww', 'w.wwwwwwwww.w.', 'w.wwwuuwwwwww.', 'w.wwuyyuwwww..', 'wwwwwuuwwwww..', '..wwwwwwwww...', '..uuuuuuuuu...', '...wwwwwww....'], { w: '#f0f4ff', u: '#5c84d0', y: '#ffe08c' }],
  pinwheel: [['...w...', '...w...', '...w...', '...w...', '...w...', '...w...', '...w...', 'bbbbbbb', '.BBBBB.', '.BBBBB.', '..BBB..'], { w: '#e8dcc4', b: '#b8d4ff', B: '#7ca8e8' }],
};
/** A small drawing with a dark line round it. Its foot is at (x, y), in the middle. */
function sprite(q: Pen, [rows, inks]: readonly [Rows, Inks], x: number, y: number) {
  const X = Math.round(x) - (rows[0]!.length >> 1), Y = Math.round(y) - rows.length, each = (draw: (i: number, j: number, c: string) => void) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') draw(X + i, Y + j, inks[row[i]!]!); });
  each((i, j) => { q.rect(i - 1, j, 3, 1, INK); q.rect(i, j - 1, 1, 3, INK); }); each((i, j, c) => q.rect(i, j, 1, 1, c));
}
/** Puts one of them on the page of `q`, whose (0, 0) is the corner of the television. They stand still (the director: static is better than a hop on the drums). */
export function ornament(q: Pen, v: Tv, n: number) { const [what, at] = v.top![n]!, deep = deepOf(v); sprite(q, THINGS[what], at * v.w + asideOf(v) * STANDS, -deep * STANDS); }

// ---- the wheel of the pinwheel ------------------------------------------------------------------------------------------------------------------------
/** Its middle over the foot of the pinwheel, and how long a blade is, with its line. */
const UP = 12; export const BLADE = 6.6;
/** The middle of the wheel from the corner of the television. */
export function wheelOf(v: Tv): P2 | null { const w = v.top?.find(([what]) => what === 'pinwheel'); return w ? [w[1] * v.w + asideOf(v) * STANDS, -deepOf(v) * STANDS - UP] : null; }
const TURNS: number[] = [], STEP = 1 / 60;
/** How far the wind has turned it at `t`, in radians (the director: it turns with the wind). It is the sum of `blow`: still before "allegro", slow in a lull, and at most one turn in a second. */
export function turnedBy(t: number): number {
  if (!TURNS.length) for (let at = ALLEGRO, sum = 0; at < CUT + 0.1; at += STEP) { TURNS.push(sum); sum -= blow(at) * Math.PI * 2 * STEP; }
  const n = Math.max(0, Math.min(TURNS.length - 1.001, (t - ALLEGRO) / STEP)), i = Math.floor(n); return TURNS[i]! + (TURNS[i + 1]! - TURNS[i]!) * (n - i);
}
/** Sixteen drawings for one turn, so that each one has clean dots. */
const STEPS = (by: number) => Math.round(by / (Math.PI / 8)) * (Math.PI / 8);
/** The wheel, with its middle at (0, 0) of the pen. */
export function wheel(q: Pen, by: number) {
  const turn = STEPS(by);
  lined(q, (f) => { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.3 + turn, p = (r: number, b: number): P2 => [Math.sin(a + b) * r, -Math.cos(a + b) * r]; f.poly([[0, 0], p(5.8, 0), p(4.6, 0.8)], ['#ff7c94', '#ffd45c', '#7cdcc0', '#a898f4'][i]!); f.poly([[0, 0], p(4.6, 0.8), p(2.4, 1.2)], ['#d85478', '#e0a838', '#4cb098', '#7c68d0'][i]!); } f.disc(0, 0, 0.9, '#ffffff'); });
}
/** True where a blade is at (x, y) from the middle of the wheel: the wind goes behind it. */
export function onBlade(x: number, y: number, by: number): boolean { const turn = STEPS(by), r = hypot(x, y); if (r > BLADE) return false; const a = ((((Math.atan2(x, -y) - 0.3 - turn) % 1.5708) + 1.5708) % 1.5708); return r < 1.6 || (a < 1.3 && r < 0.8 + (a < 0.8 ? 5.8 - 1.5 * a : 4.6 - 5.5 * (a - 0.8))); }
