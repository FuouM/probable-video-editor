// The roulette wheel of verse 2 (回った 割った 割った): Dr. Kidori's house wheel in 3D, every pocket 得 (one 損 pocket
// hides in bone). `verse2.ts` owns the shot: it builds one `Roulette` in its world and sets its pose every frame
// (`place`). The parts:
//   wheel    a solid wheel on a base, built in four quarters, so it splits in halves and then quarters. Each quarter
//            has its two cut faces in red (the whole section, base to cone)
//   table    the dark felt table under it, in two halves along the first crack, each with a red cut face
//   panel    the 得 half of the market board (`verse2.ts` gives its picture): it stands behind the wheel, falls back
//            flat and lies on the felt as the layout
//   coin     the rigged 得 coin of the interlude, on the ball track
//   coins    the chips that the cracks throw at the camera (one InstancedMesh, two waves); they land on the felt
// Units are metres; the table top is y = 0; the wheel's axis is the y axis.
import * as THREE from 'three';
import { canvasTexture } from '@pve/engine/gl';
import { rnd } from '@pve/engine/util';
import { circle } from '@pve/engine/draw2d';
import { P, label, tone } from './_print2d';
import { C, type Rig, type World } from './_rig3d';

/** The wheel (m): the base height and radius, the bowl wall and rim, the ball track, the number ring, the pockets and
 *  the cone (heights over the top of the base), the number of pockets. */
export const WHEEL = {
  BASE: 0.6, FOOT: 4.0, WALL: 3.8, RIM: 0.7, TRACK0: 3.4, TRACK1: 2.5, RING0: 1.95, RING1: 2.5, RING_Y: 0.38,
  POCKET0: 1.45, POCKET_Y: 0.3, CONE: 0.84, N: 37,
};
/** The pocket of 損 (the zero): the one place the house could lose. */
const SON = 0;
/** The height of the ball track at radius r (m, from the table). */
export const trackY = (r: number) => WHEEL.BASE + WHEEL.RING_Y + (0.58 - WHEEL.RING_Y) * Math.min(1, Math.max(0, (r - WHEEL.TRACK1) / (3.3 - WHEEL.TRACK1)));
/** The board panel (m): its width, and the z of its hinge on the felt behind the wheel. */
export const PANEL = { W: 9, Z: -4.6 };
/** The radius and the thickness of the rigged 得 coin at scale 1 (m). */
export const COIN_R = 0.42, COIN_W = 0.09;
/** The coins of the cracks: how many fly in each wave. */
const WAVE = 90;
const G = 9.8;

/** The pose of the wheel and of everything round it in one frame. `place` sets all of it, every frame. */
export interface WheelPose {
  /** The height of the wheel (m): 0 on the table, < 0 still under the felt. */
  rise: number;
  /** The turn of the wheel about its axis (rad). */
  spin: number;
  /** The gap of the halves (m, along z), of the quarters (m, along x), how high the pieces jump (m) and how far they
   *  tip away from the cracks (rad). */
  half: number;
  quarter: number;
  lift: number;
  tilt: number;
  /** The gap of the two halves of the table (m) and how far they tip. */
  table: number;
  tableTilt: number;
  /** The board panel: 0 upright behind the wheel .. 1 flat on the felt. */
  fold: number;
  /** The angle of the rigged 得 coin on the wheel (rad, from +x toward +z), its roll, or null: not on the wheel. */
  rim: number | null;
  roll: number;
  /** The radius it rolls at (m; default the ball track) and its scale (default 1). */
  coinR?: number;
  coinS?: number;
  /** The age of each wave of coins (s, from its crack); < 0: not yet thrown. */
  waves: [number, number];
  /** The second wave falls with the wheel instead of landing: it flies slower, never lands and turns slowly, so it
   *  floats round the falling pieces. */
  float?: boolean;
}

/** A top-down ring picture (canvas x = world x, canvas y = world z) for a RingGeometry of outer radius `rOut`: `fn`
 *  draws at the centre with k px a metre. */
function ringTex(rOut: number, fn: (c: CanvasRenderingContext2D, k: number) => void): THREE.CanvasTexture {
  const S = 2048;
  return canvasTexture(S, S, (c) => {
    c.translate(S / 2, S / 2);
    fn(c, S / 2 / rOut);
  }, { anisotropy: 8 });
}

/** The path of pocket i of a ring from r0 to r1 (m). */
function sector(c: CanvasRenderingContext2D, k: number, i: number, r0: number, r1: number) {
  const a0 = (i / WHEEL.N) * Math.PI * 2, a1 = ((i + 1) / WHEEL.N) * Math.PI * 2;
  c.beginPath();
  c.arc(0, 0, r1 * k, a0, a1);
  c.arc(0, 0, r0 * k, a1, a0, true);
  c.closePath();
}

/** Glyph `g` at the middle of pocket i between r0 and r1, its foot to the axis. */
function pocketGlyph(c: CanvasRenderingContext2D, k: number, i: number, r0: number, r1: number, g: string, size: number, color: string) {
  const a = ((i + 0.5) / WHEEL.N) * Math.PI * 2, rm = (r0 + r1) / 2;
  c.save();
  c.translate(Math.cos(a) * rm * k, Math.sin(a) * rm * k);
  c.rotate(a + Math.PI);
  label(c, g, 0, Math.round(size * 0.36), { size, font: 'gothic', weight: 900, align: 'center', color });
  c.restore();
}

/** The number ring: crimson and ink pockets with a bone 得 each, the 損 pocket bone with an ink 損. */
function numberRing(): THREE.CanvasTexture {
  const { RING0, RING1, N } = WHEEL;
  return ringTex(RING1, (c, k) => {
    for (let i = 0; i < N; i++) {
      sector(c, k, i, RING0, RING1);
      c.fillStyle = i === SON ? P.paper : i % 2 ? P.red : P.ink;
      c.fill();
      c.lineWidth = 8; c.strokeStyle = P.paper; c.stroke();
      pocketGlyph(c, k, i, RING0, RING1, i === SON ? '損' : '得', 132, i === SON ? P.ink : P.paper);
    }
    c.lineWidth = 12; c.strokeStyle = P.ink;
    circle(c, 0, 0, RING1 * k - 6); c.stroke();
  });
}

/** The pocket floors: bone with a crimson 得 and ink with a bone 得 in turn, the 損 pocket bone; the frets between
 *  them are drawn (ink rules), not built, so a low camera sees no steps. */
function pocketRing(): THREE.CanvasTexture {
  const { POCKET0, RING0, N } = WHEEL;
  return ringTex(RING0, (c, k) => {
    for (let i = 0; i < N; i++) {
      sector(c, k, i, POCKET0, RING0);
      c.fillStyle = i === SON || i % 2 ? P.paper : P.ink;
      c.fill();
      pocketGlyph(c, k, i, POCKET0, RING0, i === SON ? '損' : '得', 84, i === SON ? P.ink : i % 2 ? P.red : P.paper);
    }
    c.strokeStyle = P.ink; c.lineWidth = 10;
    c.beginPath();
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      c.moveTo(Math.cos(a) * POCKET0 * k, Math.sin(a) * POCKET0 * k);
      c.lineTo(Math.cos(a) * RING0 * k, Math.sin(a) * RING0 * k);
    }
    c.stroke();
  });
}

/** The felt: a dark screen with ink pinstripes (one tile, repeated both ways). */
function feltTex(): THREE.CanvasTexture {
  const tex = canvasTexture(512, 512, (c) => {
    c.fillStyle = tone(0.2); c.fillRect(0, 0, 512, 512);
    c.fillStyle = tone(0.1);
    for (let y = 0; y < 512; y += 32) c.fillRect(0, y, 512, 10);
    c.fillStyle = tone(0.45); c.fillRect(0, 0, 512, 4); c.fillRect(0, 0, 4, 512);
  }, { anisotropy: 8, wrapS: THREE.RepeatWrapping, repeat: [10, 10] });
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** The edge of a chip: crimson with bone inlays. */
function chipEdge(): THREE.CanvasTexture {
  return canvasTexture(512, 64, (c) => {
    c.fillStyle = P.red; c.fillRect(0, 0, 512, 64);
    c.fillStyle = P.paper;
    for (let x = 0; x < 512; x += 64) c.fillRect(x + 10, 0, 22, 64);
  }, { wrapS: THREE.RepeatWrapping, repeat: [3, 1] });
}

/** The face of a 得 coin: bone, an ink rim with ticks, a crimson 得. */
function coinFace(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = P.ink; circle(c, 256, 256, 256); c.fill();
    c.fillStyle = P.paper; circle(c, 256, 256, 222); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 6;
    c.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      c.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); c.lineTo(256 + Math.cos(a) * 218, 256 + Math.sin(a) * 218);
    }
    c.stroke();
    c.save(); c.translate(256, 256); c.rotate(-Math.PI / 2);
    label(c, '得', 0, 96, { size: 280, font: 'mincho', weight: 900, align: 'center', color: P.red });
    c.restore();
  }, { anisotropy: 8 });
}

/** A coin of a wave: where it starts (m), its velocity (m/s), its spin (rad/s) and when it lands (s). */
interface Throw { o: THREE.Vector3; v: THREE.Vector3; spin: THREE.Vector3; land: number }

export class Roulette {
  /** The quarters of the wheel (in `wheel`) and the side of each: sx, sz = ±1. */
  private quarters: { g: THREE.Group; sx: number; sz: number }[] = [];
  private wheel = new THREE.Group();
  private table: { g: THREE.Group; s: number }[] = [];
  private panel = new THREE.Group();
  private coin = new THREE.Group();
  private coins: THREE.InstancedMesh;
  private throws: Throw[] = [];
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  /** The height of the board panel (m). */
  readonly panelH: number;

  /** The world matrix of the rigged 得 coin (its axis is local y, its faces at ±COIN_W / 2), or null when it is
   *  hidden. It is current after the frame is drawn. */
  get coinMatrix(): THREE.Matrix4 | null {
    return this.coin.visible ? this.coin.matrixWorld : null;
  }

  /** Build the wheel in world `w` with the rig's materials; `layout` is the picture of the board panel, its aspect
   *  `aspect` (height / width). */
  constructor(r: Rig, w: World, layout: THREE.Texture, aspect: number) {
    const m = r.mat, D = THREE.DoubleSide, sc = w.scene;
    const { BASE: B, FOOT, WALL, RIM, TRACK0, TRACK1, RING0, RING1, RING_Y, POCKET0, POCKET_Y, CONE } = WHEEL;
    const black = (m.black as THREE.MeshStandardMaterial).clone(); black.side = D;
    const white = (m.white as THREE.MeshStandardMaterial).clone(); white.side = D;
    // the ball track: a mid grey (a halftone in the print), so the bowl does not print as bare paper
    const grey = white.clone(); grey.color.setRGB(0.06, 0.06, 0.065);
    const chrome = m.chrome;
    const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(...C.red), side: D });
    const ring = new THREE.MeshBasicMaterial({ map: numberRing(), side: D });
    const pockets = new THREE.MeshBasicMaterial({ map: pocketRing(), side: D });
    const felt = new THREE.MeshBasicMaterial({ map: feltTex() });
    const lathe = (pts: [number, number][], q: number, mat: THREE.Material) =>
      new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24, (-q * Math.PI) / 2, Math.PI / 2), mat);
    const flatRing = (r0: number, r1: number, y: number, q: number, mat: THREE.Material) => {
      const o = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40, 1, (-(q + 1) * Math.PI) / 2, Math.PI / 2).rotateX(-Math.PI / 2), mat);
      o.position.y = y;
      return o;
    };

    // the table: two slabs of felt (south z > 0, north z < 0), each with a red cut face on the crack. The cut face is
    // the slab's own face (a separate plane on it fought it for depth and flickered)
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(44, 0.5, 22), [black, black, felt, black, s > 0 ? black : red, s > 0 ? red : black]);
      slab.position.set(0, -0.25, s * 11);
      g.add(slab);
      this.table.push({ g, s });
      sc.add(g);
    }

    // the wheel in quarters: base and bowl, the track and its deflectors, the number ring, the pocket floors, the cone,
    // the turret on quarter 0; the two cut faces of each quarter red, base to cone
    const section: [number, number][] = [
      [0, 0], [FOOT, 0], [FOOT, B], [WALL, B], [WALL, B + 0.62], [3.74, B + RIM], [3.45, B + RIM], [TRACK0, B + 0.62],
      [3.3, B + 0.58], [TRACK1, B + RING_Y], [RING0, B + RING_Y], [RING0, B + POCKET_Y], [POCKET0, B + POCKET_Y],
      [1.0, B + 0.5], [0.45, B + 0.78], [0, B + CONE],
    ];
    const faceGeo = new THREE.ShapeGeometry(new THREE.Shape(section.map(([x, y]) => new THREE.Vector2(x, y))));
    const diamond = new THREE.OctahedronGeometry(0.12).scale(1.4, 0.6, 0.8);
    for (let q = 0; q < 4; q++) {
      const g = new THREE.Group();
      g.add(
        lathe([[FOOT, 0], [FOOT, B], [WALL, B], [WALL, B + 0.62], [3.74, B + RIM], [3.45, B + RIM], [TRACK0, B + 0.62]], q, black),
        lathe([[TRACK0, B + 0.62], [3.3, B + 0.58], [TRACK1, B + RING_Y]], q, grey),
        flatRing(RING0, RING1, B + RING_Y, q, ring),
        lathe([[RING0, B + POCKET_Y], [RING0, B + RING_Y]], q, black),
        flatRing(POCKET0, RING0, B + POCKET_Y, q, pockets),
        lathe([[POCKET0, B + POCKET_Y], [1.0, B + 0.5], [0.45, B + 0.78], [0.3, B + 0.82], [0, B + CONE]], q, white),
      );
      for (const a of [(q * Math.PI) / 2, ((q + 1) * Math.PI) / 2]) {
        const f = new THREE.Mesh(faceGeo, red);
        f.rotation.y = -a;
        g.add(f);
      }
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        if (Math.floor(a / (Math.PI / 2)) !== q) continue;
        const d = new THREE.Mesh(diamond, chrome);
        d.position.set(Math.cos(a) * 3.0, trackY(3.0) + 0.05, Math.sin(a) * 3.0);
        d.rotation.y = -a;
        g.add(d);
      }
      if (q === 0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 16), chrome);
        post.position.y = B + 1.2;
        g.add(post);
        for (const a of [0, Math.PI / 2]) {
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 10), chrome);
          arm.rotation.set(0, a, Math.PI / 2);
          arm.position.y = B + 1.45;
          g.add(arm);
          for (const s of [-1, 1]) {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), chrome);
            ball.position.set(Math.cos(a) * 0.65 * s, B + 1.45, -Math.sin(a) * 0.65 * s);
            g.add(ball);
          }
        }
      }
      const mid = ((q + 0.5) * Math.PI) / 2;
      this.quarters.push({ g, sx: Math.sign(Math.cos(mid)), sz: Math.sign(Math.sin(mid)) });
      this.wheel.add(g);
    }
    sc.add(this.wheel);

    // the board panel: a thin slab, the 得 half of the board on its face (+z), hinged at its bottom edge
    this.panelH = PANEL.W * aspect;
    const face = new THREE.MeshBasicMaterial({ map: layout });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(PANEL.W, this.panelH, 0.08).translate(0, this.panelH / 2, 0.04), [black, black, black, black, face, black]);
    this.panel.add(slab);
    sc.add(this.panel);

    // the rigged 得 coin: thick, an ink edge
    const cf = new THREE.MeshBasicMaterial({ map: coinFace() });
    this.coin.add(new THREE.Mesh(new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_W, 48), [black, cf, cf]));
    sc.add(this.coin);

    // the coins of the cracks: one instanced chip, a 得 coin face on a crimson edge. Wave 0 starts along the first
    // crack (z = 0), wave 1 along the second (x = 0); each flies up and at the camera side (+x, +z) and lands flat
    const edge = new THREE.MeshBasicMaterial({ map: chipEdge() });
    this.coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 32), [edge, cf, cf], 2 * WAVE);
    this.coins.frustumCulled = false;
    sc.add(this.coins);
    const rr = rnd(90);
    for (let i = 0; i < 2 * WAVE; i++) {
      const along = (rr() - 0.5) * 7.4, y0 = B + 0.3 + 0.5 * rr();
      const o = i < WAVE ? new THREE.Vector3(along, y0, 0) : new THREE.Vector3(0, y0, along);
      const v = new THREE.Vector3(-1.2 + 5.4 * rr(), 2.8 + 4.2 * rr(), -1.4 + 5.0 * rr());
      const land = (v.y + Math.sqrt(v.y * v.y + 2 * G * (o.y - 0.04))) / G;
      this.throws.push({ o, v, spin: new THREE.Vector3(4 + 10 * rr(), 6 * rr(), 4 + 10 * rr()), land });
    }
  }

  /** Set every part for this frame. */
  place(o: WheelPose) {
    this.wheel.position.set(0, o.rise, 0);
    this.wheel.rotation.set(0, o.spin, 0);
    for (const q of this.quarters) {
      q.g.position.set(q.sx * o.quarter, o.lift, q.sz * o.half);
      q.g.rotation.set(q.sz * o.tilt, 0, -q.sx * o.tilt * 0.8);
    }
    for (const h of this.table) {
      h.g.position.set(0, -0.15 * o.tableTilt, h.s * o.table);
      h.g.rotation.set(h.s * o.tableTilt, 0, 0);
    }
    this.panel.position.set(0, 0.01, PANEL.Z);
    this.panel.rotation.set((-o.fold * Math.PI) / 2, 0, 0);
    this.panel.visible = true;
    // the coin rolls on its edge on the track (or the number ring), its face to the axis
    this.coin.visible = o.rim !== null;
    if (o.rim !== null) {
      const a = o.rim, cr = o.coinR ?? 2.95, s = o.coinS ?? 1;
      this.coin.position.set(Math.cos(a) * cr, o.rise + trackY(cr) + COIN_R * s, Math.sin(a) * cr);
      this.coin.scale.setScalar(s);
      this.coin.rotation.set(0, 0, 0);
      this.coin.rotateY(-a);
      this.coin.rotateZ(Math.PI / 2 + 0.12);
      this.coin.rotateY(o.roll);
    }
    // the coins: in flight, or flat where they landed; hidden before their crack
    this.throws.forEach((k, i) => {
      const age = o.waves[i < WAVE ? 0 : 1];
      if (age < 0) {
        this.m4.makeScale(0, 0, 0);
      } else {
        const fl = o.float === true && i >= WAVE, kv = fl ? 0.25 : 1, ks = fl ? 0.3 : 1;
        const u = fl ? age : Math.min(age, k.land), down = !fl && age >= k.land;
        this.p.set(k.o.x + k.v.x * kv * u, k.o.y + k.v.y * (fl ? 0.08 : 1) * u - 0.5 * G * u * u, k.o.z + k.v.z * kv * u);
        if (down) this.p.y = 0.04 + 0.08 * (i % 4);
        this.e.set(down ? 0 : k.spin.x * ks * u, k.spin.y * ks * u, down ? 0 : k.spin.z * ks * u);
        this.m4.compose(this.p, this.q.setFromEuler(this.e), this.s.set(1, 1, 1));
      }
      this.coins.setMatrixAt(i, this.m4);
    });
    this.coins.instanceMatrix.needsUpdate = true;
  }

  /** The world point of point (x, y, z) of the wheel at rest on quarter q (0: +x +z), as the last `place` set it. */
  onQuarter(q: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const g = this.quarters[q]!.g;
    g.updateWorldMatrix(true, false);
    return g.localToWorld(out.set(x, y, z));
  }
}
