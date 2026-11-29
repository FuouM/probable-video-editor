// The type of igaku on the print sheet (`_print2d.ts`): a sung line that appears glyph by glyph on its syllables and
// its English (`@pve/engine/lyricline` in the sheet faces and inks, on the 24 fps type clock), the lyric strip,
// Dr. Kidori's chat bubble that streams, a large kanji with a depth layer and the ユ！ call.
// Every function is a pure function of song time.
import type { Line } from '@pve/engine/lyrics';
import { springImpulse } from '@pve/engine/util';
import { circle } from '@pve/engine/draw2d';
import { glossLine, sungLine } from '@pve/engine/lyricline';
import { FONT, H, P, W, hold, label, tone } from './_print2d';

export interface SungOpts {
  size?: number;
  font?: keyof typeof FONT;
  weight?: number;
  color?: string;
  /** Glyphs run down the page instead of across. */
  vertical?: boolean;
  /** The line is centred on x (across) or on y (down) instead of starting there. */
  center?: boolean;
  /** Px each glyph sits off the line, seeded (a jagged hand). */
  jitter?: number;
  /** Extra px between glyphs. */
  gap?: number;
  /** Show the whole line at once (a line that stays up after it is sung). */
  all?: boolean;
  /** Where the English of the line goes (`gloss`): over the line (default), under it, or nowhere. */
  en?: 'over' | 'under' | false;
  /** The colour of the English (default the colour of the line). */
  enColor?: string;
}

export interface GlossOpts {
  size?: number;
  color?: string;
  align?: 'left' | 'center';
  /** The face of the line it follows: the serif for mincho lines (default), the sans for gothic and mono lines. */
  face?: keyof typeof FONT;
  /** Show every phrase at once. */
  all?: boolean;
  /** Turned 90° (reads down, for a vertical line). */
  down?: boolean;
}

/** The size of the English over or under a sung line of `size` px. */
const glossSize = (size: number) => Math.round(Math.max(26, Math.min(40, size * 0.28)));

/**
 * The English of a sung line (the phrases of the lyric map): the quiet voice under the stamped Japanese. It is set in
 * the Latin of the line's own face, light and a little open, and settles in on the 24 fps type clock (`glossLine`).
 * (x, y) is the baseline start, or the centre.
 */
export function gloss(c: CanvasRenderingContext2D, L: Line, t: number, x: number, y: number, o: GlossOpts = {}) {
  const serif = (o.face ?? 'mincho') === 'mincho';
  glossLine(c, L, t, x, y, { size: o.size ?? 32, family: serif ? FONT.mincho : FONT.gothic, weight: serif ? 600 : 500, color: o.color ?? P.ink, fps: 24, align: o.align, all: o.all, down: o.down });
}

/**
 * A sung line on the sheet: each written glyph appears on its own syllable (24 fps) and lands with a small knock
 * (`sungLine`), then its English over it, under it or beside it (`gloss`). (x, y) is the baseline start, or the centre
 * with `center`.
 */
export function sung(c: CanvasRenderingContext2D, L: Line, t: number, x: number, y: number, o: SungOpts = {}) {
  const size = o.size ?? 96;
  sungLine(c, L, t, x, y, { size, weight: o.weight ?? 900, family: FONT[o.font ?? 'mincho'], color: o.color ?? P.ink, fps: 24, vertical: o.vertical, center: o.center, jitter: o.jitter, gap: o.gap, all: o.all });
  if (o.en === false) return;
  const gs = glossSize(size);
  const go: GlossOpts = { size: gs, color: o.enColor ?? o.color ?? P.ink, all: o.all, align: o.center ? 'center' : 'left', face: o.font ?? 'mincho' };
  if (o.vertical) gloss(c, L, t, x + size * 0.62 + gs * 0.25, o.center ? y : y + size * 0.1, { ...go, down: true });
  else if (o.en === 'under') gloss(c, L, t, x, y + size * 0.16 + gs, go);
  else gloss(c, L, t, x, y - size * 0.96, go);
}

/** The top of the lyric strip (px): the ground that a figure stands on over it. */
export const STRIP_TOP = 870;

/** A lyric strip along the bottom: an ink bar from `top` down, the line in paper (or red) on `base`, its English over
 *  it. */
export function strip(c: CanvasRenderingContext2D, L: Line, t: number, o: { color?: string; size?: number; all?: boolean; top?: number; base?: number } = {}) {
  const top = o.top ?? STRIP_TOP;
  c.fillStyle = P.ink;
  c.fillRect(0, top, W, H - top);
  sung(c, L, t, 70, o.base ?? 1030, { size: o.size ?? 108, color: o.color ?? P.paper, all: o.all });
}

export interface BubbleOpts {
  /** The name on the header strip (default `Dr.キドリ  //  chat`). */
  tag?: string;
  size?: number;
  /** Characters in a line. */
  cols?: number;
  /** Ink window with paper type (on a light ground the window is paper with ink type). */
  dark?: boolean;
  /** The colour of the header strip (default ink, or paper when dark). */
  accent?: string;
  /** The answer is complete: no cursor, the header shows DONE. */
  done?: boolean;
  /** The question that was sent, shown above the answer as a small grey bubble at the right; `askN` of its
   *  characters show (default all). */
  ask?: string;
  askN?: number;
  /** The answer as rows of [key, value] (a table: the key small at the left, the value bold) instead of `text`. */
  pairs?: readonly (readonly [string, string])[];
  /** Where the values of `pairs` start (px from the left edge of the text). */
  keyW?: number;
  /** The window grows with the rows that have streamed in (default: it has the height of the whole answer). */
  grow?: boolean;
  /** While no character of the answer shows, the engine thinks: three dots (default true). */
  think?: boolean;
}

/**
 * Dr. Kidori speaks: the chat window of the engine. A header strip (a loader that spins while the answer streams,
 * then a dot; the name; STREAMING or DONE), an optional question at the right, then the answer: text (wrapped at
 * `cols`) or a table of `pairs`, streamed with a block cursor. `n` is how many characters of the answer show
 * (`streamed`, `said`); while it is 0 the engine thinks (three dots). (x, y) is the top left. Returns its height.
 */
export function bubble(c: CanvasRenderingContext2D, x: number, y: number, w: number, text: string, n: number, t: number, o: BubbleOpts = {}): number {
  const size = o.size ?? 34, pad = 22, head = 42, th = hold(t, 24);
  const bg = o.dark ? P.ink : P.paper, fg = o.dark ? P.paper : P.ink;
  // the rows of the answer: [key, value]; plain text has no key
  const rows: [string, string][] = [];
  if (o.pairs) for (const [k, v] of o.pairs) rows.push([k, v]);
  else {
    const cols = o.cols ?? Math.max(4, Math.floor((w - 2 * pad) / size));
    for (const para of text.split('\n')) for (let i = 0; i < Math.max(1, para.length); i += cols) rows.push(['', para.slice(i, i + cols)]);
  }
  const total = rows.reduce((s, [k, v]) => s + k.length + v.length, 0), done = o.done || n >= total;
  const lh = o.pairs ? Math.max(40, size * 1.6) : size * 1.5;
  // how much of each row shows, and how many rows have started
  let left = n, shown = 0;
  const part = rows.map(([k, v]) => {
    const nk = Math.max(0, Math.min(k.length, left)), nv = Math.max(0, Math.min(v.length, left - k.length));
    if (left > 0) shown++;
    left -= k.length + v.length;
    return [k.slice(0, nk), v.slice(0, nv), left >= 0] as const;
  });
  const qs = Math.max(20, Math.round(size * 0.62)), qh = o.ask ? qs + 22 + 16 : 0;
  const body = (o.grow ? Math.max(1, shown) : rows.length) * lh;
  const h = head + pad + qh + body + pad * 0.6;
  c.save();
  c.fillStyle = fg;
  c.fillRect(x + 8, y + 8, w, h);
  c.fillStyle = bg;
  c.fillRect(x, y, w, h);
  c.lineWidth = 4;
  c.strokeStyle = fg;
  c.strokeRect(x, y, w, h);
  c.fillStyle = o.accent ?? fg;
  c.fillRect(x, y, w, head);
  c.strokeStyle = bg;
  c.fillStyle = bg;
  c.lineCap = 'butt';
  if (done) { circle(c, x + 22, y + head / 2, 7); c.fill(); }
  else { const sp = hold(t, 15) * 7; c.beginPath(); c.arc(x + 22, y + head / 2, 9, sp, sp + Math.PI * 1.4); c.stroke(); }
  c.restore();
  label(c, o.tag ?? 'Dr.キドリ  //  chat', x + 44, y + 29, { size: 22, font: 'mono', color: bg });
  if (w > 420) label(c, done ? 'DONE' : 'STREAMING', x + w - 16, y + 29, { size: 18, font: 'mono', align: 'right', color: bg });
  // the question
  if (o.ask) {
    const qn = o.askN ?? o.ask.length, qw = Math.min(w - 2 * pad, o.ask.length * qs + 28), qx = x + w - pad - qw, qy = y + head + pad;
    c.fillStyle = o.dark ? tone(0.3) : tone(0.82);
    c.fillRect(qx, qy, qw, qs + 22);
    label(c, o.ask.slice(0, qn), qx + 14, qy + qs + 6, { size: qs, font: 'gothic', weight: 700, color: fg });
  }
  // the answer: three dots while the engine thinks, then the rows
  const top = y + head + pad + qh;
  if (n <= 0 && !done) {
    if (o.think !== false) {
      for (let i = 0; i < 3; i++) {
        c.fillStyle = Math.floor(th * 8 + 3 - i) % 3 === 0 ? fg : tone(o.dark ? 0.4 : 0.6);
        c.fillRect(x + pad + i * 20, top + lh / 2 - 6, 12, 12);
      }
    }
    return h;
  }
  const cursor = !done && Math.floor(th * 4) % 2 === 0, kw = o.pairs ? (o.keyW ?? 150) : 0;
  part.forEach(([k, v, full], i) => {
    if (i >= shown) return;
    const base = top + i * lh + (lh + size * 0.72) / 2, last = i === shown - 1;
    if (k) label(c, k, x + pad, base - 2, { size: Math.round(size * 0.76), font: 'mono', color: fg });
    label(c, v + (last && cursor ? '▌' : ''), x + pad + kw, base, { size, font: 'gothic', weight: 700, color: fg });
    if (o.pairs && full && i < rows.length - 1) {
      c.fillStyle = tone(o.dark ? 0.35 : 0.7);
      c.fillRect(x + pad, top + (i + 1) * lh - 1, w - 2 * pad, 2);
    }
  });
  return h;
}

/** A large glyph with a depth layer: the same glyph in `shade`, pushed `depth` px down and right, behind it. */
export function kanji(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, o: { color?: string; shade?: string | null; depth?: number; font?: keyof typeof FONT; weight?: number; rot?: number; align?: CanvasTextAlign } = {}) {
  const base = { size, font: o.font ?? 'mincho', weight: o.weight ?? 900, align: o.align ?? ('center' as CanvasTextAlign), rot: o.rot };
  const d = o.depth ?? size * 0.035;
  if (o.shade !== null) label(c, text, x + d, y + d, { ...base, color: o.shade ?? P.ink });
  label(c, text, x, y, { ...base, color: o.color ?? P.red });
}

/** The ユ！ call at (x, y), `age` s after it sounds: in heavy gothic with a depth layer, knocked up `bounce` px. */
export function shout(c: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, o: { color: string; shade: string; depth: number; bounce?: number }) {
  kanji(c, 'ユ！', x, y - springImpulse(age, 6, 0.45) * (o.bounce ?? 30), size, { color: o.color, shade: o.shade, depth: o.depth, font: 'gothic' });
}
