// The face of a figure as a part. A face is data (`FaceDef`); the code is the same for every face. It lies on a head
// (`figure/head`): its features are meshes on patches of the head's surface by (phi, y) (`HeadSurface`).
//   solve    `solveFace`: the expression of the pose (`expression` of `../puppet`, the pose's own fields over it), the
//            eye and mouth states, the mouth shape (`mouthShape`, a viseme, the vocal, a named open mouth:
//            `FaceMouths`), the gaze, the tears and the spin.
//   eyes     the brows, the shapes of the eye states (closed, x, happy, wince, dream with its tears, dizzy, a blink)
//            and the open eye: an anime eye (the white, the iris with its shade, crescent, pupil and glints, the lash,
//            its lines) or a dot eye: one shader per eye on a patch, with the profile trick of an anime
//            model (the near eye slides back behind the nose and widens as the head turns to the side).
//   mouth    a line bent by the form, or an open bowl (upper lip, tongue, teeth) from the mouth shape; in a side
//            view the near corner moves back round the cheek.
//   blush    in the skin shader of the head (`SkinMarks`), with the nose's tick.
//   cards    marks and accessories with their own art (`FaceCard`): a mark that is always on, a card that stands in
//            for the eyes or the mouth in a state (a blindfold, a sticker), a card shown by a face channel (sweat).
// The meshes are made in the order: the marks, the eyes, the eye cards, the mouth, the mouth cards, the channel cards.
// Space: head space (the head bone of `figure/body`).
import * as THREE from 'three';
import { expression, visemeShape, type ExprName, type FaceExpr, type MouthShape, type V3, type Viseme, type Xf } from '../puppet';
import type { RigParam } from '../rig';
import { clamp01, clampMinMax } from '../util';
import type { FigurePose } from './body';
import { glf, placeOn, sheetMat, tintPiece } from './gpu';
import { extrudeGeo, headGeo, surfacePatch, tiltedPatch, v3, type HeadExtrude, type HeadSurface, type SkinMarks } from './head';
import { HEAD_MESHES, type FigureSolve, type Part, type PartTag } from './part';
import type { RGB } from './style';

// ---------- the pose fields and the solve ----------

/** The eye states of every face. */
export type FaceEyes = 'open' | 'half' | 'closed' | 'wide' | 'x' | 'happy' | 'wince' | 'dream' | 'dizzy';
/** The mouth states of every face. */
export type FaceMouth = 'flat' | 'smile' | 'frown' | 'open' | 'o' | 'shout';

/** The pose fields of a face. E, M: the names of the face's cards that stand in for the eyes or the mouth. */
export interface FaceParams<E extends string = never, M extends string = never> {
  /** Named expression preset or partial face expression (overridden by explicit eye/brow/mouth fields). */
  expr?: ExprName | Partial<FaceExpr>;
  eyes?: FaceEyes | E;
  /** Eyelid opening (0..1) of each eye, over `eyes` ('open', 'wide', 'half'). */
  eyeOpenR?: number;
  eyeOpenL?: number;
  /** Lower-lid raise (0..1: squinting, smiling cheeks, tension). */
  squint?: number;
  /** Eye specular shine (0 hollow/dead, 1 normal, 1.4 starry/bright). */
  shine?: number;
  /** Gaze: iris offset, -1..1 each (x toward the figure's left, y down). */
  look?: [number, number];
  /** Iris size (1 its own; 0.35 the pinprick of shock). */
  pupil?: number;
  /** Brows: tilt + angry (inner ends down), - worried; lift + raised/surprised, - furrowed low. */
  browTilt?: number;
  browLift?: number;
  mouth?: FaceMouth | M;
  /** Direct syllable viseme ('closed' | 'a' | 'i' | 'u' | 'e' | 'o' | 'fv' | 'n'). */
  viseme?: Viseme;
  /** Continuous co-articulated mouth shape (from `lipSync` or `visemeShape`). */
  mouthShape?: MouthShape;
  /** Mouth opening for the vocal, 0..1 (over `mouth`). */
  vocal?: number;
  /** Shape of the flat mouth: -1 frown .. +1 smile. */
  mouthForm?: number;
  blush?: boolean | number;
  /** A sweat drop (0..1 its size). */
  sweat?: number;
  /** Phase of the falling tears of `dream` eyes (0..1, wraps) and the turn of `dizzy` eyes (rad). */
  tears?: number;
  spin?: number;
}

/** How the mouth states and the vocal give a mouth shape. */
export interface FaceMouths {
  /** The form (-1 frown .. 1 smile) of a closed mouth state, over the expression's smile. */
  form: Readonly<Record<string, number>>;
  /** The blush of `blush: true`. */
  blush: number;
  /** The least opening of a sung viseme (`viseme`). */
  viseme: number;
  /** The open mouth states: a fixed shape, or a viseme opened at least `min`. */
  open: Readonly<Record<string, MouthShape | { viseme: Viseme; min: number }>>;
  /** The vocal alone: closed up to `min`; else the viseme of the first step whose level it passes, else `rest`. */
  vocal: { min: number; steps: readonly (readonly [number, Viseme])[]; rest: Viseme };
}

/** The mouths of an anime face (the shout: wide open, teeth and tongue). */
export const FACE_MOUTHS: FaceMouths = {
  form: { smile: 0.9, frown: -0.8 },
  blush: 0.85,
  viseme: 0.85,
  open: {
    shout: { viseme: 'a', open: 1.0, wide: 0.45, round: 0.1, smile: -0.25, teeth: 0.95, tongue: 0.95 },
    o: { viseme: 'o', min: 0.65 },
    open: { viseme: 'a', min: 0.72 },
  },
  vocal: { min: 0.05, steps: [[0.65, 'a'], [0.35, 'e']], rest: 'o' },
};

/** The face of a pose: the expression, the eye and mouth states, the mouth shape (null: closed, drawn from the
 *  expression's smile), the gaze, the tears and the spin. */
export interface FaceState {
  fe: FaceExpr;
  eyes: string;
  mouth: string;
  ms: MouthShape | null;
  look: readonly [number, number];
  tears: number;
  spin: number;
}

/** The expression of a pose: the preset (`expr`, default neutral) with the pose's own fields over it. */
export function faceExpr(p: FaceParams<string, string>, M: FaceMouths = FACE_MOUTHS): FaceExpr {
  const base = p.expr ? expression(p.expr) : expression('neutral');
  return {
    eyeOpenL: p.eyeOpenL ?? base.eyeOpenL,
    eyeOpenR: p.eyeOpenR ?? base.eyeOpenR,
    squint: p.squint ?? base.squint,
    pupil: p.pupil ?? base.pupil,
    browLift: p.browLift ?? base.browLift,
    browTilt: p.browTilt ?? base.browTilt,
    smile: p.mouthForm ?? (p.mouth !== undefined && Object.hasOwn(M.form, p.mouth) ? M.form[p.mouth]! : base.smile),
    blush: typeof p.blush === 'number' ? p.blush : p.blush ? M.blush : base.blush,
    sweat: p.sweat ?? base.sweat,
    shine: p.shine ?? base.shine,
  };
}

/** The mouth shape of a pose: `mouthShape`, a viseme, a named open mouth, or the vocal. Null: a closed mouth. */
export function mouthShape(p: FaceParams<string, string>, fe: FaceExpr, M: FaceMouths = FACE_MOUTHS): MouthShape | null {
  const v = clamp01(p.vocal ?? 0), kind = p.mouth ?? 'flat';
  const ms = p.mouthShape ?? (p.viseme ? visemeShape(p.viseme, Math.max(M.viseme, v), fe.smile) : null);
  if (ms) return ms;
  const o = Object.hasOwn(M.open, kind) ? M.open[kind]! : null;
  if (o) return 'min' in o ? visemeShape(o.viseme, Math.max(o.min, v), fe.smile) : o;
  if (v <= M.vocal.min) return null;
  return visemeShape(M.vocal.steps.find(([at]) => v > at)?.[1] ?? M.vocal.rest, v, fe.smile);
}

/** Solve the face of a pose (both renderers draw this). */
export function solveFace(p: FaceParams<string, string>, M: FaceMouths = FACE_MOUTHS): FaceState {
  const fe = faceExpr(p, M);
  return { fe, eyes: p.eyes ?? 'open', mouth: p.mouth ?? 'flat', ms: mouthShape(p, fe, M), look: p.look ?? [0, 0], tears: p.tears ?? 0, spin: p.spin ?? 0 };
}

// ---------- the definition: GPU ----------

/** A patch of the head's surface for a feature (phi of the left one; y; lift; cells). */
export interface FacePatch { phi: readonly [number, number]; y: readonly [number, number]; lift: number; cols: number; rows: number }

/** A 2D point of a GPU eye or mouth drawing (patch units). */
export type GPt = readonly [number, number];

/** The GPU eye: its patch (the left eye's; the right one mirrored with u flipped), the turn over which the profile
 *  trick comes in, the patch units (`across`: x = u `span` - `from`, the near eye slid `slide` back and widened `grow`
 *  in profile; `down`: y = (2 v - 1) `half` - `mid`), the brow, the shapes of the states, the open eye, the inks. */
export interface EyeGpu {
  patch: FacePatch;
  turn: readonly [number, number];
  across: { span: number; from: number; slide: number; grow: number };
  down: { half: number; mid: number };
  ink: RGB;
  paper: RGB;
  accent: RGB;
  /** The brow: its height (front, profile) raised `lift[0]` per unit of brow lift; three points: the inner (x front,
   *  profile; y; tilt), the middle (x; y; lift `lift[1]`; tilt), the outer (x front, profile; y; tilt); its half width
   *  (inner, outer) tapering over `taper` of its length. */
  brow: {
    y: readonly [number, number]; lift: readonly [number, number];
    inner: { x: readonly [number, number]; y: number; tilt: number };
    mid: { x: number; y: number; tilt: number };
    outer: { x: readonly [number, number]; y: number; tilt: number };
    w: readonly [number, number]; taper: readonly [number, number];
  };
  /** Closed (and an open eye under `open`): three points raised by the squint (third value), a half width. */
  closed: { open: number; pts: readonly (readonly [number, number, number])[]; w: number };
  x: { lines: readonly (readonly GPt[])[]; w: number };
  happy: { lines: readonly (readonly GPt[])[]; w: number };
  wince: { lines: readonly (readonly GPt[])[]; w: number };
  dream: { lines: readonly (readonly GPt[])[]; w: number; tears?: { n: number; x: readonly [number, number]; y: readonly [number, number]; squash: readonly [number, number]; r: number; rim: number } };
  dizzy: { k: number; r: number; w: number };
  open: AnimeEyeGpu | DotEyeGpu;
}

/** A polynomial c0 + c1 x + c2 x² + ... (zero terms left out). */
export type Poly = readonly number[];

/** The open anime eye on the GPU (see `eyeFrag`). Pairs are (front, profile). */
export interface AnimeEyeGpu {
  kind: 'anime';
  h: number; wide: number; squint: number; half: number; close: number;
  w: readonly [number, number];
  /** The upper lid over the lid line and the lower lid (front: a part of its depth; profile: added), as polynomials
   *  of x over the half width. */
  top: readonly [Poly, Poly];
  bot: readonly [Poly, Poly];
  /** The lash: its thickness (front: inner, outer over the smoothstep `at`; profile: the same), its x range (inner;
   *  outer front, profile), how far below the lid line. */
  lash: { front: readonly [number, number, number, number]; side: readonly [number, number, number, number]; x: readonly [number, number, number]; below: number };
  /** The wing flick: from (x0 w, lid + y0) to (x1 w, lid + y1), its half width from `r[0]` to `r[1]`; shown while
   *  the eye faces front over `min`. */
  wing: { a: GPt; b: GPt; r: readonly [number, number]; min: number };
  /** The accent lash under the wing: from (x w, lid + y) to (x w, lid + y), a half width. */
  accent: { a: GPt; b: GPt; w: number };
  /** The lower lid rim: points (x w, bot y), a half width. */
  rim: { pts: readonly GPt[]; w: number };
  /** The white: x within (`x[0]`, `x[1]`) half widths. */
  white: readonly [number, number];
  /** The iris: the cornea parallax (x, y) per unit of the view normal, its place (x per gaze front + off, profile x +
   *  per gaze; y per gaze + off), the least pupil, the shocked radii (under `shock`, grown `grow`), the radii (x
   *  front, profile; y front, profile), the shade under the lid, the crescent, its ink ring, the pupil, the glints. */
  iris: {
    parallax: readonly [number, number];
    look: { x: number; off: number; side: readonly [number, number]; y: readonly [number, number] };
    min: number;
    shock: { below: number; r: readonly [number, number]; grow: number };
    rx: readonly [number, number];
    ry: readonly [number, number];
    shade: number;
    crescent: { min: number; y: number; r: readonly [number, number] };
    ring: number;
    pupil: { dy: number; r: readonly [number, number] };
    glints: { min: number; cap: number; at: readonly { x: number; y: number; r: number; above: number; shine: boolean }[] };
  };
}

/** The open dot eye on the GPU: an ink oval of radius `r` (`wide` times it wide; `half` of its height half), opened by
 *  the eyelid and the squint, moved `look` per unit of gaze; a paper glint. */
export interface DotEyeGpu {
  kind: 'dot';
  r: number; wide: number; half: number; squint: number;
  look: readonly [number, number];
  glint: { x: number; y: number; r: number; above: number };
}

/** The GPU mouth (see `mouthFrag`): its patch, its units (x ±size[0], y ±size[1]), the profile trick, the closed line,
 *  the open bowl, the inks. */
export interface MouthGpu {
  patch: FacePatch;
  size: readonly [number, number];
  morph: readonly [number, number];
  /** In profile: the mouth moves `shift` (open, closed) toward the near cheek, its near half widened `near`, the far
   *  half `far`. */
  side: { open: number; shift: readonly [number, number]; near: number; far: number };
  ink: RGB;
  paper: RGB;
  accent: RGB;
  shade: RGB;
  line: { hw: number; wide: number; smile: number; bend: number; mid: number; w: number; lip?: { smile: number; x: number; y: number; w: number } };
  open: {
    pow: number; min: number; hw: number; wide: number; round: number; grow: number;
    depth: readonly [number, number, number];
    top: readonly [number, number];
    cut: number; smile: number; arc: number; p: readonly [number, number];
    lip: { x: number; w: number };
    tongue?: { min: number; depth: number; w: number; y: number; h: readonly [number, number] };
    teeth?: { min: number; round: number; depth: number; k: number; th: readonly [number, number]; x: number; y: number };
    rim: number;
    chin?: { open: number; x: number; y: number; w: number };
  };
}

// ---------- the definition: cards ----------

/** What shows a card: an eye state (the card stands in for the eyes), a mouth state (for the mouth), a face channel
 *  over a level (sweat: the card grows with it), or always (a mark on the face). */
export type CardShow = { eyes: string } | { mouth: string } | { channel: 'sweat' } | 'always';

/** A card on the GPU: its mesh (`patch` a box of the surface; `tilted` a turned box in a tangent plane, phi counting
 *  `k` units; `plane` a curved plane at a surface point; `solid` an extruded outline that grows `grow[0]` +
 *  `grow[1]` the channel, with an outline if `outline` is set: its back faces grown `scale` times round its centre in
 *  `color` (linear rgb), drawn first, so they show as a rim round it) and its art (a fragment shader; the vertex shader
 *  passes `vUv` (`uv`), `vN` and `vUv` on the profile morph (`morph`), or `vN` (`normal`)). Shown over `above` of its
 *  channel. */
export interface CardGpu {
  mesh:
    | { kind: 'patch'; phi: readonly [number, number]; y: readonly [number, number]; lift: number; cols: number; rows: number }
    | { kind: 'tilted'; at: readonly [number, number]; turn: number; half: readonly [number, number]; k: number; lift: number; cols: number; rows: number }
    | { kind: 'plane'; size: readonly [number, number]; seg: readonly [number, number]; curve: number; turn: readonly [number, number]; at: V3; off: V3 }
    | { kind: 'solid'; shape: HeadExtrude; grow: readonly [number, number]; outline?: { scale: number; color: V3 } };
  vert: 'uv' | 'morph' | 'normal';
  frag: string;
  transparent?: boolean;
  order?: number;
  above?: number;
}

/** A mark or an accessory of the face. */
export interface FaceCard { name: string; show: CardShow; gpu?: CardGpu }

/** A face. */
export interface FaceDef {
  mouths?: FaceMouths;
  gpu: {
    eyes: EyeGpu;
    mouth: MouthGpu;
    /** The marks that the head's skin shader draws (`addHead` of `figure/head`). */
    skin?: SkinMarks;
  };
  cards: readonly FaceCard[];
}

// ---------- GPU ----------

const shows = (cd: FaceCard, fs: FaceState) => {
  const s = cd.show;
  if (s === 'always') return true;
  if ('eyes' in s) return fs.eyes === s.eyes;
  if ('mouth' in s) return fs.mouth === s.mouth;
  return false;
};
const cardOver = (def: FaceDef, fs: FaceState, what: 'eyes' | 'mouth') => def.cards.some((cd) => typeof cd.show === 'object' && what in cd.show && shows(cd, fs));
// ---------- GPU ----------

/** The eye states on the GPU (uniform `uKind`). */
export const EYE_KIND: Readonly<Record<FaceEyes, number>> = { open: 0, half: 1, closed: 2, wide: 3, x: 4, happy: 5, wince: 6, dream: 7, dizzy: 8 };

const g = glf;
const vec2 = (p: GPt) => `vec2(${g(p[0])}, ${g(p[1])})`;
/** p ± v (the sign of v). */
const pm = (v: number) => (v < 0 ? `- ${g(-v)}` : `+ ${g(v)}`);
/** A closed lash point's y raised by the squint: y ± sq k. */
const sq = (p: readonly [number, number, number]) => `${g(p[1])} ${p[2] < 0 ? '-' : '+'} sq * ${g(Math.abs(p[2]))}`;
/** A polynomial of `x` (zero terms left out; the first term carries its own sign). */
const poly = (c: Poly, x: string) => c.map((v, i) => [v, i] as const).filter(([v]) => v !== 0).map(([v, i], j) => {
  const t = i === 0 ? g(Math.abs(v)) : `${g(Math.abs(v))} * ${Array.from({ length: i }, () => x).join(' * ')}`;
  return j === 0 ? (v < 0 ? `-${t}` : t) : `${v < 0 ? '-' : '+'} ${t}`;
}).join(' ');
/** The distance from (x, y) to a polyline set: min over its segments. */
const dist = (ls: readonly (readonly GPt[])[], p = 'vec2(x, y)') => {
  const segs = ls.flatMap((l) => l.slice(1).map((b, i) => `segDist(${p}, ${vec2(l[i]!)}, ${vec2(b)})`));
  return segs.reduce((a, b) => `min(${a}, ${b})`);
};

const featureVert = (m: readonly [number, number], viewN: boolean) => `
      attribute vec3 aSideDelta;
      varying vec2 vUv;
${viewN ? '      varying vec3 vViewN;\n' : ''}      varying float vHeadFwdX;
      void main() {
        vUv = uv;
${viewN ? '        vViewN = normalize(normalMatrix * normal);\n' : ''}        vHeadFwdX = normalize(normalMatrix * vec3(0.0, 0.0, 1.0)).x;
        float side = smoothstep(${g(m[0])}, ${g(m[1])}, abs(vHeadFwdX));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aSideDelta * side, 1.0);
      }
    `;

/** The fragment shader of a GPU eye (uniforms of `eyeMat`). */
export function eyeFrag(E: EyeGpu): string {
  const B = E.brow, C = E.closed, D = E.dream, Z = E.dizzy, O = E.open;
  const tears = D.tears ? `
          // tears
          for (int k = 0; k < ${D.tears.n}; k++) {
            float u = fract(uTears + float(k) * ${g(1 / D.tears.n)});
            vec2 tp = vec2(${g(D.tears.x[0])} + u * ${g(D.tears.x[1])}, ${g(D.tears.y[0])} + u * ${g(D.tears.y[1])});
            float td = length((vec2(x, y) - tp) * ${vec2(D.tears.squash)});
            if (td < ${g(D.tears.r)}) { gl_FragColor = vec4(td > ${g(D.tears.rim)} ? ink : paper, 1.0); return; }
          }` : '';
  return `
      uniform float uSide, uKind, uOpen, uSquint, uPupil, uShine, uBrowLift, uBrowTilt, uTears, uSpin;
      uniform vec2 uLook;
      varying vec2 vUv;
      varying vec3 vViewN;
      varying float vHeadFwdX;

      float segDist(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
        return length(pa - ba * h);
      }

      void main() {
        // the profile trick of an anime model: as the head turns to the side the near eye slides back behind the
        // nose bridge and widens against the foreshortening (+x toward the temple)
        float side = smoothstep(${g(E.turn[0])}, ${g(E.turn[1])}, abs(vHeadFwdX));
        float nearEye = (vHeadFwdX * uSide < 0.0) ? side : 0.0;

        float rawX = vUv.x * ${g(E.across.span)} - ${g(E.across.from)};
        float x = (rawX - nearEye * ${g(E.across.slide)}) / mix(1.0, ${g(E.across.grow)}, nearEye);
        float y = (vUv.y * 2.0 - 1.0) * ${g(E.down.half)} - ${g(E.down.mid)};

        vec3 ink   = ${v3(E.ink)};
        vec3 paper = ${v3(E.paper)};
        vec3 red   = ${v3(E.accent)};

        // 1. the brow: level at rest; it arches in surprise, furrows down in anger, turns its inner end up in sadness
        float by = mix(${g(B.y[0])}, ${g(B.y[1])}, nearEye) - uBrowLift * ${g(B.lift[0])};
        vec2 b0 = vec2(-mix(${g(B.inner.x[0])}, ${g(B.inner.x[1])}, nearEye), by ${pm(B.inner.y)} + uBrowTilt * ${g(B.inner.tilt)});
        vec2 b1 = vec2(  ${g(B.mid.x)}, by ${pm(B.mid.y)} - uBrowLift * ${g(B.lift[1])} + uBrowTilt * ${g(B.mid.tilt)});
        vec2 b2 = vec2( mix(${g(B.outer.x[0])}, ${g(B.outer.x[1])}, nearEye), by ${pm(B.outer.y)} - uBrowTilt * ${g(-B.outer.tilt)});
        float dBrow = min(segDist(vec2(x, y), b0, b1), segDist(vec2(x, y), b1, b2));
        if (dBrow < mix(${g(B.w[0])}, ${g(B.w[1])}, smoothstep(${g(B.taper[0])}, ${g(B.taper[1])}, (x - b0.x) / (b2.x - b0.x)))) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }

        // 2. the eye states
        int kind = int(uKind + 0.5);
        if (kind == 2 || (kind <= 3 && uOpen < ${g(C.open)})) {
          // closed, or a blink
          float sq = uSquint;
          vec2 c0 = vec2(${g(C.pts[0]![0])}, ${sq(C.pts[0]!)});
          vec2 c1 = vec2(  ${g(C.pts[1]![0])},  ${sq(C.pts[1]!)});
          vec2 c2 = vec2( ${g(C.pts[2]![0])}, ${sq(C.pts[2]!)});
          if (min(segDist(vec2(x, y), c0, c1), segDist(vec2(x, y), c1, c2)) < ${g(C.w)}) {
            gl_FragColor = vec4(ink, 1.0);
            return;
          }
          discard;
        }
        if (kind == 4) {
          float d = ${dist(E.x.lines)};
          if (d < ${g(E.x.w)}) { gl_FragColor = vec4(ink, 1.0); return; }
          discard;
        }
        if (kind == 5) {
          float d = ${dist(E.happy.lines)};
          if (d < ${g(E.happy.w)}) { gl_FragColor = vec4(ink, 1.0); return; }
          discard;
        }
        if (kind == 6) {
          float d = ${dist(E.wince.lines)};
          if (d < ${g(E.wince.w)}) { gl_FragColor = vec4(ink, 1.0); return; }
          discard;
        }
        if (kind == 7) {
          float d = ${dist(D.lines)};
          if (d < ${g(D.w)}) { gl_FragColor = vec4(ink, 1.0); return; }${tears}
          discard;
        }
        if (kind == 8) {
          float r = length(vec2(x, y));
          float a = atan(y, x) + uSpin * uSide;
          float sp = abs(fract((r * ${g(Z.k)} - a / 6.28318)) - 0.5);
          if (r < ${g(Z.r)} && sp < ${g(Z.w)}) { gl_FragColor = vec4(ink, 1.0); return; }
          discard;
        }
${O.kind === 'anime' ? animeOpen(O) : dotOpen(O)}
        discard;
      }
    `;
}

/** The open anime eye of `eyeFrag`: the lid line, the lash, the wing, the rim, the white with its iris. */
function animeOpen(O: AnimeEyeGpu): string {
  const I = O.iris, Lk = I.look, Gl = I.glints;
  const glints = Gl.at.map((q, i) => {
    const at = `length(vec2(x, y) - (ic + vec2(${g(q.x)} * k, ${g(q.y)} * k)))`, r = q.shine ? `${g(q.r)} * k * min(${g(Gl.cap)}, uShine)` : `${g(q.r)} * k`;
    return i === 0
      ? `              float r1 = ${r};\n              if (${at} < r1) col = paper;`
      : `              if (uShine > ${g(q.above)} && ${at} < ${r}) col = paper;`;
  }).join('\n');
  return `
        // 3. the open, half and wide eye, morphing into a profile eye in a side view (x over the eye's half width:
        //    xn, + toward the temple)
        float h = (kind == 3) ? ${g(O.wide)} : ${g(O.h)};
        float bot = h * (1.0 - ${g(O.squint)} * uSquint);
        float lid0 = (kind == 1) ? ${g(O.half)} : -h;
        float lid = mix(bot * ${g(O.close)}, lid0, uOpen);
        float w = mix(${g(O.w[0])}, ${g(O.w[1])}, nearEye);
        float xn = x / w;
        // the upper lid: low at the inner corner, high over the iris, a little lower at the outer corner; the lower
        // lid a round bowl. In profile both soften into the profile eye
        float topY = lid + mix(${poly(O.top[0], 'xn')}, ${poly(O.top[1], 'xn')}, nearEye);
        float botY = mix(bot * (${poly(O.bot[0], 'xn')}), bot + ${poly(O.bot[1], 'xn')}, nearEye);
        vec2 q = vec2(xn * w, y);

        // the heavy tapered upper lash with its wing flick and an accent lash under it
        float lashT = mix(mix(${g(O.lash.front[0])}, ${g(O.lash.front[1])}, smoothstep(${g(O.lash.front[2])}, ${g(O.lash.front[3])}, xn)), mix(${g(O.lash.side[0])}, ${g(O.lash.side[1])}, smoothstep(${g(O.lash.side[2])}, ${g(O.lash.side[3])}, xn)), nearEye);
        if (xn > ${g(O.lash.x[0])} && xn < mix(${g(O.lash.x[1])}, ${g(O.lash.x[2])}, nearEye) && y >= topY - lashT && y <= topY + ${g(O.lash.below)}) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }
        float wingK = 1.0 - nearEye;
        vec2 w0 = vec2(${g(O.wing.a[0])} * w, lid ${pm(O.wing.a[1])}), w1 = vec2(${g(O.wing.b[0])} * w, lid ${pm(O.wing.b[1])});
        float wt = clamp(dot(q - w0, w1 - w0) / dot(w1 - w0, w1 - w0), 0.0, 1.0);
        if (wingK > ${g(O.wing.min)} && length(q - mix(w0, w1, wt)) < mix(${g(O.wing.r[0])}, ${g(O.wing.r[1])}, wt) * wingK) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }
        if (wingK > ${g(O.wing.min)} && segDist(q, vec2(${g(O.accent.a[0])} * w, lid ${pm(O.accent.a[1])}), vec2(${g(O.accent.b[0])} * w, lid ${pm(O.accent.b[1])})) < ${g(O.accent.w)} * wingK) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }
        // the lower lid rim (it lifts with the squint)
        if (${O.rim.pts.slice(1).map((b, i) => `segDist(q, vec2(${g(O.rim.pts[i]![0])} * w, bot * ${g(O.rim.pts[i]![1])}), vec2(${g(b[0])} * w, bot * ${g(b[1])}))`).reduce((a, b) => `min(${a}, ${b})`)} < ${g(O.rim.w)}) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }

        // inside the white of the eye
        if (xn > ${g(O.white[0])} && xn < ${g(O.white[1])} && y > topY && y < botY) {
          vec3 col = paper;
          // the cornea parallax and the forward-looking profile iris
          vec2 parallax = vec2(-vViewN.x * uSide * ${g(I.parallax[0])}, vViewN.y * ${g(I.parallax[1])}) * (1.0 - nearEye);
          vec2 ic = vec2(mix(uLook.x * uSide * ${g(Lk.x)} ${pm(Lk.off)}, ${g(Lk.side[0])} + uLook.x * uSide * ${g(Lk.side[1])}, nearEye), uLook.y * ${g(Lk.y[0])} ${pm(Lk.y[1])}) + parallax;
          float k = max(${g(I.min)}, uPupil);
          // a big iris that fills most of the eye's height
          float rx = (k < ${g(I.shock.below)} ? ${g(I.shock.r[0])} * k * ${g(I.shock.grow)} : mix(${g(I.rx[0])}, ${g(I.rx[1])}, nearEye) * k);
          float ry = (k < ${g(I.shock.below)} ? ${g(I.shock.r[1])} * k * ${g(I.shock.grow)} : mix(${g(I.ry[0])}, ${g(I.ry[1])}, nearEye) * k);
          vec2 dp = (vec2(x, y) - ic) / vec2(rx, ry);
          float ir = length(dp);
          if (ir < 1.0) {
            col = red;
            // the deep upper shade of the iris under the lash
            if (y < lid ${pm(I.shade)}) col = ink;
            // the light crescent inside the iris
            if (uShine > ${g(I.crescent.min)} && dp.y > ${g(I.crescent.y)} && ir > ${g(I.crescent.r[0])} && ir < ${g(I.crescent.r[1])}) col = paper;
            // the ink ring round the iris
            if (ir > 1.0 - ${g(I.ring)} / max(rx, 1.0)) col = ink;
            // the vertical-oval pupil
            vec2 pp = (vec2(x, y) - (ic + vec2(0.0, ${g(I.pupil.dy)} * k))) / vec2(${g(I.pupil.r[0])} * k, ${g(I.pupil.r[1])} * k);
            if (length(pp) < 1.0) col = ink;
            // the shine (0 hollow eyes, 1 normal, over the last glint's level a starry glint)
            if (uShine > ${g(Gl.min)}) {
${glints}
            }
          }
          gl_FragColor = vec4(col, 1.0);
          return;
        }`;
}

/** The open dot eye of `eyeFrag`. */
function dotOpen(O: DotEyeGpu): string {
  return `
        // 3. the open dot eye: an ink oval opened by the lid, a glint
        float r = (kind == 3) ? ${g(O.r * O.wide)} : ${g(O.r)};
        float ry = r * ((kind == 1) ? ${g(O.half)} : 1.0) * clamp(uOpen, 0.0, 1.0) * (1.0 - ${g(O.squint)} * uSquint) * uPupil;
        vec2 c = vec2(uLook.x * uSide * ${g(O.look[0])}, uLook.y * ${g(O.look[1])});
        vec2 d = (vec2(x, y) - c) / vec2(r * uPupil, max(0.5, ry));
        if (length(d) < 1.0) {
          vec3 col = ink;
          if (uShine > ${g(O.glint.above)} && length(vec2(x, y) - c - vec2(${g(O.glint.x)} * r * uSide, ${g(O.glint.y)} * r)) < ${g(O.glint.r)} * r) col = paper;
          gl_FragColor = vec4(col, 1.0);
          return;
        }`;
}

/** The material of a GPU eye (side s): the patch's shader with the eye's uniforms. */
export function eyeMat(E: EyeGpu, side: -1 | 1, morph: readonly [number, number]): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSide: { value: side },
      uKind: { value: 0 },
      uOpen: { value: 1 },
      uSquint: { value: 0 },
      uPupil: { value: 1 },
      uShine: { value: 1 },
      uLook: { value: new THREE.Vector2(0, 0) },
      uBrowLift: { value: 0 },
      uBrowTilt: { value: 0 },
      uTears: { value: 0 },
      uSpin: { value: 0 },
    },
    vertexShader: featureVert(morph, true),
    fragmentShader: eyeFrag(E),
  });
}

/** The fragment shader of the GPU mouth (uniforms of `mouthMat`). */
export function mouthFrag(M: MouthGpu): string {
  const Ln = M.line, O = M.open, S = M.side, To = O.tongue, Te = O.teeth, Ch = O.chin, Lp = Ln.lip;
  return `
      uniform float uOpen, uWide, uRound, uSmile, uTeeth, uTongue;
      varying vec2 vUv;
      varying float vHeadFwdX;

      void main() {
        // the mouth's units: x in [-${g(M.size[0])}, ${g(M.size[0])}], y in [-${g(M.size[1])}, ${g(M.size[1])}] (+y down, 0 the mouth line)
        float x = (vUv.x * 2.0 - 1.0) * ${g(M.size[0])};
        float y = (vUv.y * 2.0 - 1.0) * ${g(M.size[1])};

        // the profile trick: as the head turns to the side the mouth moves onto the near cheek and its near half
        // widens, so a closed line and an open wedge read in profile
        float side = smoothstep(${g(M.morph[0])}, ${g(M.morph[1])}, abs(vHeadFwdX));
        float nearSign = vHeadFwdX >= 0.0 ? -1.0 : 1.0; // the side that faces the camera
        float xShift = x - nearSign * (uOpen > ${g(S.open)} ? ${g(S.shift[0])} : ${g(S.shift[1])}) * side;
        float xEff = (xShift * nearSign > 0.0) ? xShift / mix(1.0, ${g(S.near)}, side) : xShift / mix(1.0, ${g(S.far)}, side);

        vec3 ink   = ${v3(M.ink)};
        vec3 paper = ${v3(M.paper)};
        vec3 red   = ${v3(M.accent)};
        vec3 shd   = ${v3(M.shade)};

        if (uOpen < ${g(S.open)}) {
          // the closed lip line
          float hw = ${g(Ln.hw)} + uWide * ${g(Ln.wide)} + abs(uSmile) * ${g(Ln.smile)};
          float xn = xEff / max(1.0, hw);
          float ly = -uSmile * ${g(Ln.bend)} * (xn * xn - ${g(Ln.mid)});
          if (abs(xEff) <= hw && abs(y - ly) < ${g(Ln.w)}) {
            gl_FragColor = vec4(ink, 1.0);
            return;
          }${Lp ? `
          // the lower lip's tick on a strong smile
          if (uSmile > ${g(Lp.smile)} && abs(xEff) < ${g(Lp.x)} && abs(y - (ly + ${g(Lp.y)})) < ${g(Lp.w)}) {
            gl_FragColor = vec4(shd, 1.0);
            return;
          }` : ''}
          discard;
        }

        // the open mouth: it opens fast at first (a sung syllable reads at a glance); a short upper lip over a round
        // bowl (a superellipse: full sides, a round floor); a round vowel arcs the upper lip up into an oval
        float oe = pow(clamp(uOpen, 0.0, 1.0), ${g(O.pow)});
        float hw = max(${g(O.min)}, ${g(O.hw)} + uWide * ${g(O.wide)} - uRound * ${g(O.round)} + oe * ${g(O.grow)});
        float depth = ${g(O.depth[0])} + oe * (${g(O.depth[1])} + uRound * ${g(O.depth[2])});
        float topY = ${g(O.top[0])} - oe * ${g(O.top[1])};
        float xn = xEff / hw;
        if (abs(xn) > ${g(O.cut)}) discard;
        float ax = min(1.0, abs(xn));
        float arc = sqrt(max(0.0, 1.0 - ax * ax));
        float upperY = topY - uSmile * ${g(O.smile)} * ax * ax - uRound * depth * ${g(O.arc)} * arc;
        float p = mix(${g(O.p[0])}, ${g(O.p[1])}, uRound);
        float lowerY = topY - uSmile * ${g(O.smile)} * ax * ax + depth * pow(max(0.0, 1.0 - pow(ax, p)), 1.0 / p);
        float floorY = topY + depth;

        // the upper lip: an ink line a little past the corners
        if (abs(xn) <= ${g(O.lip.x)} && abs(y - upperY) < ${g(O.lip.w)}) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }
        // inside the mouth
        if (abs(xn) < 1.0 && y >= upperY && y <= lowerY) {
          vec3 col = ink;${To ? `
          // the tongue: a wide mound on the floor of the mouth
          if (uTongue > ${g(To.min)} && depth > ${g(To.depth)}) {
            vec2 tp = vec2(xEff / (hw * ${g(To.w)}), (y - (floorY + ${g(To.y)})) / (depth * (${g(To.h[0])} + ${g(To.h[1])} * uTongue)));
            if (length(tp) < 1.0) col = red;
          }` : ''}${Te ? `
          // the upper teeth: a thin band under the lip, clear of the corners
          if (uTeeth > ${g(Te.min)} && uRound < ${g(Te.round)} && depth > ${g(Te.depth)}) {
            float th = min(depth * ${g(Te.k)}, ${g(Te.th[0])} + ${g(Te.th[1])} * uTeeth);
            if (abs(xn) < ${g(Te.x)} && y < upperY + ${g(Te.y)} + th) col = paper;
          }` : ''}
          // a thin ink rim round the bowl (over the tongue)
          if (lowerY - y < ${g(O.rim)}) col = ink;
          gl_FragColor = vec4(col, 1.0);
          return;
        }${Ch ? `
        // a short shade line under the lower lip of a wide-open mouth
        if (oe > ${g(Ch.open)} && abs(xEff) < ${g(Ch.x)} && abs(y - (floorY + ${g(Ch.y)})) < ${g(Ch.w)}) {
          gl_FragColor = vec4(shd, 1.0);
          return;
        }` : ''}
        discard;
      }
    `;
}

/** The material of the GPU mouth. */
export function mouthMat(M: MouthGpu): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpen: { value: 0 },
      uWide: { value: 0 },
      uRound: { value: 0 },
      uSmile: { value: 0 },
      uTeeth: { value: 0 },
      uTongue: { value: 0 },
    },
    vertexShader: featureVert(M.morph, false),
    fragmentShader: mouthFrag(M),
  });
}

/** The vertex shader of a card's art (`CardGpu.vert`). */
function cardVert(kind: CardGpu['vert'], morph: readonly [number, number]): string {
  if (kind === 'morph') return `
      attribute vec3 aSideDelta;
      varying vec3 vN;
      varying vec2 vUv;
      void main() {
        vN = normalize(normalMatrix * normal);
        vUv = uv;
        float fwdX = abs(normalize(normalMatrix * vec3(0.0, 0.0, 1.0)).x);
        float side = smoothstep(${g(morph[0])}, ${g(morph[1])}, fwdX);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aSideDelta * side, 1.0);
      }
    `;
  if (kind === 'uv') return `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
  return `
      varying vec3 vN;
      void main() {
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
}

/** The mesh of a GPU card on surface S. */
function cardGeo(C: CardGpu, S: HeadSurface): THREE.BufferGeometry {
  const m = C.mesh;
  if (m.kind === 'patch') return surfacePatch(S, m.phi[0], m.phi[1], m.y[0], m.y[1], m.lift, m.cols, m.rows, false);
  if (m.kind === 'tilted') return tiltedPatch(S, m.at, m.turn, m.half, m.k, m.lift, m.cols, m.rows);
  // a solid is built round its own centre and placed by its mesh (`addFace`), so it grows in place
  if (m.kind === 'solid') return extrudeGeo({ ...m.shape, at: [0, 0, 0] });
  const geo = new THREE.PlaneGeometry(m.size[0], m.size[1], m.seg[0], m.seg[1]);
  const p = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // curved round the face, so the card's sides stay outside it
    p.setXYZ(i, x, y, m.curve * x * x);
  }
  geo.rotateZ(m.turn[0]);
  geo.rotateX(m.turn[1]);
  const at = S.point(m.at[0], m.at[1], m.at[2]);
  geo.translate(at.x + m.off[0], at.y + m.off[1], at.z + m.off[2]);
  geo.computeVertexNormals();
  return geo;
}

/** The GPU features of a face in a head group (`addFace`), for `poseFace`. */
export interface FaceGL {
  def: FaceDef;
  eyes: [THREE.Mesh, THREE.Mesh];
  eyeMats: [THREE.ShaderMaterial, THREE.ShaderMaterial];
  mouth: THREE.Mesh;
  mouthMat: THREE.ShaderMaterial;
  cards: { cd: FaceCard; mesh: THREE.Mesh }[];
  /** The skin of the head (its uniform `uBlush`), if the head draws the blush. */
  skin?: THREE.ShaderMaterial;
}

/**
 * Add the GPU features of `def` to a head group (head space) on surface S, in the order of the header: the marks, the
 * eyes (the right one first), the eye cards, the mouth, the mouth cards, the channel cards. The eyes and the mouth
 * draw after the head (render order 2). The geometries are made once per definition. `skin`: the head's skin material
 * that draws the blush (`addHead` of `figure/head` with `def.gpu.skin`).
 */
export function addFace(def: FaceDef, root: THREE.Group, S: HeadSurface, morph: readonly [number, number], skin?: THREE.ShaderMaterial): FaceGL {
  const G = def.gpu, cards: FaceGL['cards'] = [];
  const card = (cd: FaceCard) => {
    const C = cd.gpu;
    if (!C) return;
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...(C.transparent ? { transparent: true } : {}), vertexShader: cardVert(C.vert, morph), fragmentShader: C.frag });
    const mesh = new THREE.Mesh(headGeo(cd, 'card', () => cardGeo(C, S)), mat);
    mesh.name = cd.name;
    if (C.mesh.kind === 'solid') {
      const sm = C.mesh;
      mesh.position.set(sm.shape.at[0], sm.shape.at[1], sm.shape.at[2]);
      if (sm.outline) {
        const [r, g, b] = sm.outline.color;
        const hull = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `void main() { gl_FragColor = vec4(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)}, 1.0); }`,
        }));
        hull.name = `${cd.name}Outline`;
        hull.scale.setScalar(sm.outline.scale);
        hull.renderOrder = (C.order ?? 0) - 0.001;
        mesh.add(hull);
      }
    }
    if (C.order) mesh.renderOrder = C.order;
    mesh.visible = cd.show === 'always';
    root.add(mesh);
    cards.push({ cd, mesh });
  };
  const of = (pick: (s: CardShow) => boolean) => def.cards.filter((cd) => pick(cd.show)).forEach(card);
  of((s) => s === 'always');
  const P = G.eyes.patch, eyeMats: FaceGL['eyeMats'] = [eyeMat(G.eyes, -1, morph), eyeMat(G.eyes, 1, morph)];
  const eye = (s: -1 | 1) => {
    const m = new THREE.Mesh(headGeo(G.eyes, s < 0 ? 'eyeR' : 'eyeL', () => (s < 0
      ? surfacePatch(S, -P.phi[1], -P.phi[0], P.y[0], P.y[1], P.lift, P.cols, P.rows, true)
      : surfacePatch(S, P.phi[0], P.phi[1], P.y[0], P.y[1], P.lift, P.cols, P.rows, false))), eyeMats[s < 0 ? 0 : 1]);
    m.name = s < 0 ? 'eyeR' : 'eyeL';
    m.renderOrder = 2;
    return m;
  };
  const eyes: FaceGL['eyes'] = [eye(-1), eye(1)];
  root.add(...eyes);
  of((s) => typeof s === 'object' && 'eyes' in s);
  const MP = G.mouth.patch, mm = mouthMat(G.mouth);
  const mouth = new THREE.Mesh(headGeo(G.mouth, 'mouth', () => surfacePatch(S, MP.phi[0], MP.phi[1], MP.y[0], MP.y[1], MP.lift, MP.cols, MP.rows, false)), mm);
  mouth.name = 'mouth';
  mouth.renderOrder = 2;
  root.add(mouth);
  of((s) => typeof s === 'object' && 'mouth' in s);
  of((s) => typeof s === 'object' && 'channel' in s);
  return { def, eyes, eyeMats, mouth, mouthMat: mm, cards, ...(skin ? { skin } : {}) };
}

/** Set the GPU features for a face state: the blush, the eyes (their state, opening, squint, iris, gaze, brows,
 *  tears, spin), the mouth shape, the cards that show. No geometry is made. */
export function poseFace(h: FaceGL, fs: FaceState): void {
  const fe = fs.fe, def = h.def;
  if (h.skin) h.skin.uniforms.uBlush!.value = fe.blush;
  const eyeCard = cardOver(def, fs, 'eyes'), mouthCard = cardOver(def, fs, 'mouth');
  h.eyes[0].visible = !eyeCard;
  h.eyes[1].visible = !eyeCard;
  const eyeKind = Object.hasOwn(EYE_KIND, fs.eyes) ? EYE_KIND[fs.eyes as FaceEyes] : 0;
  const [lx, ly] = fs.look;
  const setEye = (m: THREE.ShaderMaterial, open: number) => {
    m.uniforms.uKind!.value = eyeKind;
    m.uniforms.uOpen!.value = clamp01(open);
    m.uniforms.uSquint!.value = clamp01(fe.squint);
    m.uniforms.uPupil!.value = fe.pupil;
    m.uniforms.uShine!.value = fe.shine;
    (m.uniforms.uLook!.value as THREE.Vector2).set(lx, ly);
    m.uniforms.uBrowLift!.value = fe.browLift;
    m.uniforms.uBrowTilt!.value = fe.browTilt;
    m.uniforms.uTears!.value = fs.tears;
    m.uniforms.uSpin!.value = fs.spin;
  };
  setEye(h.eyeMats[0], fe.eyeOpenR);
  setEye(h.eyeMats[1], fe.eyeOpenL);
  h.mouth.visible = !mouthCard;
  if (!mouthCard) {
    const ms = fs.ms, u = h.mouthMat.uniforms;
    u.uOpen!.value = ms ? clamp01(ms.open) : 0;
    u.uWide!.value = ms ? clampMinMax(ms.wide, -1, 1) : 0;
    u.uRound!.value = ms ? clamp01(ms.round) : 0;
    u.uSmile!.value = ms ? clampMinMax(ms.smile, -1, 1) : clampMinMax(fe.smile, -1, 1);
    u.uTeeth!.value = ms ? clamp01(ms.teeth) : 0;
    u.uTongue!.value = ms ? clamp01(ms.tongue) : 0;
  }
  for (const { cd, mesh } of h.cards) {
    const s = cd.show;
    if (typeof s === 'object' && 'channel' in s) {
      const v = fe.sweat, C = cd.gpu!, m = C.mesh;
      mesh.visible = v > (C.above ?? 0);
      if (mesh.visible && m.kind === 'solid') {
        const k = m.grow[0] + m.grow[1] * clamp01(v);
        mesh.scale.set(k, k, k);
      }
    } else mesh.visible = shows(cd, fs);
  }
}

// ---------- the part ----------

/** Where a face lies: the surface of the head and the turn over which its profile morph comes in (none on a plain
 *  lathe: 1, 1). */
export interface FaceSurface {
  gpu: HeadSurface;
  morph: readonly [number, number];
}

/** The settings of the face fields for `pve rig` (the eye and mouth states of every face). */
export const FACE_PARAMS: Readonly<Record<string, RigParam>> = {
  eyes: { choices: ['open', 'half', 'closed', 'wide', 'x', 'happy', 'wince', 'dream', 'dizzy'], doc: 'eye shape' },
  mouth: { choices: ['flat', 'smile', 'frown', 'open', 'o', 'shout'], doc: 'mouth shape' },
  expr: { choices: ['neutral', 'happy', 'smug', 'angry', 'sad', 'shock', 'wince', 'tired', 'blank', 'sing'], doc: 'face expression preset' },
  viseme: { choices: ['closed', 'a', 'i', 'u', 'e', 'o', 'fv', 'n'], doc: 'sung viseme' },
  squint: { min: 0, max: 1, doc: 'lower lid raise' },
  shine: { min: 0, max: 1.4, doc: 'eye shine' },
  pupil: { min: 0.3, max: 1.4, doc: 'iris size' },
  browTilt: { min: -1, max: 1, doc: 'brow tilt' },
  browLift: { min: -1, max: 1, doc: 'brow lift' },
  vocal: { min: 0, max: 1, doc: 'mouth opening' },
  mouthForm: { min: -1, max: 1, doc: 'frown .. smile' },
  'look.x': { min: -1, max: 1, doc: 'gaze: x' },
  'look.y': { min: -1, max: 1, doc: 'gaze: y' },
};

/** The part state: the head transform and the face of the pose. */
export interface FacePartState { H: Xf; fs: FaceState }

/** The handles of a figure instance's GPU face: its own group, or the meshes it added to the head's group (`on`). */
interface FacePartGL { group: THREE.Group; face: FaceGL; on: THREE.Object3D[] | null; hidden: boolean }

/**
 * The face `def` on the head of a character (`figure/part`), on the surface `surf`, for the poses of `when` (default
 * all). Debug tag `face` (layer 3). Its meshes go into the head's group when
 * the head gives one (`HEAD_MESHES`: the head's skin draws the blush), else into a group of its own on the head
 * transform.
 */
export function facePart<P extends FigurePose & FaceParams<string, string>>(def: FaceDef, surf: FaceSurface, o: { when?: (p: P) => boolean } = {}): Part<P, FacePartState | null> {
  const tag: PartTag = { part: 'face', side: 0, layer: 3 };
  return {
    name: 'face',
    params: FACE_PARAMS,
    solve: (f: FigureSolve<P>) => (o.when && !o.when(f.p) ? null : { H: f.R.b.head, fs: solveFace(f.p, def.mouths) }),
    gpu: {
      build: ({ style, group, ch }): FacePartGL => {
        const head = ch.get(HEAD_MESHES);
        if (head) {
          const g = head.group, n0 = g.children.length;
          const face = addFace(def, g, surf.gpu, surf.morph, head.skin);
          head.add();
          // at rest as the head measures its box
          poseFace(face, solveFace({}, def.mouths));
          return { group: g, face, on: g.children.slice(n0), hidden: false };
        }
        const g = new THREE.Group();
        g.matrixAutoUpdate = false;
        g.visible = false;
        group.add(g);
        const face = addFace(def, g, surf.gpu, surf.morph);
        g.traverse((m) => {
          const x = m as THREE.Mesh;
          if (!x.isMesh) return;
          x.material = sheetMat(x.material as THREE.Material, style);
          x.frustumCulled = false;
        });
        return { group: g, face, on: null, hidden: false };
      },
      update: (hh, s, f) => {
        const h = hh as FacePartGL, NONE: RGB = [-1, -1, -1], c = f.tint(tag, NONE);
        if (!h.on) {
          h.group.visible = !!s;
          if (!s) return;
          placeOn(h.group, s.H);
          poseFace(h.face, s.fs);
          tintPiece(h.group, c === NONE ? null : c);
          return;
        }
        // on the head's group: the head places it; a face left out hides its meshes
        if (!s) {
          for (const m of h.on) m.visible = false;
          h.hidden = true;
          return;
        }
        if (h.hidden) {
          for (const m of h.on) m.visible = true;
          for (const { cd, mesh } of h.face.cards) mesh.visible = cd.show === 'always';
          h.hidden = false;
        }
        poseFace(h.face, s.fs);
        for (const m of h.on) tintPiece(m, c === NONE ? null : c);
      },
    },
  };
}
