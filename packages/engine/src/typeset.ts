// Type set glyph by glyph: each character of a text with its size and its place, so that a scene can move, turn or time
// one character without touching the rest. Japanese can be set by hand rules (`rules`): particles smaller, the first
// character larger, kana closer together, a small gap between Latin and Japanese. A plain setting gives each character the
// same box, and a lyric set that way looks typed.
//
// API
//   setType(font, text, { size, rules, ... })   -> SetText. An HbFont of hbtext.ts, across or down (`dir: 'ttb'`).
//   setType2d(c, text, { font, size, rules })   -> SetText. Canvas2D type, across.
//   addSet(batch, set, { x, y, color, each })   draws a SetText of an HbFont with a GlyphBatch.
//   drawSet(c, set, x, y, each)                 draws a SetText of Canvas2D.
//   particlesOf(line)                           -> the characters of a lyric line that are particles, from its words.
//   sungAt(charStarts(writtenParts(line)), t, dur)   -> a Progress: 0 before a character is sung, 1 after `dur` s.
// A SetText has its origin at the start of the first baseline (`align` moves it), in px, y down. Make it once, in init.
import type { GlyphBatch, GlyphOpts, HbFont } from './hbtext';
import { syllables, type Line } from './lyrics';
import { breakLines, type BreakOpts, type TimedText } from './textblock';
import { clamp01 } from './util';

/** One character (or a ligature) at its place. */
export interface SetGlyph {
  ch: string;
  /** Index of its first character in the text (UTF-16), and its index in `glyphs`. */
  i: number;
  k: number;
  line: number;
  /** The pen: where the glyph draws from (px, on the baseline). */
  x: number;
  y: number;
  /** The centre of its box (px): the point to turn and scale it about. */
  cx: number;
  cy: number;
  /** Its length along the line (px), and its size (px per em). */
  w: number;
  size: number;
  /** HbFont settings only: the glyph in the font. */
  gid: number;
}

export interface SetText {
  text: string;
  glyphs: SetGlyph[];
  lines: number;
  /** The longest line (px), and the lines times the leading. In a vertical setting `w` goes down the page. */
  w: number;
  h: number;
  size: number;
  down: boolean;
  font: HbFont | null;
  vars?: Record<string, number>;
  /** The CSS font at a size (px), for Canvas2D. */
  css?: (px: number) => string;
}

/** The rules of a hand-set Japanese line. Sizes are factors, lengths are in em. */
export interface TypeRules {
  /** Size of a particle (は, が, を, ...). */
  particle: number;
  /** Size of the first character. */
  head: number;
  /** Size of Latin letters and figures. */
  latin: number;
  /** How much closer two kana stand. A kana next to another character moves half of it. */
  kana: number;
  /** The gap between Latin and Japanese. */
  gap: number;
  /** The least white between the ink of two characters that the kana rule leaves. */
  white: number;
}

/** The default rules. Change some of them with `rules: { head: 1 }`. */
export const HAND_SET: Readonly<TypeRules> = { particle: 0.78, head: 1.18, latin: 1.06, kana: 0.12, gap: 0.2, white: 0.05 };

const HIRA = /[\u3041-\u3096\u309d\u309e]/, KATA = /[\u30a1-\u30fa\u30fc-\u30fe\u31f0-\u31ff]/;
const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005-\u3007]/, LATIN = /[A-Za-z0-9\u00c0-\u024f]/;
type Kind = 'hira' | 'kata' | 'kanji' | 'latin' | 'space' | 'mark' | '';
const kindOf = (ch: string | undefined): Kind => (!ch ? '' : LATIN.test(ch) ? 'latin' : KANJI.test(ch) ? 'kanji' : KATA.test(ch) ? 'kata' : HIRA.test(ch) ? 'hira' : /\s/.test(ch) ? 'space' : 'mark');
const isKana = (k: Kind) => k === 'hira' || k === 'kata';
const isJp = (k: Kind) => isKana(k) || k === 'kanji';

const PARTICLES = 'はがをにでとのへも';
const PARTICLE_WORDS = new Set(['wa', 'ga', 'o', 'wo', 'ni', 'de', 'to', 'no', 'e', 'he', 'mo']);

/**
 * The characters of a line as written (`line.written.jp`) that are particles, by index. The sung words decide: `kao ga`
 * has a particle, `nagareru` has none. Without a lyric map the set is empty.
 */
export function particlesOf(line: Line): Set<number> {
  const out = new Set<number>(), syls = syllables(line);
  let at = 0;
  for (const u of line.written?.units ?? []) {
    const word = syls[u.from]?.word.w.toLowerCase().replace(/[^a-z]/g, '');
    if (word && PARTICLE_WORDS.has(word)) for (let j = 0; j < u.glyph.length; j++) if (HIRA.test(u.glyph[j]!)) out.add(at + j);
    at += u.glyph.length;
  }
  return out;
}

/** A guess from the letters alone: a particle kana after a word and before the next one (or a mark, or the end). */
function looksParticle(text: string, i: number): boolean {
  const ch = text[i]!, before = text[i - 1];
  if (!before || !PARTICLES.includes(ch) || 'っッー'.includes(before)) return false;
  const a = kindOf(before), b = kindOf(text[i + 1]);
  if (a === 'space' || a === 'mark') return false;
  return ch === 'を' || (b !== 'hira');
}

/** How the rules set each character of `text`: its size factor and the gap before it (em). */
function tune(text: string, r: TypeRules, particles?: ReadonlySet<number>): { f: number; gap: number }[] {
  const out: { f: number; gap: number }[] = [];
  let off = 0;
  for (const par of text.split('\n')) {
    const at = Array.from({ length: par.length }, (_, j) => off + j);
    const body = at.filter((i) => !['space', 'mark'].includes(kindOf(text[i])));
    const small = new Set(body.filter((i) => (particles ? particles.has(i) : looksParticle(text, i))));
    // a line of two characters, or of particles alone, has no small part
    const set = body.length >= 3 && small.size < body.length;
    for (const i of at) {
      const k = kindOf(text[i]), before = i > off ? kindOf(text[i - 1]) : '';
      const f = k === 'latin' ? r.latin : set && small.has(i) ? r.particle : 1;
      const gap = (k === 'latin' && isJp(before)) || (isJp(k) && before === 'latin') ? r.gap : 0;
      out[i] = { f: set && i === body[0] && isJp(k) ? r.head : f, gap };
    }
    off += par.length + 1;
  }
  return out;
}

/** A character before it has a place. Lengths in em: the advance, and the ink from the pen along the line. */
interface Cell { ch: string; i: number; gid: number; adv: number; ox: number; oy: number; ink: readonly [number, number] | null }

export interface SetOpts extends BreakOpts {
  /** Px per em. */
  size: number;
  /** Hand-set Japanese: true for `HAND_SET`, or the rules to change. Default: a plain setting. */
  rules?: boolean | Partial<TypeRules>;
  /** The particles by index (`particlesOf(line)`). Default: a guess from the letters. */
  particles?: ReadonlySet<number>;
  /** Extra px between glyphs. */
  tracking?: number;
  /** Where the origin is on each line (default left, the top of a vertical line). */
  align?: 'left' | 'center' | 'right';
  /** The longest a line can be (px, default: only a newline breaks). `mode` and `lines` are those of `breakLines`. */
  max?: number;
  /** Px from line to line (default 1.3 em). Vertical lines go from right to left. */
  leading?: number;
}

/** Places the cells of each line. `cells(from, to)` gives the characters of `text.slice(from, to)`. */
function place(text: string, o: SetOpts, down: boolean, cells: (from: number, to: number) => Cell[]): Pick<SetText, 'text' | 'glyphs' | 'lines' | 'w' | 'h' | 'size' | 'down'> {
  const rules: TypeRules | null = o.rules ? { ...HAND_SET, ...(o.rules === true ? {} : o.rules) } : null;
  const look = rules && tune(text, rules, o.particles), size = o.size, track = o.tracking ?? 0, lead = o.leading ?? size * 1.3;
  /** The cells of a line with the place of each one from the start of the line (px), and the length of the line. */
  const run = (from: number, to: number) => {
    const cs = cells(from, to), at: number[] = [];
    let pen = 0;
    cs.forEach((c, n) => {
      const f = look?.[c.i]?.f ?? 1, b = cs[n - 1];
      if (b) {
        pen += track;
        if (rules) {
          const fb = look![b.i]!.f, ka = isKana(kindOf(b.ch)), kb = isKana(kindOf(c.ch));
          const close = ((ka ? fb : 0) + (kb ? f : 0)) * rules.kana / 2;
          const white = b.ink && c.ink ? (b.adv - b.ink[1]) * fb + c.ink[0] * f - rules.white : 0;
          pen += (look![c.i]!.gap - Math.max(0, Math.min(close, white))) * size;
        }
      }
      at.push(pen);
      pen += c.adv * f * size;
    });
    return { cs, at, len: pen };
  };
  // the lines, by offset
  const spans: [number, number][] = [];
  let off = 0;
  for (const par of text.split('\n')) {
    if (o.max === undefined) spans.push([off, off + par.length]);
    else {
      let p = off;
      const width = (s: string) => { const a = text.indexOf(s, off); return run(a, a + s.length).len; };
      for (const l of breakLines(par, width, o.max, o)) { const a = text.indexOf(l, p); spans.push([a, (p = a + l.length)]); }
    }
    off += par.length + 1;
  }
  const glyphs: SetGlyph[] = [];
  let w = 0;
  spans.forEach(([from, to], line) => {
    const { cs, at, len } = run(from, to), start = o.align === 'center' ? -len / 2 : o.align === 'right' ? -len : 0;
    w = Math.max(w, len);
    cs.forEach((c, n) => {
      const s = size * (look?.[c.i]?.f ?? 1), run0 = start + at[n]!, l = c.adv * s, across = down ? -line * lead : run0, along = down ? run0 : line * lead;
      glyphs.push({
        ch: c.ch, i: c.i, k: glyphs.length, line, gid: c.gid, size: s, w: l, x: across + c.ox * s, y: along - c.oy * s,
        cx: down ? across : across + l / 2, cy: down ? along + l / 2 : along - 0.38 * s,
      });
    });
  });
  return { text, glyphs, lines: spans.length, w, h: spans.length * lead, size, down };
}

export interface HbSetOpts extends SetOpts {
  vars?: Record<string, number>;
  /** OpenType features (`'palt'` for the proportional kana of a font that has them). */
  features?: string;
  dir?: 'ltr' | 'ttb';
}

/** Sets `text` in an HbFont. Without `rules`, the glyphs stand where `addText` draws them. */
export function setType(font: HbFont, text: string, o: HbSetOpts): SetText {
  const down = o.dir === 'ttb', em = font.upem, inks = new Map<number, readonly [number, number] | null>();
  const body = place(text, o, down, (from, to) => {
    const part = text.slice(from, to), { glyphs } = font.shape(part, o);
    let pen = 0;
    return glyphs.map((g, n): Cell => {
      const adv = (down ? -g.ay : g.ax) / em, ox = (down ? g.x : g.x - pen) / em, oy = (down ? g.y + pen : g.y) / em;
      pen += adv * em;
      let ink = inks.get(g.gid);
      if (ink === undefined && o.rules) {
        const e = font.extents(g.gid, o.vars);
        inks.set(g.gid, (ink = e.x1 <= e.x0 ? null : down ? [-e.y1 / em, -e.y0 / em] : [e.x0 / em, e.x1 / em]));
      }
      const shift = down ? -oy : ox;
      const next = glyphs.slice(n + 1).find((q) => q.cluster > g.cluster)?.cluster ?? part.length;
      return { ch: part.slice(g.cluster, next), i: from + g.cluster, gid: g.gid, adv, ox, oy, ink: ink ? [ink[0] + shift, ink[1] + shift] : null };
    });
  });
  return { ...body, font, vars: o.vars };
}

export interface CanvasSetOpts extends SetOpts {
  /** The CSS font at a size, such as `(px) => font(F.serif(600), px)`. */
  font: (px: number) => string;
}

/** Sets `text` for Canvas2D, across the page. Each character has the kerning of the pair before it. */
export function setType2d(c: CanvasRenderingContext2D, text: string, o: CanvasSetOpts): SetText {
  const was = c.font, px = 200;
  c.font = o.font(px);
  const memo = new Map<string, TextMetrics>(), m = (s: string) => { let r = memo.get(s); if (!r) memo.set(s, (r = c.measureText(s))); return r; };
  const body = place(text, o, false, (from, to) => {
    let i = from, before = '';
    return [...text.slice(from, to)].map((ch): Cell => {
      const q = m(ch), kern = before ? (m(before + ch).width - m(before).width - q.width) / px : 0, at = i;
      i += ch.length;
      before = ch;
      // the kerning is a part of the advance, before the glyph
      return { ch, i: at, gid: -1, adv: q.width / px + kern, ox: kern, oy: 0, ink: /\s/.test(ch) ? null : [kern - q.actualBoundingBoxLeft / px, kern + q.actualBoundingBoxRight / px] };
    });
  });
  c.font = was;
  return { ...body, font: null, css: o.font };
}

/** How far each character has come, 0..1: one number for all of them, or a function of the character. */
export type Progress = number | ((g: SetGlyph) => number);
export const progressOf = (p: Progress, g: SetGlyph) => clamp01(typeof p === 'number' ? p : p(g));

/** The time of each character of a text (s), by index, from its timed parts: `charStarts(writtenParts(line))`. */
export const charStarts = (parts: readonly TimedText[]): number[] => parts.flatMap((p) => Array.from({ length: p.text.length }, () => p.start));

/** A `Progress` on the sung times: a character goes from 0 to 1 in `dur` s. It starts `lead` s before it is sung. */
export const sungAt = (starts: readonly number[], t: number, dur: number, lead = 0): Progress => (g) => (t - (starts[g.i] ?? -Infinity) + lead) / dur;

/** A change of place of a glyph about its centre: px, radians (clockwise), and size factors across and up. */
export interface GlyphPose { dx?: number; dy?: number; rot?: number; sx?: number; sy?: number }

/** The place of a glyph in a pose, for `GlyphBatch.add`. (x, y) is where the origin of its SetText stands. */
export function posed(g: SetGlyph, x: number, y: number, p: GlyphPose = {}): Pick<GlyphOpts, 'x' | 'y' | 'size' | 'rot' | 'scaleX'> {
  const sx = p.sx ?? 1, sy = p.sy ?? 1, rot = p.rot ?? 0, c = Math.cos(rot), s = Math.sin(rot);
  const ux = (g.x - g.cx) * sx, uy = (g.y - g.cy) * sy;
  return { x: x + g.cx + (p.dx ?? 0) + c * ux - s * uy, y: y + g.cy + (p.dy ?? 0) + s * ux + c * uy, size: g.size * sy, rot, scaleX: sx / sy };
}

export interface AddSetOpts {
  /** Where the origin of the SetText stands (px). */
  x: number;
  y: number;
  color: [number, number, number];
  alpha?: number;
  /** Changes a glyph before it is added (see `posed` to turn or scale it), or leaves it out (false). */
  each?: (o: GlyphOpts, g: SetGlyph) => boolean | void;
}

/** Adds the glyphs of a SetText to a 2D batch. */
export function addSet(batch: GlyphBatch, set: SetText, o: AddSetOpts) {
  const font = set.font;
  if (!font) throw new Error('addSet: this text is set for Canvas2D (setType2d). Draw it with drawSet');
  for (const g of set.glyphs) {
    const at: GlyphOpts = { ...posed(g, o.x, o.y), color: o.color, alpha: o.alpha };
    if (o.each?.(at, g) === false) continue;
    batch.add(batch.atlas.ref(font, g.gid, set.vars), at);
  }
}

/** Draws a SetText of `setType2d` with its origin at (x, y), in the fill of the context. `each(g)` runs before a character: change the style for it, or return false to leave it out. */
export function drawSet(c: CanvasRenderingContext2D, set: SetText, x: number, y: number, each?: (g: SetGlyph) => boolean | void) {
  const css = set.css;
  if (!css) throw new Error('drawSet: this text is set in an HbFont (setType). Draw it with addSet');
  c.save();
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.letterSpacing = '0px';
  for (const g of set.glyphs) {
    if (each?.(g) === false) continue;
    c.font = css(g.size);
    c.fillText(g.ch, x + g.x, y + g.y);
  }
  c.restore();
}
