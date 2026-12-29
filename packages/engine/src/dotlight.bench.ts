// Benchmark of the light on a page of dots (dotlight.ts): a street of 320 x 180 dots with 24 lamps in one DotLights, a soft light, a
// halo, a veil and a shade. CPU only. Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotlight.lamps',
    kind: 'helper',
    async setup() {
      const l = await import('./dotlight'), { DotPage } = await import('./dotpage');
      return { l, page: new DotPage(320, 180), lights: new l.DotLights(320, 180), i: 0 };
    },
    run(_ctx, s) {
      const { l, page: p, lights } = s, t = s.i++ / 60;
      p.fill('#141a3c');
      for (let i = 0; i < 40; i++) p.rect(i * 8, 60 + ((i * 53) % 60), 7, 120, i % 2 ? '#2c2458' : '#38305e');
      lights.start(p);
      lights.shut([140, 80, 40, 30]);
      for (let i = 0; i < 24; i++) lights.add(i * 14, 70 + ((i * 37) % 90), 30, i % 3 ? '#f0b04c' : '#8cc4ff', 0.5 + 0.3 * Math.sin(t * 3 + i));
      lights.fall(p);
      l.shine(p, 160, 90, 60, '#ffd890', 0.6);
      l.glow(p, 60, 40, 24, '#ff8c9c', 0.6);
      l.veil(p, 0, 140, 320, 40, '#4c78b8', (_x, y) => (y - 140) / 60);
      l.shade(p, 200, 20, 100, 60, '#0c0a20', 0.4);
    },
  }),
];
