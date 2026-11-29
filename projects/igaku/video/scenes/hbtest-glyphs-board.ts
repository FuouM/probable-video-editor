// hbtest-board.ts with only its first part (the ~1500 moving lyric glyphs) over the whole one-second board,
// so `pve bench --board` compares it with hbtest-canvas-board.ts frame for frame.
import type { Frame } from '@pve/engine/scene';
import HbTest from './hbtest-board';

export default class HbTestGlyphs extends HbTest {
  protected override T(f: Frame) { return f.lt; }
}
