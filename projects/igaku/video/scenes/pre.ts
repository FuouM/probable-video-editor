// Plate 2 · Pre-Chorus (35.637 .. 46.931): the unspooled red world (subtle EoE mood).
//   35.64  何処にも無いから寝ていたら     wide crimson world: giant pale moon, her unspooled red hair strands billowing across
//                                       the sky, tiny Teto asleep on the dark shoreline with widening tear rings & water sheen
//   38.46  壊れて泣いてるユメを診たんだよ  (b28) hard cut into tight close-up on Teto crying in her sleep
//   41.28  (b30 kicks/snares + SFX)     5 rhythmic step-outs slam up 6 towering SOUND ONLY monoliths (01..06); kicks punch
//                                       the frame + subtle geometric rings; snares flash 2-frame monochrome Mincho cards
//   42.34  次期 / には / 嘘に診えてクルゥ  wide vista as she jolts awake; giant 見 in the sky, bars turn, 診 slams over it
//   46.52  ユ！                         the override: P(診) = 100%
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import type { Line } from '@pve/engine/lyrics';
import { blend } from '@pve/engine/puppet';
import { clamp01, lerp, prog, rnd, springImpulse } from '@pve/engine/util';
import { FONT, P, Plate, hold, label, tone } from './_print2d';
import { burst, circle, fillAll, flash, polyline, reticle, zoom } from '@pve/engine/draw2d';
import { CAST, DRAWER, type CastPose } from './_cast';
import { ease, easeIO, pose, pulse } from './_kit';
import { kanji, shout, sung } from './_type2d';
import { BEAT, barAt } from './_time';

/** The two 5-hit sound-effect bursts in this plate (bar 30 & bar 31). */
const SFX1 = [41.29, 41.47, 41.64, 41.82, 42.0];
const SFX2 = [42.7, 42.88, 43.06, 43.23, 43.41];
const HORIZON = 830;

/** One ribbon of unspooled hair across the sky: its centre line y(x), its width, its phase. */
const RIBBONS = [
  { y: 150, amp: 120, len: 1500, w: 150, ph: 0.3, sp: 0.35 },
  { y: 330, amp: 170, len: 1900, w: 210, ph: 2.1, sp: -0.25 },
  { y: 520, amp: 110, len: 1300, w: 120, ph: 4.0, sp: 0.5 },
  { y: 660, amp: 80, len: 2300, w: 90, ph: 1.2, sp: -0.4 },
];

/** Six SOUND ONLY monoliths flanking the center symmetrically (inner pairs + outer pair slam up across SFX1). */
const MONOLITHS = [
  { x: 645, w: 122, h: 330, id: '01', hit: 0 },
  { x: 1153, w: 122, h: 330, id: '02', hit: 1 },
  { x: 430, w: 146, h: 425, id: '03', hit: 2 },
  { x: 1344, w: 146, h: 425, id: '04', hit: 3 },
  { x: 170, w: 172, h: 520, id: '05', hit: 4 },
  { x: 1578, w: 172, h: 520, id: '06', hit: 4 },
];

/** Stark 2-frame monochrome Mincho flash cards triggered on snares during bars 30–31. */
const INTERTITLES: [string, string][] = [
  ['壊レタ夢', 'BROKEN DREAM'],
  ['異常音声', 'OUTLIER'],
  ['見 → 診', 'OVERRIDE'],
  ['嘘ニ診エル', 'SEEN AS A LIE'],
  ['平均化', 'REGRESSION'],
];

/** Draw one towering SOUND ONLY monolith (`01`..`06`). */
function monolith(c: CanvasRenderingContext2D, x: number, baseY: number, w: number, h: number, id: string, riseU: number, alert: boolean) {
  if (riseU <= 0.001) return;
  const curH = h * riseU;
  const topY = baseY - curH;
  c.save();
  c.beginPath();
  c.rect(x - 16, topY - 40, w + 32, curH + 40);
  c.clip();
  c.fillStyle = alert ? P.red : P.ink;
  c.fillRect(x, topY, w, curH);
  c.strokeStyle = P.paper;
  c.lineWidth = 3.5;
  c.strokeRect(x, topY, w, curH);
  c.strokeStyle = alert ? P.ink : P.red;
  c.lineWidth = 2;
  c.strokeRect(x + 10, topY + 10, w - 20, Math.max(0, curH - 20));
  const cx = x + w * 0.5;
  c.fillStyle = alert ? P.ink : P.red;
  c.fillRect(x + 16, topY + 24, w - 32, 34);
  label(c, alert ? 'OVERRIDE' : 'CLINIC', cx, topY + 49, { size: Math.round(w * 0.13), font: 'mono', align: 'center', color: P.paper });
  label(c, id, cx, topY + 128, { size: Math.round(w * 0.44), font: 'mincho', weight: 900, align: 'center', color: P.paper });
  c.strokeStyle = alert ? P.ink : tone(0.55);
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + 20, topY + 150); c.lineTo(x + w - 20, topY + 150); c.stroke();
  label(c, 'SOUND ONLY', cx, topY + 186, { size: Math.round(w * 0.11), font: 'mono', align: 'center', color: alert ? P.ink : tone(0.75) });
  label(c, '音声のみ', cx, topY + 224, { size: Math.round(w * 0.14), font: 'mincho', weight: 900, align: 'center', color: P.paper });
  c.restore();
}

/** Subdivide a control path into fine organic micro-jagged rock/porcelain crack steps. */
function organicCrackPts(ctrl: [number, number][], seed: number, stepsPerSeg = 6, jitter = 0.022): [number, number][] {
  const r = rnd(seed);
  const out: [number, number][] = [ctrl[0]!];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [ax, ay] = ctrl[i]!, [bx, by] = ctrl[i + 1]!;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let s = 1; s <= stepsPerSeg; s++) {
      const u = s / stepsPerSeg;
      const env = Math.sin(u * Math.PI); // zero jitter at joints so branches connect seamlessly
      const off = (r() - 0.5) * 2 * jitter * env;
      out.push([lerp(ax, bx, u) + nx * off, lerp(ay, by, u) + ny * off]);
    }
  }
  return out;
}

type P2 = [number, number];
/**
 * A crack that grows along `pts` to u (0..1): `seg(a, b, k)` for each whole segment (k = how far into the grown part
 * it starts, 0 at the root), then `tip(a, e)` for the part of the next segment that it has reached.
 */
function growCrack(pts: readonly P2[], u: number, seg: (a: P2, b: P2, k: number) => void, tip: (a: P2, e: P2) => void) {
  const segs = pts.length - 1, total = u * segs, full = Math.floor(total), frac = total - full;
  for (let i = 0; i < Math.min(full, segs); i++) seg(pts[i]!, pts[i + 1]!, i / Math.max(1, total));
  if (full < segs && frac > 0) {
    const a = pts[full]!, b = pts[full + 1]!;
    tip(a, [lerp(a[0], b[0], frac), lerp(a[1], b[1], frac)]);
  }
}

/** Precomputed slow, organic moon fracture network (in normalized moon-radius units). */
const MOON_CRACKS = [
  // primary diagonal fault creeping slowly across the pale moon from 壊れて (b28)
  { t0: 0.00, t1: 0.36, w: 3.6, main: true, pts: organicCrackPts([[-0.96, -0.34], [-0.52, -0.18], [-0.14, -0.02], [0.28, -0.08], [0.66, 0.06], [0.98, 0.22]], 701, 7, 0.024) },
  // slow organic upper-left & upper-center fissures
  { t0: 0.14, t1: 0.56, w: 2.5, main: false, pts: organicCrackPts([[-0.32, -0.10], [-0.38, -0.36], [-0.26, -0.66], [-0.36, -0.94]], 702, 6, 0.020) },
  { t0: 0.24, t1: 0.68, w: 2.3, main: false, pts: organicCrackPts([[0.06, -0.04], [0.16, -0.30], [0.06, -0.58], [0.22, -0.90]], 703, 6, 0.020) },
  // lower-left & right-side creeping fractures
  { t0: 0.34, t1: 0.78, w: 2.2, main: false, pts: organicCrackPts([[-0.56, -0.20], [-0.64, 0.06], [-0.48, 0.30], [-0.58, 0.56]], 704, 5, 0.018) },
  { t0: 0.42, t1: 0.86, w: 2.2, main: false, pts: organicCrackPts([[0.34, -0.07], [0.50, -0.34], [0.74, -0.52]], 705, 5, 0.018) },
  { t0: 0.50, t1: 0.92, w: 1.9, main: false, pts: organicCrackPts([[0.42, -0.04], [0.48, 0.20], [0.66, 0.42]], 706, 5, 0.016) },
  // delicate tertiary hairline veins creeping out during b31..b33
  { t0: 0.58, t1: 0.96, w: 1.5, main: false, pts: organicCrackPts([[-0.38, -0.36], [-0.60, -0.46], [-0.80, -0.62]], 707, 5, 0.014) },
  { t0: 0.66, t1: 1.00, w: 1.5, main: false, pts: organicCrackPts([[0.16, -0.30], [0.34, -0.44], [0.48, -0.70]], 708, 5, 0.014) },
  { t0: 0.72, t1: 1.00, w: 1.4, main: false, pts: organicCrackPts([[-0.14, -0.02], [-0.22, 0.24], [-0.12, 0.48]], 709, 5, 0.014) },
];

/** The point that crack `br` has reached at u (0..1), in moon-radius units. */
function crackTip(pts: readonly P2[], u: number): P2 {
  const segs = pts.length - 1, total = Math.min(segs, u * segs), i = Math.min(segs - 1, Math.floor(total)), f = total - i;
  const a = pts[i]!, b = pts[i + 1]!;
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
}

/** Draw the cracks of the giant pale moon to crackU: thick ink with a red core on the wide ones. `flash` (0..1) puts a
 *  paper rim round every crack: a hit has just split it further. */
function moonCracks(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, crackU: number, splitU: number, flash: number) {
  if (crackU <= 0.001) return;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // three passes over all cracks (paper rim, ink, red core), so no segment covers the end of the one before it
  for (const pass of [0, 1, 2]) {
    if (pass === 0 && flash <= 0) continue;
    for (const br of MOON_CRACKS) {
      const u = prog(crackU, br.t0, br.t1);
      if (u <= 0 || (pass === 2 && !br.main)) continue;
      const widen = (br.main ? 1 + splitU * 2.4 : 1 + splitU * 0.9) * 2.1;
      const line = (a: P2, b: P2, lw: number, col: string) => {
        c.beginPath();
        c.moveTo(cx + a[0] * r, cy + a[1] * r);
        c.lineTo(cx + b[0] * r, cy + b[1] * r);
        c.lineWidth = lw;
        c.strokeStyle = col;
        c.stroke();
      };
      // segment by segment, with a taper from the thick root to the razor-sharp tip
      growCrack(br.pts, u, (a, b, k) => {
        const lw = Math.max(1.2, br.w * widen * (1 - k * 0.72));
        if (pass === 0) line(a, b, lw + 9 * flash, P.paper);
        else if (pass === 1) line(a, b, lw, P.ink);
        else if (lw >= 4.5) line(a, b, lw * 0.34, P.red);
      }, (a, e) => {
        const lw = Math.max(1, br.w * widen * 0.28);
        if (pass === 0) line(a, e, lw + 9 * flash, P.paper);
        else if (pass === 1) line(a, e, lw, P.ink);
      });
    }
  }
  c.restore();
}

/** The chips that a hit knocks out of the moon: they jump out of the tip that the hit opened and fall. `hits` are the
 *  hit times and `crackAt(h)` the crack progress just after hit h. */
function moonChips(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, hits: readonly number[], crackAt: (h: number) => number) {
  c.save();
  c.lineJoin = 'round';
  hits.forEach((h, i) => {
    const age = t - h;
    if (age < 0 || age > 0.8) return;
    const cu = crackAt(h), live = MOON_CRACKS.filter((br) => prog(cu, br.t0, br.t1) > 0);
    const br = live[live.length - 1] ?? MOON_CRACKS[0]!, tip = crackTip(br.pts, prog(cu, br.t0, br.t1));
    const rr = rnd(1300 + i);
    for (let k = 0; k < 9; k++) {
      const vx = (rr() - 0.5) * 520, vy = -160 - rr() * 300, s = 4 + rr() * 7, spin = (rr() - 0.5) * 16;
      const x = cx + tip[0] * r + vx * age, y = cy + tip[1] * r + vy * age + 900 * age * age;
      c.save();
      c.translate(x, y);
      c.rotate(spin * age + k);
      c.beginPath(); c.moveTo(-s, -s * 0.5); c.lineTo(s * 0.8, -s * 0.7); c.lineTo(s * 0.3, s * 0.8); c.closePath();
      c.fillStyle = k % 3 === 0 ? P.ink : P.paper; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = P.ink; c.stroke();
      c.restore();
    }
  });
  c.restore();
}

/** Five organic sky fracture faults triggered one per hit on the bar-31 (`次期`) SFX2 snare burst. */
const SKY_CRACKS = [
  // hit 0 (42.70): upper-left diagonal sky rift
  { hit: 0, main: organicCrackPts([[960, 560], [720, 390], [460, 260], [180, 140], [-40, 60]], 801, 7, 18), fork: organicCrackPts([[460, 260], [520, 110], [430, -30]], 811, 5, 14) },
  // hit 1 (42.88): upper-right sky rift
  { hit: 1, main: organicCrackPts([[960, 560], [1220, 380], [1490, 230], [1760, 120], [1960, 40]], 802, 7, 18), fork: organicCrackPts([[1490, 230], [1420, 90], [1510, -30]], 812, 5, 14) },
  // hit 2 (43.06): vertical zenith crack splitting straight up from the moon
  { hit: 2, main: organicCrackPts([[960, 520], [920, 340], [1005, 180], [945, -30]], 803, 7, 16), fork: organicCrackPts([[920, 340], [790, 220], [740, 80]], 813, 5, 13) },
  // hit 3 (43.23): wide left-horizon sky fracture
  { hit: 3, main: organicCrackPts([[840, 640], [560, 540], [280, 480], [-40, 410]], 804, 7, 16), fork: organicCrackPts([[560, 540], [410, 660], [240, 740]], 814, 5, 12) },
  // hit 4 (43.41): wide right-horizon sky fracture
  { hit: 4, main: organicCrackPts([[1080, 640], [1360, 530], [1650, 465], [1960, 390]], 805, 7, 16), fork: organicCrackPts([[1360, 530], [1510, 650], [1690, 730]], 815, 5, 12) },
];

/** Draw organic reality-cracking faults splitting across the crimson sky on the bar-31 (`次期`) snares. */
function skyCracks(c: CanvasRenderingContext2D, t: number) {
  if (t < SFX2[0]!) return;
  const drawPath = (pts: P2[], u: number, baseW: number) => {
    const line = (a: P2, b: P2, wInk: number, wPaper: number) => {
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.strokeStyle = P.ink;
      c.lineWidth = wInk;
      c.stroke();
      c.strokeStyle = P.paper;
      c.lineWidth = wPaper;
      c.stroke();
    };
    growCrack(pts, u, (a, b, k) => {
      const lw = Math.max(1.5, baseW * (1 - k * 0.65));
      line(a, b, lw + 5, lw);
    }, (a, e) => line(a, e, 4.5, 1.6));
  };
  c.save();
  // clip outside the pale moon disc so sky rifts radiate seamlessly from the moon's outer rim without overlapping its face
  c.beginPath();
  c.rect(0, 0, 1920, 1080);
  c.arc(960, HORIZON - 40, 265, 0, Math.PI * 2);
  c.clip('evenodd');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const sk of SKY_CRACKS) {
    const at = SFX2[sk.hit]!;
    if (t < at) continue;
    const u = ease(prog(t, at, at + 0.14));
    const punch = 1 + Math.max(0, springImpulse(t - at, 14, 0.4)) * 0.55;
    drawPath(sk.main, u, 8.5 * punch);
    if (u > 0.35) drawPath(sk.fork, prog(u, 0.35, 1), 4.5 * punch);
  }
  c.restore();
}

/**
 * The pieces of the ground that go up at bar 32: rocks, flat slabs of the shore and drops of the lake, on three
 * planes (0 far and small, 1 behind her, 2 in front of her and large). A piece goes up, leaves the picture and starts
 * again from the ground, so the stream does not stop.
 */
interface Debris {
  x: number; y0: number; rise: number; r: number; delay: number; cycle: number; rot0: number; rotSpd: number;
  layer: number; kind: 'rock' | 'slab' | 'drop'; pts: [number, number][];
}
const DEBRIS: Debris[] = (() => {
  const r = rnd(909);
  const out: Debris[] = [];
  for (let i = 0; i < 84; i++) {
    const layer = i < 32 ? 0 : i < 64 ? 1 : 2, kind = i % 7 === 0 ? 'slab' : i % 4 === 0 ? 'drop' : 'rock';
    // foreground pieces frame the outer edges so they never clutter Teto's face or the vertical moon lyrics
    let x = 700 + r() * 520;
    if (layer === 2 && Math.abs(x - 960) < 92) x += x < 960 ? -110 : 110;
    const rad = [2 + r() * 3.5, 3.5 + r() * 6.5, 5 + r() * 8][layer]!;
    const pts: [number, number][] = [];
    if (kind === 'slab') {
      const w = rad * (2.2 + r() * 1.6), h = rad * (0.5 + r() * 0.3);
      pts.push([-w, -h * (0.6 + r() * 0.6)], [w * (0.2 + r() * 0.4), -h], [w, -h * r()], [w * (0.7 + r() * 0.3), h], [-w * (0.6 + r() * 0.4), h * (0.6 + r() * 0.5)]);
    } else {
      const sides = 5 + Math.floor(r() * 3);
      for (let k = 0; k < sides; k++) {
        const ang = (k / sides) * Math.PI * 2 + (r() - 0.5) * 0.4, rr = rad * (0.62 + r() * 0.55);
        pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
      }
    }
    out.push({
      x, y0: HORIZON + 6 + r() * 60, rise: 300 + r() * 170, r: rad, delay: r() * (layer === 2 ? 0.9 : 0.6),
      cycle: [2.7, 1.9, 1.3][layer]! * (0.8 + r() * 0.4), rot0: r() * Math.PI * 2, rotSpd: (r() - 0.5) * (kind === 'slab' ? 2 : 5), layer, kind, pts,
    });
  }
  return out;
})();

/** Draw the pieces `sec` seconds after they start to go up. `fg`: the plane in front of her, else the two behind. */
function drawDebris(c: CanvasRenderingContext2D, sec: number, fg: boolean) {
  if (sec <= 0) return;
  c.save();
  c.lineJoin = 'round';
  for (const d of DEBRIS) {
    if ((d.layer === 2) !== fg) continue;
    const age = sec - d.delay;
    if (age <= 0) continue;
    // a slow start from the ground, then faster and faster up
    const k = (age % d.cycle) / d.cycle, lift = Math.pow(k, 1.6);
    const x = d.x + Math.sin(k * 5 + d.rot0) * 3 * (d.layer + 1), y = d.y0 - lift * d.rise;
    if (d.kind === 'drop') {
      c.beginPath(); c.moveTo(x, y - d.r * 0.9); c.lineTo(x + d.r * 0.45, y + d.r * 0.2); c.arc(x, y + d.r * 0.2, d.r * 0.45, 0, Math.PI); c.closePath();
      c.fillStyle = P.red; c.fill();
      c.lineWidth = 0.8; c.strokeStyle = P.ink; c.stroke();
      continue;
    }
    // the faster pieces in front leave a short line under them
    if (d.layer === 2 && k > 0.3) {
      c.beginPath(); c.moveTo(x, y + d.r); c.lineTo(x, y + d.r + 26 * k);
      c.lineWidth = 1.2; c.strokeStyle = P.ink; c.stroke();
    }
    c.save();
    c.translate(x, y);
    c.rotate(d.rot0 + d.rotSpd * lift);
    c.beginPath(); polyline(c, d.pts); c.closePath();
    c.fillStyle = P.ink; c.fill();
    // the lit face of the piece: paper, or the red of the shore on a slab
    c.beginPath(); polyline(c, [d.pts[0]!, d.pts[1]!, d.pts[2]!, [0, 0]]); c.closePath();
    c.fillStyle = d.kind === 'slab' ? P.red : P.paper; c.fill();
    c.beginPath(); polyline(c, d.pts); c.closePath();
    c.lineWidth = d.layer === 2 ? 1.5 : 1; c.strokeStyle = P.ink; c.stroke();
    c.restore();
  }
  c.restore();
}

/** Subtle geometric shockwave octagon on kicks during bar 30. */
function shockOctagon(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, lw = 3.5) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath();
  c.stroke();
  c.restore();
}

/** One explosion on the ground at (x, y), `age` seconds after its kick, `power` 0..1: a spiked burst (ink, red, a paper
 *  core) that comes out in 0.1 s and then is eaten from the inside out, a smoke ring and a shock ring on the lake. */
function blast(c: CanvasRenderingContext2D, x: number, y: number, age: number, power: number, seed: number) {
  if (age < 0 || age > 0.6) return;
  const u = age / 0.6, R = (50 + 80 * power) * (0.35 + 0.65 * ease(clamp01(age / 0.1))) * (1 + 0.2 * u);
  const r = rnd(seed), n = 15, spikes: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const ang = (i / (n * 2)) * Math.PI * 2 + (r() - 0.5) * 0.18;
    const k = i % 2 ? 0.48 + r() * 0.1 : 0.78 + r() * 0.42;
    // flatter below the ground line: a burst on the shore throws up, not down
    spikes.push([Math.cos(ang) * k, Math.sin(ang) * k * (Math.sin(ang) > 0 ? 0.42 : 1)]);
  }
  c.save();
  // the shock ring on the lake
  const rx = (30 + 300 * power) * ease(u);
  c.beginPath(); c.ellipse(x, y + 10, rx, rx * 0.11, 0, 0, Math.PI * 2);
  c.lineWidth = 7 * (1 - u); c.strokeStyle = P.paper; c.stroke();
  // the smoke ring
  if (age > 0.12) {
    const v = prog(age, 0.12, 0.6);
    c.beginPath(); c.ellipse(x, y - R * 0.35, R * (0.9 + 0.6 * v), R * (0.55 + 0.4 * v), 0, 0, Math.PI * 2);
    c.lineWidth = 5 * (1 - v); c.strokeStyle = P.ink; c.stroke();
  }
  for (const [s, col] of [[1 - prog(age, 0.3, 0.6), P.ink], [0.8 * (1 - prog(age, 0.2, 0.45)), P.red], [0.52 * (1 - prog(age, 0.08, 0.3)), P.paper]] as const) {
    if (s <= 0.01) continue;
    c.beginPath();
    spikes.forEach(([px, py], i) => (i ? c.lineTo : c.moveTo).call(c, x + px * R * s, y - R * 0.2 + py * R * s));
    c.closePath();
    c.fillStyle = col; c.fill();
    c.lineWidth = 2; c.strokeStyle = P.ink; c.stroke();
  }
  c.restore();
}

/** The times that the plate cuts on: 壊れて (b28), the first burst (b30), 次期 (見), bar 32. */
interface Marks { kowarete: number; b30: number; see: number; b32: number }
/** The camera of a frame: zoom k about (960, y) in world px. */
interface View { k: number; y: number }

export default class Pre extends Plate {
  /** The state of the world at the frame (`plate` sets it): how far the eye of the moon is open and how small its
   *  pupil is, how flat each ribbon of the sky is, and the seconds the pieces of the ground have gone up. */
  private eye = 0;
  private pinch = 0;
  private flat = [0, 0, 0, 0];
  private debT = 0;
  /** The hits of 壊れて (bars 28-29) that split the moon, and the progress of its cracks just after a hit. */
  private cracks: { hits: number[]; at: (h: number) => number } = { hits: [], at: () => 0 };
  /** The explosions of bars 32-33: [time, power]. */
  private blasts: [number, number][] = [];
  /** The snares of 何処にも (L[12]): the moon shudders and a drop rings out on the lake under her, before 壊れて breaks it. */
  private doko: [number, number][] = [];

  /** The red world: sky cracks behind moon & hair strands, cracking moon, monoliths, clipped lake & water ripples. */
  private world(c: CanvasRenderingContext2D, t: number, sfx2Count: number, crackU: number, splitU: number, u32: number) {
    const a = this.ctx.audio, tb = hold(t, 12);
    // on each hit of the second burst the sky goes black for two frames, and the cracks show paper on it
    const black = t >= SFX2[0]! && SFX2.some((h) => t >= h && t - h < 0.07);
    fillAll(c, black ? P.ink : P.red);

    // 0) Sky layer: on the bar-31 (`次期`) 5-hit snare burst, reality cracks strictly on the SKY behind the moon & hair strands!
    skyCracks(c, t);

    // 1) The moon of this world: bare paper with subtle halftone crescent. 壊れて (b28-29) splits it on each hit: the
    //    cracks jump on, the moon jolts and chips jump out. Then they creep on to ユ！
    const jolt = this.cracks.hits.reduce((s, h) => (t >= h && t - h < 0.22 ? s + Math.sin((t - h) * 95) * 9 * (1 - (t - h) / 0.22) : s), 0)
      + this.doko.reduce((s, [h, v]) => (t >= h && t - h < 0.18 ? s + Math.sin((t - h) * 95) * 5 * v * (1 - (t - h) / 0.18) : s), 0);
    const moonX = 960 + jolt, moonY = HORIZON - 40, moonR = 265;
    const lastHit = this.cracks.hits.filter((h) => h <= t).pop();
    const flash = lastHit !== undefined ? 1 - clamp01((t - lastHit) / 0.12) : 0;
    c.save();
    circle(c, moonX, moonY, moonR); c.fillStyle = P.paper; c.fill();
    c.save();
    c.clip();
    circle(c, moonX + 120, moonY - 70, moonR * 1.04);
    c.fillStyle = CAST.style.dots(c, 1);
    c.fill();
    moonCracks(c, moonX, moonY, moonR, crackU, splitU, flash);
    if (this.eye > 0.02) this.moonEye(c, moonX, moonY, moonR);
    c.restore();
    c.restore();

    // 2) The unspooled hair ribbons: kept exact to the original foundation (drawn OVER sky cracks & moon)
    this.ribbons(c, tb);

    // 3) Subtle geometric shockwave rings on kicks during bars 30-31 (where the monoliths & calls fire); the rings of the
    //    second burst are red and go out from the eye
    if (t >= SFX1[0]! && t < SFX2[4]! + 0.5) {
      for (const [at] of a.events('kick', t - 0.5, t + 1e-6)) {
        if (at < SFX1[0]! - 0.02) continue;
        const u = clamp01((t - at) / 0.5), second = at >= SFX2[0]! - 0.03;
        const r = lerp(70, second ? 980 : 820, ease(u));
        shockOctagon(c, moonX, HORIZON - 40, r, u < 0.45 ? (second ? P.red : P.paper) : P.ink, lerp(second ? 9 : 5, 1.8, u));
      }
    }
    moonChips(c, moonX, moonY, moonR, t, this.cracks.hits, this.cracks.at);

    // 4) Towering SOUND ONLY monoliths slamming up on the bar-30 5-hit burst
    this.monoliths(c, t, sfx2Count);

    // 5) Dark lake & hand-drawn shoreline (boils at 12 fps)
    this.lake(c, t, tb, moonX, u32);

    // 6) The explosions of bars 32-33, on the shore behind her: one either side in turn
    this.blasts.forEach(([at, pw], i) => blast(c, 960 + (i % 2 ? 130 : -110), HORIZON + 30, t - at, pw, 1500 + i));

    // 7) Midground anti-gravity rising rocks & ground chunks (behind Teto) at b32+
    drawDebris(c, this.debT, false);
  }

  /** The eye of the moon: opens across the second burst with sculpted lids, upper-lid shadow, varied iris fibers,
   *  and a stark pupil that pinches small when 診 lands. Drawn in the clip of the moon. */
  private moonEye(c: CanvasRenderingContext2D, moonX: number, moonY: number, moonR: number) {
    const ex = moonX, ey = moonY - 76, ew = moonR * 0.9, eh = moonR * 0.46 * this.eye, ir = moonR * 0.4;
    const lids = () => {
      c.beginPath();
      c.moveTo(ex - ew, ey);
      c.quadraticCurveTo(ex, ey - eh * 2, ex + ew, ey);
      c.quadraticCurveTo(ex, ey + eh * 2, ex - ew, ey);
      c.closePath();
    };
    c.save();
    lids(); c.clip();
    c.fillStyle = P.paper; c.fillRect(ex - ew, ey - eh, 2 * ew, 2 * eh);
    // subtle upper sclera shadow band under the top eyelid
    c.fillStyle = CAST.style.dots(c, 1);
    c.fillRect(ex - ew, ey - eh, 2 * ew, eh * 0.42);
    // concentric iris & varied-length radial fibers
    circle(c, ex, ey, ir * 0.92); c.fillStyle = P.paper; c.fill();
    c.strokeStyle = P.red;
    for (let i = 0; i < 48; i++) {
      const an = (i / 48) * Math.PI * 2;
      const r0 = ir * (i % 3 === 0 ? 0.5 : i % 2 ? 0.64 : 0.74);
      c.lineWidth = i % 3 === 0 ? 2.4 : 1.3;
      c.beginPath();
      c.moveTo(ex + Math.cos(an) * r0, ey + Math.sin(an) * r0);
      c.lineTo(ex + Math.cos(an) * ir * 0.94, ey + Math.sin(an) * ir * 0.94);
      c.stroke();
    }
    circle(c, ex, ey, ir * 0.68); c.lineWidth = 1.6; c.strokeStyle = P.ink; c.stroke();
    circle(c, ex, ey, ir); c.lineWidth = 9; c.strokeStyle = P.red; c.stroke();
    circle(c, ex, ey, ir + 5); c.lineWidth = 3; c.strokeStyle = P.ink; c.stroke();
    // stark pupil + sharp specular catchlight dot
    const pr = ir * (0.48 - 0.25 * this.pinch);
    circle(c, ex, ey, pr); c.fillStyle = P.ink; c.fill();
    if (this.eye > 0.25) {
      circle(c, ex - pr * 0.36, ey - pr * 0.34, Math.max(3, pr * 0.18)); c.fillStyle = P.paper; c.fill();
    }
    c.restore();
    // heavy upper lash + crisp lower lid + outer brow crease
    lids(); c.lineWidth = 5; c.strokeStyle = P.ink; c.lineJoin = 'round'; c.stroke();
    c.beginPath();
    c.moveTo(ex - ew, ey);
    c.quadraticCurveTo(ex, ey - eh * 2 - 4, ex + ew, ey);
    c.lineWidth = 10; c.strokeStyle = P.ink; c.stroke();
    if (this.eye > 0.35) {
      c.beginPath();
      c.moveTo(ex - ew * 0.82, ey - eh * 0.72);
      c.quadraticCurveTo(ex, ey - eh * 2.38, ex + ew * 0.82, ey - eh * 0.72);
      c.lineWidth = 2.5; c.strokeStyle = P.ink; c.stroke();
    }
  }

  /** The unspooled hair ribbons across the sky; the chords and the effects make them billow (tb: the time on 12s). */
  private ribbons(c: CanvasRenderingContext2D, tb: number) {
    const a = this.ctx.audio;
    const billow = a.env('chord', tb) * 60 + a.env('fx', tb) * 50;
    RIBBONS.forEach((rb, i) => {
      const top: [number, number][] = [], bot: [number, number][] = [];
      for (let x = -100; x <= 2020; x += 40) {
        const q = (x / rb.len) * Math.PI * 2 + rb.ph + tb * rb.sp;
        // a ribbon that the classifier has made flat is a straight band. The two low ones go up, off the eye of the moon
        const k = 1 - this.flat[i]!;
        const y = rb.y - (i >= 2 ? 175 * this.flat[i]! : 0) + (Math.sin(q) * (rb.amp + billow) + Math.sin(q * 2.3 + i) * 30) * k;
        const w = rb.w * (0.6 + 0.4 * Math.cos(q * 0.5 + i) * k);
        top.push([x, y - w / 2]); bot.push([x, y + w / 2]);
      }
      const path = (pts: [number, number][], close?: [number, number][]) => {
        c.beginPath();
        polyline(c, pts);
        if (close) { for (let k = close.length - 1; k >= 0; k--) c.lineTo(close[k]![0], close[k]![1]); c.closePath(); }
      };
      path(top, bot);
      c.fillStyle = P.red; c.fill();
      c.save();
      c.clip();
      path(bot.map(([x, y]) => [x, y - rb.w * 0.3] as [number, number]), bot.map(([x, y]) => [x, y + 20] as [number, number]));
      c.fillStyle = CAST.style.dots(c, 1); c.fill();
      path(bot.map(([x, y]) => [x, y - rb.w * 0.12] as [number, number]), bot.map(([x, y]) => [x, y + 20] as [number, number]));
      c.fillStyle = P.ink; c.fill();
      c.restore();
      c.lineWidth = 7; c.strokeStyle = P.ink; c.lineJoin = 'round';
      path(top); c.stroke(); path(bot); c.stroke();
      c.lineWidth = 6; c.strokeStyle = P.paper;
      path(top.slice(6 + i * 3, 14 + i * 3).map(([x, y]) => [x, y + rb.w * 0.16] as [number, number])); c.stroke();
    });
  }

  /** The dark lake & hand-drawn shoreline (boils at 12 fps): clip reflections & tear ripples STRICTLY to the lake! */
  private lake(c: CanvasRenderingContext2D, t: number, tb: number, moonX: number, u32: number) {
    const a = this.ctx.audio;
    const r = rnd(Math.floor(tb * 12) % 5 + 40);
    const traceLake = () => {
      c.beginPath();
      c.moveTo(0, 1080);
      for (let x = 0; x <= 1920; x += 48) {
        // at b32+, the shoreline edge itself begins to buckle/splinter upward slightly
        const buckle = u32 > 0 ? Math.sin(x * 0.025) * 6 * u32 : 0;
        c.lineTo(x, HORIZON + (r() - 0.5) * 14 - buckle);
      }
      c.lineTo(1920, 1080);
      c.closePath();
    };
    traceLake();
    c.fillStyle = P.ink;
    c.fill();

    // Clip water reflections AND concentric tear rings cleanly inside the lake polygon (never overlapping the sky or moon!)
    c.save();
    traceLake();
    c.clip();
    // the moon's reflection: a column of streaks under it, each as wide as the moon at the height it mirrors (the moon
    // turned over about the shore and pressed to 0.85), broken in dashes. The hats make it shimmer; a kick or a snare
    // sends a ripple down it from the shore: the streaks swing sideways, thicken and break into more dashes, then settle
    const hits = [...a.events('kick', t - 0.9, t + 1e-6), ...a.events('snare', t - 0.9, t + 1e-6)].filter(([, v]) => v >= 0.35);
    const shimmer = a.hit('hat', t, 0.06);
    for (let j = 0; j < 14; j++) {
      const q = j / 13, ry = HORIZON + 20 + Math.pow(q, 1.25) * 225, dy = (ry - (HORIZON + 40)) / 0.85;
      const half = Math.sqrt(Math.max(0, 265 * 265 - dy * dy)) * lerp(0.95, 0.6, q);
      if (half < 8) continue;
      let amp = 0, dx = Math.sin(tb * 2.1 + j * 1.9) * 5;
      for (const [at, v] of hits) {
        const age = t - at - q * 0.12;
        if (age < 0) continue;
        const e = v * Math.exp(-age * 5);
        amp += e;
        dx += e * Math.sin(age * 26 - q * 7) * 38;
      }
      const n = 1 + Math.min(4, Math.floor(amp * 5 + shimmer * 2) + (j % 2)), part = (2 * half) / n, gap = part * 0.14 + Math.min(1, amp) * 18;
      const rj = rnd(700 + j * 7 + n);
      c.fillStyle = j % 3 === 0 ? P.red : P.paper;
      for (let k = 0; k < n; k++) {
        const x0 = moonX + dx - half + k * part + gap / 2 + (rj() - 0.5) * gap, w = part - gap;
        c.fillRect(x0, ry, w, lerp(2.5, 7, q) * (1 + 0.5 * Math.min(1, amp)));
      }
    }
    for (const [at] of a.events('chord', t - 2.2, t + 1e-6)) {
      const age = t - at, rx = 30 + age * 330;
      c.beginPath();
      c.ellipse(960, HORIZON + 46, rx, rx * 0.13, 0, 0, Math.PI * 2);
      c.lineWidth = Math.max(1.5, 7 * (1 - age / 2.2));
      c.strokeStyle = P.paper;
      c.stroke();
    }
    // a drop on each snare of 何処にも: a quick bright ring out from under her
    for (const [at, v] of this.doko) {
      const age = t - at;
      if (age < 0 || age > 0.6) continue;
      const rx = 24 + 560 * ease(age / 0.6);
      c.beginPath();
      c.ellipse(960, HORIZON + 46, rx, rx * 0.13, 0, 0, Math.PI * 2);
      c.lineWidth = Math.max(1.5, 9 * v * (1 - age / 0.6));
      c.strokeStyle = age < 0.08 ? P.red : P.paper;
      c.stroke();
    }
    c.restore();
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const a = this.ctx.audio, L = this.L;
    const th = hold(t, 24);
    const T: Marks = { kowarete: L[13]!.start, b30: SFX1[0]!, see: L[14]!.start, b32: barAt(a, 31) - 0.02 };

    // ---------- 46.50+: ユ！ the override ----------
    if (t >= 46.5) {
      const k = springImpulse(th - 46.52, 6, 0.45);
      fillAll(c, P.paper);
      shout(c, 960, 760, 640, th - 46.52, { color: P.ink, shade: P.red, depth: 18 });
      reticle(c, 90 - k * 20, 90 - k * 20, 1740 + k * 40, 900 + k * 40, { color: P.red, lw: 14, tag: { text: 'P(診) = 100%', size: 48, family: FONT.mono, color: P.paper } });
      this.p.print(out, t);
      return NO_FILM_POST;
    }

    // ---------- Bar 30 (41.28 .. 42.34): stark 2-frame monochrome Mincho flash cuts on snares ----------
    if (t >= T.b30 && t < T.see && this.intertitle(c, t, T)) {
      this.p.print(out, t, { bleed: 2.0 });
      return NO_FILM_POST;
    }

    const sfx2Count = SFX2.filter((x) => x <= t).length;
    const b32 = t >= T.b32;
    const slamAt = L[16]!.written!.units.find((u) => u.glyph.includes('診'))?.start ?? L[16]!.start;
    const slamAge = th - slamAt;
    const cam = this.camera(t, T, slamAge);

    const u32 = b32 ? prog(t, T.b32, 46.5) : 0;
    // 壊れて (b28-29) splits the moon on its kicks and snares (one step of the cracks per hit, to 0.72), then the
    // cracks creep on slowly to ユ！
    const kHits = [...a.events('kick', T.kowarete - 0.03, T.b30 - 0.05), ...a.events('snare', T.kowarete - 0.03, T.b30 - 0.05)]
      .filter(([, v]) => v >= 0.5).map(([at]) => at).sort((p, q) => p - q);
    const crackAt = (u: number) => u < T.kowarete - 0.03 ? 0
      : u < T.b30 ? (0.72 * kHits.reduce((s, h) => s + ease(prog(u, h, h + 0.07)), 0)) / Math.max(1, kHits.length)
      : 0.72 + 0.28 * prog(u, T.b30, 46.5);
    this.cracks = { hits: kHits, at: (h) => crackAt(h + 0.07) };
    this.doko = a.events('snare', L[12]!.start - 0.03, T.kowarete - 0.05).filter(([, v]) => v >= 0.4);
    const crackU = crackAt(t);
    const splitU = b32 ? u32 * 0.45 + (t >= slamAt ? ease(prog(t, slamAt, slamAt + 0.45)) * 0.55 : 0) : 0;
    // The second burst: each hit opens the eye of the moon a little more and makes one ribbon of the sky flat. From
    // bar 32 the ground goes up, and 診 throws it up faster
    this.eye = SFX2.reduce((s, at) => s + ease(prog(t, at, at + 0.12)), 0) / SFX2.length;
    this.pinch = ease(prog(t, slamAt, slamAt + 0.15));
    this.flat = RIBBONS.map((_, i) => ease(prog(t, SFX2[i]!, SFX2[i]! + 0.18)));
    // the kicks of the explosions throw the pieces up in a jump
    this.debT = b32 ? t - T.b32 + 0.4 * ease(prog(t, slamAt, slamAt + 0.3)) + this.blasts.reduce((s, [at, pw]) => s + pw * 0.22 * ease(prog(t, at, at + 0.16)), 0) : 0;

    zoom(c, 960, cam.y, cam.k, () => {
      this.world(c, t, sfx2Count, crackU, splitU, u32);
    });

    // Draw Teto at her TRUE screen-space scale (`0.2 * cam.k`) outside `zoom()` so `inkScale` / LOD / halftone dots /
    // belt straps & jacket stitches match every other close-up scene 100% identically!
    const floatYAt = (u: number) => {
      if (u < T.b32) return 0;
      const ub = prog(u, T.b32, 46.5);
      return -18 * Math.pow(ub, 1.4) - Math.sin(hold(u, 24) * 4.5) * 2.5 * ub;
    };
    const tetoScreenY = 540 + (HORIZON + 46 + floatYAt(t) - cam.y) * cam.k;
    DRAWER.draw(c, 960, tetoScreenY, 0.2 * cam.k, this.poseAt(t, true, T, slamAt), {
      t,
      at: (u) => ({ x: 960, y: HORIZON + 46 + floatYAt(u), scale: 0.2, pose: this.poseAt(u, false, T, slamAt) }),
    });

    if (t >= SFX2[0]!) this.tethers(c, t, cam, tetoScreenY, slamAge, this.poseAt(t, false, T, slamAt));

    // The lyrics from 次期 on: a lyric strip across the top of the frame (an ink band, the line in paper, its English
    // under it), out of the camera's zoom and shake. 次期 and には are one phrase on one line. When 診 lands it turns red
    // in its place and slams. The world breaks over the band: the tops of the monoliths stand over it and the rocks
    // fly up across it; the line keeps an ink rim, so it reads over them
    const BAND = 212;
    if (t >= T.see) {
      c.fillStyle = P.ink;
      c.fillRect(0, 0, 1920, BAND);
      c.fillStyle = P.paper;
      c.fillRect(0, BAND, 1920, 4);
      c.save();
      c.beginPath();
      c.rect(0, 0, 1920, BAND + 4);
      c.clip();
      zoom(c, 960, cam.y, cam.k, () => this.monoliths(c, t, sfx2Count));
      c.restore();
    }

    // Foreground anti-gravity rising rocks & debris shards framing Teto at b32+
    if (u32 > 0) zoom(c, 960, cam.y, cam.k, () => drawDebris(c, this.debT, true));

    if (t >= T.see) this.bandLyrics(c, t, slamAge);

    // ---------- Bottom lyrics for lines 12 & 13: paper on an ink outline, the English too ----------
    const bottom = t < T.kowarete ? L[12]! : t < T.see ? L[13]! : null, size = t < T.kowarete ? 104 : 92;
    if (bottom) {
      for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [0, 4]] as const) sung(c, bottom, t, 90 + ox, 1010 + oy, { size, color: P.ink });
      sung(c, bottom, t, 90, 1010, { size, color: P.paper });
    }

    this.p.print(out, t, { bleed: 2.6 });
    return NO_FILM_POST;
  }

  /** Bar 30: a 2-frame monochrome Mincho card on each snare. Returns true when the frame is a card. */
  private intertitle(c: CanvasRenderingContext2D, t: number, T: Marks) {
    const a = this.ctx.audio;
    const lastSnare = a.lastHit('snare', t, 0.22);
    if (!lastSnare || lastSnare[0] < T.b30 - 0.02 || t - lastSnare[0] >= 0.072) return false;
    const snIdx = Math.max(0, a.hitCount('snare', T.b30 - 0.02, t + 1e-6, 0.22) - 1);
    const [jp, en] = INTERTITLES[snIdx % INTERTITLES.length]!;
    const invert = snIdx % 3 === 2;
    fillAll(c, invert ? P.red : P.ink);
    c.save();
    c.translate(960, 560);
    c.scale(0.84, 1.18);
    c.font = `900 220px ${FONT.mincho}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = P.paper;
    c.fillText(jp, 0, -28);
    c.restore();
    label(c, en, 960, 742, { size: 36, font: 'mono', align: 'center', color: invert ? P.ink : P.red });
    c.strokeStyle = P.paper;
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(220, 690); c.lineTo(1700, 690); c.stroke();
    return true;
  }

  /** The camera framing at t (slamAge: the seconds since 診 lands). It also sets the explosions of bars 32-33.
   *    b26..27: wide vista (1.0x)
   *    b28 (壊れて, 38.46): HARD CUT straight into tight close-up (2.75x) on Teto crying in her sleep
   *    b30 (41.29 .. 42.00): 5 crisp rhythmic step-outs on SFX1 revealing the 6 SOUND ONLY monoliths slamming up
   *    b30.3..31 (次期/には, 42.34 .. 44.11): calm ominous wide vista (1.0x, no screen pumps) as she wakes up & 見 looms
   *    b32 (44.10 .. 46.50): clean static HARD CUT straight into close-up on Teto (no zoom animation!) leading into ユ！ */
  private camera(t: number, T: Marks, slamAge: number): View {
    const a = this.ctx.audio;
    // Kick camera pump ONLY during bar 30 (where the monoliths & calls fire), NOT in b31/b32
    const kPulse = t >= T.b30 && t < T.see ? pulse(a, 'kick', t, 9, 0.45) : 0;
    let camZoom: number;
    let camY: number;
    // The explosions of bars 32-33: each kick from bar 32 is one; the two peaks of a beat are two. The last of them
    // (bar 33 beat 3) is lighter. Each one kicks the camera in and shakes it
    const b33b3 = barAt(a, 32) + 2 * BEAT - 0.05;
    this.blasts = a.events('kick', T.b32 - 0.03, 46.45).map(([at]) => [at, at >= b33b3 ? 0.45 : 1] as [number, number]);
    let punch = 0, shake = 0;
    for (const [at, pw] of this.blasts) {
      const age = t - at;
      if (age < 0) continue;
      punch += pw * 0.3 * Math.exp(-age * 12);
      if (age < 0.3) shake += Math.sin(age * 90 + at) * 16 * pw * (1 - age / 0.3);
    }
    if (t >= T.b32) {
      camZoom = 3.85 + punch;
      camY = HORIZON - 102 + shake;
    } else if (t >= T.see) {
      // 次期 / には: a hard cut to a middle view (the moon carries the words, she wakes). Each hit of the second burst
      // is one step in, as each hit of the first was one step out, with a kick past the step
      let stepIn = 0, kick = 0;
      for (const at of SFX2) {
        stepIn += ease(prog(t, at, at + 0.07));
        if (t >= at) kick += 0.14 * Math.exp(-(t - at) * 13);
      }
      camZoom = 1.9 + 0.17 * stepIn + kick;
      camY = HORIZON - 150 + SFX2.reduce((s, at) => (t >= at && t - at < 0.2 ? s + Math.sin((t - at) * 90) * 10 * (1 - (t - at) / 0.2) : s), 0);
    } else {
      let sfx1Step = 0;
      for (const at of SFX1) sfx1Step += ease(prog(t, at, at + 0.09)) * 0.2;
      const zoomK = t >= T.kowarete ? 1 - sfx1Step : 0;
      camZoom = lerp(1, 2.75, zoomK) + kPulse * 0.085;
      camY = lerp(540, HORIZON - 56, zoomK) - kPulse * 14;
    }
    // 診 lands: the picture takes the blow
    if (slamAge >= 0 && slamAge < 0.25) camY += Math.sin(slamAge * 80) * 9 * (1 - slamAge / 0.25);
    return { k: camZoom, y: camY };
  }

  /** Her pose at u: asleep, then awake (次期), then her hands to her ears (bar 32), held by the tethers of the second
   *  burst. withLyrics: her mouth sings the lyrics. */
  private poseAt(u: number, withLyrics: boolean, T: Marks, slamAt: number): CastPose {
    const a = this.ctx.audio;
    /** How firmly tether j holds at u, and where it holds a wrist (figure units): strictly within Teto's true arm
     *  reach (246 u from shoulder) so the cuffs stay locked around her wrists with zero floating offset. */
    const held = (j: number, u: number) => ease(prog(u, SFX2[j]!, SFX2[j]! + 0.07));
    const wristAt = (side: -1 | 1, u: number): [number, number, number] => {
      const sU = ease(prog(u, slamAt, slamAt + 0.18));
      const pull = u >= T.b32 ? easeIO(prog(u, T.b32, T.b32 + 0.5)) * (0.62 + 0.06 * Math.sin(hold(u, 24) * 33 + side)) * (1 - sU) : 0;
      const out = [side * 218, -838, 12], ear = [side * 108, -892, 52], yank = [side * 246, -792, 0];
      return [0, 1, 2].map((i) => lerp(lerp(out[i]!, ear[i]!, pull), yank[i]!, sU)) as [number, number, number];
    };
    const lyr = withLyrics ? this.ctx.lyrics : undefined;
    const uh = hold(u, 24);
    const voc = clamp01(a.env('vocal', uh) * 1.6);
    const sleepP = (): CastPose => {
      const tears = u >= T.kowarete ? ((u - T.kowarete) * 0.9) % 1 : 0;
      return pose(a, u, 'sleep', u >= T.kowarete ? { eyes: 'dream', tears, mouth: 'frown', browTilt: 0.55 } : {});
    };
    const wakeP = (): CastPose => {
      const wU = prog(u, T.see, T.b32);
      const wStart = Math.exp(-Math.max(0, u - T.see) * 5);
      const dart = Math.sin(wU * Math.PI * 2.4);
      return pose(a, u, 'resist', {
        yaw: dart * 0.16,
        headYaw: dart * 0.32,
        headPitch: -0.28 - 0.18 * wStart,
        body: -0.06 * dart,
        hip: [0, 24 * wStart],
        armR: 0.75 + 0.25 * wU,
        elbowR: 1.1,
        armL: 0.95 + 0.3 * wU,
        elbowL: 1.25,
        handsTo: 'ears',
        handsW: 0,
        handR: 'spread',
        handL: 'spread',
        eyes: 'wide',
        pupil: 0.72,
        look: [dart * 0.65, -0.65],
        browTilt: 0.65,
        mouth: voc > 0.25 ? 'shout' : 'frown',
        vocal: voc * 0.7,
        sweat: 0.55,
        drillL: { sway: 0.18 * dart, stretch: 1.08 },
        drillR: { sway: -0.18 * dart, stretch: 1.08 },
      }, lyr);
    };
    const coverP = (): CastPose => {
      const ub = prog(u, T.b32, 46.5);
      const reachU = easeIO(prog(u, T.b32, T.b32 + 0.55));
      const sNow = u >= slamAt;
      const sU = sNow ? ease(prog(u, slamAt, slamAt + 0.35)) : 0;
      const tremble = Math.sin(uh * 26) * (0.015 + 0.025 * sU);
      return pose(a, u, 'coverEars', {
        body: tremble,
        head: tremble * 1.4,
        headPitch: lerp(-0.18, -0.32, sU),
        // match wakeP's raised FK arm base so handsW 0 -> 1 pulls hands smoothly & monotonically to her ears (zero dip/snap!)
        armR: 1.0,
        elbowR: 1.1,
        armL: 1.25,
        elbowL: 1.25,
        handsTo: 'ears',
        handsW: reachU,
        handR: 'spread',
        handL: 'spread',
        footR: [-42, -26 * ub],
        footL: [42, -38 * ub],
        kneeR: 0.28 * ub,
        kneeL: -0.22 * ub,
        eyes: 'wide',
        eyeOpenR: 1,
        eyeOpenL: 1,
        pupil: lerp(0.62, 0.34, sU),
        look: [0, lerp(-0.15, 0.05, sU)],
        browTilt: lerp(0.75, 0.95, sU),
        mouth: sNow ? 'shout' : 'frown',
        vocal: sNow ? Math.max(0.65, voc) : voc * 0.65,
        sweat: 0.85,
        drillL: { sway: -0.22 * ub + tremble * 3, stretch: 1 + 0.24 * ub },
        drillR: { sway: 0.22 * ub - tremble * 3, stretch: 1 + 0.24 * ub },
      }, lyr);
    };
    const free = u <= T.see ? sleepP()
      : u < T.see + 0.38 ? blend(sleepP(), wakeP(), easeIO(prog(u, T.see, T.see + 0.38)))
      : u <= T.b32 ? wakeP()
      : u < T.b32 + 0.42 ? blend(wakeP(), coverP(), easeIO(prog(u, T.b32, T.b32 + 0.42)))
      : coverP();
    // The tethers: each hit of the second burst is a monolith that takes hold of her. Her wrists first (her right,
    // her left), then her drills, then both ankles. From bar 32 she pulls her hands to her ears against them
    if (u < SFX2[0]!) return free;
    const sU = ease(prog(u, slamAt, slamAt + 0.18)), h2 = held(2, u), h3 = held(3, u), h4 = held(4, u);
    return {
      ...free,
      handsW: (free.handsW ?? 0) * (1 - held(0, u)),
      reachR: wristAt(-1, u), reachWR: held(0, u), reachL: wristAt(1, u), reachWL: held(1, u),
      drillR: { sway: lerp(free.drillR?.sway ?? 0, 0.75 + 0.2 * sU, h2), stretch: lerp(free.drillR?.stretch ?? 1, 1.35 + 0.25 * sU, h2) },
      drillL: { sway: lerp(free.drillL?.sway ?? 0, 0.75 + 0.2 * sU, h3), stretch: lerp(free.drillL?.stretch ?? 1, 1.35 + 0.25 * sU, h3) },
      footR: [lerp(free.footR?.[0] ?? 0, -66, h4), free.footR?.[1] ?? 0], footL: [lerp(free.footL?.[0] ?? 0, 66, h4), free.footL?.[1] ?? 0],
    };
  }

  /** The tethers themselves, from the top of each monolith to the place it holds: taut, with a cuff. A tether is
   *  plucked when it takes hold and again when 診 lands. tetoScreenY: her feet on the screen; now: her pose. */
  private tethers(c: CanvasRenderingContext2D, t: number, cam: View, tetoScreenY: number, slamAge: number, now: CastPose) {
    const th = hold(t, 24), tetoScreenS = 0.2 * cam.k;
    const sx = (wx: number) => 960 + (wx - 960) * cam.k, sy = (wy: number) => 540 + (wy - cam.y) * cam.k;
    const fx = (ux: number) => 960 + ux * tetoScreenS, fy = (uy: number) => tetoScreenY + uy * tetoScreenS;
    const dr = DRAWER.drawn.drills[0]!, dl = DRAWER.drawn.drills[1]!, k = cam.k / 1.9;
    // where her wrists and ankles are now (the reach may stop short of the tether's place), with the direction of
    // the forearm and the shin: a cuff closes round the limb across it
    const R = CAST.body.rig(now);
    const armOf = (s: number) => R.arms.find((x) => x.s === s)!.l, legOf = (s: number) => R.legs.find((x) => x.s === s)!.l;
    const cuffOf = (l: { b: number[]; c: number[] }): [number, number, number] => [fx(l.c[0]!), fy(l.c[1]!), Math.atan2(l.c[1]! - l.b[1]!, l.c[0]! - l.b[0]!)];
    const ends: [number, number, number][] = [
      cuffOf(armOf(-1)), cuffOf(armOf(1)),
      [fx(dr.tip[0]), fy(dr.tip[1]), Math.atan2(dr.tip[1] - dr.root[1], dr.tip[0] - dr.root[0])],
      [fx(dl.tip[0]), fy(dl.tip[1]), Math.atan2(dl.tip[1] - dl.root[1], dl.tip[0] - dl.root[0])],
      cuffOf(legOf(-1)), cuffOf(legOf(1)),
    ];
    MONOLITHS.forEach((m, i) => {
      const age = th - SFX2[m.hit]!;
      if (age < 0) return;
      const x0 = sx(m.x + m.w / 2), y0 = sy(HORIZON + 18 - m.h), [x1, y1, ang] = ends[i]!, len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const pluck = ((age < 0.26 ? Math.sin(age * 70) * 20 * (1 - age / 0.26) : 0) + (slamAge >= 0 && slamAge < 0.26 ? Math.sin(slamAge * 70) * 24 * (1 - slamAge / 0.26) : 0)) * k;
      const mx = (x0 + x1) / 2 + ((y1 - y0) / len) * pluck, my = (y0 + y1) / 2 - ((x1 - x0) / len) * pluck;
      // the tether shoots out from the monolith to her in 0.07 s
      const reach = ease(clamp01(age / 0.07)), ex = lerp(x0, x1, reach), ey = lerp(y0, y1, reach);
      for (const [lw, col] of [[6.5 * k, P.ink], [2.8 * k, P.red]] as const) {
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(lerp(x0, mx, reach), lerp(y0, my, reach), ex, ey);
        c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke();
      }
      if (reach < 1) return;
      // the cuff: a band across the limb (ink with a red stripe and a paper rim), on the limb's axis
      c.save();
      c.translate(x1, y1);
      c.rotate(ang);
      const bw = 7 * k, bh = (i >= 2 && i < 4 ? 17 : 13) * k;
      c.fillStyle = P.ink; c.fillRect(-bw, -bh, 2 * bw, 2 * bh);
      c.lineWidth = 1.6 * k; c.strokeStyle = P.paper; c.strokeRect(-bw, -bh, 2 * bw, 2 * bh);
      c.fillStyle = P.red; c.fillRect(-bw * 0.35, -bh + 2 * k, bw * 0.7, 2 * bh - 4 * k);
      c.restore();
      if (age < 0.16) burst(c, x1, y1, (26 + 34 * (1 - (age - 0.07) / 0.09)) * k, { n: 8, inner: 0.42, seed: i, fill: P.paper, edge: P.ink });
    });
  }

  /** The lines in the band at the top (次期 / には, then 嘘に診えてクルゥ), with an ink rim; 診 slams in red. */
  private bandLyrics(c: CanvasRenderingContext2D, t: number, slamAge: number) {
    const L = this.L;
    const SZ = 104, BASE = 128, X0 = 70;
    c.save();
    c.font = `900 ${SZ}px ${FONT.mincho}`;
    const width = (s: string) => c.measureText(s).width;
    const units16 = L[16]!.written!.units, si = units16.findIndex((u) => u.glyph.includes('診'));
    const before = units16.slice(0, si).map((u) => u.glyph).join('') + units16[si]!.glyph.slice(0, units16[si]!.glyph.indexOf('診'));
    const x14 = X0 + width(L[14]!.written!.units.map((u) => u.glyph).join('')) + SZ * 0.4, xs = X0 + width(before) + width('診') / 2;
    c.restore();
    const rimmed = (ln: Line, x: number) => {
      for (const [ox, oy] of [[-5, 0], [5, 0], [0, -5], [0, 5]] as const) sung(c, ln, t, x + ox, BASE + oy, { size: SZ, color: P.ink, en: 'under' });
      sung(c, ln, t, x, BASE, { size: SZ, color: P.paper, en: 'under' });
    };
    if (t < L[16]!.start) {
      rimmed(L[14]!, X0);
      if (t >= L[15]!.start) rimmed(L[15]!, x14);
    } else {
      rimmed(L[16]!, X0);
      if (slamAge >= 0) {
        const k = springImpulse(slamAge, 7, 0.4), cy = BASE - SZ * 0.36;
        flash(c, xs, cy, slamAge, 0.14, 90, 70, { n: 9, inner: 0.45, seed: 4, fill: P.paper, edge: P.ink });
        kanji(c, '診', xs, BASE, SZ * 1.1 + 30 * k, { color: P.red, shade: P.paper, depth: 6, rot: -0.1 });
        reticle(c, xs - 70, cy - 58, 140, 128, { color: P.red, lw: 3, tag: { text: '見 → 診', size: 18, family: FONT.mono, color: P.paper } });
      }
    }
  }

  /** The SOUND ONLY monoliths that slam up on the bar-30 burst (red with OVERRIDE once their tether holds), in world
   *  px. */
  private monoliths(c: CanvasRenderingContext2D, t: number, sfx2Count: number) {
    if (t < SFX1[0]!) return;
    MONOLITHS.forEach((m) => {
      const at = SFX1[m.hit]!;
      if (t < at) return;
      const riseU = ease(prog(t, at, at + 0.14)) + springImpulse(t - at, 14, 0.35) * 0.08;
      monolith(c, m.x, HORIZON + 18, m.w, m.h, m.id, Math.max(0, riseU), sfx2Count > m.hit);
    });
  }
}
