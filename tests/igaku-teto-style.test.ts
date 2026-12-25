// Teto's named values that come from igaku's print (`_print2d.ts`) must equal it: the
// font of her stamp and the sheet calibration of her gene colours.
import { expect, test } from 'bun:test';

// `_print2d.ts` patches the Canvas2D prototype at import: Bun has no canvas, a bare class stands in for it. Static
// imports would load the modules before this line, so they load after it.
Object.assign(globalThis, { CanvasRenderingContext2D: class {} });
const { FONT, PIECE_SHEET } = await import('../projects/igaku/video/scenes/_print2d');
const { STAMP_FAMILY } = await import('@pve/characters/teto/genes');
const { GENE_SHEET } = await import('@pve/characters/teto/genesgl');

test('the stamp font is the print font', () => {
  expect(STAMP_FAMILY).toBe(FONT.mincho);
});

test('the gene colours are calibrated to the print sheet', () => {
  expect(GENE_SHEET).toEqual(PIECE_SHEET);
});
