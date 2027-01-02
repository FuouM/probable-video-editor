// "Sleep", 0:12.7 to 0:20.4: the camera goes back from the house of the climb, and the flats of the city are the title.
// The wall has no end. The GPU draws it at the full size of the picture from the dots of the flats, so a flat stays sharp
// at each size. The middle is the house of the climb, and round it are 240 flats that are all different. One flat is one
// cell: `CELLS` says for each drum which cells have light, and which cells are a letter.
import * as THREE from 'three';
import { DotView } from 'pve/engine/dotview';
import type { SceneCtx } from 'pve/engine/scene';
import { countUpTo } from 'pve/engine/util';
import { Hand, type P2, type Rows } from './_hand';
import { struck } from './_midi';
import type { Shot } from './_show';
import { FLOORS_OF_HOUSE, LIFT_FOOT, LIFT_FROM, LIFT_H, SLIT, STRIPS, STRIP_ACROSS, STRIP_DOWN, STRIP_H, STRIP_W, cityStrip, liftArt, liftUp, ownStrip } from './_sleep-house';
import { bar, hash, jolt, ramp, slam, type Kit } from './_sleep-kit';

export const PIANO = 19.63636, AWAY = bar(10) - 0.4;

// ---- the camera -----------------------------------------------------------------------------------------------------------
/** Where the camera is on a beat: how many dots wide a flat is, and the cell in the middle of the picture (column, row). */
interface Stop { at: number; w: number; x: number; y: number }
/** The corner of the title, in cells. The first letter stands round the house of the climb. */
const LEFT = -6, TOP = -6;
/** One step on each half bar, then one on each beat of the title, so that the new letter always fits. After the title the
 *  camera still goes back, until the piano has taken the wall away. */
const STOPS: readonly Stop[] = [
  { at: AWAY, w: 104, x: 1.5, y: 89 / 60 },
  ...Array.from({ length: 7 }, (_, i) => ({ at: bar(10, 1 + i * 2), w: 104 * (9.5 / 104) ** ((i + 1) / 7), x: 1.5 + ((i + 1) / 7) * 0.5, y: 89 / 60 + ((i + 1) / 7) * 0.5 })),
  { at: bar(13, 2), w: 7.2, x: LEFT + 17.5, y: 2 }, { at: bar(13, 3), w: 5.3, x: LEFT + 27, y: 2 }, { at: bar(13, 4), w: 4.2, x: LEFT + 36.7, y: 2 }, { at: bar(14), w: 4, x: LEFT + 36.7, y: TOP + 14 },
  { at: PIANO + 0.9, w: 3.3, x: LEFT + 36.7, y: TOP + 14 },
];
function camera(t: number) {
  let w = Math.log(104), { x, y } = STOPS[0]!, shake = 0;
  for (let i = 1; i < STOPS.length; i++) {
    const a = STOPS[i - 1]!, b = STOPS[i]!, last = i === STOPS.length - 1, u = i === 1 ? slam(t, b.at, 0.4) : last ? ramp(t, a.at, b.at) : 0.4 * slam(t, b.at, 0.34) + 0.6 * ramp(t, a.at, b.at);
    w += u * Math.log(b.w / a.w); x += u * (b.x - a.x); y += u * (b.y - a.y); if (!last) shake += jolt(t, b.at, 2);
  }
  // near, a flat has its true shape. Far away it is 4 x 3, for letters that are not too flat
  const width = Math.exp(w), far = Math.min(1, Math.log(104 / width) / Math.log(26)); return { x, y, w: width, h: width * (60 / 104 + (0.75 - 60 / 104) * far), shake, far };
}

// ---- the letters ----------------------------------------------------------------------------------------------------------
/** 炉心融解, flat by flat. The font has these four with thick strokes that fill their own holes at this size. */
export const TITLE: readonly Rows[] = [
  ['...#............', '...#...#########', '...#............', '.#.#.#..#######.', '.#.#.#..#.....#.', '.#.##...#.....#.', '#..#....#.....#.', '...#....#######.', '...#....#.......', '..#.#...#.......', '..#.#...#.......', '..#..#..#.......', '.#...#.#........', '.#.....#........', '#.....#.........', '.....#..........'],
  ['................', '......##........', '........##......', '..........#.....', '.....#..........', '.....#......#...', '.....#.......#..', '..#..#........#.', '..#..#........#.', '..#..#.........#', '.#...#.....#...#', '.#...#.....#....', '#....#.....#....', '.....##...##....', '......#####.....', '................'],
  ['#########....#...', '.............#...', '.#######.....#...', '.#.....#..#######', '.#.....#..#..#..#', '.#######..#..#..#', '..........#..#..#', '#########.#######', '#.#...#.#....#...', '#.#...#.#....#...', '#..#.#..#....#...', '#.#####.#....#.#.', '#...#...#....#.#.', '#...#...#....####', '#...#...#.####..#', '#......##.......#'],
  ['..#..............', '..#####..#######.', '.#...#.....#...#.', '#....#.....#...#.', '.#######..#....#.', '.#..#..#.#...##..', '.#..#..#.........', '.#######..#.#....', '.#..#..#..#.#....', '.#..#..#..######.', '.#######.#..#....', '.#..#..#....#....', '.#..#..#.########', '#...#..#....#....', '#...#..#....#....', '#.....##....#....'],
];
/** MELTDOWN, small under the four. */
export const MELTDOWN: readonly Rows[] = [['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'], ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], ['#....', '#....', '#....', '#....', '#....', '#....', '#####'], ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#']];
/** The four beats of bar 13 bring one letter each. The kick of bar 14 brings MELT, and its snare brings DOWN. */
const SUNG = [bar(13), bar(13, 2), bar(13, 3), bar(13, 4), bar(14), bar(14, 2)] as const;

// ---- the lamps ------------------------------------------------------------------------------------------------------------
const COLS = 128, ROWS = 96, COL0 = -32, ROW0 = -48;
/** Every kick and snare from the first step of the camera to the piano. */
const DRUMS: readonly number[] = [...new Set((['kick', 'snare'] as const).flatMap((d) => struck(d, bar(10) - 0.02, PIANO - 0.02)))].sort((a, b) => a - b).filter((at, i, all) => !i || at - all[i - 1]! > 0.02);
/** Four bytes for each cell: has light (255 when this drum touched the lamp, 200 when not), had light before, the letter
 *  (n * 10 for a flat of letter n, n * 10 + 5 for a flat next to it), and a random number. */
const cellsAt = (() => {
  const letter = new Uint8Array(COLS * ROWS), put = (rows: Rows, x0: number, y0: number, n: number) => rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') letter[(y0 + y - ROW0) * COLS + x0 + x - COL0] = n * 10; }));
  TITLE.forEach((rows, i) => put(rows, LEFT + i * 19, TOP, i + 1)); MELTDOWN.forEach((rows, i) => put(rows, LEFT + i * 10 - (i > 3 ? 1 : 0), TOP + 21, i > 3 ? 6 : 5));
  letter.forEach((n, i) => { if (n && n % 10 === 0) for (const d of [-1, 1, -COLS, COLS, 1 - COLS, 1 + COLS, -1 - COLS, COLS - 1]) if (!letter[i + d]) letter[i + d] = n + 5; });
  const memo = new Map<number, Uint8Array>();
  /** The cells after `n` drums. */
  return function cells(n: number): Uint8Array {
    let out = memo.get(n); if (out) return out; const old = n ? cells(n - 1) : null; out = new Uint8Array(COLS * ROWS * 4);
    // fewer and fewer lamps are on, down to one in four when the title comes
    const share = 1 - 0.75 * ramp(n, 0, 17);
    for (let i = 0; i < COLS * ROWS; i++) { const was = old ? old[i * 4]! > 0 : true, touched = n > 0 && hash(i, n, 211) < 0.3; out[i * 4] = touched ? (hash(i, n, 212) < share ? 255 : 0) : was ? 200 : 0; out[i * 4 + 1] = was ? 255 : 0; out[i * 4 + 2] = letter[i]!; out[i * 4 + 3] = Math.floor(hash(i, 213) * 255); }
    memo.set(n, out); return out;
  };
})();

// ---- the picture ----------------------------------------------------------------------------------------------------------
/** What a shot asks for: the wall at `t`. With `holes` the wall goes away round these dots of the page. */
export interface WallView { t: number; holes: readonly P2[] | null }
export const wallAt = (t: number, holes: readonly P2[] | null = null): WallView => ({ t, holes });

/** The row of the wall where the lowest floor of the climb is. */
const LOWEST = 4;
const FRAG = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uCity, uOwn; uniform sampler2D uPage, uCells, uLift;
uniform vec2 uMid, uCell; uniform float uUp, uShake, uFar, uAge, uT, uOpen; uniform float uSince[6]; uniform vec2 uHoles[8];
uniform vec3 uNight, uGold, uPale, uWhite;
/** How much of a dot of width w round x lies between a and b. */
float part(float x, float w, float a, float b) { return clamp((min(b, x + w * 0.5) - max(a, x - w * 0.5)) / w, 0.0, 1.0); }
/** The lift of house g at the dot q of its floor r. Each shaft has one lift in 12 floors, and that of the climb goes on as before. */
vec4 lift(int g, int r, vec2 q, vec2 dots) {
  float a = fract(sin(float(g) * 12.99) * 43758.5), b = fract(sin(float(g) * 78.23) * 24634.6), foot = g == 0 ? ${LOWEST * STRIP_H + LIFT_FROM}.0 - uUp : floor(a * 720.0 + (b < 0.5 ? 1.0 : -1.0) * (0.7 + 0.6 * a) * uUp);
  float v = mod(float(r) * ${STRIP_H}.0 + q.y - foot + 360.0, 720.0) - 360.0 + ${LIFT_FOOT}.0; vec2 w = max(dots * 0.5, vec2(0.001)), size = vec2(${SLIT[2]}.0, ${LIFT_H}.0);
  vec4 c = textureGrad(uLift, vec2(q.x - ${SLIT[0]}.0, v) / size, vec2(w.x / size.x, 0.0), vec2(0.0, w.y / size.y));
  c.a *= part(q.x, w.x, ${SLIT[0]}.0, ${SLIT[0] + SLIT[2]}.0) * part(q.y, w.y, ${SLIT[1]}.0, ${SLIT[1] + SLIT[3]}.0) * part(v, w.y, 0.0, size.y); return c;
}
vec3 wall(vec2 d, vec3 page) {
  vec2 w = (d - vec2(160.0, 90.0 + uShake)) / uCell + uMid; ivec2 c = ivec2(floor(w)); vec2 f = fract(w);
  vec4 s = texelFetch(uCells, c - ivec2(${COL0}, ${ROW0}), 0); int code = int(s.b * 255.0 + 0.5), n = code / 10 - 1; bool stroke = code > 0 && code - (n + 1) * 10 == 0;
  if (uOpen >= 0.0) { vec2 m = (vec2(c) + 0.5 - uMid) * uCell + vec2(160.0, 90.0); float near = 1e4; for (int i = 0; i < 8; i++) near = min(near, length((m - uHoles[i]) * vec2(1.0, 1.4))); if (uOpen > max(0.0, near - 26.0) / 520.0 + s.a * 0.1) return page; }
  // which strip, and which dot of it. Near, a dot is a hard square, and far away the GPU takes the mean of the dots
  int g = int(floor(float(c.x) / 3.0)), k = ${LOWEST} - c.y; vec2 dots = vec2(104.0, 60.0) / uCell / 6.0, q = vec2((float(c.x - g * 3) + f.x) * 104.0, f.y * 60.0);
  q = floor(q) + 0.5 + (fract(q) - 0.5) * smoothstep(0.6, 1.2, dots); vec2 uv = q / vec2(${STRIP_W}.0, ${STRIP_H}.0), dx = vec2(dots.x * 0.5 / ${STRIP_W}.0, 0.0), dy = vec2(0.0, dots.y * 0.5 / ${STRIP_H}.0);
  vec3 a; if (g == 0 && k >= 0 && k < ${FLOORS_OF_HOUSE}) a = textureGrad(uOwn, vec3(uv, float(k)), dx, dy).rgb;
  else { int strip = (${STRIP_DOWN} * c.y + ${STRIP_ACROSS} * g + ${STRIPS * 4096}) % ${STRIPS}; /* (% of a negative int is undefined in GLSL ES: OpenGL drew other rooms than D3D11) */ a = textureGrad(uCity, vec3(uv, float(strip * 2 + (int(floor(uT * 1.6 + s.a * 8.0)) & 1))), dx, dy).rgb; }
  // the lamp: a drum switches it, and a lamp that comes on is brighter for a moment
  float on = mix(s.g, step(0.5, s.r), smoothstep(0.0, 0.05, uAge)), hit = step(0.9, s.r) * exp(-uAge * 7.0), mine = n < 0 ? 0.0 : smoothstep(0.0, 0.06, uSince[n] - s.a * 0.05);
  if (n >= 0) on = mix(on, stroke ? 1.0 : 0.0, mine);
  float quiet = 1.0 - 0.6 * smoothstep(0.0, 1.2, uSince[0]) * (stroke ? 1.0 - mine : 1.0);
  vec3 dark = mix(a, uNight, 0.8), col = mix(dark, a * (1.0 + 0.8 * hit) * quiet, on);
  if (stroke) {
    float late = max(0.0, uSince[n]), k2 = smoothstep(0.45, 1.0, uFar), edge = step(f.x, 0.88) * step(f.y, 0.84);
    vec3 gold = mix(n > 3 ? uPale : uGold, uWhite, 0.85 * exp(-late * 4.0) + 0.3 * exp(-uAge * 7.0)); col = mix(col, mix(a * 1.5 + gold * 0.25, gold * edge, 0.35 + 0.6 * k2), mine);
  } else if (n >= 0) col = mix(col, dark * 0.5, mine);
  // the lift has its own lamp, so no drum switches it
  vec4 car = lift(g, c.y, q, dots); return mix(col, car.rgb * quiet, car.a * (1.0 - mine));
}
void main() {
  vec3 page = texture(uPage, vUv).rgb, sum = vec3(0.0); vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0);
  for (int i = 0; i < 4; i++) sum += wall(d + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0, page);
  fragColor = vec4(sum / 4.0, 1.0);
}`;

function strips(n: number): { dots: Uint32Array; tex: THREE.DataArrayTexture } {
  const dots = new Uint32Array(STRIP_W * STRIP_H * n), tex = new THREE.DataArrayTexture(new Uint8Array(dots.buffer), STRIP_W, STRIP_H, n);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; return { dots, tex };
}

/** The wall on the GPU. It is made at load, because its flats take a moment to draw. */
export class Wall {
  private city = strips(STRIPS * 2);
  private own = strips(FLOORS_OF_HOUSE);
  private lift = new THREE.DataTexture(new Uint8Array(liftArt(new Hand()).buffer), SLIT[2], LIFT_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  private cells = new THREE.DataTexture(new Uint8Array(COLS * ROWS * 4), COLS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
  private drawn: number[] = Array.from({ length: FLOORS_OF_HOUSE }, () => NaN);
  private drums = -1;
  private pass: DotView<Record<string, THREE.Texture>>;
  constructor(ctx: SceneCtx) {
    const a = new Hand(); for (let s = 0; s < STRIPS; s++) for (const second of [0, 1]) cityStrip(a, s, second === 1, this.city.dots, (s * 2 + second) * STRIP_W * STRIP_H);
    this.lift.colorSpace = THREE.SRGBColorSpace; this.lift.magFilter = THREE.LinearFilter; this.lift.minFilter = THREE.LinearMipmapLinearFilter; this.lift.generateMipmaps = true; this.lift.needsUpdate = true;
    this.city.tex.needsUpdate = true; ctx.renderer.initTexture(this.city.tex); for (let n = 0; n <= DRUMS.length; n++) cellsAt(n);
    this.pass = new DotView(ctx, FRAG, { uCity: this.city.tex, uOwn: this.own.tex, uCells: this.cells, uLift: this.lift }, {
      uPage: null, uUp: 0, uMid: new THREE.Vector2(), uCell: new THREE.Vector2(104, 60), uShake: 0, uFar: 0, uAge: 9, uT: 0, uOpen: -1,
      uSince: [-1, -1, -1, -1, -1, -1], uHoles: Array.from({ length: 8 }, () => new THREE.Vector2()), uNight: new THREE.Color('#0c1036'), uGold: new THREE.Color('#ffd070'), uPale: new THREE.Color('#e4c08c'), uWhite: new THREE.Color('#fffbe8')
    });
  }
  /** The wall over the page. `a` is a page to draw on. */
  over(page: THREE.Texture, v: WallView, a: Hand): THREE.Texture {
    const { t } = v, c = camera(t), size = STRIP_W * STRIP_H;
    // the rooms of the climb go on as before, four drawings a second, until they are small
    let fresh = false; for (let f = 0; f < FLOORS_OF_HOUSE; f++) { const key = Math.floor(Math.min(t, bar(12)) * 4 + f / 7); if (this.drawn[f] !== key) { this.drawn[f] = key; ownStrip(a, f, (key - f / 7) / 4, this.own.dots, f * size); fresh = true; } } if (fresh) this.own.tex.needsUpdate = true;
    const n = countUpTo(DRUMS, t + 1e-4); if (n !== this.drums) { this.drums = n; (this.cells.image.data as Uint8Array).set(cellsAt(n)); this.cells.needsUpdate = true; }
    return this.pass.draw({
      uPage: page, uMid: [c.x, c.y], uCell: [c.w, c.h], uShake: c.shake, uFar: c.far, uAge: n ? t - DRUMS[n - 1]! : 9, uT: t, uUp: liftUp(t), uSince: SUNG.map((at) => t - at),
      uOpen: v.holes ? t - PIANO + 0.12 : -1, uHoles: Array.from({ length: 8 }, (_, i) => new THREE.Vector2(...(v.holes?.[i % v.holes.length] ?? [0, 0]))),
    });
  }
  dispose() { this.pass.dispose(); }
}

export const FAR: readonly Shot<Kit>[] = [{ at: AWAY, name: 'far away, and the title', draw: (k, q) => { k.wall = wallAt(q.t); } }];
