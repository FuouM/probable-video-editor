// Pixel art figures from hand-drawn parts and jointed limbs. A drawing is a grid of letters, and each letter is an ink that
// the scene picks. `Dots` is such a grid while it is made: it takes hand-drawn parts (`stamp`), limbs along joints
// (`limb`) and pleated cloth (`skirt`), and `lay` puts a part on the figure with its own outline. A `Clip` is a list of
// drawings with a hold for each. All of it is a pure function of time: a frame needs no frame before it.

/** A drawing: one string for each row, one letter for each dot. '.' and ' ' are empty. */
export type Rows = readonly string[];
export type Dot = readonly [x: number, y: number];

const EMPTY = 46;
const code = (c: string | undefined): number => (c === undefined || c === ' ' ? EMPTY : c.charCodeAt(0));

/** A grid of letters that a figure is made on. */
export class Dots {
  readonly a: Uint8Array;
  constructor(readonly w: number, readonly h: number) { this.a = new Uint8Array(w * h).fill(EMPTY); }
  clear(): this { this.a.fill(EMPTY); return this; }
  has(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.a[y * this.w + x] !== EMPTY; }
  /** One dot. '.' takes a dot away. */
  set(x: number, y: number, ink: string): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = code(ink); }

  /** A hand-drawn part with its upper left corner at (x, y). `shift` moves each row sideways: a lean, or hair that trails. */
  stamp(rows: Rows, x: number, y: number, o: { flip?: boolean; shift?: (row: number) => number } = {}): void {
    rows.forEach((row, j) => {
      const dx = o.shift ? Math.round(o.shift(j)) : 0, n = row.length;
      for (let i = 0; i < n; i++) { const c = row[o.flip ? n - 1 - i : i]!; if (c !== '.' && c !== ' ') this.set(x + i + dx, y + j, c); }
    });
  }
  /** A limb through the joints `at`, `width` dots wide. `ink` gives the letter for the dots walked from the first joint
   *  and the place across the limb (0 is the left or upper edge). One dot for each step, so the edge has no double corners. */
  limb(at: readonly Dot[], width: number, ink: (along: number, across: number) => string): void {
    let along = 0; const off = (width - 1) >> 1;
    for (let k = 1; k < at.length; k++) {
      const [x0, y0] = at[k - 1]!, [x1, y1] = at[k]!, dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy)), flat = Math.abs(dx) > Math.abs(dy);
      for (let i = k === 1 ? 0 : 1; i <= n; i++, along++) {
        const u = n ? i / n : 0, x = Math.round(x0 + dx * u), y = Math.round(y0 + dy * u);
        for (let q = 0; q < width; q++) this.set(flat ? x : x - off + q, flat ? y - off + q : y, ink(along, q));
      }
    }
  }
  /** A filled shape through the points `at`. With `soft` the sides are curves through the points (a point can stay sharp:
   *  give it twice). `ink` is a letter, or it picks one for each dot, and '' leaves the dot as it is. */
  shape(at: readonly Dot[], ink: string | ((x: number, y: number) => string), soft = true): void {
    const n = at.length, p: Dot[] = [];
    for (let i = 0; i < n; i++) {
      const a = at[(i + n - 1) % n]!, b = at[i]!, c = at[(i + 1) % n]!, d = at[(i + 2) % n]!, m = soft ? 8 : 1; if (b[0] === c[0] && b[1] === c[1]) continue;
      for (let k = 0; k < m; k++) { const u = k / m, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u); p.push(soft ? [f(0), f(1)] : b); }
    }
    const ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const v = y + 0.5, xs: number[] = [];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; if (a[1] <= v !== b[1] <= v) xs.push(a[0] + ((v - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x < Math.round(xs[i + 1]!); x++) { const c = typeof ink === 'string' ? ink : ink(x, y); if (c) this.set(x, y, c); }
    }
  }
  /** Pleated cloth that hangs from (x, y): `half` is half its width at the top and at the hem, `sway` moves the hem. */
  skirt(x: number, y: number, rows: number, half: Dot, sway: number, ink: (column: number, row: number) => string): void {
    for (let j = 0; j < rows; j++) {
      const u = j / (rows - 1), c = x + sway * u * u, r = half[0] + (half[1] - half[0]) * u, a = Math.round(c - r), b = Math.round(c + r);
      for (let i = a; i < b; i++) this.set(i, y + j, ink(Math.floor(((i + 0.5 - c) / r) * half[0] + half[0]), j));
    }
  }
  /** Puts `part` on this grid with an outline of one dot. Where the outline falls on dots that are here already, it takes
   *  the letter `inner`, so an arm in front of a coat gets a soft edge and the outside of the figure gets the hard one. */
  lay(part: Dots, edge?: string, inner = edge): void {
    const { w, h, a } = this, p = part.a;
    // the outline first, and then the part: the outline never falls on a dot of the part
    if (edge) {
      const outer = code(edge), over = code(inner);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        if (p[i] !== EMPTY || !((x > 0 && p[i - 1] !== EMPTY) || (x < w - 1 && p[i + 1] !== EMPTY) || (y > 0 && p[i - w] !== EMPTY) || (y < h - 1 && p[i + w] !== EMPTY))) continue;
        a[i] = a[i] !== EMPTY ? over : outer;
      }
    }
    for (let i = 0; i < p.length; i++) if (p[i] !== EMPTY) a[i] = p[i]!;
  }
  rows(): Rows {
    const out: string[] = [];
    // (a spread of the codes is several times slower)
    for (let y = 0; y < this.h; y++) out.push(String.fromCharCode.apply(null, this.a.subarray(y * this.w, (y + 1) * this.w) as unknown as number[]));
    return out;
  }
}

/** The drawing turned by quarter turns to the right. No dot is lost, so a figure that stands can lie down. */
export function quarter(rows: Rows, turns: number): Rows {
  let r = rows;
  for (let k = ((turns % 4) + 4) % 4; k > 0; k--) { const old = r, w = Math.max(...old.map((s) => s.length)); r = Array.from({ length: w }, (_, x) => old.map((_, j) => old[old.length - 1 - j]![x] ?? '.').join('')); }
  return r;
}
/** The drawing without its empty rows and columns. */
export function trim(rows: Rows): Rows {
  const full = (s: string) => /[^. ]/.test(s), top = rows.findIndex(full); if (top < 0) return [];
  let end = rows.length; while (!full(rows[end - 1]!)) end--;
  const body = rows.slice(top, end), left = Math.min(...body.filter(full).map((s) => s.search(/[^. ]/))), right = Math.max(...body.map((s) => s.replace(/[. ]+$/, '').length));
  return body.map((s) => s.padEnd(right, '.').slice(left, right));
}

/** One drawing of a clip. It stays for `hold` drawings (default 1). */
export interface Cel<P> { pose: P; hold?: number; /** What happens when it comes on: 'step', 'land'. */ on?: string }
export interface Clip<P> {
  cels: readonly Cel<P>[];
  /** The cel that the clip goes back to at its end: 0 repeats it all, 3 plays three cels once and repeats the rest.
   *  Without it the last cel stays. */
  loop?: number;
  /** Drawings a second (default 12). */
  fps?: number;
}
/** A moment of a clip: the cel `i`, and `n`, the count of cels since the start (it goes on through the loops). */
export interface Moment<P> { cel: Cel<P>; i: number; n: number; /** Seconds since this cel came on. */ since: number }

const holdOf = (c: Cel<unknown>) => c.hold ?? 1;
/** The length of the cels from `from` on, in drawings. */
export const drawings = (clip: Clip<unknown>, from = 0): number => clip.cels.slice(from).reduce((s, c) => s + holdOf(c), 0);

/** The cel number `n` of a clip, where `n` goes on through the loops. */
export function celAt<P>(clip: Clip<P>, n: number): Cel<P> {
  const len = clip.cels.length; if (n < len) return clip.cels[Math.max(0, n)]!;
  return clip.loop === undefined ? clip.cels[len - 1]! : clip.cels[clip.loop + ((n - clip.loop) % (len - clip.loop))]!;
}
/** What a clip shows `t` seconds after its start. */
export function momentOf<P>(clip: Clip<P>, t: number, fps = clip.fps ?? 12): Moment<P> {
  // (the small part keeps a time that falls on a drawing on that drawing)
  let d = Math.max(0, t * fps + 1e-6), base = 0; const len = clip.cels.length, all = drawings(clip);
  if (d >= all) {
    if (clip.loop === undefined) return { cel: clip.cels[len - 1]!, i: len - 1, n: len - 1, since: (d - all + holdOf(clip.cels[len - 1]!)) / fps };
    const lap = drawings(clip, clip.loop), laps = Math.floor((d - all) / lap) + 1; d -= laps * lap; base = laps * (len - clip.loop);
  }
  let i = 0; while (i < len - 1 && d >= holdOf(clip.cels[i]!)) d -= holdOf(clip.cels[i++]!);
  return { cel: clip.cels[i]!, i, n: base + i, since: d / fps };
}
/** The drawings a second that make the cels marked `on` fall one on each beat of `beat` seconds: feet that walk in time.
 *  The steps are evenly spaced only if the holds between them are. */
export function onBeat(clip: Clip<unknown>, beat: number, on = 'step'): number {
  const from = clip.loop ?? 0, hits = clip.cels.slice(from).filter((c) => c.on === on).length;
  if (!hits) throw new Error(`onBeat: no cel of the clip has on: '${on}'`);
  return drawings(clip, from) / (hits * beat);
}
/** How far the figure went by cel `n`, when `step(from, to)` is the way between two cels. */
export function travel<P>(clip: Clip<P>, n: number, step: (from: P, to: P) => number): number {
  const len = clip.cels.length, one = (k: number) => step(celAt(clip, k).pose, celAt(clip, k + 1).pose); let sum = 0;
  if (clip.loop !== undefined && n > len) { const lap = len - clip.loop, laps = Math.floor((n - clip.loop) / lap); let l = 0; for (let k = clip.loop; k < len; k++) l += one(k); sum += l * laps; n -= lap * laps; }
  for (let k = 0; k < n; k++) sum += one(k);
  return sum;
}
/** Something loose on a figure, such as a ribbon: where it hangs now, in whole dots from its rest. `at(k)` is where the
 *  figure was `k` drawings ago. The loose part is `late` drawings behind, `give` of the way, at most `max` dots. */
export function trail(at: (ago: number) => Dot, late = 1, give = 1, max = 2): Dot {
  const [x, y] = at(0), [a, b] = at(late), lim = (v: number) => Math.max(-max, Math.min(max, Math.trunc(v * give))) + 0;
  return [lim(a - x), lim(b - y)];
}
