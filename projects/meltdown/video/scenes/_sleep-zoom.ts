// "Sleep", 0:29.5 to 0:32.2: on the break of the drums (_sleep-fill.ts) the view rushes from the house to the calendar in her
// room and stops. Its picture is a dark city. The drums switch it on, and the view goes in: it is the first shot of the verse. The nearer the view is, the finer the drawing that the GPU takes. There are four:
//   the house      page of 320 x 180 dots
//   the same page  round her window, with 4 x 4 dots for one, its slants made smooth (`finer`)
//   her wall       drawn by hand, with 8 x 8 dots for one dot of the house, and each thing in the same place
//   the city       it lies in the picture of the calendar from the hit that switches it on. Until then the drums play the small picture
// The fine drawings come while the view is still far away and slow (FOCUS). The light comes last, in the dots of the screen, because dots that get
// larger are a chessboard.
import * as THREE from 'three';
import type { SceneCtx } from '@pve/engine/scene';
import { city } from './_sleep-city';
import { chords } from './_midi';
import { ON_WALL, small as onHouse } from './_sleep-house';
import { fillNear, goThrough, lightsOn, rushIn } from './_sleep-fill';
import { H, Hand, W, bar, jolt, ramp, type Kit, type P2 } from './_sleep-kit';
import { DOT_VIEW, DotView, pageTexture } from '@pve/engine/dotview';
import { finer } from '@pve/engine/dotscale';
import { LEFT, S, nearWall } from './_sleep-near-wall';

const BREAK = fillNear(bar(22));
/** The move starts on beat 2 of bar 21 and ends in the middle of the first beat of bar 23, on a chord of the piano. */
export const LEAVES = bar(21, 2), INSIDE = BREAK.there;
/** The fine drawings are there when the break starts, and the rush with it. */
const FOCUS = bar(22);
/** Her window on the page of the house: where the point (0, 0) of `herRoom` is. */
const ROOM: P2 = [116, 62];
/** Where a drawing lies: its corner and its width, in dots of the house. */
interface Place { x: number; y: number; w: number }
const FINE: Place = { x: 91, y: 34, w: 160 }, WALL: Place = { x: ROOM[0] + LEFT, y: ROOM[1], w: W / S }, PICTURE: Place = { x: ROOM[0] + ON_WALL.picture.x, y: ROOM[1] + ON_WALL.picture.y, w: ON_WALL.picture.w };

/** What a shot asks for: the middle of the view and its width, in dots of the page of the house. `lights` (0 to 5) is how much
 *  of the city in the picture is on, and `played` are the days whose cross the piano plays. */
export interface ZoomView { x: number; y: number; w: number; lights: number; played: readonly number[]; /** How much of the fine drawings is there, 0 to 1. */ fine: number }
/** The light on the page of the house (_sleep-piano.ts): its colour, and how strong it is as the alpha. It falls where that page has the alpha 0. */
export const halo = new Uint32Array(W * H);
/** How wide the view is when it stops. The picture of the calendar is half of it. */
const HOLD = 27;
/** The piano from bar 21 into the verse. In the rush the lamps of the neighbours go out of the picture, and the crosses on
 *  the calendar play in their place. Each note has two crosses, and each chord has others. */
const PLAYED = chords('piano', bar(21) - 0.02, INSIDE - 0.02).flatMap((c, n) => c.notes.map((q, i) => ({ at: q.at, len: q.len, days: [0, 1].map((e) => 1 + (((i * 2 + e) * 7 + n * 5) % 18)) })));
/** The days whose cross is lit at `t`. The piano is a cut sample, so a cross goes off dead at the end of its note. */
export const crossesAt = (t: number): number[] => PLAYED.filter((n) => t >= n.at - 0.004 && t < n.at - 0.004 + n.len).flatMap((n) => n.days);
/** The rush starts on beat 2 of bar 21, gets faster and faster, and is cut off on beat 3 of bar 22, the loud hit. It does not
 *  move while the drums switch the city on. From beat 4 the view goes into the picture. */
export function zoomAt(t: number): ZoomView {
  const w = W * (HOLD / W) ** rushIn(t, BREAK, LEAVES) * (PICTURE.w / HOLD) ** goThrough(t, BREAK), shake = (jolt(t, BREAK.stop, 3) * w) / W, k = (w - PICTURE.w) / (W - PICTURE.w), cx = PICTURE.x + PICTURE.w / 2, cy = PICTURE.y + (PICTURE.w * H) / W / 2; return { x: cx + (W / 2 - cx) * k, y: cy + (H / 2 - cy) * k - shake, w, lights: lightsOn(t, BREAK), played: crossesAt(t), fine: ramp(t, LEAVES, FOCUS) };
}

const xyw = (p: Place) => `vec3(${p.x.toFixed(4)}, ${p.y.toFixed(4)}, ${p.w.toFixed(4)})`;
const FRAG = /* glsl */ `
uniform sampler2D uHouse, uFine, uWall, uCity, uHalo; uniform vec3 uView; uniform vec2 uIn;
${DOT_VIEW}/** Light c.rgb, as strong as c.a, on a colour, as \`lighted\` of @pve/engine/dotlight. */
vec3 lighted(vec3 v, vec4 c, vec2 d) {
  float n = steps(c.a, d); if (n <= 0.0) return v; vec3 s = toPage(v); return toLight(s + c.rgb * n * (1.0 - s));
}
bool on(vec3 at, vec2 q) { vec2 p = (q - at.xy) / at.z; return p.x >= 0.0 && p.y >= 0.0 && p.x < 1.0 && p.y < 0.5625; }
void main() {
  vec3 sum = vec3(0.0); float n = uView.z / 1920.0 * 0.5;
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0) + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0, q = uView.xy + (d - vec2(160.0, 90.0)) * uView.z / 320.0;
    // the fine dot of her wall here, and the place in the rough drawing, which gets loose while the fine one comes
    float k = uIn.x; vec2 dotW = floor((q - vec2(${WALL.x.toFixed(1)}, ${WALL.y.toFixed(1)})) * ${S.toFixed(1)}), dotF = floor(q * 4.0); bool wall = on(${xyw(WALL)}, q), picture = on(${xyw(PICTURE)}, q), room = on(${xyw(FINE)}, q);
    vec3 house = vec3(0.0, 0.0, 320.0), c = look(uHouse, house, 320.0, q, n);
    // the drums play the small picture of the house. Then the city is there, on the hit
    if (picture) { if (uIn.y > 0.5) c = look(uCity, ${xyw(PICTURE)}, 320.0, q, n); }
    else if (wall) { vec3 fine = look(uWall, ${xyw(WALL)}, 320.0, q, n); c = same(c, fine) ? fine : focus(look(uHouse, house, 320.0, q + loose(dotW, k, 1.0), n), fine, k, dotW); }
    else if (room) c = focus(c, look(uFine, ${xyw(FINE)}, 640.0, q, n), k, dotF);
    // the light, in the dots of the screen
    ivec2 at = ivec2(floor(q)); at.y = 179 - at.y; vec2 mid = uView.xy + (floor(d) + 0.5 - vec2(160.0, 90.0)) * uView.z / 320.0;
    if (texelFetch(uHouse, at, 0).a < 0.5) c = lighted(c, textureLod(uHalo, vec2(mid.x / 320.0, 1.0 - mid.y / 180.0), 0.0), d);
    sum += c;
  }
  fragColor = vec4(sum / 4.0, 1.0);
}`;

/** The dark city in 13 x 7 dots, for the calendars on the page of the house. */
function thumb(p: Hand): number[] {
  const light = (v: number) => (v / 255) ** 2.2, back = (v: number) => Math.round(v ** (1 / 2.2) * 255), out: number[] = [], step = W / 13;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 13; i++) { let r = 0, g = 0, b = 0, n = 0; for (let y = Math.floor(j * step); y < Math.min(H, (j + 1) * step); y++) for (let x = Math.floor(i * step); x < (i + 1) * step && x < W; x++) { const v = p.dots[y * W + x]!; r += light(v & 255); g += light((v >> 8) & 255); b += light((v >> 16) & 255); n++; } out.push((0xff000000 | (back(b / n) << 16) | (back(g / n) << 8) | back(r / n)) >>> 0); }
  return out;
}

export class Zoom {
  private near = new Uint32Array((FINE.w * 2 * FINE.w * 2 * 9) / 16);
  private fine = new Uint32Array(this.near.length * 4);
  private crop = new Uint32Array(this.near.length / 4);
  private wall = new Hand();
  /** The crosses that play on the near wall now. */
  private now = '';
  private over: DotView<Record<'uHouse' | 'uFine' | 'uWall' | 'uCity' | 'uHalo', THREE.DataTexture>>;
  constructor(ctx: SceneCtx, private k: Kit) {
    nearWall(this.wall, []); city(k, k.b, LEAVES); onHouse.city = thumb(k.b);
    this.over = new DotView(ctx, FRAG, { uHouse: pageTexture(k.page.dots, W, H), uFine: pageTexture(this.fine, FINE.w * 4, (FINE.w * 9) / 4), uWall: pageTexture(this.wall.dots, W, H), uCity: pageTexture(k.b.dots, W, H), uHalo: pageTexture(halo, W, H, false) }, { uView: new THREE.Vector3(), uIn: new THREE.Vector2() });
  }
  look(v: ZoomView): THREE.Texture {
    const h = (FINE.w * 9) / 16, high = (v.w * 9) / 32, { pages } = this.over; pages.uHouse.needsUpdate = pages.uHalo.needsUpdate = true;
    // (the finer page still shows round her wall)
    if (v.fine > 0 && (v.x - v.w / 2 < WALL.x || v.x + v.w / 2 > WALL.x + WALL.w || v.y - high < WALL.y || v.y + high > WALL.y + (WALL.w * 9) / 16)) { for (let y = 0; y < h; y++) this.crop.set(this.k.page.dots.subarray((y + FINE.y) * W + FINE.x, (y + FINE.y) * W + FINE.x + FINE.w), y * FINE.w); finer(this.crop, FINE.w, h, this.near); finer(this.near, FINE.w * 2, h * 2, this.fine); pages.uFine.needsUpdate = true; }
    const now = v.played.join(); if (now !== this.now) { this.now = now; nearWall(this.wall, v.played); pages.uWall.needsUpdate = true; }
    if (v.lights) pages.uCity.needsUpdate = true; return this.over.draw({ uView: [v.x, v.y, v.w], uIn: [v.fine, v.lights ? 1 : 0] });
  }
  dispose() { this.over.dispose(); }
}
