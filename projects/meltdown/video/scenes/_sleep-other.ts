// The Other Self, the inner self of Rin: her self-doubt, her sadness and her sleeplessness. She is Rin the other way round (the director: long hair, in
// all of the video). Rin has yellow hair, blue eyes and a dark coat. She has long blue hair with stars in it, golden eyes and a light coat, and
// no headphones: she is the one who is heard by nobody. She is quiet and cute, never creepy: her face is always free, and she has the face of Rin.
// And the ribbon that goes through the second half of the video.
import { PIXEL_H, PIXEL_W, pixelRin, type PixelPose } from './_pixel-rin';
import { inksIn } from '@pve/engine/dotpage';
import { PIXEL_INKS } from './_pixel-rin';
import { FIGURES, clamp01, dither, hash, marksOf, mix, type Hand, type Inks, type P2 } from './_sleep-kit';
import { hypot, lerp } from '@pve/engine/util';

/** Her colours. The line round her is not as dark as the night, so that she can be seen on a dark ground. `z` is a star in her hair. */
export const OTHER_INKS: Inks = { ...inksIn(PIXEL_INKS, '#4a5cb4', 0.62), o: '#2e347c', h: '#8ca4f0', H: '#6c80dc', D: '#4c58b4', l: '#c8d8ff', z: '#ffe8a0', w: '#e8f0ff', b: '#a8b8f0', B: '#7c8cd0', s: '#f4e4f4', S: '#d0b4e0', x: '#ffe08c', E: '#5c3868', e: '#f4b848', n: '#f0a8c8', T: '#e8f4ff', u: '#ffffff', g: '#c0c4f0', G: '#989cdc', c: '#a8ace4', y: '#ffd880', k: '#5864bc', K: '#444ca0', t: '#e0ccec', r: '#e4e8ff', m: '#c06c98', M: '#7c3c78' };
export interface OtherLook {
  /** 0 to 1: how much of her has come apart. Her dots leave from the feet up, and fly away as sparks. */
  gone?: number;
  /** The colour that her loose dots take, and where they fly, in dots for their whole way. */
  spark?: string; drift?: P2;
  /** Other inks, for another light. */
  inks?: Inks;
  /** How many rows over her feet go over into dots (default 9). 0 keeps her whole. */
  fade?: number;
  /** What moves her hair. */
  hair?: HairMove;
}
/** What moves her hair: the time, where she stands on the page at any time, and the wind in dots a second (to the right is positive). */
export interface HairMove { t: number; at: (t: number) => P2; wind?: (t: number) => number }
const JOINTS = 5, STEP = 1 / 60, ECHO = 40, LATE = 4;
/** How a joint answers to the air of a moment ago: like a weight on a soft spring. It starts from nothing, so a step of her feet is a swing and not a jerk. */
const SPRING = Array.from({ length: ECHO }, (_, i) => Math.exp(-i * STEP * 6.5) * Math.sin(i * STEP * 8) * (1 - Math.exp(-i * STEP * 14))), SPRUNG = SPRING.reduce((a, b) => a + b, 0);
/** The hair hangs from her head and drags behind her. Each joint feels the air later than the one over it, goes a bit too far, and swings back. It is
 *  worked out from the last second each time, so it is a function of the time alone. The angles go to the right of the page. `back` is the side on which
 *  it lies when nothing moves it, so that it does not change sides when it stands up in a fall. */
export function blown({ t, at, wind }: HairMove, back: number): number[] {
  const airs: P2[] = []; let a = at(t); for (let i = 0; i < ECHO + JOINTS * LATE; i++) { const T = t - i * STEP, b = at(T - STEP); airs.push([(wind?.(T) ?? 0) - (a[0] - b[0]) / STEP, -(a[1] - b[1]) / STEP]); a = b; }
  let over = back * 45; return Array.from({ length: JOINTS }, (_, n) => {
    let x = 0, y = 0; for (let i = 0; i < ECHO; i++) { const q = airs[i + n * LATE]!; x += q[0] * SPRING[i]!; y += q[1] * SPRING[i]!; }
    // the ends are light: they give more to the air, and they have a wave of their own. Its speed is always the same: only its size goes with the air
    const light = 0.45 + n * 0.28, Y = (y / SPRUNG) * light, X = (x / SPRUNG) * light + back * 9 * Math.min(1, Math.max(0, -Y / 62)), fast = Math.min(1, hypot(X, Y) / 90), angle = (Math.atan2(X, Math.max(-60, 62 + Math.min(0, Y))) * 180) / Math.PI;
    over += ((((angle - over) % 360) + 540) % 360) - 180; return over + Math.sin(t * 2 - n * 1.1) * (1 + n * 0.8) + Math.sin(t * 8 - n * 1.1) * fast * (1 + n * 2.6);
  });
}
/** How her hair falls without a `HairMove`: it flies when she runs or falls, and it moves a little when she is still. */
const falls = (pose: PixelPose, t: number): number[] => { const base = pose.air ? 120 : (pose.lean ?? 0) > 2 ? 58 : 4 + Math.abs(pose.hair ?? 0) * 12, big = base > 40 ? 3.4 : 1.2; return Array.from({ length: JOINTS }, (_, n) => base * (0.35 + 0.16 * n) + Math.sin(t * (base > 40 ? 9 : 1.9) - n * 0.9) * big * (n + 0.5)); };
/** From the side her hair always lies on her back (the director: it must not go behind her). A wind from behind moves it forward only a little: the stronger
 *  the wind, the less each bit more of it does, so it never stops at a limit. Hair that stands up in a fall goes up over her back. */
const onBack = (a: number) => (a >= 0 ? a : a < -90 ? a + 360 : -26 * (1 - Math.exp(a / 26)));
/** The pose that `other` draws. Give it to `anchorsOf` for her knot and her hands. */
export function otherPose(pose: PixelPose, t = 0, move?: HairMove): PixelPose {
  if (pose.long) return { bow: [0, 1], ...pose }; const way = (((pose.way ?? 0) % 8) + 8) % 8, left = way > 4 ? 1 : -1, side = way === 2 || way === 6;
  return { bow: [0, 1], ...pose, long: (move ? blown(move, left).map((a) => a * left) : falls(pose, t)).map((a) => Math.round((side ? onBack(a) : a) / 2) * 2) };
}
/** The Other Self in a pose of Rin, with her feet at (x, y). Her bow hangs, unless the pose says something else. */
export function other(p: Hand, pose: PixelPose, x: number, y: number, o: OtherLook = {}) {
  if (FIGURES.on) FIGURES.saw('the inner self', marksOf(pose), o.inks ?? OTHER_INKS);
  const rows = pixelRin(otherPose(pose, p.t, o.hair)), inks = o.inks ?? OTHER_INKS, fade = o.fade ?? 9, gone = o.gone ?? 0, [dx, dy] = o.drift ?? [18, -46], x0 = Math.round(x - PIXEL_W / 2), y0 = Math.round(y) - PIXEL_H + 1;
  for (let j = 0; j < PIXEL_H; j++) for (let i = 0; i < PIXEL_W; i++) {
    const c = inks[rows[j]![i]!]; if (!c) continue; const up = PIXEL_H - 1 - j; if (up < fade && !dither(i, j, 0.4 + (0.6 * up) / fade)) continue;
    // each dot has its moment: low dots first, and some of its own
    const u = gone > 0 ? clamp01((gone * 1.35 - (up / 46) * 0.62 - hash(i, j, 5) * 0.38) / 0.35) : 0; if (u <= 0) { p.dot(x0 + i, y0 + j, c); continue; } if (u >= 1 || hash(i, j, 6) < u * 0.6) continue;
    p.dot(x0 + i + dx * u * u * (0.5 + hash(i, j, 7)) + Math.sin(u * 5 + i) * 2 * u, y0 + j + dy * u * u * (0.5 + hash(i, j, 8)), mix(c, o.spark ?? '#ffe4a0', Math.min(1, u * 2.2)));
  }
}

interface RibbonLook {
  /** Dots that its middle hangs lower than a straight line. 0 is tight. */
  sag?: number;
  /** Dots that it waves up and down, and the time that moves the wave. */
  wave?: number; t?: number;
  /** The light, and the shade under it. */
  color?: string; dark?: string;
  /** How wide it is (default 3). */
  wide?: number;
  /** How much of its turning is gone: at 1 all of it shows its light side (default 0). */
  flat?: number;
  /** Another shape: where the point `u` of it is. The ribbon has that shape by `k` (0 to 1). */
  like?: { at: (u: number) => P2; k: number };
}
/** The white ribbon from `a` to `b`. It gives back where the point `u` (0 to 1) of it is, for kana and hands. */
export function ribbon(p: Hand, a: P2, b: P2, o: RibbonLook = {}): (u: number) => P2 {
  const { sag = 0, wave = 0, t = 0, color = '#f4f0ff', dark = '#a8a4d8', wide = 3, flat = 0, like } = o, own = (u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + sag * 4 * u * (1 - u) + wave * Math.sin(u * 9 - t * 5) * Math.sin(Math.PI * u)], long = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) + sag * 2);
  const at = like ? (u: number): P2 => { const [x, y] = own(u), [X, Y] = like.at(u); return [x + (X - x) * like.k, y + (Y - y) * like.k]; } : own, n = like ? Math.max(long, 90) : long;
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), turn = wave ? lerp(Math.sin((i / n) * 13 - t * 4), 1, flat) : 1, w = Math.max(1, Math.round(wide * (0.45 + 0.55 * Math.abs(turn)))), top = y - (w >> 1); p.rect(x, top, 1, w, turn < -0.2 ? dark : color); p.dot(x, top + w, dark); }
  return at;
}
/** A small bow of the ribbon that lies on (x, y). */
export function knot(p: Hand, x: number, y: number, color = '#f4f0ff', dark = '#a8a4d8') { p.spr(['ww...ww', 'wdw.wdw', '.wwdww.', '.dw.wd.', 'dw...wd'], { w: color, d: dark }, x, y); }
