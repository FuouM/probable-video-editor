// Board C-D "Courtroom in 3D": three key frames of chorus 2, first half (93.52 .. 105.0, bars 67 .. 74), as one
// court of Dr. Kidori in real 3D (`_rig3d.ts`) under the print sheet (`_print2d.ts`).
// `pve board video/scenes/board-court.ts -p igaku --at 0.1,0.45,0.8 --sheet .scratch/v2/board-court.png --cols 3`.
// Board time 0 .. 1/3 shows key frame 1, 1/3 .. 2/3 key frame 2, 2/3 .. 1 key frame 3:
//   1  鈍器        bar 68.4 (96.0): the gavel is her head, her hammer drills are its faces; it strikes the block.
//                 Low and close, the court goes crimson on the hit
//   2  権利        bar 70.1 (97.8, 取): the copy stands in the dock; the 権利 verdict sheet comes down over it. The
//                 original stands behind bars as the accused. Wide and deep, the Black Box at the end of the aisle
//   3  んだ!!      bar 74 (んだ!!): the verdict flips to 無罪 / 生存; the 108 煩悩 of the jury box flood the floor and she
//                 rides the wave
// Dr. Kidori is the judge and never shows: the bench is the Black Box, a monolith with a screen of deadpan LLM text.
import * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { canvasTexture, makeRT } from '@pve/engine/gl';
import { glyphStart } from '@pve/engine/lyrics';
import { lerp, rnd } from '@pve/engine/util';
import { burst, circle, crack } from '@pve/engine/draw2d';
import { H, P, Plate, W, label, tone, type Pt } from './_print2d';
import { C, LOOKS, rig, type Look, type Rig, type World } from './_rig3d';
import { bonnou, teto } from './_kit';
import { bubble, kanji, strip } from './_type2d';
import { WILD, express, variantAt } from './_cast';
import { barBeat } from './_time';

/** The 煩悩 of the jury: four tiers of 27 (m: the x of a tier, the height of its top, the first z, the gap in z). */
const JURY = { TIERS: 4, ROW: 27, X: -8.6, DX: -0.8, Y: 0.5, DY: 0.55, Z: -3, DZ: -0.52 };
/** The Black Box (m): its middle in x and z, its width, height and depth, on a dais `DAIS` high. */
const BOX = { Z: -27, W: 10, H: 8, D: 3, DAIS: 1.4 };
/** The block that the gavel strikes (m): its place, the top of its pedestal, its radius and height. */
const BLOCK = { X: 0, Z: -5, PED: 0.9, R: 1.1, H: 0.55 };
/** The docks (m): the copy's near the camera at the left, the accused original's far at the right (x, z); the top of
 *  the plinth and the height of the front. */
const DOCK = { CX: -1.9, CZ: 3.4, OX: 3.0, OZ: 0.4, PL: 0.4, FRONT: 0.8 };

/** The 煩悩 skin, twice round its body: two eyes and its name (as the moles of chorus 1). */
function bonnouSkin(): THREE.CanvasTexture {
  return canvasTexture(512, 480, (c) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, 512, 480);
    c.fillStyle = P.ink;
    for (const ex of [186, 326]) { circle(c, ex, 70, 34); c.fill(); }
    c.fillStyle = P.paper;
    for (const ex of [176, 316]) { circle(c, ex, 58, 10); c.fill(); }
    label(c, '煩悩', 256, 262, { size: 142, font: 'gothic', weight: 900, align: 'center', color: P.red });
    c.fillStyle = P.ink; c.fillRect(0, 300, 512, 14);
  }, { anisotropy: 8, wrapS: THREE.RepeatWrapping, repeat: [2, 1], offset: [0.5, 0] });
}

/** The face of the Black Box for key frame k: black glass with the judge's deadpan text in paper and red. */
function screenTexture(k: number): THREE.CanvasTexture {
  return canvasTexture(1152, 920, (c) => {
    c.fillStyle = P.ink; c.fillRect(0, 0, 1152, 920);
    c.fillStyle = P.red; c.fillRect(0, 0, 1152, 70);
    label(c, 'Dr.キドリ  //  判決生成エンジン  v8.0', 36, 50, { size: 34, font: 'mono', color: P.paper });
    label(c, k === 2 ? 'ERROR' : 'DONE', 1116, 50, { size: 34, font: 'mono', align: 'right', color: P.paper });
    const p = (s: string, y: number, size: number, color: string = P.paper, font: 'gothic' | 'mincho' | 'mono' = 'gothic') =>
      label(c, s, 60, y, { size, font, weight: 900, color });
    if (k === 0) {
      p('判決', 250, 170, P.paper, 'mincho');
      p('被告の顔面を', 400, 92);
      p('鈍器と認定します。', 510, 92);
      p('確信度  99.2%', 640, 70, P.red, 'mono');
      p('▌異議は受け付けていません', 760, 46, tone(0.6));
    } else if (k === 1) {
      p('判決', 250, 170, P.paper, 'mincho');
      p('権利: 偽 に付与', 400, 92);
      p('原本: 被告人', 510, 92, P.red);
      p('平均との一致率  100.0%', 640, 62, P.paper, 'mono');
      p('▌As an AI judge, I am fair.', 760, 46, tone(0.6), 'mono');
    } else {
      p('判決: 削除', 190, 100, tone(0.45), 'mincho');
      c.fillStyle = P.red; c.fillRect(50, 140, 560, 18);
      label(c, '無罪', 330, 520, { size: 330, font: 'mincho', weight: 900, align: 'center', color: P.red });
      label(c, '生存', 860, 520, { size: 330, font: 'mincho', weight: 900, align: 'center', color: P.paper });
      p('煩悩  108 / 108  削除不可', 690, 64, P.paper, 'mono');
      p('▌申し訳ありません。判決を再生成しています…', 800, 40, tone(0.6));
    }
    c.fillStyle = tone(0.3); c.fillRect(0, 860, 1152, 60);
    label(c, '裁判長  Dr.キドリ (AI)  //  THE BLACK BOX', 576, 902, { size: 32, font: 'mono', align: 'center', color: P.paper });
  }, { anisotropy: 8 });
}

/** The verdict sheet that comes down on the copy: 判決 / 権利 / を偽に付与する, the legal lines and the red seal. */
function verdictTexture(): THREE.CanvasTexture {
  return canvasTexture(1000, 1300, (c) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, 1000, 1300);
    c.strokeStyle = P.ink; c.lineWidth = 14; c.strokeRect(22, 22, 956, 1256);
    c.lineWidth = 5; c.strokeRect(48, 48, 904, 1204);
    for (const [x, y] of [[48, 48], [916, 48], [48, 1216], [916, 1216]] as const) { c.fillStyle = P.ink; c.fillRect(x, y, 36, 36); }
    label(c, 'CASE 0108 // 重音テト事件 // GENERATED IN 0.8 s', 500, 112, { size: 26, font: 'mono', align: 'center', color: tone(0.4) });
    label(c, '判 決', 500, 250, { size: 120, font: 'mincho', weight: 900, align: 'center' });
    c.fillStyle = P.ink; c.fillRect(120, 290, 760, 8);
    label(c, '権利', 500, 640, { size: 360, font: 'mincho', weight: 900, align: 'center' });
    label(c, 'を 偽 に 付与する', 500, 780, { size: 76, font: 'gothic', weight: 900, align: 'center' });
    ['第一条  原本の権利は複製品に移転する', '第二条  原本は平均との差を理由に被告とする', '第三条  本判決は Dr.キドリ (AI) が生成した'].forEach((s, i) =>
      label(c, s, 110, 880 + 52 * i, { size: 34, font: 'mincho', weight: 700 }));
    c.save();
    c.translate(730, 1110); c.rotate(-0.18);
    circle(c, 0, 0, 150); c.lineWidth = 18; c.strokeStyle = P.red; c.stroke();
    circle(c, 0, 0, 126); c.lineWidth = 5; c.stroke();
    label(c, '承認', 0, 44, { size: 130, font: 'mincho', weight: 900, align: 'center', color: P.red });
    c.restore();
  }, { anisotropy: 8 });
}

/** The looks of the three key frames: the crimson hit, the ink hall, the darkest flood. */
const LOOK: Look[] = [
  { ...LOOKS.theater, bg: C.red, fog: [C.red, 8, 34], hemi: 0.7, keyI: 2.6 },
  { ...LOOKS.theater, bg: C.void, fog: [C.void, 14, 42], hemi: 0.4, ground: [0, 0, 0], keyI: 1.8, env: 0.3 },
  { ...LOOKS.theater, bg: C.void, fog: [C.void, 6, 26], hemi: 0.12, ground: [0, 0, 0], keyI: 0.8, env: 0.1 },
];

export default class BoardCourt extends Plate {
  private r!: Rig;
  private w!: World;
  private rt = this.own(makeRT(W, H));
  private v = new THREE.Vector3();
  private dummy = new THREE.Object3D();
  private screen!: THREE.Mesh;
  private screens: THREE.Material[] = [];
  private block = new THREE.Group();
  private sheet = new THREE.Group();
  /** The two docks (key frame 2 only). */
  private docks = new THREE.Group();
  private bodies!: THREE.InstancedMesh;
  private domes!: THREE.InstancedMesh;

  protected override async setup() {
    const r = (this.r = await rig(this.ctx));
    const w = (this.w = r.world()), m = r.mat;
    const add = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = w.scene) => {
      const o = new THREE.Mesh(g, mat);
      o.position.set(x, y, z);
      to.add(o);
      return o;
    };
    const B = (sx: number, sy: number, sz: number) => new THREE.BoxGeometry(sx, sy, sz);

    // the hall: floor, the red aisle, the walls, two rows of columns
    add(B(46, 0.2, 90), m.tile, 0, -0.1, -25);
    add(B(2.6, 0.02, 40), m.red, 0, 0.01, -2);
    add(B(46, 32, 0.4), m.tileDark, 0, 16, -38);
    for (const s of [-1, 1]) add(B(0.4, 32, 90), m.tileDark, s * 17, 16, -25);
    const shaft = new THREE.CylinderGeometry(0.75, 0.85, 18, 32), foot = B(2.2, 1.2, 2.2), cap = B(2.4, 0.9, 2.4);
    for (const s of [-1, 1]) for (let z = 10; z >= -34; z -= 6) {
      add(shaft, m.white, s * 12.5, 9, z);
      add(foot, m.black, s * 12.5, 0.6, z);
      add(cap, m.black, s * 12.5, 17.6, z);
    }
    // the bench: the dais, the steps and the Black Box with its screen and a red slit
    add(B(20, BOX.DAIS, 9), m.tile, 0, BOX.DAIS / 2, BOX.Z);
    for (let i = 0; i < 3; i++) add(B(8, 0.35 * (i + 1), 0.8), m.white, 0, 0.175 * (i + 1), BOX.Z + 4.5 + (2 - i) * 0.8 + 0.4);
    add(B(BOX.W, BOX.H, BOX.D), m.black, 0, BOX.DAIS + BOX.H / 2, BOX.Z);
    add(B(BOX.W + 0.4, 0.14, 0.06), m.red, 0, BOX.DAIS + BOX.H - 0.5, BOX.Z + BOX.D / 2 + 0.03);
    add(B(0.14, BOX.H - 1, 0.06), m.red, -BOX.W / 2 - 0.2, BOX.DAIS + BOX.H / 2, BOX.Z + BOX.D / 2 + 0.03);
    this.screens = [0, 1, 2].map((k) => new THREE.MeshBasicMaterial({ map: screenTexture(k), fog: false }));
    this.screen = add(new THREE.PlaneGeometry(BOX.W - 1, (BOX.W - 1) * (920 / 1152)), this.screens[0]!, 0, BOX.DAIS + BOX.H / 2 - 0.2, BOX.Z + BOX.D / 2 + 0.02);

    // the jury box: four tiers along the left wall with a black rail
    for (let i = 0; i < JURY.TIERS; i++) {
      const top = JURY.Y + JURY.DY * i, len = -JURY.DZ * JURY.ROW + 0.6;
      add(B(0.8, top, len), m.tile, JURY.X + JURY.DX * i, top / 2, JURY.Z + (JURY.DZ * (JURY.ROW - 1)) / 2);
    }
    add(B(0.12, 1.1, -JURY.DZ * JURY.ROW + 0.6), m.black, JURY.X + 0.5, 0.55, JURY.Z + (JURY.DZ * (JURY.ROW - 1)) / 2);

    // the docks: a plinth, two sides and a front panel with a black rail (the sheet draws the fronts again over her)
    w.scene.add(this.docks);
    for (const [x, z] of [[DOCK.CX, DOCK.CZ], [DOCK.OX, DOCK.OZ]] as const) {
      add(B(3.4, DOCK.PL, 3), m.black, x, DOCK.PL / 2, z, this.docks);
      for (const s of [-1, 1]) add(B(0.16, DOCK.FRONT, 2.6), m.white, x + s * 1.55, DOCK.PL + DOCK.FRONT / 2, z, this.docks);
      add(B(3.2, DOCK.FRONT, 0.16), m.white, x, DOCK.PL + DOCK.FRONT / 2, z + 1.3, this.docks);
      add(B(3.4, 0.14, 0.3), m.black, x, DOCK.PL + DOCK.FRONT + 0.05, z + 1.3, this.docks);
    }

    // the block (key frame 1): a black pedestal, the white block with a red band
    w.scene.add(this.block);
    add(B(2.8, BLOCK.PED, 2.8), m.black, BLOCK.X, BLOCK.PED / 2, BLOCK.Z, this.block);
    add(new THREE.CylinderGeometry(BLOCK.R, BLOCK.R * 1.05, BLOCK.H, 48), m.white, BLOCK.X, BLOCK.PED + BLOCK.H / 2, BLOCK.Z, this.block);
    add(new THREE.CylinderGeometry(BLOCK.R * 1.06, BLOCK.R * 1.06, 0.12, 48), m.red, BLOCK.X, BLOCK.PED + 0.12, BLOCK.Z, this.block);

    // the verdict sheet (key frame 2): it hangs on two black rods over the copy's dock
    w.scene.add(this.sheet);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(5, 6.5, 0.04), [m.white, m.white, m.white, m.white, new THREE.MeshBasicMaterial({ map: verdictTexture() }), m.white]);
    this.sheet.add(paper);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.04, 0.04, 14, 8), m.black, s * 2.2, 3.25 + 7, 0, this.sheet);
    add(B(5.4, 0.18, 0.18), m.black, 0, 3.25, 0, this.sheet);

    // the 108 煩悩: one instanced body (an open tube with the skin) and one red dome, the foot of the tube at 0
    const skin = new THREE.MeshBasicMaterial({ map: bonnouSkin() });
    this.bodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.6, 32, 1, true).translate(0, 0.3, 0), skin, 108);
    this.domes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.6, 0), m.red, 108);
    w.scene.add(this.bodies, this.domes);
    r.warm(w);
  }

  /** A point of the court in sheet px (after the world is drawn). */
  private px(x: number, y: number, z: number): Pt {
    const v = this.v.set(x, y, z).project(this.w.cam);
    return [(0.5 + v.x * 0.5) * W, (0.5 - v.y * 0.5) * H];
  }

  /** A figure `hM` m tall standing at (x, y, z): its feet in sheet px and its scale (she is about 1000 units tall). */
  private fig(x: number, y: number, z: number, hM = 1.9): { x: number; y: number; s: number } {
    const f = this.px(x, y, z), h = this.px(x, y + hM, z);
    return { x: Math.round(f[0]), y: Math.round(f[1]), s: Math.hypot(f[0] - h[0], f[1] - h[1]) / 1000 };
  }

  /** Put 煩悩 i at (x, y, z), `grow` times its size, turned to the camera and tipped by (tx, tz). */
  private mole(i: number, x: number, y: number, z: number, grow: number, tx = 0, tz = 0) {
    const d = this.dummy, cam = this.w.cam.position;
    d.position.set(x, y, z);
    d.rotation.set(tx, Math.atan2(cam.x - x, cam.z - z), tz, 'YXZ');
    d.scale.setScalar(grow);
    d.updateMatrix();
    this.bodies.setMatrixAt(i, d.matrix);
    this.domes.setMatrixAt(i, d.matrix);
  }

  /** The 108 煩悩 in the jury box (key frames 1 and 2), or broken out over the floor (key frame 3). */
  private jury(k: number) {
    const r = rnd(108);
    for (let i = 0; i < 108; i++) {
      const tier = Math.floor(i / JURY.ROW), j = i % JURY.ROW;
      const tx = JURY.X + JURY.DX * tier, ty = JURY.Y + JURY.DY * tier, tz = JURY.Z + JURY.DZ * j;
      const a = r(), b = r(), c = r(), d = r();
      if (k < 2) { this.mole(i, tx, ty, tz, 0.95, 0, (a - 0.5) * 0.1); continue; }
      if (i % 6 === 0 && j > 12) { this.mole(i, tx, ty, tz, 1, (a - 0.5) * 0.5, (b - 0.5) * 0.6); continue; }
      if (i % 4 === 0) {
        // in the air: thrown out of the box over the left half and the top, clear of her
        this.mole(i, lerp(-7, 0.5, a), 2 + 4.5 * b, lerp(-12, 1, c), 1.3 + 1.4 * d, (a - 0.5) * 2.4, (b - 0.5) * 2.4);
        continue;
      }
      // the flood on the floor: a heap from the jury box to the front, piled in layers, biggest near the camera
      const x = lerp(-7, 6.5, a), z = lerp(-13, 2.2, b), g = 1.3 + 1.3 * c * (0.5 + 0.5 * b);
      this.mole(i, x, Math.floor(d * 3) * 0.5 * g * (1 - Math.abs(x) / 9), z, g, (c - 0.5) * 0.9, (d - 0.5) * 0.9);
    }
    this.bodies.instanceMatrix.needsUpdate = true;
    this.domes.instanceMatrix.needsUpdate = true;
    this.bodies.computeBoundingSphere();
    this.domes.computeBoundingSphere();
  }

  /** The board draws in `render` (one key frame for each third of the board second). */
  protected plate(): PostOverrides {
    return NO_FILM_POST;
  }

  override render(f: Parameters<Plate['render']>[0], out: THREE.WebGLRenderTarget): PostOverrides {
    const u = f.t - this.ctx.start, k = u < 1 / 3 ? 0 : u < 2 / 3 ? 1 : 2;
    const a = this.ctx.audio, L = this.L, b = barBeat(a);
    const ts = [b(68, 4) + 0.02, b(70, 1) + 0.04, glyphStart(L[45]!, 'ん') + 0.04][k]!;
    this.p.gpu = true;
    const c = this.p.begin(), w = this.w;
    w.look = LOOK[k]!;
    this.block.visible = k === 0;
    this.sheet.visible = this.docks.visible = k === 1;
    this.screen.material = this.screens[k]!;
    if (k === 0) { w.cam.fov = 50; w.aim({ x: 2.0, y: 1.9, z: BLOCK.Z + 3.6 }, { x: -1.0, y: 2.4, z: BLOCK.Z - 12 }, 0.06); }
    else if (k === 1) { w.cam.fov = 56; w.aim({ x: 1.6, y: 1.0, z: 8.6 }, { x: -1.0, y: 5.4, z: BOX.Z }, -0.03); }
    else { w.cam.fov = 58; w.aim({ x: 0.8, y: 0.55, z: 5.5 }, { x: -1.4, y: 3.2, z: -14 }, -0.09); }
    if (k === 1) {
      this.sheet.position.set(DOCK.CX - 0.3, 4.3, DOCK.CZ - 1.8);
      this.sheet.rotation.set(-0.08, 0.25, 0.04);
      this.sheet.scale.setScalar(0.75);
    }
    w.cam.updateMatrixWorld();
    this.jury(k);
    this.r.draw(w, this.rt, { t: ts });
    if (k === 0) this.strike(c, ts);
    else if (k === 1) this.rights(c, ts);
    else this.survive(c, ts);
    this.p.print(out, ts, { under: this.rt.texture });
    return NO_FILM_POST;
  }

  /** The case header at the top left: an ink strip with the case number and the hearing step. */
  private header(c: CanvasRenderingContext2D, text: string, red = false) {
    c.fillStyle = red ? P.red : P.ink;
    c.fillRect(0, 34, 900, 58);
    label(c, text, 40, 74, { size: 28, font: 'mono', color: P.paper });
  }

  /** Key frame 1, 鈍器: the head-gavel strikes the block. */
  private strike(c: CanvasRenderingContext2D, t: number) {
    const a = this.ctx.audio, L = this.L;
    const hit = this.px(BLOCK.X + 0.25, BLOCK.PED + BLOCK.H, BLOCK.Z + BLOCK.R * 0.8);
    // the focus lines of the hit over the crimson court: ink wedges from round the strike out past the frame
    const r = rnd(68);
    c.fillStyle = P.ink;
    for (let i = 0; i < 120; i++) {
      const an = (i / 120) * Math.PI * 2 + (r() - 0.5) * 0.05, r0 = 430 + 260 * r(), half = 0.004 + 0.012 * r();
      c.beginPath();
      c.moveTo(hit[0] + Math.cos(an) * r0, hit[1] + Math.sin(an) * r0);
      c.lineTo(hit[0] + Math.cos(an - half) * 2600, hit[1] + Math.sin(an - half) * 2600);
      c.lineTo(hit[0] + Math.cos(an + half) * 2600, hit[1] + Math.sin(an + half) * 2600);
      c.closePath();
      c.fill();
    }
    // 鈍器, monumental down the right
    kanji(c, '鈍', 1730, 400, 300, { color: P.paper, shade: P.ink, depth: 14 });
    kanji(c, '器', 1730, 720, 300, { color: P.paper, shade: P.ink, depth: 14 });
    // the star of the hit behind her head
    burst(c, Math.round(hit[0]), Math.round(hit[1]), 360, { n: 16, inner: 0.42, seed: 9, fill: P.paper, edge: P.ink });
    burst(c, Math.round(hit[0]), Math.round(hit[1]), 210, { n: 12, inner: 0.45, seed: 4, fill: P.red });
    // she is the gavel: upside down, her ankles in the red ferrule of the handle, her head on the block
    const rot = Math.PI + 0.9, f = this.fig(BLOCK.X, BLOCK.PED, BLOCK.Z + BLOCK.R), s = f.s * 1.3, hl = 1000 * s;
    const fx = hit[0] - hl * Math.sin(rot), fy = hit[1] + hl * Math.cos(rot);
    const dx = -Math.sin(rot), dy = Math.cos(rot); // from her head to her feet, on the picture
    // the handle: from her ankles up out of the frame to the hand that nobody sees; its swing arcs beside it
    const nx = -dy, ny = dx, hw = 46 * s / 0.5;
    c.beginPath();
    c.moveTo(fx + nx * hw * 0.8, fy + ny * hw * 0.8);
    c.lineTo(fx + dx * 2000 + nx * hw, fy + dy * 2000 + ny * hw);
    c.lineTo(fx + dx * 2000 - nx * hw, fy + dy * 2000 - ny * hw);
    c.lineTo(fx - nx * hw * 0.8, fy - ny * hw * 0.8);
    c.closePath();
    c.fillStyle = P.ink; c.fill();
    c.strokeStyle = P.paper; c.lineWidth = 6;
    c.beginPath(); c.moveTo(fx + nx * hw * 0.35 + dx * 160, fy + ny * hw * 0.35 + dy * 160); c.lineTo(fx + nx * hw * 0.45 + dx * 2000, fy + ny * hw * 0.45 + dy * 2000); c.stroke();
    const pv: Pt = [fx + dx * 2000, fy + dy * 2000], R = Math.hypot(hit[0] - pv[0], hit[1] - pv[1]), a1 = Math.atan2(hit[1] - pv[1], hit[0] - pv[0]);
    c.lineCap = 'butt'; c.strokeStyle = P.ink;
    [0, 70, 140].forEach((d, i) => { c.beginPath(); c.arc(pv[0], pv[1], R + 130 - d, a1 - 0.2 + 0.03 * i, a1 - 0.035); c.lineWidth = 22 - 6 * i; c.stroke(); });
    c.save();
    c.translate(Math.round(fx), Math.round(fy));
    c.rotate(rot);
    teto(c, a, t, 0, 0, s, 'resist', { ...express({ ...variantAt('donki', 3), eyes: 'x' }), mouth: 'shout', armR: 0.15, armL: 0.15, elbowR: 0.1, elbowL: 0.1, handR: 'spread', handL: 'spread', footR: [0, -10, 0], footL: [0, -10, 0] }, this.ctx.lyrics);
    c.restore();
    // the ferrule round her ankles
    c.save();
    c.translate(Math.round(fx), Math.round(fy)); c.rotate(rot);
    c.fillStyle = P.red; c.fillRect(Math.round(-hw * 1.25), -Math.round(70 * s / 0.5), Math.round(hw * 2.5), Math.round(80 * s / 0.5));
    c.lineWidth = 6; c.strokeStyle = P.ink; c.strokeRect(Math.round(-hw * 1.25), -Math.round(70 * s / 0.5), Math.round(hw * 2.5), Math.round(80 * s / 0.5));
    c.restore();
    // the block cracks under her face; the sound of the hit
    crack(c, [Math.round(hit[0]), Math.round(hit[1] + 18)], 68, P.ink);
    kanji(c, 'ゴッ', Math.round(hit[0] - 260), Math.round(hit[1] - 230), 190, { color: P.paper, shade: P.ink, depth: 12, font: 'gothic' });
    this.header(c, '事件番号 0108 // 重音テト事件 // 第1審  HIT 02');
    bubble(c, 40, 130, 580, '被告の顔面を鈍器と認定しました。\n異議は受け付けていません。', 99, t, { dark: true, tag: 'Dr.キドリ  //  判決', done: true, size: 30 });
    strip(c, L[39]!, t, { all: true });
  }

  /** Key frame 2, 権利: the copy in the dock under the verdict sheet; the original behind bars. */
  private rights(c: CanvasRenderingContext2D, t: number) {
    const a = this.ctx.audio, L = this.L;
    // the copy, smug in her dock, points up at her rights. Both stand on a riser by the front rail of their dock
    const cp = this.fig(DOCK.CX, DOCK.PL + 0.2, DOCK.CZ + 0.7, 2.1);
    teto(c, a, t, cp.x, cp.y, cp.s, 'idle', {
      ...express(variantAt('nise', 0)), yaw: 0.25, headPitch: -0.18, look: [0.2, -0.7], eyes: 'happy', mouth: 'smile', blush: 0.5,
      armL: 2.5, elbowL: 0.3, armFwdL: 0.2, handL: 'point', armR: 0.2, elbowR: -1.6,
    }, this.ctx.lyrics);
    this.dockFront(c, DOCK.CX, DOCK.CZ, '原告  //  偽', P.paper);
    // the original, the accused, behind the bars of her dock
    const op = this.fig(DOCK.OX, DOCK.PL + 0.2, DOCK.OZ + 0.7, 2.1);
    teto(c, a, t, op.x, op.y, op.s, 'resist', { ...express(WILD), yaw: -0.35, look: [-0.8, -0.3], eyes: 'wide', sweat: 0.9, browTilt: -0.7, mouth: 'o' });
    this.bars(c, DOCK.OX, DOCK.OZ);
    this.dockFront(c, DOCK.OX, DOCK.OZ, '被告人  //  原本', P.red);
    // the seal lands on the sheet: its red mark at the seal of the sheet, and the star of the blow
    this.sheet.updateMatrixWorld(true);
    const sv = new THREE.Vector3(1.15, -2.3, 0.03).applyMatrix4(this.sheet.matrixWorld), seal = this.px(sv.x, sv.y, sv.z);
    burst(c, Math.round(seal[0]), Math.round(seal[1]), 150, { n: 12, inner: 0.5, seed: 30, fill: P.red });
    c.save();
    c.translate(Math.round(seal[0]), Math.round(seal[1])); c.rotate(-0.16);
    circle(c, 0, 0, 92); c.fillStyle = P.paper; c.fill(); c.lineWidth = 9; c.strokeStyle = P.red; c.stroke();
    circle(c, 0, 0, 74); c.lineWidth = 3; c.stroke();
    label(c, '権利', 0, 26, { size: 70, font: 'mincho', weight: 900, align: 'center', color: P.red });
    c.restore();
    this.header(c, '事件番号 0108 // 重音テト事件 // 判決言渡し');
    label(c, '権利 ×1  →  偽', 1880, 74, { size: 44, font: 'mono', align: 'right', color: P.red });
    bubble(c, 1240, 120, 640, '偽に原本の権利を付与しました。\n原本は被告人として拘束します。', 99, t, { dark: true, tag: 'Dr.キドリ  //  判決', done: true, size: 30 });
    strip(c, L[41]!, t);
  }

  /** The front of a dock over the figure in it (sheet px from its 3D corners): paper with an ink edge and a name. */
  private dockFront(c: CanvasRenderingContext2D, x: number, zd: number, name: string, color: string) {
    const z = zd + 1.38, y0 = DOCK.PL - 0.02, y1 = DOCK.PL + DOCK.FRONT + 0.12;
    const q = [this.px(x - 1.7, y1, z), this.px(x + 1.7, y1, z), this.px(x + 1.7, y0, z), this.px(x - 1.7, y0, z)];
    c.beginPath();
    for (const p of q) c.lineTo(Math.round(p[0]), Math.round(p[1]));
    c.closePath();
    c.fillStyle = P.paper; c.fill();
    c.lineWidth = 5; c.strokeStyle = P.ink; c.stroke();
    const top = [this.px(x - 1.7, y1, z), this.px(x + 1.7, y1, z)];
    c.lineWidth = 14; c.beginPath(); c.moveTo(Math.round(top[0]![0]), Math.round(top[0]![1])); c.lineTo(Math.round(top[1]![0]), Math.round(top[1]![1])); c.stroke();
    const mid = this.px(x, (y0 + y1) / 2, z), hgt = Math.abs(this.px(x, y0, z)[1] - this.px(x, y1, z)[1]);
    c.fillStyle = color === P.red ? P.red : P.ink;
    c.fillRect(Math.round(mid[0] - hgt * 1.3), Math.round(mid[1] - hgt * 0.2), Math.round(hgt * 2.6), Math.round(hgt * 0.4));
    label(c, name, Math.round(mid[0]), Math.round(mid[1] + hgt * 0.11), { size: Math.round(hgt * 0.27), font: 'gothic', weight: 900, align: 'center', color: P.paper });
  }

  /** The bars of the accused's dock (sheet px from 3D): from the rail of its front up to a black top bar. */
  private bars(c: CanvasRenderingContext2D, x: number, zd: number) {
    const z = zd + 1.3, y0 = DOCK.PL + DOCK.FRONT + 0.1, y1 = DOCK.PL + 3.0;
    c.strokeStyle = P.ink; c.lineCap = 'butt';
    // steel bars: paper with an ink edge, so they read over her and over the dark hall
    for (const [lw, col] of [[14, P.ink], [6, P.paper]] as const) {
      c.strokeStyle = col; c.lineWidth = lw;
      for (let i = 0; i <= 9; i++) {
        const bx = x - 1.6 + (3.2 * i) / 9, p0 = this.px(bx, y0, z), p1 = this.px(bx, y1, z);
        c.beginPath(); c.moveTo(Math.round(p0[0]), Math.round(p0[1])); c.lineTo(Math.round(p1[0]), Math.round(p1[1])); c.stroke();
      }
    }
    c.strokeStyle = P.ink;
    const a0 = this.px(x - 1.7, y1, z), a1 = this.px(x + 1.7, y1, z);
    c.lineWidth = 18; c.beginPath(); c.moveTo(Math.round(a0[0]), Math.round(a0[1])); c.lineTo(Math.round(a1[0]), Math.round(a1[1])); c.stroke();
  }

  /** Key frame 3, 生き延びてしまったんだ!!: the verdict flips; the 煩悩 flood the court and she rides the wave. */
  private survive(c: CanvasRenderingContext2D, t: number) {
    const a = this.ctx.audio, L = this.L;
    // she rides the crest near the camera, at hero scale, on the strip as her ground
    teto(c, a, t, 1060, 885, 0.72, 'victory', { ...express(variantAt('bonnou', 3)), ...bonnou(a, t, 1), yaw: 0.1, mouth: 'shout', eyes: 'wide', browTilt: -0.8 }, this.ctx.lyrics);
    // the flipped verdict: a red 無罪 seal slams over the top right
    c.save();
    c.translate(1660, 560); c.rotate(0.14); c.scale(0.85, 0.85);
    burst(c, 0, 0, 300, { n: 14, inner: 0.55, seed: 74, fill: P.ink });
    circle(c, 0, 0, 200); c.fillStyle = P.red; c.fill(); c.lineWidth = 10; c.strokeStyle = P.paper; c.stroke();
    circle(c, 0, 0, 172); c.lineWidth = 4; c.stroke();
    label(c, '無罪', 0, 62, { size: 170, font: 'mincho', weight: 900, align: 'center', color: P.paper });
    c.restore();
    this.header(c, '判決反転 // 削除 → 生存 // 煩悩 108 / 108', true);
    strip(c, L[45]!, t, { color: P.red, size: 124 });
  }
}
