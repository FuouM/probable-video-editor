// Standalone 3D boot turnaround board (`makeBoot` of `@pve/engine/figure/footwear`, `TETO_BOOT`): 9 yaw angles
// (-3..+3 rad) of Teto's pair of 3D combat boots in orthographic print ink, matching the framing of
// `boot_yaw_before.png` so we can verify smooth rotation consistency.
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { print2d, type Print2D } from './_print2d';
import { drawTiles, printSheet, tileCamera } from './_tiles';
import { makeBoot } from '@pve/engine/figure/footwear';
import { CAST, TETO_BOOT } from './_cast';

const YAWS = [[-3, -2.25, -1.5, -0.75, 0], [0.75, 1.5, 2.25, 3]];

export default class BootBoard extends Scene {
  private p!: Print2D;
  private three!: THREE.Scene;
  private rig!: THREE.Group;
  private cam = tileCamera(600);

  override async init() {
    this.p = await print2d(this.ctx);
    this.three = new THREE.Scene();
    this.rig = new THREE.Group();
    // Flip y so Teto's +y-down ankle space maps cleanly into Three.js +y-up space
    this.rig.scale.set(1, -1, 1);
    const bootR = makeBoot(TETO_BOOT, -1, CAST.body.prop.foot.pivot);
    const bootL = makeBoot(TETO_BOOT, 1, CAST.body.prop.foot.pivot);
    bootR.position.set(-54, -90, 0);
    bootL.position.set(54, -90, 0);
    this.rig.add(bootR, bootL);
    this.three.add(this.rig);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    printSheet(this.p, out, f.t, YAWS.map((yaws) => yaws.map((yaw) => `3D boot  yaw=${yaw}`)));
    drawTiles(this.ctx.renderer, out, this.cam, YAWS.flatMap((yaws, row) => yaws.map((yaw, col) => ({
      row, col, scene: this.three, halfH: 145, pose: () => this.rig.rotation.set(0, yaw, 0),
    }))));
    return { ...NO_FILM_POST };
  }
}
