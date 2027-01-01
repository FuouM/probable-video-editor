// A scene that plays a footage asset as a mosaic (mosaic.ts), from the params of its clip alone. A project names it in
// `video/scenes/mosaic.ts`: `export default class Mosaic extends MosaicScene {}`.
// Clip params: `footage` (the asset id), `in`, `out`, `speed` and `repeat` as in `footageLayer`, and the fields of `MosaicLook`, such as
// { "footage": "take", "machine": "gameboy" }. Give the clip `"samples": { "max": 1 }`: each frame is one sharp picture.
// For a mosaic with other layers, or one that moves with the beat, use `MosaicPass` in a scene of your own.
import type * as THREE from 'three';
import { footageLayer, type FootageLayer, type FootageRepeat } from './footage';
import { MOSAIC_KEYS, MosaicPass, mosaicSettings, type MosaicLook } from './mosaic';
import { NO_FILM_POST } from './post';
import { Scene, type Frame, type PostOverrides } from './scene';

const CLIP_KEYS = ['footage', 'in', 'out', 'speed', 'repeat'];
const REPEATS = ['hold', 'loop', 'pingpong'];

export interface MosaicClip extends MosaicLook {
  footage: string;
  in?: number;
  out?: number;
  speed?: number;
  repeat?: FootageRepeat;
}

/** The params of a mosaic clip, checked. */
export function mosaicClip(params: Record<string, unknown>): MosaicClip {
  const bad = (what: string): never => { throw new Error(`mosaic scene: ${what}`); };
  for (const k of Object.keys(params)) if (!CLIP_KEYS.includes(k) && !MOSAIC_KEYS.includes(k)) bad(`no param '${k}' (${[...CLIP_KEYS, ...MOSAIC_KEYS].join(', ')})`);
  if (typeof params.footage !== 'string' || !params.footage) bad('the clip needs params.footage (the id of a footage asset)');
  for (const k of ['in', 'out', 'speed']) if (params[k] !== undefined && !Number.isFinite(params[k])) bad(`params.${k} is a number`);
  if (params.repeat !== undefined && !REPEATS.includes(params.repeat as string)) bad(`params.repeat is ${REPEATS.join(', ')}`);
  mosaicSettings(lookOf(params as unknown as MosaicClip));
  return params as unknown as MosaicClip;
}

const lookOf = ({ footage, in: from, out, speed, repeat, ...look }: MosaicClip): MosaicLook => look;

export class MosaicScene extends Scene {
  private layer!: FootageLayer;
  private look: MosaicLook = {};
  private mosaic = this.own(new MosaicPass());

  override async init() {
    const p = mosaicClip(this.ctx.params);
    this.look = lookOf(p);
    this.layer = this.own(await footageLayer(this.ctx, p.footage, { in: p.in, out: p.out, speed: p.speed, repeat: p.repeat }));
  }

  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    this.mosaic.render(this.ctx.renderer, this.layer.texture(f.t), out, this.look);
    return { ...NO_FILM_POST, tone: 0 };
  }
}

export default MosaicScene;
