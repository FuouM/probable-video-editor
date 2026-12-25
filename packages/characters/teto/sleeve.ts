// Teto's sleeves (`teto_misprint_spritesheet.jpg`) as the data of `@pve/engine/figure/sleeve` (`TETO_SLEEVE`): white on
// her right, black on her left, red dashed seams, a flared cuff with its stitch and a V mark, the shield badge on the
// black upper arm.
// One swept tube from the armhole (welded to the bodice, `BODICE_RINGS`) through a rounded elbow to the flared cuff,
// its dark inside and the wrist; the cuff lip, the cuff stitch, the outer seam, the V mark and the shield crest on the
// black sleeve in its shader. Coordinates: chest space, +y down, +z front, -x her right.
import type { SleeveDef } from '@pve/engine/figure/sleeve';
import { BODICE_RINGS } from './top';

/** Her sleeves (`@pve/engine/figure/sleeve`): [her right (white), her left (black)]. */
export const TETO_SLEEVE: SleeveDef = {
  gpu: {
    rings: 30, cols: 24, back: 4, fillet: 0.14,
    radius: { top: 17.6, elbow: 13.8, at: 0.50, cuff: 0.88, flare: [0.7, 3.5] },
    weld: { rings: BODICE_RINGS, y: [-762, -690], inset: 1.2, min: 8, r: [22, 19], drop: 7, morph: 0.16, up: [0.55, -0.83, 0.0] },
    inner: { lip: [1.2, 16.0], deep: [20, 11.2], col: [0x525258, 0x24262c] },
    wrist: {
      from: [18, 9.6], past: [0, 7.2], light: [-0.35, 0.55, 0.76], lit: [0.91, 0.87, 0.82], shade: [0.76, 0.72, 0.67], step: 0.25, rimAt: 0.80,
      ink: [0.004, 0.0045, 0.005],
    },
    rest: [[60, -727, 0], [70, -600, 0], [72, -480, 0]],
    shader: {
      light: [-0.35, 0.55, 0.76], ink: [0.003, 0.0035, 0.004], paper: [0.895, 0.875, 0.835], accent: [0.80, 0.024, 0.052],
      lip: 0.986,
      ring: { v: [0.910, 0.922], n: 18, on: 0.52 },
      seam: { w: 0.013, v: [0.08, 0.91], n: 34, on: 0.50 },
      chevron: { v: 0.858, k: 6.5, h: 0.030, w: 0.21, at: 0.013, rise: [0.026, 0.14], line: 0.0055, col: ['ink', 'paper'] },
      crest: [null, { v: 0.22, h: 0.046, w: 0.115, taper: [0.15, 1.15], border: [0.78, 0.22], inner: [0.05, 0.26, 0.42], col: 'paper', fill: [0.76, 0.74, 0.70] }],
      looks: [
        // the white sleeve: its ink edge left out near the welded armhole, so the jacket and the sleeve merge
        { kind: 'light', lit: [0.895, 0.875, 0.835], shade: [0.680, 0.665, 0.638], step: 0.28, rimAt: { lo: [0.08, 0.96], hi: [0.90, 0.86], mid: 0.74 } },
        { kind: 'dark', base: [0.003, 0.0035, 0.004], mid: [0.011, 0.012, 0.015], hi: [0.032, 0.034, 0.042], rim: [0.068, 0.072, 0.084], steps: [0.74, 0.38], rimAt: 0.85 },
      ],
    },
  },
};
