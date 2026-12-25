// Passes that repeat, on a software renderer (software.ts). A picture on twos, a page that waits, a print whose seed holds: the pass gets
// the same uniforms and the same textures as at its last draw, and would work out the same pixels. Here it does not draw. The engine knows
// what each render target holds by its stamp, a number that stays while the picture stays, and each pass keeps what it drew last.
//
// Every FSPass does this by itself. `Repeats.draw` does the same for code that fills a target in another way. What the renderer draws on
// its own (meshes, lines) always gives a new stamp. Code that writes to a target with raw GL calls must call `touch`.
import * as THREE from 'three';

/** Bytes that the kept pictures may hold together. Past it, the ones not used for the longest time go. */
const LIMIT = 384 * 2 ** 20;

interface Slot { sig: string; stamp: number; size: string; kept: THREE.WebGLRenderTarget | null; held: boolean; hits: number; used: number }
/** What one pass drew last, for each target that it draws into. */
export class Slots {
  readonly of = new WeakMap<THREE.WebGLRenderTarget, Slot>();
  readonly kept = new Set<Slot>();
}
interface Props { get(o: object): { __webglFramebuffer?: WebGLFramebuffer } }

let last = 0;
const stamps = new WeakMap<THREE.WebGLRenderTarget, number>();
/** `rt` has a new picture. */
export function touch(rt: THREE.WebGLRenderTarget | null) { if (rt) stamps.set(rt, ++last); }
/** What `rt` holds: two equal numbers are two equal pictures. */
function stampOf(rt: THREE.WebGLRenderTarget): number {
  if (!stamps.has(rt)) touch(rt);
  return stamps.get(rt)!;
}

const names = new WeakMap<object, number>();
function nameOf(o: object): number {
  let n = names.get(o);
  if (!n) names.set(o, (n = ++last));
  return n;
}

/** The value of a uniform as text, or null when it can change unseen. */
function valueText(v: unknown): string | null {
  if (typeof v !== 'object' || v === null) return typeof v === 'function' ? null : String(v);
  if (v instanceof THREE.Texture) {
    if (v instanceof THREE.VideoTexture || v instanceof THREE.ExternalTexture || v instanceof THREE.DepthTexture) return null;
    if (v.isRenderTargetTexture) return v.renderTarget ? `t${nameOf(v)}=${stampOf(v.renderTarget as THREE.WebGLRenderTarget)}` : null;
    return `t${nameOf(v)}:${v.version}:${v.source.version}`;
  }
  if ('toArray' in v) return (v as THREE.Vector4).toArray().join();
  if (Array.isArray(v) || ArrayBuffer.isView(v)) {
    const list: string[] = [];
    for (const x of v as unknown as Iterable<unknown>) {
      const s = valueText(x);
      if (s === null) return null;
      list.push(s);
    }
    return `[${list.join(';')}]`;
  }
  return null;
}

/** The uniforms as text, or null when one can change unseen. `skip`: names that start with it follow from the others. */
export function uniformText(uniforms: Record<string, THREE.IUniform>, skip?: string): string | null {
  let s = '';
  for (const k in uniforms) {
    if (skip && k.startsWith(skip)) continue;
    const v = valueText(uniforms[k]!.value);
    if (v === null) return null;
    s += `${k}=${v}|`;
  }
  return s;
}

/** The engine's record of what the targets hold. */
export class Repeats {
  /** False: every pass draws (a benchmark measures the draws). */
  on = true;
  private readonly slots = new Set<Slot>();
  private clock = 0;
  private readonly clears = new Map<string, number>();

  /** From now on, every draw and clear of `renderer` marks its target. */
  constructor(readonly renderer: THREE.WebGLRenderer) {
    const r = renderer, draw = r.renderBufferDirect, clear = r.clear, from = r.copyFramebufferToTexture, copy = r.copyTextureToTexture;
    r.renderBufferDirect = function (...a) { touch(r.getRenderTarget()); draw.apply(r, a); };
    r.clear = (color = true, depth = true, stencil = true) => {
      const rt = r.getRenderTarget();
      if (rt && color) {
        if (r.getScissorTest() || rt.scissorTest) touch(rt);
        else {
          const key = `${r.getClearColor(new THREE.Color()).toArray().join()},${r.getClearAlpha()}`;
          if (!this.clears.has(key)) this.clears.set(key, ++last);
          stamps.set(rt, this.clears.get(key)!);
        }
      }
      clear.call(r, color, depth, stencil);
    };
    r.copyFramebufferToTexture = function (...a) { touch(a[0].renderTarget as THREE.WebGLRenderTarget | null); from.apply(r, a); };
    r.copyTextureToTexture = function (...a) { touch(a[1].renderTarget as THREE.WebGLRenderTarget | null); copy.apply(r, a); };
  }

  /**
   * Fills `target` by `draw`, or with the picture that `draw` made there before when `sig` is the same text again. `sig` holds all that the
   * picture depends on. `over`: the draw keeps a part of what the target holds (it blends, or discards pixels). Null: always draws.
   */
  draw(mine: Slots, target: THREE.WebGLRenderTarget, sig: string | null, over: boolean, draw: () => void) {
    if (!this.on || sig === null || target.samples > 0 || target.textures.length > 1 || target.texture.generateMipmaps || target.width * target.height < 4096) return draw();
    if (over) sig += `over ${stampOf(target)}`;
    let s = mine.of.get(target);
    if (!s) mine.of.set(target, (s = { sig: '', stamp: 0, size: '', kept: null, held: false, hits: 0, used: 0 }));
    s.used = ++this.clock;
    const size = `${target.width}x${target.height}`, again = s.sig === sig && s.size === size;
    if (again && (s.held || stampOf(target) === s.stamp)) {
      s.hits++;
      if (stampOf(target) !== s.stamp) this.copy(s.kept!, target);
      this.renderer.setRenderTarget(target);
    } else {
      // keeps the picture when it is asked for a second time, or at once when the picture before it was
      const keep = again || s.hits > 0;
      if (!again) { s.stamp = ++last; s.held = false; s.hits = 0; }
      s.sig = sig;
      s.size = size;
      draw();
      if (keep) { this.keep(s, target); mine.kept.add(s); }
    }
    stamps.set(target, s.stamp);
  }

  private keep(s: Slot, from: THREE.WebGLRenderTarget) {
    if (s.kept && (s.kept.width !== from.width || s.kept.height !== from.height)) this.drop(s);
    const { type, format, internalFormat, colorSpace } = from.texture as THREE.Texture & { format: THREE.PixelFormat; colorSpace: THREE.ColorSpace };
    s.kept ??= new THREE.WebGLRenderTarget(from.width, from.height, { type, format, internalFormat, colorSpace, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.slots.add(s);
    this.copy(from, s.kept);
    this.renderer.setRenderTarget(from);
    s.held = true;
    let sum = 0;
    const bytes = (o: Slot) => o.kept!.width * o.kept!.height * (o.kept!.texture.type === THREE.FloatType ? 16 : o.kept!.texture.type === THREE.HalfFloatType ? 8 : 4);
    for (const o of this.slots) sum += bytes(o);
    for (const o of [...this.slots].sort((a, b) => a.used - b.used)) {
      if (sum <= LIMIT || o === s) break;
      sum -= bytes(o);
      this.drop(o);
    }
  }

  private drop(s: Slot) {
    s.kept?.dispose();
    s.kept = null;
    s.held = false;
    this.slots.delete(s);
  }

  /** Ends the kept pictures of a pass that goes. */
  forget(mine: Slots) {
    for (const s of mine.kept) this.drop(s);
    mine.kept.clear();
  }

  private copy(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) {
    const r = this.renderer, gl = r.getContext() as WebGL2RenderingContext, p = r.properties as Props;
    r.initRenderTarget(to);
    // (three binds the target, and turns the scissor test off with it)
    r.setRenderTarget(to);
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, p.get(from).__webglFramebuffer!);
    gl.blitFramebuffer(0, 0, to.width, to.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  }
}

let repeats: Repeats | null = null;
/** Engine: from now on the passes of `renderer` do not draw what they drew before. */
export function startRepeats(renderer: THREE.WebGLRenderer) { repeats = new Repeats(renderer); }
/** The record of `renderer`, or null: on a GPU, or for a renderer that is not the engine's. */
export function repeatsOf(renderer: THREE.WebGLRenderer): Repeats | null { return repeats?.renderer === renderer ? repeats : null; }
/** Ends the kept pictures of a pass that goes. */
export function forgetRepeats(mine: Slots) { repeats?.forget(mine); }
