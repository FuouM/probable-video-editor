// What a video needs of its footage: the frames that its clips show, and the width at which they show them. The web packs then
// hold no more than that (app/scripts/site-data.ts --fit). It runs in the export page of a loaded project.
import * as THREE from 'three';
import type { Engine } from './engine';
import { footageUses, framesIn, type FootageLayer } from './footage';

/** Song seconds that one look at a layer covers: `framesIn` finds every frame between two looks. */
const LOOK = 1 / 60;
/** Widths to try, in px. */
const WIDTHS = [240, 320, 480, 640, 800, 960, 1120, 1280, 1440, 1600, 1760];
/** Song times to look at for each layer: one each half second, and at least and at most so many. */
const TIMES = [12, 80] as const;
/** A picture on the screen may differ in this share of its pixels: single pixels on the edge of a shape. */
const EDGE = 0.0005;
/** A sampler takes the first small level from sqrt(2) texels a pixel. A little more: a picture at exactly its size passes. */
const STEP = 1.43;

export interface FootageFit {
  id: string;
  /** Runs of frames that show: [first frame, number of frames], in order, by the numbers of the whole file. */
  parts: [number, number][];
  /** Width that the output at 1x can show, in px of the whole picture. Null: as wide as the pack, or not known (footageFrames). */
  width: number | null;
}

/** Sorted runs of a set of frames. */
export function runsOf(frames: Iterable<number>): [number, number][] {
  const out: [number, number][] = [];
  for (const i of [...new Set(frames)].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && last[0] + last[1] === i) last[1]++;
    else out.push([i, 1]);
  }
  return out;
}

/** Every frame that `frame` gives in song times [start, end]. */
export function framesOver(frame: (t: number) => number, start: number, end: number): Set<number> {
  const out = new Set<number>();
  for (let k = 0; start + k * LOOK < end; k++) for (const i of framesIn(frame, start + k * LOOK, Math.min(end, start + (k + 1) * LOOK))) out.add(i);
  return out;
}

/**
 * A texture that tells how large it is on the screen. Its full size is black (or white with `white`), and its smaller mip
 * levels are white. A shader takes a smaller level when a pixel of the screen covers several texels. So where the picture comes
 * out as with the white texture, a pixel covers at least one texel of a picture `width` wide, and more width shows nothing.
 */
function probeTexture(width: number, height: number, white = false): THREE.DataTexture {
  // (see STEP)
  let w = Math.round(width * STEP), h = Math.max(1, Math.round(height * STEP));
  const mips: THREE.DataTextureImageData[] = [];
  for (let k = 0; ; k++) {
    const data = new Uint8Array(w * h * 4).fill(white || k ? 255 : 0);
    if (!k) for (let p = 3; p < data.length; p += 4) data[p] = 255;
    mips.push({ data, width: w, height: h });
    if (w === 1 && h === 1) break;
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
  }
  const t = new THREE.DataTexture(mips[0]!.data as Uint8Array<ArrayBuffer>, mips[0]!.width, mips[0]!.height);
  t.mipmaps = mips as unknown as THREE.CompressedTextureMipmap[]; // (three takes data mipmaps for a DataTexture, its types do not say so)
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearMipmapNearestFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

async function shot(engine: Engine, t: number): Promise<Uint8Array> {
  await engine.prepare(t);
  engine.render(t, 1 / 60, false, 1, 0.5);
  return await engine.readPixelsAsync();
}

/** The share of the pixels that differ. */
function differs(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let p = 0; p < a.length; p += 4) if (Math.abs(a[p]! - b[p]!) > 1 || Math.abs(a[p + 1]! - b[p + 1]!) > 1 || Math.abs(a[p + 2]! - b[p + 2]!) > 1) n++;
  return n / (a.length / 4);
}

/** The width at which `layer` shows between song times `start` and `end`, or null when it shows its full size. */
async function shownWidth(engine: Engine, layer: FootageLayer, start: number, end: number, least: number): Promise<number | null> {
  const { width, height } = layer, widths = WIDTHS.filter((w) => w < width);
  let k = widths.findIndex((w) => w >= least);
  if (k < 0) return least >= width || !widths.length ? null : least;
  const white = probeTexture(1, 1, true), black = new THREE.DataTexture(Uint8Array.of(0, 0, 0, 255), 1, 1);
  black.needsUpdate = true;
  const n = Math.min(TIMES[1], Math.max(TIMES[0], Math.ceil((end - start) * 2)));
  let seen = false;
  try {
    for (let i = 0; i < n; i++) {
      const t = start + (end - start) * (i === 0 ? 1e-4 : i === n - 1 ? 1 - 1e-4 : i / (n - 1));
      layer.probe = white;
      const all = await shot(engine, t);
      layer.probe = black;
      // (the scene does not show the layer at this time)
      if (differs(all, await shot(engine, t)) === 0) continue;
      seen = true;
      for (; k < widths.length; k++) {
        const w = widths[k]!, p = probeTexture(w, (w * height) / width);
        layer.probe = p;
        const same = differs(all, await shot(engine, t)) <= EDGE;
        p.dispose();
        if (same) break;
      }
      if (k === widths.length) return null;
    }
    return seen ? widths[k]! : null;
  } finally {
    layer.probe = null;
    white.dispose();
    black.dispose();
  }
}

/** What the loaded clips need of each footage asset. Load every clip that shows footage first. */
export async function footageFit(engine: Engine, o: { width?: boolean } = {}): Promise<FootageFit[]> {
  const byId = new Map<string, { frames: Set<number>; width: number | null }>();
  for (const u of footageUses()) {
    let e = byId.get(u.id);
    if (!e) byId.set(u.id, (e = { frames: new Set(), width: o.width === false ? null : 0 }));
    if ('frames' in u) {
      for (const i of u.frames) e.frames.add(i);
      e.width = null;
      continue;
    }
    const end = Math.min(u.end, engine.duration);
    for (const i of framesOver((t) => u.layer.frame(t), u.start, end)) e.frames.add(i);
    if (e.width !== null) e.width = await shownWidth(engine, u.layer, u.start, end, e.width);
  }
  return [...byId].map(([id, e]) => ({ id, parts: runsOf(e.frames), width: e.width }));
}
