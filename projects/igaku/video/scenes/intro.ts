// Plate 0 · Intro (0 .. 13.049): the ride down the bell curve. One shot. Bars count from 1, as the sheets count them
// (b1 is the pickup bar, bar N is `barAt(a, N - 1)`).
//   0.00         pure ink, no grain: the frame that the outro ends on (the loop seam)
//   0.35  ゴッ♭   b1: paper, close on Teto's face. Her eyes open on the first full downbeat (b2). The engine measures
//                her drills
//   b1 .. b8     the camera zooms out, slowly and without a stop: she stands on the peak of a hill (the mean) and
//                slides down its right slope on her boots, faster and faster. The hill is a pile of cassettes, the
//                normal voices: cassettes drop on the pile on every kick, and a wave of ink runs through the pile
//                from where they land. Behind it: chart paper, a range of other distributions, data points. From
//                b2 a small chat window lists who made the song and the video. From b6 Dr. Kidori talks again
//   b8           the zoom out stops on the whole chart. On every kick after it the camera steps in on her
//   12.64 ユ！   she is at the foot of the hill, close: cut to ANOMALY // ILL
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { dialUp } from '@pve/engine/jpeg';
import type { AudioData } from '@pve/engine/audio';
import { clamp01, lerp, prog, rnd, smoother, springImpulse } from '@pve/engine/util';
import { FONT, P, Plate, hold, label, tone } from './_print2d';
import { circle, fillAll, reticle, zoom } from '@pve/engine/draw2d';
import { DRAWER, type CastPose } from './_cast';
import { ease, easeIO, pose, pulse, teto, tetoAt } from './_kit';
import { bubble, kanji, shout } from './_type2d';
import { streamed } from '@pve/engine/lyricline';
import { bell, bellH, bellX } from './_bellcurve';
import { BEAT, barAt } from './_time';
import { FarRanges, type FarRange } from './_ranges';

/** The bell curve on the sheet (the wide view, camera zoom 1): left, base line, width, height at the mean. */
const BX = 120, BY = 1000, BW = 1680, BH = 700;
/** The x of the mean, and the px of one σ. */
const MX = bellX(BX, BW, 0), PXZ = bellX(BX, BW, 1) - MX;
/** Teto's scale: in the wide view (a speck on the hill), at the start (her face fills the frame), at the end of the
 *  steps in (she fills the height of the frame, in the middle of it). */
const TS = 0.07, S0 = 2.7, SE = 1.05;
/** A cassette (a normal voice) in the pile under the curve, and the columns each side of the mean. */
const CW = 12, CH = 8, COLS = 70;
/** How much of the slope's angle turns her whole figure (her feet take the rest). */
const TILT = 0.3;
/** ユ！ she is at the foot of the hill, at this z: the start of the red tail. */
const YU = 12.64, ZEND = 3;
/** The cassette picture at these sizes (tile px per sheet px), each one a smooth reduction of the largest: the
 *  cassette is the same picture at every size, and the pile is filled with the size nearest above the zoom. */
const LEVELS = [44, 32, 24, 16, 12, 8, 6, 4, 3, 2, 1.5, 1, 0.75, 0.5];

const curveY = (x: number) => BY - bellH(BH, (x - MX) / PXZ);
/** The angle of the slope at x (rad, + falls to the right). */
const slopeAt = (x: number) => {
  const z = (x - MX) / PXZ;
  return Math.atan((BH * z * Math.exp((-z * z) / 2)) / PXZ);
};
/** How many cassettes fit under the curve in column i (0 at the mean). */
const rowsOf = (i: number) => Math.floor(bellH(BH, ((Math.abs(i) + 0.5) * CW) / PXZ) / CH);

/** The credits: a question to the engine, and its answer as rows of [role, names]. */
const ASK = 'この映像のクレジットを表示して';
const CREDITS: [string, string][] = [
  ['音楽・詞', '原口沙輔'],
  ['歌', '重音テト'],
  ['英訳', 'Incredibleflesh'],
  ['映像', 'CLAUDE FABLE 5.2'],
  ['', 'OPUS 5.5'],
  ['', 'GEMINI 4 NEON'],
  ['IDEA GUY', 'FM'],
];

/**
 * The credits as a chat with the engine (the kit's chat window): the question is typed at t0, the engine thinks
 * (three dots), then its answer streams in tokens of 3 characters, one row per role, and the window grows with it.
 */
function creditChat(c: CanvasRenderingContext2D, t: number, t0: number, x: number, y: number, w: number) {
  const th = hold(t, 24), tThink = t0 + 0.45, tAns = tThink + 0.55;
  const n = Math.floor(Math.max(0, (th - tAns) * 30) / 3) * 3;
  bubble(c, x, y, w, '', n, t, { size: 26, ask: ASK, askN: streamed(ASK, th, t0, 60, 24), pairs: CREDITS, grow: true, think: th >= tThink });
}

/** The far hills: three parallax ranges of other voice distributions behind hers, each with its own graphic grammar
 *  (tall topographic contours framing the valley -> 1σ shaded ridge with leeward shadow -> stepped histogram terraces).
 *  Greys as `tone` values. `_ranges.ts` draws them on the GPU. */
const RANGE: FarRange[] = [
  {
    depth: 0.24,
    fill: 0.935,
    shade: 0.64,
    line: 0.46,
    tagCol: 0.36,
    lw: 1.8,
    style: 'contour',
    hills: [
      [-640, 290, 740, 'DIST_01'],
      [80, 250, 700, 'DIST_02'],
      [740, 210, 520, 'DIST_03'],
      [1540, 260, 680, 'DIST_04'],
      [2280, 270, 760, 'DIST_05'],
    ],
  },
  {
    depth: 0.46,
    fill: 0.88,
    shade: 0.78,
    line: 0.26,
    tagCol: 0.22,
    lw: 2.1,
    style: 'band',
    hills: [
      [-360, 200, 560, 'μ-2.4'],
      [320, 170, 500, 'μ-1.2'],
      [1260, 195, 530, 'μ+0.8'],
      [1940, 175, 570, 'μ+2.1'],
      [2560, 215, 600, 'μ+3.4'],
    ],
  },
  {
    depth: 0.68,
    fill: 0.82,
    shade: 0.71,
    line: 0,
    tagCol: 0,
    lw: 2.4,
    style: 'hist',
    hills: [
      [-180, 155, 390, 'VOICE_A'],
      [500, 130, 330, 'VOICE_B'],
      [1640, 150, 380, 'VOICE_C'],
      [2260, 180, 440, 'VOICE_D'],
    ],
  },
];

/** Deterministic density rug ticks along the baseline BY: normally distributed around MX, plus a few outlier ticks. */
const RUG_TICKS: [number, boolean][] = (() => {
  const r = rnd(73), out: [number, boolean][] = [];
  for (let i = 0; i < 180; i++) {
    // Box-Muller normal sample
    const u1 = Math.max(1e-4, r()), u2 = r();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * 1.15;
    if (Math.abs(z) > 4.2) continue;
    out.push([MX + z * PXZ, z > 3]);
  }
  for (const z of [3.12, 3.38, 3.65, 3.92]) out.push([MX + z * PXZ, true]);
  return out;
})();

/** A cassette that drops on the pile on a kick: when it lands, its column and row, the turn it falls with. */
interface Drop { at: number; col: number; row: number; spin: number }

/** The cassette at 44 tile px per sheet px (`dark`: an ink shell with paper lines, the wave of the kick). */
function cassetteArt(dark: boolean): HTMLCanvasElement {
  const res = 44, cv = document.createElement('canvas');
  cv.width = CW * res;
  cv.height = CH * res;
  const g = cv.getContext('2d')!, fg = dark ? P.paper : P.ink, bg = dark ? P.ink : P.paper;
  g.fillStyle = bg;
  g.fillRect(0, 0, cv.width, cv.height);
  // drawn in a box of 22 x 14.67
  g.scale(cv.width / 22, cv.width / 22);
  g.strokeStyle = fg;
  g.lineWidth = 0.9;
  g.strokeRect(0.9, 0.9, 20.2, 12.87);
  g.lineWidth = 0.5;
  g.strokeRect(3, 2.6, 16, 4.2);
  g.fillStyle = fg;
  g.fillRect(4.2, 4, 8, 0.5);
  g.fillRect(4.2, 5.2, 5, 0.5);
  g.fillRect(6, 8, 10, 3.6);
  for (const x of [2.6, 19.4]) { circle(g, x, 12, 0.5); g.fill(); }
  g.fillStyle = bg;
  circle(g, 8.3, 9.8, 1.2);
  g.arc(13.7, 9.8, 1.2, 0, Math.PI * 2);
  g.fill();
  return cv;
}

/** The sizes of a cassette picture: each one is reduced from the one before it with high-quality smoothing. */
function mips(art: HTMLCanvasElement): HTMLCanvasElement[] {
  const out = [art];
  for (const res of LEVELS.slice(1)) {
    const prev = out[out.length - 1]!, cv = document.createElement('canvas');
    cv.width = Math.round(CW * res);
    cv.height = Math.round(CH * res);
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(prev, 0, 0, cv.width, cv.height);
    out.push(cv);
  }
  return out;
}

/** A small chip with a readout, its left bottom corner at (x, y). */
function chip(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size = 24) {
  c.save();
  c.font = `500 ${size}px ${FONT.mono}`;
  const w = c.measureText(text).width + 18;
  c.restore();
  c.fillStyle = color;
  c.fillRect(x, y - size - 10, w, size + 10);
  label(c, text, x + 9, y - 9, { size, font: 'mono', color: P.paper });
}

/** The angle that a readout shows: the measured one, with a jitter that changes on each hat (the engine cannot settle). */
function jitter(hat: number, i: number, deg: number) {
  const r = rnd(Math.round(hat * 1000) * 2 + i);
  return Math.round(deg) + (r() - 0.5) * 3;
}

/** The camera of a frame: zoom k about the sheet point (fx, fy); w is the weight of the wide view. */
interface Cam { k: number; fx: number; fy: number; w: number }
/** The part of the sheet that the camera sees, with a margin of one cassette. */
interface Seen { x0: number; x1: number; y0: number; y1: number }
/** A point of Teto's figure (her own units) on the screen. */
type OnFigure = (p: [number, number]) => [number, number];

export default class Intro extends Plate {
  /** Cassettes that lie in each column from the start, and the ones the kicks drop. */
  private base = new Map<number, number>();
  private drops: Drop[] = [];
  private n0 = 0;
  /** The cassette pictures (paper, ink) at each level, and the paper ones as patterns of the pile. */
  private light: HTMLCanvasElement[] = [];
  private dark: HTMLCanvasElement[] = [];
  private pats: CanvasPattern[] = [];
  /** The kicks on which the camera steps in (from bar 8 to ユ！). */
  private steps: number[] = [];
  /** UH (beat 4 of bar 1), and the hits of the snare fill from it into bar 2: the camera punches in on each. */
  private uh = 0;
  private fill: number[] = [];
  /** Data points in the sky: sheet x, y, kind (0 cross, 1 circle, 2 whisker), and a seed. */
  private points: [number, number, number, number][] = [];
  /** Subtle constellation links between nearby data points: pairs of indices into `points`. */
  private links: [number, number][] = [];
  /** The far ranges, drawn on the GPU between the chart paper and the data points. */
  private far!: FarRanges;

  protected override async setup() {
    this.light = mips(cassetteArt(false));
    this.dark = mips(cassetteArt(true));
    const a = this.ctx.audio, r = rnd(11), b8 = barAt(a, 7);
    const kicks = (a.onsets.kick ?? []).filter(([at, v]) => v >= 0.2 && at > barAt(a, 0) + 0.1 && at < YU);
    this.steps = kicks.map(([at]) => at).filter((at) => at > b8 - 0.03 && at < YU - 0.08);
    if (this.steps.length < 3) this.steps = a.beats.filter((at) => at > b8 - 0.03 && at < YU - 0.08);
    this.uh = barAt(a, 0) + 3 * BEAT;
    const fill = [...(a.onsets.snare ?? []).filter(([, v]) => v >= 0.1), ...(a.onsets.toms ?? []).filter(([, v]) => v >= 0.5)]
      .map(([at]) => at).filter((at) => at > this.uh - 0.03 && at < barAt(a, 1) - 0.02).sort((p, q) => p - q);
    this.fill = fill.filter((at, i) => i === 0 || at - fill[i - 1]! > 0.02);
    // each kick drops three cassettes on columns near her (more of them ahead of her than behind): the pile starts
    // with those places empty
    const taken = new Map<number, number[]>(), fall: number[] = [];
    for (const [at] of kicks) {
      for (let m = 0; m < 3; m++) {
        const view = (1920 * TS) / this.sAt(at), want = this.xAt(at) + (r() < 0.7 ? 1 : -1) * (0.06 + r() * 0.36) * view;
        let best = 99, d = 1e9;
        for (let i = -COLS; i <= COLS; i++) {
          const free = Math.min(rowsOf(i), 3) - (taken.get(i)?.length ?? 0), dx = Math.abs(MX + i * CW - want);
          if (free > 0 && dx < d) { d = dx; best = i; }
        }
        if (best === 99) continue;
        taken.set(best, [...(taken.get(best) ?? []), fall.length]);
        fall.push(at + m * 0.03);
      }
    }
    for (let i = -COLS; i <= COLS; i++) {
      const own = taken.get(i) ?? [], lie = rowsOf(i) - own.length;
      this.base.set(i, lie);
      this.n0 += lie;
      own.forEach((j, k) => this.drops.push({ at: fall[j]!, col: i, row: lie + k, spin: (r() - 0.5) * 1.4 }));
    }
    const q = rnd(23);
    while (this.points.length < 180) {
      const x = -320 + q() * 2560, y = 40 + q() * (BY - 110);
      if (y < curveY(x) - 28 && !(x > 1480 && y < 160)) {
        const kv = q();
        const kind = kv < 0.62 ? 0 : kv < 0.86 ? 1 : 2;
        this.points.push([x, y, kind, Math.floor(q() * 1e6)]);
      }
    }
    // connect a sparse subset of nearby points into subtle trend/constellation segments
    for (let i = 0; i < this.points.length; i += 3) {
      const [ax, ay] = this.points[i]!;
      let best = -1, bd = 210;
      for (let j = i + 1; j < this.points.length; j++) {
        const [bx, by] = this.points[j]!;
        const d = Math.hypot(bx - ax, by - ay);
        if (d > 48 && d < bd) { bd = d; best = j; }
      }
      if (best >= 0) this.links.push([i, best]);
    }
    this.far = new FarRanges(this.p.renderer, RANGE, BY);
  }

  /** Her x on the sheet at t: slow off the flat top, then faster all the way: she is at the foot on ユ！. */
  private xAt(t: number) {
    const u = prog(t, barAt(this.ctx.audio, 0), YU);
    return MX + PXZ * (0.04 + (ZEND - 0.04) * (0.1 * u + 0.9 * Math.pow(u, 2.2)));
  }

  /** How far the camera has stepped in at t (0 .. 1): a fast step on each kick after bar 8. */
  private stepIn(t: number) {
    let v = 0;
    for (const at of this.steps) v += ease(prog(t, at, at + 0.16));
    return v / Math.max(1, this.steps.length);
  }

  /** Her scale on the screen at t: the shot opens on her face and zooms out without a stop until bar 8, where the
   *  whole chart shows; then it steps in on the kicks. */
  private sAt(t: number) {
    const a = this.ctx.audio, b8 = barAt(a, 7);
    if (t < b8) return S0 * Math.pow(TS / S0, Math.pow(prog(t, barAt(a, 0), b8), 1.3));
    return TS * Math.pow(SE / TS, this.stepIn(t));
  }

  /** The camera at t: zoom k about the sheet point (fx, fy). */
  private cam(t: number) {
    const a = this.ctx.audio, x = this.xAt(t), y = curveY(x), k = this.sAt(t) / TS, b8 = barAt(a, 7);
    if (t >= b8) {
      // the zoom focuses on her: the middle of her body is the fixed point of the steps. It goes to the right of the
      // screen in the first three steps, then a little toward the middle, and ends where the ユ！ frame shows her
      const q = this.stepIn(t), n = Math.max(1, this.steps.length), r = TILT * slopeAt(x), sn = Math.sin(r) * 500, cs = Math.cos(r) * 500;
      const bx = x + sn * TS, by = y - cs * TS, w = easeIO(clamp01((q * n) / 3));
      const X = lerp(bx, lerp(1420, 1260, easeIO(clamp01((q * n - 3) / Math.max(1, n - 3)))), w), Y = lerp(by, 600, w);
      return { k, fx: bx - (X - 960) / k, fy: by - (Y - 540) / k, w: 1 - q };
    }
    // her face, then her whole figure with the slope ahead of her, then the whole chart
    const g = TILT * slopeAt(x);
    const hx = x + (20 * Math.cos(g) + 860 * Math.sin(g)) * TS, hy = y + (20 * Math.sin(g) - 860 * Math.cos(g)) * TS;
    const wa = easeIO(prog(t, barAt(a, 1), barAt(a, 4))), wb = easeIO(prog(t, barAt(a, 5), b8));
    const fx = lerp(hx + 260 / k, x + 200 / k, wa), fy = lerp(hy - 20 / k, y - 240 / k, wa);
    // the fill punches in on her face, one step on each hit; the kick of bar 2 lets go
    let p = 0;
    for (const h of this.fill) p += ease(prog(t, h, h + 0.05));
    const pk = k * (1 + 0.09 * p * (1 - ease(prog(t, barAt(a, 1) - 0.01, barAt(a, 1) + 0.2))));
    const FX = lerp(fx, 960, wb), FY = lerp(fy, 540, wb);
    return { k: pk, fx: hx - ((hx - FX) * k) / pk, fy: hy - ((hy - FY) * k) / pk, w: wb };
  }

  /** Her pose on the slope at u: a rider's stance, low, the feet set on the slope, the arms out for balance; she sinks
   *  into her knees on the kick. Her eyes are shut at the start: they open on the first downbeat, at the lens, then
   *  she looks down the slope. */
  private ride(a: AudioData, u: number): CastPose {
    const g = slopeAt(this.xAt(u)), rest = Math.tan(g * (1 - TILT)), th = hold(u, 24);
    const b2 = barAt(a, 1), open = clamp01((th - b2 + 0.04) / 0.16);
    const kick = pulse(a, 'kick', th, 4, 0.5), snare = pulse(a, 'snare', th, 4, 0.5);
    // UH: she flinches into her knees, mouth round, eyes still shut
    const uh = th >= this.uh ? Math.abs(springImpulse(th - this.uh, 5, 0.4)) : 0, uhMouth = th >= this.uh && th < this.uh + 0.26;
    // the headwind of the ride: it grows with her speed down the slope (as `xAt`), gusts, and blows her cloth back and
    // up; the ripples run round the skirt
    const sp = (0.1 + 1.98 * Math.pow(prog(th, barAt(a, 0), YU), 1.2)) / 2.08;
    const gust = 1 + 0.15 * Math.sin(th * 1.7) + 0.08 * Math.sin(th * 4.3 + 1) + 0.25 * kick;
    const wind = (2000 + 4000 * sp) * gust;
    return pose(a, u, 'idle', {
      yaw: 0.45, hip: [-4 - 16 * g, 60 + 45 * g + 22 * kick + 30 * uh], hipTilt: 0, body: -0.04 - 0.06 * g, pitch: 0.1 + 0.1 * g + 0.05 * kick + 0.08 * uh,
      footR: [-55, -55 * rest], footL: [55, 55 * rest], kneeR: 0.3, kneeL: 0.3,
      footPitchR: 0.8 * (1 - TILT) * g, footPitchL: 0.8 * (1 - TILT) * g,
      armR: 0.72 + 0.07 * Math.sin(th * 2.3) + 0.16 * snare, elbowR: -0.3, wristR: 0.1,
      armL: 0.5 + 0.07 * Math.sin(th * 1.9 + 1) + 0.16 * snare, elbowL: -0.35, wristL: 0.1,
      handR: 'open', handL: 'open', vocal: 0,
      wind: { v: [-wind, -wind, 0.2 * wind], phase: th * 8 },
      ...(open < 0.4 ? { eyes: 'closed' as const, mouth: uhMouth ? ('o' as const) : ('flat' as const) }
        : open < 1 ? { eyes: 'open' as const, eyeOpenL: open, eyeOpenR: open, look: [0, 0] as [number, number], mouth: 'flat' as const }
        : th < barAt(a, 2) ? { eyes: 'open' as const, look: [0, 0] as [number, number], mouth: 'smile' as const }
        : th < barAt(a, 3) ? { eyes: 'half' as const, look: [0.85, 0.35] as [number, number], mouth: 'smile' as const }
        : { eyes: 'half' as const, mouth: 'smile' as const }),
    });
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const a = this.ctx.audio;
    const B = (n: number) => barAt(a, n);

    // the loop seam: ink, nothing on it
    if (t < B(0)) {
      this.p.print(out, t, { ground: 'ink', grain: 0 });
      return NO_FILM_POST;
    }

    if (t >= YU) return this.lock(c, t, out);

    // ----- the ride -----
    const cam = this.cam(t), k = cam.k;
    /** A sheet point on the screen, with the camera of this frame. */
    const S = (x: number, y: number): [number, number] => [960 + (x - cam.fx) * k, 540 + (y - cam.fy) * k];
    const feet = (u: number) => { const x = this.xAt(u); return S(x, curveY(x)); };
    // what the camera sees of the sheet
    const seen: Seen = { x0: cam.fx - 960 / k - CW, x1: cam.fx + 960 / k + CW, y0: cam.fy - 540 / k - CH, y1: cam.fy + 540 / k + CH };
    // behind the hill: atmospheric probability strata, chart paper, three parallax ranges of other voice distributions,
    // and the plotted data field
    this.chart(c, cam, seen);
    this.notes(c, t);
    // the far ranges: a GPU figure layer of the sheet (`_ranges.ts`)
    this.far.draw(this.p, RANGE.map((L) => ({ kp: Math.pow(k, L.depth), fx: 960 + (cam.fx - 960) * L.depth, fy: 540 + (cam.fy - 540) * L.depth })));
    this.field(c, t, cam);
    const landed = this.pile(c, t, cam, seen);

    // Teto: she stands square to the slope (a part of its angle turns the whole figure, her feet take the rest)
    const [sx, sy] = feet(t), g = slopeAt(this.xAt(t)), rot = TILT * g, s = TS * k;
    const cr = Math.cos(rot), sr = Math.sin(rot);

    this.chips(c, t, k, s, feet);

    c.save();
    c.translate(sx, sy);
    c.rotate(rot);
    tetoAt(c, t, 0, 0, s, (u) => this.ride(a, u), (u) => {
      const [x, y] = feet(u), dx = x - sx, dy = y - sy;
      return [dx * cr + dy * sr, -dx * sr + dy * cr];
    });
    c.restore();

    this.track(c, t, s, (p) => [sx + (p[0] * cr - p[1] * sr) * s, sy + (p[0] * sr + p[1] * cr) * s]);
    this.captions(c, t, landed);
    // the dial-up: the two notes of bar 3 beat 4 (the kick of bar 4 shows the frame clean), and bar 7, whose beat 3
    // holds at the worst quality and whose beat 4 lets it go (bar 8 shows the frame clean)
    const jpeg = dialUp(t, BEAT, [B(2)], B(6));
    this.p.print(out, t, { jpeg });
    return NO_FILM_POST;
  }

  /** ユ！ the lock: the frame is red, she stands in the reticle on her own piece of paper. */
  private lock(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const a = this.ctx.audio, th = hold(t, 24);
    const k = springImpulse(th - YU, 6, 0.45);
    fillAll(c, P.red);
    shout(c, 520, 700, 520, th - YU, { color: P.paper, shade: P.ink, depth: 16, bounce: 0 });
    const bx = 1080 - k * 14, by = 70 - k * 14, bw = 680 + k * 28, bh = 940 + k * 28;
    c.fillStyle = P.paper;
    c.fillRect(bx, by, bw, bh);
    c.save();
    c.beginPath(); c.rect(bx, by, bw, bh); c.clip();
    teto(c, a, t, 1420, 1650, 1.55, 'idle', { eyes: 'wide', mouth: 'o', look: [0, 0] });
    c.restore();
    reticle(c, bx, by, bw, bh, { color: P.ink, lw: 14, cross: false, tag: { text: 'ANOMALY // ILL', size: 44, family: FONT.mono, color: P.paper } });
    c.save();
    c.translate(520, 900);
    c.rotate(-0.06);
    c.fillStyle = P.ink;
    c.fillRect(-420, -56, 840, 100);
    c.restore();
    label(c, '異常値を検出しました', 520, 918, { size: 64, font: 'gothic', weight: 900, align: 'center', color: P.paper, rot: -0.06 });
    this.p.print(out, t, { bleed: 3 });
    return NO_FILM_POST;
  }

  /** The sky probability strata (depth 0.14) and the chart paper. */
  private chart(c: CanvasRenderingContext2D, cam: Cam, seen: Seen) {
    const k = cam.k, { x0, x1, y0, y1 } = seen;
    {
      // deep sky probability strata (depth 0.14): soft horizon bands + horizontal density rules
      const dp = 0.14, kp = Math.pow(k, dp), fx = 960 + (cam.fx - 960) * dp, fy = 540 + (cam.fy - 540) * dp;
      const sx0 = fx - 980 / kp, sx1 = fx + 980 / kp;
      zoom(c, fx, fy, kp, () => {
        // soft atmospheric horizon wash bands toward BY
        c.fillStyle = tone(0.965);
        c.fillRect(sx0, BY - 560, sx1 - sx0, 560);
        c.fillStyle = tone(0.945);
        c.fillRect(sx0, BY - 260, sx1 - sx0, 260);
        // horizontal probability strata rules + subtle density ticks
        c.strokeStyle = tone(0.74);
        c.lineWidth = 1.1 / kp;
        c.setLineDash([10 / kp, 12 / kp]);
        // (a stroke for each rule: Firefox draws one dashed path that covers the canvas on the CPU)
        for (const frac of [0.25, 0.5, 0.75, 1.0]) {
          const y = BY - BH * frac;
          c.beginPath();
          c.moveTo(sx0, y); c.lineTo(sx1, y);
          c.stroke();
        }
        c.setLineDash([]);
        // tiny mono probability labels along left/right margin of the wide chart
        const fs = 16 / kp;
        c.strokeStyle = tone(0.45);
        c.lineWidth = 1.4 / kp;
        c.beginPath();
        for (const frac of [0.25, 0.5, 0.75, 1.0]) {
          const y = BY - BH * frac;
          c.moveTo(56, y); c.lineTo(70, y);
          c.moveTo(1850, y); c.lineTo(1864, y);
        }
        c.stroke();
        for (const [frac, txt] of [[0.25, 'p=0.10'], [0.5, 'p=0.20'], [0.75, 'p=0.30'], [1.0, 'p=0.40']] as const) {
          const y = BY - BH * frac - 5 / kp;
          label(c, txt, 76, y, { size: fs, font: 'mono', color: tone(0.38) });
          label(c, txt, 1844, y, { size: fs, font: 'mono', align: 'right', color: tone(0.38) });
        }
      });
    }
    zoom(c, cam.fx, cam.fy, k, () => {
      c.lineCap = 'butt';
      for (const [step, col, w] of [[25, tone(0.88), 0.9], [125, tone(0.68), 1.4]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w / k;
        c.beginPath();
        for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { c.moveTo(x, y0); c.lineTo(x, y1); }
        for (let y = BY - Math.floor((BY - y0) / step) * step; y <= y1; y += step) { c.moveTo(x0, y); c.lineTo(x1, y); }
        c.stroke();
      }
    });
  }

  /** The rising notes of bar 5 (beats 3 and 4, four to a beat), behind everything: each note strikes a red rule across
   *  the chart, each one higher than the one before. A rule lands thick and thins to a hairline in ink; the kick of
   *  bar 6 takes them all away. */
  private notes(c: CanvasRenderingContext2D, t: number) {
    const a = this.ctx.audio;
    const r0 = barAt(a, 4) + 2 * BEAT, out = ease(prog(t, barAt(a, 5), barAt(a, 5) + 0.25));
    if (t < r0 || out >= 1) return;
    for (let n = 0; n < 8; n++) {
      const at = r0 + (n * BEAT) / 4;
      if (t < at) break;
      const hit = Math.exp(-(t - at) / 0.06), y = 1010 - n * 128, h = (2 + 34 * hit) * (1 - out);
      c.fillStyle = hit > 0.2 ? P.red : tone(0.55);
      c.fillRect(0, y - h / 2, 1920, h);
    }
  }

  /** The data points: crosses, hollow circles, whisker bars and subtle constellation hairlines at depth 0.82; on every
   *  hat a deterministic subset flips to filled ink squares (or red outlier diamonds in the right tail). */
  private field(c: CanvasRenderingContext2D, t: number, cam: Cam) {
    const a = this.ctx.audio;
    const dp = 0.82, kp = Math.pow(cam.k, dp), fx = 960 + (cam.fx - 960) * dp, fy = 540 + (cam.fy - 540) * dp;
    const hat = a.lastHit('hat', t, 0.2), hr = rnd(Math.round((hat?.[0] ?? 0) * 1000)), hot = hat ? clamp01(1 - (t - hat[0]) / 0.25) : 0;
    const toScr = (x: number, y: number): [number, number] => [960 + (x - fx) * kp, 540 + (y - fy) * kp];

    // faint connecting segments
    c.strokeStyle = tone(0.74);
    c.lineWidth = 1.2;
    c.beginPath();
    for (const [i, j] of this.links) {
      const [ax, ay] = toScr(this.points[i]![0], this.points[i]![1]);
      const [bx, by] = toScr(this.points[j]![0], this.points[j]![1]);
      if (Math.max(ax, bx) < -30 || Math.min(ax, bx) > 1950 || Math.max(ay, by) < -30 || Math.min(ay, by) > 1110) continue;
      c.moveTo(ax, ay); c.lineTo(bx, by);
    }
    c.stroke();

    c.strokeStyle = P.ink;
    c.fillStyle = P.ink;
    c.lineWidth = 1.8;
    c.beginPath();
    const lit: [number, number, boolean][] = [];
    const circles: [number, number][] = [];
    for (const [x, y, kind] of this.points) {
      const [X, Y] = toScr(x, y);
      const flip = hr() < 0.14 && hot > 0;
      if (X < -24 || X > 1944 || Y < -24 || Y > 1104) continue;
      if (flip) { lit.push([X, Y, x > MX + 1.8 * PXZ]); continue; }
      if (kind === 0) {
        c.moveTo(X - 5.5, Y); c.lineTo(X + 5.5, Y);
        c.moveTo(X, Y - 5.5); c.lineTo(X, Y + 5.5);
      } else if (kind === 1) {
        circles.push([X, Y]);
      } else {
        // mini error-bar / whisker glyph
        c.moveTo(X, Y - 11); c.lineTo(X, Y + 11);
        c.moveTo(X - 4, Y - 11); c.lineTo(X + 4, Y - 11);
        c.moveTo(X - 4, Y + 11); c.lineTo(X + 4, Y + 11);
        circles.push([X, Y]);
      }
    }
    c.stroke();
    if (circles.length) {
      c.fillStyle = P.paper;
      c.beginPath();
      for (const [X, Y] of circles) { c.moveTo(X + 3.8, Y); c.arc(X, Y, 3.8, 0, Math.PI * 2); }
      c.fill();
      c.stroke();
    }
    for (const [X, Y, isRed] of lit) {
      c.fillStyle = isRed ? P.red : P.ink;
      if (isRed) {
        c.beginPath();
        c.moveTo(X, Y - 7); c.lineTo(X + 7, Y); c.lineTo(X, Y + 7); c.lineTo(X - 7, Y);
        c.closePath();
        c.fill();
      } else {
        c.fillRect(X - 5.5, Y - 5.5, 11, 11);
      }
    }
  }

  /** The pile: one picture of a cassette, at the size nearest above the zoom. Returns the count of cassettes that
   *  the kicks have dropped on it. */
  private pile(c: CanvasRenderingContext2D, t: number, cam: Cam, seen: Seen) {
    const k = cam.k, { x0, x1, y1 } = seen;
    let li = LEVELS.length - 1;
    while (li > 0 && LEVELS[li]! < k) li--;
    const res = LEVELS[li]!;
    let pat = this.pats[li];
    if (!pat) {
      pat = c.createPattern(this.light[li]!, 'repeat')!;
      pat.setTransform(new DOMMatrix([1 / res, 0, 0, 1 / res, MX - CW / 2, BY]));
      this.pats[li] = pat;
    }
    let landed = 0;
    const recent: Drop[] = [];
    for (const d of this.drops) if (t >= d.at) { landed++; if (t - d.at < 0.9) recent.push(d); }
    /** The jump of the pile at column x: it runs out from the cassettes that landed on the kick. */
    const jump = (x: number) => {
      let y = 0;
      for (const d of recent) {
        const dx = Math.abs(x - (MX + d.col * CW)) * k, age = t - d.at - dx / 2600;
        if (age > 0) y += 9 * Math.exp(-dx / 520) * Math.abs(springImpulse(age, 6, 0.45));
      }
      return y / k;
    };
    zoom(c, cam.fx, cam.fy, k, () => {
      c.imageSmoothingEnabled = true;
      c.fillStyle = pat!;
      const cols: [number, number, number][] = [];
      for (let i = -COLS; i <= COLS; i++) {
        const x = MX + i * CW, n = this.base.get(i) ?? 0;
        if (x < x0 || x > x1 || !n) continue;
        const dy = jump(x);
        cols.push([i, n, dy]);
        c.translate(0, -dy);
        c.fillRect(x - CW / 2, BY - n * CH, CW, n * CH + dy);
        c.translate(0, dy);
      }
      // the wave of the kick: a ring of cassettes turns to ink and back, out from where the cassettes landed
      for (const d of recent) {
        if (d !== recent.find((e) => Math.abs(e.at - d.at) < 0.1)) continue;
        const age = t - d.at, R = (age * 1500) / k, band = 1.6 * CW + (40 / k), fade = 1 - age / 0.9;
        const ox = MX + d.col * CW, oy = BY - d.row * CH;
        for (const [i, n, dy] of cols) {
          const dx = MX + i * CW - ox;
          if (Math.abs(dx) > R + band) continue;
          for (let j = Math.max(0, Math.floor((BY - y1) / CH)); j < n; j++) {
            const ry = BY - j * CH - CH / 2 - oy, dist = Math.hypot(dx, ry);
            if (Math.abs(dist - R) > band * fade) continue;
            c.drawImage(this.dark[li]!, MX + i * CW - CW / 2, BY - (j + 1) * CH - dy, CW, CH);
          }
        }
      }
      for (const d of this.drops) {
        const x = MX + d.col * CW, y = BY - d.row * CH;
        if (x < x0 || x > x1 || t <= d.at - 0.3) continue;
        const u = Math.min(1, 1 - (d.at - t) / 0.3);
        c.save();
        c.translate(x, y - CH / 2 - (u < 1 ? (1 - u * u) * (900 / k) : jump(x)));
        c.rotate((1 - u) * d.spin);
        c.drawImage(this.light[li]!, -CW / 2, -CH / 2, CW, CH);
        c.restore();
      }
      bell(c, BX, BY, BW, BH, { labels: true, tailLabel: false, lw: Math.min(9, 4 + k) / k });
      // density rug plot ticks along the baseline BY
      c.lineWidth = 1.6 / k;
      c.strokeStyle = tone(0.35);
      c.beginPath();
      for (const [rx, isRed] of RUG_TICKS) {
        if (isRed || rx < x0 || rx > x1) continue;
        c.moveTo(rx, BY + 2 / k); c.lineTo(rx, BY + 14 / k);
      }
      c.stroke();
      c.strokeStyle = P.red;
      c.lineWidth = 2.2 / k;
      c.beginPath();
      for (const [rx, isRed] of RUG_TICKS) {
        if (!isRed || rx < x0 || rx > x1) continue;
        c.moveTo(rx, BY + 2 / k); c.lineTo(rx, BY + 18 / k);
      }
      c.stroke();
      label(c, '+4σ', bellX(BX, BW, 4), BY + 46, { size: 22, font: 'mono', align: 'center', color: P.red });
      if (cam.w > 0.5) label(c, '正常な声', MX, BY - BH - 50, { size: 34, font: 'gothic', weight: 900, align: 'center' });
    });
    return landed;
  }

  /** What her boots throw up: chips of the slope behind her, more of them the faster she goes and on every kick. */
  private chips(c: CanvasRenderingContext2D, t: number, k: number, s: number, feet: (u: number) => [number, number]) {
    const a = this.ctx.audio;
    const speed = ((this.xAt(t + 0.02) - this.xAt(t - 0.02)) / 0.04) * k, sz = Math.max(0.35, Math.min(1.6, s / 0.5));
    c.fillStyle = P.ink;
    for (let i = 0, i0 = Math.floor(t * 48); i < 30; i++) {
      const tb = (i0 - i) / 48, age = t - tb, r = rnd(i0 - i + 9000);
      if (age < 0 || tb < barAt(a, 0)) continue;
      if (r() > clamp01(speed / 900) * 0.7 + 0.5 * pulse(a, 'kick', tb, 6, 0.6)) continue;
      const [px, py] = feet(tb), ang = -0.5 - r() * 1.3, v = (120 + 260 * r()) * sz, len = (5 + 11 * r()) * sz, life = 0.3 + 0.3 * r();
      if (age > life) continue;
      c.save();
      c.translate(px - Math.cos(ang) * v * age * 0.5, py + Math.sin(ang) * v * age + 700 * age * age * sz);
      c.rotate(r() * 6.3 + age * 9);
      c.fillRect(-len / 2, -len * 0.18, len * (1 - age / life), len * 0.36);
      c.restore();
    }
  }

  /** The engine tracks her in three ways (bars counted from 1): until bar 4 it measures the axis of each drill against
   *  the plumb line; from bar 4 it holds each drill in its own box; from bar 6 one bracket holds her whole figure. The
   *  numbers tick on the hats. F puts a point of her figure on the screen, s is her scale. */
  private track(c: CanvasRenderingContext2D, t: number, s: number, F: OnFigure) {
    const a = this.ctx.audio;
    const z = (this.xAt(t) - MX) / PXZ, sig = `偏差 +${z.toFixed(2)}σ`;
    const hat = a.lastHit('hat', t, 0.2)?.[0] ?? 0;
    const trEnd = barAt(a, 3) + 0.90;
    // the rising notes of bar 5 (beats 3 and 4, four to a beat) carry the drill boxes into the bracket on her figure:
    // each note is one step of the change, a fast ease to the next eighth of it
    const rise0 = barAt(a, 4) + 2 * BEAT;
    let rise = 0;
    for (let k = 0; k < 8; k++) rise += ease((t - rise0 - (k * BEAT) / 4) / 0.06) / 8;
    if (t < barAt(a, 3)) {
      this.plumb(c, t, F, hat, sig);
    } else if (t < trEnd) {
      this.unfold(c, prog(t, barAt(a, 3), trEnd), s, F, hat, sig);
    } else if (t < rise0) {
      // a box on each drill: around its root and its tip, as wide as the coil, with the drill's angle
      DRAWER.drawn.drills.forEach((d, i) => {
        const [rx, ry] = F(d.root), [tx, ty] = F(d.tip), thick = 62 * s;
        const deg = (Math.atan2(tx - rx, ty - ry) * 180) / Math.PI, j = jitter(hat, i, deg);
        const bx0 = Math.min(rx, tx) - thick, bx1 = Math.max(rx, tx) + thick, by0 = Math.min(ry, ty) - thick * 0.6, by1 = Math.max(ry, ty) + thick * 0.4;
        const w = Math.max(44, bx1 - bx0), h = Math.max(44, by1 - by0), cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
        reticle(c, cx - w / 2, cy - h / 2, w, h, { color: i ? P.red : P.ink, lw: 6, cross: false, tag: { text: `DRILL_${i ? 'L' : 'R'} ${j >= 0 ? '+' : ''}${j.toFixed(0)}°`, size: 20, family: FONT.mono, color: P.paper } });
      });
      const [hx, hy] = F([0, -1010]);
      chip(c, sig, hx + 30, hy - 20, P.red, 24);
    } else if (t < barAt(a, 5)) {
      this.merge(c, rise, s, F, hat, sig);
    } else {
      // one bracket on her whole figure: centred on the middle of her body, as large as she is (never too small to read)
      const [cx, cy] = F([0, -470]), w = Math.max(60, 560 * s), h = Math.max(90, 1060 * s);
      reticle(c, cx - w / 2, cy - h / 2, w, h, { color: P.red, lw: 5, cross: false, tag: { text: sig, size: 22, family: FONT.mono, color: P.paper } });
    }
  }

  /** Until bar 4: the plumb line and the measured axis of each drill, the angle between them, and its readout. */
  private plumb(c: CanvasRenderingContext2D, t: number, F: OnFigure, hat: number, sig: string) {
    c.save();
    c.lineCap = 'butt';
    DRAWER.drawn.drills.forEach((d, i) => {
      const [rx, ry] = F(d.root), [tx, ty] = F(d.tip), len = Math.hypot(tx - rx, ty - ry);
      const deg = (Math.atan2(tx - rx, ty - ry) * 180) / Math.PI;
      // the plumb line from the root (where a regular pigtail would hang), the measured axis, the angle between:
      // each line in ink over a wider paper line, so that it reads on her hair
      for (const [col, add] of [[P.paper, 5], [P.ink, 0]] as const) {
        c.strokeStyle = col;
        c.fillStyle = col;
        c.lineWidth = 3 + add;
        c.setLineDash(add ? [] : [10, 8]);
        c.beginPath();
        c.moveTo(rx, ry); c.lineTo(rx, ry + len * 1.15);
        c.stroke();
        c.setLineDash([]);
        c.lineWidth = 4 + add;
        c.beginPath();
        c.moveTo(rx, ry); c.lineTo(tx, ty);
        c.moveTo(tx - 14, ty); c.lineTo(tx + 14, ty);
        c.moveTo(tx, ty - 14); c.lineTo(tx, ty + 14);
        c.stroke();
        c.lineWidth = 3 + add;
        c.beginPath();
        c.arc(rx, ry, len * 0.55, Math.PI / 2, Math.PI / 2 - (deg * Math.PI) / 180, deg > 0);
        c.stroke();
        c.fillRect(rx - 8 - add / 2, ry - 8 - add / 2, 16 + add, 16 + add);
      }
      // the readout, held between hats; each hit of the fill measures again, in red
      const fh = this.fill.findLast((h) => h <= t), flash = fh !== undefined && t - fh < 0.09;
      const j = jitter(Math.max(hat, fh ?? 0), i, deg);
      chip(c, `${i ? 'L' : 'R'} ${j >= 0 ? '+' : ''}${j.toFixed(1)}°`, i ? tx + 20 : tx - 20 - 180, ty + 50, flash ? P.red : P.ink, 28);
    });
    c.restore();
    const [hx, hy] = F([0, -1010]);
    c.strokeStyle = P.red;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(hx, hy); c.lineTo(hx + 40, hy - 40); c.lineTo(hx + 70, hy - 40);
    c.stroke();
    chip(c, sig, hx + 70, hy - 20, P.red, 30);
  }

  /** Bar 4 transition (u 0 .. 1): the 2 sides of the angle smoothly unfold into the 4 sides of the bounding box
   *    1. the drill axis swings up to 90° (angle arc squares off) while the plumb line solidifies into a vertical edge
   *    2. each of the 2 full sides peels/hinges a twin 90° inward from its far pivot so both meet at the opposite corner
   *    3. the perimeter thins to a hairline as the 4 reticle corner brackets grow smoothly into place;
   *       the tip crosshair glides to the bottom-left corner and its outer arms retract into the corner bracket */
  private unfold(c: CanvasRenderingContext2D, u: number, s: number, F: OnFigure, hat: number, sig: string) {
    const p1 = smoother(prog(u, 0, 0.52));
    const p2 = smoother(prog(u, 0.36, 0.92));
    const p3 = smoother(prog(u, 0.66, 1));
    const sq = smoother(prog(p1, 0.25, 0.95));
    const halo = 5 * (1 - smoother(u));
    c.save();
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
    DRAWER.drawn.drills.forEach((d, i) => {
      const [rx, ry] = F(d.root), [tx, ty] = F(d.tip), len = Math.hypot(tx - rx, ty - ry), thick = 62 * s;
      const deg = (Math.atan2(tx - rx, ty - ry) * 180) / Math.PI, j = jitter(hat, i, deg);
      const bx0 = Math.min(rx, tx) - thick, bx1 = Math.max(rx, tx) + thick, by0 = Math.min(ry, ty) - thick * 0.6, by1 = Math.max(ry, ty) + thick * 0.4;
      const w = Math.max(44, bx1 - bx0), h = Math.max(44, by1 - by0), cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
      const x = cx - w / 2, y = cy - h / 2, bk = Math.min(w, h) * 0.16;
      const sgn = tx >= rx ? 1 : -1;
      const vxNear = sgn > 0 ? x : x + w;
      const vx = lerp(rx, vxNear, p1), vy = lerp(ry, y, p1);
      const s1Len = lerp(len * 1.15, h, p1);
      // Side 2 swings smoothly around (vx, vy) from the drill's angle up to horizontal (0 or π)
      const ang0 = Math.atan2(ty - ry, tx - rx), ang1 = sgn > 0 ? 0 : Math.PI;
      const dAng = Math.atan2(Math.sin(ang1 - ang0), Math.cos(ang1 - ang0));
      const ang = ang0 + dAng * p1, s2Len = lerp(len, w, p1);
      const s2x = vx + Math.cos(ang) * s2Len, s2y = vy + Math.sin(ang) * s2Len;
      // Side 3 starts 1:1 on top of Side 1 and hinges 90° out around (vx, vy + s1Len)
      const a3 = -Math.PI / 2 + sgn * (Math.PI / 2) * p2, len3 = lerp(s1Len, w, p2);
      const s3x = vx + Math.cos(a3) * len3, s3y = vy + s1Len + Math.sin(a3) * len3;
      // Side 4 starts 1:1 on top of Side 2 and hinges 90° down around (s2x, s2y)
      const a4 = lerp(ang + sgn * Math.PI, Math.PI / 2, p2), len4 = lerp(s2Len, h, p2);
      const s4x = s2x + Math.cos(a4) * len4, s4y = s2y + Math.sin(a4) * len4;
      // Tip crosshair glides to the bottom-left corner (x, y + h) — never onto her face — and folds into that corner bracket
      const crp = smoother(prog(u, 0, 0.88));
      const crx = lerp(tx, x, crp), cry = lerp(ty, y + h, crp);
      const crOut = 14 * (1 - p3), crIn = lerp(14, bk, p3);
      const col = i && p3 > 0.5 ? P.red : P.ink;
      const edgeLw = lerp(4, 1.8, p3), s1Lw = lerp(3, 1.8, p3);
      const passes: readonly (readonly [string, number])[] = halo > 0.2 ? [[P.paper, halo], [col, 0]] : [[col, 0]];
      for (const [pCol, add] of passes) {
        c.strokeStyle = pCol;
        c.fillStyle = pCol;
        // Side 1 (plumb -> near vertical edge)
        c.lineWidth = s1Lw + add;
        const gap = 8 * (1 - smoother(prog(p1, 0, 0.5)));
        c.setLineDash(!add && gap > 0.4 ? [10, gap] : []);
        c.beginPath();
        c.moveTo(vx, vy); c.lineTo(vx, vy + s1Len);
        c.stroke();
        c.setLineDash([]);
        // Side 2 (drill axis -> top edge) + hinged twins Sides 3 & 4
        c.lineWidth = edgeLw + add;
        c.beginPath();
        c.moveTo(vx, vy); c.lineTo(s2x, s2y);
        if (p2 > 0.0005) {
          c.moveTo(vx, vy + s1Len); c.lineTo(s3x, s3y);
          c.moveTo(s2x, s2y); c.lineTo(s4x, s4y);
        }
        c.stroke();
        // Angle arc -> 90° drafting square -> smoothly tucks into the corner
        const arcFade = 1 - smoother(prog(p2, 0.45, 0.92));
        if (arcFade > 0.02) {
          const ar = lerp(len * 0.55, bk, p1) * arcFade;
          c.lineWidth = 3 * arcFade + add * arcFade;
          c.beginPath();
          for (let m = 0; m <= 12; m++) {
            const f = m / 12, thA = lerp(Math.PI / 2, ang, f);
            const px = lerp(Math.cos(thA), sgn * Math.min(1, 2 * f), sq);
            const py = lerp(Math.sin(thA), Math.min(1, 2 * (1 - f)), sq);
            if (m === 0) c.moveTo(vx + px * ar, vy + py * ar);
            else c.lineTo(vx + px * ar, vy + py * ar);
          }
          c.stroke();
        }
        // Crosshair -> bottom-left corner bracket (outer arms retract to 0, inner arms become the bracket)
        c.lineWidth = lerp(4, 6, p3) + add;
        c.beginPath();
        c.moveTo(crx - crOut, cry); c.lineTo(crx + crIn, cry);
        c.moveTo(crx, cry - crIn); c.lineTo(crx, cry + crOut);
        c.stroke();
        // Root square shrinks smoothly out as the corner brackets take over
        const rsq = 8 * (1 - smoother(prog(p2, 0, 0.6)));
        if (rsq > 0.4) c.fillRect(vx - rsq - add / 2, vy - rsq - add / 2, rsq * 2 + add, rsq * 2 + add);
      }
      // Reticle corner brackets grow smoothly out from the other 3 corners (bottom-left comes from the crosshair)
      if (p3 > 0.005) {
        const arm = bk * p3;
        c.strokeStyle = i ? P.red : P.ink;
        c.lineWidth = 6;
        c.beginPath();
        for (const [bx, by, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1]] as const) {
          c.moveTo(bx + dx * arm, by); c.lineTo(bx, by); c.lineTo(bx, by + dy * arm);
        }
        c.stroke();
      }
      // Readout chip arcs up around the outside of each drill (never across her face) and lands on the top-left reticle tag
      const cp = smoother(prog(u, 0.06, 0.94)), inv = 1 - cp;
      const pref = 'DRILL_'.slice(0, Math.round(6 * smoother(prog(u, 0.25, 0.75))));
      const degStr = u < 0.5 ? j.toFixed(1) : j.toFixed(0);
      const txt = `${pref}${i ? 'L' : 'R'} ${j >= 0 ? '+' : ''}${degStr}°`;
      const tagSz = lerp(28, 20, cp);
      const padX = lerp(18, 24, cp), padH = lerp(10, 18, cp), baseOff = lerp(9, 14, cp);
      c.font = `500 ${tagSz}px ${FONT.mono}`;
      const tw = c.measureText(txt).width + padX;
      const tx0 = i ? tx + 20 : tx - 20 - 180, ty0 = ty + 50;
      const tx1 = x - 3, ty1 = y;
      const ctrlX = i ? Math.max(tx0, x + w) + 60 : Math.min(tx0, tx1) - 60;
      const ctrlY = Math.min(ty0, ty1) - 80;
      const tagX = inv * inv * tx0 + 2 * inv * cp * ctrlX + cp * cp * tx1;
      const tagY = inv * inv * ty0 + 2 * inv * cp * ctrlY + cp * cp * ty1;
      c.fillStyle = col;
      c.fillRect(tagX, tagY - tagSz - padH, tw, tagSz + padH);
      label(c, txt, tagX + padX / 2, tagY - baseOff, { size: tagSz, font: 'mono', color: P.paper });
    });
    c.restore();
    const [hx, hy] = F([0, -1010]);
    if (p1 < 0.98) {
      const lk = 1 - p1;
      c.strokeStyle = P.red;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(hx, hy); c.lineTo(hx + 40 * lk, hy - 40 * lk); c.lineTo(hx + 70 * lk, hy - 40 * lk);
      c.stroke();
    }
    chip(c, sig, lerp(hx + 70, hx + 30, p1), hy - 20, P.red, lerp(30, 24, p1));
  }

  /** Bar 5 transition (u 0 .. 1, the rising notes): the black DRILL_R box pinches shut and vanishes; the red DRILL_L
   *  box expands cleanly into the full-figure red reticle while the floating 偏差 chip glides onto its top-left tag seat. */
  private merge(c: CanvasRenderingContext2D, u: number, s: number, F: OnFigure, hat: number, sig: string) {
    const p = smoother(u);
    const pOut = smoother(prog(u, 0, 0.45));
    const pTag = smoother(prog(u, 0.08, 0.94));
    const [bcx, bcy] = F([0, -470]), Bw = Math.max(60, 560 * s), Bh = Math.max(90, 1060 * s);
    const Bx = bcx - Bw / 2, By = bcy - Bh / 2;
    DRAWER.drawn.drills.forEach((d, i) => {
      const [rx, ry] = F(d.root), [tx, ty] = F(d.tip), thick = 62 * s;
      const deg = (Math.atan2(tx - rx, ty - ry) * 180) / Math.PI, j = jitter(hat, i, deg);
      const bx0 = Math.min(rx, tx) - thick, bx1 = Math.max(rx, tx) + thick, by0 = Math.min(ry, ty) - thick * 0.6, by1 = Math.max(ry, ty) + thick * 0.4;
      const w0 = Math.max(44, bx1 - bx0), h0 = Math.max(44, by1 - by0), cx0 = (bx0 + bx1) / 2, cy0 = (by0 + by1) / 2;
      const x0 = cx0 - w0 / 2, y0 = cy0 - h0 / 2;
      if (i === 0) {
        // black box pinches smoothly inward to its center and disappears
        const keep = 1 - pOut;
        if (keep <= 0.02) return;
        const w = w0 * keep, h = h0 * keep, x = cx0 - w / 2, y = cy0 - h / 2, lw = 6 * keep;
        reticle(c, x, y, w, h, { color: P.ink, lw, cross: false });
        const txt = `DRILL_R ${j >= 0 ? '+' : ''}${j.toFixed(0)}°`, sz = 20;
        c.save();
        c.font = `500 ${sz}px ${FONT.mono}`;
        const tw = (c.measureText(txt).width + 24) * keep, thBox = (sz + 18) * keep;
        c.beginPath();
        c.rect(x - lw / 2, y - thBox, tw, thBox);
        c.clip();
        c.fillStyle = P.ink;
        c.fillRect(x - lw / 2, y - thBox, tw, thBox);
        label(c, txt, x - lw / 2 + 12 * keep, y - 14 * keep, { size: sz, font: 'mono', color: P.paper });
        c.restore();
      } else {
        // red box scales smoothly into the big full-figure box
        const x = lerp(x0, Bx, p), r = lerp(x0 + w0, Bx + Bw, p);
        const y = lerp(y0, By, p), b = lerp(y0 + h0, By + Bh, p);
        const lw = lerp(6, 5, p);
        reticle(c, x, y, r - x, b - y, { color: P.red, lw, cross: false });
        const tagKeep = 1 - smoother(prog(u, 0, 0.36));
        if (tagKeep > 0.02) {
          const txt = `DRILL_L ${j >= 0 ? '+' : ''}${j.toFixed(0)}°`, sz = 20;
          c.save();
          c.font = `500 ${sz}px ${FONT.mono}`;
          const tw = c.measureText(txt).width + 24, thBox = (sz + 18) * tagKeep;
          c.beginPath();
          c.rect(x - lw / 2, y - thBox, tw, thBox);
          c.clip();
          c.fillStyle = P.red;
          c.fillRect(x - lw / 2, y - thBox, tw, thBox);
          label(c, txt, x - lw / 2 + 12, y - 14 * tagKeep, { size: sz, font: 'mono', color: P.paper });
          c.restore();
        }
      }
    });
    // floating 偏差 chip glides onto the big box's top-left tag seat
    const [hx, hy] = F([0, -1010]);
    const tagSz = lerp(24, 22, pTag), padX = lerp(18, 24, pTag), padH = lerp(10, 18, pTag), baseOff = lerp(9, 14, pTag);
    const tagX = lerp(hx + 30, Bx - 2.5, pTag), tagY = lerp(hy - 20, By, pTag);
    c.save();
    c.font = `500 ${tagSz}px ${FONT.mono}`;
    const tw = c.measureText(sig).width + padX;
    c.fillStyle = P.red;
    c.fillRect(tagX, tagY - tagSz - padH, tw, tagSz + padH);
    c.restore();
    label(c, sig, tagX + padX / 2, tagY - baseOff, { size: tagSz, font: 'mono', color: P.paper });
  }

  /** ゴッ♭ on her face; the credits as a chat from bar 2 to the start of bar 6, then Dr. Kidori (at the left from
   *  bar 8, out of the way of the steps in); the count of the pile. Bars here are counted from 1: bar N = barAt(a, N - 1). */
  private captions(c: CanvasRenderingContext2D, t: number, landed: number) {
    const a = this.ctx.audio, th = hold(t, 24);
    if (t < 1.36) {
      const kk = springImpulse(th - 0.35, 5, 0.4);
      kanji(c, 'ゴッ♭', 1440, 900 - kk * 30, 250, { color: P.ink, shade: P.red, depth: 10 });
    }
    if (t >= barAt(a, 1) && t < barAt(a, 5) - 0.1) {
      creditChat(c, t, barAt(a, 1) + 0.05, 1200, 160, 620);
    } else if (t >= barAt(a, 5) && t < barAt(a, 7)) {
      const txt = '外れ値を確認しました。';
      bubble(c, 1180, 160, 640, txt, streamed(txt, t, barAt(a, 5) + 0.1, 24, 24), t, { size: 36 });
    } else if (t >= barAt(a, 7)) {
      const txt = '平均値への回帰を推奨します。';
      bubble(c, 100, 160, 640, txt, streamed(txt, t, barAt(a, 7) + 0.05, 24, 24), t, { size: 36 });
    }
    label(c, `n = ${String(this.n0 + landed).padStart(4, '0')}`, 1820, 120, { size: 44, font: 'mono', align: 'right' });
  }
}
