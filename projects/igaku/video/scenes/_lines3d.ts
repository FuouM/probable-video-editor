// The 3D world of chorus 1 (`chorus.ts` with set 1): the hammer line, the stamp line, the mole line and the
// corridor of the chase. The scene owns one `Lines3D`. Each beat draws one line into `rt3d`, and the sheet prints it
// under its transparent parts.
import * as THREE from 'three';
import { canvasTexture, makeRT } from '@pve/engine/gl';
import { lerp, rnd, smooth } from '@pve/engine/util';
import { circle } from '@pve/engine/draw2d';
import { H, P, W, label, tone, type Pt } from './_print2d';
import { LOOKS, type Rig, type World } from './_rig3d';
import { COR, aimFlood, floodOut, floodSim, makeFloodMesh, placeFlood, type FloodSim } from './_flood3d';
import { backOut, ease, easeIn } from './_kit';
import { CAST } from './_cast';
import { BEAT } from './_time';

/** The mole line: the moles (one a hole, holes 0..6), the top of a mole that is out (m), how far a mole comes out. */
export const MOLE = { N: 7, TOP: 0.71, UP: 0.75 };
/**
 * The camera of 3D break 1, one place for each beat from 生き延びて on (beat 8 of the mole line): position, aim, roll
 * and lens. It swings to each place in 0.3 of the beat. It cuts to the place of beat 12 (んだ!!).
 */
const MOLE_CAMS: number[][] = [
  [6.6, 0.5, 3.6, 5.3, 0.45, 0, 0.04, 30],
  [-1.8, 0.95, 1.7, 3, 0.4, 0, -0.05, 30],
  [3, 2.3, 7.6, 3, 0.45, 0, 0, 28],
  [8.6, 1.5, 3.6, 6.3, 0.8, 0, 0.05, 28],
  [7.6, 0.25, 3.3, 6, 0.45, 0, -0.08, 32],
  [3, 0.3, 5.4, 3, 1.1, 0, 0.06, 36],
  [3, 0.45, 4.2, 3, 1.8, 0, 0.12, 36],
  [3, 0.77, 3.9, 3, 0.77, 0, 0, 30],
];
const MOLE_CUT = 4;
/** How big the moles are at beats 12, 13, 14, 15 and after. */
const MOLE_GROW = [1, 1.5, 2.3, 3.4, 3.7];

/** The skin of a 煩悩 mole, twice round its body: two eyes and its name. A mole that is out shows the top 60%. */
function moleTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 480, (c) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, 512, 480);
    c.fillStyle = P.ink;
    for (const ex of [186, 326]) { circle(c, ex, 62, 30); c.fill(); }
    c.fillStyle = P.paper;
    for (const ex of [176, 316]) { circle(c, ex, 52, 9); c.fill(); }
    label(c, '煩悩', 256, 246, { size: 142, font: 'gothic', weight: 900, align: 'center', color: P.red });
    c.fillStyle = P.ink; c.fillRect(0, 280, 512, 14);
  }, { anisotropy: 8, wrapS: THREE.RepeatWrapping, repeat: [2, 1], offset: [0.5, 0] });
}

/**
 * A flat twin drill of a mole (m, in the XY plane, its root at the origin, its tip down): the red coil of five rings
 * that get smaller, and the ink lines between the rings.
 */
function drillFlat(): { red: THREE.ShapeGeometry; ink: THREE.ShapeGeometry } {
  const n = 5, len = 0.5, hw = (i: number) => 0.17 * (1 - i / (n + 0.8)), y = (i: number) => (-i * len) / n;
  const side: [number, number][] = [];
  for (let i = 0; i < n; i++) side.push([hw(i), y(i)], [hw(i) * 0.9, y(i + 1)]);
  const red = new THREE.Shape();
  red.moveTo(-side[0]![0], side[0]![1]);
  for (const [x, yy] of side) red.lineTo(x, yy);
  red.lineTo(0, -len - 0.07);
  for (const [x, yy] of [...side].reverse()) red.lineTo(-x, yy);
  const lines: THREE.Shape[] = [];
  for (let i = 1; i < n; i++) {
    const w = hw(i - 1) * 0.9, s = new THREE.Shape();
    s.moveTo(-w, y(i) + 0.05); s.lineTo(w, y(i) + 0.012); s.lineTo(w, y(i) - 0.012); s.lineTo(-w, y(i) + 0.026);
    lines.push(s);
  }
  return { red: new THREE.ShapeGeometry(red), ink: new THREE.ShapeGeometry(lines) };
}

// Corridor & drill-flood constants live in `_flood3d.ts` (shared with `over_drills.ts`).

/** The hammer line (m): the gap of the nails, the handle from butt to head, the face under the handle, a new nail;
 *  YAW turns the handle off the line (about the face, rad): it lies across the track, toward the camera's right. */
const HAM = { S: 1, REACH: 2, FACE: 0.42, HIGH: 0.55, SWING: 0.8, YAW: -1.0 };
/** The stamp line: the gap of the deeds (m). */
const DEED_S = 1.7;
/** How far along its line the camera is at blow `hit`, `p` of the beat on (in gaps): it rests at each blow. */
const travel = (hit: number, p: number) => hit + p - Math.sin(2 * Math.PI * p) / (2 * Math.PI);

/** The convex hull of `pts` (monotone chain), in order round it. */
function hull(pts: Pt[]): Pt[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => {
    const h: Pt[] = [];
    for (const p of list) {
      while (h.length >= 2 && cross(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...half(s), ...half(s.reverse())];
}

/** The 権利書 (certificate of rights) as a picture, 660 x 670 sheet px at 1.5x. `stamped`: with the red 承認 mark. */
function deedTexture(stamped: boolean): THREE.CanvasTexture {
  return canvasTexture(990, 1005, (c) => drawDeed(c, stamped), { anisotropy: 8 });
}

/** The 権利書 drawn on its 990 x 1005 canvas (`deedTexture`). */
function drawDeed(c: CanvasRenderingContext2D, stamped: boolean) {
  c.scale(1.5, 1.5); c.translate(330, 340);
  c.fillStyle = P.paper; c.fillRect(-330, -340, 660, 670);
  // ornate double notary border + corner squares
  c.lineWidth = 7; c.strokeStyle = P.ink; c.strokeRect(-322, -332, 644, 654);
  c.lineWidth = 3; c.strokeRect(-306, -316, 612, 622);
  for (const [cx, cy] of [[-306, -316], [282, -316], [-306, 282], [282, 282]] as const) {
    c.fillStyle = P.ink; c.fillRect(cx, cy, 24, 24);
  }
  // halftone crest watermark behind title
  circle(c, 0, -145, 110); c.fillStyle = CAST.style.dots(c, 1); c.fill();
  // certificate serial & header
  label(c, 'NO. CLN-04-9802 // OFFICIAL DEED', 0, -272, { size: 20, font: 'mono', align: 'center', color: tone(0.4) });
  label(c, '権利書', 0, -124, { size: 132, font: 'mincho', weight: 900, align: 'center' });
  c.strokeStyle = P.ink; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-250, -90); c.lineTo(250, -90); c.stroke();
  // real Japanese legal text lines
  label(c, '第一条  本音声の権利は正規平均体に帰属する', -252, -32, { size: 22, font: 'mincho', weight: 700 });
  label(c, '第二条  異常波形・螺旋成分は複製品により置換', -252, 16, { size: 22, font: 'mincho', weight: 700 });
  label(c, '第三条  発行元：ドクター・キドリ臨床機構', -252, 64, { size: 22, font: 'mincho', weight: 700 });
  label(c, 'APPROVAL SCORE: 98.0%  [NORMAL]', -252, 118, { size: 22, font: 'mono', color: P.red });
  // crimson ribbon & notary rosette at bottom-left of deed
  c.fillStyle = P.red;
  c.beginPath();
  c.moveTo(-220, 210); c.lineTo(-244, 305); c.lineTo(-212, 286); c.lineTo(-188, 305); c.lineTo(-188, 210);
  c.closePath(); c.fill();
  circle(c, -204, 206, 44); c.fillStyle = P.red; c.fill();
  c.lineWidth = 4; c.strokeStyle = P.ink; c.stroke();
  label(c, '認', -204, 222, { size: 42, font: 'mincho', weight: 900, align: 'center', color: P.paper });
  // signature line
  c.strokeStyle = P.ink; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-120, 248); c.lineTo(130, 248); c.stroke();
  label(c, 'DR. KIDORI / 認証済', -115, 276, { size: 19, font: 'mono', color: tone(0.4) });
  // the red 承認 mark that the stamp leaves, at (170, 190) of the sheet
  if (stamped) {
    c.translate(170, 190); c.rotate(-0.2);
    circle(c, 0, 0, 96); c.lineWidth = 12; c.strokeStyle = P.red; c.stroke();
    circle(c, 0, 0, 82); c.lineWidth = 3; c.stroke();
    label(c, '承認', 0, 30, { size: 84, font: 'mincho', weight: 900, align: 'center', color: P.red });
  }
}

export class Lines3D {
  private r: Rig;
  /** The picture of the line of this frame. */
  readonly rt3d = makeRT(W, H);
  // The mole line (無くなってほしい煩悩が and 3D break 1, 生き延びてしまった): the cabinet, the 煩悩 moles and its pieces
  private gMole = new THREE.Group();
  private moles: THREE.Group[] = [];
  /** The two flat drills of each mole (right, left). */
  private moleDrills: THREE.Group[] = [];
  private debris: THREE.Mesh[] = [];
  // 3D break 2 (本心だと思った): the corridor of the chase. Its bays come round again as the camera runs; the panes of
  // the windows (they go black when they break), the pieces of glass, and the flood of drills (one instanced mesh)
  private gCor = new THREE.Group();
  /** The corridor itself (shell and bays). */
  private corShell = new THREE.Group();
  private corBays: THREE.Group[] = [];
  private corPanes: THREE.Mesh[] = [];
  private corShards: THREE.Mesh[] = [];
  /** The lamps of the bays: each swings about its foot on the ceiling. */
  private corLamps: THREE.Group[] = [];
  /** The black marks of the missiles on the floor. */
  private corMarks: THREE.Mesh[] = [];
  private flood!: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  /** The flood (`floodSim`, shared with `over_drills`: the same 3D drills fall across the cut). */
  private floodSim!: FloodSim;
  // The two tool lines of chorus 1 (カオが→鈍器, 偽が→権利): a world of their own on white. The camera travels along
  // the line: one nail or one deed a beat
  private wl!: World;
  private gHam = new THREE.Group();
  private hammer = new THREE.Group();
  private plank!: THREE.Mesh;
  private nails: THREE.Group[] = [];
  private sleepers: THREE.Mesh[] = [];
  private gStamp = new THREE.Group();
  private stamp = new THREE.Group();
  private belt = new THREE.Group();
  private ticks: THREE.Mesh[] = [];
  private deeds: THREE.Mesh[] = [];
  private deedMats: THREE.Material[][] = [];
  private v3 = new THREE.Vector3();
  /** The near end of the stamp line's belt in sheet px (after `stampLine`): the sheet cuts it out of its lyric bar. */
  belt2d: Pt[] = [];
  /** The outlines of the hammer or the stamp of this frame in sheet px, one hull for each of its solids (after the
   *  line is drawn): the sheet cuts them out of its counter, so the tool passes over it. */
  tool2d: Pt[][] = [];
  /** The outlines of the moles that stand out of their holes in sheet px (after `moleLine`): the sheet cuts them out
   *  over a blow, so the rings and lines of a blow pass behind them. */
  mole2d: Pt[][] = [];

  constructor(r: Rig, tA: number, tB: number, end: number) {
    this.r = r;
    this.buildLines(tA, tB, end);
    r.warm(this.wl);
  }

  /** The solids of the hammer line, the stamp line and the mole line. */
  private buildLines(tA: number, tB: number, end: number) {
    const m = this.r.mat, wl = (this.wl = this.r.world());
    wl.look = { ...LOOKS.theater, fog: null };
    wl.scene.add(this.gHam, this.gStamp, this.gMole, this.hammer, this.gCor);
    const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z = 0): T => { o.position.set(x, y, z); return o; };
    const lying = (o: THREE.Mesh) => { o.rotation.z = Math.PI / 2; return o; };

    // the plank (its top is y = 0), the nails (a shaft and a head: the top of the shaft is the origin) and the beams
    this.plank = at(new THREE.Mesh(new THREE.BoxGeometry(60, 0.5, 1.1), m.white), 0, -0.25);
    this.gHam.add(this.plank);
    const shaft = new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), cap = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16);
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      g.add(at(new THREE.Mesh(shaft, m.black), 0, -0.35), at(new THREE.Mesh(cap, m.black), 0, 0.02));
      this.nails.push(g);
      this.gHam.add(g);
    }
    const beam = new THREE.BoxGeometry(0.34, 0.3, 1.6);
    for (let i = 0; i < 8; i++) {
      const s = at(new THREE.Mesh(beam, m.black), 0, -0.65);
      this.sleepers.push(s);
      this.gHam.add(s);
    }
    // the hammer: the butt of its handle is the origin, the handle lies along -x, the face of the head looks down
    const { REACH, FACE } = HAM;
    this.hammer.add(
      lying(at(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, REACH + 0.3, 16), m.white), -REACH / 2 + 0.15, 0)),
      lying(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 16), m.black), -0.075, 0)),
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.75, 24), m.black), -REACH, 0.375 - FACE),
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.207, 0.207, 0.08, 24), m.red), -REACH, 0.16 - FACE),
    );

    // the belt (its top is y = 0) with two rails and red ticks, the deeds and the stamp (the pad's face is the origin)
    this.belt.add(
      at(new THREE.Mesh(new THREE.BoxGeometry(80, 0.3, 1.9), m.black), 0, -0.15),
      at(new THREE.Mesh(new THREE.BoxGeometry(80, 0.1, 0.1), m.white), 0, 0.02, 1),
      at(new THREE.Mesh(new THREE.BoxGeometry(80, 0.1, 0.1), m.white), 0, 0.02, -1),
    );
    this.gStamp.add(this.belt, this.stamp);
    const tick = new THREE.BoxGeometry(0.12, 0.12, 0.14);
    for (let i = 0; i < 10; i++) {
      const k = at(new THREE.Mesh(tick, m.red), 0, 0.06, 1);
      this.ticks.push(k);
      this.gStamp.add(k);
    }
    for (const stamped of [false, true]) {
      const top = new THREE.MeshBasicMaterial({ map: deedTexture(stamped) });
      this.deedMats.push([m.white, m.white, top, m.white, m.white, m.white]);
    }
    const sheet = new THREE.BoxGeometry(1.32, 0.016, 1.34);
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(sheet, this.deedMats[0]);
      this.deeds.push(d);
      this.gStamp.add(d);
    }
    this.stamp.add(
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 32), m.red), 0, 0.03),
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.16, 32), m.black), 0, 0.14),
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.34, 16), m.white), 0, 0.39),
      at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), m.black), 0, 0.66),
    );

    // the mole cabinet (its top is y = 0) with a red band, the holes, the moles (the foot of the dome is the origin:
    // an open tube with the skin, a red dome) and the pieces that fly when the cabinet breaks
    this.gMole.add(
      at(new THREE.Mesh(new THREE.BoxGeometry(60, 0.8, 1.3), m.white), 3.5, -0.4),
      at(new THREE.Mesh(new THREE.BoxGeometry(60, 0.14, 0.04), m.red), 3.5, -0.22, 0.66),
    );
    const hole = new THREE.CylinderGeometry(0.32, 0.32, 0.01, 32);
    for (let k = -4; k <= 13; k++) this.gMole.add(at(new THREE.Mesh(hole, m.black), k * HAM.S, 0.006));
    const skin = new THREE.MeshBasicMaterial({ map: moleTexture() });
    const body = new THREE.CylinderGeometry(0.26, 0.26, 0.75, 32, 1, true);
    const dome = new THREE.SphereGeometry(0.26, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const drill = drillFlat();
    for (let i = 0; i < MOLE.N; i++) {
      const g = new THREE.Group();
      g.add(at(new THREE.Mesh(body, skin), 0, -0.375), new THREE.Mesh(dome, m.red));
      for (const sx of [1, -1]) {
        const d = at(new THREE.Group(), sx * 0.27, 0.15, -0.02);
        d.add(new THREE.Mesh(drill.red, m.red), at(new THREE.Mesh(drill.ink, m.black), 0, 0, 0.004));
        this.moleDrills.push(d);
        g.add(d);
      }
      this.moles.push(g);
      this.gMole.add(g);
    }
    const piece = new THREE.BoxGeometry(0.5, 0.34, 0.12);
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(piece, i % 3 === 0 ? m.red : i % 3 === 1 ? m.white : m.black);
      this.debris.push(d);
      this.gMole.add(d);
    }

    // the corridor of the chase: the camera is at the origin and looks down -z. Floor, ceiling, walls and the end;
    // 16 bays, each with two pillars, two window panes in black frames, the red bands, a beam, a seam in the floor and
    // a lamp that swings; 48 pieces of glass
    const { WX, FY, CY, D } = COR, tall = CY - FY, mid = (CY + FY) / 2;
    this.gCor.add(this.corShell);
    this.corShell.add(
      at(new THREE.Mesh(new THREE.BoxGeometry(2 * WX, 0.1, 100), m.white), 0, FY - 0.05, -50),
      at(new THREE.Mesh(new THREE.BoxGeometry(2 * WX, 0.1, 100), m.white), 0, CY + 0.05, -50),
      at(new THREE.Mesh(new THREE.BoxGeometry(0.1, tall, 100), m.white), -WX - 0.05, mid, -50),
      at(new THREE.Mesh(new THREE.BoxGeometry(0.1, tall, 100), m.white), WX + 0.05, mid, -50),
      at(new THREE.Mesh(new THREE.BoxGeometry(2 * WX, tall, 0.1), m.black), 0, mid, -62),
    );
    const pillar = new THREE.BoxGeometry(0.3, tall, 0.35), pane = new THREE.BoxGeometry(0.06, 1.15, 2.4), band = new THREE.BoxGeometry(0.04, 0.16, D);
    const cross = new THREE.BoxGeometry(2 * WX, 0.2, 0.3), shade = new THREE.CylinderGeometry(0.12, 0.42, 0.32, 16), rod = new THREE.BoxGeometry(0.08, 0.28, 0.08);
    const sill = new THREE.BoxGeometry(0.1, 0.1, 2.6), jamb = new THREE.BoxGeometry(0.1, 1.35, 0.1), mullion = new THREE.BoxGeometry(0.1, 1.15, 0.06);
    const seam = new THREE.BoxGeometry(2 * WX, 0.02, 0.08);
    for (let i = 0; i < 16; i++) {
      const b = new THREE.Group();
      for (const s of [-1, 1]) {
        const p = at(new THREE.Mesh(pane, m.tileDark), s * (WX - 0.03), 0.62, -2.1);
        this.corPanes.push(p);
        b.add(at(new THREE.Mesh(pillar, m.white), s * (WX - 0.15), mid, -0.175), p, at(new THREE.Mesh(band, m.red), s * (WX - 0.02), -0.38, -D / 2));
        const fx = s * (WX - 0.07);
        b.add(
          at(new THREE.Mesh(sill, m.black), fx, 0.62 + 0.625, -2.1), at(new THREE.Mesh(sill, m.black), fx, 0.62 - 0.625, -2.1),
          at(new THREE.Mesh(jamb, m.black), fx, 0.62, -2.1 - 1.25), at(new THREE.Mesh(jamb, m.black), fx, 0.62, -2.1 + 1.25),
          at(new THREE.Mesh(mullion, m.black), fx, 0.62, -2.1),
        );
      }
      const lamp = at(new THREE.Group(), 0, CY, -2);
      lamp.add(at(new THREE.Mesh(rod, m.black), 0, -0.14), at(new THREE.Mesh(shade, m.black), 0, -0.44));
      this.corLamps.push(lamp);
      b.add(at(new THREE.Mesh(cross, m.black), 0, CY - 0.1, -0.15), at(new THREE.Mesh(seam, m.black), 0, FY + 0.01, -0.175), lamp);
      this.corBays.push(b);
      this.corShell.add(b);
    }
    // the glass of the panes: flat pieces, white and dark
    const glass = new THREE.TetrahedronGeometry(0.3, 0).scale(1, 1, 0.18);
    for (let i = 0; i < 48; i++) {
      const g = new THREE.Mesh(glass, i % 3 ? m.white : m.tileDark);
      this.corShards.push(g);
      this.gCor.add(g);
    }
    // the black marks of the 嘘 missiles on the floor (`corridor3d` places them): in 3D, so the drills cover them
    const scorch = new THREE.CircleGeometry(COR.MARK, 24).rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(scorch, m.black);
      s.visible = false;
      this.corMarks.push(s);
      this.gCor.add(s);
    }
    // The 3D spiral-striped drill flood (`_flood3d.ts`), the same mesh and simulation as `over_drills.ts`: the 560
    // drills go on across the cut into Interlude without a jump
    this.flood = makeFloodMesh();
    this.gCor.add(this.flood);
    this.floodSim = floodSim(tB - tA, end - tB);
  }

  /** Put the hammer with the centre of its face over (x, y, z) m, its handle turned by `HAM.YAW` off the line and
   *  swung up by `raise` about the butt. */
  private placeHammer(x: number, y: number, z: number, raise: number) {
    const { REACH, FACE, YAW } = HAM;
    this.hammer.position.set(x + REACH * Math.cos(YAW), y + 0.04 + FACE, z - REACH * Math.sin(YAW));
    this.hammer.rotation.set(0, YAW, -raise);
  }

  /** A point of the line world in sheet px (after the world is drawn). */
  linePx(x: number, y: number, z: number): Pt {
    const v = this.v3.set(x, y, z).project(this.wl.cam);
    return [(0.5 + v.x * 0.5) * W, (0.5 - v.y * 0.5) * H];
  }

  /** The outline of each solid of `o` in sheet px: the hull of its vertices, as placed now (each solid of the tools
   *  is convex). With `floor` (world y), the vertices under it come up onto it: the part of a solid under the cabinet
   *  top does not show, so it does not cut the sheet. */
  private outlines(o: THREE.Object3D, floor = -Infinity): Pt[][] {
    const out: Pt[][] = [];
    if (!o.visible) return out;
    o.updateMatrixWorld(true);
    o.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const pos = (m.geometry as THREE.BufferGeometry).getAttribute('position'), pts: Pt[] = [];
      for (let i = 0; i < pos.count; i++) {
        const v = this.v3.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        v.y = Math.max(v.y, floor);
        v.project(this.wl.cam);
        pts.push([(0.5 + v.x * 0.5) * W, (0.5 - v.y * 0.5) * H]);
      }
      out.push(hull(pts));
    });
    return out;
  }

  /**
   * The hammer line at blow `hit`, `p` of the beat on, drawn into `rt3d`: nail `hit` goes in at p = 0, then the hammer
   * lifts and the camera travels to the next nail. Returns the head of the nail of this blow in sheet px.
   */
  hammerLine(t: number, hit: number, p: number): Pt {
    const { S, HIGH, SWING } = HAM, wl = this.wl;
    const xs = travel(hit, p) * S, age = hit >= 0 ? p * BEAT : 9;
    const now = hit >= 0 ? lerp(HIGH, 0.02, ease(p / 0.07)) : HIGH;
    this.nails.forEach((n, i) => {
      const k = hit - 5 + i;
      n.position.set(k * S, k < hit ? 0.02 : k === hit ? now : HIGH, 0);
    });
    this.sleepers.forEach((s, i) => { s.position.x = ((Math.floor(hit / 2) - 3 + i) * 2 + 0.5) * S; });
    this.plank.position.x = xs;
    // the plate steps at 24 fps and a beat is 8.5 steps: the face rests on the nail for 0.13 of the beat, so each
    // blow shows on one frame at least
    const raise = hit < 0 || p >= 0.6 ? SWING * (1 - easeIn((p - 0.6) / 0.4)) : SWING * ease((p - 0.13) / 0.47);
    this.placeHammer(xs, lerp(now, HIGH, smooth((p - 0.13) / 0.47)), 0, raise);
    const shake = age < 0.24 ? Math.sin(age * 80) * 0.045 * (1 - age / 0.24) : 0;
    wl.cam.fov = 24;
    wl.aim({ x: xs - 4.6, y: 2.6 + shake, z: 6.4 }, { x: xs - 1.2, y: 0.55 + shake, z: 0 }, -0.06);
    this.gHam.visible = this.hammer.visible = true;
    this.gStamp.visible = this.gMole.visible = this.gCor.visible = false;
    this.r.draw(wl, this.rt3d, { t });
    this.tool2d = this.outlines(this.hammer);
    return this.linePx(hit * S, now + 0.04, 0);
  }

  /** The stamp line at blow `hit`, `p` of the beat on, drawn into `rt3d`: deed `hit` gets its mark at p = 0. Returns
   *  the mark of this blow in sheet px. */
  stampLine(t: number, hit: number, p: number): Pt {
    const S = DEED_S, wl = this.wl;
    const xs = travel(hit, p) * S, age = hit >= 0 ? p * BEAT : 9;
    // each deed lies a little askew. The mark is at (0.34, 0.38) m of the sheet
    const yaw = (k: number) => ((((k * 7) % 11) + 11) % 11 / 10 - 0.5) * 0.2;
    const mark = (k: number): Pt => { const co = Math.cos(yaw(k)), si = Math.sin(yaw(k)); return [0.34 * co + 0.38 * si, -0.34 * si + 0.38 * co]; };
    this.deeds.forEach((d, i) => {
      const k = hit - 4 + i;
      d.position.set(k * S, 0.008, 0);
      d.rotation.y = yaw(k);
      d.material = this.deedMats[k <= hit ? 1 : 0]!;
    });
    this.ticks.forEach((k, i) => { k.position.x = (hit - 4 + i + 0.5) * S; });
    this.belt.position.x = xs;
    // the stamp rests on the deed for 0.13 of the beat (one 24 fps step at least), lifts, and comes down on the next
    const m0 = mark(hit), m1 = mark(hit + 1), go = smooth((p - 0.13) / 0.47);
    const lift = hit < 0 || p >= 0.66 ? 1 - easeIn((p - 0.66) / 0.34) : ease((p - 0.13) / 0.3);
    this.stamp.position.set(xs + lerp(m0[0], m1[0], go), 0.016 + lift * 1.1, lerp(m0[1], m1[1], go));
    this.stamp.rotation.z = 0.12 * lift;
    // on the blow frame it squashes flat and spreads
    const sq = age < 0.045;
    this.stamp.scale.set(sq ? 1.38 : 1.25, sq ? 0.92 : 1.25, sq ? 1.38 : 1.25);
    const jolt = age < 0.2 ? Math.sin(age * 90) * 0.035 * (1 - age / 0.2) : 0;
    // the camera looks back down the line from its near end: the deeds come in at the bottom right and go away to the
    // top left, and the belt runs out of the picture over the lyric bar. The view stands 1.2 m to the left of the line,
    // so the line runs right of the middle
    wl.cam.fov = 24;
    wl.aim({ x: xs + 3.4, y: 4.4 + jolt, z: 4.8 }, { x: xs - 1.4, y: jolt, z: 1.0 }, 0.04);
    this.gHam.visible = this.gMole.visible = this.hammer.visible = this.gCor.visible = false;
    this.gStamp.visible = true;
    this.r.draw(wl, this.rt3d, { t });
    // the outline of the near part of the belt (its box with the rails) on the picture: the hull of its corners
    const pts: Pt[] = [];
    for (const x of [xs - 3, xs + 3.3]) for (const y of [-0.3, 0.07]) for (const z of [-1.06, 1.06]) pts.push(this.linePx(x, y, z));
    this.belt2d = hull(pts);
    this.tool2d = this.outlines(this.stamp);
    return this.linePx(hit * S + m0[0], 0.02, m0[1]);
  }

  /**
   * The mole line at beat `hit`, `p` of the beat on, drawn into `rt3d`. Beats 0..6: the hammer hits mole `hit` and the
   * camera travels. Beat 7: the hole is empty, the hammer rests, mole 6 looks out. Beats 8..: the moles come back and
   * the camera goes to a new place on each beat; mole k comes back at beat `backs[N - 1 - k]` (the last ones first;
   * a set spread over beats 8..10 when not given). Beat 12: the hammer bounces off mole 6; the moles grow. Beat 14: the
   * cabinet breaks. Returns the place of the blow of this beat in sheet px (or null), how many moles are out and the
   * middle of each hole (mole k) in sheet px.
   */
  moleLine(t: number, hit: number, p: number, backs: readonly number[] = []): { star: Pt | null; out: number; holes: Pt[] } {
    const { N, TOP, UP } = MOLE, { S, REACH, SWING } = HAM, wl = this.wl;
    const g = hit + p, xs = Math.min(N, travel(hit, p)) * S;
    let cam = [xs - 4.6, 2.6, 6.4, xs - 1.2, 0.55, 0, -0.06, 24];
    if (hit >= 8) {
      const i = Math.min(MOLE_CAMS.length - 1, hit - 8), to = MOLE_CAMS[i]!, from = i ? MOLE_CAMS[i - 1]! : cam;
      const e = i === MOLE_CUT ? 1 : ease(p / 0.3);
      cam = to.map((v, n) => lerp(from[n]!, v, e));
    }
    // the camera goes down after her at the end (beat 15.45 on): the moles leave at the top, the void under the
    // cabinet is white, and the second half comes up from below
    const sink = 16 * easeIn((g - 15.45) / 0.55);
    cam[1]! -= sink; cam[4]! -= sink;

    // the moles: out before their beat, down at the blow, back from beat 8 on (the last ones first), bigger from 12 on
    const gi = Math.max(0, Math.min(3, hit - 12));
    const grow = hit < 12 ? 1 : lerp(MOLE_GROW[gi]!, MOLE_GROW[gi + 1]!, hit > 15 ? 1 : ease(p / 0.25));
    let out = 0;
    const standing: THREE.Group[] = [];
    this.moles.forEach((m, k) => {
      const back = backs[N - 1 - k] ?? (k >= 5 ? 8 + (6 - k) * 0.12 : k >= 2 ? 9 + (4 - k) * 0.1 : 10 + (1 - k) * 0.1);
      const peek = k === N - 1 ? 0.3 * smooth((g - 7.2) / 0.3) : 0;
      let up: number;
      if (g < k) up = backOut((g - k + 1.5) / 0.3);
      else if (g < back) up = Math.max(peek, 1 - ease((g - k) / 0.07));
      else up = peek + (1 - peek) * backOut((g - back) / 0.25) + (g >= back + 0.25 ? 0.1 * Math.exp(-5 * p) : 0);
      if (up > 0.5) out++;
      if (up > 0.2) standing.push(m);
      m.position.set(k * S, (up * UP - 0.3) * grow, 0);
      m.scale.setScalar(grow);
      m.rotation.y = Math.atan2(cam[0]! - k * S, cam[2]!);
      // its drills stand out to the sides and swing with the beat
      const swing = 0.75 + 0.3 * Math.sin((g + k * 0.37) * Math.PI * 2);
      this.moleDrills[2 * k]!.rotation.z = swing;
      this.moleDrills[2 * k + 1]!.rotation.z = -swing;
    });

    // the hammer: a blow a beat (0..6), a rest on the empty hole (7), a wait, a last blow on mole 6 (12), a flight
    let hx = xs + REACH, hy: number, hz = 0, raise: number, star: [number, number] | null = null;
    if (hit < 7) {
      const now = hit >= 0 ? lerp(TOP, 0.06, ease(p / 0.07)) : TOP;
      raise = hit < 0 || p >= 0.6 ? SWING * (1 - easeIn((p - 0.6) / 0.4)) : SWING * ease((p - 0.13) / 0.47);
      hy = lerp(now, TOP, smooth((p - 0.13) / 0.47));
      if (hit >= 0) star = [hit * S, now];
    } else if (hit < 11) {
      hy = lerp(TOP, 0.03, ease((g - 7) / 0.07));
      raise = 0.3 * smooth((g - 7.5) / 0.5);
      if (hit === 7) star = [7 * S, hy];
    } else if (hit === 11) {
      hx = (lerp(7, 6, smooth(p / 0.5))) * S + REACH;
      hy = lerp(0.03, TOP, smooth(p / 0.5));
      raise = p >= 0.6 ? SWING * (1 - easeIn((p - 0.6) / 0.4)) : lerp(0.3, SWING, ease(p / 0.6));
    } else {
      // the mole grows under the face and throws the hammer off: it turns over after the frame of the blow
      const u = g - 12, v = Math.max(0, u - 0.13);
      hx = 6 * S + REACH + 1.2 * v;
      hy = TOP + 0.9 * ease(u / 0.25) + 2.6 * v - 1.2 * v * v;
      hz = -1.2 * v;
      raise = 0.5 * ease(v / 0.2) + 5 * v * v;
      if (hit === 12) star = [6 * S, TOP];
    }
    this.placeHammer(hx - REACH, hy, hz, raise);
    this.hammer.visible = g < 14.5;

    // the pieces of the cabinet (beat 14)
    this.debris.forEach((d, i) => {
      const r = rnd(i * 13 + 7), u = g - 14, bx = -0.5 + r() * 7, ang = r() * Math.PI, far = 1.5 + r() * 3, lift = 3 + r() * 2.5;
      d.position.set(bx + Math.cos(ang) * far * u, 0.2 + lift * u - 2.5 * u * u, 0.7 + Math.sin(ang) * far * u);
      d.rotation.set(u * (3 + r() * 5), u * (2 + r() * 4), i);
      d.visible = u > 0;
    });

    const age = hit >= 0 ? p * BEAT : 9, shake = age < 0.24 ? Math.sin(age * 80) * 0.045 * (1 - age / 0.24) : 0;
    wl.cam.fov = cam[7]!;
    wl.aim({ x: cam[0]!, y: cam[1]! + shake, z: cam[2]! }, { x: cam[3]!, y: cam[4]! + shake, z: cam[5]! }, cam[6]!);
    this.gHam.visible = this.gStamp.visible = this.gCor.visible = false;
    this.gMole.visible = true;
    this.r.draw(wl, this.rt3d, { t });
    this.tool2d = this.outlines(this.hammer);
    this.mole2d = standing.flatMap((m) => this.outlines(m, 0));
    const holes = this.moles.map((_, k) => this.linePx(k * S, 0.04, 0));
    return { star: star ? this.linePx(star[0], star[1] + 0.04, 0) : null, out, holes };
  }

  /** How many drills of the flood are out at beat `h` of the break (0 at ドウヤラ). */
  drillsOut(h: number): number {
    return floodOut(this.floodSim, h * BEAT);
  }

  /**
   * The corridor in 3D, drawn into `rt3d`: the camera has run `gone` metres, `h` is the beat of the break (0 at
   * ドウヤラ, negative before). At beat 0.1 the windows break: the panes flash red and go black, the glass flies in
   * and falls to the floor, and her drills pour out of the windows (`floodSim`). The lamps swing on each beat, more
   * from the break on. `marks`: the black marks of the missiles on the floor ([x, z away from the camera] in m, 4 at
   * most). The camera is the flood's (`aimFlood`), shaken on the beats of the break.
   */
  corridor3d(t: number, gone: number, h: number, marks: readonly (readonly [number, number])[] = []) {
    this.corMarks.forEach((s, i) => {
      const k = marks[i];
      s.visible = !!k;
      if (k) s.position.set(k[0], COR.FY + 0.02, -k[1]);
    });
    const { WX, FY, D, SPEED } = COR, wl = this.wl, off = gone % D, mat = this.r.mat;
    this.corBays.forEach((b, n) => { b.position.z = -((n - 1) * D + off); });
    for (const p of this.corPanes) p.material = h < 0.1 ? mat.tileDark : h < 0.25 ? mat.red : mat.black;
    const ph = h - Math.floor(h), swing = (h >= 0 ? 0.32 : 0.1) * Math.sin(ph * 2 * Math.PI * 1.2) * Math.exp(-2 * ph);
    this.corLamps.forEach((l, n) => { l.rotation.set(0.5 * swing, 0, (n % 2 ? 1 : -1) * swing); });
    // the glass flies in from the panes of the first three bays as they were at the break, and lands on the floor
    const s = (h - 0.1) * BEAT, offB = (((gone - SPEED * s) % D) + D) % D;
    this.corShards.forEach((g, i) => {
      const r = rnd(i * 7 + 3), side = i % 2 ? 1 : -1, z0 = offB + 2.1 + Math.floor(r() * 3) * D + (r() - 0.5) * 2.2;
      const y0 = 0.1 + r() * 1.1, vx = 2 + r() * 4, vy = 0.5 + r() * 2, spin = 6 + r() * 12;
      const land = (vy + Math.sqrt(vy * vy + 19.6 * (y0 - FY - 0.06))) / 9.8, sf = Math.min(s, land), down = s >= land;
      g.position.set(side * (WX - 0.1 - vx * sf), y0 + vy * sf - 4.9 * sf * sf, -(z0 + SPEED * s));
      g.rotation.set(down ? 1.57 : s * spin, down ? i : s * (spin - 3), i);
      g.visible = s >= 0 && s < 0.9;
    });
    placeFlood(this.flood, this.floodSim, this.dummy, h * BEAT);
    aimFlood(wl, h >= 0 ? 0.03 * Math.sin(h * 40) * Math.exp(-3 * (h % 1)) : 0);
    this.gHam.visible = this.gStamp.visible = this.gMole.visible = this.hammer.visible = false;
    this.gCor.visible = true;
    this.r.draw(wl, this.rt3d, { t });
  }
}
