// Benchmark of the hands (figure/hand.ts), on the mannequin's gloved hands (`hands: 'hand'`): 4 figures a frame in
// a walk, a reach, a crouch and an idle, each with a new hand shape every few frames. `figure.handgl`: each solved and
// drawn on the GPU (`HandMeshes`: a
// shape built once, then placed again) between the cuts of a `FigureLayer`, composited into a target. Engine modules
// load with import() in setup (bun test imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'reach', 'crouch', 'idle'] as const;
const SHAPES = ['open', 'fist', 'point', 'peace', 'grab', 'wave'] as const;

const poseOf = (i: number, t: number) => ({
  act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i, hands: 'hand' as const,
  handR: SHAPES[Math.floor(t * 4 + i) % SHAPES.length]!, handL: SHAPES[Math.floor(t * 3 + i + 2) % SHAPES.length]!,
});

export const bench: EffectBench[] = [figureBench('figure.handgl', fourFigures(poseOf))];
