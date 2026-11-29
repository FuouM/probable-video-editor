// The game lab of chorus 1 (足が→タガメ, 嘘が→動機), after Jetpack Joyride: one side-scrolling run. `chorus.ts`
// calls `gameLab` for these two lines. The lab draws in layers: the room, the game, her run, the near layer.
import { clamp01, lerp, mod, rnd, smooth } from '@pve/engine/util';
import type { V3 } from '@pve/engine/puppet';
import { H, P, W, hold, label, tone, type Pt } from './_print2d';
import { burst, circle } from '@pve/engine/draw2d';
import { ease, easeIO, pose, tetoAt } from './_kit';
import { strip } from './_type2d';
import { BEAT, barAt } from './_time';
import { gait, mixGait, RUN, SPRINT, type Gait } from '@pve/engine/figure/gait';
import { groundGait, strideClock, swingLanding, type StrideKnot } from '@pve/engine/figure/stride';
import { footholds, leap, type Foothold, type SwingShape } from '@pve/engine/figure/stairs';
import { hexapodLegs, tripodPhase, type Hexapod, type PointXf } from '@pve/engine/figure/hexapod';
import { CAST, QUICK_DUTY, QUICK_STEP, SPIDER, mixPoses, type CastPose } from './_cast';
import type { One } from './_chorus1';
import { beatAt, fallLines, missileWarning, runOf, score, specimen, usoMissile, yu } from './_chorus';

/** The first bar of the lab (the bar index of `slot`; user bar 42): 足が→タガメ. */
const LAB_BAR = 41;
/** Her turn in the lab (yaw, turn units: 1 is her side) and her scale (px per unit). */
const LAB_TURN = 0.86, LAB_SCALE = 0.72;
/** Her forward is turned from the picture by her turn: a px of the picture is 1 / LAB_FORE px along it. */
const LAB_FORE = Math.sin((LAB_TURN * Math.PI) / 2);

/** The run of this frame, shared by the layers of the lab. */
interface Run {
  /** The start of the lab (足が), and the time since. */
  t0: number;
  elapsed: number;
  /** How far the corridor has gone (px) at time u, and at frame time t, and how fast it goes by at u (px/s). */
  scrollAt: (u: number) => number;
  speedAt: (u: number) => number;
  scroll: number;
  floorY: number;
  /** How far the corridor is under the picture while it rises (px). */
  rise: number;
  /** The 24 fps frame, the beat of the lab (from t0) and how far in it is, the flash of the beat. */
  frame: number;
  gb: { hit: number; p: number };
  gq: number;
  flash: number;
  /** How far she is into the sprint at time u, and her gait then. */
  kAt: (u: number) => number;
  gaitAt: (u: number) => Gait;
  /** Her stride: its phase at u (cycles of two steps: the right foot lands on whole cycles, the left half a cycle
   *  later), how long a cycle is then (s), and when the phase is p. */
  phaseAt: (u: number) => number;
  cycleAt: (u: number) => number;
  timeAt: (p: number) => number;
  /** Bar 45, where she starts to adapt her run to the stair, and how far she has adapted at u (0..1). */
  adaptFrom: number;
  adaptAt: (u: number) => number;
  /** Her place in this shot, her x at time u, and the x of a thing that she passes at beat q. */
  TX: number;
  herXAt: (u: number) => number;
  xOf: (q: number) => number;
}

/** 足が→タガメ + 嘘が→動機: the game lab. */
export function gameLab(o: One) {
  const { c, t, L, vname } = o;
  // ---------- 足が→タガメ + 嘘が→動機 (bars 42..45): one side-scrolling running shot in a game lab, after Jetpack Joyride ----------
  // She falls in and sprints. Her legs change with each bar (tagame, spring, blade, scissor). Behind her the lab is a
  // game level: far machines, pipes, lamps, alarm beacons, consoles, zappers, small Teto roombas, 嘘 missiles with
  // their warnings, and 嘘 coins at her chest that she takes. On 動機 the coin counter turns from 嘘 to 動機
  const { t0, kAt, scrollAt, speedAt } = runOf(L);
  const elapsed = Math.max(0, t - t0);
  const isUso = t >= L[24]!.start;
  const stride = strideOf(o.a, kAt, speedAt);
  const scroll = scrollAt(t);
  const floorY = 852;
  // The camera comes down the shaft with her: the corridor rises into the picture in a quarter of a second
  const rise = Math.round(H * (1 - ease(elapsed / 0.25)));
  c.save();
  // on the rising notes the camera follows her half way up the stair (`climbAt`), and back down as she jumps off its
  // top to the floor (`LEAP`): the lab goes down in the picture and comes back
  const off = takeoffAt(o.a, scrollAt), camY = Math.round(0.5 * (climbAt(o.a, t) - LEAP.at(t, off)));
  c.translate(0, rise + camY);

  const gb = beatAt(o.a, t0, t), gq = gb.hit + gb.p, frame = Math.floor(hold(t, 24) * 24 + 1e-6);
  const flash = Math.exp(-5 * gb.p);

  // The game of the lab, behind her (after Jetpack Joyride). A thing that she passes at beat q stands at xOf(q)
  // She comes down where she stood in the first half (x = 560). Then the camera catches up with her run: in 0.9 s
  // she is at her place of this shot (x = TX)
  const TX = 430;
  const herXAt = (u: number) => Math.round(lerp(560, TX, easeIO((u - t0) / 0.9)));
  const xOf = (q: number) => TX + scrollAt(t0 + q * BEAT) - scroll;
  const run: Run = {
    t0, elapsed, scrollAt, speedAt, scroll, floorY, rise, frame, gb, gq, flash, kAt, ...stride,
    TX, herXAt, xOf,
  };

  labRoom(c, t, run);
  const coins = labGame(o, run);
  stair(c, o.a, run);
  // The variant header and the score at the right (the way she came, and the coins: 嘘, then 動機) are in the lab:
  // the header hangs behind her, the score in front of her, and the near layer passes over both. They keep their
  // place in the picture while the corridor rises
  const hud = (draw: () => void) => { c.save(); c.translate(0, -rise - camY); draw(); c.restore(); };
  hud(() => specimen(c, vname));
  labRun(o, run);
  hud(() => score(c, L, t, isUso ? { coins } : null));

  // The near layer (parallax 1.9x), in front of her
  nearLayer(c, scroll);
  c.restore();
  if (elapsed < 0.25) fallLines(c, t);

  if (!isUso) {
    strip(c, L[23]!, t, { top: 870 + rise, base: 1030 + rise });
  } else {
    strip(c, L[24]!, t);
    yu(c, t, 63.46, 960, 660, 420);
  }
}

/** Her stride clock in the lab: her phase, its cycle and its inverse, and her gait as she adapts it to the stair. */
function strideOf(a: One['a'], kAt: (u: number) => number, speedAt: (u: number) => number): Pick<Run, 'phaseAt' | 'cycleAt' | 'timeAt' | 'adaptFrom' | 'adaptAt' | 'gaitAt'> {
  // at 嘘が she kicks into a flat-out sprint (`runOf`): the run becomes SPRINT and the corridor speeds up with it. She
  // steps on the beat. For the stair she quickens at bar 45 (user count): after her stride's footfall on beat 1 she
  // steps on every eighth (a short stutter step: a foot is on the floor most of the time), up to beat 3, the first
  // note of the stair, where the climb's sixteenths take over. Her phase goes through these footfalls exactly (the
  // knots of `strideClock`, from a step a beat at beat 1 to a step an eighth at its "and"), so every foot lands on the
  // grid. Her stride keeps to the floor: a standing foot goes back under her as fast as the corridor goes by
  // (`groundGait` with `speedAt`), along her forward (`LAB_FORE`). In the quick steps a foot stands longer and swings
  // low and short (`QUICK_STEP`)
  const n0 = stairNotes(a)[0]!, beat0 = a.downbeats[0]!, r0 = 1 / (2 * BEAT), b1 = n0 - 2 * BEAT, p0 = (b1 - beat0) * r0;
  const knots: readonly StrideKnot[] = [
    [b1, p0, r0], [b1 + BEAT / 2, p0 + 0.5, 2 * r0], [b1 + BEAT, p0 + 1, 2 * r0], [n0, p0 + 2, 2 * r0],
  ];
  const { phaseAt, cycleAt, timeAt } = strideClock(beat0, r0, knots);
  // before bar 45 she runs the plain RUN..SPRINT gait (her stride is shorter than the corridor goes by). From bar 45
  // her gait goes over to her quick steps in 0.06 s (`adaptAt`): a step an eighth that keeps to the floor, a long
  // contact, a low short swing. The foot that lands on bar 45 then stands with it
  const adaptAt = (u: number) => smooth((u - b1) / 0.06);
  const gaitAt = (u: number): Gait => {
    const g0 = mixGait(RUN, SPRINT, kAt(u)), m = adaptAt(u);
    if (m <= 0) return g0;
    const g = { ...g0, ...QUICK_STEP }, duty = g.duty * QUICK_DUTY;
    return mixGait(g0, groundGait({ ...g, duty }, speedAt(u), BEAT, LAB_SCALE * LAB_FORE), m);
  };
  return { phaseAt, cycleAt, timeAt, adaptFrom: b1, adaptAt, gaitAt };
}

/** Draw the near layer in front of her (parallax 1.9x): a hanging lamp, a pipe with a valve wheel, and cables. */
function nearLayer(c: CanvasRenderingContext2D, scroll: number) {
  // each thing goes through the picture in about three quarters of a second
  const nearW = 2300, nearOff = (scroll * 1.9) % nearW;
  for (let i = -1; i <= 1; i++) {
    const nx = Math.round(i * nearW - nearOff + 1500), kind = (((Math.floor((scroll * 1.9) / nearW) + i) % 3) + 3) % 3;
    if (nx < -700 || nx > W + 700) continue;
    c.fillStyle = P.ink; c.strokeStyle = P.ink;
    if (kind === 0) {
      c.fillRect(nx - 6, 0, 12, 170);
      c.beginPath(); c.moveTo(nx - 150, 300); c.lineTo(nx - 60, 170); c.lineTo(nx + 60, 170); c.lineTo(nx + 150, 300); c.closePath(); c.fill();
      c.fillStyle = P.red; c.fillRect(nx - 150, 300, 300, 18);
    } else if (kind === 1) {
      c.fillRect(nx - 36, 0, 72, 870);
      c.fillRect(nx - 54, 200, 108, 28); c.fillRect(nx - 54, 640, 108, 28);
      circle(c, nx, 430, 70); c.fillStyle = P.red; c.fill(); c.lineWidth = 10; c.stroke();
      c.beginPath();
      for (let k = 0; k < 3; k++) { const an = (k * Math.PI) / 3 + 0.3; c.moveTo(Math.round(nx - Math.cos(an) * 70), Math.round(430 - Math.sin(an) * 70)); c.lineTo(Math.round(nx + Math.cos(an) * 70), Math.round(430 + Math.sin(an) * 70)); }
      c.stroke();
    } else {
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(nx - 500, 0); c.quadraticCurveTo(nx - 250, 330, nx, 60); c.quadraticCurveTo(nx + 260, 300, nx + 520, 0);
      c.moveTo(nx - 300, 0); c.quadraticCurveTo(nx - 60, 200, nx + 200, 0);
      c.stroke();
      c.fillRect(nx - 22, 40, 44, 44);
    }
  }
}

/** The stair of the rising notes: how high a step is (px), how far ahead of her feet a foot plants on a tread, and
 *  how far the top tread goes on past that plant (px). */
const STAIR = { RISE: 80, NOSE: 14, PLANT: 84, EDGE: 60 };
/** Her leap off the top of the stair to the floor: gravity (px/s²) and her speed up as she leaves the edge (px/s). */
const LEAP = leap(9000, 700, 4 * STAIR.RISE);
/** Her swing from foothold to foothold on the stair (`SwingShape`: px and rad). */
const STAIR_SWING: SwingShape = { stepRise: 0.35, arcStep: 50, arcFloor: 60, clear: 90, toe: 0.55, toeSpan: 0.45, sweep: 0.3 };

/** The four rising notes of bar 45 beat 3 (sixteenths, s): she takes a step of the stair on each. */
function stairNotes(a: One['a']): number[] {
  const n0 = barAt(a, 44) + 2 * BEAT;
  return [0, 1, 2, 3].map((k) => n0 + (k * BEAT) / 4);
}

/** How far up the stair she is at u (px): she rises a step in 0.05 s on each note. */
function climbAt(a: One['a'], u: number): number {
  return stairNotes(a).reduce((s, n) => s + STAIR.RISE * ease(clamp01((u - n) / 0.05)), 0);
}

/** When the edge of the top tread passes under her feet (s), just after the ユ！: she runs off it. */
function takeoffAt(a: One['a'], scrollAt: (u: number) => number): number {
  const n3 = stairNotes(a)[3]!, at = scrollAt(n3) + 44 + STAIR.PLANT + STAIR.EDGE;
  let lo = n3, hi = n3 + 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (scrollAt(m) < at) lo = m; else hi = m; }
  return hi;
}

/**
 * The stair of the rising notes in the lab (behind her, in front of the room): four steps that come in with the
 * floor, so that she comes to the riser of a step on each note and runs up it (`climbAt`). Its top ends just past
 * her last plant: she runs off it and lands on the floor (`LEAP`). Solid blocks under an ink line, with a red
 * nosing on each tread and a hand rail on its posts behind.
 */
function stair(c: CanvasRenderingContext2D, a: One['a'], run: Run) {
  const { t0, xOf, floorY } = run, { RISE, NOSE, PLANT, EDGE } = STAIR;
  // the riser of step k is under her front foot at its note
  const xs = stairNotes(a).map((n) => Math.round(xOf((n - t0) / BEAT)) + 44);
  const end = xs[3]! + PLANT + EDGE;
  if (xs[0]! > W + 40 || end < -40) return;
  const top = (k: number) => floorY - RISE * (k + 1);
  // the rail behind: a post at the front of each tread and one at the edge, the rail along their tops
  const posts: Pt[] = xs.map((x, k) => [x + 30, top(k)]);
  posts.push([end - 30, top(3)]);
  c.strokeStyle = P.ink; c.lineCap = 'round';
  c.lineWidth = 8;
  c.beginPath();
  for (const [x, y] of posts) { c.moveTo(x, y); c.lineTo(x, y - 150); }
  c.stroke();
  c.lineWidth = 14;
  c.beginPath();
  posts.forEach(([x, y], i) => (i ? c.lineTo(x, y - 150) : c.moveTo(x, y - 150)));
  c.stroke();
  c.strokeStyle = P.red; c.lineWidth = 6; c.stroke();
  c.lineCap = 'butt';
  // the blocks: one outline up the steps and along the top, down the drop to the floor
  c.beginPath();
  c.moveTo(xs[0]!, floorY);
  xs.forEach((x, k) => { c.lineTo(x, top(k)); c.lineTo(k < 3 ? xs[k + 1]! : end, top(k)); });
  c.lineTo(end, floorY);
  c.closePath();
  c.fillStyle = tone(0.72); c.fill();
  c.lineWidth = 8; c.strokeStyle = P.ink; c.stroke();
  // the treads (a paper band on top), the joints of the blocks and the red nosings
  xs.forEach((x, k) => {
    const x1 = k < 3 ? xs[k + 1]! : end;
    c.fillStyle = P.paper; c.fillRect(x + 4, top(k) + 4, x1 - x - 8, 18);
    c.fillStyle = P.ink; c.fillRect(x - 3, top(k), 6, floorY - top(k));
    c.fillStyle = P.red; c.fillRect(x, top(k) - 2, NOSE * 3, NOSE);
  });
}

/** The room behind her: the far room, the corridor, the props and the floor. */
function labRoom(c: CanvasRenderingContext2D, t: number, run: Run) {
  farRoom(c, t, run);
  c.save();
  corridor(c, run);
  props(c, t, run);
  labFloor(c, t, run);
  c.restore();
}

/** Draw the far room (parallax 0.25x) that she sees through the windows of the corridor. */
function farRoom(c: CanvasRenderingContext2D, t: number, run: Run) {
  const { scroll } = run;
  // 0) The far room (parallax 0.25x), seen through the windows of the corridor only (the wall is drawn over it):
  //    clones in tubes, a gear that turns, shelves and pipes, in mid tones on a grey ground
  const farW = 700, farOff = (scroll * 0.25) % farW;
  c.save();
  c.fillStyle = tone(0.84); c.fillRect(0, 210, W, 250);
  c.strokeStyle = tone(0.4); c.lineWidth = 8;
  c.beginPath(); c.moveTo(0, 236); c.lineTo(W, 236); c.stroke();
  c.lineWidth = 3;
  for (let i = -1; i <= 3; i++) {
    const fx = Math.round(i * farW - farOff);
    // a tube with a clone: a head with two drills, a body
    c.fillStyle = tone(0.93); c.fillRect(fx + 60, 250, 120, 210); c.strokeRect(fx + 60, 250, 120, 210);
    c.fillStyle = tone(0.45);
    circle(c, fx + 120, 320, 24); c.fill();
    c.beginPath(); c.moveTo(fx + 98, 318); c.lineTo(fx + 76, 372); c.lineTo(fx + 104, 344); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fx + 142, 318); c.lineTo(fx + 164, 372); c.lineTo(fx + 136, 344); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fx + 106, 346); c.lineTo(fx + 134, 346); c.lineTo(fx + 146, 440); c.lineTo(fx + 94, 440); c.closePath(); c.fill();
    // the gear
    const gx = fx + 350, gy = 392, ga = t * 1.5 + i;
    c.fillStyle = tone(0.6);
    for (let k = 0; k < 8; k++) {
      const an = ga + (k * Math.PI) / 4;
      c.beginPath(); c.moveTo(Math.round(gx + Math.cos(an - 0.14) * 66), Math.round(gy + Math.sin(an - 0.14) * 66)); c.lineTo(Math.round(gx + Math.cos(an - 0.1) * 92), Math.round(gy + Math.sin(an - 0.1) * 92));
      c.lineTo(Math.round(gx + Math.cos(an + 0.1) * 92), Math.round(gy + Math.sin(an + 0.1) * 92)); c.lineTo(Math.round(gx + Math.cos(an + 0.14) * 66), Math.round(gy + Math.sin(an + 0.14) * 66)); c.closePath(); c.fill();
    }
    circle(c, gx, gy, 70); c.fill(); c.stroke();
    circle(c, gx, gy, 22); c.fillStyle = tone(0.84); c.fill(); c.stroke();
    // shelves of boxes
    c.fillStyle = tone(0.7);
    for (let k = 0; k < 8; k++) c.fillRect(fx + 480 + (k % 4) * 50, 270 + Math.floor(k / 4) * 96, 38, 70);
    c.beginPath(); c.moveTo(fx + 470, 344); c.lineTo(fx + 680, 344); c.moveTo(fx + 470, 440); c.lineTo(fx + 680, 440); c.stroke();
  }
  c.restore();
}

/** Draw the clinic corridor (parallax 0.65x): the bays with their windows, lamps, beacons and wall things. */
function corridor(c: CanvasRenderingContext2D, run: Run) {
  const { scroll, floorY, frame, flash } = run;
  // 1) Scrolling clinic corridor (parallax 0.65x): pillars, frosted windows, bay numbers, the red band; pipes with
  //    flanges and a lamp on the ceiling, an alarm beacon in every second bay (it flashes on the beat), and one
  //    thing on the lower wall of each bay (a console, a shelf of flasks, a poster, a vent, a door)
  const bayW = 540;
  const bgOff = (scroll * 0.65) % bayW;
  c.strokeStyle = tone(0.8);
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 145); c.lineTo(W, 145); c.moveTo(0, 610); c.lineTo(W, 610); c.stroke();
  c.strokeStyle = P.ink; c.lineWidth = 9;
  c.beginPath(); c.moveTo(0, 122); c.lineTo(W, 122); c.stroke();
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 136); c.lineTo(W, 136); c.stroke();
  for (let i = -1; i <= 5; i++) {
    const bx = Math.round(i * bayW - bgOff);
    const bayIdx = Math.floor((scroll * 0.65) / bayW) + i + 4;
    // the wall of the bay round its window (it hides the far room), then the pillar
    c.fillStyle = P.paper;
    c.fillRect(bx, 145, bayW, 65); c.fillRect(bx, 460, bayW, floorY - 460); c.fillRect(bx, 210, 70, 250); c.fillRect(bx + 450, 210, bayW - 450, 250);
    c.fillStyle = tone(0.88);
    c.fillRect(bx, 145, 26, floorY - 145);
    c.strokeStyle = P.ink; c.lineWidth = 3;
    c.strokeRect(bx, 145, 26, floorY - 145);
    // rivets on the pillar, flanges on the pipes
    c.fillStyle = P.ink;
    for (let ry = 190; ry < floorY - 20; ry += 110) c.fillRect(bx + 10, ry, 6, 6);
    c.fillRect(bx + 180, 112, 12, 30); c.fillRect(bx + 400, 112, 12, 30);
    // the window: a frame, a sill, a bar across the glass
    c.strokeStyle = P.ink; c.lineWidth = 7;
    c.strokeRect(bx + 70, 210, 380, 250);
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(bx + 260, 210); c.lineTo(bx + 260, 460); c.stroke();
    c.fillStyle = P.ink; c.fillRect(bx + 58, 460, 404, 12);
    label(c, `WARD-${String(Math.max(1, bayIdx)).padStart(2, '0')} // BIO-LAB`, bx + 76, 194, { size: 22, font: 'mono', color: tone(0.35) });
    c.fillStyle = P.red;
    c.fillRect(bx + 26, 610, bayW - 26, 18);
    // the lamp
    c.strokeStyle = P.ink; c.lineWidth = 3;
    c.beginPath(); c.moveTo(bx + 290, 136); c.lineTo(bx + 290, 160); c.stroke();
    c.fillStyle = P.ink;
    c.beginPath(); c.moveTo(bx + 262, 182); c.lineTo(bx + 278, 160); c.lineTo(bx + 302, 160); c.lineTo(bx + 318, 182); c.closePath(); c.fill();
    // the beacon
    if (bayIdx % 2 === 0) {
      const on = flash > 0.45;
      c.fillStyle = P.ink; c.fillRect(bx + 478, 145, 44, 12);
      c.beginPath(); c.arc(bx + 500, 157, 20, 0, Math.PI); c.closePath();
      c.fillStyle = on ? P.red : P.paper; c.fill(); c.lineWidth = 4; c.strokeStyle = P.ink; c.stroke();
      if (on) {
        c.strokeStyle = P.red; c.lineWidth = 5;
        c.beginPath();
        for (const ang of [0.4, 1.1, 2.04, 2.74]) { c.moveTo(bx + 500 + Math.round(30 * Math.cos(ang)), 160 + Math.round(30 * Math.sin(ang))); c.lineTo(bx + 500 + Math.round(52 * Math.cos(ang)), 160 + Math.round(52 * Math.sin(ang))); }
        c.stroke();
      }
    }
    // the thing on the lower wall
    const kind = ((bayIdx % 5) + 5) % 5, wx = bx + 110;
    c.strokeStyle = P.ink; c.lineWidth = 4;
    if (kind === 0) {
      // a console: a screen with a trace, keys, a red lamp
      c.fillStyle = P.ink; c.fillRect(wx, 660, 300, 150);
      c.fillStyle = P.paper; c.fillRect(wx + 14, 674, 170, 96);
      c.strokeStyle = P.red; c.lineWidth = 3;
      c.beginPath();
      for (let sx = 0; sx <= 160; sx += 10) { const sy = 722 + Math.round(Math.sin(sx * 0.12 + frame * 0.9) * 26 * ((sx / 10) % 2 ? 1 : -0.5)); if (sx) c.lineTo(wx + 18 + sx, sy); else c.moveTo(wx + 18 + sx, sy); }
      c.stroke();
      c.fillStyle = P.paper;
      for (let k = 0; k < 6; k++) c.fillRect(wx + 198 + (k % 3) * 30, 680 + Math.floor(k / 3) * 30, 20, 20);
      circle(c, wx + 262, 772, 12); c.fillStyle = frame % 12 < 6 ? P.red : P.paper; c.fill();
      c.fillStyle = P.ink; c.fillRect(wx + 30, 810, 240, 42);
    } else if (kind === 1) {
      // a shelf of flasks
      c.fillStyle = P.ink; c.fillRect(wx - 10, 770, 320, 12); c.fillRect(wx + 20, 782, 10, 30); c.fillRect(wx + 270, 782, 10, 30);
      for (let k = 0; k < 4; k++) {
        const fx = wx + 30 + k * 74, tall = k % 2 ? 78 : 56;
        c.fillStyle = P.paper; c.fillRect(fx, 770 - tall, 40, tall);
        c.fillStyle = k % 3 === 0 ? P.red : tone(0.6); c.fillRect(fx, 770 - Math.round(tall * 0.55), 40, Math.round(tall * 0.55));
        c.strokeStyle = P.ink; c.lineWidth = 4; c.strokeRect(fx, 770 - tall, 40, tall);
        c.fillStyle = P.ink; c.fillRect(fx + 10, 770 - tall - 12, 20, 12);
      }
    } else if (kind === 2) {
      // a poster
      c.fillStyle = P.paper; c.fillRect(wx + 40, 650, 210, 180);
      c.strokeRect(wx + 40, 650, 210, 180);
      label(c, '平均', wx + 145, 748, { size: 84, font: 'mincho', weight: 900, align: 'center', color: P.red });
      label(c, 'NORMAL IS GOOD', wx + 145, 808, { size: 20, font: 'mono', align: 'center' });
    } else if (kind === 3) {
      // a vent and an arrow sign
      c.fillStyle = tone(0.88); c.fillRect(wx, 670, 150, 110); c.strokeRect(wx, 670, 150, 110);
      c.beginPath();
      for (let vy = 690; vy < 780; vy += 18) { c.moveTo(wx + 12, vy); c.lineTo(wx + 138, vy); }
      c.stroke();
      c.fillStyle = P.ink; c.fillRect(wx + 180, 690, 160, 60);
      label(c, '治療室 →', wx + 260, 732, { size: 30, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    } else {
      // a door with a round window
      c.fillStyle = tone(0.9); c.fillRect(wx + 60, 640, 170, 212); c.strokeRect(wx + 60, 640, 170, 212);
      circle(c, wx + 145, 710, 34); c.fillStyle = P.paper; c.fill(); c.stroke();
      c.fillStyle = P.ink; c.fillRect(wx + 204, 760, 14, 26);
      c.fillStyle = P.red; c.fillRect(wx + 60, 626, 170, 14);
    }
  }
}

/** Draw the props of the middle ground (parallax 1x) that rush past her. */
function props(c: CanvasRenderingContext2D, t: number, run: Run) {
  const { scroll, floorY, frame } = run;
  // 2) Midground props rushing past (1.0x speed), six kinds in turn: a clone tank that bubbles, a barricade, a drip
  //    stand, a centrifuge that spins, a gurney, an arcade cabinet
  const propW = 760;
  const propOff = scroll % propW;
  for (let i = -1; i <= 3; i++) {
    const px = Math.round(i * propW - propOff + 220);
    const propIdx = Math.floor(scroll / propW) + i, kind = ((propIdx % 6) + 6) % 6, fy = floorY;
    c.strokeStyle = P.ink; c.lineWidth = 5;
    if (kind === 0) {
      c.fillStyle = P.ink;
      c.fillRect(px - 78, fy - 380, 156, 40); c.fillRect(px - 78, fy - 46, 156, 46);
      c.fillStyle = tone(0.9); c.fillRect(px - 64, fy - 340, 128, 294);
      c.strokeRect(px - 64, fy - 340, 128, 294);
      // the clone: drills, head, body
      c.fillStyle = P.red;
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(px + s * (30 + k * 3), fy - 236 + k * 13, 13 - k * 2, 7, 0, 0, Math.PI * 2); c.fill(); }
      circle(c, px, fy - 250, 26); c.fill(); c.lineWidth = 4; c.stroke();
      c.fillStyle = P.paper;
      c.beginPath(); c.moveTo(px - 16, fy - 224); c.lineTo(px + 16, fy - 224); c.lineTo(px + 30, fy - 110); c.lineTo(px - 30, fy - 110); c.closePath(); c.fill(); c.stroke();
      for (let k = 0; k < 5; k++) {
        const rise = (t * 150 + k * 61) % 280;
        circle(c, px - 44 + ((k * 37) % 88), Math.round(fy - 54 - rise), 5 + (k % 3) * 3); c.fillStyle = P.paper; c.fill(); c.lineWidth = 3; c.stroke();
      }
      label(c, 'CLONE-04', px, fy - 352, { size: 20, font: 'mono', align: 'center', color: P.paper });
    } else if (kind === 1) {
      c.fillStyle = P.ink;
      c.fillRect(px - 90, fy - 150, 180, 56);
      c.fillStyle = P.red;
      for (let sx = -82; sx < 78; sx += 32) c.fillRect(px + sx, fy - 144, 16, 44);
      c.fillStyle = P.ink;
      c.fillRect(px - 76, fy - 94, 14, 94);
      c.fillRect(px + 62, fy - 94, 14, 94);
      label(c, 'CAPTURE ZONE', px, fy - 166, { size: 22, font: 'mono', align: 'center', color: P.red });
    } else if (kind === 2) {
      // a drip stand: the bag empties, a drop falls, the tube hangs
      const level = 0.85 - 0.6 * ((t * 0.5) % 1), drop = (t * 2.2) % 1;
      c.lineWidth = 9;
      c.beginPath(); c.moveTo(px, fy); c.lineTo(px, fy - 470); c.moveTo(px - 60, fy - 470); c.lineTo(px + 60, fy - 470); c.moveTo(px - 70, fy); c.lineTo(px + 70, fy); c.stroke();
      c.fillStyle = P.paper; c.fillRect(px + 22, fy - 462, 76, 130);
      c.fillStyle = P.red; c.fillRect(px + 22, Math.round(fy - 332 - 130 * level), 76, Math.round(130 * level));
      c.lineWidth = 5; c.strokeRect(px + 22, fy - 462, 76, 130);
      c.beginPath(); c.moveTo(px + 60, fy - 332); c.quadraticCurveTo(px + 60, fy - 200, px + 130, fy - 180); c.quadraticCurveTo(px + 190, fy - 160, px + 170, fy - 60); c.stroke();
      circle(c, px + 60, Math.round(fy - 322 + drop * 100), 7); c.fillStyle = P.red; c.fill();
      circle(c, px - 70, fy - 10, 10); c.fillStyle = P.ink; c.fill(); circle(c, px + 70, fy - 10, 10); c.fill();
    } else if (kind === 3) {
      // a centrifuge: four red tubes go round on its rotor
      c.fillStyle = P.ink; c.fillRect(px - 120, fy - 170, 240, 170);
      c.fillStyle = P.paper; c.fillRect(px - 100, fy - 120, 120, 70);
      label(c, `${String(Math.floor(t * 900) % 9000 + 1000)}`, px - 40, fy - 70, { size: 34, font: 'mono', align: 'center', color: P.red });
      circle(c, px + 68, fy - 86, 22); c.fillStyle = P.red; c.fill();
      c.beginPath(); c.ellipse(px, fy - 196, 136, 30, 0, 0, Math.PI * 2); c.fillStyle = P.paper; c.fill(); c.stroke();
      for (let k = 0; k < 4; k++) {
        const an = t * 11 + (k * Math.PI) / 2;
        c.fillStyle = P.red; c.fillRect(Math.round(px + Math.cos(an) * 108 - 12), Math.round(fy - 196 + Math.sin(an) * 22 - 26), 24, 40);
        c.lineWidth = 3; c.strokeRect(Math.round(px + Math.cos(an) * 108 - 12), Math.round(fy - 196 + Math.sin(an) * 22 - 26), 24, 40);
      }
    } else if (kind === 4) {
      // a gurney with a body under a sheet and a tag on its toe
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(px - 130, fy - 110); c.lineTo(px - 100, fy - 16); c.moveTo(px + 130, fy - 110); c.lineTo(px + 100, fy - 16); c.stroke();
      c.fillStyle = P.ink; c.fillRect(px - 170, fy - 130, 340, 22);
      c.fillStyle = P.paper;
      c.beginPath(); c.moveTo(px - 160, fy - 130); c.quadraticCurveTo(px - 140, fy - 200, px - 90, fy - 186); c.quadraticCurveTo(px + 20, fy - 172, px + 110, fy - 178); c.quadraticCurveTo(px + 150, fy - 214, px + 160, fy - 130); c.closePath(); c.fill();
      c.lineWidth = 5; c.stroke();
      c.fillStyle = P.red; c.fillRect(px + 150, fy - 176, 34, 22);
      circle(c, px - 100, fy - 14, 14); c.fillStyle = P.ink; c.fill(); circle(c, px + 100, fy - 14, 14); c.fill();
    } else {
      // an arcade cabinet: its own small runner on the screen
      c.fillStyle = P.ink;
      c.beginPath(); c.moveTo(px - 90, fy); c.lineTo(px - 90, fy - 380); c.lineTo(px + 70, fy - 380); c.lineTo(px + 96, fy - 300); c.lineTo(px + 96, fy - 190); c.lineTo(px + 120, fy - 170); c.lineTo(px + 120, fy - 140); c.lineTo(px + 90, fy - 140); c.lineTo(px + 90, fy); c.closePath(); c.fill();
      c.fillStyle = P.red; c.fillRect(px - 78, fy - 368, 146, 46);
      label(c, '平均RUN', px - 5, fy - 334, { size: 28, font: 'gothic', weight: 900, align: 'center', color: P.paper });
      c.fillStyle = P.paper; c.fillRect(px - 72, fy - 308, 150, 110);
      c.fillStyle = P.ink; c.fillRect(px - 72, fy - 214, 150, 6);
      c.fillStyle = P.red; c.fillRect(px - 50, fy - 244 - (frame % 4 < 2 ? 8 : 0), 16, 30);
      c.fillStyle = P.ink; c.fillRect(Math.round(px + 60 - ((t * 160) % 130)), fy - 232, 12, 18);
      circle(c, px + 30, fy - 162, 12); c.fillStyle = P.red; c.fill();
      c.fillStyle = P.paper; c.fillRect(px - 60, fy - 120, 110, 8);
    }
  }
}

/** Draw the floor: the hazard strip, the track ticks and the speed lines. */
function labFloor(c: CanvasRenderingContext2D, t: number, run: Run) {
  const { scroll, floorY } = run;
  // 3) Scrolling floor: a hazard strip along the wall, the track ticks, and horizontal anime speed lines
  const hzOff = scroll % 80;
  c.fillStyle = P.ink; c.fillRect(0, floorY - 20, W, 20);
  c.fillStyle = P.paper;
  c.beginPath();
  for (let x = -hzOff - 80; x < W + 80; x += 80) { c.moveTo(x, floorY - 2); c.lineTo(x + 18, floorY - 18); c.lineTo(x + 58, floorY - 18); c.lineTo(x + 40, floorY - 2); c.closePath(); }
  c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, floorY); c.lineTo(W, floorY); c.stroke();
  const tickOff = scroll % 120;
  for (let x = -tickOff; x < W + 120; x += 120) {
    c.beginPath(); c.moveTo(x, floorY); c.lineTo(x - 36, floorY + 26); c.stroke();
  }
  const sr = rnd(Math.floor(hold(t, 15) * 15) + 55);
  c.strokeStyle = P.ink; c.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const sy = 165 + sr() * 640, sx = sr() * W, slen = 140 + sr() * 260;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - slen, sy); c.stroke();
  }
}

/** The game of the lab: zappers, roombas, 嘘 missiles, 嘘 coins and dust. Returns how many coins she has. */
function labGame(o: One, run: Run) {
  const { c, t, a, L } = o;
  const { t0, scrollAt, floorY, frame, gb, gq, TX, herXAt, xOf } = run;
  // zappers under the ceiling: two nodes and a live arc between them. Some turn
  for (const [q, turn, len] of [[2.5, 0, 230], [4.5, 2.6, 280], [6.5, 0.9, 250], [8.5, -3.1, 300], [11.5, 0, 240], [13.5, 2.2, 280]] as const) {
    const x = Math.round(xOf(q));
    if (x < -200 || x > W + 200) continue;
    const ang = turn === 0 ? Math.PI / 2 : turn > 0.5 && turn < 1 ? turn : t * turn, zr = rnd(Math.floor(frame / 2) * 7 + q * 2);
    const dx = Math.cos(ang) * len * 0.5, dy = Math.sin(ang) * len * 0.5, nx = -Math.sin(ang), ny = Math.cos(ang);
    c.beginPath(); c.moveTo(Math.round(x - dx), Math.round(360 - dy));
    for (let i = 1; i < 8; i++) { const o = (zr() - 0.5) * 50, u = i / 8 * 2 - 1; c.lineTo(Math.round(x + dx * u + nx * o), Math.round(360 + dy * u + ny * o)); }
    c.lineTo(Math.round(x + dx), Math.round(360 + dy));
    c.lineJoin = 'miter';
    c.strokeStyle = P.red; c.lineWidth = 12; c.stroke();
    c.strokeStyle = P.paper; c.lineWidth = 3; c.stroke();
    for (const s of [-1, 1]) {
      circle(c, Math.round(x + s * dx), Math.round(360 + s * dy), 32); c.fillStyle = P.ink; c.fill();
      circle(c, Math.round(x + s * dx), Math.round(360 + s * dy), 13); c.fillStyle = P.red; c.fill();
    }
  }

  // Small Teto roombas roll along the wall: slower than she is, so she passes them. Each is a low disc with her two
  // drills, her ahoge and one eye, and it rocks as it rolls. `rbX` is where roomba i is at time u, `rbN` which
  // pass of the corridor it is on (a roomba that goes out at the left comes in again at the right as a new one)
  const span = W + 700;
  const rbRaw = (i: number, u: number) => scrollAt(u) - 620 * Math.max(0, u - t0) + i * 910;
  const rbX = (i: number, u: number) => W + 300 - ((rbRaw(i, u) % span) + span) % span;
  const rbN = (i: number, u: number) => Math.floor(rbRaw(i, u) / span);

  // 嘘 missiles: slow curve shots. Each one starts at the right edge (a warning stands there first), flies a curve
  // of its own kind for 1.8 beats and hits the roomba that is nearest to x = `aim` on a snare (the snares from
  // beat 3 on that are 1.5 beats apart or more)
  const FLY = 1.8;
  const snares: number[] = [];
  for (const [x, v] of a.events('snare', t0, L[25]!.start)) {
    const q = (x - t0) / BEAT;
    if (v >= 0.2 && q >= 3 && (!snares.length || q - snares[snares.length - 1]! >= 1.5)) snares.push(q);
  }
  const SHOT_KINDS = [[220, 0, 1150], [520, 1, 1250], [260, 2, 950], [600, 1, 1300], [200, 0, 1050], [420, 2, 1000], [240, 0, 1350]] as const;
  const shots = snares.map((q, n) => {
    const [y0, kind, aim] = SHOT_KINDS[n % SHOT_KINDS.length]!;
    const uq = t0 + q * BEAT;
    let ri = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(rbX(i, uq) - aim) < Math.abs(rbX(ri, uq) - aim)) ri = i;
    const tx = rbX(ri, uq), ty = floorY - 55;
    const p1: Pt = kind === 0 ? [W - 350, y0 - 140] : kind === 1 ? [W - 500, floorY - 120] : [tx - 700, y0 - 60];
    const p2: Pt = kind === 0 ? [tx + 140, 110] : kind === 1 ? [tx + 520, 180] : [tx + 900, 130];
    return { q, y0, ri, rn: rbN(ri, uq), pts: [[W + 120, y0], p1, p2, [tx, ty]] as Pt[], dir: kind === 2 ? -1 : 1 };
  });
  const bez = (pts: Pt[], s: number, k: 0 | 1) => { const m = 1 - s; return m * m * m * pts[0]![k] + 3 * m * m * s * pts[1]![k] + 3 * m * s * s * pts[2]![k] + s * s * s * pts[3]![k]; };

  for (let i = 0; i < 3; i++) {
    const sx = Math.round(rbX(i, t)), hitBy = shots.find((s) => s.ri === i && s.rn === rbN(i, t) && gq >= s.q);
    c.save();
    if (hitBy) {
      // blown off the floor: it turns over in the air and falls out of the picture
      const ag = gq - hitBy.q;
      c.translate(sx + Math.round(200 * ag * hitBy.dir), floorY - 16 - Math.round(560 * ag - 230 * ag * ag));
      c.rotate(ag * 5 * hitBy.dir); c.scale(1.3, 1.3);
      roomba(c, t, true, 0);
    } else {
      const rock = (frame + i * 3) % 4 < 2 ? 1 : -1;
      c.translate(sx, floorY - 20 + rock * 2); c.rotate(rock * 0.02); c.scale(1.3, 1.3);
      roomba(c, t, false, rock * 0.12);
    }
    c.restore();
  }

  for (const sh of shots) {
    const u = (gq - (sh.q - FLY)) / FLY;
    if (u >= -0.6 && u < 0) {
      // the warning (it blinks in its last quarter)
      missileWarning(c, 1842, sh.y0, 84, u >= -0.25 && frame % 4 >= 2);
    } else if (u >= 0 && u < 1) {
      // the missile on its curve (it gets faster), its nose along the curve, a trail of smoke behind it
      const at = (v: number) => { const s = 0.45 * v + 0.55 * v * v; return [bez(sh.pts, s, 0), bez(sh.pts, s, 1)] as const; };
      for (let k = 7; k >= 1; k--) {
        const v = u - k * 0.035;
        if (v < 0) continue;
        const [px, py] = at(v);
        circle(c, Math.round(px), Math.round(py + ((frame + k) % 2 ? -5 : 5)), 24 - k * 2.5); c.fillStyle = P.paper; c.fill(); c.lineWidth = 3; c.strokeStyle = P.ink; c.stroke();
      }
      const [mx, my] = at(u), [ax, ay] = at(Math.min(1, u + 0.01)), [bx, by] = at(Math.max(0, u - 0.01));
      c.save();
      c.translate(Math.round(mx), Math.round(my)); c.rotate(Math.atan2(ay - by, ax - bx) - Math.PI);
      usoMissile(c, frame);
      c.restore();
    } else if (u >= 1 && gq - sh.q < 0.7) {
      // the blast
      const ag = (gq - sh.q) / 0.7, ex = Math.round(sh.pts[3]![0] - (scrollAt(t) - scrollAt(t0 + sh.q * BEAT)) * 0.5), ey = Math.round(sh.pts[3]![1]);
      burst(c, ex, ey, 130 + 170 * ag, { n: 12, inner: 0.5, seed: Math.round(sh.q * 4), fill: P.red });
      if (ag < 0.6) burst(c, ex, ey, 70 + 110 * ag, { n: 9, inner: 0.45, seed: Math.round(sh.q * 4) + 1, fill: P.paper, edge: P.ink });
    }
  }

  // 嘘 coins at her chest (from 嘘が on), in a wave: she takes each one as she comes to it
  const COINS = [8.25, 8.5, 8.75, 9, 9.25, 9.5, 9.75, 10.5, 10.75, 11, 11.25, 11.5, 12.5, 12.75, 13, 13.25, 13.5];
  let coins = 0;
  for (const q of COINS) {
    const cy = Math.round(floorY - 400 + 80 * Math.sin(q * Math.PI));
    if (gq >= q) {
      coins++;
      const pop = (gq - q) / 0.3;
      if (pop < 1) { circle(c, TX + 60, cy, 36 + 44 * pop); c.lineWidth = 7; c.strokeStyle = P.red; c.stroke(); }
      continue;
    }
    const x = Math.round(xOf(q)) + 60;
    if (x > W + 60) continue;
    circle(c, x, cy, 36); c.fillStyle = P.paper; c.fill(); c.lineWidth = 6; c.strokeStyle = P.ink; c.stroke();
    label(c, '嘘', x, cy + 15, { size: 42, font: 'mincho', weight: 900, align: 'center', color: P.red });
  }

  // Dust: one cloud for each footstrike (a strike a beat) and a big one where she lands. A cloud is a clump of
  // round lobes with one ink outline. It stays behind on the floor, swells, then its lobes shrink away one by one.
  // A few grains fly up and back from each strike
  const strikes: [number, number][] = [[0.22 / BEAT, 1.9]];
  for (let k = Math.max(1, gb.hit - 2); k <= gb.hit; k++) strikes.push([k, 1]);
  for (const [q, big] of strikes) {
    const age = gq - q;
    if (age < 0 || age > 1.9) continue;
    const dr = rnd(Math.round(q * 31) + 9), cx = herXAt(t0 + q * BEAT) - 10 - (scrollAt(t0 + gq * BEAT) - scrollAt(t0 + q * BEAT)) * 0.55, swell = ease(age / 0.3);
    const lobes: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const ox = (i - 2.5) * 30 + (dr() - 0.5) * 20, oy = dr() * 36, r0 = 26 + dr() * 20;
      const r = big * r0 * swell * (1 - smooth((age - 0.45 - i * 0.12) / 0.7));
      if (r > 3) lobes.push([Math.round(cx + ox * big * (0.5 + 0.7 * age)), Math.round(floorY - 6 - r * 0.7 - oy * big * age), Math.round(r)]);
    }
    c.fillStyle = P.ink;
    for (const [lx, ly, r] of lobes) { circle(c, lx, ly, r + 4); c.fill(); }
    c.fillStyle = P.paper;
    for (const [lx, ly, r] of lobes) { circle(c, lx, ly, r); c.fill(); }
    if (age < 0.5) {
      c.strokeStyle = P.ink; c.lineWidth = 5;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = Math.PI * (1.08 + dr() * 0.32), far = big * (50 + dr() * 110) * (age / 0.5), gx = Math.round(cx + Math.cos(ang) * far), gy = Math.round(floorY - 12 + Math.sin(ang) * far);
        c.moveTo(gx, gy); c.lineTo(Math.round(gx + Math.cos(ang) * 16), Math.round(gy + Math.sin(ang) * 16));
      }
      c.stroke();
    }
  }
  return coins;
}

/** Draw a Teto roomba from the side, its face to the right. Its two drills swing by `sway`. */
function roomba(c: CanvasRenderingContext2D, t: number, burnt: boolean, sway: number) {
  // a low ink skirt with a bumper and a brush that turns, a paper face with her two red eyes, a red cap of hair with
  // bangs and her ahoge, and her two coiled drills (one behind the body, one over it)
  const coil = (x: number, y: number, rot: number) => {
    c.save();
    c.translate(x, y); c.rotate(rot);
    for (let k = 0; k < 5; k++) {
      c.beginPath(); c.ellipse(0, k * 15, 27 - k * 4, 11, 0, 0, Math.PI * 2);
      c.fillStyle = P.red; c.fill(); c.lineWidth = 3; c.strokeStyle = P.ink; c.stroke();
    }
    c.restore();
  };
  coil(-96, -84, 0.9 + sway);
  // the skirt, its bumper, the wheels
  c.fillStyle = P.ink;
  c.fillRect(-104, -38, 208, 38); circle(c, -104, -19, 19); c.fill(); circle(c, 104, -19, 19); c.fill();
  c.fillStyle = P.paper; c.fillRect(-112, -22, 224, 6);
  c.fillStyle = P.ink; circle(c, -60, 4, 13); c.fill(); circle(c, 60, 4, 13); c.fill();
  // the face
  c.fillStyle = P.paper; c.fillRect(-92, -84, 188, 48);
  c.lineWidth = 4; c.strokeStyle = P.ink; c.strokeRect(-92, -84, 188, 48);
  for (const ex of [34, 72]) {
    if (burnt) { c.beginPath(); c.moveTo(ex - 9, -70); c.lineTo(ex + 9, -50); c.moveTo(ex + 9, -70); c.lineTo(ex - 9, -50); c.stroke(); continue; }
    c.beginPath(); c.ellipse(ex, -60, 9, 13, 0, 0, Math.PI * 2); c.fillStyle = P.red; c.fill(); c.stroke();
    circle(c, ex + 3, -65, 3); c.fillStyle = P.paper; c.fill();
  }
  c.beginPath(); c.moveTo(48, -43); c.lineTo(60, -43); c.stroke();
  // the hair: a cap with bangs, the ahoge
  c.beginPath();
  c.ellipse(0, -84, 100, 40, 0, Math.PI, 0);
  for (const [hx, hy] of [[100, -66], [78, -80], [58, -64], [36, -80], [10, -66], [-20, -80], [-50, -60], [-76, -80], [-100, -62]] as const) c.lineTo(hx, hy);
  c.closePath();
  c.fillStyle = burnt ? P.ink : P.red; c.fill(); c.lineWidth = 5; c.stroke();
  c.strokeStyle = burnt ? P.ink : P.red; c.lineWidth = 8;
  c.beginPath(); c.moveTo(0, -122); c.quadraticCurveTo(-26, -166, 14, -156); c.stroke();
  coil(-58, -92, 0.55 + sway);
  // the brush
  c.strokeStyle = P.ink; c.lineWidth = 5;
  c.beginPath();
  for (let k = 0; k < 3; k++) { const an = t * 20 + (k * Math.PI * 2) / 3; c.moveTo(120, -4); c.lineTo(Math.round(120 + Math.cos(an) * 30), Math.round(-4 + Math.sin(an) * 9)); }
  c.stroke();
}

/** Her run: the spidertron legs (足が→タガメ) up to bar 43 beat 4, then her own legs (嘘が→動機). */
function labRun(o: One, run: Run) {
  const { c, t, a, lyrics, snap, mut } = o;
  const { t0, elapsed, floorY, rise, kAt, gaitAt, herXAt } = run;
  // her stride's phase (`Run.phaseAt`): a step on the beat, quicker before the stair
  const beat0 = a.downbeats[0]!;
  const runPhaseAt = run.phaseAt;
  // the spider legs carry her to bar 43 beat 4 (user count), then her own legs take over (whatever the variant's
  // `legs` gene). The handover is not a cut: it runs over that beat, under its two JPEG dial-up notes (`chorus.ts`):
  // the spider legs fold up into the ring while her own legs come down out of a tuck into her stride (`own` 0..1 at
  // time u; 0 rides the spider, 1 runs)
  const tOwn = barAt(a, LAB_BAR + 1) + 3 * BEAT;
  const ownAt = (u: number) => smooth((u - tOwn) / BEAT);
  const own = ownAt(t);
  const spiderHalf = spiderRig(t, beat0, own);

  const customUnder = own < 1 ? spiderHalf(false) : undefined;
  // She falls in from the first half (the lyric bar broke under her): she is in the picture from the cut on, the
  // floor comes up to her, she lands in 0.25 s and runs on
  const land = 0.25, fallY = Math.round(floorY - 110 * (1 - clamp01(elapsed / land) ** 2));
  // (she is drawn without the rise of the corridor: her place is given in picture px)
  c.translate(0, -rise);
  /** Her pose at u before her feet are planted (`carry`: with the plants carried into the swings, `carryOf`). */
  const free = (u: number, carry: boolean) => pose(a, u, 'idle', raw(u, carry));
  const { off, down, notes, S, first, lab, pivot, feetY, holds, stairFoot } = stairFeet(a, run, free);
  const PX = LAB_SCALE, B = CAST.body;
  /** Her arms against her legs: the arm on the side of the foot that swings goes back, the other comes forward. `fwd`
   *  1: the right arm forward. */
  const arms = (fwd: number, amp: number): CastPose => ({
    armR: -0.3, armL: -0.3, armFwdR: amp * fwd, armFwdL: -amp * fwd, elbowR: 0, elbowL: 0,
    flexR: 1.1 + 0.25 * Math.max(0, fwd), flexL: 1.1 + 0.25 * Math.max(0, -fwd),
  });
  const raw = (u: number, carry: boolean): CastPose => {
    const phU = runPhaseAt(u), w = ownAt(u);
    const kk = kAt(u), g = gait(CAST.body.prop, phU, gaitAt(u));
    const thud = u >= t0 + land ? Math.exp(-(u - t0 - land) * 12) : 0;
    // On the spider she rides: the six legs step in two tripods, one tripod lands on each beat, so the ring drops on
    // the beat and rises between. Her body leans into the run a little and gives under each drop (it bends, then comes
    // back a moment later), rolls a little to the tripod that carries her, and her arms brace out and forward for
    // balance: they lag the body and pump with its drop, never with a stride of her own
    const f = (u - beat0) / BEAT, drop = 0.5 + 0.5 * Math.cos(2 * Math.PI * (f - 0.06)), give = 0.5 + 0.5 * Math.cos(2 * Math.PI * (f - 0.2));
    const roll = Math.sin(Math.PI * (f - 0.25)) * 0.05;
    const ride: CastPose = {
      pitch: 0.16 + 0.07 * give, body: roll, head: -roll * 0.6, headPitch: 0.04 - 0.06 * give,
      hip: [0, 10 + 14 * drop], squash: 1 - 0.035 * drop,
      armR: 0.55 + 0.12 * give, armFwdR: 0.75 - 0.1 * give, elbowR: 1.15 + 0.25 * give,
      armL: 0.6 + 0.12 * give, armFwdL: 0.6 - 0.1 * give, elbowL: 1.0 + 0.25 * give,
      // her own legs tucked under the skirt: they come down out of it at the handover
      footR: [-24, -250, 60], footL: [36, -220, -20], kneeR: -1.4, kneeL: 1.3, footPitchR: 0.6, footPitchL: 0.6,
      pupil: 0.55, look: [0.85, 0.35],
    };
    // from bar 45 her stride's foot comes down onto the floor from above: in the last 0.12 s of its swing it goes up to
    // 40 units over the gait's path, so that it does not skim the floor as it reaches forward (it lands on whole
    // cycles, the left foot half a cycle later)
    const over = (side: number) => run.adaptAt(u) * 40 * swingLanding(phU, side, gaitAt(u).duty, run.cycleAt(u), 0.12);
    // her hips keep the height and bob of her plain run in the quick steps too (no crouch): the hip of the plain gait
    const plain = gait(CAST.body.prop, phU, mixGait(RUN, SPRINT, kk));
    const runP: CastPose = {
      ...g, footR: [g.footR[0], g.footR[1] - over(0), g.footR[2]], footL: [g.footL[0], g.footL[1] - over(1), g.footL[2]],
      hip: plain.hip, pitch: g.pitch ?? 0, pupil: 0.85, look: [0.85, 0.05],
    };
    const mixed = mixPoses([[ride, 1 - w], [runP, w]]);
    // on the stair her legs climb; off its top she flies to the floor and lands. Her body goes over to the climb in
    // the sixteenth before the first note, each foot as it leaves the floor for the stair (`stairFoot`)
    const fade = 1 - smooth((u - off) / 0.05);
    const ws = smooth((u - (notes[0]! - S)) / S) * fade;
    const wa = smooth((u - off) / 0.05) * (1 - smooth((u - down - 0.12) / 0.1));
    let legs = mixed;
    if (ws > 0) {
      // the arms pump once a step: the arm on the side of the planted foot is forward
      const pump = Math.cos((Math.PI * (u - notes[0]!)) / S) * (first ? -1 : 1);
      const climb: CastPose = { ...mixed, ...arms(pump, 0.85), hip: [0, 30, 0], pitch: 0.3 };
      legs = mixPoses([[mixed, 1 - ws], [climb, ws]]);
    }
    // a foot on the stair: its px ahead of her feet go to units along her forward (`LAB_FORE`), its height and the
    // tread under it (`stepR`) are from her feet (they rise with each step and fly off the top); off the top the stair
    // lets go of it
    for (const side of [0, 1]) {
      const sf = stairFoot(side, u, carry);
      if (!sf || fade <= 0) continue;
      const m = (side ? mixed.footL : mixed.footR) ?? [0, 0, 0], mp = (side ? mixed.footPitchL : mixed.footPitchR) ?? 0;
      const f: V3 = [lerp(m[0], m[0] + sf.c[0]!, fade), lerp(m[1], (sf.y - feetY(u)) / PX, fade), lerp(m[2] ?? 0, sf.x / (PX * LAB_FORE) + sf.c[1]!, fade)];
      const fp = lerp(mp, sf.pitch, fade), step = (fade * (sf.ground - feetY(u))) / PX;
      legs = side ? { ...legs, footL: f, footPitchL: fp, stepL: step } : { ...legs, footR: f, footPitchR: fp, stepR: step };
    }
    if (wa > 0) {
      // the lead leg (the foot that did not take the top tread) reaches out and comes down under her to land; the
      // other trails. Her arms go as in a stride: the arm against the lead leg forward
      const lead = first, r = clamp01((u - off) / (down - off)), reach = smooth(r);
      const leadF: [number, number] = [lerp(-120, 0, reach), lerp(200, 70, reach)], trailF: [number, number] = [lerp(-60, -170, reach), lerp(-160, -60, reach)];
      const [fR, fL] = lead === 0 ? [leadF, trailF] : [trailF, leadF];
      const air: CastPose = {
        ...legs, ...arms(lead === 0 ? -1 : 1, 0.8), hip: [0, 0, 0], pitch: 0.2,
        footR: [mixed.footR?.[0] ?? 0, fR[0], fR[1]], footL: [mixed.footL?.[0] ?? 0, fL[0], fL[1]],
        footPitchR: lead === 0 ? lerp(-0.25, -0.1, reach) : 0.5, footPitchL: lead === 1 ? lerp(-0.25, -0.1, reach) : 0.5,
      };
      legs = mixPoses([[legs, 1 - wa], [air, wa]]);
    }
    if (u > down) {
      // the landing: her knees take it and give it back over 0.15 s
      const give = 70 * Math.exp(-(u - down) / 0.07) * smooth((u - down) / 0.02);
      const h = legs.hip ?? [0, 0, 0];
      legs = { ...legs, hip: [h[0]!, h[1]! + give, h[2] ?? 0] };
    }
    // the two JPEG notes of the handover corrupt her pose as they corrupt the frame: each note throws her joints to a
    // seeded wrong place that holds for a step (a JPEG step of `chorus.ts`, a sixteenth), four steps a note, each
    // smaller as the quality climbs back
    let gl = 0, seed = 0;
    for (let n = 0; n < 2; n++) {
      const v = (u - tOwn - n * 0.5 * BEAT) / (0.5 * BEAT - 0.01);
      if (v >= 0 && v < 1) { const s = Math.floor(v * 4); gl = 0.35 * (n ? 0.75 : 1) * (1 - s / 4); seed = 600 + n * 4 + s; }
    }
    const gr = rnd(seed), jr = () => (gr() - 0.5) * 2 * gl;
    const glitch: CastPose = gl > 0 ? {
      armR: (mixed.armR ?? 0) + 1.6 * jr(), elbowR: (mixed.elbowR ?? 0) + 1.4 * jr(), armFwdR: (mixed.armFwdR ?? 0) + 0.9 * jr(),
      armL: (mixed.armL ?? 0) + 1.6 * jr(), elbowL: (mixed.elbowL ?? 0) + 1.4 * jr(), armFwdL: (mixed.armFwdL ?? 0) + 0.9 * jr(),
      body: (mixed.body ?? 0) + 0.25 * jr(), head: (mixed.head ?? 0) + 0.35 * jr(), headPitch: (mixed.headPitch ?? 0) + 0.3 * jr(),
      pitch: (mixed.pitch ?? 0) + 0.25 * jr(), hip: [(mixed.hip?.[0] ?? 0) + 40 * jr(), (mixed.hip?.[1] ?? 0) + 30 * jr()],
    } : {};
    return {
      ...mut,
      ...legs,
      ...glitch,
      // the spider until its legs have folded away; her own legs from the moment they start to come down
      hide: { ...mut.hide, legs: w < 0.04 },
      ...(w < 1 ? { under: customUnder, hips: spiderHalf(true) } : { under: undefined, underCaps: undefined, hips: undefined }),
      yaw: LAB_TURN + 0.5 * jr(),
      handR: 'fist',
      handL: 'fist',
      eyes: 'wide',
      // she sings as she runs: an open mouth is the base of her lip-sync ('shout' would hold it fixed)
      mouth: 'open',
      vocal: 0.55,
      browTilt: 0.7,
      // faster: the drills trail further back in the wind
      drillL: { ...mut.drillL, sway: -0.52 - 0.16 * snap - 0.22 * kk, stretch: 1.18 + 0.08 * kk },
      drillR: { ...mut.drillR, sway: -0.52 - 0.16 * snap - 0.22 * kk, stretch: 1.18 + 0.08 * kk },
      skirtSway: -0.78,
      squash: (mixed.squash ?? 1) * (1 - 0.16 * thud),
    };
  };
  /** Her pose at t: each standing foot holds its ankle joint in the lab. A foot of her stride stands from its landing
   *  and lets go as its heel peels off; a foot on a tread stands until its sixteenth is over, and comes down onto its
   *  place over the last 12 ms before it lands; the lead foot stands where she lands. */
  const planted = (): CastPose => {
    const p = pose(a, t, 'idle', raw(t, true), lyrics), now = B.pivots(p), at: { R?: V3; L?: V3 } = {};
    /** Foot `side` holds its ankle joint at lab x X, at depth z, by w (0: where the pose has it). */
    const stand = (side: number, X: number, z: number, w: number) => {
      const n = side ? now.L : now.R, g: V3 = [lerp(n[0], (X - lab(t)) / PX, w), 0, lerp(n[2], z, w)];
      if (side) at.L = g;
      else at.R = g;
    };
    for (const side of [0, 1]) {
      // before bar 45 her feet are her plain stride's (they do not keep to the floor)
      if (t >= run.adaptFrom) {
        const h = holds.find((x) => x.side === side && x.kind !== 'air' && x.from <= t && t < x.to);
        // in a swing the ankle joint keeps to its path in the lab (`stairFoot`), so the reach ends on the spot where
        // it lands, not past it
        const sw = h ? null : stairFoot(side, t, true)?.path;
        if (h) stand(side, h.X, pivot(side, h.from)[2], 1);
        else if (sw && sw.to.kind !== 'air') stand(side, sw.X, pivot(side, sw.to.from)[2], sw.w);
        else if (side === first && t >= down) {
          const pv = pivot(side, down);
          stand(side, lab(down) + PX * pv[0], pv[2], 1 - smooth((t - down - 0.12) / 0.1));
        }
        continue;
      }
    }
    return B.plant(p, at, 3, false);
  };
  let framed: CastPose | undefined;
  tetoAt(c, t, herXAt(t), Math.round(fallY - climbAt(a, t) + LEAP.at(t, off)), PX, (u) => (u === t ? (framed ??= planted()) : free(u, true)), undefined, -run.scrollAt(t));
  c.translate(0, rise);
}

/** The spidertron legs at time t, folded by `own`: the draw hook of the ring half behind or in front of her skirt.
 *  The legs are her `SPIDER` (`hexapodLegs`; `H` gives other proportions) on an alternating tripod sprint: tripod 0
 *  lands on the even beats from the first downbeat, tripod 1 on the odd ones. The skirt hangs free inside the cage of
 *  legs (no `underCaps`). */
export function spiderRig(t: number, beat0: number, own: number, H: Hexapod = SPIDER) {
  const ph = tripodPhase(t, beat0, BEAT), R = H.ring;
  const spiderLeg = (g: CanvasRenderingContext2D, pts: [number, number, number][]) => {
    const widths = [22, 15, 8];
    for (let si = 0; si < 3; si++) {
      const a0 = pts[si]!, b0 = pts[si + 1]!;
      g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(b0[0], b0[1]);
      g.strokeStyle = P.ink; g.lineWidth = widths[si]!; g.stroke();
      g.strokeStyle = si === 0 ? P.red : tone(0.32); g.lineWidth = widths[si]! * 0.36; g.stroke();
    }
    for (const jt of [pts[1]!, pts[2]!]) {
      circle(g, jt[0], jt[1], 10);
      g.fillStyle = P.red; g.fill(); g.lineWidth = 3.5; g.strokeStyle = P.ink; g.stroke();
    }
    // the socket: a red hub on the ring
    circle(g, pts[0]![0], pts[0]![1], 13);
    g.fillStyle = P.red; g.fill(); g.lineWidth = 4; g.strokeStyle = P.ink; g.stroke();
  };
  /** The ring's half behind (`front` false) or in front of the skirt: a red band with an ink edge. */
  const harness = (g: CanvasRenderingContext2D, X: PointXf, zc: number, front: boolean) => {
    const ring = Array.from({ length: 49 }, (_, i) => X.apply([Math.sin(i * Math.PI / 24) * R.a, R.y, Math.cos(i * Math.PI / 24) * R.b]));
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const p = ring[i]!, q = ring[i + 1]!;
      if ((p[2] + q[2]) * 0.5 > zc !== front) continue;
      g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]);
    }
    g.strokeStyle = P.ink; g.lineWidth = 20; g.stroke();
    g.strokeStyle = P.red; g.lineWidth = 12; g.stroke();
  };
  const spiderHalf = (front: boolean) => (g: CanvasRenderingContext2D, X: PointXf) => {
    // folding (`own`): each foot draws in and up under the ring, the knee comes down to it
    const { legs, zc } = hexapodLegs(H, ph, own, X);
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // the ring first: the legs on its half come out of it
    harness(g, X, zc, front);
    for (const lg of legs) if (lg.front === front) spiderLeg(g, lg.pts);
    g.restore();
  };
  return spiderHalf;
}

/** Her feet on the stair of the rising notes: her footfalls from bar 45, the treads, the jump and the landing. */
function stairFeet(a: One['a'], run: Run, free: (u: number, carry: boolean) => CastPose) {
  const { floorY, gaitAt, herXAt } = run;
  const runPhaseAt = run.phaseAt;
  // The stair of the rising notes (`stair`): on each note a foot plants on the next tread, PLANT ahead of her feet;
  // the other foot swings from the tread behind up to the tread ahead. Just past the ユ！ she runs off the top: in the
  // air her lead leg reaches ahead and the other trails, her arms go out for balance; she lands on the floor on her
  // lead foot, her knees take it, and she runs on.
  // A standing foot keeps its place in the lab, not in the picture: the lab goes by under her (`lab`), and the foot
  // goes back with it. It holds its ankle joint there (`Body.plant`: the anchor of its sole; a foot target is the top of
  // the boot shaft, and the boot turns about the joint as the shin turns): in her stride, on each tread, on the landing
  const off = takeoffAt(a, run.scrollAt), down = LEAP.land(off);
  const notes = stairNotes(a), S = BEAT / 4, PX = LAB_SCALE, B = CAST.body;
  // her stride lands the right foot on whole cycles: the foot that lands on the first note takes the first tread, so
  // she goes from her stride into the stair without a stutter
  const first = mod(Math.round(2 * runPhaseAt(notes[0]!)), 2);
  const noteOf = (j: number) => notes[0]! + j * S;
  /** The lab x (px) under her feet centre at u: a point at lab x X is X - lab(u) px ahead of her feet. */
  const lab = (u: number) => run.scrollAt(u) + herXAt(u);
  /** Her feet's height in the picture at u (px): she rises a step on each note, jumps off the top and lands. */
  const feetY = (u: number) => floorY - climbAt(a, u) + LEAP.at(u, off);
  /** Where her stride has foot `side` at u: px ahead of her feet centre, its height in the picture (px), its pitch. */
  const strideFoot = (side: number, u: number) => {
    const g = gait(CAST.body.prop, runPhaseAt(u), gaitAt(u)), f = side ? g.footL : g.footR;
    return { x: f[2] * PX * LAB_FORE, y: feetY(u) + f[1] * PX, pitch: (side ? g.footPitchL : g.footPitchR) ?? 0 };
  };
  // From bar 45 her stride lands a foot on beat 1, on the grid, and it stands in her stride. Then her steps are set
  // like the stair's (`footholds`): each foot makes one swing to its next footfall on the grid (the floor on each
  // eighth up to the stair, then the treads), at rest on the floor at both ends. The other foot goes over from her
  // stride on beat 1, in its swing; the foot of beat 1 as it leaves the floor
  const pb = runPhaseAt(run.adaptFrom), beatSide = mod(Math.round(2 * pb), 2);
  // A standing foot stays down while it is under her: from FLOOR_REACH px ahead of her feet to as far behind, so her
  // hips keep the height of her plain run (a foot further out would pull them down into a crouch)
  const FLOOR_REACH = 70;
  // Her footholds: the floor, then tread j (4 and 5 lie past the top: she is in the air before she gets there). Tread
  // j is a foot's for a sixteenth from note j, the top one until she runs off it; its ankle joint lands PLANT ahead of
  // its riser. On beat 1 a foot lands where her stride puts it (its ankle joint), on the eighths after FLOOR_REACH
  // ahead of her feet; each stands until it is FLOOR_REACH behind
  const g1 = gait(CAST.body.prop, runPhaseAt(run.adaptFrom), gaitAt(run.adaptFrom));
  const b1x = PX * B.pivots({ ...g1, yaw: LAB_TURN })[beatSide ? 'L' : 'R'][0];
  const floorHolds: Foothold[] = [
    { side: beatSide, kind: 'floor', from: run.adaptFrom, to: run.adaptFrom + (b1x + FLOOR_REACH) / run.speedAt(run.adaptFrom), X: lab(run.adaptFrom) + b1x, y: floorY },
    ...[0.5, 1, 1.5].map((dp): Foothold => {
      const td = run.timeAt(pb + dp);
      return { side: mod(beatSide + 2 * dp, 2), kind: 'floor', from: td, to: td + (2 * FLOOR_REACH) / run.speedAt(td), X: lab(td) + FLOOR_REACH, y: floorY };
    }),
  ];
  // past the top a foot reaches only 44 px ahead of her feet: she is in the air, and the top tread is behind her
  const holds: Foothold[] = [...floorHolds, ...[0, 1, 2, 3, 4, 5].map((j): Foothold => ({
    side: j % 2 === 0 ? first : 1 - first, kind: j > 3 ? 'air' : 'step', from: noteOf(j), to: j === 3 ? off : noteOf(j + 1), X: lab(noteOf(j)) + 44 + (j > 3 ? 0 : STAIR.PLANT),
    y: floorY - STAIR.RISE * (Math.min(j, 3) + 1),
  }))];
  const { pivot, foot: stairFoot } = footholds({
    body: B, free, holds, from: run.adaptFrom, ground: lab, speed: run.speedAt, scale: PX, floor: floorY, stride: strideFoot, swing: STAIR_SWING,
  });
  return { off, down, notes, S, first, lab, pivot, feetY, holds, stairFoot };
}
