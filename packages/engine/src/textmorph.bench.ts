// Benchmarks of the morph between two lines (textmorph.ts): `textmorph.match` pairs the characters of 20 pairs of lines (the
// work when a line changes), `textmorph.add` draws a morph half way, with the characters of one line alone out of focus.
// Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const A = 'Every copy of a copy is a little less', B = 'A copy is every little less of itself';

async function texts() {
  const [hbt, { F }, { setType }, tm] = await Promise.all([import('./hbtext'), import('./type'), import('./typeset'), import('./textmorph')]);
  const font = (await hbt.loadHb()).family(F.serif(600)), o = { size: 110, align: 'center' } as const;
  return { hbt, tm, a: setType(font, A, o), b: setType(font, B, o) };
}

const match = defineBench({
  id: 'textmorph.match',
  kind: 'helper',
  async setup() {
    return { ...(await texts()), sink: 0 };
  },
  run(_, s) {
    for (let i = 0; i < 20; i++) s.sink += s.tm.matchText(s.a, s.b).kept.length;
  },
});

const add = defineBench({
  id: 'textmorph.add',
  kind: 'pass',
  async setup() {
    const [{ makeRT }, s] = await Promise.all([import('./gl'), texts()]);
    return { ...s, rt: makeRT(), batch: new s.hbt.GlyphBatch(new s.hbt.GlyphAtlas(), 200, { blur: true }), m: s.tm.matchText(s.a, s.b, { cross: false }) };
  },
  run({ renderer }, s) {
    s.batch.clear();
    s.tm.addMorph(s.batch, s.m, { from: [960, 560], color: [1, 1, 1], p: 0.5 });
    s.batch.render(renderer, s.rt);
  },
  dispose(_, s) {
    s.batch.dispose();
    s.batch.atlas.texture.dispose();
    s.rt.dispose();
  },
});

export const bench: EffectBench[] = [match, add];
