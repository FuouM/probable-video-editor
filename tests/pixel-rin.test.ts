import { expect, test } from 'bun:test';
import { celAt, travel } from '@pve/engine/sprite';
import { PIXEL_H, PIXEL_W, pixelRin, strideOf, type Way } from '../projects/meltdown/video/scenes/_pixel-rin';
import { ACTS, perform, type ActName } from '../projects/meltdown/video/scenes/_pixel-rin-acts';
import { CLOSE_H, CLOSE_W, pixelRinClose } from '../projects/meltdown/video/scenes/_pixel-rin-close';

/** The columns of the dots of her soles, near the ground (the far foot stands a dot or two higher in the picture). */
const soles = (rows: readonly string[], up = 0) => [...rows[PIXEL_H - 1 - up]!].flatMap((c, i) => (c === '.' ? [] : [i]));

test('every act fits its drawing in every direction, with her feet on the ground when she stands', () => {
  for (const act of Object.keys(ACTS) as ActName[]) for (let way = 0; way < 8; way++) for (let k = 0; k < 40; k++) {
    const d = perform([{ at: 0, act, way: way as Way }], k / 12), r = d.rows;
    expect(r.length).toBe(PIXEL_H); expect(r.every((s) => s.length === PIXEL_W && s[0] === '.' && s[PIXEL_W - 1] === '.')).toBe(true); expect(r[0]).toMatch(/^\.+$/);
    if (!d.air) expect(soles(r).length).toBeGreaterThan(0);
  }
});
test('the foot that carries her does not slide in a walk', () => {
  for (let n = 0; n < 16; n++) {
    const a = celAt(ACTS.walk, n).pose, b = celAt(ACTS.walk, n + 1).pose, go = strideOf(a, b);
    const from = [0, 1].flatMap((u) => soles(pixelRin({ ...a, way: 2 }), u)), to = [0, 1].flatMap((u) => soles(pixelRin({ ...b, way: 2 }), u)).map((x) => x + go);
    expect(from.some((x) => to.includes(x))).toBe(true); expect(go).toBeGreaterThanOrEqual(0);
  }
  expect(travel(ACTS.walk, 8, strideOf)).toBeGreaterThan(12);
});
test('her head, her body and her feet have the same middle in every direction', () => {
  // (the arms hang against the coat, and each part may be a dot wider on one side)
  const middle = (rows: readonly string[]) => { const x = rows.flatMap((r) => [...r].flatMap((c, i) => (c === '.' ? [] : [i]))); return (Math.min(...x) + Math.max(...x)) / 2; };
  for (let way = 0; way < 8; way++) {
    const r = pixelRin({ way: way as Way }), head = middle(r.slice(-32, -24)), body = middle(r.slice(-20, -14)), skirt = middle(r.slice(-12, -10));
    expect(Math.abs(body - head)).toBeLessThanOrEqual(1); expect(Math.abs(skirt - head)).toBeLessThanOrEqual(0.5);
  }
});
test('a pose is the same drawing whatever came before it', () => {
  const acts = [{ at: 0, act: 'walk', beat: 0.3636 }, { at: 1, act: 'jump' }, { at: 2, act: 'sit', way: 0 }] as const, a = perform(acts, 1.4); perform(acts, 2.6);
  expect(perform(acts, 1.4)).toEqual(a);
});
test('the close-up fits its drawing', () => {
  for (const turn of [-1, 0, 1]) for (const sway of [-4, 4]) { const r = pixelRinClose({ turn, sway, eyes: 'wide', mouth: 'a' }); expect(r.length).toBe(CLOSE_H); expect(r.every((s) => s.length === CLOSE_W && s[0] === '.' && s[CLOSE_W - 1] === '.')).toBe(true); }
});
