// Benchmark of the page of dots (dotpage.ts), at the size of a full pixel art scene (320 x 180). CPU only.
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotpage.scene',
    kind: 'helper',
    async setup() {
      const d = await import('./dotpage'), figure = Array.from({ length: 40 }, (_, j) => (j % 3 ? '..hhhhssssgggg..' : '...ooooooooooo..'));
      return { d, page: new d.DotPage(320, 180), figure, inks: { h: '#f0c860', s: '#f8dfd2', g: '#303048', o: '#1c1830' }, i: 0 };
    },
    run(_ctx, s) {
      const { d, page: p } = s, t = s.i++ / 60, light = d.abgr('#ffd8a0');
      p.fill('#141a3c');
      for (let i = 0; i < 160; i++) p.rect((i * 37 + t * 20) % 320, 60 + ((i * 53) % 100), 14, 9, d.mix('#4c78b8', '#f0b04c', (i % 9) / 9));
      for (let i = 0; i < 24; i++) p.poly([[i * 14, 60], [i * 14 + 7, 48 + 4 * Math.sin(t + i)], [i * 14 + 14, 60]], '#8c6c9c');
      for (let i = 0; i < 12; i++) p.within(i * 26, 100, 22, 40, () => p.path([[0, 0], [22, 40], [22, 0], [0, 40]], '#e8ecff'));
      for (let i = 0; i < 8; i++) p.spr(s.figure, s.inks, 20 + i * 40, 170, i % 2 === 1);
      p.each(0, 0, 320, 180, (v, x, y) => (d.dither(x, y, 1 - Math.hypot(x - 160, y - 90) / 120) ? d.blend(v, light, 9) : v));
    },
  }),
];
