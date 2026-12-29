// Benchmark of the sizes of a picture of dots (dotscale.ts): a page of 320 x 180 with moving boxes, made smaller, made finer and put on
// half dots. CPU only.
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotscale.zoom',
    kind: 'helper',
    async setup() {
      const d = await import('./dotscale'), { DotPage } = await import('./dotpage'), page = new DotPage(320, 180);
      return { d, page, small: new d.DotShrink(320, 180, 200, 112), half: new d.HalfDots(320, 180), fine: new Uint32Array(640 * 360), keep: new Uint8Array(320 * 180), view: new Uint32Array(160 * 90), i: 0 };
    },
    run(_ctx, s) {
      const { d, page: p } = s, t = s.i++ / 60;
      p.fill('#141a3c');
      for (let i = 0; i < 90; i++) p.rect((i * 37 + t * 20) % 320, (i * 53) % 170, 14, 9, i % 2 ? '#4c78b8' : '#f0b04c');
      p.line(0, 20, 319, 160, '#f8dfd2');
      s.small.of(p.dots);
      d.finer(p.dots, 320, 180, s.fine);
      s.half.flush(p.dots);
      s.half.coarse(p.dots);
      for (let y = 0; y < 90; y++) for (let x = 0; x < 160; x++) s.view[y * 160 + x] = d.reduced(p.dots, 320, 180, x * 2 + 1, y * 2 + 1, 2, s.keep);
    },
  }),
];
