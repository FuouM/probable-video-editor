// The cameras that several plates share: the flat camera over a page (bureau, fuse) and the camera on a target (loss, spacetime).
import type * as THREE from 'three';
import { H, W } from '@pve/engine/gl';
import { lerp } from '@pve/engine/util';

// ------------------------------------------------------------------ over a page
/** A camera over a page: it looks at page px (x, y) with zoom z and roll r. */
export interface PageCam { x: number; y: number; z: number; r: number }
/** An affine transform, as a canvas has it. */
export type Xf = { a: number; b: number; c: number; d: number; e: number; f: number };

/** Affine that maps page px -> screen px for a camera (+ shake). */
export function camXf(cam: PageCam, shx = 0, shy = 0): Xf {
  const cs = Math.cos(cam.r) * cam.z, sn = Math.sin(cam.r) * cam.z;
  return { a: cs, b: sn, c: -sn, d: cs, e: W / 2 + shx - (cs * cam.x - sn * cam.y), f: H / 2 + shy - (sn * cam.x + cs * cam.y) };
}
export function invXf(m: Xf): Xf {
  const det = m.a * m.d - m.b * m.c;
  const ia = m.d / det, ib = -m.b / det, ic = -m.c / det, id = m.a / det;
  return { a: ia, b: ib, c: ic, d: id, e: -(ia * m.e + ic * m.f), f: -(ib * m.e + id * m.f) };
}
export const apply = (m: Xf, x: number, y: number) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
/** From camera p to q: the zoom goes in equal ratios. */
export const lerpCam = (p: PageCam, q: PageCam, k: number): PageCam => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: Math.exp(lerp(Math.log(p.z), Math.log(q.z), k)), r: lerp(p.r, q.r, k) });

// ------------------------------------------------------------------ on a target
export type P3 = { x: number; y: number; z: number };
/** A camera at `pos` that looks at `tgt`. */
export type AimCam = { pos: P3; tgt: P3; roll: number; fov: number };
/** A point on the screen (px), the px of one world unit there, and its depth. */
export type Proj = { x: number; y: number; s: number; w: number };

/** The place `dist` from `tgt` in the direction (yaw, pitch). */
export const orbit = (tgt: P3, yaw: number, pitch: number, dist: number): P3 => ({
  x: tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist,
  y: tgt.y + Math.sin(pitch) * dist,
  z: tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist,
});

/** Puts `c` where `to` says, and its view-projection into `vp`. */
export function aim(c: THREE.PerspectiveCamera, to: AimCam, vp: THREE.Matrix4) {
  c.fov = to.fov; c.updateProjectionMatrix();
  c.position.set(to.pos.x, to.pos.y, to.pos.z);
  c.up.set(0, 1, 0);
  c.lookAt(to.tgt.x, to.tgt.y, to.tgt.z);
  c.rotateZ(to.roll);
  c.updateMatrixWorld(true);
  vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
}

/** World (x, y, z) on the screen of `c`, or null behind it. `v` is scratch. */
export function projected(c: THREE.PerspectiveCamera, vp: THREE.Matrix4, v: THREE.Vector4, x: number, y: number, z: number): Proj | null {
  v.set(x, y, z, 1).applyMatrix4(vp);
  if (v.w <= 0.05) return null;
  const P11 = c.projectionMatrix.elements[5]!;
  return { x: (v.x / v.w * 0.5 + 0.5) * W, y: (0.5 - v.y / v.w * 0.5) * H, s: 0.5 * H * P11 / v.w, w: v.w };
}
