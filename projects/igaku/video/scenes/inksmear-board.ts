// Board of `pve/engine/inksmear`: a kanji that is thrown across the frame and back, and a frying pan that swings. Both are drawn
// 12 times a second. On each drawing of a fast move the ink trails on the side that the thing came from, and the thing stays
// sharp. `bun run pve board video/scenes/inksmear-board.ts -p igaku --at 0.5,0.8,0.9,1,1.6,1.7,1.8,2 --sheet <png>`
// (`--video <mp4> --seconds 4` for the motion).
import type * as THREE from 'three';
import { Scene, type Frame } from 'pve/engine/scene';
import { circle, fillAll, polyline } from 'pve/engine/draw2d';
import { Layer2D } from 'pve/engine/gl';
import { loadHb } from 'pve/engine/hbtext';
import { glyphRings, inkSmear, type SmearPlace, type SmearRing } from 'pve/engine/inksmear';
import { NO_FILM_POST } from 'pve/engine/post';
import { HEX } from 'pve/engine/palette';
import { DEG, ease, keys, stepT } from 'pve/engine/util';

const FPS = 12, SIZE = 330;
/** Where the kanji is (x of its left side, px): a pull back, a throw in 3 drawings, a small bounce. */
const slide = (t: number) => keys(t, [[0.35, 190], [0.7, 130], [0.96, 1455, ease.inOutQuad], [1.1, 1400], [2.4, 1400], [2.75, 1460], [3.01, 135, ease.inOutQuad], [3.15, 190]]);
/** The turn of the pan about the end of its handle (rad). */
const turn = (t: number) => DEG * keys(t, [[1.1, -52], [1.5, -74], [1.76, 76, ease.inOutQuad], [1.9, 68], [3.15, 68], [3.5, 84], [3.76, -58, ease.inOutQuad], [3.9, -52]]);

const [PIVOT_X, PIVOT_Y] = [960, 1030], LONG = 400, R = 118;
/** The pan stands up from its pivot: a handle, then a disc. */
const PAN: SmearRing = [[-13, 0], [-13, -LONG + R - 4], ...Array.from({ length: 45 }, (_, i): [number, number] => {
  const a = (96 + (i / 44) * 348) * DEG;
  return [Math.cos(a) * R, -LONG + Math.sin(a) * R];
}), [13, -LONG + R - 4], [13, 0]];

const thrown: SmearPlace = (p, t) => [slide(t) + p[0], 430 + p[1]];
const swung: SmearPlace = (p, t) => {
  const a = turn(t), c = Math.cos(a), s = Math.sin(a);
  return [PIVOT_X + p[0] * c - p[1] * s, PIVOT_Y + p[0] * s + p[1] * c];
};

export default class InkSmearBoard extends Scene {
  private layer = this.own(new Layer2D());
  private kanji: SmearRing[] = [];

  override async init() {
    const serif = await (await loadHb()).font(this.ctx.asset('noto-serif-jp-wght')), vars = { wght: 900 };
    this.kanji = serif.shape('医', { vars }).glyphs.flatMap((g) => glyphRings(serif.contours(g.gid, vars), SIZE / serif.upem));
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const c = this.layer.ctx, at = stepT(f.lt, FPS);
    this.layer.clear();
    fillAll(c, HEX.bone);
    const draw = (rings: readonly SmearRing[], place: SmearPlace, color: string, seed: number) => {
      inkSmear(c, rings, place, at, { fps: FPS, color, seed });
      c.beginPath();
      for (const r of rings) { polyline(c, r.map((p) => place(p, at))); c.closePath(); }
      c.fillStyle = color;
      c.fill();
    };
    draw(this.kanji, thrown, HEX.blood, 3);
    draw([PAN], swung, HEX.ink, 2);
    const [x, y] = swung([0, -LONG], at);
    circle(c, x, y, R * 0.78);
    c.lineWidth = 5;
    c.strokeStyle = HEX.bone;
    c.stroke();
    this.ctx.comp.draw(this.ctx.renderer, this.layer.upload(), out, { mode: 'replace' });
    return NO_FILM_POST;
  }
}
