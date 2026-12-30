// Standalone 3D upper-clothes turnaround board (`makeTop` of `TETO_TOP`):
//   Top row    idle turnaround (yaw = -2.25, -1.5, -0.75, 0, +0.75) of collar + bodice + 3D belt + peplum
//   Bottom row crouch (yaw = -1.5, -0.75, 0, +0.75, +1.5) showing the XPBD-draped jacket peplum flaring cleanly
//              OVER the crouching thighs and skirt instead of rigidly slicing through the skirt lap!
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Lathe, type V3 } from '@pve/engine/puppet';
import { latheMesh, solveCloth } from '@pve/engine/cloth';
import type { Capsule } from '@pve/engine/drape';
import { slerp } from './_clothcases';
import { print2d, type Print2D } from './_print2d';
import { drawTiles, printSheet, tileCamera } from './_tiles';
import { clothGeo, makeTop, topHemRest } from '@pve/engine/figure/top';
import { TETO_TOP } from './_cast';

const IDLE_YAWS = [-2.25, -1.5, -0.75, 0, 0.75];
const CROUCH_YAWS = [-1.5, -0.75, 0, 0.75, 1.5];

const SKIRT_LATHE = new Lathe([
  { y: -536, a: 65, b: 43 },
  { y: -504, a: 74, b: 49 },
  { y: -474, a: 98, b: 69 },
  { y: -426, a: 122, b: 88 },
]);

function crouchMotion(u: number): Capsule[] {
  const e = u * u * (3 - 2 * u);
  const hips: Capsule = { a: [-22, -508, 0], b: [22, -508, 0], r: 28 };
  const legs = ([-1, 1] as const).flatMap((side): Capsule[] => {
    const H: V3 = [side * 34, -500, 0];
    const poseT: V3 = [side * 95, 1, 177];
    const tLen = Math.hypot(...poseT);
    const td = slerp([0, tLen, 0], poseT, e);
    const K: V3 = [H[0] + td[0], H[1] + td[1], H[2] + td[2]];
    return [{ a: H, b: K, r: 24.5, rb: 18.5 }];
  });
  return [hips, ...legs];
}

export default class TorsoBoard extends Scene {
  private p!: Print2D;
  private idleScene!: THREE.Scene;
  private idleRig!: THREE.Group;
  private crouchScene!: THREE.Scene;
  private crouchRig!: THREE.Group;
  private cam = tileCamera();

  override async init() {
    this.p = await print2d(this.ctx);

    // Top row: idle torso
    this.idleScene = new THREE.Scene();
    this.idleRig = new THREE.Group();
    this.idleRig.scale.set(1, -1, 1);
    const idleTorso = makeTop(TETO_TOP);
    idleTorso.position.set(0, 650, 0);
    this.idleRig.add(idleTorso);
    this.idleScene.add(this.idleRig);

    // Bottom row: crouch torso with XPBD-draped peplum over crouching skirt + thighs
    this.crouchScene = new THREE.Scene();
    this.crouchRig = new THREE.Group();
    this.crouchRig.scale.set(1, -1, 1);
    const skMesh = solveCloth(latheMesh(SKIRT_LATHE, { cols: 24, rows: 6, pleatDepth: 4 }), crouchMotion, {
      steps: 10, substeps: 2, margin: 6, shearComp: 5e-5, bendMerComp: 1e-4, bendRingComp: 3e-5, flarePull: 0.028,
    });
    const pepMesh = solveCloth(topHemRest(TETO_TOP), crouchMotion, { steps: 10, substeps: 2, innerMeshes: [skMesh], ...TETO_TOP.gpu.hem!.opts });
    const crouchGroup = new THREE.Group();
    crouchGroup.position.set(0, 620, 0);
    crouchGroup.add(makeTop(TETO_TOP, pepMesh));
    // Show the crouched skirt in crimson-tinted grey so peplum-over-skirt separation is crystal clear
    crouchGroup.add(new THREE.Mesh(clothGeo(skMesh), new THREE.MeshBasicMaterial({ color: 0xb82032, side: THREE.DoubleSide })));
    // Show the crouching thighs as grey capsules
    const legMat = new THREE.MeshBasicMaterial({ color: 0x8a8a8e });
    for (const cp of crouchMotion(1).slice(1)) {
      const a = new THREE.Vector3(...cp.a), b = new THREE.Vector3(...cp.b);
      const L = a.distanceTo(b);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(cp.rb ?? cp.r, cp.r, L, 16), legMat);
      cyl.position.copy(a).lerp(b, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      crouchGroup.add(cyl);
    }
    this.crouchRig.add(crouchGroup);
    this.crouchScene.add(this.crouchRig);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    printSheet(this.p, out, f.t, [IDLE_YAWS.map((yaw) => `idle 3D  yaw=${yaw}`), CROUCH_YAWS.map((yaw) => `crouch peplum  yaw=${yaw}`)]);
    drawTiles(this.ctx.renderer, out, this.cam, [
      ...IDLE_YAWS.map((yaw, col) => ({ row: 0, col, scene: this.idleScene, halfH: 210, pose: () => this.idleRig.rotation.set(0, yaw, 0) })),
      ...CROUCH_YAWS.map((yaw, col) => ({ row: 1, col, scene: this.crouchScene, halfH: 235, pose: () => this.crouchRig.rotation.set(0, yaw, 0) })),
    ]);
    return { ...NO_FILM_POST };
  }
}
