// "Sleep", 0:32.0 to 0:36.9: the city of her memory, four bars in one view. It gets cold and empty.
import { abgr, blend, bright } from '@pve/engine/dotpage';
import { canopy, person, poseOf, resident, stroll, type Look } from './_people';
import type { Place } from '@pve/engine/dotcast';
import { stand, type Actor } from './_cast';
import { TAU, bird, sag } from './_hand-life';
import { chords, struck } from './_midi';
import { fillNear, lightsOn } from './_sleep-fill';
import { PIXEL_INKS, type PixelPose } from './_pixel-rin';
import type { Shot } from './_show';
import { BEAT, H, LAMPS, NIGHT, W, bar, clamp01, depthSpace, dither, glow, hash, haze, held, lit, mix, ramp, rin, slam, soft, type Hand, type Inks, type P2, type Kit, type Rows } from './_sleep-kit';
import { english } from './_sleep-type';
import { blown } from './_sleep-other';
import { hypot } from '@pve/engine/util';

export const disc = (p: Hand, x: number, y: number, r: number, c: string) => { for (let j = -Math.floor(r); j <= r; j++) { const half = Math.floor(Math.sqrt(r * r + r * 0.6 - j * j)); p.rect(x - half, y + j, half * 2 + 1, 1, c); } };

/** An aerial for television: a mast, and a boom at its top with short rods across it. (x, y) is the boom at the mast, and `h` goes down (or up
 *  for a roof that hangs). It is a comb and never one bar over a mast: that is a cross on a grave (the director saw it). */
export function aerial(put: (x: number, y: number, w: number, h: number) => void, x: number, y: number, h: number) { const f = Math.sign(h); put(x, Math.min(y, y + h), 1, Math.abs(h)); put(x - 4, y, 10, 1); for (const [a, long] of [[-4, 5], [-2, 5], [3, 3], [5, 3]] as const) put(x + a, y - (long >> 1), 1, long); put(x + 1, y + f * 2, 1, 1); }

// ---- 8: the city of her memory ---------------------------------------------------------------------------------------
export const CURB = 140;
/** The middle of each kana. A lane is between the two words. */
const signX = (i: number) => 19 + i * 34 + (i > 4 ? 8 : 0);
const SIGN_Y = [99, 95, 100, 96, 99, 96, 99, 95, 98], ROOF = [74, 67, 77, 70, 75, 71, 76, 66, 73];
const FRONT = ['#43264c', '#2a2c5c', '#50283c', '#26405a', '#3c2858', '#54303a', '#2c2a56', '#482448', '#284452'] as const;
const NEON = ['#ffb84c', '#ff8c9c', '#ffe48c', '#7cd8c8', '#ff9c54', '#c8a4ff', '#ffd070', '#8cc4ff', '#ffa4c0'] as const;

// ---- the cold ----------------------------------------------------------------------------------------------------------
/** The cold starts on "eeteru" and comes down from the sky to the street, softly, in about two seconds. */
const COLD = 34.18;
const coldAt = (t: number, y: number) => soft(ramp(t, COLD - 0.1 + (y / H) * 0.5, COLD + 1.5 + (y / H) * 0.6));
/** A small wind that does not stop. */
const breeze = (t: number, x: number) => 0.4 + 0.22 * Math.sin(held(t, 12) * 1.8 - x * 0.02);
/** Then each chord of the piano shuts a shop, in this order. */
const SHUTS: readonly number[] = chords('piano', bar(25) - 0.02, 37.4).filter((c) => c.notes.length > 2).map((c) => c.at), ORDER = [3, 7, 0, 5, 8, 2, 6, 1, 4];
const shutAt = (i: number) => SHUTS[Math.min(SHUTS.length - 1, Math.floor((ORDER.indexOf(i) * SHUTS.length) / 9))]!;
/** The share of the small windows that are still on: fewer after each chord. */
const awake = (t: number) => 1 - 0.85 * (SHUTS.filter((s) => t >= s).length / SHUTS.length);

function wheel(p: Hand, x: number, y: number, r: number, t: number, dead: boolean) {
  const slow = Math.max(0, t - COLD), a0 = held(Math.min(t, COLD) + 1.2 * (1 - Math.exp(-slow / 1.2)), 12) * 0.12, c = '#8c5488', rim = '#d08cb0', on = Math.floor(t / BEAT);
  p.line(x, y, x - 15, y + r + 12, c, 2); p.line(x, y, x + 15, y + r + 12, c, 2);
  for (let i = 0; i < 12; i++) { const a = a0 + (i / 12) * TAU; p.line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 2 ? '#5c3868' : '#74447c'); }
  for (let i = 0; i < r * 6; i++) { const a = (i / (r * 6)) * TAU; p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, rim); p.dot(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), c); }
  // its bulbs go round one step a beat, and each cabin hangs straight
  for (let i = 0; i < 36; i++) { const a = a0 + (i / 36) * TAU; if (!dead && (i + on) % 3 === 0) p.rect(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), 1, 1, '#fff0b8'); }
  for (let i = 0; i < 12; i++) { const a = a0 + (i / 12) * TAU, gx = Math.round(x + Math.cos(a) * r), gy = Math.round(y + Math.sin(a) * r); p.rect(gx - 2, gy + 1, 5, 5, dead ? '#5c3868' : LAMPS[i % 8]!); p.rect(gx - 1, gy + 2, 3, 2, dead ? '#3c2450' : '#fff0b8'); p.rect(gx - 2, gy + 6, 5, 1, '#3c2450'); p.dot(gx, gy, '#fff0b8'); }
  disc(p, x, y, 3, '#ffe48c'); disc(p, x, y, 1, '#e0587c');
}
/** A house of the middle row, with its windows. */
function block(p: Hand, x: number, y: number, w: number, i: number, t: number) {
  const c = mix(['#4c2c5c', '#38305e', '#5a3052', '#34406a'][i % 4]!, '#7c4468', hash(i, 31) * 0.3);
  p.rect(x, y, w, CURB - y, c); p.rect(x, y, w, 1, '#a0688c'); p.rect(x, y, 1, CURB - y, '#7c4c78'); p.rect(x + w - 3, y + 1, 3, CURB - y - 1, mix(c, NIGHT.line, 0.35));
  for (let b = 0; b * 6 + 5 < 60; b++) for (let a = 0; a * 5 + 5 < w - 2; a++) { const n = hash(i, a, b), on = n < 0.6 * awake(t); p.rect(x + 3 + a * 5, y + 4 + b * 6, 3, 3, on ? LAMPS[Math.floor(hash(i, a, b, 2) * 8)]! : mix(c, NIGHT.line, 0.4)); if (on && n < 0.12) p.rect(x + 3 + a * 5, y + 6 + b * 6, 2, 1, '#7c3c50'); }
  if (i % 3 === 0) { p.rect(x + 3, y - 6, 8, 5, '#6c4470'); p.rect(x + 3, y - 7, 8, 1, '#a0688c'); p.rect(x + 4, y - 1, 1, 1, '#6c4470'); p.rect(x + 9, y - 1, 1, 1, '#6c4470'); }
  else if (i % 3 === 1) { const m = Math.round(x + w / 2); aerial((a, b, c2, d) => p.rect(a, b, c2, d, '#a0688c'), m, y - 9, 9); p.rect(m, y - 11, 1, 1, Math.floor(t * 2) % 2 ? '#ff7c6c' : '#7c3450'); }
  else for (let q = 0; q < 4; q++) p.rect(x + 2 + q * 5, y - 2 - (q & 1), 3, 2 + (q & 1), '#5c8060');
}
/** What each shop sells, under its awning, until its shutter comes down. The street is at `CURB`. */
function shop(p: Hand, i: number, x: number, t: number) {
  const y = CURB, two = Math.floor(t * 2.5 + hash(i, 6)) % 2, a = NEON[(i + 3) % 9]!, light = ['#f8c868', '#f0a060', '#ffe4a0', '#a8d8b8', '#f8b878', '#ffd890', '#b8b8f0', '#f8a8a8', '#ffe098'][i]!, dark = mix(light, '#2c1838', 0.7);
  p.rect(x + 1, y - 17, 32, 17, '#241634'); p.rect(x + 2, y - 15, 30, 13, light); p.rect(x + 2, y - 15, 30, 2, mix(light, '#ffffff', 0.5)); p.rect(x + 1, y - 2, 32, 2, '#38223c');
  const it = (c: string, dx: number, dy: number, w: number, h: number) => p.rect(x + dx, y + dy, w, h, c);
  if (i === 0) { it(dark, 4, -7, 20, 5); for (let q = 0; q < 3; q++) { it('#d85c50', 6 + q * 6, -9, 4, 2); it('#fff4e0', 7 + q * 6 + two, -12 - two, 1, 2); } it('#f4f0e8', 23, -9, 6, 7); it('#f0b890', 24, -12, 4, 3); it('#f4f0e8', 24, -14, 4, 2); it('#5c3448', 24, -11, 1, 1); it('#5c3448', 27, -11, 1, 1); } // noodles, and the cook
  else if (i === 1) { for (let q = 0; q < 10; q++) it(['#e85c5c', '#f0a03c', '#8cb84c'][Math.floor(q / 2) % 3]!, 4 + (q % 5) * 5, -5 - Math.floor(q / 5) * 4, 3, 3); it(dark, 3, -2, 27, 1); it('#5c3448', 29, -12, 2, 9); } // fruit
  else if (i === 2) { for (let q = 0; q < 3; q++) { it('#38305e', 4 + q * 9, -13, 7, 11); it((q + two) % 2 ? '#8cf0d0' : '#ff8cb0', 5 + q * 9, -11, 5, 4); it('#ffe48c', 5 + q * 9 + two * 2, -5, 1, 1); } } // the arcade
  else if (i === 3) { for (let q = 0; q < 6; q++) { it('#3c7050', 4 + q * 4, -8, 1, 5); it(['#ff8c9c', '#f8f4f0', '#ffd04c'][q % 3]!, 3 + q * 4, -10 - (q & 1) * 2, 3, 3); it('#a85c48', 3 + q * 4, -4, 3, 3); } it(dark, 28, -13, 1, 11); } // flowers
  else if (i === 4) { for (let q = 0; q < 5; q++) { it('#3c4c94', 4 + q * 5, -15, 4, 7 + ((q + two) & 1)); it('#e8ecff', 5 + q * 5, -12, 2, 2); } it('#5c3448', 14, -6, 4, 4); it('#241634', 12, -4, 8, 2); } // the bath house: a curtain
  else if (i === 5) { for (let b = 0; b < 2; b++) for (let q = 0; q < 12; q++) it(['#a84c54', '#4c78b8', '#5c8c5c', '#e8d8b0'][Math.floor(hash(q, b, 7) * 4)]!, 4 + q * 2, -13 + b * 6, 1 + (q & 1), 5); it(dark, 3, -8, 26, 1); it(dark, 3, -2, 26, 1); } // books
  else if (i === 6) { it('#ff8cb0', 5, -8, 5, 6); it('#ff8cb0', 5, -10, 1, 2); it('#ff8cb0', 9, -10, 1, 2); it('#f8f4f0', 14, -7, 6, 5); it('#f8f4f0', 14, -9, 2, 2); it('#f8f4f0', 18, -9, 2, 2); it('#4c3c7c', 15, -5, 1, 1); it('#4c3c7c', 18, -5, 1, 1); it('#e8583c', 23, -5, 7, 2); it('#ffe48c', 24 + two, -7, 4, 2); } // toys
  else if (i === 7) { for (let q = 0; q < 4; q++) { it('#e0a058', 4 + q * 6, -6, 5, 3); it('#ffe0a0', 5 + q * 6, -7, 3, 1); it('#e0a058', 5 + q * 6, -11, 4, 2); } it(dark, 3, -3, 26, 1); it(dark, 3, -9, 26, 1); } // bread
  else { it('#241634', 10, -13, 13, 11); it('#ff8c9c', 11, -12, 5, 7); it('#8cc4ff', 17, -12, 5, 7); it('#e8d8b0', 4, -12, 4, 6); it('#e8d8b0', 26, -12, 4, 6); it('#5c3448', 15, -5, 4, 4); } // the cinema
  // the shutter falls in one drop
  { const down = Math.round(16 * slam(t, shutAt(i) + 0.05, 0.13)); if (down) { p.rect(x + 1, y - 17, 32, down, '#4c4468'); for (let q = 1; q < down; q += 3) p.rect(x + 1, y - 17 + q, 32, 1, '#38305a'); p.rect(x + 1, y - 18 + down, 32, 1, '#8c84a8'); } }
  const open = t < shutAt(i);
  // the awning, with its scallops, and a lantern or a menu at the door
  for (let q = 0; q < 9; q++) { const c = q % 2 ? '#f4e4d0' : a, w = q === 8 ? 2 : 4; p.rect(x + q * 4, y - 21, w, 4, c); p.rect(x + q * 4 + (q === 8 ? 0 : 1), y - 17, w === 2 ? 1 : 2, 1, c); } p.rect(x, y - 22, 34, 1, mix(a, '#ffffff', 0.4));
  if (i % 2 === 0) { const s = two; p.rect(x + 31 + s, y - 16, 1, 2, '#241634'); p.rect(x + 29 + s, y - 14, 5, 6, open ? '#f0503c' : '#5c2c44'); if (open) p.rect(x + 30 + s, y - 13, 2, 4, '#ffd070'); p.rect(x + 30 + s, y - 8, 3, 1, '#241634'); } else { p.rect(x + 1, y - 7, 5, 6, '#5c3c30'); p.rect(x + 2, y - 6, 3, 1, '#f4e4d0'); p.rect(x + 2, y - 4, 2, 1, '#f4e4d0'); }
}
/** A front house and its board. The board is empty until its kana is sung, and in the cold it is empty again. */
function front(k: Kit, p: Hand, i: number, t: number, ch: string, at: number, cold: boolean) {
  const c = FRONT[i]!, y = ROOF[i]!, sy = SIGN_Y[i]!, X = signX(i) - 17, ink = NEON[i]!, on = !cold && t >= at - 0.017, up = cold ? 0 : ramp(t, at - 0.03, at + 0.12), hot = up * clamp01(1 - (t - at - 0.12) / 1.4);
  const board = mix(mix(c, NIGHT.black, 0.55), ink, 0.13 * up + hot * 0.12);
  p.rect(X, y, 34, CURB - y, c); p.rect(X, y, 34, 2, mix(c, '#ffc8a0', 0.35)); p.rect(X, y + 2, 1, CURB - y, mix(c, '#ffc8a0', 0.2)); p.rect(X + 32, y + 2, 2, CURB - y, mix(c, NIGHT.black, 0.5));
  // the board: a field of small bulbs, and some have a row of large ones along two sides
  p.rect(X + 1, sy - 18, 32, 36, board); for (let b = 0; b < 18; b++) for (let a = 0; a < 16; a++) p.dot(X + 2 + a * 2, sy - 17 + b * 2, mix(board, NIGHT.black, 0.3));
  if (i % 2 === 0) { for (let q = 0; q < 8; q++) if (on) for (const e of [-18, 17]) p.rect(X + 2 + q * 4, sy + e, 1, 1, (q + Math.floor(t / BEAT)) % 2 ? ink : mix(ink, c, 0.6)); }
  // the roof: a tank, a cat, plants, washing, an aerial
  const two = Math.floor(t * 2 + hash(i, 9)) % 2, r = i % 5, d = mix(c, NIGHT.black, 0.35);
  if (r === 0) { p.rect(X + 5, y - 9, 11, 7, '#7c5070'); p.rect(X + 5, y - 10, 11, 1, '#c088a0'); p.rect(X + 6, y - 2, 1, 2, d); p.rect(X + 14, y - 2, 1, 2, d); for (let q = 0; q < 3; q++) p.rect(X + 22, y - 6 + q * 2, 7, 1, '#7c5070'); }
  else if (r === 1) { p.rect(X + 18, y - 4, 7, 4, '#1c1430'); p.rect(X + 24, y - 7, 4, 4, '#1c1430'); p.dot(X + 24, y - 8, '#1c1430'); p.dot(X + 27, y - 8, '#1c1430'); p.path([[X + 18, y - 3], [X + 15, y - 5 - two * 2]], '#1c1430'); p.rect(X + 4, y - 5, 6, 5, '#7c5070'); }
  else if (r === 2) for (let q = 0; q < 4; q++) { p.rect(X + 3 + q * 7, y - 3, 4, 3, '#b06448'); p.rect(X + 3 + q * 7 + ((two + q) & 1), y - 6 - (q & 1), 3, 3, '#5c9060'); }
  else if (r === 3) { p.rect(X + 3, y - 11, 1, 11, d); p.rect(X + 30, y - 11, 1, 11, d); p.rect(X + 3, y - 11, 28, 1, d); for (let q = 0; q < 4; q++) p.rect(X + 6 + q * 6 + ((two + q) & 1), y - 10, 4, 5 + (q % 2) * 2, ['#f4e4d0', '#ff8c9c', '#8cc4ff', '#ffe48c'][q]!); }
  else { p.rect(X + 24, y - 13, 1, 13, '#c088a0'); for (let q = 0; q < 3; q++) p.rect(X + 21 + q, y - 12 + q * 3, 7 - q * 2, 1, '#c088a0'); p.rect(X + 4, y - 4, 9, 4, '#7c5070'); p.rect(X + 6 + two, y - 3, 1, 2, '#c088a0'); }
  shop(p, i, X, t);
  if (on) haze(p, X - 5, sy - 26, 44, 9, ink, (_x, q) => (0.1 * up + hot * 0.25) * ((q - sy + 26) / 9));
  if (up > 0) k.put(p, ch, X + 17, sy, mix(board, mix(ink, '#ffffff', 0.1 + hot * 0.35), up), 2);
}
// ---- the people on the street ---------------------------------------------------------------------------------------------
/** Somebody in the light of this night. */
const out = (seed: number, over: Parameters<typeof resident>[1] = {}, k = 0.16): Look => { const l = resident(seed, over), c = l.colors, d = (a: string) => mix(a, '#5c2c5c', k); return { ...l, colors: { hair: d(c.hair), skin: d(c.skin), coat: d(c.coat), trim: d(c.trim), legs: d(c.legs), extra: d(c.extra), line: '#1a1028' } }; };
/** The light of the shops and the lanterns falls on everybody, and the street is wet. */
const STREET: Place = { lamps: [{ at: [160, 60], color: '#ffd08c', k: 0.62 }, { at: [40, 96], color: '#ff8cb0', r: 150, k: 0.5 }, { at: [284, 96], color: '#7cd8e8', r: 150, k: 0.5 }], wet: { color: '#171130', k: 0.6, long: 0.42 } };
/** The feet go with the song: six dots on each beat, in four drawings, and a shoe stays where it is on the ground. */
const PACE = 6;
interface Goer { look: Look; x: number; y: number; dir: -1 | 1; umbrella?: string; bag?: string; with?: 'child' | 'dog' | 'friend' }
const CHILD = out(52, { age: 'child', wear: 'hoodie', hair: 'bob', extra: [], colors: { coat: '#f0b04c' } }), FRIEND = out(35, { age: 'grown', wear: 'dress', hair: 'long', extra: [], colors: { coat: '#e8a0b0', hair: '#a84c34' } });
/** Who goes by, from the back of the street to the front. `x` is where they are at 0:33. */
const GOERS: readonly Goer[] = [
  { look: out(29, { age: 'grown', wear: 'dress', hair: 'bun', extra: [], colors: { coat: '#4c9c94', hair: '#7c4428' } }), x: 228, y: 150, dir: -1, umbrella: '#f0a03c' },
  { look: out(17, { age: 'grown', wear: 'hoodie', hair: 'curly', extra: ['phones'], colors: { coat: '#c84c5c' } }), x: 324, y: 151, dir: -1, with: 'dog' },
  { look: out(33, { age: 'grown', wear: 'sweater', hair: 'short', extra: [], colors: { coat: '#5c5494', hair: '#5c3428' } }), x: 172, y: 154, dir: -1, umbrella: '#e0587c', with: 'friend' },
  { look: out(41, { age: 'grown', wear: 'apron', hair: 'tail', extra: [], colors: { coat: '#d86c5c', hair: '#38242c' } }), x: 66, y: 155, dir: 1, bag: '#8c5444', with: 'child' },
  { look: out(90, { age: 'grown', wear: 'stripes', hair: 'short', extra: ['cap'], colors: { coat: '#3c6c74' } }), x: 286, y: 156, dir: 1, umbrella: '#5ca4c8' },
];
/** What stands on the wet street is in it again: upside down, shorter, and broken by the waves. */
function wetFeet(p: Hand, x: number, y: number, w: number, t: number) {
  const wet = abgr('#171130'), wave = held(t, 6) * 2.2; for (let j = 1; j < 11 && y + j < H; j++) { const from = y - Math.floor(j * 2.1), off = Math.round(Math.sin((y + j) * 1.3 + wave) * (0.6 + j * 0.1)); if ((y + j) % 4 === 0) continue; for (let i = Math.max(0, x - w); i <= Math.min(W - 1, x + w); i++) { const a = i + off; if (a < 0 || a >= W) continue; p.dots[(y + j) * W + i] = blend(p.dots[from * W + a]!, wet, 11 + j); } }
}
const DOG: readonly Rows[] = [['.........oo.', 'o.......oddo', 'do.ooooodkdo', '.oddddddddn.', '..oddddddoo.', '..odooodo...', '..oo...oo...'], ['.........oo.', '.o......oddo', '.dooooooddkdo', '.oddddddddn.', '..oddddddoo.', '...odood....', '...oo.oo....']];
const space = depthSpace();
function goer(p: Hand, g: Goer, i: number, t: number) {
  const from = hash(i, 41) * 12, { x: gone, cel } = stroll('walk', (t / BEAT) * PACE + from), x = g.x + g.dir * (gone - Math.floor((33 / BEAT) * PACE + from)); if (x < -44 || x > W + 44) return; space.add({ name: `goer ${i}`, z: g.y, direct: true, draw: () => stand(p, x, g.y, walker(g, cel), STREET) });
}
/** One who goes by, with the one or the thing that goes along. `cel` is the drawing of the walk. */
const walker = (g: Goer, cel: number): Actor => (p, x, y) => {
  const { dir: f, look } = g, way = f < 0 ? 'left' : 'right', k = ((cel % 8) + 8) % 8, mine = poseOf('walk', 0, 0, { cel }), lift = 1 - (mine.dip ?? 0);
  if (g.with === 'friend') person(p, x - f * 11, y, FRIEND, { ...poseOf('walk', 0, 0, { cel: cel + 4 }), way, eyes: 'happy', mouth: 'smile' });
  if (g.with === 'child') { // hand in hand. The child jumps over each second step
    const up = [1, 0, 0, 1, 2, 3, 3, 2][k]!; person(p, x + f * 12, y, CHILD, { ...poseOf('skip', 0, 0, { cel: Math.floor((k * 6) / 8) }), air: up, way, on: [[x + f * 6, y - 11], null], eyes: 'happy', mouth: 'o' }); const bx = x + f * 17, by = y - 38 - up; p.path([[x + f * 15, y - 9 - up], [bx - f, y - 20], [bx, by + 5]], '#c8b0c8'); p.blob(bx, by, 5, 6, '#1a1028', 1, 0.004, false); p.blob(bx, by, 4, 5, '#ff7c8c', 1, 0.004, false); p.rect(bx - 2, by - 3, 2, 2, '#ffd0c8');
  }
  const hold: P2 = [x + f * 5, y - 15 - lift]; person(p, x, y, look, { ...mine, way, on: g.umbrella ? [hold, null] : g.with === 'child' ? [null, [x + f * 6, y - 11]] : [null, null], ...(g.with === 'friend' && { eyes: 'happy' as const }) });
  if (g.bag) { p.box(x - f * 3 - 3, y - 11 - lift, 7, 6, '#1a1028', g.bag, mix(g.bag, '#fff0d8', 0.4)); }
  if (g.umbrella) { const two = g.with === 'friend', c = two ? x - f * 5 : hold[0]; if (two) p.line(hold[0], hold[1], c, y - 27 - lift, '#d8c0c8'); canopy(p, c, two ? y - 26 - lift : hold[1], two ? 1 : 12, two ? 15 : 11, g.umbrella, '#1a1028'); }
  if (g.with === 'dog') { const dx = x + f * 19, rows = DOG[(k >> 1) & 1]!; p.path([[x + f * 6, y - 9], [x + f * 11, y - 5], [dx + f * 1, y - 5]], '#e8b8a0'); rows.forEach((row, j) => [...row].forEach((c, q) => { const ink = ({ o: '#1a1028', d: '#e8b070', k: '#1a1028', n: '#4c2430' } as Record<string, string>)[c]; if (ink) p.dot(dx + (q - 5) * f, y - 6 + j, ink); })); }
};
const PLAYER = out(23, { age: 'grown', wear: 'sweater', hair: 'short', extra: [], colors: { coat: '#7c9c5c' } }), READER = out(48, { age: 'grown', wear: 'stripes', hair: 'long', extra: ['glasses'], colors: { coat: '#8c6c9c' } }), LOOKER = out(61, { age: 'child', wear: 'dress', hair: 'tail', extra: [], colors: { coat: '#6cb0d0' } });
const FLORIST = out(56, { age: 'grown', wear: 'apron', hair: 'bob', extra: ['band'], colors: { coat: '#e8a0b0', hair: '#5c3428', extra: '#4c9c94' } });
const SNARES = struck('snare', 31, 37);
/** Those who stand at the shops: one at the machines, the woman of the flowers, one with a book, and a child at the window of the toys that jumps on the snares. */
function standing(p: Hand, t: number) {
  const nod = Math.floor(t / BEAT) % 2, s = t - (SNARES.findLast((a) => t >= a) ?? -9), hop = s < 0.3 ? Math.round(Math.sin((s / 0.3) * Math.PI) * 4) : 0;
  const at = (name: string, x: number, y: number, up: number, actor: Actor) => space.add({ name, z: y, direct: true, draw: () => stand(p, x, y - up, actor, STREET) });
  at('player', 90, 147, 0, (q, x, y) => person(q, x, y, PLAYER, { way: 'back', hands: [[7, 14 + nod * 2], [7, 16 - nod * 2]], nod }));
  at('florist', 126, 147, 0, (q, x, y) => { person(q, x, y, FLORIST, { hands: [[5, 14 + nod], [3, 14 + nod]], eyes: 'happy', mouth: 'smile', nod }); for (const [a, b, c] of [[-4, 21, '#ff8c9c'], [0, 23, '#fff4e0'], [3, 20, '#ffd04c']] as const) { q.line(x - 1, y - 13 - nod, x + a, y - b - nod, '#3c7050'); q.rect(x - 1 + a, y - 1 - b - nod, 3, 3, c); } });
  at('reader', 190, 148, 0, (q, x, y) => { person(q, x, y, READER, { way: 'left', hands: [[6, 14], [7, 14]], nod: 1, eyes: 'down' }); q.box(x - 10, y - 17, 6, 6, '#1a1028', '#e8d8b0'); q.rect(x - 7, y - 16, 1, 4, '#b89c80'); });
  at('child', 232, 148, hop, (q, x, y) => person(q, x, y, LOOKER, { way: 'back', hands: hop ? [[8, 21], [8, 21]] : [[4, 14], [4, 14]] }));
}

// ---- the ride on the shoulders ------------------------------------------------------------------------------------------------
/** Rin as a small child: her own figure, in a red coat, and without the headphones. */
const KID: Inks = { ...PIXEL_INKS, g: '#e4605c', G: '#b03c50', x: '#e4605c', y: PIXEL_INKS.h!, w: '#fff0d8', k: '#fff0d8', K: '#e8c8b8', t: PIXEL_INKS.s!, q: PIXEL_INKS.H!, Q: PIXEL_INKS.H!, u: PIXEL_INKS.h!, r: '#7c3c50', o: '#1a1028' };
/** The head of her father. He is drawn as plainly as the others on the street (the director): their head, flat colours, and one shade. */
const DAD: Rows = ['...ooooo....', '..ohhhhho...', '.ohhhhhhho..', 'ohhhllhhhho.', 'ohhhlhhhhho.', 'ohhhhhhhhso.', 'ohhhhhsssso.', 'ohhhssssEso.', 'oHhhssssEsso', '.oHHssssSso.', '..ooSsssoo..', '....oooo....'];
const DAD_LOOK = out(30, { colors: { coat: '#4c7ca8', hair: '#5c3428', skin: '#f4d0b0', legs: '#54486c', trim: '#fff4e0' } }).colors, DAD_INKS: Inks = { o: DAD_LOOK.line, h: DAD_LOOK.hair, H: mix(DAD_LOOK.hair, DAD_LOOK.line, 0.32), l: mix(DAD_LOOK.hair, '#fff0d8', 0.3), s: DAD_LOOK.skin, S: mix(DAD_LOOK.skin, DAD_LOOK.line, 0.24), E: DAD_LOOK.line };
/** Small Rin on the shoulders of her father. She holds on to his hair and he holds her foot, and with the last word of the line she
 *  points at the lights. Both of them rock with the beat. */
function ride(p: Hand, t: number) {
  const X = 32, Y = 178, cx = X + 6, beat = t / BEAT, dip = beat % 1 < 0.4 ? 1 : 0, rock = Math.floor(beat) % 2, up = slam(t, bar(24), 0.24), seat = 146 + dip, hip = seat + 17, { line, coat, skin, trim, legs } = DAD_LOOK, dark = mix(coat, line, 0.32);
  // calm water behind them, so that they are clear
  const calm = abgr('#1c1434'); p.each(X - 26, 142, 66, H - 142, (v, x, y) => (dither(x, y, 1.6 * (1 - hypot((x - cx) / 30, (y - 164) / 26))) ? blend(v, calm, 22) : v));
  // his legs, the far one first: he stands with his weight on one and then on the other
  const leg = (x: number, foot: number, c: string) => { for (const [w, ink] of [[5, line], [3, c]] as const) p.line(x, hip, foot, Y - 2, ink, w); p.rect(foot - 2, Y - 1, 6, 2, line); };
  leg(cx + 2, cx + 3, mix(legs, line, 0.32)); leg(cx - 2, cx - 3 + rock, legs);
  // his coat, round at the back
  for (const o of [1, 0]) for (let d = 0; d < 17; d++) { const y = seat + 1 + d, back = cx - (d < 1 ? 3 : d < 3 ? 4 : 5), chest = cx + (d < 1 ? 3 : 4); if (o) p.rect(back - 1, y - 1, chest - back + 3, 3, line); else { p.rect(back, y, chest - back + 1, 1, d === 0 ? trim : d === 16 ? dark : coat); if (d) p.rect(back, y, 1, 1, dark); } }
  p.spr(DAD, DAD_INKS, cx + 2, seat + 1);
  // she sits behind his head, and her near leg comes over his shoulder
  const arms = up > 0.4 ? { arms: [[112 - rock * 8, 0, 0], [40, 60, 0]] as const } : { reach: [[2, 7, 3], [2, 8, 3]] as const };
  rin(p, { way: 2, look: -1, legs: [[84, 78 - rock * 10, 'hang'], [84, 86, 'hang']], ...arms, eyes: up > 0 ? 'happy' : 'open', mouth: up > 0 ? 'a' : 'smile', bow: [0, dip ? 0 : -1], hair: rock, blush: true }, X - 2, seat + 8 - Math.round(up * 2), KID); // (she stretches up to point)
  // his arm, and his hand round her foot
  const from: P2 = [cx - 4, seat + 5], elbow: P2 = [cx - 5, seat + 13], hand: P2 = [cx, seat + 10]; for (const [w, c] of [[5, line], [3, coat]] as const) { p.line(from[0], from[1], elbow[0], elbow[1], c, w); p.line(elbow[0], elbow[1], hand[0] - 1, hand[1] + 1, c, w); } p.box(hand[0] - 1, hand[1] - 1, 4, 4, line, skin);
  wetFeet(p, cx, Y, 9, t);
}

const whole = (k: Kit, p: Hand, t: number, cold: boolean) => { p.t = t; for (const part of PARTS) part.draw(k, p, t, cold); };
/** The city is dark in the calendar, and the break of the drums before the verse switches it on. */
const BREAK = fillNear(bar(22));
/** A colour in the dark city: a blue shape, almost without light. */
const unlit = (v: number) => { const l = bright(v); return (0xff000000 | ((26 + (l >> 2)) << 16) | ((10 + (l >> 3)) << 8) | (9 + (l >> 3))) >>> 0; };
/** The parts of the city from back to front. `light` is the hit of the break that switches the part on: the moon, the wheel,
 *  the shops and their street, the houses behind, and last the lanterns and the train. The wet street has the light of the others. */
const PARTS: readonly { light: number; draw: (k: Kit, p: Hand, t: number, cold: boolean) => void }[] = [
  { light: 0, draw: (_k, p, t) => sky(p, t) }, { light: 1, draw: (_k, p, t, cold) => skyline(p, t, cold) }, { light: 3, draw: (_k, p, t, cold) => cityMid(p, t, cold) }, { light: 4, draw: (_k, p, t, cold) => railway(p, t, cold) },
  { light: 2, draw: (k, p, t, cold) => cityFront(k, p, t, cold) }, { light: 4, draw: (_k, p, t, cold) => lanterns(p, t, cold) }, { light: -1, draw: (_k, p, t) => mirror(p, t) }, { light: 2, draw: (_k, p, t, cold) => { if (!cold) people(p, t); } },
];
/** The warm city while the drums switch it on. A part that is still off is a dark shape, and a part is a little white at its hit.
 *  It uses page `a` of the kit. */
function waking(k: Kit, p: Hand, t: number) {
  const before = k.a.dots, white = abgr('#fff4d0'), on = lightsOn(t, BREAK); p.t = t; p.fill('#000000');
  for (const { light, draw } of PARTS) {
    const hot = light >= 0 && light < on && t - BREAK.lights[light]! < 0.07; if (light < on && !hot) { draw(k, p, t, false); continue; }
    before.set(p.dots); draw(k, p, t, false); for (let i = 0; i < before.length; i++) { const v = p.dots[i]!; if (v !== before[i]) p.dots[i] = hot ? blend(v, white, 9) : unlit(v); }
  }
}
/** The four bars in one view. The first two are warm. Then the same street gets blue, dark and empty: the warm picture and
 *  the cold one are the same place, and one goes over into the other. It uses page `a` of the kit for the cold one. */
export function city(k: Kit, p: Hand, t: number) {
  const t12 = held(t, 12);
  if (t < COLD + 2.1) {
    if (t < BREAK.go + 0.07) waking(k, p, t); else whole(k, p, t, false);
    // the English lies on the calm water in the middle of the street
    const calm = abgr('#171130'); p.each(62, 158, 196, 17, (v, x, y) => { const e = Math.min(1, (98 - Math.abs(x - 160)) / 14, (y - 156) / 3, (176 - y) / 3); return dither(x, y, e) ? blend(v, calm, 25) : v; });
    english(p, k.lines[0]!, t, 160, 163, { color: '#ffe8c0', edge: '#171130', align: 'middle' });
  }
  if (t < COLD - 0.1) return;
  { const c = t < COLD + 2.1 ? k.a : p; whole(k, c, t, true); alone(c, t, t12); if (c !== p) for (let y = 0; y < H; y++) { const u = Math.round(coldAt(t, y) * 32); if (u) for (let i = y * W; i < (y + 1) * W; i++) p.dots[i] = blend(p.dots[i]!, c.dots[i]!, u); } }
  // the kana of the cold hang on the wire, where the lanterns were
  k.kana(1).forEach((c, i) => {
    const w = Math.min(2, Math.max(0, c.word - (c.word > 1 ? 1 : 0))), x = 39 + i * 17 + w * 27, up = ramp(t, c.at - 0.03, c.at + 0.1); if (up <= 0) return;
    const hot = clamp01(1 - (t - c.at - 0.1) / 1.2), y = Math.round(wireY(x)) + 3 + (t - c.at < 0.09 ? -2 : 0), sway = Math.round(1.1 + Math.sin(t12 * 2 + i * 0.8) * 0.8), G = k.glyph(c.ch), dx = (b: number) => Math.round((sway * (b + 4)) / 20), left = Math.round(x - G.w / 2), low = Math.round(y + Math.max(0, (15 - G.h) / 2));
    p.line(x, wireY(x), x, y, '#a8c4ec'); glow(p, x + sway / 2, y + 8, 15, '#3c78c4', 0.4 * up + hot * 0.3); const ink = mix('#6c8ccc', mix('#d8f2ff', '#ffffff', hot), up);
    for (const [a, b] of G.at) p.rect(left + a + dx(b) - 1, low + b - 1, 3, 3, '#0a1434'); for (const [a, b] of G.at) p.dot(left + a + dx(b), low + b, ink);
  });
  for (const [i, x] of [65, 160, 255].entries()) english(p, k.lines[1]!, t, x, 47, { color: '#b4d8f8', edge: '#0a1434', align: 'middle', only: [i] });
  // snow: one flake, then more
  const fall = held(t, 15) - COLD; for (let i = 0; i < 110; i++) { const z = hash(i, 141), v = 16 + z * 26, y = fall * v - hash(i, 142) * 190; if (y < 0) continue; const x = (hash(i, 143) * 380 + fall * (8 + z * 14) + Math.sin(fall * 1.6 + i) * 3) % 340 - 10; p.dot(x, y % 184, z > 0.5 ? '#e8f4ff' : '#8cace0'); if (z > 0.88) p.rect(x, y % 184, 2, 2, '#e8f4ff'); }
}
/** The cold picture on top of the empty street: all colours are blue, one lamp is on, and Rin stands where the girl was. */
const cool = (v: number) => { const l = bright(v); return (0xff000000 | (Math.min(255, 24 + ((l * 7) >> 3)) << 16) | ((8 + ((l * 9) >> 4)) << 8) | (4 + ((l * 5) >> 4))) >>> 0; };
/** The wet street and the road, and both in the cold. */
const WET = abgr('#171130'), ROAD = abgr('#2a1c40');
export const COLD_WET = cool(WET), COLD_ROAD = cool(ROAD);
function alone(p: Hand, t: number, t12: number) {
  p.each(0, 0, W, H, cool);
  // the lamp, and its light on the street
  const x = signX(4) + 21, dots = p.dots; glow(p, x, 87, 20, '#e8a45c', 0.36); p.rect(x - 1, 85, 3, 4, '#ffe8a8');
  p.each(x - 24, CURB + 2, 49, H - CURB - 2, (v, a, y) => { const q = y - CURB - 2, w = dots[from(a, q, t)]!; return (w & 255) > ((w >> 16) & 255) ? soaked(w, a, q, COLD_WET, COLD_ROAD) : v; });
  lone(p, t, t12);
}
/** Rin in the cold street. Nobody carries her. Her hair flows in the wind (the director), and all that is loose on her moves a little. */
export function lone(p: Hand, t: number, t12: number) {
  {
    const X = 38, Y = 176, g = breeze(t, X), n = Math.round(g * 2.4), pose: PixelPose = { way: 4, flow: blown({ t, at: () => [X, Y], wind: (T) => 150 + 50 * Math.sin(T * 1.8 - X * 0.02) + 34 * Math.sin(T * 4.3) }, 1).map((a) => -Math.round(a / 2) * 2), bow: [Math.min(3, n), n > 1 ? -1 : 0], hem: Math.min(3, n), lean: n > 2 ? -1 : 0, arms: n > 2 ? [[14, 10, 16], [20, 12, 20]] : [[4, 8, 6], [2, 8, 8]], nod: t > bar(26) ? -1 : 0, sink: Math.floor(t * 2) % 3 === 0 ? 1 : 0 };
    p.rect(X - 8, Y, 17, 2, '#0a1434');
    rin(p, pose, X, Y, lit('#3c60b0', 0.26));
  }
}
/** The height of the lantern wire at x. */
const wireY = (x: number) => { const u = (x + 4) / (W + 8); return 6 + 6 * u + 13 * 4 * u * (1 - u); };
/** The sky and the moon. */
function sky(p: Hand, t: number) {
  const SKY = ['#1a1642', '#2a1c50', '#44265e', '#6a3364', '#944664'].map(abgr);
  p.each(0, 0, W, 78, (_v, x, y) => { const q = y / 17, n = Math.min(3, Math.floor(q)); return SKY[dither(x, y, q - n) ? n + 1 : n]!; });
  for (let y = 78; y < CURB; y++) p.rect(0, y, W, 1, mix('#7c3c60', NIGHT.black, (y - 78) / 50));
  for (let i = 0; i < 40; i++) if (Math.floor(t * 2 + i * 0.7) % 5) p.dot(hash(i, 21) * W, hash(i, 22) * 34, i % 3 ? '#8c7cb0' : '#ffe8c8');
  glow(p, 268, 21, 30, '#7c4470', 0.7); disc(p, 268, 21, 15, '#7c4470'); disc(p, 268, 21, 13, '#a86074'); disc(p, 268, 21, 11, '#ffe4a4'); disc(p, 265, 18, 3, '#f0c884'); disc(p, 272, 25, 2, '#f0c884'); p.rect(273, 17, 2, 1, '#f0c884');
}
/** Far away: a skyline of small lights, and the ferris wheel. */
function skyline(p: Hand, t: number, cold: boolean) {
  for (let i = 0; i < 27; i++) { const x = i * 12 - 4, h = 14 + Math.floor(hash(i, 23) * 26); p.rect(x, 78 - h, 13, h, i % 2 ? '#4e2c5e' : '#5a3164'); for (let q = 0; q < 12; q++) if (hash(i, q, 24) < 0.55 * awake(t)) p.rect(x + 2 + (q % 4) * 3, 81 - h + Math.floor(q / 4) * 4, 1, 2, hash(i, q, 25) < 0.5 ? '#ffc070' : '#d88098'); }
  wheel(p, 88, 34, 29, t, cold);
}
/** The houses behind and their signs. */
function cityMid(p: Hand, t: number, cold: boolean) {
  for (const [i, x, y, w] of [[0, -6, 34, 26], [1, 21, 45, 20], [2, 122, 38, 22], [3, 145, 22, 24], [4, 171, 42, 19], [5, 191, 30, 25], [6, 217, 46, 22], [7, 287, 33, 21], [8, 309, 43, 24]] as const) block(p, x, y, w, i, t);
  // upright signs on the middle row: a cup, a fish, a note, stars
  for (const [X, y, neon, s] of [[14, 23, '#7cd8c8', 0], [139, 21, '#ff8c9c', 1], [186, 22, '#ffe48c', 2], [281, 22, '#c8a4ff', 3]] as const) { const u = cold ? '#54406c' : neon; p.rect(X, y, 9, 27, '#241634'); p.rect(X, y, 9, 1, u); p.rect(X, y + 26, 9, 1, u); p.rect(X, y, 1, 27, u); p.rect(X + 8, y, 1, 27, u); for (let q = 0; q < 3; q++) { const Y = y + 4 + q * 7; if (s === 0) { p.rect(X + 2, Y, 4, 4, u); p.dot(X + 6, Y + 1, u); } else if (s === 1) { p.rect(X + 2, Y + 1, 4, 3, u); p.dot(X + 6, Y, u); p.dot(X + 6, Y + 4, u); } else if (s === 2) { p.rect(X + 5, Y, 1, 4, u); p.rect(X + 3, Y + 3, 2, 2, u); } else { p.rect(X + 4, Y, 1, 5, u); p.rect(X + 3, Y + 1, 3, 3, u); p.rect(X + 2, Y + 2, 5, 1, u); p.rect(X + 4, Y + 2, 1, 1, '#fff4ff'); } } }
}
/** The railway over the roofs, and the last train on it. */
function railway(p: Hand, t: number, cold: boolean) {
  p.rect(0, 62, W, 4, '#38204a'); p.rect(0, 62, W, 1, '#c07890'); for (let i = -1; i < 12; i++) p.rect(i * 30, 66, 5, 20, '#38204a');
  if (!cold) { const x = Math.round(-20 + (t - 31.82) * 22); for (let c = 0; c < 4; c++) { const q = x + c * 43; p.rect(q, 50, 41, 11, '#e8d4c0'); p.rect(q, 50, 41, 2, '#b85c68'); p.rect(q, 58, 41, 2, '#e07c54'); p.rect(q + 41, 55, 2, 3, '#241634'); for (let w = 0; w < 6; w++) { p.rect(q + 2 + w * 6 + (w > 2 ? 2 : 0), 53, 5, 4, '#fff0a8'); if (hash(c, w, 5) < 0.6) p.rect(q + 3 + w * 6 + (w > 2 ? 2 : 0), 54, 2, 3, '#7c4468'); } p.rect(q + 4, 61, 5, 1, '#241634'); p.rect(q + 32, 61, 5, 1, '#241634'); } p.rect(x + 170, 57, 2, 2, '#ffffff'); }
}
/** The front row with the shops and the kana. */
function cityFront(k: Kit, p: Hand, t: number, cold: boolean) {
  // the lane between the words: steps up, and a lamp
  p.rect(signX(4) + 17, 72, 9, 68, '#6a3364'); for (let i = 0; i < 9; i++) p.rect(signX(4) + 17, 100 + i * 5, 9, 2, mix('#944664', '#38204a', i / 9)); p.rect(signX(4) + 20, 88, 1, 14, '#38204a'); p.rect(signX(4) + 19, 85, 3, 4, '#fff0a8');
  k.kana(0).forEach((c, i) => front(k, p, i, t, c.ch, c.at, cold));
  p.rect(0, 78, 2, CURB - 78, '#38204a'); p.rect(signX(8) + 17, 70, 9, CURB - 70, '#38204a');
}
/** The wires over the street, with lanterns that swing. */
function lanterns(p: Hand, t: number, cold: boolean) {
  for (const [y0, y1, d, s] of [[6, 12, 13, 1], [14, 2, 17, 2]] as const) { const at = sag(p, [-4, y0], [W + 4, y1], d, '#241634'); if (s === 1) for (let i = 1; i < 15 && !cold; i++) { const [x, y] = at(i / 15), c = NEON[(i * 2) % 9]!, sw = Math.round(Math.sin(held(t, 3) * 1.6 + i * 0.7)); p.rect(x, y, 1, 2, '#241634'); p.rect(x - 2 + sw, y + 2, 5, 5, c); p.rect(x - 1 + sw, y + 3, 2, 3, mix(c, '#ffffff', 0.6)); p.rect(x - 1 + sw, y + 7, 3, 1, '#241634'); } else for (const q of [0.55, 0.58, 0.83]) bird(p, at(q)[0], at(q)[1], '#241634', q * 90); }
}
/** What a light of the city is on the wet street, `q` rows below the curb: clear in a pool, and nearly gone on the open road. */
export const soaked = (v: number, x: number, q: number, wet: number, road: number) => { const y = CURB + 2 + q; return Math.sin(x * 0.045 + y * 0.2) + Math.sin(x * 0.021 - y * 0.31 + 2) > -0.35 ? blend(v, wet, 9 + Math.min(9, q >> 2)) : blend(v, road, 24 - (((x + y * 3) & 7) === 0 ? 6 : 0)); };
/** Where the street has the dot (x, q) from: a row of the city, and a place in it that moves with the small waves. */
const from = (x: number, q: number, t: number): number => (CURB - 2 - Math.floor(q * 1.75)) * W + Math.max(0, Math.min(W - 1, x + Math.round(Math.sin((CURB + 2 + q) * 1.3 + held(t, 6) * 2.2) * (0.6 + q * 0.06))));
/** The wet street: the city again, upside down, broken by small waves. */
function mirror(p: Hand, t: number) {
  const dots = p.dots; p.rect(0, CURB, W, 2, '#8c5c78'); p.rect(0, CURB + 1, W, 1, '#4c2c4c');
  p.each(0, CURB + 2, W, H - CURB - 2, (_v, x, y) => { const q = y - CURB - 2; return soaked(dots[from(x, q, t)]!, x, q, WET, ROAD); });
}
/** The people on the street, and the two near us that look at it all. In the cold nobody is there. */
function people(p: Hand, t: number) {
  for (let i = 0; i < 5; i++) { const u = (t * 0.6 + hash(i, 51)) % 1, x = (i * 67 + 20 + Math.floor(t * 0.6 + hash(i, 51)) * 31) % W, y = 146 + hash(i, 52) * 30, r = 1 + Math.floor(u * 4); if (u < 0.8) { p.rect(x - r, y, 2, 1, '#c89cb8'); p.rect(x + r - 1, y, 2, 1, '#c89cb8'); if (r < 3) p.dot(x, y - 2, '#f4d8e0'); } }
  standing(p, t); for (const [i, g] of GOERS.entries()) goer(p, g, i, t);
  // near us: an umbrella, and small Rin on the shoulders of her father
  space.add({ name: 'father', z: 178, direct: true, draw: () => ride(p, t) });
  for (const [X, y, r, c, s] of [[296, 172, 26, '#2c6c80', 2]] as const) space.add({ name: 'umbrella', z: 193, direct: true, draw: () => { const Y = y + (Math.floor(t * 1.4 + s) % 2), deep = Math.round(r * 0.72); p.rect(X - 9, Y + 1, 18, 20, '#241838'); for (const o of [1, 0]) for (let j = 0; j <= deep; j++) { const half = Math.round(Math.sqrt(1 - (1 - j / deep) ** 2) * r * 1.12) + o; p.rect(X - half, Y - deep + j - o, half * 2, 1, o ? '#160f26' : j > deep * 0.6 ? mix(c, '#160f26', 0.3) : c); } for (const q of [-0.62, -0.05, 0.55]) p.path([[X, Y - r * 0.7], [X + q * r * 0.8, Y - r * 0.4], [X + q * r * 1.25, Y + 1]], mix(c, '#160f26', 0.45)); p.path([[X - r * 0.6, Y - r * 0.44], [X - r * 0.2, Y - r * 0.63], [X + r * 0.3, Y - r * 0.62]], mix(c, '#ffe0c0', 0.6)); p.rect(X, Y - r * 0.72 - 3, 1, 3, '#160f26'); } });
  space.draw(p);
}

export const CITY: readonly Shot<Kit>[] = [
  // (a shot starts a little before its time, and the zoom must end first. Its last picture is the same as this shot)
  { at: BREAK.there + 0.05, name: 'city', draw: (k, q) => city(k, k.page, q.t) },
];
