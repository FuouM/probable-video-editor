// "Sleep", 4:53.5 to 5:14.9: how the view goes, and the GPU that shows the pages. The size of the view is one number for the whole part, from her bed
// to the round world and back into her room, and only the watch is a cut. A stab gives the view a push: it is the fastest on the stab, gets slow
// by itself, and goes on a little until the next one, so it never stops hard (the director: one long zoom, with no seams).
// All places are in units of the houses of the morning (_sleep-morning-house.ts). `s` is how many dots of the picture one unit has.
import * as THREE from 'three';
import type { SceneCtx } from '@pve/engine/scene';
import { fillNear } from './_sleep-fill';
import { DOT_VIEW, DotView, pageTexture } from '@pve/engine/dotview';
import { H, Hand, W, bayer, lerp, ramp, type P2 } from './_sleep-kit';
import { DotShrink } from '@pve/engine/dotscale';
import { HERS, windowOf, type Street, type StreetView } from './_sleep-morning-house';
import { GROUND, LEVELS, LIGHTHOUSE, NEAR, R, WHEEL, type Globe, type Spec } from './_sleep-world-globe';
import type { DotPage } from '@pve/engine/dotpage';

// ---- the view ---------------------------------------------------------------------------------------------------------------------
export const BREAK = fillNear(296), CRASH = 297.45455, HOUSE = 300.36364, TOWN = 301.81818, SEA = 303.27273, BALL = 306.18182, BACK = 307.63636, TOWN2 = 309.09091, HOUSE2 = 312, FLAT = 313.45455, INSIDE = 314.90909;
/** From here on the way back is another one: it goes past the neighbours. */
export const TURN = 306.9;
/** Her window, and the middle of its page: with s = 4 the page of her room is the whole picture. */
const [HX, HY] = windowOf(HERS); export const DOOR: P2 = [HX + 40, HY + 22.5];
/** A push of the view, 0 to 1. A third of it comes before the stab, faster and faster, and the rest after it, slower and slower. */
const EARLY = 0.24, SLOW = 5.6, REST = 1.3, FIRST = (0.7 * SLOW * EARLY) / 2.5;
export function push(t: number, at: number): number { const x = t - at; if (x <= -EARLY) return 0; if (x < 0) return (FIRST * (1 + x / EARLY) ** 2.5) / (FIRST + 0.7); return Math.min(1, (FIRST + (0.7 * (1 - Math.exp(-SLOW * x))) / (1 - Math.exp(-SLOW * REST))) / (FIRST + 0.7)); }
/** The way that the view goes by itself: back until the round world is there, and then in again. As the change of ln(s). */
const SPEED = 0.02, drift = (t: number) => { const T = 1.6, a = 306.1, u = ramp(t, a, a + T); return -SPEED * (t - 300) + 2 * SPEED * (T * (u ** 3 - u ** 4 / 2) + Math.max(0, t - a - T)); };
interface Stop { at: number; s: number; /** The time at which the view has just this size. */ mid: number }
const STOPS: readonly Stop[] = [{ at: HOUSE, s: 0.163, mid: 301.4 }, { at: TOWN, s: 0.0405, mid: 302.8 }, { at: SEA, s: 0.0127, mid: 304.7 }, { at: BALL, s: 0.00362, mid: 307 }, { at: BACK, s: 0.0072, mid: 308.5 }, { at: TOWN2, s: 0.0405, mid: 310.6 }, { at: HOUSE2, s: 0.163, mid: 313 }, { at: FLAT, s: 0.96, mid: 314.3 }];
/** How large the first room is when the view goes out through the window. */
const ROOM_S = 4.03, OPENED = ROOM_S * Math.exp(SPEED * 0.2);
const STEPS: readonly number[] = STOPS.map((q, i) => { const from = i ? STOPS[i - 1]! : null; return Math.log(q.s) - drift(q.mid) - (from ? Math.log(from.s) - drift(from.mid) : Math.log(OPENED) - drift(300.12)); });
/** ln(s) at the time `t`, from the crash on. In the room the view goes back faster, so that one feels that it leaves. */
function sizeAt(t: number): number {
  let z = Math.log(OPENED) + drift(t) - drift(300.12) + 0.13 * (1 - ramp(t, CRASH - 0.4, HOUSE - 0.2) ** 0.8); STOPS.forEach((q, i) => { z += STEPS[i]! * push(t, q.at); });
  if (t > FLAT) { const u = ramp(t, INSIDE - 0.52, INSIDE); z = lerp(z, Math.log(4), Math.min(1, u * u * (2.2 - 1.2 * u))); } return z;
}
/** A smooth way through points, for the ln of their first number. It does not go past a point and come back. */
export const PATH = (keys: readonly (readonly [s: number, x: number, y: number])[]) => {
  const z = keys.map((q) => Math.log(q[0])), slope = (n: 1 | 2) => { const d = z.slice(1).map((v, i) => (keys[i + 1]![n] - keys[i]![n]) / (v - z[i]!)); return z.map((_v, i) => (i === 0 ? d[0]! : i === z.length - 1 ? d[i - 1]! : d[i - 1]! * d[i]! <= 0 ? 0 : (2 * d[i - 1]! * d[i]!) / (d[i - 1]! + d[i]!))); }, m = [slope(1), slope(2)] as const;
  return (v: number): P2 => { const i = Math.max(0, Math.min(z.length - 2, z.findLastIndex((q) => v >= q))), h = z[i + 1]! - z[i]!, u = (v - z[i]!) / h, go = (n: 1 | 2) => { const a = keys[i]![n], b = keys[i + 1]![n], [c, d] = [m[n - 1]![i]! * h, m[n - 1]![i + 1]! * h]; if (u < 0) return a + m[n - 1]![i]! * (v - z[i]!); return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * c + (3 * u * u - 2 * u ** 3) * b + (u ** 3 - u * u) * d; }; return [go(1), go(2)]; };
};
/** Where the point DOOR is in the picture, for ln(s) from the round world to her room. The way back goes past the neighbours. */
const FAR_KEYS = [[0.00362, 158, 68], [0.0127, 152.7, 92], [0.0405, 137, 97], [0.163, 80, 113]] as const, OUT = PATH([...FAR_KEYS, [4, 160, 90]]), IN = PATH([...FAR_KEYS, [0.96, 38, 96], [4, 160, 90]]);
export interface View { x: number; y: number; s: number }
/** The point in the middle of the picture, and the size. */
export function viewAt(t: number): View {
  const z = sizeAt(t), s = Math.exp(z);
  if (s >= 4) { const k = ((4 * W) / s - 9.4) / (W - 9.4); return { x: HX + lerp(WATCH_XY[0], 160, k) / 4, y: HY + lerp(WATCH_XY[1], 90, k) / 4, s }; }
  const [x, y] = (t < TURN ? OUT : IN)(z); return { x: DOOR[0] + (160 - x) / s, y: DOOR[1] + (90 - y) / s, s };
}
/** The middle of the watch on the bed, in dots of her room. */
const WATCH_XY: P2 = [55.5, 118.5];
/** Where a point of the world is in the picture. */
export const seen = (v: View, x: number, y: number): P2 => [160 + (x - v.x) * v.s, 90 + (y - v.y) * v.s];
/** The place `x` units round the ball from her house and `d` units to the front, `up` units over the ground. */
export const onBall = (v: View, x: number, d: number, up = 0): P2 => { const a = x / R, far = R - d + (up * (R - d)) / R; return seen(v, GROUND.x + far * Math.sin(a), GROUND.y + R - far * Math.cos(a)); };
/** The middle of the ball in the picture, and its radius. */
export const ballIn = (v: View): { x: number; y: number; r: number } => { const [x, y] = seen(v, GROUND.x, GROUND.y + R); return { x, y, r: R * v.s }; };

const f = (n: number) => n.toFixed(6);

// ---- the houses, the city and the ball --------------------------------------------------------------------------------------------------------
/** Where a page of the ball lies: its corner and its width in units. */
const cornerOf = (q: Spec) => [GROUND.x - q.cx / q.s, GROUND.y + R - q.cy / q.s, q.w / q.s] as const;
/** The page for the size `s`, how much of the next one is there, 0 to 1, and its number. Each page is shown near to its own size, so its dots stay sharp
 *  (the director: the city was a bit blurry). The next one comes in the middle between the two. */
function levelAt(s: number): { n: number; k: number } { const z = -Math.log(s); for (let n = 0; n < LEVELS.length - 1; n++) { const m = -(Math.log(LEVELS[n]!.s) + Math.log(LEVELS[n + 1]!.s)) / 2; if (z < m + 0.17) return { n, k: ramp(z, m - 0.17, m + 0.17) }; } return { n: LEVELS.length - 2, k: 1 }; }
/** The place in units from the foot of a thing on the ball, as the pages have it (`stand`): `p` is a place of the world, and the result is to the right and up. */
const fromFoot = (name: string, { x, d }: { x: number; d: number }) => { const a = x / R, far = R - d, c = Math.cos(a), s = Math.sin(a); return `vec2 ${name}(vec2 p) { p -= vec2(${f(GROUND.x + far * s)}, ${f(GROUND.y + R - far * c)}); return vec2(p.x * ${f(c)} + p.y * ${f(s)}, (p.x * ${f(s)} - p.y * ${f(c)}) / ${f(far / R)}); }`; };
const FRAG = /* glsl */ `
uniform sampler2D uSky, uOver, uHouse, uBefore, uPage, uNext; uniform vec3 uView, uFrom, uShade, uPageAt, uNextAt; uniform vec2 uPageSize, uNextSize; uniform float uSun, uAir, uFar, uMix, uTurn; uniform vec2 uDoor, uLamp;
${DOT_VIEW}
${fromFoot('atWheel', WHEEL)}
${fromFoot('atLight', LIGHTHOUSE)}
/** The middle of the dot of the page that has the place q. */
vec2 dotOf(vec3 at, vec2 size, vec2 q) { float one = at.z / size.x; return (floor((q - at.xy) / one) + 0.5) * one + at.xy; }
/** The rim, the spokes and the cabins of the big wheel, in the dots of the page, so that the rim is a closed circle at every size. A cabin is two dots wide, one dot from far, and on the page of the whole world only the rim is there. */
vec4 turning(vec4 c, vec3 at, vec2 size, vec2 q) {
  float one = at.z / size.x, least = one > 100.0 ? one * 0.5 : one; vec2 p = atWheel(dotOf(at, size, q)) - vec2(0.0, ${f(WHEEL.hub)}); float r = length(p), part = ${f(Math.PI / 6)}; if (r > ${f(WHEEL.r + 160)}) return c; const float HIGH = 254.0 / 255.0; // (the mark of a thing that is high: _sleep-world-globe.ts)
  if (abs(r - ${f(WHEEL.r)}) < max(13.0, one * 0.56)) c = vec4(toLight(vec3(0.957, 0.565, 0.643)), HIGH); else if (one < 50.0 && abs(r - ${f(WHEEL.r * 0.86)}) < max(7.0, one * 0.5)) c = vec4(toLight(vec3(1.0, 0.816, 0.831)), 1.0);
  if (one > 150.0) return c;
  if (one < 50.0 && r > 56.0 && r < ${f(WHEEL.r - 20)}) { float a = (atan(p.y, p.x) - uTurn) / part; if (abs(sin((fract(a + 0.5) - 0.5) * part)) * r < max(5.5, one * 0.4)) c = vec4(toLight(vec3(0.973, 0.894, 0.925)), 1.0); }
  for (int i = 0; i < 12; i++) { float a = float(i) * part + uTurn; vec2 e = abs(p - vec2(cos(a), sin(a)) * ${f(WHEEL.r)} + vec2(0.0, 20.0)); if (e.x < max(60.0, least) && e.y < max(55.0, least)) { int n = i & 3; c = vec4(toLight(n == 0 ? vec3(0.424, 0.753, 0.863) : n == 1 ? vec3(1.0, 0.831, 0.376) : n == 2 ? vec3(0.957, 0.502, 0.424) : vec3(0.549, 0.816, 0.627)), HIGH); } }
  return c;
}
/** How much of the light of the lighthouse is at a place, 0 or 1 for a dot of the page: the lamp, and a beam that goes round, so from the side it gets long and short. */
float lamp(vec3 at, vec2 size, vec2 q) {
  float one = at.z / size.x; vec2 c = floor((q - at.xy) / one), p = atLight((c + 0.5) * one + at.xy) - vec2(0.0, ${f(LIGHTHOUSE.lamp)}); if (dot(p, p) > 2.6e6) return 0.0;
  float way = cos(uLamp.x), to = p.x * sign(way), wide = 1500.0 * abs(way), k = abs(p.y) < max(22.0 + to * 0.11, one * 0.5) && to > 0.0 && to < wide ? 0.95 * (1.0 - to / wide) : 0.0;
  return step(bayer(c), max(k, 1.1 - length(p) / (110.0 + 130.0 * max(0.0, sin(uLamp.x)))) * uLamp.y);
}
/** The drawing of the ball on a page, or nothing where the page ends. */
vec4 ball(sampler2D page, vec3 at, vec2 size, vec2 q, float n) { vec2 p = (q - at.xy) / at.z; return p.x < 0.0 || p.y < 0.0 || p.x >= 1.0 || p.y >= size.y / size.x ? vec4(0.0) : lookAt(page, at, size, q, n); }
/** From the drawing a to the drawing b, each small dot c in its own time. */
vec4 grains(vec4 a, vec4 b, float k, vec2 c) { float own = clamp((k * 1.6 - 0.5 * bayer(c) - 0.5 * grain(c + 13.1)) / 0.6, 0.0, 1.0); return mix(a, b, own); }
void main() {
  vec4 front = texelFetch(uOver, ivec2(vUv * vec2(320.0, 180.0)), 0); if (front.a > 0.5) { fragColor = vec4(front.rgb, 1.0); return; }
  float s = uView.z, n = 1.0 / s / 12.0; vec3 sum = vec3(0.0), house = texture(uHouse, vUv).rgb;
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0) + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0, q = uView.xy + (d - vec2(160.0, 90.0)) / s; vec3 sky = texture(uSky, vec2(d.x / 320.0, 1.0 - d.y / 180.0)).rgb; vec4 c = vec4(0.0);
    // (what stands before her house on the other streets does not get larger than twice its dots: her window is where both sizes meet)
    if (uFar < 1.0) { float g = min(s, 0.3); vec2 r = vec2(${f(DOOR[0])}, ${f(DOOR[1])}) + (d - uDoor) / g; c = ball(uBefore, vec3(${cornerOf(NEAR).map(f).join()}), vec2(${f(NEAR.w)}, ${f(NEAR.h)}), r, 1.0 / g / 12.0); }
    // the sun comes over the houses in the same line as in the drawing of her house. Then the night is on the side of the ball that is away from it
    float v = q.y - q.x * 0.25 + 312.0, sunny = step(bayer(d) * 46.0 * max(1.0, 0.163 / s), uSun - v); vec3 low = uShade, add = vec3(0.012, 0.008, 0.035);
    if (uFar < 1.0) { c.rgb = mix(c.rgb * low + add * c.a, c.rgb * vec3(1.05, 1.0, 0.93), sunny); c = vec4(c.rgb + house * (1.0 - c.a), 1.0); }
    if (uFar > 0.0) {
      vec4 a = uMix < 1.0 ? turning(ball(uPage, uPageAt, uPageSize, q, n * 0.6), uPageAt, uPageSize, q) : vec4(0.0); if (uMix > 0.0) a = grains(a, turning(ball(uNext, uNextAt, uNextSize, q, n * 0.6), uNextAt, uNextSize, q), uMix, floor((q - uPageAt.xy) * uPageSize.x / uPageAt.z));
      a.rgb = mix(a.rgb * low + add * a.a, a.rgb * vec3(1.05, 1.0, 0.93), sunny); c = uFar < 1.0 ? grains(c, a, uFar, floor(q * ${f(NEAR.s)})) : a;
    }
    // the shade of the ball, and the air at its edge, in the dots of the page: the edge of the drawing and of its light are one (the director: one was smooth, and the other one had dots)
    vec3 at = uMix < 0.5 ? uPageAt : uNextAt; vec2 size = uMix < 0.5 ? uPageSize : uNextSize, m = uFar < 1.0 ? q : dotOf(at, size, q), g = uFar < 1.0 ? d : (m - at.xy) * size.x / at.z, e = vec2(m.x - ${f(GROUND.x)}, ${f(GROUND.y + R)} - m.y) / ${f(R)}; float far = length(e); vec3 up = vec3(e, sqrt(max(0.0, 1.0 - far * far))); if (far > 1.0) up.xy /= far;
    float night = steps(0.86 * smoothstep(0.24, -0.34, dot(up, uFrom)), g); c.rgb = mix(c.rgb, c.rgb * vec3(0.24, 0.24, 0.52) + vec3(0.004, 0.005, 0.03) * c.a, night);
    // (the air lies on the ground. A mountain stands in front of it: with the air on its foot and not on its top it was cut in two)
    // (on a small page a dot of the edge can have its middle a little outside the circle)
    if (uAir > 0.0 && far <= 1.04 && !(c.a > 0.99 && c.a < 0.998)) { float k = steps(uAir * smoothstep(0.86, 1.02, far) * (1.0 - 0.8 * night) * (1.0 - 0.75 * smoothstep(0.55, 0.9, up.y)), g); c.rgb = mix(c.rgb, vec3(0.62, 0.84, 1.0) * c.a, k); }
    if (uFar > 0.0 && uLamp.y > 0.0) c = mix(c, vec4(toLight(vec3(1.0, 0.957, 0.69)), 1.0), 0.85 * uFar * (uMix < 0.5 ? lamp(uPageAt, uPageSize, q) : lamp(uNextAt, uNextSize, q)));
    sum += c.rgb + sky * (1.0 - c.a);
  }
  fragColor = vec4(sum / 4.0, 1.0);
}`;
/** The far houses behind her house, in the shade and in the sun, for each dot of the picture. They come in dots of the picture, and at half the size in a page of its own. */
interface Far { s: number; w: number; h: number; cx: number; cy: number; shade: Uint32Array; sunny: Uint32Array }
function farOf(p: DotPage): readonly Far[] {
  const tint = (dots: Uint32Array, f: readonly [number, number, number], add: readonly [number, number, number]) => { const seen = new Map<number, number>([[0, 0]]); return dots.map((v) => { let c = seen.get(v); if (c === undefined) { c = 0xff000000; for (let i = 0; i < 3; i++) { const q = (((v >> (i * 8)) & 255) / 255) ** 2.2 * f[i]! + add[i]!; c |= Math.min(255, Math.round(q ** (1 / 2.2) * 255)) << (i * 8); } seen.set(v, (c >>>= 0)); } return c; }); };
  const of = (dots: Uint32Array, w: number, h: number, n: number): Far => ({ s: NEAR.s / n, w, h, cx: NEAR.cx / n, cy: NEAR.cy / n, shade: tint(dots, [0.36, 0.3, 0.56], [0.012, 0.008, 0.035]), sunny: tint(dots, [1.05, 1, 0.93], [0, 0, 0]) }); return [of(p.dots, p.w, p.h, 1), of(new DotShrink(p.w, p.h, p.w / 2, p.h / 2).of(p.dots), p.w / 2, p.h / 2, 2)];
}
interface BallView { view: View; t: number; /** How far the sun has come down the houses. */ sun: number; band: number; /** Where the light comes from: right, up, to us. */ from: readonly [number, number, number]; air: number; open: number }
export class Ball {
  /** What is behind the houses, in dots of the picture. */
  readonly sky = new Hand(); private far: readonly Far[]; private none = new Hand(); private levels: readonly THREE.DataTexture[]; private skyTex = pageTexture(this.sky.dots, W, H); private noneTex = pageTexture(this.none.dots, W, H); private over: DotView<Record<string, THREE.DataTexture>>;
  constructor(ctx: SceneCtx, private street: Street, g: Globe) {
    for (const t of [this.skyTex, this.noneTex]) { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; }
    const of = (p: DotPage) => { const t = pageTexture(p.dots, p.w, p.h); ctx.renderer.initTexture(t); return t; }; this.far = farOf(g.back); const before = of(g.front); this.levels = g.levels.map(of);
    this.over = new DotView(ctx, FRAG, { uBefore: before }, { uSky: this.skyTex, uOver: null, uHouse: null, uView: new THREE.Vector3(), uFar: 0, uMix: 0, uPage: null, uNext: null, uPageAt: new THREE.Vector3(), uNextAt: new THREE.Vector3(), uPageSize: new THREE.Vector2(), uNextSize: new THREE.Vector2(), uFrom: new THREE.Vector3(), uShade: new THREE.Vector3(0.36, 0.3, 0.56), uSun: 0, uAir: 0, uTurn: 0, uLamp: new THREE.Vector2(), uDoor: new THREE.Vector2() });
  }
  /** The sky and the far houses go behind the houses of the morning. The far ones do not get larger than twice their dots: her window is where both sizes meet. */
  private behind(v: View, sun: number) {
    const to = this.street.sky.dots, g = Math.min(v.s, 0.3), page = this.far[g < 0.11 ? 1 : 0]!, k = page.s / g, [dx, dy] = seen(v, ...DOOR), x0 = (DOOR[0] - GROUND.x) * page.s + page.cx + (0.5 - dx) * k, y0 = (DOOR[1] - GROUND.y - R) * page.s + page.cy + (0.5 - dy) * k, wide = 46 * Math.max(1, 0.163 / v.s); to.set(this.sky.dots);
    for (let y = 0; y < H; y++) { const b = Math.floor(y0 + y * k); if (b < 0 || b >= page.h) continue; const q = v.y + (y + 0.5 - 90) / v.s + 312; for (let x = 0; x < W; x++) { const a = Math.floor(x0 + x * k); if (a < 0 || a >= page.w) continue; const i = b * page.w + a, c = page.sunny[i]!; if (c) to[y * W + x] = bayer(x, y) * wide <= sun - q + (v.x + (x + 0.5 - 160) / v.s) * 0.25 ? c : page.shade[i]!; } }
  }
  look(over: THREE.Texture, o: BallView): THREE.Texture {
    const { view: v, t } = o, far = ramp(-Math.log(v.s), -Math.log(0.085), -Math.log(0.05)), { n, k } = levelAt(v.s), a = LEVELS[n]!, b = LEVELS[n + 1]!; let house = this.noneTex as THREE.Texture;
    if (far < 1) {
      // when her house is all of the picture, nothing else is drawn
      const w: StreetView = { ...v, t, sun: o.sun, band: o.band, open: o.open, lamp: t < TOWN }, hw = 160 / v.s, hh = 90 / v.s; if (v.x - hw > 4 && v.x + hw < 1244 && v.y - hh > 2 && v.y + hh < 880) return this.street.over(over, w);
      this.behind(v, o.sun); house = this.street.over(this.noneTex, w);
    }
    this.skyTex.needsUpdate = true;
    return this.over.draw({ uHouse: house, uOver: over, uView: [v.x, v.y, v.s], uFar: far, uMix: k, uPage: this.levels[n]!, uNext: this.levels[n + 1]!, uPageAt: cornerOf(a), uNextAt: cornerOf(b), uPageSize: [a.w, a.h], uNextSize: [b.w, b.h], uFrom: new THREE.Vector3(...o.from).normalize(), uDoor: seen(v, ...DOOR), uSun: o.sun, uAir: o.air, uTurn: t * 0.35, uLamp: [t * 4.32, 1 - ramp(t, 306.5, 307)] });
  }
  dispose() { for (const p of [...this.levels, this.skyTex, this.noneTex]) p.dispose(); this.over.dispose(); }
}
