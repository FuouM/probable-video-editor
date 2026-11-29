// The 3D spiral drill flood of chorus 1 (`utagatte`) and `over_drills`: one ridged cone mesh with a spiral-striped
// texture, one camera (`aimFlood`), and one deterministic 60 Hz simulation (`floodSim`, run once a page), so the
// same 560 drills drop off the screen across the cut into Interlude.
import * as THREE from 'three';
import { canvasTexture } from '@pve/engine/gl';
import { lerp, rnd } from '@pve/engine/util';
import { P } from './_print2d';
import type { World } from './_rig3d';
import { BEAT } from './_time';

/** The corridor of the chase (m): half its width, its floor and ceiling from the eye, a bay, how fast the camera runs,
 *  the radius of a missile's black mark on the floor. */
export const COR = { WX: 3.2, FY: -1.4, CY: 1.7, D: 4, SPEED: 10, MARK: 0.7 };
/** The flood of drills: how many, how many of them come down from the top at the release, and the steps a second of
 *  its simulation (a rough one: it only has to look right). */
const FLOOD_N = 420;
const FLOOD_TOP = 120;
const FLOOD_HZ = 30;
/** The buckets of the simulation's spatial hash (a power of 2). */
const HASH = 1024;

export interface FloodSim {
  rec: Float32Array;
  born: Int32Array;
}

/** Build the 3D ridged spiral-striped Teto drill InstancedMesh (560 instances). */
export function makeFloodMesh(): THREE.InstancedMesh {
  const prof = [new THREE.Vector2(0.001, -0.82)], ridge = (i: number) => 0.25 * (1 - i / 7);
  for (let i = 5; i >= 0; i--) {
    const r = ridge(i), y = -i * 0.125;
    prof.push(new THREE.Vector2(r * 0.72, y - 0.1), new THREE.Vector2(r, y - 0.05), new THREE.Vector2(r * 0.72, y));
  }
  prof.push(new THREE.Vector2(0.001, 0.02));
  const tex = canvasTexture(512, 512, (g) => {
    g.fillStyle = P.red; g.fillRect(0, 0, 512, 512);
    for (let k = -2; k < 10; k++) {
      const y0 = k * 84;
      g.strokeStyle = P.ink; g.lineWidth = 22;
      g.beginPath(); g.moveTo(0, y0); g.lineTo(512, y0 + 84); g.stroke();
      g.strokeStyle = P.paper; g.lineWidth = 10;
      g.beginPath(); g.moveTo(0, y0 + 22); g.lineTo(512, y0 + 106); g.stroke();
    }
    g.fillStyle = P.ink; g.fillRect(0, 0, 512, 26); g.fillRect(0, 486, 512, 26);
  }, { wrapS: THREE.RepeatWrapping, anisotropy: 8 });
  const mesh = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 12).translate(0, 0.4, 0), new THREE.MeshBasicMaterial({ map: tex }), FLOOD_N);
  mesh.frustumCulled = false;
  return mesh;
}

/** The beat of the flood (0 at ドウヤラ, beat 47.4) on which she trips: the second last beat of bar 49. */
export const TRIP = 7;
/** When the top rows of the pile let go and come down on the lens (s from ドウヤラ): 0.3 beat after she trips. */
const RELEASE = (TRIP + 0.3) * BEAT;
/** How long the drills fall after the fall starts before they are all out of the picture (s). */
const FALL_TAIL = 0.8;
/** The numbers a drill keeps for each step of the simulation: its place (3), the way its tip points (3), its roll. */
const REC = 7;
const SIMS = new Map<string, FloodSim>();

/** The flood (`run`: seconds the corridor has run at ドウヤラ, `fall`: the floor goes, seconds from ドウヤラ),
 *  simulated once a page: chorus 1 and `over_drills` ask for the same one. */
export function floodSim(run: number, fall: number): FloodSim {
  const key = `${run.toFixed(4)}:${fall.toFixed(4)}`;
  let s = SIMS.get(key);
  if (!s) SIMS.set(key, (s = simFlood(run, RELEASE, fall, fall + FALL_TAIL)));
  return s;
}

/** The camera of the flood: down the corridor at 61.9 degrees, the far end over the middle of the picture
 *  (`shake`: m up). */
export function aimFlood(w: World, shake = 0) {
  w.cam.fov = 61.9;
  w.aim({ x: 0, y: shake, z: 0 }, { x: 0, y: -1.55 + shake, z: -10 });
}

/**
 * Deterministic 60 Hz simulation of the 560 3D drills (`release`, `fall`, `dur` in seconds from ドウヤラ, `run`: seconds
 * the corridor has run at ドウヤラ). On each beat up to the trip, a burst of drills gushes out of one broken window on
 * each side (the window where the corridor of `corridor3d` has it at that time), more on each beat. A drill flies
 * tip-first along its path and spins about its own axis. On the floor it lies down. At `release` the top rows come
 * down on the lens. From `fall` the floor goes: a far drill falls faster, so all of them leave the picture together.
 */
function simFlood(run: number, release: number, fall: number, dur: number): FloodSim {
  const N = FLOOD_N, WALL = N - FLOOD_TOP, DT = 1 / FLOOD_HZ, steps = Math.ceil(dur / DT) + 2, R = 0.27, { WX, FY, CY, D, SPEED } = COR, r = rnd(4242);
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), d = new Float32Array(N * 3), roll = new Float32Array(N), spin = new Float32Array(N);
  const born = new Int32Array(N), rec = new Float32Array(steps * N * REC);
  const aim = (o: number) => {
    const l = Math.hypot(v[o]!, v[o + 1]!, v[o + 2]!);
    d[o] = v[o]! / l; d[o + 1] = v[o + 1]! / l; d[o + 2] = v[o + 2]! / l;
  };
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, o = 3 * i;
    roll[i] = r() * 6.28; spin[i] = 14 + r() * 10;
    if (i >= WALL) {
      born[i] = Math.floor((release + ((i - WALL) / FLOOD_TOP) * 0.5) / DT);
      p[o] = (r() - 0.5) * 3.2; p[o + 1] = CY - 0.3; p[o + 2] = 0.4 + r() * 1.3;
      v[o] = (r() - 0.5) * 2; v[o + 1] = -3 - r() * 3; v[o + 2] = (r() - 0.5) * 0.5;
      aim(o);
      continue;
    }
    // the burst of beat k (more drills on each beat), 0.35 beat long; one window on each side for each burst
    const u = TRIP * Math.pow(i / WALL, 0.7), k = Math.min(TRIP - 1, Math.floor(u)), tb = (k + 0.1 + 0.35 * (u - k)) * BEAT;
    born[i] = Math.floor(tb / DT);
    const j = Math.floor(rnd(900 + 2 * k + (side > 0 ? 1 : 0))() * 3);
    let dist = ((SPEED * (run + born[i]! * DT)) % D) + 2.1 + j * D;
    if (dist < 3.5) dist += D;
    p[o] = side * (WX - 0.2); p[o + 1] = 0.15 + r() * 0.95; p[o + 2] = dist + (r() - 0.5) * 2;
    v[o] = -side * (4 + r() * 4); v[o + 1] = 0.5 + r() * 1.5; v[o + 2] = (r() - 0.3) * 3;
    aim(o);
  }
  const cell = 2 * R, head = new Int32Array(HASH), next = new Int32Array(N), ci = new Int32Array(N * 3);
  const bucket = (x: number, y: number, z: number) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (HASH - 1);
  for (let s = 0; s < steps; s++) {
    const time = s * DT, falling = time >= fall, zmin = time >= release ? 0.62 : 2.2;
    for (let i = 0; i < N; i++) {
      if (born[i]! > s) continue;
      const o = 3 * i;
      v[o + 1]! += (falling ? -42 * Math.max(1, p[o + 2]! / 2) : -12) * DT;
      if (!falling) v[o + 2]! -= 5 * DT;
      v[o]! *= 0.97; v[o + 2]! *= 0.97;
      p[o]! += v[o]! * DT; p[o + 1]! += v[o + 1]! * DT; p[o + 2]! += v[o + 2]! * DT;
      const sp = Math.hypot(v[o]!, v[o + 1]!, v[o + 2]!);
      // the tip turns into the path (only while it flies: a drill that rests keeps its way)
      if (sp > 1.2) {
        const w = Math.min(1, 10 * DT * Math.min(1, sp / 4));
        d[o]! += (v[o]! / sp - d[o]!) * w; d[o + 1]! += (v[o + 1]! / sp - d[o + 1]!) * w; d[o + 2]! += (v[o + 2]! / sp - d[o + 2]!) * w;
        const l = Math.hypot(d[o]!, d[o + 1]!, d[o + 2]!);
        d[o]! /= l; d[o + 1]! /= l; d[o + 2]! /= l;
      }
      roll[i]! += spin[i]! * DT * Math.min(1, sp / 3);
    }
    {
      head.fill(-1);
      for (let i = 0; i < N; i++) {
        if (born[i]! > s) continue;
        const o = 3 * i, ix = Math.floor((p[o]! + 8) / cell), iy = Math.floor((p[o + 1]! + 40) / cell), iz = Math.floor((p[o + 2]! + 8) / cell);
        ci[o] = ix; ci[o + 1] = iy; ci[o + 2] = iz;
        const k = bucket(ix, iy, iz);
        next[i] = head[k]!; head[k] = i;
      }
      for (let i = 0; i < N; i++) {
        if (born[i]! > s) continue;
        const o = 3 * i;
        for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          for (let j = head[bucket(ci[o]! + dx, ci[o + 1]! + dy, ci[o + 2]! + dz)]!; j >= 0; j = next[j]!) {
            if (j <= i) continue;
            const q = 3 * j, ex = p[o]! - p[q]!, ey = p[o + 1]! - p[q + 1]!, ez = p[o + 2]! - p[q + 2]!, d2 = ex * ex + ey * ey + ez * ez;
            if (d2 >= cell * cell || d2 < 1e-9) continue;
            const dd = Math.sqrt(d2), nx = ex / dd, ny = ey / dd, nz = ez / dd, push = (cell - dd) * 0.5;
            p[o]! += nx * push; p[o + 1]! += ny * push; p[o + 2]! += nz * push;
            p[q]! -= nx * push; p[q + 1]! -= ny * push; p[q + 2]! -= nz * push;
            const vn = (v[o]! - v[q]!) * nx + (v[o + 1]! - v[q + 1]!) * ny + (v[o + 2]! - v[q + 2]!) * nz;
            if (vn < 0) {
              v[o]! -= nx * vn * 0.5; v[o + 1]! -= ny * vn * 0.5; v[o + 2]! -= nz * vn * 0.5;
              v[q]! += nx * vn * 0.5; v[q + 1]! += ny * vn * 0.5; v[q + 2]! += nz * vn * 0.5;
            }
          }
        }
      }
      for (let i = 0; i < N; i++) {
        if (born[i]! > s) continue;
        const o = 3 * i;
        if (p[o]! < -WX + R) { p[o] = -WX + R; if (v[o]! < 0) v[o] = -v[o]! * 0.2; }
        if (p[o]! > WX - R) { p[o] = WX - R; if (v[o]! > 0) v[o] = -v[o]! * 0.2; }
        if (!falling && p[o + 1]! < FY + R) {
          p[o + 1] = FY + R; if (v[o + 1]! < 0) v[o + 1] = -v[o + 1]! * 0.2; v[o]! *= 0.66;
          // on the floor it lies down
          d[o + 1]! *= 0.65;
          const l = Math.hypot(d[o]!, d[o + 1]!, d[o + 2]!);
          d[o]! /= l; d[o + 1]! /= l; d[o + 2]! /= l;
        }
        if (p[o + 1]! > CY - R) { p[o + 1] = CY - R; if (v[o + 1]! > 0) v[o + 1] = 0; }
        if (p[o + 2]! < zmin) { p[o + 2] = zmin; if (v[o + 2]! < 0) v[o + 2] = -v[o + 2]! * 0.15; }
      }
    }
    const base = s * N * REC;
    for (let i = 0; i < N; i++) {
      const o = 3 * i, q = base + i * REC;
      rec[q] = p[o]!; rec[q + 1] = p[o + 1]!; rec[q + 2] = p[o + 2]!;
      rec[q + 3] = d[o]!; rec[q + 4] = d[o + 1]!; rec[q + 5] = d[o + 2]!; rec[q + 6] = roll[i]!;
    }
  }
  return { rec, born };
}

const TIP = new THREE.Vector3(0, -1, 0), AXIS = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), turn = new THREE.Quaternion();

/** Update the 560 3D drills' instance matrices at time `sec` (seconds from ドウヤラ). */
export function placeFlood(mesh: THREE.InstancedMesh, sim: FloodSim, dummy: THREE.Object3D, sec: number) {
  const N = FLOOD_N, { rec, born } = sim, last = rec.length / (N * REC) - 2;
  const f = Math.max(0, Math.min(last, sec * FLOOD_HZ)), s0 = Math.floor(f), fr = f - s0;
  for (let i = 0; i < N; i++) {
    const a = (s0 * N + i) * REC, b = a + N * REC, age = f - born[i]!;
    if (sec < 0 || age <= 0) { dummy.position.set(0, -80, 0); dummy.scale.setScalar(0); }
    else {
      dummy.position.set(lerp(rec[a]!, rec[b]!, fr), lerp(rec[a + 1]!, rec[b + 1]!, fr), -lerp(rec[a + 2]!, rec[b + 2]!, fr));
      // the simulation measures z away from the camera: the scene's z is the other way
      dir.set(lerp(rec[a + 3]!, rec[b + 3]!, fr), lerp(rec[a + 4]!, rec[b + 4]!, fr), -lerp(rec[a + 5]!, rec[b + 5]!, fr)).normalize();
      dummy.quaternion.setFromUnitVectors(TIP, dir).multiply(turn.setFromAxisAngle(AXIS, lerp(rec[a + 6]!, rec[b + 6]!, fr)));
      // it grows out of its window in 0.15 s
      dummy.scale.setScalar((0.78 + ((i * 37) % 10) / 34) * Math.min(1, age / (0.15 * FLOOD_HZ)));
    }
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** How many of the drills are out at time `sec` (seconds from ドウヤラ): 0 before, all 560 when the pile let go. */
export function floodOut(sim: FloodSim, sec: number): number {
  if (sec < 0) return 0;
  const f = sec * FLOOD_HZ;
  let n = 0;
  for (const b of sim.born) if (f > b) n++;
  return n;
}
