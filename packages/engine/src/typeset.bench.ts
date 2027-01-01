// Benchmarks of the glyph setting (typeset.ts): `typeset.set` sets 8 Japanese and Latin lines by the hand rules with Canvas2D
// metrics (the work when a text changes), `typeset.add` adds 1500 set glyphs of an engine font to a GlyphBatch, each
// turned about its centre, and draws them.
// Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const JP = ['神っぽいね、それっぽいねって言いながら', '君とLoveの歌を歌う朝に'], LATIN = 'Every copy of a copy is a little less than the one';

const set = defineBench({
  id: 'typeset.set',
  kind: 'helper',
  async setup() {
    const { setType2d } = await import('./typeset');
    return { setType2d, c: document.createElement('canvas').getContext('2d')!, sink: 0 };
  },
  run(_, s) {
    for (let i = 0; i < 8; i++) s.sink += s.setType2d(s.c, JP[i % 2]!, { size: 60, font: (px) => `600 ${px}px sans-serif`, rules: true }).w;
  },
});

const add = defineBench({
  id: 'typeset.add',
  kind: 'pass',
  async setup() {
    const [{ makeRT }, hbt, { F }, ts] = await Promise.all([import('./gl'), import('./hbtext'), import('./type'), import('./typeset')]);
    const font = (await hbt.loadHb()).family(F.archivo(100, 700)), one = ts.setType(font, LATIN, { size: 30 });
    return { rt: makeRT(), batch: new hbt.GlyphBatch(new hbt.GlyphAtlas(), 1500), one, ts, t: 0 };
  },
  run({ renderer }, s) {
    s.t += 0.1;
    s.batch.clear();
    for (let i = 0; i < 30; i++) {
      const x = 60 + (i % 2) * 900, y = 60 + i * 33;
      s.ts.addSet(s.batch, s.one, { x, y, color: [1, 1, 1], each: (o, g) => void Object.assign(o, s.ts.posed(g, x, y, { rot: 0.3 * Math.sin(s.t + g.k), sy: 1.2 })) });
    }
    s.batch.render(renderer, s.rt);
  },
  dispose(_, s) {
    s.batch.dispose();
    s.batch.atlas.texture.dispose();
    s.rt.dispose();
  },
});

export const bench: EffectBench[] = [set, add];
