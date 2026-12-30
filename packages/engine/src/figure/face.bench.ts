// Benchmark of the face (figure/face.ts), on the mannequin's simple face (`face: 'simple'`: dot eyes, brows, a mouth
// that opens for the visemes) with its bob: 4 figures a frame in a walk, a reach, a crouch and an idle, turning, each
// with a new expression and a sung viseme every few frames. `figure.facegl`: each solved (`solveFace`) and drawn on
// the GPU (the eye and mouth patches with their shaders, posed by `poseFace`) between the cuts of a `FigureLayer`, composited into a target. Engine modules
// load with import() in setup (bun test imports this file).
import { figureBench, fourFigures } from '../bench/figures';
import type { EffectBench } from '../bench/types';

const ACTS = ['walk', 'reach', 'crouch', 'idle'] as const;
const EXPRS = ['neutral', 'happy', 'angry', 'sad', 'shock', 'sing'] as const;
const VISEMES = ['a', 'i', 'u', 'e', 'o', 'closed'] as const;

const poseOf = (i: number, t: number) => ({
  act: ACTS[i]!, actT: t + i * 0.1, yaw: 0.4 * i + 0.5 * Math.sin(t), face: 'simple' as const, hairdo: 'bob' as const,
  expr: EXPRS[Math.floor(t * 2 + i) % EXPRS.length]!, viseme: VISEMES[Math.floor(t * 6 + i) % VISEMES.length]!, vocal: 0.7, look: [Math.sin(t), 0] as [number, number],
});

export const bench: EffectBench[] = [figureBench('figure.facegl', fourFigures(poseOf))];
