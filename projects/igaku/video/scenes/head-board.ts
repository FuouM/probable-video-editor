// Standalone 3D anime head turnaround & expression board (`makeHead` of `@pve/characters/teto/head`):
//   Top row    turnaround at yaw = 0 (front), 0.5 (3/4), 1.0 (side), 1.48 (back-3/4), 2.0 (back)
//   Bottom row expressions & side-profile tests: happy+blush (3/4), shout (side!), wide+o+sweat (3/4),
//              dream+tears (3/4), band+taped (3/4).
// Run: `bun run pve board video/scenes/head-board.ts -p igaku`
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { label, print2d, type Print2D } from './_print2d';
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
  private cam!: THREE.OrthographicCamera;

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

    this.cam = new THREE.OrthographicCamera(-150, 150, 150, -150, 1, 2000);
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

    TURN_YAWS.forEach((yaw, i) => label(c, `yaw=${yaw.toFixed(2)} (${Math.round(yaw * 90)}°)`, i * tw + 12, 28, { size: 20, font: 'mono' }));
    EXPR_CASES.forEach((ec, i) => label(c, ec.title, i * tw + 12, th + 28, { size: 19, font: 'mono' }));
    this.p.print(out, f.t, { clean: true });

    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(out);
    r.setScissorTest(true);

    const drawTile = (rowIdx: number, col: number, yaw: number, pose: CastPose) => {
      const vx = col * tw * sx, vy = (rows - 1 - rowIdx) * th * sy, vw = tw * sx, vh = th * sy;
      out.viewport.set(vx, vy, vw, vh);
      out.scissor.set(vx, vy, vw, vh);
      r.setRenderTarget(out);
      r.clearDepth();
      const halfH = 138, aspect = tw / th;
      this.cam.left = -halfH * aspect;
      this.cam.right = halfH * aspect;
      this.cam.top = halfH;
      this.cam.bottom = -halfH;
      this.cam.updateProjectionMatrix();
      poseHead(this.head, pose);
      // yaw in quarter-turns (0 = front, 0.5 = 45° 3/4, 1.0 = 90° side, 2.0 = 180° back)
      this.rig.rotation.set(0, yaw * (Math.PI / 2), 0);
      r.render(this.scene, this.cam);
    };

    TURN_YAWS.forEach((yaw, col) => drawTile(0, col, yaw, {}));
    EXPR_CASES.forEach((ec, col) => drawTile(1, col, ec.yaw, ec.pose));

    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
