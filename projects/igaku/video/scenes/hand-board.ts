// Standalone inspection board for Teto's 3D cel-shaded hands (`makeHand` of `@pve/engine/figure/hand`, `TETO_HAND`).
// Top row: 5 canonical poses (open, spread, fist, point, peace) in palm-3/4 view.
// Bottom row: 5 rotation & articulation checks (open back, open thumb-edge, fist side/knuckles, grab 3/4, wave).
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import type { HandPreset } from '@pve/engine/puppet';
import { label, print2d, type Print2D } from './_print2d';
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
  private tiles: { scene: THREE.Scene; row: number; col: number }[] = [];
  private cam!: THREE.OrthographicCamera;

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
      this.tiles.push({ scene, row, col });
    };

    TOP_ROW.forEach((s, col) => addTile(s, 0, col));
    BOT_ROW.forEach((s, col) => addTile(s, 1, col));

    this.cam = new THREE.OrthographicCamera(-50, 50, 50, -50, 1, 1000);
    this.cam.position.set(0, 0, 400);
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
    TOP_ROW.forEach((s, i) => label(c, s.title, i * tw + 12, 28, { size: 20, font: 'mono' }));
    BOT_ROW.forEach((s, i) => label(c, s.title, i * tw + 12, th + 28, { size: 20, font: 'mono' }));
    this.p.print(out, f.t, { clean: true });

    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(out);
    r.setScissorTest(true);
    const aspect = tw / th;
    const halfH = 44;
    this.cam.left = -halfH * aspect;
    this.cam.right = halfH * aspect;
    this.cam.top = halfH;
    this.cam.bottom = -halfH;
    this.cam.updateProjectionMatrix();

    for (const t of this.tiles) {
      const vx = t.col * tw * sx, vy = (rows - 1 - t.row) * th * sy, vw = tw * sx, vh = th * sy;
      out.viewport.set(vx, vy, vw, vh);
      out.scissor.set(vx, vy, vw, vh);
      r.setRenderTarget(out);
      r.clearDepth();
      r.render(t.scene, this.cam);
    }

    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
