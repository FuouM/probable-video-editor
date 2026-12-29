// The stage of "Sleep": the page of dots goes to the GPU as it is. And what one part of the song gives to it.
import type * as THREE from 'three';
import { dotTexture } from '@pve/engine/dotpage';
import type { SceneCtx } from '@pve/engine/scene';
import { H, W } from './_hand';
import type { Kit } from './_sleep-kit';
import type { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { Show, type Shot } from './_show';

/** One part of the song, in one file. It starts with the way in from the part before it, and it ends when the way into the next part starts. */
export interface Part {
  /** Seconds of the song. The parts follow each other without a gap. */
  from: number; to: number;
  /** Its first shot starts at `from`. */
  shots: readonly Shot<Kit>[];
  /** Runs at load: draws the pages that never change, compiles the shaders. */
  warm?(k: Kit, ctx: SceneCtx): void;
  dispose?(): void;
}

export abstract class Stage extends Show<Kit> {
  private dots: THREE.DataTexture | null = null;
  protected override begin(k: Kit) { k.fine = null; k.wall = null; k.zoom = null; k.shelf = null; k.over = null; }
  /** Each page of half dots has its own texture: one scene can go from one of them to another. */
  private half = new Map<HalfDots, THREE.DataTexture>();
  private halves(page: Uint32Array, fine: HalfDots): THREE.DataTexture { fine.flush(page); let d = this.half.get(fine); if (!d) this.half.set(fine, d = dotTexture(fine.dots, W2, H2)); d.needsUpdate = true; return d; }
  /** The 320 x 180 dots go to the GPU as they are, and the GPU makes each of them a hard square. */
  protected sheet(k: Kit): THREE.DataTexture {
    const d = (this.dots ??= dotTexture(k.page.dots, W, H)); d.needsUpdate = true; return d;
  }
  protected override picture(k: Kit): THREE.Texture { const d = k.fine ? this.halves(k.page.dots, k.fine) : this.sheet(k); return k.over ? k.over(d) : d; }
  override dispose() { this.dots?.dispose(); for (const d of this.half.values()) d.dispose(); super.dispose(); }
}
