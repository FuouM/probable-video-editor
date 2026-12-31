// Where the text of igaku lies, for the prints (`_print2d.ts`, `_rig3d.ts`): a print keeps the edges of text, with no
// ink-edge wander (`bleed`) there.
//   canvases   each `fillText` and `strokeText` of a 2D context is drawn again on a mask canvas of the same size
//              (opaque white, black for a pixel face (`pixelFont`), the same transform and text state, no clip). A
//              canvas that is drawn on another canvas (`drawImage`) brings its mask with it, and `clearRect` clears the
//              mask too. So the text of a sprite or of a canvas texture is known wherever the canvas goes. Canvases in
//              the document (the studio's own panes) have no mask.
//   cover      `coverMask(ctx)`: on that context (a print sheet), a fill, a stroke or an image that is drawn over text
//              takes the text out of the mask, in the same shape and paint order. So text under a later fill is no
//              longer text for the print.
//   textures   `maskOfTexture(tex)`: the mask of a texture whose image is such a canvas, or of a texture that
//              `maskTextureOf` names (the sheet's composite), for the mask pass of the 3D rig.
import * as THREE from 'three';
import { FSPass, engineRenderer, keepOnGpu } from '@pve/engine/gl';

interface Mask {
  cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  /** Text drawn since the last full clear (0: empty). */
  n: number;
  /** Steps on each change: a texture of the mask uploads again when it changed. */
  v: number;
  /** Its textures, as the canvas uploads (top row first) and flipped (`flipY`), with the version they hold. */
  tex: [THREE.CanvasTexture | null, THREE.CanvasTexture | null];
  at: [number, number];
  /** With `coverMask`: the cells of the canvas (CELL device px) that hold text, and whether any does. */
  cells?: { w: number; h: number; on: Uint8Array; any: boolean };
  /** With `coverMask`: the upload of the cells with text alone. */
  pack?: MaskPack;
}

/** Device px of a cell of `Mask.cells`. */
const CELL = 16;
/** Cell rows of a band: the cells of a band go up together. */
const BAND = 4;

const UNPACK_FRAG = /* glsl */ `
uniform highp sampler2D tMap;   // per cell: column and row of its cell in the atlas, alpha 0 for a cell without text
uniform highp sampler2D tAtlas;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), cell = p / ${CELL};
  vec4 at = texelFetch(tMap, cell, 0);
  fragColor = at.a < 0.5 ? vec4(0.0) : texelFetch(tAtlas, ivec2(at.xy * 255.0 + 0.5) * ${CELL} + p - cell * ${CELL}, 0);
}`;

/**
 * The texture of a mask from an upload of its cells with text alone (text lies on a small part of a page, and in some
 * browsers the time of an upload goes with its size): the bands of cells with text side by side on a small canvas, which
 * a pass puts back in their places. The px are those of a full upload.
 */
class MaskPack {
  /** The version of the mask that `texture` holds. */
  at = -1;
  /** The mask, or null when so much of it holds text that the caller uploads it whole. */
  texture: THREE.Texture | null = null;
  private readonly rt: THREE.WebGLRenderTarget;
  private readonly map: THREE.DataTexture;
  private readonly pass = new FSPass(UNPACK_FRAG, { tMap: { value: null }, tAtlas: { value: null } });
  /** One small canvas per height (in bands), made when it is first used. */
  private readonly atlases = new Map<number, { c: CanvasRenderingContext2D; tex: THREE.CanvasTexture }>();
  /** The runs of cells to copy: source column and row, atlas column and row, length. */
  private readonly runs: number[] = [];

  constructor(width: number, height: number, readonly w: number, readonly h: number) {
    this.rt = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.map = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h);
    this.pass.u.tMap!.value = this.map;
    this.pass.warm(engineRenderer());
  }

  private atlas(bands: number) {
    let a = this.atlases.get(bands);
    if (!a) {
      const cv = document.createElement('canvas');
      cv.width = this.w * CELL;
      cv.height = bands * BAND * CELL;
      const c = cv.getContext('2d')!;
      c.imageSmoothingEnabled = false;
      const tex = new THREE.CanvasTexture(cv);
      tex.flipY = false;
      tex.premultiplyAlpha = true;
      tex.minFilter = tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      this.atlases.set(bands, (a = { c, tex }));
    }
    return a;
  }

  update(cv: HTMLCanvasElement, on: Uint8Array) {
    const { w, h, runs } = this, map = this.map.image.data as Uint8Array;
    map.fill(0);
    runs.length = 0;
    let ax = 0, ay = 0;
    for (let j = 0; j < h; j += BAND) {
      const rows = Math.min(BAND, h - j);
      const used = (i: number) => {
        for (let r = 0; r < rows; r++) if (on[(j + r) * w + i]) return true;
        return false;
      };
      for (let i = 0; i < w;) {
        if (!used(i)) { i++; continue; }
        if (ax === w) { ax = 0; ay++; }
        const from = i, x = ax;
        while (i < w && ax < w && used(i)) {
          for (let r = 0; r < rows; r++) {
            const k = ((j + r) * w + i) * 4;
            map[k] = ax;
            map[k + 1] = ay * BAND + r;
            map[k + 3] = 255;
          }
          i++;
          ax++;
        }
        runs.push(from, j, x, ay * BAND, i - from);
      }
    }
    const bands = 2 ** Math.ceil(Math.log2(ay + 1));
    if (bands * BAND * 2 > h) {
      this.texture = null;
      return;
    }
    const { c, tex } = this.atlas(bands);
    keepOnGpu(c);
    P.clearRect.call(c, 0, 0, c.canvas.width, c.canvas.height);
    for (let k = 0; k < runs.length; k += 5) {
      const len = runs[k + 4]! * CELL, high = BAND * CELL;
      P.drawImage.call(c, cv, runs[k]! * CELL, runs[k + 1]! * CELL, len, high, runs[k + 2]! * CELL, runs[k + 3]! * CELL, len, high);
    }
    tex.needsUpdate = this.map.needsUpdate = true;
    const r = engineRenderer(), keep = r.getRenderTarget();
    this.pass.draw(this.rt, { tAtlas: tex });
    r.setRenderTarget(keep);
    this.texture = this.rt.texture;
  }
}

const proto = CanvasRenderingContext2D.prototype;
const P = {
  fillText: proto.fillText,
  strokeText: proto.strokeText,
  drawImage: proto.drawImage as (this: CanvasRenderingContext2D, ...a: unknown[]) => void,
  clearRect: proto.clearRect,
  getTransform: proto.getTransform,
  setTransform: proto.setTransform as (this: CanvasRenderingContext2D, m: DOMMatrix) => void,
  beginPath: proto.beginPath, closePath: proto.closePath, moveTo: proto.moveTo, lineTo: proto.lineTo,
  bezierCurveTo: proto.bezierCurveTo, quadraticCurveTo: proto.quadraticCurveTo, arc: proto.arc,
  fill: proto.fill as (this: CanvasRenderingContext2D, ...a: unknown[]) => void,
  stroke: proto.stroke as (this: CanvasRenderingContext2D, ...a: unknown[]) => void,
  clip: proto.clip as (this: CanvasRenderingContext2D, ...a: unknown[]) => void,
  fillRect: proto.fillRect, strokeRect: proto.strokeRect, rect: proto.rect,
};

const masks = new WeakMap<HTMLCanvasElement, Mask>();
/** Canvases whose `clearRect` leaves the mask: their owner clears it (`clearMask`). */
const held = new WeakSet<HTMLCanvasElement>();
/** Font families of pixel faces (`pixelFont`): their text is black in the mask (alpha as any text), so a print prints
 *  its edges hard, on whole pixels. */
const pixelFamilies: string[] = [];

/** Name a pixel face: a print prints the edges of its text hard (no anti-aliased rim), as the face is drawn. */
export function pixelFont(family: string) {
  if (!pixelFamilies.includes(family)) pixelFamilies.push(family);
}

/** The text state that a mask copies from its canvas. */
const TEXT_KEYS = [
  'font', 'textAlign', 'textBaseline', 'direction', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch',
  'fontVariantCaps', 'textRendering', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit',
] as const;

/** The mask of a canvas (`make`: made when it has none). A canvas in the document has none. */
function maskOf(cv: HTMLCanvasElement | OffscreenCanvas, make: boolean): Mask | null {
  if (!(cv instanceof HTMLCanvasElement) || cv.isConnected) return null;
  let m = masks.get(cv);
  if (!m) {
    if (!make) return null;
    const mc = document.createElement('canvas');
    mc.width = cv.width;
    mc.height = cv.height;
    m = { cv: mc, g: mc.getContext('2d')!, n: 0, v: 0, tex: [null, null], at: [-1, -1] };
    masks.set(cv, m);
  } else if (m.cv.width !== cv.width || m.cv.height !== cv.height) {
    // a canvas that changes size is cleared: so is its mask
    m.cv.width = cv.width;
    m.cv.height = cv.height;
    m.n = 0;
    m.v++;
  }
  return m;
}

/** Set the mask's context to draw where `c` draws: its transform in canvas px, opaque, over what it holds. */
function follow(m: Mask, c: CanvasRenderingContext2D) {
  P.setTransform.call(m.g, P.getTransform.call(c));
  m.g.globalAlpha = 1;
  m.g.globalCompositeOperation = 'source-over';
}

function text(f: (this: CanvasRenderingContext2D, ...a: never[]) => void) {
  return function (this: CanvasRenderingContext2D, ...a: unknown[]) {
    (f as (...a: unknown[]) => void).apply(this, a);
    const m = maskOf(this.canvas, true);
    if (!m) return;
    // the mask draws from its default state each time: a text state left from the text before (a letterSpacing that
    // the canvas then restored) does not stay, as copying the canvas's value onto it does not always clear it
    m.g.save();
    const o = this as unknown as Record<string, unknown>, q = m.g as unknown as Record<string, unknown>;
    for (const k of TEXT_KEYS) q[k] = o[k];
    m.g.setLineDash(this.getLineDash());
    follow(m, this);
    m.g.fillStyle = m.g.strokeStyle = pixelFamilies.some((f) => this.font.includes(f)) ? '#000000' : '#ffffff';
    (f as (...a: unknown[]) => void).apply(m.g, a);
    m.g.restore();
    if (m.cells) markText(m, this, a, f === P.strokeText);
    m.n++;
    m.v++;
  };
}

proto.fillText = text(P.fillText);
proto.strokeText = text(P.strokeText);
proto.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
  P.drawImage.apply(this, a);
  const src = a[0];
  if (!(src instanceof HTMLCanvasElement)) return;
  const s = masks.get(src);
  if (!s || s.n === 0) return;
  const m = maskOf(this.canvas, true);
  if (!m) return;
  follow(m, this);
  m.g.imageSmoothingEnabled = this.imageSmoothingEnabled;
  P.drawImage.apply(m.g, [s.cv, ...a.slice(1)]);
  if (m.cells) {
    const n = a.length, b = (n >= 9 ? a.slice(5, 9) : n >= 5 ? a.slice(1, 5) : [a[1], a[2], src.width, src.height]) as number[];
    markBox(m, P.getTransform.call(this), b[0]!, b[1]!, b[0]! + b[2]!, b[1]! + b[3]!);
  }
  m.n++;
  m.v++;
} as typeof proto.drawImage;
proto.clearRect = function (this: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  P.clearRect.call(this, x, y, w, h);
  const cv = this.canvas;
  if (!(cv instanceof HTMLCanvasElement) || held.has(cv)) return;
  const m = masks.get(cv);
  if (!m || m.n === 0) return;
  follow(m, this);
  P.clearRect.call(m.g, x, y, w, h);
  m.v++;
};

/** Leave the mask of `cv` when it clears (a print sheet that is cut into layers keeps the text of each layer): its
 *  owner clears the mask with `clearMask`. */
export function holdMask(cv: HTMLCanvasElement) {
  held.add(cv);
}

/** Clear the mask of `cv`. */
export function clearMask(cv: HTMLCanvasElement) {
  const m = masks.get(cv);
  if (!m || m.n === 0) return;
  keepOnGpu(m.g);
  // under no clip and no transform, and the state of the mask's context kept (`coverMask` mirrors the canvas on it)
  m.g.save();
  P.setTransform.call(m.g, new DOMMatrix());
  P.clearRect.call(m.g, 0, 0, m.cv.width, m.cv.height);
  m.g.restore();
  if (m.cells) {
    m.cells.on.fill(0);
    m.cells.any = false;
  }
  m.n = 0;
  m.v++;
}

/** The mask of canvas `cv` as a texture (alpha: where its text lies), uploaded when it changed; `flipY` as the
 *  canvas's own texture. Null when the canvas holds no text. The texture keeps the canvas's premultiplied colour (a
 *  reader takes the alpha, and green against the alpha for a pixel face): the upload then converts nothing. */
export function maskOfCanvas(cv: HTMLCanvasElement, flipY: boolean): THREE.Texture | null {
  const m = masks.get(cv);
  if (!m || m.n === 0) return null;
  if (m.pack && !flipY) {
    if (m.pack.at !== m.v) {
      m.pack.update(m.cv, m.cells!.on);
      m.pack.at = m.v;
    }
    if (m.pack.texture) return m.pack.texture;
  }
  const i = flipY ? 1 : 0;
  let t = m.tex[i];
  if (!t) {
    t = m.tex[i] = new THREE.CanvasTexture(m.cv);
    t.flipY = flipY;
    t.premultiplyAlpha = true;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
  }
  if (m.at[i] !== m.v) {
    t.needsUpdate = true;
    m.at[i] = m.v;
  }
  return t;
}

/** A texture that shows a canvas without being its texture (the sheet's composite), with how a surface reads it:
 *  `flip` its rows, `cut` drops texels under half cover. */
const shows = new WeakMap<THREE.Texture, { cv: HTMLCanvasElement; flip: boolean; cut: boolean }>();

/** Name the canvas whose text texture `tex` shows (rows top down, as the canvas): the 3D rig takes its mask. */
export function maskTextureOf(tex: THREE.Texture, cv: HTMLCanvasElement, cut: boolean) {
  shows.set(tex, { cv, flip: true, cut });
}

/** The text mask of a surface's texture, and how the surface reads it (`flip` its rows, `cut` under half cover);
 *  null when it shows no text. */
export function maskOfTexture(tex: THREE.Texture): { mask: THREE.Texture; flip: boolean; cut: boolean } | null {
  const s = shows.get(tex);
  if (s) {
    const mask = maskOfCanvas(s.cv, false);
    return mask ? { mask, flip: s.flip, cut: s.cut } : null;
  }
  const img = tex.image as unknown;
  if (!(img instanceof HTMLCanvasElement)) return null;
  const mask = maskOfCanvas(img, tex.flipY);
  return mask ? { mask, flip: false, cut: false } : null;
}

// ---------- covered text ----------

/** The device box of the cells with text that the last `hitCells` found. */
const HIT: [number, number, number, number] = [0, 0, 0, 0];
const setT = proto.setTransform as (this: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, e: number, f: number) => void;

/** Mark the cells that the box x0..x1, y0..y1 (in the space of `M`) touches. */
function markBox(m: Mask, M: DOMMatrix, x0: number, y0: number, x1: number, y1: number) {
  const k = m.cells!;
  let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
  for (let i = 0; i < 4; i++) {
    const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0;
    const u = M.a * x + M.c * y + M.e, v = M.b * x + M.d * y + M.f;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  if (!(u1 >= 0 && v1 >= 0 && u0 < k.w * CELL && v0 < k.h * CELL)) return;
  const i0 = Math.max(0, Math.floor(u0 / CELL)), i1 = Math.min(k.w - 1, Math.floor(u1 / CELL));
  const j0 = Math.max(0, Math.floor(v0 / CELL)), j1 = Math.min(k.h - 1, Math.floor(v1 / CELL));
  for (let j = j0; j <= j1; j++) k.on.fill(1, j * k.w + i0, j * k.w + i1 + 1);
  k.any = true;
}

/** Whether a cell that the device box touches holds text; `HIT` then is the box of those cells inside the box. */
function hitCells(m: Mask, u0: number, v0: number, u1: number, v1: number): boolean {
  const k = m.cells!;
  if (!k.any || !(u1 >= 0 && v1 >= 0 && u0 < k.w * CELL && v0 < k.h * CELL)) return false;
  const i0 = Math.max(0, Math.floor(u0 / CELL)), i1 = Math.min(k.w - 1, Math.floor(u1 / CELL));
  const j0 = Math.max(0, Math.floor(v0 / CELL)), j1 = Math.min(k.h - 1, Math.floor(v1 / CELL));
  let a0 = k.w, a1 = -1, b0 = k.h, b1 = -1;
  for (let j = j0; j <= j1; j++) {
    const row = j * k.w;
    for (let i = i0; i <= i1; i++) {
      if (!k.on[row + i]) continue;
      if (i < a0) a0 = i;
      if (i > a1) a1 = i;
      if (j < b0) b0 = j;
      b1 = j;
    }
  }
  if (a1 < 0) return false;
  // whole cells: a clip on whole px is a plain rect clip for the rasteriser, not an anti-aliased one
  HIT[0] = a0 * CELL; HIT[1] = b0 * CELL;
  HIT[2] = (a1 + 1) * CELL; HIT[3] = (b1 + 1) * CELL;
  return true;
}

/** The calls of a path, as `coverMask` keeps it, and the count of their numbers. */
const enum Op { Transform, Move, Line, Bezier, Quad, Arc, Close, Rare }
const ARGS = [6, 2, 2, 6, 4, 6, 0, 1] as const;

/** One canvas for the wide strokes of the masks of a size (`strokeWide`): it keeps nothing between two of them. */
const scratches = new Map<string, CanvasRenderingContext2D>();
function scratchOf(cv: HTMLCanvasElement): CanvasRenderingContext2D {
  const key = `${cv.width}x${cv.height}`;
  let c = scratches.get(key);
  if (!c) {
    const s = document.createElement('canvas');
    s.width = cv.width;
    s.height = cv.height;
    scratches.set(key, (c = s.getContext('2d')!));
  }
  return c;
}

/** Take the text out of the cells that lie wholly inside the device box (an opaque rect covers them). */
function unmarkCells(m: Mask, u0: number, v0: number, u1: number, v1: number) {
  const k = m.cells!;
  const i0 = Math.max(0, Math.ceil(u0 / CELL)), i1 = Math.min(k.w, Math.floor(u1 / CELL));
  const j0 = Math.max(0, Math.ceil(v0 / CELL)), j1 = Math.min(k.h, Math.floor(v1 / CELL));
  if (i1 > i0) for (let j = j0; j < j1; j++) k.on.fill(0, j * k.w + i0, j * k.w + i1);
}

/** Mark the cells of a text that `c` drew (the arguments `a` of `fillText`): the box of its ink, as the browser
 *  measures it for the align and the baseline of `c`, and for `stroke` (`strokeText`) half the line width round it. */
function markText(m: Mask, c: CanvasRenderingContext2D, a: unknown[], stroke: boolean) {
  const b = measure.call(c, String(a[0])), x = Number(a[1]), y = Number(a[2]), pad = stroke ? c.lineWidth / 2 + 2 : 2;
  markBox(m, P.getTransform.call(c), x - b.actualBoundingBoxLeft - pad, y - b.actualBoundingBoxAscent - pad, x + b.actualBoundingBoxRight + pad, y + b.actualBoundingBoxDescent + pad);
}
const measure = proto.measureText;

/**
 * Make what `c` draws over its text take that text out of the mask: each fill, stroke, rect and image drawn after a
 * text erases the mask in its own shape (by its alpha), as it covers the text on the canvas. For it the mask's context
 * mirrors the saves and the clips of `c` from the first text of a frame on, and the path of `c` is kept as numbers. The
 * mask's context takes the path only for a shape that erases: one whose box touches a cell that holds text, and only
 * inside the box of those cells.
 * Left as before (the text stays in the mask): a fill with a gradient or a pattern, a composite mode other than
 * source-over, source-atop and destination-out, a path begun before the first text, and all fills while a clip is
 * active that was set before the first text (the mask does not have that clip).
 * Returns the reset for a new frame: call it before `clearMask`.
 */
export function coverMask(c: CanvasRenderingContext2D): () => void {
  const m = maskOf(c.canvas, true);
  if (!m) return () => {};
  const g = m.g;
  m.cells = { w: Math.ceil(m.cv.width / CELL), h: Math.ceil(m.cv.height / CELL), on: new Uint8Array(0), any: false };
  m.cells.on = new Uint8Array(m.cells.w * m.cells.h);
  m.pack = new MaskPack(m.cv.width, m.cv.height, m.cells.w, m.cells.h);
  // live: text was drawn this frame, the mirror runs. depth: the saves of `c`. clipFloor: the lowest depth with a clip
  // that the mask does not have. pathOk: the mask holds the current path of `c`. dirty: the transform of `c` changed
  let live = false, depth = 0, clipFloor = Infinity, pathOk = false, dirty = true;
  let ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0;
  // the box of the current path, device px
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const sync = () => {
    if (!dirty) return;
    const M = P.getTransform.call(c);
    P.setTransform.call(g, M);
    ma = M.a; mb = M.b; mc = M.c; md = M.d; me = M.e; mf = M.f;
    dirty = pathM = false;
  };
  const pt = (x: number, y: number) => {
    const u = ma * x + mc * y + me, v = mb * x + md * y + mf;
    if (u < x0) x0 = u;
    if (u > x1) x1 = u;
    if (v < y0) y0 = v;
    if (v > y1) y1 = v;
  };
  // the current path of `c`: for each call its Op and its arguments. `rare` calls keep theirs in `rareArgs`
  const path: number[] = [];
  let rareArgs: { name: string; a: unknown[] }[] = [];
  /** The transform of the last call in `path` is the one now. */
  let pathM = false;
  /** Starts the numbers of a path call. */
  const put = (op: Op) => {
    sync();
    if (!pathM) path.push(Op.Transform, ma, mb, mc, md, me, mf);
    pathM = true;
    path.push(op);
  };
  /** Gives `to` (a context in canvas px) the current path of `c`. Its transform then is that of `c`. */
  const play = (to: CanvasRenderingContext2D) => {
    P.beginPath.call(to);
    for (let i = 0; i < path.length;) {
      const op = path[i++] as Op, q = (k: number) => path[i + k]!;
      if (op === Op.Transform) setT.call(to, q(0), q(1), q(2), q(3), q(4), q(5));
      else if (op === Op.Move) P.moveTo.call(to, q(0), q(1));
      else if (op === Op.Line) P.lineTo.call(to, q(0), q(1));
      else if (op === Op.Bezier) P.bezierCurveTo.call(to, q(0), q(1), q(2), q(3), q(4), q(5));
      else if (op === Op.Quad) P.quadraticCurveTo.call(to, q(0), q(1), q(2), q(3));
      else if (op === Op.Arc) P.arc.call(to, q(0), q(1), q(2), q(3), q(4), q(5) === 1);
      else if (op === Op.Close) P.closePath.call(to);
      else {
        const r = rareArgs[q(0)]!;
        (proto as unknown as Record<string, (this: CanvasRenderingContext2D, ...a: unknown[]) => void>)[r.name]!.apply(to, r.a);
      }
      i += ARGS[op];
    }
    setT.call(to, ma, mb, mc, md, me, mf);
  };
  const arm = () => {
    live = true;
    g.fillStyle = g.strokeStyle = '#000000';
    for (let i = 0; i <= depth; i++) g.save();
    pathOk = false;
    dirty = true;
  };
  /** Erase the mask with `draw` inside `HIT`, by the alpha that `c` draws with now (`style`: the paint it uses, or
   *  none). Returns that alpha (0: nothing erased). */
  const erase = (style: 'fillStyle' | 'strokeStyle' | null, draw: () => void): number => {
    const op = c.globalCompositeOperation;
    if (op !== 'source-over' && op !== 'source-atop' && op !== 'destination-out') return 0;
    let al = c.globalAlpha;
    if (style) {
      const s = c[style];
      if (typeof s !== 'string') return 0;
      // the browser gives an opaque colour as #rrggbb, another as rgba(r, g, b, a)
      if (s[0] !== '#') al *= parseFloat(s.slice(s.lastIndexOf(',') + 1));
    }
    if (!(al > 0)) return 0;
    // only where text can be: the raster of a large fill stays small
    const only = new Path2D();
    only.rect(HIT[0], HIT[1], HIT[2] - HIT[0], HIT[3] - HIT[1]);
    g.save();
    setT.call(g, 1, 0, 0, 1, 0, 0);
    g.clip(only);
    setT.call(g, ma, mb, mc, md, me, mf);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = al;
    draw();
    g.restore();
    m.v++;
    return op === 'source-over' ? al : 0;
  };
  /**
   * Strokes a large path into the mask by way of a canvas of its own: Firefox strokes a large path on the GPU only with
   * `source-over`. With `destination-out` it reads the whole mask back from the GPU, and it moves a canvas that does this
   * often to the CPU for good: each upload of it then takes about 10 ms.
   */
  const strokeWide = (a: unknown[]) => {
    const w = scratchOf(m.cv), x = HIT[0], y = HIT[1], sw = HIT[2] - x, sh = HIT[3] - y;
    w.save();
    setT.call(w, 1, 0, 0, 1, 0, 0);
    P.clearRect.call(w, x, y, sw, sh);
    P.beginPath.call(w);
    P.rect.call(w, x, y, sw, sh);
    P.clip.call(w);
    setT.call(w, ma, mb, mc, md, me, mf);
    line(w);
    if (!(a[0] instanceof Path2D)) play(w);
    P.stroke.apply(w, a);
    w.restore();
    setT.call(g, 1, 0, 0, 1, 0, 0);
    P.drawImage.call(g, w.canvas, x, y, sw, sh, x, y, sw, sh);
  };
  /** Half the px a stroke of `c` reaches off its path. */
  const reach = () => c.lineWidth * Math.sqrt(Math.max(ma * ma + mb * mb, mc * mc + md * md)) * 0.5 * (c.lineJoin === 'miter' ? c.miterLimit : 1.5) + 1;
  const line = (to: CanvasRenderingContext2D) => {
    to.lineWidth = c.lineWidth;
    to.lineCap = c.lineCap;
    to.lineJoin = c.lineJoin;
    to.miterLimit = c.miterLimit;
    to.setLineDash(c.getLineDash());
    to.lineDashOffset = c.lineDashOffset;
  };
  /** Whether rect x, y, w, h (and `pad` device px round it) touches text; `rb` then is its device box. */
  const rb: [number, number, number, number] = [0, 0, 0, 0];
  const rectHit = (x: number, y: number, w: number, h: number, pad: number): boolean => {
    const k0 = x0, k1 = y0, k2 = x1, k3 = y1;
    x0 = y0 = Infinity; x1 = y1 = -Infinity;
    pt(x, y); pt(x + w, y); pt(x, y + h); pt(x + w, y + h);
    rb[0] = x0; rb[1] = y0; rb[2] = x1; rb[3] = y1;
    x0 = k0; y0 = k1; x1 = k2; y1 = k3;
    return hitCells(m, rb[0] - pad, rb[1] - pad, rb[2] + pad, rb[3] + pad);
  };

  const o = c as unknown as Record<string, (...a: never[]) => unknown>;
  const was = <F extends (...a: never[]) => unknown>(name: string) => (o[name] as F).bind(c) as F;

  // state (mirFloor: the lowest depth with a clip that the mask has too)
  let mirFloor = Infinity;
  const save = was<() => void>('save'), restore = was<() => void>('restore');
  o.save = () => {
    save();
    depth++;
    if (live) g.save();
  };
  o.restore = () => {
    restore();
    dirty = true;
    if (depth === 0) return;
    depth--;
    if (live) g.restore();
    if (depth < clipFloor) clipFloor = Infinity;
    if (depth < mirFloor) mirFloor = Infinity;
  };
  const clip = was<(...a: unknown[]) => void>('clip');
  o.clip = (...a: unknown[]) => {
    clip(...a);
    const own = a[0] instanceof Path2D;
    if (live && clipFloor === Infinity && (own || pathOk)) {
      sync();
      if (!own) play(g);
      P.clip.apply(g, a);
      mirFloor = Math.min(mirFloor, depth);
    } else clipFloor = Math.min(clipFloor, depth);
  };
  for (const name of ['translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform']) {
    const f = was<(...a: unknown[]) => unknown>(name);
    o[name] = (a?: unknown, b?: unknown, cc?: unknown, d?: unknown, e?: unknown, ff?: unknown) => {
      dirty = true;
      return name === 'translate' || name === 'scale' ? f(a, b) : name === 'rotate' ? f(a) : name === 'resetTransform' ? f() : a === undefined ? f() : typeof a === 'number' ? f(a, b, cc, d, e, ff) : f(a);
    };
  }

  // the path
  const beginPath = was<() => void>('beginPath'), closePath = was<() => void>('closePath');
  o.beginPath = () => {
    beginPath();
    if (!live) return;
    path.length = 0;
    rareArgs = [];
    pathM = false;
    pathOk = true;
    x0 = y0 = Infinity; x1 = y1 = -Infinity;
  };
  o.closePath = () => {
    closePath();
    if (live && pathOk) put(Op.Close);
  };
  const moveTo = was<(x: number, y: number) => void>('moveTo'), lineTo = was<(x: number, y: number) => void>('lineTo');
  o.moveTo = (x: number, y: number) => {
    moveTo(x, y);
    if (!live || !pathOk) return;
    put(Op.Move);
    path.push(x, y);
    pt(x, y);
  };
  o.lineTo = (x: number, y: number) => {
    lineTo(x, y);
    if (!live || !pathOk) return;
    put(Op.Line);
    path.push(x, y);
    pt(x, y);
  };
  const bezier = was<(a: number, b: number, c: number, d: number, x: number, y: number) => void>('bezierCurveTo');
  o.bezierCurveTo = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
    bezier(ax, ay, bx, by, x, y);
    if (!live || !pathOk) return;
    put(Op.Bezier);
    path.push(ax, ay, bx, by, x, y);
    pt(ax, ay); pt(bx, by); pt(x, y);
  };
  const quad = was<(a: number, b: number, x: number, y: number) => void>('quadraticCurveTo');
  o.quadraticCurveTo = (ax: number, ay: number, x: number, y: number) => {
    quad(ax, ay, x, y);
    if (!live || !pathOk) return;
    put(Op.Quad);
    path.push(ax, ay, x, y);
    pt(ax, ay); pt(x, y);
  };
  const arc = was<(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) => void>('arc');
  o.arc = (x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) => {
    arc(x, y, r, a0, a1, ccw);
    if (!live || !pathOk) return;
    put(Op.Arc);
    path.push(x, y, r, a0, a1, ccw ? 1 : 0);
    pt(x - r, y - r); pt(x + r, y - r); pt(x - r, y + r); pt(x + r, y + r);
  };
  // the rarer path calls: the box of each from its arguments (arcTo: its two points; ellipse: the larger radius)
  const rare: Record<string, (a: number[]) => void> = {
    arcTo: (a) => { pt(a[0]!, a[1]!); pt(a[2]!, a[3]!); },
    ellipse: (a) => {
      const r = Math.max(a[2]!, a[3]!);
      pt(a[0]! - r, a[1]! - r); pt(a[0]! + r, a[1]! - r); pt(a[0]! - r, a[1]! + r); pt(a[0]! + r, a[1]! + r);
    },
    rect: (a) => { pt(a[0]!, a[1]!); pt(a[0]! + a[2]!, a[1]!); pt(a[0]!, a[1]! + a[3]!); pt(a[0]! + a[2]!, a[1]! + a[3]!); },
  };
  rare.roundRect = rare.rect!;
  for (const name of Object.keys(rare)) {
    const f = was<(...a: unknown[]) => void>(name), box = rare[name]!;
    o[name] = (...a: unknown[]) => {
      f(...a);
      if (!live || !pathOk) return;
      put(Op.Rare);
      path.push(rareArgs.push({ name, a }) - 1);
      box(a as number[]);
    };
  }

  // what covers text
  const fill = was<(...a: unknown[]) => void>('fill'), stroke = was<(...a: unknown[]) => void>('stroke');
  o.fill = (...a: unknown[]) => {
    fill(...a);
    if (!live || clipFloor !== Infinity) return;
    const own = a[0] instanceof Path2D;
    if (own ? !hitCells(m, 0, 0, m.cv.width, m.cv.height) : !(pathOk && hitCells(m, x0, y0, x1, y1))) return;
    sync();
    erase('fillStyle', () => {
      if (!own) play(g);
      P.fill.apply(g, a);
    });
  };
  o.stroke = (...a: unknown[]) => {
    stroke(...a);
    if (!live || clipFloor !== Infinity) return;
    sync();
    const own = a[0] instanceof Path2D, pad = reach();
    if (own ? !hitCells(m, 0, 0, m.cv.width, m.cv.height) : !(pathOk && hitCells(m, x0 - pad, y0 - pad, x1 + pad, y1 + pad))) return;
    // (Firefox calls a stroke large when its box covers a quarter of the canvas; the box of a Path2D is not known)
    const w = m.cv.width, h = m.cv.height, wide = own || (Math.min(w, x1 + pad) - Math.max(0, x0 - pad)) * (Math.min(h, y1 + pad) - Math.max(0, y0 - pad)) > (w * h) / 5;
    erase('strokeStyle', () => {
      if (wide) return strokeWide(a);
      line(g);
      if (!own) play(g);
      P.stroke.apply(g, a);
    });
  };
  const fillRect = was<(x: number, y: number, w: number, h: number) => void>('fillRect');
  o.fillRect = (x: number, y: number, w: number, h: number) => {
    fillRect(x, y, w, h);
    if (!live || clipFloor !== Infinity) return;
    sync();
    if (!rectHit(x, y, w, h, 0)) return;
    // an opaque upright rect under no clip covers its cells for good: later fills there find no text
    if (erase('fillStyle', () => P.fillRect.call(g, x, y, w, h)) === 1 && mirFloor === Infinity && mb === 0 && mc === 0) unmarkCells(m, rb[0], rb[1], rb[2], rb[3]);
  };
  const strokeRect = was<(x: number, y: number, w: number, h: number) => void>('strokeRect');
  o.strokeRect = (x: number, y: number, w: number, h: number) => {
    strokeRect(x, y, w, h);
    if (!live || clipFloor !== Infinity) return;
    sync();
    if (!rectHit(x, y, w, h, reach())) return;
    erase('strokeStyle', () => {
      line(g);
      P.strokeRect.call(g, x, y, w, h);
    });
  };
  // an image erases by its own alpha, before its own text goes into the mask (the `drawImage` of the prototype)
  const drawImage = was<(...a: unknown[]) => void>('drawImage');
  o.drawImage = (...a: unknown[]) => {
    const src = a[0] as { width: number; height: number };
    if (!live && src instanceof HTMLCanvasElement && (masks.get(src)?.n ?? 0) > 0) arm();
    if (live && clipFloor === Infinity) {
      sync();
      const n = a.length, b = (n >= 9 ? a.slice(5, 9) : n >= 5 ? a.slice(1, 5) : [a[1], a[2], src.width, src.height]) as number[];
      if (rectHit(b[0]!, b[1]!, b[2]!, b[3]!, 0)) {
        erase(null, () => {
          g.imageSmoothingEnabled = c.imageSmoothingEnabled;
          P.drawImage.apply(g, a);
        });
      }
    }
    drawImage(...a);
  };
  for (const name of ['fillText', 'strokeText']) {
    const f = was<(...a: unknown[]) => void>(name);
    o[name] = (...a: unknown[]) => {
      if (!live) arm();
      f(...a);
    };
  }

  return () => {
    if (live) for (let i = 0; i <= depth; i++) g.restore();
    live = false;
    depth = 0;
    clipFloor = mirFloor = Infinity;
    pathOk = false;
    dirty = true;
  };
}
