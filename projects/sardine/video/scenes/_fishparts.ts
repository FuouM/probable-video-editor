// The parts that the sardine (`_fish.ts`) and the tuna (`_tuna.ts`) share: the section of the body and the flat fins.
import type * as THREE from 'three';
import { v3, type Builder, type Face } from '@pve/engine/lit';

/**
 * The eight corners of a body section at x, `up` high, `dn` deep and 2 x `hw` wide (local to a joint at x = dx): top, upper right, ...
 * going round.
 */
export function bodyRing(x: number, up: number, dn: number, hw: number, dx: number): THREE.Vector3[] {
  const zy: [number, number][] = [
    [0, up], [0.6 * hw, 0.75 * up], [hw, 0.1 * up], [0.8 * hw, -0.55 * dn],
    [0, -dn], [-0.8 * hw, -0.55 * dn], [-hw, 0.1 * up], [-0.6 * hw, 0.75 * up],
  ];
  return zy.map(([z, y]) => v3(x - dx, y, z));
}

/**
 * A flat convex plate seen from both sides (a fin). The two faces stand 2 x `half` m apart: at the same depth the face that is turned away
 * casts its shadow on the face that is seen, and the fin flickers.
 */
export function finPlate(b: Builder, pts: THREE.Vector3[], f: Face, half: number) {
  const n = pts[1]!.clone().sub(pts[0]!).cross(pts[2]!.clone().sub(pts[0]!)).normalize().multiplyScalar(half);
  const a = pts.map((p) => p.clone().add(n)), c = pts.map((p) => p.clone().sub(n));
  for (let k = 1; k + 1 < pts.length; k++) {
    b.tri(a[0]!, a[k]!, a[k + 1]!, f);
    b.tri(c[0]!, c[k + 1]!, c[k]!, f);
  }
}
