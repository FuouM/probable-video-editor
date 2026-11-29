// The beats of chorus 1 (plate 3, `chorus.ts` with set 1) but the game lab (`_gamelab.ts`): the hammer line, the
// stamp line, the moles, the run at us and the flood of drills. Each beat draws one part of the page on the sheet.
// A beat that shows the 3D world returns its picture for the sheet to print under. `chorus.ts` picks the beat.
import type { AudioData } from '@pve/engine/audio';
import type { Line, Lyrics } from '@pve/engine/lyrics';
import { clamp01, lerp, rnd, smooth, springImpulse } from '@pve/engine/util';
import { H, P, W, hold, label, tone, type Pt } from './_print2d';
import { burst, circle, flash, polyline } from '@pve/engine/draw2d';
import { ease, stabLines, teto } from './_kit';
import { STRIP_TOP, strip, sung } from './_type2d';
import { BEAT, barAt } from './_time';
import { CAST, type CastPose, type Genes } from './_cast';
import { gait, RUN, SPRINT, type Gait } from '@pve/engine/figure/gait';
import { COR, TRIP } from './_flood3d';
import { MOLE, type Lines3D } from './_lines3d';
import { beatAt, fallLines, missileWarning, score, specimen, usoMissile, yu } from './_chorus';

/** Her place in the chase at us (picture px, px a unit): waist up over the lyric strip, her head clear of the top. */
const CHASE = { x: 960, y: 1850, s: 1.75 } as const;

/** What each beat of chorus 1 gets from the scene: the sheet, the time, the song and the variant of this beat. */
export interface One {
  c: CanvasRenderingContext2D;
  t: number;
  /** t held on the 24 fps grid. */
  th: number;
  a: AudioData;
  L: Line[];
  lyrics: Lyrics;
  /** The kick of this frame as a snap of the variant (0..1). */
  snap: number;
  /** The genes of the variant of this beat, and her pose from them. */
  curGenes: Genes;
  mut: CastPose;
  /** The header of the variant. */
  vname: string;
  /** The 3D world of the scene. */
  lines: Lines3D;
}

/**
 * The lyric bar in seven pieces, each with its part of the line (red, 124 px): `move` gives the shift, the turn and
 * the size of a piece from its place: `dir` is -1 (left end) .. 1 (right end), `spin` and `drop` are its own numbers
 * (-0.15 .. 0.15 and 0.5 .. 1.5).
 */
function barPieces(c: CanvasRenderingContext2D, line: Parameters<typeof sung>[1], t: number, move: (dir: number, spin: number, drop: number) => [number, number, number, number]) {
  const r = rnd(41), cuts = [-40, 250, 560, 800, 1100, 1380, 1650, W + 40].map((x, i) => [x, i % 7 ? (r() - 0.5) * 90 : 0] as const);
  for (let i = 0; i < 7; i++) {
    const [x0, s0] = cuts[i]!, [x1, s1] = cuts[i + 1]!, [dx, dy, rot, size] = move((i - 3) / 3, (r() - 0.5) * 0.3, 0.5 + r());
    c.save();
    c.translate(Math.round((x0 + x1) / 2 + dx), Math.round(975 + dy));
    c.rotate(rot);
    c.scale(size, size);
    c.translate(-(x0 + x1) / 2, -975);
    c.beginPath();
    polyline(c, [[x0 + s0, 870], [x1 + s1, 870], [x1 - s1, H + 20], [x0 - s0, H + 20]]);
    c.closePath();
    c.fillStyle = P.ink;
    c.fill();
    c.clip();
    sung(c, line, t, 70, 1030, { size: 124, color: P.red });
    c.restore();
  }
}

/**
 * The hit of a blow at (x, y) sheet px, `age` s after it (seed: the blow): ink focus lines round it for 0.1 s, on the
 * blow frame an ink star behind the paper one, a flat shock ring out over the surface (`flat`: its height to width; 0:
 * no ring, for a blow in the air),
 * and `chips` thrown up that fall away (ink splinters, or red drops of ink for a stamp).
 */
function blow(c: CanvasRenderingContext2D, x: number, y: number, age: number, seed: number, o: { flat: number; chips: 'splinter' | 'ink' }) {
  if (age < 0 || age > 0.6) return;
  const r = rnd(900 + seed);
  if (age < 0.1) {
    c.fillStyle = P.ink;
    c.beginPath();
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (r() - 0.5) * 0.2, wa = 0.015 + r() * 0.03, r0 = 120 + age * 900 + r() * 60, r1 = 1100;
      c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      c.lineTo(x + Math.cos(a - wa) * r1, y + Math.sin(a - wa) * r1);
      c.lineTo(x + Math.cos(a + wa) * r1, y + Math.sin(a + wa) * r1);
      c.closePath();
    }
    c.fill();
  }
  if (age < 0.045) burst(c, x, y, 260, { n: 12, inner: 0.45, seed: seed + 7, fill: P.ink });
  if (o.flat > 0 && age < 0.32) {
    const u = age / 0.32, rx = 60 + 720 * ease(u);
    c.beginPath();
    c.ellipse(x, y, rx, rx * o.flat, 0, 0, Math.PI * 2);
    c.lineWidth = 12 * (1 - u) + 1.5;
    c.strokeStyle = P.ink;
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.6, v = 600 + r() * 900, spin = (r() - 0.5) * 30, sz = 5 + r() * 9;
    const px = x + Math.cos(a) * v * age, py = y + Math.sin(a) * v * age + 2400 * age * age;
    c.save();
    c.translate(px, py);
    if (o.chips === 'ink') {
      circle(c, 0, 0, sz * (1 - age / 0.6));
      c.fillStyle = P.red;
      c.fill();
    } else {
      c.rotate(spin * age);
      c.fillStyle = P.ink;
      c.fillRect(-sz * 1.4, -sz * 0.35, sz * 2.8, sz * 0.7);
    }
    c.restore();
  }
}

/** カオが→鈍器: the hammer line. */
export function nails(o: One) {
  const { c, t, a, L, lyrics, mut, vname, lines } = o;
  // ---------- カオが→鈍器: a hammer that drives nails on the beat (3D, under the sheet) ----------
  const t0 = L[17]!.start;
  const { hit, p } = beatAt(a, t0, t);

  // vertical specimen scale ruler on far left
  c.save();
  c.strokeStyle = P.ink;
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(62, 160); c.lineTo(62, 840); c.stroke();
  for (let cm = 0; cm <= 160; cm += 20) {
    const ry = 840 - (cm / 160) * 660;
    c.beginPath(); c.moveTo(62, ry); c.lineTo(cm % 40 === 0 ? 86 : 74, ry); c.stroke();
    if (cm % 40 === 0) label(c, `${cm}cm`, 92, ry + 7, { size: 17, font: 'mono', color: tone(0.35) });
  }
  c.restore();

  specimen(c, vname);

  // The hammer line (3D, under the sheet): one nail on every beat. The blow: focus lines, the star at the nail head, a
  // shock ring over the plank and splinters
  {
    const [nx, ny] = lines.hammerLine(t, hit, p), age = hit >= 0 ? p * BEAT : 9;
    blow(c, nx, ny, age, hit, { flat: 0.22, chips: 'splinter' });
    flash(c, Math.round(nx), Math.round(ny), age, 0.16, 80, 120, { n: 8, inner: 0.4, seed: hit, fill: P.paper, edge: P.ink });
    label(c, `鈍器 // HIT ${String(Math.max(0, hit + 1)).padStart(2, '0')}`, 1880, 132, { size: 44, font: 'mono', align: 'right', color: P.red });
    // the hammer shows over its blow (above the lyric strip; the counter is in that box too)
    over3d(c, lines.tool2d, [0, 0, W, STRIP_TOP]);
  }

  // She fears the hammer: she watches it rise, shrinks as it comes down and flinches at each blow
  teto(c, a, t, 560, STRIP_TOP, 0.76, 'idle', (u) => {
    const b = beatAt(a, t0, u), f = b.hit >= 0 ? Math.exp(-5 * b.p) : 0, w = smooth((b.p - 0.55) / 0.4);
    return {
      ...mut,
      yaw: 0.42, pitch: -0.05 - 0.1 * f, hip: [-14 * f, 12 * f], squash: 1 - 0.07 * f,
      head: 0.05, headPitch: 0.24 * f - 0.12 * (1 - f) * (1 - w),
      look: [0.9, -0.45 + 0.4 * w], eyes: f > 0.45 ? 'wince' : 'wide', pupil: 0.6, browTilt: -0.7, browLift: 0.4,
      mouth: f > 0.45 ? 'o' : 'frown', shrug: 0.2 + 0.25 * w + 0.55 * f,
      armR: 0.2 + 0.8 * f, elbowR: 0.5 + 1.3 * f, armL: 0.3 + 0.8 * f, elbowL: 0.4 + 1.3 * f, handR: 'spread', handL: 'spread',
      drillMood: 0.3 + 0.6 * f,
      drillL: { ...mut.drillL, sway: (mut.drillL?.sway ?? 0) + 0.22 * f },
      drillR: { ...mut.drillR, sway: (mut.drillR?.sway ?? 0) - 0.22 * f },
    };
  }, lyrics);

  strip(c, L[17]!, t);
  return lines.rt3d.texture;
}

/** The box of the counter at the top right (sheet px): x, y, w, h. */
const COUNTER = [1100, 70, 820, 90] as const;

/**
 * Put a 3D solid over what the sheet holds in box `[x, y, w, h]`: the sheet is cut away there exactly where the
 * solid's outlines `polys` (sheet px) are, so the solid, printed under the sheet, shows on top. The rail of the stamp
 * line runs over the lyric bar this way, and the hammer and the stamp pass over the counter.
 */
function over3d(c: CanvasRenderingContext2D, polys: readonly (readonly Pt[])[], [x, y, w, h]: readonly [number, number, number, number]) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.beginPath();
  for (const poly of polys) {
    polyline(c, poly);
    c.closePath();
  }
  c.globalCompositeOperation = 'destination-out';
  c.fill('nonzero');
  c.restore();
}

/** The ユ！ that ends the stamp line (s). */
const YU_AT = 52.17;

/**
 * The rising notes of bar 37 beat 3 (four sixteenths from `n0`): each one slams a red 承認 seal on the picture, each
 * higher up the line of the belt and bigger, as the notes climb. The ユ！ at `end` cuts them off.
 */
function approvals(c: CanvasRenderingContext2D, t: number, n0: number, end: number) {
  const th = hold(t, 24);
  if (th < n0 || th >= end) return;
  const SEALS: [number, number, number, number][] = [[1530, 720, 120, -0.18], [1330, 520, 160, 0.1], [1120, 330, 205, -0.12], [880, 190, 255, 0.16]];
  SEALS.forEach(([x, y, r, rot], i) => {
    const age = th - (n0 + (i * BEAT) / 4);
    if (age < 0) return;
    const s = r * (1 + 0.3 * (1 - clamp01(age / 0.05)));
    if (age < 0.06) burst(c, x, y, s * 1.35, { n: 10, inner: 0.5, seed: 30 + i, fill: P.paper, edge: P.ink });
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    circle(c, 0, 0, s);
    c.fillStyle = P.paper; c.fill();
    c.lineWidth = s * 0.09; c.strokeStyle = P.red; c.stroke();
    circle(c, 0, 0, s * 0.8);
    c.lineWidth = s * 0.03; c.stroke();
    label(c, '承認', 0, s * 0.27, { size: Math.round(s * 0.78), font: 'mincho', weight: 900, align: 'center', color: P.red });
    c.restore();
  });
}

/** 偽が→権利: the stamp line. */
export function deeds(o: One) {
  const { c, t, a, L, lyrics, mut, vname, lines } = o;
  // ---------- 偽が→権利: a belt of bureaucratic 権利書 deeds (3D, under the sheet); a stamp approves one on every beat ----------
  const { hit, p } = beatAt(a, L[18]!.start, t), age = hit >= 0 ? p * BEAT : 9;
  const [mx, my] = lines.stampLine(t, hit, p);

  specimen(c, vname);
  // Counterfeit registration silhouette (crisp dashed-ink offset, ZERO alpha fade!)
  c.save();
  c.strokeStyle = tone(0.6);
  c.lineWidth = 3;
  c.setLineDash([8, 6]);
  c.strokeRect(390, 145, 340, 700);
  c.setLineDash([]);
  c.restore();
  // the blow of the stamp (behind her): focus lines, a shock ring over the deed and drops of red ink; the stamp shows
  // over it
  blow(c, mx, my, age, hit, { flat: 0.3, chips: 'ink' });
  over3d(c, lines.tool2d, [0, 0, W, STRIP_TOP]);

  // The counterfeit is pleased: she sways from beat to beat, lifts her finger and points each deed through
  teto(c, a, t, 540, STRIP_TOP, 0.76, 'idle', (u) => {
    const b = beatAt(a, L[18]!.start, u), f = b.hit >= 0 ? Math.exp(-5 * b.p) : 0, w = smooth((b.p - 0.55) / 0.4);
    const sw = Math.cos(Math.PI * (b.hit + b.p));
    return {
      ...mut,
      yaw: 0.42, hip: [10 * sw, 6 * f], body: 0.05 * sw, head: 0.07 * sw, headPitch: -0.14 + 0.16 * f,
      eyes: f > 0.4 ? 'happy' : 'half', mouth: 'smile', look: [0.9, 0.1], browTilt: 0.3, browLift: 0.3, blush: 0.5,
      armL: 0.5 + 0.3 * w - 0.25 * f, elbowL: 0.7 + 0.3 * w - 0.45 * f, armFwdL: 0.35, handL: 'point', wristL: 0.4 * f,
      armR: 0.2, elbowR: -1.65, drillMood: 0.2 + 0.4 * f,
    };
  }, lyrics);

  // the tag of the silhouette: small ink type just outside its bottom right corner, clear of her and of the belt
  label(c, 'COPY_OFFSET +26px', 742, 841, { size: 20, font: 'mono', color: P.ink });

  label(c, `APPROVED ×${String(Math.max(0, hit + 1)).padStart(2, '0')}`, 1880, 132, { size: 44, font: 'mono', align: 'right', color: P.red });
  over3d(c, lines.tool2d, COUNTER);
  strip(c, L[18]!, t);
  over3d(c, [lines.belt2d], [0, STRIP_TOP - 2, W, H - STRIP_TOP + 2]);
  approvals(c, t, barAt(a, 36) + 2 * BEAT, YU_AT);
  yu(c, t, YU_AT, 960, 620, 420);
  return lines.rt3d.texture;
}

/**
 * The orchestral hits of bars 40-41 (`hits` of the song), as an effect: the focus lines of each hit (`stabLines`),
 * and a hit that brings a mole back (`holes`: the hole of each, by hit) sends two flat rings out over the cabinet from
 * its hole. Bar 48 (the flood) has the lines only.
 */
function orchFx(c: CanvasRenderingContext2D, t: number, hits: readonly number[], holes: readonly (Pt | undefined)[] = []) {
  stabLines(c, t, hits);
  const th = hold(t, 24);
  hits.forEach((at, i) => {
    const age = th - at;
    if (age < 0 || age > 0.4) return;
    const hole = holes[i];
    if (!hole) return;
    for (const d of [0, 0.07]) {
      const u = (age - d) / 0.3;
      if (u < 0 || u >= 1) continue;
      const rx = 40 + 660 * ease(u);
      c.beginPath();
      c.ellipse(hole[0], hole[1], rx, rx * 0.22, 0, 0, Math.PI * 2);
      c.lineWidth = 9 * (1 - u) + 1.5;
      c.strokeStyle = P.ink;
      c.stroke();
    }
  });
}

/** 無くなってほしい煩悩が .. 生き延びてしまった: the moles and 3D break 1. */
export function moles(o: One) {
  const { c, t, a, L, lyrics, mut, vname, lines } = o;
  // ---------- 無くなってほしい煩悩が → 生き延びてしまった: whack-a-mole (3D, under the sheet) and 3D break 1 ----------
  const { hit, p } = beatAt(a, L[19]!.start, t), age = hit >= 0 ? p * BEAT : 9;
  // the orchestral hits of bars 40-41 (beats 8..14): the first seven bring the moles back one by one (the last mole
  // first); each one hits as an effect (`orchFx`)
  const orch = a.events('hits', L[19]!.start + 7.5 * BEAT, L[19]!.start + 14.5 * BEAT).filter(([, v]) => v >= 0.5).map(([at]) => at);
  const mole = lines.moleLine(t, hit, p, orch.slice(0, MOLE.N).map((at) => (at - L[19]!.start) / BEAT));
  specimen(c, vname);
  orchFx(c, t, orch, orch.map((_, i) => (i < MOLE.N ? mole.holes[MOLE.N - 1 - i] : undefined)));
  // the blows on the moles (0..6) and the last one that the grown mole throws off (12) hit like the hammer line; the
  // blow on the empty hole (7) only thuds (its star, below). The moles that stand and the hammer show over the blows
  // and the hits
  if (mole.star && (hit < 7 || hit === 12)) blow(c, mole.star[0], mole.star[1], age, hit, { flat: hit === 12 ? 0 : 0.22, chips: 'splinter' });
  over3d(c, [...lines.mole2d, ...lines.tool2d], [0, 0, W, STRIP_TOP]);
  // She cheers each blow with her fist and a hop. At the empty hole she stops. When they come back she backs off
  // and shakes. The lyric bar falls away under her (beat 14.25) and she stays in the air: she looks down (14.45),
  // looks at us and waves (14.75). On the last beat of the bar (15) her bottom drops first, her head stays for a
  // moment (a stretch), then she drops a little in the picture and the camera goes down with her (the moles
  // leave at the top): the fall goes on into the second half
  const tm = L[19]!.start;
  const stretchAt = (gg: number) => 1 + 0.45 * ease((gg - 15) / 0.3) - 0.45 * smooth((gg - 15.3) / 0.15);
  const fall = Math.round(760 * (stretchAt(hit + p) - 1) + Math.min(90, 9000 * Math.max(0, hit + p - 15.3) ** 2));
  teto(c, a, t, 560, STRIP_TOP + fall, 0.76, 'idle', (u) => {
    const b = beatAt(a, tm, u), gg = b.hit + b.p, f = b.hit >= 0 ? Math.exp(-5 * b.p) : 0;
    const base: CastPose = { ...mut, yaw: 0.42 };
    if (gg >= 15) {
      // seen from the side she folds: the bottom is the lowest point, the legs and the arms trail up
      return {
        ...mut, yaw: 0.9, headYaw: -0.6, squash: stretchAt(gg), pitch: 0.7, footR: [0, -120, 300], footL: [0, -150, 260],
        footPitchR: -0.4, footPitchL: -0.4, armR: 1.7, armL: 1.7, armFwdR: 1.1, armFwdL: 1.1, elbowR: 0.2, elbowL: 0.2,
        handR: 'spread', handL: 'spread', eyes: 'wide', pupil: 0.3, mouth: 'o', browTilt: -0.9, browLift: 0.6, drillMood: 1,
      };
    }
    if (gg >= 14.75) {
      return {
        ...mut, yaw: 0, look: [0, 0], eyes: 'wide', pupil: 0.3, mouth: 'flat', mouthForm: -1, browTilt: -0.9,
        armR: 1.25, elbowR: 1.5, handR: 'open', wristR: 0.4 * Math.sin(u * 30), armL: 0.3, elbowL: -0.2,
        footR: [0, -12, 10], footL: [0, -4, -6], footPitchR: 0.5, footPitchL: 0.5, drillMood: -0.8,
      };
    }
    if (gg >= 14.45) {
      return {
        ...base, headPitch: 0.5, look: [0, 0.9], eyes: 'wide', pupil: 0.5, mouth: 'flat', browLift: 0.6,
        armR: 0.5, elbowR: 0.3, armL: 0.5, elbowL: 0.3, handR: 'spread', handL: 'spread',
        footR: [0, -12, 10], footL: [0, -4, -6], footPitchR: 0.5, footPitchL: 0.5, drillMood: 0.2,
      };
    }
    if (b.hit >= 8) {
      return {
        ...base, pitch: -0.12 - 0.05 * f, hip: [-22 + 4 * Math.sin(u * 55), 8 + 8 * f], shrug: 0.7 + 0.3 * f,
        armR: 0.9 + 0.3 * f, elbowR: 1.4, armL: 1 + 0.3 * f, elbowL: 1.3, handR: 'spread', handL: 'spread',
        // her mouth sings the line (lip-sync): a fixed shout here would stop her singing through 生き延びてしまったんだ!!
        eyes: 'wide', pupil: b.hit >= 12 ? 0.35 : 0.5, mouth: 'open', browTilt: -0.8, browLift: 0.5,
        look: [0.9, -0.2], drillMood: 0.7 + 0.3 * f,
      };
    }
    if (b.hit === 7) {
      return {
        ...base, armR: 1.5, elbowR: 1.2, handR: 'fist', armL: 0.4, elbowL: -0.25, head: 0.1 * smooth(b.p / 0.4),
        eyes: 'wide', pupil: 0.55, mouth: 'flat', look: [0.9, 0.25], browLift: 0.5,
      };
    }
    return {
      ...base, hip: [0, -16 * f], squash: 1 + 0.05 * f, armR: 1.5 + 0.7 * f, elbowR: 1.2 - 0.9 * f, handR: 'fist',
      armL: 0.4, elbowL: -0.25, eyes: 'happy', mouth: f > 0.3 ? 'open' : 'smile', browLift: 0.3, look: [0.9, 0.1],
      drillMood: 0.3 + 0.5 * f,
    };
  }, lyrics);
  // the air she left: lines down from where she was. Then the lines of the fall over the whole picture
  if (hit + p >= 15.4 && hit + p < 15.9) {
    const q = (hit + p - 15.4) / 0.5;
    c.strokeStyle = P.ink; c.lineWidth = 6;
    c.beginPath();
    for (const [lx, l0, l1] of [[470, 330, 700], [530, 250, 820], [590, 300, 760], [650, 360, 840]] as const) {
      c.moveTo(lx, Math.round(lerp(l0, l1, q))); c.lineTo(lx, l1);
    }
    c.stroke();
  }
  if (hit + p >= 15.5) fallLines(c, t);
  if (mole.star) flash(c, Math.round(mole.star[0]), Math.round(mole.star[1]), age, 0.16, 80, 120, { n: 8, inner: 0.4, seed: hit, fill: P.paper, edge: P.ink });
  // the 煩悩 that are left to hit, then the ones that are out again
  label(c, hit >= 12 ? '煩悩 ×∞' : `煩悩 ×${String(hit < 8 ? Math.max(0, MOLE.N - 1 - hit) : mole.out).padStart(2, '0')}`, 1880, 132, { size: 44, font: 'mono', align: 'right', color: P.red });
  over3d(c, lines.tool2d, COUNTER);
  const cur = [L[19]!, L[20]!, L[21]!, L[22]!].filter((l) => t >= l.start).pop()!;
  // From beat 13 on the moles break the frame: the lyric bar cracks into seven pieces (13), the pieces spread (14)
  // and fall away (from 14.6). Each piece carries its part of the line, so the line breaks with the bar
  const g = hit + p;
  if (hit < 13) strip(c, cur, t, cur === L[22] ? { color: P.red, size: 124 } : {});
  else {
    const a1 = ease((g - 13) / 0.25), a2 = ease((g - 14) / 0.25), a3 = Math.max(0, g - 14.25);
    barPieces(c, cur, t, (dir, spin, drop) => [dir * (10 * a1 + 70 * a2 + 160 * a3), drop * (30 * a2 + 600 * a3 * a3) - 10 * a1 * (1 - Math.abs(dir)), spin * (a2 + 3 * a3), 1]);
  }
  return lines.rt3d.texture;
}

/** The flight of a missile (beats), its warning before it (beats), its length (m), how long its mark lasts (beats). */
const FLY2 = 2.2, WARN = 0.6, LEN = 1.5, MARK_BEATS = 4;

/** A 嘘 missile of the chase: its number, side, snare (beats from 疑って), how far it is in its flight `u` (0..1; < 0:
 *  the warning; > 1: it hit), where it hits the floor (`x`, `z0` m) and where its mark is now (`z` m, away with the
 *  floor). */
interface Shot { n: number; side: -1 | 1; q: number; u: number; age: number; x: number; z0: number; z: number }

/**
 * The 嘘 missiles of the chase (on the snares from 疑って to 2 beats into the flood), as in the lab: on each snare 1.5
 * beats or more after the last one, a warning blinks at the edge of the picture on its side; then it comes up the
 * corridor high along its wall for 2.2 beats (it grows as it nears), dives, misses her and hits the floor beside her
 * on the snare (|x| 1.4..1.7: its mark stays on the floor, clear of the walls and their pillars at |x| 3.2).
 */
function missileShots(o: One): Shot[] {
  const { a, L, t } = o, tA = L[25]!.start, gb = beatAt(a, tA, t), gq = gb.hit + gb.p, out: Shot[] = [];
  let lastQ = -9;
  for (const [x, v] of a.events('snare', tA - BEAT, L[26]!.start + 2 * BEAT)) {
    const q = (x - tA) / BEAT;
    if (v < 0.2 || q - lastQ < 1.5) continue;
    lastQ = q;
    const n = out.length, side = n % 2 ? 1 : -1, age = gq - q, z0 = 4.6 + (n % 3) * 0.9;
    out.push({ n, side, q, u: (gq - (q - FLY2)) / FLY2, age, x: side * (1.4 + 0.3 * (n % 2)), z0, z: z0 + COR.SPEED * BEAT * Math.max(0, age) });
  }
  return out;
}

/** The black marks of the missiles on the floor ([x, z] m) for `corridor3d`: they are 3D, so the drills cover them. */
const missileMarks = (shots: Shot[]) => shots.filter((s) => s.age >= 0 && s.age < MARK_BEATS).map((s): [number, number] => [s.x, s.z]);

/** Draw the missiles in flight, their warnings and their blasts on the sheet. Draw it after `corridor3d`. */
function missiles(o: One, frame: number, shots: Shot[]) {
  const { c, lines } = o, F = 900, { FY } = COR;
  // a point of the corridor (m: x to the right, y up from the eye, z away from the camera) in picture px
  const zc = (z: number) => Math.max(0.7, z);
  const pr = (X: number, Y: number, Z: number): Pt => { const q = lines.linePx(X, Y, -zc(Z)); return [Math.round(q[0]), Math.round(q[1])]; };
  for (const { n, side, u, age, x: XI, z0, z } of shots) {
    // high along its wall (so it comes out from behind her early), then down onto the floor beside her
    const at = (w: number): [number, number, number] => [lerp(side * 2.6, XI, w * w * w) + side * 0.4 * Math.sin(w * 6 + n) * (1 - w), lerp(1.4, FY, w * w * w * w) + 0.3 * Math.sin(w * 5 + n * 2) * (1 - w), lerp(44, z0, w)];
    if (u < -WARN / FLY2) continue;
    // the warning at the edge of the picture on its side, as in the lab, until it comes out from behind her; it
    // blinks from the launch on
    if (u < 0.45) missileWarning(c, side < 0 ? 110 : W - 110, 300, 84, u > 0 && frame % 4 >= 2);
    if (u < 0) continue;
    if (u < 1) {
      // the smoke behind it, then the missile, its nose along its way on the picture, as long as LEN m there
      for (let k = 7; k >= 1; k--) {
        const w = u - k * 0.03;
        if (w < 0) continue;
        const [X, Y, Z] = at(w), [sx, sy] = pr(X, Y, Z);
        circle(c, sx, sy + ((frame + k) % 2 ? -2 : 2), Math.max(3, Math.round((0.3 - k * 0.025) * F / zc(Z)))); c.fillStyle = P.paper; c.fill(); c.lineWidth = 3; c.strokeStyle = P.ink; c.stroke();
      }
      const [X, Y, Z] = at(u), [mx, my] = pr(X, Y, Z), [bx, by] = pr(...at(Math.max(0, u - 0.02)));
      c.save();
      c.translate(mx, my); c.rotate(Math.atan2(my - by, mx - bx) - Math.PI);
      const s = (LEN * F) / (zc(Z) * 304);
      c.scale(s, s);
      usoMissile(c, frame);
      c.restore();
    } else if (age < 0.8) {
      // the blast stands on its mark, as wide as the floor there (it never reaches the walls)
      const [bx, by] = pr(XI, FY + 0.45, z), k = F / zc(z), a8 = age / 0.8;
      burst(c, bx, by, (0.55 + 0.6 * a8) * k, { n: 12, inner: 0.5, seed: n + 60, fill: P.red });
      if (age < 0.45) burst(c, bx, by, (0.3 + 0.5 * a8) * k, { n: 9, inner: 0.45, seed: n + 61, fill: P.paper, edge: P.ink });
    }
  }
}

/** The run gait of the chase seen face on (step cycle from beat0): the arm swing and the chest twist made bigger so
 *  the run reads from the front. */
function chaseGait(u: number, beat0: number, g: Gait): CastPose {
  const p = gait(CAST.body.prop, (u - beat0) / (2 * BEAT), g);
  return { ...p, armFwdR: (p.armFwdR ?? 0) * 1.6, armFwdL: (p.armFwdL ?? 0) * 1.6, twist: (p.twist ?? 0) * 2 };
}

/** How far she rises in the chase at time t (px, up is -): up in the flight of each step, down on each footfall. */
const chaseBob = (t: number, beat0: number) => -Math.round(18 * Math.abs(Math.sin((Math.PI * (t - beat0)) / BEAT)));

/** The speed lines of the chase out from the far end of the corridor, new on each 24 fps `frame`. `left` 1..0: as it
 *  goes down, fewer of them and shorter (the lines decay after the chase). */
function chaseLines(c: CanvasRenderingContext2D, frame: number, left = 1) {
  const VX = 960, VY = 400, sr = rnd(frame + 77), n = Math.round(14 * left);
  if (n <= 0) return;
  c.strokeStyle = P.ink; c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const an = sr() * Math.PI * 2, r0 = 330 + sr() * 520, r1 = r0 + (110 + sr() * 220) * left;
    if (i >= n) continue;
    c.moveTo(Math.round(VX + Math.cos(an) * r0), Math.round(VY + Math.sin(an) * r0 * 0.7)); c.lineTo(Math.round(VX + Math.cos(an) * r1), Math.round(VY + Math.sin(an) * r1 * 0.7));
  }
  c.stroke();
}

/** 疑ってほしい本能を: she runs at us down the 3D corridor. */
export function runAtUs(o: One) {
  const { c, t, a, L, lyrics, mut, vname, lines } = o;
  // ---------- 疑ってほしい本能を: she runs at us and looks at us. The camera runs backward in front of her face. ----------
  // Behind her the game lab goes away down the 3D corridor (under the sheet): bays with pillars, windows and the
  // red band, beams and lamps. 嘘 missiles come from the far end and hit the floor beside her on the snares
  const tA = L[25]!.start, tau = Math.max(0, t - tA), frame = Math.floor(hold(t, 24) * 24 + 1e-6);
  const shots = missileShots(o);
  lines.corridor3d(t, COR.SPEED * tau, (t - L[26]!.start) / BEAT, missileMarks(shots));
  missiles(o, frame, shots);

  // speed lines out from the far end
  chaseLines(c, frame);

  // She runs at the camera, her face to us and her eyes on us, singing: the run gait from the front, a step a beat
  const beat0 = a.downbeats[0]!;
  teto(c, a, t, CHASE.x, CHASE.y + chaseBob(t, beat0), CHASE.s, 'idle', (u) => ({
    // the lyric bar covers her from the belt down: her legs are not drawn and the skirts hang without them (cheap)
    ...mut, ...chaseGait(u, beat0, RUN), hide: { ...mut.hide, legs: true }, geneLegs: undefined, drape: false,
    yaw: 0, pitch: 0.1, headYaw: 0, headPitch: -0.08, look: [0, 0], eyes: 'wide', pupil: 0.8,
    browTilt: 0, browLift: 0.4, sweat: 0.6, vocal: 0.8, handR: 'fist', handL: 'fist',
    // a shouting variant sings open: 'shout' holds the mouth and stops her lip-sync
    mouth: mut.mouth === 'shout' ? 'open' : mut.mouth,
  }), lyrics);

  specimen(c, vname);
  score(c, L, t, { drills: lines.drillsOut((t - L[26]!.start) / BEAT) });
  strip(c, L[25]!, t);
  return lines.rt3d.texture;
}

/** ドウヤラ .. 本心だと思ったんだ!!: 3D break 2, the flood of drills. クチョォ is the transition `over_drills`. */
export function drillFlood(o: One) {
  const { c, t, a, L, lyrics, mut, vname, lines } = o;
  // ---------- ドウヤラ / 本心だと思った / 本心だと思ったんだ!!: 3D break 2, the flood of drills ----------
  // The corridor is 3D now (under the sheet). On ドウヤラ its windows break and her twin drills pour out of them
  // like a fluid: the pile rises behind her and flows to us. She sprints, looks back over her shoulder on ドウヤラ
  // and again as the pile comes near (beat 5.5), and sings on at the top of her voice from んだ!! (beat 4). She trips
  // on beat TRIP and the drills come over the picture, row by row, until they fill it
  const tA = L[25]!.start, tB = L[26]!.start, hb = beatAt(a, tB, t), h = hb.hit + hb.p, frame = Math.floor(hold(t, 24) * 24 + 1e-6);
  const shots = missileShots(o);
  lines.corridor3d(t, COR.SPEED * (t - tA), (t - tB) / BEAT, missileMarks(shots));
  missiles(o, frame, shots);
  // the speed lines of the chase decay over the first two beats
  chaseLines(c, frame, 1 - clamp01((t - tB) / (2 * BEAT)));
  // the orchestral hits of bar 48 to bar 49 beat 2, behind her: the focus lines of the moles' hits
  orchFx(c, t, a.events('hits', barAt(a, 47) - 0.05, barAt(a, 48) + 2 * BEAT).filter(([, v]) => v >= 0.5).map(([at]) => at));
  // She trips on the second last beat of bar 49 (TRIP): she pitches forward at the lens with her arms thrown out,
  // comes at us and drops out of the picture. Then the pile comes down on the lens (TRIP + 0.3)
  const beat0 = a.downbeats[0]!, q = Math.max(0, h - TRIP), dive = ease(q / 0.5);
  const y = CHASE.y + (q > 0 ? 0 : chaseBob(t, beat0)) + Math.round(520 * dive + 4200 * Math.max(0, q - 0.25) ** 2);
  teto(c, a, t, CHASE.x, y, CHASE.s * (1 + 0.45 * dive), 'idle', (u) => {
    const b = beatAt(a, tB, u), hh = b.hit + b.p, d = ease(Math.max(0, hh - TRIP) / 0.5);
    const back = Math.max(Math.sin(clamp01(hh / 0.9) * Math.PI), Math.sin(clamp01((hh - 5.3) / 0.7) * Math.PI));
    return {
      // the lyric bar and the pile cover her from the belt down: no legs, and the skirts hang without them (cheap)
      ...mut, ...chaseGait(u, beat0, SPRINT), hide: { ...mut.hide, legs: true }, geneLegs: undefined, drape: false,
      yaw: 0, pitch: 0.12 + 1.1 * d, headYaw: 0.8 * back, headPitch: -0.08 - 0.5 * d,
      look: [0.9 * back, 0], eyes: 'wide', pupil: 0.55, browTilt: hh >= 4 ? -0.8 : -0.3, browLift: 0.6, sweat: 1, vocal: hh >= 4 ? 1 : 0.8,
      handR: 'fist', handL: 'fist', mouth: mut.mouth === 'shout' ? 'open' : mut.mouth,
      ...(hh >= TRIP ? { armR: 1.5, armL: 1.5, armFwdR: 1.3 * d, armFwdL: 1.3 * d, elbowR: 0.25, elbowL: 0.25, handR: 'spread' as const, handL: 'spread' as const, pupil: 0.25 } : {}),
    };
  }, lyrics);
  // When the pile lets go (TRIP + 0.3) the drills knock the header and the score off: each flies out at its own top
  // corner, turns over and falls
  const ks = Math.max(0, h - TRIP - 0.3) * BEAT;
  const knock = (cx: number, cy: number, dir: number, draw: () => void) => {
    c.save();
    c.translate(cx + dir * 1500 * ks, cy - 700 * ks + 5000 * ks * ks);
    c.rotate(dir * 5 * ks);
    c.translate(-cx, -cy);
    draw();
    c.restore();
  };
  knock(440, 75, -1, () => specimen(c, vname));
  knock(1670, 110, 1, () => score(c, L, t, { drills: lines.drillsOut((t - tB) / BEAT) }));
  const cur = [L[26]!, L[27]!, L[28]!].filter((l) => t >= l.start).pop()!;
  // The bar is the dam, and the drills push it. From beat 4.8 on each piece takes three blows from behind (the
  // middle pieces first): it jumps at us, turns a little and does not go all the way back, so the cracks open.
  // At TRIP + 0.3 the pile takes the pieces with it to the lens: each one grows, goes out from the middle of the
  // picture and turns over, the middle ones first. The drills come through where the bar was
  const dam = (dir: number, spin: number, drop: number): [number, number, number, number] => {
    let dx = 0, dy = 0, rot = 0, size = 1;
    for (let k = 0; k < 3; k++) {
      const age = (h - (4.8 + k * 0.45 + Math.abs(dir) * 0.25 + (drop - 0.5) * 0.2)) * BEAT;
      if (age < 0) continue;
      const j = springImpulse(age, 7, 0.35);
      dx += dir * 9 + spin * 30; dy += 7 + 16 * j; rot += spin * (0.12 + 0.5 * j); size += 0.025 + 0.05 * j;
    }
    const qq = Math.max(0, h - TRIP - 0.3 - Math.abs(dir) * 0.12), push = 4 * qq * qq + 0.8 * qq;
    return [dx + dir * 680 * push + spin * 500 * qq, dy + 355 * push, rot + spin * 9 * qq, size * (1 + 1.3 * push)];
  };
  if (h < 4.8) strip(c, cur, t, cur === L[28] ? { color: P.red, size: 124 } : {});
  else if (h < TRIP + 1.7) barPieces(c, cur, t, dam);
  return lines.rt3d.texture;
}
