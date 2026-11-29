// The cut from the interlude into verse 2 (KIDORI NEWS), and the test pattern that ends verse 2 and opens chorus 2.
// For the cut, both plates pose her with the same function and draw the same
// ユ！, so the cut does not show. After the ユ！ she waves bye-bye; on the last off-beat of the interlude a reporter's mic
// pops into the waving hand, and the arm brings it down to her chin over the cut.
import { clamp01, smooth, springImpulse } from '@pve/engine/util';
import { shout } from './_type2d';
import { mixPoses, type CastPose } from './_cast';
import { circle, flash } from '@pve/engine/draw2d';
import { H, P, W, hold, label, tone } from './_print2d';
import { ease } from './_kit';
import { BEAT, barBeat } from './_time';
import type { AudioData } from '@pve/engine/audio';
import { MIC_HAND } from './_tetoprops';

/** The ユ！ that ends the interlude on its last beat (bar 57 beat 4, at 80.461 s; here on the 24 fps step of that beat,
 *  so the held poses switch on the same frame), the mic's pop on the off-beat after it, and how long the arm takes down. */
export const NEWS_CUT = { yu: 1931 / 24, pop: 80.64, down: 0.5 };
/** Her feet and scale (px per unit) over the cut: the interlude's push-in ends on this framing and verse 2 starts on it. */
export const NEWS_FRAME = { x: 960, y: 1750, s: 1.5 };

/** Her right hand with the mic at her chin (the reporter): the pose fields that hold it there. */
const MIC_AT_CHIN: CastPose = { propR: 'mic', handR: MIC_HAND, reachR: [-45, -650, 170], handHintR: [0, 0, -1], reachWR: 1 };

/** Pose p at th with the bye-bye wave from the ユ！ on, and the mic from its pop on (brought to her chin). */
export function newsMic(p: CastPose, th: number): CastPose {
  const { yu, pop, down } = NEWS_CUT;
  const wv = smooth((th - yu) / 0.1);
  if (wv <= 0) return p;
  // the wave stops in the raised hand when the mic lands in it
  const ph = Math.min(th, pop) * 18;
  const bye: CastPose = { ...p, yaw: 0, look: [0, -0.05], armR: 1.78, elbowR: 0.55 + 0.42 * Math.sin(ph), wristR: -0.28 * Math.sin(ph - 0.85), handR: 'open', mouth: 'smile', eyes: 'happy' };
  const waved = mixPoses([[p, 1 - wv], [bye, wv]]);
  if (th < pop) return waved;
  // the reach to her chin fades in from the raised hand (reachWR 0 .. 1)
  const held: CastPose = { ...waved, ...MIC_AT_CHIN, reachWR: 0 };
  const chin: CastPose = { ...held, ...MIC_AT_CHIN, armR: 0, elbowR: 0, wristR: 0, eyes: 'open', look: [0, -0.05] };
  const k = smooth((th - pop - 0.03) / down);
  return { ...mixPoses([[held, 1 - k], [chin, k]]), propR: 'mic', handR: MIC_HAND };
}

/** The ユ！ beside her (sheet px of the interlude's last framing); verse 2 sweeps it off to the left (`off` 0..1). */
export function newsYu(c: CanvasRenderingContext2D, th: number, off = 0) {
  shout(c, Math.round(430 - 1100 * off), 640, 400, th - NEWS_CUT.yu, { color: P.red, shade: P.paper, depth: 14 });
}

/** The faces of the lenny that hijacks the test pattern: on UH, then on each snare of the last beat of bar 66. */
const LENNY = ['( ͡° ͜ʖ ͡°)', '( ͠° ͟ʖ ͡°)', '( ͡~ ͜ʖ ͡°)'];

/** The times of the test pattern: the beep (bar 66 beat 1.5) and UH (bar 66 beat 3.5), where the lenny takes over. */
export const testTimes = (a: AudioData) => {
  const b = barBeat(a);
  return { bow: b(66, 1.5), card: b(66, 3.5) };
};

/** The test pattern of the beep (from `bow` to UH, `card`): colour bars, a strip of the bars in reverse, a row of
 *  blacks, a ring in the middle and the tone. On UH (the 92.99 kick) a lenny hijacks it: an ink plate slams over the
 *  middle with the face. Each snare of the last beat changes the face, jolts it and runs NOW LOADING a half: the
 *  second one finds the match (MATCH FOUND). Verse 2 ends on it and chorus 2 opens on it. */
export function testCard(c: CanvasRenderingContext2D, t: number, bow: number, card: number) {
  const th = hold(t, 24), bw = W / 7, h1 = Math.round(H * 0.62), h2 = Math.round(H * 0.08), y3 = h1 + h2;
  const bars = [P.paper, tone(0.78), P.red, P.green, tone(0.5), tone(0.28), P.ink];
  bars.forEach((col, i) => { c.fillStyle = col; c.fillRect(Math.round(i * bw), 0, Math.ceil(bw), h1); });
  bars.forEach((_, i) => { c.fillStyle = i % 2 ? P.ink : bars[6 - i]!; c.fillRect(Math.round(i * bw), h1, Math.ceil(bw), h2); });
  [P.ink, P.paper, P.ink, tone(0.12), P.ink, tone(0.06), P.ink].forEach((col, i) => { c.fillStyle = col; c.fillRect(Math.round(i * bw), y3, Math.ceil(bw), H - y3); });
  c.strokeStyle = P.ink; c.lineWidth = 8;
  circle(c, 960, 340, 290); c.stroke();
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(670, 340); c.lineTo(1250, 340); c.moveTo(960, 50); c.lineTo(960, 630); c.stroke();
  c.fillStyle = P.ink; c.fillRect(740, 290, 440, 100);
  label(c, 'KDR TEST', 960, 362, { size: 64, font: 'mono', align: 'center', color: P.paper });
  // the tone, as long as it has run
  const beep = clamp01((th - bow) / (card - bow));
  c.fillStyle = P.ink; c.fillRect(90, y3 + 70, 1100, 110);
  label(c, `1kHz ピ${'ー'.repeat(1 + Math.floor(beep * 12))}`, 120, y3 + 148, { size: 60, font: 'gothic', weight: 900, color: P.paper });
  if (th < card) return;

  // UH: the lenny takes the channel
  const age = th - card, s1 = card + BEAT / 2, s2 = card + BEAT, ph = Math.round(480 * ease(age / 0.06));
  c.fillStyle = P.ink; c.fillRect(0, 340 - ph / 2, W, ph);
  if (age < 0.06) return;
  flash(c, 960, 300, age, 0.14, 300, 520, { n: 14, inner: 0.5, seed: 61, fill: P.red, edge: P.paper });
  const jolt = (th >= s1 ? -28 * springImpulse(th - s1, 9, 0.3) : 0) + (th >= s2 ? 28 * springImpulse(th - s2, 9, 0.3) : 0);
  const z = 1 + 0.3 * (1 - ease(age / 0.08)), face = LENNY[th >= s2 ? 2 : th >= s1 ? 1 : 0]!;
  c.save();
  c.translate(Math.round(960 + jolt), 300); c.scale(z, z);
  label(c, face, 0, 80, { size: 230, font: 'latin', weight: 700, align: 'center', color: P.paper });
  c.restore();
  label(c, 'しばらくお待ちください', 960, 540, { size: 52, font: 'gothic', weight: 900, align: 'center', color: P.red });
  // NOW LOADING: the bar jumps a half on each snare; the second finds the match
  const n = th >= s2 ? 2 : th >= s1 ? 1 : 0;
  if (!n) return;
  const pop = 1 + 0.06 * Math.exp(-(th - (n === 2 ? s2 : s1)) * 20);
  c.save(); c.translate(960, 680); c.scale(pop, pop); c.translate(-960, -680);
  c.fillStyle = P.ink; c.fillRect(560, 600, 800, 150);
  label(c, n === 2 ? 'MATCH FOUND // 対戦相手: 偽' : 'NOW LOADING // 対戦相手を検索中', 960, 650, { size: 34, font: 'gothic', weight: 900, align: 'center', color: n === 2 ? P.red : P.paper });
  c.fillStyle = tone(0.3); c.fillRect(590, 680, 740, 44);
  c.fillStyle = P.red; c.fillRect(590, 680, 370 * n, 44);
  c.restore();
}
