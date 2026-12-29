// The beach of "Sleep" in three dimensions: the camera of the turn from above to the shore (_sleep-baptism.ts), and the things that stand on the sand. The
// level camera at the end is the one of the shore (_sleep-shore.ts), so a thing is the same thing in both (the director: flat pictures that came in did not fit).
// A place is (X, up, Z) in dots: X to the right, up from the sand, and Z away from the camera of the shore.
import { inDepth, type InDepth } from '@pve/engine/dotdepth';
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, hash, held, ramp, soft, type Hand } from './_sleep-kit';

export const HORIZON = 58, F = 190, FLAT = F * 100;
export interface View { /** How level it is, 0 (from above) to 1. */ q: number; cx: number; cy: number; cz: number; row: number; sin: number; cos: number }
export const LEVEL: View = { q: 1, cx: 0, cy: 100, cz: 0, row: HORIZON, sin: 0, cos: 1 };
/** The dot of the page for a place, how far away it is, and how large a thing is there. */
export function at(v: View, X: number, Z: number, up = 0): { x: number; y: number; far: number; size: number } { const z = Z - v.cz, h = v.cy - up, far = z * v.cos + h * v.sin; return { x: 160 + (F * (X - v.cx)) / far, y: v.row - (F * (z * v.sin - h * v.cos)) / far, far, size: F / far }; }
/** The place on the sand for a dot of the picture of the shore. */
export const placeOf = (x: number, y: number): readonly [X: number, Z: number] => { const Z = FLAT / (y - HORIZON); return [((x - 160) * Z) / F, Z]; };
export const atShore = (v: View, x: number, y: number) => at(v, ...placeOf(x, y));

// ---- the boat ---------------------------------------------------------------------------------------------------------------------------
const LONG = 72, WIDE = 15, BOAT = { X: 104, Z: 170, turn: 0.34 }, near = new Float32Array(W * H), page = new Uint32Array(W * H);
const C = Object.fromEntries(Object.entries({ line: '#141a3c', rim: '#c4dcf4', rim2: '#7c9cd0', a: '#4058a0', b: '#34447f', c: '#2c3a74', in1: '#1c2450', in2: '#2a3568', seat: '#6c84bc', seat2: '#4c5f9c', oar: '#a8c0e8', wet: '#3c68ac', shine: '#a8d0ec' }).map(([k, v]) => [k, abgr(v)])) as Record<'line' | 'rim' | 'rim2' | 'a' | 'b' | 'c' | 'in1' | 'in2' | 'seat' | 'seat2' | 'oar' | 'wet' | 'shine', number>;
/** Half of its width, and the height of its side, at `u` (0 is the back, 1 is the bow). */
const half = (u: number) => WIDE * (u < 0.45 ? 0.66 + 0.34 * Math.sin((u / 0.45) * 1.5708) : Math.cos(((u - 0.45) / 0.55) * 1.5708) ** 0.75), side = (u: number) => 13 + 8 * u ** 3 + 2 * (1 - u) ** 3;
let kept: Uint32Array | null = null;
/** How near the place (X, Z) is to the boat: 1 at its side and more inside it, 0 at some distance. The foam makes room for it. */
export const byBoat = (X: number, Z: number) => Math.max(0, 2.3 - 1.3 * fromBoat(X, Z));
/** The great wave fills the boat. This is how high the water in it stands: it runs out for some seconds. */
const FULL = 5.6, fillAt = (t: number) => (t < 92.4 ? 0 : FULL * (1 - ramp(t, 94.7, 99.4)));
const STERN: readonly [X: number, Z: number] = [BOAT.X - LONG * 0.5 * Math.cos(BOAT.turn) - 1, BOAT.Z - LONG * 0.5 * Math.sin(BOAT.turn)];
/** The water that the boat leaves on the sand at the place (X, Z): 0 is none, 1 is water, and 2 is a light edge or a glint. A pool round the hull gets small, and a
 *  stream goes from its back down to the sea. When the boat is empty, the end of the stream gets thin and runs after it, fast, so that no piece of it stays on the sand. */
export function leak(X: number, Z: number, t: number): 0 | 1 | 2 {
  if (t < 92.4 || X < 0 || Z > 420) return 0; const d = fromBoat(X, Z), r = d < 2.2 ? 2 - 1.25 * soft(ramp(t, 94, 97.4)) + 0.07 * Math.sin(X * 0.21 + Z * 0.13) + 0.05 * Math.sin(Z * 0.31 - t) : 0; if (d < r) return d > r - 0.07 || hash(Math.floor(X / 5), Math.floor(Z / 2), Math.floor(t * 3)) > 0.95 ? 2 : 1;
  const z = Z - STERN[1], dry = Math.max(0, t - 99.1), from = 90 * dry + 210 * dry * dry, to = 85 * (t - 94.9); if (z < from || z > to || Math.abs(X - STERN[0] + 0.2 * z) > 13) return 0; const mid = STERN[0] - 9 * Math.sin(z * 0.045) - 0.2 * z, w = (2.7 + 0.8 * Math.sin(z * 0.21 - t * 5)) * (1 - 0.5 * ramp(t, 97, 99.4)) * Math.min(1, (to - z) / 14, dry ? (z - from) / 40 : 1), a = Math.abs(X - mid); return a > w ? 0 : a > w - 0.8 || hash(Math.floor(z / 5 - t * 13), 9) > 0.72 ? 2 : 1;
}
const COS = Math.cos(BOAT.turn), SIN = Math.sin(BOAT.turn), fromBoat = (X: number, Z: number) => { const x = X - BOAT.X, z = Z - BOAT.Z, a = (x * COS + z * SIN) / (LONG * 0.58), b = (z * COS - x * SIN) / (WIDE * 1.35); return Math.sqrt(a * a + b * b); };
/** Across the hull, from side to side: how far out each of its rows is, and how high. */
const RIBS = Array.from({ length: 89 }, (_, i) => { const w = (i - 44) / 44, a = Math.abs(w); return { a, s: Math.sign(w), out: Math.sign(w) * a ** 0.55, up: a ** 1.7, c: a > 0.95 ? C.rim : a > 0.86 ? C.rim2 : (a * 6) % 1 < 0.2 ? C.c : Math.floor(a * 6) & 1 ? C.a : C.b }; });
/** The box of the page that the boat was drawn in: only this part is made empty and looked at. */
const box = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 };
/** A rowing boat that lies on the sand with its bow to the sea. It has a hull, two seats and an oar, and it waits for nobody. `afloat` (0 to 1) is how far the
 *  water has lifted it: its keel is under the water then, and there is a light line round it. */
export function boat(p: Hand, v: View, afloat = 0, t = 0) {
  const fill = fillAt(t), still = v === LEVEL && !fill && !afloat; if (!still || !kept) {
    for (let y = box.y0; y <= box.y1; y++) { near.fill(1e9, y * W + box.x0, y * W + box.x1 + 1); page.fill(0, y * W + box.x0, y * W + box.x1 + 1); } box.x0 = W; box.y0 = H; box.x1 = box.y1 = -1;
    const sway = afloat * Math.sin(t * 2.4) * 0.07, lift = afloat * 1.5 * Math.sin(t * 1.7), dot = (l: number, w: number, up: number, c: number, size = 1, inside = false) => { if (!inside && up < 4.5 * afloat) return; const z = BOAT.Z + l * SIN + w * COS - v.cz, h = v.cy - (up + w * sway + lift), far = z * v.cos + h * v.sin, x = Math.round(160 + (F * (BOAT.X + l * COS - w * SIN - v.cx)) / far), y = Math.round(v.row - (F * (z * v.sin - h * v.cos)) / far); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const X = x + i, Y = y + j; if (X < 0 || X >= W || Y < 0 || Y >= H) continue; const n = Y * W + X; if (far < near[n]! - 0.01) { near[n] = far; page[n] = c; if (X < box.x0) box.x0 = X; if (X > box.x1) box.x1 = X; if (Y < box.y0) box.y0 = Y; if (Y > box.y1) box.y1 = Y; } } };
    for (let i = 0; i <= 150; i++) { const u = i / 150, l = (u - 0.5) * LONG, b = half(u), h = side(u); for (const r of RIBS) {
      const lat = b * r.out, up = h * r.up; // the outside is a bit further out than the inside, so each side hides the other one
      dot(l, lat * 1.05 + r.s * 0.5, up, r.c); if (r.a < 0.97) dot(l * 0.98, lat * 0.9, up + 0.9, i % 18 < 3 ? C.in2 : C.in1, 1, true);
    } if (i === 0) for (let j = -20; j <= 20; j++) for (let k = Math.abs(j / 20) ** 3 * h; k <= h; k += 0.7) dot(l - 0.6, (j / 20) * b, k, k > h - 1.4 ? C.rim : Math.floor(k / 3) & 1 ? C.a : C.b); }
    // the water in it, with a light line where it touches the wood, and what runs out at the back
    if (fill > 0.2) { for (let i = 3; i <= 147; i++) { const u = i / 150, h = side(u), b = half(u) * 0.9 * Math.min(1, fill / h) ** (0.55 / 1.7), l = (u - 0.5) * LONG * 0.98, n = Math.ceil(b * 1.6); for (let j = -n; j <= n; j++) { const w = (j / n) * b; dot(l, w, fill + 1.1 + 0.3 * Math.sin(l * 0.3 + t * 3), Math.abs(j) > n - 2 || hash(i >> 2, j >> 1, Math.floor(t * 4)) > 0.94 ? C.shine : C.wet, 1, true); } }
      if (!afloat) for (let k = 0; k < 9; k += 0.6) for (const w of [-3, -2]) dot(-LONG / 2 - 1.4 - 0.12 * k, w, 4.4 - k * 0.5, hash(Math.floor(k * 1.3 + t * 14), w) > 0.45 ? C.shine : C.wet); }
    for (const u of [0.26, 0.58]) for (let i = 0; i <= 8; i++) for (let j = -22; j <= 22; j++) dot((u - 0.5) * LONG + i * 0.7, (j / 22) * half(u) * 0.95, side(u) * 0.72, i < 2 ? C.seat : C.seat2);
    for (let i = 0; i <= 110; i++) { const u = i / 110, l = -40 + u * 62, w = -15 + u * 17, up = 17.5 - u * 2; dot(l, w, up, C.oar, 2); if (u < 0.2) for (let j = -3; j <= 3; j++) dot(l, w + j, up, C.oar, 2); }
    // the dark line round it, and its shadow on the sand
    const edge = afloat > 0 ? blend(C.line, abgr('#d8f0ff'), Math.round(32 * afloat)) : C.line, out = still ? new Uint32Array(W * H) : p.dots; for (let y = Math.max(0, box.y0 - 1); y <= Math.min(H - 1, box.y1 + 1); y++) for (let x = Math.max(0, box.x0 - 1); x <= Math.min(W - 1, box.x1 + 1); x++) { const n = y * W + x; if (page[n]) out[n] = page[n]!; else if ((x && page[n - 1]) || (x < W - 1 && page[n + 1]) || (y && page[n - W]) || (y < H - 1 && page[n + W])) out[n] = edge; }
    if (!still) return; kept = out;
  }
  for (let n = 0; n < kept.length; n++) if (kept[n]) p.dots[n] = kept[n]!;
}

// ---- the grass --------------------------------------------------------------------------------------------------------------------------------
interface Blade extends InDepth { X: number; Z: number; tall: number; back: boolean; ear: boolean; seed: number; x: number; y: number }
const BLADES: readonly Blade[] = inDepth(([[-6, 84, -1], [296, 330, 1]] as const).flatMap(([from, to, s]) => Array.from({ length: s < 0 ? 60 : 26 }, (_, i) => { const u = i / (s < 0 ? 59 : 25), x = from + (to - from) * u + hash(i, s + 60) * 3, y = 176 + hash(i, s + 63) * 11, [X, Z] = placeOf(x, y), close = s < 0 ? 1 - u : u; return { name: `blade ${s} ${i}`, z: -Z, X, Z, x, y, tall: (8 + close * 26) * (0.6 + 0.5 * hash(i, s + 62)), back: i % 3 === 0, ear: hash(i, s + 64) > 0.8, seed: i }; })));
const TIP = abgr('#7c94cc'), BACK = abgr('#1c2550'), FRONT = abgr('#10163a'), EAR = [abgr('#5468a8'), abgr('#8c9cd0')] as const;
/** Grass of the dune in the near corners. Each blade stands on the sand and bends in one wind. A blade is not there while the water is over it. */
export function dune(p: Hand, t: number, v: View = LEVEL, wet: (x: number, y: number) => boolean = () => false) {
  const T = held(t, 10), put = (x: number, y: number, w: number, c: number) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= H) return; for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < W) p.dots[y * W + x + i] = c; };
  for (const b of BLADES) { if (wet(b.x, b.y)) continue; const wind = Math.sin(T * 1.3 - b.x * 0.035) * 0.6 + 0.4 * Math.sin(T * 2.9 + b.seed), tip = 5 + b.tall * 0.24 + wind * b.tall * 0.16, n = Math.ceil(b.tall * 1.5); for (let j = 0; j <= n; j++) { const u = j / n, q = at(v, b.X + tip * u * u, b.Z + 3 * u * u, b.tall * u); put(q.x, q.y, u < 0.45 ? 2 : 1, u > 0.82 ? TIP : b.back ? BACK : FRONT); } if (b.ear) for (let j = 0; j < 5; j++) { const q = at(v, b.X + tip + j * 0.5 - (j & 1), b.Z + 3, b.tall + j); put(q.x, q.y, 2, EAR[j & 1]!); } }
}
