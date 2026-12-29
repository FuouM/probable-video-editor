// "Sleep", interlude 3 (3:57.1 to 4:19): the place where the two sit. It is a small raft with a rug, on a sea that is as still as a mirror. The lamp lies on
// the boards and on the water, and the sky gets warm at its lower edge when they share the blanket. The low bells ring for the visitors: small things that
// the noise has left on the beach. Each one comes out of the dark over the water, and its candle lights on its first bell. They stay round the light, and
// they go when the stars go. Who is in front of whom is worked out by `@pve/engine/dotdepth`: `z` is the row where a thing stands.
import { Falloff, shine } from '@pve/engine/dotlight';
import { abgr, bayer, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { chords } from './_midi';
import { THINGS } from './_sleep-bridge-tv';
import { H, Hand, W, clamp01, depthSpace, dither, hash, held, mix, ramp, ring, soft, type Inks, type P2, type Rows } from './_sleep-kit';

export const HORIZON = 126;
/** All that stands on the raft and on the water, for each frame. */
export const space = depthSpace();
/** When the visitors go, and the sky is cold again. */
const GOES = [256.4, 258.9] as const, away = (t: number) => soft(ramp(t, ...GOES));

// ---- the sky and the sea --------------------------------------------------------------------------------------------------
export const DEEP = ['#07060f', '#08081a', '#0b0c26', '#0f1236', '#151a4a', '#1f2860'].map(abgr);
/** The night round them: a sky with a pale river in it, and the sea, which has the same sky upside down, a little darker and in rows. */
export function night(p: Hand) {
  p.each(0, 0, W, H, (_v, x, y) => {
    const low = y >= HORIZON, X = low ? x + Math.round((hash(y, 44) - 0.5) * 9) : x, Y = low ? HORIZON - (y - HORIZON) * 1.6 : y, river = Math.abs(Y - 62 + X * 0.16 + Math.sin(X * 0.045) * 8), cloud = Math.sin(X * 0.07 + Y * 0.11) * Math.sin(X * 0.031 - Y * 0.06);
    const q = (2.2 * soft(ramp(Y, -20, 80)) + Math.max(0, 1 - river / 30) * (1.3 + cloud)) * (low ? 0.8 : 1) * (1 - 0.6 * soft(ramp(Y, 84, HORIZON))), n = Math.floor(q); return DEEP[Math.min(5, n + (dither(x, y, q - n) ? 1 : 0))]!;
  });
  for (let i = 0; i < 130; i++) p.dot(hash(i, 41) * W, hash(i, 42) * (HORIZON - 6), mix('#10143c', '#7c8cd0', hash(i, 43) ** 2));
  for (let i = 0; i < 46; i++) { const y = HORIZON + 1 + hash(i, 45) ** 1.3 * 52; p.rect(hash(i, 46) * W, y, 3 + (y - HORIZON) * 0.22 * hash(i, 47), 1, '#141a48'); }
}
/** The same picture with the warm edge: plum and rose over the horizon and in the sea, and three thin banks of cloud that have the light under them. */
export function evening(cold: Uint32Array): Uint32Array {
  const p = new Hand(), plum = abgr('#5c2c5c'), rose = abgr('#c0605c'); p.dots.set(cold);
  const bank = (x: number, y: number) => [[112, 1], [103, 2], [92, 3]].some(([Y, s]) => { const e = Math.sin(x * 0.021 * s! + s! * 2) + 0.6 * Math.sin(x * 0.057 + s! * 5); return e > 0.1 && Math.abs(y - Y!) < (e - 0.1) * 2.7; });
  p.each(0, 0, W, H, (v, x, y) => {
    const Y = y >= HORIZON ? HORIZON - (y - HORIZON) * 1.6 : y, near = ramp(Y, 48, HORIZON) ** 1.7 * (1 - 0.35 * Math.abs(x - 160) / 160) * (y >= HORIZON ? 0.8 : 1), q = near * 7, n = Math.floor(q), s = n + (dither(x, y, q - n) ? 1 : 0), c = blend(v, blend(plum, rose, Math.round(24 * near ** 2)), s * 3);
    return y < HORIZON && bank(x, y) ? blend(c, bank(x, y + 1) ? plum : rose, bank(x, y + 1) ? 8 : 6) : c;
  });
  return p.dots;
}
/** Light that lies on the water round (x, y): thin dashes that come and go slowly, closer together near the light. */
function glints(p: Hand, t: number, [x, y]: P2, rx: number, ry: number, n: number, k: number, seed: number) {
  if (k <= 0.03) return; const T = held(t, 10); for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * 6.283, r = hash(i, seed, 1) ** 0.7, Y = Math.round(y + Math.sin(a) * ry * r), life = Math.sin(T * (0.5 + 0.6 * hash(i, seed, 2)) + hash(i, seed, 3) * 6.283) - r * 0.5; if (Y <= HORIZON || life < 0) continue;
    const long = 1 + Math.round(life * (3 + (Y - HORIZON) * 0.09)), c = abgr(r < 0.35 ? '#ffd890' : r < 0.65 ? '#f09c58' : '#a85850'); p.each(Math.round(x + Math.cos(a) * rx * r) - (long >> 1), Y, long, 1, (v) => blend(v, c, Math.round(26 * k * (1 - r * 0.5))));
  }
}

// ---- the raft ---------------------------------------------------------------------------------------------------------------
const TOP = 133, FRONT = 170, SEAMS = [138, 143, 149, 156, 163] as const;
/** A colour in the seven steps of the light, from almost none to all of it. */
const shades = (c: string) => [0.05, 0.17, 0.31, 0.47, 0.64, 0.82, 1].map((u) => abgr(mix('#0c0a1a', mix(c, '#ffb060', 0.14), u)));
const BOARD = shades('#c88450'), GRAIN = shades('#b07044'), SEAM = shades('#6c3c38'), END = shades('#8c5440'), CREAM = shades('#fce4bc'), ROSE = shades('#c47470'), WINE = shades('#8c4c60'), CORAL = shades('#dc9c78');
const halfAt = (y: number) => lerp(57, 77, (y - TOP) / (FRONT - TOP));
/** The seven colours of each dot of the raft and its rug, one row of the page after the other from TOP. They never change: only the light on them does. */
let wood: (readonly number[] | null)[] | null = null;
function woodOf(): readonly (readonly number[] | null)[] {
  if (wood) return wood;
  wood = new Array<readonly number[] | null>((FRONT + 5 - TOP) * W).fill(null);
  for (let y = TOP; y <= FRONT + 4; y++) {
    const half = Math.round(halfAt(Math.min(y, FRONT))), side = y > FRONT, row = SEAMS.filter((a) => a <= y).length, joint = Math.floor(hash(row, 51) * 46), seam = y === TOP || (SEAMS as readonly number[]).includes(y);
    for (let x = 161 - half; x <= 161 + half; x++) {
      const r = hypot((x - 161) / 60, (y - 157.5) / 11.8);
      const ink = side ? (y === FRONT + 4 || (x - 161 + half) % 24 === 0 ? SEAM : END) : r < 1 ? (r > 0.93 ? ((x + y) & 1 ? CREAM : null) : r > 0.78 ? ROSE : r > 0.71 ? CREAM : r > 0.4 ? ((Math.floor(Math.atan2((y - 157.5) * 5, x - 161) * 3.82) & 1) === 0 && r > 0.5 && r < 0.62 ? CORAL : WINE) : r > 0.33 ? CREAM : CORAL) : null;
      wood[(y - TOP) * W + x] = ink ?? (seam || (x + joint) % 46 === 0 ? SEAM : hash(x >> 3, y, 52) < 0.16 ? GRAIN : BOARD);
    }
  }
  return wood;
}
/** The raft with the rug. `lamp` is where the light stands, `size` how far it goes, and `sit` are the two, who throw a shadow away from it. */
export function raft(p: Hand, lamp: P2, size: number, sit: readonly P2[]) {
  const lx = lamp[0], ly = lerp(160, lamp[1], 0.1), inks = woodOf();
  for (let y = TOP; y <= FRONT + 4; y++) { const half = Math.round(halfAt(Math.min(y, FRONT))), side = y > FRONT; for (let x = 161 - half; x <= 161 + half; x++) {
    const q = (6.7 - 6.2 * hypot((x - lx) / 116, (y - ly) / 46)) * size - (side ? 2.2 : 0), n = Math.floor(q); let s = n + (dither(x, y, (q - n - 0.5) * 2.6 + 0.5) ? 1 : 0);
    if (!side) for (const [fx, fy] of sit) { const f = fx < lx ? -1 : 1, d = (x - fx) * f; if (d > 5 && d < 40 && Math.abs(y - (fy - 1 - d * 0.18)) < 4.6 - d * 0.07) s = Math.max(1, s - 1); }
    p.dots[y * W + x] = inks[(y - TOP) * W + x]![Math.max(0, Math.min(6, s))]!;
  } }
}

// ---- the visitors -----------------------------------------------------------------------------------------------------------------
const HULL: Rows = ['w.................w', 'ww...............ws', 'wwwwwwwwwwwwwwwwwss', '.wwwwwwwwwwwwwwsss.', '..wwwwwwwwwwwsssf..', '...sssssssssssff...'], PAPER: Inks = { w: '#fff6e4', s: '#d8b4b0', f: '#a87c90' };
const SHELL: Rows = ['b.....b', 'bBBBBBb', '.bbbbb.'], NUT: Inks = { b: '#a8704c', B: '#7c4838' };
type Name = 'neko' | 'robot' | 'duck' | 'kokeshi' | 'daruma';
interface Visitor { name: Name; /** Where it comes from and where it stays. */ from: number; to: number; z: number; starts: number; /** Its three bells. */ bells: readonly number[] }
const BELLS = chords('bellLow', 237, 260.3).map((c) => c.at), bellsOf = (n: number) => BELLS.slice(n * 3, n * 3 + 3);
const VISITORS: readonly Visitor[] = [
  { name: 'neko', from: -22, to: 56, z: 143, starts: 239.6, bells: bellsOf(2) }, { name: 'robot', from: 342, to: 270, z: 152, starts: 242.6, bells: bellsOf(3) },
  // the duck does not need a boat. It swims past in front of the raft, slowly, and pulls its candle in half a nutshell (behind the raft it looked like a hat on a head)
  { name: 'duck', from: 256, to: 100, z: 177, starts: 246.2, bells: bellsOf(4) }, { name: 'kokeshi', from: -22, to: 36, z: 166, starts: 248.2, bells: bellsOf(5) }, { name: 'daruma', from: 342, to: 284, z: 172, starts: 251, bells: bellsOf(6) },
];
function whereIs(v: Visitor, t: number): P2 {
  const s = t - v.starts, bob = Math.sin(t * 1.5 + v.z) > 0.2 ? 1 : 0; if (v.name === 'duck') return [Math.round(v.from - 12.4 * s), v.z + bob];
  const u = 1 - (1 - ramp(s, 0, 6.4)) ** 2, side = Math.sign(v.from - v.to); return [Math.round(lerp(v.from, v.to, u) + side * 16 * away(t) + 1.6 * Math.sin(t * 0.5 + v.z)), v.z + bob];
}
/** A drawing upside down in the water under the row `y`, broken in rows. */
function mirrored(p: Hand, rows: Rows, inks: Inks, x: number, y: number, over: number, k: number, t: number, flip: boolean) {
  const w = rows[0]!.length, x0 = x - (w >> 1), T = held(t, 6); for (let j = 0; j < rows.length; j++) { const Y = y + 1 + Math.round((over + j) * 0.7), row = rows[rows.length - 1 - j]!, dx = Math.round(Math.sin(Y * 1.4 + T * 1.3) * (0.5 + (Y - y) * 0.09)); if (Y % 4 === 1) continue; for (let i = 0; i < w; i++) { const c = inks[row[flip ? w - 1 - i : i]!]; if (c) p.each(x0 + i + dx, Y, 1, 1, (v) => blend(v, abgr(c), Math.round(13 * k * (1 - (Y - y) / 22)))); } }
}
/** Puts the visitors in `space`. What lies on the water goes on the page `p` at once, because it is under all of them. */
export function visitors(p: Hand, t: number) {
  const gone = away(t);
  for (const v of VISITORS) {
    if (t < v.starts || gone >= 1) continue; const swims = v.name === 'duck', [x, y] = whereIs(v, t), burns = soft(ramp(t, v.bells[0]!, v.bells[0]! + 0.45)), k = (1 - gone) * (swims ? soft(ramp(t, v.starts, v.starts + 2)) : 1);
    const dark = 0.7 - 0.55 * burns, tone = (inks: Inks) => Object.fromEntries(Object.entries(inks).map(([n, c]) => [n, mix(mix(c, '#ffb060', 0.14 * burns), '#0e1030', dark)])), [rows, own] = THINGS[v.name], inks = tone(own), hull = tone(swims ? NUT : PAPER), rim = mix('#1a1030', '#0e1030', dark);
    const cx = swims ? x + 13 : x + (x < 160 ? 6 : -6), wick = y - (swims ? 4 : 8), who = x + (swims ? 0 : x < 160 ? -2 : 2), feet = swims ? y : y - 3, flip = v.to > 160 || swims;
    mirrored(p, swims ? SHELL : HULL, hull, swims ? cx : x, y, 0, k, t, false); mirrored(p, rows, inks, who, y, swims ? 0 : 3, k, t, flip); glints(p, t, [cx, y + 4], 21, 9, 26, burns * k, v.z);
    // each bell is a ring on the water round it
    for (const at of v.bells) for (const late of [0, 0.24]) { const u = (t - at) / 2.6; if (u > late && u < 1) ring(p, x, y, 11 + (1 - (1 - u + late) ** 2) * 34, mix('#141640', '#f0b088', 0.6 * (1 - u) ** 1.4 * k * (late ? 0.6 : 1)), 0.24, 0.2 + u * 0.5, Math.round(at * 10)); }
    space.add({ name: v.name, z: v.z, k, draw: (q) => {
      const outline = (r: Rows, X: number, Y: number, f: boolean) => { const w = r[0]!.length; r.forEach((row, j) => { for (let i = 0; i < w; i++) if (row[f ? w - 1 - i : i] !== '.') { const a = X - (w >> 1) + i, b = Y - r.length + 1 + j; q.rect(a - 1, b, 3, 1, rim); q.rect(a, b - 1, 1, 3, rim); } }); }, put = (r: Rows, c: Inks, X: number, Y: number, f: boolean) => q.rows(r, c, X - (r[0]!.length >> 1), Y - r.length + 1, f);
      outline(rows, who, feet, flip); put(rows, inks, who, feet, flip);
      if (swims) { q.line(x + 6, y - 3, cx - 4, y - 2, hull.b!); q.rect(x - 6, y, 13, 1, mix('#141640', '#8c9ce0', 0.4)); }
      q.rect(cx, wick, 1, swims ? 3 : 5, mix('#fff4dc', '#0e1030', dark)); if (burns > 0) { const s = Math.floor(t * 5 + v.z) % 4; q.dot(cx, wick - 1, '#ff9c48'); q.dot(cx, wick - 2, '#fff0b0'); if (burns > 0.5 && s) q.dot(cx, wick - 3, '#ffc860'); }
      outline(swims ? SHELL : HULL, swims ? cx : x, y, false); put(swims ? SHELL : HULL, hull, swims ? cx : x, y, false);
    } });
    if (burns > 0) space.add({ name: `${v.name}, its light`, on: v.name, glass: true, draw: (q) => shine(q, cx, wick - 1, 17, '#ff9c50', 0.42 * burns * k) });
  }
  // the first bells, and the last ones, ring in the dark of the sea
  BELLS.forEach((at, i) => { if (i >= 6 && i < 21) return; const u = (t - at) / 2.4, x = 160 + (i % 2 ? 1 : -1) * (84 + hash(i, 21) * 50), y = 138 + hash(i, 22) * 32; for (const late of [0, 0.22]) if (u > late && u < 1) ring(p, x, y, 3 + (1 - (1 - u + late) ** 2) * 46, mix('#0c1030', '#8ca4e8', 0.6 * (1 - u) ** 1.5 * (late ? 0.6 : 1)), 0.24, 0.2 + u * 0.5, Math.round(at * 10)); });
}
const GLOW = new Falloff(1.6);
/** The light of the lamp in the air and on the water. `flame` is where it burns, and `k` how strong it is. */
export function lampOn(p: Hand, t: number, flame: P2, k: number) {
  if (k <= 0.02) return; const R = 104 * (0.6 + 0.4 * k), ember = abgr('#e07848'), [fx, fy] = flame;
  // (many small steps: with the ten steps of `shine` its edge was a grid of dots on the dark sky)
  const { dots } = p, bright = 13 * Math.min(1, k);
  p.bands(fx - Math.ceil(R), fy - Math.ceil(R), Math.ceil(R) * 2, Math.ceil(R) * 2, (o, a, b, y) => {
    for (let x = a; x < b; x++) {
      const d = hypot(x - fx, y - fy) / R;
      if (d >= 1) continue;
      // (one step more where the rest of the light is over the pattern)
      const n = -GLOW.floor(-bright, d, bayer(x, y));
      dots[o + x] = blend(dots[o + x]!, ember, n);
    }
  });
  glints(p, t, [161, 154], 150, 34, 190, clamp01(k), 9);
}
/** A few sparks go up from the flame, one after the other. */
export function sparks(p: Hand, t: number, [x, y]: P2, k: number) { for (let i = 0; i < 5; i++) { const s = (t * 0.26 + i / 5) % 1, n = Math.floor(t * 0.26 + i / 5), a = 34 * s; if (k * (1 - s) < 0.12) continue; p.dot(x + Math.sin(s * 7 + n * 2 + i) * (1 + 5 * s), y - 9 - a, mix('#7c3c40', '#ffc870', (1 - s) * k)); } }

// ---- the sheep ---------------------------------------------------------------------------------------------------------------------
const SHEEP: Rows = ['...www....', '..wwwwww..', '.wwwwwwkk.', 'wwwwwwkkkk', 'wwwwwwkekk', '.wwwwwwkk.', '..kw..kw..'], LEAVES = 258.18182;
/** Her sheep lies on the cushion. When the two get up, it hops away behind them, to the bed. */
export function sheep(p: Hand, t: number, warm: number) {
  const u = ramp(t, LEAVES, 259.45), n = u * 6, k = Math.round(32 * (u > 0 ? 1 - soft(ramp(u, 0.6, 1)) : warm)); if (k <= 0) return; const x = Math.round(lerp(206, 92, u)), y = Math.round(lerp(141, 140, u) - (u > 0 && u < 1 ? 7 * Math.abs(Math.sin(n * Math.PI)) : 0)), inks: Inks = { w: '#f0e4e0', k: '#6c5878', e: '#ffffff' };
  SHEEP.forEach((row, j) => { for (let i = 0; i < 10; i++) { const c = inks[row[9 - i]!]; if (c) p.each(x - 5 + i, y - 6 + j, 1, 1, (v) => blend(v, abgr(c), k)); } });
}
