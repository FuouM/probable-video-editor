// A rehearsal of a Canvas2D scene at load. Chrome compiles a program at the first use of each kind of drawing on a GPU canvas (a line
// with round ends, a glow, a filter), and the picture stops for 65 to 170 ms. A Rehearsal runs the draw of a frame on a context that
// only takes notes. It tells which pictures the frame shows (for PictureStore.plan), and it finds the first frame with each new
// kind of drawing: `warm` draws that frame once for real, with a blank picture in place of each picture, so it needs none of them.
import { H, W, type Layer2D } from './gl';

type State = Record<string, unknown>;
const START: State = {
  fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none',
  shadowColor: '', shadowBlur: 0, lineCap: 'butt', lineJoin: 'miter',
};
const PATH = ['lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'closePath'];
const PAINT = ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText'];
/** Clear pixels at the edge of the blank picture: a source rectangle inside it samples no edge. */
const INSET = 8;

/** Draws one frame. It must take the context as an argument, and it must not read pixels (`getImageData`). */
export type CanvasDraw = (c: CanvasRenderingContext2D) => void;

export class Rehearsal {
  private readonly notes: CanvasRenderingContext2D;
  /** The kinds of drawing of all frames so far, and of this one. */
  private readonly kinds = new Set<string>();
  private readonly frame = new Set<string>();
  /** The frame has a path. Chrome draws such a frame with smooth edges (MSAA), and compiles other programs for it. */
  private smooth = false;
  private state: State = { ...START };
  private stack: State[] = [];
  private readonly path = new Map<string, number>();
  private shown = new Set<unknown>();
  private blank: ImageBitmap | null = null;
  private stand: CanvasRenderingContext2D | null = null;

  /** `layer`: the GPU layer that the scene draws on, for `warm`. Without it a Rehearsal only names pictures. */
  constructor(private readonly layer?: Layer2D) {
    const gradient = (type: string) => ({ type, stops: 0, addColorStop() { this.stops++; } });
    const calls: Record<string | symbol, unknown> = {
      canvas: { width: W, height: H },
      save: () => { this.stack.push(this.state); this.state = { ...this.state }; },
      restore: () => { this.state = this.stack.pop() ?? this.state; },
      beginPath: () => this.path.clear(),
      rotate: (a: number) => { if (a) this.state.turned = true; },
      setLineDash: (d: number[]) => { this.state.dash = d.length > 0; },
      clip: () => { this.add('clip'); this.state.clipped = true; },
      createPattern: () => ({ type: 'pattern', setTransform() {} }),
      createLinearGradient: () => gradient('linear'),
      // (a radial gradient from a point has a program of its own)
      createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number) => gradient(r0 === 0 && x0 === x1 && y0 === y1 ? 'radial' : 'conical'),
      createConicGradient: () => gradient('conic'),
      measureText: () => ({ width: 100, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 10, actualBoundingBoxLeft: 50, actualBoundingBoxRight: 50 }),
      drawImage: (picture: unknown) => { this.shown.add(picture); this.add('image'); },
    };
    for (const n of PATH) calls[n] = () => this.path.set(n, Math.min(3, (this.path.get(n) ?? 0) + 1));
    for (const n of PAINT) calls[n] = () => this.add(n);
    const nothing = () => {};
    this.notes = new Proxy(calls, {
      get: (o, k) => o[k] ?? this.state[k as string] ?? nothing,
      set: (_, k, v) => { this.state[k as string] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
  }

  /** The pictures that `draw` gives to `drawImage`: the values themselves. So a draw can get the keys of pictures that are not loaded. */
  pictures(draw: CanvasDraw): Set<unknown> {
    this.shown = new Set();
    this.frame.clear();
    this.smooth = false;
    this.state = { ...START };
    this.stack = [];
    this.path.clear();
    draw(this.notes);
    return this.shown;
  }

  /**
   * As `pictures`, and draws the frame once on the layer when it has a kind of drawing that no frame before it had. Call it in
   * Scene.init for each frame of the clip. The fonts must be loaded.
   */
  async warm(draw: CanvasDraw): Promise<Set<unknown>> {
    const shown = this.pictures(draw), before = this.kinds.size;
    for (const kind of this.frame) this.kinds.add(`${this.smooth} ${kind}`);
    if (this.kinds.size === before) return shown;
    if (!this.layer) throw new Error('Rehearsal.warm: it needs the layer of the scene');
    this.blank ??= await createImageBitmap(new ImageData(64, 64));
    this.stand ??= standIn(this.layer.ctx, this.blank);
    this.layer.clear();
    this.layer.ctx.save();
    draw(this.stand);
    this.layer.ctx.restore();
    // (without the upload, the next clear drops the drawing before Chrome draws it)
    this.layer.upload();
    return shown;
  }

  private add(what: string) {
    const s = this.state, line = what.startsWith('stroke'), style = line ? s.strokeStyle : s.fillStyle;
    const key = [what, s.globalCompositeOperation, (s.globalAlpha as number) < 1, s.turned, s.clipped, s.shadowColor !== '' && s.shadowColor !== 'transparent'];
    if (what === 'image') key.push(s.filter);
    // (a colour with an alpha has another program than an opaque one)
    else if (what !== 'clip') key.push(typeof style === 'string' ? style.length > 7 : JSON.stringify(style));
    if (line) key.push(s.lineCap, s.lineJoin, s.dash);
    if (what === 'fill' || what === 'stroke' || what === 'clip') {
      key.push(...[...this.path].flat());
      this.smooth = true;
    }
    this.frame.add(key.join(' '));
  }
}

/** `c`, with `blank` in place of each picture. */
function standIn(c: CanvasRenderingContext2D, blank: ImageBitmap): CanvasRenderingContext2D {
  const side = blank.width - 2 * INSET;
  const drawImage = (_: unknown, ...a: number[]) => {
    if (a.length === 8) c.drawImage(blank, INSET, INSET, side, side, a[4]!, a[5]!, a[6]!, a[7]!);
    else if (a.length === 4) c.drawImage(blank, a[0]!, a[1]!, a[2]!, a[3]!);
    else c.drawImage(blank, a[0]!, a[1]!);
  };
  return new Proxy(c, {
    get(o, k) {
      if (k === 'drawImage') return drawImage;
      const v: unknown = Reflect.get(o, k, o);
      return typeof v === 'function' ? v.bind(o) : v;
    },
    set: (o, k, v) => Reflect.set(o, k, v, o),
  });
}
