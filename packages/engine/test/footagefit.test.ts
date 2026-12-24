import { expect, test } from 'bun:test';
import { framesOver, runsOf } from '../src/footagefit';
import { Footage, repeatFrame, type IntraIndex } from '../src/footage';

test('runsOf: sorted runs without gaps', () => {
  expect(runsOf([5, 3, 4, 9, 10, 1, 4])).toEqual([[1, 1], [3, 3], [9, 2]]);
  expect(runsOf([])).toEqual([]);
});

test('framesOver: every frame of the clip, over loops and jumps', () => {
  const loop = (t: number) => 30 + repeatFrame(Math.floor(t * 30 + 1e-6), 45, 'loop');
  expect(runsOf(framesOver(loop, 0, 10))).toEqual([[30, 45]]);
  // a jump on each half second that shows two frames each time
  const cut = (t: number) => Math.floor(t * 2) * 100 + (t % 0.5 < 0.25 ? 0 : 1);
  expect(runsOf(framesOver(cut, 0, 1.49))).toEqual([[0, 2], [100, 2], [200, 2]]);
});

test('a pack with parts keeps the frame numbers of the file, and gives the nearest frame for one that it misses', () => {
  const parts: [number, number][] = [[10, 3], [50, 2]];
  const index: IntraIndex = { v: 1, codec: 'avc1.640028', width: 2, height: 2, fps: [30, 1], gop: 15, matrix: 'bt709', range: 'tv', parts, total: 100, frames: Array.from({ length: 5 }, (_, i) => [i, 1, i * 1000]) };
  const f = new Footage(index, async (_, n) => new Uint8Array(n), 'test');
  expect(f.count).toBe(100);
  expect([10, 12, 50, 51].map((i) => f.packed(i))).toEqual([0, 2, 3, 4]);
  const errors: unknown[] = [], real = console.error;
  console.error = (e) => { errors.push(e); };
  try {
    expect([0, 14, 45, 99].map((i) => f.packed(i))).toEqual([0, 2, 3, 4]);
  } finally {
    console.error = real;
  }
  expect(errors.length).toBe(1);
});
