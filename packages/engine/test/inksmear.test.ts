// The ink smear: on which side it lies, how far it goes, how it tears, and that a drawing depends on its time alone.
import { describe, expect, test } from 'bun:test';
import { glyphRings, inkSmear, smearShapes, type SmearPlace, type SmearRing } from '../src/inksmear';
import { FRAME_SKEW } from '../src/skew';
import { stepT } from '../src/util';

const BOX: SmearRing = [[-100, -100], [100, -100], [100, 100], [-100, 100]];
const FPS = 12;
/** A throw to the right, `d` px a drawing. At t = 0 the box is at the origin. */
const right = (d: number): SmearPlace => (p, t) => [p[0] + t * FPS * d, p[1]];
/** A swing about the origin, `a` radians a drawing. */
const swing = (a: number): SmearPlace => (p, t) => {
  const r = t * FPS * a;
  return [p[0] * Math.cos(r) - p[1] * Math.sin(r), p[0] * Math.sin(r) + p[1] * Math.cos(r)];
};
type Rings = [number, number][][];
/** The winding number of the outlines round a point: ink where it is not 0. */
function winding(rings: Rings, x: number, y: number): number {
  let w = 0;
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i]!, [bx, by] = r[(i + 1) % r.length]!;
    if (ay <= y !== by <= y && ax + ((y - ay) / (by - ay)) * (bx - ax) > x) w += by > ay ? 1 : -1;
  }
  return w;
}
/** The lengths of the inked spans on the line x from y = -100 to 100. */
function spans(rings: Rings, x: number): number[] {
  const out: number[] = [];
  let run = 0;
  for (let y = -101.75; y < 102; y += 0.5) {
    if (winding(rings, x, y)) run += 0.5;
    else if (run) { out.push(run); run = 0; }
  }
  return out;
}
const cover = (rings: Rings, x: number) => spans(rings, x).reduce((a, b) => a + b, 0) / 200;
const flat = (rings: Rings) => rings.flat();

describe('smearShapes', () => {
  test('a throw leaves ink behind the thing, no farther than the drawing before', () => {
    const pts = flat(smearShapes(BOX, right(500), 0, { fps: FPS }));
    expect(pts.length).toBeGreaterThan(100);
    expect(Math.max(...pts.map((p) => p[0]))).toBeLessThan(-90); // the left side of the box is at -100
    expect(Math.min(...pts.map((p) => p[0]))).toBeGreaterThanOrEqual(-600);
    expect(Math.min(...pts.map((p) => p[0]))).toBeLessThan(-420);
    for (const p of pts) expect(Math.abs(p[1])).toBeLessThanOrEqual(100 + 1e-9);
  });

  test('the ink is solid at the thing and tears into strands of many lengths and widths', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = smearShapes(BOX, right(500), 0, { fps: FPS, seed });
      expect(cover(s, -101)).toBeGreaterThan(0.99);
      expect(cover(s, -130)).toBeGreaterThan(0.95);
      expect(cover(s, -300)).toBeLessThan(0.9);
      expect(cover(s, -450)).toBeLessThan(0.35);
      // not the teeth of a comb: the widths on one line differ by a lot
      const at = [-280, -320, -360].map((x) => spans(s, x)).sort((a, b) => b.length - a.length)[0]!;
      expect(at.length).toBeGreaterThanOrEqual(4);
      expect(Math.max(...at) / Math.min(...at)).toBeGreaterThan(3);
      // and no two strands side by side all end at the same distance
      const ends = Array.from({ length: 20 }, (_, i) => { let x = -600; while (x < -100 && !winding(s, x, -95 + i * 10)) x += 4; return x; });
      expect(Math.max(...ends) - Math.min(...ends)).toBeGreaterThan(120);
    }
  });

  test('a slow thing and a still one leave nothing, and the ink grows from nothing', () => {
    expect(smearShapes(BOX, right(0), 0, { fps: FPS })).toEqual([]);
    expect(smearShapes(BOX, right(23), 0, { fps: FPS })).toEqual([]);
    const far = (d: number) => -100 - Math.min(-100, ...flat(smearShapes(BOX, right(d), 0, { fps: FPS })).map((p) => p[0]));
    expect(far(35)).toBeLessThan(25);
    expect(far(100)).toBeGreaterThan(far(50));
    expect(far(400)).toBeGreaterThan(far(200));
    expect(smearShapes(BOX, right(23), 0, { fps: FPS, min: 5 }).length).toBeGreaterThan(0);
  });

  test('a swing trails on its arc, longer far from the pivot', () => {
    const bar: SmearRing = [[-10, 0], [10, 0], [10, -500], [-10, -500]];
    const pts = flat(smearShapes(bar, swing(0.9), 0, { fps: FPS }));
    // the bar turns clockwise on the screen: the ink is on its left
    for (const p of pts) expect(p[0]).toBeLessThanOrEqual(0);
    const reach = (r0: number, r1: number) => Math.max(...pts.filter((p) => { const r = Math.hypot(...p); return r >= r0 && r < r1; }).map((p) => Math.hypot(...p) * Math.atan2(-p[0], -p[1])));
    expect(reach(400, 500)).toBeGreaterThan(reach(200, 300) * 1.3);
    expect(reach(200, 300)).toBeGreaterThan(reach(40, 100) * 1.3);
    // no point leaves the ring that the bar sweeps
    for (const p of pts) expect(Math.hypot(...p)).toBeLessThanOrEqual(Math.hypot(10, 500) + 1);
  });

  test('the ink follows the real path: a turn on the way bends it', () => {
    const corner: SmearPlace = (p, t) => { const u = t * FPS * 400; return u > -150 ? [p[0] + u, p[1]] : [p[0] - 150, p[1] - 150 - u]; };
    const pts = flat(smearShapes(BOX, corner, 0, { fps: FPS }));
    expect(Math.min(...pts.map((p) => p[0]))).toBeGreaterThan(-251);
    expect(Math.max(...pts.map((p) => p[1]))).toBeGreaterThan(150);
  });

  test('a move that turned round since the drawing before still leaves its ink', () => {
    const back: SmearPlace = (p, t) => { const u = 1 + t * FPS; return [p[0] + (u < 0.1 ? 20 - 200 * u : (u - 0.1) * 300), p[1]]; };
    expect(cover(smearShapes(BOX, back, 0, { fps: FPS }), back([-100, 0], 0)[0] - 20)).toBeGreaterThan(0.95);
  });

  test('`reach` takes the ink back over more drawings', () => {
    const left = (reach: number) => Math.min(...flat(smearShapes(BOX, right(200), 0, { fps: FPS, reach })).map((p) => p[0]));
    expect(left(1)).toBeGreaterThanOrEqual(-300);
    expect(left(2)).toBeLessThan(-350);
  });

  test('the direction of the outline does not matter', () => {
    const s = smearShapes([...BOX].reverse(), right(500), 0, { fps: FPS });
    expect(Math.max(...flat(s).map((p) => p[0]))).toBeLessThan(-90);
    expect(cover(s, -130)).toBeGreaterThan(0.95);
  });

  test('ink comes from the hindmost side only: a hole and a gap stay clean', () => {
    const hole: SmearRing = [[-50, -50], [-50, 50], [50, 50], [50, -50]], clean = smearShapes(BOX, right(500), 0, { fps: FPS });
    expect(smearShapes([BOX, hole], right(500), 0, { fps: FPS })).toEqual(clean);
    // two bars one behind the other, the front one half as high again: only its free ends leave ink
    const bar = (x: number, h: number): SmearRing => [[x - 10, -h], [x + 10, -h], [x + 10, h], [x - 10, h]];
    const s = smearShapes([bar(-60, 60), bar(60, 90)], right(300), 0, { fps: FPS });
    for (let y = -56; y <= 56; y += 4) expect(winding(s, 20, y)).toBe(0);
    for (const y of [-80, 80]) expect(winding(s, 45, y)).not.toBe(0);
    expect(winding(s, -75, 0)).not.toBe(0);
    // also on a short move that ends inside the gap
    const near = smearShapes([bar(-60, 60), bar(60, 90)], right(60), 0, { fps: FPS });
    for (let y = -56; y <= 56; y += 4) expect(winding(near, 44, y)).toBe(0);
    expect(winding(near, 48, -80)).not.toBe(0);
  });

  test('a thing that shrinks leaves ink all round', () => {
    const away: SmearPlace = (p, t) => [p[0] * (1 - t * FPS), p[1] * (1 - t * FPS)];
    const s = smearShapes(BOX, away, 0, { fps: FPS });
    for (const [x, y] of [[106, 0], [-106, 0], [0, 106], [0, -106]] as const) expect(winding(s, x, y)).not.toBe(0);
  });

  test('ink always winds the same way, so strands over each other stay ink', () => {
    const star: SmearRing = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 50 : 120, a = (i / 10) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
    for (const place of [right(500), swing(0.9), right(-500)]) {
      const s = smearShapes(star.map((p) => [p[0], p[1] - 200] as const), place, 0, { fps: FPS });
      const signs = new Set<number>();
      for (let x = -700; x < 700; x += 7) for (let y = -400; y < 100; y += 7) signs.add(Math.sign(winding(s, x, y)));
      signs.delete(0);
      expect(signs.size).toBe(1);
    }
  });

  test('a drawing depends on its time and seed alone', () => {
    const at = (t: number, seed = 1) => smearShapes(BOX, right(300), t, { fps: FPS, seed });
    const a = at(1), b = at(2);
    expect(at(2)).toEqual(b);
    expect(at(1)).toEqual(a);
    // the strands keep their shape from drawing to drawing of a straight move
    expect(b.length).toBe(a.length);
    a.forEach((r, i) => r.forEach((p, j) => { expect(b[i]![j]![0] - p[0]).toBeCloseTo(3600, 5); expect(b[i]![j]![1]).toBeCloseTo(p[1], 5); }));
    expect(at(1, 2)).not.toEqual(a);
  });

  test('on a held drawing each sub-frame of motion blur gives the same smear', () => {
    const frame = 1 + 1 / FPS, want = smearShapes(BOX, right(300), stepT(frame, FPS), { fps: FPS });
    try {
      for (const off of [-0.0016, 0, 0.0016]) {
        FRAME_SKEW.value = -off;
        expect(smearShapes(BOX, right(300), stepT(frame + off, FPS), { fps: FPS })).toEqual(want);
      }
    } finally {
      FRAME_SKEW.value = 0;
    }
  });
});

test('inkSmear fills all of it once, opaque, in the colour', () => {
  const log: string[] = [];
  const c = { fillStyle: '', beginPath: () => log.push('begin'), moveTo: () => log.push('move'), lineTo: () => {}, closePath: () => log.push('close'), fill: () => log.push(`fill ${c.fillStyle}`) };
  inkSmear(c as unknown as CanvasRenderingContext2D, BOX, right(500), 0, { fps: FPS, color: '#141414' });
  const n = smearShapes(BOX, right(500), 0, { fps: FPS }).length;
  expect(log).toEqual(['begin', ...Array.from({ length: n }, () => ['move', 'close']).flat(), 'fill #141414']);
  log.length = 0;
  inkSmear(c as unknown as CanvasRenderingContext2D, BOX, right(0), 0, { fps: FPS, color: '#141414' });
  expect(log).toEqual([]);
});

test('glyphRings turns a glyph into px with y down and keeps its holes apart', () => {
  const o = glyphRings([
    [['M', 0, 0], ['L', 1000, 0], ['Q', 1000, 1000, 0, 1000], ['Z']],
    [['M', 200, 200], ['C', 200, 400, 400, 400, 400, 200], ['Z']],
  ], 0.1);
  expect(o.length).toBe(2);
  expect(o[0]!.slice(0, 2)).toEqual([[0, -0], [100, -0]]);
  expect(o[0]!.at(-1)![1]).toBeCloseTo(-100);
  expect(o[0]![4]![0]).toBeCloseTo(75); // the middle of the curve
  expect(o[0]![4]![1]).toBeCloseTo(-75);
  expect(o[1]![3]![1]).toBeCloseTo(-35);
  expect(smearShapes(o, right(300), 0, { fps: FPS }).length).toBeGreaterThan(0);
});
