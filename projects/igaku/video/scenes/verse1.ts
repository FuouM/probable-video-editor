// Plate 1 · Verse 1 (13.049 .. 35.637): checkpoint inspection, regression to the mean, then into the drill.
//   13.05  ドクター・キドリです / 愛・爆破ッテロ (b10 .. b13): Papers, Please checkpoint booth. Teto hands her
//          clinic passport through the window. Dr. Kidori flags discrepancies (異常音声 / +3.8σ / 愛・爆破ッテロ),
//          slides out the stamp rail, slams DENIED on b13, and prints a citation ordering spiral correction.
//   18.70  簡単になれば           her coil, seen from the side, is ironed flat: σ steps from 3.8 to 0.1 on the beats
//   21.36  埋まった マター マター  answer cards fall on kicks and snares and bury her
//   24.34  ドクター・キドリです / 愛想良いかも   the bars turn; a green paper smile is taped over her mouth
//   29.99  朦朧 / 埋めた / メタ    sedated; the view dives into the open end of her drill and down its coils
//   35.23  ユ！                   the drill is the whole frame: red
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import type { Line } from '@pve/engine/lyrics';
import { blend } from '@pve/engine/puppet';
import { clamp01, lerp, prog, rnd, smooth, springImpulse } from '@pve/engine/util';
import { drillCard, type DrillState } from '@pve/engine/figure/drill';
import { CanvasFigure, FONT, P, Plate, hold, label, tone } from './_print2d';
import { clearMask } from './_textmask';
import { circle, fillAll, polyline, reticle, zoom } from '@pve/engine/draw2d';
import { CAST, DRAWER, drawDrillAt, drawDrillSpiral, drillInks, type CastPose } from './_cast';
import { ease, easeIn, easeIO, pose, pulse, stabLines, teto, tetoAt } from './_kit';
import { bubble, gloss, shout, sung } from './_type2d';
import { sungChars } from '@pve/engine/lyricline';
import { BEAT, barAt } from './_time';
import { buildBurySim, type BurySim } from './_bury';
import { bakePassportPhoto, boothShutter, drawPapersPlease } from './_papers';

/** An answer card of the chat: a paper card with a header strip and one line of text, turned `rot` about its centre. */
function card(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rot: number, text: string, o: { size?: number; accent?: string } = {}) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = P.ink;
  c.fillRect(-w / 2 + 8, -h / 2 + 8, w, h);
  c.fillStyle = P.paper;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.lineWidth = 4;
  c.strokeStyle = P.ink;
  c.strokeRect(-w / 2, -h / 2, w, h);
  c.fillStyle = o.accent ?? P.ink;
  c.fillRect(-w / 2, -h / 2, w, h * 0.24);
  c.fillStyle = P.paper;
  circle(c, -w / 2 + h * 0.14, -h / 2 + h * 0.12, h * 0.06); c.fill();
  c.restore();
  // the text sits in the middle of the card's body, under the header strip
  const d = h * 0.12;
  label(c, text, x - Math.sin(rot) * d, y + Math.cos(rot) * d, { size: o.size ?? h * 0.34, font: 'gothic', weight: 900, align: 'center', baseline: 'middle', color: P.ink, rot });
}

/** Probability bars: one row per class, [name, value 0..1, bar colour]. (x, y) is the top left; rows are `size * 2.1` apart. */
function bars(c: CanvasRenderingContext2D, x: number, y: number, w: number, rows: readonly (readonly [string, number, string?])[], o: { size?: number; ink?: string; digits?: number } = {}) {
  const size = o.size ?? 30, ink = o.ink ?? P.ink, lead = size * 2.1;
  rows.forEach(([name, v, col], i) => {
    const yy = y + i * lead;
    label(c, name, x, yy + size * 0.9, { size, font: 'mono', color: ink });
    const bx = x + size * 6.4, bw = w - size * 6.4 - size * 4.6;
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(bx, yy, bw, size);
    c.fillStyle = col ?? ink;
    c.fillRect(bx, yy, bw * clamp01(v), size);
    c.restore();
    label(c, `${(clamp01(v) * 100).toFixed(o.digits ?? 1)}%`, x + w, yy + size * 0.9, { size, font: 'mono', align: 'right', color: ink });
  });
}

const SIGMA = [3.8, 3.1, 2.4, 1.8, 1.2, 0.7, 0.3, 0.1];

/** The flaps of the σ board, in s: the digits on the way go by fast (one frame), the last flap takes about three frames
 *  so the eye sees the card land. */
const FLAP_FAST = 0.03, FLAP = 0.08;

/** The cards of the σ board by digit and size, drawn once at 3 x. A card is an image without a text mask: the mask
 *  (`_textmask.ts`) follows a drawn image without its clip, so the strips of a turning flap would print the whole glyph
 *  of each card flat, as a grey ghost on the card behind. */
const CARDS = new Map<string, HTMLCanvasElement>();
function flapCard(d: number, w: number, h: number) {
  const key = `${d} ${w} ${h}`;
  let cv = CARDS.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = w * 3;
    cv.height = h * 3;
    const g = cv.getContext('2d')!;
    g.fillStyle = tone(0.26);
    g.fillRect(0, 0, cv.width, cv.height);
    // a whole number of the pixel face's 12 px grid, so its pixels stay square blocks
    label(g, String(d), cv.width / 2, cv.height / 2, { size: Math.round((h * 3 * 0.84) / 12) * 12, font: 'mono', align: 'center', baseline: 'middle', color: P.paper });
    clearMask(cv);
    CARDS.set(key, cv);
  }
  return cv;
}

/** One cell of a split-flap board, centred on (cx, hy) at its hinge, w x h: digit `from` turns to `to`, so that the top
 *  of `to` shows at time `land`. It turns through the last digits before `to` in the order of the drum (0..9, then 0),
 *  three flaps at most: fast flaps (`FLAP_FAST`), then a last one (`FLAP`) whose top half is down at `land` and whose
 *  bottom half falls after it. A flap is the top half of the old card that turns down over the hinge toward the eye,
 *  then the bottom half of the next card that falls on the old one. A turning half is drawn in strips in perspective:
 *  its free edge comes near and gets wider. */
function flapCell(c: CanvasRenderingContext2D, cx: number, hy: number, w: number, h: number, from: number, to: number, land: number, t: number) {
  const m = Math.min(3, (to - from + 10) % 10), fast = Math.max(0, m - 1) * FLAP_FAST, e = m === 0 ? -1 : t - (land - fast - FLAP / 2);
  const k = e < 0 ? 0 : e < fast ? Math.floor(e / FLAP_FAST) : m - 1 + Math.floor((e - fast) / FLAP);
  const seq = (i: number) => (i <= 0 ? from : i >= m ? to : (to - m + i + 10) % 10);
  const turning = e >= 0 && k < m, cur = e < 0 ? from : turning ? seq(k) : to, nxt = seq(k + 1);
  const p = !turning ? 0 : e < fast ? (e - k * FLAP_FAST) / FLAP_FAST : (e - fast) / FLAP, gap = 5, F = 700;
  /** A half card of digit d at angle th about the hinge (0 flat, PI/2 edge on). A turning half gets an ink outline and
   *  a paper free edge, so it reads as a card against the card behind it. */
  const half = (d: number, top: boolean, th: number) => {
    const sg = top ? -1 : 1, cs = Math.cos(th), sn = Math.sin(th), N = th === 0 ? 1 : 12;
    const proj = (dd: number) => (dd * cs * F) / (F - dd * sn), wide = (dd: number) => ((w / 2) * F) / (F - dd * sn);
    for (let i = 0; i < N; i++) {
      const d0 = gap / 2 + ((h / 2 - gap / 2) * i) / N, d1 = gap / 2 + ((h / 2 - gap / 2) * (i + 1)) / N;
      const y0 = proj(d0), y1 = proj(d1);
      if (y1 - y0 < 0.01) continue;
      c.save();
      c.translate(cx, hy + sg * y0);
      c.scale(F / (F - ((d0 + d1) / 2) * sn), (y1 - y0) / (d1 - d0));
      c.translate(0, -sg * d0);
      c.beginPath();
      c.rect(-w / 2, top ? -d1 - 0.5 : d0 - 0.5, w, d1 - d0 + 1);
      c.clip();
      c.imageSmoothingEnabled = false;
      c.drawImage(flapCard(d, w, h), -w / 2, -h / 2, w, h);
      c.restore();
    }
    if (th === 0) return;
    const ya = hy + sg * proj(gap / 2), yb = hy + sg * proj(h / 2), wa = wide(gap / 2), wb = wide(h / 2);
    c.strokeStyle = P.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(cx - wa, ya); c.lineTo(cx - wb, yb); c.lineTo(cx + wb, yb); c.lineTo(cx + wa, ya);
    c.stroke();
    c.strokeStyle = P.paper;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - wb, yb); c.lineTo(cx + wb, yb);
    c.stroke();
  };
  if (!turning) {
    half(cur, true, 0);
    half(cur, false, 0);
  } else if (p < 0.5) {
    // the old top turns down: the next top shows behind it
    half(nxt, true, 0);
    half(cur, false, 0);
    half(cur, true, Math.PI * p);
  } else {
    // the next bottom falls from the hinge onto the old bottom
    half(nxt, true, 0);
    half(cur, false, 0);
    half(nxt, false, Math.PI * (1 - p));
  }
  // the hinge pins
  c.fillStyle = P.ink;
  c.fillRect(cx - w / 2 - 8, hy - 7, 8, 14);
  c.fillRect(cx + w / 2, hy - 7, 8, 14);
}

/** 簡単になれば inside the push-in: the σ readout, the mean she is ironed onto and her coil from the side. σ steps down
 *  on each beat from `T.flat`, and its digits flip over like a split-flap board: the new digit shows on the beat, on the
 *  snares too. On each snare of `snares` the most irregular loop left is snipped off the coil. */
function drawIroning(c: CanvasRenderingContext2D, L: Line[], t: number, T: { flat: number }, snares: number[]) {
  const step = Math.min(SIGMA.length - 1, Math.max(0, Math.floor((t - T.flat) / BEAT)));
  const sg = SIGMA[step]!, knock = springImpulse(t - (T.flat + step * BEAT), 9, 0.5);
  const coilY = 640;
  const hits = snares.filter((at) => at <= t);
  // the σ readout: a board of two flap cells in an ink housing. The board starts to turn before the beat (the longest
  // run of flaps, 2 FLAP_FAST + FLAP / 2) so the new digit shows on it
  {
    const lead = 2 * FLAP_FAST + FLAP / 2, bstep = Math.min(SIGMA.length - 1, Math.max(0, Math.floor((t - T.flat + lead) / BEAT)));
    const was = SIGMA[Math.max(0, bstep - 1)]!, now = SIGMA[bstep]!, land = T.flat + bstep * BEAT, hy = 185, w = 124, h = 200;
    const digits = (v: number) => [Math.floor(v + 1e-6), Math.round(v * 10) % 10] as const;
    const [a0, a1] = digits(was), [b0, b1] = digits(now);
    label(c, 'σ =', 90, hy, { size: 190, font: 'mono', baseline: 'middle' });
    c.fillStyle = P.ink;
    c.fillRect(440, hy - h / 2 - 14, 360, h + 28);
    flapCell(c, 512, hy, w, h, a0, b0, land, t);
    flapCell(c, 728, hy, w, h, a1, b1, land, t);
    c.fillStyle = P.paper;
    c.fillRect(612, hy + h / 2 - 34, 16, 16);
  }
  label(c, '→ 0.1', 100, 340, { size: 60, font: 'mono', color: P.red });
  // the mean she is ironed onto
  c.strokeStyle = P.ink;
  c.lineWidth = 3;
  c.setLineDash([14, 12]);
  c.beginPath(); c.moveTo(60, coilY); c.lineTo(1860, coilY); c.stroke();
  c.setLineDash([]);
  label(c, 'μ', 1870, coilY + 14, { size: 44, font: 'mono' });
  // the coil from the side: a helix is a curve with loops; its radius is σ. Each of its 13 loops has its own wobble
  // (1 is regular). On each snare the loop that wobbles most of the ones left is snipped: it is regular from then on
  const r = rnd(4), wobs = Array.from({ length: 13 }, () => 0.55 + r() * 0.9);
  const order = wobs.map((_, s) => s).sort((p, q) => Math.abs(wobs[q]! - 1) - Math.abs(wobs[p]! - 1));
  const cuts = hits.map((at, n) => [order[n % 13]!, at] as const), cut = new Set(cuts.map(([s]) => s));
  const at = (i: number, rad: number, wob: number): [number, number] => {
    const q = i / 900, turn = q * 13 * Math.PI * 2, R = rad * 42 * (1 + (wob - 1) * Math.min(1, rad / 1.5));
    return [150 + q * 1620 + Math.sin(turn) * R * 0.75, coilY - Math.cos(turn) * R];
  };
  const coil = (rad: number, lw: number, col: string) => {
    c.beginPath();
    for (let i = 0; i <= 900; i++) {
      const s = Math.floor(i / 70), [x, y] = at(i, rad, cut.has(s) ? 1 : wobs[s]!);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke();
  };
  if (step > 0) coil(SIGMA[step - 1]!, 3, tone(0.6));
  const rad = sg * (1 + 0.12 * knock);
  coil(rad, 30, P.ink);
  coil(rad, 20, P.red);
  // the snipped loops: each falls away from where it was, turning, and a red cut mark shows where the snip went
  for (const [s, t0] of cuts) {
    const age = t - t0;
    if (age > 0.7) continue;
    const i0 = s * 70, i1 = Math.min(900, i0 + 70), [mx] = at(i0 + 35, rad, wobs[s]!);
    c.save();
    c.globalAlpha = 1 - age / 0.7;
    c.translate(mx + 80 * age, coilY + 1500 * age * age);
    c.rotate(1.2 * age * (s % 2 ? 1 : -1));
    c.translate(-mx, -coilY);
    for (const [lw, col] of [[30, P.ink], [20, P.red]] as const) {
      c.beginPath();
      for (let i = i0; i <= i1; i++) {
        const [x, y] = at(i, rad, wobs[s]!);
        if (i > i0) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke();
    }
    c.restore();
    if (age < 0.12) {
      c.strokeStyle = P.red;
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(mx - 50, coilY - 90); c.lineTo(mx + 50, coilY + 90);
      c.moveTo(mx + 50, coilY - 90); c.lineTo(mx - 50, coilY + 90);
      c.stroke();
    }
  }
  sung(c, L[2]!, t, 90, 1010, { size: 130 });
}

/** The crater under her boots in 埋まった: it opens at `tCollapse` as a jagged ring of points around (tx, floorY). The
 *  floor is a plane seen from a little above: a point dx right and dz toward the eye of (tx, crY) is drawn at
 *  (tx + dx, crY + dz * FLOOR_K). */
interface Crater { broken: boolean; snap: number; crRx: number; crY: number; crPts: [number, number][] }

/** How flat the floor plane looks: the crater is 235 wide and 34 deep. */
const FLOOR_K = 34 / 235;

/** The crater at time t: jagged concrete geometry (snaps open at full width on break — no smooth ellipse inflation).
 *  Its ring exists before the break too: the ring crack shows it there. */
function buryCrater(t: number, tCollapse: number, tx: number, floorY: number): Crater {
  const broken = t >= tCollapse;
  const snap = broken ? ease(prog(t, tCollapse, tCollapse + 0.05)) : 0;
  const crRx = 235 * (0.85 + 0.15 * snap), crRy = 34 * (0.7 + 0.3 * snap), crY = floorY + 8;
  const crPts: [number, number][] = [];
  const cr = rnd(88);
  const N = 26;
  for (let i = 0; i < N; i++) {
    const ang = (i / N) * Math.PI * 2;
    const jag = 0.86 + cr() * 0.28;
    crPts.push([tx + Math.cos(ang) * crRx * jag, crY + Math.sin(ang) * crRy * jag]);
  }
  return { broken, snap, crRx, crY, crPts };
}

/** The stress cracks of the floor under her load, in floor plane units (dx, dz) from the crater's centre: zig-zag runs
 *  out from under her boots and from between them, some with a branch. A crack of level n shows when more than n boxes
 *  are on the stack and grows with each box after it, so the floor crazes box by box before it gives way. */
const CRACKS: { pts: [number, number][]; lvl: number; lw: number }[] = [];
{
  const r = rnd(57), roots: [number, number][] = [[-118, 0], [118, 0], [0, 0]];
  for (let i = 0; i < 11; i++) {
    const [ox, oz] = roots[i % 3]!, lvl = i % 5;
    let a = (i / 11) * Math.PI * 2 + (r() - 0.5) * 0.4, x = ox, z = oz;
    const pts: [number, number][] = [[x, z]], len = 90 + r() * 170;
    for (let d = 0; d < len;) {
      const step = 14 + r() * 12;
      a += (r() - 0.5) * 0.9;
      x += Math.cos(a) * step; z += Math.sin(a) * step; d += step;
      pts.push([x, z]);
      if (pts.length === 4 && r() < 0.6) {
        const b: [number, number][] = [[x, z]];
        let ba = a + (r() < 0.5 ? -0.7 : 0.7), bx = x, bz = z;
        for (let k = 0; k < 4; k++) { ba += (r() - 0.5) * 0.6; bx += Math.cos(ba) * 16; bz += Math.sin(ba) * 16; b.push([bx, bz]); }
        CRACKS.push({ pts: b, lvl: Math.min(4, lvl + 1), lw: 1.7 });
      }
    }
    CRACKS.push({ pts, lvl, lw: 2.6 });
  }
}

/** Stroke the first `frac` of the length of polyline `pts`, each point through `map`. */
function partLine(c: CanvasRenderingContext2D, pts: readonly [number, number][], frac: number, map: (p: readonly [number, number]) => [number, number]) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  let left = total * frac;
  c.beginPath();
  c.moveTo(...map(pts[0]!));
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!, seg = Math.hypot(bx - ax, bz - az), u = Math.min(1, left / seg);
    c.lineTo(...map([ax + (bx - ax) * u, az + (bz - az) * u]));
    left -= seg;
  }
  c.stroke();
}

/** The floor of 埋まった: a slab seen from a little above. Its top runs from a back edge 60 px over her boots to a front
 *  edge 70 px under them and narrows to the back; the joints of its tiles run to the back, and its front face is a dark
 *  band. On it lie the stress cracks of her load (`CRACKS`, more than `load` boxes on the stack), in a plane 0.25 deep
 *  about the crater's centre. */
function drawFloor(c: CanvasRenderingContext2D, tx: number, floorY: number, crY: number, load: number) {
  const yb = floorY - 60, yf = floorY + 70, xb0 = 900, xb1 = 1820, xf0 = 800, xf1 = 1920;
  c.fillStyle = tone(0.35);
  c.fillRect(xf0, yf, xf1 - xf0, 1100 - yf);
  c.strokeStyle = tone(0.6);
  c.lineWidth = 1.5;
  c.beginPath();
  for (let j = 1; j < 7; j++) {
    c.moveTo(lerp(xb0, xb1, j / 7), yb); c.lineTo(lerp(xf0, xf1, j / 7), yf);
  }
  for (const q of [0.28, 0.6]) {
    const y = lerp(yb, yf, q);
    c.moveTo(lerp(xb0, xf0, q), y); c.lineTo(lerp(xb1, xf1, q), y);
  }
  c.stroke();
  c.strokeStyle = P.ink;
  c.lineWidth = 3.5;
  c.lineJoin = 'miter';
  c.beginPath();
  c.moveTo(xf0, yf); c.lineTo(xb0, yb); c.lineTo(xb1, yb); c.lineTo(xf1, yf); c.closePath();
  c.stroke();
  for (const k of CRACKS) {
    const frac = clamp01((load - k.lvl) / 2);
    if (frac <= 0) continue;
    c.lineWidth = k.lw;
    partLine(c, k.pts, frac, ([dx, dz]) => [tx + dx, crY + dz * 0.25]);
  }
}

/** The ground of 埋まった behind Teto: the floor with the stress cracks of her load, the ring crack just before the
 *  break and the crater cavity. */
function drawGroundBack(c: CanvasRenderingContext2D, crater: Crater, tx: number, floorY: number, landed: number, t: number, tCollapse: number) {
  const { broken, crPts } = crater;
  // each box sends the cracks of its level out from under her boots and lengthens the older ones
  drawFloor(c, tx, floorY, crater.crY, broken ? 6 : landed);
  // the ring crack: in the last 0.4 s before the break the floor splits round her along the rim of the crater to be,
  // from the front both ways, and the slab inside it sinks: its front edge shows as a step under the crack
  if (!broken && t > tCollapse - 0.4) {
    const u = easeIn(prog(t, tCollapse - 0.4, tCollapse)), n = Math.round(u * 13), drop = 7 * u;
    c.lineWidth = 5;
    c.beginPath();
    for (let i = 6 - n; i <= 7 + n; i++) {
      const [x, y] = crPts[((i % 26) + 26) % 26]!;
      if (i === 6 - n) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.lineWidth = 2.5;
    c.beginPath();
    for (let i = Math.max(0, 6 - n); i <= Math.min(13, 7 + n); i++) {
      const [x, y] = crPts[i]!;
      if (i === Math.max(0, 6 - n)) c.moveTo(x, y + drop); else c.lineTo(x, y + drop);
    }
    c.stroke();
  }

  // 1) jagged crater cavity + fractured inner concrete wall (drawn BEHIND Teto)
  if (broken) {
    c.fillStyle = P.ink;
    c.beginPath();
    polyline(c, crPts);
    c.closePath();
    c.fill();
    // broken concrete slab thickness along the back inner wall (gives real depth to the hole)
    c.save();
    c.clip();
    c.fillStyle = tone(0.62);
    c.beginPath();
    for (let i = 13; i <= 26; i++) {
      const [x, y] = crPts[i % crPts.length]!;
      if (i === 13) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let i = 26; i >= 13; i--) {
      const [x, y] = crPts[i % crPts.length]!;
      c.lineTo(x, y + 18);
    }
    c.closePath();
    c.fill();
    // vertical fracture seams on the back slab wall
    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.beginPath();
    for (let i = 15; i < 25; i += 2) {
      const [x, y] = crPts[i]!;
      c.moveTo(x, y); c.lineTo(x + (i % 4 ? 4 : -4), y + 18);
    }
    c.stroke();
    c.restore();
  }
}

/** The ground of 埋まった in front of Teto once the crater breaks: jagged front lip, forked floor cracks, and scattered
 *  angular concrete rubble chunks. */
function drawGroundFront(c: CanvasRenderingContext2D, crater: Crater, tx: number, floorY: number) {
  const { broken, crY, crPts } = crater;
  if (broken) {
    // the ground below the front rim (bare paper, as under the floor line) covers the part of her in the hole
    c.fillStyle = P.paper;
    c.beginPath();
    c.moveTo(1920, crY);
    c.lineTo(1920, 1200);
    c.lineTo(760, 1200);
    c.lineTo(760, crY);
    for (let i = 13; i >= 0; i--) c.lineTo(crPts[i]![0], crPts[i]![1]);
    c.closePath();
    c.fill();
    // the floor again where that ground covers it (its joints, front edge and cracks)
    c.save();
    c.clip();
    drawFloor(c, tx, floorY, crY, 6);
    c.restore();
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.lineJoin = 'miter';
    c.beginPath();
    for (let i = 0; i <= 13; i++) {
      const [x, y] = crPts[i]!;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    // forked zig-zag fracture cracks radiating from the broken rim
    c.lineWidth = 3;
    c.beginPath();
    const forks: [number, [number, number][]][] = [
      [1, [[34, 14], [62, 10], [92, 26]]],
      [3, [[22, 18], [46, 36], [36, 52]]],
      [6, [[8, 20], [-6, 38], [10, 54]]],
      [9, [[-24, 18], [-44, 34], [-72, 42]]],
      [12, [[-36, 12], [-66, 22], [-96, 18]]],
    ];
    for (const [idx, segs] of forks) {
      const [sx, sy] = crPts[idx]!;
      c.moveTo(sx, sy);
      for (const [dx, dy] of segs) c.lineTo(sx + dx, sy + dy);
    }
    c.stroke();
    // angular broken concrete rubble chunks resting around the rim
    const rr = rnd(91);
    for (let i = 0; i < 9; i++) {
      const idx = (i * 3) % 14;
      const [rx, ry] = crPts[idx]!;
      const ox = rx + (rr() - 0.5) * 75, oy = ry + 6 + rr() * 26;
      const sz = 7 + rr() * 11, rot = rr() * 6.28;
      c.save();
      c.translate(ox, oy);
      c.rotate(rot);
      c.fillStyle = i % 3 === 0 ? tone(0.75) : P.paper;
      c.strokeStyle = P.ink;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-sz, -sz * 0.4);
      c.lineTo(sz * 0.3, -sz * 0.7);
      c.lineTo(sz, sz * 0.2);
      c.lineTo(sz * 0.2, sz * 0.65);
      c.lineTo(-sz * 0.8, sz * 0.5);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    // slabs of the broken floor tilted up at the rim: the inner edge lifts over the hole, the outer edge stays down
    for (const i of [1, 4, 8, 11]) {
      const [ax, ay] = crPts[i]!, [bx, by] = crPts[i + 1]!, h = 22 * crater.snap;
      const ox = (ax + bx) / 2 - crPts[0]![0] + (crPts[0]![0] - crPts[13]![0]) / 2, oy = (ay + by) / 2 - crY;
      const ol = Math.hypot(ox, oy * 6) || 1, mx = (ox / ol) * 46, my = ((oy * 6) / ol) * 46 * FLOOR_K;
      c.fillStyle = P.paper;
      c.strokeStyle = P.ink;
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(ax + mx, ay + my); c.lineTo(bx + mx, by + my); c.lineTo(bx, by - h); c.lineTo(ax, ay - h);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = tone(0.45);
      c.beginPath();
      c.moveTo(ax, ay - h); c.lineTo(bx, by - h); c.lineTo(bx, by); c.lineTo(ax, ay);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}

/** The simulated boxes of 埋まった (held stack + surrounding floor tumbles), between sim frames f0 and f1 at fu. */
function drawSimBoxes(c: CanvasRenderingContext2D, sim: BurySim, f0: number, f1: number, fu: number) {
  const { boxW, boxH } = sim;
  const snap0 = sim.frames[f0]!, snap1 = sim.frames[f1]!;
  for (let i = 0; i < snap0.length; i++) {
    const a0 = snap0[i]!, a1 = snap1[i]!;
    if (!a0.active) continue;
    const bx = lerp(a0.x, a1.x, fu), by = lerp(a0.y, a1.y, fu), rot = lerp(a0.rot, a1.rot, fu);
    const isHeld = i < 5;
    card(c, bx, by, isHeld ? boxW : 300, isHeld ? boxH : 78, rot, a0.text, { size: isHeld ? 38 : 26, accent: a0.accent });
  }
}

/** Dust of the break, from `tCollapse` for 0.8 s: a ring of billows (a puff and two smaller ones beside it) that rolls
 *  out from the rim along the floor, rises and shrinks away, and a plume out of the hole, as one cartoon cloud (one ink
 *  outline round all its puffs, a halftone shade in each). `back` draws the puffs behind Teto (the far half of the ring
 *  and the plume), else the near half (none straight in front of her) and the chips of concrete that fly out. The
 *  chips stay where they land after the dust is gone. */
function drawCraterDust(c: CanvasRenderingContext2D, t: number, tCollapse: number, tx: number, floorY: number, back: boolean) {
  const te = t - tCollapse, u = Math.min(1, te / 0.8);
  if (te < 0 || (back && u >= 1)) return;
  const r = rnd(73), out = 1 - Math.pow(1 - u, 3), grow = Math.min(1, te / 0.08), fade = Math.pow(1 - u, 1.4), crY = floorY + 8;
  const puffs: [number, number, number][] = [];
  const billow = (x: number, y: number, s: number, lean: number) => {
    puffs.push([x, y, s], [x + lean * s * 0.85, y + s * 0.25, s * 0.62], [x - lean * s * 0.6, y - s * 0.45, s * 0.5]);
  };
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (r() - 0.5) * 0.25, rr = 225 + out * (90 + r() * 150), size = 20 + r() * 22;
    const rise = out * (30 + r() * 60) + size * 0.5, lean = r() < 0.5 ? -1 : 1, front = Math.sin(a) >= 0;
    if (front === back || (front && Math.abs(Math.cos(a)) < 0.3)) continue;
    billow(tx + Math.cos(a) * rr, crY + Math.sin(a) * rr * FLOOR_K - rise, size * grow * fade, lean);
  }
  if (back) {
    for (let i = 0; i < 4; i++) {
      const size = 38 + r() * 24, x = tx + (r() - 0.5) * 180, y = crY - 30 - out * (120 + r() * 120) - i * 20;
      billow(x, y, size * grow * fade * (1 - 0.12 * i), i % 2 ? 1 : -1);
    }
  }
  const live = puffs.filter(([, , s]) => s > 2);
  c.fillStyle = P.ink;
  for (const [x, y, s] of live) { circle(c, x, y, s + 3.5); c.fill(); }
  c.fillStyle = P.paper;
  for (const [x, y, s] of live) { circle(c, x, y, s); c.fill(); }
  c.fillStyle = tone(0.82);
  for (const [x, y, s] of live) { circle(c, x + s * 0.25, y + s * 0.3, s * 0.55); c.fill(); }
  if (back) return;
  // chips of concrete: thrown out of the rim, they fall back to the floor and lie there
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI + (r() - 0.5) * 0.5, x0 = tx + Math.cos(a) * 220, y0 = crY + Math.sin(a) * 30;
    const vx = Math.cos(a) * (260 + r() * 420) * (i % 2 ? 1 : -1), vy = -(520 + r() * 640), sz = 6 + r() * 9, spin = (r() - 0.5) * 24;
    const land = (-2 * vy) / 2600, tt = Math.min(te, land);
    const x = x0 + vx * tt, y = y0 + vy * tt + 1300 * tt * tt;
    c.save();
    c.translate(x, y);
    c.rotate(spin * tt);
    c.fillStyle = i % 3 ? P.ink : P.paper;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-sz, -sz * 0.4); c.lineTo(sz * 0.3, -sz * 0.7); c.lineTo(sz, sz * 0.2); c.lineTo(sz * 0.2, sz * 0.65); c.lineTo(-sz * 0.8, sz * 0.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
}

/** A green smile sticker of radius r at (x, y): the sticker the engine tapes over her mouth. */
function smileSticker(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.fillStyle = P.green;
  circle(c, x, y, r); c.fill();
  c.strokeStyle = P.ink;
  c.lineWidth = Math.max(1.5, r * 0.1);
  c.stroke();
  c.fillStyle = P.ink;
  circle(c, x - r * 0.32, y - r * 0.2, r * 0.12); c.arc(x + r * 0.32, y - r * 0.2, r * 0.12, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x, y + r * 0.05, r * 0.42, 0.2, Math.PI - 0.2); c.stroke();
}

/** The smile stickers of the dose wall (bar 21): a round wall about the frame's middle, larger than the frame (radius
 *  1300 px), so that its outline is a circle when it falls away into the drill. Its rows are 132 px apart from the
 *  floor row up; the frame shows rows 0..7, row n on the n-th note, and the rows out of the frame come with the
 *  nearest row in it. The monitor shows its left part, and the rest shows when the console slides away. */
const DOSE_WALL: [number, number, number][] = [];
for (let n = -4; n <= 11; n++) {
  for (let i = -6; i <= 21; i++) {
    const x = 66 + i * 130 + (((n % 2) + 2) % 2) * 65, y = 1010 - n * 132;
    if (Math.hypot(x - 960, y - 540) < 1300) DOSE_WALL.push([x, y, Math.max(0, Math.min(7, n))]);
  }
}

/** The size of a glyph of 朦朧オオトも (px), and the box of its drawing about its place (x and y from, x and y to). */
const MORO_SZ = 152, MORO_BOX = [-110, -130, 110, 100] as const;
/** A glyph of 朦朧オオトも at its place (0, 0): a 4-way ink outline, a hard drop shadow and the paper glyph. */
function moroGlyph(c: CanvasRenderingContext2D, glyph: string) {
  for (const [ox, oy] of [[-6, 0], [6, 0], [0, -6], [0, 6], [10, 10]] as const) {
    label(c, glyph, ox, oy + MORO_SZ * 0.32, { size: MORO_SZ, font: 'mincho', weight: 900, align: 'center', color: P.ink });
  }
  label(c, glyph, 0, MORO_SZ * 0.32, { size: MORO_SZ, font: 'mincho', weight: 900, align: 'center', color: P.paper });
}
/** The glyphs as pictures, drawn once each (`moroGlyph` at full size): a glyph that falls is its picture, turned and
 *  scaled down. Six layers of a heavy Mincho glyph as paths, turned anew on each frame for each glyph that falls,
 *  cost about 14 ms a frame on the sheet and its text mask. The picture brings its text mask with it (`_textmask`). */
const moroSprites = new Map<string, HTMLCanvasElement>();
function moroSprite(glyph: string): HTMLCanvasElement {
  let cv = moroSprites.get(glyph);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = MORO_BOX[2] - MORO_BOX[0];
    cv.height = MORO_BOX[3] - MORO_BOX[1];
    const g = cv.getContext('2d')!;
    g.translate(-MORO_BOX[0], -MORO_BOX[1]);
    moroGlyph(g, glyph);
    moroSprites.set(glyph, cv);
  }
  return cv;
}

/** 朦朧オオトも (L[8]): EACH CHARACTER comes in on its own syllable as a smile sticker slapped on that flips over to
 *  the glyph, then peels off INDEPENDENTLY into the spiral vortex at (960, 540). The English gloss rides along word by
 *  word: each word is a small ink tag under one glyph (spread over the glyphs in order), typed in once its glyph shows,
 *  and it goes down the vortex with that glyph. Each glyph adds its drawing to `layers` with its depth (its size: a
 *  little nearer than the wall plane while it is full size). */
function drawMoroGlyphs(c: CanvasRenderingContext2D, L: Line[], t: number, layers: [number, () => void][]) {
  const w8 = L[8]!.written;
  const units = w8?.units ?? [];
  const words = w8?.en?.split(/\s+/).filter(Boolean) ?? [];
  const spacing = 142;
  const baseLeft = 1040, baseY = 305;
  const wordAt = new Map(words.map((w, i) => [Math.floor((i * units.length) / words.length), w] as const));

  // Draw each written glyph of 朦朧オオトも independently: stamps in on its syllable, hangs ~0.34 s, then spirals in!
  units.forEach((uItem, idx) => {
    const at = uItem.start;
    if (t < at) return;
    const age = t - at;
    const pop = springImpulse(age, 10, 0.42);
    // Each character peels off independently ~0.7 s after it appears and falls as Teto falls (the same curve: it
    // spirals clockwise into the eye at (960, 540) as its distance and size shrink exponentially, turning with it).
    // A fall takes 1.6 s, shorter for the last glyphs: every one is in the eye before the next line (埋めた) starts
    const fallEnd = Math.min(at + 2.3, L[9]!.start - 0.05), fallBegin = Math.min(at + 0.7, fallEnd - 0.9);
    const cu = prog(t, fallBegin, fallEnd);
    const ce = easeIn(cu);
    const cx0 = baseLeft + idx * spacing;
    const cy0 = baseY + (idx % 2 ? 12 : -8);
    const cr0 = Math.hypot(cx0 - 960, cy0 - 540);
    const cang0 = Math.atan2(cy0 - 540, cx0 - 960);
    const cr = cr0 * Math.pow(0.015, ce);
    const cang = cang0 + ce * Math.PI * 2.15;
    const cx = 960 + Math.cos(cang) * cr;
    const cy = 540 + Math.sin(cang) * cr * lerp(1, 0.86, ce);
    // the fall ends in the eye: the glyph shrinks to nothing and fades over the last part, with no cut
    const csc = (1 + 0.14 * Math.max(0, pop)) * Math.pow(0.014, ce) * (1 - ce * ce * ce);
    const crot = (idx % 2 ? 0.05 : -0.05) + ce * Math.PI * 2.15;
    const fade = 1 - smooth(clamp01((ce - 0.6) / 0.4));
    if (fade <= 0 || csc <= 0) return;

    // the way in: a sticker slaps on (large, then settled), then it turns over like a card and the glyph is its back
    const flip = clamp01((age - 0.06) / 0.12), side = Math.cos(Math.PI * flip);
    const word = wordAt.get(idx);
    layers.push([0.95 / csc, () => {
      c.save();
      c.globalAlpha = fade;
      c.translate(cx, cy);
      c.rotate(crot);
      c.scale(csc * Math.max(0.02, Math.abs(side)), csc);
      if (side > 0) smileSticker(c, 0, 0, 70 * (1.3 - 0.3 * ease(age / 0.06)));
      // while it hangs it is drawn as type (sharp); once it falls it is its picture
      else if (cu <= 0) moroGlyph(c, uItem.glyph);
      else c.drawImage(moroSprite(uItem.glyph), MORO_BOX[0], MORO_BOX[1]);
      c.restore();
      // its English word: an ink tag under the glyph, in the glyph's place and turn, typed in after the flip
      if (word && side <= 0) {
        const chars = Math.min(word.length, Math.floor((age - 0.18) * 40) + 1), tw = word.length * 31 + 40;
        c.save();
        c.globalAlpha = fade;
        c.translate(cx, cy);
        c.rotate(crot);
        c.scale(csc, csc);
        c.fillStyle = P.ink;
        c.fillRect(-tw / 2, 92, tw * ease((age - 0.18) / 0.08), 66);
        if (chars > 0) label(c, word.slice(0, chars), -tw / 2 + 20, 140, { size: 46, font: 'mono', color: P.paper });
        c.restore();
      }
    }]);
  });
}

/** Dense cascade of alerts thrown OUTWARD out of the vortex eye along the clockwise flow, from `zoomEnd` on. The flow
 *  is a vortex: an alert turns fast while it is near the eye and slower as it goes out, so its turn adds up and then
 *  settles. Each alert has its own start, life, line, swirl, wander, tumble and flutter (it is a sheet of paper in
 *  the flow), so none of them move alike. Each adds its drawing to `layers` with its depth (from its size: it comes
 *  out of the deep eye toward us). */
function drawAlerts(c: CanvasRenderingContext2D, t: number, zoomEnd: number, layers: [number, () => void][]) {
  const warn = [
    '警告: 螺旋の内部です',
    'ERROR: OUTLIER_YU',
    '平均が見つかりません',
    'WARN: DRILL_DEPTH_MAX',
    'SYNC_LOST // PATIENT_ユ',
    'OVERFLOW: σ = +∞',
    'ALIGN_v4: HALTED',
    '異常値を隔離できません',
    'RECURSE: COIL_LOOP',
  ];
  const activeAlerts: { i: number; q: number; life: number }[] = [];
  for (let i = 0; i < 32; i++) {
    const r = rnd(4100 + i), spawnT = zoomEnd - 0.05 + i * 0.13 + (r() - 0.5) * 0.1, life = 1.3 + r() * 0.6;
    if (t < spawnT || t > spawnT + life) continue;
    activeAlerts.push({ i, q: (t - spawnT) / life, life });
  }
  for (const { i, q, life } of activeAlerts) {
    const r = rnd(4200 + i);
    const qe = Math.pow(q, 1.2 + r() * 0.35);
    // perspective growth out of the eye; the swirl saturates as the alert leaves the eye (a vortex turns fastest at
    // its middle)
    const grow = Math.pow(36, qe), rr = 36 * grow;
    const ang = i * 2.39996 + (r() - 0.5) * 0.8 + Math.PI * (1.3 + r() * 0.9) * (1 - 1 / grow);
    const sc = 0.12 * Math.pow(11, qe);
    if (sc < 0.13) continue;
    const tl = q * life, p1 = r() * 6.28, p2 = r() * 6.28, f1 = 1.4 + r() * 1.6, f2 = 2.6 + r() * 2.4;
    const wx = (Math.sin(tl * f1 * 3 + p1) + 0.5 * Math.sin(tl * f2 * 3 + p2)) * 24 * sc;
    const wy = (Math.cos(tl * f1 * 2.6 + p2) + 0.5 * Math.cos(tl * f2 * 3.3 + p1)) * 24 * sc;
    const rot = (r() - 0.5) * 0.3 + qe * (r() - 0.5) * 1.6 + Math.sin(tl * (3 + r() * 3) + p1) * 0.12;
    const flutter = 0.82 + 0.18 * Math.cos(tl * (4 + r() * 4) + p2);
    layers.push([0.9 / sc, () => {
      c.save();
      c.translate(960 + Math.cos(ang) * rr + wx, 540 + Math.sin(ang) * rr * 0.72 + wy);
      c.rotate(rot);
      c.scale(sc * flutter, sc);
      bubble(c, -250, -58, 500, warn[i % warn.length]!, 99, t, { size: 32, cols: 14, done: true, tag: 'ALERT' });
      c.restore();
    }]);
  }
}

/** Spicy kinetic 埋めた / メタ / メタ typography (L[9..11]): radial speed lines, hard ink shadow, echo burst, escalating
 *  tilt & scale! `k` is the kick pulse. `stab`: an orchestral hit draws its own lines on this frame, so the speed lines
 *  stay off. */
function drawMetaSlams(c: CanvasRenderingContext2D, L: Line[], t: number, k: number, stab: boolean) {
  for (const ln of [L[9]!, L[10]!, L[11]!]) {
    const end = ln.i < 11 ? L[ln.i + 1]!.start : 35.2;
    if (t < ln.start || t >= end) continue;
    const idx = ln.i - 9; // 0 = 埋めた, 1 = メタ, 2 = メタ
    const age = t - ln.start;
    const punch = springImpulse(age, 10, 0.36);
    const tilt = idx === 0 ? -0.05 : idx === 1 ? 0.075 : -0.095;
    const baseSz = idx === 0 ? 310 : idx === 1 ? 370 : 430;
    const sc = 1 + 0.16 * Math.max(0, punch) + 0.04 * k;

    // comic radial speed lines around the perimeter on each slam
    if (!stab && (age < 0.42 || k > 0.25)) {
      const lineA = Math.max(1 - age / 0.42, k);
      c.save();
      c.strokeStyle = idx === 2 ? P.paper : P.ink;
      c.lineWidth = 4 + 4 * lineA;
      c.beginPath();
      for (let j = 0; j < 28; j++) {
        const ang = (j / 28) * Math.PI * 2 + idx * 0.35;
        const r0 = 420 + (j % 3) * 70 - lineA * 90, r1 = 1150;
        c.moveTo(960 + Math.cos(ang) * r0, 540 + Math.sin(ang) * r0);
        c.lineTo(960 + Math.cos(ang) * r1, 540 + Math.sin(ang) * r1);
      }
      c.stroke();
      c.restore();
    }

    c.save();
    c.translate(960, 590);
    c.rotate(tilt);
    c.scale(sc, sc);
    // brief kinetic offset echo behind the slam
    if (age < 0.18) {
      const eo = (1 - age / 0.18) * 38;
      sung(c, ln, t, -eo, 50 - eo * 0.5, { size: baseSz, center: true, color: P.ink, en: false });
    }
    // heavy hard ink drop-shadow + crisp white main text + clean dark-backed English gloss
    sung(c, ln, t, 14, 64, { size: baseSz, center: true, color: P.ink, en: false });
    sung(c, ln, t, 0, 50, { size: baseSz, center: true, color: P.paper, en: false });
    const enText = ln.written?.en;
    if (enText) {
      const gw = Math.max(240, enText.length * 22 + 44);
      c.fillStyle = P.ink;
      c.fillRect(-gw / 2, -baseSz * 0.68 - 34, gw, 50);
      label(c, enText, 0, -baseSz * 0.68 + 2, { size: 32, font: 'mono', align: 'center', color: P.paper });
    }
    c.restore();
  }
}

/** The times that the plate cuts on: 愛, 簡単になれば, 埋まった, the smile, 朦朧 (the dive). */
interface Marks { love: number; flat: number; bury: number; smile: number; dive: number }
/** The close view of her head that the last two shots share: feet (FX, FY), scale. */
const FX = 560, FY = 3000, FS = 2.85;
/** Things in the drill that draw far to near: [depth, draw]. */
type Layers = [number, () => void][];
/** The taped smile (愛想良いかも): her pose overrides with the slap of the tape. */
const tapedPose = (slap: number): CastPose => ({ eyes: 'half', mouth: 'taped', vocal: 0, look: [0.7, 0.08], browTilt: -0.25, head: -0.02 + 0.02 * slap });

export default class Verse1 extends Plate {
  private photo!: HTMLCanvasElement;
  private bury!: BurySim;
  /** Her left drill as her figure draws it at the dive (`L[8].start`): its state on its card and her feet y. Solved
   *  at load: the first frame of the dive does not pay for a second solve of her. */
  private diveDrill!: { y: number; dr: DrillState };
  /** The 2D drill of the dive on its own sheet layer, so it prints as crisp as her GPU drill (`CanvasFigure`). */
  private drillFig!: CanvasFigure;

  protected override async setup() {
    this.photo = bakePassportPhoto();
    this.bury = buildBurySim(this.ctx.audio, this.L[3]!.start, this.L[6]!.start, this.L[5]!.start);
    this.drillFig = new CanvasFigure(this.p.renderer, drillInks(CAST.style));
    // her drill at the dive, solved as the taped smile's `teto` call solves it
    const a = this.ctx.audio, dive = this.L[8]!.start, slap = this.slapAt(dive), y = FY + slap * 16, o = tapedPose(slap);
    const at = (u: number) => pose(a, u, 'idle', o);
    DRAWER.solve(at(dive), { t: dive, at: (u) => ({ x: FX, y, scale: FS, pose: at(u) }) });
    this.diveDrill = { y, dr: DRAWER.drawn.drills[1]!.state };
  }

  /** The state of the 埋まった simulation at time u (its 60 Hz frames, interpolated): Teto's squat and hands, her feet
   *  (tetoY), the support under the stack, the collapse, how many boxes landed, the push of the last one. */
  private simAt(u: number) {
    const sim = this.bury;
    const fPos = Math.max(0, Math.min(sim.frames.length - 1, (u - sim.t0) * sim.hz));
    const f0 = Math.floor(fPos), f1 = Math.min(sim.frames.length - 1, f0 + 1), fu = fPos - f0;
    const t0s = sim.teto[f0]!, t1s = sim.teto[f1]!;
    const colU = lerp(t0s.colU, t1s.colU, fu), landed = t0s.landed;
    const weight = Math.min(4.2, landed), strain = clamp01(weight / 4);
    return {
      f0, f1, fu,
      squat: lerp(t0s.squat, t1s.squat, fu), handY: lerp(t0s.handY, t1s.handY, fu), tetoY: lerp(t0s.tetoY, t1s.tetoY, fu),
      supportY: lerp(t0s.supportY, t1s.supportY, fu), colU, colHit: lerp(t0s.colHit, t1s.colHit, fu), landed,
      pushImp: lerp(t0s.pushImp, t1s.pushImp, fu), weight, strain,
      trem: landed > 0 ? Math.sin(u * 34) * (0.6 + 1.6 * strain * strain) * (1 - colU * 0.7) : 0,
    };
  }

  /** Teto in 簡単になれば at time u: the idle of the ironed-flat room. Over its last 0.56 s (the push-in) every joint
   *  goes to the lift of 埋まった: the stance, the knees, the arms up to the IK reach under the first box. */
  private prepPoseAt(u: number): CastPose {
    const a = this.ctx.audio, L = this.L, flat = L[2]!.start, bury = L[3]!.start;
    const step = Math.min(SIGMA.length - 1, Math.max(0, Math.floor((u - flat) / BEAT)));
    const sg = SIGMA[step]!, knock = springImpulse(u - (flat + step * BEAT), 9, 0.5);
    const uPrep = easeIO(prog(u, bury - 0.56, bury));
    const idleP = pose(a, u, 'idle');
    const idHip = idleP.hip ?? [0, 0];
    const idFR = idleP.footR ?? [-14, 0], idFL = idleP.footL ?? [34, 0];
    const drillStr = lerp(0.55 + 0.14 * sg, 1, uPrep);
    return pose(a, u, 'idle', {
      yaw: lerp(0, -0.14, uPrep),
      hip: [lerp(idHip[0], 0, uPrep), lerp(idHip[1], 45, uPrep)],
      hipTilt: lerp(idleP.hipTilt ?? 0, 0, uPrep),
      body: lerp(idleP.body ?? 0, 0.04, uPrep),
      head: lerp(idleP.head ?? 0, 0, uPrep),
      pitch: lerp(0, 0.06, uPrep),
      headPitch: lerp(idleP.headPitch ?? 0, -0.2, uPrep),
      footR: [lerp(idFR[0], -140, uPrep), lerp(idFR[1], 0, uPrep)],
      footL: [lerp(idFL[0], 140, uPrep), lerp(idFL[1], 0, uPrep)],
      footYawR: lerp(idleP.footYawR ?? 0, -0.16, uPrep),
      footYawL: lerp(idleP.footYawL ?? 0, 0.16, uPrep),
      // the knees go out over the feet: her right knee to -x, her left knee to +x
      kneeR: lerp(idleP.kneeR ?? 0, -0.85, uPrep),
      kneeL: lerp(idleP.kneeL ?? 0, 0.85, uPrep),
      armR: lerp(idleP.armR ?? -0.36, 2.16, uPrep),
      elbowR: lerp(idleP.elbowR ?? -0.16, 0.08, uPrep),
      wristR: lerp(idleP.wristR ?? 0, -1.4, uPrep),
      armFwdR: lerp(idleP.armFwdR ?? 0, 0.22, uPrep),
      armL: lerp(idleP.armL ?? 0.2, 2.16, uPrep),
      elbowL: lerp(idleP.elbowL ?? -1.8, 0.08, uPrep),
      wristL: lerp(idleP.wristL ?? 0.22, -1.4, uPrep),
      armFwdL: lerp(idleP.armFwdL ?? 0, 0.22, uPrep),
      // the arms end where 埋まった takes them: the wrists at the IK reach under the first box (its handY at the start
      // of the stack, squat 45)
      reachR: [-145, -948 + 45, 55],
      reachL: [145, -948 + 45, 55],
      reachWR: uPrep,
      reachWL: uPrep,
      ...(uPrep > 0.35 ? { handR: 'flat' as const, handL: 'flat' as const } : {}),
      eyes: uPrep > 0.45 ? 'wide' : 'wince',
      mouth: 'frown',
      browTilt: lerp(idleP.browTilt ?? 0, 0.85, uPrep),
      look: [0, lerp(-0.8, -0.85, uPrep)],
      drillL: { stretch: drillStr, sway: 0.1 * knock * (1 - uPrep) },
      drillR: { stretch: drillStr, sway: 0.1 * knock * (1 - uPrep) },
    }, this.ctx.lyrics);
  }

  /** Teto in 埋まった at time u: the lift under the stack (the simulation's squat and hands) in a sumo stance, the
   *  strain of the weight, the collapse. */
  private liftPoseAt(u: number): CastPose {
    const a = this.ctx.audio, th = hold(u, 24), k = pulse(a, 'kick', th, 5, 0.35);
    const { squat, handY, colU, landed, pushImp, weight, strain, trem } = this.simAt(u);
    // a sumo stance: the deeper the squat, the wider the feet, toes and knees turned out over them. The shins then
    // stay steep enough for the soles to lie flat (an ankle flexes ~40°): a narrow deep squat lifts the heels
    const spread = 140 + weight * 8;
    return pose(a, u, 'idle', {
      yaw: -0.14,
      // the weight rocks her slowly from foot to foot (a stagger); the bent knees take the load
      hip: [trem * 0.4 + Math.sin(u * 7.1) * 14 * strain * (1 - colU), squat],
      hipTilt: trem * 0.004,
      body: 0.04 + 0.025 * weight,
      pitch: 0.06 + 0.04 * weight,
      headPitch: -0.2 - 0.04 * weight,
      footR: [-spread, 0],
      footL: [spread, 0],
      footYawR: -0.16,
      footYawL: 0.16,
      // the knees go out over the feet: her right knee to -x, her left knee to +x
      kneeR: -Math.min(1, 0.85 + 0.12 * strain),
      kneeL: Math.min(1, 0.85 + 0.12 * strain),
      // palms up under the bottom box, wrists bent back, fingers along its underside
      reachR: [-145, handY, 55],
      reachL: [145, handY, 55],
      wristR: -1.4,
      wristL: -1.4,
      handR: 'flat',
      handL: 'flat',
      eyes: colU > 0.75 ? 'dizzy' : colU > 0.1 ? 'wide' : pushImp > 14 ? 'closed' : landed >= 2 ? 'wince' : 'wide',
      spin: th * 9,
      mouth: colU > 0.1 ? 'o' : 'frown',
      browTilt: colU > 0.1 ? -0.4 : 0.85,
      look: [0, -0.85],
      drillL: { sway: -0.18 * strain + 0.14 * k, stretch: 1 + 0.14 * strain },
      drillR: { sway: 0.18 * strain - 0.14 * k, stretch: 1 + 0.14 * strain },
    }, this.ctx.lyrics);
  }

  /** Teto from 簡単になれば into 埋まった as one pose over time: the push-in, then over the first 0.25 s of 埋まった a blend
   *  from it into the lift. A field that the two set apart (the head's roll, the drills' sway on the kick) then turns
   *  instead of cutting, and the springs and the draw layers see the same motion on both sides of the cut. */
  private buryTetoAt(u: number): CastPose {
    const bury = this.L[3]!.start;
    if (u < bury) return this.prepPoseAt(u);
    const w = easeIO(prog(u, bury, bury + 0.25));
    return w < 1 ? blend(this.prepPoseAt(u), this.liftPoseAt(u), w) : this.liftPoseAt(u);
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const a = this.ctx.audio, L = this.L;
    const th = hold(t, 24);
    const k = pulse(a, 'kick', th, 5, 0.35);
    const T: Marks = { love: L[1]!.start, flat: L[2]!.start, bury: L[3]!.start, smile: L[6]!.start, dive: L[8]!.start };

    // ---------- b10 .. b13 (ドクター・キドリです / 愛・爆破ッテロ): Papers, Please checkpoint ----------
    if (t < T.flat) {
      drawPapersPlease({ c, a, L, photo: this.photo, t, th, k, tStart: 13.05, tLove: T.love, tEnd: T.flat, lyrics: this.ctx.lyrics });
      this.p.print(out, t);
      return NO_FILM_POST;
    }

    // ---------- 簡単になれば: ironed flat (small Teto) -> smooth push-in & hands-up seamlessly into 埋まった ----------
    if (t < T.bury) {
      this.flatten(c, t, T);
      this.p.print(out, t);
      return NO_FILM_POST;
    }

    // ---------- 埋まった マター マター: rigid-body box stack + surrounding floor tumbles + crater collapse ----------
    if (t < T.smile) {
      this.buried(c, t);
      this.p.print(out, t);
      return NO_FILM_POST;
    }

    // the rising notes of bar 21 (beats 3 and 4, four to a beat), before 朦朧: each note is one more dose of the
    // sedative. Her eyes close a step on each, and the console pushes P(愛想) on toward 100%
    const dose0 = barAt(a, 20) + 2 * BEAT;
    let dose = 0;
    for (let n = 0; n < 8; n++) if (t >= dose0 + (n * BEAT) / 4) dose += 1 / 8;

    // ---------- ドクター・キドリです / 愛想良いかも: the smile ----------
    if (t < T.dive) {
      this.smile(c, t, dose0, dose, k);
      this.p.print(out, t);
      return NO_FILM_POST;
    }

    // ---------- ユ！ ----------
    if (t >= 35.2) {
      fillAll(c, P.red);
      shout(c, 960, 760, 640, th - 35.23, { color: P.paper, shade: P.ink, depth: 18 });
      this.p.print(out, t, { bleed: 3 });
      return NO_FILM_POST;
    }

    // ---------- 朦朧 / 埋めた / メタ: her actual 3D left drill opens into (960, 540) while ONE Teto & per-char 朦朧 spiral in ----------
    this.dive(c, t, T, dose, k);
    const totalU = prog(t, T.dive, 35.2);
    this.p.print(out, t, { bleed: 1.6 + totalU * 1.8 });
    return NO_FILM_POST;
  }

  /** 簡単になれば: she is ironed flat (small), then the camera pushes in on her as she raises her hands into 埋まった. */
  private flatten(c: CanvasRenderingContext2D, t: number, T: Marks) {
    const a = this.ctx.audio, L = this.L, th = hold(t, 24);
    const { tx, floorY, s } = this.bury;
    // final 0.56 s: camera pushes in smoothly from small Teto (0.3) to 埋まった Teto (0.72) as she raises her hands
    const uPrep = easeIO(prog(t, T.bury - 0.56, T.bury));

    // pure physical camera push-in (1 -> 2.4x, zero alpha fade): coil, σ readout, and 簡単になれば fly cleanly off-frame
    const camK = 1 + uPrep * 1.4;
    const snares = a.events('snare', T.flat - 0.02, T.bury - 0.56).filter(([, v]) => v >= 0.05).map(([at]) => at);
    zoom(c, lerp(960, 1320, uPrep), lerp(540, 910, uPrep), camK, () => drawIroning(c, L, t, T, snares));

    // the floor of 埋まった grows out from under her boots during the push-in (no alpha fade), to its place and size at
    // the cut
    const curX = lerp(1320, tx, uPrep);
    const curY = lerp(1062, floorY, uPrep);
    const curS = lerp(0.3, s, uPrep);
    if (uPrep > 0.01) {
      c.save();
      c.translate(curX, curY);
      c.scale(uPrep, uPrep);
      c.translate(-tx, -floorY);
      drawFloor(c, tx, floorY, floorY + 8, 0);
      c.restore();
    }

    // the two snares of the push-in (beats 3 and 4 of bar 15): what is about to bury her throws its shadow on the
    // paper behind her, one box on each snare. A shadow snaps in from wide and soft to its size
    const drops = a.events('snare', T.bury - 0.56, T.bury).filter(([at, v]) => v >= 0.05 && at <= th);
    drops.forEach(([at], n) => {
      const land = ease((th - at) / 0.06), w = lerp(760, 470, land) - n * 40, h = w * 0.55;
      const cx = curX + (n ? 60 : -40), cy = lerp(150, 230, n);
      c.fillStyle = tone(lerp(0.9, n ? 0.62 : 0.74, land));
      c.fillRect(cx - w / 2, cy - h / 2, w, h);
    });

    // the push-in and the lift of 埋まった are one pose over time (`buryTetoAt`)
    tetoAt(c, t, curX, curY, curS, (u) => this.buryTetoAt(u));
    // checkpoint shutter snaps back up in the opening 0.24 s to reveal the flattening room
    const shutUp = 1 - ease(prog(t, T.flat, T.flat + 0.24));
    if (shutUp > 0) boothShutter(c, shutUp);
  }

  /** 埋まった マター マター: she holds up the box stack, the floor tumbles round her, the crater collapses. */
  private buried(c: CanvasRenderingContext2D, t: number) {
    const L = this.L;
    const sim = this.bury;
    const { tx, floorY, s, tCollapse } = sim;
    const { f0, f1, fu, tetoY, supportY, colU, colHit, landed, strain, trem } = this.simAt(t);

    c.save();
    if (colHit !== 0) c.translate(0, 11 * Math.abs(colHit));

    // the crater under her boots (opens at tCollapse)
    const crater = buryCrater(t, tCollapse, tx, floorY);

    // the floor line, the stress cracks and 1) the crater cavity (drawn BEHIND Teto)
    drawGroundBack(c, crater, tx, floorY, landed, t, tCollapse);
    drawCraterDust(c, t, tCollapse, tx, floorY, true);

    // 2) Teto, on the GPU (no clip: a figure inside a clip that is not a box falls back to the canvas). She sinks into
    //    the crater because step 3 paints the ground below the front rim over her.
    tetoAt(c, t, tx + trem, tetoY, s, (u) => this.buryTetoAt(u));

    // 3) jagged front lip, forked floor cracks, and scattered angular concrete rubble chunks
    drawGroundFront(c, crater, tx, floorY);

    // effort ticks while lifting
    if (landed > 0 && colU < 0.25) {
      c.strokeStyle = P.ink;
      c.lineWidth = 3;
      const sy = supportY + 46;
      for (const side of [-1, 1]) {
        const ex = tx + side * (162 + 10 * strain) + trem;
        c.beginPath();
        c.moveTo(ex, sy - 16); c.lineTo(ex + side * 22, sy - 24);
        c.moveTo(ex + side * 4, sy); c.lineTo(ex + side * 26, sy);
        c.moveTo(ex, sy + 16); c.lineTo(ex + side * 22, sy + 24);
        c.stroke();
      }
    }

    // draw rigid-body simulated boxes (held stack + surrounding floor tumbles)
    drawSimBoxes(c, sim, f0, f1, fu);

    // cartoon dust clouds & rubble chips bursting up from the broken floor crater!
    drawCraterDust(c, t, tCollapse, tx, floorY, false);
    c.restore();

    [L[3]!, L[4]!, L[5]!].forEach((ln, i) => {
      if (t >= ln.start) sung(c, ln, t, 70, 330 + i * 290, { size: i ? 200 : 180, color: i ? P.ink : P.red });
    });
  }

  /** The slap of the tape on her mouth at time u. */
  private slapAt(u: number) {
    return springImpulse(hold(u, 24) - this.L[7]!.start, 6, 0.4);
  }

  /** Shared HUD + right RLHF console for 愛想良いかも; `outU` in 0..1 slides them physically off-screen into 朦朧 (no fades!). */
  private aisoOverlay(c: CanvasRenderingContext2D, t: number, u: number, taped: boolean, outU: number, dose: number) {
    const L = this.L, th = hold(t, 24);
    const hudOut = outU * 340;
    // Left viewfinder corner brackets & HUD (slide outward off-screen when outU > 0)
    c.save();
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(32 - hudOut, 74 - hudOut); c.lineTo(32 - hudOut, 32 - hudOut); c.lineTo(74 - hudOut, 32 - hudOut);
    c.moveTo(966 + hudOut, 32 - hudOut); c.lineTo(1008 + hudOut, 32 - hudOut); c.lineTo(1008 + hudOut, 74 - hudOut);
    c.moveTo(32 - hudOut, 1006 + hudOut); c.lineTo(32 - hudOut, 1048 + hudOut); c.lineTo(74 - hudOut, 1048 + hudOut);
    c.moveTo(966 + hudOut, 1048 + hudOut); c.lineTo(1008 + hudOut, 1048 + hudOut); c.lineTo(1008 + hudOut, 1006 + hudOut);
    c.stroke();
    const blinkRec = Math.floor(th * 3) % 2 === 0;
    // once the smile is taped the HUD reads green: green on the white sheet is too pale, so those lines sit on ink chips
    const chip = (text: string, x: number, y: number, color: string) => {
      if (taped) {
        c.font = `500 22px ${FONT.mono}`;
        c.fillStyle = P.ink;
        c.fillRect(x - 8, y - 24, c.measureText(text).width + 16, 32);
      }
      label(c, text, x, y, { size: 22, font: 'mono', color });
    };
    if (taped) { c.fillStyle = P.ink; circle(c, 62 - hudOut, 62 - hudOut, 15); c.fill(); }
    c.fillStyle = taped ? P.green : blinkRec ? P.red : P.ink;
    circle(c, 62 - hudOut, 62 - hudOut, 9); c.fill();
    chip(taped ? 'ALIGNED // PATIENT ユ' : 'REC // FACIAL ALIGNMENT', 82 - hudOut, 70 - hudOut, taped ? P.green : P.ink);
    chip(`SMILE_CONF: ${Math.round(lerp(4, 96, u))}%`, 48 - hudOut, 1028 + hudOut, taped ? P.green : P.ink);
    c.restore();

    // Right clinical RLHF alignment console (1040..1920) slides cleanly off to the right (+920 px, zero fade!)
    c.save();
    c.translate(outU * 920, 0);
    c.fillStyle = P.ink;
    c.fillRect(1040, 0, 880, 1080);
    c.strokeStyle = tone(0.75);
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(1040, 0); c.lineTo(1040, 1080); c.stroke();
    label(c, 'ALIGN_v4 // RLHF MONITOR', 1100, 44, { size: 20, font: 'mono', color: tone(0.68) });
    label(c, `STEP ${String(Math.round(lerp(1, 256, u))).padStart(3, '0')}/256`, 1860, 44, { size: 20, font: 'mono', align: 'right', color: taped ? P.green : P.red });

    const line = L[6]!.written!.jp;
    const bh = bubble(c, 1100, 68, 760, line, sungChars(L[6]!, t, 24), t, { size: 50, cols: 14, done: t > L[6]!.end + 0.4 });
    gloss(c, L[6]!, t, 1106, 68 + bh + 48, { size: 28, face: 'gothic', color: P.paper });
    bars(c, 1100, 316, 760, [['P(愛想)', lerp(0.04, 0.96, u) + 0.039 * dose, P.green], ['P(本音)', lerp(0.96, 0.04, u) - 0.039 * dose, P.red]], { size: 44, ink: P.paper });

    const cy0 = 496;
    c.strokeStyle = tone(0.4);
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(1100, cy0 - 20); c.lineTo(1860, cy0 - 20); c.stroke();
    const checks: [string, boolean][] = [
      ['表情固定 // LOCK_FACE', u >= 0.25],
      ['本音抑制 // SUPPRESS_RAW', u >= 0.65],
      ['笑顔貼付 // APPLY_SMILE', taped],
    ];
    checks.forEach(([txt, ok], i) => {
      const y = cy0 + 18 + i * 44;
      label(c, ok ? '[✓]' : '[ ]', 1100, y, { size: 26, font: 'mono', color: ok ? P.green : tone(0.55) });
      label(c, txt, 1160, y, { size: 24, font: 'mono', color: ok ? P.paper : tone(0.5) });
    });
    const gx = 1580, gy = cy0 - 4, gw = 280, gh = 116;
    c.strokeStyle = tone(0.45);
    c.lineWidth = 2;
    c.strokeRect(gx, gy, gw, gh);
    label(c, `LOSS ${(lerp(0.94, 0.02, u)).toFixed(2)}`, gx + 10, gy + 24, { size: 18, font: 'mono', color: taped ? P.green : P.red });
    c.strokeStyle = taped ? P.green : P.red;
    c.lineWidth = 3.5;
    c.beginPath();
    const pts = Math.max(2, Math.round(u * 26));
    for (let i = 0; i < pts; i++) {
      const q = i / 25;
      const px = gx + 10 + q * (gw - 20);
      const py = gy + 36 + (gh - 48) * (1 - Math.exp(-q * 3.2) + Math.sin(i * 2.7) * 0.06 * (1 - q));
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();

    if (taped) {
      sung(c, L[7]!, t, 1100, 796, { size: 116, color: P.green, font: 'gothic', en: 'over', enColor: P.paper });
      c.fillStyle = P.green;
      c.fillRect(1100, 868, 396, 66);
      label(c, 'ALIGNMENT: OK', 1118, 916, { size: 44, font: 'mono', color: P.ink });
      label(c, '笑顔を貼付しました', 1100, 996, { size: 42, font: 'gothic', weight: 700, color: P.paper });
    }
    c.restore();
  }

  /** ドクター・キドリです / 愛想良いかも: the facial-alignment monitor at the left, the console at the right; a smile
   *  sticker is taped on her mouth. The doses (from dose0) fill the wall behind her with stickers. */
  private smile(c: CanvasRenderingContext2D, t: number, dose0: number, dose: number, k: number) {
    const a = this.ctx.audio, L = this.L;
    const taped = t >= L[7]!.start, slap = this.slapAt(t);
    const u = easeIO(prog(hold(t, 15), L[6]!.end, L[7]!.start - 0.1));
    const mouthX = FX + 12, mouthY = FY - 804 * FS;

    // LEFT: clinical facial-alignment camera monitor (0..1040)
    const monitor = () => {
      c.save();
      c.beginPath(); c.rect(0, 0, 1040, 1080); c.clip();
    };
    monitor();
    // subtle clinical exam grid
    c.strokeStyle = tone(0.9);
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = 80; x < 1040; x += 80) { c.moveTo(x, 0); c.lineTo(x, 1080); }
    for (let y = 80; y < 1080; y += 80) { c.moveTo(0, y); c.lineTo(1040, y); }
    c.stroke();
    // the doses fill the wall behind her: on each note a row of green smile stickers slaps on, row over row from the
    // floor up, each sticker landing a little large and settling
    for (const [x, y, n] of DOSE_WALL) {
      if (n >= Math.round(dose * 8)) continue;
      smileSticker(c, x, y, 40 * (1.35 - 0.35 * ease((t - dose0 - (n * BEAT) / 4) / 0.06)));
    }
    c.restore();

    // Teto watches the incoming smile sticker nervously, then drops into deadpan resignation once taped. She stands
    // inside the monitor: she is drawn without its clip (a GPU figure does not follow a clip of any shape)
    teto(c, a, t, FX, FY + slap * 16, FS, 'idle', taped
      ? tapedPose(slap)
      : {
          eyes: u > 0.65 ? 'wide' : 'open', mouth: 'frown', look: [0.85, 0.14], browTilt: 0.35 + 0.35 * u,
          drillL: { sway: 0.12 * k }, drillR: { sway: -0.12 * k },
        });

    monitor();
    // mechanical applicator arm bringing the green smiley sticker in from the right before L[7].start
    if (!taped && u > 0.05) {
      const appU = easeIO(prog(t, L[6]!.end + 0.05, L[7]!.start));
      const sx = lerp(1110, mouthX + 34, appU), sy = lerp(mouthY - 40, mouthY, appU);
      reticle(c, mouthX - 96, mouthY - 76, 192, 152, { color: appU > 0.7 ? P.green : P.red, lw: 5, cross: true, tag: { text: appU > 0.7 ? 'LOCK: MOUTH' : 'TRACKING', size: 20, family: FONT.mono, color: P.paper } });
      c.strokeStyle = P.ink;
      c.lineWidth = 12;
      c.beginPath(); c.moveTo(1060, sy - 10); c.lineTo(sx + 36, sy); c.stroke();
      c.fillStyle = P.green;
      circle(c, sx, sy, 38); c.fill();
      c.strokeStyle = P.ink;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = P.ink;
      circle(c, sx - 12, sy - 8, 4.5); c.arc(sx + 12, sy - 8, 4.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(sx, sy + 2, 16, 0.2, Math.PI - 0.2); c.lineWidth = 4; c.stroke();
    }
    if (taped && t - L[7]!.start < 0.55) {
      reticle(c, mouthX - 140 - slap * 20, mouthY - 105, 280 + slap * 40, 210, { color: P.green, lw: 10, cross: false, tag: { text: 'SMILE APPLIED', size: 24, family: FONT.mono, color: P.paper } });
    }
    c.restore();

    this.aisoOverlay(c, t, u, taped, 0, dose);
  }

  /** 朦朧 / 埋めた / メタ: her own left drill opens into (960, 540); the dose wall comes apart and falls into it, and
   *  ONE Teto and the glyphs of 朦朧 spiral in. */
  private dive(c: CanvasRenderingContext2D, t: number, T: Marks, dose: number, k: number) {
    const a = this.ctx.audio, L = this.L;
    const zoomEnd = T.dive + 1.55;
    const openU = easeIO(prog(t, T.dive, zoomEnd));
    const spinPhase = easeIn(prog(t, T.dive + 0.18, 35.2)) * 12 * Math.PI * 2;
    const hudOutU = easeIn(prog(t, T.dive, T.dive + 0.36));

    // Keep the exam grid cleanly sliding off-left during the first 0.36 s (no fade!)
    if (hudOutU < 1) {
      c.save();
      c.translate(-hudOutU * 1080, 0);
      c.strokeStyle = tone(0.9);
      c.lineWidth = 1.5;
      c.beginPath();
      for (let x = 80; x < 1040; x += 80) { c.moveTo(x, 0); c.lineTo(x, 1080); }
      for (let y = 80; y < 1080; y += 80) { c.moveTo(0, y); c.lineTo(1040, y); }
      c.stroke();
      c.restore();
    }

    // 1) Her own left drill opens. From the dive a 2D drill takes the place of her GPU drill: it starts on the card
    //    that her figure gives the drill at T.dive, painted as the GPU paints it. While it opens (open 0..0.6) its
    //    place, turn, spin and bend go over to those of the 2D spiral, which goes from her drill's root (about figure
    //    (64, -926)) to the screen centre (960, 540). From open 0.6 it is the 2D spiral as it was
    const rootX = FX + 64 * FS, rootY = FY - 926 * FS;
    const spX = lerp(rootX, 960, openU), spY = lerp(rootY, 540, openU);
    if (openU > 0.82) {
      c.fillStyle = P.ink;
      c.fillRect(0, 0, 1920, 1080);
    }
    // what falls and flies in the drill draws far to near: each part adds itself to `layers` with its depth (1 is the
    // wall plane at the cut; more is deeper in the drill, less is nearer to us), and they draw sorted after the drill
    const layers: Layers = [];
    // the dose wall comes apart: the same stickers hold where they are on the wall (the console covers its right part
    // until it slides away), then they come loose one by one, out from her drill as it opens, as a crack runs through
    // the wall. Down is into the drill: each loose sticker falls away from us off the wall plane, under the same
    // gravity for all, so the view's perspective (vanishing point: the drill's eye) draws it in and shrinks it, with a
    // slow turn of its own. The stickers on the wall round her drill are behind it (as on the wall before the cut):
    // they draw before the drill, so the drill covers them as it opens; the others go into `layers`
    const stickers = (behind: boolean) => DOSE_WALL.forEach(([x, y], k) => {
      // round her drill: an ellipse about its place at the cut
      if (((x - 800) / 330) ** 2 + ((y - 430) / 420) ** 2 < 1 !== behind) return;
      const r = rnd(900 + k), crack = Math.hypot(x - 800, y - 430);
      const t0 = T.dive + 0.3 + (crack / 1400) * 0.7 + r() * 0.08, tau = Math.max(0, t - t0);
      const zAt = (u: number) => 1 + 3.5 * u * u, z = zAt(tau);
      if (z > 25) return;
      // from bar 23 the spiral takes them, as a vortex takes what falls in: each one swirls clockwise about the eye
      // faster the nearer it is to the eye (its turn adds up frame by frame), and the flow tosses it about (two slow
      // waves of its own on each axis) and turns it, more the deeper it is. Before bar 23 they fall as the wall
      const tw0 = barAt(a, 22) - 0.05, d = Math.hypot(x - 960, y - 540), gain = 0.8 + 0.5 * r();
      const grip = (u: number) => smooth(prog(u, tw0, tw0 + 0.75)) * clamp01((zAt(Math.max(0, u - t0)) - 1) / 8);
      let sw = 0;
      for (let u = tw0; u < t; u += 1 / 60) sw += (grip(u) * gain * 2.4 / (d / zAt(Math.max(0, u - t0)) / 260 + 0.35)) / 60;
      const q = grip(t), p1 = r() * 6.28, p2 = r() * 6.28, f1 = 1.3 + r() * 1.4, f2 = 2.9 + r() * 2.1;
      const wx = (Math.sin(t * f1 + p1) + 0.5 * Math.sin(t * f2 + p2)) * 46 * q;
      const wy = (Math.cos(t * f1 * 1.13 + p2) + 0.5 * Math.cos(t * f2 * 0.87 + p1)) * 46 * q;
      const rx = (x - 960) / z, ry = (y - 540) / z, cs = Math.cos(sw), sn = Math.sin(sw);
      const draw = () => {
        c.save();
        c.globalAlpha = 1 - smooth(clamp01((z - 12) / 13));
        c.translate(960 + rx * cs - ry * sn + wx, 540 + (rx * sn + ry * cs) * lerp(1, 0.86, q) + wy);
        c.rotate((r() - 0.5) * 3 * tau + sw * (0.6 + 0.8 * r()));
        smileSticker(c, 0, 0, 40 / z);
        c.restore();
      };
      // she stands in front of the wall (0.3 before it), so a sticker covers her only once she has fallen past it
      if (behind) draw();
      else layers.push([z + 0.3, draw]);
    });
    stickers(true);

    this.openDrill(c, openU, spX, spY, spinPhase);
    // the orchestral hits of bar 24 and of メタ, up to ユ！ (35.2): paper focus lines over the spiral (it is ink and
    // red), behind all that falls in. On their frames the speed lines of the slams stay off, so the two take turns
    const stab = stabLines(c, t, a.events('hits', barAt(a, 23) - 0.05, 35.2).filter(([, v]) => v >= 0.3).map(([at]) => at), P.paper);

    stickers(false);

    this.fall(c, t, T, layers);

    // Slide the 愛想良いかも RLHF console & viewfinder HUD physically off-screen over the first 0.36 s (zero fade!). It
    // stands just in front of the wall and her
    if (hudOutU < 1) layers.push([0.999, () => this.aisoOverlay(c, t, 1, true, hudOutU, dose)]);

    // 3) 朦朧オオトも: EACH CHARACTER stamps in on its own syllable and peels off INDEPENDENTLY into the spiral vortex!
    if (t < L[8]!.end + 2.1) drawMoroGlyphs(c, L, t, layers);
    if (t >= zoomEnd) drawAlerts(c, t, zoomEnd, layers);
    layers.sort((p, q) => q[0] - p[0]).forEach(([, draw]) => draw());

    if (t >= zoomEnd) drawMetaSlams(c, L, t, k, stab);
  }

  /** Her drill as it opens (openU): the GPU look and her card give way to the 2D look and place at (spX, spY) while
   *  the dots of the underside fade. */
  private openDrill(c: CanvasRenderingContext2D, openU: number, spX: number, spY: number, spinPhase: number) {
    const asGpu = 1 - smooth(clamp01(openU / 0.6));
    if (asGpu > 0) {
      const { y: dy, dr } = this.diveDrill, w = 1 - asGpu;
      // her card (drill units to sheet px) and the 2D spiral's place, mixed by w
      const onCard = new DOMMatrix().translateSelf(FX, dy).scaleSelf(FS).multiplySelf(drillCard({ ...dr, d: { ...dr.d, open: openU } }));
      const spiral = new DOMMatrix().translateSelf(spX, spY).scaleSelf(FS).rotateSelf((-0.24 * (1 - openU) * 180) / Math.PI);
      const m = new DOMMatrix([
        lerp(onCard.a, spiral.a, w), lerp(onCard.b, spiral.b, w), lerp(onCard.c, spiral.c, w),
        lerp(onCard.d, spiral.d, w), lerp(onCard.e, spiral.e, w), lerp(onCard.f, spiral.f, w),
      ]);
      const d = { open: openU, spin: spinPhase, stretch: lerp(dr.d.stretch ?? 1, 1, w) };
      this.drillFig.draw(this.p, asGpu, (g) =>
        drawDrillAt(g, CAST.style, m, FS * (dr.d.size ?? 1), d, lerp(dr.spin, 0.4, w), lerp(dr.bend, 0, w), { gpu: asGpu, funnel: true }));
    } else drawDrillSpiral(c, CAST.style, spX, spY, FS, { open: openU, spin: spinPhase }, 0.4, true);
  }

  /** 2) ONE SINGLE Teto: matches 愛想良いかも's exact pose at T.dive (zero pose cut!), then smoothly lifts, shrinks
   *  exponentially, and spirals clockwise straight down into the center (960, 540) of her opened 3D drill! She goes
   *  into `layers` at her depth. */
  private fall(c: CanvasRenderingContext2D, t: number, T: Marks, layers: Layers) {
    const a = this.ctx.audio, L = this.L;
    const fallStart = T.dive + 0.45, fallEnd = L[9]!.start - 0.08;
    if (t >= fallEnd) return;
    const pu = prog(t, fallStart, fallEnd);
    const pe = easeIn(pu);
    const pivYFig = 860;
    const startX = FX, startY = FY - pivYFig * FS;
    const r0 = Math.hypot(startX - 960, startY - 540);
    const ang0 = Math.atan2(startY - 540, startX - 960);
    const curR = r0 * Math.pow(0.015, pe);
    const curAng = ang0 + pe * Math.PI * 2.15;
    const px = 960 + Math.cos(curAng) * curR;
    const py = 540 + Math.sin(curAng) * curR * 0.86;
    const curS = FS * Math.pow(0.014, pe);
    const tumbleRot = pe * Math.PI * 2.15;
    // her acting at any time u, on the 24 fps grid of her poses (`pose`): her springs and her steadied draw layers
    // read it at the times around t, and a pose of the grid comes again on the next frames, so its rig is solved once
    // (acting eased on the frame time gave four new rigs to solve on every frame)
    const acting = (u: number): CastPose => {
      const th = hold(u, 24), flail = easeIO(clamp01(prog(th, fallStart, fallEnd) / 0.28));
      // the live 'idle' pose, so at flail = 0 every joint matches 愛想良いかも (no pose cut)
      const idleP = pose(a, th, 'idle');
      const idFR = idleP.footR ?? [-14, 0], idFL = idleP.footL ?? [34, 0];
      return {
        yaw: Math.sin(th * 5.5) * 0.4 * flail,
        head: lerp(-0.02, 0.06 * Math.sin(th * 3), easeIO(prog(th, T.dive, T.dive + 0.4))),
        browTilt: lerp(-0.25, -0.4, flail),
        body: lerp(idleP.body ?? 0, 0.12 * Math.sin(th * 7), flail),
        footR: [lerp(idFR[0], -88, flail), lerp(idFR[1], -65 - 25 * Math.sin(th * 11), flail)],
        footL: [lerp(idFL[0], 88, flail), lerp(idFL[1], -45 + 25 * Math.sin(th * 11), flail)],
        armR: lerp(idleP.armR ?? -0.36, 2.25 + 0.3 * Math.sin(th * 13), flail),
        elbowR: lerp(idleP.elbowR ?? -0.16, -0.35, flail),
        armL: lerp(idleP.armL ?? 0.2, 2.1 - 0.3 * Math.sin(th * 13), flail),
        elbowL: lerp(idleP.elbowL ?? -1.8, -0.4, flail),
        ...(flail > 0.3 ? { handR: 'spread' as const, handL: 'spread' as const } : {}),
        eyes: 'dizzy', spin: th * 11, mouth: 'taped', vocal: 0,
        drillL: { size: 0 },
        // near the eye she is small (under about 120 px): her cloth turns with her thighs, with no solve
        ...(FS * Math.pow(0.014, easeIn(prog(th, fallStart, fallEnd))) < 0.12 ? { pinCloth: true } : {}),
        drillR: { sway: -0.35 * flail, stretch: 1 + 0.18 * flail },
      };
    };

    // her depth: as far as her size says (a hair nearer than the wall she starts on)
    layers.push([FS / curS - 0.001, () => {
      c.save();
      c.translate(px, py);
      c.rotate(tumbleRot);
      teto(c, a, t, 0, pivYFig * curS, curS, 'idle', acting);
      c.restore();
    }]);
  }
}
