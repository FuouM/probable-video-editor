// Standalone 3D boot turnaround board (`makeBoot` of `@pve/engine/figure/footwear`, `TETO_BOOT`): 9 yaw angles
// (-3..+3 rad) of Teto's pair of 3D combat boots in orthographic print ink, matching the framing of
// `boot_yaw_before.png` so we can verify smooth rotation consistency.
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { label, print2d, type Print2D } from './_print2d';
import { makeBoot } from '@pve/engine/figure/footwear';
import { CAST, TETO_BOOT } from './_cast';

const YAWS = [-3, -2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25, 3];

export default class BootBoard extends Scene {
  private p!: Print2D;
  private three!: THREE.Scene;
  private rig!: THREE.Group;
  private cam!: THREE.OrthographicCamera;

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
    this.cam = new THREE.OrthographicCamera(-160, 160, 140, -140, 1, 2000);
    this.cam.position.set(0, 0, 600);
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
    YAWS.forEach((yaw, idx) => {
      const col = idx % cols, row = Math.floor(idx / cols);
      label(c, `3D boot  yaw=${yaw}`, col * tw + 12, row * th + 28, { size: 20, font: 'mono' });
    });
    this.p.print(out, f.t, { clean: true });

    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(out);
    r.setScissorTest(true);
    YAWS.forEach((yaw, idx) => {
      const col = idx % cols, row = Math.floor(idx / cols);
      // WebGL viewport y=0 is at the bottom
      const vx = col * tw * sx, vy = (rows - 1 - row) * th * sy, vw = tw * sx, vh = th * sy;
      out.viewport.set(vx, vy, vw, vh);
      out.scissor.set(vx, vy, vw, vh);
      r.setRenderTarget(out);
      r.clearDepth();
      const aspect = tw / th;
      const halfH = 145;
      this.cam.left = -halfH * aspect;
      this.cam.right = halfH * aspect;
      this.cam.top = halfH;
      this.cam.bottom = -halfH;
      this.cam.updateProjectionMatrix();
      this.rig.rotation.set(0, yaw, 0);
      r.render(this.three, this.cam);
    });
    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
