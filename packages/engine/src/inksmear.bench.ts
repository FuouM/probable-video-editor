// Benchmark of the ink smear (inksmear.ts): a hammer that swings and a word of five letters that is thrown, both fast on every
// frame, into a Layer2D, then uploaded and sampled. In a video a smear shows on the one or two drawings of a hit. Engine
// modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const HAMMER = [[-11, 0], [-11, -330], [-95, -330], [-95, -450], [95, -450], [95, -330], [11, -330], [11, 0]] as const;
const WORD = Array.from({ length: 5 }, (_, i) => [[0, 0], [130, 0], [130, 50], [50, 50], [50, 110], [130, 110], [130, 220], [0, 220]].map(([x, y]) => [x! + i * 170, y!] as const));

export const bench: EffectBench[] = [
  defineBench({
    id: 'inksmear.hit',
    kind: 'helper',
    async setup() {
      const [{ Layer2D, makeRT }, { inkSmear }] = await Promise.all([import('./gl'), import('./inksmear')]);
      return { layer: new Layer2D(), rt: makeRT(), inkSmear, n: 0 };
    },
    run({ engine, renderer }, s) {
      const L = s.layer, c = L.ctx, at = s.n++ / 12;
      L.clear();
      s.inkSmear(c, HAMMER, (p, t) => { const a = t * 12 * 1.1, k = Math.cos(a), m = Math.sin(a); return [600 + p[0] * k - p[1] * m, 540 + p[0] * m + p[1] * k]; }, at, { fps: 12, color: '#141414' });
      s.inkSmear(c, WORD, (p, t) => [960 + (t - at) * 12 * 500 + p[0], 700 + p[1]], at, { fps: 12, color: '#e8283c', seed: s.n });
      engine.comp.draw(renderer, L.upload(), s.rt);
    },
    dispose(_, s) {
      s.layer.dispose();
      s.rt.dispose();
    },
  }),
];
