// Pictures of dots in more than one size, for a zoom that keeps hard edges and clear colours: no colour is mixed.
//   DotShrink   a whole picture with fewer dots. Each thing keeps its place and its shape, and thin lines stay.
//   reduced     one dot of a picture that a view shows smaller, for a zoom that goes on.
//   finer       twice as many dots, with smooth slants.
//   HalfDots    a page of half dots under a page of whole dots, for what moves or turns slowly.
// The page is in `dotpage`, and the view of the GPU into a picture is in `dotview`.

const BOX = new Uint32Array(9);
/** The colour of the picture `src` of w x h dots round the place (x, y), for a view that shows it `f` times smaller (1 to 3). It looks at 3 x 3
 *  places in the dot, and takes the one that is the nearest to the middle of them all, so the colours stay clear. With `not`, a dot that is
 *  mostly `not` is 0. A dot that is 1 in `keep` is never lost: an eye or a mouth is a line of one dot. */
export function reduced(src: Uint32Array, w: number, h: number, x: number, y: number, f: number, keep: Uint8Array, not?: Uint32Array): number {
  const d = f / 3;
  // most places have one colour
  if (!not) {
    const at = (v: number, most: number) => (v < 0 ? 0 : v > most ? most : Math.floor(v));
    const i0 = at(x - d, w - 1), i1 = at(x, w - 1), i2 = at(x + d, w - 1), j0 = at(y - d, h - 1) * w, j1 = at(y, h - 1) * w, j2 = at(y + d, h - 1) * w, v = src[j1 + i1]!;
    if (src[j0 + i0] === v && src[j0 + i1] === v && src[j0 + i2] === v && src[j1 + i0] === v && src[j1 + i2] === v && src[j2 + i0] === v && src[j2 + i1] === v && src[j2 + i2] === v) return v;
  }
  let r = 0, g = 0, b = 0, n = 0;
  for (let j = -1; j <= 1; j++) {
    const row = Math.max(0, Math.min(h - 1, Math.floor(y + j * d))) * w;
    for (let i = -1; i <= 1; i++) {
      const k = row + Math.max(0, Math.min(w - 1, Math.floor(x + i * d))), v = src[k]!;
      if (keep[k] && Math.abs((k % w) + 0.5 - x) <= f / 2 && Math.abs(row / w + 0.5 - y) <= f / 2) return v;
      if (not && not[k] === v) continue;
      BOX[n++] = v;
      r += v & 255;
      g += (v >> 8) & 255;
      b += (v >> 16) & 255;
    }
  }
  if (not && n < 5) return 0;
  r /= n;
  g /= n;
  b /= n;
  let best = 0, near = Infinity;
  for (let i = 0; i < n; i++) {
    const v = BOX[i]!, e = ((v & 255) - r) ** 2 + (((v >> 8) & 255) - g) ** 2 + (((v >> 16) & 255) - b) ** 2;
    if (e < near) {
      near = e;
      best = v;
    }
  }
  return best;
}

/** How far two dots are from each other: the sum of the three channels, 0 to 765. */
export const apart = (a: number, b: number): number => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs(((a >> 16) & 255) - ((b >> 16) & 255));

/** One way of the picture: which dots of the large picture each small dot lies on, how much of each, and which small dot has the middle of each. */
function spans(from: number, to: number) {
  const f = from / to, first = new Int32Array(to), last = new Int32Array(to), owner = new Int32Array(from);
  for (let i = 0; i < to; i++) {
    first[i] = Math.floor(i * f + 1e-6);
    last[i] = Math.min(from - 1, Math.ceil((i + 1) * f - 1e-6) - 1);
  }
  for (let i = 0; i < from; i++) owner[i] = Math.min(to - 1, Math.floor((i + 0.5) / f));
  return { first, last, owner, part: (i: number, a: number) => Math.min(a + 1, (i + 1) * f) - Math.max(a, i * f) };
}

/** A whole picture with fewer dots (1 to 3 times). Each small dot takes a colour that the large picture has there: the one that covers the most
 *  of it, and colours that are nearly the same count together. A line of one dot does not get lost and does not get double: it counts for more,
 *  and only in the small dot that has its middle. Only what is new in the large picture is made again. */
export class DotShrink {
  /** The small picture. */
  readonly dots: Uint32Array;
  private readonly last: Uint32Array;
  private readonly old: Uint8Array;
  private readonly xs: ReturnType<typeof spans>;
  private readonly ys: ReturnType<typeof spans>;
  private readonly boost: number;
  private readonly c = new Uint32Array(25);
  private readonly n = new Float64Array(25);
  constructor(private readonly w: number, private readonly h: number, private readonly w2: number, private readonly h2: number) {
    this.dots = new Uint32Array(w2 * h2);
    this.last = new Uint32Array(w * h);
    this.old = new Uint8Array(w2 * h2);
    this.xs = spans(w, w2);
    this.ys = spans(h, h2);
    this.boost = (0.6 * w) / w2 + 0.75;
  }

  /** The small picture of `src`. */
  of(src: Uint32Array): Uint32Array {
    const { w, h, w2, h2, dots, last, old, xs, ys } = this;
    // a new dot changes the small dots that it lies in, and those of the dots next to it, because they can be a line now
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (src[i] !== last[i]) {
      last[i] = src[i]!;
      const x0 = Math.max(0, xs.owner[Math.max(0, x - 1)]! - 1), x1 = Math.min(w2 - 1, xs.owner[Math.min(w - 1, x + 1)]! + 1), y1 = Math.min(h2 - 1, ys.owner[Math.min(h - 1, y + 1)]! + 1);
      for (let b = Math.max(0, ys.owner[Math.max(0, y - 1)]! - 1); b <= y1; b++) for (let a = x0; a <= x1; a++) old[b * w2 + a] = 1;
    }
    for (let y = 0, i = 0; y < h2; y++) for (let x = 0; x < w2; x++, i++) if (old[i]) {
      old[i] = 0;
      dots[i] = this.vote(src, x, y);
    }
    return dots;
  }

  private vote(src: Uint32Array, x: number, y: number): number {
    const { w, h, xs, ys, c, n } = this;
    let many = 0;
    for (let b = ys.first[y]!; b <= ys.last[y]!; b++) for (let a = xs.first[x]!; a <= xs.last[x]!; a++) {
      const i = b * w + a, v = src[i]!;
      const thin = (a > 0 && a < w - 1 && apart(v, src[i - 1]!) > 90 && apart(v, src[i + 1]!) > 90) || (b > 0 && b < h - 1 && apart(v, src[i - w]!) > 90 && apart(v, src[i + w]!) > 90);
      const part = xs.part(x, a) * ys.part(y, b), k = !thin ? part : xs.owner[a] === x && ys.owner[b] === y ? this.boost : part * 0.4;
      let j = 0;
      while (j < many && c[j] !== v) j++;
      if (j === many) {
        c[many] = v;
        n[many++] = k;
      } else n[j]! += k;
    }
    let best = 0, most = -1;
    for (let i = 0; i < many; i++) {
      let sum = n[i]! * 1.001;
      for (let j = 0; j < many; j++) if (j !== i) sum += n[j]! * Math.max(0, 1 - apart(c[i]!, c[j]!) / 120);
      if (sum > most) {
        most = sum;
        best = c[i]!;
      }
    }
    return best;
  }
}

/** Twice as many dots across and down, with smooth slants. `to` has 4 w h dots. A corner of a dot takes the colour of the area round it, but only
 *  on a slant: the edge must go on as a stair. So the corner of a box stays square, and a dither pattern stays a pattern. */
export function finer(from: Uint32Array, w: number, h: number, to: Uint32Array): void {
  /** The colour of the quarter of dot i on the side `dx`, `dy` (1 or -1 dot, and 1 or -1 row). */
  const quarter = (i: number, dx: number, dy: number) => {
    const c = from[i]!, a = from[i + dx]!;
    return a !== c && a === from[i + dy] && a === from[i + dx + dy] && (from[i - dx + dy] === c || from[i + dx - dy] === c) ? a : c;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 2 + y * w * 2, inside = x > 0 && y > 0 && x < w - 1 && y < h - 1;
    to[o] = inside ? quarter(i, -1, -w) : from[i]!;
    to[o + 1] = inside ? quarter(i, 1, -w) : from[i]!;
    to[o + w * 2] = inside ? quarter(i, -1, w) : from[i]!;
    to[o + w * 2 + 1] = inside ? quarter(i, 1, w) : from[i]!;
  }
}

/** A page of half dots (2 w x 2 h) under a page of w x h whole dots. Use it for what turns or grows slowly: with whole dots its edges jitter. The
 *  two pages are drawn in turns, from the back to the front: `flush` brings all that is new on the page of whole dots to the half dots, and
 *  `coarse` gives the page the picture of the half dots, for what comes on top. */
export class HalfDots {
  /** The half dots, row by row, 2 w in a row. */
  readonly dots: Uint32Array;
  /** The page of whole dots as it was when the two pages had the same picture. */
  readonly base: Uint32Array;
  constructor(readonly w: number, readonly h: number) {
    this.dots = new Uint32Array(w * h * 4);
    this.base = new Uint32Array(w * h);
  }
  /** All half dots are empty (0): `page` is now only what something else draws in half dots, such as a pass of the GPU. */
  clear(page: Uint32Array): void {
    this.base.set(page);
    this.dots.fill(0);
  }
  /** Gives one whole dot to its four half dots. `q` is the first of them. */
  whole(q: number, c: number): void {
    const d = this.dots, w2 = this.w * 2;
    d[q] = d[q + 1] = d[q + w2] = d[q + w2 + 1] = c;
  }
  /** All dots of `page`, each on its four half dots: nothing of an earlier picture stays. */
  all(page: Uint32Array): void {
    const { w, h, dots } = this, w2 = w * 2;
    this.base.set(page);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0, q = y * 2 * w2; x < w; x++, i++, q += 2) dots[q] = dots[q + 1] = dots[q + w2] = dots[q + w2 + 1] = page[i]!;
  }
  /** Each dot of `page` that is new covers its four half dots. */
  flush(page: Uint32Array): void {
    const { w, h, dots, base } = this, w2 = w * 2;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const c = page[i]!;
      if (c === base[i]) continue;
      const q = y * 2 * w2 + x * 2;
      base[i] = dots[q] = dots[q + 1] = dots[q + w2] = dots[q + w2 + 1] = c;
    }
  }
  /** A box of one colour, in half dots. */
  rect(x: number, y: number, w: number, h: number, c: number): void {
    const w2 = this.w * 2, a = Math.max(0, x), b = Math.min(w2, x + w), end = Math.min(this.h * 2, y + h);
    if (a < b) for (let j = Math.max(0, y); j < end; j++) this.dots.fill(c, j * w2 + a, j * w2 + b);
  }
  /** Gives `page` the half dots of a part (in half dots, default all). Call it after they are drawn. */
  coarse(page: Uint32Array, x0 = 0, y0 = 0, x1 = this.w * 2, y1 = this.h * 2): void {
    const { w, h, dots, base } = this;
    for (let y = y0 >> 1; y < Math.min(h, (y1 + 1) >> 1); y++) for (let x = x0 >> 1; x < Math.min(w, (x1 + 1) >> 1); x++) {
      const c = dots[(y * 2 * w + x) * 2]!;
      if (c) base[y * w + x] = page[y * w + x] = c;
    }
  }
}
