// The fast forms of the engine's dot drawing: each one must give the same dots as its plain form, bit for bit.
import { expect, test } from 'bun:test';
import { lightOn, type Cutout } from '../src/dotcast';
import { Falloff, LIGHT, lighted } from '../src/dotlight';
import { DotPage, abgr, bayer, toward } from '../src/dotpage';
import { hypot, mod, modWhole, mulberry32 } from '../src/util';

const rnd = mulberry32(7);

test('modWhole is mod', () => {
  let wrong = 0;
  for (const m of [1, 2, 7, 64, 180, 517, 1000]) for (let i = 0; i < 20000; i++) {
    const x = (rnd() - 0.5) * m * (i & 1 ? 9 : 4000), whole = i % 7 ? x : Math.round(x);
    if (modWhole(whole, m) !== mod(whole, m)) wrong++;
  }
  expect(wrong).toBe(0);
});

test('hypot is the length', () => {
  expect(hypot(3, -4)).toBe(5);
  expect(hypot(0, 0)).toBe(0);
  expect(hypot(0, -2.5)).toBe(2.5);
  expect(hypot(1e200, 1e200)).toBeCloseTo(Math.SQRT2 * 1e200, -186);
  for (let i = 0; i < 2000; i++) {
    const x = (rnd() - 0.5) * 700, y = (rnd() - 0.5) * 700, want = Math.sqrt(x * x + y * y);
    expect(Math.abs(hypot(x, y) - want)).toBeLessThanOrEqual(want * 1e-15);
  }
});

test('Falloff gives the step of the exact power', () => {
  let wrong = 0;
  for (const power of [1.4, 1.6, 3]) {
    const f = new Falloff(power);
    for (let i = 0; i < 60000; i++) {
      const k = (rnd() - 0.3) * 20, d = i % 50 ? rnd() : Math.floor(rnd() * 2048) / 2048, add = bayer(i & 3, (i >> 2) & 3);
      if (f.floor(k, d, add) !== Math.floor(k * (1 - d) ** power + add)) wrong++;
    }
  }
  expect(wrong).toBe(0);
});

test('lighted rounds as Math.round does', () => {
  let wrong = 0;
  for (let n = 1; n <= LIGHT; n++) for (let a = 0; a < 256; a++) for (let c = 0; c < 256; c += 5) {
    const k = n / LIGHT, one = Math.round(a + c * k * (1 - a / 255));
    // (the place (0, 0) of the pattern adds 1/32, so the strength is `n` whole steps there)
    if ((lighted((0xff000000 | (a << 16) | (a << 8) | a) >>> 0, (0xff000000 | (c << 16) | (c << 8) | c) >>> 0, k + 1e-9, 0, 0)) !== ((0xff000000 | (one << 16) | (one << 8) | one) >>> 0)) wrong++;
  }
  expect(wrong).toBe(0);
});

test('bands, each, put and rect keep to the same dots', () => {
  const boxes = [[-5, -3, 20, 12], [4.4, 5.6, 9, 7], [30, 10, 20, 40], [2, 2, 0, 5], [50, 50, 3, 3]] as const, clips = [null, [6, 4, 20.5, 11.5], [-4, -4, 12, 30]] as const;
  for (const clip of clips) for (const [x, y, w, h] of boxes) {
    const pages = Array.from({ length: 3 }, () => new DotPage(40, 24)), ink = abgr('#ff8040'), into = (p: DotPage, draw: () => void) => { if (clip) p.within(clip[0], clip[1], clip[2], clip[3], draw); else draw(); };
    const [a, b, c] = pages as [DotPage, DotPage, DotPage];
    into(a, () => a.each(x, y, w, h, () => ink));
    into(b, () => b.bands(x, y, w, h, (o, from, to) => { for (let i = from; i < to; i++) b.dots[o + i] = ink; }));
    into(c, () => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.put(Math.round(x) + i, Math.round(y) + j, ink); });
    expect(b.dots).toEqual(a.dots);
    expect(c.dots).toEqual(a.dots);
  }
  // a short row is drawn dot by dot, and a long one with `fill`. Both end before the edge of a box that ends in a dot
  for (const w of [10, 30]) {
    const p = new DotPage(40, 24);
    p.within(0, 0, w - 0.5, 2, () => p.rect(0, 0, 40, 2, '#ffffff'));
    expect(Array.from(p.dots.subarray(0, 40)).filter(Boolean).length).toBe(w - 1);
  }
});

/** What `lightOn` did before it had an edge round the drawing. */
function plain(c: Cutout, x: number, y: number, at: readonly [number, number], color: string): Uint32Array {
  const { dots, box } = c, cw = box.x * 2, ch = box.up + box.down, out = new Uint32Array(dots), night = abgr('#14102c'), full = (i: number, j: number) => i >= 0 && j >= 0 && i < cw && j < ch && dots[j * cw + i] !== 0;
  const dx = at[0] - x, dy = at[1] - (y - 18), far = Math.sqrt(dx * dx + dy * dy) || 1, sx = Math.abs(dx) > far * 0.38 ? Math.sign(dx) : 0, sy = Math.abs(dy) > far * 0.5 ? Math.sign(dy) : 0, ink = abgr(color), edge = (i: number, j: number, n: number) => (sx !== 0 && !full(i + sx * n, j)) || (sy !== 0 && !full(i, j + sy * n));
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const n = j * cw + i;
    if (!dots[n]) continue;
    const u = edge(i, j, 1) ? 0.2 : edge(i, j, 2) ? 1 : edge(i, j, 3) ? 0.28 : 0;
    if (u) out[n] = toward(out[n]!, ink, u * 0.6);
    else if (sx && !full(i - sx * 2, j) && full(i - sx, j)) out[n] = toward(out[n]!, night, 0.3 * 0.6);
  }
  return out;
}
test('lightOn puts its light on the same rows of dots', () => {
  const box = { x: 9, up: 14, down: 3 }, dots = new Uint32Array(18 * 17);
  for (let i = 0; i < dots.length; i++) if (rnd() < 0.8) dots[i] = (0xff000000 | Math.floor(rnd() * 0xffffff)) >>> 0;
  for (const at of [[60, 20], [-40, 60], [20, -90], [20, 90], [21, 3]] as const) expect(lightOn({ dots, box } as unknown as Cutout, 20, 40, { lamps: [{ at, color: '#ffb050' }] }).dots).toEqual(plain({ dots, box } as unknown as Cutout, 20, 40, at, '#ffb050'));
});
