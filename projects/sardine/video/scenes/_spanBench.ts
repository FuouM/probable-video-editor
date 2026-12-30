// The base of the benchmark scenes that play a short span of a real scene (`_c2Bench.ts`, `_c3Bench.ts`, `_interludeBench.ts`).
import type * as THREE from 'three';
import { Scene, type Frame, type SceneCtx } from '@pve/engine/scene';

/** The window of the scene that a benchmark builds, and the span of song time it plays again and again. */
export interface Span { window: readonly [number, number]; play: readonly [number, number] }

export abstract class SpanBench extends Scene {
  protected abstract readonly span: Span;
  /** The real scene, with a context whose window is that of the span. */
  protected abstract make(ctx: SceneCtx): Scene;
  private inner!: Scene;

  override async init() {
    const [start, end] = this.span.window;
    this.inner = this.own(this.make(Object.create(this.ctx, { start: { value: start }, end: { value: end } }) as SceneCtx));
    await this.inner.init();
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const [a, b] = this.span.play;
    return this.inner.render({ ...f, t: a + (f.lt % (b - a)) }, out);
  }
}
