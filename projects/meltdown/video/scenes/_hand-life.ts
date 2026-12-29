// What fills a place: the people far away and near, wires, birds, washing. Every thing here has two
// drawings and its own rhythm, so that a place moves in many small parts and never as one.
import { hash, stepT } from '@pve/engine/util';
import { H, W, type Hand, type P2 } from './_hand';

export const TAU = Math.PI * 2;
/** The seconds of the place in steps of `fps` drawings, for a thing that travels. */
const onStep = (p: Hand, fps = 6) => stepT(p.t, fps);

/** A line that hangs between two points. Gives back the point at 0 to 1. */
export function sag(p: Hand, a: P2, b: P2, deep: number, c: string, w = 1): (k: number) => P2 {
  const at = (k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + deep * 4 * k * (1 - k)], pts: P2[] = [];
  for (let i = 0; i <= 12; i++) pts.push(at(i / 12));
  p.path(pts, c, w); return at;
}

/** Somebody far away, 4 to 5 dots wide and about 9 tall. They shift their weight now and then. */
export function far(p: Hand, x: number, y: number, c: string, hair: string, seed: number, up = false) {
  const b = p.beat(14, 2, seed) === 0 ? 1 : 0;
  p.rect(x - 1, y - 2, 1, 3, c); p.rect(x + 1, y - 2, 1, 3, c); p.rect(x - 1, y - 6 - b, 3, 4 + b, c); p.dot(x - 2, y - 4 - b, c); p.dot(x + 2, y - 4 - b, c); p.rect(x - 1, y - 9 - b, 3, 3, hair);
  if (up) { const s = p.beat(2, 3, seed); p.path([[x + 2, y - 5 - b], [x + 3 + s, y - 9 - b]], c); }
}

/** A bird on a wire, or in the air when `fly` is true. */
export function bird(p: Hand, x: number, y: number, c: string, seed: number, fly = false) {
  if (fly) { const u = p.beat(2, 5, seed); p.path([[x - 3, y - (u ? 2 : -1)], [x, y], [x + 3, y - (u ? 2 : -1)]], c); return; }
  const d = p.beat(7, 1.5, seed) < 2 ? -1 : 1; p.rect(x - 2, y - 3, 4, 3, c); p.rect(x + d * 2 - 1, y - 5, 2, 2, c); p.dot(x + d * 3, y - 4, c); p.dot(x - d * 3, y - 1, c);
}

/** Small washing on a line `at` (from `sag`): shirts, socks, a towel. `n` pieces, each blows on its own. */
export function washingOn(p: Hand, at: (k: number) => P2, n: number, inks: readonly string[], seed: number, s = 1) {
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.6 + hash(i, seed) * 0.3) / (n + 0.4)), c = inks[Math.floor(hash(i, seed, 1) * inks.length)]!, w = p.beat(2, 2.5, i + seed), kind = Math.floor(hash(i, seed, 2) * 3);
    if (kind === 0) { p.rect(x - 2 * s, y + 1, 5 * s, 2 * s, c); p.rect(x - s + w, y + 1 + s, 3 * s, 4 * s, c); }
    else if (kind === 1) { p.rect(x, y + 1, 2 * s, 4 * s, c); p.rect(x + w, y + 1 + 4 * s, 3 * s, s, c); }
    else p.rect(x - s, y + 1, 4 * s, (5 + w) * s, c);
  }
}

/** The back of a head that is near, cut by the edge of the picture. It breathes. `rim` is the light on it. */
export function near(p: Hand, x: number, y: number, r: number, c: string, rim: string, seed: number, from: 1 | -1 = 1) {
  const b = p.beat(9, 1.5, seed) < 3 ? 1 : 0, y0 = y - b;
  p.blob(x, y0 + r * 1.9, r * 1.9, r * 0.95, c, seed + 1, 0.03, false); p.rect(x - r * 1.9, y0 + r * 1.9, r * 3.8, H, c); p.rect(x - r * 0.45, y0 + r * 0.6, r * 0.9, r, c);
  p.blob(x, y0, r, r * 1.12, c, seed, 0.03, false);
  for (let i = 0; i < r * 5; i++) { const a = -Math.PI / 2 + from * (i / (r * 5) - 0.12) * 1.9; p.dot(x + Math.cos(a) * r * 0.97, y0 + Math.sin(a) * r * 1.08, rim); if (hash(i >> 2, seed) < 0.4) p.dot(x + Math.cos(a) * r * 0.86, y0 + Math.sin(a) * r * 0.96, rim); }
  for (let i = 0; i < r * 1.4; i++) if (hash(i >> 1, seed, 3) < 0.8) p.dot(x + from * (r * 0.5 + i), y0 + r * (1.02 + (i / (r * 1.4)) ** 2 * 0.62), rim);
}

/** Dust, moths, paper: `n` dots that wander on their own ways. */
export function dust(p: Hand, n: number, c: string, seed: number, dx: number, dy: number, keep: (x: number, y: number) => boolean = () => true) {
  const t = onStep(p, 8);
  for (let i = 0; i < n; i++) {
    const s = 0.5 + hash(i, seed, 3), x = (((hash(i, seed) * W + t * dx * s + Math.sin(t * s + i) * 4) % W) + W) % W, y = (((hash(i, seed, 1) * H + t * dy * s) % H) + H) % H;
    if (keep(x, y)) p.dot(x, y, c);
  }
}
