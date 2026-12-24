// The live path of footage: playback on the GPU. The exact path (footage.ts) decodes on the CPU, copies each frame to the
// memory of the page and uploads it again, so that stills and exports have the same pixels everywhere. Playback does not need
// that. Here the video decoder of the graphics card gives a VideoFrame that is already in GPU memory, the browser copies it into
// an RGB texture, and nothing goes through the CPU. The colours can differ from the exact path by a few levels: the browser
// converts them, not the shader of footage.ts.
//
// Only a playing live loop uses it (Engine.playing). Stills, exports, checks and the paused frame always take the exact path.
// A FootageLayer changes to this path when the frames that it needs are here, and goes back when the decoder fails.
import * as THREE from 'three';
import type { Footage } from './footage';

/**
 * How playback decodes: `gpu` (the decoder of the graphics card, frames stay in GPU memory), `direct` (the software decoder,
 * and the browser uploads its frames: for a comparison) or `exact` (as an export does).
 */
export type LiveDecode = 'gpu' | 'direct' | 'exact';

let mode: LiveDecode = 'gpu';
export const liveDecode = (): LiveDecode => mode;
/** Sets how playback decodes, for the frames from now on. */
export function setLiveDecode(m: LiveDecode) { mode = m; }

/** The value of a `?footage=` option. Unknown or missing: `gpu`. */
export const parseLiveDecode = (s: string | null | undefined): LiveDecode => (s === 'exact' || s === 'direct' ? s : 'gpu');

/** Decoded frames that wait on the GPU for each file (RGBA: 8 MB for a frame of 1080p). */
const LIVE_FRAMES = 12;
/** Milliseconds without a frame after which a file gives back its decoder and its textures. */
const IDLE = 5000;
/** Failures after which a file stays on the exact path. */
const FAILURES = 2;
/** Milliseconds that playback waits for a frame before it counts as a failure (a driver can hang without an error). */
const STUCK = 3000;

/** The decoded frames of one file as textures. The textures are used again: the driver makes none during playback. */
export class LiveStore {
  readonly frames = LIVE_FRAMES;
  private readonly free: THREE.VideoFrameTexture[] = [];
  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  /** Copies `frame` into a texture. The caller closes the frame: the decoder has only a few pictures and waits for them. */
  take(frame: VideoFrame): THREE.Texture {
    const t = this.free.pop() ?? this.make();
    t.setFrame(frame);
    this.renderer.initTexture(t);
    return t;
  }

  private make() {
    const t = new THREE.VideoFrameTexture();
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.flipY = false;
    return t;
  }

  put(t: THREE.Texture) {
    this.free.push(t as THREE.VideoFrameTexture); // (the store gives out no other textures)
  }

  dispose() {
    for (const t of this.free.splice(0)) t.dispose();
  }
}

/** The live path of one file, shared by its layers. */
export class LiveFootage {
  private inner: Footage | null = null;
  private store: LiveStore | null = null;
  private failures = 0;
  private idle: ReturnType<typeof setTimeout> | undefined;
  private able: boolean | null = null;

  constructor(private readonly exact: Footage, private readonly renderer: THREE.WebGLRenderer, private readonly how: 'gpu' | 'direct') {
    const { index, codedHeight } = exact;
    void VideoDecoder.isConfigSupported({ codec: index.codec, codedWidth: index.width, codedHeight, hardwareAcceleration: this.accel })
      .then((r) => { this.able = r.supported === true; }, () => { this.able = false; });
  }

  private get accel(): HardwareAcceleration { return this.how === 'gpu' ? 'prefer-hardware' : 'prefer-software'; }

  /** The decoder and its frames, or null when this browser or this file must stay on the exact path. */
  open(): Footage | null {
    if (!this.able || this.failures >= FAILURES) return null;
    clearTimeout(this.idle);
    this.idle = setTimeout(() => this.close(), IDLE);
    if (!this.inner) {
      this.store = new LiveStore(this.renderer);
      this.inner = this.exact.sibling(this.accel, this.store);
    }
    return this.inner;
  }

  /** `wait` (a decode of `open()`), with an error when it takes too long. */
  async watch(wait: Promise<void>): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([wait, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('the decoder gives no frames')), STUCK); })]);
      this.failures = 0;
    } catch (e) {
      this.giveUp(String((e as Error)?.message ?? e));
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  /** The exact path goes on. After some failures it does so for good. */
  giveUp(why: string) {
    this.failures++;
    console.info(`footage ${this.exact.name}: no live path (${this.how}), playback is exact: ${why}`);
    this.close();
  }

  /** A layer plays on the live path. Says so once: the picture does not show it. */
  plays() {
    if (!this.told) console.info(`footage ${this.exact.name}: plays on the live path (${this.how})`);
    this.told = true;
  }
  private told = false;

  close() {
    clearTimeout(this.idle);
    this.inner?.close();
    this.store?.dispose();
    this.inner = this.store = null;
  }
}

const lives = new WeakMap<Footage, Map<string, LiveFootage>>();

/** The live path of `footage` in the current mode, or null in the mode `exact`. */
export function liveOf(footage: Footage, renderer: THREE.WebGLRenderer): LiveFootage | null {
  if (mode === 'exact') return null;
  let byMode = lives.get(footage);
  if (!byMode) lives.set(footage, (byMode = new Map()));
  let l = byMode.get(mode);
  if (!l) byMode.set(mode, (l = new LiveFootage(footage, renderer, mode)));
  return l;
}
