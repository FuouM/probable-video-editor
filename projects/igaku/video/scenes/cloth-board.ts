// The cloth lab board: the cases of `_clothcases.ts` (L0 rest .. L6 straps) and Teto's own cloth (T cases) in four
// views, the same cloth mesh drawn by Canvas2D (top row, cells sorted by depth with the limbs) and by three.js on the
// GPU (bottom row, depth buffer). `pve board video/scenes/cloth-board.ts -p igaku --at a,b,.. --sheet out.png`. Board
// time picks the case: case k of n (`LAB`) owns k/n..(k+1)/n. The first half of its window shows the four views. The
// second half zooms one view at 3.4x: Canvas2D debug colours, Canvas2D print art (`paintCloth`) and the GPU, side by
// side: view v at (k + 0.5 + 0.0625 + v * 0.125) / n.
// Debug colours: each layer has a hue. The outside of the cloth is light, the inside (the lining) dark. Limbs are grey.
// A hatch marks the cells that a limb point reaches into (penetration).
import * as THREE from 'three';
import { Scene, type Frame } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import type { Capsule } from '@pve/engine/drape';
import { depthOrder, type SortCell, type SortPiece } from '@pve/engine/depthsort';
import { paintCloth, refineGrid, type PaintGrid, type PaintLimb } from '@pve/engine/clothpaint';
import { label, print2d, type Print2D } from './_print2d';
import { solveLayers } from '@pve/engine/cloth';
import { CASES, type ClothMesh } from './_clothcases';
import { CAST, act, tetoClothOf } from './_cast';

/** A case of the board: its meshes (inside first) and the colliders they hang on. */
interface LabCase { id: string; name: string; solve: () => { meshes: ClothMesh[]; caps: Capsule[] } }

/**
 * Teto's cloth as `clothOf` solves it for a pose (no motion): the underskirt, the tail, the pleated skirt and the
 * straps, with her hips and legs. Turned into figure space (the rig's view of the pose at `yaw`), the waist at 0: the
 * lab's front view is the picture of `pve rig sweep <pose> yaw=<yaw>`.
 */
function tetoCase(id: string, actName: 'crouch' | 'kick', t: number, yaw: number): LabCase {
  return {
    id,
    name: `Teto act:${actName}@${t} yaw=${yaw} (clothOf, figure space)`,
    solve: () => {
      const C = tetoClothOf(CAST, act(CAST, actName, t, yaw)), X = C.X, o = X.apply([0, -536, 0]);
      const fig = (p: readonly number[]): V3 => {
        const q = X.apply([p[0]!, p[1]!, p[2]!]);
        return [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
      };
      const move = (m: ClothMesh): ClothMesh => {
        const pos = new Float32Array(m.pos.length);
        for (let i = 0; i < pos.length; i += 3) pos.set(fig([m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!]), i);
        return { ...m, pos };
      };
      // the underskirt keeps its skirt's pleat signs: without them the art tile knows it as the underskirt
      const m = C.meshes, meshes = [{ ...move(m.under!), pleat: undefined }, move(m.tail!), move(m.sk!), move(m.strap!), move(m.loop!)];
      const caps = C.caps.map((c): Capsule => ({ ...c, a: fig(c.a), b: fig(c.b) }));
      return { meshes, caps };
    },
  };
}

const LAB: LabCase[] = [
  ...CASES.map((cs): LabCase => ({ id: cs.id, name: cs.name, solve: () => ({ meshes: solveLayers(cs.layers(), cs.motion), caps: cs.motion(1) }) })),
  tetoCase('T0', 'crouch', 0.5, -2.3333),
  tetoCase('T1', 'crouch', 0.5, -1.6667),
  tetoCase('T2', 'crouch', 0.5, -0.3333),
  tetoCase('T3', 'crouch', 0.5, 0.3333),
  tetoCase('T4', 'crouch', 0.5, -1),
  tetoCase('T5', 'kick', 0.5, 0.5),
];

type V3 = [number, number, number];

/** The four views: yaw about y, then pitch about x (rad), and a name. */
const VIEWS: [number, number, string][] = [[0, 0, 'front'], [0.75, 0.12, '3/4'], [Math.PI / 2, 0, 'side'], [0, 1.25, 'from above']];
/** The grid of the four views: tile size and the place of the waist in a tile (px), at SCALE px per unit. */
const TW = 480, TH = 540, SCALE = 2, CY = 120;

/** A tile: its box on the frame (px), the view, the scale (px per unit), the waist's y in the tile, the renderer
 *  (Canvas2D debug colours, Canvas2D print art, or the GPU). */
interface Tile { x: number; y: number; w: number; h: number; view: number; s: number; cy: number; gpu: boolean; art?: boolean }
/** Layer hues: outside, inside. */
const HUE: [string, string, number][] = [['#e8c547', '#6b5a1c', 0xe8c547], ['#e5484d', '#6e1d22', 0xe5484d], ['#4a90e2', '#1d3c66', 0x4a90e2], ['#3fbf6f', '#17542f', 0x3fbf6f], ['#3fbf6f', '#17542f', 0x3fbf6f]];

const view = (yaw: number, pitch: number) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // yaw turns the figure (its left side comes toward the camera), pitch tips the top toward the camera (a view from
  // above: the front of the figure goes down the screen)
  return (p: V3): V3 => {
    const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy;
    return [x, p[1] * cp + z0 * sp, -p[1] * sp + z0 * cp];
  };
};

/** The cells of a mesh: four point indices each (k, k+1 on row j and j+1). */
function cellIdx(m: ClothMesh): [number, number, number, number][] {
  const out: [number, number, number, number][] = [], K = m.cols, ring = m.closed ? K : K - 1;
  for (let j = 0; j + 1 < m.rows; j++) {
    for (let k = 0; k < ring; k++) {
      const k1 = (k + 1) % K;
      out.push([j * K + k, j * K + k1, (j + 1) * K + k1, (j + 1) * K + k]);
    }
  }
  return out;
}

const pt = (m: ClothMesh, i: number): V3 => [m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!];

/** Distance from p to the surface of capsule c (negative inside). */
function capDist(p: V3, c: Capsule): number {
  const d = [c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]], L2 = d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - c.a[0]) * d[0]! + (p[1] - c.a[1]) * d[1]! + (p[2] - c.a[2]) * d[2]!) / L2));
  const q = [c.a[0] + d[0]! * t, c.a[1] + d[1]! * t, c.a[2] + d[2]! * t];
  return Math.hypot(p[0] - q[0]!, p[1] - q[1]!, p[2] - q[2]!) - (c.r + ((c.rb ?? c.r) - c.r) * t);
}

interface Item { z: number; draw: (c: CanvasRenderingContext2D) => void }

/** One Canvas2D tile: the cloth cells and the limb pieces in the order of `depthOrder` (a cell and a limb piece that
 *  overlap are ordered by the depths on one camera ray, the rest by depth). */
function drawTile2D(c: CanvasRenderingContext2D, t: Tile, meshes: ClothMesh[], caps: Capsule[]) {
  const [yaw, pitch] = VIEWS[t.view]!, SCALE = t.s;
  const P = view(yaw, pitch), S = (p: V3): [number, number] => [t.x + t.w / 2 + p[0] * SCALE, t.y + t.cy + p[1] * SCALE];
  c.save();
  c.beginPath();
  c.rect(t.x, t.y, t.w, t.h);
  c.clip();
  const items: Item[] = [], cells: (SortCell & { it: Item })[] = [];
  // the limbs as pieces along the axis (a sphere sweep), each its own depth
  const pieces: SortPiece[] = [];
  for (const cap of caps) {
    const a = P(cap.a), b = P(cap.b), rb = cap.rb ?? cap.r, n = 8;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, L = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      const pa = L(u0), pb = L(u1), r0 = cap.r + (rb - cap.r) * u0, r1 = cap.r + (rb - cap.r) * u1;
      pieces.push({ a: pa, b: pb, ra: r0, rb: r1 });
      items.push({
        z: (pa[2] + pb[2]) / 2,
        draw: (c) => {
          const [x0, y0] = S(pa), [x1, y1] = S(pb);
          c.lineCap = 'round';
          c.strokeStyle = '#2b2b2b';
          c.lineWidth = (r0 + r1) * SCALE + 3;
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
          c.strokeStyle = '#b8b8b8';
          c.lineWidth = (r0 + r1) * SCALE;
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        },
      });
    }
  }
  meshes.forEach((m, li) => {
    const W = m.pos.length / 3, V: V3[] = [];
    for (let i = 0; i < W; i++) V.push(P(pt(m, i)));
    const inside = new Uint8Array(W);
    for (let i = 0; i < W; i++) if (caps.some((cp) => capDist(pt(m, i), cp) < -0.5)) inside[i] = 1;
    for (const q of cellIdx(m)) {
      const [p0, p1, p2, p3] = q.map((i) => V[i]!) as [V3, V3, V3, V3];
      // the normal of the cell in view space: +z faces the camera. Row 0 is the waist and k goes round toward +x from
      // the front, so (p1 - p0) x (p3 - p0) points out of a skirt
      const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
      const nz = e1[0]! * e2[1]! - e1[1]! * e2[0]!;
      const nx = e1[1]! * e2[2]! - e1[2]! * e2[1]!, ny = e1[2]! * e2[0]! - e1[0]! * e2[2]!;
      const nl = Math.hypot(nx, ny, nz) || 1, lit = 0.6 + 0.4 * Math.abs(nz / nl);
      const out = nz > 0;
      const hue = HUE[li % HUE.length]!, hit = q.some((i) => inside[i]);
      const x = (p0[0] + p1[0] + p2[0] + p3[0]) / 4, y = (p0[1] + p1[1] + p2[1] + p3[1]) / 4;
      const zc = (p0[2] + p1[2] + p2[2] + p3[2]) / 4;
      // close layers: the outer layer sorts in front where its outside faces the camera, behind where it turns away
      const z = zc + li * 1.5 * (out ? 1 : -1);
      let size = 0;
      for (const p of [p0, p1, p2, p3]) size = Math.max(size, Math.hypot(p[0] - x, p[1] - y));
      const it: Item = {
        z,
        draw: (c) => {
          c.beginPath();
          for (let i = 0; i < 4; i++) { const [sx, sy] = S([p0, p1, p2, p3][i]!); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }
          c.closePath();
          c.globalAlpha = 1;
          c.fillStyle = out ? hue[0] : hue[1];
          c.fill();
          c.fillStyle = `rgba(0,0,0,${(1 - lit).toFixed(3)})`;
          c.fill();
          c.lineWidth = 0.7;
          c.strokeStyle = 'rgba(0,0,0,0.45)';
          c.stroke();
          if (hit) {
            c.save(); c.clip();
            c.strokeStyle = '#000'; c.lineWidth = 1.5;
            const [sx, sy] = S([x, y, 0]);
            for (let d = -30; d <= 30; d += 6) { c.beginPath(); c.moveTo(sx + d - 20, sy - 20); c.lineTo(sx + d + 20, sy + 20); c.stroke(); }
            c.restore();
          }
        },
      };
      cells.push({ it, m: [x, y, zc], z, size });
    }
  });
  const { order, breaks } = depthOrder(pieces, cells), np = items.length;
  for (const i of order) (i < np ? items[i]! : cells[i - np]!.it).draw(c);
  c.restore();
  return breaks;
}

/** The rest angle of column k of a lab mesh (the cases build closed rings from -pi and open panels by `phi`). */
const phiOf = (m: ClothMesh, k: number) => (m.phi ? m.phi[k]! : -Math.PI + (2 * Math.PI * k) / m.cols);

/** One Canvas2D tile in the art of a print figure (`paintCloth`): the skirt black on one half and white on the other,
 *  a red hem band, pleat folds, a dark lining, an ink outline. The limbs are plain grey with an ink edge. */
function drawArt(c: CanvasRenderingContext2D, t: Tile, meshes: ClothMesh[], caps: Capsule[]): number {
  const [yaw, pitch] = VIEWS[t.view]!, s = t.s, P = view(yaw, pitch);
  // canvas space: x, y on the canvas, z in the same units (the order compares 3D distances)
  const C = (p: V3): V3 => { const v = P(p); return [t.x + t.w / 2 + v[0] * s, t.y + t.cy + v[1] * s, v[2] * s]; };
  c.save();
  c.beginPath();
  c.rect(t.x, t.y, t.w, t.h);
  c.clip();
  const INK = '#151515', PAPER = '#f4f1e8', RED = '#d8283a';
  const grids: PaintGrid[] = meshes.map((m, li) => {
    const raw: V3[] = [];
    for (let i = 0; i < m.cols * m.rows; i++) raw.push(C(pt(m, i)));
    // the kind of garment by its shape: a strip of two columns is a strap, an open panel the tail, a closed ring with
    // pleats the skirt, a closed ring without them the underskirt
    const strap = m.cols <= 2, tail = !strap && !m.closed, under = m.closed && !m.pleat?.some((s) => s !== 0);
    // the solver's cage refined as Teto paints it: 3 cells a cell down the garment, the columns kept (sharp pleats)
    const sc = 1, sr = 3, g = refineGrid(raw, m.cols, m.rows, m.closed, sc, sr);
    // the hem band: the solver's last `hemRows` cells down
    const hemFrom = (m.rows - 1 - (m.hemRows ?? 2)) * sr;
    const coarse = (K: number) => Math.min(m.cols - 1, Math.floor(K / sc));
    return {
      pts: g.pts, cols: g.cols, rows: g.rows, closed: m.closed, layer: li, onTop: strap,
      fill: (k, j, out) => {
        if (strap) return RED;
        if (under) return out ? '#c9c6bd' : '#8f8c84';
        if (out && j >= hemFrom) return RED;
        const ink = tail || phiOf(m, coarse(k)) < 0.01;
        return out ? (ink ? INK : PAPER) : ink ? '#3a3a3a' : '#a9a69c';
      },
      edge: (kind, k, j, out) => {
        if (strap || !out) return null;
        if (kind === 'row' && j === hemFrom) return { w: 1.35 * s * 0.5, col: INK };
        if (kind === 'col' && k % sc === 0 && m.pleat?.[k / sc] === -1) return { w: 1.4 * s * 0.5, col: phiOf(m, k / sc) < 0.01 ? '#8a8a8a' : INK };
        return null;
      },
      outline: { w: 2.5 * s * 0.5, col: INK },
      fold: { w: 1.1 * s * 0.5, col: INK },
    };
  });
  const limbs: PaintLimb[] = caps.map((cp) => {
    const a = C(cp.a), b = C(cp.b), ra = cp.r * s, rb = (cp.rb ?? cp.r) * s, n = 4, ps: SortPiece[] = [];
    for (let i = 0; i < n; i++) {
      const L = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      ps.push({ a: L(i / n), b: L((i + 1) / n), ra: ra + (rb - ra) * (i / n), rb: ra + (rb - ra) * ((i + 1) / n) });
    }
    return {
      pieces: ps,
      pad: 3,
      draw: (c) => {
        c.lineCap = 'round';
        c.strokeStyle = INK;
        c.lineWidth = (ra + rb) + 5;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.strokeStyle = '#c9c6bd';
        c.lineWidth = ra + rb;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      },
    };
  });
  const breaks = paintCloth(c, grids, limbs, 3 * s);
  c.restore();
  return breaks;
}

export default class ClothLab extends Scene {
  p!: Print2D;
  three = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-TW / 2, TW / 2, TH / 2, -TH / 2, -2000, 2000);
  root = new THREE.Group();

  override async init() {
    this.p = await print2d(this.ctx);
    this.three.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.4, 1, 0.8);
    this.three.add(sun);
    // the lab's y goes down: flip it (three flips the face winding of a mirrored object)
    this.root.scale.set(1, -1, 1);
    this.three.add(this.root);
  }

  private glMeshes(meshes: ClothMesh[], caps: Capsule[]) {
    for (const o of [...this.root.children]) {
      this.root.remove(o);
      o.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); } });
    }
    meshes.forEach((m, li) => {
      const g = new THREE.BufferGeometry(), idx: number[] = [];
      for (const [a, b, c2, d] of cellIdx(m)) idx.push(a, b, d, b, c2, d);
      g.setAttribute('position', new THREE.BufferAttribute(m.pos.slice(), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const hue = HUE[li % HUE.length]![2];
      this.root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: hue, side: THREE.FrontSide })));
      const back = new THREE.Color(hue).multiplyScalar(0.3);
      this.root.add(new THREE.Mesh(g.clone(), new THREE.MeshLambertMaterial({ color: back, side: THREE.BackSide })));
    });
    for (const cp of caps) {
      const a = new THREE.Vector3(...cp.a), b = new THREE.Vector3(...cp.b), rb = cp.rb ?? cp.r, L = a.distanceTo(b);
      const mat = new THREE.MeshLambertMaterial({ color: 0x9a9a9a });
      if (L > 1e-3) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rb, cp.r, L, 24), mat);
        cyl.position.copy(a).lerp(b, 0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        this.root.add(cyl);
      }
      for (const [p, r] of [[a, cp.r], [b, rb]] as const) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat.clone());
        s.position.copy(p);
        this.root.add(s);
      }
    }
  }

  render(f: Frame, out: THREE.WebGLRenderTarget) {
    const n = LAB.length, k = Math.min(n - 1, Math.floor(f.lt * n)), cs = LAB[k]!, frac = f.lt * n - k;
    const { meshes, caps } = cs.solve();
    const tiles: Tile[] = [];
    if (frac < 0.5) {
      for (let v = 0; v < 4; v++) {
        tiles.push({ x: v * TW, y: 0, w: TW, h: TH, view: v, s: SCALE, cy: CY, gpu: false });
        tiles.push({ x: v * TW, y: TH + 60, w: TW, h: TH - 60, view: v, s: SCALE, cy: CY, gpu: true });
      }
    } else {
      const v = Math.min(3, Math.floor((frac - 0.5) * 8));
      tiles.push({ x: 0, y: 0, w: 640, h: 1080, view: v, s: 3.4, cy: 200, gpu: false });
      tiles.push({ x: 640, y: 0, w: 640, h: 1080, view: v, s: 3.4, cy: 200, gpu: false, art: true });
      tiles.push({ x: 1280, y: 0, w: 640, h: 1080, view: v, s: 3.4, cy: 200, gpu: true });
    }
    const c = this.p.begin();
    c.fillStyle = '#f2f0ea';
    c.fillRect(0, 0, 1920, 1080);
    const breaks = new Map<Tile, number>();
    for (const t of tiles) if (!t.gpu) breaks.set(t, t.art ? drawArt(c, t, meshes, caps) : drawTile2D(c, t, meshes, caps));
    for (const t of tiles) {
      const b = breaks.get(t), note = b ? `  ${b} cycle breaks` : '';
      label(c, `${cs.id} ${VIEWS[t.view]![2]} ${t.gpu ? 'GPU' : t.art ? 'Canvas2D art' : 'Canvas2D'}${note}`, t.x + 16, t.y + 30, { size: 22, font: 'mono' });
    }
    label(c, `${cs.id}: ${cs.name}`, 16, frac < 0.5 ? TH + 34 : 1060, { size: 22, font: 'mono' });
    c.fillStyle = '#000';
    for (const t of tiles) { c.fillRect(t.x + t.w - 1, t.y, 2, t.h); c.fillRect(t.x, t.y + t.h - 1, t.w, 2); }
    this.p.print(out, f.t, { clean: true });
    // the GPU tiles: the same meshes through three.js, one viewport each
    this.glMeshes(meshes, caps);
    const r = this.ctx.renderer, sx = out.width / 1920, sy = out.height / 1080, auto = r.autoClear;
    r.autoClear = false;
    r.setScissorTest(true);
    for (const t of tiles) {
      if (!t.gpu) continue;
      const [yaw, pitch] = VIEWS[t.view]!;
      const box = [t.x * sx, (1080 - t.y - t.h) * sy, t.w * sx, t.h * sy] as const;
      out.viewport.set(...box);
      out.scissor.set(...box);
      r.setRenderTarget(out);
      r.clearDepth();
      // an orthographic camera in lab units (the lab's y goes down, three's y goes up: the root flips it)
      const d = new THREE.Vector3(Math.sin(-yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(-yaw) * Math.cos(pitch));
      const hw = t.w / 2 / t.s, hh = t.h / 2 / t.s;
      this.cam.left = -hw; this.cam.right = hw; this.cam.top = hh; this.cam.bottom = -hh;
      this.cam.updateProjectionMatrix();
      // aim so the waist sits `cy` below the top of the tile, as in Canvas2D
      const aim = new THREE.Vector3(0, -(hh - t.cy / t.s), 0);
      this.cam.position.copy(d.multiplyScalar(1000)).add(aim);
      this.cam.up.set(0, 1, 0);
      this.cam.lookAt(aim);
      r.render(this.three, this.cam);
    }
    out.viewport.set(0, 0, out.width, out.height);
    out.scissor.set(0, 0, out.width, out.height);
    r.setScissorTest(false);
    r.autoClear = auto;
    return { ...NO_FILM_POST };
  }
}
