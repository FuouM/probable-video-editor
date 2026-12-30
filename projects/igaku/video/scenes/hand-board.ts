// Standalone inspection board for Teto's 3D cel-shaded hands (`makeHand` of `@pve/engine/figure/hand`, `TETO_HAND`).
// Top row: 5 canonical poses (open, spread, fist, point, peace) in palm-3/4 view.
// Bottom row: 5 rotation & articulation checks (open back, open thumb-edge, fist side/knuckles, grab 3/4, wave).
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import type { HandPreset } from '@pve/engine/puppet';
import { print2d, type Print2D } from './_print2d';
import { drawTiles, printSheet, tileCamera, type Tile } from './_tiles';
import { makeHand } from '@pve/engine/figure/hand';
import { TETO_HAND } from './_cast';

interface TileSpec {
  title: string;
  pose: HandPreset;
  side: -1 | 1;
  rx: number;
  ry: number;
  rz: number;
}

const TOP_ROW: TileSpec[] = [
  { title: 'open (palm)',   pose: 'open',   side: -1, rx: 0.15,  ry: -0.25, rz: 0 },
  { title: 'spread (palm)', pose: 'spread', side: -1, rx: 0.10,  ry: -0.20, rz: 0 },
  { title: 'fist (front)',  pose: 'fist',   side: -1, rx: 0.25,  ry: -0.35, rz: 0 },
  { title: 'point (3/4)',   pose: 'point',  side: -1, rx: 0.15,  ry: -0.45, rz: 0 },
  { title: 'peace (front)', pose: 'peace',  side: -1, rx: 0.12,  ry: -0.20, rz: 0 },
];

const BOT_ROW: TileSpec[] = [
  { title: 'open (back)',      pose: 'open',  side: -1, rx: -0.15, ry: 2.85,  rz: 0 },
  { title: 'open (thumb side)',pose: 'open',  side: -1, rx: 0.08,  ry: -1.45, rz: 0 },
  { title: 'fist (knuckles)',  pose: 'fist',  side: -1, rx: 0.35,  ry: 1.55,  rz: 0 },
  { title: 'grab (3/4)',       pose: 'grab',  side: -1, rx: 0.18,  ry: -0.75, rz: 0 },
  { title: 'wave (left hand)', pose: 'wave',  side: 1,  rx: 0.10,  ry: 0.25,  rz: 0 },
];

export default class HandBoard extends Scene {
  private p!: Print2D;
  private tiles: Tile[] = [];
  private cam = tileCamera(400, 1000);

  override async init() {
    this.p = await print2d(this.ctx);

    const addTile = (spec: TileSpec, row: number, col: number) => {
      const scene = new THREE.Scene();
      const rig = new THREE.Group();
      // Display hand upright (+y up on screen) by flipping local +y fingers upward
      rig.rotation.set(spec.rx, spec.ry, spec.rz);
      const h = makeHand(TETO_HAND, spec.side, spec.pose, 1.46);
      h.position.set(0, -24, 0);
      rig.add(h);
      scene.add(rig);
      this.tiles.push({ scene, row, col, halfH: 44 });
    };

    TOP_ROW.forEach((s, col) => addTile(s, 0, col));
    BOT_ROW.forEach((s, col) => addTile(s, 1, col));
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    printSheet(this.p, out, f.t, [TOP_ROW.map((s) => s.title), BOT_ROW.map((s) => s.title)]);
    drawTiles(this.ctx.renderer, out, this.cam, this.tiles);
    return { ...NO_FILM_POST };
  }
}
