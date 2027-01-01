// Turns any picture into large pixels with few colours: `MosaicPass`. It takes the average of each cell, picks colours from a
// palette with an ordered dither, and draws the cells with sharp edges. With `machine` it takes the limits of an old
// computer or console (retro.ts): wide pixels, its colours, and how many of them one block of pixels may hold.
// After the PVE-Mosaic kit: its parameters, its `jack` palette and the 2 x 2 pattern of that name are the same here.
// The dither stays on the grid of the frame, and a frame needs no frame before it.
// Two passes draw a look: direct (the average of each cell and its colour, one texel per cell) and show (the cells at full
// size). With `block` the first one is four: cells (the average), score and pick (the colours of each block), inks (the palette).
import * as THREE from 'three';
import { FSPass, H, W, makeRT } from './gl';
import { RETRO, RETRO_LEVELS, RETRO_MACHINES, RETRO_TONES, type RetroMachine, type RetroPalette } from './retro';

/** `jack`: five ramps (warm, blue, red, neutral, green), and the lightness picks the place in the ramp. `source`: the colours of the picture. */
export type MosaicPalette = 'jack' | 'source' | RetroPalette | readonly string[];

const DITHERS = ['off', 'jack', 'checker', 'bayer2', 'bayer4', 'bayer8', 'lines', 'dots', 'noise'] as const;
export type MosaicDither = (typeof DITHERS)[number];
const FITS = ['contain', 'cover', 'stretch'] as const;

export interface MosaicLook {
  /** Start from the look of this machine. The other fields go over it. */
  machine?: RetroMachine;
  /** The size of a cell in px of the 1920 x 1080 frame, whole numbers from 1 to 128: a square, or [width, height] (default 15). */
  pixelSize?: number | readonly [number, number];
  /** A name, or 2 to 128 colours as `#rrggbb` (default `jack`). */
  palette?: MosaicPalette;
  /** Only the lightness of the picture picks the colour, from the darkest to the lightest of a list (default: for the screens with one colour). */
  tone?: boolean | null;
  /** The pattern between two colours (default `jack`, a 2 x 2 pattern). `lines` and `dots` show as a texture, `noise` has no pattern. */
  dither?: MosaicDither;
  /** How far the pattern reaches, 0 to 2 (default 1). */
  strength?: number;
  /** How the picture sits in the frame when its shape is another one (default `contain`: clear margins). */
  fit?: (typeof FITS)[number];
  /** A cell with less alpha is clear, and the others are solid. 0 keeps soft alpha (default 140 / 255). */
  alphaCutoff?: number;
  /** The `jack` palette with less light, for a pale picture. */
  pale?: boolean;
  /** Each block of this many cells takes its own few colours (`inks`) out of the palette: the colour clash of old machines. Needs a list of colours. */
  block?: readonly [number, number] | null;
  /** With `block`: the colours of one block, 1 to 4 (default 2). */
  inks?: number;
  /** Before the palette: 1 is the picture as it is (default), 0 grey. Poor palettes need more. */
  saturation?: number;
  /** Before the palette: 1 is the picture as it is (default). */
  contrast?: number;
  /** The dark gaps between the pixels of an LCD, 0 to 1 (default 0). */
  gap?: number;
  /** The dark lower half of each row of a tube, 0 to 1 (default 0). */
  scan?: number;
}

export type MosaicSettings = Required<Omit<MosaicLook, 'machine' | 'pixelSize'>> & { pixelSize: readonly [number, number] };

const DEFAULTS = {
  pixelSize: 15, palette: 'jack', tone: null, dither: 'jack', strength: 1, fit: 'contain', alphaCutoff: 140 / 255, pale: false, block: null, inks: 2, saturation: 1,
  contrast: 1, gap: 0, scan: 0,
} as const satisfies MosaicLook;
/** The names of the fields of a look. */
export const MOSAIC_KEYS: readonly string[] = ['machine', ...Object.keys(DEFAULTS)];

/** The most colours of a list, and the most cells on a side of a block. */
const MAX_COLORS = 128, MAX_BLOCK = 16;
/** The scores of a block lie in rows of this many colours. */
const ROW = 16;
/** The most scores of one frame (blocks times colours): blocks of a few tiny cells would need a target of hundreds of MB. */
const MAX_SCORES = 2 ** 22;

const JACK = ('201824 332335 52312f 723f2a 9e5131 bd6a36 de843b ec9950 ffae59 ffc16a ffd27d ffdc8b ffe8a1 fff5bc fffedc '
  + '16243a 1e3251 283778 284490 155eab 207cc4 009dbc 18bbca 46d9d5 6eead7 a6f4eb f3ffed '
  + '440f21 82162c b61d29 ed2914 ff4113 ff6f62 fc8769 ffa891 ffd8a1 fffbd5 '
  + '24212b 323954 48526a 696e79 858482 a89f89 c5b793 fbdb9e fff0cd fffdd6 '
  + '132719 1d4c1b 318623 50b544 81db53 aff558 fcffab').split(' ').map((c) => `#${c}`);

const own = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(`mosaic: ${what}`);
}
const within = (v: unknown, a: number, b: number) => typeof v === 'number' && v >= a && v <= b;
const whole = (v: unknown, a: number, b: number) => Number.isInteger(v) && within(v, a, b);
const pair = (v: unknown, b: number): v is readonly [number, number] => Array.isArray(v) && v.length === 2 && v.every((n) => whole(n, 1, b));

/** The look with its machine and the defaults filled in. Throws on a value that is not allowed. */
export function mosaicSettings(look: MosaicLook = {}): MosaicSettings {
  const { machine, ...mine } = look;
  need(machine === undefined || own(RETRO_MACHINES, machine), `no machine '${machine}' (${Object.keys(RETRO_MACHINES).join(', ')})`);
  const s: Required<Omit<MosaicLook, 'machine'>> = { ...DEFAULTS, ...(machine && RETRO_MACHINES[machine]) };
  // (a field that is there but undefined is not a value)
  for (const [k, v] of Object.entries(mine)) if (v !== undefined) (s as Record<string, unknown>)[k] = v;
  const size = typeof s.pixelSize === 'number' ? [s.pixelSize, s.pixelSize] : s.pixelSize, p = s.palette;
  need(pair(size, 128), 'pixelSize is a whole number from 1 to 128, or two of them');
  if (typeof p === 'string') need(p === 'jack' || p === 'source' || own(RETRO, p) || own(RETRO_LEVELS, p), `no palette '${p}' (jack, source, ${[...Object.keys(RETRO), ...Object.keys(RETRO_LEVELS)].join(', ')})`);
  else need(Array.isArray(p) && p.length >= 2 && p.length <= MAX_COLORS && p.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)), `a palette of your own has 2 to ${MAX_COLORS} colours as '#rrggbb'`);
  need(DITHERS.includes(s.dither), `no dither '${s.dither}' (${DITHERS.join(', ')})`);
  need(FITS.includes(s.fit), `no fit '${s.fit}' (${FITS.join(', ')})`);
  need(within(s.strength, 0, 2), 'strength is 0 to 2');
  need(typeof s.pale === 'boolean', 'pale is true or false');
  need(s.tone === null || typeof s.tone === 'boolean', 'tone is true, false or null');
  for (const k of ['alphaCutoff', 'gap', 'scan'] as const) need(within(s[k], 0, 1), `${k} is 0 to 1`);
  for (const k of ['saturation', 'contrast'] as const) need(within(s[k], 0, 4), `${k} is 0 to 4`);
  need(s.block === null || pair(s.block, MAX_BLOCK), `block is two whole numbers from 1 to ${MAX_BLOCK}, or null`);
  need(s.block === null || (typeof p !== 'string' || own(RETRO, p)), `block needs a list of colours, and '${p}' is none`);
  need(whole(s.inks, 1, 4), 'inks is 1 to 4');
  return { ...s, pixelSize: size };
}

/** The cells of a frame across and down. A cell that the edge of the frame cuts counts. */
export const mosaicGrid = (size: readonly [number, number]): [number, number] => [Math.ceil(W / size[0]), Math.ceil(H / size[1])];

interface Colors { mode: number; count: number; rgb: Float32Array<ArrayBuffer>; levels: readonly [number, number, number]; /** The darkest lightness of the list, and the reach up to the lightest. */ reach: readonly [number, number] }
const MODE = { source: 0, list: 1, levels: 2, jack: 3 } as const;
const made = new Map<string, Colors>();

/** The uniforms of a palette (kept for the named ones). */
function colorsOf(p: MosaicPalette): Colors {
  const name = typeof p === 'string' ? p : null, kept = name === null ? undefined : made.get(name);
  if (kept) return kept;
  const list = name === null ? p as readonly string[] : name === 'jack' ? JACK : own(RETRO, name) ? RETRO[name as keyof typeof RETRO] : [];
  const rgb = new Float32Array(MAX_COLORS * 3);
  list.forEach((c, i) => {
    const n = parseInt(c.slice(1), 16);
    rgb.set([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255], 3 * i);
  });
  const levels = name !== null && own(RETRO_LEVELS, name) ? RETRO_LEVELS[name as keyof typeof RETRO_LEVELS] : null;
  const light = list.map((_, i) => 0.299 * rgb[3 * i]! + 0.587 * rgb[3 * i + 1]! + 0.114 * rgb[3 * i + 2]!), dark = Math.min(...light);
  const c: Colors = {
    mode: name === 'jack' ? MODE.jack : name === 'source' ? MODE.source : levels ? MODE.levels : MODE.list, count: list.length, rgb, levels: levels ?? [2, 2, 2],
    reach: list.length ? [dark, Math.max(1e-3, Math.max(...light) - dark)] : [0, 1],
  };
  if (name !== null) made.set(name, c);
  return c;
}

/** `average(cell)`: the average of a cell, display-encoded, not premultiplied. Row 0 is the top row of cells. */
const AVERAGE_GLSL = /* glsl */ `
uniform sampler2D src;
uniform vec2 uCell;
uniform float uCut, uSat, uCon;
uniform int uFit;
const vec2 FRAME = vec2(${W}.0, ${H}.0);
vec4 average(ivec2 cell) {
  vec2 from = vec2(cell) * uCell, size = min(uCell, FRAME - from), full = vec2(textureSize(src, 0));
  // the part of the picture that the frame shows
  vec2 part = vec2(1.0);
  float wide = (FRAME.x / FRAME.y) * full.y / full.x;
  if (uFit == 0) part = max(vec2(1.0), vec2(wide, 1.0 / wide));
  if (uFit == 1) part = min(vec2(1.0), vec2(wide, 1.0 / wide));
  vec2 mid = (from + 0.5 * size) / FRAME, uv = (vec2(mid.x, 1.0 - mid.y) - 0.5) * part + 0.5;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
  // one tap for 2 x 2 texels: the filter of the texture takes their average. So each texel counts, and the taps of the
  // whole frame are a quarter of the texels of the picture, for cells of any size. (4 x 4 taps for a cell of 15 px save 0.06 ms,
  // but 3 % of the cells are then off by more than 8 levels, and they flicker 7 times as much when the picture moves)
  vec2 box = size * part / FRAME;
  ivec2 n = ivec2(clamp(ceil(box * full * 0.5 - 0.01), 1.0, 64.0));
  vec4 sum = vec4(0.0);
  for (int j = 0; j < n.y; j++) for (int i = 0; i < n.x; i++) sum += textureLod(src, uv + ((vec2(i, j) + 0.5) / vec2(n) - 0.5) * box, 0.0);
  sum /= float(n.x * n.y);
  if (sum.a <= 0.0 || sum.a < uCut) return vec4(0.0);
  vec3 c = toSRGB(sat(sum.rgb / sum.a));
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, uSat);
  return vec4(sat((c - 0.5) * uCon + 0.5), uCut > 0.0 ? 1.0 : min(sum.a, 1.0));
}
`;
const CELLS = `${AVERAGE_GLSL} void main() { fragColor = average(ivec2(gl_FragCoord.xy)); }`;

const PALETTE_GLSL = /* glsl */ `
uniform vec3 uPal[${MAX_COLORS}];
uniform int uCount, uInks, uTone;
uniform ivec2 uBlock;
uniform vec2 uReach;
// (the weights of lightness alone would take a green for a blue: blue counts more here)
const vec3 EYE = vec3(0.3, 0.45, 0.25);
float apart(vec3 a, vec3 b) { vec3 d = a - b; return dot(d * d, EYE); }
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// what a colour of the picture and colour i of the palette compare by: themselves, or their lightness alone
vec3 want(vec3 c) { return uTone == 1 ? vec3(light(c)) : c; }
vec3 ink(int i) { return uTone == 1 ? vec3((light(uPal[i]) - uReach.x) / uReach.y) : uPal[i]; }
`;

// The colours of a block: each slot in turn takes the colour that leaves the least error with the other slots, twice round.
// A block has few pixels and a long search, which is slow in one shader, so each colour of each block is a pixel of its own.
/** The error of a block when slot `uStep % uInks` takes colour i: one pixel for each block and colour. */
const SCORE = /* glsl */ `
uniform sampler2D uCells, uPicks;
uniform int uStep;
${PALETTE_GLSL}
void main() {
  ivec2 f = ivec2(gl_FragCoord.xy), size = ivec2(${ROW}, (uCount + ${ROW - 1}) / ${ROW}), at = f / size, in_ = f - at * size;
  int i = in_.y * ${ROW} + in_.x, slot = uStep % uInks, have = min(uStep, uInks);
  fragColor = vec4(1e4);
  if (i >= uCount) return;
  ivec2 a = at * uBlock, b = min(a + uBlock, textureSize(uCells, 0));
  ivec4 pick = ivec4(texelFetch(uPicks, at, 0) * 255.0 + 0.5);
  vec3 mine = ink(i), others[4];
  int n = 0;
  for (int j = 0; j < have; j++) if (j != slot) others[n++] = ink(pick[j]);
  float err = 0.0;
  for (int y = a.y; y < b.y; y++) for (int x = a.x; x < b.x; x++) {
    vec4 c = texelFetch(uCells, ivec2(x, y), 0);
    if (c.a <= 0.0) continue;
    vec3 w = want(c.rgb);
    float e = apart(w, mine);
    for (int j = 0; j < n; j++) e = min(e, apart(w, others[j]));
    err += e;
  }
  fragColor = vec4(err);
}`;

/** The colours of each block so far, with the best one in the slot of this step: their numbers in the palette over 255. */
const PICK = /* glsl */ `
uniform sampler2D uPicks, uScores;
uniform int uStep;
${PALETTE_GLSL}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), from = at * ivec2(${ROW}, (uCount + ${ROW - 1}) / ${ROW});
  float least = 1e9;
  int best = 0;
  for (int i = 0; i < uCount; i++) { float e = texelFetch(uScores, from + ivec2(i % ${ROW}, i / ${ROW}), 0).r; if (e < least) { least = e; best = i; } }
  vec4 pick = uStep == 0 ? vec4(0.0) : texelFetch(uPicks, at, 0);
  pick[uStep % uInks] = float(best) / 255.0;
  fragColor = pick;
}`;

/** `inked(v, cell)`: a cell in a colour of the palette, linear and premultiplied. */
const INK_GLSL = /* glsl */ `
uniform sampler2D uBlocks;
uniform int uMode, uDither, uPale;
uniform vec3 uLevels;
uniform float uStrength;
${PALETTE_GLSL}
// the pattern, about -0.5 to 0.5
float pattern(ivec2 p) {
  vec2 q = vec2(p);
  float v = 0.5;
  if (uDither == 1) { const float J[4] = float[4](-0.32, 0.16, 0.34, -0.17); v += J[(p.x & 1) + 2 * (p.y & 1)]; }
  else if (uDither == 2) v = ((p.x + p.y) & 1) == 0 ? 0.25 : 0.75;
  else if (uDither == 3) { const float B[4] = float[4](0.125, 0.625, 0.875, 0.375); v = B[(p.x & 1) + 2 * (p.y & 1)]; }
  else if (uDither == 4) v = bayer4(q);
  else if (uDither == 5) v = bayer8(q);
  else if (uDither == 6) { const float L[4] = float[4](0.125, 0.625, 0.375, 0.875); v = L[p.y & 3]; }
  else if (uDither == 7) { const float D[16] = float[16](12.0, 5.0, 6.0, 13.0, 4.0, 0.0, 1.0, 7.0, 11.0, 3.0, 2.0, 8.0, 15.0, 10.0, 9.0, 14.0); v = (D[(p.y & 3) * 4 + (p.x & 3)] + 0.5) / 16.0; }
  // interleaved gradient noise (Jorge Jimenez)
  else if (uDither == 8) v = fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715))));
  return uStrength * (v - 0.5);
}
vec3 jack(vec3 c, float d) {
  vec3 b = floor(c * 255.0 + 0.5);
  float light = dot(b, vec3(0.29, 0.55, 0.16)), levels = 14.0, amount = 0.76, gain = uPale == 1 ? 0.96 : 1.096;
  int ramp = 0;
  if (b.b > b.r + 11.0 || (b.g > b.r + 16.0 && b.b > b.r + 7.0)) { ramp = 15; levels = 11.0; amount = 0.36; }
  else if (b.r > b.g * 1.9 && b.r > 83.0 && b.g < 99.0) { ramp = 27; levels = 9.0; gain = 1.23; }
  else if (b.g > b.r * 1.16 && b.g > b.b + 14.0) { ramp = 47; levels = 6.0; }
  else if (max(max(b.r, b.g), b.b) - min(min(b.r, b.g), b.b) < 13.0 && light > 40.0) { ramp = 37; levels = 9.0; amount = 0.36; }
  return uPal[ramp + int(clamp(floor((light * gain - 14.0) / 246.0 * levels + d * amount + 0.5), 0.0, levels))];
}
// the nearest colour, and the partner whose mix with it comes closest. A pair that lies far apart shows as noise, so it must
// gain more than it costs (after the pair dithering of Joel Yliluoma)
vec3 fromList(vec3 c, float d, ivec2 cell) {
  ivec4 own = uInks > 0 ? ivec4(texelFetch(uBlocks, cell / uBlock, 0) * 255.0 + 0.5) : ivec4(0);
  int n = uInks > 0 ? uInks : uCount;
  #define NUMBER(i) (uInks > 0 ? own[i] : i)
  c = want(c);
  int near = NUMBER(0);
  float least = apart(c, ink(near));
  for (int i = 1; i < n; i++) { int k = NUMBER(i); float e = apart(c, ink(k)); if (e < least) { least = e; near = k; } }
  if (d <= 0.0) return uPal[near];
  vec3 a = ink(near);
  int other = near;
  float part = 0.0;
  for (int i = 0; i < n; i++) {
    int k = NUMBER(i);
    vec3 e = ink(k) - a, w = e * EYE;
    float len = dot(e, w);
    if (len < 1e-6) continue;
    float f = clamp(dot(c - a, w) / len, 0.0, 0.5), err = apart(c, a + f * e) + 0.35 * f * (1.0 - f) * len;
    if (err < least) { least = err; other = k; part = f; }
  }
  return uPal[part + d > 0.5 ? other : near];
}
vec4 inked(vec4 v, ivec2 cell) {
  vec3 c = v.rgb;
  if (v.a > 0.0 && uMode > 0) {
    float d = uDither == 0 ? 0.0 : pattern(cell);
    if (uMode == 1) c = fromList(c, d, cell);
    else if (uMode == 2) c = clamp(floor(c * (uLevels - 1.0) + 0.5 + d), vec3(0.0), uLevels - 1.0) / (uLevels - 1.0);
    else c = jack(c, d);
  }
  return vec4(toLinear(c) * v.a, v.a);
}
`;
const INKS = `uniform sampler2D uCells; ${INK_GLSL} void main() { ivec2 cell = ivec2(gl_FragCoord.xy); fragColor = inked(texelFetch(uCells, cell, 0), cell); }`;
const DIRECT = `${AVERAGE_GLSL} ${INK_GLSL} void main() { ivec2 cell = ivec2(gl_FragCoord.xy); fragColor = inked(average(cell), cell); }`;

/** The cells at full size. (The small number keeps a pixel on the edge of a cell, at the output scale 0.5x, on its side.) */
const SHOW = /* glsl */ `
uniform sampler2D uGrid;
uniform vec2 uCells;
void main() { fragColor = texelFetch(uGrid, ivec2(vec2(vUv.x, 1.0 - vUv.y) * uCells + 1e-3), 0); }`;

/** As SHOW, with the gaps of an LCD and the rows of a tube. */
const SCREEN = /* glsl */ `
uniform sampler2D uGrid;
uniform vec2 uCells, uCell;
uniform float uGap, uScan;
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uCells + 1e-3, in_ = fract(p);
  vec4 c = texelFetch(uGrid, ivec2(p), 0);
  // (a gap is an eighth of a cell, and at least one pixel)
  vec2 line = max(vec2(0.125), 1.0 / (uCell * PX_SCALE));
  if (uGap > 0.0 && (in_.x > 1.0 - line.x || in_.y > 1.0 - line.y)) c.rgb *= 1.0 - uGap;
  if (in_.y >= 0.5) c.rgb *= 1.0 - uScan;
  fragColor = c;
}`;

interface Grid { inks: THREE.WebGLRenderTarget; /** Only for a look with blocks. */ cells: THREE.WebGLRenderTarget | null }
/** The colours of the blocks before and after a step, and the scores. */
interface Blocks { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; scores: THREE.WebGLRenderTarget }

export class MosaicPass {
  private readonly avg = { src: { value: null as THREE.Texture | null }, uCell: { value: new THREE.Vector2() }, uCut: { value: 0 }, uSat: { value: 1 }, uCon: { value: 1 }, uFit: { value: 0 } };
  private readonly pal = { uPal: { value: new Float32Array(MAX_COLORS * 3) }, uCount: { value: 0 }, uInks: { value: 0 }, uTone: { value: 0 }, uReach: { value: new THREE.Vector2(0, 1) }, uBlock: { value: new THREE.Vector2(1, 1) } };
  private readonly ink = {
    uBlocks: { value: null as THREE.Texture | null }, uMode: { value: 0 }, uDither: { value: 0 }, uPale: { value: 0 }, uLevels: { value: new THREE.Vector3() }, uStrength: { value: 1 }, ...this.pal,
  };
  private readonly direct = new FSPass(DIRECT, { ...this.avg, ...this.ink });
  private readonly cells = new FSPass(CELLS, { ...this.avg });
  private readonly score = new FSPass(SCORE, { uCells: { value: null }, uPicks: { value: null }, uStep: { value: 0 }, ...this.pal });
  private readonly pick = new FSPass(PICK, { uPicks: { value: null }, uScores: { value: null }, uStep: { value: 0 }, ...this.pal });
  private readonly inks = new FSPass(INKS, { uCells: { value: null }, ...this.ink });
  private readonly show = new FSPass(SHOW, { uGrid: { value: null }, uCells: { value: new THREE.Vector2() } }, { transparent: true });
  private readonly screen = new FSPass(SCREEN, {
    uGrid: { value: null }, uCells: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2() }, uGap: { value: 0 }, uScan: { value: 0 },
  }, { transparent: true });
  // (kept by size: a look that changes its cells on the beat makes no new targets)
  private readonly grids = new Map<string, Grid>();
  private readonly blocks = new Map<string, Blocks>();

  constructor() {
    for (const { mat: m } of [this.show, this.screen]) {
      m.blendSrc = m.blendSrcAlpha = THREE.OneFactor;
      m.blendDst = m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    }
  }

  /** Compiles the shaders now (at load). */
  warm(renderer: THREE.WebGLRenderer) { for (const p of this.passes()) p.warm(renderer); }

  private passes() { return [this.direct, this.cells, this.score, this.pick, this.inks, this.show, this.screen]; }

  /**
   * Draws `src` in the `look` into `out`, a target with the shape of the frame. `src` is linear and premultiplied, of any size,
   * such as the texture of a `footageLayer` or of a `makeRT`, and not the texture of `out`. With `over`, what is in `out` stays
   * where the picture is clear. The look may change with each frame.
   */
  render(renderer: THREE.WebGLRenderer, src: THREE.Texture, out: THREE.WebGLRenderTarget | null, look: MosaicLook = {}, over = false) {
    const s = mosaicSettings(look), c = colorsOf(s.palette), [w, h] = mosaicGrid(s.pixelSize), g = this.grid(w, h), { avg, pal, ink, show, screen } = this, block = s.block;
    avg.src.value = src;
    avg.uCell.value.set(...s.pixelSize);
    avg.uCut.value = s.alphaCutoff;
    avg.uSat.value = s.saturation;
    avg.uCon.value = s.contrast;
    avg.uFit.value = FITS.indexOf(s.fit);
    pal.uPal.value = c.rgb;
    pal.uCount.value = c.count;
    pal.uInks.value = block ? s.inks : 0;
    pal.uTone.value = s.tone ?? (typeof s.palette === 'string' && RETRO_TONES.includes(s.palette)) ? 1 : 0;
    pal.uReach.value.set(...c.reach);
    ink.uMode.value = c.mode;
    ink.uDither.value = s.strength > 0 ? DITHERS.indexOf(s.dither) : 0;
    ink.uPale.value = s.pale ? 1 : 0;
    ink.uLevels.value.set(...c.levels);
    ink.uStrength.value = s.strength;
    if (block) {
      const cells = g.cells ??= small(w, h);
      pal.uBlock.value.set(...block);
      this.cells.render(renderer, cells);
      ink.uBlocks.value = this.pickColors(renderer, cells.texture, Math.ceil(w / block[0]), Math.ceil(h / block[1]), c.count, s.inks);
      this.inks.set({ uCells: cells.texture }).render(renderer, g.inks);
    } else {
      ink.uBlocks.value = null;
      this.direct.render(renderer, g.inks);
    }
    const last = s.gap || s.scan ? screen.set({ uCell: s.pixelSize, uGap: s.gap, uScan: s.scan }) : show;
    last.mat.blending = over ? THREE.CustomBlending : THREE.NoBlending;
    last.set({ uGrid: g.inks.texture, uCells: [W / s.pixelSize[0], H / s.pixelSize[1]] }).render(renderer, out);
  }

  private grid(w: number, h: number): Grid {
    const key = `${w}x${h}`;
    let g = this.grids.get(key);
    if (!g) this.grids.set(key, g = { inks: small(w, h), cells: null });
    return g;
  }

  /** The colours of each of `w` x `h` blocks. */
  private pickColors(renderer: THREE.WebGLRenderer, cells: THREE.Texture, w: number, h: number, count: number, inks: number): THREE.Texture {
    const rows = Math.ceil(count / ROW), key = `${w}x${h}x${rows}`;
    need(w * h * count <= MAX_SCORES, `${w} x ${h} blocks with ${count} colours are too many: take larger cells or blocks`);
    let g = this.blocks.get(key);
    if (!g) {
      const bytes = { type: THREE.UnsignedByteType };
      this.blocks.set(key, g = { a: small(w, h, bytes), b: small(w, h, bytes), scores: small(w * ROW, h * rows, { format: THREE.RedFormat, type: THREE.FloatType }) });
    }
    let { a, b } = g;
    for (let uStep = 0; uStep < 2 * inks; uStep++) {
      this.score.set({ uCells: cells, uPicks: a.texture, uStep }).render(renderer, g.scores);
      this.pick.set({ uPicks: a.texture, uScores: g.scores.texture, uStep }).render(renderer, b);
      [a, b] = [b, a];
    }
    return a.texture;
  }

  dispose() {
    for (const p of this.passes()) p.dispose();
    for (const g of this.grids.values()) { g.cells?.dispose(); g.inks.dispose(); }
    for (const g of this.blocks.values()) { g.a.dispose(); g.b.dispose(); g.scores.dispose(); }
  }
}

/** A target of data: one texel per cell at every output scale. */
const small = (w: number, h: number, o: Partial<THREE.RenderTargetOptions> = {}) =>
  makeRT(w, h, { pxScale: 1, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...o });
