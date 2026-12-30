// Standalone 3D anime head turnaround & expression board (`makeHead` of `@pve/characters/teto/head`):
//   Top row    turnaround at yaw = 0 (front), 0.5 (3/4), 1.0 (side), 1.48 (back-3/4), 2.0 (back)
//   Bottom row expressions & side-profile tests: happy+blush (3/4), shout (side!), wide+o+sweat (3/4),
//              dream+tears (3/4), band+taped (3/4).
// Run: `bun run pve board video/scenes/head-board.ts -p igaku`
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { print2d, type Print2D } from './_print2d';
import { drawTiles, printSheet, tileCamera } from './_tiles';
import { makeHead, poseHead, type CastPose } from './_cast';

const TURN_YAWS = [0, 0.5, 1.0, 1.48, 2.0];

const EXPR_CASES: readonly { title: string; yaw: number; pose: CastPose }[] = [
  { title: 'happy + blush (3/4)', yaw: 0.5, pose: { eyes: 'happy', mouth: 'smile', blush: 0.9 } },
  { title: 'shout side L (yaw=-1.0)', yaw: -1.0, pose: { eyes: 'wide', mouth: 'shout', browTilt: 0.6 } },
  { title: 'wide + o + sweat (3/4)', yaw: 0.5, pose: { eyes: 'wide', mouth: 'o', sweat: 1.0, look: [0.8, -0.25], pupil: 0.45 } },
  { title: 'dream + tears (3/4)', yaw: 0.5, pose: { eyes: 'dream', mouth: 'frown', tears: 0.35, browTilt: -0.6 } },
  { title: 'band + taped (3/4)', yaw: 0.5, pose: { eyes: 'band', mouth: 'taped' } },
];

export default class HeadBoard extends Scene {
  private p!: Print2D;
  private scene!: THREE.Scene;
  private rig!: THREE.Group;
  private head!: THREE.Group;
  private cam = tileCamera();

  override async init() {
    this.p = await print2d(this.ctx);
    this.scene = new THREE.Scene();
    this.rig = new THREE.Group();
    this.rig.scale.set(1, -1, 1);

    this.head = makeHead({}, { outlineWidth: 1.65 });
    this.head.position.set(0, 892, 0);
    this.rig.add(this.head);

    // Subtle neck stub with clean anime ink rim for proportion context (matches NECK lathe y = -822..-760)
    const neckGeo = new THREE.CylinderGeometry(13.5, 14.5, 62, 18);
    const neckMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.84, 0.83, 0.81) });
    const neck = new THREE.Mesh(neckGeo, neckMat);
    neck.position.set(0, 892 - 791, -2.5);
    const neckHull = new THREE.Mesh(
      new THREE.CylinderGeometry(15.0, 16.0, 62, 18),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.0035, 0.0035, 0.0035), side: THREE.BackSide }),
    );
    neck.add(neckHull);
    this.rig.add(neck);

    this.scene.add(this.rig);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    printSheet(this.p, out, f.t, [TURN_YAWS.map((yaw) => `yaw=${yaw.toFixed(2)} (${Math.round(yaw * 90)}°)`), EXPR_CASES.map((ec) => ec.title)], [20, 19]);
    const tile = (row: number, col: number, yaw: number, pose: CastPose) => ({
      row, col, scene: this.scene, halfH: 138,
      pose: () => {
        poseHead(this.head, pose);
        // yaw in quarter-turns (0 = front, 0.5 = 45° 3/4, 1.0 = 90° side, 2.0 = 180° back)
        this.rig.rotation.set(0, yaw * (Math.PI / 2), 0);
      },
    });
    drawTiles(this.ctx.renderer, out, this.cam, [
      ...TURN_YAWS.map((yaw, col) => tile(0, col, yaw, {})),
      ...EXPR_CASES.map((ec, col) => tile(1, col, ec.yaw, ec.pose)),
    ]);
    return { ...NO_FILM_POST };
  }
}
