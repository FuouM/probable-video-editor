// Teto's named values that come from igaku's print (`_print2d.ts`) must equal it: the inks that her style takes, the
// green of her sticker, the font families of her cards and the sheet calibration of her gene colours.
import { expect, test } from 'bun:test';

// `_print2d.ts` patches the Canvas2D prototype at import: Bun has no canvas, a bare class stands in for it. Static
// imports would load the modules before this line, so they load after it.
Object.assign(globalThis, { CanvasRenderingContext2D: class {} });
const { FONT, P, PIECE_SHEET } = await import('../projects/igaku/video/scenes/_print2d');
const { BAND_FONT, STICKER_GREEN } = await import('@pve/characters/teto/face');
const { STAMP_FAMILY } = await import('@pve/characters/teto/genes');
const { GENE_SHEET } = await import('@pve/characters/teto/genesgl');

test('the sticker green is the print green', () => {
  expect(STICKER_GREEN).toBe(P.green);
});

test('the card fonts are the print fonts', () => {
  expect(BAND_FONT).toBe(FONT.mono);
  expect(STAMP_FAMILY).toBe(FONT.mincho);
});

test('the gene colours are calibrated to the print sheet', () => {
  expect(GENE_SHEET).toEqual(PIECE_SHEET);
});
