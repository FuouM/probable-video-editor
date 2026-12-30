// Plate 7 · Outro (116.112 .. 120.353): the Black Box blows up behind her. She does not look.
// The outro counts its own beats from its start (beat 0 = b83.1). The blast starts one beat early, in the `pre` of
// over_outro.ts on the last beat of chorus 2.
//   116.11  b83.1  beat 0: the box blows up. Its panels and pieces blast cleanly out of frame, smoke & sparks rise
//   116.46  b83.2  the scream sfx (to b84.3 first half): the smoke burns off, the blast wind whips her drills and skirt
//           and holds while the scream holds. She does not flinch
//   118.40  b84.3 second half  the sweep-up sfx: the title lockup (イガク / 重音テト) rises where the box was, she turns
//           to us
//   118.93  b85.1  beat 8: the sound ends. The title lands with her peace sign
//   119.0   the iris closes cleanly onto her smiling face. Its ink has no grain
//   119.9   pure ink, no grain, to the end: frame 0 (exact loop seam)
import * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { canvasTexture, makeRT } from '@pve/engine/gl';
import { lerp, rnd, smooth, springImpulse } from '@pve/engine/util';
import { H, P, Plate, W, hold, label, tone, type Pt } from './_print2d';
import { burst, circle, polyline } from '@pve/engine/draw2d';
import { LOOKS, rig, type Rig, type World } from './_rig3d';
import { ease, easeIn, pose, tetoAt } from './_kit';
import { kanji } from './_type2d';
import { blackBox } from './_blackbox';
import { BEAT } from './_time';
import { CAST, type CastPose } from './_cast';

/** Fill everything outside a circle (an iris that closes on a point). */
function iris(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  c.save();
  c.beginPath();
  c.rect(0, 0, 1920, 1080);
  c.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2, true);
  c.fillStyle = color;
  c.fill('evenodd');
  c.restore();
}

/** Print smoke: lobes (x, y, radius in px) with one ink outline around all of them, filled with pale dots. */
function puffs(c: CanvasRenderingContext2D, lobes: readonly [number, number, number][]) {
  const pat = CAST.style.dots(c, 1);
  c.lineWidth = 14; c.strokeStyle = P.ink;
  for (const [x, y, lr] of lobes) { circle(c, x, y, lr); c.stroke(); }
  for (const [x, y, lr] of lobes) { circle(c, x, y, lr); c.fillStyle = tone(0.92); c.fill(); c.fillStyle = pat; c.fill(); }
}

const T_DARK = 119.9;
/** The beat of the blast, of the end of the scream (the sweep up starts), of the title (the sound ends) and of the iris. */
const BLAST = 0, SWEEP = 5.5, TITLE = 8, IRIS = 8.3;
/** The Black Box (m): its middle on the floor, its width, height and depth. */
const BOX = { x: 2.5, y: -1.2, z: -5, w: 4.4, h: 5.8, d: 2.4 };

/** The face of the Black Box as a picture. */
function faceTexture(): THREE.CanvasTexture {
  return canvasTexture(880, 1160, (c) => {
    c.fillStyle = P.ink; c.fillRect(0, 0, 880, 1160);
    blackBox(c, 20, 20, 840, 1120, { sub: '過負荷 // OVERLOAD', t: 0, hist: [0.9, 0.95, 0.85, 1] });
  }, { anisotropy: 8 });
}

/** A solid of the box that flies: where it starts, the way it goes (m/s), how it turns, and the time after the blast
 *  when it has left the frame (it shows until then). */
interface Piece { o: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; spin: THREE.Vector3; exit: number }

/** The camera: its place (m) and the point it looks at, once it settles after the blast. */
const CAM = { y: 2.8, z: 9.0, aimY: 1.6 };
/** Gravity on the flying pieces (m/s²). */
const FALL = 9.5;

/** Where piece `k` is (box units) `q` s after the blast. */
function flyAt(k: Piece, q: number, v: THREE.Vector3): THREE.Vector3 {
  return v.set(k.p.x + k.v.x * q, k.p.y + k.v.y * q - FALL * q * q, k.p.z + k.v.z * q);
}

/** The floor where the box stood, as the floor of verse 1's 埋まった but in the world: a tiled slab with a dark front
 *  face, and the crater the blast left in it (a jagged hole with a wall and a floor, broken plates tilted up at its rim,
 *  rubble). It is in the world, so the flying pieces pass in front of it. In box units (m), its top at y 0. */
function ground(m: Rig['mat']): THREE.Group {
  const g = new THREE.Group(), x0 = -3.2, x1 = 6, z0 = -2.2, z1 = 2.4, thick = 0.35, deep = 0.55;
  // the crater's rim: a jagged ring (x, z)
  const r = rnd(88), N = 26, rim: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, jag = 0.86 + r() * 0.28;
    rim.push([Math.cos(a) * 2.0 * jag, Math.sin(a) * 1.5 * jag]);
  }
  // the top with the hole (a shape in x, -z: it lies flat after a turn of -90 degrees about x)
  const top = new THREE.Shape([new THREE.Vector2(x0, -z1), new THREE.Vector2(x1, -z1), new THREE.Vector2(x1, -z0), new THREE.Vector2(x0, -z0)]);
  top.holes.push(new THREE.Path(rim.map(([x, z]) => new THREE.Vector2(x, -z))));
  const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => {
    const o = new THREE.Mesh(geo, mat);
    o.rotation.x = -Math.PI / 2;
    o.position.y = y;
    g.add(o);
  };
  flat(new THREE.ShapeGeometry(top), m.tile, 0);
  // the hole prints as solid ink and its wall as verse 1's grey concrete: unlit, so no light turns them to a screen
  flat(new THREE.ShapeGeometry(new THREE.Shape(rim.map(([x, z]) => new THREE.Vector2(x, -z)))), new THREE.MeshBasicMaterial({ color: 0x000000 }), -deep);
  // the wall of the hole
  const wall: number[] = [];
  for (let i = 0; i < N; i++) {
    const [ax, az] = rim[i]!, [bx, bz] = rim[(i + 1) % N]!;
    wall.push(ax, 0, az, bx, 0, bz, bx, -deep, bz, ax, 0, az, bx, -deep, bz, ax, -deep, az);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
  wg.computeVertexNormals();
  const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.32, 0.32), side: THREE.DoubleSide });
  g.add(new THREE.Mesh(wg, wm));
  // the dark front face of the slab
  const face = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, thick), m.black);
  face.position.set((x0 + x1) / 2, -thick / 2, z1);
  g.add(face);
  // plates of the broken floor tilted up at the rim: the inner edge lifts over the hole
  const plate = new THREE.BoxGeometry(1, 0.08, 0.5);
  for (const i of [1, 4, 8, 11, 15, 21]) {
    const [ax, az] = rim[i]!, [bx, bz] = rim[i + 1]!, mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az);
    const p = new THREE.Group(), o = new THREE.Mesh(plate, m.tile);
    p.position.set(mx, 0, mz);
    p.rotation.y = Math.atan2(-(bz - az), bx - ax);
    // which way of the plate's own z is out of the hole
    const zx = -(bz - az) / len, zz = (bx - ax) / len, s = zx * mx + zz * mz > 0 ? 1 : -1;
    o.scale.x = len * 1.05;
    o.position.z = s * 0.22;
    o.rotation.x = s * 0.4;
    p.add(o);
    g.add(p);
  }
  // rubble round the rim
  const chunk = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 9; i++) {
    const [rx, rz] = rim[(i * 3) % N]!, out = 1.12 + r() * 0.25;
    const o = new THREE.Mesh(chunk, i % 3 === 0 ? m.tileDark : m.white);
    o.scale.set(0.09 + r() * 0.1, 0.06 + r() * 0.06, 0.08 + r() * 0.1);
    o.position.set(rx * out, 0.04, rz * out);
    o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28);
    g.add(o);
  }
  return g;
}

export default class Outro extends Plate {
  private r!: Rig;
  private w!: World;
  private rt3d = this.own(makeRT(W, H));
  private v3 = new THREE.Vector3();
  private box = new THREE.Group();
  private core!: THREE.Mesh;
  /** The floor and the crater of the blast (`ground`). */
  private crater = new THREE.Group();
  private panels: Piece[] = [];
  private shards: Piece[] = [];

  protected override async setup() {
    this.r = await rig(this.ctx);
    const m = this.r.mat, w = (this.w = this.r.world());
    w.look = { ...LOOKS.theater, fog: null };
    const { w: bw, h: bh, d: bd } = BOX, T = 0.14;
    this.box.position.set(BOX.x, BOX.y, BOX.z);
    const front = new THREE.MeshBasicMaterial({ map: faceTexture() });
    // the five panels of the box (fast enough to clear the whole frame cleanly before the title lands on beat 6)
    const panel = (geo: THREE.BoxGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
      const o = new THREE.Mesh(geo, mat);
      this.panels.push({ o, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), spin: new THREE.Vector3(vy * 0.45 + 1.4, vx * 0.55, vz * 0.35 + vx * 0.3), exit: 0 });
      this.box.add(o);
    };
    // the front panel flies off to the right, away from her: the 3D world is under the sheet, so a piece that came at
    // the camera across her would pass behind her
    panel(new THREE.BoxGeometry(bw, bh, T), [m.black, m.black, m.black, m.black, front, m.black], 0, bh / 2, bd / 2, 7, 9, 5);
    panel(new THREE.BoxGeometry(bw, bh, T), m.black, 0, bh / 2, -bd / 2, 2.2, 6.5, -13);
    panel(new THREE.BoxGeometry(T, bh, bd), m.black, -bw / 2, bh / 2, 0, -14, 7.5, 2);
    panel(new THREE.BoxGeometry(T, bh, bd), m.black, bw / 2, bh / 2, 0, 15, 8.5, 2.5);
    panel(new THREE.BoxGeometry(bw, T, bd), m.black, 0, bh, 0, 1.4, 18, 2);
    this.core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), m.red);
    this.core.position.set(0, bh / 2, 0);
    this.box.add(this.core);
    this.crater = ground(m);
    this.box.add(this.crater);
    // 96 sharp debris shards blasting outward
    const geo = new THREE.TetrahedronGeometry(1, 0), r = rnd(5), mats = [m.black, m.black, m.red, m.white];
    for (let i = 0; i < 96; i++) {
      const o = new THREE.Mesh(geo, mats[i % 4]!), an = r() * Math.PI * 2, up = r() * 2 - 0.35, sp = 6 + r() * 14;
      o.scale.setScalar(0.12 + r() * 0.32);
      this.shards.push({
        o, p: new THREE.Vector3((r() - 0.5) * bw * 0.6, bh * (0.25 + r() * 0.55), (r() - 0.5) * bd * 0.6),
        v: new THREE.Vector3(Math.cos(an) * sp, up * sp * 0.75 + 4, Math.sin(an) * sp * 0.8 + 2.5), spin: new THREE.Vector3(r() * 10, r() * 10, r() * 10), exit: 0,
      });
      this.box.add(o);
    }
    w.scene.add(this.box);
    // each piece shows until it has left the frame (seen from the settled camera), so none vanishes in view
    w.cam.fov = 30;
    w.aim({ x: 0, y: CAM.y, z: CAM.z }, { x: 0, y: CAM.aimY, z: 0 });
    w.cam.updateProjectionMatrix();
    w.cam.updateMatrixWorld();
    this.box.updateMatrixWorld(true);
    const tan = Math.tan(THREE.MathUtils.degToRad(w.cam.fov / 2)), asp = W / H, p = new THREE.Vector3(), e = new THREE.Vector3();
    for (const k of [...this.panels, ...this.shards]) {
      k.o.geometry.computeBoundingSphere();
      const rad = k.o.geometry.boundingSphere!.radius * Math.max(k.o.scale.x, k.o.scale.y, k.o.scale.z);
      k.exit = 6;
      for (let q = 0; q < 6; q += 1 / 60) {
        this.box.localToWorld(flyAt(k, q, p));
        const depth = -e.copy(p).applyMatrix4(w.cam.matrixWorldInverse).z;
        if (depth < 0.2) { k.exit = q; break; }
        const n = p.project(w.cam), rn = rad / (depth * tan);
        if (n.y + rn < -1 || n.y - rn > 1 || n.x + rn / asp < -1 || n.x - rn / asp > 1) { k.exit = q; break; }
      }
    }
  }

  /** A point of the box in sheet px, after the draw of this frame. */
  private px(x: number, y: number, z: number): Pt {
    const v = this.box.localToWorld(this.v3.set(x, y, z)).project(this.w.cam);
    return [Math.round((0.5 + v.x * 0.5) * W), Math.round((0.5 - v.y * 0.5) * H)];
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    if (t >= T_DARK) {
      // ink with no grain (the iris left none), and frame 0 (exact loop seam with intro)
      this.p.print(out, t, { ground: 'ink', grain: 0 });
      return NO_FILM_POST;
    }
    const a = this.ctx.audio, w = this.w, t0 = this.ctx.start, th = hold(t, 24);
    const beat = (u: number) => (u - t0) / BEAT, b = beat(t), bh = beat(th);
    const age = (b - BLAST) * BEAT, ageH = (bh - BLAST) * BEAT, blown = age >= 0;

    this.box.position.set(BOX.x, BOX.y, BOX.z);
    const fly = (k: Piece, on: boolean) => {
      const q = Math.max(0, age);
      k.o.visible = on && q < k.exit;
      if (!k.o.visible) return;
      flyAt(k, q, k.o.position);
      k.o.rotation.set(k.spin.x * q, k.spin.y * q, k.spin.z * q);
    };
    for (const k of this.panels) fly(k, true);
    for (const k of this.shards) fly(k, blown);
    this.core.visible = age < 0.14;
    this.core.scale.setScalar(1.4 + 34 * Math.max(0, age));

    // sharp recoil on the blast, then a steady settle
    const jolt = blown && age < 0.36 ? Math.sin(age * 85) * 0.16 * (1 - age / 0.36) : 0;
    const camZ = lerp(8.5, CAM.z, ease(age / 0.45));
    w.cam.fov = 30;
    w.aim({ x: jolt * 0.8, y: CAM.y + jolt, z: camZ }, { x: 0, y: CAM.aimY, z: 0 });
    this.r.draw(w, this.rt3d, { t });
    const [bx, by] = this.px(0, BOX.h / 2, 0);

    // subtle technical corner registration marks
    {
      c.strokeStyle = tone(0.75); c.lineWidth = 2;
      for (const [cx, cy, dx, dy] of [[44, 34, 24, 24], [W - 44, 34, -24, 24], [44, H - 34, 24, -24], [W - 44, H - 34, -24, -24]] as const) {
        c.beginPath(); c.moveTo(cx + dx, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + dy); c.stroke();
      }
    }

    if (blown) {
      // expanding shockwave rings & radial blast speed lines on the explosion
      if (age < 0.42) {
        const u = age / 0.42;
        c.strokeStyle = P.red; c.lineWidth = Math.max(2, Math.round(28 * (1 - u)));
        circle(c, bx, by, Math.round(140 + 1450 * ease(u))); c.stroke();
        c.strokeStyle = P.ink; c.lineWidth = Math.max(2, Math.round(14 * (1 - u)));
        circle(c, bx, by, Math.round(90 + 1150 * ease(u))); c.stroke();
        // radial manga blast speed lines
        const rL = rnd(31);
        c.strokeStyle = P.ink; c.lineWidth = Math.max(2, Math.round(6 * (1 - u)));
        c.beginPath();
        for (let k = 0; k < 22; k++) {
          const ang = (k / 22) * Math.PI * 2 + (rL() - 0.5) * 0.14;
          const r0 = 240 + 700 * ease(u), r1 = r0 + 260 + rL() * 280;
          c.moveTo(bx + Math.cos(ang) * r0, by + Math.sin(ang) * r0);
          c.lineTo(bx + Math.cos(ang) * r1, by + Math.sin(ang) * r1);
        }
        c.stroke();
      }
      // layered print smoke puffs (billow up while the scream holds and burn off before the sweep up)
      const r = rnd(17);
      const lobes: [number, number, number][] = [];
      for (let i = 0; i < 11; i++) {
        const dx = (r() - 0.5) * 760, sp = 140 + r() * 220, sz = 0.65 + r() * 0.65, late = r() * 0.22, q = age - late;
        const fade = 1 - smooth((q - 1.2) / 0.7);
        const rad = (34 + 125 * ease(q / 0.45)) * sz * fade;
        for (let j = 0; j < 5; j++) {
          const an = j * 1.26 + i, off = j ? 0.72 : 0, lr = rad * (j ? 0.55 + 0.25 * r() : 1);
          if (q > 0 && lr > 10) {
            lobes.push([
              Math.round(bx + dx * (0.35 + 0.65 * ease(q / 0.45)) + Math.cos(an) * rad * off),
              Math.round(by + 150 - sp * q - 170 * ease(q / 0.35) + Math.sin(an) * rad * off * 0.7),
              Math.round(lr),
            ]);
          }
        }
      }
      if (lobes.length) puffs(c, lobes);
      // rising red/ink spark diamonds
      if (age < 1.1) {
        const rS = rnd(53);
        for (let i = 0; i < 18; i++) {
          const sx = bx + (rS() - 0.5) * 900 * ease(age / 0.5), sy = by + 180 - (240 + rS() * 480) * age;
          const sz = Math.round((8 + rS() * 12) * (1 - age / 1.1));
          if (sz <= 1) continue;
          c.fillStyle = i % 2 === 0 ? P.red : P.ink;
          c.beginPath(); polyline(c, [[sx, sy - sz], [sx + sz * 0.5, sy], [sx, sy + sz], [sx - sz * 0.5, sy]]); c.fill();
        }
      }
      if (ageH < 0.16) burst(c, bx, by, 560 + 780 * (ageH / 0.16), { n: 14, inner: 0.48, seed: 2, fill: P.red });
    }

    // The title lockup rises on the sweep up, where the Black Box used to be, and lands when the sound ends
    if (bh >= SWEEP) {
      const tAge = (bh - TITLE) * BEAT, landed = tAge >= 0;
      const rise = landed ? 0 : 1 - easeIn((bh - SWEEP) / (TITLE - SWEEP));
      const dy = Math.round(880 * rise - (landed ? 32 * springImpulse(tAge, 7, 0.45) : 0));
      if (landed && tAge < 0.14) burst(c, 1340, 500 + dy, 320 + 260 * (tAge / 0.14), { n: 10, inner: 0.45, seed: 61, fill: P.paper, edge: P.ink });
      kanji(c, 'イガク', 1340, 540 + dy, 260, { color: P.ink, shade: P.red, depth: 15, font: 'gothic' });
      if (landed) {
        // crisp divider rule + artist/status lockup
        const ruleW = Math.round(520 * ease(tAge / 0.22));
        c.fillStyle = P.ink; c.fillRect(1340 - ruleW / 2, 588 + dy, ruleW, 6);
      }
      label(c, '重音テト', 1340, 668 + dy, { size: 64, font: 'mincho', weight: 900, align: 'center', color: P.red });
      label(c, 'DIAGNOSIS: COMPLETE // ANOMALY SURVIVED', 1340, 720 + dy, { size: 22, font: 'mono', align: 'center', color: tone(0.35) });
    }

    // She stands in front and does not look back. The blast wind whips her drills and skirt while the scream holds and
    // she stays cool. On the sweep up she turns to face us, and the peace sign lands with the title
    // the camera's blast jolt moves her too (she is nearer: more than the box)
    const tx = 600 + Math.round(jolt * 260), ty = 1340 + Math.round(jolt * 340), ts = 1.12;
    const ov = (u: number): CastPose => {
      const bu = beat(u), q = (bu - BLAST) * BEAT, hit = q >= 0 ? Math.exp(-q * 9) : 0;
      const wind = q < 0 ? 0 : (bu < SWEEP ? 1 : Math.exp(-(bu - SWEEP) * BEAT * 4)) * (0.85 + 0.15 * Math.sin(u * 31));
      const us = smooth((bu - SWEEP) / 0.9);
      const peace = smooth((bu - (TITLE - 0.55)) / 0.5);
      return {
        yaw: -0.22 + 0.22 * us, head: 0.06 - 0.1 * us, headYaw: -0.1 * (1 - us), headPitch: -0.06 + 0.05 * hit,
        look: [-0.45 * (1 - us), 0.04],
        eyes: 'half', browTilt: 0.42 - 0.12 * us, browLift: 0.25 + 0.12 * us, mouthForm: 0.92,
        pitch: 0.03 * hit, hip: [-10 * hit, 0], shrug: 0.1 * hit,
        // controlled arms (no random idle flail): left hand confident on hip, right hand pops a cheeky peace sign
        reachL: [54, -560, 22], reachWL: 1, touchL: 1, handL: 'open',
        reachR: [lerp(-78, -118, peace), lerp(-560, -765, peace), lerp(28, 95, peace)], reachWR: 1, armFrontR: true,
        handR: peace > 0.35 ? 'peace' : 'open',
        handHintR: peace > 0.35 ? [0.1, 0.1, 0.98] : undefined,
        drillL: { sway: -0.55 * wind }, drillR: { sway: 0.8 * wind, stretch: 1 + 0.22 * wind }, drillMood: 0.32 * wind,
        skirtSway: -0.95 * wind, strapSway: -0.95 * wind,
      };
    };
    tetoAt(c, t, tx, ty, ts, (u) => pose(a, u, 'idle', ov(u)));

    // She is in the blast: a dust wave rolls along the floor from the box's foot past her legs, and a few big pieces
    // fly toward the camera in front of her
    if (blown) {
      const [fx, fy] = this.px(0, 0, 0), r = rnd(23), lobes: [number, number, number][] = [];
      for (let i = 0; i < 14; i++) {
        const q = age - 0.06 - r() * 0.12, side = i % 3 === 0 ? 1 : -1, reach = 0.25 + r() * 0.95, sz = 0.6 + r() * 0.6;
        if (q <= 0) continue;
        const go = ease(q / 0.55), fade = 1 - smooth((q - 1.1) / 0.75), rad = (40 + 120 * go) * sz * fade;
        if (rad < 10) continue;
        lobes.push([
          Math.round(fx + side * reach * 1500 * go + 40 * q),
          Math.round(fy + 10 + (30 + 150 * reach) * go - 40 * q - rad * 0.35),
          Math.round(rad),
        ]);
      }
      if (lobes.length) puffs(c, lobes);
      if (age < 0.9) {
        const rF = rnd(41);
        for (let i = 0; i < 7; i++) {
          const q = age - rF() * 0.18, an = Math.PI * (0.62 + rF() * 0.7), sp = 1500 + rF() * 1600, spin = (rF() - 0.5) * 18;
          const s = Math.round(14 + 300 * q * q * (0.6 + rF())), red = i % 3 === 1;
          if (q <= 0) continue;
          const x = bx + Math.cos(an) * sp * q, y = by + Math.sin(an) * sp * q * 0.55 + 900 * q * q;
          if (x < -s || x > W + s || y < -s || y > H + s) continue;
          const pts: Pt[] = [0, 2.1, 3.9].map((k, j) => {
            const a2 = k + spin * q, rr = s * (j === 1 ? 0.55 : 1);
            return [Math.round(x + Math.cos(a2) * rr), Math.round(y + Math.sin(a2) * rr * 0.8)];
          });
          c.fillStyle = red ? P.red : P.ink; c.strokeStyle = P.paper; c.lineWidth = 4;
          c.beginPath(); polyline(c, pts); c.closePath(); c.fill(); c.stroke();
        }
      }
    }

    // Iris closes cleanly onto Teto's smiling face. Its ink has no grain: the grain does not cut off at the dark
    const irisR = b >= IRIS ? Math.round(1560 * (1 - easeIn((b - IRIS) / (beat(T_DARK) - IRIS - 0.1)))) : -1;
    if (irisR >= 0) iris(c, tx, 430, irisR, P.ink);
    this.p.print(out, t, { under: this.rt3d.texture, grainIn: irisR >= 0 ? [tx, 430, Math.max(0, irisR)] : undefined });
    return NO_FILM_POST;
  }
}
