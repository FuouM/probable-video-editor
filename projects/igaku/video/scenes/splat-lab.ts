// A lab board, no clip of the video: two seconds of Teto as 2D Gaussian splats over time (_splat.ts). She melts, a kick blows
// her apart, and she pulls herself together on the next kick. The kicks are those of chorus 1 of the song.
//   in motion:  bun run pve board video/scenes/splat-lab.ts -p igaku --video out/boards/splat-lab.mp4 --seconds 2
//   stills:     bun run pve board 'video/scenes/splat-sheet.ts' -p igaku --at 0.1,0.3,0.5 --sheet <out.png>   (1 s of the board = the 2 s)
//   the splats alone, against the drawing: splat-parts.ts
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { FSPass } from '@pve/engine/gl';
import { clamp01, ease } from '@pve/engine/util';
import { SplatClip, type SplatState } from './_splat';

/** Song seconds: the board plays this window of the song (its sound is not in the board). */
const SONG = 63.166, LEN = 2;

const GROUND = /* glsl */ `
uniform sampler2D figure;
uniform float uHit, uPlain;
uniform vec2 uC;
void main() {
  vec2 px = vec2(vUv.x * 1920.0, (1.0 - vUv.y) * 1080.0), d = px - uC;
  vec3 col = C_BONE;
  if (uPlain < 0.5) {
    col = vec3(0.47, 0.45, 0.43); // her white, her black and her red all show on it
    float ring = length(d) - 330.0 - 60.0 * uHit;
    col = mix(col, mix(C_BONE, C_INK, halftoneDots(px, 12.0, 0.6, 0.30)), aaFill(ring));
    // the kick: ink rays from the centre, gone in a fifth of a second
    float a = atan(d.y, d.x) / 6.2831853 * 46.0, id = floor(a);
    float ray = abs(fract(a) - 0.5) - 0.42 * uHit * hash11(mod(id, 46.0) + 3.0);
    float far = length(d) - 380.0 - 260.0 * hash11(mod(id, 46.0) + 11.0);
    if (uHit > 0.02) col = mix(col, C_INK, aaFill(ray) * step(0.0, far));
  }
  vec4 f = texture(figure, vUv);
  fragColor = vec4(col * (1.0 - f.a) + f.rgb, 1.0);
}`;

export default class SplatLab extends Scene {
  protected clip!: SplatClip;
  protected ground = new FSPass(GROUND, { figure: { value: null }, uHit: { value: 0 }, uPlain: { value: 0 }, uC: { value: new THREE.Vector2() } });
  /** Song seconds of the blast, and of the landing. */
  private hit = 0;
  private land = 0;

  override async init() {
    this.clip = await SplatClip.load(this.ctx.asset('teto-splats'));
    const kicks = this.ctx.audio.events('kick', SONG + 0.5, SONG + LEN).filter(([, s]) => s > 0.8);
    this.hit = kicks[0]![0];
    this.land = kicks[1]![0];
  }

  /** The effect at `t` seconds of the board. */
  protected state(t: number): SplatState & { pulse: number } {
    const song = SONG + t, fly = Math.max(0, song - this.hit), dur = this.land - this.hit;
    const melt = clamp01((song - (this.hit - 0.5)) / 0.5) ** 1.3;
    // the clip runs, stands still while she is in the air, and lands where it would be by now
    const from = Math.min(t, this.hit - SONG), to = Math.max(t, this.land - SONG);
    // both kicks shake the ground, the landing less
    const pulse = fly >= dur ? 0.45 * Math.exp((dur - fly) * 11) : fly > 0 ? Math.exp(-fly * 11) : 0;
    return { from, to, melt, fly, back: clamp01((fly / dur - 0.34) / 0.66), centre: [1020, 470], pulse };
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    return this.draw(f.lt, out);
  }

  protected draw(t: number, out: THREE.WebGLRenderTarget, plain = false, s: SplatState & { pulse: number } = this.state(t)): PostOverrides {
    const u = this.ground.u;
    u.figure!.value = this.clip.render(this.ctx.renderer, s);
    u.uHit!.value = s.pulse;
    // the camera of the clip pans: the disc goes where she lands
    (u.uC!.value as THREE.Vector2).set(960 + 420 * ease.inOutCubic(clamp01((t - 0.75) / 0.6)), 470);
    u.uPlain!.value = plain ? 1 : 0;
    this.ground.render(this.ctx.renderer, out);
    return { ...NO_FILM_POST, tone: 0 };
  }

  override dispose() {
    this.clip.dispose();
    this.ground.dispose();
  }
}

/** The two seconds in one second of the board: `pve board --at` takes times under 1. */
export class Sheet extends SplatLab {
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    return this.draw(f.lt * LEN, out);
  }
}

/** Frame 0 with no effect, a tenth of a second each: all splats, a half, a fifth, a twentieth, an eye at 6 times the size, half way between two frames. */
export class Parts extends SplatLab {
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const k = Math.floor(f.lt * 10 + 1e-3), still = { from: 0, pulse: 0 };
    const views: (SplatState & { pulse: number })[] = [
      still, { ...still, part: 0.5 }, { ...still, part: 0.2 }, { ...still, part: 0.05 },
      { ...still, zoom: 6, offset: [-4650, -2050] }, { ...still, from: 5.5 / 30 },
    ];
    return this.draw(0, out, true, views[Math.min(k, views.length - 1)]);
  }
}
