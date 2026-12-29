// Cloth in clean steps with fine dots between them, and kana that move with it. It is shared by the curtain of pre-chorus 2 (_sleep-tug-cloth.ts)
// and by interlude 2 (_sleep-drift.ts). All of it is a function of the song time.
import { clamp01, dither, hash, type Hand, type Kit } from './_sleep-kit';

/** The curtain in the room, from its deep fold to its light: violet, then mint. The lightest one is not white. */
export const VEIL = ['#7470ac', '#989acc', '#b8bee0', '#cedce6', '#dfece4', '#eff3e4'] as const;

/** The step of a list of `n` colours for the light `v` (0 to 1). Between two steps there is a narrow border of dots. */
export function step(v: number, n: number, x: number, y: number): number {
  const q = clamp01(v) * (n - 1), a = Math.floor(q); return a >= n - 1 ? n - 1 : dither(x, y, (q - a - 0.5) * 5 + 0.5) ? a + 1 : a;
}

interface Letter {
  c: string; edge?: string; n?: number;
  /** A soft second shadow, this many dots down and to the right of the first one. */
  soft?: string;
  /** 0 to 1: its dots leave with the wind. */
  gone?: number;
  /** Where they go: 1 to the right (default), -1 to the left. */
  way?: number;
  /** How far each row of it is moved, by the dots from its middle. */
  bend?: (dy: number) => number;
}
/** One kana with its middle at (x, y), as a part of the cloth. */
export function kana(k: Kit, p: Hand, ch: string, x: number, y: number, o: Letter): void {
  const g = k.glyph(ch), n = o.n ?? 1, gone = o.gone ?? 0, way = o.way ?? 1, x0 = Math.round(x - (g.w * n) / 2), y0 = Math.round(y - (g.h * n) / 2); if (gone >= 1) return;
  const each = (f: (x: number, y: number) => void) => { for (const [a, b] of g.at) { const Y = y0 + b * n, s = o.bend ? Math.round(o.bend(Y - y)) : 0; if (gone > 0) { const u = clamp01(gone * 1.7 - hash(a, b, 3) * 0.7); if (u >= 1) continue; f(x0 + a * n + s + way * u * u * (26 + hash(a, b, 4) * 30), Y - u * (4 + hash(a, b, 5) * 14)); } else f(x0 + a * n + s, Y); } };
  if (o.soft) each((a, b) => p.rect(a + n, b + n, n, n, o.soft!)); if (o.edge && gone < 0.3) each((a, b) => p.rect(a - 1, b - 1, n + 2, n + 2, o.edge!)); each((a, b) => p.rect(a, b, gone > 0.4 ? 1 : n, gone > 0.4 ? 1 : n, o.c));
}
