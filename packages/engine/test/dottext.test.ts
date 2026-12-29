// A page of dots as text (`dottext`): what comes out can go back into a scene.
import { expect, test } from 'bun:test';
import { DotPage } from '../src/dotpage';
import { letters, ruled, tones } from '../src/dottext';

const page = () => { const p = new DotPage(9, 6); p.rect(1, 1, 7, 4, '#1a1230'); p.rect(2, 2, 5, 2, '#a8704c'); p.dot(3, 2, '#fff0d8'); return p; };
test('letters are a drawing that gives the same dots', () => {
  const p = page(), { rows, inks } = letters(p), q = new DotPage(9, 6); q.spr(rows, inks, 4.5, 5);
  expect([...q.dots]).toEqual([...p.dots]); expect(rows[0]).toBe('.........');
});
test('too many colours go to the nearest one, and an empty dot stays empty', () => {
  const p = page(); p.dot(4, 2, '#a8704d'); const { rows, inks, colours } = letters(p, 3);
  expect(colours).toBe(4); expect(Object.keys(inks).length).toBe(3); expect(rows[2]![4]).toBe(rows[2]![5]!); expect(Object.values(inks)).toContain('#fff0d8'); expect(rows[0]).toBe('.........');
});
test('a colour keeps its letter in the next picture', () => {
  const a = letters(page()), p = page(); p.rect(0, 0, 9, 6, '#4c98b8'); p.dot(0, 0, '#a8704c'); const b = letters(p, 24, a.inks), of = (l: Record<string, string>, c: string) => Object.keys(l).find((k) => l[k] === c);
  expect(of(b.inks, '#a8704c')).toBe(of(a.inks, '#a8704c')!); expect(Object.keys(a.inks)).not.toContain(of(b.inks, '#4c98b8')!);
});
test('tones go from dark to bright, and the ruler counts from the corner', () => {
  const p = new DotPage(8, 2); p.fill('#000000'); p.rect(4, 0, 4, 2, '#ffffff'); expect(tones(p, 1)).toEqual(['    @@@@']);
  expect(ruled(['ab', 'cd'], 19, 8)).toBe('   20\n  90\n8 ab\n9 cd');
});
