import { expect, test } from 'bun:test';
import { straighten } from '../src/figure/oncanvas';

test('premultiplied pixels become straight alpha: full and empty ones stay, a soft one keeps its colour', () => {
  const px = new Uint8Array([10, 20, 30, 255, 0, 0, 0, 0, 64, 32, 0, 128, 3, 2, 1, 2]);
  straighten(px);
  expect([...px]).toEqual([10, 20, 30, 255, 0, 0, 0, 0, 128, 64, 0, 128, 255, 255, 128, 2]);
});
