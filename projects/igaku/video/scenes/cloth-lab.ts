// A lab board: Teto in one motion under eight settings of her cloth solve, side by side, to judge what a cheaper
// solve costs in the picture. `bun run pve board video/scenes/cloth-lab.ts -p igaku --video <out.mp4> --seconds 14`.
//   the motion   3 s walk, 2 s run, 3 s kick, 2 s crouch, 2 s slam, 2 s of a full turn in the wind
//   a tile       the setting (steps x substeps of the replay, the grids), its cloth work (steps x substeps x the
//                vertices of the skirt and the tail, as a part of the first tile's), and the time of her whole solve with
//                it (`MS`)
// The settings differ only in `TetoPose.clothSolve`: the rest of her solve is the same in every tile.
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Plate, label, tone } from './_print2d';
import { CAST, DRAWER, act, type CastPose } from './_cast';

interface Setting { name: string; steps: number; substeps: number; coarse: boolean }
const S = (name: string, steps: number, substeps: number, coarse = false): Setting => ({ name, steps, substeps, coarse });
/** The first is the solve of the video until November 2026 (a figure that is not small), `14 x 1` the solve of the
 *  video now. `5 x 2` is the crowd's steps (`quickCloth`), the last one a small figure's. */
const SETTINGS: readonly Setting[] = [
  S('10 x 2  (before)', 10, 2), S('8 x 2', 8, 2), S('6 x 2', 6, 2), S('5 x 2  (crowd)', 5, 2),
  S('10 x 1', 10, 1), S('14 x 1  (video)', 14, 1), S('small grids, 10 x 2', 10, 2, true), S('small grids, 8 x 2  (small figure)', 8, 2, true),
];
const COLS = 4, TW = 480, TH = 540, SCALE = 0.44;
/** The length of the motion (s): it starts again after it. */
const LAB_SECONDS = 14;

/** The motion at time u (s into the board). */
function motion(u: number): CastPose {
  const t = ((u % LAB_SECONDS) + LAB_SECONDS) % LAB_SECONDS;
  if (t < 3) return act(CAST, 'walk', t);
  if (t < 5) return act(CAST, 'run', t);
  if (t < 8) return act(CAST, 'kick', t - 5);
  if (t < 10) return act(CAST, 'crouch', t - 8);
  if (t < 12) return act(CAST, 'slam', t - 10);
  // a full turn (yaw 4 is once round), the wind from her right
  const k = (t - 12) / 2;
  return { ...act(CAST, 'idle', t), yaw: 4 * k * k * (3 - 2 * k), wind: { v: [900, -150, 0], phase: t * 9 } };
}

/** The vertices of the skirt and the tail on the full grids and on the grids of a small figure (`clothWear`). */
const VERTS = { full: 24 * 6 + 10 * 9, small: 18 * 5 + 7 * 6 };
const work = (s: Setting) => s.steps * s.substeps * (s.coarse ? VERTS.small : VERTS.full);
/** The mean time of her whole solve (rig, springs, cloth, hands) over the motion with each setting, ms: measured
 *  once in headless Chrome on the development machine (28 times of the motion, the least of two solves each). The
 *  differences are the cloth. Measure again after a change to the solve. */
const MS = [9.3, 8.6, 7.8, 7.4, 7.2, 7.8, 7.5, 7.2];

export default class ClothLab extends Plate {
  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const u = t - this.ctx.start;
    SETTINGS.forEach((s, i) => {
      const x0 = (i % COLS) * TW, y0 = Math.floor(i / COLS) * TH, x = x0 + TW / 2, y = y0 + TH - 26;
      c.fillStyle = tone(0.55);
      c.fillRect(x0, y0, 2, TH);
      c.fillRect(x0, y0, TW, 2);
      label(c, s.name, x0 + 14, y0 + 30, { font: 'gothic', weight: 700, size: 24 });
      const d = MS[i]! - MS[0]!;
      label(c, `cloth work ${Math.round((100 * work(s)) / work(SETTINGS[0]!))} %   solve ${MS[i]!.toFixed(1)} ms${i ? ` (${d.toFixed(1)})` : ''}`, x0 + 14, y0 + 58, { font: 'gothic', weight: 400, size: 20 });
      const at = (v: number): CastPose => ({ ...motion(v), clothSolve: s });
      DRAWER.draw(c, x, y, SCALE, at(u), { t: u, at: (v) => ({ x, y, scale: SCALE, pose: at(v) }) });
    });
    this.p.print(out, t, { grain: 0 });
    return NO_FILM_POST;
  }
}
