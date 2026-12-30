// The parrot's ear: a character bigram over the written Japanese of the song's 74 lyric lines, interpolated
// with the unigram by Witten-Bell (a context seen n times with T distinct followers keeps n / (n + T) of its
// own counts and gives the rest to the unigram). Every probability on the plate comes from here.

import type { Lyrics } from '@pve/engine/lyrics';

/** Punctuation and quotes are not glyphs of the language: they are left out of the counts. */
const PUNCT = /[「」『』"'？！?!、。…・\s]/g;
export const clean = (s: string) => s.replace(PUNCT, '');
/** The context of the first glyph of a line. */
export const START = '^';

export interface Cand { ch: string; p: number }

export class Bigram {
  /** The model of the whole song: its written lines. */
  static of(L: Lyrics): Bigram {
    return new Bigram(L.lines.map((l) => {
      if (!l.written) throw new Error(`line ${l.i} has no written form`);
      return l.written.jp;
    }));
  }
  private uni = new Map<string, number>();
  private bi = new Map<string, Map<string, number>>();
  private n = 0;
  /** The distributions asked for so far, by context: the plate asks for the same contexts again and again. */
  private dist = new Map<string, Cand[]>();
  private pOf = new Map<string, Map<string, number>>();

  constructor(lines: string[]) {
    for (const l of lines) {
      let prev = START;
      for (const ch of clean(l)) {
        this.uni.set(ch, (this.uni.get(ch) ?? 0) + 1);
        let m = this.bi.get(prev);
        if (!m) this.bi.set(prev, (m = new Map()));
        m.set(ch, (m.get(ch) ?? 0) + 1);
        this.n++;
        prev = ch;
      }
    }
  }

  /** The distribution of the glyph after `prev` over the whole vocabulary, most probable first (sums to 1). The
   *  array is shared between callers: read it, do not change it. */
  next(prev: string): readonly Cand[] {
    const hit = this.dist.get(prev);
    if (hit) return hit;
    const m = this.bi.get(prev);
    let tot = 0;
    if (m) for (const v of m.values()) tot += v;
    const lam = m ? tot / (tot + m.size) : 0;
    const out: Cand[] = [];
    const ps = new Map<string, number>();
    for (const [ch, u] of this.uni) {
      const pu = u / this.n;
      const pb = m ? (m.get(ch) ?? 0) / tot : 0;
      const p = lam * pb + (1 - lam) * pu;
      out.push({ ch, p });
      ps.set(ch, p);
    }
    out.sort((a, b) => b.p - a.p || (a.ch < b.ch ? -1 : 1));
    this.dist.set(prev, out);
    this.pOf.set(prev, ps);
    return out;
  }

  /** p of the glyph string `s` after `prev`: the chain of its glyphs (0 when a glyph is unseen). */
  seq(prev: string, s: string): number {
    let p = 1;
    for (const ch of clean(s)) {
      if (!this.pOf.has(prev)) this.next(prev);
      p *= this.pOf.get(prev)!.get(ch) ?? 0;
      prev = ch;
    }
    return p;
  }
}
