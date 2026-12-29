import { expect, test } from 'bun:test';
import { DotCast, castShadow, lightOn, putCut } from '../src/dotcast';
import { DotLights, lighted, shade } from '../src/dotlight';
import { DotPage, abgr, spun, toward, turned } from '../src/dotpage';
import { STANDS, Solid, TONES, cellToDot, dotToCell } from '../src/dotsolid';

class Page extends DotPage { t = 0; }
const places = (p: DotPage, c: string) => [...p.dots].flatMap((v, i) => (v === abgr(c) ? [`${i % p.w},${Math.floor(i / p.w)}`] : []));

test('a drawing turned by a quarter goes clockwise round its point', () => {
  for (const f of [turned, spun]) {
    const p = new DotPage(9, 9);
    f(p, ['abb'], { a: '#ff0000', b: '#00ff00' }, 0, 0, 4, 4, Math.PI / 2);
    expect(places(p, '#ff0000')).toEqual(['4,4']);
    expect(places(p, '#00ff00')).toEqual(['4,5', '4,6']);
  }
});

test('light never makes a dot darker, and never goes over white', () => {
  for (const v of ['#000000', '#804020', '#ffffff'].map(abgr)) for (let k = 0; k <= 1; k += 0.25) for (let s = 0; s < 24; s += 8) {
    expect((lighted(v, abgr('#ffd890'), k, 1, 2) >> s) & 255).toBeGreaterThanOrEqual((v >> s) & 255);
  }
});

test('no light falls into a shut box, or on a thing that is drawn after the lights start', () => {
  const p = new DotPage(20, 10), lights = new DotLights(20, 10);
  p.fill('#202040');
  lights.start(p);
  lights.shut([0, 0, 10, 10]);
  p.rect(14, 5, 1, 1, '#404040');
  lights.add(10, 5, 9, '#ffffff', 1);
  lights.fall(p);
  const at = (x: number, y: number) => p.dots[y * 20 + x];
  expect([at(9, 5), at(14, 5)]).toEqual([abgr('#202040'), abgr('#404040')]);
  expect(at(10, 5)).not.toBe(abgr('#202040'));
});

test('shade stays in its box and where it may go', () => {
  const p = new DotPage(4, 1);
  p.fill('#ffffff');
  shade(p, 1, 0, 3, 1, '#000000', 0.5, (x) => x !== 2);
  const grey = toward(abgr('#ffffff'), abgr('#000000'), 0.5);
  expect([...p.dots]).toEqual([abgr('#ffffff'), grey, abgr('#ffffff'), grey]);
});

test('an actor lands with its feet at the place, is cut at the edge of the page, and knows its hands from its feet', () => {
  const cast = new DotCast(() => new Page(64, 64), { x: 8, up: 20, down: 4 }), p = new Page(16, 16);
  const c = cast.cut(0, (q, x, y) => { q.rect(x - 1, y - 3, 3, 4, '#ff0000'); return { hands: [[x - 2, y - 2], [x + 2, y - 2]] }; });
  expect(c.hands).toEqual([[-2, -2], [2, -2]]);
  putCut(p, c, 0, 15);
  expect(places(p, '#ff0000')).toEqual(['0,12', '1,12', '0,13', '1,13', '0,14', '1,14', '0,15', '1,15']);
});

test('an actor is cut without what the one before it left', () => {
  const cast = new DotCast(() => new Page(64, 64), { x: 8, up: 20, down: 4 });
  cast.cut(0, (q, x, y) => { q.rect(x - 8, y - 20, 16, 24, '#ff0000'); });
  expect([...cast.cut(0, (q, x, y) => { q.dot(x, y, '#00ff00'); }).dots].filter(Boolean)).toEqual([abgr('#00ff00')]);
});

test('a lamp lights the side that looks to it, and the shadow goes the other way', () => {
  const cast = new DotCast(() => new Page(64, 64), { x: 12, up: 30, down: 4 }), base = abgr('#606060');
  const c = cast.cut(0, (q, x, y) => { q.rect(x - 6, y - 20, 12, 21, '#606060'); }), lit = lightOn(c, 32, 40, { lamps: [{ at: [60, 22], color: '#ffffff' }] });
  const row = (i: number) => lit.dots[20 * 24 + i]! & 255;
  expect(row(16)).toBeGreaterThan(base & 255);
  expect(row(7)).toBeLessThan(base & 255);
  const p = new Page(64, 64);
  p.fill('#ffffff');
  castShadow(p, c, 32, 40, { lean: -0.8 });
  const dark = [...p.dots].flatMap((v, i) => (v !== abgr('#ffffff') ? [i % 64] : []));
  expect(Math.min(...dark)).toBeLessThan(24);
  expect(Math.max(...dark)).toBeLessThan(40);
});

test('the nearest box wins in any order', () => {
  const place = (order: readonly number[]) => {
    const s = new Solid(64, 64, false, 32, 32);
    for (const i of order) s.box(([[0, 0, 0], [1, 1, 0], [0, 0, 2]] as const)[i]!, [2, 2, 2], i);
    return s.done().ink;
  };
  expect(place([0, 1, 2])).toEqual(place([2, 1, 0]));
});

test('a cell is found again at its place in the picture, and a sheet that wraps loses nothing at its edge', () => {
  for (const cell of [[0, 0, 0], [5, 2, 7], [-3, 4, -6]] as const) expect([...dotToCell(...cellToDot(cell), cell[0] + cell[1] + cell[2])]).toEqual([...cell]);
  const count = (ox: number) => { const s = new Solid(64, 48, true, ox, 0); s.tower([0, 0, 0], 3, 4, 1, 2, 5, [3], 4); return s.done().ink.filter(Boolean).length; };
  expect(count(0)).toBe(count(32));
});

test('a triangle that cannot be shows all three of its beams', () => {
  const s = new Solid(160, 160, false, 80, 60);
  s.tribar([0, 0, 0], 12, 3, [0, 1, 2]);
  const m = new Set([...s.done().ink].filter(Boolean).map((v) => Math.floor((v - 1) / TONES)));
  expect([...m].sort()).toEqual([0, 1, 2]);
});

test('stairs can be drawn in every way to stand, and say where a walk on them starts', () => {
  for (const stand of STANDS) {
    const s = new Solid(320, 320, false, 160, 160);
    s.stairs([0, 0, 0], stand, 5, 1, 3, 0, 0);
    const [f] = s.flights;
    expect([f!.steps, f!.run, f!.at]).toEqual([5, 1, [stand[1][0], stand[1][1], stand[1][2]] as never]);
    expect(s.done().ink.some(Boolean)).toBe(true);
  }
});
