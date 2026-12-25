// Benchmark of the sleeves (figure/sleeve.ts), on the mannequin's long sleeves (`top: 'top'`): 4 figures a frame
// with their arms out and moving (a T pose, a reach, a sprint, a run), so the sleeves fill the picture.
// `figure.sleevegl`: each solved and drawn on the GPU (`sleevePiece` built once per figure instance, `sleeveGeos` rebuilds the tube
// each draw) between the cuts of a `FigureLayer`, composited into a target. Engine modules load with import() in
// setup (bun test imports this file).
import { defineBench } from '../bench/kit';
import type { EffectBench } from '../bench/types';

const N = 4;
const ACTS = ['tpose', 'reach', 'sprint', 'run'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, top: 'top' as const });

export const bench: EffectBench[] = [
  defineBench({
    id: 'figure.sleevegl',
    kind: 'stage',
    async setup({ renderer }) {
      const [THREE, gl, m, { FigureLayer }] = await Promise.all([import('three'), import('../gl'), import('./mannequin'), import('./layer')]);
      const layer = new FigureLayer(renderer);
      const out = new THREE.WebGLRenderTarget(gl.PW, gl.PH, { type: THREE.HalfFloatType });
      return { layer, out, m, t: 0 };
    },
    run(_ctx, s) {
      s.t += 1 / 60;
      const c = s.layer.begin();
      for (let i = 0; i < N; i++) s.m.drawMannequin(c, 240 + i * 460, 1000, 0.8, poseOf(i, s.t), undefined, 'gpu');
      s.layer.end(s.out);
    },
    dispose(_ctx, s) {
      s.layer.dispose();
      s.out.dispose();
    },
  }),
];
