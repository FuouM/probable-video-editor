// Experiment: a clip as 2D Gaussian splats over time (fitted by video/splat-fit.ts, the picture model is described there),
// drawn on the GPU with a melt, a scatter and a way back. Each frame is a pure function of its uniforms.
//
// The splats are drawn as quads that add up in one target: colour times weight, and the weight. A second pass divides. So the
// order does not matter, nothing is sorted, and a splat that flies alone keeps its own flat colour.
import * as THREE from 'three';
import { FSPass, H, W, clearRT, makeRT } from '@pve/engine/gl';
import { GLSL_COMMON } from '@pve/engine/glsl/common';

interface SplatHead { n: number; frames: number; fps: number; w: number; h: number; ranges: { s: [number, number]; b: [number, number] } }

const REC = 11;

const VERT = /* glsl */ `
in vec3 position;
uniform highp sampler2D shape, paint;
uniform vec4 uView;           // clip px to logical px: scale, offset x, y
uniform float uFrom, uTo;     // clip frames: where a splat leaves, and where it lands
uniform float uMelt, uFly, uBack, uSize, uSeed;
uniform vec2 uCentre;         // of the blast, clip px
uniform vec2 uFrame;          // logical px of the target
out vec2 vQ;
flat out vec4 vC;
flat out float vB;

struct Splat { vec2 p; vec2 s; float a; float b; vec3 c; };

vec3 rgb8(float x) { return vec3(mod(x, 256.0), mod(floor(x / 256.0), 256.0), floor(x / 65536.0)) / 255.0; }

/** Slot i at a clip frame. Between two frames it moves on a line, but never over a jump. */
Splat at(int i, float f) {
  int last = textureSize(shape, 0).y - 1;
  f = clamp(f, 0.0, float(last));
  int k = int(floor(f)), k1 = min(k + 1, last);
  vec4 s0 = texelFetch(shape, ivec2(i, k), 0), s1 = texelFetch(shape, ivec2(i, k1), 0);
  vec4 p0 = texelFetch(paint, ivec2(i, k), 0), p1 = texelFetch(paint, ivec2(i, k1), 0);
  float u = p1.w > 0.5 ? 0.0 : f - float(k);
  float da = p1.x - p0.x;
  da -= 3.14159265 * floor(da / 3.14159265 + 0.5);
  vec4 s = mix(s0, s1, u);
  return Splat(s.xy, exp(s.zw), p0.x + da * u, mix(p0.y, p1.y, u), mix(rgb8(p0.z), rgb8(p1.z), u));
}

void main() {
  int i = gl_InstanceID;
  vec4 h = vec4(hash33(vec3(float(i), uSeed, 1.7)), hash12(vec2(float(i), uSeed + 9.0)));
  Splat A = at(i, uFrom), B = at(i, uTo);

  // each splat has its own start of the way back: the middle of the figure lands first
  float late = 0.45 * h.x + 0.2 * sat(length(B.p - uCentre) / 700.0);
  float r = sat((uBack - late * 0.6) / 0.6);
  r = r * r * (3.0 - 2.0 * r);

  float su = mix(A.s.x, B.s.x, r), sv = mix(A.s.y, B.s.y, r), b = mix(A.b, B.b, r);
  float turn = A.a, da = B.a - A.a;
  turn += (da - 3.14159265 * floor(da / 3.14159265 + 0.5)) * r;
  vec3 col = mix(A.c, B.c, r);

  // melt: every ellipse grows, so the sharp borders between neighbours turn soft, and columns run down
  float melt = uMelt * (1.0 - r);
  float column = pow(0.5 + 0.5 * snoise(vec2(A.p.x / 95.0 + 0.25 * snoise(vec2(A.p.y / 210.0, uSeed)), uSeed)), 2.0);
  float low = sat((A.p.y - 150.0) / 900.0);
  float sag = melt * melt * (20.0 + 420.0 * column * (0.35 + 0.65 * low) * (0.75 + 0.25 * h.y));
  vec2 pos = A.p + vec2(7.0 * melt * snoise(vec2(A.p.y / 60.0, uMelt * 1.5)), sag);
  float grow = 1.0 + 0.6 * melt;

  // scatter: a push away from the centre that air slows down, then a fall
  vec2 away = pos - uCentre;
  float dist = length(away) + 1.0;
  vec2 dir = normalize(away / dist + 0.9 * (h.yz - 0.5) + vec2(0.0, -0.12));
  float speed = (900.0 + 4200.0 * h.w * h.w) * (0.55 + 0.45 * exp(-dist / 420.0));
  float air = 5.5, slow = exp(-air * uFly);
  vec2 fly = dir * speed * (1.0 - slow) / air;
  fly += 90.0 * sat(uFly * 3.0) * vec2(snoise(pos / 260.0 + uFly * 0.8), snoise(pos.yx / 260.0 - uFly * 0.8));
  fly.y += 260.0 * uFly * uFly;
  float out01 = sat(uFly * 18.0) * (1.0 - r);

  // the way back is a curve: it turns around the centre while it closes in
  vec2 start = pos + fly, path = mix(start, B.p, r), side = vec2(-(B.p - start).y, (B.p - start).x);
  path += side * 0.28 * sin(3.14159265 * r) * step(1e-4, uFly);

  // a thin ink line becomes a bead (RESOLVE keeps the outline of the whole hard: a liquid, not a blur)
  float wet = melt * (1.0 - out01);
  su += 4.0 * wet; sv += 4.0 * wet;
  mat2 E = rot2(-turn) * mat2(su, 0.0, 0.0, sv);
  E *= grow * uSize;
  E = mat2(1.0, 0.0, 0.0, 1.0 + 2.2 * melt * column * (1.0 - out01)) * E;
  // in the air a splat is a hard mark, stretched along its way
  float streak = out01 * slow * speed / 900.0;
  mat2 along = mat2(dir, vec2(-dir.y, dir.x));
  E = along * mat2(1.0 + streak, 0.0, 0.0, 1.0) * transpose(along) * E;
  E = rot2(out01 * (h.x - 0.5) * 14.0 * uFly) * E;
  E *= 1.0 + 0.6 * out01;
  b = mix(b, max(b, 2.5), out01);

  // never thinner than the pixels: a sigma under half a pixel flickers
  float r0 = sqrt(max(0.0, 2.0 * (b + 5.5)));
  vC = vec4(col, 1.0);
  vB = b;
  vQ = position.xy * r0;
  vec2 px = (path + E * vQ) * uView.x + uView.yz;
  gl_Position = vec4(px.x / uFrame.x * 2.0 - 1.0, 1.0 - px.y / uFrame.y * 2.0, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
in vec2 vQ;
flat in vec4 vC;
flat in float vB;
out vec4 fragColor;
void main() {
  float w = exp(vB - 0.5 * dot(vQ, vQ));
  if (w < 0.004) discard;
  fragColor = vec4(vC.rgb * w, w) / 16.0; // many strong splats on one pixel stay under the largest half float
}`;

const RESOLVE = /* glsl */ `
uniform sampler2D sum;
uniform float uHard; // 1: the picture as fitted, more: a harder outline
void main() {
  vec4 s = texture(sum, vUv) * 16.0;
  float g = pow(s.a, uHard), a = g / (g + 1.0);
  fragColor = vec4(toLinear(s.rgb / max(s.a, 1e-5)) * a, a);
}`;

export interface SplatState {
  /** Clip seconds where the splats leave, and where they land. Without an effect: both the same time. */
  from: number;
  to?: number;
  /** 0..1: soft borders and running columns. */
  melt?: number;
  /** Seconds since the blast (0: no blast). */
  fly?: number;
  /** 0..1: the way back to the picture at `to`. */
  back?: number;
  /** Centre of the blast, clip px. */
  centre?: [number, number];
  /** 0..1: the part of the splats to draw, the large ones first. */
  part?: number;
  /** Zoom and offset in logical px: a clip px lands at p * zoom + offset. */
  zoom?: number;
  offset?: [number, number];
}

/** A fitted clip on the GPU. `render` gives its picture: linear colour, premultiplied alpha. */
export class SplatClip {
  readonly out = makeRT(W, H, { depthBuffer: false });
  private sum = makeRT(W, H, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private resolve = new FSPass(RESOLVE, { sum: { value: this.sum.texture }, uHard: { value: 1 } });

  private constructor(readonly head: SplatHead, private geo: THREE.InstancedBufferGeometry, private mat: THREE.RawShaderMaterial, private data: THREE.DataTexture[]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  static async load(url: string): Promise<SplatClip> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`splat clip ${url}: ${res.status}`);
    const file = new Uint8Array(await res.arrayBuffer()), nl = file.indexOf(10);
    const head = JSON.parse(new TextDecoder().decode(file.subarray(0, nl))) as SplatHead;
    const stream = new Blob([file.subarray(nl + 1)]).stream().pipeThrough(new DecompressionStream('gzip'));
    const q = new Uint8Array(await new Response(stream).arrayBuffer());
    const { n, frames, w, h, ranges } = head;
    // by field, slot and frame, each byte as the change from the frame before
    for (let o = 0; o < q.length; o += frames) for (let f = 1; f < frames; f++) q[o + f] = q[o + f]! + q[o + f - 1]!;
    const field = (c: number, i: number, f: number) => q[(c * n + i) * frames + f]!;
    // the large splats first, so that a part of them still covers the picture
    const area = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let f = 0; f < frames; f++) area[i]! += field(4, i, f) + field(5, i, f) + 0.5 * field(7, i, f);
    const order = [...area.keys()].sort((a, b) => area[b]! - area[a]!);
    const shape = new Float32Array(n * frames * 4), paint = new Float32Array(n * frames * 4);
    const span = (v: number, [a, b]: [number, number]) => a + (v / 255) * (b - a);
    for (let s = 0; s < n; s++) {
      const i = order[s]!;
      for (let f = 0; f < frames; f++) {
        const o = (f * n + s) * 4, b = field(7, i, f);
        shape[o] = (((field(0, i, f) + 256 * field(1, i, f)) / 65535) * 2 - 0.5) * w;
        shape[o + 1] = (((field(2, i, f) + 256 * field(3, i, f)) / 65535) * 2 - 0.5) * h;
        shape[o + 2] = span(field(4, i, f), ranges.s);
        shape[o + 3] = span(field(5, i, f), ranges.s);
        paint[o] = (field(6, i, f) / 256) * Math.PI;
        paint[o + 1] = span(b, ranges.b);
        paint[o + 2] = field(8, i, f) + 256 * field(9, i, f) + 65536 * field(10, i, f);
        paint[o + 3] = b & 1 ? 0 : 1;
      }
    }
    const data = [shape, paint].map((a) => {
      const t = new THREE.DataTexture(a, n, frames, THREE.RGBAFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    });
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.instanceCount = n;
    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      // the common functions that take derivatives are not used here, but they must compile
      vertexShader: `precision highp float;\nprecision highp int;\n#define dFdx(x) (x)\n#define dFdy(x) (x)\n#define fwidth(x) (x)\n${GLSL_COMMON}\n${VERT}`,
      fragmentShader: `precision highp float;\n${FRAG}`,
      uniforms: {
        shape: { value: data[0] }, paint: { value: data[1] }, uView: { value: new THREE.Vector4(1, 0, 0, 1) }, uFrame: { value: new THREE.Vector2(W, H) },
        uFrom: { value: 0 }, uTo: { value: 0 }, uMelt: { value: 0 }, uFly: { value: 0 }, uBack: { value: 0 }, uSize: { value: 1 }, uSeed: { value: 3 },
        uCentre: { value: new THREE.Vector2(w / 2, h / 2) },
      },
      depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    });
    return new SplatClip(head, geo, mat, data);
  }

  render(renderer: THREE.WebGLRenderer, s: SplatState): THREE.Texture {
    const u = this.mat.uniforms, { n, fps, w, h } = this.head, part = s.part ?? 1;
    u.uFrom!.value = s.from * fps;
    u.uTo!.value = (s.to ?? s.from) * fps;
    u.uMelt!.value = s.melt ?? 0;
    u.uFly!.value = s.fly ?? 0;
    u.uBack!.value = s.back ?? 0;
    (u.uCentre!.value as THREE.Vector2).set(...(s.centre ?? [w / 2, h / 2]));
    (u.uView!.value as THREE.Vector4).set(s.zoom ?? 1, ...(s.offset ?? [0, 0]), 1);
    // fewer splats: the ones that stay grow a little to close the gaps
    u.uSize!.value = part ** -0.12;
    this.geo.instanceCount = Math.max(1, Math.round(n * part));
    this.resolve.u.uHard!.value = 1 + 4 * (s.melt ?? 0) * Math.exp(-(s.fly ?? 0) * 20);
    clearRT(renderer, this.sum, [0, 0, 0], 0);
    renderer.setRenderTarget(this.sum);
    renderer.render(this.scene, this.cam);
    this.resolve.render(renderer, this.out);
    return this.out.texture;
  }

  dispose() {
    this.geo.dispose(); this.mat.dispose(); this.resolve.dispose(); this.sum.dispose(); this.out.dispose();
    for (const t of this.data) t.dispose();
  }
}
