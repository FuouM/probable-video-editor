// Benchmark of the live path of footage (footagelive.ts) on the stream of footage.bench.ts: the next frame of a play, from the
// decoder of the graphics card (or the software decoder where there is none) to the linear RGB texture. Compare it with
// footage.decode1080, the exact path. `pve footage` compares the two in real time, with their CPU use.
import type { Footage } from './footage';
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';
import { benchStream, benchTime, BENCH_FRAMES } from './footage.bench';

interface LiveBenchState { live: Footage; draw(i: number): void; close(): void; i: number }

export const bench: EffectBench[] = [
  defineBench<LiveBenchState>({
    id: 'footagelive.decode1080',
    kind: 'helper',
    async setup({ renderer }) {
      const [{ Footage, FootageLayer }, { LiveStore }, { index, bytes }] = await Promise.all([import('./footage'), import('./footagelive'), benchStream(false)]);
      const hard = await VideoDecoder.isConfigSupported({ codec: index.codec, codedWidth: index.width, codedHeight: index.height, hardwareAcceleration: 'prefer-hardware' });
      const store = new LiveStore(renderer);
      const live = new Footage(index, async (o, n) => bytes.slice(o, o + n), 'bench', hard.supported ? 'prefer-hardware' : 'prefer-software', store);
      live.keep = 1; // (each run decodes: the frame after the last one is never here)
      const layer = new FootageLayer(renderer, live, { offset: 0, ahead: 0 });
      return { live, i: 0, draw: (i) => { layer.texture(benchTime(i)); }, close: () => { layer.dispose(); live.close(); store.dispose(); } };
    },
    async run(_, s) {
      const i = s.i++ % BENCH_FRAMES;
      await s.live.need([i], s);
      s.draw(i);
    },
    dispose(_, s) { s.close(); },
  }),
];
