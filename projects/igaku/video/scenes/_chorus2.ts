// The beats of chorus 2 (plate 6, `chorus.ts` with set 2) after the versus screen (`_versus.ts`): the coil, the 偽
// idol and the covered ears. Each beat draws one part of the page on the sheet. `chorus.ts` picks the beat and prints.
import type { AudioData } from '@pve/engine/audio';
import type { Line, Lyrics } from '@pve/engine/lyrics';
import { clamp01, lerp, prog, rnd, springImpulse } from '@pve/engine/util';
import { FONT, H, P, W, label, tone, type Pt } from './_print2d';
import { clearMask } from './_textmask';
import { circle, fillAll, flash, inkRect, reticle } from '@pve/engine/draw2d';
import { backOut, clone, count, ease, easeIO, easeIn, pulse, teto } from './_kit';
import { bubble, kanji, strip } from './_type2d';
import { streamed } from '@pve/engine/lyricline';
import { BEAT, barAt, barBeat } from './_time';
import { CAST } from './_cast';
import { yu } from './_chorus';
import { hatAt } from './_hats';

/** What each beat of chorus 2 gets from the scene: the sheet, the time, the song. */
export interface Two {
  c: CanvasRenderingContext2D;
  t: number;
  /** t held on the 24 fps grid. */
  th: number;
  /** The kick at th. */
  k: number;
  a: AudioData;
  L: Line[];
  /** The song's lyrics, for her lip-sync. */
  lyrics: Lyrics;
  /** The end of the clip. */
  end: number;
}

/** The scope of the coil on the sheet (px): its box, and the y of its middle line. */
const SCOPE = { x: 340, y: 112, w: 1520, h: 720, mid: 112 + 360 };

/**
 * The curtain between the versus screen and the coil: two crimson drapes close from the left and the right, as in a
 * theatre (`shut` 0 open .. 1 closed at the middle). The cloth hangs in pleats that sway (`t`), and its lower end
 * trails behind the rail while a drape is drawn. The versus screen closes on her pose over its last beat; the coil
 * opens behind it.
 */
export function curtain(c: CanvasRenderingContext2D, shut: number, t: number) {
  if (shut <= 0) return;
  // open (`shut` 0) the whole drape, its swaying pleats and its hem too, lies past the side of the frame (`off`), so
  // it leaves the picture before it stops
  const s = clamp01(shut), full = W / 2 + 40, N = 8, STEP = 54, moving = 4 * s * (1 - s), off = 70 * (1 - s), sway = clamp01(s * 6);
  for (const dir of [1, -1]) {
    const ph = dir > 0 ? 0 : 2.3;
    // the inner edge of the drape at height y (px from its side of the frame): the foot of the cloth trails
    const edge = (y: number) => (full + off) * s - off - 170 * moving * (y / H) ** 2 + 12 * moving * Math.sin(y / 120 + t * 9 + ph);
    // a line down the cloth at u of its width: it sways, more near the free edge
    const fold = (u: number, y: number) => u * edge(y) + sway * (5 + 12 * u) * Math.sin(y / 170 + u * 14 + t * 4 + ph);
    /** Fill the band between two lines down the cloth. */
    const band = (xa: (y: number) => number, xb: (y: number) => number, col: string) => {
      c.beginPath();
      for (let y = 0; y <= H + STEP; y += STEP) c.lineTo(xa(y), y);
      for (let y = H + STEP; y >= 0; y -= STEP) c.lineTo(xb(y), y);
      c.closePath(); c.fillStyle = col; c.fill();
    };
    c.save();
    // the right drape is the left one in a mirror
    if (dir < 0) { c.translate(W, 0); c.scale(-1, 1); }
    band(() => -40, edge, P.red);
    // the pleats: an ink shadow that gets wide and narrow down the cloth, and a paper light on the ridge
    for (let i = 0; i < N; i++) {
      const u = (i + 0.55) / N, pw = 1 / N;
      band((y) => fold(u, y), (y) => fold(u, y) + edge(y) * pw * (0.2 + 0.14 * Math.sin(y / 210 + i * 2.1 + ph)), P.ink);
      band((y) => fold(u - pw * 0.42, y), (y) => fold(u - pw * 0.42, y) + 4 * sway, P.paper);
    }
    // the hem of the free edge
    band((y) => edge(y) - 30, edge, P.ink);
    band((y) => edge(y) - 22, (y) => edge(y) - 12, P.paper);
    c.restore();
  }
}

/** The cut from the versus screen into the coil: bar 75 beat 1 (the kick and the hit after the snare fill). */
export const coilAt = (a: AudioData) => barAt(a, 74);

/** 音が→機能: her coil divides into four sines. */
export function coil(o: Two) {
  const { c, t, th, a, L } = o;
  // ---------- 音が→機能: her sound is one big coil. It divides as a cell does, down the picture: one coil into two
  // (beat 2), two into four (beat 4). Each of the four is one part of her sound. On beat 6 each part is made a
  // plain sine: y = 機能(t) ----------
  const s0 = L[46]!.start, g0 = a.downbeats[0]!, n = (t - g0) / BEAT - Math.ceil((s0 - g0) / BEAT - 0.05), nh = n - (t - th) / BEAT;
  const { x: vx, y: vy, w: vw, h: vh, mid } = SCOPE;
  const d1 = backOut((n - 2) / 0.6), d2 = backOut((n - 4) / 0.6), flat = ease((n - 6) / 0.35);
  // The four parts: how many turns each makes across the picture. Her sound is the sum of the four: one coil that is
  // not regular. The turn counts are near to each other, so the sum is a coil with turns that grow and get small
  // along it (parts that are multiples of one count sum to turns with a hook, which does not read as a coil). Each
  // division takes the sum apart (4 parts, 2 + 2, then 1 each), and a part alone is a clean coil. No drum shakes the
  // shape: the curve goes along the picture at one even rate, as a signal does
  const F = [9, 12, 17, 26];
  // a part gets its new size quickly at a division, so the curves that come out of it do not stay on each other
  const q1 = ease((n - 2) / 0.25), q2 = ease((n - 4) / 0.25);
  // the radius of each part (px): in the sum of four, in a sum of two, alone
  // the coil grows out of the flat line of the cut (`signalCut`) on bar 75 beat 1, with an overshoot
  const t0 = coilAt(a), born = backOut((t - t0) / 0.22);
  const R0 = [[150, 84], [60, 36], [40, 70], [26, 36]].map(([r4, r2]) => lerp(lerp(r4!, r2!, q1), 62, q2)), R = R0.map((v) => v * (1 - flat) * born);
  const wave = 56 * flat, lw = lerp(lerp(18, 12, q1), 8, q2);
  const cyOf = (k: number) => mid + (k < 2 ? -1 : 1) * 172 * d1 + (k % 2 ? 1 : -1) * 86 * d2;
  const groups = n < 2 ? [[0, 1, 2, 3]] : n < 4 ? [[0, 1], [2, 3]] : [[0], [1], [2], [3]], shown = groups.map((g) => g[0]!);

  // the room round the scope is a dark screen of tone, so the scope is the bright thing in it. She stands in a lit
  // booth, and the box over her shows how strong each of the four parts is
  fillAll(c, tone(0.3));
  inkRect(c, 24, 318, 292, 600, P.paper, 6, P.ink);
  c.fillStyle = P.ink; c.fillRect(24, 42, 292, 258);
  label(c, 'SPECTRUM', 40, 76, { size: 24, font: 'mono', color: P.paper });
  // the bars jump on each hat of the Hh stem by the hat's strength, the high parts most (a hat is high sound)
  const hp = hatAt(th);
  for (let k = 0; k < 4; k++) {
    const h = Math.min(170, Math.round(R0[k]! * 1.1 + hp * (10 + 11 * k)));
    c.fillStyle = flat > 0.5 ? P.green : P.red; c.fillRect(46 + k * 66, 262 - h, 46, h);
    label(c, `f${k + 1}`, 69 + k * 66, 290, { size: 22, font: 'mono', align: 'center', color: P.paper });
  }
  c.fillStyle = P.ink; c.fillRect(vx, 42, vw, 58);
  label(c, 'FOURIER // 音 = f1 + f2 + f3 + f4', vx + 24, 82, { size: 30, font: 'mono', color: P.paper });
  label(c, nh >= 6 ? 'y = 機能(t)' : `分裂 ×${shown.length}`, vx + vw - 24, 82, { size: 30, font: 'mono', align: 'right', color: nh >= 6 ? P.green : P.red });

  c.fillStyle = P.paper; c.fillRect(vx, vy, vw, vh);
  c.strokeStyle = tone(0.86); c.lineWidth = 2;
  for (let gx = vx + 95; gx < vx + vw; gx += 95) { c.beginPath(); c.moveTo(gx, vy); c.lineTo(gx, vy + vh); c.stroke(); }
  // the word of the line stands behind the curves: her sound, then what it is made into
  label(c, nh >= 6 ? '機能' : '音', vx + vw / 2, mid + (nh >= 6 ? 190 : 230), { size: nh >= 6 ? 520 : 640, font: 'gothic', weight: 900, align: 'center', color: tone(0.9) });
  // the walls between the coils: each grows from the middle when its coil divides
  c.strokeStyle = P.ink; c.lineWidth = 4; c.setLineDash([18, 12]);
  for (const [y, d] of [[mid, d1], [mid - 172, d2], [mid + 172, d2]] as const) {
    const hw = Math.round((vw / 2) * clamp01(d));
    if (hw > 0) { c.beginPath(); c.moveTo(vx + vw / 2 - hw, y); c.lineTo(vx + vw / 2 + hw, y); c.stroke(); }
  }
  c.setLineDash([]);

  c.save();
  c.beginPath(); c.rect(vx, vy, vw, vh); c.clip();
  // the axis of each coil, with a tick at each line of the grid
  c.strokeStyle = tone(0.55); c.lineWidth = 2;
  c.beginPath();
  for (const k of shown) {
    const y = Math.round(cyOf(k));
    c.moveTo(vx, y); c.lineTo(vx + vw, y);
    for (let gx = vx + 95; gx < vx + vw; gx += 95) { c.moveTo(gx, y - 8); c.lineTo(gx, y + 8); }
  }
  c.stroke();
  // a curve is a helix (or a sum of helices) seen from the side, drawn as her coil in verse 1: one red line with an
  // ink edge, no shade. The scope shows it as a triggered trace: a beam sweeps it from left to right once a beat and
  // the trigger starts each sweep at the same point of the wave, so the wave holds still and only jitters a little
  // from sweep to sweep (and drifts slowly). Behind the beam the trace of the last sweep is still there, faint, as on
  // the phosphor of a scope. Each sweep of each trace (by its first part `k0`) triggers a small random time after its
  // beat (up to a 20th of it) and jitters on its own, as channels of a real scope do. Each kick makes all the curves a
  // little bigger at one time, and they go back with no swing
  const kick = a.lastHit('kick', t, 0.2), big = 1 + (kick ? 0.14 * Math.exp(-(t - kick[0]) * 9) : 0);
  const rollOf = (s: number, k0: number) => 0.004 * s + (rnd(s * 13 + k0 * 101 + 7)() - 0.5) * 0.03;
  const traceAt = (g: readonly number[], q: number, roll: number): Pt => {
    let x = vx + 10 + q * (vw - 20), y = cyOf(g[0]!);
    for (const k of g) {
      const an = F[k]! * (q * Math.PI * 2 - roll), sn = Math.sin(an);
      x += sn * R[k]! * 0.5;
      y -= (Math.cos(an) * R[k]! + sn * wave) * big;
    }
    return [x, y];
  };
  const col = flat > 0.5 ? P.green : P.red;
  c.lineJoin = 'round';
  for (const g of groups) {
    // the sweeps of this trace: sweep s runs from its trigger (beat s + a small random delay) to the next trigger
    const k0 = g[0]!, trig = (s: number) => s + 0.05 * rnd(s * 29 + k0 * 17 + 31)(), s1 = Math.floor(n);
    const sweep = n < trig(s1) ? s1 - 1 : s1, beam = (n - trig(sweep)) / (trig(sweep + 1) - trig(sweep));
    const N = F[g[g.length - 1]!]! * 18, cut = Math.round(beam * N);
    // the sweep before, from the beam on (faint), then this sweep up to the beam
    for (const [i0, i1, roll, alpha] of [[cut, N, rollOf(sweep - 1, k0), 0.35], [0, cut, rollOf(sweep, k0), 1]] as const) {
      if (i1 <= i0) continue;
      c.beginPath();
      for (let i = i0; i <= i1; i++) { const [x, y] = traceAt(g, i / N, roll); if (i > i0) c.lineTo(x, y); else c.moveTo(x, y); }
      c.globalAlpha = alpha;
      c.lineWidth = lw * 1.5; c.strokeStyle = P.ink; c.stroke();
      c.lineWidth = lw; c.strokeStyle = col; c.stroke();
      c.globalAlpha = 1;
    }
    // the beam: a bright dot with a glow, at the head of the trace
    const [bx, by] = traceAt(g, cut / N, rollOf(sweep, k0));
    circle(c, bx, by, lw * 2.2); c.fillStyle = col; c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1;
    circle(c, bx, by, lw * 0.9); c.fillStyle = P.paper; c.fill(); c.lineWidth = 4; c.strokeStyle = col; c.stroke();
  }
  c.restore();
  // the moment of a division: a red line where the coil comes apart
  for (const [at, ys] of [[2, [mid]], [4, [mid - 172, mid + 172]]] as const) {
    const age = (nh - at) * BEAT;
    if (age >= 0 && age < 0.1) { c.fillStyle = P.red; for (const y of ys) c.fillRect(vx, y - 7, vw, 14); }
  }
  for (const g of groups) {
    const k = g[0]!, y = Math.round(cyOf(k)), turns = `×${g.map((j) => F[j]).join('+')}`;
    if (nh >= 4) {
      c.fillStyle = nh >= 6 ? P.green : P.ink; c.fillRect(vx + 14, y - 78, nh >= 6 ? 190 : 76, 44);
      label(c, nh >= 6 ? `f${k + 1} = 機能` : `f${k + 1}`, vx + 26, y - 45, { size: 30, font: 'mono', color: P.paper });
    }
    // how many turns its parts make
    c.fillStyle = P.ink; c.fillRect(vx + vw - 34 - turns.length * 18, y - 78, 20 + turns.length * 18, 44);
    label(c, turns, vx + vw - 26, y - 45, { size: 30, font: 'mono', align: 'right', color: P.paper });
  }
  c.lineWidth = 6; c.strokeStyle = P.ink; c.strokeRect(vx, vy, vw, vh);

  // Teto hears her voice come apart: she starts at each division
  const cutAge = nh >= 6 ? (n - 6) * BEAT : nh >= 4 ? (n - 4) * BEAT : nh >= 2 ? (n - 2) * BEAT : 9, lost = Math.exp(-cutAge * 7);
  teto(c, a, t, 175, 898, 0.56, 'idle', {
    yaw: 0.55, eyes: lost > 0.5 ? 'wince' : 'half', mouth: 'frown', headPitch: 0.12 * lost, shrug: 0.4 * lost,
    armR: 0.72, elbowR: 1.5, armL: 0.25, elbowL: 0.45, drillMood: -0.15 * shown.length,
  });
  strip(c, L[46]!, t);
  // the cut: the curtain that closed on the versus screen opens again on the coil over a beat and a half
  curtain(c, 1 - ease((t - t0) / (1.5 * BEAT)), t);
}

/** The box of the idol sprite on the sheet (x, y, w, h): the plaque on the plinth and the colossal 偽. */
const IDOL_BOX = [880, 40, 760, 730] as const;
let IDOL_SPRITE: HTMLCanvasElement | null = null;
/** The plaque and the 偽 of the idol, drawn once into a sprite whose text mask is cleared (see `idol`). */
function idolSprite(): HTMLCanvasElement {
  if (IDOL_SPRITE) return IDOL_SPRITE;
  const cv = document.createElement('canvas');
  cv.width = IDOL_BOX[2]; cv.height = IDOL_BOX[3];
  const g = cv.getContext('2d')!;
  g.translate(-IDOL_BOX[0], -IDOL_BOX[1]);
  label(g, 'CERTIFIED IDOL // 正常 = 偽', 1260, 745, { size: 24, font: 'mono', align: 'center', color: P.paper });
  kanji(g, '偽', 1260, 636, 580, { color: P.ink, shade: P.red, depth: 22 });
  clearMask(cv);
  return (IDOL_SPRITE = cv);
}

/** 人が→偽りに集まる: the crowd walks to the 偽 idol. Print it on an ink ground. */
export function idol(o: Two) {
  const { c, t, th, a, L } = o;
  // ---------- 人が→偽りに集まる: monumental 偽 idol & pilgrimage swarm ----------
  const step = count(a, 'kick', L[47]!.start, t) + pulse(a, 'kick', t, 9, 0.7) * 0.3, u = clamp01(step / 6);
  // the crowd walks in step: one step on each hat
  const hatN = count(a, 'hat', L[47]!.start, th);
  fillAll(c, P.ink);
  // a row of stage searchlights on the far floor points at the sky: on each beat they swing to the next figure (a fan
  // out, a fan in, a cross, a lean to one side, then the other) in a quarter of a beat and hold it. The cone of the
  // altar covers the beams in the middle
  const bb = barBeat(a), rise = bb(78, 3);
  {
    const n = 8, f = (t - a.downbeats[0]!) / BEAT, k = Math.floor(f), q = ease(clamp01((f - k) / 0.25));
    const FIGS = [
      (i: number) => (i / (n - 1) - 0.5) * 0.9,
      (i: number) => -(i / (n - 1) - 0.5) * 0.55,
      (i: number) => (i % 2 ? 0.38 : -0.38),
      () => 0.32,
      () => -0.32,
    ];
    const fig = (b: number) => FIGS[((b % FIGS.length) + FIGS.length) % FIGS.length]!;
    for (let i = 0; i < n; i++) {
      const x = 110 + i * 243, y = 470, ang = lerp(fig(k - 1)(i), fig(k)(i), q), dx = Math.sin(ang), dy = -Math.cos(ang);
      const L = 1500, w0 = 8, w1 = 90;
      c.beginPath();
      c.moveTo(x - w0 * -dy, y - w0 * dx); c.lineTo(x + w0 * -dy, y + w0 * dx);
      c.lineTo(x + dx * L + w1 * -dy, y + dy * L + w1 * dx); c.lineTo(x + dx * L - w1 * -dy, y + dy * L - w1 * dx);
      c.closePath(); c.fillStyle = tone(0.42); c.fill();
      c.beginPath();
      c.moveTo(x, y); c.lineTo(x + dx * L + 0.35 * w1 * -dy, y + dy * L + 0.35 * w1 * dx); c.lineTo(x + dx * L - 0.35 * w1 * -dy, y + dy * L - 0.35 * w1 * dx);
      c.closePath(); c.fillStyle = tone(0.72); c.fill();
      // the lamp head: an ink can with a crimson rim
      c.save(); c.translate(x, y); c.rotate(ang);
      c.fillStyle = P.red; c.fillRect(-20, -18, 40, 36);
      c.fillStyle = tone(0.15); c.fillRect(-15, -12, 30, 26);
      c.restore();
    }
  }

  // the light on the 偽 altar: a cone with a soft edge (a halftone band on each side)
  c.beginPath();
  c.moveTo(1000, -20); c.lineTo(1520, -20); c.lineTo(2080, 920); c.lineTo(420, 920);
  c.closePath();
  c.fillStyle = tone(0.4); c.fill();
  c.beginPath();
  c.moveTo(1060, -20); c.lineTo(1460, -20); c.lineTo(1960, 920); c.lineTo(540, 920);
  c.closePath();
  c.fillStyle = P.paper; c.fill();

  // Each of the first six kicks of the shot (one on each beat) drops a banner from the dark over the crowd
  const drops = a.events('kick', L[47]!.start, L[47]!.end).filter(([, v]) => v >= 0.5).slice(0, 6).map(([at]) => at).filter((at) => at <= t);
  const BANNERS = [[730, 200, '正常'], [1690, 240, '公認'], [590, 260, '平均'], [1830, 320, '安心'], [450, 330, '推奨'], [1760, 150, '偽']] as const;
  // the banners sway as pendulums: one even swing over two beats, out to one side on an off beat (the "and" of a
  // beat) and to the other side on the next, so each off beat is the end of a swing (-1..1). On the song time, not
  // the 24 fps hold, so the swing is smooth
  const g0 = a.downbeats[0]!;
  const offSwing = (u: number) => Math.cos(Math.PI * ((u - g0) / BEAT - 0.5));
  BANNERS.forEach(([x, len, text], i) => {
    const at = drops[i];
    if (at === undefined) return;
    const age = t - at, h = Math.round(len * backOut(age / 0.2));
    // it swings only with the off beats; the banners next to each other swing against each other, and its drop does
    // not swing it. Each banner has a small random lag (up to a fifth of a beat) and size of swing, so they do not
    // move as one
    const rb = rnd(i * 7 + 5), lag = (rb() - 0.5) * 0.4 * BEAT, amp = 0.016 + 0.014 * rb();
    c.save();
    c.translate(x, -10);
    c.rotate((i % 2 ? -1 : 1) * amp * offSwing(t - lag));
    c.fillStyle = P.paper; c.fillRect(-45, 0, 90, h + 10);
    c.fillStyle = P.red; c.fillRect(-45, h - 6, 90, 16);
    [...text].forEach((g, j, all) => label(c, g, 0, h - 34 - (all.length - 1 - j) * 70, { size: 64, font: 'gothic', weight: 900, align: 'center', color: P.ink }));
    c.restore();
  });

  // a slow crimson halftone sunburst behind the 偽 idol (clipped inside the spotlight); it turns at one even rate
  c.save();
  c.beginPath();
  c.moveTo(1060, -20); c.lineTo(1460, -20); c.lineTo(1960, 920); c.lineTo(540, 920);
  c.closePath(); c.clip();
  c.translate(1260, 470);
  c.rotate(th * 0.25);
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -52); c.lineTo(900, 52); c.closePath();
    c.fillStyle = i % 2 === 0 ? CAST.style.dots(c, 1) : tone(0.92); c.fill();
  }
  c.restore();

  // the floor: lines to the altar, and the rings that the crowd walks on
  c.strokeStyle = tone(0.75); c.lineWidth = 2.5;
  for (let i = -7; i <= 7; i++) {
    c.beginPath(); c.moveTo(1260 + i * 40, 540); c.lineTo(1260 + i * 260, 920); c.stroke();
  }
  for (let i = 1; i <= 5; i++) { c.beginPath(); c.ellipse(1260, 700, i * 192, i * 90, 0, 0, Math.PI); c.stroke(); }

  // A crowd of 420 clones on the floor round the altar, seen from high up (the camera is three clones high and the
  // horizon is at y = 380): a clone at depth z stands at y = 380 + 520 / z and its size is 0.2 / z, so the crowd lies
  // on the floor, big near the lens and small to the horizon. The altar is at z = 1.625. The clones start all over
  // the floor, also behind the lens, and come together round the altar. A clone nearer than z = 0.7 is under the
  // lyric strip. The sizes go in steps, so one sprite serves many clones
  const r = rnd(77), crowd: { x: number; y: number; sc: number; ph: number }[] = [];
  for (let i = 0; i < 420; i++) {
    const ang = r() * Math.PI * 2, far = 1 + Math.sqrt(r()) * 4, near = 0.5 + Math.sqrt(r()) * 1.5, sn = Math.sin(ang);
    // the floor in front of the altar is short (the lens is near), the floor behind it is long
    const d = lerp(far, near, ease(u * (0.65 + r() * 0.65))), z = 1.625 + sn * d * (sn < 0 ? 0.45 : 1.6);
    if (z < 0.7) continue;
    const x = 1260 + (Math.cos(ang) * d * 680) / z;
    if (x < -80 || x > 2000) continue;
    crowd.push({ x, y: 380 + 520 / z, sc: Math.max(0.04, Math.round((0.2 / z) * 50) / 50), ph: i * 1.7 });
  }
  crowd.sort((p, q) => p.y - q.y);
  // the shadows go away from the light of the altar: all in one path, under every clone
  c.beginPath();
  for (const m of crowd) {
    const dx = m.x - 1260, dy = m.y - 700, dl = Math.hypot(dx, dy) || 1, len = 900 * m.sc;
    c.moveTo(m.x - 40 * m.sc, m.y); c.lineTo(m.x + 40 * m.sc, m.y); c.lineTo(m.x + (dx / dl) * len, m.y + (dy / dl) * len * 0.6);
    c.closePath();
  }
  c.fillStyle = tone(0.45); c.fill();
  const walker = (m: { x: number; y: number; sc: number; ph: number }) => {
    const w = hatN * (Math.PI / 2) + m.ph, moving = 1 - u * 0.78, sc = m.sc, y = m.y - 50 * sc * Math.abs(Math.sin(w)) * moving;
    // a far clone is too small to show its tilt: stamp it straight
    if (sc < 0.1) { clone(c, Math.round(m.x), Math.round(y), sc, { lw: 8 }); return; }
    c.save();
    c.translate(m.x, y);
    c.rotate(0.08 * Math.sin(w) * moving);
    clone(c, 0, 0, sc, { lw: 8 });
    c.restore();
  };
  crowd.filter((m) => m.y < 695).forEach(walker);

  // altar plinth + colossal 偽 idol
  c.fillStyle = P.ink;
  c.fillRect(960, 712, 600, 48);
  c.fillRect(1010, 678, 500, 36);
  // the rising note of bar 78 beat 3: on each of its four sixteenths the 偽 lifts off its plinth by a step (it snaps up
  // and settles) and its halo widens, up to the ユ！ of beat 4
  const steps = [0, 1, 2, 3].reduce((s, j) => s + backOut(clamp01((t - rise - j * (BEAT / 4)) / 0.07)), 0);
  const lift = Math.round(34 * steps);
  c.lineWidth = 10; c.strokeStyle = P.red; circle(c, 1260, 400 - lift, 330 + 22 * steps); c.stroke();
  c.lineWidth = 3; c.strokeStyle = P.ink; circle(c, 1260, 400 - lift, 352 + 22 * steps); c.stroke();
  // the plaque and the colossal 偽 come from one sprite with no text mask: the clones that walk in front of them are
  // fills, and over text the print would show them flat (no halftone). The 偽 (the sprite above sheet y 712) lifts;
  // the plaque under it stays on the plinth
  const spr = idolSprite(), cut = 712 - IDOL_BOX[1], [bx, by, bw, bh] = IDOL_BOX;
  c.drawImage(spr, 0, 0, bw, cut, bx, by - lift, bw, cut);
  c.drawImage(spr, 0, cut, bw, bh - cut, bx, by + cut, bw, bh - cut);

  crowd.filter((m) => m.y >= 695).forEach(walker);

  label(c, `参拝者 ${String(Math.round(lerp(108, 99999, u * u))).padStart(5, '0')}`, 40, 76, { size: 34, font: 'mono', color: P.paper });

  // isolated real Teto in the dark foreground shadow on the left, looking up at the giant 偽
  teto(c, a, t, 225, 905, 0.5, 'idle', { yaw: 1.32, headPitch: -0.32, eyes: 'half', look: [1, -0.55] });
  reticle(c, 92, 410, 266, 220, { color: P.red, lw: 6, tag: { text: '本物 // 孤立', size: 28, family: FONT.mono, color: P.paper } });

  strip(c, L[47]!, t);
  yu(c, t, bb(78, 4), 693, 662, 360);
}

/** 塞がってしまえよ耳 .. クチョォ: she covers her ears; the chat and the waves break on her hands. */
export function ears(o: Two) {
  const { c, t, th, k, a, L, end } = o;
  // ---------- 塞がってしまえよ耳 -> 届いてないみたいねぇ -> クチョォ ----------
  // Keep Teto holding her ears all the way to the end of Chorus 2 (116.112).
  // On クチョォ (115.755), Dr. Kidori's acoustic assault rebounds off her shut ears into a crimson feedback loop,
  // handing off seamlessly to Outro's DIAGNOSE(DR_KIDORI) crash.
  const uEnd = prog(t, L[48]!.start, end);
  const kucho = t >= L[52]!.start;
  const uk = prog(t, L[52]!.start, end);
  const waveSpeed = kucho ? -920 : 560; // reverses/rebounds violently on クチョォ!

  // acoustic shockwaves from both sides breaking on her hands
  // the waves (background) beat with the hats of the Hh stem: each hat thickens their lines by its strength
  const hp = hatAt(th);
  for (const s of [-1, 1]) {
    const cx = 960 + s * 1150;
    c.save();
    // the waves do not get into the bubble round her
    c.beginPath(); c.rect(s < 0 ? 0 : 960, 0, 960, 900); c.arc(960, 480, 470 + 16 * k, 0, Math.PI * 2); c.clip('evenodd');
    for (let i = 0; i < 7; i++) {
      const raw = (th * waveSpeed + i * 135) % 945;
      const rr = ((raw + 945) % 945) + 55;
      const isRed = kucho || (t >= L[50]!.start && i % 2 === 0);
      // every second wave is a band: tone, then crimson from 届いてない
      if (i % 2 === 0) {
        c.beginPath(); c.arc(cx, 500, rr + 67, 0, Math.PI * 2); c.arc(cx, 500, rr, 0, Math.PI * 2, true);
        c.fillStyle = isRed ? P.red : tone(0.78); c.fill();
      }
      circle(c, cx, 500, rr);
      c.lineWidth = ((kucho ? 16 : 12) * (1 - rr / 1060) + 4) * (1 + 0.6 * hp);
      c.strokeStyle = isRed ? P.red : P.ink;
      c.stroke();
    }
    c.restore();
    // the level of his voice at that ear: it goes up to the end
    const lit = Math.round(14 * clamp01(0.3 + 0.5 * uEnd + 0.35 * k));
    for (let j = 0; j < 14; j++) {
      c.fillStyle = j >= lit ? tone(0.8) : j >= 10 ? P.red : P.ink;
      c.fillRect(s < 0 ? 40 + j * 20 : 1866 - j * 20, 826, 14, 54);
    }

    // impact rays & diamond sparks thrown off her palms
    for (let i = 0; i < 7; i++) {
      const ang = (i - 3) * 0.28, x0 = 960 + s * 355, y0 = 480;
      const l0 = 20 + 28 * k, l1 = (kucho ? 120 : 78) + 65 * k;
      c.beginPath(); c.moveTo(x0 + s * Math.cos(ang) * l0, y0 + Math.sin(ang) * l0); c.lineTo(x0 + s * Math.cos(ang) * l1, y0 + Math.sin(ang) * l1);
      c.lineWidth = kucho ? 12 : 9; c.strokeStyle = P.red; c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const rr = ((th * 560 + i * 150) % 900) + 60, age = (rr - (1150 - 400)) / 560;
      if (age < 0 || age > 0.28) continue;
      const r = rnd(i * 13 + (s < 0 ? 1 : 2) + Math.floor((th * 560 + i * 150) / 900) * 31), x0 = 960 + s * 395, y0 = 470;
      for (let q = 0; q < 8; q++) {
        const ang = (r() - 0.5) * 2.3, v = 520 + r() * 740, sz = 9 + r() * 11;
        const x = x0 + s * Math.cos(ang) * v * age, y = y0 + Math.sin(ang) * v * age + 600 * age * age;
        c.save();
        c.translate(x, y); c.rotate(ang + r() * 3);
        c.beginPath(); c.moveTo(-sz, 0); c.lineTo(0, -sz * 0.35); c.lineTo(sz, 0); c.lineTo(0, sz * 0.35); c.closePath();
        c.fillStyle = kucho || q % 3 === 0 ? P.red : P.ink; c.fill();
        c.restore();
      }
    }
  }
  // the edge of the bubble: the waves stop on it (one circle, drawn over the waves of both sides)
  c.beginPath(); c.arc(960, 480, 470 + 16 * k, 0, Math.PI * 2);
  c.lineWidth = 26; c.strokeStyle = P.paper; c.stroke();
  c.lineWidth = 8; c.strokeStyle = kucho ? P.red : P.ink; c.stroke();

  // escalating Dr. Kidori chat swarm from both sides
  const jitter = kucho ? (Math.sin(th * 90) * 14) : 0;
  const b1 = 'ご安心ください。', b2 = '平均化します。';
  bubble(c, 36 + jitter, 62, 470, b1, streamed(b1, t, L[48]!.start, 20, 24), t, { size: 42, cols: 9 });
  bubble(c, 1414 - jitter, 580, 470, b2, streamed(b2, t, L[48]!.start + 0.55, 20, 24), t, { size: 42, cols: 9 });
  if (t >= L[50]!.start) {
    const b3 = '聞こえていますか？', b4 = '投薬を増量します。';
    bubble(c, 36 - jitter, 310, 480, b3, streamed(b3, t, L[50]!.start, 24, 24), t, { size: 40, cols: 10 });
    bubble(c, 1404 + jitter, 96, 480, b4, streamed(b4, t, L[50]!.start + 0.35, 24, 24), t, { size: 40, cols: 10 });
  }
  if (t >= L[51]!.start) {
    const b5 = '応答なし // 404', b6 = '再送信中...';
    bubble(c, 48 + jitter, 585, 450, b5, streamed(b5, t, L[51]!.start, 30, 24), t, { size: 34, cols: 13, tag: 'ALERT' });
    bubble(c, 1420 - jitter, 345, 450, b6, streamed(b6, t, L[51]!.start + 0.25, 26, 24), t, { size: 38, cols: 10, tag: 'RETRY' });
  }

  // Teto holds her ears all the way to the end of Chorus 2, slowly pushing closer and shivering harder
  const push = easeIO(uEnd);
  const sc = lerp(2.16, 2.46, push);
  const ty = lerp(2420, 2670, push);
  const trAmp = 1 + 1.15 * uEnd + (kucho ? 1.5 : 0);
  const tr = (Math.sin(th * 47) * 0.6 + Math.sin(th * 31) * 0.4) * trAmp;
  teto(c, a, t, 960 + (kucho ? tr * 8 : 0), ty, sc, 'coverEars', {
    headYaw: 0.032 * tr,
    drillL: { sway: 0.075 * tr },
    drillR: { sway: -0.075 * tr },
  });

  // From bar 80 the hits come twice a beat. Each one is a message that flies at an ear, comes off her hand and falls
  // out of the picture
  {
    const MSG = ['平均化', '正常値', '修正案', 'ご安心', '再送信', '診断書', '投薬', '矯正'];
    a.events('hits', L[48]!.start, L[52]!.start).filter(([, v]) => v >= 0.2).forEach(([at], i) => {
      const age = t - at, s = i % 2 ? 1 : -1, px = 960 + s * 440, py = 430 + (((i * 37) % 5) - 2) * 46;
      if (age < -0.2) return;
      const x = age < 0 ? lerp(960 + s * 1150, px, easeIn(1 + age / 0.2)) : px + s * 620 * age, y = age < 0 ? py : py - 380 * age + 1700 * age * age;
      if (y > H + 160 || Math.abs(x - 960) > W / 2 + 160) return;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.rotate(age < 0 ? 0 : s * age * 8);
      inkRect(c, -110, -40, 220, 80, P.paper, 6, P.ink);
      c.fillStyle = age < 0 ? P.ink : P.red; c.fillRect(-110, -40, 220, 18);
      label(c, MSG[i % MSG.length]!, 0, 28, { size: 44, font: 'gothic', weight: 900, align: 'center', color: age < 0 ? P.ink : P.red });
      c.restore();
      flash(c, px, py, age, 0.1, 70, 80, { n: 8, inner: 0.4, seed: i, fill: P.paper, edge: P.ink });
    });
  }

  if (kucho) {
    // crimson rebound feedback overload banner + クチョォ stamp feeding directly into the over_outro slam
    const kd = springImpulse(th - L[52]!.start, 7, 0.45) * 28;
    // radial red feedback rays bursting outward behind クチョォ as uk -> 1
    if (uk > 0.15) {
      c.strokeStyle = P.red;
      c.lineWidth = Math.round(6 + 10 * uk);
      circle(c, 960, 480, Math.round(280 + 980 * ease(uk)));
      c.stroke();
    }
    inkRect(c, 460, 28, 1000, 56, P.red, 5, P.ink);
    label(c, 'SIGNAL REFUSED // FEEDBACK -> DR_KIDORI', 960, 68, { size: 34, font: 'mono', align: 'center', color: P.paper });

    kanji(c, 'クチョォ', 960, 310 - kd, 260, { color: P.red, shade: P.ink, depth: 14, font: 'gothic' });
    strip(c, L[52]!, t, { color: P.red, size: 120 });
  } else {
    const cur = [L[48]!, L[49]!, L[50]!, L[51]!].filter((l) => t >= l.start).pop()!;
    strip(c, cur, t, { color: cur.i >= 50 ? P.red : P.paper });
    yu(c, t, 113.13, 300, 760, 300);
  }
}
