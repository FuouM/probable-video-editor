// Benchmark of the footwear (figure/footwear.ts), on the mannequin's shoes (`feet: 'shoe'`): 4 figures a frame in a
// walk, a run, a crouch and an idle. `figure.bootgl`: each solved and drawn on the GPU (`bootPiece` built once per figure instance, `poseBoot` each draw)
// between the cuts of a `FigureLayer`, composited into a target. Engine modules load with import() in setup (bun test
// imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'run', 'crouch', 'idle'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, feet: 'shoe' as const });

export const bench: EffectBench[] = [figureBench('figure.bootgl', fourFigures(poseOf))];
