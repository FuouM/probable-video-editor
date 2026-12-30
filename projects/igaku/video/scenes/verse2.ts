// Plate 5 · Verse 2 (80.814 .. 93.520): KIDORI NEWS, a live field report. One shot a line, each at its own size.
//   80.81  ドクター・キドリです   wide field report, waist up: the news is on from the cut (the mic popped into her waving hand
//                                 at the end of the interlude). The sound runs backward from bar 58 to the end of bar 60:
//                                 a ◀◀ REW counter runs back over it and ends on ▶ PLAY. On the chords of bar 58 the paper
//                                 backdrop rolls up on the bell-curve hills at dusk (dark sky, red sun, toned ranges), the
//                                 set builds round her, and the crew pushes in slowly while the ranges slide at their depths
//   83.62  全部辞めろよ           速報: hard cut to her face and the mic. Each glyph is a cut: a full-bleed crimson or ink
//                                 field, the glyph lands at frame height and pushes her away, and one part of the
//                                 broadcast quits (drops off the picture). The ticker stays. The 速報 band under it shows
//                                 the English only, a word on each glyph
//   85.25  (o o oo o)             the satellite delay: each echo cuts to a late copy of her and knocks one word off the band
//   85.95  アティチュードが       the flame war fills the frame: she stands small among huge reply cards at their depths.
//   86.46  感動物に届く猛毒       The fire runs card to card on the syllables; 届く reaches the tearjerker post; 猛毒 floods
//                                 the whole frame surgical green
//   87.71  損得の得の方ダケ       the market board fills the frame in perspective, she stands large in front of it. ダ:
//                                 scissors cut along break-even. ケ: the 損 half falls off, the 得 candles shoot up
//   89.14  回った                 3D BREAK #2: the 得 half of the board falls back flat onto the felt as the layout and the
//                                 roulette wheel (`_roulette.ts`) comes up out of the table in front of it, every pocket
//                                 得. In one camera move (no cut) the camera comes down low and close over the number ring,
//                                 framed so that she drops straight down onto it where she stood: she sprints against the
//                                 spin and stays at the left, the giant 得 coin of the wheel rolling after her
//   90.16  割った 割った          each 割った is an impact frame: the first cracks the frame in two, the second quarters 割
//                                 along a red cross. The wheel splits (halves, then quarters, red cut faces); she flies at
//                                 the camera, then drops onto a quarter and rides it, big at the left, as the pieces drift
//   91.41  (chop)                 her voice is chopped: the picture repeats its last 16th with it
//   92.11  (CRT off)              the picture shrinks to a white line, then a dot, and goes out
//   92.29  (beep)                 a TV test pattern with the tone
//   92.99  (UH)                   a lenny hijacks the channel; the two snares of the last beat change its face; chorus 2
//                                 opens on the same card (`testCard` in `_news.ts`)
import * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { canvasTexture, makeRT } from '@pve/engine/gl';
import { clamp01, formatClock, freeFall, lerp, rnd, smooth, springImpulse } from '@pve/engine/util';
import { glyphStart, type Line } from '@pve/engine/lyrics';
import { FONT, H, P, Plate, W, hold, label, tone } from './_print2d';
import { burst, circle, flash, grid, polyline } from '@pve/engine/draw2d';
import { LOOKS, NO_INK, rig, type Rig, type World } from './_rig3d';
import { ease, easeIO, easeIn, pose, tetoAt } from './_kit';
import { gloss, kanji, sung } from './_type2d';
import { FarRanges, type FarRange } from './_ranges';
import { CAST, WILD, express, mixPoses, type CastPose } from './_cast';
import { BEAT, barBeat } from './_time';
import { NEWS_FRAME as HER0, newsMic, newsYu, testCard, testTimes } from './_news';
import { COIN_R, COIN_W, Roulette, WHEEL } from './_roulette';
import { gait, SPRINT } from '@pve/engine/figure/gait';

/** The reporter, waist up at the right third: her x, the top of her head, and her scale before and after the push-in. */
const REP = { x: 1400, top: 300, s0: 1.6, s1: 1.8 };
/** The base of the hills on the sheet (`FarRanges`), and where each range's base sits on the screen. */
const HORIZON = 800;
const BASES = [640, 770, 905];

/** The hills of the field at dusk: the far ranges of the intro, darker toward her. */
const HILLS: FarRange[] = [
  {
    depth: 0.3, fill: 0.6, shade: 0.5, line: 0.3, tagCol: 0.92, lw: 1.8, style: 'contour',
    hills: [[-300, 260, 330, 'DIST_01'], [420, 230, 300, 'DIST_02'], [1180, 250, 350, 'DIST_03'], [1900, 240, 320, 'DIST_04'], [2600, 260, 330, 'DIST_05']],
  },
  {
    depth: 0.55, fill: 0.36, shade: 0.5, line: 0.1, tagCol: 0.88, lw: 2.1, style: 'band',
    hills: [[-100, 180, 230, 'μ-2.4'], [760, 170, 210, 'μ+0.8'], [1560, 190, 250, 'μ+2.1'], [2300, 170, 220, 'μ+3.4']],
  },
  {
    depth: 0.8, fill: 0.15, shade: 0.27, line: 0, tagCol: 0.82, lw: 2.4, style: 'hist',
    hills: [[180, 150, 150, 'VOICE_A'], [1300, 140, 130, 'VOICE_B'], [2100, 160, 170, 'VOICE_C']],
  },
];
/** The sky at dusk: bands of tone from the top down (y, how much paper shows). */
const SKY: [number, number][] = [[0, 0], [130, 0.16], [230, 0.32], [320, 0.5], [410, 0.68], [500, 0.84]];

/** The ticker: the headlines that run along the bottom. */
const HEADLINES = ['外れ値、いまだ生存', '平均値への統一 進む', 'ドリル規格外 98%', '偽、権利を取得', '感動物 品薄つづく', '外来 本日休診', '損得指数 最高値を更新'];

/** The close-ups of 全部辞めろよ, one a glyph: her feet and scale, and the side the glyph lands on (+1 right). */
const CLOSE = [
  { x: 520, y: 3000, s: 2.85, side: 1 },
  { x: 1400, y: 3260, s: 3.2, side: -1 },
  { x: 600, y: 3620, s: 3.6, side: 1 },
  { x: 1360, y: 2960, s: 2.8, side: -1 },
  { x: 560, y: 3300, s: 3.25, side: 1 },
  { x: 1380, y: 2750, s: 2.6, side: -1 },
];

/** The flame war (炎上): the reply cards round her (screen px of their centres, their depth: 1 her plane, < 1 nearer),
 *  the card each caught fire from (-1: hers) and its comment. The order is the order the fire reaches them. */
const CARDS: { x: number; y: number; z: number; from: number; txt: string }[] = [
  { x: 1150, y: 720, z: 1.25, from: -1, txt: '態度が悪い' },
  { x: 1580, y: 300, z: 0.6, from: 0, txt: '感動ポルノ乙' },
  { x: 330, y: 290, z: 0.62, from: 0, txt: 'は？泣いてないが' },
  { x: 1760, y: 560, z: 1.4, from: 1, txt: '偽善では' },
  { x: 250, y: 610, z: 0.75, from: 2, txt: '通報しました' },
  { x: 1010, y: 110, z: 1.6, from: 3, txt: '草' },
  { x: 600, y: 700, z: 1.7, from: 4, txt: '拡散希望' },
];
/** The tearjerker post the fire reaches (screen px of its centre at depth 1, its size). */
const POST = { x: 820, y: 400, w: 600, h: 430 };
/** Where she stands among the cards (feet, scale). */
const HER_FIRE = { x: 1520, y: 1000, s: 0.62 };

/** The market: the 損得 index as 30 candles of a seeded walk (open, close, high, low as a share of the chart). */
const CANDLES = (() => {
  const r = rnd(58);
  let v = 0.5;
  return Array.from({ length: 30 }, () => {
    const o = v, cl = Math.min(0.88, Math.max(0.12, o + (r() - 0.5) * 0.36));
    v = cl;
    return { o, c: cl, h: Math.max(o, cl) + 0.03 + r() * 0.08, l: Math.min(o, cl) - 0.03 - r() * 0.08 };
  });
})();
/** The v (0 top .. 1 bottom of the board) of a chart value. */
const vOf = (val: number) => 0.95 - 0.79 * val;
const EVEN = vOf(CANDLES[0]!.o);
/** Where she stands in front of the board (feet, scale): the place and size of her feet on the number ring in the
 *  still camera of the wheel shot, so she keeps both over 回った. */
const HER_MKT = { x: 426, y: 955, s: 0.806 };

/** The camera of the market board: the turn of the board about its vertical axis (rad), its distance (board units),
 *  the lens (px) and where the board's centre is on the screen. */
interface BoardCam { th: number; d: number; f: number; cx: number; cy: number }
/** Board point (u, v: 0..1 across and down the 18 x 10 board) on the screen; `lift` raises it off the face toward us. */
function bp(k: BoardCam, u: number, v: number, lift = 0): [number, number] {
  const X = (u - 0.5) * 18, Y = (0.5 - v) * 10, s = Math.sin(k.th), co = Math.cos(k.th);
  const xw = X * co + lift * s, zw = k.d + X * s - lift * co;
  return [k.cx + (k.f * xw) / zw, k.cy - (k.f * Y) / zw];
}
/** Px of one board unit at u. */
const bpx = (k: BoardCam, u: number) => k.f / (k.d + (u - 0.5) * 18 * Math.sin(k.th));
/** The path of the board box u0..u1, v0..v1 (raised by `lift`). */
function bquad(c: CanvasRenderingContext2D, k: BoardCam, u0: number, v0: number, u1: number, v1: number, lift = 0) {
  c.beginPath();
  polyline(c, [bp(k, u0, v0, lift), bp(k, u1, v0, lift), bp(k, u1, v1, lift), bp(k, u0, v1, lift)]);
  c.closePath();
}
/** The bell of the returns on the board: the point at z (-4.4 .. 4.4). */
const bellPt = (k: BoardCam, z: number) => bp(k, 0.06 + (0.88 * (z + 4.4)) / 8.8, 0.95 - 0.62 * Math.exp(-(z * z) / 2), 0.1);

/** The candles of the board up to n, raised off its face: the red ones (得, `up`) go up by `rise`; `lit` (0..1): the
 *  candles of this kind swell (wider). */
function boardCandles(c: CanvasRenderingContext2D, k: BoardCam, n: number, rise: number, up: boolean, lit: number) {
  for (let i = 0; i < n; i++) {
    const cd = CANDLES[i]!;
    if ((cd.c >= cd.o) !== up) continue;
    const u = 0.04 + (0.92 * (i + 0.5)) / CANDLES.length, hw = (0.92 / CANDLES.length) * (0.32 + 0.12 * lit);
    const dv = up ? -rise * Math.min(vOf(cd.h) - 0.13, 0.06 + 0.012 * i) : 0;
    const [wx0, wy0] = bp(k, u, vOf(cd.h) + dv, 0.25), [wx1, wy1] = bp(k, u, vOf(cd.l) + dv, 0.25);
    c.strokeStyle = P.ink; c.lineWidth = 3;
    c.beginPath(); c.moveTo(wx0, wy0); c.lineTo(wx1, wy1); c.stroke();
    const v0 = vOf(Math.max(cd.o, cd.c)) + dv, v1 = Math.max(v0 + 0.01, vOf(Math.min(cd.o, cd.c)) + dv);
    bquad(c, k, u - hw, v0, u + hw, v1); c.fillStyle = P.ink; c.fill();
    bquad(c, k, u - hw, v0, u + hw, v1, 0.45); c.fillStyle = up ? P.red : tone(0.25); c.fill(); c.stroke();
  }
}
/** The path of the bell of the returns on the board from z0 to z1. */
function bellHalf(c: CanvasRenderingContext2D, k: BoardCam, z0: number, z1: number) {
  c.beginPath();
  for (let i = 0; i <= 40; i++) { const [x, y] = bellPt(k, z0 + ((z1 - z0) * i) / 40); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
}
/** The face of the 得 half of the board: the face, the grid and the header with the 得 index after `rise`. */
function tokuFace(c: CanvasRenderingContext2D, k: BoardCam, rise: number) {
  bquad(c, k, 0, 0, 1, EVEN); c.fillStyle = tone(0.93); c.fill();
  c.beginPath();
  for (let u = 0.1; u < 0.95; u += 0.1) polyline(c, [bp(k, u, 0.1), bp(k, u, EVEN)]);
  for (const v of [0.22, 0.34]) polyline(c, [bp(k, 0, v), bp(k, 1, v)]);
  c.strokeStyle = tone(0.65); c.lineWidth = 2; c.stroke();
  bquad(c, k, 0, 0, 1, 0.1); c.fillStyle = P.ink; c.fill();
  const [tx, ty] = bp(k, 0.03, 0.078);
  label(c, 'マーケット ── 損得225', Math.round(tx), Math.round(ty), { size: Math.round(0.55 * bpx(k, 0.03)), font: 'gothic', weight: 900, color: P.paper });
  const [vx, vy] = bp(k, 0.97, 0.078);
  label(c, `得 ▲ ${(1240 + 6200 * rise).toFixed(0)}`, Math.round(vx), Math.round(vy), { size: Math.round(0.5 * bpx(k, 0.97)), font: 'mono', align: 'right', color: P.red });
}
/** Over the cut of the board: the outline of the 得 half, its red candles, the red half of the bell, 得, and μ with
 *  the break-even line. */
function tokuTop(c: CanvasRenderingContext2D, k: BoardCam, n: number, rise: number, lit: number) {
  bquad(c, k, 0, 0, 1, EVEN); c.strokeStyle = P.ink; c.lineWidth = 5; c.stroke();
  boardCandles(c, k, n, rise, true, lit);
  bellHalf(c, k, 0, 4.4); c.strokeStyle = P.red; c.lineWidth = 8; c.stroke();
  const [kx, ky] = bp(k, 0.68, 0.45);
  label(c, '得', Math.round(kx), Math.round(ky), { size: Math.round(1.8 * bpx(k, 0.68)), font: 'mincho', weight: 900, align: 'center', color: P.red });
  c.beginPath(); polyline(c, [bp(k, 0.5, 0.1), bp(k, 0.5, 0.97)]);
  c.strokeStyle = P.ink; c.lineWidth = 3; c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]);
  const [mx, my] = bp(k, 0.5, 0.14);
  label(c, 'μ', Math.round(mx + 10), Math.round(my), { size: Math.round(0.7 * bpx(k, 0.5)), font: 'mincho', weight: 900 });
}

/** The wheel shot: the spin of the wheel (rad/s: the ring under her runs toward the camera, she runs against it and
 *  stays where she is, at the left); her feet on the number ring, on the line of the first crack (m). */
const SPIN = -7.5;
const HER_RING: [number, number, number] = [2.22, WHEEL.BASE + WHEEL.RING_Y, 0];
/** The pieces of the stock picture at 回った: columns and rows; how far in front of the camera (m) they cover the
 *  frame at the cut (nearer than any part of the wheel), and how far back they go as they break (just behind her, so
 *  they are her size), each one keeping its place on the picture while it moves back along the camera's rays. */
const SHARD_COLS = 5, SHARD_ROWS = 4, SHARD_D = 1.2, SHARD_FAR = 3.2;
/** The scale of the rigged 得 coin that rolls after her. */
const COIN_S = 2.2;

/** A piece of the stock picture: its column and row, when it starts to go (s after 回った), how fast the spin sweeps
 *  it round the wheel's axis (rad/s²), how fast it tips (rad/s²), and its turns (rad/s). */
interface Shard { m: THREE.Mesh; i: number; j: number; delay: number; sweep: number; topple: number; yaw: number; roll: number }

/** A piece of the broadcast that drops off the picture when it quits at q: its y offset and its turn at t. */
function dropAt(q: number, t: number, turn: number): { dy: number; rot: number } {
  if (t < q) return { dy: 0, rot: 0 };
  const u = t - q;
  return { dy: freeFall(u, 5200, 260), rot: turn * u * 3 };
}

/** A piece that slides cleanly into place at `land` (no wild tumbling, crisp broadcast snap). */
function snapIn(land: number, t: number, fromY: number): { dy: number; rot: number } {
  if (t >= land) return { dy: 0, rot: 0 };
  const u = clamp01(1 - (land - t) / 0.22);
  return { dy: lerp(fromY, 0, ease(u)), rot: 0 };
}

/** A value that steps on the beat grid from t0: vals[k] on beat k (looped), eased over 0.1 s into each beat. */
function onBeats(th: number, t0: number, vals: readonly number[]): number {
  const b = (th - t0) / BEAT, k = Math.floor(b), u = smooth(((b - k) * BEAT) / 0.1);
  const at = (i: number) => vals[((i % vals.length) + vals.length) % vals.length]!;
  return lerp(at(k - 1), at(k), u);
}

/** A flame (three tongues, red with an ink edge) standing on (x, y), `s` px high, flickering at 12 fps. */
function flame(c: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number, th: number) {
  const r = rnd(seed * 31 + Math.floor(th * 12));
  c.lineWidth = Math.max(3, Math.round(s / 30));
  for (const [dx, k] of [[-0.32, 0.68], [0.32, 0.74], [0, 1]] as const) {
    const h = s * k * (0.85 + 0.3 * r()), w = s * 0.3 * k, bx = x + dx * s * 0.5;
    c.beginPath();
    c.moveTo(bx - w, y);
    c.quadraticCurveTo(bx - w * 1.15, y - h * 0.55, bx + (r() - 0.5) * w, y - h);
    c.quadraticCurveTo(bx + w * 1.15, y - h * 0.55, bx + w, y);
    c.closePath();
    c.fillStyle = P.red; c.fill();
    c.strokeStyle = P.ink; c.stroke();
  }
}

/** Focus lines out of (x, y) over the whole frame, in one path: `k` scales their width, new on each 12 fps step. */
function rays(c: CanvasRenderingContext2D, x: number, y: number, th: number, color: string, k: number, seed: number) {
  const r = rnd(seed * 97 + Math.floor(th * 12));
  c.beginPath();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + r() * 0.12, w = (0.012 + 0.03 * r()) * k, r0 = 300 + 240 * r();
    c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    c.lineTo(x + Math.cos(a - w) * 2400, y + Math.sin(a - w) * 2400);
    c.lineTo(x + Math.cos(a + w) * 2400, y + Math.sin(a + w) * 2400);
    c.closePath();
  }
  c.fillStyle = color; c.fill();
}

/** A campaign arrow of a battle map from a to b, drawn to p (0..1) of its way: a crimson body that widens from the tail
 *  to the head (w px wide there), bent to one side by `bend` (a share of its length), with an ink edge. */
function warArrow(c: CanvasRenderingContext2D, a: [number, number], b: [number, number], p: number, bend: number, w: number) {
  if (p <= 0) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const mx = (a[0] + b[0]) / 2 - dy * bend, my = (a[1] + b[1]) / 2 + dx * bend;
  const at = (s: number): [number, number] => {
    const u = 1 - s;
    return [u * u * a[0] + 2 * u * s * mx + s * s * b[0], u * u * a[1] + 2 * u * s * my + s * s * b[1]];
  };
  const dir = (s: number): [number, number] => {
    const [x0, y0] = at(s), [x1, y1] = at(s + 0.01), d = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [(x1 - x0) / d, (y1 - y0) / d];
  };
  // the head stops short of b by its own length, so its tip touches the target
  const hl = w * 1.5, end = p * Math.max(0.2, 1 - hl / len), n = 20, left: [number, number][] = [], right: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const s = (end * i) / n, [x, y] = at(s), [tx, ty] = dir(s), hw = (w / 2) * (0.35 + 0.65 * (i / n));
    left.push([x - ty * hw, y + tx * hw]);
    right.push([x + ty * hw, y - tx * hw]);
  }
  const [ex, ey] = at(end), [tx, ty] = dir(end), hw = w * 1.1;
  c.beginPath();
  polyline(c, left);
  c.lineTo(ex - ty * hw, ey + tx * hw);
  c.lineTo(ex + tx * hl, ey + ty * hl);
  c.lineTo(ex + ty * hw, ey - tx * hw);
  for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i]![0], right[i]![1]);
  c.closePath();
  c.fillStyle = P.red; c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 5; c.lineJoin = 'miter'; c.stroke();
}

/** The times of the plate (s): the set, the lines and their glyphs, the break and the card. */
interface Times {
  bug: number; rise: number; pull: number; clock: number; ticker: number; rew: number; quit: number[];
  weather: number; reach: number; poison: number; doku: number;
  market: number; son: number; toku: number; cut: number; fall: number;
  turn: number; half: number; quarter: number; chop: number; crt: number; bow: number; card: number;
}

export default class Verse2 extends Plate {
  private r!: Rig;
  private w!: World;
  private rt3d = this.own(makeRT(W, H));
  private hills!: FarRanges;
  /** The roulette wheel of 回った 割った 割った (`_roulette.ts`). */
  private wheel!: Roulette;
  private v3 = new THREE.Vector3();
  /** The echoes of 全部辞めろよ (o o oo o). */
  private echo: number[] = [];
  /** The syllables the fire runs on (アティチュードが感動物に, before 届). */
  private fire: number[] = [];
  /** The times of the plate. */
  private T!: Times;
  /** The pieces of the stock picture that fall back through the wheel world at 回った. */
  private shards: Shard[] = [];
  private m4 = new THREE.Matrix4();
  private q4 = new THREE.Quaternion();
  private e4 = new THREE.Euler();
  private p4 = new THREE.Vector3();
  private s4 = new THREE.Vector3();
  private orbit = new THREE.Matrix4();

  protected override async setup() {
    this.r = await rig(this.ctx);
    const w = (this.w = this.r.world());
    w.look = { ...LOOKS.theater, bg: [0.02, 0.02, 0.025], fog: null };
    w.cam.fov = 34;
    w.cam.updateProjectionMatrix();
    this.hills = new FarRanges(this.p.renderer, HILLS, HORIZON);
    for (const wd of this.L[31]!.words.slice(3)) {
      if (wd.syl?.length) for (const s of wd.syl) this.echo.push(s[0]);
      else this.echo.push(wd.start);
    }
    const reach = glyphStart(this.L[33]!, '届');
    for (const l of [this.L[32]!, this.L[33]!]) {
      for (const wd of l.words) for (const s of wd.syl?.length ? wd.syl.map((q) => q[0]) : [wd.start]) if (s < reach - 0.02) this.fire.push(s);
    }
    const a = this.ctx.audio, L = this.L, b = barBeat(a), e0 = this.echo[0]!;
    const T: Times = (this.T = {
      bug: b(58, 2), rise: b(58, 2), pull: b(58, 3.5), clock: b(59, 1.5), ticker: b(59, 3), rew: b(61, 1),
      quit: L[31]!.written!.units.map((u) => u.start).filter((s) => s < e0 - 0.01),
      weather: L[32]!.start, reach: glyphStart(L[33]!, '届'), poison: glyphStart(L[33]!, '猛'), doku: glyphStart(L[33]!, '毒'),
      market: L[34]!.start, son: glyphStart(L[34]!, '損'), toku: glyphStart(L[34]!, '得'), cut: glyphStart(L[34]!, 'ダ'), fall: glyphStart(L[34]!, 'ケ'),
      turn: L[35]!.start, half: L[36]!.start, quarter: L[37]!.start, chop: b(65, 3), crt: b(66, 1), ...testTimes(a),
    });

    // the roulette wheel (`_roulette.ts`); its layout is the 得 half of the market board as it stands at 回った
    const TW = 2048, TH = Math.round(((TW * 10) / 18) * EVEN);
    const layout = canvasTexture(TW, TH, (c) => {
      const k: BoardCam = { th: 0, d: 100, f: (100 * TW) / 18, cx: TW / 2, cy: (TW * 10) / 36 };
      tokuFace(c, k, 1);
      tokuTop(c, k, CANDLES.length, 1, 0);
    }, { anisotropy: 8 });
    this.wheel = new Roulette(this.r, w, layout, TH / TW);
    // the stock picture as it stands at 回った (without her), in pieces in the wheel world (`placeShards`)
    const board = new THREE.MeshBasicMaterial({ map: canvasTexture(W, H, (c) => this.marketBoard(c, T.turn - 1e-3, T, false)), side: THREE.DoubleSide });
    const r = rnd(77);
    for (let j = 0; j < SHARD_ROWS; j++) for (let i = 0; i < SHARD_COLS; i++) {
      const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), uv = geo.attributes.uv!;
      for (let n = 0; n < uv.count; n++) uv.setXY(n, (i + uv.getX(n)) / SHARD_COLS, 1 - (j + 1 - uv.getY(n)) / SHARD_ROWS);
      const m = new THREE.Mesh(geo, board);
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
      m.layers.enable(NO_INK);
      w.scene.add(m);
      this.shards.push({ m, i, j, delay: 0.05 * r() + 0.02 * j, sweep: 7 + 6 * r(), topple: 2 + 4 * r(), yaw: (r() - 0.5) * 2.4, roll: (r() - 0.5) * 3 });
    }
    // warm the wheel at load: every part in view once (programs, textures, the text pass), so 回った does not hitch
    this.wheel.place({ rise: 0, spin: 0, half: 0.6, quarter: 0.6, lift: 0, tilt: 0.1, table: 0.4, tableTilt: 0.03, fold: 0.5, rim: 0, roll: 0, waves: [0.3, 0.3] });
    w.aim({ x: 5, y: 10, z: 10 }, { x: 0, y: 0, z: -1 });
    this.r.warm(w);
    this.r.draw(w, this.rt3d);
  }

  /** The pieces of the stock picture at t: at 回った they cover the frame on a plane SHARD_D in front of the still
   *  camera; then each one is swept round the wheel's axis (along the orbit, away from the camera, past her and the
   *  coin), and it drops, tips and turns as it goes. */
  private placeShards(t: number, tTurn: number) {
    const cam = this.w.cam, a = t - tTurn, on = a >= 0 && a < 1.2;
    const hd = 2 * SHARD_D * Math.tan((cam.fov * Math.PI) / 360), wd = hd * cam.aspect;
    for (const s of this.shards) {
      s.m.visible = on;
      if (!on) continue;
      const age = Math.max(0, a - s.delay), k = lerp(1, SHARD_FAR / SHARD_D, ease(clamp01(age / 0.3)));
      this.m4.compose(
        this.p4.set((-0.5 + (s.i + 0.5) / SHARD_COLS) * wd * k, ((0.5 - (s.j + 1) / SHARD_ROWS) * hd - 1.2 * age * age) * k, -SHARD_D * k),
        this.q4.setFromEuler(this.e4.set(-0.5 * s.topple * age * age, s.yaw * age, s.roll * age)),
        this.s4.set((k * wd) / SHARD_COLS, (k * hd) / SHARD_ROWS, 1),
      );
      this.orbit.makeRotationY(-Math.sign(SPIN) * 0.5 * s.sweep * age * age);
      s.m.matrix.multiplyMatrices(cam.matrixWorld, this.m4).premultiply(this.orbit);
      s.m.matrixWorldNeedsUpdate = true;
    }
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const T = this.T;
    const in3d = t >= T.turn && t < T.bow;

    if (!in3d) {
      c.fillStyle = P.paper;
      c.fillRect(0, 0, W, H);
    }
    if (t < T.quit[0]!) this.field(c, t, T);
    else if (t < T.weather) this.quitShot(c, t, T);
    else if (t < T.market) this.flameWar(c, t, T);
    else if (t < T.turn) this.marketBoard(c, t, T);
    else if (t < T.bow) {
      // b65.3: her voice is chopped; the picture repeats its last 16th four times with it
      const q = BEAT / 4, tw = t >= T.chop && t < T.chop + 4 * q ? T.chop - q + ((t - T.chop) % q) : t;
      this.wheelBreak(c, tw, T);
    } else testCard(c, t, T.bow, T.card);

    // the broadcast over the picture: ticker, logo, clock (the parts that quit fall over the ticker)
    this.chrome(c, t, T);
    // the words that the echoes of 全部辞めろよ knock off the 速報 band fall over the ticker
    if (t >= T.quit[0]! && t < T.weather) this.quitWords(c, t, T, true);
    // the sound runs backward from bar 58 to the end of bar 60: the REW display (the tracking bands run behind her)
    if (t < T.rew + 0.5) this.rewindOsd(c, t, T);
    // b66.1: the CRT turns off
    if (t >= T.crt && t < T.bow) crtOff(c, t - T.crt);
    this.p.print(out, t, in3d ? { under: this.rt3d.texture } : {});
    return NO_FILM_POST;
  }

  // ---------- Teto ----------

  /** Her pose at u: the reporter with the mic (it popped into her hand at the end of the interlude), and her acts. */
  private tetoPose(u: number, T: Times, sync: boolean): CastPose {
    const a = this.ctx.audio, th = hold(u, 24);
    const t0 = this.ctx.start, quit = T.quit, e0 = this.echo[0]!;
    const tWeather = T.weather, tPoison = T.poison, tMarket = T.market, tTurn = T.turn;
    // the interlude poses her with no voice; the singing face comes in over the first beat
    const base = pose(a, u, 'idle', { ...express(WILD), vocal: 0.6 * smooth((u - t0) / BEAT) }, sync ? this.ctx.lyrics : undefined);
    let p: CastPose = newsMic(base, th);

    // 1. The reporter (81.15 .. 83.55): deadpan-chipper, she turns and gestures with the free hand on every beat
    const repIn = smooth((th - (T.rise + 0.05)) / 0.25) * (1 - smooth((th - (quit[0]! - 0.12)) / 0.16));
    if (repIn > 0) {
      const nod = [T.pull, T.clock, T.ticker].reduce((v, q) => v + (th >= q ? springImpulse(th - q, 8, 0.4) : 0), 0);
      const rep: CastPose = {
        ...p, yaw: onBeats(th, t0, [0.14, -0.08, 0.24, 0.02]), body: -0.04, head: onBeats(th, t0, [0.06, -0.06, 0.1, -0.02]),
        headPitch: 0.04 + 0.08 * nod, look: [onBeats(th, t0, [-0.08, 0.1, -0.2, 0]), -0.02],
        armL: onBeats(th, t0, [0.38, 0.75, 0.3, 0.95]), elbowL: onBeats(th, t0, [0.68, 1.1, 0.5, 0.85]), flexL: 0.42, wristL: -0.1,
        handL: 'open', browLift: 0.28, mouthForm: 0.45, squint: 0.16, drillMood: 0.25 + 0.2 * nod,
      };
      p = mixPoses([[p, 1 - repIn], [rep, repIn]]);
    }

    // 2. 全部辞めろよ (83.62 .. 85.20): fed-up meltdown, a chop on every glyph, turned to the side of each glyph
    const chopW = smooth((th - (quit[0]! - 0.12)) / 0.14) * (1 - smooth((th - (e0 - 0.06)) / 0.14));
    if (chopW > 0) {
      const chop = quit.reduce((v, q) => v + (th >= q ? springImpulse(th - q, 9, 0.35) : 0), 0);
      const gi = Math.max(0, quit.filter((q) => th >= q).length - 1), side = CLOSE[Math.min(gi, CLOSE.length - 1)]!.side;
      const mad: CastPose = {
        ...p, yaw: -0.16 * side, lean: 0.08, pitch: 0.07, twist: -0.1 * side - 0.1 * chop, headPitch: 0.08, head: -0.06 * side,
        look: [0.5 * side, 0],
        armL: 1.05 + 0.45 * chop, elbowL: 0.85 - 0.65 * chop, flexL: 0.9, armFwdL: 0.4, wristL: -0.2 + 0.38 * chop, handL: 'flat',
        shrug: 0.2 + 0.35 * chop, browTilt: -0.85, browLift: -0.2, eyes: 'wide', pupil: 0.74, mouthForm: -0.65, drillMood: 0.65,
      };
      p = mixPoses([[p, 1 - chopW], [mad, chopW]]);
    }

    // 3. Satellite-delay echoes (o o oo o, 85.20 .. 85.95): a deadpan, confused pause after the rage
    const echoW = smooth((th - (e0 - 0.06)) / 0.12) * (1 - smooth((th - tWeather) / 0.14));
    if (echoW > 0) {
      const conf: CastPose = {
        ...p, yaw: onBeats(th, t0, [0.04, -0.1]), head: onBeats(th, t0, [-0.1, 0.12]), headPitch: 0.04, look: [0.15, -0.05],
        armL: 0.25, elbowL: 0.45, flexL: 0.3, handL: 'open',
        eyes: 'half', browTilt: 0.35, browLift: 0.1, mouthForm: -0.2, sweat: 0.5, drillMood: -0.25,
      };
      p = mixPoses([[p, 1 - echoW], [conf, echoW]]);
    }

    // 4. Flame war (85.95 .. 87.71): smug, she turns and points at a new card on every beat, recoils on 猛毒
    const fwW = smooth((th - tWeather) / 0.18) * (1 - smooth((th - tMarket) / 0.16));
    if (fwW > 0) {
      const surge = [this.L[33]!.start, glyphStart(this.L[33]!, '物'), T.reach].reduce((v, q) => v + (th >= q ? springImpulse(th - q, 8, 0.35) : 0), 0);
      const present: CastPose = {
        ...p, yaw: onBeats(th, tWeather, [0.34, -0.3, 0.42, -0.12]), twist: onBeats(th, tWeather, [0.14, -0.12, 0.2, 0]), headYaw: 0.08,
        head: -0.04, look: [onBeats(th, tWeather, [0.85, -0.7, 0.6, -0.3]), onBeats(th, tWeather, [-0.05, -0.4, -0.2, -0.5])],
        armL: onBeats(th, tWeather, [1.02, 1.5, 0.85, 1.7]) + 0.16 * surge, elbowL: 0.26, flexL: 0.34, armFwdL: 0.34, handL: 'point',
        eyes: 'half', browTilt: 0.28, browLift: 0.22, mouthForm: 0.38, drillMood: 0.3 + 0.2 * surge,
      };
      p = mixPoses([[p, 1 - fwW], [present, fwW]]);
      // 猛毒 recoil: pull back, wince, defensive left hand
      const sickW = smooth((th - tPoison) / 0.08) * (1 - smooth((th - tMarket) / 0.12));
      if (sickW > 0) {
        const recoil = springImpulse(th - tPoison, 8, 0.38);
        const sickPose: CastPose = {
          ...p, yaw: 0.1, body: -0.1, pitch: -0.08, headPitch: -0.08, shrug: 0.55 + 0.3 * recoil,
          armL: 0.22, elbowL: 1.65, flexL: 1.15, handL: 'spread',
          eyes: 'wince', browTilt: -0.75, mouthForm: -0.7, sweat: 0.9, drillMood: -0.5,
        };
        p = mixPoses([[p, 1 - sickW], [sickPose, sickW]]);
      }
    }

    // 5. Market board (87.71 .. 89.14): smug analyst, a new turn on every beat, then a scissors snip (peace hand) on ダケ
    const mktW = smooth((th - tMarket) / 0.16) * (1 - smooth((th - tTurn) / 0.16));
    if (mktW > 0) {
      const snipW = smooth((th - T.cut) / 0.08);
      const snipPop = th >= T.fall ? springImpulse(th - T.fall, 9, 0.35) : 0;
      const mkt: CastPose = {
        ...p, yaw: onBeats(th, tMarket, [0.32, 0.1, 0.42, 0.18]), twist: 0.12, head: onBeats(th, tMarket, [-0.06, 0.08, -0.1, 0.04]) + 0.1 * snipW,
        look: [0.82, -0.06],
        armL: lerp(onBeats(th, tMarket, [0.95, 1.3, 0.8, 1.15]), 0.58 - 0.18 * snipPop, snipW), elbowL: lerp(0.32, 0.65, snipW), flexL: 0.32, armFwdL: 0.32,
        handL: snipW > 0.35 ? 'peace' : 'point',
        eyes: snipW > 0.5 ? 'happy' : 'open', squint: 0.28, browLift: 0.35, mouthForm: 0.58, blush: snipW > 0.5, drillMood: 0.35,
      };
      p = mixPoses([[p, 1 - mktW], [mkt, mktW]]);
    }

    if (th < tTurn) return p;

    // 6. 回った: she sprints on the ring at the camera against the spin, a stride a beat, the mic still at her chin, and
    // looks back at the coin behind her. 割った throws her at the camera; she flinches on each 割った
    const half = T.half, quarter = T.quarter;
    const runW = smooth((th - tTurn) / 0.08) * (1 - smooth((th - half) / 0.05));
    if (runW > 0) {
      const g = gait(CAST.body.prop, (th - tTurn) / BEAT, SPRINT);
      const run: CastPose = {
        ...p, ...g, armR: p.armR, armFwdR: p.armFwdR, flexR: p.flexR, elbowR: p.elbowR,
        yaw: 0.35, headYaw: onBeats(th, tTurn, [-0.1, -0.35]), look: [onBeats(th, tTurn, [-0.3, -0.85]), -0.05], eyes: 'wide', pupil: 0.8, browTilt: -0.55, browLift: 0.2,
        sweat: 0.6, drillMood: 0.8, handL: 'fist',
      };
      p = mixPoses([[p, 1 - runW], [run, runW]]);
    }
    const jolt = [half, quarter].reduce((v, x) => v + (th >= x ? springImpulse(th - x, 9, 0.32) : 0), 0);
    const flinch = (th >= half && th < half + 0.18) || (th >= quarter && th < quarter + 0.18);
    const upW = smooth((th - half) / 0.06);
    const up: CastPose = {
      ...p, yaw: onBeats(th, tTurn, [0.3, 0.18, 0.36, 0.22]), pitch: -0.06, headPitch: -0.25, look: [0.75, -0.75],
      armL: 0.45 + 0.18 * jolt, elbowL: 1.18, flexL: 0.88, handL: 'spread',
      eyes: flinch ? 'wince' : 'wide', pupil: flinch ? 0.8 : 0.68, browLift: 0.75, mouth: 'o',
      shrug: 0.12 + 0.5 * jolt, sweat: th >= half ? 0.75 : 0, drillMood: 0.75,
    };
    p = mixPoses([[p, 1 - upW], [up, upW]]);

    return p;
  }

  /** Draw her at frame time t at (x, y, s) of the sheet. */
  private teto(c: CanvasRenderingContext2D, t: number, x: number, y: number, s: number, T: Times) {
    tetoAt(c, t, Math.round(x), Math.round(y), s, (u) => this.tetoPose(u, T, u === t));
  }

  // ---------- 1. the field: the hills at dusk, the backdrop, the reporter ----------

  private field(c: CanvasRenderingContext2D, t: number, T: Times) {
    const L = this.L, th = hold(t, 24), t0 = this.ctx.start;
    // the push-in of the crew from the first chord to the cut, and its slow pan
    const push = easeIO((t - T.rise) / (T.quit[0]! - T.rise)), pan = (t - t0) * 30;
    // the sky at dusk, and the red sun low behind the far range: only its top peeks over the hills
    SKY.forEach(([y, v], i) => {
      c.fillStyle = tone(v);
      c.fillRect(0, y, W, (SKY[i + 1]?.[0] ?? H) - y);
    });
    c.save();
    c.beginPath(); c.rect(0, 0, W, Math.round(540 + (BASES[0]! - 540) * (1 + 0.2 * HILLS[0]!.depth * push))); c.clip();
    circle(c, Math.round(520 - pan * 0.15), Math.round(560 - 30 * push), Math.round(250 * (1 + 0.06 * push)));
    c.fillStyle = P.red; c.fill();
    c.restore();
    // birds over the hills
    c.strokeStyle = P.paper; c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const bx = ((((1900 + i * 380 - (t - t0) * (40 + 8 * i)) % 2200) + 2200) % 2200) - 140, by = 180 + 70 * Math.sin(i * 1.7);
      const up = Math.floor(th * 8 + i) % 2 ? -12 : 4;
      c.moveTo(bx - 18, by + up); c.lineTo(bx, by); c.lineTo(bx + 18, by + up);
    }
    c.stroke();
    // the hills: each range at its depth, pushed in and panned by its parallax
    this.hills.draw(this.p, HILLS.map((R, i) => {
      const kp = 1 + 0.2 * R.depth * push;
      return { kp, fx: 960 + pan * R.depth, fy: HORIZON - (BASES[i]! - 540) };
    }));
    // the near ground: it scales with the push as the nearest range
    const kG = 1 + 0.2 * push;
    c.save();
    c.translate(960, 540); c.scale(kG, kG); c.translate(-960 - pan, -540);
    const gy = (x: number) => 930 - 0.00004 * (x - 1100) * (x - 1100);
    c.fillStyle = tone(0.55);
    c.beginPath();
    c.moveTo(-400, H + 200);
    for (let x = -400; x <= W + 600; x += 80) c.lineTo(x, gy(x));
    c.lineTo(W + 600, H + 200);
    c.closePath(); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 4; c.stroke();
    // the survey flag at μ
    const fx = 1700;
    c.strokeStyle = P.ink; c.lineWidth = 5;
    c.beginPath(); c.moveTo(fx, gy(fx)); c.lineTo(fx, gy(fx) - 220); c.stroke();
    c.fillStyle = P.red; c.beginPath(); c.moveTo(fx, gy(fx) - 220); c.lineTo(fx + 100, gy(fx) - 188); c.lineTo(fx, gy(fx) - 156); c.closePath(); c.fill();
    label(c, 'μ', fx + 18, gy(fx) - 176, { size: 34, font: 'mincho', weight: 900, color: P.paper });
    c.restore();
    // the paper backdrop: it rolls up on the first chord
    const edge = Math.round(H * (1 - easeIO((t - T.rise) / (T.pull + 0.3 - T.rise))));
    if (edge > 0) {
      c.fillStyle = P.paper; c.fillRect(0, 0, W, edge);
      c.fillStyle = P.ink; c.fillRect(0, edge - 6, W, 6);
    }
    // her: from the framing of the interlude to the reporter waist up on the chords of bar 58 .. 59, then the push-in
    const k = easeIO((t - T.pull) / (T.clock - T.pull + 0.2));
    const s = lerp(HER0.s, lerp(REP.s0, REP.s1, push), k);
    this.tracking(c, t, T);
    this.teto(c, t, lerp(HER0.x, REP.x, k), lerp(HER0.y, REP.top + s * 1000, k), s, T);
    // the ユ！ of the interlude stays where it was over the cut, then slides off to the left before the set builds
    const yuGo = T.rise + 0.3;
    if (t < yuGo) newsYu(c, th, easeIn((t - t0) / (yuGo - t0)));
    // the name super slides in on the bar 58.3.5 chord
    if (t >= T.pull - 0.22) this.lowerThird(c, t, L[30]!, 110, snapIn(T.pull, t, 260), '重音テト ／ 現地リポーター（自称ドクター）');
  }

  /** The tracking bands of the rewind (bars 58 .. 60, the sound runs backward): they roll up the picture behind her
   *  and stop at the end of bar 60. */
  private tracking(c: CanvasRenderingContext2D, t: number, T: Times) {
    const th = hold(t, 24), t0 = this.ctx.start, fade = 1 - smooth((t - T.rew + 0.15) / 0.15);
    if (fade > 0) for (let k = 0; k < 3; k++) {
      const y = Math.round(H - ((((th - t0) * 1300 + k * 390) % (H + 160)) - 80));
      const r = rnd(Math.floor(th * 24) * 7 + k);
      c.fillStyle = P.ink; c.fillRect(0, y, W, Math.round(8 * fade));
      for (let j = 0; j < 9; j++) {
        const jx = Math.round(r() * W), jw = Math.round(40 + r() * 180);
        c.fillStyle = j % 2 ? P.paper : tone(0.5);
        c.fillRect(jx, y + 10 + Math.round(r() * 14), jw, 3);
      }
    }
  }

  /** The REW display of the rewind: ◀◀ REW with a counter that runs back to zero at the end of bar 60, then ▶ PLAY. */
  private rewindOsd(c: CanvasRenderingContext2D, t: number, T: Times) {
    const th = hold(t, 24);
    c.fillStyle = P.ink; c.fillRect(1560, 256, 300, 104);
    if (th >= T.rew) {
      label(c, '▶ PLAY', 1580, 324, { size: 52, font: 'mono', color: P.paper });
      return;
    }
    if (Math.floor(th * 4) % 2 === 0) label(c, '◀◀ REW', 1580, 304, { size: 52, font: 'mono', color: P.paper });
    const back = Math.max(0, (T.rew - th) * 1.7);
    label(c, `00:00:${back.toFixed(2).padStart(5, '0')}`, 1580, 344, { size: 30, font: 'mono', color: tone(0.75) });
  }

  /** The lower third at x0: a white panel with a red tab, a small name line, the sung line and its English under it. */
  private lowerThird(c: CanvasRenderingContext2D, t: number, L: Line, x0: number, drop = { dy: 0, rot: 0 }, name?: string) {
    const th = hold(t, 24), into = ease((th - L.start + 0.25) / 0.2);
    const x = Math.round(lerp(-1300, x0, into)), y = 812 + Math.round(drop.dy), h = 176;
    c.save();
    c.translate(x + 600, y + 88); c.rotate(drop.rot); c.translate(-x - 600, -y - 88);
    c.fillStyle = P.ink; c.fillRect(x + 10, y + 10, 1200, h);
    c.fillStyle = P.paper; c.fillRect(x, y, 1200, h);
    c.fillStyle = P.red; c.fillRect(x, y, 24, h);
    c.strokeStyle = P.ink; c.lineWidth = 4; c.strokeRect(x, y, 1200, h);
    if (name) {
      c.fillStyle = P.ink; c.fillRect(x + 24, y - 44, 640, 44);
      label(c, name, x + 40, y - 13, { size: 26, font: 'gothic', weight: 900, color: P.paper });
    }
    sung(c, L, t, x + 60, y + 100, { size: 76, font: 'gothic', en: false });
    gloss(c, L, t, x + 62, y + 154, { size: 38, face: 'gothic', color: P.ink });
    c.restore();
  }

  // ---------- 2. 全部辞めろよ: the close-ups, then the echoes ----------

  /**
   * 速報: each glyph cuts to a new close-up of her face and the mic on a full-bleed field (crimson, ink, in turn) and
   * lands at frame height on the other side, pushing her away. The 速報 band under it shows the English only (the glyph
   * is on the picture), a word on each glyph. The echoes cut to a late copy of her and knock the words off one by one.
   */
  private quitShot(c: CanvasRenderingContext2D, t: number, T: Times) {
    const th = hold(t, 24), Q = T.quit, L = this.L[31]!, units = L.written!.units;
    const gi = Math.max(0, Q.filter((q) => th >= q).length - 1), age = th - Q[gi]!;
    const echo = t >= this.echo[0]! - 0.04;
    const eHit = echo ? this.echo.findIndex((e) => th >= e && th < e + 0.12) : -1;
    const f = CLOSE[Math.min(gi, CLOSE.length - 1)]!;
    const red = gi % 2 === 0;
    c.fillStyle = red && !echo ? P.red : P.ink; c.fillRect(0, 0, W, H);
    const gx = f.side > 0 ? 1390 : 530, gy = 500;
    if (echo) {
      // the echoes: a split screen of the live picture and its late copy (0.28 s behind); each echo swaps the halves
      const flip = (this.echo.filter((e) => th >= e).length % 2) * 2 - 1, lx = flip > 0 ? 0 : W / 2;
      c.fillStyle = P.red; c.fillRect(lx, 0, W / 2, H);
      c.save(); c.beginPath(); c.rect(lx, 0, W / 2, H); c.clip();
      rays(c, lx + W / 4, 420, th, P.ink, eHit >= 0 ? 1.2 : 0.5, 10 + Math.max(0, eHit));
      c.restore();
      c.fillStyle = P.ink; c.fillRect(W / 2 - 6, 0, 12, H);
      this.tracking(c, t, T);
      this.teto(c, hold(t - 0.28, 8), lx + W / 4, 3500, 3.4, T);
      this.teto(c, hold(t, 8), W / 2 - lx + W / 4, 3000, 2.8, T);
    } else {
      rays(c, gx, gy, th, red ? P.ink : tone(0.24), age < 0.2 ? 1.6 : 0.6, gi);
      this.tracking(c, t, T);
      // her, pushed away from the glyph as it lands
      this.teto(c, t, f.x - f.side * 80 * springImpulse(age, 8, 0.35), f.y, f.s, T);
    }
    // the glyph at frame height: it lands big, with a star behind it
    if (!echo) {
      const size = 860, k = 1 + 0.45 * (1 - ease(age / 0.09));
      flash(c, gx, gy, age, 0.14, 240, 420, { n: 12, inner: 0.45, seed: gi + 3, fill: P.paper, edge: P.ink });
      kanji(c, units[gi]!.glyph, gx, Math.round(gy + 0.36 * size * k), Math.round(size * k), { color: red ? P.ink : P.red, shade: P.paper, depth: 24, font: 'gothic' });
    }
    // the 速報 band: the English, a word on each glyph; in the echoes each echo knocks a word off it
    c.fillStyle = P.ink; c.fillRect(0, 880, W, 130);
    c.fillStyle = P.red; c.fillRect(0, 880, 230, 130);
    label(c, '速報', 115, 968, { size: 66, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    this.quitWords(c, t, T, false);
    if (echo) {
      c.fillStyle = P.ink; c.fillRect(1240, 150, 600, 100);
      c.fillStyle = P.red; c.fillRect(1240, 150, 18, 100);
      label(c, '※ 音声が遅れております', 1280, 196, { size: 34, font: 'gothic', weight: 900, color: P.paper });
      label(c, `SIGNAL DELAY ${(0.3 + 0.04 * (eHit >= 0 ? 1 : 0)).toFixed(2)} s`, 1280, 232, { size: 22, font: 'mono', color: tone(0.75) });
    }
  }

  /** The English words of the 速報 band of 全部辞めろよ: the ones in place (`falling` false) or the ones that an echo
   *  knocked off (`falling` true; the plate draws them after the ticker, so they fall over it). */
  private quitWords(c: CanvasRenderingContext2D, t: number, T: Times, falling: boolean) {
    const th = hold(t, 24), Q = T.quit, L = this.L[31]!, echo = t >= this.echo[0]! - 0.04;
    const words = (L.written?.en ?? '').split(/\s+/).filter(Boolean), nW = words.length, nE = this.echo.length;
    c.font = `900 62px ${FONT.gothic}`;
    let wx = 280;
    words.forEach((wd, j) => {
      const span = c.measureText(`${wd} `).width, x = wx;
      wx += span;
      if (th < Q[Math.min(Q.length - 1, Math.floor((j * Q.length) / nW))]!) return;
      const d = echo ? dropAt(this.echo[Math.min(nE - 1, Math.floor((j * nE) / nW))]!, t, j % 2 ? 0.6 : -0.5) : { dy: 0, rot: 0 };
      if (d.dy > H || (d.dy !== 0 || d.rot !== 0) !== falling) return;
      c.save();
      c.translate(Math.round(x + span / 2), Math.round(946 + d.dy)); c.rotate(d.rot);
      label(c, wd, 0, 22, { size: 62, font: 'gothic', weight: 900, align: 'center', color: P.paper });
      c.restore();
    });
  }

  // ---------- 3. the flame war ----------

  /**
   * The flame war (炎上): her attitude is the first card. The fire runs card to card on the syllables of
   * アティチュードが感動物に and reaches the tearjerker post on 届く; 猛毒 floods the whole frame green.
   */
  private flameWar(c: CanvasRenderingContext2D, t: number, T: Times) {
    const th = hold(t, 24), t0 = T.weather, reach = T.reach, poison = T.poison;
    const u = clamp01((t - t0) / (T.market - t0)), zoom = 1 + 0.08 * u, drift = -110 * u;
    const lit = (i: number) => this.fire[Math.min(i, this.fire.length - 1)] ?? t0;
    const at = (x: number, y: number, z: number): [number, number] => [960 + (x - 960) * zoom + drift / z, 540 + (y - 540) * zoom];
    c.fillStyle = tone(0.3); c.fillRect(0, 0, W, H);
    grid(c, Math.round(drift * 0.4) % 80 - 80, 0, W + 160, H, 80, { major: 4, color: tone(0.42) });
    const far = CARDS.map((_, i) => i).filter((i) => CARDS[i]!.z >= 1).sort((p, q) => CARDS[q]!.z - CARDS[p]!.z);
    const near = CARDS.map((_, i) => i).filter((i) => CARDS[i]!.z < 1).sort((p, q) => CARDS[q]!.z - CARDS[p]!.z);
    for (const i of far) this.card(c, i, at, zoom, lit(i), th);
    // the post: reached on 届く
    const [px, py] = at(POST.x, POST.y, 1);
    this.post(c, Math.round(px), Math.round(py), zoom, th, T);
    // the campaign arrows of the fire: from card to card, and from the last cards to the post (wider)
    const fuse = (a: [number, number], b: [number, number], t1: number, t2: number, seed: number, w: number) => {
      warArrow(c, a, b, ease(clamp01((th - t1) / Math.max(0.08, t2 - t1))), seed % 2 ? 0.2 : -0.2, w);
    };
    const mid = (i: number) => at(CARDS[i]!.x, CARDS[i]!.y, CARDS[i]!.z);
    CARDS.forEach((cd, i) => { if (cd.from >= 0) fuse(mid(cd.from), mid(i), lit(cd.from), lit(i), i, 34); });
    for (const i of [3, 5, 6]) fuse(mid(i), [px, py], lit(CARDS.length - 1), reach, 20 + i, 48);
    for (const i of near) this.card(c, i, at, zoom, lit(i), th);
    // 猛毒: the green floods the frame from the post, and the two glyphs land huge
    if (th >= poison) {
      const r = 2300 * ease((th - poison) / 0.16);
      circle(c, Math.round(px), Math.round(py), Math.max(1, Math.round(r)));
      c.fillStyle = P.green; c.fill();
      for (const [g, gt, x] of [['猛', poison, 560], ['毒', T.doku, 1080]] as const) {
        const ga = th - gt;
        if (ga < 0) continue;
        const k = 1 + 0.4 * (1 - ease(ga / 0.09)), size = Math.round(560 * k);
        flash(c, x, 420, ga, 0.12, 200, 300, { n: 11, inner: 0.45, seed: 7 + x, fill: P.paper, edge: P.ink });
        kanji(c, g, x, Math.round(420 + 0.36 * size), size, { color: P.ink, shade: P.paper, depth: 18 });
      }
    }
    // her among the cards: she drifts with her plane
    const [hx, hy] = at(HER_FIRE.x, HER_FIRE.y, 1);
    this.teto(c, t, hx, hy, HER_FIRE.s * zoom, T);
    this.lowerThird(c, t, t < this.L[33]!.start ? this.L[32]! : this.L[33]!, 110);
  }

  /** Reply card i at its depth: an avatar, the comment; lit at `litAt` (flames on top), then it burns dark. */
  private card(c: CanvasRenderingContext2D, i: number, at: (x: number, y: number, z: number) => [number, number], zoom: number, litAt: number, th: number) {
    const cd = CARDS[i]!, k = zoom / cd.z, [x, y] = at(cd.x, cd.y, cd.z);
    const on = th >= litAt, age = th - litAt, burnt = on && age > 0.55, pop = on ? springImpulse(age, 8, 0.35) : 0;
    c.save();
    c.translate(Math.round(x), Math.round(y)); c.scale(k * (1 + 0.12 * pop), k * (1 + 0.12 * pop));
    c.fillStyle = P.ink; c.fillRect(-200, -60, 420, 140);
    c.fillStyle = burnt ? tone(0.22) : on ? P.paper : tone(0.72); c.fillRect(-210, -70, 420, 140);
    if (on) { c.fillStyle = P.red; c.fillRect(-210, -70, 420, 24); }
    c.strokeStyle = P.ink; c.lineWidth = 5; c.strokeRect(-210, -70, 420, 140);
    circle(c, -160, 10, 30); c.fillStyle = on ? P.red : tone(0.5); c.fill();
    label(c, cd.txt, -115, 28, { size: cd.txt.length > 5 ? 36 : 48, font: 'gothic', weight: 900, color: burnt ? P.paper : on ? P.ink : tone(0.42) });
    if (on) for (let j = 0; j < 3; j++) flame(c, -130 + j * 130, -66, 84 + 16 * Math.sin(th * 7 + i + j), i * 3 + j, th);
    c.restore();
  }

  /** The tearjerker post at (x, y): a crying face, its title, its likes; reached on 届く, poisoned on 猛毒. */
  private post(c: CanvasRenderingContext2D, x: number, y: number, k: number, th: number, T: Times) {
    const sick = th >= T.poison, hit = th - T.reach, { w, h } = POST;
    c.save();
    c.translate(x, y); c.scale(k, k); c.translate(-w / 2, -h / 2);
    c.fillStyle = P.ink; c.fillRect(14, 14, w, h);
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.strokeStyle = P.ink; c.lineWidth = 6; c.strokeRect(0, 0, w, h);
    c.fillStyle = P.ink; c.fillRect(0, 0, w, 64);
    label(c, '【感動】泣ける話まとめ', 20, 46, { size: 36, font: 'gothic', weight: 900, color: P.paper });
    const fx = w / 2, fy = 220;
    circle(c, fx, fy, 108); c.fillStyle = P.paper; c.fill(); c.strokeStyle = P.ink; c.lineWidth = 8; c.stroke();
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      const ex = fx + s * 40, ey = fy - 16;
      c.beginPath(); c.arc(ex, ey - 4, 20, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      const tear = 90 + 12 * Math.sin(th * 11 + s);
      c.fillStyle = tone(0.6); c.fillRect(ex - 10, ey + 18, 20, tear); c.lineWidth = 4; c.strokeRect(ex - 10, ey + 18, 20, tear); c.lineWidth = 8;
    }
    c.beginPath(); c.arc(fx, fy + 72, 30, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
    label(c, `♡ 感動 ${(99.2 + 0.7 * clamp01((th - T.weather) / (T.reach - T.weather))).toFixed(1)}万`, 20, h - 24, { size: 34, font: 'mono', color: P.red });
    if (hit >= 0) for (let j = 0; j < 4; j++) flame(c, 80 + j * 145, 4, 120 + 20 * Math.sin(th * 6 + j), 40 + j, th);
    flash(c, fx, fy, hit, 0.16, 150, 200, { n: 10, inner: 0.42, seed: 12, fill: P.paper, edge: P.ink });
    c.restore();
    void sick;
  }

  // ---------- 4. the market board ----------

  /**
   * The market: the board of the 損得 index fills the frame in perspective, the camera dollies along it. Candles tick
   * in a 32nd apart (red up 得, ink down 損), raised off the board; the bell of the returns over them. ダ: scissors cut
   * along break-even; ケ: the 損 half of the board falls off, and the red candles shoot up. `her`: she stands in front
   * of it (the picture that breaks at 回った leaves her out).
   */
  private marketBoard(c: CanvasRenderingContext2D, t: number, T: Times, her = true) {
    const th = hold(t, 24), k = this.boardCam(t, T);
    // the candles of 損 and of 得 swell on their glyph and settle back
    const swell = (q: number) => (th >= q ? Math.exp(-(th - q) / 0.12) : 0);
    c.fillStyle = P.ink; c.fillRect(0, 0, W, H);
    // the studio floor under the board: a dark grid
    grid(c, 0, 860, W, H - 860, 60, { major: 4, color: tone(0.25) });
    const fall = th >= T.fall ? th - T.fall : 0, fdy = freeFall(fall, 6000), rise = th >= T.fall ? ease((th - T.fall) / 0.25) : 0;
    const n = Math.min(CANDLES.length, Math.floor((th - T.market) / (BEAT / 8)) + 1);
    // the upper half: the face of 得, the header, the grid
    tokuFace(c, k, rise);
    // the lower half (損): it falls on ケ with the ink candles and the 損 half of the bell
    if (fdy < H) {
      c.save();
      c.translate(600, 900 + fdy); c.rotate(0.4 * fall); c.translate(-600, -900);
      bquad(c, k, 0, EVEN, 1, 1); c.fillStyle = tone(0.6); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 5; c.stroke();
      boardCandles(c, k, n, rise, false, swell(T.son));
      bellHalf(c, k, -4.4, 0); c.strokeStyle = tone(0.3); c.lineWidth = 6; c.setLineDash([16, 10]); c.stroke(); c.setLineDash([]);
      const [sx, sy] = bp(k, 0.33, 0.82);
      label(c, '損', Math.round(sx), Math.round(sy), { size: Math.round(1.8 * bpx(k, 0.33)), font: 'mincho', weight: 900, align: 'center', color: tone(0.3) });
      c.restore();
    }
    // the 得 half over the cut: its red candles, the red half of the bell, 得, μ and break-even
    tokuTop(c, k, n, rise, swell(T.toku));
    const cut = clamp01((th - T.cut) / 0.14);
    if (cut > 0 && th < T.fall + 0.25) {
      const [ex, ey] = bp(k, cut, EVEN);
      c.beginPath(); polyline(c, [bp(k, 0, EVEN), [ex, ey]]);
      c.strokeStyle = P.red; c.lineWidth = 10; c.setLineDash([22, 12]); c.stroke(); c.setLineDash([]);
      label(c, '✂', Math.round(ex - 30), Math.round(ey + 34), { size: Math.round(1.1 * bpx(k, cut)), font: 'gothic', weight: 900, color: P.red });
    }
    // her in front of the board
    if (her) this.teto(c, t, HER_MKT.x, HER_MKT.y, HER_MKT.s, T);
    this.lowerThird(c, t, this.L[34]!, 690);
  }

  /** The camera of the market board at t: it slides in, dollies along the board, and jolts on 損, 得 and ケ. */
  private boardCam(t: number, T: Times): BoardCam {
    const th = hold(t, 24), into = ease((th - T.market) / 0.2), dolly = clamp01((t - T.market) / (T.turn - T.market));
    const jolt = [T.son, T.toku, T.fall].reduce((v, q) => v + (th >= q ? 18 * springImpulse(th - q, 8, 0.35) : 0), 0);
    return { th: lerp(0.66, 0.5, dolly), d: lerp(10.5, 9.2, dolly), f: 1000, cx: lerp(2600, 1180, into) + jolt, cy: 470 - 0.4 * jolt };
  }

  // ---------- the broadcast: the logo, the clock and place, the ticker ----------

  private chrome(c: CanvasRenderingContext2D, t: number, T: Times) {
    const th = hold(t, 24), quit = T.quit, back = T.weather;
    if (t >= T.bow) return;
    // each part snaps into place on its chord, quits (falls) on its glyph of 全部辞めろよ and is back for the flame war
    const on = (t0: number, q: number, turn: number, fromY = -140) => {
      if (t < back && t < t0 - 0.22) return null;
      const d = t >= back ? { dy: 0, rot: 0 } : t < t0 ? snapIn(t0, t, fromY) : dropAt(q, t, turn);
      if (d.dy > H) return null;
      return { k: t >= t0 ? springImpulse(th - t0, 7, 0.4) : 0, d };
    };
    // the ticker along the bottom: it snaps in on its chord and stays to the end. Its headlines run in from the right
    // edge and loop without a gap: the text repeats one span after itself
    const tick = t >= T.ticker - 0.22 ? { d: t < T.ticker ? snapIn(T.ticker, t, 120) : { dy: 0, rot: 0 } } : null;
    if (tick) {
      const y = 1010 + Math.round(tick.d.dy);
      c.save();
      c.translate(960, y + 35); c.rotate(tick.d.rot * 0.2); c.translate(-960, -y - 35);
      c.fillStyle = P.ink; c.fillRect(0, y, W, 70);
      c.beginPath(); c.rect(150, y, W - 150, 70); c.clip();
      const market = t >= T.market, text = (market ? Array.from({ length: 6 }, (_, i) => (i % 2 ? '▼得▼' : '得 ▲▲▲')) : HEADLINES).join('　　◆　　') + '　　◆　　';
      c.font = `700 34px ${FONT.gothic}`;
      const span = c.measureText(text).width, x0 = W - (th - (market ? T.market : T.ticker)) * 260;
      for (let k = Math.max(0, Math.ceil((150 - span - x0) / span)); x0 + k * span < W; k++) label(c, text, Math.round(x0 + k * span), y + 48, { size: 34, font: 'gothic', weight: 700, color: market ? P.red : P.paper });
      c.restore();
      c.fillStyle = P.red; c.fillRect(0, y, 150, 70);
      label(c, 'NEWS', 75, y + 48, { size: 34, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    }
    // the logo and LIVE (quits on 辞)
    const logo = on(T.bug, quit[2]!, 0.5);
    if (logo) {
      c.save();
      c.translate(60, 60 + logo.d.dy); c.rotate(logo.d.rot); c.scale(1 + 0.14 * logo.k, 1 + 0.14 * logo.k);
      c.fillStyle = P.red; c.fillRect(0, 0, 110, 56);
      label(c, 'KDR', 55, 42, { size: 38, font: 'gothic', weight: 900, align: 'center', color: P.paper });
      c.fillStyle = P.ink; c.fillRect(110, 0, 150, 56);
      label(c, 'NEWS', 185, 42, { size: 34, font: 'gothic', weight: 900, align: 'center', color: P.paper });
      const blink = Math.floor(th * 2) % 2 === 0;
      c.fillStyle = P.paper; c.fillRect(270, 8, 160, 40); c.strokeStyle = P.ink; c.lineWidth = 3; c.strokeRect(270, 8, 160, 40);
      circle(c, 292, 28, 9); c.fillStyle = blink ? P.red : tone(0.6); c.fill();
      label(c, 'LIVE 中継', 308, 38, { size: 24, font: 'gothic', weight: 900 });
      c.restore();
    }
    // the clock and the place tag sit together in the top row
    const clock = on(T.clock, quit[1]!, -0.6);
    if (clock) {
      c.save();
      c.translate(1640, 54 + clock.d.dy); c.rotate(clock.d.rot);
      c.fillStyle = P.ink; c.fillRect(0, 0, 220, 68);
      label(c, formatClock(t), 110, 50, { size: 48, font: 'mono', align: 'center', color: P.paper });
      c.restore();
    }
    const place = on(T.clock, quit[3]!, 0.4);
    if (place) {
      c.save();
      c.translate(1100, 62 + place.d.dy); c.rotate(place.d.rot);
      c.fillStyle = P.paper; c.fillRect(0, 0, 520, 52); c.strokeStyle = P.ink; c.lineWidth = 3; c.strokeRect(0, 0, 520, 52);
      label(c, t < back ? '中継 ── 正規分布の丘 μ付近' : t < T.market ? '炎上 ── 延焼範囲 拡大中' : t < T.turn ? '市場 ── 指数 速報' : '速報 ── 損得ルーレット 異常', 20, 37, { size: 26, font: 'gothic', weight: 900 });
      c.restore();
    }
  }

  // ---------- 5. 回った 割った 割った: the roulette wheel in 3D ----------

  private wheelBreak(c: CanvasRenderingContext2D, t: number, T: Times) {
    const L = this.L, th = hold(t, 24), w = this.w, { BASE } = WHEEL;
    const tTurn = T.turn, tHalf = T.half, tQuarter = T.quarter;
    const ah = t - tHalf, aq = t - tQuarter;
    // the pieces jump on each crack
    const jump = (age: number) => (age >= 0 && age < 0.4 ? 1.6 * (age / 0.4) * (1 - age / 0.4) : 0);
    // 回った: the market picture cuts in half and falls off; behind it the wheel stands spinning (it was there all
    // along), the 得 half of the board flat on the felt as the layout; the giant 得 coin rolls on the number ring right
    // behind her and keeps its place there (it rolls, it does not lunge).
    // 割った: the spin stops dead and the wheel cracks in halves along z = 0 (her line), the table under it too; the
    // second 割った cracks the halves in quarters. The chips of each crack fly at the camera and land on the felt
    // the second 割った opens the table under the wheel: the pieces, the chips and she fall (m), and the camera falls
    // after them (it catches up), so they float in the frame
    const fall = aq < 0 ? 0 : 0.5 * 9.8 * aq * aq, follow = fall * smooth(aq / 0.7);
    this.wheel.place({
      rise: -fall,
      spin: t < tHalf ? SPIN * (t - tHalf) : 0,
      half: ah < 0 ? 0 : 0.2 + 0.9 * ease(ah / 0.3) + (aq < 0 ? 0 : 0.7 * ease(aq / 0.4) + 0.3 * aq),
      quarter: aq < 0 ? 0 : 0.2 + 1.0 * ease(aq / 0.3) + 0.3 * aq,
      lift: jump(ah) + jump(aq),
      tilt: (ah < 0 ? 0 : 0.1 * ease(ah / 0.3)) + (aq < 0 ? 0 : 0.2 * ease(aq / 0.4) + 0.15 * aq),
      table: ah < 0 ? 0 : 0.2 + 0.6 * ease(ah / 0.3) + (aq < 0 ? 0 : 6 * ease(aq / 0.35)),
      tableTilt: ah < 0 ? 0 : 0.05 * ease(ah / 0.3),
      fold: 1,
      rim: t < tHalf ? -0.6 : null,
      // the coin stays in place while the ring runs under it, so it turns at the ring's speed over its own radius (no
      // slip), on the 3D clock like the wheel
      roll: (-SPIN * HER_RING[0] / (COIN_R * COIN_S)) * (t - tHalf),
      coinR: HER_RING[0], coinS: COIN_S,
      waves: [ah, aq],
      float: true,
    });
    // the camera: still from 回った on, low and close over the ring, framed so that she lands where she stood in front
    // of the board; on 割った a high three-quarter view into the cracks; on the second 割った a view from the side that
    // falls after the pieces
    type XYZ = { x: number; y: number; z: number };
    /** The target from `cam` that puts `her` `yaw` rad off the middle (< 0: at the left), at her height + dy. */
    const beside = (cam: XYZ, her: XYZ, yaw: number, dy: number): XYZ => {
      const dx = her.x - cam.x, dz = her.z - cam.z, a = Math.atan2(dx, dz) + yaw, d = Math.hypot(dx, dz);
      return { x: cam.x + Math.sin(a) * d, y: her.y + dy, z: cam.z + Math.cos(a) * d };
    };
    const ring: XYZ = { x: HER_RING[0], y: HER_RING[1], z: HER_RING[2] };
    if (t < tHalf) {
      const cam = { x: Math.cos(0.95) * 3.15, y: 1.65, z: Math.sin(0.95) * 3.15 };
      w.cam.fov = 48;
      w.aim(cam, beside(cam, ring, -0.38, 0.9), 0.08);
    } else if (aq < 0) {
      const push = clamp01(ah / 1.4);
      w.cam.fov = 44;
      w.aim({ x: 6.6 - 0.6 * push, y: 3.0, z: 4.6 - 0.4 * push }, { x: 0.3, y: 0.6, z: 0 }, 0.22);
    } else {
      // from the side (+x), level with the pieces; the camera falls after them (the table halves slide apart round it)
      w.cam.fov = 40;
      w.aim({ x: 12, y: 2.2 - follow, z: 0.4 }, { x: 0, y: 0.9 - follow, z: -0.9 }, 0);
    }
    w.cam.updateProjectionMatrix();
    w.cam.updateMatrixWorld();
    this.placeShards(t, tTurn);
    this.r.draw(w, this.rt3d, { t });
    const pr = (x: number, y: number, z: number): [number, number, number] => {
      const v = this.v3.set(x, y, z).project(w.cam);
      return [Math.round(((v.x + 1) / 2) * W), Math.round(((1 - v.y) / 2) * H), v.z];
    };
    /** Her scale (px a unit) for feet at (x, y, z): she is 1.6 m tall, 1000 units. */
    const scaleAt = (x: number, y: number, z: number) => { const a = pr(x, y, z), b = pr(x, y + 1.6, z); return Math.hypot(a[0] - b[0], a[1] - b[1]) / 1000; };
    const [mx, my] = pr(0, BASE + 0.5, 0);

    // the spin streaks (2D, over the 3D): the pieces of the stock picture and the 得 coin cut them out, so they stay
    // over the streaks
    if (t >= tTurn + 0.25 && t < tHalf) {
      this.spinLines(c, th, pr);
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = P.ink;
      for (const s of this.shards) {
        if (!s.m.visible) continue;
        const q = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].map(([x, y]) => {
          const v = this.p4.set(x!, y!, 0).applyMatrix4(s.m.matrix);
          return pr(v.x, v.y, v.z);
        });
        if (q.some((p) => p[2] >= 1)) continue;
        c.beginPath(); polyline(c, q.map((p): [number, number] => [p[0], p[1]])); c.closePath(); c.fill();
      }
      const cm = this.wheel.coinMatrix;
      if (cm) {
        // the two faces of the coin and its edge between them
        const face = (y: number) => Array.from({ length: 32 }, (_, i) => {
          const a = (i / 32) * Math.PI * 2, v = this.p4.set(COIN_R * Math.cos(a), y, COIN_R * Math.sin(a)).applyMatrix4(cm);
          return pr(v.x, v.y, v.z);
        });
        const f0 = face(-COIN_W / 2), f1 = face(COIN_W / 2);
        if (![...f0, ...f1].some((p) => p[2] >= 1)) {
          for (const f of [f0, f1]) { c.beginPath(); polyline(c, f.map((p): [number, number] => [p[0], p[1]])); c.closePath(); c.fill(); }
          f0.forEach((p, i) => {
            const j = (i + 1) % 32, q: [number, number][] = [[p[0], p[1]], [f0[j]![0], f0[j]![1]], [f1[j]![0], f1[j]![1]], [f1[i]![0], f1[i]![1]]];
            c.beginPath(); polyline(c, q); c.closePath(); c.fill();
          });
        }
      }
      c.restore();
    }
    if (t < tHalf) {
      // she stays where she stood in front of the board, at the same size: the still camera puts the ring there
      const [x, y, z] = HER_RING, [fx, fy] = pr(x, y, z);
      this.teto(c, t, fx, fy, scaleAt(x, y, z), T);
    } else if (t < tQuarter) {
      // thrown up out of the crack and at the camera, turning
      const u = ah, x = HER_RING[0] + 2.6 * u, y = HER_RING[1] + 5.2 * u - 4.9 * u * u, z = 2.2 * u, [fx, fy, fz] = pr(x, y, z);
      if (fz < 1) {
        c.save();
        c.translate(fx, fy); c.rotate(-1.8 * u); c.translate(-fx, -fy);
        this.teto(c, t, fx, fy, Math.min(4, scaleAt(x, y, z)), T);
        c.restore();
      }
    } else {
      // she falls with the pieces, turning slowly; streaks rush up past them once the camera falls too
      if (aq > 0.15) {
        const r = rnd(Math.floor(th * 12) * 5 + 11);
        c.strokeStyle = P.paper; c.lineWidth = 3;
        c.beginPath();
        for (let i = 0; i < 14; i++) {
          const x = Math.round(r() * 1540), y = Math.round(r() * H);
          c.moveTo(x, y); c.lineTo(x, Math.round(y - 120 - r() * 260));
        }
        c.stroke();
      }
      const u = aq, x = 8.2, y = 1.3 + 0.2 * u - fall, z = 0.35, [fx, fy, fz] = pr(x, y, z);
      if (fz < 1) {
        c.save();
        c.translate(fx, fy); c.rotate(0.5 - 0.6 * u); c.translate(-fx, -fy);
        this.teto(c, t, fx, fy, Math.min(4, scaleAt(x, y, z)), T);
        c.restore();
      }
    }
    // the line, big, on an ink band at the right
    if (t >= tTurn) {
      c.fillStyle = P.ink; c.fillRect(1570, 0, W - 1570, H);
      const cur = [L[35]!, L[36]!, L[37]!].filter((l) => t >= l.start - 0.05).pop()!;
      sung(c, cur, t, 1700, 540, { size: 210, font: 'gothic', vertical: true, center: true, color: cur.i === 35 ? P.paper : P.red, enColor: P.paper });
    }

    // 割った: an impact frame (three frames). The first: the crack through the wheel over a flat field. The second: a red
    // cross quarters the frame, and 割 splits in four along it
    for (const [x0, seed] of [[tHalf, 3], [tQuarter, 4]] as const) {
      const f = Math.floor((t - x0) * 30 + 1e-6);
      if (f < 0 || f > 2) continue;
      if (seed === 3) {
        c.fillStyle = f === 1 ? P.red : P.ink; c.fillRect(0, 0, W, H);
        burst(c, mx, my, 900 - 150 * f, { n: 16, inner: 0.3, seed, fill: f === 1 ? P.ink : P.red });
        c.save(); c.translate(mx, my); c.rotate(0.12);
        c.fillStyle = P.paper; c.beginPath(); polyline(c, [[0, -1400], [60, -300], [140, -120], [36, 0], [90, 300], [0, 1400], [-50, 260], [-120, 80], [-30, -40], [-90, -420]]); c.closePath(); c.fill();
        c.restore();
        if (f > 0) kanji(c, '割', 520, 820, 760, { color: f === 1 ? P.paper : P.red, shade: P.ink, depth: 26, font: 'gothic' });
        continue;
      }
      const inv = f === 1, gap = 24 + 46 * f, cx = mx, cy = my, size = 720;
      c.fillStyle = inv ? P.red : P.ink; c.fillRect(0, 0, W, H);
      c.fillStyle = inv ? P.paper : P.red;
      c.fillRect(cx - gap / 2, 0, gap, H); c.fillRect(0, cy - gap / 2, W, gap);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        c.save();
        c.translate(sx * gap * 0.75, sy * gap * 0.75);
        c.beginPath(); c.rect(sx < 0 ? 0 : cx, sy < 0 ? 0 : cy, sx < 0 ? cx : W - cx, sy < 0 ? cy : H - cy); c.clip();
        kanji(c, '割', cx, Math.round(cy + 0.36 * size), size, { color: inv ? P.ink : P.paper, shade: inv ? P.paper : P.red, depth: 26, font: 'gothic' });
        c.restore();
      }
    }
  }

  /** The spin of the wheel round her: streaks along the rings, paper and ink, new on each 12 fps step. */
  private spinLines(c: CanvasRenderingContext2D, th: number, pr: (x: number, y: number, z: number) => [number, number, number]) {
    const r = rnd(Math.floor(th * 12) * 7 + 3);
    for (const color of [P.paper, P.ink]) {
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const rad = 1.6 + 2.0 * r(), a0 = -0.6 + 1.6 * r(), y = WHEEL.BASE + 0.45 + 0.25 * r();
        for (let j = 0; j <= 6; j++) {
          const a = a0 + (0.3 * j) / 6, [x, yy, z] = pr(Math.cos(a) * rad, y, Math.sin(a) * rad);
          if (z >= 1) break;
          if (j) c.lineTo(x, yy); else c.moveTo(x, yy);
        }
      }
      c.strokeStyle = color; c.lineWidth = color === P.ink ? 5 : 8; c.lineCap = 'round';
      c.stroke();
    }
  }
}

/** The CRT turns off, `a` s in: the picture shrinks to a white line, the line to a dot, and the dot goes out. */
function crtOff(c: CanvasRenderingContext2D, a: number) {
  c.fillStyle = P.ink; c.fillRect(0, 0, W, H);
  c.fillStyle = P.paper;
  if (a < 0.08) {
    const h = Math.max(4, Math.round(H * (1 - ease(a / 0.08))));
    c.fillRect(0, Math.round((H - h) / 2), W, h);
  } else if (a < 0.18) {
    const w = Math.max(8, Math.round(W * (1 - ease((a - 0.08) / 0.1))));
    c.fillRect(Math.round((W - w) / 2), 538, w, 4);
  } else if (a < 0.3) {
    circle(c, 960, 540, Math.max(1, Math.round(8 * (1 - (a - 0.18) / 0.12)))); c.fill();
  }
}
