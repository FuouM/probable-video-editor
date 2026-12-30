// The page of "Sleep": 320 x 180 dots for everything in the picture, the figures too. No smooth edge, no second dot size. The drawing is the page of
// the engine (`@pve/engine/dotpage`). Here it gets the time, and shapes that are drawn again a little differently three times a second (`boil`), as a
// person would draw them.
import { DotPage, abgr, type DotInks, type DotPoint } from '@pve/engine/dotpage';
import { hash } from '@pve/engine/util';
export type { Rows } from '@pve/engine/sprite';
/** A letter of a sprite and its colour. A letter that is not here is empty. */
export type Inks = DotInks;
export type P2 = DotPoint;
export const W = 320, H = 180;
/** The size of the page of half dots (`HalfDots` of `@pve/engine/dotscale`). The spiral of chorus 2 with its photos and the fall of chorus 1 are on it: they turn and get larger slowly,
 *  and with whole dots their edges jitter (the director). All other things have whole dots. */
export const W2 = W * 2, H2 = H * 2;

export class Hand extends DotPage {
  /** Seconds of the song, or of a drawing that has its own time. */
  t = 0;
  constructor() { super(W, H); }
  /** Which of the `n` drawings of a thing shows now, `fps` drawings a second. */
  beat(n: number, fps = 3, seed = 0) { return Math.floor(this.t * fps + hash(seed, 77) * n) % n; }
  /** Copies the upper left w x h dots of the page to `out`, a page of that size. */
  part(out: Uint32Array, w: number, h: number) { for (let j = 0; j < h; j++) out.set(this.dots.subarray(j * W, j * W + w), j * w); }
  /** An uneven round shape. `wob` is how uneven, `boil` false keeps it still. */
  blob(cx: number, cy: number, rx: number, ry: number, c: string, seed = 0, wob = 0.08, boil = true) {
    const k = boil ? this.beat(3, 3, seed) * 0.35 : 0, a = hash(seed, 1) * 6.3, b = hash(seed, 2) * 6.3, d = hash(seed, 3) * 6.3;
    // (the edge is never farther than `most` from a clean one, so only the dots near it need their angle)
    const v = abgr(c), most = Math.abs(wob) * 2.1 + 1e-6, in2 = most < 1 ? (1 - most) ** 2 : -1, out2 = (1 + most) ** 2;
    for (let y = -Math.ceil(ry * 1.3); y <= ry * 1.3; y++) for (let x = -Math.ceil(rx * 1.3); x <= rx * 1.3; x++) {
      const far = (x / rx) ** 2 + (y / ry) ** 2;
      if (far > out2) continue;
      if (far > in2) {
        const th = Math.atan2(y / ry, x / rx), r = 1 + wob * (Math.sin(th * 2 + a) + 0.7 * Math.sin(th * 3 + b + k) + 0.4 * Math.sin(th * 5 + d - k));
        if (far > r * r) continue;
      }
      this.put(cx + x, cy + y, v);
    }
  }
}
