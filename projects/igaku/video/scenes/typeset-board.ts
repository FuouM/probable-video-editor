// Board of `@pve/engine/typeset`: lines of the song in a plain setting (left) and set by the hand rules (right): smaller
// particles, a larger first character, closer kana. The last row runs down the page. Each character rises on its own syllable.
// `bun run pve board video/scenes/typeset-board.ts -p igaku --at 0.9,1.5,3 --sheet <png>`.
import type * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { clearRT } from '@pve/engine/gl';
import { addText, GlyphAtlas, GlyphBatch, loadHb, type HbFont } from '@pve/engine/hbtext';
import { lineNo } from '@pve/engine/lyrics';
import { NO_FILM_POST } from '@pve/engine/post';
import { LIN } from '@pve/engine/palette';
import { writtenParts } from '@pve/engine/textblock';
import { addSet, charStarts, particlesOf, progressOf, setType, sungAt, type SetText } from '@pve/engine/typeset';
import { ease } from '@pve/engine/util';

const ACROSS = [18, 27, 33], DOWN = [16, 7], SIZE = 78, SIZE_DOWN = 62, VARS = { wght: 800 };
const COLS = [{ x: 90, rules: false }, { x: 1010, rules: true }];

interface Item { set: SetText; x: number; y: number; starts: number[]; t0: number }

export default class TypesetBoard extends Scene {
  private batch!: GlyphBatch;
  private serif!: HbFont;
  private sans!: HbFont;
  private items: Item[] = [];

  override async init() {
    const hb = await loadHb();
    this.serif = await hb.font(this.ctx.asset('noto-serif-jp-wght'));
    this.sans = await hb.font(this.ctx.asset('noto-sans-wght'));
    this.batch = this.own(new GlyphBatch(new GlyphAtlas(), 1000));
    for (const { x, rules } of COLS) {
      const item = (i: number, x: number, y: number, dir: 'ltr' | 'ttb') => {
        const line = lineNo(this.ctx.lyrics, i);
        this.items.push({ set: setType(this.serif, line.written!.jp, { size: dir === 'ttb' ? SIZE_DOWN : SIZE, vars: VARS, dir, rules, particles: particlesOf(line) }), x, y, starts: charStarts(writtenParts(line)), t0: line.start });
      };
      ACROSS.forEach((i, n) => item(i, x, 210 + n * 118, 'ltr'));
      DOWN.forEach((i, n) => item(i, x + 400 - n * 130, 520, 'ttb'));
    }
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { renderer } = this.ctx, b = this.batch;
    clearRT(renderer, out, LIN.ink);
    b.clear();
    COLS.forEach((c) => addText(b, this.sans, c.rules ? 'rules: true' : 'plain', { x: c.x, y: 90, size: 30, color: LIN.signal, vars: { wght: 500 } }));
    for (const it of this.items) {
      const p = sungAt(it.starts, it.t0 + f.lt, 0.25);
      addSet(b, it.set, { x: it.x, y: it.y, color: LIN.bone, each: (o, g) => {
        const q = progressOf(p, g);
        o.y += (1 - ease.outCubic(q)) * g.size * 0.25;
        o.alpha = q;
        return q > 0;
      } });
    }
    b.render(renderer, out);
    return NO_FILM_POST;
  }
}
