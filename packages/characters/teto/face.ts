// Teto's head and face as data (`@pve/engine/figure/head`, `@pve/engine/figure/face`): the reference sheet
// (`teto_misprint_spritesheet.jpg`). Her head space: the head bone of her body, y down, +z the front, +x her left.
//   TETO_HEAD  her sculpted head (the rings, the brow, the eye orbits, the small upturned nose, the lips, the chin, the
//              cheek, the back skull tucked into the neck, the profile morph), her ears, her skin, her neck, her
//              anchors.
//   TETO_FACE  her tsurime crimson eyes (the white, the big iris with its shade, crescent, pupil and glints, the heavy
//              lash with the wing flick, the crease, the lower lid; the shapes of her eye states), her brows, her mouth
//              (the bent line, the open bowl with the teeth and the tongue, the side view), her blush, her nose, and
//              her cards: the red plaster on her left cheek, the PATIENT blindfold (`eyes: 'band'`), the green smiley
//              sticker (`mouth: 'taped'`), the sweat drop on her left temple. Their art is in `headmat.ts`.
import { Lathe, type V3 } from '@pve/engine/puppet';
import type { HeadDef } from '@pve/engine/figure/head';
import type { FaceDef } from '@pve/engine/figure/face';
import { BAND_FRAG, PLASTER_FRAG, STICKER_FRAG, SWEAT_FRAG } from './headmat';

const INK: [number, number, number] = [0.0035, 0.0035, 0.0035];
const LIGHT: V3 = [-0.32, 0.52, 0.79];

/** Her head (see the header). */
export const TETO_HEAD: HeadDef = {
  gpu: {
    rings: [
      { y: -974, rx: 14, rz: 16, z0: -8 },
      { y: -960, rx: 44, rz: 50, z0: -8 },
      { y: -936, rx: 57, rz: 62, z0: -7 },
      { y: -906, rx: 60, rz: 61, z0: -5 },
      { y: -876, rx: 59, rz: 58, z0: -3 },
      { y: -856, rx: 57.5, rz: 55.5, z0: -1.5 },
      { y: -840, rx: 53.0, rz: 51.0, z0: -0.5 },
      { y: -828, rx: 43.0, rz: 44.0, z0: 1.0 },
      { y: -818, rx: 29.0, rz: 34.0, z0: 3.5 },
      { y: -811, rx: 14.5, rz: 20.5, z0: 6.5 },
      // a soft V-tapered petite chin (no flat chin shelf, no square jaw)
      { y: -807, rx: 2.0, rz: 4.5, z0: 8.5 },
    ],
    // the soft 3/4 cheek fullness tapering into the chin; the lower back skull tucked into the neck (convex, no crease)
    cheek: { k: 2.6, f: [['phi', 'g', 0.68, 0.36], ['y', 'g', -836, 13.5]] },
    tuck: { k: 10, f: [['phi', 's', 1.15, 0.9], ['y', 's', -840, 33]] },
    front: 1.45,
    sculpt: [
      // the brow bridge, the eye orbits (the eyes sit behind the forehead and the nose bridge in profile)
      { k: -1.6, f: [['y', 'g', -858, 8.5], ['phi', 'g', 0, 0.45]] },
      { k: -3.8, f: [['phi', 'g', 0.5, 0.25], ['y', 'g', -856, 13.0]] },
      // the petite upturned ski-slope nose
      { nose: { y: [-855, -834.5], tip: -841.5, from: -854.5, to: -835.0, pow: [1.55, 1.25], k: 6.2, narrow: [[0.74, 0.11], [0.26, 0.2]] } },
      // the delicate lips and the soft tucked chin (it slopes gently back from the nose tip)
      { k: -0.5, f: [['y', 'g', -831.5, 2.6], ['phi', 'g', 0, 0.2]] },
      { k: 0.85, f: [['y', 'g', -827.5, 2.0], ['phi', 'g', 0, 0.18]] },
      { k: -0.75, f: [['y', 'g', -824.2, 1.7], ['phi', 'g', 0, 0.2]] },
      { k: 0.7, f: [['y', 'g', -820.8, 2.2], ['phi', 'g', 0, 0.19]] },
      { k: -0.45, f: [['y', 'g', -816.8, 2.4], ['phi', 'g', 0, 0.22]] },
      { k: 1.1, f: [['y', 'g', -811.0, 4.0], ['phi', 'g', 0, 0.34]] },
    ],
    // the profile morph: the forehead rounds forward into the brow, the brow, the nose accent, the chin stays petite
    // and tucked, the back skull a little slimmer
    side: [
      { k: 2.8, f: [['y', 'g', -906, 26], ['phi', 'g', 0, 0.72]] },
      { k: -1.0, f: [['y', 'g', -857, 9.0], ['phi', 'g', 0, 0.42]] },
      { k: 1.6, f: [['y', 'g', -841.5, 4.2], ['phi', 'g', 0, 0.16]] },
      { k: -1.2, f: [['y', 's', -824, 17], ['phi', 'g', 0, 0.55]] },
      { k: 4.5, f: [['phi', 's', 2.0, 0.9]] },
    ],
    morph: [0.42, 0.92],
    // dense rows through the nose, the lips and the chin: a smooth profile silhouette
    mesh: { cols: 72, rows: [[-974, -890, 8], [-890, -860, 10], [-860, -807, 26]] },
    shade: { centre: [0, -878, -16], front: [1.35, 0.5], sphere: [0.88, 0.35], geo: [0.12, 0.65] },
    noseHull: { phi: 0.14, y: [-856, -834], soft: 4, fade: [0.16, 0.40] },
    chin: { at: [0, -806.8, 8.5], side: -1.0 },
    // a round upper helix, a soft tapered lobe, seen in 3/4, side and back. It sits inside the side hair of the GPU
    // shell (radius about 64 there), so the hair covers it
    ears: {
      path: [[0, -14.5], [10, -15.5, 14.5, -7, 12.5, 2.5], [11, 11, 5.5, 16, 0.5, 14.5], [-2, 13, -2, -12, 0, -14.5]],
      extrude: { depth: 4.2, bevelEnabled: true, bevelThickness: 1.8, bevelSize: 1.6, bevelSegments: 2, curveSegments: 12 },
      turn: [['y', -0.35], ['z', -0.10]],
      at: [50, -854, -17],
      look: { light: LIGHT, lit: [0.890, 0.878, 0.855], shade: [0.750, 0.738, 0.720], step: 0.25 },
      hull: 0.85,
    },
    skin: {
      light: LIGHT, ink: INK, paper: [0.890, 0.878, 0.855], bangShade: [0.700, 0.688, 0.672], sideShade: [0.775, 0.764, 0.748], accent: [0.80, 0.024, 0.052],
      bangs: { mid: -882, edge: -890, at: 24, side: -884, span: 36 },
      cel: { ndl: 0.24, below: -872 },
    },
  },
  neck: {
    lathe: new Lathe([{ y: -822, a: 13.5, b: 12.5, z: -3 }, { y: -760, a: 14.5, b: 13.5, z: -2 }]),
    bottom: -760, fill: 'paper', shade: { to: -800, fill: 0.84 }, gpu: { top: -822, cols: 16, rows: 4, back: 0.55 },
  },
  anchors: {
    drillR: [-76, -944, -66], drillL: [76, -944, -66], ahoge: [0, -974, -6], earR: [-62, -858, -6], earL: [62, -858, -6],
    handEarR: [-66, -866, 4], handEarL: [66, -866, 4], neckTop: [0, -822, -3],
  },
  collision: { center: [0, -892, -8], radii: [66, 86, 68] },
};

const EYE_PAPER: [number, number, number] = [0.890, 0.880, 0.865];
const EYE_RED: [number, number, number] = [0.82, 0.024, 0.052];

/** Her face (see the header). */
export const TETO_FACE: FaceDef = {
  gpu: {
    // wider than the eye to phi 1.08, so the profile eye slides back behind the nose
    eyes: {
      patch: { phi: [0.18, 1.08], y: [-890, -834], lift: 1.05, cols: 16, rows: 14 },
      turn: [0.40, 0.92],
      // u across the patch: x in [-20, 28] (+ the temple); the patch runs from -890 (under the bangs, room for a lifted
      // brow) to -834; y 0 is the eye's middle (-856)
      across: { span: 48, from: 20, slide: 9.5, grow: 1.18 },
      down: { half: 28, mid: 6 },
      ink: INK, paper: EYE_PAPER, accent: EYE_RED,
      brow: {
        y: [-26.0, -26.4], lift: [5.8, 1.6],
        inner: { x: [10.5, 8.0], y: 0.8, tilt: 5.0 }, mid: { x: 2.0, y: -1.4, tilt: 0.4 }, outer: { x: [15.0, 10.0], y: 0.2, tilt: -3.8 },
        w: [0.95, 0.6], taper: [0.6, 1.0],
      },
      closed: { open: 0.12, pts: [[-13.0, -1.0, 2.2], [0.0, 3.2, -5.0], [14.5, -4.0, 4.0]], w: 1.8 },
      x: { lines: [[[-9.5, -8.5], [9.5, 8.5]], [[9.5, -8.5], [-9.5, 8.5]]], w: 1.8 },
      happy: { lines: [[[-13.5, 3.5], [0.0, -8.0], [14.5, 2.2]]], w: 1.9 },
      wince: { lines: [[[12.0, -9.5], [-8.5, 0.0], [12.0, 8.5]]], w: 1.9 },
      dream: { lines: [[[-12.5, -3.0], [0.0, 4.0], [13.5, -1.0]]], w: 1.7, tears: { n: 2, x: [2.0, 3.0], y: [6.0, 14.0], squash: [1.1, 0.72], r: 2.6, rim: 1.85 } },
      dizzy: { k: 0.16, r: 12.5, w: 0.16 },
      // the big round eye of the reference sheet (w 18.6, h 12.8)
      open: {
        kind: 'anime', h: 12.8, wide: 14.8, squint: 0.44, half: -2.2, close: 0.72, w: [18.6, 12.4],
        top: [[-0.98, -2.938, 4.0, -0.083], [0, 1.2, 5.2]],
        bot: [[0.968, 0.013, -0.518], [0, 0.4, -2.8]],
        lash: { front: [2.8, 3.9, -0.6, 0.5], side: [3.4, 1.6, -0.7, 0.7], x: [-1.05, 1.14, 0.92], below: 1.4 },
        wing: { a: [1.0, -1.2], b: [1.44, -5.4], r: [2.2, 0.5], min: 0.05 },
        accent: { a: [1.02, 2.6], b: [1.26, 1.2], w: 0.72 },
        rim: { pts: [[-0.46, 0.84], [0.22, 0.96], [0.84, 0.54]], w: 0.78 },
        white: [-0.96, 1.06],
        iris: {
          parallax: [2.0, 1.2],
          look: { x: 4.0, off: 0.2, side: [-3.2, 1.8], y: [2.2, 1.2] },
          min: 0.35,
          shock: { below: 0.6, r: [5.2, 6.2], grow: 1.8 },
          rx: [10.4, 5.8], ry: [12.2, 10.4],
          shade: 5.8,
          crescent: { min: 0.15, y: 0.3, r: [0.54, 0.74] },
          ring: 1.65,
          pupil: { dy: 0.5, r: [3.3, 4.7] },
          glints: { min: 0.08, cap: 1.25, at: [{ x: -3.4, y: -2.9, r: 2.8, above: 0.08, shine: true }, { x: 2.9, y: 4.3, r: 1.3, above: 0.45, shine: true }, { x: 3.8, y: -3.9, r: 1.25, above: 1.15, shine: false }] },
        },
      },
    },
    mouth: {
      patch: { phi: [-0.66, 0.66], y: [-840, -808], lift: 1.75, cols: 18, rows: 12 },
      size: [26, 16],
      morph: [0.42, 0.92],
      // at 90° the front of the mouth (phi 0..0.30) foreshortens into the silhouette edge: in profile the near cheek's
      // mouth moves out to phi ~0.58
      side: { open: 0.07, shift: [11.5, 8.5], near: 1.85, far: 1.45 },
      ink: INK, paper: EYE_PAPER, accent: EYE_RED, shade: [0.55, 0.54, 0.52],
      line: { hw: 6.5, wide: 2.2, smile: 2.6, bend: 2.8, mid: 0.35, w: 1.15, lip: { smile: 0.35, x: 2.5, y: 3.4, w: 0.6 } },
      open: {
        pow: 0.7, min: 3.2, hw: 6.6, wide: 3.4, round: 2.8, grow: 3.0, depth: [1.6, 11.5, 2.5], top: [-1.2, 2.2], cut: 1.15, smile: 1.6, arc: 0.28,
        p: [2.4, 2.0], lip: { x: 1.06, w: 1.15 },
        tongue: { min: 0.12, depth: 4.0, w: 0.7, y: 0.6, h: [0.3, 0.3] },
        teeth: { min: 0.3, round: 0.5, depth: 3.0, k: 0.18, th: [0.6, 1.2], x: 0.72, y: 1.0 },
        rim: 0.9,
        chin: { open: 0.4, x: 2.4, y: 2.6, w: 0.45 },
      },
    },
    skin: {
      nose: { fade: [0.18, 0.42], phi: 0.14, y: [-846, -836], at: -841.2, slope: 0.28, w: 0.78, h: 2.2 },
      blush: {
        min: 0.22, u: [0.28, 0.92], y: [-848, -832], at: [0.58, -840], w: 0.22, h: 5.4, wash: 0.14,
        hatch: { k: 52, slope: 0.42, period: 4.2, w: 0.68, h: 0.68, x: 0.78 },
      },
    },
  },
  cards: [
    {
      name: 'plaster', show: 'always',
      // a compact bandage well above and behind the mouth in a side view
      gpu: { mesh: { kind: 'tilted', at: [0.64, -838], turn: -0.56, half: [0.22, 3.8], k: 54, lift: 1.35, cols: 10, rows: 4 }, vert: 'morph', frag: PLASTER_FRAG, transparent: true },
    },
    {
      name: 'eyeBand', show: { eyes: 'band' },
      gpu: { mesh: { kind: 'patch', phi: [-1.32, 1.32], y: [-876, -844], lift: 3.4, cols: 24, rows: 4 }, vert: 'uv', frag: BAND_FRAG },
    },
    {
      // paper on the face, not a part of it: a flat sheet that keeps its whole shape past the chin
      name: 'tapedSticker', show: { mouth: 'taped' },
      gpu: { mesh: { kind: 'plane', size: [58, 34], seg: [14, 6], curve: -0.0055, turn: [-0.08, -0.22], at: [0, -824, 6.2], off: [1, 0, 0] }, vert: 'uv', frag: STICKER_FRAG, transparent: true, order: 3 },
    },
    {
      name: 'sweat', show: { channel: 'sweat' },
      gpu: {
        mesh: {
          kind: 'solid', grow: [0.65, 0.55], outline: { scale: 1.32, color: [0.0035, 0.0035, 0.0035] },
          shape: {
            path: [[0, -10], [3, -3, 6.5, 2, 5.5, 6], [4.5, 9.5, -4.5, 9.5, -5.5, 6], [-6.5, 2, -3, -3, 0, -10]],
            extrude: { depth: 2.0, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.6, bevelSegments: 1 },
            turn: [['y', -0.55]], at: [-44, -876, 56],
          },
        },
        vert: 'normal', frag: SWEAT_FRAG, above: 0.08,
      },
    },
  ],
};
