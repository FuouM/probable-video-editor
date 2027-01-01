// Benchmark of the picture store (picturestore.ts): what it costs in each frame of playback, for a song of 1300 frames with six
// pictures each. The loads are not in it: `footage.picture1080` measures the picture of a frame.
import type { PictureStore } from './picturestore';
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const FRAMES = 1300, EACH = 6, COUNT = 900, FPS = 30;

/** `budget`: a part of the bytes of all pictures. Under 1 the store is full, and the next picture waits. */
const make = (id: string, budget: number) => defineBench<{ store: PictureStore; sets: Set<string>[]; i: number }>({
  id,
  kind: 'helper',
  async setup() {
    const { PictureStore, WHOLE, pictureKey } = await import('./picturestore');
    const image = await createImageBitmap(new ImageData(1, 1));
    // (one pixel each: the store counts bytes, and the pictures cost nothing)
    const store = new PictureStore({
      take: { count: COUNT, pixels: 1, group: COUNT, load: async (frames) => new Map(await Promise.all(frames.map(async (i) => [i, { image: await createImageBitmap(image), at: WHOLE }] as const))) },
    }, { duration: FRAMES / FPS, budget: budget < 1 ? 4 * COUNT * budget : undefined });
    const sets = Array.from({ length: FRAMES }, (_, n) => new Set(Array.from({ length: EACH }, (_, k) => pictureKey('take', (n + k * 150) % COUNT))));
    sets.forEach((s, n) => store.plan(n / FPS, s));
    // (fill it in one load, then let those pictures go: only the sets of the frames stay held)
    await store.need(store, new Set(Array.from({ length: Math.floor(COUNT * budget) }, (_, i) => pictureKey('take', i))));
    for (const s of sets.slice(0, 2)) await store.need(store, s);
    return { store, sets, i: 0 };
  },
  run(_, s) {
    const n = s.i++ % FRAMES;
    void s.store.need(s.store, s.sets[n]!);
    s.store.drawing(n / FPS);
  },
  dispose(_, s) {
    s.store.dispose();
  },
});

export const bench: EffectBench[] = [make('picturestore.frame', 1), make('picturestore.full', 0.5)];
