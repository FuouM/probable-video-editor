// Igaku's props in the hands of the cast (`@pve/engine/figure/part`; the slots of her character, `heldProps`):
//   phone    a 3D smartphone held in both hands at her chest (`propR`/`propL: 'phone'`): placed between the reach
//            targets of her wrists, its screen turned to her eyes (`phoneFrame`); her hands grip its sides
//            (`phoneGrip`, the `grip` of her hands). GPU: cel-shaded boxes; Canvas2D: its faces that turn to the camera,
//            under her hands. Its GPU update writes the sheet px of its middle into the props record (`PropPlaces`)
//   mic      a TV reporter's handheld mic in one hand (`propR: 'mic', handR: MIC_HAND`; `propL`, `handL` its mirror):
//            its frame follows the hand (`micFrame`), so the pose places it with the arm (`reachR` and `handHintR`
//            give the fist's place and turn). The fist is round the handle (`MIC_GRIP`), the head comes out of the
//            thumb side. GPU: cel-shaded lathes, a box and a ball with ink hulls, depth-tested in the fingers;
//            Canvas2D: the handle under its hand, which draws a fist (`micHands`), the upper part over it (over her
//            face when the head is in front of her mouth). Its GPU update writes the sheet px of its head there
import * as THREE from 'three';
import { Xf, cross3, norm3, sub3, type HandPose, type V3 } from '@pve/engine/puppet';
import type { HandArm, HandDef, HandState } from '@pve/engine/figure/hand';
import type { Bones } from '@pve/engine/figure/body';
import { flatten, outline, outlineMat, placeOn } from '@pve/engine/figure/gpu';
import { lw, type Ink } from '@pve/engine/figure/ink';
import { ARM_HAND, armPush, type Part } from '@pve/engine/figure/part';
import type { CastPose, LagKey, TetoSlots } from './_cast';

/** A 3D prop held in her hand (rendered on the GPU, `phonePart` and `micPart`, depth-tested inside her fingers):
 *  'phone' in both hands, 'mic' in one (with `MIC_HAND`). */
export type HeldProp = 'phone' | 'mic';

/** Sheet px of the last held 3D prop's center (`R` right hand, `L` left hand), written on each GPU build of a figure
 *  that holds one (a held GPU figure does not build, so the values of the build before stay). A scene tracks it. */
export interface PropPlaces {
  R?: [number, number];
  L?: [number, number];
}

/** The phone's size (units): about 0.8 of her hand (95 units from the wrist to the middle fingertip), as a real
 *  phone (150 x 72 mm) to a real hand (185 mm). */
const PHONE_SIZE = { w: 37, h: 77, d: 5 } as const;

/** Her eyes (head space): the phone's screen turns to this point. */
const EYES: V3 = [0, -866, 48];

/**
 * Her right hand's grip on the phone (phone space, see `phoneFrame`; her left hand is its mirror in x): the middle
 * of the palm (`at`), the way the fingers point (`up`, hand +y) and the way the palm faces (`palm`, hand +z, made
 * square to `up`). The palm holds the phone's lower right edge from the side, the fingers lie up its back toward its
 * middle, the thumb comes over the edge onto the screen. Fitted with `.scratch/phone/fit.ts` (no hand sphere in the
 * phone, the thumb tip on the screen, the fingertips on the back of her half), with the shape `PHONE_HAND`.
 */
export const PHONE_GRIP = { at: [-35.2, 34, -5.3] as V3, up: [0.14, -0.89, 0.44] as V3, palm: [0.62, 0.46, -0.64] as V3 };

/** The shape of a hand on the phone (`handR`, `handL` of a pose that holds it): the thumb on the screen (less curl
 *  slides its tip up the screen: a swipe that scrolls the feed; more presses it down: a tap), each finger curled a
 *  little more than the one before it to lie on the back. */
export const PHONE_HAND: HandPose = { curl: [0.62, 0.14, 0.24, 0.31, 0.39], spread: [0.25, 0.03, 0, 0, 0] };

/** `PHONE_HAND` with its thumb curled `thumb` more (a thumb that scrolls or taps). */
export function phoneHand(thumb: number): HandPose {
  const [t, ...f] = PHONE_HAND.curl;
  return { ...PHONE_HAND, curl: [t + thumb, ...f] };
}

/** The middle of the palm from the wrist (units along the hand's +y): 9 hand units at her hand's 2.3. */
const PALM_MID = 9 * 2.3;

/** The hand frame (phone space, the wrist at its origin) of side s of grip g. */
function gripFrame(s: -1 | 1, g = PHONE_GRIP): Xf {
  const m = (v: V3): V3 => [s < 0 ? v[0] : -v[0], v[1], v[2]];
  const ey = norm3(m(g.up)), n = m(g.palm), k = n[0] * ey[0] + n[1] * ey[1] + n[2] * ey[2];
  const ez = norm3([n[0] - ey[0] * k, n[1] - ey[1] * k, n[2] - ey[2] * k]), ex = cross3(ey, ez), at = m(g.at);
  return new Xf([ex[0], ey[0], ez[0], ex[1], ey[1], ez[1], ex[2], ey[2], ez[2]], [at[0] - ey[0] * PALM_MID, at[1] - ey[1] * PALM_MID, at[2] - ey[2] * PALM_MID]);
}

/**
 * The phone's frame (figure space) for a pose that holds it, else null: the origin at its middle, +x across it (her
 * left), +y down along it, +z out of its back (the screen faces -z). Its back turns from her eyes (its x stays
 * her chest's x); it sits so that the wrists of its grip lie halfway between the reach targets of the pose
 * (`reachR`, `reachL`: a pose that holds the phone gives both).
 */
export function phoneFrame(b: Bones, p: CastPose): Xf | null {
  if (p.propR !== 'phone' && p.propL !== 'phone') return null;
  if (!p.reachR || !p.reachL) throw new Error('_tetoprops: a pose that holds the phone gives reachR and reachL');
  const r = b.root.apply(p.reachR), l = b.root.apply(p.reachL), mid: V3 = [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2, (r[2] + l[2]) / 2];
  const ex = b.chest.dir([1, 0, 0]), back = sub3(mid, b.head.apply(EYES)), k = back[0] * ex[0] + back[1] * ex[1] + back[2] * ex[2];
  const ez = norm3([back[0] - ex[0] * k, back[1] - ex[1] * k, back[2] - ex[2] * k]), ey = cross3(ez, ex);
  const R = new Xf([ex[0], ey[0], ez[0], ex[1], ey[1], ez[1], ex[2], ey[2], ez[2]]);
  // the wrists' midpoint (phone space: the grip's wrist at x = 0, both sides alike in y and z) onto the reach
  // targets' midpoint
  const w = gripFrame(-1).t, o = R.apply([0, w[1], w[2]]);
  return new Xf(R.m, [mid[0] - o[0], mid[1] - o[1], mid[2] - o[2]]);
}

/** The `grip` of her hands: the hand frame (figure space) of side s on the phone of a pose that holds it. */
function phoneGrip(b: Bones, p: CastPose, s: -1 | 1): Xf | undefined {
  const F = phoneFrame(b, p);
  return F ? F.mul(gripFrame(s)) : undefined;
}

/** A 3D cel-shaded smartphone in phone space (`phoneFrame`): a dark body, the screen on its -z face, the camera
 *  island on its +z back near the top at her right (-x). */
function makePhone(): THREE.Group {
  const g = new THREE.Group();
  const ink = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const screen = new THREE.MeshBasicMaterial({ color: 0xdcdcdc });
  const white = new THREE.MeshBasicMaterial({ color: 0xf4f2ec });
  const red = new THREE.MeshBasicMaterial({ color: 0xe62020 });
  const { w, h, d } = PHONE_SIZE, z = d / 2;
  const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };
  g.add(
    at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ink), 0, 0, 0),
    at(new THREE.Mesh(new THREE.BoxGeometry(w - 3, h - 7, 0.6), screen), 0, 0, -z - 0.1),
    at(new THREE.Mesh(new THREE.BoxGeometry(10, 17, 0.6), white), -9, -25, z + 0.1),
    at(new THREE.Mesh(new THREE.BoxGeometry(7, 14, 0.8), ink), -9, -25, z + 0.2),
    at(new THREE.Mesh(new THREE.BoxGeometry(4, 4, 1), white), -9, -28.5, z + 0.3),
    at(new THREE.Mesh(new THREE.BoxGeometry(4, 4, 1), red), -9, -21.5, z + 0.3),
  );
  return g;
}

/** The phone's state: its frame (`phoneFrame`) and the 2D draw order of the hands that hold it. */
interface PhoneState { F: Xf; order: number }

/** The faces of the phone box (phone space): the normal, two edge vectors (half sizes) from the middle of the face. */
const PHONE_FACES: readonly { n: V3; a: V3; b: V3 }[] = (() => {
  const { w, h, d } = PHONE_SIZE, X: V3 = [w / 2, 0, 0], Y: V3 = [0, h / 2, 0], Z: V3 = [0, 0, d / 2];
  return [{ n: [0, 0, 1], a: X, b: Y }, { n: [0, 0, -1], a: X, b: Y }, { n: [1, 0, 0], a: Y, b: Z }, { n: [-1, 0, 0], a: Y, b: Z }, { n: [0, 1, 0], a: X, b: Z }, { n: [0, -1, 0], a: X, b: Z }];
})();

/** The phone (`propR`/`propL: 'phone'`) in both hands: on the GPU depth-tested between them, on Canvas2D under the
 *  hands (at their order, before them). Its state is none when the pose holds no phone. Its GPU update writes the
 *  sheet px of its middle into `seen`. */
function phonePart(seen: PropPlaces): Part<CastPose, PhoneState | null, HandArm, LagKey> {
  return {
    name: 'phone',
    solve: (f) => {
      const F = phoneFrame(f.R.b, f.p);
      return F ? { F, order: Math.min(...f.R.arms.map((a) => a.layer)) + 0.5 } : null;
    },
    pieces: (s) => (s ? [{ order: s.order, sub: -1, tag: { part: 'phone', side: 0, layer: s.order - 0.5 }, i: 0 }] : []),
    // the faces that turn to the camera (+z): the back ink with its camera island, the screen paper, the sides ink;
    // each outlined
    paint2d: (c, k, s) => {
      const F = s!.F, st = k.style, quad = (o: V3, a: V3, b: V3) => {
        c.beginPath();
        [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([u, v], i) => {
          const p = F.apply([o[0] + a[0] * u! + b[0] * v!, o[1] + a[1] * u! + b[1] * v!, o[2] + a[2] * u! + b[2] * v!]);
          if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]);
        });
        c.closePath();
      };
      c.save();
      c.lineJoin = 'round';
      c.lineWidth = lw(k, st.lt);
      c.strokeStyle = st.ink;
      for (const { n, a, b } of PHONE_FACES) {
        if (F.dir(n)[2] <= 0) continue;
        const o: V3 = [n[0] * PHONE_SIZE.w / 2, n[1] * PHONE_SIZE.h / 2, n[2] * PHONE_SIZE.d / 2];
        quad(o, a, b);
        c.fillStyle = n[2] < 0 ? st.paper : st.ink;
        c.fill();
        c.stroke();
        if (n[2] > 0) {
          quad([-9, -25, PHONE_SIZE.d / 2], [5, 0, 0], [0, 8.5, 0]);
          c.fillStyle = st.paper;
          c.fill();
        }
      }
      c.restore();
    },
    gpu: {
      build: ({ style, group }) => {
        const hull: [THREE.ShaderMaterial, THREE.ShaderMaterial] = [outlineMat(1, style), outlineMat(-1, style)];
        const g = makePhone();
        for (const { mesh, cel } of flatten(g, style)) if (cel) outline(mesh, hull);
        g.matrixAutoUpdate = false;
        g.visible = false;
        group.add(g);
        return { g, hull };
      },
      update: (h, s, f) => {
        const { g, hull } = h as { g: THREE.Group; hull: [THREE.ShaderMaterial, THREE.ShaderMaterial] };
        g.visible = false;
        if (!s) return;
        const F = s.F;
        hull[0].uniforms.uW!.value = 2.0 * f.G;
        hull[1].uniforms.uW!.value = -2.0 * f.G;
        placeOn(g, F);
        // the sheet px of its middle, through the canvas transform of the draw
        const pt = F.t, { m, x, y, scale } = f.at;
        const sx = m.a * (pt[0] * scale + x) + m.c * (pt[1] * scale + y) + m.e;
        const sy = m.b * (pt[0] * scale + x) + m.d * (pt[1] * scale + y) + m.f;
        seen.R = seen.L = [Math.round(sx), Math.round(sy)];
      },
    },
  };
}

/** The mic (mic space, units): the middle of the fist on its axis at the origin, +y up the handle to the head. A black
 *  handle (radius `r`, from `bottom`, about her hand's length), a collar, the flag cube (`flag.size` wide, its middle
 *  at `flag.y`) just under the head ball. */
const MIC_SIZE = { r: 11, bottom: -62, collar: { r: 13.5, from: 46, to: 62 }, flag: { size: 40, y: 82 }, head: { r: 22, y: 117 } } as const;

/** The middle of the mic's head (mic space): `micFrame(...).apply(MIC_HEAD)` is where a scene finds it. */
const MIC_HEAD: V3 = [0, MIC_SIZE.head.y, 0];

/** The mark on the sides of the flag (a live field report). */
const MIC_MARK = '中継';
const MIC_FONT = '"Yu Gothic", "Meiryo", "MS Gothic", sans-serif';

/**
 * The handle in the right hand (hand space, hand units, x as the right hand's mesh; the left hand is its mirror in
 * x): its axis goes through `at` toward the head (`up`): out of the thumb side, a little toward the fingers and out
 * of the palm. Fitted with `.scratch/mic/fit.ts` (no hand sphere in the handle, the fingers and the palm on it), with
 * the shape `MIC_HAND`.
 */
const MIC_GRIP = { at: [0, 15.85, 9.8] as V3, up: [-0.99, 0.08, 0.07] as V3 };

/** The fist round the handle (`handR`, `handL` of a pose that holds the mic): the fingers curled round it, the thumb
 *  over them. */
export const MIC_HAND: HandPose = { curl: [1, 0.6, 0.7, 0.64, 0.51], spread: [-0.35, 0.02, 0, -0.02, -0.05] };

/** The mic's frame (figure space) in the hand of side s at hand frame H (`HandOut.frame`, the wrist turn in it), for a
 *  hand of `k` hand units a figure unit (`HandDef.scale`): +y along `MIC_GRIP.up`, +z the way the palm faces (made
 *  square to the axis). */
export function micFrame(H: Xf, s: -1 | 1, k: number): Xf {
  const m = (v: V3): V3 => [s < 0 ? v[0] : -v[0], v[1], v[2]];
  const ey = norm3(m(MIC_GRIP.up)), ez = norm3([-ey[0] * ey[2], -ey[1] * ey[2], 1 - ey[2] * ey[2]]), ex = cross3(ey, ez);
  const at = m(MIC_GRIP.at);
  return H.mul(new Xf([ex[0], ey[0], ez[0], ex[1], ey[1], ez[1], ex[2], ey[2], ez[2]], [at[0] * k, at[1] * k, at[2] * k]));
}

/** A hand on the mic draws a fist on Canvas2D (`handPart` of `figure/hand`, wrapped): the flat hand has its own
 *  skeleton, so `MIC_HAND` would show it half open. */
function micHands(part: Part<CastPose, HandState[]>): Part<CastPose, HandState[]> {
  return {
    ...part,
    solve: (f) => part.solve(f).map((h) => ((h.s < 0 ? f.p.propR : f.p.propL) === 'mic' ? { ...h, kind: 'fist' } : h)),
  };
}

/** The cel shader of a mic piece: three steps of the light (deep, mid, lit), and `mark` (GLSL that may change `col`
 *  from `vUv` and the local normal `vL`) with its uniforms (a texture is a sampler2D, else a vec3). */
function micMat(deep: readonly number[], mid: readonly number[], lit: readonly number[], mark = '', uniforms: Record<string, THREE.IUniform> = {}): THREE.ShaderMaterial {
  const v = (c: readonly number[]) => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;
  const decl = Object.entries(uniforms).map(([n, u]) => `uniform ${u.value instanceof THREE.Texture ? 'sampler2D' : 'vec3'} ${n};`).join('\n');
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec3 vN;
      varying vec3 vL;
      varying vec2 vUv;
      void main() {
        vN = normalize(normalMatrix * normal);
        vL = normal;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      ${decl}
      varying vec3 vN;
      varying vec3 vL;
      varying vec2 vUv;
      void main() {
        vec3 n = gl_FrontFacing ? normalize(vN) : -normalize(vN);
        float ndl = dot(n, normalize(vec3(-0.35, 0.55, 0.76)));
        vec3 col = ndl > 0.74 ? ${v(lit)} : ndl > 0.2 ? ${v(mid)} : ${v(deep)};
        ${mark}
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** A 3D cel-shaded mic in mic space (`MIC_SIZE`): the handle and the collar as lathes, the flag cube with the mark on
 *  its sides, the head ball with a fine grid. */
function makeMic(style: { accent: string; paper: string }): THREE.Group {
  const { r, bottom, collar: cl, flag, head } = MIC_SIZE;
  const g = new THREE.Group();
  const lathe = (pts: readonly (readonly [number, number])[], mat: THREE.Material) =>
    new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24), mat);
  // the mark: white on black (a mask), drawn once
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#fff';
  c.font = `bold 50px ${MIC_FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(MIC_MARK, 64, 66);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const red = new THREE.Color(style.accent).toArray(), paper = new THREE.Color(style.paper).toArray(), k = (c: number[], f: number) => c.map((x) => x * f);
  g.add(
    lathe([[0, bottom], [r - 3, bottom], [r - 0.6, bottom + 1.5], [r, bottom + 5], [r, cl.from + 1], [0, cl.from + 1]],
      micMat([0.003, 0.0035, 0.004], [0.006, 0.0065, 0.007], [0.03, 0.032, 0.035])),
    lathe([[0, cl.from], [cl.r - 1.5, cl.from], [cl.r, cl.from + 1.5], [cl.r, cl.to - 1.5], [cl.r - 1.5, cl.to], [0, cl.to]],
      micMat([0.02, 0.02, 0.022], [0.06, 0.06, 0.065], [0.25, 0.25, 0.26])),
  );
  // the flag: the mark on its four sides (read from outside: figure space is a mirror of the view, so u turns)
  const box = new THREE.Mesh(new THREE.BoxGeometry(flag.size, flag.size, flag.size), micMat(k(red, 0.45), k(red, 0.75), red,
    'if (abs(vL.y) < 0.5) col = mix(col, uMark, texture2D(uMap, vec2(1.0 - vUv.x, vUv.y)).r);', { uMark: { value: new THREE.Color().fromArray(paper) }, uMap: { value: tex } }));
  box.position.y = flag.y;
  // the head: a dark grey ball under a fine lighter grid (the mesh of its windscreen)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(head.r, 28, 18), micMat([0.012, 0.012, 0.013], [0.03, 0.03, 0.032], [0.07, 0.07, 0.075],
    'vec2 q = fract(vUv * vec2(20.0, 10.0)); if (min(q.x, q.y) < 0.16) col = mix(col, uMark, 0.5);', { uMark: { value: new THREE.Color(0.3, 0.3, 0.31) } }));
  ball.position.y = head.y;
  g.add(box, ball);
  return g;
}

/** The convex hull (2D, x and y) of points `pts`, counterclockwise. */
function hull2(pts: readonly V3[]): [number, number][] {
  const p = pts.map((q): [number, number] => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (src: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of src) {
      while (h.length > 1) {
        const a = h[h.length - 2]!, b = h[h.length - 1]!;
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half(p.slice().reverse())];
}

/** The mic on Canvas2D (figure space) at frame F: the handle (`top` false) or the collar, the flag and the head (`top`
 *  true), the far ones first. A lathe is the hull of its end rings; the flag the faces that turn to the camera, the
 *  mark on its sides; the head a disc under a grid. */
function paintMic2d(c: CanvasRenderingContext2D, k: Ink, F: Xf, top: boolean) {
  const st = k.style, { r, bottom, collar: cl, flag, head } = MIC_SIZE, line = lw(k, st.lt);
  const tube = (y0: number, y1: number, rr: number, fill: string) => {
    const pts: V3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(F.apply([Math.cos(a) * rr, y0, Math.sin(a) * rr]), F.apply([Math.cos(a) * rr, y1, Math.sin(a) * rr]));
    }
    const h = hull2(pts);
    c.beginPath();
    h.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  };
  const handle = () => {
    tube(bottom, cl.from + 1, r, st.ink);
    // a shine down the handle on the side of the light (up and left on the sheet)
    const a = F.apply([0, bottom + 8, 0]), b = F.apply([0, cl.from - 4, 0]);
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    if (nx + ny > 0) { nx = -nx; ny = -ny; }
    c.beginPath();
    c.moveTo(a[0] + nx * r * 0.5, a[1] + ny * r * 0.5);
    c.lineTo(b[0] + nx * r * 0.5, b[1] + ny * r * 0.5);
    c.strokeStyle = st.tone(0.45);
    c.lineWidth = lw(k, 1.6);
    c.stroke();
    c.strokeStyle = st.ink;
    c.lineWidth = line;
  };
  const flagCube = () => {
    const h = flag.size / 2;
    for (const n of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as V3[]) {
      if (F.dir(n)[2] <= 0) continue;
      // the face's edges: a across it, b along the mic (+y) or across it (top and bottom)
      const A: V3 = n[0] ? [0, 0, 1] : [1, 0, 0], B: V3 = n[1] ? [0, 0, 1] : [0, 1, 0];
      const o: V3 = [n[0] * h, flag.y + n[1] * h, n[2] * h];
      c.beginPath();
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([u, v], i) => {
        const p = F.apply([o[0] + (A[0] * u! + B[0] * v!) * h, o[1] + (A[1] * u! + B[1] * v!) * h, o[2] + (A[2] * u! + B[2] * v!) * h]);
        if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]);
      });
      c.closePath();
      c.fillStyle = st.accent;
      c.fill();
      c.stroke();
      if (n[1]) continue;
      // the mark: its x across the face, its y down the mic; turned over where the face would show it mirrored
      const O = F.apply(o), a = F.dir(A), b = F.dir(B);
      const flip = a[0] * -b[1] - a[1] * -b[0] < 0 ? -1 : 1;
      c.save();
      c.transform(a[0] * flip, a[1] * flip, -b[0], -b[1], O[0], O[1]);
      c.fillStyle = st.paper;
      c.font = `bold 15px ${MIC_FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(MIC_MARK, 0, 0.5);
      c.restore();
    }
  };
  const ball = () => {
    const P = F.apply(MIC_HEAD), R = head.r;
    c.beginPath();
    c.arc(P[0], P[1], R, 0, Math.PI * 2);
    c.fillStyle = st.tone(0.22);
    c.fill();
    // the windscreen's mesh: a fine cross grid, clipped to the ball
    c.save();
    c.clip();
    c.beginPath();
    for (let d = -R * 2; d <= R * 2; d += 5) {
      c.moveTo(P[0] + d - R, P[1] - R);
      c.lineTo(P[0] + d + R, P[1] + R);
      c.moveTo(P[0] + d + R, P[1] - R);
      c.lineTo(P[0] + d - R, P[1] + R);
    }
    c.strokeStyle = st.tone(0.55);
    c.lineWidth = lw(k, 0.5);
    c.stroke();
    c.restore();
    c.beginPath();
    c.arc(P[0], P[1], R, 0, Math.PI * 2);
    c.stroke();
  };
  const items: { z: number; draw: () => void }[] = top ? [
    { z: F.apply([0, (cl.from + cl.to) / 2, 0])[2], draw: () => tube(cl.from, cl.to, cl.r, st.tone(0.3)) },
    { z: F.apply([0, flag.y, 0])[2], draw: flagCube },
    { z: F.apply(MIC_HEAD)[2], draw: ball },
  ] : [{ z: 0, draw: handle }];
  c.save();
  c.lineJoin = 'round';
  c.lineWidth = line;
  c.strokeStyle = st.ink;
  for (const it of items.sort((a, b) => a.z - b.z)) it.draw();
  c.restore();
}

/** Her mouth (head space): a mic head in front of it draws over her face on Canvas2D. */
const MOUTH: V3 = [0, -815, 45];

/** A held mic: its side, its frame (`micFrame`), the arm (its draw layer, elbow, wrist), the 2D order of its handle
 *  (`order`, `sub`) and of its upper part (`top`). */
interface MicState { s: -1 | 1; F: Xf; layer: number; E: V3; W: V3; order: number; sub: number; top: number }

/** The mic (`propR`/`propL: 'mic'`) in one hand of `k` hand units a figure unit: on the GPU depth-tested in the fist
 *  (with the hand's push of a top layer arm, `armPush`); on Canvas2D the handle just under its hand (the hand's order
 *  of `handPart`, under its `sub`), the collar, flag and head just over it, or over her face (the order of the arms of
 *  layer 3) when the head is in front of her mouth. Pieces: 2 i the handle, 2 i + 1 the upper part of mic i. Its GPU
 *  update writes the sheet px of each head into `seen`. */
function micPart(k: number, seen: PropPlaces): Part<CastPose, MicState[], HandArm, LagKey> {
  return {
    name: 'mic',
    solve: (f) => {
      const sleeve = f.ch.get(ARM_HAND), out: MicState[] = [], mouth = f.R.b.head.apply(MOUTH)[2];
      f.R.arms.forEach((a, i) => {
        if ((a.s < 0 ? f.p.propR : f.p.propL) !== 'mic' || !a.hand) return;
        const sl = sleeve?.[i], F = micFrame(a.hand.frame, a.s, k), order = a.layer === 0 ? 0 : a.layer + 0.5;
        out.push({
          s: a.s, F, layer: a.layer, E: a.l.b, W: a.l.c,
          order, sub: (sl ? 3 * i + (sl.front ? 2 : 0) : 0) - 0.5,
          top: a.layer > 0 && F.apply(MIC_HEAD)[2] > mouth ? 3.5 : order,
        });
      });
      return out;
    },
    pieces: (st) => st.flatMap((m, i) => {
      const tag = { part: 'mic', side: m.s, layer: m.layer };
      return [{ order: m.order, sub: m.sub, tag, i: 2 * i }, { order: m.top, sub: m.sub + 1, tag, i: 2 * i + 1 }];
    }),
    paint2d: (c, ik, st, piece) => paintMic2d(c, ik, st[piece.i >> 1]!.F, (piece.i & 1) === 1),
    gpu: {
      build: ({ style, group }) => {
        const hull: [THREE.ShaderMaterial, THREE.ShaderMaterial] = [outlineMat(1, style), outlineMat(-1, style)];
        // one mic for each hand
        const gs = [makeMic(style), makeMic(style)];
        for (const g of gs) {
          for (const { mesh, cel } of flatten(g, style)) if (cel) outline(mesh, hull);
          g.matrixAutoUpdate = false;
          g.visible = false;
          group.add(g);
        }
        return { gs, hull };
      },
      update: (h, st, f) => {
        const { gs, hull } = h as { gs: THREE.Group[]; hull: [THREE.ShaderMaterial, THREE.ShaderMaterial] };
        for (const g of gs) g.visible = false;
        hull[0].uniforms.uW!.value = 2.0 * f.G;
        hull[1].uniforms.uW!.value = -2.0 * f.G;
        for (const m of st) {
          const lift = armPush(f, m.layer, m.E, m.W), F = m.F;
          placeOn(gs[m.s < 0 ? 0 : 1]!, lift ? new Xf(F.m, [F.t[0], F.t[1], F.t[2] + lift]) : F);
          // the sheet px of its head, through the canvas transform of the draw
          const pt = F.apply(MIC_HEAD), { m: M, x, y, scale } = f.at;
          const sx = M.a * (pt[0] * scale + x) + M.c * (pt[1] * scale + y) + M.e;
          const sy = M.b * (pt[0] * scale + x) + M.d * (pt[1] * scale + y) + M.f;
          seen[m.s < 0 ? 'R' : 'L'] = [Math.round(sx), Math.round(sy)];
        }
      },
    },
  };
}

/** The slots of the props in the hands of a character (`TetoSlots`) whose hand is `hand` (the mic's grip is in its
 *  hand units): the fist round the mic, the phone and the mic after her hands, the grip on the phone. The props write
 *  their sheet px into `seen` (`PropPlaces`). */
export function heldProps(hand: HandDef, seen: PropPlaces): TetoSlots<CastPose> {
  return { hand: micHands, afterHands: [phonePart(seen), micPart(hand.scale, seen)], grip: phoneGrip };
}
