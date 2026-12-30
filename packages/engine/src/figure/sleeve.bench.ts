// Benchmark of the sleeves (figure/sleeve.ts), on the mannequin's long sleeves (`top: 'top'`): 4 figures a frame
// with their arms out and moving (a T pose, a reach, a sprint, a run), so the sleeves fill the picture.
// `figure.sleevegl`: each solved and drawn on the GPU (`sleevePiece` built once per figure instance, `sleeveGeos` rebuilds the tube
// each draw) between the cuts of a `FigureLayer`, composited into a target. Engine modules load with import() in
// setup (bun test imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['tpose', 'reach', 'sprint', 'run'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, top: 'top' as const });

export const bench: EffectBench[] = [figureBench('figure.sleevegl', fourFigures(poseOf))];
