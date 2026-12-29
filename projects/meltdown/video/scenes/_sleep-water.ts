// Water from above, for "Sleep": the core that she jumps into (_sleep-race.ts), and the sea of the baptism (_sleep-baptism.ts).
import { abgr } from '@pve/engine/dotpage';
import { clamp01, dither, hash, held } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const INKS = ['#f4fdff', '#d0f2ff', '#a4e0fa', '#74c4f2', '#4ca0e4', '#3480d0', '#2864b4', '#1e4c94', '#183a78', '#122a5c'].map(abgr);
/** A sine from a table, right to 0.0004. The water asks for some hundred thousand of them in each frame. */
const SINES = Float32Array.from({ length: 16384 }, (_, i) => Math.sin((i / 16384) * Math.PI * 2)), PER = 16384 / (Math.PI * 2);
export const sine = (a: number) => SINES[(a * PER) & 16383]!;
/** The colour of the water at the place (X, Z), for the dot (x, y) of the page. `light` is 0 at night and 1 in full light. Thin lines of light go over it. */
export function waterAt(X: number, Z: number, t: number, light: number, x: number, y: number): number {
  const T = held(t, 12), a = sine(X * 0.045 + T * 0.9 + sine(Z * 0.05 + T * 0.6) * 1.3) + sine(Z * 0.062 - T * 0.7 + sine(X * 0.041 - T * 0.5) * 1.4) + sine((X + Z) * 0.036 + T * 0.4), thin = Math.abs(a - 0.35);
  const l = Math.max(0, Math.min(8.99, 8.1 - 5.4 * light - 0.45 * a - (thin < 0.09 ? 2.2 : thin < 0.24 ? 1 : 0))), n = Math.floor(l); return INKS[Math.min(9, n + (dither(x, y, l - n) ? 1 : 0))]!;
}

/** Foam is a net of white with round holes. This is how far each dot of a tile is from the middle of its hole, 0 to 1. */
const TILE = 128, CELL = 16;
const NET = (() => {
  const n = TILE / CELL, net = new Float32Array(TILE * TILE), at = Array.from({ length: n * n }, (_, i) => [0.15 + 0.7 * hash(i % n, Math.floor(i / n), 61), 0.15 + 0.7 * hash(i % n, Math.floor(i / n), 62)] as const); for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    let a = 99, b = 99; const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (((cx + i) % n) + n) % n, w = (((cy + j) % n) + n) % n, [ex, ey] = at[w * n + q]!, d = hypot((cx + i + ex) * CELL - x, (cy + j + ey) * CELL - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    net[y * TILE + x] = clamp01(a / b); } return net;
})();
export const lace = (x: number, y: number) => NET[(Math.floor(y) & (TILE - 1)) * TILE + (Math.floor(x) & (TILE - 1))]!;

const FOAM = ['#ffffff', '#e8f6ff', '#bce2f8'].map(abgr);
/** Foam that lies on the water at the place (X, Z), and 0 where there is a hole in it. `flow` is how far the water has taken it, and `thin` (0 to 1) how much of it
 *  is gone: at 1 only long torn pieces are left. `open` makes the holes larger here. */
export function foamAt(X: number, Z: number, t: number, flow: number, thin: number, open = 0): number {
  if (open - 0.05 * thin > 1) return 0; const T = held(t, 15), z = Z - flow, drift = sine(X * 0.031 + 1.7 * sine(z * 0.023) + T * 0.4) + sine(z * 0.047 - X * 0.019 + 2 * sine(X * 0.017 + 2)), hole = thin * (1.05 + 0.55 * drift) + open; if (hole > 1) return 0;
  const sway = sine(X * 0.05 + T) * 5 + sine(z * 0.07 + X * 0.03) * 6, all = 0.58 * lace(X * 0.62 + sway, z * 0.36 + X * 0.1) + 0.42 * lace(X * 1.5 + 31, z * 1.1 + sway); if (all < hole) return 0; return FOAM[all - hole < 0.05 && hole > 0.02 ? 2 : all < 0.3 + 0.05 * drift ? 2 : all < 0.46 + 0.07 * drift ? 1 : 0]!;
}
