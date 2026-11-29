// SMPL-X -> Teto: the rig records of Pose-Bridge (`rig` groups of `fit`, `project`, `sample`, `complete`; built by
// the `to_rig` part of `teto.map.json`, in Teto figure space) become TetoPose fields. The real solve (`tetoBody`)
// checks them.
//
//   bun projects/igaku/video/pose/import.ts [in.json ...]      (default out/pose/fit.json and out/pose/proj.json)
//
// Each input adds its groups to the rig library projects/igaku/out/pose/poses.json: `pose:<name>.<group>@<frame>` on
// `pve rig` (`rig.ts`), and the source poses (item meta.pose) as `<name>.teto`. A completion item is named
// `<name><t>_<fill>`. For the group `fit` it prints the round trip Teto -> SMPL-X -> Teto: the joints of the imported
// pose against the source pose (figure units).
//
// Record fields: frames.pelvis = the SMPL-X global orient; frames.chest = Kabsch of the neck and shoulder points about
// spine1; frames.head = Kabsch of jaw and eyes about the head joint; frames.footR/L = Kabsch of ball and heel about
// the ankle (all rotations against the SMPL-X rest, row-major); dirs = unit limb directions; axes.R/L = the knee
// hinge axis (hip world rotation x the measured SMPL-X knee axis).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { euler, type V3, type Xf } from '../../../../packages/engine/src/puppet';
import { bootFrame, type BodyLeg } from '../../../../packages/engine/src/figure/body';
import { CAST, tetoBody, type CastPose } from '../scenes/_cast';

const ANKLE = CAST.body.prop.foot.ankle;

const TURN = Math.PI / 2;
const OUT = join(import.meta.dir, '../../out/pose');
type M = number[];
interface Rec { frames: Record<string, M>; dirs: Record<string, V3>; axes: Record<'L' | 'R', V3> }
interface Meta { name?: string; t?: number; fill?: string; pose?: CastPose }
interface Item { key: string; meta?: Meta; ground?: boolean }
interface Input { items: Item[]; rig: Record<string, Rec[]> }

const mul = (a: M, b: M): M => Array.from({ length: 9 }, (_, i) => a[(i / 3 | 0) * 3]! * b[i % 3]! + a[(i / 3 | 0) * 3 + 1]! * b[3 + i % 3]! + a[(i / 3 | 0) * 3 + 2]! * b[6 + i % 3]!);
const tr = (a: M): M => [a[0]!, a[3]!, a[6]!, a[1]!, a[4]!, a[7]!, a[2]!, a[5]!, a[8]!];
const col = (a: M, j: number): V3 => [a[j]!, a[3 + j]!, a[6 + j]!];
const norm = (v: readonly number[]): V3 => { const l = Math.hypot(v[0]!, v[1]!, v[2]!); return [v[0]! / l, v[1]! / l, v[2]! / l]; };
const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/** Yaw, pitch, roll of a rotation in the order of `euler` (R = Ry(yaw) Rx(pitch) Rz(roll), its sign conventions). */
function eulerOf(m: M): V3 {
  const p = Math.asin(Math.max(-1, Math.min(1, m[5]!)));
  return [Math.atan2(m[2]!, m[8]!), p, Math.atan2(m[3]!, m[4]!)];
}

/** Head turn, nod, tilt (rad) whose neck (0.3) and head (0.7) rotations (`solveBones`) compose to `rel`: Gauss-Newton. */
function headOf(rel: M): V3 {
  const f = (a: V3) => mul(euler(0.3 * a[0], 0.3 * a[1], 0.3 * a[2]), euler(0.7 * a[0], 0.7 * a[1], 0.7 * a[2]));
  let a = eulerOf(rel);
  for (let it = 0; it < 8; it++) {
    const r = f(a).map((v, i) => v - rel[i]!);
    const Jc = [0, 1, 2].map((k) => { const b: V3 = [...a]; b[k] += 1e-5; return f(b).map((v, i) => (v - f(a)[i]!) / 1e-5); });
    // normal equations J^T J d = -J^T r (3x3)
    const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Jc[i]!.reduce((s, v, k) => s + v * Jc[j]![k]!, 0)));
    const g = [0, 1, 2].map((i) => -Jc[i]!.reduce((s, v, k) => s + v * r[k]!, 0));
    const det = (m: number[][]) => m[0]![0]! * (m[1]![1]! * m[2]![2]! - m[1]![2]! * m[2]![1]!) - m[0]![1]! * (m[1]![0]! * m[2]![2]! - m[1]![2]! * m[2]![0]!) + m[0]![2]! * (m[1]![0]! * m[2]![1]! - m[1]![1]! * m[2]![0]!);
    const D = det(A);
    const d = [0, 1, 2].map((k) => det(A.map((row, i) => row.map((v, j) => (j === k ? g[i]! : v)))) / D);
    a = [a[0] + d[0]!, a[1] + d[1]!, a[2] + d[2]!];
  }
  return a;
}

/** The fields that the import sets: the rest of a base pose (face, hands, breath, squash, shrug, wrist) stays. */
const JOINT_FIELDS = ['yaw', 'pitch', 'lean', 'twist', 'body', 'hipTilt', 'head', 'headYaw', 'headPitch', 'headX', 'armR', 'armL', 'elbowR', 'elbowL',
  'armFwdR', 'armFwdL', 'flexR', 'flexL', 'reachR', 'reachL', 'reachWR', 'reachWL', 'handsTo', 'handsW', 'footR', 'footL', 'kneeR', 'kneeL',
  'footYawR', 'footYawL', 'footPitchR', 'footPitchL'] as const;

/** The foot frame of a solved leg: the boot frame turned by `footFlex` (as export.ts). */
function footFrame(l: BodyLeg): M {
  const f = bootFrame(l), k = CAST.body.footFlex(l), ex = f.dir([1, 0, 0]), ey = f.dir([0, 1, 0]), ez = f.dir([0, 0, 1]);
  const c = Math.cos(k), s = Math.sin(k);
  const fy = ey.map((v, i) => v * c - ez[i]! * s), fz = ez.map((v, i) => v * c + ey[i]! * s);
  return [ex[0], fy[0]!, fz[0]!, ex[1], fy[1]!, fz[1]!, ex[2], fy[2]!, fz[2]!];
}
const legOf = (p: CastPose, s: -1 | 1) => tetoBody(CAST, p, undefined, 0.1).R.legs.find((l) => l.s === s)!;
const FOOT0 = { R: footFrame(legOf({ yaw: 0 }, -1)), L: footFrame(legOf({ yaw: 0 }, 1)) };

/** A TetoPose from a Pose-Bridge rig record `x` over a base pose. `ground`: put the lower ankle on the floor (a pose
 *  with no place of its own: a sample); else the base's hip offset holds (the round trip). */
export function toTeto(x: Rec, base: CastPose = {}, ground = false): CastPose {
  const p: CastPose = { ...base };
  for (const k of JOINT_FIELDS) delete (p as Record<string, unknown>)[k];
  const [py, px, pz] = eulerOf(x.frames.pelvis!), [ty, sp, sz] = eulerOf(mul(tr(x.frames.pelvis!), x.frames.chest!));
  Object.assign(p, { yaw: py / TURN, pitch: sp / 0.8, lean: px - 0.2 * (sp / 0.8), hipTilt: pz, twist: ty / TURN, body: sz });
  const [hy, hp, hr] = headOf(mul(tr(x.frames.chest!), x.frames.head!));
  Object.assign(p, { headYaw: hy / TURN, headPitch: hp, head: hr });
  // arms: invert `armOf`'s FK in the chest frame
  const chest = tetoBody(CAST, p, undefined, 0.1).R.b.chest;
  for (const s of [-1, 1] as const) {
    const n = s < 0 ? 'R' : 'L';
    const sph = (d: V3) => { const v = norm(chest.inv().dir(d)); return { a: Math.atan2(s * v[0], v[1]), f: Math.asin(Math.max(-1, Math.min(1, v[2]))) }; };
    const u = sph(x.dirs[`upper${n}`]!), f = sph(x.dirs[`fore${n}`]!);
    const elbow = f.a - u.a + 0.06;
    Object.assign(p, { [`arm${n}`]: u.a - 0.62, [`elbow${n}`]: elbow, [`armFwd${n}`]: u.f, [`flex${n}`]: f.f - u.f - Math.max(0, elbow) * 0.15 });
  }
  // legs: the knee axis, then the ankle points with Teto's own bones under her hips (which the planted feet lower)
  const root0 = tetoBody(CAST, p, undefined, 0.1).R.b.root;
  for (const s of [-1, 1] as const) {
    const n = s < 0 ? 'R' : 'L', h = root0.inv().dir(x.axes[n]), out = Math.atan2(-h[2], h[0]);
    (p as Record<string, unknown>)[`knee${n}`] = (260 * Math.tan(out) - s * 6) / 170;
  }
  // the hips before the planted feet pull the pelvis down (`plantDrop`: no foot within 24 units of the floor). A
  // carried hip takes the base's own drop with it (the source joints are after it); a grounded pose puts its lower
  // ankle on the floor
  const sq = p.squash ?? 1;
  const lifted = (q: CastPose): CastPose => ({ ...q, footR: [0, -100, 0], footL: [0, -100, 0] });
  const pelvisY = (q: CastPose) => tetoBody(CAST, q, undefined, 0.1).R.b.pelvis.apply([0, -520, 0])[1];
  const hip = [...(p.hip ?? [0, 0, 0])] as number[];
  if (!ground) hip[1] = (hip[1] ?? 0) + (pelvisY(base) - pelvisY(lifted(base))) / sq;
  p.hip = [hip[0] ?? 0, hip[1] ?? 0, hip[2] ?? 0];
  const R = tetoBody(CAST, lifted(p), undefined, 0.1).R;
  const f: Record<string, V3> = {};
  for (const l of R.legs) {
    const n = l.s < 0 ? 'R' : 'L', H = l.l.a, th = x.dirs[`thigh${n}`]!, sh = x.dirs[`shin${n}`]!;
    const T: V3 = [0, 1, 2].map((i) => H[i]! + 201 * th[i]! + 124 * sh[i]!) as V3;
    const loc = R.b.root.inv().apply(T);
    f[n] = [loc[0] - l.s * 48, loc[1] * sq + ANKLE, loc[2]];
  }
  if (ground) {
    const low = Math.max(f.R![1], f.L![1]);
    p.hip = [p.hip[0], p.hip[1] - low / sq, p.hip[2] ?? 0];
    f.R![1] -= low; f.L![1] -= low;
  }
  p.footR = f.R; p.footL = f.L;
  // feet: the turn from the foot's cross axis (the boot's x is (cos fy, 0, -sin fy) for the turn fy, whatever the toe
  // does: a kneeling foot points its toe down), then the pitch that gives the foot its flex
  for (const s of [-1, 1] as const) {
    const n = s < 0 ? 'R' : 'L', Fd = mul(x.frames[`foot${n}`]!, FOOT0[n]), cx = col(Fd, 0), toe = col(Fd, 2);
    (p as Record<string, unknown>)[`footYaw${n}`] = Math.atan2(-cx[2], cx[0]) / TURN - (p.yaw ?? 0);
    const l = legOf(p, s), bf = bootFrame(l);
    const k = Math.atan2(dot(toe, bf.dir([0, 1, 0])), dot(toe, bf.dir([0, 0, 1])));
    let lo = -1.6, hi = 1.6;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (CAST.body.footFlex({ ...l, pitch: mid }) < k) lo = mid; else hi = mid;
    }
    (p as Record<string, unknown>)[`footPitch${n}`] = (lo + hi) / 2;
  }
  return p;
}

/** The joints of a pose (figure units), as export.ts reads them. */
function joints(p: CastPose): Record<string, V3> {
  const R = tetoBody(CAST, p, undefined, 0.1).R, b = R.b, o: Record<string, V3> = {};
  const ap = (x: Xf, y: number) => x.apply([0, y, 0]);
  Object.assign(o, { pelvis: ap(b.pelvis, -520), chest: ap(b.chest, -700), neck: ap(b.neck, -790), head: ap(b.head, -880) });
  // the arms of the pose (`raw`), before `handsOf` settles the hands on her body: the contact is Teto's own
  for (const a of R.arms) { const n = a.s < 0 ? 'R' : 'L'; o[`shoulder${n}`] = a.raw.a; o[`elbow${n}`] = a.raw.b; o[`wrist${n}`] = a.raw.c; }
  for (const l of R.legs) { const n = l.s < 0 ? 'R' : 'L'; o[`hip${n}`] = l.l.a; o[`knee${n}`] = l.l.b; o[`ankle${n}`] = l.l.c; }
  return o;
}

/** The library name of an item: its meta name, and for a completion its source time and fill (`run0.125_legs`). */
const libName = (it: Item) => (it.meta?.fill ? `${it.meta.name}${it.meta.t}_${it.meta.fill}` : (it.meta?.name ?? it.key));

const LIB = join(OUT, 'poses.json');
mkdirSync(dirname(LIB), { recursive: true });
const lib: Record<string, { frames: CastPose[] }> = existsSync(LIB) ? JSON.parse(readFileSync(LIB, 'utf8')) : {};
const plainPose = (p: CastPose) => JSON.parse(JSON.stringify(p)) as CastPose;
const files = process.argv.slice(2).length ? process.argv.slice(2) : [join(OUT, 'fit.json'), join(OUT, 'proj.json')];
for (const file of files) {
  const inp = JSON.parse(readFileSync(file, 'utf8')) as Input;
  const groups = Object.keys(inp.rig);
  const byName = new Map<string, number[]>();
  inp.items.forEach((it, i) => byName.set(libName(it), [...(byName.get(libName(it)) ?? []), i]));
  for (const [name, idx] of byName) {
    if (inp.items[idx[0]!]!.meta?.pose) lib[`${name}.teto`] = { frames: idx.map((i) => inp.items[i]!.meta!.pose!) };
    for (const g of groups) {
      lib[`${name}.${g}`] = { frames: idx.map((i) => plainPose(toTeto(inp.rig[g]![i]!, inp.items[i]!.meta?.pose, inp.items[i]!.ground ?? false))) };
    }
  }
  if (groups.includes('fit')) {
    // round trip: Teto -> SMPL-X (fit) -> Teto, joint distances in figure units over each pose set
    const err: Record<string, number[]> = {}, byPose: Record<string, number[]> = {};
    for (const [name, idx] of byName) {
      for (const [k, i] of idx.entries()) {
        const a = joints(inp.items[i]!.meta!.pose!), b = joints(lib[`${name}.fit`]!.frames[k]!);
        for (const j of Object.keys(a)) {
          const e = Math.hypot(a[j]![0] - b[j]![0], a[j]![1] - b[j]![1], a[j]![2] - b[j]![2]);
          (err[j] ??= []).push(e);
          (byPose[name] ??= []).push(e);
        }
      }
    }
    console.log(Object.entries(byPose).map(([n, v]) => `${n} ${(v.reduce((s, x) => s + x, 0) / v.length).toFixed(1)}/${Math.max(...v).toFixed(1)}`).join('  '));
    const all = Object.values(err).flat().sort((x, y) => x - y);
    console.log(`round trip Teto -> SMPL-X -> Teto over ${inp.items.length} poses: joint error mean ${(all.reduce((s, v) => s + v, 0) / all.length).toFixed(2)} units, ` +
      `p95 ${all[Math.floor(all.length * 0.95)]!.toFixed(2)}, max ${all[all.length - 1]!.toFixed(2)} (figure ~1010 tall)`);
    console.log(Object.entries(err).map(([j, v]) => `${j} ${(v.reduce((s, x) => s + x, 0) / v.length).toFixed(1)}/${Math.max(...v).toFixed(1)}`).join('  '));
  }
}
writeFileSync(LIB, JSON.stringify(lib));
console.log(`rig library ${LIB}: ${Object.keys(lib).length} poses`);
