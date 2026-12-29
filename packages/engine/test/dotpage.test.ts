import { expect, test } from 'bun:test';
import { DotPage, abgr, blend, dither, mix } from '../src/dotpage';

test('a colour is packed as an ImageData holds it', () => {
  expect([...new Uint8Array(new Uint32Array([abgr('#12abfe')]).buffer)]).toEqual([0x12, 0xab, 0xfe, 255]);
});

test('mix and blend reach both ends and meet in the middle', () => {
  expect([mix('#102030', '#f0e0d0', 0), mix('#102030', '#f0e0d0', 0.5), mix('#102030', '#f0e0d0', 2)]).toEqual(['#102030', '#808080', '#f0e0d0']);
  const a = abgr('#102030'), b = abgr('#f0e0d0');
  expect([blend(a, b, 0), blend(a, b, 16), blend(a, b, 32)]).toEqual([a, abgr('#808080'), b]);
});

test('dither fills the share of each 4 x 4 square', () => {
  const full = (k: number) => Array.from({ length: 16 }, (_, i) => dither(20 + (i & 3), 8 + (i >> 2), k)).filter(Boolean).length;
  expect([full(0), full(0.25), full(0.5), full(1)]).toEqual([0, 4, 8, 16]);
});

test('within moves the corner, cuts at each nested box, and lets go after it', () => {
  const p = new DotPage(12, 8), red = abgr('#ff0000');
  p.within(2, 1, 6, 5, () => p.within(4, 2, 9, 9, () => p.rect(-5, -5, 40, 40, '#ff0000')));
  const at = [...p.dots].flatMap((v, i) => (v === red ? [`${i % 12},${Math.floor(i / 12)}`] : []));
  expect(at).toEqual(['6,3', '7,3', '6,4', '7,4', '6,5', '7,5']);
  p.dot(0, 0, '#ff0000');
  expect(p.dots[0]).toBe(red);
});

test('shapes that go over the edge of the page do not come back on the other side', () => {
  const p = new DotPage(8, 4);
  p.rect(6, 1, 10, 1, '#ffffff');
  p.line(-6, 2, 1, 2, '#ffffff');
  p.spr(['ww'], { w: '#ffffff' }, 8, 3);
  expect([...p.dots].map((v) => (v ? 'x' : '.')).join('').match(/.{8}/g)).toEqual(['........', '......xx', 'xx......', '.......x']);
});
