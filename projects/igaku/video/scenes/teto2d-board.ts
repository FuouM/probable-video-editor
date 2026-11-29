// Board of Teto (`DRAWER` of `_cast.ts`) on the print sheet. `pve board video/scenes/teto2d-board.ts -p igaku --at a,b,..`:
// before 0.25 the whole figure and her head close up. 0.25..0.5 three close-ups (chest, skirt, boots) framed like the
// reference crops. 0.5..0.75 the named poses of the kit. From 0.75 the genera of `GENERA` (`@pve/characters/teto/genes`),
// one sub-variant per frame.
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { print2d, label, type Print2D } from './_print2d';
import { DRAWER, express, variantAt, type CastPose } from './_cast';
import { teto } from './_kit';
import type { ExprName, Viseme } from '@pve/engine/puppet';

function view(c: CanvasRenderingContext2D, box: [number, number, number, number], ux: number, uy: number, x: number, y: number, scale: number, pose: CastPose = {}) {
  c.save();
  c.beginPath();
  c.rect(...box);
  c.clip();
  DRAWER.draw(c, x - ux * scale, y - uy * scale, scale, pose);
  c.restore();
}

export default class Teto2DBoard extends Scene {
  p!: Print2D;

  override async init() {
    this.p = await print2d(this.ctx);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const c = this.p.begin();
    if (f.lt < 0.2) {
      DRAWER.draw(c, 520, 1060, 1.02, {});
      view(c, [1000, 0, 920, 1080], 0, -890, 1460, 560, 2.9);
    } else if (f.lt < 0.4) {
      view(c, [0, 0, 636, 1080], 0, -640, 318, 540, 2.6);
      view(c, [642, 0, 636, 1080], 20, -440, 960, 540, 2.4);
      view(c, [1284, 0, 636, 1080], 0, -110, 1602, 540, 3.0);
    } else if (f.lt < 0.56) {
      // the named poses of the kit, at a song time with drums
      const a = this.ctx.audio;
      (['idle', 'resist', 'coverEars', 'wave', 'sleep', 'victory'] as const).forEach((n, i) => teto(c, a, 20.2, 170 + i * 316, 1040, 0.8, n, {}, this.ctx.lyrics));
    } else if (f.lt < 0.72) {
      // Showcase of redesigned spring legs + new clinic & mechanical variants (0.60 beat 1, 0.66 beat 2)
      const a = this.ctx.audio, beat = f.lt < 0.64 ? 0 : 2;
      const show: [string, string][] = [
        ['spring', 'Bane (spring)'], ['syringe', 'Chusha (syringe)'], ['scissor', 'Hasami (scissor)'], ['plug', 'Koodo (plug)'],
        ['wing', 'Tsubasa (wing)'], ['horn', 'Tsuno (horn)'], ['blade', 'Gisoku (blade)'], ['tagame', 'Tagame (bug)'],
      ];
      show.forEach(([id, title], i) => {
        const x = 240 + (i % 4) * 480, y = i < 4 ? 500 : 1030;
        teto(c, a, 20.2, x, y, 0.44, 'idle', express(variantAt(id, beat), { turn: 0.4, snap: 0.3 }), this.ctx.lyrics);
        label(c, `${title} b${beat}`, x, y + 32, { size: 22, font: 'mono', align: 'center' });
      });
    } else if (f.lt < 0.86) {
      // All 8 syllable visemes close up
      const vs: [Viseme, string][] = [
        ['closed', 'closed (m/b/p)'], ['a', 'a (あ/ka)'], ['i', 'i (い/ki)'], ['u', 'u (う/ku)'],
        ['e', 'e (え/ke)'], ['o', 'o (お/ko)'], ['fv', 'fv (ふ/f/v)'], ['n', 'n (ん/hum)'],
      ];
      vs.forEach(([v, name], i) => {
        const cx = 240 + (i % 4) * 480, cy = i < 4 ? 270 : 810;
        view(c, [cx - 236, cy - 260, 472, 520], 0, -860, cx, cy, 2.35, { viseme: v, expr: v === 'closed' ? 'neutral' : 'sing' });
        label(c, name, cx, cy + 235, { size: 28, font: 'mono', align: 'center' });
      });
    } else {
      // All 10 expression presets close up
      const exs: ExprName[] = ['neutral', 'happy', 'smug', 'angry', 'sad', 'shock', 'wince', 'tired', 'blank', 'sing'];
      exs.forEach((ex, i) => {
        const cx = 192 + (i % 5) * 384, cy = i < 5 ? 270 : 810;
        const viseme: Viseme | undefined = ex === 'sing' ? 'a' : ex === 'shock' ? 'o' : undefined;
        view(c, [cx - 188, cy - 260, 376, 520], 0, -870, cx, cy, 1.95, { expr: ex, ...(viseme ? { viseme } : {}) });
        label(c, ex, cx, cy + 235, { size: 26, font: 'mono', align: 'center' });
      });
    }
    this.p.print(out, f.t, { clean: true });
    return { ...NO_FILM_POST };
  }
}
