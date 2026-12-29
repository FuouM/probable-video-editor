// Benchmark of the depth order (dotdepth.ts): 24 things of about 24 x 30 dots that move past each other, 8 of them with a thing on them, and 600 dots
// of wind between them, on 320 x 180 dots. CPU only. Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotdepth.crowd',
    kind: 'helper',
    async setup() {
      const { DotDepth } = await import('./dotdepth'), { DotPage } = await import('./dotpage');
      class Page extends DotPage { t = 0; }
      const make = () => new Page(320, 180);
      return { space: new DotDepth(make), page: make(), coats: ['#c84c5c', '#4c9c94', '#f0b04c', '#5c5494'] };
    },
    run(_ctx, { space, page, coats }) {
      const t = (page.t += 1 / 60);
      page.fill('#2a2c5c');
      for (let i = 0; i < 24; i++) {
        const x = 160 + 140 * Math.sin(t * 0.4 + i * 1.7), y = 96 + ((i * 37) % 80);
        space.add({ name: `box ${i}`, z: y, draw: (p) => p.rect(x - 12, y - 29, 24, 30, coats[i % 4]!) });
        if (i % 3 === 0) space.add({ name: `on ${i}`, on: `box ${i}`, draw: (p) => p.rect(x - 4, y - 39, 8, 10, '#f4d0b0') });
      }
      space.draw(page);
      for (let i = 0; i < 600; i++) space.dot(page, (i * 7 + t * 90) % 320, 60 + ((i * 13) % 110), 80 + (i % 100), '#ffffff');
    },
  }),
];
