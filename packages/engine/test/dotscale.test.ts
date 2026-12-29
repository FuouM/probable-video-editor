// A picture of dots in another size keeps its colours and its thin lines (`dotscale`).
import { expect, test } from 'bun:test';
import { DotPage, abgr } from '../src/dotpage';
import { DotShrink, HalfDots, finer, reduced } from '../src/dotscale';

const page = () => { const p = new DotPage(24, 18); p.fill('#101830'); p.rect(3, 3, 9, 8, '#f0b04c'); p.rect(17, 0, 1, 18, '#ffffff'); return p; };
test('a smaller picture has only colours of the large one, and a line of one dot is still one dot', () => {
  const p = page(), small = new DotShrink(24, 18, 12, 9).of(p.dots), all = new Set(p.dots);
  expect([...small].every((v) => all.has(v))).toBe(true);
  for (let y = 0; y < 9; y++) expect([...small.subarray(y * 12, y * 12 + 12)].filter((v) => v === abgr('#ffffff')).length).toBe(1);
});
test('only what is new is made again, and the result is that of a new one', () => {
  const p = page(), s = new DotShrink(24, 18, 15, 11); s.of(p.dots); p.rect(5, 9, 6, 6, '#4c78b8'); p.dot(20, 4, '#e8848c');
  expect([...s.of(p.dots)]).toEqual([...new DotShrink(24, 18, 15, 11).of(p.dots)]);
});
test('a dot to keep is not lost in a view, and a place of one colour has it', () => {
  const p = page(), keep = new Uint8Array(24 * 18), at = 14 * 24 + 6; p.dot(6, 14, '#ff0000'); keep[at] = 1;
  expect(reduced(p.dots, 24, 18, 6.5, 14.5, 3, keep)).toBe(abgr('#ff0000')); expect(reduced(p.dots, 24, 18, 7, 7, 2, keep)).toBe(abgr('#f0b04c'));
});
test('finer keeps the corner of a box and cuts the steps of a slant', () => {
  const p = new DotPage(8, 8), out = new Uint32Array(256); p.fill('#000000'); p.rect(2, 2, 4, 4, '#ffffff'); finer(p.dots, 8, 8, out); expect(out.filter((v) => v === abgr('#ffffff')).length).toBe(64);
  p.fill('#000000'); for (let i = 0; i < 8; i++) p.rect(0, i, i + 1, 1, '#ffffff'); finer(p.dots, 8, 8, out); expect(out.filter((v) => v === abgr('#ffffff')).length).not.toBe(144);
});
test('half dots take what is new on the page, and give their picture back', () => {
  const p = page(), half = new HalfDots(24, 18), red = abgr('#ff0000'); half.all(p.dots); half.rect(9, 9, 3, 3, red); half.coarse(p.dots); expect(p.dots[5 * 24 + 5]).toBe(red);
  p.dot(0, 0, '#00ff00'); half.flush(p.dots); expect([0, 1, 48, 49].map((q) => half.dots[q])).toEqual(Array(4).fill(abgr('#00ff00'))); expect(half.dots[9 * 48 + 9]).toBe(red);
});
