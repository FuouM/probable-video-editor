// Board of `@pve/engine/textmorph`: three pairs of neighbouring lines of the song. The characters that both lines have glide
// to their new places, the others melt, and the new ones come out of a blur. The first two rows turn as one. In the last row
// each character leaves on its own syllable. `bun run pve board video/scenes/textmorph-board.ts -p igaku --at 0.3,0.6,0.9,1.5
// --sheet <png>` (`--video <mp4> --seconds 2.4` for the motion).
import type * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { clearRT } from '@pve/engine/gl';
import { GlyphAtlas, GlyphBatch, loadHb } from '@pve/engine/hbtext';
import { lineNo } from '@pve/engine/lyrics';
import { NO_FILM_POST } from '@pve/engine/post';
import { LIN } from '@pve/engine/palette';
import { writtenParts } from '@pve/engine/textblock';
import { addMorph, matchText, type TextMorph } from '@pve/engine/textmorph';
import { charStarts, particlesOf, setType, sungAt } from '@pve/engine/typeset';
import { prog } from '@pve/engine/util';

/** The index of the old and the new line, and whether the new one comes syllable by syllable. */
const ROWS: [from: number, to: number, sung: boolean][] = [[17, 23, false], [50, 51, false], [21, 22, true]];

export default class TextMorphBoard extends Scene {
  private batch!: GlyphBatch;
  private rows: { m: TextMorph; starts: number[]; t0: number; sung: boolean }[] = [];

  override async init() {
    const hb = await loadHb(), serif = await hb.font(this.ctx.asset('noto-serif-jp-wght'));
    this.batch = this.own(new GlyphBatch(new GlyphAtlas(), 400, { blur: true }));
    const set = (i: number) => {
      const line = lineNo(this.ctx.lyrics, i);
      return setType(serif, line.written!.jp, { size: 140, vars: { wght: 800 }, rules: true, particles: particlesOf(line), align: 'center' });
    };
    for (const [from, to, sung] of ROWS) {
      const line = lineNo(this.ctx.lyrics, to);
      this.rows.push({ m: matchText(set(from), set(to)), starts: charStarts(writtenParts(line)), t0: line.start, sung });
    }
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { renderer } = this.ctx, b = this.batch;
    clearRT(renderer, out, LIN.ink);
    b.clear();
    this.rows.forEach(({ m, starts, t0, sung }, i) => {
      addMorph(b, m, { from: [960, 260 + i * 330], color: LIN.bone, p: sung ? sungAt(starts, t0 + f.lt - 0.3, 0.35, 0.1) : prog(f.lt, 0.3, 0.9) });
    });
    b.render(renderer, out);
    return NO_FILM_POST;
  }
}
