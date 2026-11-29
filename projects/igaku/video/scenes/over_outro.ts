// Over transition chorus_2 -> outro: the blast of the Black Box starts on the last beat of chorus 2 (b82.4, クチョォ):
// a crimson feedback ring closes on the box over one beat and slams into the cut as a flash (`pre`), then shatters
// Chorus 2's Dr. Kidori chat cards outward from the overloaded Black Box (`post`) over Outro.
import type * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { clamp01, lerp, rnd } from '@pve/engine/util';
import { H, P, W, frameT, label, print2d, type Print2D } from './_print2d';
import { burst, circle, inkRect } from '@pve/engine/draw2d';
import { ease } from './_kit';
import { BEAT } from './_time';

/** Where the box blows up on the sheet (px). */
const BX = 1310, BY = 520;

const SHARDS = ['ご安心ください。', '平均化します。', '聞こえていますか？', '投薬を増量します。', 'ERR_404', '再送信中...'];

export default class OverOutro extends Scene {
  private p!: Print2D;

  override async init() {
    this.p = await print2d(this.ctx);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const t = frameT(f.t, this.ctx.start);
    const at = (this.ctx.params.at as number | undefined) ?? this.ctx.start;
    const tau = t - at;
    const c = this.p.begin();

    if (tau < 0) {
      // pre (one beat .. 0): crimson feedback ring closing on the box, converging into the hard cut
      const u = clamp01(1 + tau / BEAT);
      const r = Math.round(lerp(1150, 120, u));
      c.strokeStyle = P.red;
      c.lineWidth = Math.round(14 + 44 * u);
      circle(c, BX, BY, r);
      c.stroke();
      if (u > 0.72) {
        c.fillStyle = P.red;
        c.fillRect(0, 0, W, H);
        burst(c, BX, BY, 420 + 500 * (u - 0.72), { n: 12, inner: 0.42, seed: 83, fill: P.ink });
      }
    } else {
      // post (0 .. 0.36): shockwave ring + Chorus 2's chat cards blasting outward away from the overloaded Black Box
      const u = clamp01(tau / 0.36);
      const bx = BX, by = BY;
      if (tau < 0.05) {
        // crisp 1-2 frame graphic flash right on the cut
        c.fillStyle = P.ink;
        c.fillRect(0, 0, W, H);
        burst(c, bx, by, 560, { n: 14, inner: 0.45, seed: 84, fill: P.red });
      } else {
        const rad = Math.round(180 + 1700 * ease(u));
        const lw = Math.max(2, Math.round(34 * (1 - u)));
        c.strokeStyle = P.red; c.lineWidth = lw;
        circle(c, bx, by, rad); c.stroke();
        c.strokeStyle = P.ink; c.lineWidth = Math.max(1, Math.round(lw * 0.45));
        circle(c, bx, by, Math.round(rad * 0.86)); c.stroke();

        // the 6 chat bubbles from Chorus 2 blown outward off-screen
        const rng = rnd(8301);
        for (let i = 0; i < SHARDS.length; i++) {
          const ang = (i / SHARDS.length) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.3;
          const dist = 160 + (1150 + rng() * 550) * ease(u);
          const sx = bx + Math.cos(ang) * dist, sy = by + Math.sin(ang) * dist;
          const rot = (i % 2 ? 1 : -1) * (0.25 + 2.4 * u);
          const sc = 1 - 0.35 * u;
          if (sx < -420 || sx > W + 420 || sy < -220 || sy > H + 220) continue;
          c.save();
          c.translate(Math.round(sx), Math.round(sy));
          c.rotate(rot);
          c.scale(sc, sc);
          inkRect(c, -190, -48, 380, 96, P.paper, 6, P.ink);
          c.fillStyle = P.red; c.fillRect(-190, -48, 380, 22);
          label(c, SHARDS[i]!, 0, 22, { size: 32, font: 'gothic', weight: 900, align: 'center', color: P.ink });
          c.restore();
        }
      }
    }

    this.p.print(out, t, { under: f.under, grain: 0 });
    return NO_FILM_POST;
  }
}
