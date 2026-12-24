import { afterEach, beforeEach, expect, test } from 'bun:test';
import * as THREE from 'three';
import { Footage, FootageLayer, type IntraIndex } from '../src/footage';
import { parseLiveDecode, setLiveDecode } from '../src/footagelive';

// WebCodecs and WebGL are not in Bun: a decoder that gives one 2x2 picture per chunk, and a renderer that draws nothing
const real = { d: globalThis.VideoDecoder, c: globalThis.EncodedVideoChunk };
/** What the decoder of the graphics card does. */
let card: 'works' | 'missing' | 'breaks' = 'works';
/** The pictures that are open: a decoder of the graphics card stops when the page keeps them. */
let open = 0;

class Decoder {
  static async isConfigSupported(c: VideoDecoderConfig) { return { supported: c.hardwareAcceleration === 'prefer-software' || card !== 'missing' }; }
  state = 'unconfigured';
  private hard = false;
  constructor(private readonly o: { output: (f: unknown) => void; error: (e: Error) => void }) {}
  configure(c: VideoDecoderConfig) { this.state = 'configured'; this.hard = c.hardwareAcceleration === 'prefer-hardware'; }
  decode(c: { timestamp: number }) {
    if (this.hard && card === 'breaks') { this.state = 'closed'; queueMicrotask(() => this.o.error(new Error('the driver went away'))); return; }
    open++;
    this.o.output({ timestamp: c.timestamp, format: this.hard ? null : 'I420', visibleRect: { width: 2, height: 2 }, displayWidth: 2, displayHeight: 2, copyTo: async () => [], close() { open--; } });
  }
  async flush() {}
  close() { this.state = 'closed'; }
}

const renderer = { initTexture() {}, getRenderTarget: () => null, setRenderTarget() {}, render() {} } as unknown as THREE.WebGLRenderer;
const index: IntraIndex = { v: 1, codec: 'avc1.640028', width: 2, height: 2, fps: [30, 1], gop: 15, matrix: 'bt709', range: 'tv', frames: Array.from({ length: 300 }, (_, i) => [i, 1, i * 1000]) };

beforeEach(() => {
  card = 'works';
  open = 0;
  setLiveDecode('gpu');
  Object.assign(globalThis, { VideoDecoder: Decoder, EncodedVideoChunk: class { constructor(o: object) { Object.assign(this, o); } } });
});
afterEach(() => { Object.assign(globalThis, { VideoDecoder: real.d, EncodedVideoChunk: real.c }); });

/** Plays from `from` for `n` ticks of 60 a second and gives, for each tick, whether the frame came from the GPU. */
async function play(layer: FootageLayer, from: number, n: number): Promise<boolean[]> {
  const out: boolean[] = [];
  for (let k = 0; k < n; k++) {
    const t = from + k / 60;
    await layer.prepare(t, t, true);
    layer.texture(t);
    out.push(layer.live);
    await Bun.sleep(0);
  }
  return out;
}
const make = () => new FootageLayer(renderer, new Footage(index, async (_, n) => new Uint8Array(n), 'test'), { offset: 0 });

test('playback goes over to the GPU and stays there, and every picture of the decoder closes', async () => {
  const layer = make(), on = await play(layer, 0, 60);
  expect(on[0]).toBe(false);
  expect(on.slice(20).every(Boolean)).toBe(true);
  expect(open).toBe(0);
  layer.dispose();
});

test('a still, an export and the paused frame are exact, also right after playback', async () => {
  const layer = make();
  expect((await play(layer, 0, 30)).at(-1)).toBe(true);
  await layer.prepare(0.5, 0.5);
  expect(layer.live).toBe(false);
  expect(layer.footage.planes(layer.frame(0.5))).toBeInstanceOf(Uint8Array);
  layer.texture(0.5);
  layer.dispose();
});

test('without a decoder of the graphics card, and in the mode `exact`, playback stays on the exact path', async () => {
  card = 'missing';
  expect((await play(make(), 0, 30)).some(Boolean)).toBe(false);
  card = 'works';
  setLiveDecode('exact');
  expect((await play(make(), 0, 30)).some(Boolean)).toBe(false);
});

test('a decoder that breaks during playback loses no frame', async () => {
  const layer = make();
  expect((await play(layer, 0, 40)).at(-1)).toBe(true);
  card = 'breaks';
  const info = console.info;
  console.info = () => {};
  try {
    const on = await play(layer, 40 / 60, 60);
    expect(on.at(-1)).toBe(false);
  } finally {
    console.info = info;
  }
  layer.dispose();
});

test('parseLiveDecode', () => {
  expect(['exact', 'direct', 'gpu', 'x', null].map(parseLiveDecode)).toEqual(['exact', 'direct', 'gpu', 'gpu', 'gpu']);
});
