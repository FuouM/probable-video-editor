// The keyboard in the run of "Sleep". It is the one from her dream room, and it is the inner self too: music that saves her (the director). It floats on the
// water of the room until the wave is there. The wave knocks it up, and it falls into the foot of the wave. The foot throws it up the wall, and on 278.55, with the "n" of "tobikonde" (the director), it flies up out of the picture. A second later it comes down again (the director), and the inner self jumps for it and catches it on the kick
// (the director: the wave pushes it, it flies, and she catches it). Then it is a thing in a video game (the director: "make it like video game pickup"): it is white for a
// moment, stars fly, and it goes up over her head in a star of light. Then it breaks into sparks that go to her back, and there it hangs.
import { abgr, blend } from '@pve/engine/dotpage';
import { floats } from './_sleep-friends';
import { keyboard, tilted } from './_sleep-keys';
import { Hand, W, bayer, clamp01, hash, held, jolt, lerp, ramp, soft, type P2 } from './_sleep-kit';
import { CRASH, DOOR_X, camOf, timeOf } from './_sleep-run-way';
import { hypot } from '@pve/engine/util';

/** The step on which she takes it, the one on which it leaves the place over her head, and the one on which it is on her back. */
export const TAKES = 31, LEAVES = 35, HAS = 36;
/** Where she catches it: its middle, in the world. */
const FOUND: P2 = [839, 101], W1 = 53, H1 = 12, GOLD = '#ffd860';
const AT = timeOf(TAKES), OFF = timeOf(LEAVES), ON = timeOf(HAS);
let face: Hand | null = null;
const page = () => { if (!face) { face = new Hand(); keyboard(face, 0, 0, new Set()); } return face; };
/** The keyboard with its middle at (x, y), turned round its upright axis: `c` is 1 from the front, 0 from its end, and -1 from behind. */
function turned(p: Hand, x: number, y: number, c: number, white = 0) {
  const w = Math.max(3, Math.round(W1 * Math.abs(c))), x0 = Math.round(x - w / 2), y0 = Math.round(y - H1 / 2), src = page().dots, back = c < 0;
  for (let i = 0; i < w; i++) { const a = Math.min(W1 - 1, Math.floor(((i + 0.5) / w) * W1)), end = i === 0 || i === w - 1; for (let j = 0; j < H1; j++) { const v = back ? abgr(end || j === 0 || j === H1 - 1 ? '#141a44' : j === 1 ? '#7484cc' : j === 6 && a > 18 && a < 34 && a % 3 === 0 ? '#a8b4ec' : '#2c3470') : end ? abgr('#141a44') : src[j * p.w + a]!; p.each(x0 + i, y0 + j, 1, 1, () => (white ? blend(v, abgr('#ffffff'), white) : v)); } }
  // a light line, so that it is clear in front of the night
  const line = white ? '#ffffff' : '#ffe9a8'; p.rect(x0, y0 - 1, w, 1, line); p.rect(x0, y0 + H1, w, 1, line); p.rect(x0 - 1, y0, 1, H1, line); p.rect(x0 + w, y0, 1, H1, line);
}
/** A star with four points. `n` is 0 to 3. */
function star(p: Hand, x: number, y: number, n: number, c: string) { p.dot(x, y, '#ffffff'); for (let i = 1; i <= n; i++) p.cross(x, y, i, i === n ? c : '#ffffff'); }

// It moves as a real thing does: it always falls with the same G and turns evenly in the air, and only water that hits it changes its speed. All speeds are in dots a second.
/** The window breaks on the crash, and it still floats. The wall of the wave touches it at HIT (the director: not before the wave is there) and knocks it up, and it falls into the foot of the wave (SINKS). The foot throws it up the wall again (SHOOTS), and it leaves the wave with the speed that it has there (FLUNG). */
const HIT = 274.45, FLUNG = timeOf(24), SHOOTS = FLUNG - 0.42, SPIN = 8;
/** The top of the throw. It is so far over the page that it is out of sight for a second (the director). */
const TOP = -60, LEFT: P2 = [76, 52], RISE = Math.sqrt(LEFT[1] - TOP) + Math.sqrt(FOUND[1] - TOP), G = (2 * RISE * RISE) / (AT - FLUNG) ** 2;
/** On the water of her room until the wave is there. The swell before the wave lifts its left end first. On the page. */
function afloat(t: number): readonly [x: number, y: number, angle: number] { const { x, y, a } = floats(t), up = ramp(t, HIT - 0.2, HIT) ** 2; return [DOOR_X - W + x - camOf(t), y - 7 - 5 * up, a * (1 - up) + 0.3 * up]; }
/** The knock: where it starts, in the world, and its speed. It goes along with the wave. */
const OFF_AT = afloat(HIT), FROM: P2 = [OFF_AT[0] + camOf(HIT), OFF_AT[1]], KNOCK: P2 = [164, -250], SINKS = HIT + (-KNOCK[1] + Math.sqrt(KNOCK[1] ** 2 + 2 * G * (159 - FROM[1]))) / G;
const knocked = (t: number): P2 => { const s = t - HIT; return [FROM[0] + KNOCK[0] * s - camOf(t), FROM[1] + KNOCK[1] * s + (G * s * s) / 2]; };
/** From the wave to her hand. In the world it goes evenly to the right. */
const START = LEFT[0] + camOf(FLUNG), falls = (t: number): P2 => { const u = (t - FLUNG) / (AT - FLUNG); return [lerp(START, FOUND[0], u) - camOf(t), TOP + (RISE * u - Math.sqrt(LEFT[1] - TOP)) ** 2]; };
/** Its speed when it leaves the wave, on the page. */
const [VX, VY] = (() => { const [x0, y0] = falls(FLUNG), [x1, y1] = falls(FLUNG + 0.1); return [(x1 - x0) / 0.1, (y1 - y0) / 0.1 - G * 0.05]; })();
/** Up the wall, faster and faster: from the foam at the foot, back into the hollow, and out at the top with the speed VX, VY. */
function shoots(t: number): P2 { const d = FLUNG - SHOOTS, u = (t - SHOOTS) / d, a = 2 * u ** 3 - 3 * u * u + 1, b = u ** 3 - 2 * u * u + u, e = 1 - a, f = u ** 3 - u * u; return [a * 62 + b * d * -190 + e * LEFT[0] + f * d * VX, a * 168 + b * d * -90 + e * LEFT[1] + f * d * VY]; }
/** When all of it is under the foam: it goes on falling after its middle is in it (it was gone while a half of it was still to be seen). */
const UNDER = SINKS + 0.16;
/** Its middle on the page. Null when it is under the foam. */
const thrownAt = (t: number): P2 | null => (t < HIT ? [afloat(t)[0], afloat(t)[1]] : t < UNDER ? knocked(t) : t < SHOOTS ? null : t < FLUNG ? shoots(t) : falls(t));
/** Water that is thrown up at (x, y) at the time `at`: each drop has its own part of the speed (vx, vy). */
function spray(p: Hand, t: number, at: number, [x, y]: P2, vx: number, vy: number, n: number, wide: number, seed: number) {
  if (t < at || t > at + 1.1) return; for (let i = 0; i < n; i++) { const s = t - at - 0.09 * hash(i, seed, 1), k = 0.35 + 0.75 * hash(i, seed, 2); if (s < 0) continue; const a = x + (hash(i, seed, 3) - 0.5) * 34 + (vx + (hash(i, seed, 4) - 0.5) * wide) * k * s, b = y + (hash(i, seed, 5) - 0.5) * 12 + vy * k * s + (G * s * s) / 2, r = Math.max(1, Math.round((1 + 3 * hash(i, seed, 6)) * (1 - s * 0.8))); if (b > 176) continue; p.rect(a, b, r, r + (Math.abs(vy * k + G * s) > 170 ? 2 : 0), i % 3 ? '#f0faff' : '#94d0f8'); }
}
const DEEP = abgr('#2458a8'), LINE = abgr('#ffe9a8'), NAVY = abgr('#1c2454');
/** The water in her room when the window breaks: its row on the page, and its colours (_sleep-friends.ts). */
const LEVEL = 102, SURFACE = abgr('#8cd0f8'), ROOM_WATER = abgr('#1c54a8');
/** Before she has it. Draw it over the wave, and before the foam and the two of them. */
export function thrown(p: Hand, t: number) {
  if (t < CRASH - 0.05 || t >= AT) return; const free = ramp(t, FLUNG, FLUNG + 0.12), q0 = thrownAt(t);
  spray(p, t, HIT - 0.03, [OFF_AT[0] - 12, OFF_AT[1] + 6], 60, -200, 60, 190, 341); spray(p, t, SINKS - 0.03, [knocked(SINKS)[0], 156], -20, -170, 40, 170, 342); spray(p, t, SHOOTS, [60, 164], 0, -210, 40, 190, 343); spray(p, t, FLUNG - 0.05, LEFT, VX, VY, 70, 130, 344);
  if (!q0) return; const [x, y] = q0, a = t < HIT ? afloat(t)[2] : t < UNDER ? OFF_AT[2] + 7.5 * (t - HIT) : SPIN * (t - AT), wet = Math.round(7 * ramp(t, HIT, HIT + 0.2) * (1 - free));
  // in her room it has the light of the room, and what is under the water of the room is blue
  const under = t < HIT + 0.3 ? p.dots.slice(LEVEL * W, (LEVEL + 40) * W) : null, inRoom = Math.round(8 * (1 - ramp(t, HIT, HIT + 0.3)));
  tilted(p, x, y, a, (v) => blend(inRoom ? blend(v, NAVY, inRoom) : v, DEEP, wet), free ? LINE : 0);
  if (under) for (let i = 0; i < under.length; i++) { const v = p.dots[LEVEL * W + i]!; if (v !== under[i]) p.dots[LEVEL * W + i] = i < W ? SURFACE : blend(v, ROOM_WATER, 20); }
}
/** True while she holds up her hand for it. She reaches for it in the jump before. */
export const lifts = (t: number) => t >= timeOf(29) && t < OFF;
/** Its place over her head. It comes down with weight and takes her hand down a little, and then it shoots up, goes a little too far, and stands. `x` is where she is. */
function over(t: number, x: number): P2 { const u = ramp(t, AT, AT + 0.13), far = FOUND[0] - camOf(t), y = 90 - jolt(t, AT + 0.12, 5) + Math.round(Math.sin(held(t, 12) * 6)); return [Math.round(lerp(far, x + 4, soft(u))), Math.round(lerp(FOUND[1], y, soft(ramp(t, AT + 0.05, AT + 0.2))) + 9 * Math.sin(Math.PI * ramp(t, AT, AT + 0.13)))]; }
/** The star of light behind it. Draw it before the two of them. */
export function shines(p: Hand, t: number, x: number) {
  if (t < AT || t > OFF + 0.05) return; const [a, b] = over(t, x), big = 46 * soft(ramp(t, AT, AT + 0.16)) * (1 - ramp(t, OFF - 0.08, OFF + 0.05)), spin = held(t, 12) * 1.1, gold = abgr('#ffe49c');
  p.each(a - 48, b - 48, 96, 96, (v, i, j) => { const dx = i + 0.5 - a, dy = j + 0.5 - b, d = hypot(dx, dy); if (d > big) return v; const ray = Math.cos((Math.atan2(dy, dx) + spin) * 8), k = (1 - d / big) * (ray > 0 ? 10 : 3.4), n = Math.floor(k + bayer(i, j)); return n > 0 ? blend(v, gold, Math.min(18, n * 2)) : v; });
}
/** What is in front of them: the keyboard over her head, the stars, and the sparks that go to her back. `x` is where she is, and `back` is the place on her back. */
export function taken(p: Hand, t: number, x: number, back: P2) {
  if (t < AT || t > ON + 0.5) return; const s = t - AT, [a, b] = over(t, x);
  if (t < OFF) turned(p, a, b, 1, s < 0.07 ? 32 : s < 0.12 ? 18 : t > OFF - 0.07 ? 24 : 0);
  // the stars of the touch
  if (s < 0.45) { const u = s / 0.45, [fx, fy] = [FOUND[0] - camOf(t), FOUND[1]]; for (let i = 0; i < 14; i++) { const w = (i / 14) * 6.2832 + 0.2, d = (14 + 44 * (1 - (1 - u) ** 2)) * (i % 2 ? 1 : 0.7); star(p, Math.round(fx + Math.cos(w) * d), Math.round(fy + Math.sin(w) * d * 0.8 + 16 * u * u), u < 0.3 ? 3 : u < 0.6 ? 2 : u < 0.85 ? 1 : 0, i % 3 ? GOLD : '#9ce4ff'); } }
  // small ones round it while it shines
  if (t > AT + 0.15 && t < OFF) for (let i = 0; i < 5; i++) { const u = (t * 2.2 + i * 0.37) % 1; star(p, Math.round(a + (hash(i, Math.floor(t * 2.2 + i * 0.37), 311) - 0.5) * 66), Math.round(b + (hash(i, Math.floor(t * 2.2 + i * 0.37), 312) - 0.5) * 26), u < 0.3 ? 1 : u < 0.6 ? 2 : 0, '#fff0b0'); }
  // it breaks into its keys, and they go to her back one after the other
  if (t >= OFF && t < ON + 0.04) for (let i = 0; i < 17; i++) { const u = clamp01((t - OFF - i * 0.0045) / (ON - OFF - 0.075)), e = u * u, x0 = a - 24 + i * 3, y0 = b, X = lerp(x0, back[0], e), Y = lerp(y0, back[1] - 8 + i, e) - 14 * Math.sin(u * Math.PI); if (u < 1) { p.box(X - 1, Y - 2, 3, 6, u < 0.2 ? '#ffffff' : '#fff0b0', '#ffffff'); p.dot(X + 2, Y - 5, i % 2 ? GOLD : '#9ce4ff'); } }
  const h = t - ON; if (h >= 0 && h < 0.3) for (let i = 0; i < 8; i++) { const w = i * 0.785 + 0.4, d = 9 + 50 * h; star(p, Math.round(back[0] + Math.cos(w) * d), Math.round(back[1] + Math.sin(w) * d), h < 0.12 ? 2 : h < 0.2 ? 1 : 0, GOLD); }
}
/** How white the keyboard on her back is, 0 to 32: it blinks when it gets there. */
export const blink = (t: number) => (t < ON + 0.06 ? 32 : t > ON + 0.12 && t < ON + 0.17 ? 20 : 0);
