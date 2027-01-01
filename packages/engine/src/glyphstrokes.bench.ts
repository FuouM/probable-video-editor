// Benchmark of glyphs taken apart (glyphstrokes.ts): `glyphstrokes.add` moves the parts of 6 lines of the serif (about 300 parts,
// as many as 30 kanji), each glyph at its own progress, adds them to a GlyphBatch and draws them. The engine fonts hold no kanji.
// Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const LINES = ['Every copy of a copy is a little less than the one', 'i jij: a % sign; an ellipsis... and "quotes"?!'];

const add = defineBench({
  id: 'glyphstrokes.add',
  kind: 'pass',
  async setup() {
    const [{ makeRT }, hbt, { F }, { setType }, gs] = await Promise.all([import('./gl'), import('./hbtext'), import('./type'), import('./typeset'), import('./glyphstrokes')]);
    const font = (await hbt.loadHb()).family(F.serif(600)), sets = LINES.map((l) => setType(font, l, { size: 64 }));
    return { rt: makeRT(), batch: new hbt.GlyphBatch(new hbt.GlyphAtlas(), 2000), sets, gs, t: 0 };
  },
  run({ renderer }, s) {
    s.t += 0.1;
    s.batch.clear();
    for (let i = 0; i < 6; i++) s.gs.addStrokes(s.batch, s.sets[i % 2]!, { x: 80, y: 140 + i * 150, color: [1, 1, 1], p: (g) => 0.5 + 0.45 * Math.sin(s.t + g.k * 0.3) });
    s.batch.render(renderer, s.rt);
  },
  dispose(_, s) {
    s.batch.dispose();
    s.batch.atlas.texture.dispose();
    s.rt.dispose();
  },
});

export const bench: EffectBench[] = [add];
