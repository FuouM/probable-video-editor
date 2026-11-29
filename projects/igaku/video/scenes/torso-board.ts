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
import { label, print2d, type Print2D } from './_print2d';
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
  const slerp = (d0: V3, d1: V3, t: number): V3 => {
    const l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1;
    const a0: V3 = [d0[0] / l0, d0[1] / l0, d0[2] / l0], a1: V3 = [d1[0] / l1, d1[1] / l1, d1[2] / l1];
    const dot = Math.max(-1, Math.min(1, a0[0] * a1[0] + a0[1] * a1[1] + a0[2] * a1[2]));
    const L = l0 + (l1 - l0) * t;
    if (dot > 0.9995) return [a0[0] * L, a0[1] * L, a0[2] * L];
    const om = Math.acos(dot), so = Math.sin(om), w0 = Math.sin((1 - t) * om) / so, w1 = Math.sin(t * om) / so;
    return [(a0[0] * w0 + a1[0] * w1) * L, (a0[1] * w0 + a1[1] * w1) * L, (a0[2] * w0 + a1[2] * w1) * L];
  };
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
  private cam!: THREE.OrthographicCamera;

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

    this.cam = new THREE.OrthographicCamera(-200, 200, 200, -200, 1, 2000);
    this.cam.position.set(0, 0, 800);
    this.cam.lookAt(0, 0, 0);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const c = this.p.begin();
    c.fillStyle = '#f2f0ea';
    c.fillRect(0, 0, 1920, 1080);
    const cols = 5, rows = 2, tw = 1920 / cols, th = 1080 / rows;
    c.strokeStyle = '#c8c4bc';
    c.lineWidth = 2;
    for (let i = 1; i < cols; i++) { c.beginPath(); c.moveTo(i * tw, 0); c.lineTo(i * tw, 1080); c.stroke(); }
    c.beginPath(); c.moveTo(0, th); c.lineTo(1920, th); c.stroke();
    IDLE_YAWS.forEach((yaw, i) => label(c, `idle 3D  yaw=${yaw}`, i * tw + 12, 28, { size: 20, font: 'mono' }));
    CROUCH_YAWS.forEach((yaw, i) => label(c, `crouch peplum  yaw=${yaw}`, i * tw + 12, th + 28, { size: 20, font: 'mono' }));
    this.p.print(out, f.t, { clean: true });

    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(out);
    r.setScissorTest(true);
    const drawRow = (rowIdx: number, yaws: number[], scene: THREE.Scene, rig: THREE.Group, halfH: number) => {
      yaws.forEach((yaw, col) => {
        const vx = col * tw * sx, vy = (rows - 1 - rowIdx) * th * sy, vw = tw * sx, vh = th * sy;
        out.viewport.set(vx, vy, vw, vh);
        out.scissor.set(vx, vy, vw, vh);
        r.setRenderTarget(out);
        r.clearDepth();
        const aspect = tw / th;
        this.cam.left = -halfH * aspect;
        this.cam.right = halfH * aspect;
        this.cam.top = halfH;
        this.cam.bottom = -halfH;
        this.cam.updateProjectionMatrix();
        rig.rotation.set(0, yaw, 0);
        r.render(scene, this.cam);
      });
    };
    drawRow(0, IDLE_YAWS, this.idleScene, this.idleRig, 210);
    drawRow(1, CROUCH_YAWS, this.crouchScene, this.crouchRig, 235);

    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
