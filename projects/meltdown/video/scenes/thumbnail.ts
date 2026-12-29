// The cover of the video, not a clip (video.json does not name it): Rin awake in her window in the dark house, and the name of the song as a neon sign
// that melts. It shows nothing of the story after the intro.
//   bun run pve board video/scenes/thumbnail.ts -p meltdown --out projects/meltdown/out/thumbnail.png
import type * as THREE from 'three';
import { abgr, blend } from '@pve/engine/dotpage';
import { shine } from '@pve/engine/dotlight';
import type { Frame, PostOverrides } from '@pve/engine/scene';
import { H, W, hash, mix, ramp, type Hand, type Kit, type Rows } from './_sleep-kit';
import { MELTDOWN, TITLE } from './_sleep-wall';
import Sleep from './sleep';

const INK = '#12102e';
/** Each dot (a, b) of the letters `all`, with its letter. */
const cells = (all: readonly Rows[], f: (i: number, a: number, b: number, on: (da: number, db: number) => boolean) => void) => all.forEach((rows, i) => rows.forEach((row, b) => { for (let a = 0; a < row.length; a++) if (row[a] === '#') f(i, a, b, (da, db) => rows[b + db]?.[a + da] === '#'); }));
/** Each dot of the picture gets 2 x 2 dots. Her window, whose middle is at (161, 80), comes to (x, y). The name is on the dark side of it. */
function near(p: Hand, x: number, y: number) {
  const old = p.dots.slice(), dark = abgr('#0c0a24'); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) p.dots[b * W + a] = blend(old[(Math.floor((b - y) / 2) + 80) * W + Math.floor((a - x) / 2) + 161]!, dark, Math.round(15 * ramp(a, 150, 196)));
}
/** The four letters are tubes of neon, two by two, `N` dots for one dot of a letter. Each has the colour of its glass and of its light. */
const N = 4, AT = (i: number) => [181 + (i % 2) * 17 * N, 8 + (i >> 1) * 72] as const;
const GLASS = ['#ff5c9c', '#ff5c9c', '#48ccf8', '#48ccf8'] as const, HOT = ['#ffe8f4', '#ffe8f4', '#e8fcff', '#e8fcff'] as const;
/** How much of the light of a letter is there: the heart is weak. */
const LIGHT = [1, 0.5, 1, 1] as const;
function sign(p: Hand) {
  for (let i = 0; i < 4; i++) { const [x, y] = AT(i); shine(p, x + 32, y + 32, 62, GLASS[i]!, 0.62 * LIGHT[i]!); }
  // what holds it: a frame of thin bars and two cables from the floor above
  for (const y of [18, 62, 90, 134]) p.rect(177, y, 143, 1, '#38346c'); for (const x of [183, 313]) p.rect(x, 0, 1, 156, '#38346c');
  // the light melts: from some lower ends it runs down, and it falls in drops
  const runs: { i: number; x: number; y: number; l: number }[] = []; cells(TITLE, (i, a, b, on) => { const [x, y] = AT(i); if (!on(0, 1) && !on(-1, 1) && !on(1, 1) && b > 5 && hash(i, a, b, 5) < (i > 1 ? 0.62 : 0.4)) runs.push({ i, x: x + a * N + 1, y: y + b * N + 2, l: Math.round(4 + 15 * hash(i, a, b, 6) ** 1.6) }); });
  for (const pass of [0, 1, 2]) {
    const wide = [5, 3, 1][pass]!, off = 1 - pass, ink = (i: number) => (pass === 0 ? '#1c1440' : mix(pass === 1 ? GLASS[i]! : HOT[i]!, '#3c2c64', 1 - (0.45 + 0.55 * LIGHT[i]!)));
    const tube = (X: number, Y: number, dx: number, dy: number, c: string) => { for (let q = 0; q <= N; q++) p.rect(X + dx * q - off, Y + dy * q - off, wide, wide, c); };
    cells(TITLE, (i, a, b, on) => {
      const [x, y] = AT(i), X = x + a * N + 1, Y = y + b * N + 1, c = ink(i); p.rect(X - off, Y - off, wide, wide, c); if (on(1, 0)) tube(X, Y, 1, 0, c); if (on(0, 1)) tube(X, Y, 0, 1, c);
      for (const d of [1, -1]) if (!on(d, 0) && !on(0, 1) && on(d, 1)) tube(X, Y, d, 1, c);
    });
    for (const { i, x, y, l } of runs) { const c = ink(i); if (pass === 0) { p.rect(x - 1, y, 3, l, c); p.rect(x - 2, y + l - 3, 5, 5, c); } else if (pass === 1) { p.rect(x, y, 1, l, c); p.rect(x - 1, y + l - 2, 3, 2, c); p.dot(x, y + l, c); if (l > 9) p.rect(x, y + l + 5, 1, 2, c); } else p.dot(x - 1, y + l - 2, c); }
  }
  // the English on small boxes with a light in them
  for (let i = 0; i < 8; i++) { const x = 189 + i * 15; p.rect(x, 160, 14, 16, '#4c4488'); p.rect(x + 1, 161, 12, 14, '#241c48'); }
  cells(MELTDOWN, (i, a, b) => p.rect(191 + i * 15 + a * 2, 161 + b * 2, 2, 2, i === 6 ? '#8c7c70' : '#fff0b0'));
}
/** She lies awake at 0:20.95. */
const COVER = 20.95;
export default class extends Sleep {
  protected override kit(): Kit {
    Object.assign(this, { ctx: { ...this.ctx, start: 0, end: 60 } }); const k = super.kit();
    // (no kana and no English: a letter has no dots, and a line has no phrases)
    k.glyph = () => ({ at: [], w: 0, h: 0 }); Object.assign(k, { lines: k.lines.map(({ written: _, ...l }) => l) }); return k;
  }
  protected override flush(k: Kit): void { near(k.page, 88, 88); sign(k.page); }
  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const t = COVER, beat = t / (60 / this.ctx.audio.bpm);
    return super.render({ ...f, t, beat, bar: beat / 4, beatPhase: beat % 1, barPhase: (beat / 4) % 1 }, out);
  }
}
