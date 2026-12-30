// The sheet of the part boards (arm, boot, hand, head, torso): two rows of five tiles on paper, each with a label and one 3D view.
import * as THREE from 'three';
import { label, type Print2D } from './_print2d';

const COLS = 5, ROWS = 2, TW = 1920 / COLS, TH = 1080 / ROWS;

/** One 3D view of the sheet. */
export interface Tile {
  row: number;
  col: number;
  scene: THREE.Scene;
  /** Half the height of the view, in units of the scene. */
  halfH: number;
  /** Sets the pose of the scene for this tile (one scene can stand in several tiles). */
  pose?: () => void;
}

/** The camera of the tiles: `z` in front of the part. `drawTiles` sets its frame. */
export function tileCamera(z = 800, far = 2000): THREE.OrthographicCamera {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, far);
  cam.position.set(0, 0, z);
  cam.lookAt(0, 0, 0);
  return cam;
}

/** Prints the paper, the lines between the tiles and a label for each tile (`rows[row][col]`) into `out`. `sizes`: the type size of each row. */
export function printSheet(p: Print2D, out: THREE.WebGLRenderTarget, t: number, rows: readonly (readonly string[])[], sizes: readonly number[] = [20, 20]) {
  const c = p.begin();
  c.fillStyle = '#f2f0ea';
  c.fillRect(0, 0, 1920, 1080);
  c.strokeStyle = '#c8c4bc';
  c.lineWidth = 2;
  for (let i = 1; i < COLS; i++) { c.beginPath(); c.moveTo(i * TW, 0); c.lineTo(i * TW, 1080); c.stroke(); }
  c.beginPath(); c.moveTo(0, TH); c.lineTo(1920, TH); c.stroke();
  rows.forEach((texts, row) => texts.forEach((s, col) => label(c, s, col * TW + 12, row * TH + 28, { size: sizes[row]!, font: 'mono' })));
  p.print(out, t, { clean: true });
}

/** Draws each tile over the sheet in `out`. */
export function drawTiles(r: THREE.WebGLRenderer, out: THREE.WebGLRenderTarget, cam: THREE.OrthographicCamera, tiles: readonly Tile[]) {
  const sx = out.width / 1920, sy = out.height / 1080, aspect = TW / TH, auto = r.autoClear;
  r.autoClear = false;
  r.setRenderTarget(out);
  r.setScissorTest(true);
  for (const { row, col, scene, halfH, pose } of tiles) {
    // (y = 0 of a WebGL viewport is at the bottom)
    const box = [col * TW * sx, (ROWS - 1 - row) * TH * sy, TW * sx, TH * sy] as const;
    out.viewport.set(...box);
    out.scissor.set(...box);
    r.setRenderTarget(out);
    r.clearDepth();
    cam.left = -halfH * aspect;
    cam.right = halfH * aspect;
    cam.top = halfH;
    cam.bottom = -halfH;
    cam.updateProjectionMatrix();
    pose?.();
    r.render(scene, cam);
  }
  out.viewport.set(0, 0, out.width, out.height);
  out.scissor.set(0, 0, out.width, out.height);
  r.setScissorTest(false);
  r.autoClear = auto;
}
