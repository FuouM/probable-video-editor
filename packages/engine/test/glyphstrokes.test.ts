import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { addStrokes, glyphStrokes, partsOf, strokeMoves, type StrokeAt } from '../src/glyphstrokes.ts';
import { Hb, type GlyphBatch, type GlyphOpts, type HbFont, type PathCmd } from '../src/hbtext.ts';
import { addSet, setType } from '../src/typeset.ts';

const ROOT = path.join(import.meta.dir, '../../..');
let serif: HbFont, latin: HbFont;

beforeAll(async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync(path.join(ROOT, 'app/public/hb/pve-hb.wasm')), {});
  const e = instance.exports as unknown as ConstructorParameters<typeof Hb>[0];
  e._initialize();
  const hb = new Hb(e), type = path.join(ROOT, 'projects/igaku/video/assets/type');
  serif = hb.open(new Uint8Array(readFileSync(path.join(type, 'NotoSerifJP-wght.ttf'))));
  latin = hb.open(new Uint8Array(readFileSync(path.join(type, 'NotoSans-wght.ttf'))));
});

const gidOf = (f: HbFont, ch: string) => f.shape(ch).glyphs[0]!.gid;
const box = (x0: number, y0: number, x1: number, y1: number, hole = false): PathCmd[] => {
  const p: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (hole) p.reverse();
  return [['M', ...p[0]!], ...p.slice(1).map((q): PathCmd => ['L', ...q]), ['Z']];
};

/** Is (x, y) in the ink of an outline (winding not zero)? */
function ink(cmds: readonly PathCmd[], x: number, y: number): boolean {
  let wind = 0, px = 0, py = 0, sx = 0, sy = 0;
  const edge = (bx: number, by: number) => {
    if (py > y !== by > y && x < ((bx - px) * (y - py)) / (by - py) + px) wind += by > py ? 1 : -1;
    [px, py] = [bx, by];
  };
  for (const c of cmds) {
    if (c[0] === 'M') { [px, py] = [sx, sy] = [c[1], c[2]]; }
    else if (c[0] === 'L') edge(c[1], c[2]);
    else if (c[0] === 'Z') edge(sx, sy);
    else {
      const [ax, ay] = [px, py], q = c[0] === 'Q';
      for (let i = 1; i <= 24; i++) {
        const t = i / 24, u = 1 - t;
        if (q) edge(u * u * ax + 2 * u * t * c[1] + t * t * c[3], u * u * ay + 2 * u * t * c[2] + t * t * c[4]);
        else edge(u ** 3 * ax + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t ** 3 * (c[5] as number), u ** 3 * ay + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t ** 3 * (c[6] as number));
      }
    }
  }
  return wind !== 0;
}

describe('the parts of a glyph', () => {
  it('a hole goes with the smallest part around it, whichever way the contours run', () => {
    for (const flip of [false, true]) {
      const parts = partsOf([box(0, 0, 100, 100, flip), box(200, 0, 260, 60, flip), box(10, 10, 90, 90, !flip), box(210, 10, 250, 50, !flip), box(20, 20, 40, 40, flip)]);
      expect(parts.map((p) => p.filter((c) => c[0] === 'M').length)).toEqual([2, 2, 1]);
    }
  });
  it('a kanji of a variable Noto font comes apart, and its strokes make the same picture', () => {
    for (const ch of '診機動偽愛') {
      const gid = gidOf(serif, ch), vars = { wght: 700 }, strokes = glyphStrokes(serif, gid, vars), whole = serif.outline(gid, vars);
      expect(strokes.length).toBeGreaterThanOrEqual(8);
      expect(strokes.map((s) => s.k)).toEqual(strokes.map((_, i) => i));
      for (let i = 0; i < 400; i++) {
        const x = 3.3 + (i % 20) * 50, y = -110.7 + Math.floor(i / 20) * 50;
        expect(strokes.some((s) => ink(s.cmds, x - s.cx, y - s.cy))).toBe(ink(whole, x, y));
      }
    }
  });
  it('a glyph with one outline stays whole, holes and all', () => {
    for (const [ch, n] of [['B', 1], ['o', 1], ['i', 2]] as const) expect(glyphStrokes(latin, gidOf(latin, ch))).toHaveLength(n);
    expect(glyphStrokes(latin, gidOf(latin, 'B'))[0]!.cmds.filter((c) => c[0] === 'M').length).toBe(3);
    expect(glyphStrokes(latin, gidOf(latin, ' '))).toHaveLength(0);
  });
  it('writes the left part before the right one', () => {
    for (const [ch, left] of [['診', 6], ['機', 4], ['偽', 2]] as const) {
      const side = glyphStrokes(serif, gidOf(serif, ch)).map((s) => s.cx < 400);
      expect(side.slice(0, left).every((l) => l)).toBe(true);
      expect(side.slice(left).filter((l) => l).length).toBeLessThan(3);
    }
  });
  it('writes the top before the bottom where a line parts them', () => {
    const y = glyphStrokes(serif, gidOf(serif, '思')).map((s) => s.cy);
    expect(Math.min(...y.slice(0, -4))).toBeGreaterThan(Math.max(...y.slice(-4)) - 60);
  });
});

describe('addStrokes', () => {
  function run(p: number, move = strokeMoves.gather, lag?: number) {
    const added: (GlyphOpts & { key: string })[] = [], ref = (key: string) => ({ loc: 0, key });
    const atlas = { ref: (_: HbFont, gid: number) => ref(`g${gid}`), refPath: (k: string) => ref(k) };
    const batch = { atlas, add: (r: { key: string }, o: GlyphOpts) => added.push({ ...o, key: r.key }) } as unknown as GlyphBatch;
    const set = setType(serif, '診動', { size: 100 }), at = { x: 50, y: 400, color: [1, 1, 1] as [number, number, number] };
    return { added, batch, set, at, go: () => { addStrokes(batch, set, { ...at, p, move, lag }); return added; } };
  }
  it('draws nothing at 0 and the plain glyphs at 1', () => {
    expect(run(0).go()).toHaveLength(0);
    const r = run(1), one = r.go().splice(0);
    addSet(r.batch, r.set, r.at);
    expect(one.map(({ key, x, y, size }) => ({ key, x, y, size }))).toEqual(r.added.map(({ key, x, y, size }) => ({ key, x, y, size })));
  });
  it('ends each stroke on its place in the glyph', () => {
    const r = run(1 - 1e-7, strokeMoves.gather, 0), got = r.go();
    const want = r.set.glyphs.flatMap((g) => glyphStrokes(serif, g.gid).map((s) => [50 + g.x + s.cx / 10, 400 + g.y - s.cy / 10]));
    got.forEach((o, i) => {
      expect(o.x).toBeCloseTo(want[i]![0]!, 3);
      expect(o.y).toBeCloseTo(want[i]![1]!, 3);
    });
    expect(got).toHaveLength(want.length);
  });
  it('is the same in every run, and starts the strokes one after the other', () => {
    expect(run(0.4).go()).toEqual(run(0.4).go());
    expect(run(0.2, strokeMoves.stamp, 0.8).go().length).toBeLessThan(run(0.9, strokeMoves.stamp, 0.8).go().length);
  });
});

it('every move rests where the stroke belongs, and is seen there', () => {
  const at = (q: number): StrokeAt => ({ q, stroke: glyphStrokes(serif, gidOf(serif, '愛'))[0]!, glyph: setType(serif, '愛', { size: 100 }).glyphs[0]!, ux: 0.3, uy: -0.2, rnd: (j) => Math.sin(j) });
  for (const move of Object.values(strokeMoves)) {
    const { dx = 0, dy = 0, rot = 0, scale = 1, alpha = 1 } = move(at(1));
    for (const v of [dx, dy, rot, scale - 1, alpha - 1]) expect(Math.abs(v)).toBeLessThan(1e-9);
  }
});
