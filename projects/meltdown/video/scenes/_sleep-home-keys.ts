// The keyboard of the last picture of "Sleep", as we see it: she sits behind it and looks to the bed, so we see the keys from the far side and a little
// from above. It is the drawing of _sleep-keys.ts, turned round and with a slant. And the real notes of the piano, on its real keys.
import { abgr, blend } from '@pve/engine/dotpage';
import { chords } from './_midi';
import { keyboard } from './_sleep-keys';
import { Hand, W, mix, ramp, soft, type P2 } from './_sleep-kit';

/** Its 17 white keys are C2 to E4: the notes of the right hand are in it as they are, and the bass notes go up by octaves until the left hand has them. */
const LOW = 36, WHITES = [0, 2, 4, 5, 7, 9, 11];
interface Key { i: number; black: boolean }
const keyOf = (midi: number): Key => { const n = midi - LOW, o = Math.floor(n / 12), s = n - o * 12, w = WHITES.indexOf(s); return w >= 0 ? { i: o * 7 + w, black: false } : { i: o * 7 + WHITES.indexOf(s - 1), black: true }; };
const into = (midi: number, a: number, b: number) => { while (midi < a) midi += 12; while (midi > b) midi -= 12; return midi; };
/** One press of a hand: its keys, and where the hand is over them, in white keys. */
export interface Press { at: number; off: number; keys: readonly Key[]; mid: number }
/** 0 is her right hand, 1 is her left hand. */
export const PRESSES: readonly [readonly Press[], readonly Press[]] = [0, 1].map((hand) => chords('piano', 306, 321).flatMap((c) => {
  const notes = c.notes.filter((n) => (n.midi < 48) === (hand === 1)); if (!notes.length) return [];
  const keys = notes.map((n) => keyOf(hand ? into(n.midi, 42, 52) : into(n.midi, 49, 64))), at = keys.map((k) => k.i + (k.black ? 0.5 : 0)); return [{ at: c.at, off: c.at + Math.max(...notes.map((n) => n.len)), keys, mid: (Math.min(...at) + Math.max(...at)) / 2 }];
})) as unknown as [Press[], Press[]];
/** The last chord. It sounds until 326.55. */
export const LAST = PRESSES[0].at(-1)!;

/** The corner of the keyboard on the page, how far each part of it is lower to the right, and its height with its back. */
export const KEYS = { x: 121, y: 134, w: 53, h: 16 } as const;
const low = (rx: number) => Math.floor(Math.max(0, rx - 1) / 6);
/** The place of a key (in white keys, 0 is the lowest one, at our right) on the page: the middle of its near end. */
export const keyAt = (i: number): P2 => { const rx = 50 - 3 * i; return [KEYS.x + rx, KEYS.y + low(Math.round(rx)) + 3]; };

const flat = new Hand();
/** `up` is the time at which her hands leave the last chord. The light stays in its keys as long as it sounds. */
export function herKeyboard(p: Hand, t: number, up: number) {
  const { x, y } = KEYS, held = new Map<number, number>(), dark = new Map<number, number>(), down = new Set<number>();
  for (const hand of PRESSES) for (const n of hand) { if (n.at > t + 1e-3) break; const last = n.at === LAST.at, off = last ? n.off : n.off + 0.16; if (t > off) continue; const g = t < (last ? up : n.off) ? 1 : last ? 0.75 * (1 - soft(ramp(t, up, off))) : 1 - (t - n.off) / 0.16; for (const k of n.keys) { const m = k.black ? dark : held; m.set(k.i, Math.max(m.get(k.i) ?? 0, g)); if (!k.black && t < Math.min(n.off, last ? up : n.off)) down.add(k.i); } }
  keyboard(flat, 0, 0, down);
  const cyan = abgr('#7ce4ff'), hot = abgr('#d8fbff');
  // the stand: two crossed legs, and their feet on the floor
  const X = (a: number, b: number, c: string) => { for (const o of [0, 1]) { p.line(x + a + o, y + 14 + low(a), x + b + o, y + 30, c); } };
  for (const [a, b] of [[12, 40], [40, 12]] as const) { X(a, b, a < b ? '#3c3458' : '#5c5480'); } p.rect(x + 8, y + 30, 11, 2, '#2c2444'); p.rect(x + 36, y + 30, 11, 2, '#2c2444'); p.rect(x + 8, y + 30, 11, 1, '#7c74a0'); p.rect(x + 36, y + 30, 11, 1, '#7c74a0');
  for (let rx = 0; rx < KEYS.w; rx++) {
    const dy = y + low(rx), sx = 52 - rx; for (let j = 0; j < 12; j++) p.dots[(dy + j) * W + x + rx] = flat.dots[(11 - j) * W + sx]!;
    // its back: dark blue, with a line of light on the edge
    p.rect(x + rx, dy + 11, 1, 1, '#7484cc'); p.rect(x + rx, dy + 12, 1, 3, rx === 0 || rx === 52 ? '#141a44' : '#28306c'); p.rect(x + rx, dy + 15, 1, 1, '#141a44');
  }
  // on its back: a star that somebody drew, the maker, and two sockets
  { const b = y + 13; for (const [a, c] of [[7, 1], [8, 0], [8, 1], [8, 2], [9, 1]] as const) p.dot(x + a, b + low(8) + c - 1, '#ffe08c'); for (let i = 0; i < 4; i++) p.rect(x + 20 + i * 2, b + low(21), 1, 1, '#a8b4ec'); for (const a of [42, 46]) p.dot(x + a, b + low(a), '#0c1030'); }
  // the light of the keys that sound
  for (const [m, black] of [[held, false], [dark, true]] as const) for (const [i, g] of m) {
    const a = black ? 48 - 3 * i : 50 - 3 * i, w = 2; for (let q = 0; q < w; q++) { const rx = a + q, dy = y + low(rx); for (let j = black ? 3 : 1; j < 7; j++) { const at = (dy + j) * W + x + rx; p.dots[at] = blend(p.dots[at]!, black ? cyan : j < 3 ? hot : cyan, Math.round((black ? 26 : 22) * g)); } }
  }
}
/** A small light goes up from each note that is played. */
export function sparks(p: Hand, t: number) {
  PRESSES.forEach((hand, h) => hand.forEach((n) => {
    const slow = n.at === LAST.at, life = slow ? 2.6 : 0.75, s = t - n.at; if (s < 0 || s > life) return; const u = s / life;
    (slow ? n.keys : n.keys.slice(h ? 0 : -1)).forEach((k, j) => { const [a, b] = keyAt(k.i + (k.black ? 0.5 : 0)), x = a + Math.sin(s * (slow ? 1.6 : 5) + j * 2 + h) * (1 + u * 2), y = b - 4 - u * (slow ? 34 : 13) - j * 2, c = mix('#fffbe0', h ? '#8ce0ff' : '#ffd070', u); if (u > 0.75 && (Math.floor(t * 12) + j) & 1) return; p.dot(x, y, c); if (u < 0.55) p.cross(x, y, 1, mix(c, '#ffc878', 0.4)); });
  }));
}
