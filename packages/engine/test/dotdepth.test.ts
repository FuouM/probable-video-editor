import { expect, test } from 'bun:test';
import { DotDepth, depthFaults, inDepth, type DepthItem } from '../src/dotdepth';
import { DotPage, abgr, blend } from '../src/dotpage';

class Page extends DotPage { t = 0; }
const RED = '#ff0000', BLUE = '#0000ff', GREEN = '#00ff00', WHITE = '#ffffff';
const box = (name: string, x: number, c: string, more: Partial<DepthItem<Page>>): DepthItem<Page> => ({ name, draw: (p) => p.rect(x, 0, 4, 4, c), ...more });
function drawn(items: readonly DepthItem<Page>[], space = new DotDepth(() => new Page(8, 4))) {
  const p = new Page(8, 4);
  p.fill('#202020');
  space.watch = true;
  for (const q of items) space.add(q);
  space.draw(p);
  return { p, space, at: (x: number, y = 0) => p.dots[y * 8 + x] };
}

test('the nearer thing covers the farther one, in any order of adding', () => {
  const a = box('a', 0, RED, { z: 5 }), b = box('b', 2, BLUE, { z: 9 });
  for (const items of [[a, b], [b, a]]) expect(drawn(items).at(3)).toBe(abgr(BLUE));
});

test('what is on a thing goes with it, before or behind it, and a nearer thing covers both', () => {
  const tv = box('tv', 0, RED, { z: 5 }), cat = box('cat', 1, GREEN, { on: 'tv' }), tail = box('tail', 2, WHITE, { on: 'tv', under: true }), near = box('near', 4, BLUE, { z: 6 });
  const { at, space } = drawn([cat, near, tail, tv]);
  expect(space.frame.order).toEqual(['tail', 'tv', 'cat', 'near']);
  expect([at(0), at(3), at(4)]).toEqual([RED, GREEN, BLUE].map(abgr));
});

test('a dot goes between two things', () => {
  const { p, space, at } = drawn([box('far', 0, RED, { z: 5 }), box('near', 4, BLUE, { z: 9 })]);
  for (let x = -1; x < 9; x++) space.dot(p, x, 1, 7, WHITE);
  expect([at(1, 1), at(6, 1)]).toEqual([abgr(WHITE), abgr(BLUE)]);
  expect([space.over(1, 2, 4), space.over(1, 2, 5), space.over(-3, 0, 0)]).toEqual([false, true, true]);
});

test('a thing that is half there shows what is behind it', () => {
  expect(drawn([box('a', 0, RED, { z: 1 }), box('b', 0, BLUE, { z: 2, k: 0.5 })]).at(0)).toBe(blend(abgr(RED), abgr(BLUE), 16));
});

test('glass reads the page at its place in the order', () => {
  const glass: DepthItem<Page> = { name: 'light', z: 5, glass: true, draw: (p) => p.each(0, 0, 8, 1, (v) => (v === abgr(RED) ? abgr(GREEN) : v)) };
  expect(drawn([box('near', 4, RED, { z: 9 }), glass, box('far', 0, RED, { z: 1 })]).at(0)).toBe(abgr(GREEN));
  expect(drawn([box('near', 4, RED, { z: 9 }), glass, box('far', 0, RED, { z: 1 })]).at(5)).toBe(abgr(RED));
});

test('a direct thing draws on the page, and has the depth of the dots that it changes', () => {
  const dim: DepthItem<Page> = { name: 'dim', z: 5, direct: true, draw: (p) => p.each(0, 0, 8, 1, (v) => (v === abgr(RED) ? abgr(GREEN) : v)) };
  const { p, space, at } = drawn([dim, box('far', 0, RED, { z: 1 })]);
  expect([at(0), space.over(0, 0, 4), space.over(6, 0, 4)]).toEqual([abgr(GREEN), false, true]);
  space.add({ ...dim, k: 0.5 }).draw((p.rect(0, 0, 8, 1, RED), p));
  expect(at(0)).toBe(blend(abgr(RED), abgr(GREEN), 16));
});

test('between gets each gap once, also without the depth of the dots', () => {
  for (const depths of [true, false]) {
    const space = new DotDepth(() => new Page(8, 4)), log: string[] = [], one = (name: string, z: number): DepthItem<Page> => ({ name, z, direct: true, draw: () => log.push(name) });
    space.depths = depths;
    space.add(one('b', 9)).add(one('a', 5)).add(one('c', 9)).between((_p, from, to) => log.push(`${from}..${to}`)).draw(new Page(8, 4));
    expect(log).toEqual(['-Infinity..5', 'a', '5..9', 'b', 'c', '9..Infinity']);
  }
});

test('the order alone, for a scene with a page of its own', () => {
  expect(inDepth([{ name: 'near', z: -1 }, { name: 'hat', on: 'far' }, { name: 'far', z: -8 }]).map((q) => q.name)).toEqual(['far', 'hat', 'near']);
});

test('faults: a tie on one row, and a swap while two things cover each other', () => {
  const frame = (za: number, zb: number, rank = 0) => drawn([box('a', 0, RED, { z: za }), box('b', 2, BLUE, { z: zb, rank })]).space.frame;
  expect(depthFaults(null, frame(5, 5))).toEqual([{ kind: 'tie', back: 'a', front: 'b', dots: 8 }]);
  expect(depthFaults(null, frame(5, 5, 1))).toEqual([]);
  expect(depthFaults(frame(5, 6), frame(5, 7))).toEqual([]);
  expect(depthFaults(frame(5, 6), frame(7, 6))).toEqual([{ kind: 'swap', back: 'b', front: 'a', dots: 8 }]);
});

test('a wrong list says what is wrong with it', () => {
  expect(() => drawn([box('a', 0, RED, {})])).toThrow('a has no z');
  expect(() => drawn([box('a', 0, RED, { on: 'nobody' })])).toThrow('a is on nobody');
  expect(() => drawn([box('a', 0, RED, { z: 1 }), box('a', 0, RED, { z: 2 })])).toThrow('two things');
});
