// Board of `@pve/engine/glyphstrokes`: three lines of the song whose kanji move stroke by stroke, each character on its own
// syllable. The first line gathers, the second is stamped in writing order, the third bursts as it is sung.
// `bun run pve board video/scenes/strokes-board.ts -p igaku --at 0.5,1.2,2 --sheet <png>` (`--video <mp4> --seconds 3` for the motion).
import type * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { clearRT } from '@pve/engine/gl';
import { addStrokes, strokeMoves, type StrokeMove } from '@pve/engine/glyphstrokes';
import { addText, GlyphAtlas, GlyphBatch, loadHb, type HbFont } from '@pve/engine/hbtext';
import { lineNo } from '@pve/engine/lyrics';
import { NO_FILM_POST } from '@pve/engine/post';
import { LIN } from '@pve/engine/palette';
import { writtenParts } from '@pve/engine/textblock';
import { charStarts, particlesOf, progressOf, setType, sungAt, type SetText } from '@pve/engine/typeset';

const ROWS: { line: number; label: string; move: StrokeMove; dur: number; leaves?: boolean }[] = [
  { line: 33, label: 'gather', move: strokeMoves.gather, dur: 0.55 },
  { line: 16, label: 'stamp', move: strokeMoves.stamp, dur: 0.45 },
  { line: 27, label: 'scatter', move: strokeMoves.scatter, dur: 0.8, leaves: true },
];

export default class StrokesBoard extends Scene {
  private batch!: GlyphBatch;
  private sans!: HbFont;
  private rows: { set: SetText; starts: number[]; t0: number; row: (typeof ROWS)[number] }[] = [];

  override async init() {
    const hb = await loadHb(), serif = await hb.font(this.ctx.asset('noto-serif-jp-wght'));
    this.sans = await hb.font(this.ctx.asset('noto-sans-wght'));
    this.batch = this.own(new GlyphBatch(new GlyphAtlas(), 2000));
    for (const row of ROWS) {
      const line = lineNo(this.ctx.lyrics, row.line);
      this.rows.push({
        set: setType(serif, line.written!.jp, { size: 190, vars: { wght: 800 }, rules: { head: 1 }, particles: particlesOf(line), align: 'center' }),
        starts: charStarts(writtenParts(line)), t0: line.start, row,
      });
    }
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { renderer } = this.ctx, b = this.batch;
    clearRT(renderer, out, LIN.ink);
    b.clear();
    this.rows.forEach(({ set, starts, t0, row }, i) => {
      const y = 265 + i * 335, sung = sungAt(starts, t0 + f.lt, row.dur);
      addText(b, this.sans, row.label, { x: 60, y: y - 215, size: 28, color: LIN.signal, vars: { wght: 500 } });
      addStrokes(b, set, { x: 960, y, color: LIN.bone, p: row.leaves ? (g) => 1 - progressOf(sung, g) : sung, move: row.move });
    });
    b.render(renderer, out);
    return NO_FILM_POST;
  }
}
