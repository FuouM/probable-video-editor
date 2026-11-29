// Standalone turnaround & action-pose board for Teto's 3D cel-shaded torso + sleeves/arms (`makeTop` of `TETO_TOP` +
// `makeSleeve` of `TETO_SLEEVE`).
// Top row: 5-angle A-pose turnaround (back, side, 3/4, front, right-3/4).
// Bottom row: 5 action poses (bent runner elbows, raised cheer, reaching toward camera to check 3D hollow cuff, crossed).
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { norm3, type V3 } from '@pve/engine/puppet';
import { label, print2d, type Print2D } from './_print2d';
import { makeTop } from '@pve/engine/figure/top';
import { makeSleeve } from '@pve/engine/figure/sleeve';
import { TETO_SLEEVE, TETO_TOP } from './_cast';

const ARM1 = 132, ARM2 = 114;

function fkArm(s: -1 | 1, raise: number, bendE: number, fwd: number, flex: number): [V3, V3, V3] {
  const S: V3 = [s * 61, -734, 0];
  const a1 = 0.62 + raise, a2 = a1 - 0.06 + bendE;
  const d1 = norm3([s * Math.sin(a1) * Math.cos(fwd), Math.cos(a1) * Math.cos(fwd), Math.sin(fwd)]);
  const E: V3 = [S[0] + d1[0] * ARM1, S[1] + d1[1] * ARM1, S[2] + d1[2] * ARM1];
  const fwd2 = fwd + Math.max(0, bendE) * 0.15 + flex;
  const d2 = norm3([s * Math.sin(a2) * Math.cos(fwd2), Math.cos(a2) * Math.cos(fwd2), Math.sin(fwd2)]);
  const W: V3 = [E[0] + d2[0] * ARM2, E[1] + d2[1] * ARM2, E[2] + d2[2] * ARM2];
  return [S, E, W];
}

interface ActionSpec {
  name: string;
  yaw: number;
  r: [number, number, number, number];
  l: [number, number, number, number];
}

const IDLE_YAWS = [-2.25, -1.5, -0.75, 0, 0.75];
const ACTIONS: ActionSpec[] = [
  { name: 'bent 90  yaw=0',       yaw: 0,     r: [0.1, 0.35, -0.15, 1.35], l: [0.1, 0.35, 0.25, 1.25] },
  { name: 'bent 90  yaw=-1.2',    yaw: -1.2,  r: [0.1, 0.35, -0.15, 1.35], l: [0.1, 0.35, 0.25, 1.25] },
  { name: 'raised  yaw=0',        yaw: 0,     r: [1.55, 0.25, 0.1, 0.3],   l: [1.35, 0.45, 0.15, 0.2] },
  { name: 'reach fwd  yaw=-0.35', yaw: -0.35, r: [-0.2, 0.0, 1.35, 0.15],  l: [-0.1, 0.0, 1.45, 0.1] },
  { name: 'side reach  yaw=1.45', yaw: 1.45,  r: [-0.15, 0.2, 1.2, 0.4],   l: [0.2, 0.4, -0.5, 0.9] },
];

export default class ArmBoard extends Scene {
  private p!: Print2D;
  private idleScene!: THREE.Scene;
  private idleRig!: THREE.Group;
  private actScenes: { scene: THREE.Scene; rig: THREE.Group; yaw: number }[] = [];
  private cam!: THREE.OrthographicCamera;

  override async init() {
    this.p = await print2d(this.ctx);

    const buildFigure = (rPose: [number, number, number, number], lPose: [number, number, number, number]) => {
      const scene = new THREE.Scene();
      const rig = new THREE.Group();
      rig.scale.set(1, -1, 1);
      const fig = new THREE.Group();
      fig.position.set(0, 670, 0);
      fig.add(makeTop(TETO_TOP));
      const [Sr, Er, Wr] = fkArm(-1, ...rPose);
      const [Sl, El, Wl] = fkArm(1, ...lPose);
      fig.add(makeSleeve(TETO_SLEEVE, -1, Sr, Er, Wr));
      fig.add(makeSleeve(TETO_SLEEVE, 1, Sl, El, Wl));
      rig.add(fig);
      scene.add(rig);
      return { scene, rig };
    };

    const idle = buildFigure([0, 0, 0, 0], [0, 0, 0, 0]);
    this.idleScene = idle.scene;
    this.idleRig = idle.rig;

    this.actScenes = ACTIONS.map((a) => ({ ...buildFigure(a.r, a.l), yaw: a.yaw }));

    this.cam = new THREE.OrthographicCamera(-240, 240, 240, -240, 1, 2000);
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
    IDLE_YAWS.forEach((yaw, i) => label(c, `A-pose  yaw=${yaw}`, i * tw + 12, 28, { size: 20, font: 'mono' }));
    ACTIONS.forEach((a, i) => label(c, a.name, i * tw + 12, th + 28, { size: 20, font: 'mono' }));
    this.p.print(out, f.t, { clean: true });

    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(out);
    r.setScissorTest(true);
    const aspect = tw / th;

    const drawTile = (rowIdx: number, col: number, scene: THREE.Scene, rig: THREE.Group, yaw: number, halfH: number) => {
      const vx = col * tw * sx, vy = (rows - 1 - rowIdx) * th * sy, vw = tw * sx, vh = th * sy;
      out.viewport.set(vx, vy, vw, vh);
      out.scissor.set(vx, vy, vw, vh);
      r.setRenderTarget(out);
      r.clearDepth();
      this.cam.left = -halfH * aspect;
      this.cam.right = halfH * aspect;
      this.cam.top = halfH;
      this.cam.bottom = -halfH;
      this.cam.updateProjectionMatrix();
      rig.rotation.set(0, yaw, 0);
      r.render(scene, this.cam);
    };

    IDLE_YAWS.forEach((yaw, col) => drawTile(0, col, this.idleScene, this.idleRig, yaw, 265));
    this.actScenes.forEach((a, col) => drawTile(1, col, a.scene, a.rig, a.yaw, 285));

    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
