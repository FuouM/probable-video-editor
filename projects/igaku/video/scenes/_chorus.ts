// The helpers that both halves of `chorus.ts` use: the ユ！ call, the beat grid, the run from 足が with its score and
// the variant header, and the 嘘 missiles with their warnings. `_chorus1.ts`, `_chorus2.ts`, `_versus.ts` and
// `_gamelab.ts` import them.
import type { AudioData } from '@pve/engine/audio';
import type { Line } from '@pve/engine/lyrics';
import { clamp01, rnd, smooth } from '@pve/engine/util';
import { gaitSpeed, RUN, SPRINT } from '@pve/engine/figure/gait';
import { H, P, W, hold, label } from './_print2d';
import { burst, inkRect } from '@pve/engine/draw2d';
import { shout } from './_type2d';
import { BEAT } from './_time';

/** The beat grid of song `a`: `hit` counts the beats from time t0 (hit 0 lands at t0), `p` is how far into the beat
 *  u is. */
export function beatAt(a: AudioData, t0: number, u: number) {
  const g = (u - a.downbeats[0]!) / BEAT + 1e-6, hit = Math.floor(g) - Math.round((t0 - a.downbeats[0]!) / BEAT);
  return { hit, p: g - Math.floor(g) };
}

/** A ユ！ call: for 0.35 s the shout stands at (x, y). */
export function yu(c: CanvasRenderingContext2D, t: number, at: number, x: number, y: number, size = 230) {
  const age = hold(t, 24) - at;
  if (age < 0 || age > 0.36) return;
  shout(c, x, y, size, age, { color: P.red, shade: P.ink, depth: 9, bounce: 24 });
}

/** The lines of a fall over the whole picture: strokes straight down (`color`, ink by default), new on each 24 fps
 *  step. */
export function fallLines(c: CanvasRenderingContext2D, t: number, color: string = P.ink) {
  const r = rnd(Math.floor(hold(t, 24) * 24 + 1e-6) + 900);
  c.strokeStyle = color; c.lineWidth = 5;
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const x = Math.round(r() * W), y = Math.round(r() * H);
    c.moveTo(x, y); c.lineTo(x, y + Math.round(180 + r() * 420));
  }
  c.stroke();
}

/** The header of a variant: its number and name on an ink strip. */
export function specimen(c: CanvasRenderingContext2D, text: string) {
  c.fillStyle = P.ink;
  c.fillRect(60, 40, 760, 70);
  label(c, `VARIANT ${text}`, 84, 90, { size: 40, font: 'mono', color: P.paper });
}

/**
 * The run from 足が (the lab and the chase): how far she is into her sprint at u (`kAt`: at 嘘が she kicks into a
 * flat-out sprint over two beats around the line, the run becomes SPRINT), how far she has run at u (`scrollAt`,
 * picture px of the lab: the ground speeds up by the ratio of the gaits' ground speeds; it integrates the ramp, so it
 * never jumps), and how fast the ground goes by then (`speedAt`, px/s: the rate of `scrollAt`).
 */
export function runOf(L: Line[]) {
  const t0 = L[23]!.start, kA = L[24]!.start - BEAT, kD = 2 * BEAT;
  const kAt = (u: number) => smooth((u - kA) / kD);
  const kInt = (u: number) => { const x = clamp01((u - kA) / kD); return kD * (x * x * x - x * x * x * x / 2) + Math.max(0, u - kA - kD); };
  const up = gaitSpeed(SPRINT) / gaitSpeed(RUN) - 1;
  const scrollAt = (u: number) => 1380 * (Math.max(0, u - t0) + up * kInt(u));
  const speedAt = (u: number) => (u < t0 ? 0 : 1380 * (1 + up * kAt(u)));
  return { t0, kAt, scrollAt, speedAt };
}

/** px of the lab's picture a metre of the run. */
const PX_PER_M = 26;

/**
 * The score of the run at the top right, on an ink plate that matches the variant header (it stays clear over the 3D
 * world and the drills): how far she has run, and under it `count`: in the lab from 嘘が on her coins (嘘, then 動機
 * from the 動 of 動機, with a burst when it turns), in the chase the drills that are out after her (`drills`).
 */
export function score(c: CanvasRenderingContext2D, L: Line[], t: number, count: { coins: number } | { drills: number } | null) {
  const metres = Math.floor(runOf(L).scrollAt(t) / PX_PER_M);
  c.fillStyle = P.ink;
  c.fillRect(1480, 40, 380, count === null ? 70 : 140);
  label(c, `${String(metres).padStart(4, '0')}m`, 1836, 90, { size: 44, font: 'mono', align: 'right', color: P.paper });
  if (count === null) return;
  if ('drills' in count) {
    label(c, `ドリル ×${String(count.drills).padStart(3, '0')}`, 1836, 160, { size: 48, font: 'mono', align: 'right', color: P.red });
    return;
  }
  const doukiAt = L[24]!.written!.units.find((u) => u.glyph.includes('動'))?.start ?? (L[24]!.start + 1.15);
  const motive = t >= doukiAt, mAge = hold(t, 24) - doukiAt;
  if (motive && mAge < 0.28) burst(c, 1700, 146, 110 + 90 * (1 - mAge / 0.28), { n: 10, inner: 0.42, seed: 42, fill: P.paper, edge: P.ink });
  label(c, `${motive ? '動機' : '嘘'} ×${String(count.coins).padStart(2, '0')}`, 1836, 160, { size: motive ? 56 : 48, font: 'mono', align: 'right', color: P.red });
}

/** A 嘘 missile at the origin, its nose to -x (338 px from the nose to the flame tip): an ink body with a red band,
 *  its fins, 嘘 on its side in paper and a red flame that flickers each frame (`frame`). Transform the context to
 *  place, turn and size it. */
export function usoMissile(c: CanvasRenderingContext2D, frame: number) {
  c.fillStyle = P.red;
  c.beginPath(); c.moveTo(86, -18); c.lineTo(frame % 2 ? 166 : 136, 0); c.lineTo(86, 18); c.closePath(); c.fill();
  c.fillStyle = P.ink;
  c.fillRect(-84, -26, 172, 52);
  c.beginPath(); c.moveTo(-84, -26); c.lineTo(-138, 0); c.lineTo(-84, 26); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(36, -26); c.lineTo(92, -54); c.lineTo(92, 54); c.lineTo(36, 26); c.closePath(); c.fill();
  c.fillStyle = P.red; c.fillRect(-74, -26, 14, 52);
  label(c, '嘘', -6, 15, { size: 42, font: 'mincho', weight: 900, align: 'center', color: P.paper });
}

/** The warning before a missile: a red box with a paper `!` at (x, y), `size` px wide, that blinks in its last
 *  quarter (`blink`: true on the frames it is off). */
export function missileWarning(c: CanvasRenderingContext2D, x: number, y: number, size = 84, blink = false) {
  if (blink) return;
  const h = Math.round(size / 2);
  inkRect(c, x - h, y - h, size, size, P.red, Math.max(3, Math.round(size / 14)), P.ink);
  label(c, '!', x, y + Math.round(size * 0.31), { size: Math.round(size * 0.86), font: 'gothic', weight: 900, align: 'center', color: P.paper });
}
