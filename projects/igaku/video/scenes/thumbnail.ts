// thumbnail: the upload's cover for igaku, not a clip of the video (video.json does not name it).
// Rendered with `bun run pve board video/scenes/thumbnail.ts -p igaku --out projects/igaku/out/thumbnail.png`.
//
// Composition: crisp two-tone graphic split with no paper texture. Large, close-up nonchalant Teto dominates the left
// white half over a staggered halftone disc and red medical cross, leaning and glancing right. Across the crimson
// diagonal slash, the solid black right half features a cracked-open green-and-white halftone capsule pill spilling
// pellets above the bold `イガク` title lockup, subtle medical cross accents, and a crimson ECG heartbeat trace.
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { circle, poly, polyline } from '@pve/engine/draw2d';
import { FONT, H, P, Plate, W, label, tone } from './_print2d';
import { DRAWER, type CastPose } from './_cast';

/** Real staggered halftone dot pattern in Canvas2D (renders crisply with `clean: true`, no paper texture). */
const patternCache = new Map<string, CanvasPattern | null>();
function dotPattern(c: CanvasRenderingContext2D, color: string, step = 12, radius = 3.2): CanvasPattern | null {
  const key = `${color}|${step}|${radius}`;
  if (patternCache.has(key)) return patternCache.get(key)!;
  const tile = document.createElement('canvas');
  tile.width = step * 2;
  tile.height = step * 2;
  const g = tile.getContext('2d')!;
  g.fillStyle = color;
  for (const [x, y] of [
    [step * 0.5, step * 0.5],
    [step * 1.5, step * 1.5],
  ] as const) {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  }
  const pat = c.createPattern(tile, 'repeat');
  patternCache.set(key, pat);
  return pat;
}

/** A cracked-open green-and-white capsule pill with real halftone shading, spilling pellets from its split. */
function drawOpeningPill(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  rad: number,
  rot: number,
  split = 38,
) {
  const half = len / 2;
  const rimW = Math.max(6, Math.round(rad * 0.095));
  const inkW = Math.max(7, Math.round(rad * 0.1));
  const sx = 14, sy = 18;

  const drawHalf = (side: -1 | 1) => {
    const dx = side * split;
    const tilt = side * 0.16;
    const halfPath = (ox = 0, oy = 0, extra = 0) => {
      const r = rad + extra;
      c.beginPath();
      if (side < 0) {
        c.arc(-half + ox, oy, r, Math.PI * 0.5, Math.PI * 1.5);
        c.lineTo(ox + extra * 0.5, -r + oy);
        c.lineTo(ox + extra * 0.5, r + oy);
      } else {
        c.moveTo(ox - extra * 0.5, -r + oy);
        c.arc(half + ox, oy, r, -Math.PI * 0.5, Math.PI * 0.5);
        c.lineTo(ox - extra * 0.5, r + oy);
      }
      c.closePath();
    };

    c.save();
    c.translate(dx, side * -8);
    c.rotate(tilt);

    // Hard crimson offset block shadow
    halfPath(sx, sy, rimW);
    c.fillStyle = P.red;
    c.fill();

    // Crisp white sticker rim
    halfPath(0, 0, rimW);
    c.fillStyle = P.paper;
    c.fill();

    // Shell interior fill + real halftone underside shadow + specular highlight
    c.save();
    halfPath();
    c.clip();
    c.fillStyle = side < 0 ? P.green : P.paper;
    c.fillRect(-half - rad - 20, -rad - 20, len + rad * 2 + 40, rad * 2 + 40);

    const dots = dotPattern(c, P.ink, 11, 3.2);
    if (dots) {
      c.fillStyle = dots;
      c.fillRect(-half - rad - 20, rad * 0.28, len + rad * 2 + 40, rad * 0.9);
    }

    if (side < 0) {
      c.strokeStyle = P.paper;
      c.lineWidth = rad * 0.18;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-half - rad * 0.1, -rad * 0.5);
      c.lineTo(-rad * 0.18, -rad * 0.5);
      c.stroke();
    }
    c.restore();

    // Subtle hollow capsule mouth ellipse at the cracked opening
    c.beginPath();
    c.ellipse(0, 0, rad * 0.17, rad * 0.96, 0, 0, Math.PI * 2);
    c.fillStyle = side < 0 ? '#0d3d24' : '#c8c8c8';
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = inkW * 0.8;
    c.stroke();

    // Crisp outer ink outline
    halfPath();
    c.strokeStyle = P.ink;
    c.lineWidth = inkW;
    c.stroke();

    c.restore();
  };

  c.save();
  c.translate(x, y);
  c.rotate(rot);

  // Draw the two open halves first, then spill pellets out from the gap
  drawHalf(-1);
  drawHalf(1);

  // Spilling pellets cascading out of the split
  const pellets: [number, number, number, string][] = [
    [-10, -18, 15, P.paper],
    [14, 10, 17, P.green],
    [-16, 26, 14, P.red],
    [22, -26, 12, P.green],
    [-24, -36, 11, P.paper],
    [4, 54, 15, P.paper],
    [28, 42, 12, P.red],
    [-18, 76, 13, P.green],
    [16, 92, 11, P.red],
    [-4, 114, 10, P.paper],
  ];
  for (const [px, py, pr, col] of pellets) {
    circle(c, px, py, pr + 4);
    c.fillStyle = P.paper;
    c.fill();
    circle(c, px, py, pr);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.stroke();
  }

  c.restore();
}

/** Crisp medical cross (+) icon. */
function drawCross(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  thick: number,
  color: string,
  rot = 0,
  outline?: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  if (outline) {
    c.fillStyle = outline;
    c.fillRect(-size / 2 - 5, -thick / 2 - 5, size + 10, thick + 10);
    c.fillRect(-thick / 2 - 5, -size / 2 - 5, thick + 10, size + 10);
  }
  c.fillStyle = color;
  c.fillRect(-size / 2, -thick / 2, size, thick);
  c.fillRect(-thick / 2, -size / 2, thick, size);
  c.restore();
}

/** Clean ECG heartbeat line. */
function drawEcg(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, color: string, lw = 6) {
  const pts: [number, number][] = [];
  const span = x1 - x0;
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const x = x0 + u * span;
    const phase = (u * 2.5) % 1;
    let dy = 0;
    if (phase > 0.34 && phase < 0.41) dy = -20 * Math.sin(((phase - 0.34) / 0.07) * Math.PI);
    else if (phase >= 0.45 && phase < 0.49) dy = 26 * ((phase - 0.45) / 0.04);
    else if (phase >= 0.49 && phase < 0.55) dy = 26 - 120 * ((phase - 0.49) / 0.06);
    else if (phase >= 0.55 && phase < 0.61) dy = -94 + 135 * ((phase - 0.55) / 0.06);
    else if (phase >= 0.61 && phase < 0.66) dy = 41 * (1 - (phase - 0.61) / 0.05);
    else if (phase >= 0.74 && phase < 0.85) dy = -24 * Math.sin(((phase - 0.74) / 0.11) * Math.PI);
    pts.push([x, y + dy]);
  }
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.beginPath();
  polyline(c, pts);
  c.stroke();
  c.restore();
}

/** Bold display title with hard offset shadow. */
function titleText(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  o: { fill: string; shadow: string; dx?: number; dy?: number; align?: CanvasTextAlign },
) {
  c.save();
  c.translate(x, y);
  c.font = `900 ${size}px ${FONT.gothic}`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.shadow;
  c.fillText(text, o.dx ?? 14, o.dy ?? 14);
  c.fillStyle = o.fill;
  c.fillText(text, 0, 0);
  c.restore();
}

export default class Thumbnail extends Plate {
  protected plate(c: CanvasRenderingContext2D, _t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const topX = 1115, botX = 955, slashW = 20;

    // 1. Clean white left half with staggered halftone disc + bold red medical cross
    c.fillStyle = P.paper;
    c.fillRect(0, 0, W, H);

    c.save();
    c.beginPath();
    polyline(c, [[0, 0], [topX - slashW, 0], [botX - slashW, H], [0, H]]);
    c.closePath();
    c.clip();

    const discDots = dotPattern(c, '#b8b8b8', 14, 4.0);
    if (discDots) {
      circle(c, 535, 565, 445);
      c.fillStyle = discDots;
      c.fill();
    }
    drawCross(c, 920, 170, 148, 42, P.red, 0.12, P.paper);
    c.restore();

    // 2. Solid black right half + sharp crimson diagonal slash
    poly(c, [[topX, 0], [W, 0], [W, H], [botX, H]], P.ink, 0, P.ink);
    poly(c, [[topX - slashW, 0], [topX, 0], [botX, H], [botX - slashW, H]], P.red, 0, P.red);

    // Subtle medical crosses + crimson ECG pulse line along the bottom right
    drawCross(c, 1205, 165, 48, 14, P.green, 0.2);
    drawCross(c, 1775, 220, 36, 11, P.red, -0.15);
    drawCross(c, 1775, 520, 44, 13, '#333333', 0.1);
    drawEcg(c, 1020, 1880, 948, P.red, 6);

    // 3. Large close-up Teto on the left, facing the camera with a relaxed peace pose
    const pose: CastPose = {
      yaw: 0.05,
      hip: [-18, 0],
      hipTilt: -0.05,
      body: 0.06,
      head: -0.06,
      headYaw: -0.02,
      headPitch: -0.02,
      look: [0.02, 0.02],
      eyes: 'half',
      shine: 1.25,
      browTilt: 0.06,
      browLift: 0.05,
      mouth: 'flat',
      mouthForm: 0.48,
      blush: 0,
      reachL: [62, -838, 155],
      reachWL: 1,
      armFrontL: true,
      handL: 'peace',
      handHintL: [0, 0.08, 0.99],
      armR: -0.22,
      elbowR: -0.22,
      armFwdR: -0.04,
      wristR: 0.12,
      handR: 'open',
      drillL: { sway: -0.08, stretch: 1.04 },
      drillR: { sway: 0.1, stretch: 1.04 },
      drillMood: 0.12,
    };
    DRAWER.draw(c, 505, 2845, 2.75, pose);

    // 4. Cracked-open green-and-white halftone capsule pill spilling pellets
    drawOpeningPill(c, 1475, 305, 236, 86, -0.34, 38);

    // 5. Bold `イガク` title lockup + minimal `重音テト` credit
    titleText(c, 'イガク', 1480, 665, 246, {
      fill: P.paper,
      shadow: P.red,
      dx: 14,
      dy: 14,
      align: 'center',
    });

    label(c, '重音テト', 1480, 825, {
      size: 42,
      font: 'mincho',
      weight: 900,
      align: 'center',
      color: tone(0.78),
    });

    // 6. Clean output: crisp graphic finish, no paper texture or grain
    this.p.print(out, 0.5, { clean: true });
    return NO_FILM_POST;
  }
}
