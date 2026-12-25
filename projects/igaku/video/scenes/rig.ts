// The rig of Teto for `pve rig -p igaku` (see `@pve/engine/rig`). Poses:
//   idle, resist, coverEars, wave, sleep, victory   the named poses of `_kit.ts` at song time t (the drums move them)
//   act:<name>                                      the acting loops of Teto (`act` of `@pve/characters/teto/acts`) at time t
//   squat                                           the wide squat of verse 1 (埋まった)
//   pose:<name>@<k>                                 frame k of an imported pose (`POSE_LIB`, when the file is there)
// Settings (`--set key=v`): every number field of `TetoPose`, the parts of its vectors as `hip.x`, `footR.y`,
// `reachR.z`, `look.x`, and the named choices: eyes, mouth, hands, expression (`expr`), hands to the head, and
// `drape=off` (the rest skirts that the legs cut, to compare with the draped ones), `plain=on` (the plain variant).
import { rigBoard, type RigFigure, type RigParam, type RigValue } from '@pve/engine/rig';
import { EXPRESSION, HAND } from '@pve/engine/puppet';
import { pose } from './_kit';
import { print2d } from './_print2d';
import { ACTS, CAST, DRAWER, act, tetoProbe, type CastPose, type Eyes, type Mouth, type PoseName } from './_cast';
import { MIC_HAND, PHONE_HAND } from './_tetoprops';

const NAMED: readonly PoseName[] = ['idle', 'resist', 'coverEars', 'wave', 'sleep', 'victory'];
const EYES: readonly Eyes[] = ['open', 'half', 'closed', 'wide', 'x', 'happy', 'wince', 'dream', 'dizzy', 'band'];
const MOUTHS: readonly Mouth[] = ['flat', 'smile', 'frown', 'open', 'o', 'shout', 'taped'];

type Num = { min: number; max: number; doc: string };
const n = (min: number, max: number, doc: string): Num => ({ min, max, doc });

/** Imported poses for the rig: a JSON object `{ <name>: { frames: CastPose[] } }` in the project's output folder
 *  (git ignores it). The DPoser-X pose bridge writes it. */
const POSE_LIB = new URL('../../out/pose/poses.json', import.meta.url);

/** The fields of CastPose that take a name. */
const CHOICES: Record<string, { choices: readonly string[]; doc: string }> = {
  eyes: { choices: EYES, doc: 'eye shape' },
  mouth: { choices: MOUTHS, doc: 'mouth shape' },
  expr: { choices: Object.keys(EXPRESSION), doc: 'face expression preset' },
  handR: { choices: Object.keys(HAND), doc: 'right hand shape' },
  handL: { choices: Object.keys(HAND), doc: 'left hand shape' },
  propR: { choices: ['none', 'phone', 'mic'], doc: '3D prop held in right hand' },
  propL: { choices: ['none', 'phone', 'mic'], doc: '3D prop held in left hand' },
  handsTo: { choices: ['ears', 'face'], doc: 'both hands to the head (IK)' },
  blush: { choices: ['on', 'off'], doc: 'blush' },
  drape: { choices: ['on', 'off'], doc: 'skirts draped over the legs (off: the rest skirts, to compare)' },
  plain: { choices: ['on', 'off'], doc: 'the plain variant (TETO_HAIR_PLAIN hair)' },
};

/** The number fields of CastPose. */
const SCALARS: Record<string, Num> = {
  yaw: n(-2, 2, 'turn: 0 front, 0.5 three-quarter, 1 side, 2 back'),
  pitch: n(-1, 1, 'bow of the upper body (rad)'),
  lean: n(-0.2, 0.9, 'lean of the whole body from the hips (rad, + forward)'),
  twist: n(-1, 1, 'upper body turn against the hips (turns)'),
  body: n(-0.6, 0.6, 'lean from the waist (rad, + her left)'),
  breath: n(0, 1, 'breathing'),
  squash: n(0.6, 1.4, 'squash and stretch about the feet'),
  hipTilt: n(-0.4, 0.4, 'tip of the pelvis (rad)'),
  head: n(-0.6, 0.6, 'head tilt (rad)'),
  headYaw: n(-1, 1, 'head turn (turns)'),
  headPitch: n(-0.6, 0.6, 'nod (rad, + down)'),
  armR: n(-0.8, 2.6, 'right arm raise (rad)'), armL: n(-0.8, 2.6, 'left arm raise (rad)'),
  elbowR: n(-2.4, 2.4, 'right elbow bend (rad)'), elbowL: n(-2.4, 2.4, 'left elbow bend (rad)'),
  flexR: n(-0.5, 2.6, 'right elbow flexion toward the front (rad, a hinge)'), flexL: n(-0.5, 2.6, 'left elbow flexion toward the front (rad, a hinge)'),
  armFwdR: n(-1.4, 1.4, 'right arm swing forward (rad)'), armFwdL: n(-1.4, 1.4, 'left arm swing forward (rad)'),
  wristR: n(-1.4, 1.4, 'right wrist flex (rad)'), wristL: n(-1.4, 1.4, 'left wrist flex (rad)'),
  reachWR: n(0, 1, 'right IK weight'), reachWL: n(0, 1, 'left IK weight'),
  touchR: n(0, 1, 'right hand at its IK target lies on the body'), touchL: n(0, 1, 'left hand at its IK target lies on the body'),
  shrug: n(0, 1, 'shoulder lift'),
  kneeR: n(-1, 1, 'right knee direction'), kneeL: n(-1, 1, 'left knee direction'),
  footYawR: n(-1, 1, 'right foot turn (turns)'), footYawL: n(-1, 1, 'left foot turn (turns)'),
  footPitchR: n(-0.8, 0.8, 'right ankle pitch (rad)'), footPitchL: n(-0.8, 0.8, 'left ankle pitch (rad)'),
  drillMood: n(-1, 1, 'drills: + perk up, - droop'),
  skirtSway: n(-1, 1, 'skirt sway'), strapSway: n(-1, 1, 'strap sway'),
  squint: n(0, 1, 'lower lid raise'), shine: n(0, 1.4, 'eye shine'), pupil: n(0.3, 1.4, 'iris size'),
  browTilt: n(-1, 1, 'brow tilt'), browLift: n(-1, 1, 'brow lift'),
  vocal: n(0, 1, 'mouth opening'), mouthForm: n(-1, 1, 'frown .. smile'), sweat: n(0, 1, 'sweat drop'),
};
/** The vector fields: hip and feet (x, y, z units), reach targets (root space), palm directions (chest space), gaze
 *  (x, y). */
const VECTORS: Record<string, { axes: string; min: number; max: number; doc: string }> = {
  hip: { axes: 'xyz', min: -200, max: 200, doc: 'pelvis shift (units, +y crouches)' },
  footR: { axes: 'xyz', min: -300, max: 300, doc: 'right foot from rest (units, -y lifts)' },
  footL: { axes: 'xyz', min: -300, max: 300, doc: 'left foot from rest (units, -y lifts)' },
  reachR: { axes: 'xyz', min: -1000, max: 1000, doc: 'right wrist IK target (root space)' },
  reachL: { axes: 'xyz', min: -1000, max: 1000, doc: 'left wrist IK target (root space)' },
  handHintR: { axes: 'xyz', min: -1, max: 1, doc: 'way the right palm faces (chest space)' },
  handHintL: { axes: 'xyz', min: -1, max: 1, doc: 'way the left palm faces (chest space)' },
  look: { axes: 'xy', min: -1, max: 1, doc: 'gaze' },
};

function params(): Record<string, RigParam> {
  const out: Record<string, RigParam> = { ...SCALARS, ...CHOICES };
  for (const [k, v] of Object.entries(VECTORS)) for (const ax of v.axes) out[`${k}.${ax}`] = n(v.min, v.max, `${v.doc}: ${ax}`);
  return out;
}

function set(p: CastPose, key: string, v: RigValue): CastPose {
  if (key === 'expr' && typeof v === 'string') {
    const out: CastPose = { ...p, expr: v as CastPose['expr'] };
    delete out.browLift;
    delete out.browTilt;
    delete out.mouthForm;
    delete out.eyeOpenL;
    delete out.eyeOpenR;
    return out;
  }
  if (typeof v === 'string') {
    if ((key === 'propR' || key === 'propL') && v === 'none') {
      const out: CastPose = { ...p };
      delete out[key];
      return out;
    }
    return { ...p, [key]: key === 'blush' || key === 'drape' || key === 'plain' ? v === 'on' : v };
  }
  const [k, ax] = key.split('.');
  if (!ax) return { ...p, [k!]: v };
  const spec = VECTORS[k!];
  if (!spec) throw new Error(`rig: '${k}' is not a vector setting`);
  const i = spec.axes.indexOf(ax);
  if (i < 0) throw new Error(`rig: '${key}': ${k} has the axes ${spec.axes.split('').join(', ')}`);
  const cur = (p as Record<string, unknown>)[k!] as number[] | undefined;
  const vec = [...(cur ?? new Array<number>(spec.axes.length).fill(0))];
  while (vec.length < spec.axes.length) vec.push(0);
  vec[i] = v;
  return { ...p, [k!]: vec };
}

export default rigBoard(async (ctx): Promise<RigFigure<CastPose>> => {
  // the board draws on a print sheet whose figures go to the GPU (`DRAWER` of `_cast.ts`), as every plate of the
  // video does: the rig shows the Teto of the video, not the Canvas2D one (`pve rig cost` still times the Canvas2D
  // draw)
  const sheet = await print2d(ctx);
  const a = ctx.audio;
  const poses: Record<string, (t: number) => CastPose> = {};
  for (const name of NAMED) poses[name] = (t) => pose(a, t, name);
  for (const name of ACTS) poses[`act:${name}`] = (t) => act(CAST, name, t);
  // `pose:<name>@<k>`: frame k (rounded, clamped) of an imported pose. No file (or a page of the dev server in its
  // place): no such poses
  const lib = await fetch(POSE_LIB).catch(() => null);
  const json = lib?.ok && /json/.test(lib.headers.get('content-type') ?? '') ? await lib.json().catch(() => null) : null;
  for (const [name, { frames }] of Object.entries((json ?? {}) as Record<string, { frames: CastPose[] }>)) {
    poses[`pose:${name}`] = (t) => frames[Math.max(0, Math.min(frames.length - 1, Math.round(t)))]!;
  }
  // the wide squat of verse 1 (埋まった): the pelvis down, the feet wide, the arms up under the stack
  poses.squat = () => ({
    yaw: -0.14, hip: [0, 160], body: 0.1, pitch: 0.15, headPitch: -0.3,
    footR: [-150, 0], footL: [150, 0], kneeR: 0.4, kneeL: 0.4,
    reachR: [-145, -850, 55], reachL: [145, -850, 55], handR: 'open', handL: 'open', eyes: 'wince', mouth: 'frown',
  });
  // doomscrolling (verse 2): the phone in both hands at her chest, its screen to her eyes (`phoneFrame` of
  // `_tetoprops.ts`: between the reach targets), each hand on its grip (`PHONE_GRIP`, `PHONE_HAND`)
  poses.phone = () => ({
    yaw: 0.36, pitch: 0.05, headYaw: 0.06, headPitch: 0.28, look: [0.1, 0.65],
    propR: 'phone',
    reachR: [-40, -716, 170], reachWR: 1, handR: PHONE_HAND,
    reachL: [40, -716, 170], reachWL: 1, handL: PHONE_HAND,
    drillL: { size: 0.02 }, drillR: { size: 0.02 },
    eyes: 'half',
  });
  // the field report (verse 2): the mic in her right fist (`micFrame` of `_tetoprops.ts`: it follows the hand), its
  // head before her mouth (`mic`) or held out to the one she asks (`micOut`)
  poses.mic = () => ({
    yaw: 0.2, headPitch: 0.05, look: [0.2, 0.1], mouth: 'open',
    propR: 'mic', handR: MIC_HAND, reachR: [-45, -690, 170], reachWR: 1, handHintR: [0, 0, -1],
  });
  poses.micOut = () => ({
    yaw: 0.2, headYaw: -0.12, look: [-0.5, 0.1],
    propR: 'mic', handR: MIC_HAND, reachR: [-260, -720, 140], reachWR: 1, handHintR: [0.6, 0, 0.8],
  });
  return {
    height: 1010,
    poses,
    params: params(),
    set,
    draw: (c, x, y, scale, p, t, at) => DRAWER.draw(c, x, y, scale, p, { t, at: (u) => ({ x, y, scale, pose: at(u) }) }),
    probe: (p, t, at) => tetoProbe(CAST, p, t, at),
    surface: sheet.surface(true),
    // `gpu`: the Teto of the video (`DRAWER.draw`); `2d`: the Canvas2D Teto (`DRAWER.draw2d`: the GPU route off) on
    // the same sheet with its GPU figures off; `canvas`: the GPU Teto put onto that sheet as pixels
    renderers: [
      { name: 'gpu' },
      { name: 'canvas', surface: sheet.surface(false) },
      {
        name: '2d', surface: sheet.surface(false),
        draw: (c, x, y, scale, p, t, at) => DRAWER.draw2d(c, x, y, scale, p, { t, at: (u) => ({ x, y, scale, pose: at(u) }) }),
      },
    ],
    // known hard frames (`pve rig regress`): the act times are parts of the 1.4118 s act loop (`act` in `_gait.ts`)
    regress: [
      { name: 'kick-chamber', pose: 'act:kick', t: 0.28 * 1.4118 },
      { name: 'back-34', pose: 'idle', t: 0, yaw: 1.5 },
      { name: 'crouch-front', pose: 'act:crouch', t: 0, yaw: 0 },
      { name: 'crouch-yaw-0.5', pose: 'act:crouch', t: 0, yaw: -0.5 },
      { name: 'weep-kneel', pose: 'act:weep', t: 0.5 },
      { name: 'nod-sticker', pose: 'idle', t: 0, set: [['mouth', 'taped'], ['headPitch', 0.45]] },
      { name: 'sprint', pose: 'act:sprint', t: 0.2 },
      { name: 'victory-apex', pose: 'act:victory', t: 0.35 * 1.4118 },
      { name: 'crouch-front-2d', pose: 'act:crouch', t: 0, yaw: 0, renderer: '2d' },
    ],
  };
});
