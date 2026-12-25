// Board of Teto (`DRAWER.draw` of `_cast.ts`) on the two routes that must give one picture: on the left the GPU figure
// put onto the canvas as pixels (the sheet takes no figure layers there), on the right the GPU figure layer, as the
// plates draw her.
// `pve board video/scenes/tetogl-board.ts -p igaku --at a,b,.. --sheet out.png`. Board time picks the view:
//   0.00..0.20  one figure each side (walk), 0.20..0.40 a kick, 0.40..0.60 a crouch turned away,
//   0.60..0.80  her head close up, 0.80..0.92 a crowd of 8 small runners each side,
//   0.92..1.00  zoomed views (0.01 each): the walk and the kick on her waist, the walk on her shoulder and on her
//               hand, the crouch on her boots, her back (head and jacket), her chin over the collar while she nods
//               and sings, Tagame (the water-bug legs under the skirt)
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { label, print2d, type Print2D } from './_print2d';
import { CAST, DRAWER, act, express, variantAt, type CastPose } from './_cast';

export default class TetoGLBoard extends Scene {
  p!: Print2D;

  override async init() {
    this.p = await print2d(this.ctx);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const c = this.p.begin(), lt = f.lt;
    const figs: { x: number; y: number; s: number; p: CastPose }[] = [];
    if (lt < 0.6) {
      const p = lt < 0.2 ? act(CAST, 'walk', 0.3, 0.3) : lt < 0.4 ? act(CAST, 'kick', 0.4, 0.2) : act(CAST, 'crouch', 1.5, -0.7);
      figs.push({ x: 480, y: 1010, s: 0.92, p });
    } else if (lt < 0.8) {
      figs.push({ x: 480, y: 3100, s: 3.2, p: { ...act(CAST, 'idle', 0.3, 0.25), eyes: 'open', mouth: 'smile', blush: 0.6 } });
    } else if (lt < 0.92) {
      for (let i = 0; i < 8; i++) figs.push({ x: 70 + i * 110, y: 900 - (i % 2) * 60, s: 0.34, p: act(CAST, 'run', 0.11 * i, 0.4) });
    } else {
      // a pose, its scale, the figure point (units) at the middle of each half
      const tagame = (): CastPose => {
        const b = act(CAST, 'crouch', 0.4, 0.35), g = express(variantAt('tagame', 1), { turn: 0.3, snap: 0.5 });
        return { ...b, ...g, eyes: g.eyes, mouth: g.mouth, drillL: { ...b.drillL, ...g.drillL }, drillR: { ...b.drillR, ...g.drillR } };
      };
      const zoom: [CastPose, number, number, number][] = [
        [act(CAST, 'walk', 0.3, 0.3), 1.8, 0, -560], [act(CAST, 'kick', 0.4, 0.2), 1.8, 0, -560],
        [act(CAST, 'walk', 0.3, 0.3), 4.5, -30, -690], [act(CAST, 'walk', 0.3, 0.3), 5, -10, -480], [act(CAST, 'crouch', 1.5, -0.7), 3, 0, -120],
        [act(CAST, 'idle', 0.3, 1.8), 1.6, 0, -700],
        [{ ...act(CAST, 'idle', 0.3, 0.15), headPitch: 0.35, head: 0.12, mouth: 'open', eyes: 'open' }, 9, -20, -805],
        [tagame(), 0.85, 0, -500],
      ];
      const [p, s, fx, fy] = zoom[Math.min(7, Math.floor((lt - 0.92) / 0.01))]!;
      figs.push({ x: 480 - fx * s, y: 540 - fy * s, s, p });
    }
    this.p.gpu = false;
    for (const g of figs) DRAWER.draw(c, g.x, g.y, g.s, g.p);
    c.fillStyle = '#000';
    c.fillRect(958, 0, 4, 1080);
    label(c, 'on the canvas', 40, 60, { size: 40, font: 'mono' });
    label(c, 'figure layer', 1000, 60, { size: 40, font: 'mono' });
    this.p.gpu = true;
    for (const g of figs) DRAWER.draw(c, g.x + 960, g.y, g.s, g.p);
    this.p.gpu = false;
    this.p.print(out, f.t, { clean: true });
    return { ...NO_FILM_POST };
  }
}
