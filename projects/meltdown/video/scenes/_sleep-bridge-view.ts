// The one shot of the bridge of "Sleep" (_sleep-noise.ts): how the view goes back, and the GPU that shows the levels, one in the other:
//   clock    the wall with the clock, 480 x 270 dots, on a page of 960 x 540 half dots. It is 160 dots of the studio wide
//   studio   the set of a TV show, 320 x 256 dots, and its wall of clocks has 2 x 2 for each of them. It is the picture in the glass of the television, 55 dots of the beach wide
//   near     the beach round that television, 576 x 324 dots. It is 192 dots of the beach wide
//   beach    all of the beach, 520 x 276 dots
//   front    the page of the video: the two of them and the words, when they do not get smaller any more
// Clock and near are fine drawings of a part of the next level. The clock goes over into the studio in fine grain (`focus` in `@pve/engine/dotview`). From the
// studio on each step back has one drawing, and it changes in one frame where the view is fastest. Only the picture in the glass goes over in fine grain (the director), and the
// ground at the second step. The other televisions have one drawing for each distance: `sets`, 3 dots for one of the beach. All places are in dots of the beach.
import * as THREE from 'three';
import type { SceneCtx } from '@pve/engine/scene';
import { lerp } from '@pve/engine/util';
import { chords, struck } from './_midi';
import type { Part4 } from './_sleep-bridge-beach';
import { DOT_VIEW, DotView, pageTexture } from '@pve/engine/dotview';
import { BAR, H, W, clamp01, jolt, ramp, slam, soft, type Hand, type P2 } from './_sleep-kit';

// ---- the times ----------------------------------------------------------------------------------------------------------------
export const FROM = 186, CRASH = 187.63636, HOST = 193.45455, SET = 198.54545, SHORE = 201.45455, LAUGHS = 207.27273, OFF = 210.545, ALLEGRO = 210.90909, AGAIN = 222.54545, CUT = 234.18182;
/** The heavy snares: one in each bar, on its third beat. */
export const HEAVY: readonly number[] = Array.from({ length: 32 }, (_, i) => 188.36364 + i * BAR);
export const KICKS = struck('kick', FROM, CUT), AIR = chords('air2', CRASH, CUT);
export const passed = (list: readonly number[], t: number) => { let n = 0; while (n < list.length && list[n]! <= t + 1e-3) n++; return n; };
/** How strong the noise swells: up at once with each chord, and down when it ends. */
export function swell(t: number): number { const c = AIR.findLast((x) => x.at <= t); if (!c) return 0; const s = t - c.at, len = c.notes[0]!.len; return clamp01(s / 0.14) * (1 - 0.45 * soft(ramp(s, len * 0.35, len))); }
/** How strong the wind is, 0 to 1. There is none before the televisions are one. */
export const blow = (t: number): number => ramp(t, ALLEGRO, ALLEGRO + 0.3) * (0.22 + 0.78 * swell(t)) * lerp(0.72, 1, ramp(t, ALLEGRO, AGAIN));

// ---- where the levels lie --------------------------------------------------------------------------------------------------------------------
/** The beach is 0 to 320 wide when the two stand as normal sprites. Its page starts at BEACH. */
export const BEACH = { x: -100, y: -60, w: 520, h: 276 } as const, NEAR = { x: 22, y: 22, w: 192, h: 108, n: 3 } as const;
/** The glass of the television that the studio is in, and the studio. */
export const GLASS = { x: 66, y: 40, w: 55, h: 44 } as const, STUDIO = { w: 320, h: 256 } as const;
/** The clock in the studio, and the page of the clock with its middle at `at`. It has half dots, as the clock in the telescope before it, so the clock keeps its shape (the director). */
export const CLOCK = { x: 160, y: 78 } as const, FINE = { w: 960, h: 540, n: 6, at: [480, 250] } as const;
const inStudio = (x: number, y: number): P2 => [GLASS.x + (x * GLASS.w) / STUDIO.w, GLASS.y + (y * GLASS.w) / STUDIO.w], wide = (w: number) => (w * GLASS.w) / STUDIO.w;

// ---- how the view goes back ---------------------------------------------------------------------------------------------------------------------
/** One step back: it lands at `at` after `d` seconds, `w` dots wide with its middle at `c`, and then it drifts to `w2` and `c2` until the next step. */
interface Step { at: number; d: number; w: number; c: P2; w2: number; c2: P2 }
const dialView = inStudio(CLOCK.x, CLOCK.y + 10 / 3);
/** After AGAIN the two stay as large as they are, and the beach behind them goes on: round a point of the sand between them. */
const FEET: P2 = [162, 121], past = (w: number, low = 0): P2 => [FEET[0] + ((160 - FEET[0]) * w) / W, FEET[1] + ((90 - low - FEET[1]) * w) / W];
/** How many rows lower the two are on the page at first: the big television is low enough then for the words of the wind to be in the sky over it (the director: they were before it, and their wind was behind it). */
const LOW = 9;
const STEPS: readonly Step[] = [
  { at: CRASH, d: 0.01, w: wide(320 / 3), c: dialView, w2: wide(110), c2: dialView },
  { at: 189.81818, d: 0.26, w: wide(116), c: dialView, w2: wide(119), c2: dialView },
  { at: 191.27273, d: 0.26, w: wide(125), c: dialView, w2: wide(129), c2: inStudio(160, 82) },
  { at: HOST, d: 0.4, w: wide(264), c: inStudio(160, 118), w2: wide(300), c2: inStudio(160, 121) },
  { at: SET, d: 0.36, w: 124, c: [100, 72.4], w2: 130, c2: [101, 73] },
  { at: SHORE, d: 0.46, w: 242, c: [140, 83], w2: 251, c2: [142, 82] },
  { at: LAUGHS, d: 0.34, w: 266, c: [148, 74], w2: 271, c2: [149, 75] },
  { at: ALLEGRO, d: 0.36, w: 288, c: [153, 74.5], w2: 291, c2: [153.6, 75] },
  { at: 214.54545, d: 0.3, w: 298, c: [155, 76.4], w2: 301, c2: [156, 77] },
  { at: 218.90909, d: 0.3, w: 308, c: [157, 78.4], w2: 312, c2: [158, 79.2] },
  { at: AGAIN, d: 0.3, w: 320, c: past(320, LOW), w2: 328, c2: past(328, LOW) },
  { at: 226.18182, d: 0.3, w: 362, c: past(362), w2: 370, c2: past(370) },
  { at: 229.09091, d: 0.3, w: 404, c: past(404), w2: 412, c2: past(412) },
  { at: 232, d: 0.3, w: 448, c: past(448), w2: 460, c2: past(460) },
];
export interface View { x: number; y: number; w: number }
/** The middle of the view and its width. The size goes in even steps, and the middle follows it, so each way is straight. */
export function viewAt(t: number): View {
  const n = Math.max(0, STEPS.findLastIndex((s) => t >= s.at - s.d)), s = STEPS[n]!, next = STEPS[n + 1];
  const go = (a: number, ca: P2, b: number, cb: P2, u: number): View => { const w = a * (b / a) ** u, k = a === b ? u : (w - a) / (b - a); return { x: lerp(ca[0], cb[0], k), y: lerp(ca[1], cb[1], k), w }; };
  const v = t >= s.at ? go(s.w, s.c, s.w2, s.c2, ramp(t, s.at, next ? next.at - next.d : CUT)) : go(STEPS[n - 1]!.w2, STEPS[n - 1]!.c2, s.w, s.c, slam(t, s.at, s.d));
  return n && n < 10 ? { ...v, y: v.y - (jolt(t, s.at, n > 2 ? 2 : 1) * v.w) / W } : v;
}
/** True while the view is so near that all of it is in the glass of the television. */
export const inside = (v: View) => v.w <= 50;
/** A place of the beach in the picture at `t`. */
export const seenAt = (v: View, x: number, y: number): P2 => [160 + ((x - v.x) * W) / v.w, 90 + ((y - v.y) * W) / v.w];
/** How far down the page the two stand, when they do not get smaller any more. */
export const lowAt = (v: View) => Math.round(seenAt(v, FEET[0], FEET[1])[1]) - FEET[1];
/** How much of the fine drawings is there, 1 to 0: it goes in the step after them. */
export const clockIn = (t: number) => 1 - ramp(t, HOST - 0.34, HOST - 0.13);
/** The frames where a drawing changes: to the studio in the dots of the television, and to the beach. Both are where the view is fastest. */
export const TO_SET = SET - 0.14, TO_BEACH = SHORE - 0.18;
/** The part of the studio with the text of line 37, in its dots. */
export const LABEL = { x: 60, y: 155, w: 200, h: 38 } as const;
/** Where the first half of line 38 is in the sand, and how many dots its page has for one of the beach. */
export const WORDS = { x: 52, y: 93 - 4 / 3, w: 96, h: 16, n: 3, /** The same for its kana on the beach. */ few: 1.5 } as const;
/** The picture in the glass of the first television takes this long before and after each of them to go over, in fine grain. */
export const FUZZ = 0.1;
/** Which size of the studio is in the glass: 0 the large one, 1 and 2 are SIZES. */
const sizeIn = (t: number) => ramp(t, TO_SET - FUZZ, TO_SET + FUZZ) + ramp(t, TO_BEACH - FUZZ, TO_BEACH + FUZZ);
/** How much of the ground is that of the beach from far, 0 to 1. It goes over in fine grain, too, because its dither gets larger (the director). */
const sandIn = (t: number) => ramp(t, TO_BEACH - FUZZ, TO_BEACH + FUZZ);
/** The studio in the glass of the television: in the near picture, and on the beach. From STUDIO on, each has about 2/3 of the dots of the one before, so no change is large (the director). */
export const SIZES = [{ w: 220, h: 176 }, { w: 150, h: 120 }] as const;

// ---- pages that are larger than the page of the video ---------------------------------------------------------------------------------------------------
/** Draws a page of w x h dots in pieces, with `p` to draw on. It starts from `base`. Only the box is drawn: x0, y0 to x1, y1. */
export function paint(p: Hand, out: Uint32Array, w: number, h: number, base: Uint32Array | null, draw: (p: Hand) => void, box: readonly [number, number, number, number] = [0, 0, w, h]) {
  const x0 = Math.max(0, Math.floor(box[0])), y0 = Math.max(0, Math.floor(box[1])), x1 = Math.min(w, Math.ceil(box[2])), y1 = Math.min(h, Math.ceil(box[3]));
  for (let ty = y0; ty < y1; ty += H) for (let tx = x0; tx < x1; tx += W) {
    const a = Math.min(W, x1 - tx), b = Math.min(H, y1 - ty); if (base) for (let y = 0; y < b; y++) { const o = (ty + y) * w + tx; p.dots.set(base.subarray(o, o + a), y * W); }
    p.within(-tx, -ty, w, h, () => draw(p)); for (let y = 0; y < b; y++) out.set(p.dots.subarray(y * W, y * W + a), (ty + y) * w + tx);
  }
}

// ---- the GPU ------------------------------------------------------------------------------------------------------------------------------
const f = (n: number) => n.toFixed(5), v2 = (w: number) => `vec2(${f(w)}, ${f((w * STUDIO.h) / STUDIO.w)})`, v2w = ({ w, h }: { w: number; h: number }) => `vec2(${f(w)}, ${f(h)})`, v4 = (...n: number[]) => `vec4(${n.map(f).join()})`;
const FRAG = /* glsl */ `
uniform sampler2D uClock, uStudio, uNear, uBeach, uFront; uniform sampler2D uLow, uFar, uLabel2, uWords2; uniform float uSize; uniform sampler2D  uWords, uLabel; uniform vec3 uView; uniform vec4 uIn; uniform float uNearBy; uniform sampler2D uSets; uniform float uSand, uOpen; uniform bool uInside;
${DOT_VIEW}
const vec4 B = ${v4(BEACH.x, BEACH.y, BEACH.w, BEACH.h)}, S = ${v4(WORDS.x, WORDS.y, WORDS.w, WORDS.h)}, G = ${v4(GLASS.x, GLASS.y, GLASS.w, GLASS.h)}, N = ${v4(NEAR.x, NEAR.y, NEAR.w, NEAR.h)}, C = ${v4(CLOCK.x - FINE.at[0] / FINE.n, CLOCK.y - FINE.at[1] / FINE.n, FINE.w / FINE.n, FINE.h / FINE.n)};
bool in4(vec4 r, vec2 q) { vec2 p = q - r.xy; return p.x >= 0.0 && p.y >= 0.0 && p.x < r.z && p.y < r.w; }
/** The text of the desk over the picture c, as round as the glass. Its drawing is on page, and it is size dots large. */
vec3 label(sampler2D page, vec2 size, vec3 c, vec2 q, float n) {
  const vec4 T = ${v4(LABEL.x, LABEL.y, LABEL.w, LABEL.h)}; vec2 e = (q - G.xy) / G.zw * 2.0 - 1.0, p = (e * (1.0 - 0.06 * uIn.z * (1.0 - e.yx * e.yx)) * 0.5 + 0.5) * vec2(${f(STUDIO.w)}, ${f(STUDIO.h)});
  if (!in4(T, p)) return c; vec4 s = lookAt(page, T.xyz, size, p, n * ${f(STUDIO.w / GLASS.w)}); return c * (1.0 - s.a) + s.rgb;
}
/** The large studio in the glass at the place q of the beach. uIn.z (0 to 1) is how much it is a tube: it is round, and it has lines. */
vec3 large(vec2 q, float n) {
  vec2 e = (q - G.xy) / G.zw * 2.0 - 1.0, r = e * (1.0 - 0.06 * uIn.z * (1.0 - e.yx * e.yx)), size = vec2(${f(STUDIO.w)}, ${f(STUDIO.h)}), p = (r * 0.5 + 0.5) * size; float m = n * size.x / G.z; vec3 c = lookAt(uStudio, vec3(0.0, 0.0, size.x), size * 2.0, p, m).rgb;
  // it goes over at the edge of its page first, because there is nothing after it
  if (uIn.x > 0.0 && in4(C, p)) { vec2 d = floor((p - C.xy) * ${f(FINE.n / 2)}); vec2 b = min(p - C.xy, C.xy + C.zw - p); float k = clamp(1.0 - (1.0 - uIn.x) * (2.5 - 1.5 * smoothstep(0.0, 20.0, min(b.x, b.y))), 0.0, 1.0); vec3 fine = look(uClock, C.xyz, ${f(FINE.w)}, p, m); c = same(c, fine) ? fine : focus(lookAt(uStudio, vec3(0.0, 0.0, size.x), size * 2.0, p + loose(d, k, 0.7), m).rgb, fine, k, d); }
  return c * (fract((q.y - G.y) * 1.5) < 0.36 ? 1.0 - 0.14 * uIn.z : 1.0);
}
/** The place q in the glass, as round as in the large studio, so nothing moves when the size changes. */
vec2 tube(vec2 q) { vec2 e = (q - G.xy) / G.zw * 2.0 - 1.0; return G.xy + (e * (1.0 - 0.06 * uIn.z * (1.0 - e.yx * e.yx)) * 0.5 + 0.5) * G.zw; }
vec3 middle(vec2 q, float n) { return label(uLabel, ${v2w(LABEL)}, lookAt(uLow, G.xyz, ${v2(SIZES[0].w * 2)}, tube(q), n).rgb, q, n); }
vec3 small(vec2 q, float n) { return label(uLabel2, ${v2w({ w: LABEL.w / 2, h: LABEL.h / 2 })}, lookAt(uFar, G.xyz, ${v2(SIZES[1].w)}, tube(q), n).rgb, q, n); }
/** sheenAt of _sleep-bridge-beach.ts. */
bool sheenAt(vec2 p, vec2 g) {
  const float R = 2.6; float s = min(g.x, g.y), m = s * 0.055 + 0.9, T = max(1.0, s * 0.055), a = m + R; if (p.x >= a && p.y >= a) return false;
  float u = p.x >= a ? (p.x - a) / (g.x * 0.32) : p.y >= a ? (p.y - a) / (g.y * 0.36) : 0.0, d = p.x >= a ? p.y - m : p.y >= a ? p.x - m : R - length(a - p);
  return d >= 0.0 && (u < 1.0 ? d < T * (1.0 - u * u) + 0.3 : p.x >= a && u > 1.2 && u < 1.42 && d < T * 0.7);
}
/** The picture in the glass. uSize goes from the large one (0) to the middle one (1) and to the small one (2). Only this picture goes over in fine grain,
 *  each dot in its own time: all the rest of the beach changes in one frame (the director). */
vec3 studio(vec2 q, float n) {
  vec2 v = (q - G.xy) / G.zw * 2.0 - 1.0, d = floor((q - G.xy) * ${f(SIZES[0].w / GLASS.w)}); vec3 c; float k = 1.0 - fract(uSize), one = ${f(GLASS.w / SIZES[0].w)};
  if (uSize <= 0.0) c = large(q, n); else if (uSize < 1.0) c = focus(middle(q + loose(d, k, one), n), large(q, n), k, d); else if (uSize <= 1.0) c = middle(q, n); else if (uSize < 2.0) c = focus(small(q + loose(d, k, one), n), middle(q, n), k, d); else c = small(q, n);
  // the light of the room lies on the glass. It is the same at each distance (the director)
  vec2 a = (floor((q - G.xy) * ${f(NEAR.n)}) + 0.5) / ${f(NEAR.n)}; bool sheen = sheenAt(a, G.zw);
  return c * (1.0 - 0.55 * uIn.z * smoothstep(0.55, 1.35, length(v * v))) + (sheen ? uIn.z * vec3(0.04, 0.05, 0.11) : vec3(0.0));
}
/** The televisions T before the ground s, and behind what has alpha there. */
vec3 before(vec4 s, vec4 T) { return s.rgb * (1.0 - (1.0 - s.a) * T.a) + (1.0 - s.a) * T.rgb; }
void main() {
  ivec2 at = ivec2(vUv * vec2(320.0, 180.0)); vec4 front = texelFetch(uFront, at, 0); if (front.a > 0.5) { fragColor = vec4(front.rgb, 1.0); return; }
  vec3 sum = vec3(0.0); float n = uView.z / 1920.0 * 0.5;
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0) + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0, q = uView.xy + (d - vec2(160.0, 90.0)) * uView.z / 320.0; vec3 c;
    // from near there is only the glass. The pages of the beach are not drawn then, and they still have what they had before
    if (uInside) { sum += studio(q, n); continue; }
    // (the page of the televisions has its first row at the top)
    // the ground: from near, from far, or on its way in fine grain. It starts at the edge of the near page, because there is nothing after it
    vec4 T = lookAt(uSets, B.xyz, B.zw * ${f(NEAR.n)}, vec2(q.x, 2.0 * B.y + B.w - q.y), n); vec2 e = abs((q - G.xy) / G.zw * 2.0 - 1.0) * G.zw * 0.5, r = max(e - G.zw * 0.5 + 3.0, 0.0); if (uOpen >= 0.4 && in4(G, q) && length(r) < 3.0 && e.y < G.w * 0.5 * uOpen) T.rgb += studio(q, n) * T.a;
    vec2 m = min(q - N.xy, N.xy + N.zw - q); float k = uSand <= 0.0 ? 1.0 : clamp(1.0 - uSand * (2.5 - 1.5 * smoothstep(0.0, 24.0, min(m.x, m.y))), 0.0, 1.0); if (!in4(N, q)) k = 0.0;
    if (k <= 0.0) c = before(lookAt(uBeach, B.xyz, B.zw, q, n), T); else { c = before(lookAt(uNear, N.xyz, N.zw * ${f(NEAR.n)}, q, n), T); if (k < 1.0) c = focus(before(lookAt(uBeach, B.xyz, B.zw, q, n), T), c, k, floor((q - N.xy) * ${f(NEAR.n)})); }
    if (uIn.y > 0.5 && in4(S, q)) { vec4 s = lookAt(uWords, S.xyz, S.zw * ${f(WORDS.n)}, q, n); c = c * (1.0 - s.a) + s.rgb; if (uNearBy < 0.5) { s = lookAt(uWords2, S.xyz, S.zw * ${f(WORDS.few)}, q, n); c = c * (1.0 - s.a) + s.rgb; } }
    float glow = uIn.w * pow(max(0.0, 1.0 - length(floor(d) - vec2(160.0, 100.0)) / 17.0), 1.4), g = steps(glow, d); if (g > 0.0) { vec3 s = toPage(c); c = toLight(s + vec3(1.0, 0.68, 0.36) * g * (1.0 - s)); }
    sum += c;
  }
  fragColor = vec4(sum / 4.0, 1.0);
}`;

/** The pages of the levels. `look` puts them together. `lamp` (0 to 1) is the light of the warm dot on what is behind it. */
export class Nest {
  readonly clock = new Uint32Array(FINE.w * FINE.h); readonly studio = new Uint32Array(STUDIO.w * STUDIO.h * 4); readonly near = new Uint32Array(NEAR.w * NEAR.h * NEAR.n * NEAR.n); readonly beach = new Uint32Array(BEACH.w * BEACH.h);
  /** All televisions, in the dots of the near page. */
  readonly sets = new Uint32Array(BEACH.w * BEACH.h * NEAR.n * NEAR.n);
  /** The studio in SIZES. The first one has 2 x 2 dots for each, for its wall of clocks. */
  readonly sizes = SIZES.map(({ w, h }, i) => new Uint32Array(w * h * (i ? 1 : 4)));
  readonly words = new Uint32Array(WORDS.w * WORDS.h * WORDS.n * WORDS.n);
  readonly label2 = new Uint32Array((LABEL.w * LABEL.h) / 4); readonly words2 = new Uint32Array(WORDS.w * WORDS.h * WORDS.few * WORDS.few);
  readonly label = new Uint32Array(LABEL.w * LABEL.h);
  private pages = { uLabel2: pageTexture(this.label2, LABEL.w / 2, LABEL.h / 2), uWords2: pageTexture(this.words2, WORDS.w * WORDS.few, WORDS.h * WORDS.few), uLabel: pageTexture(this.label, LABEL.w, LABEL.h), uWords: pageTexture(this.words, WORDS.w * WORDS.n, WORDS.h * WORDS.n), uLow: pageTexture(this.sizes[0]!, SIZES[0].w * 2, SIZES[0].h * 2), uFar: pageTexture(this.sizes[1]!, SIZES[1].w, SIZES[1].h), uClock: pageTexture(this.clock, FINE.w, FINE.h), uStudio: pageTexture(this.studio, STUDIO.w * 2, STUDIO.h * 2), uNear: pageTexture(this.near, NEAR.w * NEAR.n, NEAR.h * NEAR.n), uBeach: pageTexture(this.beach, BEACH.w, BEACH.h), uSets: pageTexture(this.sets, BEACH.w * NEAR.n, BEACH.h * NEAR.n) };
  /** The parts of `sets` that are new since the last picture, or null for all of it. Only they go to the GPU, because the page is large. */
  private fresh: Part4[] | null = null; private part = new THREE.DataTexture(new Uint8Array(this.sets.buffer), BEACH.w * NEAR.n, BEACH.h * NEAR.n, THREE.RGBAFormat, THREE.UnsignedByteType);
  changed(parts: Part4[] | null) { if (!parts) this.fresh = null; else this.fresh?.push(...parts); }
  private send(gl: THREE.WebGLRenderer) {
    const to = this.pages.uSets, { width, height } = to.image; if (!this.fresh) to.needsUpdate = true;
    else for (const [x0, y0, x1, y1] of this.fresh) { const a = Math.max(0, x0), b = Math.max(0, y0), c = Math.min(width, x1), d = Math.min(height, y1); if (c > a && d > b) gl.copyTextureToTexture(this.part, to, new THREE.Box2(new THREE.Vector2(a, b), new THREE.Vector2(c, d)), new THREE.Vector2(a, b)); }
    this.fresh = [];
  }
  private over: DotView<Nest['pages']>;
  constructor(private ctx: SceneCtx) {
    const s = this.pages.uSets; s.flipY = s.generateMipmaps = false; s.minFilter = THREE.LinearFilter;
    this.over = new DotView(ctx, FRAG, this.pages, { uFront: null, uView: new THREE.Vector3(), uIn: new THREE.Vector4(), uNearBy: 1, uSize: 0, uSand: 0, uOpen: 1, uInside: false });
  }
  look(front: THREE.Texture, t: number, lamp: number, drawn: { clock: boolean; studio: boolean; near: boolean; beach: boolean; sizes: readonly boolean[]; words: boolean; label: boolean; sets: boolean }, open: number): THREE.Texture {
    const v = viewAt(t), { pages } = this; if (drawn.clock) pages.uClock.needsUpdate = true; if (drawn.studio) pages.uStudio.needsUpdate = true; if (drawn.label) pages.uLabel.needsUpdate = true; if (drawn.words) pages.uWords.needsUpdate = true; if (drawn.sizes[0]) pages.uLow.needsUpdate = true; if (drawn.sizes[1]) pages.uFar.needsUpdate = true; if (drawn.sets) this.send(this.ctx.renderer); if (t > TO_BEACH - FUZZ) pages.uLabel2.needsUpdate = true; if (t >= TO_BEACH) pages.uWords2.needsUpdate = true; if (drawn.near) pages.uNear.needsUpdate = true; if (drawn.beach) pages.uBeach.needsUpdate = true;
    return this.over.draw({ uNearBy: t < TO_BEACH ? 1 : 0, uSize: sizeIn(t), uSand: sandIn(t), uOpen: open, uInside: inside(v), uFront: front, uView: [v.x, v.y, v.w], uIn: [clockIn(t), drawn.words ? 1 : 0, soft(ramp(v.w, 50, 95)), lamp] });
  }
  dispose() { this.over.dispose(); }
}
