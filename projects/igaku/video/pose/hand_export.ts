// Teto's hand presets as finger joints for Pose-Bridge (`posebridge hands`): the hands/1 document (see the Pose-Bridge
// README). `fingerJoints` (`@pve/engine/figure/hand` with `TETO_HAND`, the hand of the GPU Teto) for each `HAND`
// preset, in hand space (before the mirror of her left hand): thumb toward +x, the fingers along +y, the palm facing +z
// (a curl swings the fingertips to +z). Units of the hand model.
//
//   bun projects/igaku/video/pose/hand_export.ts [out.json]      (default projects/igaku/out/pose/hands_in.json)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HAND, type HandPose } from '../../../../packages/engine/src/puppet';
import { fingerJoints } from '../../../../packages/engine/src/figure/hand';
import { TETO_HAND } from '../scenes/_cast';

const out = process.argv[2] ?? join(import.meta.dir, '../../out/pose/hands_in.json');
const hands: Record<string, { pose: HandPose; fingers: number[][][] }> = {};
for (const [name, pose] of Object.entries(HAND)) hands[name] = { pose, fingers: TETO_HAND.fingers.map((_, i) => fingerJoints(TETO_HAND, i, pose)) };
// a curl sweep of one finger set (all fingers at the same curl, no spread): the coupling of the joints
for (let k = 0; k <= 10; k++) {
  const c = k / 10, pose: HandPose = { curl: [c, c, c, c, c], spread: [0, 0, 0, 0, 0] };
  hands[`curl${c.toFixed(1)}`] = { pose, fingers: TETO_HAND.fingers.map((_, i) => fingerJoints(TETO_HAND, i, pose)) };
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({
  posebridge: 'hands/1', axes: { thumb: '+x', fingers: '+y', palm: '+z' }, order: ['thumb', 'index', 'middle', 'ring', 'pinky'], hands,
}));
console.log(`wrote ${Object.keys(hands).length} hands to ${out}`);
