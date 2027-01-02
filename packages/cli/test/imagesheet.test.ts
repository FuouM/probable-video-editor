import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { imageSheet, parseCrop, sheetItems } from '../src/imagesheet';
import { encodePng, type Image } from '../src/png';

const dir = mkdtempSync(path.join(tmpdir(), 'pve-sheet-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** A picture with the colour of `at` for each pixel. */
function picture(name: string, w: number, h: number, at: (x: number, y: number) => readonly [number, number, number, number?]): string {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a = 255] = at(x, y); data.set([r, g, b, a], (y * w + x) * 4); }
  const file = path.join(dir, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, encodePng({ width: w, height: h, data }));
  return file;
}
const px = (img: Image, x: number, y: number) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)];

const quad = picture('quad.png', 4, 4, (x, y) => (x < 2 ? (y < 2 ? [255, 0, 0] : [0, 255, 0]) : y < 2 ? [0, 0, 255] : [255, 255, 255]));
const plain = { cols: 4, width: 8, labels: false };

describe('pve sheet', () => {
  test('two parts of one image stand side by side, each grown by a whole factor', async () => {
    const img = await imageSheet(sheetItems([`${quad}@0,0,2,2`, `${quad}@2,2,2,2`]), plain);
    expect([img.width, img.height]).toEqual([4 + 8 + 4 + 8 + 4, 4 + 8 + 4]);
    expect([px(img, 4, 4), px(img, 11, 11), px(img, 16, 4), px(img, 23, 11)]).toEqual([[255, 0, 0], [255, 0, 0], [255, 255, 255], [255, 255, 255]]);
    expect(px(img, 13, 6)).toEqual([34, 34, 34]);
  });

  test('--crop is for the images without a crop of their own', () => {
    expect(sheetItems([quad, `${quad}@1,1,2,2`], parseCrop('0,0,3,3')).map((i) => i.crop)).toEqual([[0, 0, 3, 3], [1, 1, 2, 2]]);
  });

  test('a smaller tile has the mean of its pixels, and a clear pixel shows the sheet', async () => {
    const stripes = picture('stripes.png', 8, 8, (x) => (x % 2 ? [200, 200, 200] : [100, 100, 100]));
    const clear = picture('clear.png', 8, 8, () => [255, 0, 0, 0]);
    const img = await imageSheet(sheetItems([stripes, clear]), { ...plain, width: 4 });
    expect([px(img, 4, 4), px(img, 12, 4)]).toEqual([[150, 150, 150], [34, 34, 34]]);
  });

  test('a row is as high as its highest image', async () => {
    const tall = picture('tall.png', 2, 6, () => [1, 2, 3]), flat = picture('flat.png', 2, 1, () => [9, 9, 9]);
    const img = await imageSheet(sheetItems([tall, flat, flat]), { cols: 2, width: 2, labels: false });
    expect(img.height).toBe(4 + 6 + 4 + 1 + 4);
    expect(px(img, 4, 14)).toEqual([9, 9, 9]);
  });

  test('a folder gives its images in the order of their numbers, and files of one name get their folder', () => {
    for (const n of ['s/f10.png', 's/f2.png', 'old/a.png', 'new/a.png']) picture(n, 1, 1, () => [0, 0, 0]);
    writeFileSync(path.join(dir, 's/notes.txt'), 'x');
    expect(sheetItems([path.join(dir, 's')]).map((i) => i.label)).toEqual(['f2', 'f10']);
    expect(sheetItems([path.join(dir, '{old,new}/a.png')]).map((i) => i.label)).toEqual(['new/a', 'old/a']);
  });

  test('JPG and WebP files and a PNG with a palette are read', async () => {
    const red = picture('red.png', 16, 16, () => [255, 0, 0]);
    await Bun.write(path.join(dir, 'red.jpg'), await new Bun.Image(red).jpeg().bytes());
    await Bun.write(path.join(dir, 'red.webp'), await new Bun.Image(red).webp().bytes());
    const palette = await new Bun.Image(red).png({ palette: true }).bytes();
    expect(palette[25]).toBe(3); // the colour type of a palette
    await Bun.write(path.join(dir, 'red-palette.png'), palette);
    const img = await imageSheet(sheetItems(['red-palette.png', 'red.jpg', 'red.webp'].map((f) => path.join(dir, f))), { ...plain, width: 16 });
    for (const x of [8, 28, 48]) {
      const [r, g, b] = px(img, x, 8);
      expect(r).toBeGreaterThan(245);
      expect(Math.max(g!, b!)).toBeLessThan(12);
    }
  });

  test('a label draws over its own tile only', async () => {
    const black = picture('a-very-long-name-that-does-not-fit-00-12-345.png', 60, 10, () => [0, 0, 0]);
    const img = await imageSheet(sheetItems([black, quad]), { cols: 2, width: 60, labels: true });
    const lit = (x0: number, x1: number, y0: number, y1: number) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (px(img, x, y)[0]! > 150) n++; return n; };
    expect(lit(4, 64, 4, 24)).toBeGreaterThan(40);
    expect(lit(64, 68, 0, img.height)).toBe(0);
    expect(lit(4, 64, 24, 34)).toBe(0);
  });

  test('a crop outside the image, a missing file and a bad crop are errors', async () => {
    await expect(imageSheet(sheetItems([`${quad}@2,2,4,4`]), plain)).rejects.toThrow(/not inside .*4 x 4/);
    expect(() => sheetItems([path.join(dir, 'gone.png')])).toThrow(/no image/);
    expect(() => parseCrop('1,2,3')).toThrow(/x,y,w,h/);
  });
});
