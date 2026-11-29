// Proof board of Teto (`CAST` of `_cast.ts`, Teto of `@pve/characters`), printed clean (no print look).
// `pve board video/scenes/teto-proof-board.ts -p igaku --at a,b,.. --sheet out.png`. Board times 0..0.5 draw her on the GPU
// (`DRAWER` of `_cast.ts`, as the plates draw her), 0.5..1 the same pages with Canvas2D. The page time u = (time mod 0.5) * 2:
//   u 0.00..0.10  turnaround: the figure and the head at nine turns, back to back through the side and the front
//   u 0.10..0.30  the ten acting poses; the time is the phase of their motion (one loop per 1.41 s)
//   u 0.30..0.45  motion: a hop with squash and stretch, and a dash that brakes; each strip is one figure at
//                 successive times, so the springs show their lag (drills, ahoge, skirt, tail, straps)
//   u 0.45..0.65  variants: the twenty genera of `GENERA` (`@pve/characters/teto/genes`), sub-variant 0..3 for each 0.05 of u
//   u 0.65..0.75  drills: the head and the two helix drills close up at eight turns
//   u 0.75..1.00  turntable: one turn a 0.25 of u, figure and head
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { P, label, print2d, type Print2D } from './_print2d';
import { ACTS, CAST, DRAWER, GENERA, act, express, variantAt, type CastPose } from './_cast';

function boxed(c: CanvasRenderingContext2D, box: [number, number, number, number], fn: () => void) {
  c.save();
  c.beginPath();
  c.rect(...box);
  c.clip();
  fn();
  c.restore();
}

/** A hop in place (0.7 s): crouch, take off, hang, land with a squash. */
function hop(t: number): { dy: number; pose: CastPose } {
  const u = (((t / 0.7) % 1) + 1) % 1;
  const air = u > 0.2 && u < 0.75 ? (u - 0.2) / 0.55 : -1;
  const h = air >= 0 ? 200 * 4 * air * (1 - air) : 0;
  const land = u >= 0.75 ? (u - 0.75) / 0.25 : u < 0.2 ? 1 + u / 0.2 : 2;
  const sq = air >= 0 ? 1 + 0.12 * Math.sin(air * Math.PI) * (1 - air) : land <= 1 ? 1 - 0.2 * Math.exp(-land * 3) * Math.cos(land * 7) : 1 - 0.12 * Math.sin((land - 1) * Math.PI);
  const crouch = air >= 0 ? 0 : land <= 1 ? 60 * Math.exp(-land * 3) : 50 * Math.sin((land - 1) * Math.PI);
  return {
    dy: -h,
    pose: {
      yaw: 0.3, squash: sq, hip: [0, crouch, 0], footR: [-10, air >= 0 ? -40 * Math.sin(air * Math.PI) : 0], footL: [10, air >= 0 ? -60 * Math.sin(air * Math.PI) : 0],
      armR: air >= 0 ? 1.6 : 0.2, armL: air >= 0 ? 1.6 : 0.2, elbowR: 0.3, elbowL: 0.3, eyes: air >= 0 ? 'happy' : 'open', mouth: air >= 0 ? 'open' : 'flat',
    },
  };
}

export default class TetoProof extends Scene {
  p!: Print2D;

  override async init() {
    this.p = await print2d(this.ctx);
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    // the Canvas2D half takes the song time of the GPU half, so both draw the same poses
    const gpu = f.lt < 0.5;
    const c = this.p.begin(), t = f.t - (gpu ? 0 : 0.5), lt = (f.lt % 0.5) * 2;
    this.p.gpu = gpu;
    const title = (s: string) => label(c, `${s}   [${gpu ? 'GPU' : 'Canvas2D'}]`, 30, 40, { size: 28, font: 'gothic', weight: 900 });
    if (lt < 0.1) {
      title('TURNAROUND  yaw -2 (back) .. 0 (front) .. +2 (back)');
      const yaws = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
      yaws.forEach((yaw, i) => {
        const x = 110 + i * 212;
        DRAWER.draw(c, x, 540, 0.43, { yaw, breath: 0.5 });
        label(c, yaw.toFixed(1), x, 590, { size: 26, font: 'mono', align: 'center' });
        boxed(c, [x - 104, 620, 208, 450], () => DRAWER.draw(c, x, 620 + 1080 * 1.35 - 120, 1.35, { yaw, breath: 0.5 }));
      });
    } else if (lt < 0.3) {
      title(`ACTING  ${ACTS.join(' / ')}`);
      // the page spans one loop of the acts (1.41 s) over page times 0.1 .. 0.3
      const ta = t + (lt - 0.1) * 7.05;
      ACTS.forEach((name, i) => {
        const x = 192 + (i % 5) * 384, y = i < 5 ? 520 : 1060;
        const at = (u: number) => ({ x, y, scale: 0.4, pose: act(CAST, name, u) });
        DRAWER.draw(c, x, y, 0.4, act(CAST, name, ta), { t: ta, at });
        label(c, name, x - 180, y - 400, { size: 28, font: 'mono' });
      });
    } else if (lt < 0.45) {
      title('MOTION  hop (squash and stretch) / dash and brake (spring lag: drills, ahoge, skirt, tail, straps)');
      // the hop: one figure per 0.09 s, moving right at 300 units/s
      for (let k = 0; k < 8; k++) {
        const tk = t + k * 0.09, x0 = 130 + k * 236;
        const at = (u: number) => {
          const h = hop(u);
          return { x: x0 + 0.36 * 300 * (u - tk), y: 480 + h.dy * 0.36, scale: 0.36, pose: h.pose };
        };
        const a = at(tk);
        DRAWER.draw(c, a.x, a.y, a.scale, a.pose, { t: tk, at });
      }
      const ts = Math.floor(t) + 0.5;
      [-0.06, 0.08, 0.16, 0.26, 0.4, 0.8].forEach((dt, k) => {
        const tk = ts + dt, x0 = 170 + k * 316, sc = 0.5;
        const at = (u: number) => {
          const run = Math.max(0, ts - u);
          const pose = act(CAST, 'walk', Math.min(u, ts), 0.6);
          return { x: x0 - sc * 1400 * run, y: 1050, scale: sc, pose: { ...pose, yaw: 0.8, pitch: u < ts ? 0.25 : -0.1 * Math.exp(-(u - ts) * 4) } };
        };
        const a = at(tk);
        DRAWER.draw(c, a.x, a.y, a.scale, a.pose, { t: tk, at });
        label(c, `${dt >= 0 ? '+' : ''}${dt.toFixed(2)}s`, x0, 1072, { size: 22, font: 'mono', align: 'center' });
      });
    } else if (lt < 0.65) {
      const beat = Math.min(3, Math.floor((lt - 0.45) / 0.05));
      title(`VARIANTS  the twenty genera, sub-variant ${beat}`);
      Object.keys(GENERA).forEach((id, i) => {
        const x = 96 + (i % 10) * 192, y = i < 10 ? 520 : 1060;
        const g = express(variantAt(id, beat), { turn: Math.sin(t * 3), snap: 0.5 + 0.5 * Math.sin(t * 5) });
        const pose = (u: number): CastPose => {
          const b = act(CAST, id === 'tagame' ? 'crouch' : id === 'bonnou' ? 'victory' : id === 'donki' ? 'slam' : 'walk', u, 0.35);
          return { ...b, ...g, eyes: g.eyes, mouth: g.mouth, drillL: { ...b.drillL, ...g.drillL }, drillR: { ...b.drillR, ...g.drillR } };
        };
        DRAWER.draw(c, x, y, 0.3, pose(t), { t, at: (u) => ({ x, y, scale: 0.3, pose: pose(u) }) });
        label(c, GENERA[id]!.name, x - 90, y - 440, { size: 22, font: 'mono' });
      });
    } else if (lt < 0.75) {
      title('DRILLS  close up, yaw -1.5 .. +2 (back)');
      [-1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].forEach((yaw, i) => {
        const x = 240 + (i % 4) * 480, y = i < 4 ? 70 : 575, sc = 1.25;
        boxed(c, [x - 236, y, 472, 495], () => DRAWER.draw(c, x, y + 1160 * sc - 120, sc, { yaw, breath: 0.5 }));
        label(c, yaw.toFixed(1), x - 220, y + 480, { size: 24, font: 'mono' });
      });
    } else {
      title('TURNTABLE');
      const yawAt = (u: number) => -2 + ((((u - 0.75) / 0.25) % 1) + 1) % 1 * 4;
      const pose = (u: number): CastPose => ({ ...act(CAST, 'idle', u, yawAt(u)), yaw: yawAt(u), hip: [0, 0], footR: [0, 0], footL: [0, 0], armR: 0, armL: 0, elbowR: 0, elbowL: 0, body: 0, head: 0 });
      DRAWER.draw(c, 520, 1060, 0.95, pose(lt), { t: lt, at: (u) => ({ x: 520, y: 1060, scale: 0.95, pose: pose(u) }) });
      boxed(c, [1000, 80, 900, 980], () => DRAWER.draw(c, 1450, 560 + 890 * 2.9 - 30, 2.9, pose(lt)));
      label(c, `yaw ${yawAt(lt).toFixed(2)}`, 1020, 1050, { size: 28, font: 'mono', color: P.ink });
    }
    this.p.gpu = false;
    this.p.print(out, t, { clean: true });
    return { ...NO_FILM_POST };
  }
}
