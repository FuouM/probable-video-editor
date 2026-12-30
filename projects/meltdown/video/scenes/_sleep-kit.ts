// What the shots of "Sleep" (treatment.md) share: the page of 320 x 180 dots, the kana of the sung lines, light and
// shade as dots, and Rin. All of it is a function of the song time.
import { clamp01, hash, lerp, smoothstep, hypot } from '@pve/engine/util';
import type * as THREE from 'three';
import { DotDepth } from '@pve/engine/dotdepth';
import { FigureWatch } from '@pve/engine/dotfigures';
import type { PixelFont } from '@pve/engine/type';
import { kanaOf, syllables, type Kana, type Line } from '@pve/engine/lyrics';
import { bayer, dither, inksIn, mix, turned } from '@pve/engine/dotpage';
import { glow, haze, shade } from '@pve/engine/dotlight';
import { H, Hand, W, type Inks, type P2, type Rows } from './_hand';
import { PIXEL_INKS, pixelRin, type Mouth, type PixelPose } from './_pixel-rin';
import { mouthFor } from './_pixel-rin-acts';
import type { HalfDots } from '@pve/engine/dotscale';
import type { WallView } from './_sleep-wall';
import type { ShelfView } from './_sleep-shelf-zoom';
import type { ZoomView } from './_sleep-zoom';

export { H, W, Hand, bayer, clamp01, dither, glow, hash, haze, lerp, mix, shade, turned };
export type { Inks, Kana, P2, Rows };
export const BEAT = 60 / 165, BAR = BEAT * 4;
/** Where bar `n` (up to 47) starts, and a beat of it from 1. After bar 47 a bar of two beats moves the grid. */
export const bar = (n: number, beat = 1) => (n - 1) * BAR + (beat - 1) * BEAT;
/** The colours of the night. Lamps are what a lit room looks like. */
export const NIGHT = { black: '#07060f', sky: '#0d0c22', sky2: '#16153a', wall: '#1b1a3c', wall2: '#24234e', edge: '#3a3a78', line: '#0c0b1c', glow: '#4a3f86', star: '#e8ecff' } as const;
export const LAMPS = ['#f0b04c', '#9cc8a0', '#f0dca0', '#4c78b8', '#e08a3c', '#d88c94', '#4ca0a0', '#c8a0d8'] as const;

export const CREAM = '#fff4d0';
/** One of a list, by a hash (0..1). */
export const pickOf = <T>(list: readonly T[], h: number): T => list[Math.min(list.length - 1, Math.floor(h * list.length))]!;
/** Which of `n` small drawings shows at `t`, `fps` a second. Each `seed` has its own rhythm. */
export const turn = (t: number, n: number, fps: number, seed = 0) => Math.floor(t * fps + hash(seed, 77) * n) % n;
/** 0 to 1 between two times, and 0..1 with a soft start and end. */
export const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const soft = (u: number) => smoothstep(0, 1, u);
/** The move of this video: 0 to 1 in `d` seconds. It gets faster until it stops dead at `at`, so put `at` on a beat. Then hold. */
export const slam = (t: number, at: number, d = 0.36) => { const u = ramp(t, at - d, at); return Math.min(1, u * u * (2.2 - 1.2 * u)); };
/** The shake after a landing at `at`, in whole dots: `n` too far, back, and still after 0.35 s. */
export const jolt = (t: number, at: number, n = 3) => { const s = t - at; return s <= 0 || s > 0.35 ? 0 : Math.round(n * 1.4 * Math.sin(s * 28) * Math.exp(-s * 9)); };
/** Song time in steps of `fps` drawings a second. Figures and small life use 8 to 12, a moving camera uses `t`. */
export const held = (t: number, fps = 12) => Math.floor(t * fps + 1e-6) / fps;
/** Breathing, 0 or 1. Each `seed` has its own time. */
export const breath = (t: number, seed: number) => (Math.floor(t * 0.9 + seed) % 2 ? 1 : 0);
/** Inks, each one mixed toward `to` by `k` (0..1). */
export const mixed = (inks: Inks, to: string, k: number): Inks => Object.fromEntries(Object.entries(inks).map(([n, c]) => [n, mix(c, to, k)]));
/** A smooth line through points, as dots that are next to each other. */
export function through(pts: readonly P2[]): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!, n = Math.max(1, Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) * 1.3));
    for (let j = i ? 1 : 0; j <= n; j++) { const u = j / n, go = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3); out.push([go(0), go(1)]); }
  }
  return out;
}
/** An empty ring of dots with `gaps` (0..1) of it left out. */
export function ring(p: Hand, x: number, y: number, r: number, c: string, flat = 1, gaps = 0, seed = 0) { const n = Math.ceil(r * 6.3); for (let i = 0; i < n; i++) if (hash(i, seed, 8) >= gaps) p.dot(x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r * flat, c); }

/** The clock at 0:39 to 0:40.3: the middle and the radius of its face. */
export const DIAL = { x: 160, y: 92, r: 78 } as const;

/** Who is drawn, for the check of `pve dots --figures`. */
export const FIGURES = new FigureWatch(/^(_sleep-kit|_sleep-other|_sleep-bond|_cast)\.ts$/);
/** What the check reads of a pose. */
export const marksOf = ({ eyes = 'open', mouth = 'none', bare }: PixelPose) => ({ eyes, mouth, bow: bare ? 'off' : 'on' });

/** All orders in depth of the video, for the check of `pve dots --order`. */
export const SPACES: DotDepth<Hand>[] = [];
/** The order in depth of one scene (`@pve/engine/dotdepth`): each thing says where it stands, and no scene sorts by hand. A scene that draws another one has a space of its own. */
export function depthSpace(): DotDepth<Hand> { const s = new DotDepth<Hand>(() => new Hand()); s.depths = false; SPACES.push(s); return s; }

/** Words of the song that are written in katakana. */
const LOAN = new Set(['raitaa', 'kaaten', 'terebi', 'beranda', 'garasu', 'areguro', 'ajitee', 'eeteru']);
interface Glyph { at: readonly P2[]; w: number; h: number }
export class Kit {
  /** The page that is shown, and two more to compose with. */
  readonly page = new Hand(); readonly a = new Hand(); readonly b = new Hand();
  /** The page of half dots under the page (`HalfDots`), when the shot sets it. */
  fine: HalfDots | null = null;
  /** The city wall over the page (_sleep-wall.ts), when the shot sets it. It is empty at the start of each frame. */
  wall: WallView | null = null;
  /** The view from `page` (the house) into `b` (the city) through her wall (_sleep-zoom.ts), when the shot sets it. */
  zoom: ZoomView | null = null;
  /** The view from `page` (the lamp room) into the shelf on its wall (_sleep-shelf-zoom.ts), when the shot sets it. */
  shelf: ShelfView | null = null;
  /** A pass of a part on the GPU over the page, when its shot sets it. It is empty at the start of each frame. */
  over: ((page: THREE.Texture) => THREE.Texture) | null = null;
  private glyphs = new Map<string, Glyph>();
  private sung = new Map<number, Kana[]>();
  constructor(readonly font: PixelFont, readonly lines: readonly Line[]) {}

  /** The dots of one letter (kana or kanji), its corner at (0, 0). About 16 x 16. */
  glyph(ch: string): Glyph {
    let g = this.glyphs.get(ch);
    if (!g) {
      const raw: P2[] = []; this.font.draw({ put: (x, y) => { raw.push([x, y]); } }, ch, 0, 0, 1, 0);
      const x0 = Math.min(...raw.map((q) => q[0])), y0 = Math.min(...raw.map((q) => q[1])), at = raw.map(([x, y]) => [x - x0, y - y0] as const);
      g = { at, w: Math.max(...at.map((q) => q[0])) + 1, h: Math.max(...at.map((q) => q[1])) + 1 }; this.glyphs.set(ch, g);
    }
    return g;
  }
  /** The kana of lyric line `i`, each with the time `at` that it is sung. `word` is the index of its word. */
  kana(i: number): readonly Kana[] { let k = this.sung.get(i); if (!k) this.sung.set(i, (k = kanaOf(this.lines[i]!, LOAN))); return k; }
  /** One letter with its middle at (x, y). Each of its dots is n x n. `edge` draws an outline first. */
  put(p: Hand, ch: string, x: number, y: number, c: string, n = 1, edge?: string) {
    const g = this.glyph(ch), x0 = Math.round(x - (g.w * n) / 2), y0 = Math.round(y - (g.h * n) / 2);
    if (edge) for (const [a, b] of g.at) p.rect(x0 + a * n - 1, y0 + b * n - 1, n + 2, n + 2, edge);
    for (const [a, b] of g.at) p.rect(x0 + a * n, y0 + b * n, n, n, c);
  }
  /** A line of small text, its left end at x and its top at y. */
  text(p: Hand, s: string, x: number, y: number, c: string) { this.font.draw({ put: (a, b) => p.dot(x + a, y + b, c) }, s, 0, 0, 1, 0); }
  /** The mouth of the voice at `t`: the vowel of the syllable that is sung. */
  mouth(t: number): Mouth {
    const l = this.lines.findLast((x) => x.start <= t + 0.02); if (!l || t > l.end) return 'none';
    const y = syllables(l).findLast((x) => x.start <= t + 0.02); return y && t < y.end - 0.03 ? mouthFor(y.text.toLowerCase().at(-1)) : 'none';
  }
}
/** Rin's inks in a light. */
export const lit = (to: string, k: number): Inks => inksIn(PIXEL_INKS, to, k);
/** Rin in a pose, 40 dots tall, with her feet at (x, y). A pose that lies has its lowest side at y. */
export function rin(p: Hand, pose: PixelPose, x: number, y: number, inks: Inks = PIXEL_INKS) { if (FIGURES.on) FIGURES.saw('Rin', marksOf(pose), inks); p.spr(pixelRin(pose), inks, x, y); }
