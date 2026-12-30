// Benchmark of the legwear (figure/legwear.ts), on the mannequin's socks (`legwear: 'socks'`): 4 figures a frame in
// a walk, a run, a crouch and an idle. `figure.legweargl`: each solved and drawn on the GPU (`legwearCaps` on the
// capsule impostors, the parts of `legwearFrag` in their shader) between the cuts of a `FigureLayer`, composited into
// a target. Engine modules load with import() in setup (bun test imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'run', 'crouch', 'idle'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, legwear: 'socks' as const });

export const bench: EffectBench[] = [figureBench('figure.legweargl', fourFigures(poseOf))];
