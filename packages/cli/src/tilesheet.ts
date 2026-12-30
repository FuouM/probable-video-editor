// The canvas of a contact sheet on the page (`pve still --sheet`, `pve probe`, `pve track sheet`). It lives on the page between the calls
// that draw its tiles, so each tile has its own frame deadline.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright-core';
import type { PveWindow } from './browser';

/** The page while a sheet is open: the tiles draw on `__sheet`. */
export type SheetWindow = PveWindow & { __sheet?: HTMLCanvasElement };

/** Opens a dark sheet of w x h px on the page. */
export async function openSheet(page: Page, w: number, h: number): Promise<void> {
  await page.evaluate(({ w, h }) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#222'; c.fillRect(0, 0, w, h);
    (window as unknown as SheetWindow).__sheet = cv;
  }, { w, h });
}

/** Writes the sheet to the PNG file `out` and takes it off the page. */
export async function saveSheet(page: Page, out: string): Promise<void> {
  const dataUrl: string = await page.evaluate(() => { const w = window as unknown as SheetWindow; const u = w.__sheet!.toDataURL('image/png'); delete w.__sheet; return u; });
  mkdirSync(path.dirname(out), { recursive: true });
  await Bun.write(out, Buffer.from(dataUrl.split(',')[1]!, 'base64'));
}
