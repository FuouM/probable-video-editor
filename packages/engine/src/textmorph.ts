// A line that turns into the next one: the characters that both lines share glide to their new places, the rest of the old
// line melts down and blurs, and the new characters condense out of a blur. Lyrics repeat themselves, so neighbouring lines
// often share half of their characters: a cut throws that away, and a fade hides it.
//
// API
//   matchText(a, b)      -> TextMorph: which characters of two texts of `setType` (typeset.ts) are the same ones. Make it in init.
//   addMorph(batch, m, { from, to, color, p, out })
//                        adds the picture on the way to a GlyphBatch made with { blur: true }. p = 0 is the old line, 1 the new one.
// With `p` on the sung times, each character leaves for the new line on its own syllable: `p: sungAt(starts, f.t, 0.35, 0.1)`.
// A frame is a pure function of `p`, so the morph can run backwards, stop or start again.
import type { GlyphBatch } from './hbtext';
import { posed, progressOf, type Progress, type SetGlyph, type SetText } from './typeset';
import { ease, lerp } from './util';

export interface TextMorph {
  a: SetText;
  b: SetText;
  /** The characters of both lines, with their places in each. */
  kept: readonly (readonly [from: SetGlyph, to: SetGlyph])[];
  /** The characters of the old line alone, and those of the new one. */
  gone: readonly SetGlyph[];
  fresh: readonly SetGlyph[];
}

/**
 * Pairs the characters of two texts. The longest run of characters in the same order comes first, so the line moves as one
 * and its characters do not cross. Then a character left over takes the nearest one of its kind (`cross: false` leaves it).
 */
export function matchText(a: SetText, b: SetText, o: { cross?: boolean } = {}): TextMorph {
  const A = a.glyphs.filter((g) => g.ch.trim()), B = b.glyphs.filter((g) => g.ch.trim()), n = A.length, m = B.length;
  // best[i][j]: the score of A from i on and B from j on. A pair counts 1, and a little more when it goes on from the last one
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), run = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    const same = A[i]!.ch === B[j]!.ch, pair = same ? 1 + best[i + 1]![j + 1]! + (run[i + 1]![j + 1]! ? 0.01 : 0) : 0;
    best[i]![j] = Math.max(pair, best[i + 1]![j]!, best[i]![j + 1]!);
    run[i]![j] = same && pair >= best[i]![j]! ? run[i + 1]![j + 1]! + 1 : 0;
  }
  const kept: [SetGlyph, SetGlyph][] = [], usedA = new Set<SetGlyph>(), usedB = new Set<SetGlyph>();
  const take = (p: SetGlyph, q: SetGlyph) => { kept.push([p, q]); usedA.add(p); usedB.add(q); };
  for (let i = 0, j = 0; i < n && j < m;) {
    if (run[i]![j]!) take(A[i++]!, B[j++]!);
    else if (best[i + 1]![j]! >= best[i]![j + 1]!) i++;
    else j++;
  }
  if (o.cross !== false) for (const q of B) {
    if (usedB.has(q)) continue;
    const near = A.filter((p) => !usedA.has(p) && p.ch === q.ch).sort((x, y) => Math.abs(x.k - q.k) - Math.abs(y.k - q.k))[0];
    if (near) take(near, q);
  }
  return { a, b, kept: kept.sort((x, y) => x[1].k - y[1].k), gone: A.filter((g) => !usedA.has(g)), fresh: B.filter((g) => !usedB.has(g)) };
}

export interface AddMorphOpts {
  /** Where the origin of each text stands (px). `to` defaults to `from`. */
  from: readonly [x: number, y: number];
  to?: readonly [x: number, y: number];
  color: [number, number, number];
  /** The colour of the old line (default `color`). */
  fromColor?: [number, number, number];
  alpha?: number;
  /** How far each character of the new line is there: 0 the old picture, 1 its place in the new line. */
  p: Progress;
  /** How far each character that only the old line has is gone (default: `p` as a number, or `p` of the first new character). */
  out?: Progress;
  /** The path of a shared character (default `ease.inOutCubic`). */
  glide?: (t: number) => number;
  /** The blur of a character at its softest, in em (default 0.14, 0 for none). */
  soften?: number;
}

/** Adds a morph to a batch. At p = 0 and p = 1 it is the old and the new text, as `addSet` draws them. */
export function addMorph(batch: GlyphBatch, morph: TextMorph, o: AddMorphOpts) {
  const { a, b } = morph, fa = a.font, fb = b.font;
  if (!fa || !fb) throw new Error('addMorph: the texts must be set in an HbFont (setType)');
  const [ax, ay] = o.from, [bx, by] = o.to ?? o.from, alpha = o.alpha ?? 1, soft = o.soften ?? 0.14, glide = o.glide ?? ease.inOutCubic;
  const color = o.color, old = o.fromColor ?? color, first = b.glyphs[0];
  const out = o.out ?? (typeof o.p === 'number' || !first ? o.p : progressOf(o.p, first));
  for (const g of morph.gone) {
    // it swells, runs down the page and goes out of focus
    const e = ease.inOutCubic(progressOf(out, g));
    if (e < 1) batch.add(batch.atlas.ref(fa, g.gid, a.vars), { ...posed(g, ax, ay, { dy: e * g.size * 0.45, sx: 1 + e * 0.12, sy: 1 + e * 0.6 }), color: old, alpha: alpha * (1 - e) ** 1.4, blur: e * g.size * soft });
  }
  for (const [from, to] of morph.kept) {
    const p = progressOf(o.p, to), e = glide(p), k = lerp(from.size / to.size, 1, e);
    const at = posed(to, bx, by, { dx: (1 - e) * (ax + from.cx - bx - to.cx), dy: (1 - e) * (ay + from.cy - by - to.cy), sx: k, sy: k });
    batch.add(batch.atlas.ref(fb, to.gid, b.vars), { ...at, color: [0, 1, 2].map((i) => lerp(old[i]!, color[i]!, p)) as [number, number, number], alpha });
  }
  for (const g of morph.fresh) {
    const e = ease.inOutCubic(progressOf(o.p, g)), u = 1 - e;
    if (e > 0) batch.add(batch.atlas.ref(fb, g.gid, b.vars), { ...posed(g, bx, by, { dy: -u * g.size * 0.3, sx: 1 + u * 0.1, sy: 1 + u * 0.4 }), color, alpha: alpha * e, blur: u * g.size * soft });
  }
}
