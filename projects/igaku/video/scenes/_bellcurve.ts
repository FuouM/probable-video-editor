// Dr. Kidori's bell curve: the normal distribution that the plates draw on the print sheet (`_print2d.ts`), and the
// place of a z-score on it.
import { clamp01 } from '@pve/engine/util';
import { P, label, type Pt } from './_print2d';

/** The z range of the bell curve drawn across its width. */
const ZR = 4.4;
/** The x of a z-score on a bell curve drawn at x0 with width w. */
export const bellX = (x0: number, w: number, z: number) => x0 + (w * (z + ZR)) / (2 * ZR);
/** The height of the curve over the base line at z (h is the height at the mean). */
export const bellH = (h: number, z: number, sigma = 1) => h * Math.exp(-(z * z) / (2 * sigma * sigma));

export interface BellOpts {
  sigma?: number;
  /** Line colour (ink on paper, paper on ink). */
  ink?: string;
  /** Fill under the curve, or null. */
  fill?: string | null;
  /** 0..1 of the curve drawn, from the left. */
  draw?: number;
  /** Shade the red outlier tail past this z (default 3; null for none). */
  tail?: number | null;
  /** Print the axis labels. */
  labels?: boolean;
  /** Print the +3.8σ label of the tail (default true). */
  tailLabel?: boolean;
  lw?: number;
}

/** The normal distribution of Dr. Kidori: the base line at y, the mean in the middle of x0..x0+w, h high. */
export function bell(c: CanvasRenderingContext2D, x0: number, y: number, w: number, h: number, o: BellOpts = {}) {
  const sigma = o.sigma ?? 1, ink = o.ink ?? P.ink, draw = o.draw ?? 1, lw = o.lw ?? 5;
  const n = 120, last = Math.round(n * clamp01(draw));
  const pt = (i: number): Pt => {
    const z = -ZR + (2 * ZR * i) / n;
    return [bellX(x0, w, z), y - bellH(h, z, sigma)];
  };
  c.save();
  c.lineCap = 'butt';
  if (o.fill && last > 0) {
    c.beginPath();
    c.moveTo(x0, y);
    for (let i = 0; i <= last; i++) c.lineTo(...pt(i));
    c.lineTo(pt(last)[0], y);
    c.closePath();
    c.fillStyle = o.fill;
    c.fill();
  }
  const tail = o.tail === undefined ? 3 : o.tail;
  if (tail !== null && draw >= 1) {
    c.fillStyle = P.red;
    c.fillRect(bellX(x0, w, tail), y - lw * 3, bellX(x0, w, ZR) - bellX(x0, w, tail), lw * 3);
  }
  c.strokeStyle = ink;
  c.lineWidth = lw * 0.6;
  c.beginPath();
  c.moveTo(x0, y); c.lineTo(x0 + w * clamp01(draw), y);
  for (let z = -4; z <= 4; z++) {
    const x = bellX(x0, w, z);
    if (x > x0 + w * draw) break;
    c.moveTo(x, y); c.lineTo(x, y + (z === 0 ? 26 : 14));
  }
  c.stroke();
  if (last > 0) {
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i <= last; i++) { const [px, py] = pt(i); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
    c.stroke();
  }
  if (draw >= 0.5) {
    // the mean: a dashed line up to the peak
    c.setLineDash([12, 10]);
    c.lineWidth = lw * 0.5;
    c.beginPath();
    c.moveTo(bellX(x0, w, 0), y); c.lineTo(bellX(x0, w, 0), y - h - 30);
    c.stroke();
  }
  c.restore();
  if (o.labels && draw >= 1) {
    label(c, 'μ', bellX(x0, w, 0), y + 62, { size: 40, font: 'mono', align: 'center', color: ink });
    for (const z of [-3, -2, -1, 1, 2, 3]) label(c, `${z > 0 ? '+' : ''}${z}σ`, bellX(x0, w, z), y + 46, { size: 22, font: 'mono', align: 'center', color: ink });
    if (tail !== null && o.tailLabel !== false) label(c, '+3.8σ', bellX(x0, w, 3.8), y + 46, { size: 26, font: 'mono', align: 'center', color: P.red });
  }
}
