// The cast of igaku: the character that plays the lead and everything igaku takes from her. This is the one module
// that names her: the other modules reach the lead through it. She is Teto of `@pve/characters` in the inks of the
// print (`_print2d.ts`), with igaku's props in her hands (`heldProps` of `_tetoprops.ts`), drawn on the print sheet
// (`DRAWER`: the print is her host, `sheetOf`).
import { P, PIECE_SHEET, sheetOf, tone } from './_print2d';
import { heldProps, type HeldProp, type PropPlaces } from './_tetoprops';
import { tetoCharacter, tetoStyle, type TetoPose } from '@pve/characters/teto/character';
import { TetoDrawer, type TetoDrawn } from '@pve/characters/teto/draw';
import { TETO_HAND } from '@pve/characters/teto/hand';

export type { Eyes, LagKey, Mouth, TetoSlots } from '@pve/characters/teto/character';
export { drawDrillAt, drawDrillSpiral, drillInks, tetoBody, tetoClothOf, tetoProbe } from '@pve/characters/teto/character';
export { ACTS, act, type Act } from '@pve/characters/teto/acts';
export { VICTORY_LEGS, mixPoses, namedPose, type PoseName } from '@pve/characters/teto/poses';
export { QUICK_DUTY, QUICK_STEP, SPIDER } from '@pve/characters/teto/motion';
export { GENERA, WILD, express, variantAt, type Genes, type Hair, type Legs } from '@pve/characters/teto/genes';
export { makeHead, poseHead } from '@pve/characters/teto/head';
export { TETO_TOP } from '@pve/characters/teto/top';
export { TETO_SLEEVE } from '@pve/characters/teto/sleeve';
export { TETO_BOOT } from '@pve/characters/teto/boot';
export { TETO_HAND };

/** A pose of the lead: the character's pose and a 3D prop in her right or left hand (`phonePart`, `micPart`). */
export interface CastPose extends TetoPose {
  propR?: HeldProp;
  propL?: HeldProp;
}

/** The draw record of the lead: her drills as her last solve left them (`TetoDrawn`), and where the GPU last built
 *  her props (`PropPlaces`). A held GPU figure solves and builds nothing, so the record keeps the values before. */
export interface CastDrawn extends TetoDrawn {
  readonly props: PropPlaces;
}

const drawn: CastDrawn = { drills: [], props: {} };

/** The lead: Teto in the print's inks, the props in her hands. */
export const CAST = tetoCharacter<CastPose>(tetoStyle({ ink: P.ink, paper: P.paper, accent: P.red, tone, sheet: PIECE_SHEET }), heldProps(TETO_HAND, drawn.props));

/** The drawer of the lead on the print sheet: `DRAWER.draw` (the GPU figure layers of the sheet), `DRAWER.draw2d`
 *  (the Canvas2D figure, boards only), `DRAWER.gl` (held, prebuilt, reserved and printed figures) and the draw record
 *  `DRAWER.drawn` that a scene reads right after a draw. */
export const DRAWER = new TetoDrawer(CAST, sheetOf, drawn);
