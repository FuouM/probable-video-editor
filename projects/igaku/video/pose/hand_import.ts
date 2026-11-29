// MANO -> Teto HandPose: for each finger the curl and spread whose `fingerJoints` (`@pve/engine/figure/hand` with
// `TETO_HAND` of `_handrig.ts`) bone directions
// best match the MANO ones (`posebridge hands`: `dirs` and `samples.dirs`, Teto hand space), by a grid search on the
// real finger model.
//
//   bun projects/igaku/video/pose/hand_import.ts [hands.json]      (default projects/igaku/out/pose/hands.json)
//
// Prints the round trip of the HAND presets (Teto -> MANO fit -> Teto: curl and spread errors, direction error) and
// adds the DPoser hand samples to the rig library as `pose:hands.dposer@k` (act idle, both hands; `--focus wristR`).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HAND, type HandPose } from '../../../../packages/engine/src/puppet';
import { fingerJoints } from '../../../../packages/engine/src/figure/hand';
import { CAST, TETO_HAND, act, type CastPose } from '../scenes/_cast';

type V3 = [number, number, number];
const OUT = join(import.meta.dir, '../../out/pose');
const inp = JSON.parse(readFileSync(process.argv[2] ?? join(OUT, 'hands.json'), 'utf8')) as {
  dirs: Record<string, V3[][]>; samples: { dirs: V3[][][]; score: number[] };
};

const unit = (a: V3, b: V3): V3 => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };

/** The best curl and spread of finger i for its 3 bone directions, and the mean angle error (deg). */
function fitFinger(i: number, dirs: V3[]): { curl: number; spread: number; err: number } {
  let best = { curl: 0, spread: 0, err: Infinity };
  for (let c = 0; c <= 100; c++) {
    for (let s = -50; s <= 50; s++) {
      const curl: HandPose['curl'] = [0, 0, 0, 0, 0], spread: HandPose['spread'] = [0, 0, 0, 0, 0];
      curl[i] = c / 100; spread[i] = s / 50;
      const j = fingerJoints(TETO_HAND, i, { curl, spread });
      let e = 0;
      for (let k = 0; k < 3; k++) {
        const u = unit(j[k]!, j[k + 1]!), d = dirs[k]!;
        e += Math.acos(Math.max(-1, Math.min(1, u[0] * d[0] + u[1] * d[1] + u[2] * d[2])));
      }
      if (e < best.err) best = { curl: c / 100, spread: s / 50, err: e };
    }
  }
  return { ...best, err: (best.err / 3) * (180 / Math.PI) };
}

function toHand(fingers: V3[][]): { pose: HandPose; err: number[] } {
  const fits = TETO_HAND.fingers.map((_, i) => fitFinger(i, fingers[i]!));
  return { pose: { curl: fits.map((f) => f.curl) as HandPose['curl'], spread: fits.map((f) => f.spread) as HandPose['spread'] }, err: fits.map((f) => f.err) };
}

const fmt = (a: readonly number[]) => a.map((v) => v.toFixed(2)).join(' ');
for (const [name, fingers] of Object.entries(inp.dirs)) {
  const { pose, err } = toHand(fingers);
  const src = HAND[name as keyof typeof HAND] ?? { curl: Array(5).fill(Number(name.slice(4))), spread: [0, 0, 0, 0, 0] };
  const dc = pose.curl.map((v, i) => v - src.curl[i]!), ds = pose.spread.map((v, i) => v - src.spread[i]!);
  console.log(`${name.padEnd(8)} curl ${fmt(pose.curl)} (d ${fmt(dc)})  spread ${fmt(pose.spread)} (d ${fmt(ds)})  dir err ${fmt(err)} deg`);
}
const LIB = join(OUT, 'poses.json');
const lib: Record<string, { frames: CastPose[] }> = existsSync(LIB) ? JSON.parse(readFileSync(LIB, 'utf8')) : {};
const base = { ...act(CAST, 'idle', 0), yaw: 0 };
const frames = inp.samples.dirs.map((fingers, k) => {
  const { pose, err } = toHand(fingers);
  console.log(`sample ${k} (prior ${inp.samples.score[k]!.toFixed(4)}) curl ${fmt(pose.curl)} spread ${fmt(pose.spread)} dir err ${fmt(err)} deg`);
  return { ...base, handR: pose, handL: pose } as CastPose;
});
lib['hands.dposer'] = { frames: JSON.parse(JSON.stringify(frames)) as CastPose[] };
writeFileSync(LIB, JSON.stringify(lib));
console.log(`rig library ${LIB}: ${Object.keys(lib).length} poses`);
