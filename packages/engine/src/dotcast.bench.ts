// Benchmark of figures in a place (dotcast.ts): 16 figures of about 12 x 30 dots with two lamps, air, shadows and a wet floor, on
// 320 x 180 dots. CPU only. Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotcast.crowd',
    kind: 'helper',
    async setup() {
      const { DotCast } = await import('./dotcast'), { DotPage } = await import('./dotpage');
      class Page extends DotPage { t = 0; }
      const make = () => new Page(320, 180), cast = new DotCast(make), coats = ['#c84c5c', '#4c9c94', '#f0b04c', '#5c5494'];
      const players = Array.from({ length: 16 }, (_, i) => ({
        x: 14 + i * 19, y: 110 + ((i * 37) % 60),
        actor: (p: InstanceType<typeof Page>, x: number, y: number) => {
          const step = Math.round(Math.sin(p.t * 6 + i) * 2);
          p.rect(x - 4 + step, y - 8, 3, 9, '#241634');
          p.rect(x + 1 - step, y - 8, 3, 9, '#241634');
          p.rect(x - 6, y - 21, 12, 14, coats[i % 4]!);
          p.rect(x - 5, y - 31, 10, 10, '#f4d0b0');
        },
      }));
      return { cast, page: make(), players };
    },
    run(_ctx, s) {
      s.page.t += 1 / 60;
      s.page.fill('#2a2c5c');
      s.cast.troupe(s.page, s.players, { lamps: [{ at: [90, 60], color: '#ffd890', r: 160 }, { at: [250, 40], color: '#8cc4ff' }], air: { color: '#2a2c5c', k: 0.05, back: 0.4 }, wet: {} });
    },
  }),
];
