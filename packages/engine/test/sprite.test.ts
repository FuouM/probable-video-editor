import { expect, test } from 'bun:test';
import { Dots, celAt, momentOf, onBeat, quarter, trail, travel, trim, type Clip } from '../src/sprite';

const clip: Clip<number> = { loop: 1, fps: 10, cels: [{ pose: 0, hold: 2 }, { pose: 1, on: 'step' }, { pose: 2, hold: 2 }, { pose: 3, on: 'step' }] };

test('a clip plays its start once and then repeats from its loop', () => {
  const seen = Array.from({ length: 14 }, (_, k) => momentOf(clip, k / 10).cel.pose);
  expect(seen).toEqual([0, 0, 1, 2, 2, 3, 1, 2, 2, 3, 1, 2, 2, 3]);
  expect(momentOf(clip, 0.6).n).toBe(4); expect(celAt(clip, 4).pose).toBe(1);
  const once: Clip<number> = { cels: clip.cels }; expect(momentOf(once, 99).cel.pose).toBe(3);
});
test('onBeat puts each step on a beat', () => {
  const clip: Clip<number> = { loop: 1, cels: [{ pose: 0, hold: 2 }, { pose: 1, on: 'step' }, { pose: 2, hold: 2 }, { pose: 3, on: 'step' }, { pose: 4, hold: 2 }] };
  const fps = onBeat(clip, 0.4), at = [0, 1, 2, 3].map((k) => 2 / fps + k * 0.4);
  for (const t of at) { const m = momentOf(clip, t, fps); expect(m.cel.on).toBe('step'); expect(m.since).toBeLessThan(1e-3); }
  expect(() => onBeat({ cels: [{ pose: 0 }] }, 1)).toThrow();
});
test('travel adds the steps, with and without whole laps', () => {
  const step = (a: number, b: number) => a * 10 + b; let sum = 0;
  for (let n = 0; n < 40; n++) { expect(travel(clip, n, step)).toBe(sum); sum += step(celAt(clip, n).pose, celAt(clip, n + 1).pose); }
});
test('a limb has one dot for each step and no double corners', () => {
  const d = new Dots(20, 20); d.limb([[3, 2], [6, 10], [14, 12]], 1, () => 'x');
  expect(d.rows().join('').replace(/\./g, '').length).toBe(8 + 8 + 1);
});
test('lay draws a hard edge outside and a soft one over the figure', () => {
  const d = new Dots(7, 5), p = new Dots(7, 5); d.stamp(['bbb', 'bbb', 'bbb'], 0, 1); p.stamp(['a'], 3, 2); d.lay(p, 'o', 'i');
  expect(d.rows()).toEqual(['.......', 'bbbo...', 'bbiao..', 'bbbo...', '.......']);
});
test('quarter turns keep every dot', () => {
  const r = ['ab.', 'c..']; expect(quarter(r, 1)).toEqual(['ca', '.b', '..']); expect(quarter(r, 4)).toEqual(r); expect(quarter(quarter(r, 1), -1)).toEqual(r);
  expect(trim(['....', '.ab.', '..c.', '....'])).toEqual(['ab', '.c']);
});
test('a loose part hangs behind the way of the figure', () => { expect(trail((ago) => [10 - ago * 3, 5 + ago], 1, 1, 2)).toEqual([-2, 1]); });
