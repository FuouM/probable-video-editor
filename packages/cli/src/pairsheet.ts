// The sheet of `pve still --pair`: a row for each time with the old picture, the new picture and the difference in red.
import { readFileSync } from 'node:fs';
import type { Page } from 'playwright-core';
import { decodePng, diffPicture, encodePng } from './png';
import { openSheet, saveSheet, type SheetWindow } from './tilesheet';

export interface Pair { before: string; after: string; label: string }

/** `crop`: x,y,w,h in 1920x1080 px, for all three pictures of a row. */
export async function pairSheet(page: Page, pairs: Pair[], out: string, crop: readonly [number, number, number, number] = [0, 0, 1920, 1080]): Promise<void> {
  const zoom = 640 / crop[2] >= 1 ? Math.floor(640 / crop[2]) : 640 / crop[2];
  const cw = Math.round(crop[2] * zoom), ch = Math.round(crop[3] * zoom), pad = 4, lab = 20;
  await openSheet(page, 3 * (cw + pad) + pad, pairs.length * (ch + lab + pad) + pad);
  for (const [i, p] of pairs.entries()) {
    const a = readFileSync(p.before), b = readFileSync(p.after), d = encodePng(diffPicture(decodePng(a), decodePng(b)));
    await page.evaluate(async ({ pics, label, y, cw, ch, pad, lab, crop, zoom }) => {
      const c = (window as unknown as SheetWindow).__sheet!.getContext('2d')!;
      c.font = '14px sans-serif';
      for (const [k, name] of ['before', 'after', 'difference'].entries()) {
        const x = pad + k * (cw + pad), img = new Image();
        img.src = `data:image/png;base64,${pics[k]}`;
        await img.decode();
        const s = img.width / 1920;
        c.fillStyle = '#ddd';
        c.fillText(`${name}  ${label}`, x + 2, y + 15, cw - 4);
        c.imageSmoothingEnabled = zoom < 1;
        c.drawImage(img, crop[0] * s, crop[1] * s, crop[2] * s, crop[3] * s, x, y + lab, cw, ch);
      }
    }, { pics: [a, b, d].map((x) => Buffer.from(x).toString('base64')), label: p.label, y: pad + i * (ch + lab + pad), cw, ch, pad, lab, crop: [...crop] as [number, number, number, number], zoom });
  }
  await saveSheet(page, out);
}
