// A view into pages of dots on the GPU: a zoom or a flight that no page can draw, because each dot of the page gets larger than a dot. A dot stays
// a hard square at each size, and it is averaged when it is smaller than a sample, so nothing flickers.
//   pageTexture   a page for the GPU, with its smaller sizes. `dotTexture` of `dotpage` is for a page that is shown as it is.
//   DOT_VIEW      the shader functions: put them before the shader of the view.
//   DotView       one pass over the full picture, with its pages.
// A page in more than one size is made on the CPU by `dotscale`.
import * as THREE from 'three';
import { LIGHT } from './dotlight';
import { FSPass } from './gl';
import type { SceneCtx } from './scene';

/** Shader functions of a view into a page of dots: `lookAt` and `look` read a page at a place with hard dots, `focus` goes from a rough drawing to
 *  a fine one, `steps` puts light in steps with a pattern, `toPage` and `toLight` change between the colours of a page and of the GPU. */
export const DOT_VIEW = /* glsl */ `/** The colour at point q in a drawing of size dots that lies at at.xy and is at.z wide, with its alpha. A dot that is larger than a sample is a hard square. */
vec4 lookAt(sampler2D page, vec3 at, vec2 size, vec2 q, float n) {
  vec2 p = (q - at.xy) * size.x / at.z; n *= size.x / at.z; p = floor(p) + 0.5 + (fract(p) - 0.5) * smoothstep(0.6, 1.2, n);
  return textureGrad(page, vec2(p.x, size.y - p.y) / size, vec2(n / size.x, 0.0), vec2(0.0, n / size.y));
}
/** The same for a drawing of 16 : 9 that is wide dots wide. */
vec3 look(sampler2D page, vec3 at, float wide, vec2 q, float n) { return lookAt(page, at, vec2(wide, wide * 0.5625), q, n).rgb; }
/** The place of a dot of the screen in the 4 x 4 pattern, 0 to 1. */
float bayer(vec2 d) { ivec2 c = ivec2(floor(d)) & 3; int n = 0; for (int i = 0; i < 2; i++) { int x = (c.x >> i) & 1, y = (c.y >> i) & 1; n += ((x ^ y) * 2 + y) << (2 * (1 - i)); } return (float(n) + 0.5) / 16.0; }
/** k (0 to 1) in steps, with dots between one step and the next one. */
float steps(float k, vec2 d) { return min(1.0, floor(k * ${LIGHT.toFixed(1)} + bayer(d)) / ${LIGHT.toFixed(1)}); }
/** A colour of the GPU as a colour of a page, and back. */
vec3 toPage(vec3 v) { return mix(v * 12.92, 1.055 * pow(v, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, v)); }
vec3 toLight(vec3 s) { return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }
/** A value from 0 to 1 for a dot, without a pattern. */
float grain(vec2 c) { vec3 p = fract(vec3(c.xyx) * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
/** How far a place is moved when k (0 to 1) of the fine drawing is there: the dots get loose, up to size, and then they are firm again. c is the fine dot. */
vec2 loose(vec2 c, float k, float size) { return (vec2(grain(c), grain(c + 71.7)) - 0.5) * size * 4.0 * k * (1.0 - k); }
/** True where the two drawings have the same colour. Nothing gets loose there, so an edge that both have stays firm. */
bool same(vec3 a, vec3 b) { vec3 e = abs(toPage(a) - toPage(b)); return max(e.r, max(e.g, e.b)) < 0.03; }
/** From the rough drawing to the fine one. Each fine dot c has its own time, half of it from an even pattern and half of it by chance, and goes over softly. */
vec3 focus(vec3 rough, vec3 fine, float k, vec2 c) { float own = clamp((k * 1.6 - 0.5 * bayer(c) - 0.5 * grain(c + 13.1)) / 0.6, 0.0, 1.0); return own <= 0.0 ? rough : own >= 1.0 ? fine : toLight(mix(toPage(rough), toPage(fine), own)); }
`;

/** One pass over the full picture: its shader, its pages (they are uniforms too), its other uniforms, and the picture that it makes. `dots`: the
 *  picture has this many dots, each a hard square. Without it, it is as large as the video. */
export class DotView<P extends Record<string, THREE.Texture>> {
  private readonly out: THREE.WebGLRenderTarget;
  private readonly pass: FSPass;
  constructor(private readonly ctx: Pick<SceneCtx, 'renderer' | 'W' | 'H'>, frag: string, readonly pages: P, more: Record<string, unknown>, dots?: readonly [w: number, h: number]) {
    this.out = new THREE.WebGLRenderTarget(dots?.[0] ?? ctx.W, dots?.[1] ?? ctx.H, { type: THREE.HalfFloatType, depthBuffer: false, ...(dots && { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) });
    this.pass = new FSPass(frag, Object.fromEntries(Object.entries({ ...pages, ...more }).map(([n, value]) => [n, { value }])));
    this.pass.warm(ctx.renderer);
  }
  /** Draws with these uniforms, and gives the picture. A list goes into the vector that is there. */
  draw(now: Record<string, unknown>): THREE.Texture {
    for (const [n, v] of Object.entries(now)) {
      const u = this.pass.u[n]!;
      if (Array.isArray(v) && u.value?.set) u.value.set(...v);
      else u.value = v;
    }
    this.pass.render(this.ctx.renderer, this.out);
    return this.out.texture;
  }
  /** Frees the picture, the shader and the pages. */
  dispose(): void {
    for (const t of Object.values(this.pages)) t.dispose();
    this.out.dispose();
    this.pass.dispose();
  }
}

/** The dots of a page as a texture for a view, the first row on top. Set `needsUpdate` after each change of the dots. With `drawn` false it is not a
 *  drawing: its values stay as they are, and it has no smaller sizes. */
export function pageTexture(dots: Uint32Array, w: number, h: number, drawn = true): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(dots.buffer, dots.byteOffset, dots.byteLength), w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  if (drawn) t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = drawn ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = drawn;
  t.needsUpdate = true;
  return t;
}
