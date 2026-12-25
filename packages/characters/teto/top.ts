// Teto's top (`teto_misprint_spritesheet.jpg`) as the data of `@pve/engine/figure/top` (`TETO_TOP`):
//   GPU      the stand collar (`collar`), the bodice (`BODICE_RINGS`), the raised red belt with its ink borders, the
//            buckle and the keeper (boxes), and the peplum below the belt (the hem: a `mesh` garment of the cloth
//            solve, `TETO_GARMENTS`), in one cel shader: white her right, black her left, the centre seam, the collar's
//            ink edges, the peplum's ink hem and red hem stitch, the red dashed princess seams, the barcode tag and the
//            red dot on the white flap, the collar button, the bracketed bar badge.
//   volumes  the jacket (the bodice and the belt, on the chest), the peplum as the cloth solve hangs it and the zone of
//            the hip loop (on the pelvis): what her hands keep clear of.
// Coordinates: chest and pelvis space (+y down, +z front, -x her right / the white side, +x her left / the black side).
import type { Ring } from '@pve/engine/puppet';
import type { TopDef } from '@pve/engine/figure/top';

/** The bodice of the GPU jacket (chest space): the sleeves weld to it (`TETO_SLEEVE`). */
export const BODICE_RINGS: readonly Ring[] = [
  { y: -764, a: 24, b: 22, z: -2 },
  { y: -756, a: 39, b: 29, z: -2 },
  { y: -745, a: 55, b: 36, z: -1 },
  { y: -732, a: 64, b: 42, z: 0 },
  { y: -712, a: 64, b: 45, z: 3 },
  { y: -684, a: 60, b: 43, z: 3 },
  { y: -644, a: 51, b: 35, z: 1 },
  { y: -606, a: 45, b: 31, z: 0 },
  { y: -592, a: 49, b: 33, z: 0 },
];

/** The peplum at rest (pelvis space, pinned at the belt). */
export const PEPLUM_RINGS: readonly Ring[] = [
  { y: -594, a: 48, b: 33, z: 0 },
  { y: -564, a: 58, b: 40, z: -1 },
  { y: -532, a: 72, b: 49, z: -2 },
  { y: -502, a: 83, b: 56, z: -2 },
];

/** Her jacket and its collar (`@pve/engine/figure/top`). */
export const TETO_TOP: TopDef = {
  gpu: {
    collar: { rings: [{ y: -804, a: 23.5, b: 21.5, z: -2 }, { y: -784, a: 24.5, b: 22.0, z: -2 }, { y: -762, a: 26.5, b: 23.5, z: -2 }], cols: 28, rows: 6 },
    bodice: { rings: BODICE_RINGS, cols: 32, rows: 14 },
    bands: [
      // the raised red belt (y -606..-582) and its ink top and bottom borders
      { rings: [{ y: -606, a: 49.0, b: 34.0, z: 0 }, { y: -594, a: 51.5, b: 35.8, z: 0 }, { y: -582, a: 54.0, b: 37.4, z: 0 }], cols: 32, rows: 4, mat: 'accent' },
      { rings: [{ y: -607.6, a: 49.4, b: 34.3, z: 0 }, { y: -605.4, a: 49.8, b: 34.6, z: 0 }], cols: 32, rows: 2, mat: 'ink' },
      { rings: [{ y: -582.6, a: 54.2, b: 37.6, z: 0 }, { y: -580.4, a: 54.6, b: 37.9, z: 0 }], cols: 32, rows: 2, mat: 'ink' },
    ],
    blocks: [
      {
        // the hollow metal buckle at the front: an ink backing frame (it stands off the white half), the bars, the prong
        at: [0, -594, 38.2],
        boxes: [
          { at: [0, -15.5, -0.8], size: [28, 6.2, 4.0], mat: 'ink' }, { at: [0, 15.5, -0.8], size: [28, 6.2, 4.0], mat: 'ink' },
          { at: [-11.2, 0, -0.8], size: [6.2, 37.2, 4.0], mat: 'ink' }, { at: [11.2, 0, -0.8], size: [6.2, 37.2, 4.0], mat: 'ink' },
          { at: [0, -15.5, 0.2], size: [25, 4.2, 4.2], mat: 'metal' }, { at: [0, 15.5, 0.2], size: [25, 4.2, 4.2], mat: 'metal' },
          { at: [-11.2, 0, 0.2], size: [4.2, 35.0, 4.2], mat: 'metal' }, { at: [11.2, 0, 0.2], size: [4.2, 35.0, 4.2], mat: 'metal' },
          { at: [0, 0, 0.6], size: [3.2, 27.0, 3.8], mat: 'metal' },
        ],
      },
      // the red strap keeper beside the buckle, with its ink outline
      { at: [19.5, -594, 36.2], rotY: 0.34, boxes: [{ at: [0, 0, -0.5], size: [9.2, 32.5, 5.6], mat: 'ink' }, { at: [0, 0, 0.2], size: [7.2, 30.2, 5.8], mat: 'accent' }] },
    ],
    // the peplum: a stiff anime cage that stands clear of the skirt under it. Where a raised thigh lifts the skirt and
    // the coat tail into a lap under it (the sumo squat of verse_1 埋まった), it swings out along its own normal over
    // the lap (`innerSteep`): a push along the lap's normal folded its lower rows, and the fold changed on each frame
    hem: {
      rings: PEPLUM_RINGS, grid: [24, 6], coarse: [16, 4],
      opts: { margin: 13, layerGap: 10, shearComp: 1.5e-4, bendMerComp: 3e-4, bendRingComp: 1e-4, flarePull: 0.035, innerSteep: 0.9 },
    },
    shader: {
      light: [-0.35, 0.55, 0.76], ink: [0.003, 0.0035, 0.004], accent: [0.80, 0.024, 0.052],
      centre: 1.35,
      collarEdge: [0.09, 0.91],
      // the peplum's ink hem (in v, so it stays crisp when a crouch lifts it) and its red hem stitch
      hem: { edge: 0.955, stitch: { v: [0.875, 0.905], n: 26, on: 0.55 } },
      seams: { x: 20.5, at: -594, slope: 0.045, clamp: [-3.5, 9.0], w: 1.15, y: [-742, -514], dash: [0.145, 0.52] },
      marks: [
        {
          // the barcode vent tag and the red dot on the front of the white flap
          piece: 'hem', z: 8, side: -1, marks: [
            { kind: 'tag', by: 'v', at: [-42, 0.72], half: [10.5, 0.115], fill: 'ink', bars: { half: 7.5, n: 26, on: 0.36, col: [0.86, 0.84, 0.80] } },
            { kind: 'oval', by: 'v', at: [-25.5, 0.74], r: [3.8, 0.032], col: 'accent' },
          ],
        },
        {
          // the collar button on the white chest, the bracketed white bar badge with its red accent on the black chest
          piece: 'bodice', z: 10, marks: [
            { kind: 'square', side: -1, by: 'y', at: [-10, -736], half: 2.2, col: 'ink' },
            {
              kind: 'badge', side: 1, by: 'y', at: [39, -696], bar: [8.5, 2.8], col: [0.91, 0.89, 0.86],
              dot: { x: [-6.5, -2.0], h: 1.5, col: 'accent' }, ticks: { x: 11.2, w: 0.9, h: 4.8, span: [9.4, 12.0], y: 4.4, hw: 0.85 },
            },
          ],
        },
      ],
      looks: [
        // warm paper white with a cool grey cel shadow; ink at the grazing edge
        { kind: 'light', lit: [0.895, 0.875, 0.835], shade: [0.680, 0.665, 0.638], step: 0.28, rimAt: 0.885 },
        // print-ink black with a restrained cel sheen and a grazing rim
        { kind: 'dark', base: [0.003, 0.0035, 0.004], mid: [0.011, 0.012, 0.015], hi: [0.032, 0.034, 0.042], rim: [0.055, 0.058, 0.068], steps: [0.76, 0.40], rimAt: 0.87 },
      ],
    },
    accent: { light: [-0.3, 0.55, 0.78], lit: [0.82, 0.024, 0.052], shade: [0.42, 0.010, 0.024], step: 0.22 },
    metal: { light: [-0.3, 0.55, 0.78], lit: [0.92, 0.90, 0.87], shade: [0.60, 0.58, 0.55], step: 0.25 },
    ink: 0x0b0c0d,
  },
  colliders: [
    // the jacket of the GPU (rigid on the chest): the bodice down to its waist, then the belt over it
    { name: 'jacket', bone: 'chest', rings: [...BODICE_RINGS.filter((r) => r.y < -606), { y: -606, a: 49.4, b: 34.3 }, { y: -594, a: 51.5, b: 35.8 }, { y: -580.4, a: 54.6, b: 37.9 }], pad: 0.5 },
    // the peplum as the cloth solve hangs it: pinned at the belt, its lower half stands 9 to 13 units off its rest
    // lathe (`PEPLUM_RINGS`) to clear the skirt (`.scratch/igaku/lab/peplum_excess.ts`)
    { name: 'peplum', bone: 'pelvis', rings: [{ y: -594, a: 48, b: 33 }, { y: -564, a: 59, b: 41 }, { y: -539, a: 78.5, b: 56.5 }, { y: -520, a: 88, b: 63.5 }, { y: -502, a: 96, b: 69 }], pad: 1.5 },
    // the hip loop on her left hip (`LOOP_REST` of her cloth): the belt and the peplum grown by the leather and its
    // gap, between the angles of its front and back arms. A hand on that hip lies on the loop
    {
      name: 'loop', bone: 'pelvis', pad: 0, phi: [0.8, 2.4],
      rings: [{ y: -598, a: 60, b: 43 }, { y: -564, a: 67, b: 49 }, { y: -539, a: 86, b: 64 }, { y: -520, a: 96, b: 71 }, { y: -502, a: 104, b: 77 }, { y: -474, a: 112, b: 84 }],
    },
  ],
};
