// Board of the 3D rig (`pve board video/scenes/rigboard.ts -p igaku --at 0.1,0.35,0.6,0.85`): one tile per look and
// camera mode on the same small world (a corridor from the gurney, a CT gantry, a slab with type on it).
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { C, LOOKS, plane, rig, rigPost, type Rig, type World } from './_rig3d';
import { setText, type SetRun } from './_type';

export default class RigBoard extends Scene {
  r!: Rig;
  w!: World;
  title!: SetRun;
  gantry!: THREE.Group;

  override async init() {
    const r = (this.r = await rig(this.ctx));
    const w = (this.w = r.world());
    const s = r.s;
    this.title = setText(s.sans, 'イガク', 1.6, 0, 0, { vars: { wght: 900 }, tracking: -0.04 });
    // corridor: floor, walls, ceiling with a light panel every 3 m
    const box = (sx: number, sy: number, sz: number, m: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
      o.position.set(x, y, z);
      w.scene.add(o);
      return o;
    };
    box(4, 0.1, 200, r.mat.white, 0, -0.05, -90);
    box(0.1, 3.2, 200, r.mat.white, -2, 1.6, -90);
    box(0.1, 3.2, 200, r.mat.white, 2, 1.6, -90);
    box(4, 0.1, 200, r.mat.white, 0, 3.25, -90);
    box(0.02, 0.12, 200, r.mat.green, -1.94, 1.0, -90);
    box(0.02, 0.12, 200, r.mat.green, 1.94, 1.0, -90);
    const lamp = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(...C.white), emissiveIntensity: 4 });
    for (let i = 0; i < 60; i++) box(1.4, 0.04, 0.6, lamp, 0, 3.19, 5 - i * 3);
    // CT gantry: a thick ring standing across the corridor at z = -30, with a red laser line
    const g = (this.gantry = new THREE.Group());
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.32, 24, 96), r.mat.white);
    const bore = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.04, 8, 96), r.mat.chrome);
    const laser = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.008, 6, 96), r.mat.red);
    g.add(ring, bore, laser);
    g.position.set(0, 1.4, -30);
    w.scene.add(g);
    // a black slab past the gantry: the title on its face
    box(3.2, 2.2, 0.3, r.mat.black, 0, 1.5, -40);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { r, w } = this;
    const u = f.lt; // the board shows one tile per time
    const s = r.s;
    w.cam.mix = 1;
    if (u < 0.25) {
      w.look = LOOKS.theater;
      w.aim({ x: 0, y: 0.9, z: 2 }, { x: 0, y: 3.0, z: -6 }, 0.06); // on the gurney, looking up the corridor
    } else if (u < 0.5) {
      w.look = LOOKS.void;
      w.aim({ x: 0.6, y: 1.5, z: -24 }, { x: 0, y: 1.4, z: -40 });
    } else if (u < 0.75) {
      w.look = { ...LOOKS.void, xray: 1 };
      w.aim({ x: 1.2, y: 1.7, z: -20 }, { x: 0, y: 1.4, z: -34 }, -0.1);
    } else {
      w.look = LOOKS.night;
      w.cam.mix = 0; // orthographic blueprint: straight down the corridor
      w.aim({ x: 0, y: 1.6, z: -10 }, { x: 0, y: 1.6, z: -30 });
    }
    this.gantry.rotation.z = u * 3;
    // the title on the slab face (z = -40 + 0.15), centred
    const m = plane([-this.title.width / 2, 1.2, -39.84]);
    for (const g of this.title.gs) r.type.add(s.atlas.ref(s.sans, g.gid, { wght: 900 }), { x: g.x, y: 0, size: 1.6, color: C.green, m });
    r.draw(w, out);
    r.hero('gantry', this.gantry, w);
    return rigPost();
  }
}
