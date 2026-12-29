// What crowds the impossible place of verse 2 in "Sleep" (_sleep-maze.ts), made of the solids of the engine (`@pve/engine/dotsolid`).
import { STANDS, type Cell, type Solid, type Stand } from '@pve/engine/dotsolid';
import { hash } from './_sleep-kit';

/** The materials of a place. */
export interface Dress { stones: readonly number[]; glow: readonly number[]; roof: readonly number[]; dark: number; rail: number; green: number }
/** One thing of a crowded place at `at`, by its seed: flights that go on in another way, bridges, towers, triangles. `m` lists the stones, and
 *  the rest are the materials of its parts. */
export function thing(s: Solid, at: Cell, seed: number, o: Dress) {
  const h = (n: number) => hash(seed, n, 401), m = o.stones[Math.floor(h(0) * o.stones.length)]!, d = STANDS[Math.floor(h(1) * STANDS.length)]!, kind = h(2), go = (p: Cell, k: Stand, a: number, b: number, c: number): Cell => [p[0] + k[0][0] * a + k[1][0] * b + k[2][0] * c, p[1] + k[0][1] * a + k[1][1] * b + k[2][1] * c, p[2] + k[0][2] * a + k[1][2] * b + k[2][2] * c];
  if (kind < 0.44) { // a flight, a landing with a door, and a flight to the side
    const n = 7 + Math.floor(h(3) * 8), run = h(4) < 0.6 ? 1 : 2, wide = 3 + Math.floor(h(5) * 3); s.stairs(at, d, n, run, wide, m, o.rail); const land = go(at, d, n * run, 0, n); s.put(land, d, [0, -1, -2], [7, wide + 3, 2], m);
    s.put(land, d, [6, 0, 0], [2, wide + 1, 9], m); s.put(land, d, [5, 1, 0], [1, 2, 5], o.glow[seed % o.glow.length]!); s.put(land, d, [5, 0, 9], [4, wide + 1, 1], o.roof[seed % o.roof.length]!);
    const side: Stand = [d[1], [-d[0][0], -d[0][1], -d[0][2]], d[2]]; s.stairs(go(at, d, n * run + 4, wide + 2, n), side, 5 + Math.floor(h(6) * 6), 1, 4, m, o.rail);
    if (h(7) < 0.6) { s.put(land, d, [1, -1, 0], [2, 2, 2], o.roof[(seed + 1) % o.roof.length]!); s.put(land, d, [1, -1, 2], [2, 2, 2], o.green); }
  } else if (kind < 0.62) { const long = 16 + 7 * Math.floor(h(3) * 3); s.arches(at, d, long, 4, 8 + Math.floor(h(4) * 8), m, o.rail); s.stairs(go(at, d, 4, 0, 0), d, 6, 2, 4, m, 0); for (let i = 0; i < 3; i++) if (h(8 + i) < 0.6) { s.put(at, d, [long - 3 - i * 5, 1, 0], [1, 1, 5], o.rail); s.put(at, d, [long - 3 - i * 5, 1, 5], [2, 2, 2], o.glow[i % o.glow.length]!); } }
  else if (kind < 0.84) { const a = 5 + Math.floor(h(3) * 4), c = 13 + Math.floor(h(4) * 14); s.tower(at, a, c, m, o.roof[Math.floor(h(5) * o.roof.length)]!, seed, o.glow, o.dark, (['roof', 'teeth', 'dome'] as const)[Math.floor(h(6) * 3)]!); s.stairs([at[0] + a, at[1], at[2] + 2], STANDS[h(7) < 0.5 ? 1 : 0]!, 8, 1, 3, m, o.rail); if (h(8) < 0.6) s.tower([at[0] + a + 1, at[1] - 2, at[2] - 5], a - 2, c - 3, o.stones[(seed + 1) % o.stones.length]!, o.roof[(seed + 1) % o.roof.length]!, seed + 9, o.glow, o.dark, 'teeth'); }
  else { const t = 2 + Math.floor(h(3) * 2), long = t * 5 + Math.floor(h(4) * 6); s.tribar(at, long, t, [m, o.stones[(seed + 1) % o.stones.length]!, o.stones[(seed + 2) % o.stones.length]!]); }
}
