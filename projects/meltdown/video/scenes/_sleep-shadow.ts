// The shadows of the two in "Sleep". There are two kinds, so that they are the same in all scenes (the director):
//   laid   a window, the sun or the moon is behind somebody: the shadow is the figure itself, and it lies on the floor toward us
//   under  the light comes from all sides, or somebody runs: a small round shadow on the ground, which gets smaller when the feet leave it
// Both have hard edges and one tone. The pull at the ribbon (_sleep-tug-ribbon.ts) and the shore (`moonShadow` in _sleep-shore.ts) have the first kind, too.
import { castShadow } from '@pve/engine/dotcast';
import { abgr, blend } from '@pve/engine/dotpage';
import { cut, type Actor } from './_cast';
import type { Hand } from './_sleep-kit';

/** The shadow of `actor`, who stands at (x, y), on the floor toward us. `aside` is how far it goes to the side for each row that it comes nearer: away from the light. */
export function laid(p: Hand, t: number, actor: Actor, x: number, y: number, color: string, k: number, aside: number, long = 0.62) { if (k > 0.02) castShadow(p, cut(t, actor), x, y + 1, { color, k, lean: aside * long, long }); }
/** The shadow under somebody whose feet are `high` dots over the ground row `y`. `floor` says which row the ground has at a column, or null where there is none: the shadow never
 *  hangs in the air beside a roof. */
export function under(p: Hand, x: number, y: number, high: number, color: string, floor: (x: number) => number | null = () => y) {
  const c = abgr(color), w = Math.round(11 - Math.min(5, high / 4)), X = Math.round(x); for (let i = -w; i <= w; i++) { const row = floor(X + i); if (row === null || Math.abs(row - y) > 2) continue; p.each(X + i, Math.round(row), 1, Math.abs(i) < w - 2 ? 3 : 2, (v, _x, b) => (b === Math.round(row) && Math.abs(i) > w - 2 ? v : blend(v, c, 15))); }
}
