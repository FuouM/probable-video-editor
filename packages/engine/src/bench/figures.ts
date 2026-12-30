// The parts that the benchmarks of the figure modules (`figure/*.bench.ts`) share. As in `kit.ts`, engine modules load only
// with import() inside the functions, because `bun test` imports the bench files without a DOM.
import type * as mannequin from '../figure/mannequin';
import { defineBench } from './kit';
import type { EffectBench } from './types';

type Mannequin = typeof mannequin;
type MannequinPose = Parameters<Mannequin['drawMannequin']>[4];

/**
 * A benchmark of figures on the GPU: each frame, `draw` draws the figures at time t between the cuts of a `FigureLayer`, and
 * the layer is composited into a target.
 */
export function figureBench(id: string, draw: (m: Mannequin, c: CanvasRenderingContext2D, t: number) => void): EffectBench {
  return defineBench({
    id,
    kind: 'stage',
    async setup({ renderer }) {
      const [THREE, gl, m, { FigureLayer }] = await Promise.all([import('three'), import('../gl'), import('../figure/mannequin'), import('../figure/layer')]);
      const layer = new FigureLayer(renderer);
      const out = new THREE.WebGLRenderTarget(gl.PW, gl.PH, { type: THREE.HalfFloatType });
      return { layer, out, m, t: 0 };
    },
    run(_ctx, s) {
      s.t += 1 / 60;
      draw(s.m, s.layer.begin(), s.t);
      s.layer.end(s.out);
    },
    dispose(_ctx, s) {
      s.layer.dispose();
      s.out.dispose();
    },
  });
}

/** Four mannequins in a row across the picture, figure i in `pose(i, t)`: the `draw` of most figure benchmarks. */
export const fourFigures = (pose: (i: number, t: number) => MannequinPose) => (m: Mannequin, c: CanvasRenderingContext2D, t: number) => {
  for (let i = 0; i < 4; i++) m.drawMannequin(c, 240 + i * 460, 1000, 0.8, pose(i, t), undefined, 'gpu');
};

/** A plain figure style, black on white with a red accent. */
export async function benchStyle() {
  const { FigureStyle } = await import('../figure/style');
  return new FigureStyle({
    ink: '#000000', paper: '#ffffff', accent: '#e8283c', tone: (v) => `rgb(${Math.round(255 * v)},${Math.round(255 * v)},${Math.round(255 * v)})`,
    lw: 2.5, lt: 1.35, stitch: { dash: [5, 4], w: 1.55 },
    halftone: { cell: 6, r: 1.15, shade: 0.22, from: 0.35, span: 0.25 },
    sheet: { ink: 0.0035, paper: 0.89 },
  });
}
