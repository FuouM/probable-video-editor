// pve sheet: image files that exist (stills, references, photos) on one contact sheet, each with a crop and a label of its own.
// It runs in this process: no browser, no ffmpeg. `pve still --sheet` renders new frames, `pve frames` reads a video.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import * as opentype from 'opentype.js';
import { PVE } from 'pve/core/projects';
import { UsageError } from './out';
import { decodePng, SIGNATURE, type Image } from './png';

export type Crop = readonly [x: number, y: number, w: number, h: number];
export interface SheetItem { file: string; crop?: Crop; label: string }

const IMAGE = /\.(png|jpe?g|webp|avif|gif|bmp)$/i;
const MAX_TILES = 400;
/** A sheet with more pixels than this is a mistake in --width or in the files. */
const MAX_PIXELS = 120e6;

export function parseCrop(text: string): Crop {
  const v = text.split(',').map(Number);
  if (v.length !== 4 || !v.every(Number.isFinite) || v[0]! < 0 || v[1]! < 0 || v[2]! < 1 || v[3]! < 1) throw new UsageError(`a crop is x,y,w,h in px of the image (got '${text}')`);
  return v.map(Math.round) as unknown as Crop;
}

const byName = new Intl.Collator('en', { numeric: true }).compare;

/** The tiles of the arguments: a file, a folder (its images by name) or a glob, each with an optional `@x,y,w,h`. `crop` is for those without one. */
export function sheetItems(args: readonly string[], crop?: Crop): SheetItem[] {
  const found = args.flatMap((arg) => {
    const at = existsSync(arg) ? null : /^(.+)@([\d.,-]+)$/.exec(arg);
    const name = at ? at[1]! : arg, own = at ? parseCrop(at[2]!) : crop;
    let files: string[];
    if (existsSync(name)) files = statSync(name).isDirectory() ? readdirSync(name).filter((f) => IMAGE.test(f)).sort(byName).map((f) => path.join(name, f)) : [name];
    else files = /[*?[{]/.test(name) ? [...new Bun.Glob(name.replaceAll('\\', '/')).scanSync('.')].filter((f) => IMAGE.test(f)).sort(byName) : [];
    if (!files.length) throw new UsageError(`no image: ${name}`);
    return files.map((file) => ({ file, ...(own ? { crop: own } : {}) }));
  });
  if (found.length > MAX_TILES) throw new UsageError(`${found.length} images: a sheet takes at most ${MAX_TILES}`);
  // the file name is the label. Files of the same name in two folders (before/, after/) need the folder too
  const folders = new Map<string, Set<string>>();
  for (const { file } of found) {
    const base = path.basename(file);
    folders.set(base, (folders.get(base) ?? new Set()).add(path.dirname(file)));
  }
  return found.map((f) => {
    const base = path.basename(f.file), name = base.replace(IMAGE, '');
    return { ...f, label: folders.get(base)!.size > 1 ? `${path.basename(path.dirname(path.resolve(f.file)))}/${name}` : name };
  });
}

/** The pixels of an image file. The PNG files of pve take the short way, and Bun decodes the others. */
async function pixels(file: string): Promise<Image> {
  const bytes = readFileSync(file);
  // 8-bit RGB or RGBA without interlace: what decodePng reads (the fields of IHDR)
  if (bytes.subarray(0, 8).equals(SIGNATURE) && bytes[24] === 8 && (bytes[25] === 2 || bytes[25] === 6) && bytes[28] === 0) return decodePng(bytes);
  return decodePng(await new Bun.Image(bytes).png().bytes());
}

/**
 * Draws the crop of `img` into the box x,y,w,h of `out`, over what is there. Larger: hard squares, so each pixel shows. Smaller: the mean
 * of the pixels that a target pixel covers.
 */
function place(out: Image, img: Image, [cx, cy, cw, ch]: Crop, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) {
    const y0 = cy + Math.floor((j * ch) / h), y1 = Math.max(y0 + 1, cy + Math.floor(((j + 1) * ch) / h));
    for (let i = 0; i < w; i++) {
      const x0 = cx + Math.floor((i * cw) / w), x1 = Math.max(x0 + 1, cx + Math.floor(((i + 1) * cw) / w));
      let r = 0, g = 0, b = 0, a = 0;
      for (let v = y0; v < y1; v++) {
        for (let u = x0, k = (v * img.width + x0) * 4; u < x1; u++, k += 4) {
          const alpha = img.data[k + 3]!;
          r += img.data[k]! * alpha; g += img.data[k + 1]! * alpha; b += img.data[k + 2]! * alpha; a += alpha;
        }
      }
      const n = (x1 - x0) * (y1 - y0) * 255, d = ((y + j) * out.width + x + i) * 4, rest = 1 - a / n;
      out.data[d] = Math.round(r / n + out.data[d]! * rest);
      out.data[d + 1] = Math.round(g / n + out.data[d + 1]! * rest);
      out.data[d + 2] = Math.round(b / n + out.data[d + 2]! * rest);
    }
  }
}

const LABEL_PX = 14;
const LABEL_H = 20;
const SAMPLES = 4;
let face: opentype.Font | undefined;
interface Glyph { advance: number; x: number; y: number; w: number; h: number; cover: Float32Array }
const glyphs = new Map<string, Glyph>();

/** A character as coverage (0..1) for each px: the outline of the font, filled by the nonzero rule at 4 x 4 samples. */
function glyphOf(ch: string): Glyph {
  const known = glyphs.get(ch);
  if (known) return known;
  if (!face) {
    const file = readFileSync(path.join(PVE, 'app/public/fonts/src/IBMPlexMono-Regular.ttf'));
    face = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  }
  const g = face.charToGlyph(ch), edges: [number, number, number, number][] = [];
  let px = 0, py = 0, sx = 0, sy = 0;
  const line = (x: number, y: number) => { if (y !== py) edges.push([px, py, x, y]); px = x; py = y; };
  for (const c of g.getPath(0, 0, LABEL_PX).commands) {
    if (c.type === 'M') { px = sx = c.x; py = sy = c.y; } else if (c.type === 'L') line(c.x, c.y);
    else if (c.type === 'Z') line(sx, sy);
    else {
      const ax = px, ay = py;
      for (let k = 1; k <= 6; k++) {
        const t = k / 6, s = 1 - t;
        if (c.type === 'Q') line(s * s * ax + 2 * s * t * c.x1 + t * t * c.x, s * s * ay + 2 * s * t * c.y1 + t * t * c.y);
        else line(s ** 3 * ax + 3 * s * s * t * c.x1 + 3 * s * t * t * c.x2 + t ** 3 * c.x, s ** 3 * ay + 3 * s * s * t * c.y1 + 3 * s * t * t * c.y2 + t ** 3 * c.y);
      }
    }
  }
  const xs = edges.flatMap((e) => [e[0], e[2]]), ys = edges.flatMap((e) => [e[1], e[3]]);
  const x = edges.length ? Math.floor(Math.min(...xs)) : 0, y = edges.length ? Math.floor(Math.min(...ys)) : 0;
  const w = edges.length ? Math.ceil(Math.max(...xs)) - x : 0, h = edges.length ? Math.ceil(Math.max(...ys)) - y : 0;
  const cover = new Float32Array(w * h);
  for (let j = 0; j < h * SAMPLES; j++) {
    const v = y + (j + 0.5) / SAMPLES;
    const cuts = edges.filter(([, a, , b]) => (a <= v) !== (b <= v)).map(([x0, y0, x1, y1]) => ({ at: x0 + ((v - y0) / (y1 - y0)) * (x1 - x0), turn: y1 > y0 ? 1 : -1 }));
    for (let i = 0; i < w * SAMPLES; i++) {
      const u = x + (i + 0.5) / SAMPLES;
      if (cuts.reduce((n, c) => n + (c.at <= u ? c.turn : 0), 0)) { const k = Math.floor(j / SAMPLES) * w + Math.floor(i / SAMPLES); cover[k] = cover[k]! + 1 / SAMPLES ** 2; }
    }
  }
  const glyph = { advance: (g.advanceWidth ?? 0) * (LABEL_PX / face.unitsPerEm), x, y, w, h, cover };
  glyphs.set(ch, glyph);
  return glyph;
}

/** Writes `text` with its baseline at y. A text wider than `width` px keeps its end (the times of stills are at the end of their names). */
function write(out: Image, text: string, x: number, y: number, width: number): void {
  let chars = [...text];
  const wide = () => chars.reduce((n, ch) => n + glyphOf(ch).advance, 0);
  if (wide() > width) {
    while (chars.length && wide() + glyphOf('…').advance > width) chars = chars.slice(1);
    chars.unshift('…');
  }
  for (const ch of chars) {
    const g = glyphOf(ch), left = Math.round(x) + g.x;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const k = g.cover[j * g.w + i]!, px = left + i, py = y + g.y + j;
      if (!k || px < 0 || px >= out.width || py < 0 || py >= out.height) continue;
      const d = (py * out.width + px) * 4;
      for (let c = 0; c < 3; c++) out.data[d + c] = Math.round(out.data[d + c]! * (1 - k) + 221 * k);
    }
    x += g.advance;
  }
}

/** The sheet: `cols` tiles a row, each `width` px wide (a crop that is smaller grows by a whole factor, so its pixels stay square), with its label over it. */
export async function imageSheet(items: readonly SheetItem[], o: { cols: number; width: number; labels: boolean }): Promise<Image> {
  const images = new Map<string, Promise<Image>>();
  const tiles = await Promise.all(items.map(async (item) => {
    const img = await (images.get(item.file) ?? images.set(item.file, pixels(item.file)).get(item.file)!);
    const crop = item.crop ?? ([0, 0, img.width, img.height] as const);
    if (crop[0] + crop[2] > img.width || crop[1] + crop[3] > img.height) throw new UsageError(`the crop ${crop.join(',')} is not inside ${item.file} (${img.width} x ${img.height})`);
    const zoom = o.width >= crop[2] ? Math.floor(o.width / crop[2]) : o.width / crop[2];
    return { img, crop, label: item.label, w: Math.max(1, Math.round(crop[2] * zoom)), h: Math.max(1, Math.round(crop[3] * zoom)) };
  }));
  const pad = 4, head = o.labels ? LABEL_H : 0, cols = Math.min(o.cols, tiles.length), cell = Math.max(...tiles.map((t) => t.w));
  const rows = Array.from({ length: Math.ceil(tiles.length / cols) }, (_, r) => Math.max(...tiles.slice(r * cols, (r + 1) * cols).map((t) => t.h)) + head);
  const width = cols * (cell + pad) + pad, height = rows.reduce((n, h) => n + h + pad, pad);
  if (width * height > MAX_PIXELS) throw new UsageError(`the sheet would be ${width} x ${height} px: take a smaller --width or fewer images`);
  const out: Image = { width, height, data: new Uint8Array(new Uint32Array(width * height).fill(0xff222222).buffer) };
  let y = pad;
  rows.forEach((h, r) => {
    tiles.slice(r * cols, (r + 1) * cols).forEach((t, c) => {
      const x = pad + c * (cell + pad);
      if (o.labels) write(out, t.label, x + 2, y + 15, cell - 4);
      place(out, t.img, t.crop, x, y + head, t.w, t.h);
    });
    y += h + pad;
  });
  return out;
}
