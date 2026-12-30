// Written lines as rows of lamps, one lamp for each font pixel: the LED gantries (`_gantry.ts`) and the signs of Platform 8 (`_platform8.ts`).
import type { WrittenUnit } from '@pve/engine/lyrics';
import type { PixelFont } from '@pve/engine/type';

/** A lamp: its place in font px from the left end of the row and up from the baseline, and the time that it lights. */
export interface LampDot { x: number; y: number; start: number }

/** The lamps of `units` in a row, in the order that they light, and the width of the row (font px). */
export function lampDots(font: PixelFont, units: readonly WrittenUnit[]): { dots: LampDot[]; width: number } {
  const dots: LampDot[] = [];
  let pen = 0;
  for (const u of units) {
    for (const ch of u.glyph) {
      const g = font.glyph(ch);
      for (let yy = 0; yy < g.h; yy++) for (let xx = 0; xx < g.w; xx++) if (g.bits[yy * g.w + xx]) dots.push({ x: pen + g.x0 + xx, y: -(g.y0 + yy), start: u.start });
      pen += g.adv;
    }
    pen += 1;
  }
  dots.sort((a, b) => a.start - b.start);
  return { dots, width: pen };
}
