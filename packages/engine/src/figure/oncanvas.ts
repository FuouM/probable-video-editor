// A GPU figure on any Canvas2D canvas. A `FigureLayer` (`figure/layer`) puts GPU figures between the cuts of its own
// canvas. For every other canvas (a page, a small picture, a drawing under a clip) `CanvasFigures.draw` renders the same
// figure as the layer does (`CharacterGL`) into a target of its own, reads the pixels back and puts them on the canvas:
//   box      only the part of the canvas that the meshes of the figure reach is rendered and read
//   pixels   on whole device px, with the halftone on the grid of the canvas: the picture of a `FigureLayer`, up to the
//            rounding of a soft edge
//   canvas   the figure goes through the clip, the alpha, the blend mode and the filter of the context as one image
// Each draw waits for the GPU once (the read). For many figures in a frame, draw on a `FigureLayer`.
import * as THREE from 'three';
import { deviceTransform, engineRenderer } from '../gl';
import { SCALE } from '../scale';
import type { FigurePose } from './body';
import { CharacterGL, type Character, type CharacterDraw, type CharacterGLOpts } from './character';

/** The corner and the size of a target go in steps of this (device px, 120 logical px): a whole number of cells of each
 *  halftone (3, 4, 5, 6, 8, 10, 12 logical px), so the dots of a figure stay on the grid of its canvas. */
const STEP = 120 * SCALE;

/** The target of the figures and the canvas that takes its pixels, for each renderer. They grow and never shrink. */
interface Page {
  rt: THREE.WebGLRenderTarget;
  c: CanvasRenderingContext2D;
}
const PAGES = new WeakMap<THREE.WebGLRenderer, Page>();

function pageOf(r: THREE.WebGLRenderer, w: number, h: number): Page {
  let p = PAGES.get(r);
  if (!p) {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    c.canvas.width = w;
    c.canvas.height = h;
    PAGES.set(r, (p = { c, rt: new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, samples: 4, depthBuffer: true, generateMipmaps: false }) }));
  } else if (p.rt.width < w || p.rt.height < h) {
    const W = Math.max(w, p.rt.width), H = Math.max(h, p.rt.height);
    p.rt.setSize(W, H);
    p.c.canvas.width = W;
    p.c.canvas.height = H;
  }
  return p;
}

/** Premultiplied bytes to straight alpha, in place (`putImageData` takes straight alpha). */
export function straighten(px: Uint8ClampedArray | Uint8Array) {
  for (let i = 3; i < px.length; i += 4) {
    const a = px[i]!;
    if (a === 0 || a === 255) continue;
    for (let j = i - 3; j < i; j++) px[j] = Math.min(255, Math.round((px[j]! * 255) / a));
  }
}

/** The GPU painter of a character for ordinary canvases (see the header). `o` as for `CharacterGL`. */
export class CanvasFigures<P extends FigurePose, A extends object, K extends string> {
  private readonly gl: CharacterGL<P, A, K>;

  constructor(ch: Character<P, A, K>, o: CharacterGLOpts = {}, private readonly renderer: THREE.WebGLRenderer = engineRenderer()) {
    this.gl = new CharacterGL(ch, renderer, o);
  }

  /** Draw a figure with its feet at (x, y) of `c`, `scale` px per unit, through the state of `c`. `S`: its solve, or a
   *  function that solves it, as for `CharacterGL.draw`. */
  draw(c: CanvasRenderingContext2D, x: number, y: number, scale: number, S: CharacterDraw<P, A, K>) {
    const gl = this.gl, r = this.renderer, cv = c.canvas;
    gl.draw(deviceTransform(c), x, y, scale, S, 0);
    const box = gl.box(0);
    const cut = (v: number, max: number) => Math.max(0, Math.min(max, v));
    const x0 = box ? cut(Math.floor(box[0]), cv.width) : 0, y0 = box ? cut(Math.floor(box[1]), cv.height) : 0;
    const w = box ? cut(Math.ceil(box[2]), cv.width) - x0 : 0, h = box ? cut(Math.ceil(box[3]), cv.height) - y0 : 0;
    if (w < 1 || h < 1) {
      gl.clear();
      return;
    }
    const ox = Math.floor(x0 / STEP) * STEP, oy = Math.floor(y0 / STEP) * STEP, up = (v: number) => Math.ceil(v / STEP) * STEP;
    const { rt, c: pc } = pageOf(r, up(x0 + w - ox), up(y0 + h - oy));
    const keep = r.getRenderTarget(), keepC = r.getClearColor(new THREE.Color()), keepA = r.getClearAlpha();
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(rt);
    r.clear(true, true, true);
    gl.renderAt(rt, 0, ox, oy);
    gl.clear();
    const im = new ImageData(w, h);
    r.readRenderTargetPixels(rt, x0 - ox, y0 - oy, w, h, new Uint8Array(im.data.buffer));
    r.setRenderTarget(keep);
    r.setClearColor(keepC, keepA);
    straighten(im.data);
    pc.putImageData(im, 0, 0);
    c.save();
    // (the pixels go to device px: the context's own setTransform is in logical px at another output scale)
    CanvasRenderingContext2D.prototype.setTransform.call(c, new DOMMatrix());
    c.drawImage(pc.canvas, 0, 0, w, h, x0, y0, w, h);
    c.restore();
  }

  /** At the next draw, make the programs of every mesh ready (`CharacterGL.warm`). */
  warm() {
    this.gl.warm();
  }
}
