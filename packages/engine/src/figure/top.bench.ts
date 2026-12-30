// Benchmark of the top (figure/top.ts), on the mannequin's plain top (`top: 'top'`, with its sleeves): 4 figures a
// frame in a walk, a run, a crouch and an idle. `figure.topgl`: each solved and drawn on the GPU (`makeTop` built once per figure instance,
// placed on the chest each draw) between the cuts of a `FigureLayer`, composited into a target. Engine modules load
// with import() in setup (bun test imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'run', 'crouch', 'idle'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, top: 'top' as const });

export const bench: EffectBench[] = [figureBench('figure.topgl', fourFigures(poseOf))];
