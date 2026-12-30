// "Sleep", 0:43.3 to 0:49.0, bars 31 to 34: the oil lamp, in one shot (the director). The view goes down round the cup in three
// dimensions, and on the way the cup becomes the lamp: its china is glass, its coffee is oil, it gets a foot, and the houses on its rim close
// over it and are the burner. The oil goes down. Then a letter comes over the
// flame and burns, and the view goes to the shelf on the wall (_sleep-shelf.ts).
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, noise2, hypot } from '@pve/engine/util';
import { Hand } from './_hand';
import type { Shot } from './_show';
import { CHINA, FAR, POT, R, TURNS_TO, china as rimAt, brew, cupPage, lastWater, dotsOf, floats, floorOf, globe, standing } from './_sleep-cup';
import { FLOOR, perch, placed, sheep, town } from './_sleep-town';
import { AT_SHELF, NOOK, shelf, smallShelf } from './_sleep-shelf';
import { lamplight as litWall, padAt, radiance, type Lie } from './_sleep-light';
import { english } from './_sleep-type';
import { FIGURES, H, NIGHT, W, clamp01, depthSpace, dither, glow, hash, held, jolt, mix, ramp, soft, type Kit, type P2 } from './_sleep-kit';

const TAU = Math.PI * 2;
/** Pages that never change: a sky, a room in one light. Each is drawn once, on `k.b`. */
const pages = new Map<string, Uint32Array>();
function still(k: Kit, key: string, draw: (p: Hand) => void): Uint32Array {
  let d = pages.get(key); if (!d) { k.b.t = 0; draw(k.b); pages.set(key, (d = k.b.dots.slice())); }
  return d;
}

// ---- the room and the flame ---------------------------------------------------------------------------------------------
const BRASS = { dark: '#4a2e28', mid: '#94622c', light: '#d89c40', shine: '#ffe08c' } as const;
/** How many rows of wall are over the room, for the view that goes up to the letter. The wall ends on row 143 + OVER. */
const OVER = 34;
/** The room of the lamp, without its light and without the shelf. */
const lampRoom = (p: Hand) => {
  p.fill('#1a1c3e'); for (let x = 0; x < W; x += 16) { p.rect(x, 0, 8, 180, '#1e2146'); for (let y = OVER - 30 + (x % 32 ? 9 : 0); y < 180; y += 18) { p.rect(x + 3, y, 2, 4, '#2a2e5c'); p.rect(x + 2, y + 1, 4, 1, '#2a2e5c'); } }
  p.within(0, OVER, W, H, () => {
  // the window: the building of the first minute stands there, and most of it is asleep
  p.rect(9, 5, 62, 74, '#0e1026'); p.rect(11, 7, 58, 68, '#4a4470'); p.rect(14, 10, 52, 62, '#121640'); for (let i = 0; i < 16; i++) p.dot(15 + hash(i, 41) * 50, 11 + hash(i, 42) * 30, '#a8b4e8');
  p.rect(17, 34, 20, 38, '#1e2256'); p.rect(37, 24, 17, 48, '#262a64'); p.rect(54, 42, 12, 30, '#1c2050'); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (hash(i, j, 43) < 0.32 && (i > 3 || j < 7)) p.rect(19 + i * 5, 29 + j * 5 + (i < 4 ? 8 : 0), 2, 2, hash(i, j, 44) < 0.5 ? '#c89850' : '#5870b0');
  p.rect(39, 10, 2, 62, '#4a4470'); p.rect(14, 38, 52, 2, '#4a4470'); p.rect(7, 74, 66, 4, '#5c5488'); for (const [x, f] of [[7, 1], [60, -1]] as const) { for (let i = 0; i < 13; i++) p.rect(x + i, 6, 1, 64 + Math.round(3 * Math.sin(i * 0.9)), i % 4 < 2 ? '#54406c' : '#44345c'); p.rect(x + (f > 0 ? 0 : 1), 44, 12, 2, '#c08c50'); } p.rect(3, 3, 74, 3, '#7c5c50');
  });
};
/** The toys on the shelf move 12 times a second, and at each frame when the view goes to them. */
const toysAt = (t: number) => (t > LEAVES ? t : Math.floor(t * 12) / 12);
/** The room with the shelf on its wall. */
let room: Hand | null = null, shown = NaN;
function roomAt(k: Kit, t: number): Uint32Array {
  const o = (room ??= new Hand()), at = toysAt(Math.min(t, LEAVES)); FIGURES.keep(o, at !== shown, () => { shown = at; o.dots.set(still(k, 'lamp', lampRoom)); o.within(0, OVER, W, H, () => smallShelf(o, at)); }); return o.dots;
}
/** How far the tip of the flame leans to the side in the air, in dots for a flame of size 1. */
const leanAt = (t: number) => { const s = held(t, 12); return 5 * Math.sin(s * 2.9) + 2.5 * Math.sin(s * 7.3 + 1); };
/** A flame that stands on (x, y): `size` 1 is 24 dots tall. */
function flame(p: Hand, x: number, y: number, size: number, t: number) {
  const s = Math.floor(t * 6), h = Math.max(3, Math.round(24 * size)), bow = (hash(s, 0) - 0.5) * 2 * Math.min(1, size + 0.2) + leanAt(t) * size;
  for (const [c, wide, tall] of [['#e06c2c', 5.6, 1], ['#ffb43c', 4.2, 0.8], ['#fff2b8', 2.5, 0.56]] as const) for (let j = 0; j < h * tall; j++) { const u = j / (h * tall), w = wide * Math.sqrt(size) * Math.min(1, 0.45 + u * 2.4) * (1 - u ** 1.7); p.rect(Math.round(x - w + bow * u * u), y - j, Math.max(1, Math.round(w * 2)), 1, c); }
  p.rect(x - 2, y, 4, 1, '#5c84d8'); p.rect(x - 1, y - 1, 2, 1, '#8cacec');
}

/** Draws the room at load, and some moments of the cup and of the lamp, so that the first frame of a shot is not a slow one. */
export function warmLamp(k: Kit) { still(k, 'lamp', lampRoom); lastWater(k, k.page); for (const t of [37.7, 38.3, 40.5, 40.8]) cupPage(k, k.page, t); for (const t of [42.92, 43.2, 43.5, 43.9]) lampShot(k, t); }

// ---- the lamp in three dimensions ---------------------------------------------------------------------------------------
/** The view goes from straight above to the side between TURNS_TO and STANDS, in one soft move. The houses close on the crash, and the flame is
 *  there. */
const STANDS = 44.36, CRASH = 43.63636;
/** The letter comes in from the right, catches fire on "ya", and is gone before the view leaves. */
const COMES = 45.2, CATCH = 46, GONE = 48.9, LEAVES = 48.42;
/** The fine drawing of the shelf comes while the view goes in, and not before (the director: a fine shelf in the room was too early). It is all there at CLEAR. */
const CLEAR = 48.84;
/** How the view looks down: 90 degrees is from straight above. */
const pitch = (t: number) => lerp(90, 7, soft(ramp(t, TURNS_TO, STANDS))) * (Math.PI / 180);
/** The brass of the lamp, a radius for each dot of height: the foot, the stem with a knob, and the cup that holds the glass. */
const FOOT: readonly number[] = [33, 34, 34, 33, 31, 32, 30, 25, 20, 16, 13, 11, 9, 8, 7, 7, 8, 11, 12, 12, 11, 8, 7, 6, 6, 7, 9, 12, 16, 20, 23, 24];
/** The burner over the glass: the collar, the gallery, and the cone with the slit for the wick. */
const BURNER: readonly number[] = [14, 15, 15, 14, 11, 11, 11, 13, 16, 17, 16, 13, 12, 11, 9, 7, 5, 4];
/** The glass is a ball, a little flat: its middle, half its width, half its height, and where the burner starts. At first it is the cup, which is
 *  lower and lies on the table, and it goes up on its foot (`up`, 0 to 1). */
interface Ball { h: number; w: number; tall: number; top: number }
const ballOf = (up: number): Ball => { const h = lerp(14, 51, up), tall = lerp(13, 22, up); return { h, w: lerp(42, 41, up), tall, top: h + tall - 2 }; };
const ballAt = (b: Ball, h: number) => { const v = (h - b.h) / b.tall; return Math.abs(v) >= 1 ? 0 : b.w * Math.sqrt(1 - v * v); };
interface View { x: number; y: number; s: number; sin: number; cos: number }
/** A round slice of the lamp at height `h`: an ellipse. What the slice over it (with the radius `next`) hides is left out. Slices from low to high give the whole body from each side. */
function slice(p: Hand, v: View, h: number, r: number, ink: (nx: number, ny: number, x: number, y: number) => number, next = 0) {
  const R = r * v.s, ry = Math.max(0.5, R * v.sin), cy = v.y - h * v.s * v.cos; if (R < 0.4 || cy + ry < 0 || cy - ry > H) return;
  p.each(v.x - R, Math.floor(cy - ry), Math.ceil(R * 2) + 1, Math.ceil(ry * 2) + 2, (o, x, y) => { const nx = (x + 0.5 - v.x) / R, ny = (y + 0.5 - cy) / ry; if (nx * nx + ny * ny > 1) return o; if (next) { const a = (nx * r) / next, b = (ny * ry + v.s * v.cos) / ((ry * next) / r); if (a * a + b * b < 0.96) return o; } return ink(nx, ny, x, y); });
}
/** The stack of slices from `h0` up, in brass: the light comes from the left, and a slice that is wider than the next shows its top. */
function brass(p: Hand, v: View, h0: number, radii: readonly number[], warm: number, step = 1) {
  const M = [BRASS.dark, BRASS.mid, BRASS.light, BRASS.shine, '#2c1a20'].map((c) => abgr(mix(mix(c, '#161a40', 0.45 * (1 - warm)), '#ffb050', warm * 0.12)));
  // how much a part looks up, over some slices, so that the light goes over the foot in wide bands and not in a ring for each slice
  for (let i = 0; i < radii.length; i++) { const r = radii[i]!, up = clamp01((radii[Math.max(0, i - 3)]! - radii[Math.min(radii.length - 1, i + 3)]!) / 9) * Math.min(1, v.sin * 1.6); slice(p, v, h0 + i * step, r, (nx, ny) => { const e = nx * nx + ny * ny; if (up < 0.35 && e > 1 - 2.2 / Math.max(4, r * v.s) && (nx > 0.94 || nx < -0.97)) return M[4]!; const side = nx < -0.8 ? 1 : nx < -0.62 ? 2 : nx < -0.42 ? 3 : nx < 0.05 ? 2 : nx < 0.6 ? 1 : 0; return M[Math.round(side + ((nx + ny < -0.5 ? 3 : 2) - side) * up)]!; }, radii[i + 1] ?? 0); }
}
/** How high the oil is, from the middle of the ball. It goes down with the line. */
const level = (t: number) => FULL - (FULL + 0.59) * soft(ramp(t, CRASH + 0.2, 45.7));
/** At first it is as wide as the coffee in the cup. */
const FULL = Math.sqrt(1 - (POT / R + 1 / 42) ** 2);
/** The lamp without its flame. `china` (1 to 0) is how much of it is still the cup, and `burner` (0 to 1) how much of the burner is there. */
function lamp(k: Kit, p: Hand, v: View, ball: Ball, t: number, warm: number, china: number, burner: number) {
  // its shadow on the table, where the one of the cup was, then foot and stem
  slice(p, { ...v, x: v.x + 3.1 * v.s, y: v.y + 4.3 * v.s * v.sin }, 0, lerp(47, 42.7, china), (_x, _y, x, y) => blend(p.dots[y * W + x]!, abgr('#0c0a1c'), Math.round(lerp(15, 20, china)))); { const under = ball.h - ball.tall + 3; if (under > 2) brass(p, v, 0, FOOT, warm, under / FOOT.length); }
  // the oil: slices in the glass up to its level, and the calm surface
  const top = ball.h + level(t) * ball.tall, low = ball.h - ball.tall, O = ['#5c2420', '#8c3c20', '#b85a24', '#dc7c30', '#ffb858'].map((c) => abgr(mix(mix(c, '#2a2048', 0.22 * (1 - warm)), '#ff9040', warm * 0.08))), wave = (x: number) => Math.sin(x * 0.3 + held(t, 8) * 3) * 0.12;
  // the oil is one body: all its slices make a shape, and the light goes over it once. Then its calm surface
  const n = Math.ceil(ball.w * v.s * 2) + 3, X0 = Math.floor(v.x - ball.w * v.s) - 1, L = Math.max(0, X0), E = Math.min(W, X0 + n), body = (from: number, to: number, less: number) => { const m = new Uint8Array(W * H); for (let h = from; h <= to; h++) { const R = (ballAt(ball, h) - less) * v.s, ry = Math.max(0.5, R * v.sin), cy = v.y - h * v.s * v.cos; if (R <= 0) continue; for (let y = Math.max(0, Math.ceil(cy - ry - 0.5)); y <= Math.min(H - 1, cy + ry - 0.5); y++) { const w = R * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - cy) / ry) ** 2)), a = Math.max(0, Math.round(v.x - w)), b = Math.min(W, Math.round(v.x + w)); if (a < b) m.fill(1, y * W + a, y * W + b); } } return m; };
  const mid = v.y - ball.h * v.s * v.cos, tall = v.s * hypot(ball.w * v.sin, ball.tall * v.cos), wide = ball.w * v.s, oil = body(low, top, 1);
  for (let y = 0; y < H; y++) for (let x = L; x < E; x++) if (oil[y * W + x]) { const c = clamp01(((x - v.x) / wide) * 0.4 + ((y - mid) / tall) * 0.42 + 0.5) * 3, a = Math.floor(c); p.dots[y * W + x] = O[3 - Math.min(3, a + (dither(x, y, c - a) ? 1 : 0))]!; }
  // its surface: the coffee turns to oil from the middle out. What lies on it (she, the hands, the numbers) goes down in it
  const face = ballAt(ball, top) - 1, oily = ramp(t, TURNS_TO, TURNS_TO + 0.45) * 1.5, sinks = 1 - ramp(t, TURNS_TO + 0.04, TURNS_TO + 0.4); if (sinks > 0) { k.b.dots.fill(0); k.b.t = t; floats(k, k.b, t, 160, 98, FAR); }
  slice(p, v, top, face, (nx, ny, x, y) => { const e = nx * nx + ny * ny, d = Math.sqrt(e); if (oily < 1.5 && !dither(x, y, (oily - d) / 0.3)) return brew(nx * 58, ny * 58, d * 58, t, []); return e > 0.93 ? O[4]! : nx + ny * 0.6 < -0.55 + wave(ny * 20) && nx + ny * 0.6 > -0.8 ? O[4]! : v.sin > 0.4 ? O[2]! : O[3]!; });
  // the glass: a cold film where the air is, a line round it, and the light of the window on it
  const mask = new Uint8Array(W * H); for (let y = Math.max(0, Math.ceil(mid - tall - 0.5)); y <= Math.min(H - 1, mid + tall - 0.5); y++) { const w = wide * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - mid) / tall) ** 2)), a = Math.max(0, Math.round(v.x - w)), b = Math.min(W, Math.round(v.x + w)); if (a < b) mask.fill(1, y * W + a, y * W + b); }
  const line = abgr(mix('#8ca8e0', '#ffe0a8', warm * 0.7)), film = abgr(mix('#5c74b8', '#e0a868', warm * 0.6));
  p.each(L, 0, E - L, H, (o, x, y) => { const i = y * W + x; if (!mask[i]) return o; if (china > 0 && ((x + 0.5 - v.x) / (face * v.s)) ** 2 + ((y + 0.5 - (v.y - top * v.s * v.cos)) / (face * v.s * v.sin)) ** 2 > 1 && dither(x, y, china * 1.3 - 0.3 * ((x - v.x) / wide))) { const a = ((x + 0.5 - v.x) / wide) * R, b = ((y + 0.5 - (v.y - top * v.s * v.cos)) / (wide * v.sin)) * R, e = hypot(a, b); return e < R ? rimAt(a, b, e, x, y) : a > R * 0.55 ? CHINA[0]! : a > -R * 0.2 && dither(x, y, 0.5 + a / R) ? CHINA[0]! : CHINA[1]!; } if ((x > 0 && !mask[i - 1]) || (x < W - 1 && !mask[i + 1]) || (y > 0 && !mask[i - W]) || (y < H - 1 && !mask[i + W])) return line; const a = (x + 0.5 - v.x) / wide, b = (y + 0.5 - mid) / tall, e = hypot(a, b), g = Math.atan2(b, a); const shines = dither(x, y, 1.5 - china * 2); if (shines && e > 0.76 && e < 0.88 && g > -2.95 && g < -2.2) return 0xfffff4e8; if (shines && e > 0.78 && e < 0.86 && g > -2.08 && g < -1.94) return 0xfffff4e8; if (e > 0.84 && e < 0.9 && g > 0.25 && g < 1) return shines ? blend(o, line, 14) : o; return blend(o, film, Math.round(3 * (1 - china))); });
  if (sinks > 0) { const f = 0.8 / v.s; p.each(L, 0, E - L, H, (o, x, y) => { const c = k.b.dots[Math.min(H - 1, Math.max(0, Math.floor(98 + ((y + 0.5 - (v.y - top * v.s * v.cos)) * f) / v.sin))) * W + Math.floor(160 + (x + 0.5 - v.x) * f)]!; return c && mask[y * W + x] && dither(x, y, sinks) ? c : o; }); }
  if (burner <= 0) return; if (burner < 1) k.b.dots.set(p.dots); brass(p, v, ball.top - 1, BURNER, warm);
  // the wheel for the wick, on its stick to the right
  { const y = v.y - (ball.top + 5) * v.s * v.cos, x = v.x + 11 * v.s, c = mix(BRASS.mid, '#ffb050', warm * 0.1); p.rect(x, y, 13 * v.s, 2, c); p.box(x + 13 * v.s, y - 4 * v.s, 4 * v.s, 9 * v.s, mix(BRASS.dark, NIGHT.black, 0.3), BRASS.light); for (let i = 0; i < 3; i++) p.rect(x + 13 * v.s + 1, y - 2 * v.s + i * 3 * v.s, 4 * v.s - 2, 1, BRASS.dark); }
  { const y = v.y - (ball.top + BURNER.length) * v.s * v.cos; p.rect(v.x - 2, y - 2 * v.cos, 4, 3, warm ? '#ffb060' : '#c8c0b8'); }
  if (burner < 1) for (let i = 0; i < p.dots.length; i++) if (!dither(i % W, (i / W) | 0, burner)) p.dots[i] = k.b.dots[i]!;
}

// ---- the houses that close ----------------------------------------------------------------------------------------------
/** The ring of houses from TURNS_TO to the crash. Each house has a hinge on the rim. The ring turns, faster and faster, the houses stand up,
 *  lean over the cup, get smaller and turn to brass, and then they are the cone of the burner. `behind` draws the houses behind the middle.
 *  Each dot of the page looks back to one dot of the strip, as `bend` does before the turn, so the houses keep their look (the director). */
function crown(p: Hand, strip: Uint32Array, v: View, ball: Ball, t: number, behind: boolean) {
  const f = ramp(t, TURNS_TO, CRASH), over = leans(t) > Math.PI / 2, left = 1 - ramp(t, CRASH - 0.03, CRASH + 0.07); if (left <= 0 || (behind && over)) return;
  const hinge = leans(t), g = soft(ramp(f, 0.5, 1)), round = lerp(42, 14, g), size = lerp(0.825, 0.5, g), foot = lerp(ball.h, ball.top + 2, g), gold = ramp(f, 0.62, 0.96), out = Math.cos(hinge), rise = Math.sin(hinge), M = [BRASS.dark, BRASS.mid, BRASS.light, BRASS.shine].map(abgr), turned = spin(t), first = globe(t).c;
  // the houses are a cone, and a dot of the page sees it once or twice: at the near side and at the far side. `u` is how far up a house that is
  const sin2 = v.sin * v.sin, B = rise * v.cos, a2 = (B * B) / sin2 - out * out, tall = 33 * size, wide = (round + tall * Math.max(0, out)) * v.s, y0 = Math.max(0, Math.floor(v.y - wide * v.sin - (foot + tall * rise) * v.s * v.cos)), y1 = Math.min(H, Math.ceil(v.y + wide * v.sin) + 1), x1 = Math.min(W, Math.ceil(v.x + wide) + 1);
  for (let y = y0; y < y1; y++) { const Y = (y + 0.5 - v.y) / v.s + foot * v.cos; for (let x = Math.max(0, Math.floor(v.x - wide)); x < x1; x++) {
    const X = (x + 0.5 - v.x) / v.s, b1 = (Y * B) / sin2 - round * out, c0 = X * X + (Y * Y) / sin2 - round * round, root = b1 * b1 - a2 * c0; if (root < 0) continue; const q = -(b1 + (b1 < 0 ? -1 : 1) * Math.sqrt(root)); let ink = 0, near = 2, side = 0;
    for (const u of [q / a2, c0 / q]) {
      const r = round + u * out; if (!(u > 0 && u < tall && r > 0)) continue; const cos = -(Y + B * u) / v.sin / r; if (cos >= near || (!over && cos > 0 !== behind)) continue;
      const a = Math.atan2(X / r, cos) - turned, c = strip[Math.floor(FLOOR - u / size) * W + (((Math.floor(first + (a / TAU) * W) % W) + W) % W)]!; if (c) { ink = c; near = cos; side = X / r; }
    }
    if (ink && (left >= 1 || dither(x, y, left))) p.dots[y * W + x] = gold > 0 ? blend(ink, M[side < -0.75 ? 1 : side < -0.35 ? 3 : side < 0.15 ? 2 : side < 0.6 ? 1 : 0]!, Math.round(gold * 30)) : ink;
  } }
}
/** How far the houses lean on their hinges: 0 lies flat on the table, a quarter turn stands, and more is over the cup. When they lean over it,
 *  all of them are in front of it. */
const leans = (t: number) => lerp(0, 152, ramp(ramp(t, TURNS_TO, CRASH), 0.06, 0.97) ** 1.15) * (Math.PI / 180);
/** How far the ring has turned. */
const spin = (t: number) => 3.4 * ramp(t, TURNS_TO, CRASH) ** 2.1;
/** The sheep are smoke (the director). One after the other they come apart where they stand: their dots go up in a slow wave, and a pale puff stays
 *  for a moment. */
function smoke(k: Kit, p: Hand, t: number) {
  const kana = k.kana(3), b = globe(TURNS_TO), o = k.b, pale = abgr('#b8b0d0');
  for (let i = 12; i >= 0; i--) {
    const h = perch(t, i, kana), s = h && placed(b, h.s, h.h, 13); if (!s) continue; const from = TURNS_TO + 0.02 + i * 0.017, v = ramp(t, from, from + 0.5); if (v >= 1) continue; const bob = t > kana[i]!.at + 0.7 && Math.floor(t * 1.4 + hash(i, 5) * 2) % 2 ? 1 : 0; if (v <= 0) { sheep(k, p, s.x, s.y + bob, s.a, i, h.u, kana[i]!.ch, 1); continue; }
    glow(p, s.x + Math.sin(t * 4 + i) * 3 * v, s.y - 20 * v, 9 + 9 * v, '#a8a0c4', 0.55 * Math.sin(Math.PI * Math.min(1, v * 1.15 + 0.05)));
    const x0 = Math.max(0, Math.round(s.x) - 20), y0 = Math.max(0, Math.round(s.y) - 20), x1 = Math.min(W, x0 + 41), y1 = Math.min(H, y0 + 41); for (let y = y0; y < y1; y++) o.dots.fill(0, y * W + x0, y * W + x1); sheep(k, o, s.x, s.y + bob, s.a, i, h.u, kana[i]!.ch, 1);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const c = o.dots[y * W + x]!; if (!c || hash(x, y, i) < v * 1.15 - 0.1) continue; const own = clamp01(v * 1.5 - 0.5 * hash(x, y, 63)), q = Math.round(x + Math.sin(y * 0.28 + t * 6 + i) * 7 * own * v), w = Math.round(y - own * (7 + 24 * hash(x, y, 62)) * v); if (q >= 0 && q < W && w >= 0 && w < H) p.dots[w * W + q] = blend(c, pale, Math.round(22 * own));
    }
  }
}

// ---- the letter --------------------------------------------------------------------------------------------------------
/** A page of letter paper with three columns, written from the top right. Its lower right corner hangs over the flame, and the fire goes
 *  from there to the upper left. It comes behind the voice, so that each kana can be read first. */
const SHEET = { w: 92, h: 80 } as const, PLACE = (i: number): P2 => [SHEET.w - 19 - (i >> 2) * 25, 13 + (i & 3) * 18];
const cornerOf = (x: number, y: number) => (SHEET.w - x) * 0.92 + (SHEET.h - y) * 0.42;
let fires: readonly P2[] | null = null;
/** How far the fire is at `t`, in dots from the corner. */
function fireAt(k: Kit, t: number): number {
  // each kana stays for a moment after it is sung, so the fire waits for the nearest one that still has to stay
  if (!fires) { const kana = k.kana(5), d = kana.map((_, i) => cornerOf(...PLACE(i)) - 15); fires = [[CATCH, -8], ...kana.map((c, i): P2 => [c.at + 0.42, Math.min(...d.slice(i))]).filter(([at]) => at < GONE), [GONE + 0.15, cornerOf(0, 0) + 20]]; }
  const at = (q: number) => { const n = fires!.findIndex(([a]) => q < a); if (n < 0) return fires!.at(-1)![1]; if (n === 0) return -12; const [a, x] = fires![n - 1]!, [b, y] = fires![n]!; return lerp(x, y, (q - a) / (b - a)); };
  let n = 0; for (let i = -4; i <= 4; i++) n += at(t + i * 0.05); return n / 9;
}
function letter(k: Kit, p: Hand, t: number, x: number, tip: number) {
  const f = fireAt(k, t), come = 1 - soft(ramp(t, COMES, CATCH)), tick = Math.floor(t * 8), a = k.a, X = Math.round(x + 9 - SHEET.w + come * 26 + Math.max(0, f) * 0.62), Y = Math.round(tip + 6 - SHEET.h - come * 110), lean = 0.06 * Math.sin(held(t, 12) * 1.7) + come * 0.35;
  // the page: rules between the columns, two folds, a red seal, and small signs at the left that nobody can read
  a.dots.fill(0); a.rect(0, 0, SHEET.w, SHEET.h, '#ecd9b2'); for (let i = 0; i < 90; i++) a.rect(hash(i, 81) * SHEET.w, hash(i, 82) * SHEET.h, 1 + (i % 4), 1, i % 3 ? '#e0c89c' : '#f8ecd0'); for (const q of [27, 54]) { a.rect(0, q, SHEET.w, 1, '#d0b488'); a.rect(0, q + 1, SHEET.w, 1, '#f8ecd0'); }
  for (let i = 0; i < 5; i++) a.rect(SHEET.w - 7 - i * 25, 4, 1, SHEET.h - 8, '#d88c80'); a.rect(3, 3, SHEET.w - 6, 1, '#d88c80'); a.rect(3, SHEET.h - 4, SHEET.w - 6, 1, '#d88c80'); for (let i = 0; i < 15; i++) a.rect(9 + (i % 3 ? 0 : 1), 8 + i * 3, 2 + Math.floor(hash(i, 83) * 4), 1 + (i % 4 === 0 ? 1 : 0), '#a08c84'); a.rect(8, 60, 9, 9, '#c8404c'); a.rect(10, 62, 5, 1, '#ecd9b2'); a.rect(12, 62, 1, 5, '#ecd9b2'); a.rect(10, 66, 5, 1, '#ecd9b2');
  k.kana(5).forEach((c, i) => { if (t >= c.at - 0.017) k.put(a, c.ch, ...PLACE(i), t < c.at + 0.12 ? '#a83c68' : '#2a2140'); });
  const char = abgr('#1e1416'), brown = abgr('#8c5a30'), tan = abgr('#c89c64'), hot = abgr('#ff9a3c'), hot2 = abgr('#ffe08c'), edge = abgr('#c8ac80'), sparks: P2[] = [];
  // it hangs from its upper edge and moves a little in the warm air
  for (let v = 0; v < SHEET.h; v++) { const dx = Math.round(lean * v + Math.sin(v * 0.05 + held(t, 12) * 2) * 1.2 * (v / SHEET.h)); for (let u = 0; u < SHEET.w; u++) {
    const y = Y + v + Math.round(Math.sin(u * 0.06 - held(t, 12) * 1.8) * 0.8), q = X + u + dx; if (q < 0 || q >= W || y < 0 || y >= H) continue; const d = cornerOf(u, v) - f - noise2(u * 0.08, v * 0.08, 7) * 9 - noise2(u * 0.28, v * 0.28, 8) * 3, i = y * W + q;
    if (t >= CATCH - 0.02) { if (d < 0) continue; if (d < 1.5) { p.dots[i] = hash(u >> 1, v >> 1, tick) < 0.4 ? hot2 : hot; if (hash(u, v, tick) < 0.09) sparks.push([q, y]); continue; } if (d < 4) { p.dots[i] = char; continue; } if (d < 7 && dither(q, y, 1 - (d - 4) / 3.2)) { p.dots[i] = brown; continue; } if (d < 14 && dither(q, y, 0.8 - (d - 6) / 10)) { p.dots[i] = tan; continue; } }
    p.dots[i] = u === SHEET.w - 1 || v === SHEET.h - 1 ? edge : a.dots[v * W + u]!;
  } }
  for (const [q, y] of sparks) { const h = 3 + Math.floor(hash(q, y, tick) * 8); p.rect(q - 1, y - h + 2, 3, h, '#f0782c'); p.rect(q, y - h, 1, h, '#ffc050'); p.dot(q, y, '#fff0b0'); }
  // ash goes up, slowly
  if (t > CATCH) for (let i = 0; i < 18; i++) { const n = (t - CATCH) / 1.5 + hash(i, 93), u = n % 1; if (n < 1 || (t > GONE && u < (t - GONE) / 1.5)) continue; const q = x + 6 + (hash(i, Math.floor(n), 94) - 0.6) * 50 + Math.sin(u * 6 + i) * 5 + u * 14, y = tip - 14 - hash(i, 96) * 40 - u * 46; p.rect(q, y, i % 3 ? 1 : 2, 1, i < 6 ? (u < 0.5 ? '#ffe08c' : '#f07838') : i & 1 ? '#a89ca4' : '#6c6070'); }
}

// ---- the words of the lamp ----------------------------------------------------------------------------------------------
/** When the kana start to go. The whole line stands for more than a beat first (the director: not too early), and the letter comes in over them. */
const FADES = 45.5;
/** How much larger a shadow on the wall is than its kana, seen from the flame. */
const CAST = 1.35, solid = new Uint8Array(W * H);
/** "oirugire no raitaa" comes out of the lamp: each kana goes up from (x, y) like steam from the coffee, and later like a spark from the
 *  flame, to its place in the row. The row is a place in the room: it is `up` dots lower when the view has gone up (the director). The flame throws
 *  the shadow of each kana on the wall, larger and away from it, so a shadow moves when its kana or the flame moves (the director). When the oil is
 *  gone the kana go apart as smoke. `wall` is the row where the wall ends, and `lights` are a low and a high point of the flame. */
function vapour(k: Kit, p: Hand, t: number, x: number, y: number, up: number, wall: number, lights: readonly [P2, P2] | null) {
  const kana = k.kana(4), dark = abgr('#120c1c'), at = kana.map((c, i) => {
    const on = t - c.at, u = 1 - (1 - clamp01((on + 0.03) / 0.42)) ** 3, X = 160 + (i - (kana.length - 1) / 2) * 21, Y = 25 + up + Math.sin(t * 2.1 + i * 0.9) * 1.6;
    return { g: dotsOf(k, c.ch), on, i, go: ramp(t, FADES + i * 0.02, FADES + 0.55 + i * 0.02), X: lerp(x, X, u) + Math.sin(u * Math.PI) * (i & 1 ? 7 : -7), Y: lerp(y, Y, u) };
  }).filter((q) => q.on >= -0.017 && q.go < 1);
  /** Where dot `n` of a kana is, from its corner, and if it is still there. In the smoke each dot goes its own way, and its shadow with it. */
  const drift = (a: number, b: number, n: number, i: number, go: number): P2 | null => (go > 0 && hash(n, i, 72) <= go * 1.05 ? null : [a + Math.round(Math.sin(b * 0.5 + t * 5 + i) * 7 * go), b - Math.round(go * (10 + 26 * hash(n, i, 71)))]);
  // the shadows first. From each dot of the wall one looks back to the two points of the flame: it is dark when a kana is before both of them,
  // and half dark at the soft edge, when it is before one
  if (lights && at.length) {
    solid.fill(0); for (const { g, i, go, X, Y } of at) { const x0 = Math.round(X - g.w / 2), y0 = Math.round(Y - g.h / 2); g.at.forEach(([a, b], n) => { const d = drift(a, b, n, i, go); if (!d) return; for (let m = 0; m < 4; m++) { const q = x0 + d[0] + (m & 1), w = y0 + d[1] + (m >> 1); if (q >= 0 && q < W && w >= 0 && w < H) solid[w * W + q] = 1; } }); }
    const hides = ([a, b]: P2, q: number, w: number) => { const u = Math.floor(a + (q + 0.5 - a) / CAST), v = Math.floor(b + (w + 0.5 - b) / CAST); return u >= 0 && u < W && v >= 0 && v < H ? solid[v * W + u]! : 0; };
    for (let w = 0; w < Math.min(H, wall - 1); w++) for (let q = 0; q < W; q++) { const n = hides(lights[0], q, w) + hides(lights[1], q, w); if (n === 2 || (n === 1 && (q + w - up) & 1)) p.dots[w * W + q] = blend(p.dots[w * W + q]!, dark, n === 2 ? 12 : 9); }
  }
  for (const { g, on, i, go, X, Y } of at) {
    const hot = clamp01(1 - on / 0.6), col = mix(mix('#ffc878', '#fffae8', hot), '#8c7c84', soft(go)), x0 = Math.round(X - g.w / 2), y0 = Math.round(Y - g.h / 2);
    if (go < 0.12) for (const [a, b] of g.at) p.rect(x0 + a - 1, y0 + b - 1, 3, 3, '#241018');
    g.at.forEach(([a, b], n) => { const d = drift(a, b, n, i, go); if (d) p.dot(x0 + d[0], y0 + d[1], col); });
    if (hot > 0.3 && on > 0.02) glow(p, X, Y, 12, '#ffb860', 0.22 * hot);
  }
}

// ---- the shot ----------------------------------------------------------------------------------------------------------
/** How large the flame is without the letter: it goes down with the oil. */
const oilFlame = (t: number) => (t < CRASH ? 0 : (ramp(t, CRASH - 0.03, CRASH + 0.13) + 0.2 * Math.sin(Math.PI * ramp(t, CRASH + 0.1, CRASH + 0.6))) * lerp(1, 0.36, soft(ramp(t, 44.2, 45.6))));
/** How large the flame is. The letter feeds it. */
const sizeAt = (t: number) => oilFlame(t) * (1 + 0.06 * Math.sin(t * 5)) + ramp(t, CATCH, CATCH + 0.15) * (1 - ramp(t, GONE - 0.25, GONE + 0.05)) * 0.5;
/** The light of the room for it, 0 to 8. It has no steps, and it is slower than the flame, so that it moves smoothly on the wall (the director). On the
 *  way to the shelf it goes to the light that the shelf has from near. */
const NEAR_LIGHT = 5, lvAt = (t: number) => (t < CRASH ? 0 : lerp(Math.max(1, 8 * Math.sqrt(clamp01(oilFlame(t) + 0.5 * soft(ramp(t, CATCH - 0.05, CATCH + 0.5))))), NEAR_LIGHT, soft(ramp(t, LEAVES, AT_SHELF))));
/** For the way to the shelf: the wall without its light, the wall with it (one sees it through the glass too), and the page before the flame and
 *  the letter are on it. */
const bare = new Uint32Array(W * H), litUp = new Uint32Array(W * H), behindFlame = new Uint32Array(W * H);
const space = depthSpace();
function lampShot(k: Kit, t: number) {
  if (t >= AT_SHELF) { shelf(k, k.page, t, NEAR_LIGHT); return; }
  // round the cup and down in one move, and the cup becomes the lamp on the way. Nothing comes nearer and nothing cuts in
  const p = k.page, u = soft(ramp(t, TURNS_TO, STANDS)), ball = ballOf(soft(ramp(t, TURNS_TO + 0.12, 44.2))), a = pitch(t), sin = Math.sin(a), cos = Math.cos(a), s = lerp(0.8, 1, u), up = Math.round(OVER * soft(ramp(t, 45, CATCH))), x = 160, base = Math.round(lerp(98, 158, u)) + up + jolt(t, CRASH, 1); p.t = t;
  // the flame: it stands up on the crash, gets small with the oil, and the letter feeds it once more
  const size = sizeAt(t), lv = lvAt(t), warm = lv / 8, v: View = { x, y: base, s, sin, cos }, z = 0.618 * s, dim = lerp(0.8, 0.4, u) - warm * 0.12;
  const edge = floorOf(p, x, base, z, sin, dim), amber = abgr('#f08c3c'), night = abgr('#0a0a20'), swell = padAt(t)?.swell ?? 0, reach = 64 + lv * 14, k2 = Math.round(dim * 21), goes = t > LEAVES, pin = edge - 178;
  /** The light of the flame on the table: five steps, with dots between them. The wall has its own. */
  const lamplight = (c: number, q: number, y: number) => { const n = lv ? 5 * (1 - hypot(q - x, (y - base) / Math.max(0.3, sin)) / reach) : 0; if (n <= 0) return c; const l = Math.floor(n) + (dither(q, y - pin, n % 1) ? 1 : 0); return l ? blend(c, amber, l * 2) : c; }, onThing = (c: number, q: number, y: number) => lamplight(blend(c, night, k2), q, y);
  // the wall stands on the far edge of the table, and it gets as tall as one sees it from the side
  // Its light and the glow of the pad are in the room: their dots go with the wall when the view goes up
  const steady = edge - 96 * cos, shine = base - (ball.top + BURNER.length + 9) * s * cos, squash = Math.max(0.05, cos);
  if (edge > 0) {
    const room = roomAt(k, t), end = Math.min(edge, H), lie: Lie = { end, pin, squash }; for (let y = 0; y < end; y++) { const row = Math.max(0, 143 + OVER - Math.floor((edge - 1 - y) / squash)); p.dots.set(room.subarray(row * W, row * W + W), y * W); }
    if (goes) bare.set(p.dots); if (lv) litWall(p, x, steady, lv, lie); radiance(p, t, x, shine, lie); if (goes) litUp.set(p.dots); p.rect(0, edge, W, 1, '#4a3f74'); }
  if (lv) for (let y = Math.max(0, edge + 1); y < H; y++) for (let q = 0; q < W; q++) p.dots[y * W + q] = lamplight(p.dots[y * W + q]!, q, y);
  const fy = base - (ball.top + BURNER.length + 1) * s * cos; standing(space, t, x, base, z, sin, cos, onThing);
  // the lamp is in the middle of the table, and the houses close round it
  const closing = t < CRASH + 0.07; if (closing) { town(k.a, t, k.kana(3)); for (const behind of [true, false]) space.add({ name: behind ? 'the houses behind the lamp' : 'the houses before the lamp', on: 'lamp', under: behind, direct: true, draw: () => crown(p, k.a.dots, v, ball, t, behind) }); }
  space.add({ name: 'lamp', z: 0, direct: true, draw: () => lamp(k, p, v, ball, t, warm, 1 - ramp(t, TURNS_TO + 0.12, CRASH + 0.1), ramp(t, CRASH - 0.1, CRASH)) }).draw(p); if (closing) smoke(k, p, t);
  const halo = 15 + size * 9 + swell * 3, warmth = 0.5 * Math.min(1, size + 0.2), hy = fy - 8 * cos; if (goes) behindFlame.set(p.dots);
  if (size > 0.05) { if (!goes) p.within(0, pin - 4 * H, W, 8 * H, () => glow(p, x, hy - pin + 4 * H, halo, '#ffc060', warmth)); flame(p, x, Math.round(fy), size * lerp(0.45, 1, cos), t); }
  if (t < FADES + 0.8) { const tall = 24 * size * lerp(0.45, 1, cos), shines = (f: number): P2 => [x + leanAt(t) * size * f, fy - tall * f]; vapour(k, p, t, x, t < CRASH ? base - ball.top * s * cos : fy - 10, up, edge, size > 0.05 ? [shines(0.3), shines(0.7)] : null); }
  if (t > COMES && t < GONE + 0.9) letter(k, p, t, x, Math.round(fy) - 18);
  if (t < 45.75) english(p, k.lines[4]!, t, 160, 167, { color: '#ffe8b8', edge: '#1c1020', align: 'middle' }); else if (t < LEAVES + 0.2) english(p, k.lines[5]!, t, 160, 167, { color: '#ffe0b0', edge: '#1c1020', align: 'middle' });
  // into the shelf on the wall, faster and faster. The GPU draws it (_sleep-shelf-zoom.ts)
  if (goes) {
    const e = ramp(t, LEAVES, AT_SHELF) ** 2.2, w = W * (1 / NOOK.n) ** e, g = (w - W / NOOK.n) / (W - W / NOOK.n), n = W / w, top = NOOK.y + OVER, vx = NOOK.x * (1 - g), vy = top * (1 - g), sx = (x - vx) * n, sy = (v: number) => (v - vy) * n;
    for (let i = 0; i < bare.length; i++) if (p.dots[i] === behindFlame[i]) p.dots[i] = i < edge * W && p.dots[i] === litUp[i] ? (bare[i]! & 0xffffff) >>> 0 : ((p.dots[i]! & 0xffffff) | 0x80000000) >>> 0;
    const at = toysAt(t); k.shelf = { x: vx, y: vy, w, top, fine: ramp(t, LEAVES, CLEAR), at, draw: (q) => shelf(k, q, at, NEAR_LIGHT, true), light: (q) => { litWall(q, sx, sy(steady), lv, { n, squash }); radiance(q, t, sx, sy(shine), { n }); }, halo: [sx, sy(hy), halo * n, size > 0.05 ? warmth : 0] };
  }
}

export const LAMP: readonly Shot<Kit>[] = [
  { at: TURNS_TO, name: 'the cup becomes the lamp', draw: (k, q) => lampShot(k, q.t) },
  { at: AT_SHELF, name: 'the shelf', draw: (k, q) => lampShot(k, q.t) },
];
