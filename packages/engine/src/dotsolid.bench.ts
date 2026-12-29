// Benchmark of the solids on a page of dots (dotsolid.ts): one place of 320 x 180 dots with towers, stairs, a bridge and a triangle, built
// and shaded in each run. A scene does this once, at load. CPU only. Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotsolid.place',
    kind: 'helper',
    async setup() {
      return { d: await import('./dotsolid') };
    },
    run(_ctx, { d }) {
      const s = new d.Solid(320, 180, false, 160, 90);
      for (let i = 0; i < 4; i++) {
        s.tower([-24 + i * 12, -10, -4], 6, 14, i % 3, 3, i, [4, 5], 6, (['roof', 'teeth', 'dome'] as const)[i % 3]);
        s.stairs([-20 + i * 10, 6, -6], d.STANDS[i * 3]!, 9, 1, 3, i % 3, 7);
      }
      s.arches([-16, 14, 0], d.STANDS[0]!, 30, 4, 8, 1, 7);
      s.tribar([2, 2, -10], 15, 3, [0, 1, 2]);
      s.done();
    },
  }),
];
