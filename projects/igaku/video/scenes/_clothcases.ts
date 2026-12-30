// The cases of the cloth lab, from the simplest to the full figure. The lab board (`cloth-board.ts`) draws them and the
// numeric check (`.scratch/igaku/lab/lab_check.ts`) measures them, so the pictures and the numbers use the same cases.
// Units and axes as Teto's figure: y goes down (gravity is +y), z comes toward the camera of the front view.
// The waist is at y = 0. No Teto import: the cases are the ground work for any garment on any body.
import type { Capsule } from '@pve/engine/drape';
import { ribbonMesh, type ClothMesh } from '@pve/engine/cloth';
import { smooth } from '@pve/engine/util';

export type { ClothMesh };

type V3 = [number, number, number];

export interface SkirtOpts {
  /** Waist half widths (x, z). */
  waist: [number, number];
  /** Hem half widths (x, z). */
  hem: [number, number];
  /** Length from waist to hem. */
  len: number;
  cols?: number;
  rows?: number;
  /** Pleat depth (0: no pleats). Pairs of columns fold in and out. */
  pleat?: number;
  /** The angles the cloth covers (default the whole ring, closed). */
  from?: number;
  to?: number;
  /** The waist y (default 0). */
  top?: number;
}

/** A rest skirt: a lathe ring from the waist to the hem, with knife pleats as real folds. Angle 0 faces the camera
 *  (+z), angle pi/2 is +x. */
export function restSkirt(o: SkirtOpts): ClothMesh {
  const full = o.from === undefined && o.to === undefined;
  const cols = o.cols ?? 48, rows = o.rows ?? 12, from = o.from ?? -Math.PI, to = o.to ?? Math.PI;
  const pleat = new Int8Array(cols), pos = new Float32Array(cols * rows * 3), top = o.top ?? 0;
  for (let k = 0; k < cols; k++) pleat[k] = o.pleat ? (k % 2 ? -1 : 1) : 0;
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1), y = top + o.len * v;
    const ax = o.waist[0] + (o.hem[0] - o.waist[0]) * v, az = o.waist[1] + (o.hem[1] - o.waist[1]) * v;
    for (let k = 0; k < cols; k++) {
      const ph = from + ((to - from) * k) / (full ? cols : cols - 1);
      // a pleat grows from nothing at the waist to its full depth at a third of the length
      const d = 1 + (pleat[k]! * (o.pleat ?? 0) * Math.min(1, v * 3)) / Math.max(ax, az);
      const i = (j * cols + k) * 3;
      pos[i] = ax * Math.sin(ph) * d;
      pos[i + 1] = y;
      pos[i + 2] = az * Math.cos(ph) * d;
    }
  }
  return { cols, rows, closed: full, pos, pleat, hemRows: 2 };
}

/** A strap: an open strip of `n` points from a to b (two columns, `w` wide along x). */
export function restStrap(a: V3, b: V3, n = 12, w = 6): ClothMesh {
  const pos = new Float32Array(2 * n * 3);
  for (let j = 0; j < n; j++) {
    const v = j / (n - 1);
    for (let k = 0; k < 2; k++) {
      const i = (j * 2 + k) * 3;
      pos[i] = a[0] + (b[0] - a[0]) * v + (k - 0.5) * w;
      pos[i + 1] = a[1] + (b[1] - a[1]) * v;
      pos[i + 2] = a[2] + (b[2] - a[2]) * v;
    }
  }
  return { cols: 2, rows: n, closed: false, pos };
}

// ---------- the body ----------

/** Hip joints, thigh and shin lengths and radii of the lab body (Teto's actual waist-to-hip offset: 36). */
export const BODY = { hipX: 26, hipY: 36, thigh: 118, shin: 112, rThigh: 25, rKnee: 18, rAnkle: 12 };

/** The bone `d0` swung to `d1`, by `t` of the angle between them and of the difference of their lengths. */
export function slerp(d0: V3, d1: V3, t: number): V3 {
  const l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1;
  const a0: V3 = [d0[0] / l0, d0[1] / l0, d0[2] / l0], a1: V3 = [d1[0] / l1, d1[1] / l1, d1[2] / l1];
  const dot = Math.max(-1, Math.min(1, a0[0] * a1[0] + a0[1] * a1[1] + a0[2] * a1[2]));
  const L = l0 + (l1 - l0) * t;
  if (dot > 0.9995) return [a0[0] * L, a0[1] * L, a0[2] * L];
  const om = Math.acos(dot), so = Math.sin(om), w0 = Math.sin((1 - t) * om) / so, w1 = Math.sin(t * om) / so;
  return [(a0[0] * w0 + a1[0] * w1) * L, (a0[1] * w0 + a1[1] * w1) * L, (a0[2] * w0 + a1[2] * w1) * L];
}

/** A leg: the hip at side s (-1 her right, +1 her left), the thigh raised `lift` rad toward the camera, spread
 *  `spread` rad out to the side, the knee bent `bend` rad (the shin hangs back toward the vertical). */
export function legCaps(s: number, lift: number, spread = 0, bend = lift): Capsule[] {
  const B = BODY, hip: V3 = [s * B.hipX, B.hipY, 0];
  const d: V3 = [s * Math.sin(spread) * Math.cos(lift), Math.cos(spread) * Math.cos(lift), Math.sin(lift)];
  const knee: V3 = [hip[0] + d[0] * B.thigh, hip[1] + d[1] * B.thigh, hip[2] + d[2] * B.thigh];
  const a = lift - bend;
  const e: V3 = [s * Math.sin(spread) * Math.cos(a), Math.cos(spread) * Math.cos(a), Math.sin(a)];
  const ankle: V3 = [knee[0] + e[0] * B.shin, knee[1] + e[1] * B.shin, knee[2] + e[2] * B.shin];
  return [
    { a: hip, b: knee, r: B.rThigh, rb: B.rKnee, name: s < 0 ? 'thighR' : 'thighL' },
    { a: knee, b: ankle, r: B.rKnee, rb: B.rAnkle, name: s < 0 ? 'shinR' : 'shinL' },
  ];
}

/** The hips: a capsule across the pelvis under the waist, so the cloth has a body to hang from. */
export const HIPS: Capsule = { a: [-14, 24, 0], b: [14, 24, 0], r: 28, name: 'hips' };

// ---------- the cases ----------

export interface ClothCase {
  id: string;
  name: string;
  /** The cloth layers, inside first (the underskirt, the skirt, the tail, straps). */
  layers: () => ClothMesh[];
  /** The colliders at u (0: the rest pose, 1: the pose that is shown and measured). */
  motion: (u: number) => Capsule[];
}

const SKIRT: SkirtOpts = { waist: [46, 36], hem: [84, 70], len: 104, cols: 32, rows: 8, pleat: 3 };

export const CASES: ClothCase[] = [
  { id: 'L0', name: 'rest, gravity only (32x8)', layers: () => [restSkirt(SKIRT)], motion: () => [HIPS] },
  {
    id: 'L1',
    name: 'a ball pushes the front',
    layers: () => [restSkirt(SKIRT)],
    motion: (u) => {
      const z = 150 - 120 * smooth(u);
      return [HIPS, { a: [0, 70, z], b: [0, 70, z], r: 30, name: 'ball' }];
    },
  },
  {
    id: 'L2',
    name: 'one thigh lifts 0..90 deg (kick)',
    layers: () => [restSkirt(SKIRT)],
    motion: (u) => [HIPS, ...legCaps(-1, 0), ...legCaps(1, (Math.PI / 2) * smooth(u), 0.05, 0.3 * smooth(u))],
  },
  {
    id: 'L3',
    name: 'both thighs forward and apart (crouch)',
    layers: () => [restSkirt(SKIRT)],
    motion: (u) => [HIPS, ...legCaps(-1, 1.35 * smooth(u), 0.35 * smooth(u), 2.2 * smooth(u)), ...legCaps(1, 1.35 * smooth(u), 0.35 * smooth(u), 2.2 * smooth(u))],
  },
  {
    id: 'L4',
    name: 'three layers (under -> tail -> sk) over crouch',
    layers: () => [
      // Inside -> outside per teto_misprint_spritesheet.jpg: underskirt, long asymmetric tail, then shorter pleated skirt on top
      restSkirt({ waist: [42, 32], hem: [72, 58], len: 94, pleat: 0, cols: 24, rows: 7 }),
      restSkirt({ waist: [44, 34], hem: [82, 68], len: 185, pleat: 0, cols: 12, rows: 8, from: -2.8, to: -0.1 }),
      restSkirt({ ...SKIRT, waist: [48, 38], hem: [88, 74] }),
    ],
    motion: (u) => CASES[3]!.motion(u),
  },
  {
    id: 'L5',
    name: 'belt strap and hip loop (pinned above waist) over crouch',
    layers: () => {
      // Belt sits ~36 units above the skirt waist (as on Teto's jacket)
      const loopPts: V3[] = Array.from({ length: 14 }, (_, i) => {
        const u = i / 13, ph = 0.6 + u * 2.0, sag = -36 + Math.sin(u * Math.PI) * 140;
        return [Math.sin(ph) * (46 + Math.sin(u * Math.PI) * 38), sag, Math.cos(ph) * (36 + Math.sin(u * Math.PI) * 24)];
      });
      return [
        restSkirt(SKIRT),
        restStrap([14, -36, 38], [14, 130, 44], 10, 8),
        ribbonMesh(loopPts, 6, true),
      ];
    },
    motion: (u) => CASES[3]!.motion(u),
  },
  {
    id: 'L6',
    name: 'Teto-exact crouch (90 deg wide thighs, under -> tail -> sk -> straps)',
    layers: () => {
      // Exact Teto proportions shifted so waist = 0 (original waist = -536) and scaled 0.72x to fit the lab viewport
      const s = 0.72;
      const loopPts: V3[] = [
        [34, -58, 24], [48, -4, 24], [64, 54, 20], [74, 112, 14], [76, 154, 4],
        [86, 164, -8], [94, 146, -22], [86, 92, -30], [64, 38, -32], [44, -58, -36],
      ].map(([x, y, z]): V3 => [x! * s, y! * s, z! * s]);
      return [
        // 1. tail (longer asymmetric black panel on back-right UNDER sk per teto_misprint_spritesheet.jpg)
        restSkirt({ waist: [62 * s, 41 * s], hem: [132 * s, 96 * s], len: 248 * s, top: 14 * s, pleat: 0, cols: 10, rows: 8, from: -2.9, to: -1.05 }),
        // 2. sk (shorter split pleated skirt ON TOP of tail; under is derived via offsetCloth(sk, -3, 0, 18*s))
        restSkirt({ waist: [65 * s, 43 * s], hem: [122 * s, 88 * s], len: 110 * s, pleat: 3 * s, cols: 24, rows: 7 }),
        // 3. front belt strap (pinned at belt y = -58 * s)
        restStrap([18 * s, -58 * s, 34 * s], [18 * s, 131 * s, 40 * s], 10, 13 * s),
        // 4. two-pin left-hip belt loop
        ribbonMesh(loopPts, 10 * s, true),
      ];
    },
    motion: (u) => {
      // Exact Teto act:crouch@0.5 in pelvis space (shifted +536 in y, scaled 0.72x):
      // H = (+-34, 36, 0), K = (+-129, 37, 177), A = (+-88, 132, 108)
      const s = 0.72, e = smooth(u);
      const hips: Capsule = { a: [-22 * s, 28 * s, 0], b: [22 * s, 28 * s, 0], r: 28 * s, name: 'hips' };
      const legs = ([-1, 1] as const).flatMap((side): Capsule[] => {
        const H: V3 = [side * 34 * s, 36 * s, 0];
        const poseT: V3 = [side * 95 * s, 1 * s, 177 * s];
        const poseS: V3 = [-side * 41 * s, 95 * s, -69 * s];
        const tLen = Math.hypot(...poseT), sLen = Math.hypot(...poseS);
        const td = slerp([0, tLen, 0], poseT, e);
        const K: V3 = [H[0] + td[0], H[1] + td[1], H[2] + td[2]];
        const sd = slerp([0, sLen, 0], poseS, e);
        const A: V3 = [K[0] + sd[0], K[1] + sd[1], K[2] + sd[2]];
        return [
          { a: H, b: K, r: 24.5 * s, rb: 18.5 * s, name: side < 0 ? 'thighR' : 'thighL' },
          { a: K, b: A, r: 18.5 * s, rb: 12.8 * s, name: side < 0 ? 'shinR' : 'shinL' },
        ];
      });
      return [hips, ...legs];
    },
  },
];
