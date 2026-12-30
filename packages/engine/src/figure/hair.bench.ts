// Benchmark of the hair (figure/hair.ts), on the mannequin's twin-tails (`hairdo: 'twintail'`: the bob and two
// helix drills): 4 figures a frame in a walk, a run, a crouch and an idle, turning. `figure.hairgl`: each solved and
// drawn on the GPU (the shell and the bangs as meshes on the head, the drills on `Surf`s through `putDrill`)
// between the cuts of a `FigureLayer`, composited into a target. Engine modules load with import() in setup (bun test
// imports this file).
import { figureBench } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'run', 'crouch', 'idle'] as const;

const poseOf = (i: number, t: number) => ({ act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i + t, hairdo: 'twintail' as const });

export const bench: EffectBench[] = [
  figureBench('figure.hairgl', (m, c, t) => {
    for (let i = 0; i < 4; i++) {
      const x = 240 + i * 460;
      m.drawMannequin(c, x, 1000, 0.8, poseOf(i, t), { t, at: (u) => ({ x, y: 1000, scale: 0.8, pose: poseOf(i, u) }) }, 'gpu');
    }
  }),
];
