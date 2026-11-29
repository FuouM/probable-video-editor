// Teto's rig frames for Pose-Bridge (`posebridge fit`), from the real solve (`tetoBody`). Writes the frames/1
// document (see the Pose-Bridge README) that `teto.map.json` reads.
//
//   bun projects/igaku/video/pose/export.ts [out.json]      (default projects/igaku/out/pose/frames.json)
//
// Figure space (`_teto2d.ts`): units (about 1010 to the tip of the ahoge, feet at y = 0), x toward her left, y DOWN,
// z toward the camera (her front at yaw 0). Every pose has yaw 0. A frame is row-major 3x3: its columns are the
// bone's x, y, z axes in figure space. It can carry the squash and breath scales: Pose-Bridge takes the nearest
// rotation.
//
// Per frame:
//   frames  pelvis, chest, neck, head: the skeleton transforms (identity at rest). footL/R: the boot frame turned by
//           `footFlex` (x across, y down the instep, z toward the toe). The rest pose gives the foot rest frames.
//   joints  pelvis, chest, neck, head (as `tetoProbe`), shoulder/elbow/wrist R/L, hip/knee/ankle R/L (ankle = the top
//           of the boot shaft), pivot R/L (the ankle joint in the boot, `foot.pivot`), shoulderR/L@chest (the
//           shoulder point in chest space: the shrug moves it; the rest pose gives its rest value)
//   axes    kneeR/L: the knee hinge axis of `legOf`
//   meta    set, name, t, u, duty and the source pose (`import.ts` uses it as the base pose)
// The arms are the pose's own (`raw`: `armOf`), before `handsOf` (`_handrig.ts`) settles the hands on her body.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Xf } from '../../../../packages/engine/src/puppet';
import { bootFrame } from '../../../../packages/engine/src/figure/body';
import { gait, mixGait, RUN, SPRINT, WALK } from '../../../../packages/engine/src/figure/gait';
import { ACTS, CAST, act, tetoBody, type Act, type CastPose } from '../scenes/_cast';

type V3 = [number, number, number];
const out = process.argv[2] ?? join(import.meta.dir, '../../out/pose/frames.json');

/** The plain number/vector/string fields of a pose (no functions): enough to rebuild it. */
const plain = (p: CastPose) => JSON.parse(JSON.stringify(p)) as CastPose;

function frames(p: CastPose) {
  const body = tetoBody(CAST, p, undefined, 0.1);
  const R = body.R, b = R.b;
  const joints: Record<string, number[]> = {
    pelvis: b.pelvis.apply([0, -520, 0]), chest: b.chest.apply([0, -700, 0]), neck: b.neck.apply([0, -790, 0]),
    head: b.head.apply([0, -880, 0]),
  };
  for (const a of R.arms) {
    const n = a.s < 0 ? 'R' : 'L';
    joints[`shoulder${n}`] = a.raw.a; joints[`elbow${n}`] = a.raw.b; joints[`wrist${n}`] = a.raw.c;
    joints[`shoulder${n}@chest`] = b.chest.inv().apply(a.raw.a);
  }
  const fr: Record<string, number[]> = {};
  for (const k of ['pelvis', 'chest', 'neck', 'head'] as const) fr[k] = [...(b[k] as Xf).m];
  const axes: Record<string, V3> = {};
  for (const l of R.legs) {
    const n = l.s < 0 ? 'R' : 'L', s = l.s;
    joints[`hip${n}`] = l.l.a; joints[`knee${n}`] = l.l.b; joints[`ankle${n}`] = l.l.c;
    const f = bootFrame(l), k = CAST.body.footFlex(l);
    joints[`pivot${n}`] = f.apply(CAST.body.prop.foot.pivot);
    // the knee axis of `legOf`: the hinge of its ik2
    const knee = (s < 0 ? p.kneeR : p.kneeL) ?? s * 0.25, turn = Math.atan2(s * 6 + knee * 170, 260);
    axes[`knee${n}`] = b.root.dir([Math.cos(turn), 0, -Math.sin(turn)]) as V3;
    // the foot: the boot frame turned about its x axis by the flex (the toe from +z toward the sole, +y)
    const ex = f.dir([1, 0, 0]), ey = f.dir([0, 1, 0]), ez = f.dir([0, 0, 1]);
    const c = Math.cos(k), sn = Math.sin(k);
    const fy = ey.map((v, i) => v * c - ez[i]! * sn), fz = ez.map((v, i) => v * c + ey[i]! * sn);
    fr[`foot${n}`] = [ex[0], fy[0]!, fz[0]!, ex[1], fy[1]!, fz[1]!, ex[2], fy[2]!, fz[2]!];
  }
  return { joints, frames: fr, axes };
}

interface Meta { set: string; name: string; t: number; u?: number; duty?: number; pose: CastPose }
const recs: Meta[] = [];
const front = (p: CastPose): CastPose => ({ ...p, yaw: 0 });
const P1 = 1.4118;
// the gait cycles over one cycle of two steps (her right foot lands at u = 0, her left at 0.5), through the acts that
// play them; `duty` is the part of the cycle a foot is planted (stance from its landing)
const GAITS: [string, (u: number) => CastPose, number][] = [
  ['walk', (u) => act(CAST, 'walk', u * 1.0588), WALK.duty],
  ['run', (u) => act(CAST, 'run', (u * P1) / 2), RUN.duty],
  ['sprint', (u) => act(CAST, 'sprint', (u * P1) / 2), SPRINT.duty],
  // chorus bars 41..45 (`chorus.ts`): the run turns into the sprint over two beats around 嘘が, mixGait(RUN, SPRINT, k)
  ['chorus_k0.5', (u) => ({ ...act(CAST, 'run', 0), ...gait(CAST.body.prop, u, mixGait(RUN, SPRINT, 0.5)) }), mixGait(RUN, SPRINT, 0.5).duty],
];
const STEPS = 48;
for (const [name, f, duty] of GAITS) for (let i = 0; i < STEPS; i++) recs.push({ set: 'gait', name, t: i / STEPS, u: i / STEPS, duty, pose: front(f(i / STEPS)) });
// idle: the sway is sin(1.6 t), one period in 2 pi / 1.6 s
const IDLE_T = (2 * Math.PI) / 1.6;
for (let i = 0; i < 16; i++) recs.push({ set: 'idle', name: 'idle', t: (i * IDLE_T) / 16, pose: front(act(CAST, 'idle', (i * IDLE_T) / 16)) });
// the acting loops (two-step period P1), 8 times each
for (const a of ACTS.filter((x) => !['walk', 'run', 'sprint'].includes(x)) as Act[]) {
  for (let i = 0; i < 8; i++) recs.push({ set: 'act', name: a, t: (i * P1) / 8, pose: front(act(CAST, a, (i * P1) / 8)) });
}

const rest = frames({ yaw: 0 });
const doc = {
  posebridge: 'frames/1',
  units: 'teto figure units, y down, z to camera, x her left',
  rest: {
    joints: { 'shoulderL@chest': rest.joints['shoulderL@chest'], 'shoulderR@chest': rest.joints['shoulderR@chest'] },
    frames: { footL: rest.frames.footL, footR: rest.frames.footR },
  },
  frames: recs.map((r) => ({ key: `${r.name}@${r.t.toFixed(4)}`, meta: { ...r, pose: plain(r.pose) }, ...frames(r.pose) })),
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(doc));
console.log(`wrote ${doc.frames.length} frames to ${out}`);
