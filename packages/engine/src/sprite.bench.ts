// Benchmark of the pixel art figures (sprite.ts): one figure with two hand-drawn parts, four limbs and a skirt, made new
// for each frame. A scene keeps the drawings that it made, so this is the cost of a drawing that it has not seen. CPU only.
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'sprite.figure',
    kind: 'helper',
    async setup() {
      const sp = await import('./sprite'), block = (w: number, h: number) => Array.from({ length: h }, () => 'h'.repeat(w));
      return { sp, g: new sp.Dots(57, 62), part: new sp.Dots(57, 62), head: block(16, 18), coat: block(8, 9), i: 0, sink: 0 };
    },
    run(_ctx, s) {
      const { g, part } = s, a = Math.round(4 * Math.sin(s.i++ * 0.7)), lay = () => { g.lay(part, 'o', 'G'); part.clear(); };
      g.clear();
      for (const k of [-1, 1]) { part.limb([[28 + k, 48], [28 + k * a, 53], [28 + k * a, 59]], 1, (n) => (n < 6 ? 's' : 'k')); lay(); }
      part.skirt(28, 47, 6, [4, 5], a / 4, (i) => (i % 3 ? 'k' : 'K')); lay();
      part.stamp(s.coat, 24, 39); lay();
      for (const k of [-1, 1]) { part.limb([[28 + k * 4, 40], [28 + k * 5, 44], [28 + k * 5 + a, 48]], 2, () => 'g'); lay(); }
      g.stamp(s.head, 20, 22, { shift: (j) => (j > 14 ? a / 4 : 0) });
      s.sink += g.rows().length;
    },
  }),
];
