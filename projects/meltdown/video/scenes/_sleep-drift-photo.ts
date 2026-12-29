// The instant photo of the festival at the end of the spiral of chorus 2 in "Sleep" (_sleep-drift.ts goes into it). It is a real card in the air, as the other photos
// (_sleep-penrose-photos.ts): it turns to us in the perspective of the page, it has a thickness, and it throws no shadow. All of it is in half dots.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp } from '@pve/engine/util';
import type { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { H, W, clamp01, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { reduced } from '@pve/engine/dotscale';

/** The card on the page. `wide` is its size: 1 when the picture is the page. `c` and `q` are its roll, and `flat` and `lean` its turn to the side. (x0, y0) is its middle. */
interface Card { wide: number; yaw: number; tilt: number; c: number; q: number; flat: number; lean: number; x0: number; y0: number }
/** The white edge round the picture, wider below, and from the middle to the outside of the card: to the side, up and down. */
const EDGE = 17.6, LOW = 48, SIDE = W / 2 + EDGE, UP = H / 2 + EDGE, FOOT = H / 2 + LOW;
const DARK = abgr('#39408c'), PAPER = abgr('#fdf8ec'), SHADE = abgr('#d0c8d8'), THICK = abgr('#aab0dc'), LINE = abgr('#5c5c94');
/** The card at the size `wide`. While it is small it is turned away from us, with its middle at `eye`. */
export function cardOf(wide: number, eye: P2): Card {
  const far = clamp01(-Math.log(wide) / 3.4), yaw = 1.25 * far ** 1.5, tilt = -0.75 * far ** 1.4;
  return { wide, yaw, tilt, c: Math.cos(tilt), q: Math.sin(tilt), flat: Math.cos(yaw), lean: Math.sin(yaw) / 420, x0: eye[0], y0: lerp(90, eye[1], far) };
}
/** Where a dot of the picture is on the page. (a, d) goes from the middle of the picture. */
export function onCard({ wide, c, q, flat, lean, x0, y0 }: Card, a: number, d: number): P2 { const z = 1 + a * lean * wide, X = (a * flat * wide) / z, Y = (d * wide) / z; return [x0 + X * c - Y * q, y0 + X * q + Y * c]; }
const covered = new Uint8Array(W * H);
/** The dots of the page under the card, so that the spiral is not drawn there. A small edge of the card is not in it, for the lines of the beams beside the card. */
export function coverOf({ wide, c, q, flat, lean, x0, y0 }: Card): Uint8Array {
  covered.fill(0); if (wide <= 0.15) return covered; const m = 6 / wide;
  const under = (u: number, v: number) => { const x = u + 0.5 - x0, y = v + 0.5 - y0, X = x * c + y * q, a = X / (wide * (flat - X * lean)), d = ((-x * q + y * c) * (1 + a * lean * wide)) / wide; return Math.abs(a) < SIDE - m && d > m - UP && d < FOOT - m; };
  // the card has no hollow side, so in a row it goes from its first dot to its last one
  for (let v = 0; v < H; v++) { let from = 0, to = W - 1; while (from < W && !under(from, v)) from++; if (from === W) continue; while (!under(to, v)) to--; covered.fill(1, v * W + from, v * W + to + 1); }
  return covered;
}
const NOTHING = new Uint8Array(W * H);
/** Puts the card on the page, with `picture` on it. The line round it is always one dot thick, and it comes slowly while the card is small, so that it does not pop in (the director). */
export function hang(p: Hand, half: HalfDots, picture: Uint32Array, card: Card) {
  const { wide, yaw, c, q, flat, lean, x0, y0 } = card, d2 = half.dots, dim = Math.round(8 * soft(clamp01(yaw / 1.25))), one = c / wide, seen = Math.round(32 * ramp(EDGE * wide, 0.6, 6)), thick = 9 * wide * Math.sin(yaw), toned = (v: number) => (dim ? blend(v, DARK, dim) : v); half.flush(p.dots);
  // while it is small, a half dot covers more than one dot of the picture. It takes the clear colour that is the most like all of them, so that stars and lights do not come and go in the turn (the director)
  const less = Math.min(6, 0.5 / wide), clear = less <= 1.05;
  // the part of the page with the card and with its side, which is the same card a bit further back
  const ends = [onCard(card, -SIDE, -UP), onCard(card, SIDE, -UP), onCard(card, -SIDE, FOOT), onCard(card, SIDE, FOOT)], span = (i: 0 | 1, back: number, most: number) => { const at = ends.map((e) => e[i]); return [Math.max(0, Math.floor((Math.min(...at) + Math.min(0, back)) * 2) - 2), Math.min(most, Math.ceil((Math.max(...at) + Math.max(0, back)) * 2) + 2)] as const; }, [X0, X1] = span(0, thick * c, W2), [Y0, Y1] = span(1, thick * q, H2);
  for (let v = Y0; v < Y1; v++) {
    const y = (v + 0.5) / 2 - y0, yq = y * q, yc = y * c;
    for (let u = X0, i = v * W2 + X0; u < X1; u++, i++) {
      const x = (u + 0.5) / 2 - x0, X = x * c + yq, Y = -x * q + yc, a = X / (wide * (flat - X * lean)), d = (Y * (1 + a * lean * wide)) / wide;
      if (Math.abs(a) < W / 2 && Math.abs(d) < H / 2) { d2[i] = toned(clear ? picture[Math.floor(d + H / 2) * W + Math.floor(a + W / 2)]! : reduced(picture, W, H, a + W / 2, d + H / 2, less, NOTHING)); continue; }
      if (Math.abs(a) < SIDE && d > -UP && d < FOOT) { const e = d > FOOT - 5 ? SHADE : PAPER; d2[i] = toned(SIDE - Math.abs(a) < one / flat || d + UP < one || FOOT - d < one ? blend(e, LINE, seen) : e); continue; }
      if (thick <= 0.25) continue; const S = X - thick, a2 = S / (wide * (flat - S * lean)), b2 = (Y * (1 + a2 * lean * wide)) / wide; if (Math.abs(a2) < SIDE && b2 > -UP && b2 < FOOT) d2[i] = THICK;
    }
  }
  half.coarse(p.dots, X0, Y0, X1, Y1);
}
