// What vanishes, blinks or jumps in one frame of a page of dots (`dotpops`).
import { expect, test } from 'bun:test';
import { DotPage } from '../src/dotpage';
import { findPops, popReport, type PopRun } from '../src/dotpops';

const W = 160, H = 100, times = Array.from({ length: 60 }, (_, i) => i / 60);
/** Runs a scene that draws each frame `n`. This file is the scene. */
const run = (draw: (p: DotPage, n: number) => void, more: Partial<PopRun> = {}) => findPops({ times, w: W, h: H, scenes: /[\\/]test[\\/]/, roll: async (all, got, starts) => { const p = new DotPage(W, H); starts(p); all.forEach((t, n) => { p.fill('#101830'); draw(p, n); got(p.dots, t, false); }); }, ...more });
const kinds = async (...a: Parameters<typeof run>) => (await run(...a)).pops.filter((p) => p.kind !== 'jump').map((p) => `${p.kind} ${Math.round(p.t * 60)}`);

test('a thing that moves and goes out at the edge is no fault', async () => { expect(await kinds((p, n) => p.rect(20 + n * 3, 40, 10, 10, '#f0b04c'))).toEqual([]); });
test('a thing that is away for one frame is gone, with its line', async () => {
  const { pops } = await run((p, n) => { if (n !== 30) p.rect(60, 40, 12, 12, '#f0b04c'); }), gone = pops.find((p) => p.kind === 'gone')!;
  expect(gone).toMatchObject({ frames: 1, dots: 144 }); expect(Math.round(gone.t * 60)).toBe(30); expect(gone.by).toStartWith('dotpops.test.ts:');
});
test('a thing that stops in the middle vanished, and one that is there once is found', async () => {
  expect(await kinds((p, n) => { if (n < 25) p.rect(60, 40, 12, 12, '#f0b04c'); })).toEqual(['vanished 25']);
  expect(await kinds((p, n) => { if (n === 25) p.rect(60, 40, 12, 12, '#f0b04c'); })).toEqual(['once 25']);
});
test('on a hit it is wanted', async () => { const r = await run((p, n) => { if (n < 25) p.rect(60, 40, 12, 12, '#f0b04c'); }, { hits: [25 / 60] }); expect(r.pops.filter((p) => p.kind !== 'jump')).toEqual([]); expect(r.wanted).toBeGreaterThan(0); });
test('dots that are written into the page and jump are found, and a camera is not', async () => {
  const jump = await run((p, n) => { if (n >= 30) p.dots.fill(0xff4cb0f0, 40 * W, 80 * W); }); expect(jump.pops.map((p) => p.kind)).toEqual(['jump']); expect(popReport(jump)).toContain('jumps');
  expect((await run((p, n) => { for (let i = 0; i < 90; i++) p.rect(((i * 37) % 400) - n * 2, (i * 53) % H, 7, 5, i % 2 ? '#f0b04c' : '#4c78b8'); })).pops.filter((p) => p.kind === 'jump')).toEqual([]);
});
