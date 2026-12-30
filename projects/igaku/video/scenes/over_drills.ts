// Over transition chorus_1 -> interlude, from クチョォ: the stamp slams onto the white sheet over the pile of drills
// (`pre`) and shakes the pile, then at the cut the same 560 3D drills of chorus 1 (`floodSim` of `_flood3d.ts`) drop
// off the screen together with the stamp, and show the Character Creator OS of the interlude (`f.under`) behind them.
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { makeRT } from '@pve/engine/gl';
import { freeFall, springImpulse } from '@pve/engine/util';
import type { Line } from '@pve/engine/lyrics';
import { H, P, W, frameT, hold, print2d, type Print2D } from './_print2d';
import { LOOKS, rig, type Rig, type World } from './_rig3d';
import { aimFlood, floodSim, makeFloodMesh, placeFlood, type FloodSim } from './_flood3d';
import { burst } from '@pve/engine/draw2d';
import { gloss, kanji } from './_type2d';

/** How fast the stamp falls after the cut (px/s²). */
const GRAVITY_2D = 12800;

export default class OverDrills extends Scene {
  private p!: Print2D;
  private r!: Rig;
  private w!: World;
  private rt3d = this.own(makeRT(W, H));
  private flood!: THREE.InstancedMesh;
  private sim!: FloodSim;
  private dummy = new THREE.Object3D();
  /** 本心 (the beat 0 of the flood) and クチョォ. */
  private tB = 0;
  private kucho!: Line;
  /** The cut (the interlude's start). */
  private at = 0;

  override async init() {
    this.p = await print2d(this.ctx);
    this.r = await rig(this.ctx);
    this.w = this.r.world();
    this.w.look = { ...LOOKS.theater, fog: null };
    this.flood = makeFloodMesh();
    this.w.scene.add(this.flood);
    const L = this.ctx.lyrics.lines;
    this.tB = L[26]!.start;
    this.kucho = L[29]!;
    this.at = (this.ctx.params.at as number | undefined) ?? this.ctx.start;
    this.sim = floodSim(this.tB - L[25]!.start, this.at - this.tB);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const t = frameT(f.t, this.ctx.start), tau = Math.max(0, t - this.at);
    const c = this.p.begin(), K = this.kucho, kAge = hold(t, 24) - K.start;
    // the stamp lands with weight: the pile shakes under it
    const hit = kAge >= 0 ? springImpulse(kAge, 9, 0.3) : 0;

    // 1) the drills of chorus 1 over what is under (the blank sheet of the chorus, then the interlude)
    placeFlood(this.flood, this.sim, this.dummy, t - this.tB);
    aimFlood(this.w, -0.12 * hit);
    this.r.draw(this.w, this.rt3d, { t, under: f.under });

    // 2) クチョォ: a short burst, the stamp lands with a spring and a squash and its English under it; from the cut
    // it all falls
    if (kAge >= 0 && kAge < 0.1) burst(c, 960, 520, 420 + 540 * (kAge / 0.1), { n: 12, inner: 0.45, seed: 29, fill: P.paper });
    const drop = freeFall(tau, GRAVITY_2D);
    if (kAge >= 0 && drop < H + 420) {
      c.save();
      c.translate(960, 620 + Math.round(drop));
      c.rotate(0.28 * tau);
      c.scale(1 + 0.16 * hit, 1 - 0.16 * hit);
      kanji(c, 'クチョォ', 0, -Math.round(springImpulse(kAge, 7, 0.45) * 34), 410, { color: P.ink, shade: P.paper, depth: 18, font: 'gothic' });
      c.fillStyle = P.ink; c.fillRect(-170, 108, 340, 64);
      gloss(c, K, t, 0, 154, { size: 46, color: P.paper, align: 'center', face: 'gothic' });
      c.restore();
    }
    this.p.print(out, t, { under: this.rt3d.texture, grain: 0 });
    return NO_FILM_POST;
  }
}
