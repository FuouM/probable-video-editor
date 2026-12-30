// Board V-B "Monument pharmacy" (verse 2, 80.814 .. 93.520): three key frames of the section at final quality.
// Render: `pve board video/scenes/board-pill.ts -p igaku --at 0.1,0.45,0.8 --sheet <png> --cols 3`. The board clip is
// one second long: the time on the board picks the key frame (0 .. 1/3: frame 1, 1/3 .. 2/3: frame 2, else frame 3).
//
//   1  全部辞めろよ   a corridor of giant pill bottles (left) and an upright blister pack (right) in 3D, low camera.
//                    Each glyph pops one blister cell: the dome and its pill fly out, the glyph stays printed on the
//                    foil. Tiny Teto chops at the air on each glyph.
//   2  猛毒          a capsule as tall as a building, 損 crimson over 得 bone, tips over her. Green poison runs out of
//                    its seam and pools round her feet: the one green moment of the section.
//   3  割った        on a crimson field the capsule splits in mid-air: two halves, then four quarters. 得 pellets
//                    spray out of the cut faces and start to cover the floor.
import * as THREE from 'three';
import type { Frame, PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { canvasTexture, makeRT } from '@pve/engine/gl';
import { freeFall, rnd, springImpulse } from '@pve/engine/util';
import { glyphStart } from '@pve/engine/lyrics';
import { burst, polyline } from '@pve/engine/draw2d';
import { H, P, Plate, W, hold, label, tone } from './_print2d';
import { C, LOOKS, rig, type Rig, type World } from './_rig3d';
import { pose, tetoAt } from './_kit';
import { gloss, kanji, strip, sung } from './_type2d';
import { WILD, express, type CastPose } from './_cast';

/** The giant capsule (m): radius, the length of its straight part, the height of its seam over its lowest point. */
const CAP = { R: 2.6, L: 10, get BASE() { return this.L / 2 + this.R; } };
/** The blister pack (m): its centre x and z, its turn toward the camera (rad), the cell pitch along it and up it, the
 *  first row's centre height, the row of the glyphs. */
const PACK = { X: 6, Z: -6, TURN: 0.5, DX: 2.9, DY: 3.0, Y0: 1.75, COLS: 6, ROWS: 4, GLYPHS: 1 };
/** The pellets of 得 (one instanced mesh each colour). */
const PELLETS = 420;
/** Her height (m) and her height in figure units. */
const HER_M = 1.6, HER_U = 1000;

/** One quarter of the capsule: its group (a quarter of the skin and its two cut faces). */
interface Quarter { g: THREE.Group; top: boolean; front: boolean }

export default class BoardPill extends Plate {
  private r!: Rig;
  private w!: World;
  private rt3d = this.own(makeRT(W, H));
  /** The key times (song s): the frame of each key, the glyph pops of 全部辞めろよ, 猛, 割った (1st), 割った (2nd). */
  private keys: number[] = [];
  private quit: number[] = [];
  private glyphs: string[] = [];
  private tPoison = 0;
  private tHalf = 0;
  private tQuarter = 0;
  // the world
  private corridor = new THREE.Group();
  private cells: { dome: THREE.Mesh; foil: THREE.Mesh; at: THREE.Vector3 }[] = [];
  private flyDome!: THREE.Mesh;
  private flyPill!: THREE.Group;
  private floorPills: THREE.Group[] = [];
  private pivot = new THREE.Group();
  private capsule = new THREE.Group();
  private quarters: Quarter[] = [];
  private poison = new THREE.Group();
  private pelW!: THREE.InstancedMesh;
  private pelR!: THREE.InstancedMesh;
  private v = new THREE.Vector3();
  private dummy = new THREE.Object3D();

  protected override async setup() {
    const L = this.L;
    this.quit = L[31]!.written!.units.map((u) => u.start);
    this.glyphs = L[31]!.written!.units.map((u) => u.glyph);
    this.tPoison = glyphStart(L[33]!, '猛');
    this.tHalf = L[36]!.start;
    this.tQuarter = L[37]!.start;
    this.keys = [this.quit[3]! + 0.05, this.tPoison + 0.2, this.tQuarter + 0.1];
    this.r = await rig(this.ctx);
    this.w = this.r.world();
    this.build();
    this.r.warm(this.w);
  }

  // ---------- the world ----------

  private build() {
    const m = this.r.mat, sc = this.w.scene;
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, ...o });
    const red = std({ color: new THREE.Color(...C.red), roughness: 0.4 });
    const bone = std({ color: new THREE.Color(...C.white), roughness: 0.45 });

    // the floor: dark clinic tiles (it prints as a grey screen with the seams in ink)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 240), m.tileDark);
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -80;
    sc.add(floor, this.corridor);

    // the pill bottles on the left: a body, a label round it, a cap with a red ring
    const NAMES: [string, string][] = [['平均化錠', 'HEIKINKA 500mg'], ['標準錠', 'HYOJUN 250mg'], ['凡庸散', 'BONYO 1.0g'], ['正規化錠', 'SEIKIKA 75mg'], ['中央値錠', 'CHUOCHI 10mg'], ['同調錠', 'DOCHO 40mg']];
    NAMES.forEach(([name, en], i) => {
      const g = new THREE.Group(), R = 2.5, Hb = 11;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hb, 48), i % 3 === 2 ? m.black : bone);
      body.position.y = Hb / 2;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 5.2, 48, 1, true), std({ map: bottleLabel(name, en, i) }));
      band.position.y = 5;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.12, R + 0.12, 1.8, 48), m.black);
      cap.position.y = Hb + 0.9;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.16, R + 0.16, 0.3, 48), red);
      ring.position.y = Hb + 0.2;
      g.add(body, band, cap, ring);
      g.position.set(-6.2 - (i % 2) * 0.8, 0, 6 - i * 7.5);
      this.corridor.add(g);
    });

    // the blister pack on the right, upright, its domes to the corridor: local +x runs toward the camera
    const pack = new THREE.Group();
    pack.rotation.y = -Math.PI / 2 + PACK.TURN;
    pack.position.set(PACK.X, 0, PACK.Z);
    const pw = PACK.COLS * PACK.DX + 0.8, ph = PACK.ROWS * PACK.DY + 0.6;
    const back = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.3), m.steel);
    back.position.set(0, ph / 2, -0.15);
    pack.add(back);
    // the print on the pack's rim: the brand strip along the top
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(pw, 1.2), std({ map: packStrip() }));
    brand.position.set(0, ph + 0.62, 0);
    const brandBack = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.25, 0.3), m.black);
    brandBack.position.set(0, ph + 0.62, -0.16);
    pack.add(brandBack, brand);
    const domeGeo = new THREE.CapsuleGeometry(0.95, 0.75, 8, 24);
    domeGeo.scale(1, 1, 0.42);
    const foilGeo = new THREE.PlaneGeometry(2.4, 2.75);
    const blank = std({ map: foilTexture('') });
    for (let row = 0; row < PACK.ROWS; row++) {
      for (let col = 0; col < PACK.COLS; col++) {
        const x = (col - (PACK.COLS - 1) / 2) * PACK.DX, y = PACK.Y0 + row * PACK.DY;
        const glyph = row === PACK.GLYPHS ? this.glyphs[col] ?? '' : '';
        const foil = new THREE.Mesh(foilGeo, glyph ? std({ map: foilTexture(glyph) }) : blank);
        foil.position.set(x, y, 0.02);
        const dome = new THREE.Mesh(domeGeo, bone);
        dome.position.set(x, y, 0.02);
        pack.add(foil, dome);
        if (row === PACK.GLYPHS) this.cells.push({ dome, foil, at: new THREE.Vector3(x, y, 0.4) });
      }
    }
    this.corridor.add(pack);
    pack.updateMatrixWorld(true);
    for (const cell of this.cells) cell.at.applyMatrix4(pack.matrixWorld);
    // a second pack across the far end of the corridor
    const pack2 = pack.clone();
    pack2.rotation.y = 0;
    pack2.position.set(-2, 0, -34);
    this.corridor.add(pack2);
    // the dome and the pill that fly out of the cell that pops now
    this.flyDome = new THREE.Mesh(domeGeo, bone);
    this.flyPill = smallPill(red, bone, 0.55, 2.0);
    // the pills of the cells before, fallen on the floor
    for (let i = 0; i < 4; i++) this.floorPills.push(smallPill(red, bone, 0.55, 2.0));
    this.corridor.add(this.flyDome, this.flyPill, ...this.floorPills);

    // the giant capsule: 損 (crimson, top) over 得 (bone, bottom), four quarters of skin, each with its cut faces
    const cut = std({ map: cutTexture(), side: THREE.DoubleSide, roughness: 0.7 });
    const { R, L } = CAP;
    for (const top of [true, false]) {
      const skin = std({ map: capsuleSkin(top), side: THREE.DoubleSide, color: 0xffffff, roughness: 0.35 });
      const prof: THREE.Vector2[] = [];
      // the profile from the seam (y = 0) out along the straight part and round the cap to the axis
      const sy = top ? 1 : -1;
      // the straight part in steps as long as those of the round end: a lathe spreads its v evenly over the points
      for (let i = 0; i <= 15; i++) prof.push(new THREE.Vector2(R, (sy * L * i) / 30));
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * (Math.PI / 2);
        prof.push(new THREE.Vector2(Math.max(1e-3, R * Math.cos(a)), sy * (L / 2 + R * Math.sin(a))));
      }
      if (!top) prof.reverse();
      // the lengthwise cut face (plane z = 0) of a half: the straight part and its round end
      const face = new THREE.Shape();
      face.moveTo(-R, 0);
      face.lineTo(-R, (sy * L) / 2);
      face.absarc(0, (sy * L) / 2, R, Math.PI, 0, !top);
      face.lineTo(R, 0);
      face.closePath();
      const faceGeo = new THREE.ShapeGeometry(face, 24);
      for (const front of [true, false]) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32, front ? -Math.PI / 2 : Math.PI / 2, Math.PI), skin));
        g.add(new THREE.Mesh(faceGeo, cut));
        // the seam face (plane y = 0): a half disc on the side of the quarter
        const seam = new THREE.Mesh(new THREE.CircleGeometry(R, 32, 0, Math.PI), cut);
        seam.rotation.x = front ? Math.PI / 2 : -Math.PI / 2;
        g.add(seam);
        this.quarters.push({ g, top, front });
        this.capsule.add(g);
      }
    }
    this.pivot.add(this.capsule);
    sc.add(this.pivot);

    // the poison: a pool round the foot of the capsule that runs to her, and the drips down its 得 half
    const green = m.green;
    const POOL: [number, number, number][] = [[0, 0, 4.4], [-1.2, 3, 3], [-2.4, 6, 2.6], [-3.2, 9, 2.4], [-2.2, 11.5, 1.8], [0.5, 5, 2], [1.8, 9, 1.4], [-4.8, 12.5, 1.2], [-0.6, 13.5, 1.0]];
    for (const [x, z, r] of POOL) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 40), green);
      d.position.set(x, 0.015, z);
      this.poison.add(d);
    }
    sc.add(this.poison);

    // the pellets of 得: small capsules, bone and red
    const pg = new THREE.CapsuleGeometry(0.2, 0.42, 4, 12);
    this.pelW = new THREE.InstancedMesh(pg, bone, PELLETS);
    this.pelR = new THREE.InstancedMesh(pg, red, PELLETS / 4);
    sc.add(this.pelW, this.pelR);
  }

  /** Sheet px of world point (x, y, z) through the camera of this frame. */
  private px(x: number, y: number, z: number): [number, number] {
    this.v.set(x, y, z).project(this.w.cam);
    return [(this.v.x + 1) * 0.5 * W, (1 - this.v.y) * 0.5 * H];
  }

  /** Her feet (sheet px) and scale (px per figure unit) when she stands at floor point (x, z). */
  private stand(x: number, z: number): [number, number, number] {
    const [fx, fy] = this.px(x, 0, z), [, hy] = this.px(x, HER_M, z);
    return [Math.round(fx), Math.round(fy), (fy - hy) / HER_U];
  }

  private aim(fov: number, pos: [number, number, number], at: [number, number, number], roll = 0) {
    const cam = this.w.cam;
    cam.mix = 1;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    this.w.aim({ x: pos[0], y: pos[1], z: pos[2] }, { x: at[0], y: at[1], z: at[2] }, roll);
    cam.updateMatrixWorld(true);
  }

  // ---------- the board ----------

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const k = Math.min(2, Math.floor(f.lt * 3));
    this.p.gpu = this.gpuTeto;
    return this.plateAt(this.p.begin(), k, this.keys[k]!, out);
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    return this.plateAt(c, 0, t, out);
  }

  private plateAt(c: CanvasRenderingContext2D, k: number, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    if (k === 0) this.blisters(c, t);
    else if (k === 1) this.poisonFrame(c, t);
    else this.split(c, t);
    this.p.print(out, t, { under: this.rt3d.texture });
    return NO_FILM_POST;
  }

  /** Her pose at u in key frame k. */
  private her(k: number, u: number, sync: boolean): CastPose {
    const a = this.ctx.audio, th = hold(u, 24);
    let o: CastPose;
    if (k === 0) {
      // a karate chop on each glyph: each one pops a cell
      const chop = this.quit.reduce((v, q) => v + (th >= q ? springImpulse(th - q, 9, 0.35) : 0), 0);
      o = {
        yaw: 0.35, lean: 0.08, pitch: 0.07, twist: -0.1 - 0.1 * chop, headPitch: -0.12, head: -0.05, look: [0.8, -0.6],
        armL: 1.05 + 0.45 * chop, elbowL: 0.85 - 0.65 * chop, flexL: 0.9, armFwdL: 0.4, wristL: -0.2 + 0.38 * chop, handL: 'flat',
        shrug: 0.2 + 0.35 * chop, browTilt: -0.85, browLift: -0.2, eyes: 'wide', pupil: 0.74, mouthForm: -0.65, drillMood: 0.65,
      };
    } else if (k === 1) {
      // 猛毒: she backs off from the poison that runs to her feet and looks up at the capsule
      const recoil = springImpulse(th - this.tPoison, 8, 0.38);
      o = {
        yaw: 0.45, body: -0.1, pitch: -0.08, headPitch: -0.3, look: [0.6, -0.9], shrug: 0.55 + 0.3 * recoil,
        armL: 0.22, elbowL: 1.65, flexL: 1.15, handL: 'spread', armR: 0.15, elbowR: 0.4, handR: 'spread',
        eyes: 'wide', pupil: 0.62, browTilt: -0.75, browLift: 0.5, mouth: 'o', sweat: 0.9, drillMood: -0.5,
      };
    } else {
      // 割った: she flinches under the split, her hands up
      const jolt = [this.tHalf, this.tQuarter].reduce((v, x) => v + (th >= x ? springImpulse(th - x, 9, 0.32) : 0), 0);
      o = {
        yaw: 0.2, pitch: -0.06, headPitch: -0.28, look: [0.2, -0.8],
        armL: 1.2 + 0.2 * jolt, elbowL: 1.4, flexL: 0.9, handL: 'spread', armR: 1.1 + 0.2 * jolt, elbowR: 1.4, handR: 'spread',
        eyes: 'wince', browLift: 0.75, mouth: 'o', shrug: 0.4 + 0.5 * jolt, sweat: 0.8, drillMood: 0.8,
      };
    }
    return pose(a, u, 'idle', { ...express(WILD), ...o }, sync ? this.ctx.lyrics : undefined);
  }

  private teto(c: CanvasRenderingContext2D, k: number, t: number, at: [number, number, number]) {
    tetoAt(c, t, at[0], at[1], at[2], (u) => this.her(k, u, u === t));
  }

  /** What each key frame shows of the world. */
  private show(k: number) {
    this.corridor.visible = k !== 2;
    this.flyDome.visible = this.flyPill.visible = k === 0;
    // after 全部辞めろよ every cell of the line is open: the foils keep the line
    if (k !== 0) {
      for (const p of this.floorPills) p.visible = false;
      for (const cell of this.cells) cell.dome.visible = false;
    }
    this.poison.visible = k === 1;
    this.pelW.visible = this.pelR.visible = k === 2;
  }

  // ---------- 1. 全部辞めろよ: the blister corridor ----------

  private blisters(c: CanvasRenderingContext2D, t: number) {
    const L = this.L, w = this.w, th = hold(t, 24);
    this.show(0);
    w.look = { ...LOOKS.theater, bg: [0.012, 0.012, 0.014], fog: [[0.012, 0.012, 0.014], 26, 95], keyI: 2.6 };
    w.key.position.set(-6, 14, 8);
    // the capsule far down the corridor, upright: what comes
    this.pivot.position.set(0.5, 0, -46);
    this.pivot.rotation.set(0, 0, 0);
    this.capsule.position.set(0, CAP.BASE, 0);
    this.capsule.rotation.set(0, 0.2, 0);
    for (const q of this.quarters) q.g.position.set(0, 0, 0), q.g.rotation.set(0, 0, 0);
    // the cells: popped before now, the one of this glyph pops, the rest wait
    const now = this.quit.findLastIndex((q) => th >= q);
    this.cells.forEach((cell, i) => { cell.dome.visible = i > now; });
    const cur = this.cells[now]!, age = th - this.quit[now]!;
    // the dome and the pill burst out of the cell along its normal (into the corridor), the pill tumbles at us
    const turn = -Math.PI / 2 + PACK.TURN, nx = Math.sin(turn), nz = Math.cos(turn), out = 1.6 + 10 * age;
    this.flyDome.position.set(cur.at.x + nx * out, cur.at.y + 1.9 + 4 * age, cur.at.z + nz * out);
    this.flyDome.rotation.set(0.9 + 5 * age, turn + 0.9, 0.5 + 7 * age);
    this.flyPill.position.set(cur.at.x + nx * (out + 2.6), cur.at.y - 0.4 - freeFall(age, 9.8), cur.at.z + nz * (out + 2.6) + 1.2);
    this.flyPill.rotation.set(0.5 + 9 * age, 0.4, 1.0 + 6 * age);
    // the pills of the cells before lie on the floor: the first one across the foreground
    const LIE: [number, number, number][] = [[2.6, 7.2, 0.35], [-3.4, 1.2, 1.2], [1.4, -3.5, 2.0], [-2.2, -9, -0.5]];
    this.floorPills.forEach((p, i) => {
      p.visible = i < now;
      const [x, z, yaw] = LIE[i]!;
      p.position.set(x, 0.55, z);
      p.rotation.set(0, yaw, Math.PI / 2);
    });
    this.aim(54, [-0.8, 0.5, 12], [3.2, 5.0, -4], 0.04);
    this.r.draw(w, this.rt3d, { t });

    // the pop: short ink strokes round the cell, its count
    const [cx, cy] = this.px(cur.at.x, cur.at.y, cur.at.z), sr = rnd(now + 3);
    c.strokeStyle = P.ink; c.lineCap = 'butt';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + sr() * 0.2, r0 = 105 + 15 * sr(), r1 = r0 + 40 + 40 * sr() + 200 * age;
      c.lineWidth = 6 + 8 * sr();
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.1); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.1); c.stroke();
    }
    c.fillStyle = P.ink; c.fillRect(Math.round(cx) - 110, Math.round(cy) + 170, 220, 50);
    label(c, `PUSH ${String(now + 1).padStart(2, '0')}/06`, Math.round(cx), Math.round(cy) + 208, { size: 32, font: 'mono', align: 'center', color: P.paper });

    // the prescription: a pharmacy label at the top left, the line glyph by glyph, its English
    const x0 = 56, y0 = 56;
    c.fillStyle = P.paper; c.fillRect(x0, y0, 760, 300);
    c.lineWidth = 6; c.strokeStyle = P.ink; c.strokeRect(x0, y0, 760, 300);
    c.fillStyle = P.ink; c.fillRect(x0, y0, 760, 58);
    label(c, 'Rx 処方箋 // Dr.キドリ AI薬局', x0 + 20, y0 + 42, { size: 32, font: 'mono', color: P.paper });
    label(c, '調剤中', x0 + 740, y0 + 42, { size: 32, font: 'gothic', weight: 900, align: 'right', color: P.red });
    sung(c, L[31]!, t, x0 + 24, y0 + 168, { size: 92, font: 'gothic', en: 'under', enColor: P.ink });
    c.fillStyle = tone(0.55); c.fillRect(x0 + 24, y0 + 236, 712, 3);
    label(c, '用法：1回 全部　用量：全部　頓服：いますぐ', x0 + 24, y0 + 278, { size: 28, font: 'gothic', weight: 700, color: P.ink });
    // the echoes to come: o o oo o as dosage ticks on the label's edge
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i <= now ? P.red : P.paper;
      c.fillRect(x0 + 760 + 14, y0 + 20 + i * 46, 30, 34);
      c.strokeStyle = P.ink; c.lineWidth = 4; c.strokeRect(x0 + 760 + 14, y0 + 20 + i * 46, 30, 34);
    }
    // the stock counter at the top right
    c.fillStyle = P.ink; c.fillRect(W - 470, 56, 414, 74);
    label(c, `在庫 ${String(5 - now).padStart(2, '0')} 錠 // 個性`, W - 450, 106, { size: 36, font: 'mono', color: P.paper });

    this.teto(c, 0, t, this.stand(-0.2, 4.6));
  }

  // ---------- 2. 猛毒: the capsule tips over her ----------

  private poisonFrame(c: CanvasRenderingContext2D, t: number) {
    const L = this.L, w = this.w, th = hold(t, 24);
    this.show(1);
    w.look = { ...LOOKS.theater, bg: [0.008, 0.008, 0.01], fog: [[0.008, 0.008, 0.01], 30, 80], keyI: 3.0, hemi: 0.7 };
    w.key.position.set(8, 16, 10);
    // it stands on its round end and tips over her (to her side); the kick shakes it
    const tip = 0.2 + 0.04 * springImpulse(th - this.tPoison, 7, 0.4);
    this.pivot.position.set(0.8, 0, -6);
    this.pivot.rotation.set(0.12, 0, tip);
    this.capsule.position.set(0, CAP.BASE, 0);
    this.capsule.rotation.set(0, 0.18, 0);
    for (const q of this.quarters) q.g.position.set(0, 0, 0), q.g.rotation.set(0, 0, 0);
    this.poison.position.set(0.8, 0, -6);
    this.aim(62, [-1.6, 0.3, 10], [0.2, 5.2, -6], -0.05);
    this.r.draw(w, this.rt3d, { t });

    // the poison runs down from the seam: green streams over the 得 half (2D, they follow the projected surface)
    this.capsule.updateMatrixWorld(true);
    const m = this.capsule.matrixWorld;
    const DRIPS: [number, number, number][] = [[-0.9, 0.95, 13], [0.15, 0.78, 22], [1.1, 0.9, 16], [-1.8, 0.55, 10]];
    for (const [ax, len, wd] of DRIPS) {
      const z = Math.sqrt(CAP.R * CAP.R - ax * ax) + 0.05, pts: [number, number][] = [];
      for (let i = 0; i <= 10; i++) {
        const v = this.v.set(ax, -0.1 - (i / 10) * len * CAP.L * 0.5, z).applyMatrix4(m);
        pts.push(this.px(v.x, v.y, v.z));
      }
      c.strokeStyle = P.green; c.lineWidth = wd; c.lineCap = 'round';
      c.beginPath(); polyline(c, pts); c.stroke();
      const [ex, ey] = pts[pts.length - 1]!;
      c.fillStyle = P.green; c.beginPath(); c.ellipse(ex, ey + wd * 0.4, wd * 0.9, wd * 1.4, 0, 0, Math.PI * 2); c.fill();
    }
    // the seam: a green line round the capsule where the halves meet
    const seam: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI / 2 + (i / 24) * Math.PI;
      const v = this.v.set(CAP.R * Math.sin(a) * 1.01, 0, CAP.R * Math.cos(a) * 1.01).applyMatrix4(m);
      seam.push(this.px(v.x, v.y, v.z));
    }
    c.strokeStyle = P.green; c.lineWidth = 16; c.beginPath(); polyline(c, seam); c.stroke();

    // 猛毒: monumental, green with an ink depth, over the ink sky at the left
    kanji(c, '猛毒', 360, 400, 300, { color: P.green, shade: P.ink, depth: 16, font: 'gothic' });
    label(c, 'a deadly poison', 92, 470, { size: 40, font: 'mincho', weight: 600, color: P.paper });
    // the boxed warning of the drug: an ink frame, its header, the line
    const bx = 1236, by = 70, bw = 620;
    c.fillStyle = P.paper; c.fillRect(bx, by, bw, 300);
    c.lineWidth = 12; c.strokeStyle = P.ink; c.strokeRect(bx, by, bw, 300);
    c.fillStyle = P.ink; c.fillRect(bx, by, bw, 66);
    label(c, '警告 // BOXED WARNING', bx + 24, by + 46, { size: 34, font: 'mono', color: P.green });
    label(c, '感動物に届きます。', bx + 24, by + 128, { size: 44, font: 'gothic', weight: 900 });
    label(c, '投与後、泣ける動画は効きません。', bx + 24, by + 186, { size: 30, font: 'gothic', weight: 700 });
    label(c, '副作用：損の表示が消失（得のみ）', bx + 24, by + 236, { size: 30, font: 'gothic', weight: 700, color: P.red });
    label(c, 'Dr.KIDORI rev.∞', bx + bw - 22, by + 280, { size: 22, font: 'mono', align: 'right', color: tone(0.4) });

    this.teto(c, 1, t, this.stand(-2.6, 3.4));
    strip(c, L[33]!, t, { color: P.paper, top: 930, base: 1030, size: 74 });
  }

  // ---------- 3. 割った: the capsule splits in mid-air ----------

  private split(c: CanvasRenderingContext2D, t: number) {
    const L = this.L, w = this.w, th = hold(t, 24);
    this.show(2);
    w.look = { ...LOOKS.theater, bg: C.red, fog: null, keyI: 2.8, hemi: 1.0 };
    w.key.position.set(-6, 14, 10);
    const a1 = Math.max(0, t - this.tHalf), a2 = Math.max(0, t - this.tQuarter);
    // it spun (回った) and flew up; the first 割った parts the halves, the second parts each half in two
    const cy = 8.2;
    this.pivot.position.set(0, cy, -4);
    this.pivot.rotation.set(0.25, 0, 0.42 + 0.6 * a1);
    this.capsule.position.set(0, 0, 0);
    this.capsule.rotation.set(0, -0.8 + 0.8 * a1, 0);
    const part = 1.0 + 2.6 * Math.min(a1, 0.5), q = 0.3 + 6.5 * Math.min(a2, 0.25);
    for (const qq of this.quarters) {
      const sy = qq.top ? 1 : -1, sz = qq.front ? 1 : -1;
      qq.g.position.set(0.4 * sy * q, sy * part, sz * q);
      qq.g.rotation.set(sz * 0.5 * a2 * 4, 0, sy * sz * 0.3 * Math.min(1, a2 * 6));
    }
    // the pellets: two bursts from the seam, falling under gravity, the first wave already on the floor
    const rr = rnd(77), d = this.dummy;
    const put = (mesh: THREE.InstancedMesh, i: number) => {
      const wave2 = i % 2 === 1, age = wave2 ? a2 : a1;
      const az = rr() * Math.PI * 2, up = rr() * 2 - 0.6, sp = 6 + 10 * rr();
      let x = Math.cos(az) * sp * age, z = Math.sin(az) * sp * age * 0.8 - 4, y = cy + up * sp * age * 0.6 - freeFall(age, 9.8);
      if (y < 0.2) { y = 0.2; x = Math.cos(az) * (5 + 9 * rr()); z = -4 + Math.sin(az) * (4 + 7 * rr()); }
      d.position.set(x, y, z);
      d.rotation.set(rr() * 6.3, rr() * 6.3, rr() * 6.3 + age * 8);
      d.scale.setScalar(0.8 + 0.7 * rr());
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    };
    for (let i = 0; i < PELLETS; i++) put(this.pelW, i);
    for (let i = 0; i < PELLETS / 4; i++) put(this.pelR, i);
    this.pelW.instanceMatrix.needsUpdate = this.pelR.instanceMatrix.needsUpdate = true;
    this.aim(56, [1.8, 0.35, 16], [0, 7.4, -4], 0.12);
    this.r.draw(w, this.rt3d, { t });

    // the impact at the cut: ink speed lines round the frame, a paper star, a red slash along the new cut
    const [ix, iy] = this.px(0, cy, -4);
    c.save();
    c.strokeStyle = P.ink;
    const sr = rnd(9);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + sr() * 0.08, r0 = 640 + 160 * sr();
      c.lineWidth = 4 + 10 * sr();
      c.beginPath(); c.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); c.lineTo(ix + Math.cos(a) * 2400, iy + Math.sin(a) * 2400); c.stroke();
    }
    c.restore();
    const age = th - this.tQuarter;
    burst(c, Math.round(ix), Math.round(iy), 90 + 90 * Math.max(0, 1 - age / 0.2), { n: 12, inner: 0.38, seed: 5, fill: P.paper, edge: P.ink });
    c.save(); c.translate(Math.round(ix), Math.round(iy)); c.rotate(-0.9);
    c.fillStyle = P.ink; c.beginPath(); polyline(c, [[0, -340], [10, 0], [0, 340], [-10, 0]]); c.fill();
    c.restore();

    // 割った twice: the first hit as a ghost, the second as it lands
    kanji(c, '割った', 1500, 260, 230, { color: tone(0.78), shade: null, font: 'gothic', rot: 0.08 });
    kanji(c, '割った', 1480, 290, 270, { color: P.paper, shade: P.ink, depth: 14, font: 'gothic', rot: -0.1 });
    gloss(c, L[37]!, t, 1260, 380, { size: 40, color: P.ink, face: 'gothic', all: true });
    // the readout of the split, at the top left
    c.fillStyle = P.ink; c.fillRect(56, 56, 560, 136);
    label(c, '損得 分離 ── 2 / 4', 80, 104, { size: 34, font: 'mono', color: P.paper });
    label(c, '損  0.0%   得 100.0%', 80, 162, { size: 40, font: 'mono', color: P.paper });

    this.teto(c, 2, t, this.stand(-1.6, 6.8));
  }
}

// ---------- textures ----------

/** The label round a bottle (2048 x 640, wrapped once round it): its face at u = 0.25 looks into the corridor. */
function bottleLabel(name: string, en: string, seed: number): THREE.CanvasTexture {
  return canvasTexture(2048, 640, (c) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, 2048, 640);
    const cx = 512;
    c.fillStyle = P.ink; c.fillRect(0, 0, 2048, 70); c.fillRect(0, 570, 2048, 70);
    label(c, 'Rx ONLY // Dr.KIDORI PHARMA // 平均への回帰', 40, 50, { size: 40, font: 'mono', color: P.paper });
    label(c, name, cx, 330, { size: 210, font: 'gothic', weight: 900, align: 'center', color: seed % 2 ? P.ink : P.red });
    label(c, en, cx, 440, { size: 64, font: 'mono', align: 'center' });
    c.fillStyle = P.red; c.fillRect(cx - 420, 470, 840, 60);
    label(c, '個性を μ に整えます', cx, 516, { size: 46, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    // the barcode at the side
    const r = rnd(seed + 11);
    for (let x = 1100; x < 1500; x += 6 + Math.floor(r() * 10)) { c.fillStyle = P.ink; c.fillRect(x, 160, 3 + Math.floor(r() * 6), 300); }
  }, { anisotropy: 8 });
}

/** The brand strip along the top of a blister pack. */
function packStrip(): THREE.CanvasTexture {
  return canvasTexture(2048, 136, (c) => {
    c.fillStyle = P.red; c.fillRect(0, 0, 2048, 136);
    label(c, '平均化錠 PTP // 1シート 全部 // 押し出してお飲みください', 40, 92, { size: 62, font: 'gothic', weight: 900, color: P.paper });
  }, { anisotropy: 8 });
}

/** The foil of a cell: crinkled grey foil, a torn rim, its glyph monumental in red. */
function foilTexture(glyph: string): THREE.CanvasTexture {
  return canvasTexture(480, 560, (c) => {
    c.fillStyle = tone(0.88); c.fillRect(0, 0, 480, 560);
    const r = rnd(glyph.charCodeAt(0) || 3);
    c.strokeStyle = tone(0.62); c.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      c.beginPath(); c.moveTo(r() * 480, r() * 560); c.lineTo(r() * 480, r() * 560); c.stroke();
    }
    if (glyph) {
      label(c, glyph, 240, 400, { size: 370, font: 'gothic', weight: 900, align: 'center', color: P.red });
      // the torn rim of the foil the pill went through
      c.strokeStyle = P.ink; c.lineWidth = 14; c.beginPath();
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2, k = i % 2 ? 0.9 : 1;
        c.lineTo(240 + Math.cos(a) * 214 * k, 280 + Math.sin(a) * 262 * k);
      }
      c.stroke();
    } else {
      label(c, 'μ', 240, 330, { size: 120, font: 'mincho', weight: 900, align: 'center', color: tone(0.7) });
    }
  }, { anisotropy: 8 });
}

/** The skin of a half of the giant capsule (one quarter: half its round, from the seam to its tip). 損 crimson on
 *  top, 得 bone below; the straight part takes 55% of the profile, next to the seam. */
function capsuleSkin(top: boolean): THREE.CanvasTexture {
  return canvasTexture(1024, 1024, (c) => {
    c.fillStyle = top ? P.red : P.paper; c.fillRect(0, 0, 1024, 1024);
    // the seam band; the glyph on the straight part
    const seamY = top ? 1024 - 40 : 0, gy = top ? 900 : 470;
    c.fillStyle = P.ink; c.fillRect(0, seamY, 1024, 40);
    label(c, top ? '損' : '得', 512, gy, { size: 400, font: 'gothic', weight: 900, align: 'center', color: top ? P.paper : P.ink });
    label(c, top ? 'LOSS // 非表示' : 'PROFIT // 500mg', 512, top ? 530 : 540, { size: 44, font: 'mono', align: 'center', color: top ? P.paper : P.red });
  }, { anisotropy: 8 });
}

/** The cut face of the capsule: packed 得 pellets on ink. */
function cutTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = P.ink; c.fillRect(0, 0, 512, 512);
    const r = rnd(5);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < 0.2 ? P.red : P.paper;
      c.beginPath(); c.ellipse(r() * 512, r() * 512, 14, 24, r() * 3, 0, Math.PI * 2); c.fill();
    }
  });
}

/** A small capsule pill (its axis along y, centred): a red half and a bone half. */
function smallPill(red: THREE.Material, bone: THREE.Material, R: number, L: number): THREE.Group {
  const g = new THREE.Group();
  for (const top of [true, false]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L / 2, 32), top ? red : bone);
    cyl.position.y = ((top ? 1 : -1) * L) / 4;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2), top ? red : bone);
    cap.position.y = ((top ? 1 : -1) * L) / 2;
    g.add(cyl, cap);
  }
  return g;
}
