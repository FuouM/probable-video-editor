// GL plumbing on top of three.js: HDR render targets, fullscreen shader passes,
// a texture compositor and Canvas2D layers uploaded as textures.
import * as THREE from 'three';
import { GLSL_COMMON } from './glsl/common';
import { PrintFields } from './print-fields';
import { Bakes, splitBakes } from './bake';
import { Slots, forgetRepeats, repeatsOf, uniformText } from './repeat';
import { SCALE } from './scale';
import { softwareGl } from './software';

export { SCALE };
/** Logical canvas: scenes lay out in these px at every output scale. */
export const W = 1920;
export const H = 1080;
/** Physical (output) size: the logical canvas times SCALE (`?scale=2` → 3840x2160). */
export const PW = W * SCALE;
export const PH = H * SCALE;

/**
 * Supersampling shared across motion-blur sub-frames. Shaders that supersample internally with the
 * 4 rotated-grid taps (`rgss(k)`) take only tap `ssTap` when it is >= 0: the engine cycles the taps
 * over a frame's sub-frames (always a multiple of 4 of them), which averages to the same image for a
 * quarter of the shading cost. -1 (preview, single-sample stills): take all four.
 * Usage: `uniforms: { ssTap: SS_TAP }` and `${SS_TAP_GLSL}` in the shader, then
 * `for (int k = ssK0(); k < ssK1(); k++) col += shade(px + rgss(k)); col *= ssWeight();`
 */
export const SS_TAP: THREE.IUniform<number> = { value: -1 };
/** GLSL: the ssTap uniform, and loop bounds and weight for the taps this sub-frame takes. */
export const SS_TAP_GLSL = /* glsl */ `
uniform int ssTap;
int ssK0() { return ssTap < 0 ? 0 : ssTap; }
int ssK1() { return ssTap < 0 ? 4 : ssTap + 1; }
float ssWeight() { return ssTap < 0 ? 0.25 : 1.0; }`;

export { FRAME_SKEW } from './skew';

const RT_SCALE = new WeakMap<THREE.WebGLRenderTarget, number>();
/** Physical px per logical px of a render target made by makeRT (1 for other targets; SCALE for the canvas). */
export function rtScale(rt: THREE.WebGLRenderTarget | null) { return rt ? RT_SCALE.get(rt) ?? 1 : SCALE; }

/**
 * HDR render target. `w`,`h` are LOGICAL px: the target is allocated at w*SCALE x h*SCALE
 * (pass `pxScale: 1` for data-sized targets whose resolution must not follow the output scale).
 */
export function makeRT(w = W, h = H, opts: Partial<THREE.RenderTargetOptions> & { pxScale?: number } = {}) {
  const { pxScale = SCALE, ...o } = opts;
  const rt = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * pxScale)), Math.max(1, Math.round(h * pxScale)), {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    ...o,
  });
  RT_SCALE.set(rt, pxScale);
  return rt;
}

const FS_VERT = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

let fsGeom: THREE.BufferGeometry | null = null;
function fullscreenGeometry() {
  if (!fsGeom) {
    fsGeom = new THREE.BufferGeometry();
    fsGeom.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  }
  return fsGeom;
}

let warmRT: THREE.WebGLRenderTarget | null = null;
/** A target of 1 px for a draw that only makes programs ready at load (`FSPass.warm`). */
export function warmTarget(): THREE.WebGLRenderTarget {
  return (warmRT ??= new THREE.WebGLRenderTarget(1, 1));
}

let lightAllowed = false;
/** 1 while the heavy effects take their light form: a uniform of each pass that has one. */
const lightOn = { value: 0 };
let printFields: PrintFields | null = null;

/**
 * From now on, the heavy effects are made with a light form (print-fields.ts, jpeg-light.ts) next to the full one: much faster, and
 * nearly the same picture. `setLightEffects` picks between them. A player calls it before it makes an Engine. Without it the
 * effects have their full form only: exports and stills never call it.
 */
export function allowLightEffects() {
  lightAllowed = true;
}

/** True after `allowLightEffects`. */
export function hasLightEffects() { return lightAllowed; }

/** The heavy effects take their light form (true) or their full form from the next frame. No shader compiles. */
export function setLightEffects(on: boolean) {
  if (!lightAllowed) throw new Error('setLightEffects: call allowLightEffects before the Engine is made');
  lightOn.value = on ? 1 : 0;
}

/** True while the heavy effects take their light form. */
export function lightEffects() { return lightOn.value === 1; }

let newPasses: FSPass[] | null = null;
/** From now on, every new FSPass is kept in a list until `takePasses` (the engine compiles its passes and those of its scenes at load). */
export function collectPasses() {
  newPasses ??= [];
}
/** The passes made since `collectPasses`. Ends the collection. */
export function takePasses(): FSPass[] {
  const list = newPasses ?? [];
  newPasses = null;
  return list;
}

export type PassUniforms = Record<string, THREE.IUniform>;
/** New values of the uniforms of a pass by name: `{ t: f.t, uSize: [w, h] }`. A list goes into the vector or the array that is there. */
export type PassValues<U extends PassUniforms = PassUniforms> = { [K in keyof U]?: U[K]['value'] extends null ? unknown : U[K]['value'] | readonly number[] };

/**
 * A fullscreen fragment-shader pass. Write `frag` as the body of a GLSL ES 3.0 shader that
 * declares its own uniforms and `void main()` writing `fragColor`. `vUv` (0..1) is provided,
 * and GLSL_COMMON (noise, hashes, sdf, palette, hatch helpers) is prepended.
 * `draw(target, { t: f.t })` sets its uniforms and draws it.
 */
export class FSPass<U extends PassUniforms = PassUniforms> {
  mat: THREE.RawShaderMaterial;
  mesh: THREE.Mesh;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** The soft noise of the print look, when this pass can read it from textures (`allowLightEffects`). */
  private fields: PrintFields | null = null;
  /** The noise that stays, on a software renderer (bake.ts). */
  private bakes: Bakes | null = null;
  /** What it drew last (repeat.ts). */
  private readonly slots = new Slots();
  /** The pass can leave a pixel of its target as it was. */
  private readonly holes: boolean;
  constructor(frag: string, uniforms: U = {} as U, opts: { blending?: THREE.Blending; transparent?: boolean } = {}) {
    let common = GLSL_COMMON;
    this.holes = /\bdiscard\b/.test(frag);
    if (lightAllowed && frag.includes('PRINT_FIELDS') && uniforms.uSeed) {
      this.fields = printFields ??= new PrintFields();
      Object.assign(uniforms, this.fields.uniforms, { uPrintLight: lightOn });
      common = `#define PRINT_FIELDS\n${common}`;
    }
    if (softwareGl()) {
      common = `#define SOFT_GL\n${common}`;
      const split = splitBakes(frag);
      frag = split.frag;
      if (split.groups.length) this.bakes = new Bakes(split.groups, uniforms, { make: (f, u) => new FSPass(f, u), w: PW, h: PH });
    }
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: `precision highp float;\nin vec3 position;\n${FS_VERT}`,
      fragmentShader: `precision highp float;\nprecision highp int;\nin vec2 vUv;\nout vec4 fragColor;\n${common}\n${frag}`,
      uniforms,
      depthTest: false,
      depthWrite: false,
      blending: opts.blending ?? THREE.NoBlending,
      transparent: opts.transparent ?? false,
    });
    this.mesh = new THREE.Mesh(fullscreenGeometry(), this.mat);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    newPasses?.push(this);
  }
  get u() { return this.mat.uniforms; }
  /** Sets uniforms by name (`PassValues`). A name that the pass does not have is an error. */
  set(now: PassValues<U>): this {
    for (const [n, v] of Object.entries(now)) {
      const u = this.mat.uniforms[n];
      if (!u) throw new Error(`FSPass: no uniform '${n}' (it has ${Object.keys(this.mat.uniforms).join(', ') || 'none'})`);
      if (!Array.isArray(v) || !u.value?.set) u.value = v;
      else if (ArrayBuffer.isView(u.value)) (u.value as Float32Array).set(v);
      else u.value.set(...v);
    }
    return this;
  }
  /** Sets the uniforms `now` and draws the pass into `target` (null: the canvas) with the renderer of the engine. */
  draw(target: THREE.WebGLRenderTarget | null, now?: PassValues<U>) {
    if (now) this.set(now);
    this.render(engineRenderer(), target);
  }
  /** Draw the pass once into 1 px now (at load): its program is then ready, and its first render in playback does
   *  not stall on the compile and the link. The render target stays as it was. */
  warm(renderer: THREE.WebGLRenderer) {
    const keep = renderer.getRenderTarget();
    this.render(renderer, warmTarget());
    renderer.setRenderTarget(keep);
  }
  render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null, clear = false, scissor?: { x: number; y: number; w: number; h: number }) {
    const repeats = scissor || clear || !target || this.mat.depthTest || this.mat.depthWrite ? null : repeatsOf(renderer);
    if (!repeats) return this.paint(renderer, target, clear, scissor);
    // (a material property that a scene changed, such as the blending, is not in the text of the uniforms)
    const m = this.mat, text = uniformText(m.uniforms, '_bake');
    const sig = text === null ? null : `${m.version},${m.blending},${m.blendSrc},${m.blendDst},${m.blendSrcAlpha},${m.blendDstAlpha},${m.blendEquation},${m.blendEquationAlpha}|${text}`;
    repeats.draw(this.slots, target!, sig, this.holes || m.blending !== THREE.NoBlending, () => this.paint(renderer, target, clear));
  }
  private paint(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null, clear: boolean, scissor?: { x: number; y: number; w: number; h: number }) {
    // (the first draw makes the fields too, at load: so the change to the light form compiles nothing)
    if (this.fields && (lightOn.value || !this.fields.ready)) this.fields.update(renderer, this.u.uSeed!.value as number);
    // (light effects draw their own small fields of the boil)
    this.bakes?.update(renderer, target?.width ?? PW, target?.height ?? PH, this.fields && lightOn.value ? 'uSeed' : undefined);
    renderer.setRenderTarget(target);
    if (scissor) {
      renderer.setScissorTest(true);
      renderer.setScissor(scissor.x, scissor.y, scissor.w, scissor.h);
    }
    if (clear) renderer.clear();
    renderer.render(this.scene, this.cam);
    if (scissor) {
      renderer.setScissorTest(false);
    }
  }
  dispose() {
    this.mat.dispose();
    forgetRepeats(this.slots);
  }
}

/** FSPass body that copies texture `src` (uniform `src`). */
export const COPY_FRAG = /* glsl */ `uniform sampler2D src; void main(){ fragColor = texture(src, vUv); }`;

/**
 * FSPass body of a Compositor draw (`tex` through `uvXform`, `tint`, `premult`) scaled by `opacity`, a GLSL
 * float expression over the uniforms in `decl` (the Compositor: one opacity uniform).
 */
export function compositeFrag(decl = 'uniform float opacity;', opacity = 'opacity') {
  return /* glsl */ `
    uniform sampler2D tex; ${decl} uniform vec3 tint; uniform vec4 uvXform; uniform bool premult;
    void main() {
      vec2 uv = (vUv - 0.5) * uvXform.xy + 0.5 + uvXform.zw;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
      vec4 c = texture(tex, uv);
      c.rgb *= tint;
      if (premult) c.rgb *= c.a;
      fragColor = vec4(c.rgb, c.a) * ${opacity};
    }`;
}

export type BlendMode = 'normal' | 'add' | 'screen' | 'multiply' | 'max' | 'replace';

/** Draws a texture over a target with a blend mode, opacity, tint and optional UV transform. */
export class Compositor {
  private passes = new Map<BlendMode, FSPass>();
  private frag = compositeFrag();
  private get(mode: BlendMode) {
    let p = this.passes.get(mode);
    if (!p) {
      const u = { tex: { value: null }, opacity: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) }, uvXform: { value: new THREE.Vector4(1, 1, 0, 0) }, premult: { value: true } };
      p = new FSPass(this.frag, u, { blending: THREE.CustomBlending, transparent: true });
      const m = p.mat;
      m.blendEquation = THREE.AddEquation;
      if (mode === 'normal') { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; }
      if (mode === 'add') { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
      if (mode === 'screen') { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcColorFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
      if (mode === 'multiply') { m.blendSrc = THREE.DstColorFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
      if (mode === 'max') { m.blendEquation = THREE.MaxEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; }
      if (mode === 'replace') { m.blending = THREE.NoBlending; }
      this.passes.set(mode, p);
    }
    return p;
  }
  /**
   * uvScale >1 zooms out (texture appears smaller), offset shifts in UV units.
   * For 'multiply' the texture should be a white-background image (premult off).
   */
  draw(renderer: THREE.WebGLRenderer, tex: THREE.Texture, target: THREE.WebGLRenderTarget | null, o: { mode?: BlendMode; opacity?: number; tint?: [number, number, number]; scale?: [number, number]; offset?: [number, number]; premult?: boolean; scissor?: { x: number; y: number; w: number; h: number } } = {}) {
    const p = this.get(o.mode ?? 'normal');
    p.u.tex!.value = tex;
    p.u.opacity!.value = o.opacity ?? 1;
    (p.u.tint!.value as THREE.Vector3).set(...(o.tint ?? [1, 1, 1]));
    (p.u.uvXform!.value as THREE.Vector4).set(o.scale?.[0] ?? 1, o.scale?.[1] ?? 1, o.offset?.[0] ?? 0, o.offset?.[1] ?? 0);
    p.u.premult!.value = o.premult ?? o.mode !== 'multiply';
    p.render(renderer, target, false, o.scissor);
  }
  dispose() {
    for (const p of this.passes.values()) p.dispose();
    this.passes.clear();
  }
}

export interface GlitchOptions {
  /** Horizontal slice jitter displacement (0..1). */
  slice?: number;
  /** Chromatic aberration split in logical pixels (0..30). */
  rgb?: number;
  /** Number of horizontal glitch slice bands (default 24). */
  bands?: number;
  /** Random seed for per-frame jitter. */
  seed?: number;
  /** Scanline darkening (0..1). */
  scan?: number;
  /** Block corruption displacement (0..1). */
  blocks?: number;
}

/** Fullscreen digital glitch, slice displacement, and RGB split post-effect. */
export class GlitchPass {
  private pass = new FSPass(/* glsl */ `
    uniform sampler2D tex;
    uniform float uSlice, uRgb, uBands, uSeed, uScan, uBlocks;
    void main() {
      vec2 uv = vUv;
      float band = floor(uv.y * uBands);
      float on = step(0.55, hash12(vec2(band * 1.71, uSeed + 3.1)));
      uv.x += (hash12(vec2(band, uSeed)) - 0.5) * 0.24 * uSlice * on;
      vec2 bc = floor(uv * vec2(24.0, 14.0));
      float bo = step(1.0 - 0.18 * uBlocks, hash12(bc + uSeed * 1.3));
      uv += (vec2(hash12(bc + 7.0 + uSeed), hash12(bc + 11.0 + uSeed)) - 0.5) * 0.08 * bo * uBlocks;
      uv.x = fract(uv.x);
      float px = uRgb / 1920.0;
      vec3 col = vec3(texture(tex, uv + vec2(px, 0.0)).r, texture(tex, uv).g, texture(tex, uv - vec2(px, 0.0)).b);
      col *= 1.0 - uScan * 0.5 * step(0.5, fract(FRAG_PX.y / 3.0));
      fragColor = vec4(col, 1.0);
    }`, {
    tex: { value: null }, uSlice: { value: 0 }, uRgb: { value: 0 }, uBands: { value: 24 }, uSeed: { value: 0 },
    uScan: { value: 0 }, uBlocks: { value: 0 },
  });

  render(renderer: THREE.WebGLRenderer, src: THREE.Texture, target: THREE.WebGLRenderTarget | null, o: GlitchOptions = {}) {
    const u = this.pass.u;
    u.tex!.value = src;
    u.uSlice!.value = o.slice ?? 0;
    u.uRgb!.value = o.rgb ?? 0;
    u.uBands!.value = o.bands ?? 24;
    u.uSeed!.value = o.seed ?? 0;
    u.uScan!.value = o.scan ?? 0;
    u.uBlocks!.value = o.blocks ?? 0;
    this.pass.render(renderer, target);
  }

  dispose() {
    this.pass.mat.dispose();
  }
}

/**
 * Make a 2D context draw in logical px on a backing store `s` times larger: a base transform of
 * `s`, and setTransform/resetTransform/getTransform, shadowBlur/shadowOffsetX/Y and `filter` px
 * lengths (which ignore the CTM) patched to work in logical px. Text, lineWidth, letterSpacing and
 * dashes follow the CTM by themselves. getImageData/putImageData still work in backing-store px.
 */
export function scaleContext2D(c: CanvasRenderingContext2D, s: number) {
  if (s === 1) return c;
  const proto = CanvasRenderingContext2D.prototype;
  const setT = proto.setTransform as (this: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, e: number, f: number) => void;
  const getT = proto.getTransform;
  c.setTransform = function (this: CanvasRenderingContext2D, a?: number | DOMMatrix2DInit, b?: number, cc?: number, d?: number, e?: number, f?: number) {
    if (typeof a === 'number') return setT.call(this, a * s, b! * s, cc! * s, d! * s, e! * s, f! * s);
    const m = new DOMMatrix([(a?.a ?? a?.m11 ?? 1), (a?.b ?? a?.m12 ?? 0), (a?.c ?? a?.m21 ?? 0), (a?.d ?? a?.m22 ?? 1), (a?.e ?? a?.m41 ?? 0), (a?.f ?? a?.m42 ?? 0)]);
    return setT.call(this, m.a * s, m.b * s, m.c * s, m.d * s, m.e * s, m.f * s);
  } as CanvasRenderingContext2D['setTransform'];
  c.resetTransform = function (this: CanvasRenderingContext2D) { setT.call(this, s, 0, 0, s, 0, 0); };
  c.getTransform = function (this: CanvasRenderingContext2D) {
    const m = getT.call(this);
    return new DOMMatrix([m.a / s, m.b / s, m.c / s, m.d / s, m.e / s, m.f / s]);
  };
  for (const k of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY'] as const) {
    const d = Object.getOwnPropertyDescriptor(proto, k)!;
    Object.defineProperty(c, k, { configurable: true, get() { return d.get!.call(this) / s; }, set(v: number) { d.set!.call(this, v * s); } });
  }
  // Safari has no `filter`: there a scene sets a plain property that does nothing, as at scale 1
  const fd = Object.getOwnPropertyDescriptor(proto, 'filter');
  const px = (v: string, k: number) => v.replace(/(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)px/gi, (_, n: string) => `${+n * k}px`);
  if (fd) Object.defineProperty(c, 'filter', { configurable: true, get() { return px(fd.get!.call(this), 1 / s); }, set(v: string) { fd.set!.call(this, px(String(v), s)); } });
  setT.call(c, s, 0, 0, s, 0, 0);
  return c;
}

/** The drawing state of a 2D context, without its transform, its clip and its line dash. */
export const STATE_2D = [
  'fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign',
  'textBaseline', 'direction', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps',
  'textRendering', 'globalAlpha', 'globalCompositeOperation', 'imageSmoothingEnabled', 'imageSmoothingQuality',
  'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'filter',
] as const satisfies readonly (keyof CanvasRenderingContext2D)[];

/** The constants of the timer query extension of WebGL2. The queries themselves are `gl.createQuery` and `gl.beginQuery(TIME_ELAPSED_EXT, q)`. */
export interface TimerQueryExt { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
/** The extension that measures GPU time, or null. Chrome and Firefox name it differently (Firefox has it only with a preference, which the pve commands set). */
export const timerQueryExt = (gl: WebGL2RenderingContext): TimerQueryExt | null =>
  (gl.getExtension('EXT_disjoint_timer_query_webgl2') ?? gl.getExtension('EXT_disjoint_timer_query')) as TimerQueryExt | null;

/** Firefox judges a canvas from its tenth frame on. */
const RENEW = 8;
const drawnFrames = new WeakMap<CanvasRenderingContext2D, number>();

/**
 * Keeps the canvas of `c` on the GPU in Firefox: call it once a frame, before the canvas is cleared for a new picture (its
 * pixels, its transform, its clip and its saves can go). Firefox counts the paths and the texts that a canvas draws for the
 * first time. When most draws of a frame are such ones (a zoom, a figure that moves), the frame counts as slow, and after some
 * slow frames the canvas goes to the CPU for good, with each upload of it. A new backing store starts that count again.
 */
export function keepOnGpu(c: CanvasRenderingContext2D) {
  const n = (drawnFrames.get(c) ?? 0) + 1;
  drawnFrames.set(c, n % RENEW);
  if (n < RENEW) return;
  const cv = c.canvas, w = cv.width, dash = c.getLineDash();
  const state = STATE_2D.map((k) => c[k]);
  // (the same size again would keep the backing store)
  cv.width = w + 1;
  cv.width = w;
  STATE_2D.forEach((k, i) => Reflect.set(c, k, state[i]));
  c.setLineDash(dash);
}

let liveLayers = false;
/**
 * From now on, a `Layer2D` without the options `gpu` and `readback` is a `gpu` layer. The web player and the studio call it before they make
 * an Engine. The GPU rounds the edges of shapes and texts in its own way, so `pve render` and stills never call it.
 */
export function allowGpuLayers() {
  liveLayers = true;
}

/**
 * The transform of `c` to the px of its canvas, for a drawing that goes to a target of that size on the GPU. The
 * `getTransform` of a context that `scaleContext2D` scaled gives logical px: the same only at output scale 1.
 */
export function deviceTransform(c: CanvasRenderingContext2D): DOMMatrix {
  return CanvasRenderingContext2D.prototype.getTransform.call(c);
}

let layerRenderer: THREE.WebGLRenderer | null = null;
/** For Layer2D.drawTo of a layer that cannot go to its target in one pass. */
let layerComp: Compositor | null = null;
/** Engine: the renderer that `Layer2D` layers with `gpu: true` decode on. */
export function setLayerRenderer(r: THREE.WebGLRenderer) {
  layerRenderer = r;
}
/** The renderer of the engine, for a helper that draws on the GPU for a plain Canvas2D canvas. */
export function engineRenderer(): THREE.WebGLRenderer {
  if (!layerRenderer) throw new Error('engineRenderer: no engine yet (setLayerRenderer)');
  return layerRenderer;
}

/**
 * The decode of a `gpu` layer: canvas bytes (premultiplied, top row first, sRGB) to straight linear colour, or with
 * PREMUL to what an SRGB8_ALPHA8 texture of the premultiplied bytes gives (each byte decoded, alpha not divided).
 */
const LAYER_DECODE = /* glsl */ `
uniform sampler2D raw;
void main() {
  vec4 v = texture(raw, vec2(vUv.x, 1.0 - vUv.y));
#ifdef PREMUL
  vec3 c = v.rgb;
#else
  vec3 c = v.a > 0.0 ? clamp(v.rgb / v.a, 0.0, 1.0) : vec3(0.0);
#endif
  c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
#if defined(DIRECT) && !defined(PREMUL)
  c *= v.a;
#endif
  fragColor = vec4(c, v.a);
}`;

/**
 * A 1920x1080 (logical) Canvas2D surface uploaded as an sRGB texture (decoded to linear when sampled).
 * Draw in CSS pixels with origin top-left. Call `upload()` after drawing each frame.
 * The backing canvas is SCALE times larger (`canvas.width` = w*SCALE); the context is pre-scaled
 * (see scaleContext2D), so drawing code works in logical px at every output scale.
 *
 * Options (off by default):
 * - `gpu: true` (opt in): in a live browser (studio, web player) the canvas may raster on the GPU. It has no
 *   `willReadFrequently`, uploads as RGBA8 (premultiplied, top row first: the fast path) and `upload()` decodes it
 *   in a pass into a half-float target; `texture` is that target's texture: linear, straight alpha, the same
 *   orientation as before. Exports keep the software canvas (a Chrome flag). Do not read the canvas back
 *   (`getImageData`, or `drawImage` of it into a CPU canvas): on the GPU that stalls. Costs one 16 MB target.
 * - `premultiplied: true` (with `gpu`): the texture keeps the canvas's premultiplied colour, each sRGB byte decoded
 *   and alpha not divided, as an sRGB texture with `premultiplyAlpha` gives. Filtering then does not bleed the
 *   colour of transparent texels into edges; the shader divides by alpha itself.
 * - `readback: false`: only drops `willReadFrequently`, for a caller that uploads the canvas itself as RGBA8 (igaku's
 *   print sheet). Never sample `texture` of such a layer: a GPU canvas uploaded into SRGB8_ALPHA8 stalls the GPU.
 * - `gpu: false`: a software canvas in the web player too, where a layer without options is a `gpu` layer
 *   (`allowGpuLayers`). For a layer whose `texture` the scene sets up itself (`flipY`, `colorSpace`, `premultiplyAlpha`).
 */
export class Layer2D {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.Texture;
  /** The canvas may raster on the GPU. */
  private readonly live: boolean;
  private gpu: { raw: THREE.CanvasTexture; rt: THREE.WebGLRenderTarget; pass: FSPass; premultiplied: boolean; direct?: FSPass } | null = null;
  /** `scale`: backing px per drawing px (default SCALE; pass 1 for a deliberately low-res layer, e.g. a soft glow). */
  constructor(public w = W, public h = H, scale = SCALE, o: { gpu?: boolean; premultiplied?: boolean; readback?: boolean } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    const gpu = o.gpu ?? (liveLayers && o.readback === undefined);
    this.ctx = scaleContext2D(this.canvas.getContext('2d', { willReadFrequently: !gpu && (o.readback ?? true) })!, scale);
    this.live = gpu || o.readback === false;
    if (o.premultiplied && !gpu) throw new Error('Layer2D: premultiplied is an option of a gpu layer');
    if (gpu) {
      const raw = new THREE.CanvasTexture(this.canvas);
      raw.premultiplyAlpha = true;
      raw.flipY = false;
      raw.minFilter = THREE.NearestFilter;
      raw.magFilter = THREE.NearestFilter;
      raw.generateMipmaps = false;
      const rt = new THREE.WebGLRenderTarget(this.canvas.width, this.canvas.height, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.gpu = { raw, rt, pass: new FSPass((o.premultiplied ? '#define PREMUL\n' : '') + LAYER_DECODE, { raw: { value: raw } }), premultiplied: o.premultiplied === true };
      this.texture = rt.texture;
      return;
    }
    const tex = new THREE.CanvasTexture(this.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.flipY = true;
    this.texture = tex;
  }
  clear(color?: string) {
    const c = this.ctx;
    if (this.live) keepOnGpu(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.filter = 'none';
    c.shadowBlur = 0;
    if (color) { c.fillStyle = color; c.fillRect(0, 0, this.w, this.h); }
    else c.clearRect(0, 0, this.w, this.h);
  }
  upload() {
    const g = this.gpu;
    if (!g) {
      this.texture.needsUpdate = true;
      return this.texture;
    }
    if (!layerRenderer) throw new Error('Layer2D: a gpu layer needs the engine renderer (setLayerRenderer)');
    g.raw.needsUpdate = true;
    const prev = layerRenderer.getRenderTarget();
    g.pass.render(layerRenderer, g.rt);
    layerRenderer.setRenderTarget(prev);
    return this.texture;
  }
  /**
   * Draws the canvas over all of `out`, as `comp.draw(renderer, layer.upload(), out, { mode: 'replace' })` does, for a scene
   * that is this one layer. A `gpu` canvas of the size of `out` goes there in one pass, without the target of the layer
   * (16 MB at 1080p). It rounds to half floats once and not twice: a few hundred pixels of a frame differ by 1 level.
   */
  drawTo(out: THREE.WebGLRenderTarget) {
    if (!layerRenderer) throw new Error('Layer2D: drawTo needs the engine renderer (setLayerRenderer)');
    const g = this.gpu;
    if (g && out.width === this.canvas.width && out.height === this.canvas.height) {
      g.raw.needsUpdate = true;
      g.direct ??= new FSPass(`#define DIRECT\n${g.premultiplied ? '#define PREMUL\n' : ''}${LAYER_DECODE}`, { raw: { value: g.raw } });
      g.direct.render(layerRenderer, out);
      return;
    }
    (layerComp ??= new Compositor()).draw(layerRenderer, this.upload(), out, { mode: 'replace', premult: !g?.premultiplied });
  }
  dispose() {
    this.texture.dispose();
    if (this.gpu) {
      this.gpu.direct?.dispose();
      this.gpu.raw.dispose();
      this.gpu.rt.dispose();
      this.gpu.pass.dispose();
    }
  }
}

/**
 * A scaled Canvas2D and context for CPU-side rasterization. Backing size is `w * scale` x `h * scale`,
 * with context pre-scaled by `scale` and `{ willReadFrequently: true }` enabled. `readback: false` drops it: for a
 * helper canvas that only draws into a `gpu` Layer2D (a GPU canvas into a GPU canvas, no readback).
 */
export function makeCanvas(w = W, h = H, scale = SCALE, o: { readback?: boolean } = {}): { cv: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * scale);
  cv.height = Math.round(h * scale);
  const c = scaleContext2D(cv.getContext('2d', { willReadFrequently: o.readback ?? true })!, scale);
  return { cv, c };
}

/**
 * A texture of a picture that `draw` paints once on a new w x h canvas (device px, no scale), in sRGB colours. `o`
 * sets the anisotropy, the horizontal wrap, the repeat and the offset; three.js defaults stay for the rest.
 */
export function canvasTexture(
  w: number, h: number, draw: (c: CanvasRenderingContext2D) => void,
  o: { anisotropy?: number; wrapS?: THREE.Wrapping; repeat?: [number, number]; offset?: [number, number] } = {},
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (o.anisotropy !== undefined) tex.anisotropy = o.anisotropy;
  if (o.wrapS !== undefined) tex.wrapS = o.wrapS;
  if (o.repeat) tex.repeat.set(o.repeat[0], o.repeat[1]);
  if (o.offset) tex.offset.set(o.offset[0], o.offset[1]);
  return tex;
}

/** Clear a render target to a linear colour. */
export function clearRT(renderer: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget | null, rgb: [number, number, number] = [0, 0, 0], a = 1) {
  const prev = renderer.getClearColor(new THREE.Color()).clone();
  const prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(rt);
  renderer.setClearColor(new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace), a);
  renderer.clear(true, true, true);
  renderer.setClearColor(prev, prevA);
}

// ---------------------------------------------------------------- missing material

/** Default cells along the longest side of a mesh. */
export const MISSING_CELLS = 8;

const MAGENTA = 'vec3(1.0, 0.0, 1.0)';
const missingCache = new Map<string, THREE.MeshBasicMaterial>();

/**
 * Object-space unlit magenta and black (#ff00ff / #000000) checkerboard material.
 * Box-mapped along the dominant normal axis without requiring texture coordinates.
 */
export function missingMaterial(cell: number, side: THREE.Side = THREE.FrontSide): THREE.MeshBasicMaterial {
  if (!(cell > 0)) throw new Error(`missing: the cell size must be positive, got ${cell}`);
  const key = `${cell.toPrecision(5)}|${side}`;
  let m = missingCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ side, fog: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uMsCell = { value: cell };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMsP;\nvarying vec3 vMsN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMsP = position;\nvMsN = normal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uMsCell;\nvarying vec3 vMsP;\nvarying vec3 vMsN;')
        .replace('#include <color_fragment>', `
vec3 msA = abs(vMsN);
vec2 msUv = (msA.y >= msA.x && msA.y >= msA.z) ? vMsP.xz : (msA.x >= msA.z ? vMsP.zy : vMsP.xy);
vec2 msCell = floor(msUv / uMsCell);
diffuseColor.rgb = mod(msCell.x + msCell.y, 2.0) < 0.5 ? vec3(0.0) : ${MAGENTA};`);
    };
    m.customProgramCacheKey = () => 'pve-missing';
    missingCache.set(key, m);
  }
  return m;
}

const savedMaterials = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();
const boundsSize = new THREE.Vector3();

/** The cell size of a mesh: its longest object-space side over `MISSING_CELLS`. */
export function cellOfMesh(mesh: THREE.Mesh): number {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  g.boundingBox!.getSize(boundsSize);
  const longest = Math.max(boundsSize.x, boundsSize.y, boundsSize.z);
  if (!(longest > 0)) throw new Error('missing: a mesh with an empty geometry has no checker');
  return longest / MISSING_CELLS;
}

/**
 * Swaps the materials of every mesh under `root` for the missing-texture checker, or back to the
 * ones they had. Calling it again with the same `on` changes nothing. `cell` fixes the cell size of the whole group
 * (object-space units); by default each mesh gets 8 cells along its longest side.
 */
export function setMissing(root: THREE.Object3D, on: boolean, cell?: number) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (!on) {
      const m = savedMaterials.get(o);
      if (m) { o.material = m; savedMaterials.delete(o); }
      return;
    }
    if (savedMaterials.has(o)) return;
    savedMaterials.set(o, o.material);
    const first = Array.isArray(o.material) ? o.material[0] : o.material;
    const mm = missingMaterial(cell ?? cellOfMesh(o), first?.side ?? THREE.FrontSide);
    o.material = Array.isArray(o.material) ? o.material.map(() => mm) : mm;
  });
}

/** `setMissing` from time spans `[from, to)`: the object shows the checker while t is in a span. A pure function of t. */
export function missingAt(root: THREE.Object3D, spans: readonly (readonly [number, number])[], t: number, cell?: number) {
  setMissing(root, spans.some(([a, b]) => t >= a && t < b), cell);
}
