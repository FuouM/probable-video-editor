// The keyboard of the inner self in "Sleep" (the director): she finds it in the flood and carries it on her back, and in the morning she plays it while Rin
// sleeps. Its white keys are cream and its body is dark blue, so that the eye knows it again.
import { Hand, mix } from './_sleep-kit';

const BODY = '#2c3470', EDGE = '#141a44', LIT = '#7cd8f0', WHITE = '#fff8ec', SHADE = '#c8c0dc', BLACK = '#241c44';
/** White keys of one octave that have a black key on their right. */
const SHARP = [true, true, false, true, true, true, false];
/** The keyboard from the front and a little from above, its upper left corner at (x, y): 53 x 12 dots, 17 white keys. `down` are the white keys that are down (0 to 16),
 *  and `glow` (0 to 1) is their light. `tone` is the light of the place. */
export function keyboard(p: Hand, x: number, y: number, down: ReadonlySet<number>, glow = 1, tone: (c: string) => string = (c) => c) {
  p.rect(x, y, 53, 12, tone(EDGE)); p.rect(x + 1, y + 1, 51, 4, tone(BODY)); p.rect(x + 1, y + 1, 51, 1, tone('#5c6cb8')); p.rect(x + 4, y + 3, 9, 1, tone(LIT)); for (let i = 0; i < 5; i++) p.rect(x + 30 + i * 4, y + 3, 2, 1, tone(i % 2 ? '#f0a0b8' : '#ffe08c'));
  for (let i = 0; i < 17; i++) { const a = x + 1 + i * 3, on = down.has(i), c = on ? mix(tone(WHITE), '#8cecff', 0.75 * glow) : tone(WHITE); p.rect(a, y + 5, 3, 6, tone(SHADE)); p.rect(a, y + 5 + (on ? 1 : 0), 2, 5, c); if (!on) p.rect(a, y + 10, 2, 1, tone('#ffffff')); }
  for (let i = 0; i < 16; i++) if (SHARP[i % 7]) p.rect(x + 3 + i * 3, y + 5, 2, 3, tone(BLACK));
}
/** The same keyboard on her back, on a strap: she is seen from the side and looks to the right, or to the left with `side` -1. (x, y) is the middle of her back. */
export function slung(p: Hand, x: number, y: number, tone: (c: string) => string = (c) => c, side: 1 | -1 = 1) {
  for (let i = -10; i <= 10; i++) { const a = Math.round(x + i * 0.55 * side), b = Math.round(y + i); p.rect(a - 2, b, 5, 1, tone(EDGE)); if (Math.abs(i) < 10) { p.rect(a - 1, b, 1, 1, tone(BODY)); p.rect(a, b, 2, 1, tone(i % 3 === 0 ? SHADE : WHITE)); if (i % 3 === 1) p.dot(a, b, tone(BLACK)); } }
}
let face: Hand | null = null;
/** The keyboard with its middle at (x, y), turned by `a`. `ink` makes the colour of a dot from its own colour and from the one that is there, and `line` is a line round it. */
export function tilted(p: Hand, x: number, y: number, a: number, ink: (own: number, there: number) => number, line = 0) {
  if (!face) { face = new Hand(); keyboard(face, 0, 0, new Set()); } const src = face.dots, c = Math.cos(a), s = Math.sin(a), X = Math.round(x), Y = Math.round(y);
  p.each(X - 30, Y - 30, 61, 61, (v, i, j) => { const q = i - X, w = j - Y, m = Math.floor(q * c + w * s + 26.5), n = Math.floor(-q * s + w * c + 6); if (m < -1 || n < -1 || m > 53 || n > 12) return v; return m < 0 || n < 0 || m === 53 || n === 12 ? line || v : ink(src[n * p.w + m]!, v); });
}
