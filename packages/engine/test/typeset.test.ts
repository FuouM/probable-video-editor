import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Hb, type GlyphBatch, type GlyphOpts, type HbFont, addText } from '../src/hbtext.ts';
import type { Line } from '../src/lyrics.ts';
import { addSet, charStarts, particlesOf, posed, progressOf, setType, setType2d, sungAt, type SetText } from '../src/typeset.ts';

const ROOT = path.join(import.meta.dir, '../../..');
let jp: HbFont, latin: HbFont;

beforeAll(async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync(path.join(ROOT, 'app/public/hb/pve-hb.wasm')), {});
  const e = instance.exports as unknown as ConstructorParameters<typeof Hb>[0];
  e._initialize();
  const hb = new Hb(e), type = path.join(ROOT, 'projects/igaku/video/assets/type');
  jp = hb.open(new Uint8Array(readFileSync(path.join(type, 'NotoSansJP-wght.ttf'))));
  latin = hb.open(new Uint8Array(readFileSync(path.join(type, 'NotoSans-wght.ttf'))));
});

/** A batch that only remembers what was added. */
function recorder() {
  const added: (GlyphOpts & { gid: number })[] = [];
  const batch = { atlas: { ref: (_: HbFont, gid: number) => ({ loc: 0, gid }) }, add: (r: { gid: number }, o: GlyphOpts) => added.push({ ...o, gid: r.gid }) };
  return { added, batch: batch as unknown as GlyphBatch };
}
const sizes = (s: SetText) => Object.fromEntries(s.glyphs.map((g) => [g.ch, +(g.size / s.size).toFixed(2)]));
/** The white between the ink of two neighbours (em of the setting). */
const white = (s: SetText, k: number) => {
  const a = s.glyphs[k]!, b = s.glyphs[k + 1]!, ea = jp.extents(a.gid, s.vars), eb = jp.extents(b.gid, s.vars);
  return (b.x + (eb.x0 / jp.upem) * b.size - a.x - (ea.x1 / jp.upem) * a.size) / s.size;
};

describe('a plain setting', () => {
  it('stands where addText draws', () => {
    for (const [font, text, o] of [
      [latin, 'AVATAR To Yo, fly', { tracking: 3, align: 'center' }], [jp, '生き延びてしまったんだ!!', { align: 'right' }],
      [jp, '嘘に「診え」てクルゥー。', { dir: 'ttb' }], [jp, '嘘に診えて', { dir: 'ttb', align: 'center', tracking: 4 }],
    ] as const) {
      const a = recorder(), b = recorder(), at = { x: 300, y: 200, size: 64, color: [1, 1, 1] as [number, number, number], vars: { wght: 700 } };
      addText(a.batch, font, text, { ...at, ...o });
      addSet(b.batch, setType(font, text, { size: 64, vars: at.vars, ...o }), at);
      expect(b.added.length).toBe(a.added.length);
      a.added.forEach((g, i) => {
        const h = b.added[i]!;
        expect(h.gid).toBe(g.gid);
        expect(h.x).toBeCloseTo(g.x, 4);
        expect(h.y).toBeCloseTo(g.y, 4);
        expect(h.size).toBe(g.size);
      });
    }
  });
});

describe('the hand rules', () => {
  it('make a particle smaller and the first character larger', () => {
    expect(sizes(setType(jp, '偽が権利を取った', { size: 100, rules: true }))).toEqual({ 偽: 1.18, が: 0.78, 権: 1, 利: 1, を: 0.78, 取: 1, っ: 1, た: 1 });
  });
  it('leave kana inside a word alone', () => {
    const s = sizes(setType(jp, '無くなってほしい', { size: 100, rules: { head: 1 } }));
    expect(Object.values(s).every((f) => f === 1)).toBe(true);
  });
  it('leave a line of two characters, and one of particles alone', () => {
    expect(sizes(setType(jp, '次期', { size: 100, rules: true }))).toEqual({ 次: 1, 期: 1 });
    expect(sizes(setType(jp, 'には', { size: 100, rules: true }))).toEqual({ に: 1, は: 1 });
  });
  it('take the particles that the lyric names', () => {
    expect(sizes(setType(jp, '何処にも無い', { size: 100, rules: true, particles: new Set([2, 3]) }))).toMatchObject({ に: 0.78, も: 0.78 });
  });
  it('bring kana together, and never let the ink touch', () => {
    const text = '無くなってほしいユメ', plain = setType(jp, text, { size: 100, vars: { wght: 900 } }), set = setType(jp, text, { size: 100, vars: { wght: 900 }, rules: { head: 1 } });
    expect(set.w).toBeLessThan(plain.w * 0.95);
    for (let k = 0; k + 1 < set.glyphs.length; k++) expect(white(set, k)).toBeGreaterThan(Math.min(0.049, white(plain, k) - 1e-6));
  });
  it('open a gap between Latin and Japanese, and none after a space or a mark', () => {
    const r = { kana: 0, latin: 1, head: 1, particle: 1 }, w = (t: string, rules: boolean) => setType(jp, t, { size: 100, rules: rules && r }).w;
    expect(w('愛AI愛', true) - w('愛AI愛', false)).toBeCloseTo(40, 3);
    expect(w('愛 AI!!', true)).toBeCloseTo(w('愛 AI!!', false), 3);
  });
  it('work down the page: the columns stay on their axis', () => {
    const s = setType(jp, '偽が権利を取った', { size: 100, rules: true, dir: 'ttb' });
    expect(s.glyphs.every((g) => g.cx === 0)).toBe(true);
    expect(s.glyphs.map((g) => g.cy)).toEqual(s.glyphs.map((g) => g.cy).sort((a, b) => a - b));
  });
});

describe('lines', () => {
  it('break at a newline and at the widest line, with the index of each character in the whole text', () => {
    const text = '生き延びてしまった\n本心だと思った', s = setType(jp, text, { size: 50, max: 300, rules: true });
    expect(s.lines).toBeGreaterThan(2);
    expect(s.w).toBeLessThanOrEqual(310);
    expect(s.glyphs.every((g) => text[g.i] === g.ch)).toBe(true);
    expect(s.glyphs.map((g) => g.ch).join('')).toBe(text.replace('\n', ''));
  });
  it('set an empty text', () => {
    expect(setType(jp, '', { size: 50, rules: true })).toMatchObject({ glyphs: [], w: 0 });
  });
});

describe('Canvas2D', () => {
  // 0.5 em a Latin letter, 1 em a Japanese one, and a kern of -0.1 em for the pair AV
  const ctx = { font: '', measureText: (s: string) => ({ width: [...s].reduce((n, c) => n + (c > '\u2fff' ? 200 : 100), 0) - (s.includes('AV') ? 20 : 0), actualBoundingBoxLeft: -20, actualBoundingBoxRight: 180 }) } as unknown as CanvasRenderingContext2D;
  const o = { size: 100, font: (px: number) => `${px}px X` };
  it('keeps the kerning of the font', () => {
    expect(setType2d(ctx, 'AVA', o).glyphs.map((g) => +g.x.toFixed(3))).toEqual([0, 40, 90]);
  });
  it('follows the same rules', () => {
    expect(sizes(setType2d(ctx, '偽が権利を取った', { ...o, rules: true }))).toMatchObject({ 偽: 1.18, が: 0.78, を: 0.78, 取: 1 });
  });
});

describe('the sung line', () => {
  // kao ga -> カ オ が→ : the third unit is the word `ga`
  const line = {
    i: 0, text: 'kao ga', start: 1, end: 3,
    words: [{ w: 'kao', start: 1, end: 2, syl: [[1, 1.5], [1.5, 2]], sylText: ['ka', 'o'], line: 0, index: 0, gi: 0 }, { w: 'ga', start: 2, end: 3, line: 0, index: 1, gi: 1 }],
    written: { jp: 'カオが→', en: '', phrases: [], ghosts: [], units: [{ glyph: 'カ', from: 0, to: 1, start: 1, end: 1.5 }, { glyph: 'オ', from: 1, to: 2, start: 1.5, end: 2 }, { glyph: 'が→', from: 2, to: 3, start: 2, end: 3 }] },
  } as unknown as Line;
  it('names its particles by its words, and only the kana of them', () => {
    expect([...particlesOf(line)]).toEqual([2]);
    expect([...particlesOf({ ...line, written: undefined })]).toEqual([]);
  });
  it('gives each character the time of its syllable', () => {
    const starts = charStarts(line.written!.units.map((u) => ({ text: u.glyph, start: u.start })));
    expect(starts).toEqual([1, 1.5, 2, 2]);
    const g = setType(jp, 'カオが→', { size: 50 }).glyphs, p = sungAt(starts, 1.75, 0.5);
    expect(g.map((q) => progressOf(p, q))).toEqual([1, 0.5, 0, 0]);
  });
});

it('a pose turns and scales a glyph about its centre', () => {
  const g = setType(jp, '愛', { size: 100 }).glyphs[0]!, p = posed(g, 10, 20, { rot: Math.PI, sx: 2, sy: 2, dx: 5 });
  // the pen is opposite the centre, at twice the distance
  expect(p.x - (10 + g.cx + 5)).toBeCloseTo(-2 * (g.x - g.cx), 6);
  expect(p.y - (20 + g.cy)).toBeCloseTo(-2 * (g.y - g.cy), 6);
  expect(p).toMatchObject({ size: 200, scaleX: 1 });
});
