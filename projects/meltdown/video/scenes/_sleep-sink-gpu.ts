// The houses and the tunnel of chorus 1 in "Sleep" (_sleep-sink.ts) in half dots, on the GPU. They move and turn slowly, and with whole dots their edges jitter
// (the director). The drawing is the same one as on the page: the sheets of houses and the wall of the tunnel, by the way round and the way down. All that is in front of it
// comes from the half dots of the page (`HalfDots`), where 0 is empty.
import * as THREE from 'three';
import type { SceneCtx } from '@pve/engine/scene';
import { H, W } from './_hand';
import { DOT_VIEW, DotView } from '@pve/engine/dotview';
import { H2, W2 } from './_hand';

/** What the view is at a time. `flat` is the view from the side, before the turn. */
export interface Down { flat: boolean; /** The dots of the light: how far under the middle it is, and how wide the way round is. */ deep: number; wide: number; ways: readonly number[]; last: readonly number[]; go: number; spin: number; front: number; beat: number; zoom: number }
const FRAG = /* glsl */ `
uniform sampler2D uOver, uUnder, uS0, uS1, uS2, uB0, uB1, uB2, uTube; uniform vec3 uWay, uLast, uHigh; uniform vec4 uGo; uniform vec4 uView; uniform float uTW, uTH, uRound;
${DOT_VIEW}
vec4 sheet(int s, ivec2 c) { return s == 0 ? texelFetch(uS0, c, 0) : s == 1 ? texelFetch(uS1, c, 0) : texelFetch(uS2, c, 0); }
float below(int s, ivec2 c) { vec2 v = (s == 0 ? texelFetch(uB0, c, 0) : s == 1 ? texelFetch(uB1, c, 0) : texelFetch(uB2, c, 0)).rg; return floor(v.r * 255.0 + 0.5) + 256.0 * floor(v.g * 255.0 + 0.5); }
/** The colour at a place round and down: a house that hangs, near ones first, or the wall behind them, which comes out of the water. */
vec3 city(vec2 q, float up, vec3 under, vec2 dot0) {
  int X = int(mod(floor(q.x), uTW));
  for (int s = 2; s >= 0; s--) { if (uLast[s] < 0.0) continue; float R = floor(q.y + uWay[s]); ivec2 c = ivec2(X, int(mod(R, uHigh[s]))); vec4 v = sheet(s, c); if (v.a > 0.5 && R - below(s, c) <= uLast[s]) return v.rgb; }
  if (uView.w > 0.5) return under;
  float k = clamp((uGo.z - up) / 80.0, 0.0, 1.0) * 8.0, m = min(8.0, floor(k) + (fract(k) > bayer(dot0) ? 1.0 : 0.0)); if (m < 0.5) return under;
  vec3 wall = texelFetch(uTube, ivec2(int(mod(q.x - ${W / 2}.0 + uTW / 4.0 + uGo.y, uTW)), int(mod(up + uRound * log(uRound) - uGo.x, uTH))), 0).rgb; return mix(under, wall, m / 8.0);
}
vec3 hot(int i) { return i <= 0 ? vec3(28.0, 80.0, 168.0) / 255.0 : i == 1 ? vec3(60.0, 132.0, 220.0) / 255.0 : i == 2 ? vec3(124.0, 200.0, 252.0) / 255.0 : vec3(212.0, 244.0, 1.0 * 255.0) / 255.0; }
void main() {
  vec4 over = texelFetch(uOver, ivec2(gl_FragCoord.xy), 0); if (over.a > 0.5) { fragColor = vec4(over.rgb, 1.0); return; }
  vec2 at = vec2(gl_FragCoord.x, ${H2}.0 - gl_FragCoord.y) / 2.0, dot0 = floor(at); vec3 under = texelFetch(uUnder, ivec2(dot0), 0).rgb, c;
  if (uView.w > 0.5) c = city(at, 0.0, under, dot0);
  else {
    float deep = uView.x, wide = uView.y; vec2 d = vec2(at.x - ${W / 2}.0, at.y - ${H / 2}.0); float r = length(vec2(d.x, d.y - deep));
    // far from the light the numbers are large, so the way down comes from their difference
    float e = deep >= wide ? (d.x * d.x + d.y * d.y - 2.0 * d.y * deep) / (wide * wide) : r * r / (wide * wide) - 1.0, up = 0.5 * wide * (abs(e) < 0.02 ? e - e * e / 2.0 + e * e * e / 3.0 : log(max(1e-9, 1.0 + e))), a = wide * atan(d.x, deep - d.y);
    vec2 q = vec2(a + ${W / 2}.0, ${H / 2}.0 - up); float less = 0.5 * wide / max(r, 1.0);
    if (less < 1.05) c = city(q, up, under, dot0);
    else { // near the light a half dot covers more than one dot of the drawing. It takes the clear colour that is the most like all of them
      vec3 all[9], sum = vec3(0.0); float f = min(less, 6.0) / 3.0; for (int i = 0; i < 9; i++) { vec2 g = vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * f; all[i] = city(q + vec2(g.x, -g.y), up + g.y, under, dot0); sum += all[i]; }
      sum /= 9.0; float near = 9.0; for (int i = 0; i < 9; i++) { vec3 b = all[i] - sum; float n = dot(b, b); if (n < near) { near = n; c = all[i]; } }
    }
    // the light, in the pattern of whole dots, as on the page
    float far = length(dot0 + 0.5 - vec2(${W / 2}.0, ${H / 2}.0 + deep)) / uView.z, near = 4.3 - (far - 12.0 - uGo.w * 5.0) / 17.0;
    if (near >= 0.0) { int n = int(floor(near)) + (fract(near) > bayer(dot0) ? 1 : 0); if (n > 0) c = mix(c, hot(min(3, n - 1)), n == 1 ? 5.0 / 32.0 : n == 2 ? 13.0 / 32.0 : n == 3 ? 0.75 : 1.0); }
  }
  fragColor = vec4(toLight(c), 1.0);
}`;
const plain = (d: Uint8Array, w: number, h: number) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const bytes = (d: Uint32Array) => new Uint8Array(d.buffer, d.byteOffset, d.byteLength);

export class Below {
  /** The page behind the houses: the water with its beams. */
  readonly under = new Uint32Array(W * H);
  private readonly water = plain(bytes(this.under), W, H);
  private readonly pass: DotView<Record<string, THREE.Texture>>;
  constructor(ctx: SceneCtx, sheets: readonly { dots: Uint32Array; below: Uint16Array; high: number }[], tube: Uint32Array, wide: number, round: number) {
    const pages: Record<string, THREE.Texture> = { uUnder: this.water, uTube: plain(bytes(tube), wide, tube.length / wide) };
    sheets.forEach((s, i) => { pages[`uS${i}`] = plain(bytes(s.dots), wide, s.high); pages[`uB${i}`] = plain(bytes(Uint32Array.from(s.below)), wide, s.high); });
    this.pass = new DotView(ctx, FRAG, pages, { uOver: null, uWay: new THREE.Vector3(), uLast: new THREE.Vector3(), uHigh: new THREE.Vector3(...sheets.map((s) => s.high)), uGo: new THREE.Vector4(), uView: new THREE.Vector4(), uTW: wide, uTH: tube.length / wide, uRound: round }, [W2, H2]);
  }
  look(page: THREE.Texture, v: Down): THREE.Texture { this.water.needsUpdate = true; return this.pass.draw({ uOver: page, uWay: v.ways, uLast: v.last, uGo: [v.go, v.spin, v.front, v.beat], uView: [v.deep, v.wide, v.zoom, v.flat ? 1 : 0] }); }
  dispose() { this.pass.dispose(); }
}
