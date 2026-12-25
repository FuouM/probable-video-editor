// Benchmark of GPU figures on an ordinary canvas (figure/oncanvas.ts): the 4 mannequins of `figure.top2d` (the Canvas2D
// painters) and `figure.topgl` (the layers of a `FigureLayer`) on a `Layer2D`, each rendered, read back and put on the canvas. Engine modules load with import() in setup (bun test
// imports this file).
import { defineBench } from '../bench/kit';
import type { EffectBench } from '../bench/types';

const N = 4;
const ACTS = ['walk', 'run', 'crouch', 'idle'] as const;

export const bench: EffectBench[] = [
  defineBench({
    id: 'figure.oncanvas',
    kind: 'stage',
    async setup() {
      const [gl, m] = await Promise.all([import('../gl'), import('./mannequin')]);
      return { layer: new gl.Layer2D(), m, t: 0 };
    },
    run(_ctx, s) {
      s.t += 1 / 60;
      s.layer.clear('#f4f1ea');
      for (let i = 0; i < N; i++) {
        const p = { act: ACTS[i]!, actT: s.t + i * 0.1, yaw: 0.4 * i, top: 'top' as const };
        s.m.drawMannequin(s.layer.ctx, 240 + i * 460, 1000, 0.8, p, undefined, 'canvas');
      }
      s.layer.upload();
    },
    dispose(_ctx, s) {
      s.layer.dispose();
    },
  }),
];
