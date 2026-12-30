// The paper plane of "Sleep": one plane in all of the video, and it is the letter that Rin could not say (the director). It is made of the letter paper with the flowers, and _sleep-plane-model.ts has its shape.
//   0:28    she folds it, and it hangs on her shelf at 0:49
//   3:57    it lies next to her on the raft. At 4:16 she throws it, and it leaves the picture on the right
//   5:07    it comes back on the left: it was all round the world. It flies ahead of us through her window
//   5:14.9  it glides through her room and lands on the chair, which was empty until then
import type { V3 } from '@pve/engine/puppet';
import { clamp01, lerp, mix, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { model } from './_sleep-plane-model';
import { hypot } from '@pve/engine/util';

/** A time, a place on the page, and how much nearer to us it is than the page, in dots. */
type Key = readonly [at: number, x: number, y: number, near?: number];
/** A smooth way through points. Before the first one and after the last one it stands still. */
export function along(keys: readonly Key[]): (t: number) => V3 {
  const last = keys.length - 1; return (t) => {
    const n = Math.min(last - 1, Math.max(0, keys.findLastIndex((g) => t >= g[0]))), a = keys[Math.max(0, n - 1)]!, b = keys[n]!, c = keys[n + 1]!, d = keys[Math.min(last, n + 2)]!, h = c[0] - b[0], u = clamp01((t - b[0]) / h);
    const go = (i: 1 | 2 | 3) => { const A = a[i] ?? 0, B = b[i] ?? 0, C = c[i] ?? 0, D = d[i] ?? 0, m = ((C - A) / (c[0] - a[0])) * h, w = ((D - B) / (d[0] - b[0])) * h; return (2 * u ** 3 - 3 * u * u + 1) * B + (u ** 3 - 2 * u * u + u) * m + (3 * u * u - 2 * u ** 3) * C + (u ** 3 - u * u) * w; }; return [go(1), go(2), go(3)];
  };
}
/** How it lies on the raft and on the chair: on its keel and on the wing that is nearer to us. */
const LIE: V3 = [1, 0.02, 0.32], LEANS = 0.4;
/** How far from the page the eye is, in dots: a plane that is nearer is larger. */
const EYE = 220;
/** The plane on a way at `t`. Its nose follows the way in space, it leans into its turns, and it leaves a few dots in the air. Where the way ends it comes to lie. `from` is when the way starts. */
export function flies(p: Hand, at: (t: number) => V3, t: number, k: number, from: number, tone?: (c: string) => string) {
  const speed = (s: number): V3 => { const a = at(s - 0.06), b = at(s + 0.06); return [(b[0] - a[0]) / 0.12, (a[1] - b[1]) / 0.12, (b[2] - a[2]) / 0.12]; }, heads = (s: number) => { const v = speed(s); return Math.atan2(v[2], v[0]); };
  const [x, y, near] = at(t), v = speed(t), flat = hypot(v[0], v[2]), go = ramp(hypot(flat, v[1]), 8, 40), turn = heads(t + 0.1) - heads(t - 0.1), round = Math.atan2(Math.sin(turn), Math.cos(turn)) / 0.2;
  // paper glides: it goes down steeper than its nose shows, and it lifts its nose a little before it lands
  const climb = (at(t - 0.08)[1] - at(t + 0.24)[1]) / 0.32;
  const nose: V3 = [v[0] + LIE[0] * 12, Math.max(-0.45, Math.min(0.55, climb / Math.max(20, flat))) * flat, v[2] + LIE[2] * 12], lean = lerp(LEANS, Math.max(-0.95, Math.min(0.95, round * 0.32)), go);
  for (let i = 3; i < 13; i += 2) { const s = t - i * 0.05; if (s <= from) break; const [a, b] = at(s); if (hypot(a - x, b - y) > 12 * k) p.rect(a, b + 1, i < 8 && k > 0.6 ? 2 : 1, 1, tone ? tone('#ffffff') : '#ffffff'); }
  model(p, x, y, (k * EYE) / (EYE - near), nose, lean, tone);
}

// ---- the raft ---------------------------------------------------------------------------------------------------------------------
/** She takes it, holds it up, and throws it on the third beat of the bar. */
export const TAKES = 254.6, THROWS = 256;
/** Where her hand is, and the shoulder that it belongs to. */
const SHOULDER: P2 = [143, 139], handAt = along([[TAKES, 140, 143], [254.95, 131, 144], [255.1, 131, 144], [255.5, 131, 128], [255.8, 129, 131], [255.9, 129, 131], [THROWS, 135, 124], [256.2, 137, 123], [256.6, 141, 143], [256.7, 141, 143]]);
const LIES: P2 = [127, 143], OUT = along([[THROWS, 133, 120], [256.3, 164, 103, -14], [256.8, 212, 86, -40], [257.4, 272, 66, -74], [258.05, 342, 52, -110]]);
/** Its size on the raft, and where its nose points in her hand: the way that it will fly. */
const SMALL = 0.7, AIMS: V3 = [1, 0.5, -0.4];
/** Her arm out of the quilt. The quilt is drawn over its upper end. */
export function arm(p: Hand, t: number, tone: (c: string) => string) {
  if (t < TAKES || t > 256.6) return; const [x, y] = handAt(t), [a, b] = SHOULDER, n = hypot(x - a, y - b), at = (u: number): P2 => [lerp(a, x, u), lerp(b, y, u)], cuff = 1 - 3 / n;
  for (const [w, c, to] of [[4, '#1d1a28', 1], [2, '#55525f', 1]] as const) for (let i = 0; i <= n * to; i++) { const [X, Y] = at(i / n); p.rect(X - w / 2, Y - w / 2, w, w, tone(i / n > cuff && w === 2 ? '#dba940' : c)); }
  p.rect(x - 2, y - 2, 4, 4, tone('#5c4048')); p.rect(x - 1, y - 2, 3, 3, tone('#f8dfd2'));
}
/** The plane on the raft: on the boards, in her hand, and over the sea. False when it is out of the picture. */
export const onRaft = (t: number) => t < 258.05;
export function raftPlane(p: Hand, t: number, tone: (c: string) => string) {
  if (t < THROWS) { const [x, y] = handAt(t), u = soft(ramp(t, 254.95, 255.15)), aim = soft(ramp(t, 255.1, 255.7)), turn = (i: 0 | 1 | 2) => lerp(LIE[i], AIMS[i], aim); model(p, lerp(LIES[0], x - 2, u), lerp(LIES[1], y - 4, u), SMALL, [turn(0), turn(1), turn(2)], LEANS * (1 - aim), tone); return; }
  flies(p, OUT, t, SMALL, THROWS, (c) => mix(tone(c), '#8c9ce0', 0.4 * ramp(t, THROWS, 258)));
}

// ---- the way home --------------------------------------------------------------------------------------------------------------------
/** Its way in the room, in dots of the room. The first part of it is in front of the window, while the view still goes in. */
export const INTO = 313.8, HOME_AT = 317.1;
export const roomWay = along([[INTO, 96, 70], [314.4, 118, 48], [314.90909, 158, 34, -16], [315.5, 196, 46, -24], [316.1, 226, 72, -14], [316.65, 245, 102, -4], [HOME_AT, 252, 115]]);
/** How large it is. It is as far from us as the houses, and then as the chair. */
export const sizeOf = (t: number) => (t < INTO ? lerp(0.95, 1.4, soft(ramp(t, 308, 313.4))) : lerp(1.4, 0.95, soft(ramp(t, INTO, 316.8))));
/** The plane in the room of the last part. */
export function inRoom(p: Hand, t: number) { flies(p, roomWay, t, sizeOf(t), INTO); }
