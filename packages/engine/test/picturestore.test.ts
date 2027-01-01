// The picture store (picturestore.ts): what loads first, what stays under a budget, and what a failed load does to a frame that
// waits. And the notes of a Rehearsal (canvaswarm.ts). The pictures here are stand-ins that only count their closes.
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { Rehearsal } from '../src/canvaswarm';
import { PictureStore, WHOLE, type PictureSource } from '../src/picturestore';

const PX = 100;
const stores: PictureStore[] = [];
afterEach(() => { for (const s of stores.splice(0)) s.dispose(); });

/** A source of `count` pictures, the frames of each load in order, and the pictures that were closed. `reach(n)`: when n loads have started. */
function film(count: number, group = 1) {
  const loads: number[][] = [], closed: number[] = [], broken = new Set<number>();
  let wake = () => {};
  const source: PictureSource = {
    count, group, pixels: PX,
    load: async (frames) => {
      loads.push([...frames]);
      wake();
      if (frames.some((i) => broken.has(i))) throw new Error('no such frame in the file');
      return new Map(frames.map((i) => [i, { image: { width: 10, height: 10, close: () => closed.push(i) } as unknown as ImageBitmap, at: WHOLE }]));
    },
  };
  const reach = async (n: number) => {
    while (loads.length < n) await new Promise<void>((r) => { wake = r; });
  };
  return { source, loads, closed, broken, reach };
}
function open(source: PictureSource, budget?: number) {
  const s = new PictureStore({ a: source }, { duration: 10, budget });
  stores.push(s);
  return s;
}

describe('the picture store', () => {
  test('a frame that waits goes first, then the pictures in the order of the song from there, around its end', async () => {
    const f = film(6), s = open(f.source);
    for (let i = 0; i < 6; i++) s.plan(i, [`a:${i}`]);
    s.drawing(3);
    await s.need(s, new Set(['a:5']));
    expect(s.picture('a', 5).at).toEqual(WHOLE);
    await f.reach(6);
    expect(f.loads.flat()).toEqual([3, 5, 4, 0, 1, 2]);
    await s.need(s, new Set(['a:2']));
    expect(s.need(s, new Set(['a:0', 'a:5']))).toBeNull();
  });

  test('the frame that waits loads alone, then the rest of its group in steps, and only then another group', async () => {
    const f = film(20, 10), s = open(f.source);
    s.plan(0, ['a:12']);
    s.plan(1, [1, 2, 3, 5, 6, 7, 9].map((i) => `a:${i}`));
    await s.need(s, new Set(['a:3']));
    expect(f.loads).toEqual([[3]]);
    await f.reach(4);
    expect(f.loads).toEqual([[3], [1, 2, 5, 6], [7, 9], [12]]);
  });

  test('the rest of a group that shows much later does not go before the pictures that show now', async () => {
    const f = film(20, 10), s = open(f.source);
    s.plan(0, ['a:12']);
    s.plan(8, ['a:3', 'a:4']);
    await s.need(s, new Set(['a:3']));
    await f.reach(3);
    expect(f.loads).toEqual([[3], [12], [4]]);
  });

  test('under a budget the pictures that show soonest stay, and those of the last two frames are never closed', async () => {
    const f = film(6), s = open(f.source, 3 * 4 * PX);
    for (let i = 0; i < 6; i++) s.plan(i, [`a:${i}`]);
    await s.need(s, new Set(['a:0']));
    s.drawing(0);
    await f.reach(3);
    await s.need(s, new Set(['a:4']));
    await s.need(s, new Set(['a:5']));
    s.drawing(4.5);
    // (3 never fits, 2 and then 1 make room for the frames that wait, and 0 stays: after the end of the song it shows before 1)
    expect(f.loads.flat()).toEqual([0, 1, 2, 4, 5]);
    expect(f.closed).toEqual([2, 1]);
  });

  test('a load that fails rejects the frame that waits, and the others still load', async () => {
    const quiet = spyOn(console, 'error').mockImplementation(() => {});
    const f = film(3), s = open(f.source);
    f.broken.add(1);
    s.plan(0, ['a:0', 'a:1', 'a:2']);
    await expect(s.need(s, new Set(['a:1']))!).rejects.toThrow('no such frame');
    await expect(s.need(s, new Set(['a:9']))!).rejects.toThrow('there is no picture a:9');
    await s.need(s, new Set(['a:0', 'a:2']));
    quiet.mockRestore();
    expect(s.has('a:1')).toBe(false);
    expect(() => s.picture('a', 1)).toThrow('a:1 is not loaded');
  });

  test('dispose closes each picture once, also those of a load that still runs', async () => {
    const f = film(2), s = open(f.source);
    await s.need(s, new Set(['a:0']));
    void s.need(s, new Set(['a:1']))!.catch(() => {});
    await f.reach(2);
    s.dispose();
    // (the answer of the load comes after the dispose, in the promise jobs that are already in the queue)
    for (let i = 0; i < 10; i++) await Promise.resolve();
    expect(f.closed.sort()).toEqual([0, 1]);
  });
});

test('a rehearsal names the pictures of each frame, and starts each frame with a clean state', () => {
  const r = new Rehearsal(), key = (k: string) => k as unknown as CanvasImageSource;
  const first = r.pictures((c) => {
    c.save();
    c.globalAlpha = 0.5;
    c.createLinearGradient(0, 0, 1, 1).addColorStop(0, '#fff');
    c.drawImage(key('a:1'), 0, 0);
    c.drawImage(key('a:1'), 0, 0);
    c.drawImage(key('a:2'), 0, 0);
  });
  let alpha = 0;
  const second = r.pictures((c) => { alpha = c.globalAlpha; });
  expect([[...first], [...second], alpha]).toEqual([['a:1', 'a:2'], [], 1]);
});
