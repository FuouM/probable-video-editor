// The kit of igaku v8 ("DR. KIDORI: REGRESSION TO THE MEAN"): the pieces that more than one plate draws on the print
// sheet (`_print2d.ts`).
//   time        the eases of the plates, the swing and the count of the drums
//   cast        Teto (`CAST` of `_cast.ts`) with a named pose, a blink, the lip-sync and drills that answer the drums; her
//               mutant variants; the smoothed clone; a crowd on its own clock
// The type is in `_type2d.ts`, the bell curve in `_bellcurve.ts`, the Black Box in `_blackbox.ts`. The impact star,
// the reticle, the fill of the sheet and the zoom are in `@pve/engine/draw2d`.
// Every function is a pure function of song time.
import type { AudioData } from '@pve/engine/audio';
import type { Lyrics } from '@pve/engine/lyrics';
import { autoBlink, autoGaze, expression, lipSync } from '@pve/engine/puppet';
import { rigCapture } from '@pve/engine/rig';
import { clamp01, ease as curve, lerp, rnd, smoother, springImpulse } from '@pve/engine/util';
import { poly } from '@pve/engine/draw2d';
import { H, P, W, hold, sheetOf, tone, warmPrint } from './_print2d';
import { DRAWER, GENERA, VICTORY_LEGS, express, namedPose, variantAt, type CastPose, type Genes, type PoseName } from './_cast';
import { BAR, BEAT } from './_time';

// every plate's lead goes to the GPU figure layers of its sheet (`Plate.gpuTeto`, `DRAWER` of `_cast.ts`). A new
// print draws GPU figures and composites them before its first frame: Teto as she is, then one variant for each
// kind of gene hair and gene legs and the stamp (their meshes are built on first use, each with programs of its
// own). The last composite makes the programs of all her meshes, the hidden face cards and props too. So the
// programs compile at init, not in the middle of playback. The sheet is cleared after
warmPrint((p) => {
  const gpu = p.gpu;
  p.gpu = true;
  const poses: CastPose[] = [{}], seen = new Set<string>();
  for (const id of Object.keys(GENERA)) {
    for (let beat = 0; beat < 4; beat++) {
      const g: Genes = variantAt(id, beat), kinds = [`hair ${g.hair}`, `legs ${g.legs}`, `stamp ${g.stamp}`];
      if (kinds.every((k) => seen.has(k))) continue;
      for (const k of kinds) seen.add(k);
      poses.push(express(g));
    }
  }
  poses.forEach((pose, i) => {
    DRAWER.draw(p.begin(), W / 2, H, 0.5, pose);
    if (i === poses.length - 1) DRAWER.gl.warm(p);
    p.sync();
  });
  p.begin();
  p.gpu = gpu;
});

// ---------- time and curves ----------

/** The cubic curves of the plates, with u clamped to 0..1. */
export const ease = (u: number) => curve.outCubic(clamp01(u));
export const easeIn = (u: number) => curve.inCubic(clamp01(u));
export const easeIO = (u: number) => curve.inOutCubic(clamp01(u));
/** 0..1 with an overshoot (out-back). */
export const backOut = (u: number) => { const x = clamp01(u) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };
/** The swing of an object after the last onset of `kind` (strength >= min): 0 at rest, about 1 at the peak (always
 *  positive). The springs of every figure call it many times a frame, so it is one binary search. */
export const pulse = (a: AudioData, kind: string, t: number, hz = 6, zeta = 0.4, min = 0.2) => {
  const h = a.lastHit(kind, t, min);
  return h ? Math.abs(springImpulse(t - h[0], hz, zeta)) : 0;
};
/** The signed swing of an object after the last onset of `kind`: 0 at rest, a swing to about 1 that overshoots back
 *  past 0 and settles (a head that nods and comes back up a little, not one that nods twice). */
const swing = (a: AudioData, kind: string, t: number, hz = 4, zeta = 0.45, min = 0.2) => {
  const h = a.lastHit(kind, t, min);
  return h ? springImpulse(t - h[0], hz, zeta) : 0;
};
/** The count of onsets of `kind` in t0..t (a counter that the drums advance). */
export const count = (a: AudioData, kind: string, t0: number, t: number, min = 0.2) => a.hitCount(kind, t0, t + 1e-6, min);

// ---------- the cast ----------

/**
 * Her acting beats: she holds a look, then changes it at a seeded time (0.6 .. 1.9 s apart, off the beat grid, so she
 * does not move on the kick). A look is small offsets over the named pose: the weight across, the lean, the head tilt,
 * turn and nod, the gaze, the brows, the shoulders, the mouth, and the free right hand (a gesture on some beats).
 */
interface Look {
  at: number; hipX: number; body: number; head: number; headYaw: number; headPitch: number; look: [number, number];
  brow: number; browTilt: number; shrug: number; smile: number; arm: number; elbow: number; fwd: number; wrist: number; open: boolean;
}
const LOOKS: Look[] = (() => {
  const r = rnd(1717), out: Look[] = [];
  const s = () => r() * 2 - 1;
  for (let at = -3; at < 320; at += 0.6 + 1.3 * r()) {
    // about one look in four is a gesture: the right hand comes up and opens, as if she explains
    const gesture = r() < 0.27;
    out.push({
      at, hipX: 9 * s(), body: 0.04 * s(), head: 0.09 * s(), headYaw: 0.13 * s(), headPitch: 0.05 * s(),
      look: [0.55 * s(), 0.25 * s()], brow: 0.25 * s(), browTilt: 0.2 * s(), shrug: 0.12 * Math.max(0, s()), smile: 0.3 * s(),
      arm: gesture ? 0.45 + 0.25 * r() : 0.08 * s(), elbow: gesture ? 1.15 + 0.3 * r() : 0.12 * s(), fwd: gesture ? 0.35 + 0.25 * r() : 0.1 * s(),
      wrist: gesture ? -0.35 : 0.1 * s(), open: gesture,
    });
  }
  return out;
})();
/** An ease out with a small overshoot (a settle, not a bounce): the eyes jump to a new look like this. */
const settle = (u: number) => {
  const x = clamp01(u) - 1;
  return 1 + x * x * (2.2 * x + 1.2);
};
/** The look at t, eased in layers from the look before it: the eyes lead (0.1 s), the head follows (0.4 s) and the
 *  body comes last (0.6 s). */
function lookAt(t: number) {
  let lo = 0, hi = LOOKS.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (LOOKS[m]!.at <= t) lo = m; else hi = m - 1;
  }
  const b = LOOKS[lo]!, a = LOOKS[Math.max(0, lo - 1)]!, age = t - b.at;
  // the head and the body start and stop softly (`smoother`)
  const eye = settle(age / 0.1), hd = smoother(age / 0.4), bd = smoother(age / 0.6);
  return {
    hipX: lerp(a.hipX, b.hipX, bd), body: lerp(a.body, b.body, bd), shrug: lerp(a.shrug, b.shrug, hd),
    head: lerp(a.head, b.head, hd), headYaw: lerp(a.headYaw, b.headYaw, hd), headPitch: lerp(a.headPitch, b.headPitch, hd),
    look: [lerp(a.look[0], b.look[0], eye), lerp(a.look[1], b.look[1], eye)] as [number, number],
    brow: lerp(a.brow, b.brow, hd), browTilt: lerp(a.browTilt, b.browTilt, hd), smile: lerp(a.smile, b.smile, hd),
    arm: lerp(a.arm, b.arm, bd), elbow: lerp(a.elbow, b.elbow, bd), fwd: lerp(a.fwd, b.fwd, bd), wrist: lerp(a.wrist, b.wrist, bd),
    open: bd > 0.5 ? b.open : a.open,
    // a head that turns far blinks on the way
    blink: Math.abs(b.headYaw - a.headYaw) > 0.12 ? 1 - Math.sin(Math.PI * clamp01(age / 0.14)) : 1,
  };
}
/** How much of the acting beats each named pose takes (a held pose keeps its shape). */
const LIFE: Record<PoseName, number> = { idle: 1, wave: 0.55, resist: 0.45, coverEars: 0.35, sleep: 0.12, victory: 0.4 };

/**
 * A named pose of Teto at song time t (the shape of `namedPose`). Her rig steps at 24 fps. She acts in held looks
 * that change off the beat (`LOOKS`), bobs a little on every beat, sings with her brows and chin, and the drills and
 * the skirt answer the kick (her left) and the snare (her right) a little. The pose's accents are the kick and the
 * snare, the weight rocks over two bars. The mouth follows syllable-accurate lip-sync when `lyrics` is passed (or the
 * vocal stem), and the eyes run organic blinks and micro-saccades. `o` overrides any part.
 */
export function pose(a: AudioData, t: number, name: PoseName, o: CastPose = {}, lyrics?: Lyrics): CastPose {
  const th = hold(t, 24);
  const k = pulse(a, 'kick', th, 5, 0.35), s = pulse(a, 'snare', th, 5, 0.35);
  const mel = a.env('melody_pitch', th);
  const vocal = clamp01(a.env('vocal', th) * 1.7 - 0.08);
  const L = LIFE[name], lk = lookAt(th);
  const blink = autoBlink(th, 1) * lk.blink;
  const gaze = autoGaze(th, 1);
  const p: CastPose = {
    breath: 0.5 + 0.5 * Math.sin(th * 2.2),
    head: 0.03 * Math.sin(th * 1.7),
    drillL: { sway: 0.05 * Math.sin(th * 3.1) + 0.1 * k + 0.1 * mel, stretch: 1 + 0.12 * k },
    drillR: { sway: 0.05 * Math.sin(th * 2.7 + 1) + 0.1 * s - 0.08 * mel, stretch: 1 + 0.12 * s },
    skirtSway: 0.25 * Math.sin(th * 2.2) + 0.25 * k,
    vocal,
    eyeOpenL: blink,
    eyeOpenR: blink,
    eyes: 'open',
    look: [0.4 * gaze[0] + L * lk.look[0], 0.4 * gaze[1] + L * lk.look[1]],
  };
  // every pose is a whole-body drawing (`namedPose`). The feet stay planted and the knees never dip on the kick. A
  // small bob on every beat (a smooth curve, its low point just after the beat) carries the groove; a little kick
  // accent rides on it. The springs carry it all into the drills and the straps.
  const beat = (((th - a.downbeats[0]!) / BEAT) % 1 + 1) % 1, bob = 0.5 + 0.5 * Math.cos(2 * Math.PI * (beat - 0.12));
  p.headPitch = 0.03 * bob + 0.025 * swing(a, 'kick', th);
  p.twist = 0.025 * swing(a, 'snare', th);
  // the free right hand of `idle` acts with her looks; its weight rocks across and back over two bars
  Object.assign(p, namedPose(name, { t: th, left: k, right: s, rock: Math.sin((th / (2 * BAR)) * Math.PI * 2), free: lk }));
  // the acting beats over the named pose, and the voice: while she sings the brows lift and the chin follows the tune
  const hip = (p.hip ?? [0, 0]) as number[];
  p.hip = [hip[0]! + L * lk.hipX, hip[1]! + 3 * bob, ...hip.slice(2)] as CastPose['hip'];
  p.body = (p.body ?? 0) + L * lk.body;
  p.head = (p.head ?? 0) + L * lk.head;
  p.headYaw = (p.headYaw ?? 0) + L * lk.headYaw;
  p.headPitch = (p.headPitch ?? 0) + L * lk.headPitch - 0.06 * vocal * mel;
  p.shrug = (p.shrug ?? 0) + L * lk.shrug;
  if (!o.expr) {
    p.browLift = (p.browLift ?? 0) + L * lk.brow + 0.3 * vocal;
    p.browTilt = (p.browTilt ?? 0) + L * lk.browTilt;
    p.mouthForm = (p.mouthForm ?? 0) + L * lk.smile;
  } else {
    // a named expression opens the eyes its own way: the blink goes on in it
    const e = expression(o.expr);
    p.eyeOpenL = e.eyeOpenL * blink;
    p.eyeOpenR = e.eyeOpenR * blink;
  }
  // an override of a drill keeps the motion it does not set (a variant sets only the size)
  const merged: CastPose = { ...p, ...o, drillL: { ...p.drillL, ...o.drillL }, drillR: { ...p.drillR, ...o.drillR } };
  // in the air (victory) the legs travel with the body: a caller that lifts the hip more lifts the feet as much, so
  // the legs keep their tucked shape instead of hanging straight down to the old foot targets
  if (name === 'victory' && o.hip && !o.footR && !o.footL) {
    const V = VICTORY_LEGS, dy = (o.hip[1] ?? 0) - V.hipY;
    merged.footR = [V.footR[0], V.footR[1] + dy];
    merged.footL = [V.footL[0], V.footL[1] + dy];
  }
  // Syllable-accurate lip-sync when lyrics are supplied and the caller did not force a fixed mouth/viseme/mouthShape
  if (lyrics && !o.mouthShape && !o.viseme && merged.mouth !== 'taped' && merged.mouth !== 'shout' && (merged.vocal ?? 0) > 0.01) {
    const sm = merged.mouthForm ?? (merged.mouth === 'smile' ? 0.6 : merged.mouth === 'frown' ? -0.5 : 0);
    merged.mouthShape = lipSync(lyrics, th, merged.vocal ?? 0, sm);
  }
  return merged;
}

/** Teto with a named pose: feet centre at (x, y), `scale` px per unit (she is about 1000 units tall). Her drills,
 *  skirt and straps follow the motion of the pose (springs). Pass `lyrics` for syllable-accurate lip-sync. The springs
 *  replay the pose without lip-sync: the mouth moves no bone. `o` is the overrides, or the overrides at any time u:
 *  then the springs and the steadied draw layers see the motion the scene gives her too (a lunge whips the drills). */
export function teto(c: CanvasRenderingContext2D, a: AudioData, t: number, x: number, y: number, scale: number, name: PoseName = 'idle', o: CastPose | ((u: number) => CastPose) = {}, lyrics?: Lyrics) {
  const of = typeof o === 'function' ? o : () => o;
  tetoAt(c, t, x, y, scale, (u) => pose(a, u, name, of(u), u === t ? lyrics : undefined));
}

/** Teto in the pose `at(t)`: the springs and the steadied draw layers read `at` at the times around t. `where` gives
 *  her feet at any time u (in the space of the context), so the springs also feel a figure that travels. `ground`: how
 *  far the ground under her has gone right (px; `rigCapture`), when it scrolls under a figure that runs in place. */
export function tetoAt(c: CanvasRenderingContext2D, t: number, x: number, y: number, scale: number, at: (u: number) => CastPose, where?: (u: number) => [number, number], ground?: number) {
  const p = at(t);
  rigCapture(c, t, x, y, scale, p, at, ground);
  DRAWER.draw(c, x, y, scale, p, { t, at: (u) => { const w = where ? where(u) : [x, y]; return { x: w[0]!, y: w[1]!, scale, pose: at(u) }; } });
}

/** Variant Teto-Bonnou (煩悩): the survivor. Her drills grow long and lash (`grow` 0..1). */
export function bonnou(a: AudioData, t: number, grow = 1): CastPose {
  const th = hold(t, 24), k = pulse(a, 'kick', th, 5, 0.3), s = pulse(a, 'snare', th, 5, 0.3);
  return {
    eyes: 'wide',
    mouth: 'shout',
    drillL: { sway: 0.25 * grow + 0.3 * k + 0.12 * Math.sin(th * 9), stretch: 1 + 0.7 * grow + 0.3 * k },
    drillR: { sway: 0.25 * grow + 0.3 * s + 0.12 * Math.sin(th * 8 + 2), stretch: 1 + 0.7 * grow + 0.3 * s },
  };
}

/** The clone sprites by their size in px, each with the key of the clone it holds now. */
const cloneSprites = new Map<string, { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; key: string }>();

/**
 * A smoothed clone, the output of the Black Box: the average of everybody. No drills, no face but a polite smile.
 * Feet centre at (x, y), `scale` px per unit, about 860 units tall. Every clone of one size is the same picture: it
 * is drawn into a sprite and stamped at whole pixels. A sprite of each size in px is kept and redrawn when another
 * clone of that size comes (a crowd that scales smoothly makes a new clone each frame).
 */
export function clone(c: CanvasRenderingContext2D, x: number, y: number, scale: number, o: { fill?: string; lw?: number } = {}) {
  const fill = o.fill ?? tone(0.72), lw = o.lw ?? 5, key = `${scale}|${fill}|${lw}`;
  const pad = lw * scale + 2, ox = Math.ceil(126 * scale + pad), oy = Math.ceil(850 * scale + pad), h = oy + Math.ceil(pad);
  const size = `${ox}x${h}`;
  let s = cloneSprites.get(size);
  if (!s) {
    const cv = document.createElement('canvas');
    cv.width = 2 * ox;
    cv.height = h;
    s = { cv, g: cv.getContext('2d')!, key: '' };
    cloneSprites.set(size, s);
  }
  if (s.key !== key) {
    const g = s.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, s.cv.width, s.cv.height);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.translate(ox, oy);
    g.scale(scale, scale);
    poly(g, [[-40, -500], [-48, 0], [-8, 0], [0, -330], [8, 0], [48, 0], [40, -500]], fill, lw, P.ink);
    poly(g, [[-70, -700], [70, -700], [84, -470], [-84, -470]], fill, lw, P.ink);
    poly(g, [[-70, -700], [-112, -690], [-126, -430], [-96, -430], [-84, -640]], fill, lw, P.ink);
    poly(g, [[70, -700], [112, -690], [126, -430], [96, -430], [84, -640]], fill, lw, P.ink);
    g.beginPath();
    g.ellipse(0, -780, 62, 70, 0, 0, Math.PI * 2);
    g.fillStyle = fill; g.fill();
    g.lineWidth = lw; g.strokeStyle = P.ink; g.stroke();
    g.beginPath();
    g.arc(0, -776, 26, 0.25, Math.PI - 0.25);
    g.lineWidth = lw * 1.2; g.stroke();
    s.key = key;
  }
  c.drawImage(s.cv, Math.round(x) - ox, Math.round(y) - oy);
}

const heldSprites = new Map<string, { at: string; cv: HTMLCanvasElement; g: CanvasRenderingContext2D }>();

/**
 * A figure of a crowd on its own clock: `draw(g, th)` draws it with its feet at (0, 0) at the held time `th` (song time
 * on the 1/fps grid, default 12: on twos, moved by `phase` s). While `th` stays, the frames after it stamp the same
 * bitmap at whole pixels. Give the figures of a crowd different phases, so they do not all redraw on one frame.
 * `slot` names a sprite canvas that figures can share in turn; `tag` names what the slot draws now (the bitmap is
 * reused only when tag and `th` match). `box` is the sprite's half width and its height above / below the feet (sheet
 * px). `draw` must be a pure function of `th` and `tag` (take every pulse and turn from `th`, not from the frame time).
 * On a sheet that takes GPU figures (`Print2D.gpu`), `draw` draws on the sheet at the whole pixel instead, and its
 * Tetos are held GPU figures (`DRAWER.gl.hold`): built when tag or `th` change, only placed again between.
 */
export function onTwos(c: CanvasRenderingContext2D, slot: string, tag: string, t: number, x: number, y: number, box: [number, number, number], draw: (g: CanvasRenderingContext2D, th: number) => void, phase = 0, fps = 12) {
  const th = hold(t - phase, fps) + phase, [hw, up, down] = box, at = `${tag}@${th}`;
  if (sheetOf(c)?.gpu) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.lineJoin = 'round';
    c.lineCap = 'round';
    DRAWER.gl.hold(`${slot}|${at}`, () => draw(c, th));
    c.restore();
    return;
  }
  let s = heldSprites.get(slot);
  if (!s) {
    const cv = document.createElement('canvas');
    cv.width = 2 * hw;
    cv.height = up + down;
    // no willReadFrequently: nothing reads the sprite back, so a live browser may raster it on the GPU like the sheet
    s = { at: '', cv, g: cv.getContext('2d')! };
    heldSprites.set(slot, s);
  }
  if (s.at !== at) {
    s.g.setTransform(1, 0, 0, 1, 0, 0);
    s.g.clearRect(0, 0, s.cv.width, s.cv.height);
    s.g.translate(hw, up);
    s.g.lineJoin = 'round';
    s.g.lineCap = 'round';
    draw(s.g, th);
    s.at = at;
  }
  c.drawImage(s.cv, Math.round(x) - hw, Math.round(y) - up);
}

/**
 * Solve ahead what `onTwos` with the same arguments at frame time t will build on the GPU (`DRAWER.gl.prebuild`): the
 * steadied draw layers of its Tetos. Call it at load for the frames of a crowd, so playback skips that work. `c` is
 * any 2D context: nothing is drawn. Returns the key that `onTwos` holds the figure under.
 */
export function prebuildTwos(c: CanvasRenderingContext2D, slot: string, tag: string, t: number, draw: (g: CanvasRenderingContext2D, th: number) => void, phase = 0, fps = 12) {
  const th = hold(t - phase, fps) + phase, key = `${slot}|${tag}@${th}`;
  DRAWER.gl.prebuild(key, () => draw(c, th));
  return key;
}

/**
 * The hit of an orchestra stab at each time of `hits`: focus lines (`color`, ink by default) close in from the edges
 * of the frame for three 24 fps frames (the middle stays clear). Each hit has its own lines (its index in `hits`).
 * Returns whether a hit drew its lines on this frame, so other speed lines can give way to them.
 */
export function stabLines(c: CanvasRenderingContext2D, t: number, hits: readonly number[], color: string = P.ink): boolean {
  const th = hold(t, 24);
  let drew = false;
  hits.forEach((at, i) => {
    const age = th - at;
    if (age < 0 || age >= 0.125) return;
    drew = true;
    const r = rnd(600 + i), r0 = 820 - 240 * ease(age / 0.125);
    c.fillStyle = color;
    c.beginPath();
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2 + (r() - 0.5) * 0.12, wa = 0.012 + r() * 0.022, a0 = r0 + r() * 120;
      c.moveTo(960 + Math.cos(a) * a0, 540 + Math.sin(a) * a0 * 0.62);
      c.lineTo(960 + Math.cos(a - wa) * 1500, 540 + Math.sin(a - wa) * 1500 * 0.62);
      c.lineTo(960 + Math.cos(a + wa) * 1500, 540 + Math.sin(a + wa) * 1500 * 0.62);
      c.closePath();
    }
    c.fill();
  });
  return drew;
}
