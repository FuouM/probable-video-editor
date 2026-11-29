// The Black Box of Dr. Kidori on the print sheet (`_print2d.ts`): chorus 2 feeds it, the outro blows it up.
import { clamp01, rnd } from '@pve/engine/util';
import { circle } from '@pve/engine/draw2d';
import { P, hold, label, type Pt } from './_print2d';

export interface BoxOpts {
  /** The line under the name plate. */
  sub?: string;
  /** Px the box jumps (a seeded shake at 15 fps); use a drum pulse. */
  shake?: number;
  t?: number;
  /** The histogram on its face: bar heights 0..1 (the last one is 得, in red). */
  hist?: readonly number[];
  /** Draw the box in paper on an ink ground. */
  invert?: boolean;
}

/**
 * The Black Box: a monolith with a name plate, an intake slot on its left side (at 62% of its height) and an output
 * chute on its right. (x, y) is the top left. Returns the mouth of the intake slot and of the output chute.
 */
export function blackBox(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: BoxOpts = {}): { intake: Pt; output: Pt } {
  const r = rnd(Math.floor(hold(o.t ?? 0, 15) * 15) + 5), sh = o.shake ?? 0;
  const ox = x + (r() - 0.5) * 2 * sh, oy = y + (r() - 0.5) * 2 * sh;
  const fg = o.invert ? P.paper : P.ink, bg = o.invert ? P.ink : P.paper;
  c.save();
  c.fillStyle = fg;
  c.fillRect(ox, oy, w, h);
  // intake slot (left) and output chute (right): lips that stand out of the box
  const iy = oy + h * 0.62, oy2 = oy + h * 0.78;
  c.fillRect(ox - 46, iy - 44, 50, 88);
  c.fillRect(ox + w - 4, oy2 - 40, 46, 80);
  c.fillStyle = bg;
  c.fillRect(ox - 46, iy - 14, 40, 28);
  c.fillRect(ox + w + 6, oy2 - 12, 36, 24);
  // the face: an inset hairline, the name plate, rivets
  c.strokeStyle = bg;
  c.lineWidth = 3;
  c.strokeRect(ox + 18, oy + 18, w - 36, h - 36);
  for (const [px, py] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]] as Pt[]) {
    circle(c, ox + px, oy + py, 5); c.fillStyle = bg; c.fill();
  }
  c.restore();
  const s = Math.min(56, w * 0.11);
  label(c, '[ BLACK BOX ]', ox + w / 2, oy + 60 + s, { size: s, font: 'mono', align: 'center', color: bg });
  if (o.sub) label(c, o.sub, ox + w / 2, oy + 60 + s * 2.2, { size: s * 0.6, font: 'mono', align: 'center', color: P.red });
  if (o.hist) {
    const n = o.hist.length, bw = (w - 120) / n, base = oy + h - 70, top = h * 0.36;
    o.hist.forEach((v, i) => {
      c.fillStyle = i === n - 1 ? P.red : bg;
      c.fillRect(ox + 60 + i * bw + 4, base - top * clamp01(v), bw - 8, top * clamp01(v));
    });
    c.fillStyle = bg;
    c.fillRect(ox + 60, base, w - 120, 4);
    label(c, '得', ox + 60 + (n - 0.5) * bw, base + 44, { size: 34, font: 'gothic', weight: 900, align: 'center', color: P.red });
  }
  return { intake: [ox - 46, iy], output: [ox + w + 42, oy2] };
}
