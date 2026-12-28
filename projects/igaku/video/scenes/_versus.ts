// Chorus 2, bars 67 .. 74 (93.52 .. 105.0): the versus screen, a 2D fighting game in the print look. Dr. Kidori
// plays the CPU side through the HUD; he never shows. It is the sequel of the character creator of the interlude.
//   カオが                     verse 2 ran NOW LOADING to MATCH FOUND on its last beat: the VS splash wipes in on the
//                              first snare and the VS slams on the second; ROUND 1 on the snare of beat 2 and FIGHT!!
//                              on its scream; the two fighters dash in on the two snares of beat 3; the HP bars sweep in
//                              on the two sweeps of beat 4
//   鈍器になっちゃうヨ          two jabs on the hardcore snares, four on the sub kicks, the wind-up on the two notes of the
//                              hook and the headbutt K.O. on DROP IT; the snares and the K.O. have a 2-frame impact
//                              inversion and a hit stop
//   偽が                       the K.O. goes to video review (審議中)
//   権利を取ったんだ            the judge's decision: three cards flip one a beat, all Dr. Kidori, all 偽; the © 権利
//                              seal lands on the copy's portrait; YOU LOSE rises on the rising note; ユ！ on beat 4
//   無くなってほしい煩悩が      ROUND 108, on the stage of round 1: she (Teto-Bonnou) hits one copy on each beat
//                              (jab, kick, uppercut, flying knee, hook, kick), the combo climbs by 18
//                              to 108 and the 108 ticks of the copies' bar go out; the copies hop in, step on the
//                              beat and feint at her back; the picture breaks into JPEG blocks on beat 3 of bar 72
//   どうやら                   the CPU restores the copies from backup: they drop in and close in on her
//   生き延びてしまった          a montage of close shots that fill the frame, a cut on each of the five 8th-note hits:
//                              each of the four copies lands a direct hit on her (jab, hook, kick, uppercut), then
//                              two fists at once; her bar goes down in steps to 1 HP
//   生き延びてしまったんだ!!   she takes the upper hand: a montage of four close shots on the 8th notes, a direct hit
//                              on each copy (uppercut, kick, headbutt, flying knee); on beat 2 of bar 74 the four
//                              crash to the floor at her feet (K.O.), and on ん she strikes her victory pose over
//                              them: 生存. On beat 4 the curtain closes from both sides on her pose
// Every function is a pure function of song time. The crowd is on twos (`onTwos`) and `chorus.ts` solves it ahead.
import type { AudioData } from '@pve/engine/audio';
import { glyphStart, type Line, type Lyrics } from '@pve/engine/lyrics';
import { expression } from '@pve/engine/puppet';
import { clamp01, lerp, rnd, springImpulse } from '@pve/engine/util';
import { burst, circle } from '@pve/engine/draw2d';
import { FONT, H, P, W, hold, label, tone, type LabelOpts, type Pt } from './_print2d';
import { backOut, bonnou, clone, ease, easeIn, easeIO, onTwos, stabLines, teto } from './_kit';
import { STRIP_TOP, kanji, strip, sung } from './_type2d';
import { BEAT, barBeat } from './_time';
import { DRAWER, WILD, express, mixPoses, variantAt, type CastPose } from './_cast';
import { yu } from './_chorus';
import type { Two } from './_chorus2';
import type { JpegOpts } from '@pve/engine/jpeg';

/** The floor line under the fighters (the lyric strip starts at 870). */
const FLOOR = 858;
/** The hit stop: how long the fighters hold at a hit (s), and how long the impact inversion shows (2 frames). */
const STOP = 0.09, FLASH = 2 / 30;
/** The 8th note. */
const H8 = BEAT / 2;
/** The sprite box of a crowd copy: half width, height above and below its feet (px). */
const CROWD_BOX: [number, number, number] = [190, 420, 30];
/** The copy's genes (the 偽 genus): blindfold, the 偽 stamp on the hair. */
const NISE = (k: number): CastPose => ({ ...express(variantAt('nise', k)), quickCloth: true });

/** Plain type on whole px. */
const say = (c: CanvasRenderingContext2D, text: string, x: number, y: number, o: LabelOpts = {}) => label(c, text, Math.round(x), Math.round(y), o);

// ---------- the times ----------

/** The times of the versus screen: every move and impact locks to the beats, the snares and the 8th notes. */
export interface VsTimes {
  wipe: number; slam: number; fight: number; call: number; dash: number[];
  sweeps: number[]; hits: number[]; stops: number[]; hook: number[]; ko: number; review: number; decide: number;
  cards: number[]; seal: number; lose: number; yu: number; r108: number; combo: number[]; jpeg: number; restore: number;
  gang: number[]; orch: number[]; back: number[]; down: number; strike: number; end: number;
}

function vsTimes(a: AudioData, L: Line[]): VsTimes {
  const b = barBeat(a), Q = BEAT / 4;
  // round 1: two jabs on the hardcore snares of bar 68 beat 1, four on the sub kicks of beat 2 (16ths), the headbutt
  // K.O. on DROP IT (beat 4)
  const hits = [b(68, 1), b(68, 1) + H8, ...[0, 1, 2, 3].map((i) => b(68, 2) + i * Q), b(68, 4)];
  return {
    wipe: L[38]!.start, slam: b(67, 1) + H8, fight: b(67, 2), call: b(67, 2) + H8, dash: [b(67, 3), b(67, 3) + H8],
    sweeps: [b(67, 4), b(67, 4) + H8], hits, stops: [hits[0]!, hits[1]!, hits[6]!], hook: [b(68, 3), b(68, 3) + H8], ko: hits[6]!,
    review: b(69, 1), decide: b(69, 2), cards: [b(69, 3), b(69, 4), b(70, 1)], seal: b(70, 2), lose: b(70, 3), yu: b(70, 4),
    // six beats from beat 2 of bar 71 to the beat before どうやら: eighteen copies a hit
    r108: b(71, 1), combo: Array.from({ length: 6 }, (_, i) => b(71, 2) + i * BEAT), jpeg: b(72, 3), restore: b(72, 4),
    // the five full-band 8th-note hits (102.00 .. 102.70) of 生き延びてしまった, and the orchestral hits to bar 74 beat 2
    gang: [0, 1, 2, 3, 4].map((i) => b(73, 1) + i * H8),
    orch: a.events('hits', b(73, 1) - 0.05, b(74, 3)).filter(([, v]) => v >= 0.5).map(([at]) => at),
    // her four hits back on the 8th notes from bar 73 beat 4; the copies go down on bar 74 beat 2
    back: [0, 1, 2, 3].map((i) => b(73, 4) + i * H8), down: b(74, 2),
    strike: glyphStart(L[45]!, 'ん'), end: L[46]!.start,
  };
}

/** Bar 72 beat 3 (the JPEG and the taper): the frame is saved again as a JPEG, worse on each 16th of the beat, until
 *  the restore. Undefined at any other t: the frame shows clean. */
export function vsJpeg(a: AudioData, L: Line[], t: number): JpegOpts | undefined {
  const T = vsTimes(a, L), th = hold(t, 24);
  if (th < T.jpeg || th >= T.restore) return undefined;
  const k = Math.min(3, Math.floor(((th - T.jpeg) / (T.restore - T.jpeg)) * 4));
  return { quality: [30, 12, 5, 2][k]!, passes: 1 + Math.min(2, k), shift: [3, 5] };
}

// ---------- keyed motion ----------

/** A key of a motion: at time t the figure starts to move to `v`, and arrives `dur` s later along `curve` (`backOut`
 *  overshoots and settles). */
type Key<V> = readonly [t: number, v: V, dur?: number, curve?: (u: number) => number];

/** Pose p0 moved by u toward p1: a blend of the two for u in 0..1; past 1 (an overshoot) every number and every
 *  number in a list goes on past p1 by as much as it came. */
function toward(p0: CastPose, p1: CastPose, u: number): CastPose {
  if (u <= 0) return p0;
  if (u < 1) return mixPoses([[p0, 1 - u], [p1, u]]);
  if (u === 1) return p1;
  const o: Record<string, unknown> = { ...p1 }, A = p0 as Record<string, unknown>, B = p1 as Record<string, unknown>;
  for (const k of Object.keys(B)) {
    const x = A[k], y = B[k];
    if (typeof x === 'number' && typeof y === 'number') o[k] = y + (y - x) * (u - 1);
    else if (Array.isArray(x) && Array.isArray(y)) o[k] = y.map((v: number, j) => v + (v - ((x[j] as number) ?? v)) * (u - 1));
  }
  return o as CastPose;
}

/** A pose keyed in time: from each key the figure moves from the pose before to the key's pose (default 0.2 s, eased
 *  in and out), then holds it, and `live` keeps the held pose breathing. */
function keyed(th: number, keys: readonly Key<CastPose>[]): CastPose {
  let i = 0;
  while (i < keys.length && keys[i]![0] <= th) i++;
  if (i <= 1) return keys[0]![1];
  const [t1, p1, d = 0.2, f = easeIO] = keys[i - 1]!;
  return toward(keys[i - 2]![1], p1, f(clamp01((th - t1) / d)));
}

/** A number keyed in time, as `keyed`. */
function keyedN(th: number, keys: readonly Key<number>[]): number {
  let i = 0;
  while (i < keys.length && keys[i]![0] <= th) i++;
  if (i <= 1) return keys[0]![1];
  const [t1, v1, d = 0.2, f = easeIO] = keys[i - 1]!;
  return lerp(keys[i - 2]![1], v1, f(clamp01((th - t1) / d)));
}

/** The fighter's bounce on the beat at time t: 0 on the beat, 1 a little after it (the hips dip). */
const bounce = (t: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * ((t - LIVE_T0) / BEAT - 0.15));
/** A downbeat of the section (93.52): the bounce counts the beats from it. */
const LIVE_T0 = 93.52;

/** A held pose kept alive at time tr: the bounce on the beat (`bob` px of hip dip, default 16 times `amt`), a slow
 *  sway of the lean, the head and the yaw, and the guard hands bobbing out of phase. `amt` scales it (0 is still). */
function live(p: CastPose, tr: number, seed: number, amt = 1, bob = 16 * amt): CastPose {
  const s = (f: number, ph: number) => Math.sin(tr * f + seed * 1.7 + ph);
  const hip = (p.hip ?? [0, 0]) as number[];
  return {
    ...p,
    hip: [hip[0]! + 5 * amt * s(1.3, 0), hip[1]! + bob * bounce(tr), ...hip.slice(2)] as CastPose['hip'],
    lean: (p.lean ?? 0) + 0.025 * amt * s(2.1, 1),
    head: (p.head ?? 0) + 0.05 * amt * s(1.7, 2),
    yaw: (p.yaw ?? 0) + 0.04 * amt * s(1.1, 5),
    armR: (p.armR ?? 0) + 0.07 * amt * s(3.3, 3),
    armL: (p.armL ?? 0) + 0.07 * amt * s(2.9, 4),
  };
}

/** The time a fighter shows at th: frozen for the hit stop after each hit. */
const stopped = (th: number, hits: readonly number[]) => {
  for (const h of hits) if (th >= h && th < h + STOP) return h;
  return th;
};

// ---------- the poses ----------

/** Her fight stance, turned three-quarter to +x (side 1) or -x (side -1): guard up, the feet wide, the knees bent
 *  and the weight low. */
const stance = (side = 1, rock = 0): CastPose => ({
  yaw: 0.55 * side, lean: 0.1, hip: [6 * rock, 66], footR: [-110, 0, 55], footL: [105, 0, -65], kneeR: -0.55, kneeL: 0.55,
  armR: 0.9, elbowR: 2.1, armFwdR: 0.8, armL: 0.8, elbowL: 2.2, armFwdL: 0.5, fistR: true, fistL: true,
  headPitch: 0.16, browTilt: -0.6, eyes: 'open', quickCloth: true,
});
/** The wind-up of the headbutt: she rears back, her chin up. */
const WIND: CastPose = { ...stance(), lean: -0.16, pitch: -0.28, headPitch: -0.32, headYaw: -0.15, eyes: 'wide', mouth: 'shout', armFwdR: -0.4, armFwdL: -0.5, elbowR: 1.4, elbowL: 1.4 };
/** The headbutt: forehead first, her face turned three-quarter to us, fists thrown back. */
const BUTT: CastPose = {
  ...stance(), yaw: 0.5, headYaw: -0.6, lean: 0.32, pitch: 0.34, headPitch: -0.18, eyes: 'wince', mouth: 'shout', expr: 'angry',
  armR: 0.3, armFwdR: -0.8, elbowR: 1.1, armL: 0.3, armFwdL: -0.6, elbowL: 1.0, footR: [-60, -20, -200], footL: [60, 0, 90], footPitchR: 0.6,
};
/** She wins round 1: a fist pump. */
const PUMP: CastPose = { ...stance(), yaw: 0.3, lean: 0, armR: 2.6, elbowR: 0.3, armFwdR: 0.2, mouth: 'shout', eyes: 'happy', headPitch: -0.1 };
/** A jab at the copy (+x): the hips turned into it, one fist straight out and the other at her chin (`alt`: the other
 *  hand). */
const JAB = (alt: boolean): CastPose => {
  const p: CastPose = { ...stance(1), yaw: 0.7, lean: 0.24, twist: 0.25, hip: [0, 84], footR: [-150, 0, 110], footL: [110, 0, -120], armR: 1.5, armFwdR: 1.45, elbowR: 0.05, armL: 0.85, elbowL: 2.3, armFwdL: 0.85, headPitch: 0.08, mouth: 'shout', eyes: 'wide' };
  return alt ? { ...p, twist: -0.1, armL: 1.5, armFwdL: 1.45, elbowL: 0.05, armR: 0.85, elbowR: 2.3, armFwdR: 0.85 } : p;
};

/** The copy's stance (side -1), smug. */
const cStance = (rock = 0): CastPose => ({ ...NISE(0), ...stance(-1, rock), browTilt: 0, mouth: 'smile', expr: 'smug' });
/** The copy struck: head snapped back, arms flung. */
const STRUCK: CastPose = {
  ...NISE(0), expr: 'shock', mouth: 'o', yaw: -0.5, lean: -0.16, pitch: -0.28, headPitch: -0.6, head: 0.25,
  armR: 2.0, elbowR: 0.5, armL: 1.5, elbowL: 0.9, armFwdR: 0.5, armFwdL: 0.7, footR: [-40, -80, 60], footL: [40, -10, -30], footPitchR: 0.5,
};

// ---------- the crowd ----------

/** A figure of the crowd on its own clock (`onTwos`): its sprite slot, what it acts (tag), its clock phase and rate
 *  (frames a second: 8 for the copies, 2 for the portraits, which only change face), its place and its draw. */
export interface VsFigure {
  slot: string; tag: string; phase: number; fps: number; x: number; y: number; rot: number;
  /** A portrait: drawn under this box clip (x, y, size). */
  clip?: [number, number, number];
  /** The sprite box on a software canvas (default `CROWD_BOX`). */
  box?: [number, number, number];
  draw: (g: CanvasRenderingContext2D, th: number) => void;
}

/** The places of the copies round her in round 108 (feet, scale) and the order of her hits. The copies stand as big
 *  as she does: two near copies in reach of her fist, two outer copies in reach of her kick. On each beat she takes
 *  one side: a punch to the near copy, then a kick to the outer copy. Four copies: each GPU figure is built and drawn
 *  on its own, so the far crowd is smoothed clones (`clone`). */
const RING: [number, number, number][] = [[700, 852, 0.63], [1220, 852, 0.63], [420, 846, 0.6], [1500, 846, 0.6]];
const ORDER = [1, 3, 0, 2];
/** How long a copy she hits flies, and when the next copy at that place drops in after the hit (s): the near copy
 *  comes back when she has left its place after the kick. */
const FLY = 0.3, DROP = 0.32;
/** The clock of the copies (frames a second): each copy redraws on its own phase of it. */
const CROWD_FPS = 12;
/** The clock of a copy at rest (frames a second). */
const REST_FPS = 4;

/** Who is in the HUD's portraits now: their face. */
function portraits(a: AudioData, T: VsTimes, th: number): [CastPose, CastPose, string, string] {
  if (th < T.r108) {
    const lost = th >= T.lose, ko = th >= T.ko;
    const her: CastPose = lost ? { expr: 'sad', eyes: 'closed', tears: 1 } : th >= T.decide ? { expr: 'shock', mouth: 'o' } : { expr: 'angry', mouth: 'shout' };
    const it: CastPose = th >= T.decide ? { ...NISE(0), expr: 'smug' } : ko ? { ...NISE(0), expr: 'shock', mouth: 'o' } : { ...NISE(0), expr: 'smug' };
    return [her, it, lost ? 'lose' : th >= T.decide ? 'shock' : 'angry', th >= T.decide ? 'smug' : ko ? 'ko' : 'smug'];
  }
  const hurt = th >= T.gang[0]! && th < T.back[0]!, won = th >= T.down;
  return [hurt ? { ...bonnou(a, T.r108, 1), eyes: 'x' } : bonnou(a, T.r108, 1), won ? { ...NISE(3), expr: 'shock', mouth: 'o' } : { ...NISE(3), expr: 'blank' }, hurt ? 'down' : 'bonnou', won ? 'ko' : 'blank'];
}

/** The figures of the versus screen at frame time t, each on its own clock (`onTwos`): the leads (her and the copy,
 *  24 fps), the HUD portraits and the copies of round 108. `chorus.ts` solves them ahead at load. */
export function vsCrowd(a: AudioData, L: Line[], lyrics: Lyrics, t: number): VsFigure[] {
  const T = vsTimes(a, L), out: VsFigure[] = leads(a, lyrics, T, t);
  const th = t;
  if (t < T.fight || t >= T.end) return out;
  // the portraits (not on the VS splash and the decision screen). Each comes in and changes face a few frames after
  // the other, and redraws at most every 2 s, so the two never rebuild on one frame. A picture held that long does not
  // blink: a blink would stay on it
  const face = (o: CastPose, flip: number) => {
    const { eyeOpenL, eyeOpenR } = expression(o.expr ?? 'neutral');
    return (g: CanvasRenderingContext2D, tr: number) => teto(g, a, tr, 0, 0, 0.5, 'idle', { yaw: 0.35 * flip, eyeOpenL, eyeOpenR, ...o, quickCloth: true, drape: false });
  };
  for (const i of [0, 1]) {
    const tp = t - (2 + 2 * i) / 30;
    if (tp < T.fight || (tp >= T.decide && tp < T.r108)) continue;
    const [her, it, ht, it2] = portraits(a, T, tp);
    out.push(i === 0
      ? { slot: 'vsP0', tag: ht, phase: 0.37, fps: 0.5, x: 115, y: 99 + 430, rot: 0, clip: [40, 24, 150], draw: face(her, 1) }
      : { slot: 'vsP1', tag: it2, phase: 1.13, fps: 0.5, x: W - 115, y: 99 + 430, rot: 0, clip: [W - 190, 24, 150], draw: face(it, -1) });
  }
  if (t < T.r108 || t >= T.end) return out;
  // the shot of the frame: the copies are drawn at its zoom, so the sprites stay sharp in a close-up
  const cam = r108Shot(T, t), zs = cam.z, box = CROWD_BOX.map((v) => Math.ceil(v * zs * 1.45)) as [number, number, number];
  // round 108: the copies in the ring; each hit sends one flying and the next drops in. Each copy decides what it
  // acts on its own clock (`CROWD_FPS`, its own phase), so the copies do not all rebuild on one frame
  RING.forEach(([x0, y0, s], k) => {
    const side = x0 < 960 ? 1 : -1, phase = ((k + 0.5) / RING.length) / CROWD_FPS, tk = hold(t - phase, CROWD_FPS) + phase;
    // they come in one by one under the ROUND 108 card, and come back one by one from the restore
    const come = T.r108 + (k * BEAT) / RING.length, back0 = T.restore + (k * BEAT) / (2 * RING.length);
    if (tk < come) return;
    const restored = tk >= back0;
    const mine = T.combo.map((h, i) => [h, i] as const).filter(([, i]) => ORDER[i % ORDER.length] === k);
    const last = mine.filter(([h]) => th >= h).pop();
    const n = mine.filter(([h]) => tk >= h).length;
    // the copy she hit flies out over her shoulder: its place and turn move on every frame, its pose is one throw
    if (last && th < last[0] + FLY && th < back0) {
      const u = (th - last[0]) / FLY, [fx, fy] = view(cam, t, x0 - side * 900 * u, y0 - 700 * u + 900 * u * u);
      out.push({
        slot: `vsF${k}`, tag: `fly${last[1]}|${cam.k}`, phase, fps: REST_FPS, x: fx, y: fy, rot: -side * 4 * u, box,
        draw: (g, tr) => teto(g, a, tr, 0, 0, s * zs, 'resist', { ...NISE((last[1] + 1) % 4), expr: 'shock', mouth: 'o', eyes: 'x', armR: 2.4, armL: 2.2, pinCloth: true }),
      });
    }
    // the copy at its place: none between the hit and its drop
    if (last && th < last[0] + DROP && th < back0) return;
    // `pin`: the cloth turns with the thighs (cheap, for the copies in the ring). In the close shots of the montages a
    // pinned skirt and peplum cut into a thigh that kicks or knees, so there the cloth solves
    const copy = (tag: string, genus: number, x: number, y: number, rot: number, fps: number, pose: (tr: number) => CastPose, pin = true) => {
      const [vx, vy] = view(cam, t, x, y);
      out.push({
        slot: `vsC${k}`, tag: `${tag}|${cam.k}`, phase, fps, x: vx, y: vy, rot, box,
        draw: (g, tr) => teto(g, a, tr + k * 0.37, 0, 0, s * zs, 'idle', { ...NISE(genus), ...pose(tr), pinCloth: pin }),
      });
    };
    // the montage of their hits: each shot shows only the copy that hits, in its reach of her (the fifth shot: the
    // two near copies). The cut is on the hit, so the copy starts in the blow and settles back to its guard
    if (th >= T.gang[0]! && th < T.back[0]!) {
      const g = T.gang.filter((q) => th >= q).length - 1, at = T.gang[g]!, m = MOVES[GANG[g]!];
      if (g < 4 ? g !== k : k > 1) return;
      const blow = m.pose(side), guard: CastPose = { ...stance(side), browTilt: 0 };
      copy(`gang${g}`, k, 960 - side * m.reach, y0, 0, 24, (tr) => (tr - at < 0.13 ? blow : toward(blow, guard, backOut((tr - at - 0.13) / 0.12))), false);
      return;
    }
    // the montage of her hits: each shot shows only the copy she hits, knocked back from its place (an uppercut
    // lifts it off its feet)
    if (th >= T.back[0]! && th < T.down) {
      const j = T.back.filter((q) => th >= q).length - 1, u = ease((th - T.back[j]!) / 0.12), m = BACK[j]!;
      if (ORDER[j] !== k) return;
      copy(`back${j}`, k, x0 - side * 50 * u, y0 - (m === 'upper' ? 80 * u : 0), -side * 0.12 * u, 24, () => struck(side, k, MOVES[m].at < 600), false);
      return;
    }
    // the four go down: each is thrown off its feet, turns over in the air and crashes flat on the floor, its head
    // at her feet (the two outer copies behind the two near ones)
    if (th >= T.down) {
      const u = clamp01((th - T.down - k * 0.02) / 0.26), near = k < 2;
      copy('down', k, lerp(x0, 960 - side * (near ? 640 : 860), ease(u)), y0 + (near ? 10 : -110) * u - 260 * Math.sin(Math.PI * u), side * 1.45 * easeIO(u), u < 1 ? CROWD_FPS : REST_FPS,
        () => ({ ...struck(side, k), armR: 2.6, armL: 2.4 }));
      return;
    }
    // the copy on its toes. It comes in with a hop from the outside (after the restore: a drop from above), then
    // steps to her and back on each beat with a small hop. Its place moves on every frame; its sprite redraws at
    // `CROWD_FPS` only while it acts and slower after. After the restore each copy is of another genus
    const genus = restored ? k : n % 4, born = restored ? back0 : last ? last[0] + DROP : come;
    const u = clamp01((th - born) / 0.18), beat = (th - LIVE_T0) / BEAT + k * 0.37;
    const inX = restored ? 0 : -side * 240 * (1 - ease(u)), inY = restored ? -760 * (1 - easeIn(u)) : -150 * Math.sin(Math.PI * u);
    // a feint: on each of her hits the copy across from the one she hits jabs at her back
    const fi = th < T.restore ? T.combo.findIndex((h, i) => th >= h && th < h + H8 && ORDER[(i + 2) % ORDER.length] === k) : -1;
    const feint = (tr: number) => (fi >= 0 ? Math.sin(Math.PI * clamp01((tr - T.combo[fi]!) / H8)) : 0);
    // after the restore the copies close in on her, a fist drawn back
    const closing = (tr: number) => (restored ? ease((tr - back0 - 0.18) / 0.15) : 0);
    const x = x0 + inX + side * (22 * Math.sin(2 * Math.PI * beat) + 70 * feint(th) + 50 * closing(th));
    const y = y0 + inY - 16 * Math.abs(Math.sin(Math.PI * beat)) * u;
    const rest: CastPose = { ...stance(side), browTilt: 0 }, jab = MOVES.jab.pose(side);
    const wind: CastPose = { ...rest, lean: -0.08, twist: -0.3 * side, armR: 1.3, armFwdR: -0.3, elbowR: 2.0, mouth: 'smile' };
    const act = fi >= 0 ? `feint${fi}` : closing(th) > 0 ? 'close' : 'stand';
    copy(`${act}|${genus}|${restored ? 'r' : n}`, genus, x, y, 0, act !== 'stand' || t - born < 0.35 ? CROWD_FPS : REST_FPS,
      (tr) => live(fi >= 0 ? toward(rest, jab, feint(tr)) : restored ? toward(rest, wind, closing(tr)) : rest, tr, k + 3, 0.7, 0));
  });
  return out;
}

/** The sprite box of a lead (the software canvas only). */
const LEAD_BOX: [number, number, number] = [800, 1300, 300];
/** The floor of round 1: the fighters stand lower and larger than in round 108, their feet behind the lyric strip. */
const R1_FLOOR = 915;

/** How far the halves of the VS splash still are from their places (px). */
const slideIn = (T: VsTimes, th: number) => Math.round((1 - ease((th - T.wipe) / 0.12)) * 700);

/** The copy of her strike k, and the side it stands on. */
const r108Target = (k: number) => RING[ORDER[k % ORDER.length]!]!;
const r108Side = (k: number) => (r108Target(k)[0] < 960 ? -1 : 1);
/** Strike k is a high kick: the outer copies (index 2 and 3 of `RING`) stand out of the reach of her fist. */
const r108Kick = (k: number) => ORDER[k % ORDER.length]! >= 2;
/** A blow: how far from the target the striker stands (stage px), how high it lands on the target (figure units over
 *  its feet), and the pose of a striker that faces `side`. */
interface Move { reach: number; at: number; pose: (side: number) => CastPose }
const MOVES = {
  /** A straight punch with the hips turned into it and the other fist at the chin. */
  jab: { reach: 250, at: 800, pose: (side) => ({ ...stance(side), yaw: 0.7 * side, lean: 0.24, twist: 0.25 * side, hip: [0, 84], footR: [-150, 0, 110], footL: [110, 0, -120], armR: 1.5, armFwdR: 1.45, elbowR: 0.05, armL: 0.85, elbowL: 2.3, armFwdL: 0.85, headPitch: 0.08, mouth: 'shout', eyes: 'wide' }) },
  /** A hook: the arm bent square, the whole trunk swung round with it. */
  hook: { reach: 190, at: 800, pose: (side) => ({ ...stance(side), yaw: 0.3 * side, lean: 0.2, twist: 0.6 * side, hip: [0, 74], footR: [-140, 0, 90], footL: [110, 0, -100], armR: 1.6, armFwdR: 0.7, elbowR: 1.55, armL: 0.5, elbowL: 1.2, armFwdL: -0.5, headPitch: 0.1, head: 0.12 * side, mouth: 'shout', eyes: 'wince' }) },
  /** An uppercut: she jumps into it, the fist over her head, her chin up. */
  upper: { reach: 180, at: 760, pose: (side) => ({ ...stance(side), yaw: 0.6 * side, lean: -0.14, pitch: -0.16, hip: [0, -60], footR: [-80, -90, 60], footL: [70, -30, -60], kneeR: -0.3, kneeL: 0.3, armR: 2.6, armFwdR: 1.0, elbowR: 0.9, armL: 0.5, elbowL: 1.6, armFwdL: -0.3, headPitch: -0.22, mouth: 'shout', eyes: 'wide', drillMood: 0.6 }) },
  /** A headbutt: forehead first, the fists thrown back. */
  butt: { reach: 230, at: 780, pose: (side) => ({ ...stance(side), yaw: 0.5 * side, headYaw: -0.6 * side, lean: 0.32, pitch: 0.34, headPitch: -0.18, eyes: 'wince', mouth: 'shout', armR: 0.3, armFwdR: -0.8, elbowR: 1.1, armL: 0.3, armFwdL: -0.6, elbowL: 1.0, footR: [-60, -20, -200], footL: [60, 0, 90], footPitchR: 0.6 }) },
  /** A high kick, the body leaning back from it. */
  kick: { reach: 330, at: 430, pose: (side) => ({ ...stance(side), yaw: 1.3 * side, lean: -0.22, pitch: -0.1, hip: [0, 40], footR: [-30, -420, 420], footPitchR: 0.5, kneeR: -0.2, footL: [60, 0, -40], armR: 0.5, elbowR: 2.0, armFwdR: 0.6, armL: 1.3, elbowL: 0.4, armFwdL: -0.6, headPitch: 0.05, mouth: 'shout', eyes: 'wince' }) },
  /** A flying knee: both feet off the floor, the arms thrown wide. */
  knee: { reach: 200, at: 470, pose: (side) => ({ ...stance(side), yaw: 1.15 * side, lean: 0.1, pitch: 0.1, hip: [0, -110], footR: [-20, -330, 240], footPitchR: 0.9, footL: [50, -60, -150], footPitchL: 0.7, armR: 1.9, elbowR: 0.6, armFwdR: -0.4, armL: 1.8, elbowL: 0.7, armFwdL: -0.5, headPitch: 0.1, mouth: 'shout', eyes: 'wide', drillMood: 0.6 }) },
} satisfies Record<string, Move>;
type MoveName = keyof typeof MOVES;
/** Her moves through the combo: on the near copies and on the outer copies, each list in turn. */
const NEAR: MoveName[] = ['jab', 'upper', 'hook', 'butt', 'jab', 'hook'], FAR: MoveName[] = ['kick', 'knee', 'kick'];
const r108Move = (k: number): MoveName => (r108Kick(k) ? FAR[(k >> 1) % FAR.length]! : NEAR[(k >> 1) % NEAR.length]!);
/** The blows of the two montages: the copies' five on her, her four on them. */
const GANG: MoveName[] = ['jab', 'hook', 'kick', 'upper', 'jab'], BACK: MoveName[] = ['upper', 'kick', 'butt', 'knee'];
/** Where a move sends its target, as a turn from straight ahead (rad, negative is up): the crimson slab of its impact
 *  inversion lies on that side. */
const SENDS: Record<MoveName, number> = { jab: 0, hook: 0.3, upper: -1.15, butt: 0.15, kick: -0.25, knee: -0.6 };
/** Where she stands for strike k with move m (stage px): the reach of the move short of the copy. */
const r108X = (k: number, m: MoveName = r108Move(k)) => r108Target(k)[0] - r108Side(k) * MOVES[m].reach;
/** Her strike k; her guard to that side between. */
const r108Strike = (k: number, m: MoveName = r108Move(k)): CastPose => MOVES[m].pose(r108Side(k));
/** The copy `k` struck while it faces `side`: its head snapped back, or folded over a blow to the belly (`low`). */
const struck = (side: number, k: number, low = false): CastPose => ({
  ...STRUCK, ...NISE(k), expr: 'shock', mouth: 'o', eyes: 'x', yaw: 0.5 * side, head: -0.25 * side,
  ...(low ? { pitch: 0.5, headPitch: 0.35, lean: 0.1, armR: 0.9, armL: 0.8 } : {}),
});
/** The size of her figure in round 108. */
const HER_S = 0.68;
/** Where gang hit k lands on her (stage px). */
const gangAt = (k: number): Pt => [960, FLOOR - MOVES[GANG[k]!].at * HER_S];
/** Where her hit back j lands on its copy (stage px). */
const backAt = (j: number): Pt => [r108Target(j)[0], r108Target(j)[1] - MOVES[BACK[j]!].at * r108Target(j)[2]];
/** The sounds of the blows of the two montages. */
const GANG_SFX = ['バキッ', 'ドゴッ', 'ガッ', 'ドカッ', 'グシャ'], BACK_SFX = ['バキッ', 'ドゴッ', 'ガッ', 'ズドン'];
/** How long the impact inversion of a blow of a montage shows (s). */
const IMPACT = 0.1;
/** Her place in round 108 (stage px): she closes to each copy in the last 0.08 s before the strike, holds, and goes
 *  back to the middle on the restore. In her montage she stands at each copy from the cut, and goes back to the middle
 *  when the copies go down. */
const r108HerX = (T: VsTimes, th: number) => keyedN(th, [
  [T.r108, 960], ...T.combo.map((h, k): Key<number> => [h - 0.08, r108X(k), 0.08, easeIn]), [T.restore, 960, 0.25],
  ...T.back.map((h, j): Key<number> => [h, r108X(j, BACK[j]), 0.001]), [T.down, 960, 0.2],
]);

/** A shot of round 108: the stage point at the middle of the picture (px), the zoom, its start; `k` names it. A
 *  `still` shot does not drift. */
interface Shot { k: number; at: number; cx: number; cy: number; z: number; still: boolean }

/** The shots of round 108, a cut on each beat: wide on the ROUND 108 card; on each beat of the combo close on her and
 *  the two copies of the side she takes, closer each time; wide on the restore; then the two montages, a close shot
 *  on each blow where it lands (their five hits on her, her four hits on them); wide when the copies go down. */
function r108Shots(T: VsTimes): Shot[] {
  const s: [number, number, number, number][] = [[T.r108, 960, 540, 1]];
  for (let j = 0; j < T.combo.length / 2; j++) s.push([T.combo[2 * j]!, 960 + 220 * r108Side(2 * j), 470, 1.7 + 0.1 * j]);
  s.push([T.restore, 960, 540, 1]);
  // a blow to the head: very close on the face it lands on (an uppercut: wider, the jump is in the frame); a blow to
  // the belly: both trunks
  const close = (q: number, [x, y]: Pt, m: MoveName, to: number): [number, number, number, number] =>
    (MOVES[m].at < 600 ? [q, x - 120 * to, y - 70, 2.1] : m === 'upper' ? [q, x - 90 * to, y - 20, 2.2] : [q, x - 50 * to, y + 10, 3]);
  T.gang.forEach((q, k) => s.push(k < 4 ? close(q, gangAt(k), GANG[k]!, k % 2 ? -1 : 1) : [q, 960, gangAt(k)[1] + 10, 2.7]));
  T.back.forEach((q, j) => s.push(close(q, backAt(j), BACK[j]!, r108Side(j))));
  // the copies go down: a little closer; her pose: close on her face and her raised fist
  s.push([T.down, 960, 560, 1.15], [T.strike, 960, FLOOR - 690 * HER_S, 2.2]);
  // her victory pose is the one shot that stands still
  return s.map(([at, cx, cy, z], k) => ({ k, at, cx, cy, z, still: at === T.strike }));
}

/** The shot at time th. */
function r108Shot(T: VsTimes, th: number): Shot {
  const s = r108Shots(T);
  let i = 0;
  while (i + 1 < s.length && s[i + 1]!.at <= th) i++;
  return s[i]!;
}

/** How far a close shot has drifted at th (px): 40 px a beat for each step of zoom, to the left and the right in
 *  turn. */
const drift = (s: Shot, th: number) => (s.still ? 0 : (s.k % 2 ? 1 : -1) * 40 * (s.z - 1) * (th - s.at) / BEAT);

/** The picture point of stage point (x, y) in shot s at th. */
const view = (s: Shot, th: number, x: number, y: number): Pt => [960 + drift(s, th) + (x - s.cx) * s.z, 540 + (y - s.cy) * s.z];

/** Set the context to draw stage points as shot s shows them at th, `f` of the way (a far wall takes less of the zoom). */
function shoot(c: CanvasRenderingContext2D, s: Shot, th: number, f = 1) {
  const z = 1 + (s.z - 1) * f;
  c.translate(960 + drift(s, th) * f, 540);
  c.scale(z, z);
  c.translate(-(960 + (s.cx - 960) * f), -(540 + (s.cy - 540) * f));
}
/** Her alarm on the restore, a gang hit that rocks her (a blow to the belly folds her), the sag after the fifth,
 *  and her victory pose (she stands tall, a fist up, the other hand at her hip). */
const ALARM: CastPose = { ...stance(1), yaw: 0.1, eyes: 'wide', mouth: 'o', browTilt: 0.4, sweat: 0.6 };
const rocked = (k: number): CastPose => {
  const s = k % 2 ? 1 : -1;
  return {
    ...stance(s), yaw: 0.3 * s, lean: -0.22, pitch: -0.3, headPitch: -0.4, head: 0.2 * s, eyes: 'x', mouth: 'o', armR: 1.2, armL: 1.1, elbowR: 0.8, elbowL: 0.8,
    ...(MOVES[GANG[k]!].at < 600 ? { pitch: 0.5, headPitch: 0.3, lean: 0.1 } : GANG[k] === 'upper' ? { headPitch: -0.7, hip: [0, 10] as [number, number] } : {}),
  };
};
const CROUCH: CastPose = { ...stance(1), yaw: 0.1, pitch: 0.55, hip: [0, 120], eyes: 'half', mouth: 'flat', browTilt: -0.9, sweat: 0.8 };
const VICTORY: CastPose = {
  ...stance(1), yaw: 0.15, lean: 0, hip: [0, 8], footR: [-85, 0, 20], footL: [85, 0, -20], kneeR: -0.15, kneeL: 0.15,
  armR: 2.75, elbowR: 0.2, armFwdR: 0.1, armL: 0.55, elbowL: 1.9, armFwdL: 0, headPitch: -0.12, browTilt: -0.3, eyes: 'happy', mouth: 'shout',
};

/** The survivor in round 108 at th: she comes into each hit in its last 0.08 s, holds the blow 0.07 s and settles
 *  back to her guard with an overshoot; the gang hits rock her (each a snap, then she sways back) and she sags after
 *  the fifth; then her four hits back; she turns to us when the copies go down and strikes her pose on ん. */
function survivor(a: AudioData, T: VsTimes, th: number): CastPose {
  const grow = clamp01((th - T.r108) / (T.restore - T.r108));
  const body = bonnou(a, th, th >= T.back[0]! ? 1 : 0.3 + 0.7 * grow);
  const with_ = (p: CastPose, amt: number): CastPose => ({ ...body, ...live(p, th, 0, amt) });
  /** Strike `last` of the list `at`, and the wind into the next one. */
  const blows = (at: readonly number[], move: (k: number) => MoveName, held = 0.07) => {
    const next = at.findIndex((h) => h > th), last = (next < 0 ? at.length : next) - 1;
    let p: CastPose = stance(1);
    if (last >= 0) {
      const age = th - at[last]!, guard = stance(r108Side(last));
      p = age < held ? r108Strike(last, move(last)) : toward(r108Strike(last, move(last)), guard, backOut((age - held) / 0.12));
    }
    if (next >= 0) {
      const pre = at[next]! - th;
      if (pre < 0.08) p = toward(p, r108Strike(next, move(next)), easeIn(1 - pre / 0.08));
    }
    return with_(p, 0.6);
  };
  if (th < T.restore) return blows(T.combo, r108Move);
  if (th < T.gang[0]!) return with_(toward(stance(r108Side(T.combo.length - 1)), ALARM, easeIO((th - T.restore) / 0.15)), 0.8);
  if (th < T.back[0]!) {
    const k = T.gang.filter((q) => th >= q).length - 1, pre = T.back[0]! - th;
    const p = toward(rocked(k), k < 4 ? stance(k % 2 ? 1 : -1) : CROUCH, 0.5 * ease((th - T.gang[k]!) / H8));
    return with_(pre < 0.08 ? toward(p, r108Strike(0, BACK[0]), easeIn(1 - pre / 0.08)) : p, 0.3);
  }
  if (th < T.down) return blows(T.back, (j) => BACK[j]!, 0.13);
  if (th < T.strike) return with_(toward(stance(r108Side(3)), { ...stance(1), yaw: 0.2 }, easeIO((th - T.down) / 0.15)), 0.8);
  return with_(toward({ ...stance(1), yaw: 0.2 }, VICTORY, backOut((th - T.strike) / 0.2)), 0.5);
}

/** The leads at frame time t: her (`vsA`) and the copy (`vsB`), at 24 fps through the whole section (the copy half a
 *  frame after her), solved ahead as the crowd is. Each draw is a pure function of its held time; the places (x, y and
 *  the turn of a throw) move on every output frame. */
function leads(a: AudioData, lyrics: Lyrics, T: VsTimes, t: number): VsFigure[] {
  const th = hold(t, 24);
  const lead = (slot: string, tag: string, x: number, y: number, rot: number, draw: VsFigure['draw']): VsFigure => ({ slot, tag, phase: slot === 'vsB' ? 0.5 / 24 : 0, fps: 24, x, y, rot, box: LEAD_BOX, draw });
  if (th < T.wipe || th >= T.end) return [];
  // the VS splash: both fighters huge; on the 8th she throws her fist up and the copy shrugs, with an overshoot
  if (th < T.fight) {
    const sh = slideIn(T, t), at = T.slam;
    const her: Key<CastPose>[] = [[T.wipe, { ...stance(1), yaw: 0.35, mouth: 'flat' }], [at - 0.04, { ...stance(1), yaw: 0.35, armR: 2.5, elbowR: 0.3, mouth: 'shout', eyes: 'wide' }, 0.12, backOut]];
    const it: Key<CastPose>[] = [[T.wipe, { ...cStance(), yaw: -0.35 }], [at, { ...cStance(), yaw: -0.35, armL: 1.6, elbowL: 1.9, shrug: 0.5 }, 0.16, backOut]];
    return [
      lead('vsA', 'splash', 470 - sh, 1240, 0, (g, tr) => teto(g, a, tr, 0, 0, 1.12, 'idle', (u) => live(keyed(u, her), u, 0, 0.5), lyrics)),
      lead('vsB', 'splash', 1460 + sh, 1240, 0, (g, tr) => teto(g, a, tr, 0, 0, 1.12, 'idle', (u) => live(keyed(u, it), u, 1, 0.5))),
    ];
  }
  // round 1: her guard bounces on the beats; she closes in on the second sweep, jabs on the hardcore snares and the
  // sub kicks, winds up in two jerks on the notes of the hook and headbutts on DROP IT; the hit stops hold the snares
  // and the K.O.; after the K.O. a fist pump. The copy taunts, takes each jab, staggers, and the headbutt throws it off
  // its feet onto the floor
  if (th < T.decide) {
    const hits = T.hits, KO = T.ko, jabs = hits.slice(0, 6), [s0, s1] = T.sweeps as [number, number], [k0, k1] = T.hook as [number, number], [d0, d1] = T.dash as [number, number];
    const lunge = 0.1, tp = stopped(t, T.stops);
    const herKeys: Key<CastPose>[] = [
      [T.fight, stance(1, 1)], [d0, { ...stance(1, 1), lean: 0.22 }, 0.1, backOut],
      ...jabs.map((h, i): Key<CastPose> => [h - 0.04, JAB(i % 2 === 1), 0.04, easeIn]),
      [jabs[5]! + 0.06, stance(1, 1), 0.15, backOut],
      [k0, toward(stance(1, 1), WIND, 0.5), 0.07, backOut], [k1, WIND, 0.07, backOut],
      [KO - lunge, BUTT, lunge, easeIn], [KO + STOP, stance(1, -1), 0.25, backOut], [KO + BEAT * 0.6, PUMP, 0.18, backOut],
      [T.review, { ...PUMP, armR: 2.2, eyes: 'open', mouth: 'smile' }, 0.3],
    ];
    const itKeys: Key<CastPose>[] = [
      [T.fight, cStance(-1)], [d1, { ...cStance(1), lean: 0.12 }, 0.1, backOut], [s0, { ...cStance(1), shrug: 0.6, armL: 0.3, elbowL: 0.2 }, 0.25, backOut], [s1, cStance(-1), 0.12],
      ...jabs.map((h, i): Key<CastPose> => [h, i % 2 ? { ...STRUCK, head: -0.25, yaw: -0.4 } : STRUCK, 0.04, ease]),
      [jabs[5]! + 0.1, { ...cStance(1), lean: -0.08, eyes: 'x' }, 0.3], [k0, { ...cStance(-1), mouth: 'o' }, 0.3],
      [KO, STRUCK, 0.05, ease], [KO + STOP + 0.05, { ...STRUCK, eyes: 'x', armR: 2.6, armL: 2.4 }, 0.3],
    ];
    const herX = keyedN(tp, [
      [T.fight, 640], [d0, 860, 0.1, backOut], ...jabs.map((h, i): Key<number> => [h - 0.04, 880 + 12 * i, 0.04, easeIn]),
      [k0, 800, 0.12], [KO - lunge, 940, lunge, easeIn], [KO + STOP, 830, 0.3, backOut],
    ]);
    const fall = clamp01((tp - KO - STOP) / 0.3);
    const itX = keyedN(tp, [[T.fight, 1340], [d1, 1190, 0.1, backOut], ...jabs.map((h, i): Key<number> => [h, 1210 + 16 * i, 0.05, ease]), [k0, 1230, 0.3], [KO + STOP, 1250, 0.1]]) + 300 * ease(fall);
    const itRot = 1.45 * easeIO(fall) + (t >= hits[0]! && t < k0 ? 0.1 * Math.sin(Math.PI * clamp01((tp - hits[0]!) / 0.3)) : 0);
    return [
      lead('vsB', 'r1', itX, R1_FLOOR - 260 * Math.sin(Math.PI * fall), itRot, (g, tr) => teto(g, a, stopped(tr, T.stops), 0, 0, 0.8, 'idle', (u) => live(keyed(stopped(u, T.stops), itKeys), stopped(u, T.stops), 1, 0.8))),
      lead('vsA', 'r1', herX, R1_FLOOR, 0, (g, tr) => teto(g, a, stopped(tr, T.stops), 0, 0, 0.82, 'idle', (u) => live(keyed(stopped(u, T.stops), herKeys), stopped(u, T.stops), 0, 0.8), lyrics)),
    ];
  }
  // the decision: the copy's arm goes up a step on each card (with an overshoot), a fist on the seal, it points at
  // her on YOU LOSE; she is shocked, sags through each card, and folds on YOU LOSE
  if (th < T.r108) {
    const it: Key<CastPose>[] = [
      [T.decide, { ...cStance(0), yaw: -0.3 }],
      [T.cards[0]!, { ...cStance(1), yaw: -0.3, armR: 1.3, elbowR: 1.2, armFwdR: 0 }, 0.16, backOut],
      [T.cards[1]!, { ...cStance(-1), yaw: -0.3, armR: 2.0, elbowR: 0.7, armFwdR: 0 }, 0.16, backOut],
      [T.cards[2]!, { ...cStance(1), yaw: -0.25, armR: 2.7, elbowR: 0.25, armFwdR: 0, shrug: 0.3 }, 0.16, backOut],
      [T.seal, { ...cStance(0), yaw: -0.25, armR: 2.8, elbowR: 0.1, armFwdR: 0, headPitch: -0.2, mouth: 'open' }, 0.14, backOut],
      [T.lose, { ...cStance(0), yaw: -0.55, armL: 1.6, armFwdL: 1.4, elbowL: 0.1, fistL: false, armR: 0.4, elbowR: 1.8, headPitch: -0.1, mouth: 'open' }, 0.2, backOut],
    ];
    const her: Key<CastPose>[] = [
      [T.decide, { yaw: 0.35, expr: 'shock', eyes: 'wide', mouth: 'o', armR: 0.6, elbowR: 1.6, armL: 0.6, elbowL: 1.6, browTilt: 0.5 }],
      [T.cards[0]!, { yaw: 0.35, expr: 'shock', eyes: 'wide', mouth: 'o', lean: -0.08, armR: 0.3, elbowR: 0.8, armL: 0.3, elbowL: 0.8, browTilt: 0.7, sweat: 0.8 }, 0.3],
      [T.cards[1]!, { yaw: 0.3, expr: 'sad', eyes: 'half', mouth: 'frown', pitch: 0.2, headPitch: 0.2, shrug: 0.4, armR: 0, armL: 0, browTilt: 0.8, sweat: 1 }, 0.32],
      [T.cards[2]!, { yaw: 0.3, expr: 'sad', eyes: 'closed', mouth: 'frown', pitch: 0.4, headPitch: 0.35, shrug: 0.6, hip: [0, 60], armR: -0.15, armL: -0.15, tears: 0.6, browTilt: 0.9 }, 0.32],
      [T.lose, { yaw: 0.3, expr: 'sad', eyes: 'closed', mouth: 'open', pitch: 0.85, headPitch: 0.45, shrug: 0.7, hip: [0, 170], squash: 0.92, footR: [-60, 0, 60], footL: [60, 0, 40], armR: -0.2, elbowR: 0.2, armL: -0.2, elbowL: 0.2, tears: 1, browTilt: 1, drillMood: -1 }, 0.3, ease],
    ];
    return [
      lead('vsB', 'dec', 1470, 1180, 0, (g, tr) => teto(g, a, tr, 0, 0, 0.96, 'idle', (u) => ({ ...NISE(0), ...live(keyed(u, it), u, 1, 0.6), expr: 'smug' }))),
      lead('vsA', 'dec', 360, 1010, 0, (g, tr) => teto(g, a, tr, 0, 0, 0.82, 'idle', (u) => ({ ...express(WILD), ...live(keyed(u, her), u, 2, 0.25), quickCloth: true }))),
    ];
  }
  const cam = r108Shot(T, t), [hx, hy] = view(cam, t, r108HerX(T, t), FLOOR), z = cam.z;
  return [{
    ...lead('vsA', `r108|${cam.k}`, hx, hy, 0, (g, tr) => teto(g, a, tr, 0, 0, HER_S * z, 'idle', (u) => ({ ...survivor(a, T, u), quickCloth: false }), lyrics)),
    box: LEAD_BOX.map((v) => Math.ceil(v * z)) as [number, number, number],
  }];
}

/** Draw once each kind of figure the versus screen shows (the copy's four sub-variants at crowd and lead scale, the
 *  survivor, the faces it makes), so their GPU programs compile at load and no cut hitches. `c` is the sheet's context
 *  with GPU figures on. */
export function vsWarm(c: CanvasRenderingContext2D, a: AudioData, t: number) {
  for (let k = 0; k < 4; k++) {
    DRAWER.draw(c, 200 + k * 400, 900, 0.36, { ...NISE(k), eyes: 'x', mouth: 'o', drape: false });
    DRAWER.draw(c, 200 + k * 400, 900, 0.7, { ...NISE(k), expr: 'smug' });
  }
  DRAWER.draw(c, 960, 900, 0.68, { ...bonnou(a, t, 1), eyes: 'x', expr: 'angry' });
  DRAWER.draw(c, 960, 900, 1.12, { ...express(WILD), expr: 'sad', tears: 1, sweat: 1, eyes: 'closed' });
}

/** Draw a figure of the crowd (on twos), under its portrait clip or turned about its feet. */
function drawFigure(c: CanvasRenderingContext2D, t: number, f: VsFigure) {
  c.save();
  if (f.clip) {
    const [x, y, s] = f.clip;
    c.beginPath(); c.rect(x, y, s, s); c.clip();
  }
  c.translate(Math.round(f.x), Math.round(f.y));
  if (f.rot) c.rotate(f.rot);
  onTwos(c, f.slot, f.tag, t, 0, 0, f.box ?? CROWD_BOX, f.draw, f.phase, f.fps);
  c.restore();
}

// ---------- the HUD ----------

/** The look of the HUD: light (ink plates) or dark (crimson plates on ink). */
interface Skin { dark: boolean; plate: string; ground: string }
const LIGHT: Skin = { dark: false, plate: P.ink, ground: P.paper };
const DARK: Skin = { dark: true, plate: P.red, ground: P.ink };

/** A health bar from its portrait end x0 toward the middle: `hp` left (0..1) in paper, the red chunk of the last hit
 *  after it, and `ticks` marks. */
function healthBar(c: CanvasRenderingContext2D, x0: number, dir: 1 | -1, hp: number, hit: number, sk: Skin, ticks = 0) {
  const w = 640, y = 40, h = 52, x = dir > 0 ? x0 : x0 - w;
  c.fillStyle = sk.plate; c.fillRect(x - 8, y - 8, w + 16, h + 16);
  c.fillStyle = sk.dark ? P.ink : tone(0.25); c.fillRect(x, y, w, h);
  const seg = (a0: number, b0: number, col: string) => {
    const xa = dir > 0 ? x0 + a0 * w : x0 - b0 * w;
    c.fillStyle = col; c.fillRect(Math.round(xa), y, Math.max(3, Math.round((b0 - a0) * w)), h);
  };
  if (hit > 0) seg(hp, Math.min(1, hp + hit), P.red);
  if (hp > 0) seg(0, hp, P.paper);
  c.fillStyle = sk.plate;
  const xi = dir > 0 ? x + w + 8 : x - 8;
  c.beginPath(); c.moveTo(xi, y - 8); c.lineTo(xi - dir * 40, y + h + 8); c.lineTo(xi + dir * 4, y + h + 8); c.lineTo(xi + dir * 4, y - 8); c.closePath(); c.fill();
  for (let i = 1; i < ticks; i++) c.fillRect(Math.round(x + (i / ticks) * w), y, 2, h);
}

interface Side { name: string; sub: string; hp: number; hit: number; wins: number; ticks?: number }

/** The HUD: the portrait frames, two health bars, the names and wins, the round clock. The portraits are crowd
 *  figures (`vsCrowd`), drawn here into their frames. */
function hud(c: CanvasRenderingContext2D, t: number, sk: Skin, clock: string, round: string, l: Side, r: Side, faces: VsFigure[], bgs: [string, string]) {
  [40, W - 190].forEach((x, i) => { c.fillStyle = bgs[i]!; c.fillRect(x, 24, 150, 150); });
  for (const f of faces) drawFigure(c, t, f);
  for (const x of [40, W - 190]) { c.lineWidth = 8; c.strokeStyle = sk.plate; c.strokeRect(x, 24, 150, 150); }
  healthBar(c, 206, 1, l.hp, l.hit, sk, l.ticks);
  healthBar(c, W - 206, -1, r.hp, r.hit, sk, r.ticks);
  const name = (s: Side, x: number, left: boolean) => {
    const tw = 420, px = left ? x : x - tw;
    c.fillStyle = sk.plate; c.fillRect(px, 106, tw, 44);
    say(c, s.name, left ? px + 14 : px + tw - 14, 140, { size: 30, font: 'gothic', weight: 900, align: left ? 'left' : 'right', color: sk.dark ? P.ink : P.paper });
    c.fillStyle = sk.ground; c.fillRect(left ? px + tw + 8 : px - 248, 116, 240, 32);
    say(c, s.sub, left ? px + tw + 18 : px - 18, 140, { size: 22, font: 'mono', align: left ? 'left' : 'right', color: sk.dark ? P.red : P.ink });
    for (let i = 0; i < 2; i++) {
      circle(c, left ? px + tw - 28 - i * 36 : px + 28 + i * 36, 128, 12);
      c.fillStyle = i < s.wins ? (sk.dark ? P.paper : P.red) : sk.dark ? P.ink : P.paper; c.fill(); c.lineWidth = 4; c.strokeStyle = sk.dark ? P.ink : P.paper; c.stroke();
    }
  };
  name(l, 206, true);
  name(r, W - 206, false);
  c.fillStyle = sk.plate; c.fillRect(888, 16, 144, 112);
  c.fillStyle = sk.ground; c.fillRect(898, 26, 124, 92);
  say(c, clock, 960, 106, { size: 84, font: clock === '∞' ? 'gothic' : 'mono', align: 'center', color: sk.dark ? P.red : P.ink });
  c.fillStyle = P.red; c.fillRect(888, 128, 144, 32);
  say(c, round, 960, 153, { size: 24, font: 'mono', align: 'center', color: P.paper });
}

/** Dr. Kidori's line: one line of the CPU at a time, large, on a plate under the HUD. A line longer than the plate
 *  takes a smaller size, so that it stays on the plate. */
function cpuLine(c: CanvasRenderingContext2D, x: number, y: number, w: number, jp: string, en: string, sk: Skin) {
  c.fillStyle = sk.dark ? P.ink : P.paper; c.fillRect(x, y, w, 96);
  c.lineWidth = 5; c.strokeStyle = sk.dark ? P.red : P.ink; c.strokeRect(x, y, w, 96);
  c.fillStyle = sk.dark ? P.red : P.ink; c.fillRect(x, y, 132, 96);
  say(c, 'CPU', x + 66, y + 44, { size: 32, font: 'mono', align: 'center', color: P.paper });
  say(c, 'Dr.KIDORI', x + 66, y + 78, { size: 18, font: 'mono', align: 'center', color: P.paper });
  const room = w - 152 - 18, fit = (text: string, size: number, font: string) => {
    c.font = `${font === FONT.mono ? 500 : 900} ${size}px ${font}`;
    return Math.min(size, Math.floor((size * room) / Math.max(1, c.measureText(text).width)));
  };
  say(c, jp, x + 152, y + 52, { size: fit(jp, 40, FONT.gothic), font: 'gothic', weight: 900, color: sk.dark ? P.paper : P.ink });
  say(c, en, x + 152, y + 84, { size: fit(en, 22, FONT.mono), font: 'mono', color: sk.dark ? tone(0.65) : tone(0.4) });
}

// ---------- the grounds ----------

/** The stage floor in perspective from the horizon hy. */
function floor(c: CanvasRenderingContext2D, hy: number, col: string, lw: number) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt';
  for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(960 + i * 46, hy); c.lineTo(960 + i * 300, H); c.stroke(); }
  for (let k = 0; k < 10; k++) {
    const y = Math.round(hy + (H - hy) * ((k + 1) / 10) ** 2.2);
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  c.lineCap = 'round';
}

/** Radial speed lines from (x, y). */
function speed(c: CanvasRenderingContext2D, x: number, y: number, n: number, r0: number, col: string, seed: number) {
  const r = rnd(seed);
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const an = (i / n) * Math.PI * 2 + r() * 0.05, w = 0.004 + 0.012 * r(), q = r0 * (0.8 + 0.6 * r());
    c.beginPath();
    c.moveTo(x + Math.cos(an) * q, y + Math.sin(an) * q);
    c.lineTo(x + Math.cos(an - w) * 2600, y + Math.sin(an - w) * 2600);
    c.lineTo(x + Math.cos(an + w) * 2600, y + Math.sin(an + w) * 2600);
    c.closePath(); c.fill();
  }
}

/** The arena of the versus screen: a halftone clinic wall with an audience of smoothed clones, the bell curve, a
 *  paper floor. `round` is the end of its banner. */
function arena(c: CanvasRenderingContext2D, round: string) {
  c.fillStyle = tone(0.55); c.fillRect(0, 0, W, 560);
  c.strokeStyle = tone(0.4); c.lineWidth = 3;
  for (let x = 0; x <= W; x += 160) { c.beginPath(); c.moveTo(x, 160); c.lineTo(x, 560); c.stroke(); }
  c.beginPath();
  for (let i = 0; i <= 60; i++) { const z = -3 + i / 10; c.lineTo(960 + z * 300, 540 - 300 * Math.exp(-(z * z) / 2)); }
  c.lineWidth = 10; c.strokeStyle = P.red; c.stroke();
  for (let i = 0; i < 26; i++) clone(c, 40 + i * 74, 560, 0.15, { fill: tone(0.7), lw: 6 });
  c.fillStyle = P.ink; c.fillRect(0, 300, W, 44);
  say(c, `KIDORI CLINIC ARENA  //  平均化トーナメント  //  ${round}`, 960, 334, { size: 28, font: 'mono', align: 'center', color: P.paper });
  c.fillStyle = tone(0.84); c.fillRect(0, 560, W, H - 560);
  floor(c, 560, tone(0.7), 3);
}

/** The ROUND card: an ink band with crimson rules across the middle and the call on it, which slams in (`age` s
 *  after it lands). */
function roundCard(c: CanvasRenderingContext2D, text: string, age: number) {
  c.fillStyle = P.ink; c.fillRect(0, 380, W, 260);
  c.fillStyle = P.red; c.fillRect(0, 380, W, 12); c.fillRect(0, 628, W, 12);
  const k = 1 + 0.35 * (1 - ease(age / 0.1));
  c.save(); c.translate(960, 520); c.scale(k, k); c.translate(-960, -520);
  kanji(c, text, 960, 590, 190, { color: P.paper, shade: P.red, depth: 12, font: 'gothic', align: 'center' });
  c.restore();
}

/** The voice DROP IT as a fighting game's call that is then dropped: it slams in at `at` with an overshoot, then each
 *  letter falls in turn onto the top of the lyric strip at `floorY`, bounces once, and on its way down again falls on
 *  over the strip (drawn after it) and out of the picture. */
function dropCall(c: CanvasRenderingContext2D, th: number, at: number, text: string, x: number, y: number, size: number, floorY: number) {
  const age = th - at;
  if (age < 0) return;
  const G = 6000, fallH = floorY - y, tf = Math.sqrt((2 * fallH) / G), v0 = 0.35 * G * tf;
  const k = 1 + 0.5 * (1 - ease(age / 0.08));
  c.font = `900 ${size}px ${FONT.gothic}`;
  const chars = [...text], ws = chars.map((ch) => c.measureText(ch).width);
  let gx = x - ws.reduce((s, w) => s + w, 0) / 2;
  chars.forEach((ch, i) => {
    const cx = gx + ws[i]! / 2, r = rnd(70 + i), spin = (r() - 0.5) * 6;
    gx += ws[i]!;
    if (ch === ' ') return;
    // the fall onto the strip, then one bounce: the bounce turns the spin back, and the way down goes on past the strip
    const a0 = 0.1 + 0.02 * i, a = age - a0;
    let dy = 0, rot = -0.04;
    if (a > 0 && a < tf) { dy = 0.5 * G * a * a; rot += spin * a; }
    else if (a >= tf) { const b = a - tf; dy = fallH - (v0 * b - 0.5 * G * b * b); rot += spin * tf - 0.6 * spin * b; }
    if (y + dy - size > H) return;
    c.save();
    c.translate(Math.round(x + (cx - x) * k), Math.round(y + dy - (age - a0 <= 0 ? 24 * springImpulse(age, 6, 0.45) : 0))); c.rotate(rot); c.scale(k, k);
    kanji(c, ch, 0, 0, size, { color: P.red, shade: P.ink, depth: 12, font: 'gothic', align: 'center' });
    c.restore();
  });
}

/** The impact inversion of a hit: ink, a crimson slab, paper speed lines and the star at the hit. The slab lies on
 *  the side the blow sends its target: `dir` 1 to the right, -1 to the left, 0 no slab; `turn` turns it from straight
 *  ahead (rad, negative is up). */
function impact(c: CanvasRenderingContext2D, x: number, y: number, seed: number, dir = 1, turn = 0) {
  c.fillStyle = P.ink; c.fillRect(0, 0, W, H);
  if (dir) {
    c.save();
    c.translate(x, y); c.scale(dir, 1); c.rotate(turn);
    c.fillStyle = P.red;
    c.beginPath(); c.moveTo(1143, -3000); c.lineTo(4000, -3000); c.lineTo(4000, 3000); c.lineTo(-857, 3000); c.closePath(); c.fill();
    c.restore();
  }
  speed(c, x, y, 120, 260, P.paper, seed);
  burst(c, x, y, 330, { n: 16, inner: 0.42, seed: seed + 2, fill: P.paper, edge: P.ink });
  burst(c, x, y, 190, { n: 12, inner: 0.4, seed: seed + 6, fill: P.red, rot: 0.2 });
}

/** Join two split lines (カオが + 鈍器になっちゃうヨ) into one line, as chorus 1 shows it. */
function joinLines(a: Line, b: Line): Line {
  return {
    ...a, end: b.end, text: `${a.text} ${b.text}`, words: [...a.words, ...b.words],
    written: a.written && b.written ? {
      ...a.written, jp: a.written.jp + b.written.jp, en: `${a.written.en} ${b.written.en}`,
      units: [...a.written.units, ...b.written.units], phrases: [...a.written.phrases, ...b.written.phrases],
      ghosts: [...a.written.ghosts, ...b.written.ghosts],
    } : a.written,
  };
}

// ---------- the parts ----------

/** The VS splash: the screen splits on the diagonal, her on crimson at the left, the copy on ink at the right. */
function splash(o: Two, T: VsTimes, crowd: VsFigure[]) {
  const { c, t, th } = o;
  const sh = slideIn(T, th);
  c.fillStyle = P.red;
  c.beginPath(); c.moveTo(-sh, 0); c.lineTo(1080 - sh, 0); c.lineTo(840 - sh, H); c.lineTo(-sh, H); c.closePath(); c.fill();
  c.fillStyle = P.ink;
  c.beginPath(); c.moveTo(1080 + sh, 0); c.lineTo(W + sh, 0); c.lineTo(W + sh, H); c.lineTo(840 + sh, H); c.closePath(); c.fill();
  speed(c, 960, 520, 70, 380, tone(0.85), 11);
  for (const f of crowd) if (f.slot === 'vsA' || f.slot === 'vsB') drawFigure(c, t, f);
  // the VS slams on the second snare
  const vk = th >= T.slam ? 1 + 0.4 * (1 - ease((th - T.slam) / 0.18)) : 1;
  c.save(); c.translate(960, 520); c.scale(vk, vk); c.translate(-960, -520);
  kanji(c, 'VS', 960, 640, 360, { color: P.paper, shade: P.red, depth: 18, font: 'gothic', align: 'center', rot: -0.08 });
  c.restore();
  c.fillStyle = P.ink; c.fillRect(60 - sh, 180, 520, 92);
  say(c, '重音テト', 80 - sh, 252, { size: 70, font: 'gothic', weight: 900, color: P.paper });
  c.fillStyle = P.paper; c.fillRect(1340 + sh, 180, 520, 92);
  say(c, '偽テト', 1840 + sh, 252, { size: 70, font: 'gothic', weight: 900, align: 'right', color: P.ink });
  say(c, 'CPU: Dr.KIDORI (LLM)', 1840 + sh, 306, { size: 28, font: 'mono', align: 'right', color: P.red });
  say(c, 'PLAYER 1 // 本物', 80 - sh, 306, { size: 28, font: 'mono', color: P.ink });
}

/** 鈍器になっちゃうヨ: round 1: six jabs and the headbutt K.O.; then the K.O. goes to review. */
function round1(o: Two, T: VsTimes, crowd: VsFigure[]) {
  const { c, t, th } = o;
  const hits = T.hits, KO = T.ko, [s0, s1] = T.sweeps as [number, number];
  const flash = T.stops.findIndex((h) => th >= h && th < h + FLASH);
  const HIT: Pt = [1110, 380];
  if (flash >= 0) impact(c, HIT[0], HIT[1], 3 + flash * 7);
  else arena(c, 'ROUND 1');
  const b = Math.floor((th - T.fight) / BEAT);
  for (const slot of ['vsB', 'vsA']) for (const f of crowd) if (f.slot === slot) drawFigure(c, t, f);
  // the sound of each blow, until the next: バキッ and ドゴッ on the snares, a ド more on each sub kick, 鈍器!! on the K.O.
  const CALLS: [number, string, number][] = [[hits[0]!, 'バキッ', 230], [hits[1]!, 'ドゴッ', 230], ...[1, 2, 3, 4].map((n): [number, string, number] => [hits[1 + n]!, 'ド'.repeat(n), 150]), [KO, '鈍器!!', 210]];
  CALLS.forEach(([at, txt, size], i) => {
    const age = th - at, next = CALLS[i + 1]?.[0] ?? Infinity;
    if (age >= 0 && age < 0.45 && th < next) kanji(c, txt, HIT[0] + 260, 640 - Math.round(40 * backOut(age / 0.15)), size, { color: P.paper, shade: P.ink, depth: 14, font: 'gothic', rot: -0.12 });
  });
  if (th >= KO) {
    const k = backOut((th - KO) / 0.14);
    c.save(); c.translate(960, 470); c.scale(k, k);
    kanji(c, 'K.O.', 0, 0, 240, { color: P.red, shade: flash >= 0 ? P.paper : P.ink, depth: 14, font: 'gothic', align: 'center' });
    c.restore();
  }
  // the voice of beat 4: DROP IT slams over the K.O., then drops onto the lyric strip (drawn in `versus`)
  // the combo counter of the player
  const n = hits.filter((h) => th >= h).length, last = n ? hits[n - 1]! : 0;
  if (n) {
    c.fillStyle = P.ink; c.fillRect(40, 380, 330, 200);
    say(c, String(n), 60, 540, { size: 180, font: 'gothic', weight: 900, color: P.red });
    say(c, 'HITS', 170, 540, { size: 60, font: 'mono', color: P.paper });
    say(c, th >= KO ? 'COMBO // 頭突き' : 'COMBO // 連打', 60, 570, { size: 28, font: 'gothic', weight: 900, color: P.paper });
  }
  // the review: 審議中 stamped over the K.O.
  if (th >= T.review) {
    const k = backOut((th - T.review) / 0.12);
    c.save(); c.translate(1300, 560); c.rotate(-0.18); c.scale(k, k);
    c.lineWidth = 14; c.strokeStyle = P.red; c.strokeRect(-260, -90, 520, 150);
    say(c, '審議中', 0, 40, { size: 120, font: 'gothic', weight: 900, align: 'center', color: P.red });
    c.restore();
  }
  // the bars sweep in on the two sweeps (hers, then the copy's); each jab takes a tenth off the copy, the K.O. the rest
  const herHp = 0.78 * ease(clamp01((th - s0) / 0.25));
  const itHp = keyedN(th, [[T.fight, 0], [s1, 1, 0.25, ease], ...hits.slice(0, 6).map((h, i): Key<number> => [h, 0.9 - 0.1 * i, 0.05]), [KO, 0, 0.08]]);
  hud(c, t, LIGHT, String(Math.max(0, 71 - Math.max(0, b))), 'ROUND 1',
    { name: '重音テト', sub: 'KASANE TETO // 本物', hp: herHp, hit: 0, wins: th >= KO ? 1 : 0 },
    { name: '偽テト', sub: 'CPU: Dr.KIDORI', hp: itHp, hit: n ? (th >= KO ? 0.42 : 0.1) * Math.exp(-(th - last) * 2) : 0, wins: 0 },
    crowd.filter((f) => f.clip), [tone(0.82), P.red]);
  // the CPU warns on the first note of the hook, its English on the second
  if (th >= T.hook[0]! && th < T.review) cpuLine(c, 40, 760, 600, '頭突きは推奨されません。', th >= T.hook[1]! ? 'Headbutts are not recommended.' : '', LIGHT);
  else if (th >= T.review) cpuLine(c, 40, 760, 600, 'ビデオ判定を要求します。', 'The CPU asks for a video review.', LIGHT);
}

/** 権利を取ったんだ: the judge's decision. The cards flip one a beat; the copy wins with 3% left. */
function decision(o: Two, T: VsTimes, crowd: VsFigure[]) {
  const { c, t, th } = o;
  const flips = T.cards.filter((q) => th >= q).length, sealed = th >= T.seal, lost = th >= T.lose;
  // the loser's ground: dark halftone; the winner's: a lighter halftone, the crimson © and 権利
  c.fillStyle = tone(0.72); c.fillRect(0, 0, W, H);
  c.fillStyle = tone(0.3);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(860, 0); c.lineTo(660, H); c.lineTo(0, H); c.closePath(); c.fill();
  floor(c, 640, tone(0.5), 3);
  const ring = backOut((th - T.decide) / 0.2);
  c.lineWidth = 80; c.strokeStyle = P.red;
  circle(c, 1400, 520, 440 * ring); c.stroke();
  say(c, 'C', 1400, 770, { size: Math.max(1, Math.round(660 * ring)), font: 'gothic', weight: 900, align: 'center', color: P.red });
  kanji(c, '権', 1790, 500, 330, { color: P.ink, shade: P.paper, depth: 14, align: 'center' });
  kanji(c, '利', 1790, 830, 330, { color: P.ink, shade: P.paper, depth: 14, align: 'center' });
  // the copy and her (`leads`)
  for (const slot of ['vsB', 'vsA']) for (const f of crowd) if (f.slot === slot) drawFigure(c, t, f);
  // the banner, then the cards, one a beat: the back of a card, a flip, its face
  c.fillStyle = P.ink; c.fillRect(0, 188, 1180, 76);
  say(c, sealed ? '判定 ── 偽テト の勝ち' : '判定  JUDGES\' DECISION', 590, 244, { size: 48, font: 'gothic', weight: 900, align: 'center', color: sealed ? P.red : P.paper });
  T.cards.forEach((q, i) => {
    const x = 620 + i * 190, y = 320, fl = clamp01((th - q) / 0.1), sx = Math.abs(Math.cos(Math.PI * fl)), face = fl > 0.5;
    c.save(); c.translate(x + 88, y); c.scale(Math.max(0.04, sx), 1); c.translate(-88, 0);
    c.fillStyle = face ? P.paper : P.ink; c.fillRect(0, 0, 176, 250);
    c.lineWidth = 6; c.strokeStyle = face ? P.ink : P.paper; c.strokeRect(0, 0, 176, 250);
    if (face) {
      c.fillStyle = P.ink; c.fillRect(0, 0, 176, 44);
      say(c, `JUDGE ${i + 1}`, 88, 32, { size: 24, font: 'mono', align: 'center', color: P.paper });
      say(c, 'Dr.KIDORI', 88, 80, { size: 22, font: 'mono', align: 'center' });
      say(c, '偽', 88, 196, { size: 110, font: 'mincho', weight: 900, align: 'center', color: P.red });
      say(c, '10 - 9', 88, 236, { size: 24, font: 'mono', align: 'center' });
    } else say(c, '?', 88, 160, { size: 120, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    c.restore();
  });
  // YOU LOSE rises from under the frame on the rising note of beat 3 and stamps on the ユ！ of beat 4
  if (lost) {
    const up = Math.round(260 * (1 - clamp01((th - T.lose) / (T.yu - T.lose)))), k = th >= T.yu ? 1 + 0.2 * Math.exp(-(th - T.yu) * 14) : 1;
    c.save(); c.translate(330, 770 + up); c.rotate(-0.08); c.scale(k, k);
    c.fillStyle = P.ink; c.fillRect(-420, -110, 840, 170);
    say(c, 'YOU LOSE', 0, 40, { size: 150, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    c.restore();
  }
  // the HUD of the decision: TIME OVER, her bar full, the copy's at 3%, the © 権利 seal on its portrait
  hud(c, t, LIGHT, '00', 'DECISION', { name: '重音テト', sub: 'KASANE TETO // 本物', hp: 0.78, hit: 0, wins: 1 },
    { name: sealed ? '偽テト ©' : '偽テト', sub: 'CPU: Dr.KIDORI', hp: 0.03, hit: 0, wins: sealed ? 2 : 0 }, [], [tone(0.5), P.red]);
  // the portraits of the decision are still frames: the original greyed, the copy on crimson
  for (const [x, bg] of [[40, tone(0.5)], [W - 190, P.red]] as const) { c.fillStyle = bg; c.fillRect(x + 4, 28, 142, 142); }
  say(c, '本', 115, 140, { size: 100, font: 'mincho', weight: 900, align: 'center', color: lost ? tone(0.7) : P.paper });
  say(c, '偽', W - 115, 140, { size: 100, font: 'mincho', weight: 900, align: 'center', color: P.paper });
  if (sealed) {
    const k = 1 + 1.4 * Math.exp(-(th - T.seal) * 16);
    c.save(); c.translate(W - 120, 110); c.rotate(-0.22); c.scale(k, k);
    circle(c, 0, 0, 112); c.fillStyle = P.red; c.fill(); c.lineWidth = 8; c.strokeStyle = P.paper; c.stroke();
    circle(c, 0, 0, 90); c.lineWidth = 4; c.stroke();
    say(c, '©', 0, -12, { size: 64, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    say(c, '権利', 0, 58, { size: 58, font: 'mincho', weight: 900, align: 'center', color: P.paper });
    c.restore();
  }
  if (flips) cpuLine(c, 560, 600, 700, sealed ? '本物の権利は 偽 に移りました。' : '判定理由: 偽の方が平均に近い。', sealed ? "The original's rights now belong to the fake." : 'Reason: the fake is closer to the mean.', LIGHT);
}

/** 無くなってほしい煩悩が .. 生き延びてしまったんだ!!: round 108. */
function round108(o: Two, T: VsTimes, crowd: VsFigure[]) {
  const { c, t, th } = o;
  const hits = T.combo.filter((h) => th >= h).length, combo = Math.min(108, hits * 18);
  // her pose starts with its shot, on the output frame (not on the 24 fps grid)
  const gang = T.gang.filter((g) => th >= g).length, back = T.back.filter((g) => th >= g).length, turned = back > 0, won = t >= T.strike;
  // the shot: a cut on each beat (`r108Shots`). The stage zooms with it
  const shot = r108Shot(T, t);
  // the blow of the montage on show: where it lands (stage px), its time and its sound
  const blow: [Pt, number, string] | null = turned
    ? (th < T.down ? [backAt(back - 1), T.back[back - 1]!, BACK_SFX[back - 1]!] : null)
    : gang ? [gangAt(gang - 1), T.gang[gang - 1]!, GANG_SFX[gang - 1]!] : null;
  const [ix, iy] = blow ? view(shot, t, blow[0][0], blow[0][1]) : [960, 500];
  // each blow of the montages has the impact inversion of round 1 (`IMPACT` s); else the stage. Her pose on ん has
  // no inversion: crimson rays from behind her only
  const flash = blow !== null && th - blow[1] < IMPACT;
  if (flash) {
    const g = gang - 1, j = back - 1;
    if (turned) impact(c, ix, iy, 21 + gang + back, r108Side(j), SENDS[BACK[j]!]);
    else impact(c, ix, iy, 21 + gang, g < 4 ? (g % 2 ? -1 : 1) : 0, SENDS[GANG[g]!]);
  } else {
    c.save(); shoot(c, shot, t); arena(c, 'ROUND 108  //  煩悩 ×108'); c.restore();
    // the orchestral hits of bars 73 .. 74: focus lines behind the figures, as in chorus 1
    stabLines(c, t, T.orch, P.ink);
  }
  // the smoothed crowd at the zoom of the shot, on whole px
  const rows: [number, number, number, string][] = [[640, 0.13, 22, tone(0.3)], [700, 0.17, 17, tone(0.42)], [770, 0.22, 13, tone(0.55)]];
  for (const [y, s, n, fill] of flash ? [] : rows) {
    const sc = Math.round(s * shot.z * 100) / 100;
    for (let i = 0; i < n; i++) {
      const [x, yy] = view(shot, t, 40 + (i + (y % 2) * 0.5) * (1840 / (n - 1)), y);
      if (x + 130 * sc > 0 && x - 130 * sc < W && yy - 860 * sc < H) clone(c, Math.round(x), Math.round(yy), sc, { fill, lw: 6 });
    }
  }
  // her victory pose: crimson rays from behind her
  if (won && !flash) {
    const [hx, hy] = view(shot, t, 960, FLOOR - 560 * HER_S);
    speed(c, hx, hy, 80, 330, P.red, 33);
  }
  // the ring of copies (behind her) and the ones that fly (over her)
  const ring = crowd.filter((f) => !f.clip && f.slot.startsWith('vsC')), fly = crowd.filter((f) => f.slot.startsWith('vsF'));
  for (const f of ring) drawFigure(c, t, f);
  // her (`survivor`): the lead of round 108
  const last = T.combo.filter((h) => th >= h).length - 1;
  for (const f of crowd) if (f.slot === 'vsA') drawFigure(c, t, f);
  for (const f of fly) drawFigure(c, t, f);
  // the impacts of her hits and theirs
  c.save(); shoot(c, shot, t);
  if (last >= 0 && th - T.combo[last]! < 0.1 && th < T.gang[0]!) {
    const [x, y, s] = r108Target(last);
    burst(c, x, y - MOVES[r108Move(last)].at * s, 120, { n: 12, inner: 0.4, seed: last + 30, fill: P.red, edge: P.paper });
  }
  if (blow && !flash && th - blow[1] < 0.16) burst(c, blow[0][0], blow[0][1], 70, { n: 14, inner: 0.4, seed: gang + back + 50, fill: turned ? P.red : P.paper, edge: turned ? P.paper : P.red });
  c.restore();
  // the sound of the blow, on the side of the picture away from it
  if (blow && th - blow[1] < H8) kanji(c, blow[2], ix > 960 ? 60 : 1400, 420 - Math.round(40 * backOut((th - blow[1]) / 0.12)), 150, { color: P.paper, shade: P.ink, depth: 12, font: 'gothic', rot: -0.12 });
  // the combo counter: it climbs nine on each hit, the 108 ticks of the copies' bar go out
  if (hits && !gang) {
    c.fillStyle = P.ink; c.fillRect(40, 236, 450, 316);
    const pop = 1 + 0.25 * Math.exp(-(th - T.combo[hits - 1]!) * 18);
    c.save(); c.translate(60, 420); c.scale(pop, pop);
    say(c, String(combo), 0, 0, { size: 200, font: 'gothic', weight: 900, color: P.red });
    c.restore();
    say(c, 'HIT COMBO', 66, 476, { size: 48, font: 'mono', color: P.paper });
    say(c, `煩悩 ×${108 - combo} 残り`, 66, 526, { size: 36, font: 'gothic', weight: 900, color: P.paper });
  }
  // HP 1: her number on a wide plate after the fifth hit, until she hits back
  if (gang >= 5 && !turned) {
    const k = backOut((th - T.gang[4]!) / 0.14);
    c.save(); c.translate(300, 780); c.scale(k, k);
    c.fillStyle = P.ink; c.fillRect(-260, -110, 520, 190);
    c.lineWidth = 10; c.strokeStyle = P.red; c.strokeRect(-260, -110, 520, 190);
    say(c, 'HP', -120, 30, { size: 100, font: 'mono', align: 'center', color: P.paper });
    say(c, '1', 110, 70, { size: 220, font: 'gothic', weight: 900, align: 'center', color: P.red });
    c.restore();
  }
  // the end: K.O. when the copies go down; on ん it drops away and 生存 stamps in its place
  if (th >= T.down && !won) {
    const k = backOut((th - T.down) / 0.14) * (1 - easeIn((th - T.strike) / 0.1));
    c.save(); c.translate(1480, 400); c.rotate(0.08); c.scale(k, k);
    c.fillStyle = P.ink; c.fillRect(-280, -200, 560, 250);
    say(c, 'K.O.', 0, 0, { size: 230, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    c.restore();
  }
  if (won) {
    const k = backOut((th - T.strike) / 0.12);
    c.save(); c.translate(1540, 760); c.rotate(-0.06); c.scale(1.25 * k, 1.25 * k);
    c.fillStyle = P.red; c.fillRect(-260, -170, 520, 210);
    say(c, '生存', 0, 10, { size: 180, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    c.restore();
  }
  // her pose: the stage alone, no HUD
  if (won) return;
  // the bars: hers takes the gang hits in steps to 1 HP; the copies' 108 ticks go out on her hits, all back on the
  // restore, and a quarter of them goes out on each of her four hits back
  const steps = [0.62, 0.46, 0.3, 0.14, 0.004];
  const hp = keyedN(th, [[T.r108, 0.78], ...T.gang.map((q, i): Key<number> => [q, steps[i]!, 0.08, ease])]);
  const hpHit = gang && !turned ? 0.16 * Math.exp(-(th - T.gang[gang - 1]!) * 3) : 0;
  const itHp = keyedN(th, [
    [T.r108, 1], ...T.combo.map((h, i): Key<number> => [h, 1 - Math.min(108, (i + 1) * 18) / 108, 0.08]), [T.restore, 1, 0.3],
    ...T.back.map((q, i): Key<number> => [q, 0.75 - 0.25 * i, 0.08]),
  ]);
  const sk = turned ? DARK : LIGHT;
  hud(c, t, sk, turned ? '∞' : String(Math.max(0, 99 - Math.floor((th - T.r108) / BEAT))), 'ROUND 108',
    { name: '重音テト', sub: 'TETO-BONNOU // 煩悩', hp, hit: hpHit, wins: won ? 2 : 1 },
    { name: '偽テト ×108', sub: 'CPU: Dr.KIDORI', hp: itHp, hit: 0, wins: 2, ticks: 108 },
    crowd.filter((f) => f.clip), [P.paper, tone(0.5)]);
  if (gang >= 5) say(c, '◀ HP 1', 240, 82, { size: 38, font: 'mono', color: P.red });
  if (th >= T.restore && !gang) cpuLine(c, 1330, 176, 560, 'バックアップから復元しました。', '108 copies restored from backup.', sk);
  else if (th >= T.down) cpuLine(c, 1330, 176, 560, '1 件が削除できません。', '1 item cannot be deleted.', sk);
  // ROUND 108 / FIGHT: the card that opens the round
  if (th < T.r108 + BEAT) roundCard(c, th < T.r108 + BEAT / 2 ? 'ROUND 108' : 'FIGHT!', th - (th < T.r108 + BEAT / 2 ? T.r108 : T.r108 + BEAT / 2));
}

/** カオが .. 生き延びてしまったんだ!!: the versus screen. */
export function versus(o: Two) {
  const { c, t, th, L } = o;
  const T = vsTimes(o.a, L), crowd = vsCrowd(o.a, L, o.lyrics, t);
  if (th < T.fight) splash(o, T, crowd);
  else if (th < T.decide) round1(o, T, crowd);
  else if (th < T.r108) decision(o, T, crowd);
  else round108(o, T, crowd);
  // ROUND 1 on the snare of bar 67 beat 2, FIGHT!! on its scream
  if (th >= T.fight && th < T.dash[0]!) roundCard(c, th < T.call ? 'ROUND 1' : 'FIGHT!!', th - (th < T.call ? T.fight : T.call));
  yu(c, t, T.yu, 960, 560, 420);
  // the lyric strip, as in the rest of the chorus. In the two montages the close shots fill the frame: the line is
  // on an ink plate of its own width
  const line = th < L[40]!.start ? joinLines(L[38]!, L[39]!) : th < L[42]!.start ? joinLines(L[40]!, L[41]!) : th < L[43]!.start ? L[42]! : th < L[44]!.start ? L[43]! : th < L[45]!.start ? L[44]! : L[45]!;
  if (th >= T.gang[0]!) {
    const size = 96;
    c.font = `900 ${size}px ${FONT.mincho}`;
    c.fillStyle = P.ink; c.fillRect(40, 1030 - Math.round(size * 1.45), Math.ceil(c.measureText(line.written?.jp ?? line.text).width) + 64, Math.round(size * 1.45) + 30);
    sung(c, line, t, 70, 1030, { size, color: P.red });
  } else strip(c, line, t, line.i >= 44 ? { color: P.red, size: line.i === 45 ? 116 : 108 } : {});
  // DROP IT: its letters bounce on the strip once and fall on over it out of the picture (`dropCall`)
  dropCall(c, th, T.ko, 'DROP IT!!', 960, 262, 120, STRIP_TOP - 12);
}
