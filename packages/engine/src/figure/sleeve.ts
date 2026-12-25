// The sleeves of a figure's top: a definition (`SleeveDef`: the sizes of the sleeve, the cuff and the armhole, and the
// look of each side, as data) and the code that is the same for every sleeve:
//   GPU   `makeSleeve`: a swept tube from the armhole (welded to the surface of the bodice lathe) through a rounded
//         elbow to a flared cuff, the dark inside of the cuff, the wrist; one cel shader for both sides (`uRight`)
//         with the cuff lip, the cuff stitch, the outer seam, the V mark and a crest per side. `sleeveGeos` sets the
//         meshes again for a new arm (the grids keep their size).
//   part  `sleevePart`: the sleeves as a part of a character (`figure/part`).
// Space: chest space. Side s: -1 the right arm, 1 the left.
import * as THREE from 'three';
import {
  add3, cross3, dot3, len3, mul3, norm3, sub3, type Ring, type V3, type Xf,
} from '../puppet';
import { Lathe } from '../puppet';
import { debugColor, rigDebug } from '../rig';
import { TAU } from '../util';
import type { FigurePose, Limb } from './body';
import { celLookGlsl, glf, outline, outlineMat, placeOn, sheetMat, tintPiece, vec3, type CelLook } from './gpu';
import type { FigureStyle } from './style';
import { armPush, type FigureSolve, type Part, type PartTag } from './part';

// ---------- the definition ----------

/** The sleeve's cel shader (`v` 0 at the shoulder, 1 at the cuff's lip; `u` round the sleeve, 0 along the outer
 *  seam). Per side (right, left): the colour of the V mark, a crest (a shield on the outer upper arm), the look. */
export interface SleeveShader {
  light: readonly number[];
  ink: readonly number[];
  paper: readonly number[];
  accent: readonly number[];
  /** The ink lip of the cuff over v `lip`; the dashed cuff stitch between v `ring.v` (`n` dashes round, part `on`). */
  lip: number;
  ring: { v: readonly [number, number]; n: number; on: number };
  /** The dashed outer seam: |u| under `w`, between v `v`, `n` dashes a unit of v (part `on`). */
  seam: { w: number; v: readonly [number, number]; n: number; on: number };
  /** The V mark at v `v` (half height `h`), across |u| times `k` under `w`; its line rises from `rise[0]` by `rise[1]`
   *  a unit across, `line` thick. */
  chevron: { v: number; k: number; h: number; w: number; at: number; rise: readonly [number, number]; line: number; col: readonly ['ink' | 'paper', 'ink' | 'paper'] };
  /** A shield at v `v` (half height `h`, half width `w` of u): straight to `taper[0]`, then narrowing by `taper[1]`;
   *  its border over |sy| `border[0]` or within `border[1]` of the edge; an inner mark (centre `inner[0]`, half height
   *  `inner[1]`, half width `inner[2]`) left in the cloth's colour; the rest `fill`. */
  crest?: readonly [SleeveCrest | null, SleeveCrest | null];
  looks: readonly [CelLook, CelLook];
}
export interface SleeveCrest {
  v: number; h: number; w: number; taper: readonly [number, number]; border: readonly [number, number]; inner: readonly [number, number, number];
  col: 'ink' | 'paper'; fill: readonly number[];
}

/** The sleeve on the GPU (chest space units). */
export interface SleeveGpu {
  /** The tube: `rings` rings of `cols` columns; its end `back` units before the wrist; the elbow rounded over `fillet`
   *  of the arm's length on each side. */
  rings: number; cols: number; back: number; fillet: number;
  /** The radius from the shoulder (`top`) to the elbow (`elbow`, at `at` of the length), then growing by `flare[0]`
   *  to `cuff` of the length, then by `flare[1]` (square) to the lip. */
  radius: { top: number; elbow: number; at: number; cuff: number; flare: readonly [number, number] };
  /** The armhole: an ellipse (`r`: y, z radii) `drop` units under the shoulder, put on the bodice lathe (`rings`,
   *  clamped to `y`, `inset` units in, at least `min` from the axis); the tube leaves it over `morph` of its length.
   *  `up`: the outer-top direction at the shoulder (x for the left side). */
  weld: { rings: readonly Ring[]; y: readonly [number, number]; inset: number; min: number; r: readonly [number, number]; drop: number; morph: number; up: readonly [number, number, number] };
  /** The inside of the cuff: its lip `lip[0]` units in (radius `lip[1]`), its deep end `deep[0]` in (radius `deep[1]`);
   *  its colours (sRGB hex) per side. The wrist from `wrist.from[0]` units into the cuff (radius `from[1]`) to
   *  `wrist.past[0]` past the wrist (radius `past[1]`). */
  inner: { lip: readonly [number, number]; deep: readonly [number, number]; col: readonly [number, number] };
  wrist: { from: readonly [number, number]; past: readonly [number, number]; light: readonly number[]; lit: readonly number[]; shade: readonly number[]; step: number; rimAt: number; ink: readonly number[] };
  /** The arm that the first build takes (shoulder, elbow, wrist for the left side). */
  rest: readonly [V3, V3, V3];
  shader: SleeveShader;
}

export interface SleeveDef { gpu: SleeveGpu }

// ---------- GPU ----------

/** The sleeve's cel shader: both sides in one (`uRight` 1 the right side). */
export function sleeveFrag(d: SleeveShader): string {
  const p = '        ', side = (s: 0 | 1) => (s === 0 ? 'isRight' : '!isRight');
  const ch = d.chevron, colIs = (c: 'ink' | 'paper') => (c === 'ink' ? 'ink' : 'paper');
  const crest = (d.crest ?? [null, null]).map((cr, i) => (cr ? `
${p}if (${side(i as 0 | 1)}) {
${p}  float sy = (vUv.y - ${glf(cr.v)}) / ${glf(cr.h)};
${p}  float sx = uWrap / ${glf(cr.w)};
${p}  float halfW = sy < ${glf(cr.taper[0])} ? 1.0 : max(0.0, 1.0 - (sy - ${glf(cr.taper[0])}) * ${glf(cr.taper[1])});
${p}  if (abs(sy) < 1.0 && sx < halfW) {
${p}    bool border = abs(sy) > ${glf(cr.border[0])} || sx > halfW - ${glf(cr.border[1])};
${p}    bool innerMark = abs(sy + ${glf(cr.inner[0])}) < ${glf(cr.inner[1])} && sx < ${glf(cr.inner[2])};
${p}    if (border || !innerMark) {
${p}      gl_FragColor = vec4(border ? ${colIs(cr.col)} : ${vec3(cr.fill)}, 1.0);
${p}      return;
${p}    }
${p}  }
${p}}` : '')).join('');
  return /* glsl */ `
      uniform float uRight;
      varying vec3 vN;
      varying vec3 vT;
      varying vec2 vUv;
      void main() {
        vec3 n = gl_FrontFacing ? normalize(vN) : -normalize(vN);
        vec3 L = normalize(${vec3(d.light)});
        float ndl = dot(n, L);
        // the rim of a tube: how far its normal turns from the eye, measured against the most it can turn toward the
        // eye (sqrt(1 - T.z^2) for the tube's axis T). A tube seen end-on has every normal across the view: without
        // this its whole face would be rim and print as ink. Seen nearly end-on, the rim fades out (the outline still
        // draws the edge). Meshes with no axis (vT 0) keep the plain rim
        float span = sqrt(max(0.0, 1.0 - vT.z * vT.z));
        float rim = dot(vT, vT) > 0.0
          ? (1.0 - min(1.0, abs(n.z) / max(span, 0.05))) * smoothstep(0.15, 0.45, span)
          : 1.0 - abs(n.z);
        bool isRight = uRight > 0.5;
        vec3 ink = ${vec3(d.ink)};
        vec3 paper = ${vec3(d.paper)};
        vec3 red = ${vec3(d.accent)};
        // u round the sleeve: 0 along the outer seam, 0.5 under the arm
        float uWrap = abs(fract(vUv.x + 0.5) - 0.5);
        if (vUv.y > ${glf(d.lip)}) {
          gl_FragColor = vec4(ink, 1.0);
          return;
        }
        if (vUv.y > ${glf(d.ring.v[0])} && vUv.y < ${glf(d.ring.v[1])} && mod(vUv.x * ${glf(d.ring.n)}, 1.0) < ${glf(d.ring.on)}) {
          gl_FragColor = vec4(red, 1.0);
          return;
        }
        if (uWrap < ${glf(d.seam.w)} && vUv.y > ${glf(d.seam.v[0])} && vUv.y < ${glf(d.seam.v[1])} && mod(vUv.y * ${glf(d.seam.n)}, 1.0) < ${glf(d.seam.on)}) {
          gl_FragColor = vec4(red, 1.0);
          return;
        }
        float vy = vUv.y - ${glf(ch.v)};
        float vx = uWrap * ${glf(ch.k)};
        if (abs(vy) < ${glf(ch.h)} && vx < ${glf(ch.w)}) {
          float vLine = abs((vy + ${glf(ch.at)}) - (${glf(ch.rise[0])} - vx * ${glf(ch.rise[1])}));
          if (vLine < ${glf(ch.line)}) {
            gl_FragColor = vec4(isRight ? ${colIs(ch.col[0])} : ${colIs(ch.col[1])}, 1.0);
            return;
          }
        }${crest}
        if (isRight) {
          ${celLookGlsl(d.looks[0])}
        } else {
          ${celLookGlsl(d.looks[1])}
        }
      }
    `;
}

/** The sleeve material of side s. */
export function sleeveMat(d: SleeveShader, s: -1 | 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uRight: { value: s < 0 ? 1.0 : 0.0 } },
    vertexShader: `
      attribute vec3 tan;
      varying vec3 vN;
      varying vec3 vT;
      varying vec2 vUv;
      void main() {
        vN = normalize(normalMatrix * normal);
        vT = dot(tan, tan) > 0.0 ? normalize(mat3(modelViewMatrix) * tan) : vec3(0.0);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: sleeveFrag(d),
  });
}

/** A point of the rounded arm curve from the shoulder S through the elbow E to the cuff C (t 0..1 along it). */
function armCurve(S: V3, E: V3, C: V3, t: number, f: number): V3 {
  const L1 = len3(sub3(E, S)) || 1;
  const L2 = len3(sub3(C, E)) || 1;
  const split = L1 / (L1 + L2);
  // a quadratic fillet over ±f round the elbow, so a sharp bend stays round
  const t0 = Math.max(0.05, split - f);
  const t1 = Math.min(0.95, split + f);
  const p0 = add3(S, mul3(sub3(E, S), t0 / split));
  const p1 = add3(E, mul3(sub3(C, E), (t1 - split) / (1 - split)));
  if (t <= t0) return add3(S, mul3(sub3(E, S), t / split));
  if (t >= t1) return add3(E, mul3(sub3(C, E), (t - split) / (1 - split)));
  const u = (t - t0) / (t1 - t0);
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return [
    a * p0[0] + b * E[0] + c * p1[0],
    a * p0[1] + b * E[1] + c * p1[1],
    a * p0[2] + b * E[2] + c * p1[2],
  ];
}

/** The radius of the tube at t (0 the shoulder, 1 the lip). */
function radiusAt(R: SleeveGpu['radius'], t: number): number {
  if (t < R.at) {
    const u = t / R.at;
    return R.top + (R.elbow - R.top) * u;
  }
  if (t < R.cuff) {
    const u = (t - R.at) / (R.cuff - R.at);
    return R.elbow + R.flare[0] * u;
  }
  const u = (t - R.cuff) / (1 - R.cuff);
  return R.elbow + R.flare[0] + R.flare[1] * u * u;
}

export interface SleeveGeos {
  outer: THREE.BufferGeometry;
  inner: THREE.BufferGeometry;
  wrist: THREE.BufferGeometry;
}

const WELDS = new WeakMap<SleeveGpu, Lathe>();

/**
 * The geometry of a sleeve of side s (chest space): the tube welded to the armhole on the bodice (`outer`), the dark
 * inside of the cuff (`inner`) and the wrist (`wrist`), for the shoulder S, the elbow E and the wrist W.
 */
export function buildSleeveGeos(def: SleeveDef, s: -1 | 1, S: V3, E: V3, W: V3, chestFwd: V3 = [0, 0, 1]): SleeveGeos {
  const G = def.gpu, rings = G.rings, cols = G.cols, Wd = G.weld;
  let bodice = WELDS.get(G);
  if (!bodice) WELDS.set(G, (bodice = new Lathe(Wd.rings)));
  const B0 = bodice;
  // a point (y, z) on the side of the bodice, pulled `inset` in so the welded root never shows a crack
  const armholePt = (y: number, z: number): V3 => {
    const yc = Math.max(Wd.y[0], Math.min(Wd.y[1], y));
    const ring = B0.ring(yc);
    const dz = (z - ring.z) / Math.max(1, ring.b);
    const rad = Math.sqrt(Math.max(0.06, 1 - dz * dz));
    return [s * Math.max(Wd.min, ring.a * rad - Wd.inset), yc, z];
  };
  const dEW = norm3(sub3(W, E));
  const C = add3(W, mul3(dEW, -G.back));

  const pts: V3[] = [];
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1);
    pts.push(armCurve(S, E, C, t, G.fillet));
  }
  const tangents: V3[] = [];
  for (let j = 0; j < rings; j++) {
    const pA = pts[Math.max(0, j - 1)]!;
    const pB = pts[Math.min(rings - 1, j + 1)]!;
    tangents.push(norm3(sub3(pB, pA)));
  }

  // the outer-top normal at the shoulder: across the tangent, out and up. An arm raised near that up direction leaves
  // too little of it across the tangent: there the normal of the rest pose turns with the arm (the shortest turn from
  // the rest tangent to t0), so the outer side stays on the outer side of the arm and never jumps to the front
  const t0 = tangents[0]!;
  const upRef: V3 = [s * Wd.up[0], Wd.up[1], Wd.up[2]];
  const along = Math.abs(dot3(upRef, t0));
  let N = along < 0.92 ? norm3(sub3(upRef, mul3(t0, dot3(upRef, t0)))) : chestFwd;
  if (along > 0.8) {
    const R0 = G.rest, r0 = norm3([s * (R0[1][0] - R0[0][0]), R0[1][1] - R0[0][1], R0[1][2] - R0[0][2]]);
    const c = dot3(r0, t0);
    let Ns: V3 = chestFwd;
    if (c > -0.98) {
      const nr = norm3(sub3(upRef, mul3(r0, dot3(upRef, r0)))), k = cross3(r0, t0);
      Ns = add3(add3(mul3(nr, c), cross3(k, nr)), mul3(k, dot3(k, nr) / (1 + c)));
    }
    Ns = norm3(sub3(Ns, mul3(t0, dot3(Ns, t0))));
    const w = Math.min(1, (along - 0.8) / 0.12), sw = w * w * (3 - 2 * w);
    N = norm3(add3(mul3(N, 1 - sw), mul3(Ns, sw)));
  }
  let Bn = norm3(cross3(t0, N));

  // the armhole ring on the bodice, along each column's (N, B) direction: no twist between the armhole and the sleeve
  const holeY0 = S[1] + Wd.drop;
  const holeZ0 = S[2];
  const armhole: V3[] = [];
  for (let k = 0; k <= cols; k++) {
    const ang = (k / cols) * TAU;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const dirY = N[1] * ca + Bn[1] * sa;
    const dirZ = N[2] * ca + Bn[2] * sa;
    const dl = Math.hypot(dirY, dirZ) || 1;
    const yH = holeY0 + (dirY / dl) * Wd.r[0];
    const zH = holeZ0 + (dirZ / dl) * Wd.r[1];
    armhole.push(armholePt(yH, zH));
  }

  const pos: number[] = [];
  const uv: number[] = [];
  // the axis of the tube at each vertex (the sleeve's rim reads it, `sleeveFrag`)
  const tan: number[] = [];
  const idx: number[] = [];

  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1);
    const T = tangents[j]!;
    if (j > 0) {
      // parallel transport: no twist or flip at any bend
      N = norm3(sub3(N, mul3(T, dot3(N, T))));
      Bn = norm3(cross3(T, N));
    }
    const r = radiusAt(G.radius, t);
    const p = pts[j]!;
    // from the armhole ring on the bodice (t = 0) into the free tube (t >= morph)
    const u = Math.min(1, t / Wd.morph);
    const w = u * u * (3 - 2 * u);
    for (let k = 0; k <= cols; k++) {
      const ang = (k / cols) * TAU;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const tx = p[0] + (N[0] * ca + Bn[0] * sa) * r;
      const ty = p[1] + (N[1] * ca + Bn[1] * sa) * r;
      const tz = p[2] + (N[2] * ca + Bn[2] * sa) * r;
      const h = armhole[k]!;
      pos.push(
        h[0] + (tx - h[0]) * w,
        h[1] + (ty - h[1]) * w,
        h[2] + (tz - h[2]) * w,
      );
      uv.push(k / cols, t);
      tan.push(T[0], T[1], T[2]);
    }
  }
  const stride = cols + 1;
  for (let j = 0; j + 1 < rings; j++) {
    for (let k = 0; k < cols; k++) {
      const a = j * stride + k, b = a + 1;
      const c = (j + 1) * stride + k + 1, d = (j + 1) * stride + k;
      idx.push(a, d, c, a, c, b);
    }
  }
  const outer = new THREE.BufferGeometry();
  outer.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  outer.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  outer.setAttribute('tan', new THREE.Float32BufferAttribute(tan, 3));
  outer.setIndex(idx);
  outer.computeVertexNormals();

  // the inside of the cuff (inset in the lip, so it never shows through the outside)
  const cT = tangents[rings - 1]!;
  const cP = pts[rings - 1]!;
  const cLip = add3(cP, mul3(cT, -G.inner.lip[0]));
  const cIn = add3(cP, mul3(cT, -G.inner.deep[0]));
  const inPos: number[] = [];
  const inIdx: number[] = [];
  const rLip = G.inner.lip[1], rDeep = G.inner.deep[1];
  for (let j = 0; j < 2; j++) {
    const p = j === 0 ? cLip : cIn;
    const r = j === 0 ? rLip : rDeep;
    for (let k = 0; k <= cols; k++) {
      const ang = (k / cols) * TAU;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      inPos.push(
        p[0] + (N[0] * ca + Bn[0] * sa) * r,
        p[1] + (N[1] * ca + Bn[1] * sa) * r,
        p[2] + (N[2] * ca + Bn[2] * sa) * r,
      );
    }
  }
  for (let k = 0; k < cols; k++) {
    const a = k, b = k + 1, c = stride + k + 1, d = stride + k;
    inIdx.push(a, b, c, a, c, d);
  }
  // the dark back wall at the deep end
  const backCenter = inPos.length / 3;
  inPos.push(cIn[0], cIn[1], cIn[2]);
  for (let k = 0; k < cols; k++) {
    inIdx.push(backCenter, stride + k + 1, stride + k);
  }
  const inner = new THREE.BufferGeometry();
  inner.setAttribute('position', new THREE.Float32BufferAttribute(inPos, 3));
  inner.setIndex(inIdx);
  inner.computeVertexNormals();

  // the wrist: a cylinder from inside the cuff to wB, ending in a smooth rounded dome so a bent hand never exposes a
  // flat cap or lets the wrist poke through the palm
  const wA = add3(cP, mul3(cT, -G.wrist.from[0]));
  const wB = add3(W, mul3(cT, G.wrist.past[0]));
  const rA = G.wrist.from[1], rB = G.wrist.past[1];
  const domeRings = 4;
  const domeLen = rB * 0.65;
  const wPos: number[] = [];
  const wIdx: number[] = [];
  const pushWristRing = (p: V3, r: number) => {
    for (let k = 0; k <= cols; k++) {
      const ang = (k / cols) * TAU;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      wPos.push(
        p[0] + (N[0] * ca + Bn[0] * sa) * r,
        p[1] + (N[1] * ca + Bn[1] * sa) * r,
        p[2] + (N[2] * ca + Bn[2] * sa) * r,
      );
    }
  };
  pushWristRing(wA, rA);
  pushWristRing(wB, rB);
  for (let d = 1; d <= domeRings; d++) {
    const a = (d / (domeRings + 1)) * (Math.PI * 0.5);
    pushWristRing(add3(wB, mul3(cT, Math.sin(a) * domeLen)), rB * Math.cos(a));
  }
  const wRows = 2 + domeRings;
  for (let j = 0; j + 1 < wRows; j++) {
    for (let k = 0; k < cols; k++) {
      const a = j * stride + k, b = a + 1, c = (j + 1) * stride + k + 1, d = (j + 1) * stride + k;
      wIdx.push(a, d, c, a, c, b);
    }
  }
  const tipCenter = wPos.length / 3;
  const wTip = add3(wB, mul3(cT, domeLen));
  wPos.push(wTip[0], wTip[1], wTip[2]);
  const lastRow = (wRows - 1) * stride;
  for (let k = 0; k < cols; k++) {
    wIdx.push(tipCenter, lastRow + k, lastRow + k + 1);
  }
  const wrist = new THREE.BufferGeometry();
  wrist.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  wrist.setIndex(wIdx);
  wrist.computeVertexNormals();

  return { outer, inner, wrist };
}

/** The cel shader of the wrist, with a thin ink rim so the wrist stands apart inside the cuff. */
function wristMat(w: SleeveGpu['wrist']): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vN;
      void main() {
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vN;
      void main() {
        vec3 n = gl_FrontFacing ? normalize(vN) : -normalize(vN);
        vec3 L = normalize(${vec3(w.light)});
        float ndl = dot(n, L);
        float rim = 1.0 - abs(n.z);
        vec3 lit = ${vec3(w.lit)};
        vec3 shd = ${vec3(w.shade)};
        vec3 col = ndl > ${glf(w.step)} ? lit : shd;
        if (rim > ${glf(w.rimAt)}) col = ${vec3(w.ink)};
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** One cel-shaded sleeve of side s (chest space): the tube, the inside of the cuff, the wrist. */
export function makeSleeve(def: SleeveDef, s: -1 | 1, S: V3, E: V3, W: V3, chestFwd: V3 = [0, 0, 1]): THREE.Group {
  const g = new THREE.Group();
  g.name = s < 0 ? 'sleeveR' : 'sleeveL';
  const geos = buildSleeveGeos(def, s, S, E, W, chestFwd);
  g.add(new THREE.Mesh(geos.outer, sleeveMat(def.gpu.shader, s)));
  g.add(new THREE.Mesh(geos.inner, new THREE.MeshBasicMaterial({ color: def.gpu.inner.col[s < 0 ? 0 : 1], side: THREE.DoubleSide })));
  g.add(new THREE.Mesh(geos.wrist, wristMat(def.gpu.wrist)));
  return g;
}

/**
 * A sleeve of `def` for a figure layer: `makeSleeve` at the definition's rest arm, each mesh in the sheet materials
 * of `style` (`sheetMat`, not merged: each draw sets its vertices) with the ink hull `hull` on the tube and the wrist.
 * Hidden until a draw sets it (`sleeveGeos`) and places it on the chest (`placeOn`).
 */
export function sleevePiece(def: SleeveDef, s: -1 | 1, style: FigureStyle, hull: readonly [THREE.ShaderMaterial, THREE.ShaderMaterial]): THREE.Group {
  const [S, E, W] = def.gpu.rest, m = (p: V3): V3 => [s * p[0], p[1], p[2]];
  const g = makeSleeve(def, s, m(S), m(E), m(W));
  g.children.forEach((o, i) => {
    const mesh = o as THREE.Mesh;
    mesh.material = sheetMat(mesh.material as THREE.Material, style);
    mesh.frustumCulled = false;
    if (i !== 1) outline(mesh, hull);
  });
  g.matrixAutoUpdate = false;
  g.visible = false;
  return g;
}

/** Put the sleeve of S, E, W (chest space) into the meshes of a `sleevePiece` (the grids keep their size, so only the
 *  vertices and the normals change). */
export function sleeveGeos(def: SleeveDef, g: THREE.Group, s: -1 | 1, S: V3, E: V3, W: V3) {
  const geos = buildSleeveGeos(def, s, S, E, W);
  [geos.outer, geos.inner, geos.wrist].forEach((src, i) => {
    const dst = (g.children[i] as THREE.Mesh).geometry;
    for (const n of ['position', 'normal', 'tan'] as const) {
      const a = dst.getAttribute(n) as THREE.BufferAttribute | undefined;
      if (!a) continue;
      (a.array as Float32Array).set(src.getAttribute(n).array as Float32Array);
      a.needsUpdate = true;
    }
    dst.computeBoundingSphere();
    src.dispose();
  });
}

// ---------- the part ----------

/** An arm's sleeve of a solved pose. */
export interface SleeveState { s: -1 | 1; l: Limb; layer: number; chest: Xf }

/** The options of `sleevePart`: the poses that wear the sleeves (default all); `push`: an arm on the top layer comes in
 *  front of what draws over the head (`armPush`). */
export interface SleevePartOpts<P> {
  when?: (p: P) => boolean;
  push?: boolean;
}

/**
 * The sleeves of `def` as a part (`figure/part`) : `sleevePiece` and `sleeveGeos`, the ink hull 2
 * lines wide. The debug tag: part `sleeve`, the arm's side and layer.
 */
export function sleevePart<P extends FigurePose>(def: SleeveDef, o: SleevePartOpts<P> = {}): Part<P, SleeveState[]> {
  const tagOf = (a: SleeveState): PartTag => ({ part: 'sleeve', side: a.s, layer: a.layer });
  return {
    name: 'sleeve',
    solve: (f: FigureSolve<P>) => {
      if (o.when && !o.when(f.p)) return [];
      return f.R.arms.map((a) => ({ s: a.s, l: a.l, layer: a.layer, chest: f.R.b.chest }));
    },
    gpu: {
      build: ({ style, group }) => {
        const hull: [THREE.ShaderMaterial, THREE.ShaderMaterial] = [outlineMat(1, style), outlineMat(-1, style)];
        const sl = ([-1, 1] as const).map((s) => sleevePiece(def, s, style, hull));
        for (const g of sl) group.add(g);
        return { hull, sl };
      },
      update: (h, st, f) => {
        const { hull, sl } = h as { hull: [THREE.ShaderMaterial, THREE.ShaderMaterial]; sl: THREE.Group[] };
        hull[0].uniforms.uW!.value = 2.0 * f.G;
        hull[1].uniforms.uW!.value = -2.0 * f.G;
        for (const g of sl) g.visible = false;
        const mode = rigDebug();
        for (const a of st) {
          const g = sl[a.s < 0 ? 0 : 1]!, Xi = a.chest.inv(), lift = o.push ? armPush(f, a.layer, a.l.b, a.l.c) : 0;
          const up = (q: V3): V3 => [q[0], q[1], q[2] + lift];
          sleeveGeos(def, g, a.s, Xi.apply(a.l.a), Xi.apply(lift ? up(a.l.b) : a.l.b), Xi.apply(lift ? up(a.l.c) : a.l.c));
          placeOn(g, a.chest);
          tintPiece(g, mode ? debugColor(tagOf(a), mode) : null);
        }
      },
    },
  };
}
