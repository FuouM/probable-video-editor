// Benchmarks of the mosaic (mosaic.ts) on a picture of the size of the frame: the default look, small cells, the largest list of
// colours, and the two machines whose blocks cost most. Engine modules load with import() in setup (bun test imports this file).
import type { MosaicLook } from './mosaic';
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const make = (id: string, look: MosaicLook) => defineBench({
  id,
  kind: 'pass',
  async setup({ renderer }) {
    const [{ FSPass, makeRT }, { MosaicPass }] = await Promise.all([import('./gl'), import('./mosaic')]);
    // (a picture with all colours and some detail: the blocks stop early on a flat one)
    const a = makeRT(), fill = new FSPass('void main() { fragColor = vec4(toLinear(0.5 + 0.5 * cos(vec3(0.0, 2.0, 4.0) + vUv.x * 9.0 + 4.0 * fbm(vUv * 6.0, 4))), 1.0); }');
    fill.render(renderer, a);
    fill.dispose();
    return { a, b: makeRT(), mosaic: new MosaicPass() };
  },
  run({ renderer }, s) {
    s.mosaic.render(renderer, s.a.texture, s.b, look);
  },
  dispose(_, s) {
    s.a.dispose();
    s.b.dispose();
    s.mosaic.dispose();
  },
});

export const bench: EffectBench[] = [
  make('mosaic.jack', {}), make('mosaic.small', { pixelSize: 4, palette: 'resurrect64', dither: 'bayer4' }), make('mosaic.atari', { machine: 'atari2600', dither: 'bayer4' }),
  make('mosaic.zx', { machine: 'zx' }), make('mosaic.nes', { machine: 'nes' }),
];
