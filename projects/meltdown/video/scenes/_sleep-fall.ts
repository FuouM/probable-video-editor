// "Sleep", 2:21.1 to 2:42.9, chorus 2: Rin runs after her inner self, who has the ribbon (the director). All of it is light, nearly white.
//   141.09  the room has gone down in pieces, and the chase goes on where it stood, on a spiral of impossible triangles (_sleep-penrose.ts). We go along with Rin
//   142.9   we go back and see the whole spiral. It is one run without a jump and without an end (the director)
//   149.82  Rin gets hold of the end of the ribbon
//   152.73  the inner self jumps into the middle of the spiral, and Rin after her. All falls faster and faster. The spiral gets to be a city, and more and
//           more photos come (the director)
//   161.45  the ribbon slips out of her hand. One photo stays: a festival (_sleep-drift.ts)
// What plays what: the piano presses tiles and houses, the kick and the snare run down the spiral (_sleep-penrose-music.ts), their steps are on the half beats, a corner is on every bar line, and a photo comes loose on every bar, and in the dive more and more of them come.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { anchorsOf, lookBack, type PixelPose } from './_pixel-rin';
import { BEAT, FIGURES, H, Hand, W, clamp01, hash, held, mix, ramp, rin, ring, soft, type Kit, type P2 } from './_sleep-kit';
import { other, otherPose, type HairMove } from './_sleep-other';
import { DIVE, LONG, SPAN, angleOf, beatOf, eyeAt, floorAt, timeOf, viewAt, viewOf, wayOf, type View } from './_sleep-penrose';
import { paint, penrose } from './_sleep-penrose-draw';
import { develop, flights, settle, type Body } from './_sleep-penrose-photos';
import { runAt } from './_sleep-penrose-run';
import { celOf, dropping, type Cel, type Who } from './_sleep-dive';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';
import { HalfDots } from '@pve/engine/dotscale';
import { H2, W2 } from './_hand';
import { CHORUS_OTHER, CHORUS_RIN, GOES_OVER, HAIR, flownAt, stream } from './_sleep-tug-ribbon';
import { cameraAt } from './_sleep-tug-room';
import { pairOff, roomDown } from './_sleep-white-room';

const FROM = 141.09091, GRAB = timeOf(25), SLIP = timeOf(57), LAST = 35;

// ---- the two of them -----------------------------------------------------------------------------------------------------------
/** They come out of the room as they were in it. Until `LOOKS` they have the faces of the room. */
const LOOKS = FROM + 0.68;
/** How far the inner self is in front of Rin on the way, in beams. Rin comes nearer until she has the end of the ribbon. */
const AHEAD: readonly (readonly [beat: number, by: number])[] = [[1, 0.2], [5, 0.28], [12, 0.56], [25, 0.44], [33, 0.44], [90, 0.44]];
const aheadOf = (b: number) => { let i = 0; while (i < AHEAD.length - 2 && b > AHEAD[i + 1]![0]) i++; const [a, x] = AHEAD[i]!, [c, y] = AHEAD[i + 1]!; return lerp(x, y, soft(ramp(b, a, c))); };
const herWay = (b: number) => wayOf(b) + aheadOf(b);
/** Each of them is drawn on a page of her own, where her floor is under her, and then she is put on her beam and turned as it is. */
let own: Hand | null = null; const FEET: P2 = [160, 120], SMALL = 0.86;
/** The air in her hair while she runs. It goes on from the air of the room. */
const AIR = (t: number): HairMove => ({ t, at: (s) => (s < FROM ? [FEET[0] + HAIR.at(s)[0] - HAIR.at(FROM)[0], FEET[1]] : FEET), wind: (s) => (s < FROM ? HAIR.wind(s) : lerp(HAIR.wind(FROM), -115, soft(ramp(s, FROM, FROM + 0.6)))) });
/** In the fall the air comes from where they go. */
const DOWN = (t: number): HairMove => ({ t, at: () => FEET, wind: (s) => -150 + 40 * Math.sin(s * 2.3) });
/** Where somebody is on the page: her feet, the angle of her body and her size. `on` gives the place on the page for a dot of her own page. */
interface Seat { x: number; y: number; a: number; size: number }
/** The corners of the box round all that is drawn on a page, or null for an empty one. */
function drawnOn({ dots }: Hand): P2[] | null {
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) {
    const row = y * W; let a = 0; while (a < W && !dots[row + a]) a++;
    if (a === W) continue;
    let b = W - 1; while (!dots[row + b]) b--;
    if (y < y0) y0 = y;
    y1 = y;
    if (a < x0) x0 = a;
    if (b > x1) x1 = b;
  }
  return y1 < 0 ? null : [[x0 - 0.5, y0 - 0.5], [x1 + 0.5, y0 - 0.5], [x0 - 0.5, y1 + 0.5], [x1 + 0.5, y1 + 0.5]];
}
function seat({ x: X, y: Y, a, size }: Seat) {
  const C = Math.cos(a), S = Math.sin(a), r = Math.ceil(62 * size), on = ([x, y]: P2): P2 => [X + ((x - FEET[0]) * C - (y - FEET[1]) * S) * size, Y + ((x - FEET[0]) * S + (y - FEET[1]) * C) * size];
  /** Puts her on the page. In the chase she has whole dots (`whole`). From her jump on she has half dots, so that she turns smoothly and her edges stay clean (the director). */
  const X2 = Math.round(X * 2) / 2, Y2 = Math.round(Y * 2) / 2, put = (half: HalfDots, page: Hand, whole: boolean) => {
    // only the part where her page can come out, from the box round her dots
    const box = drawnOn(page); if (!box) return; const xs = box.map(([e, f]) => ((e - FEET[0]) * C - (f - FEET[1]) * S) * size), ys = box.map(([e, f]) => ((e - FEET[0]) * S + (f - FEET[1]) * C) * size), l = Math.max(-r, Math.floor(Math.min(...xs)) - 1), m = Math.min(r, Math.ceil(Math.max(...xs)) + 1), u = Math.max(-r, Math.floor(Math.min(...ys)) - 1), v = Math.min(r, Math.ceil(Math.max(...ys)) + 1);
    if (whole) {
      const X1 = Math.round(X), Y1 = Math.round(Y); for (let h = Math.max(0, Y1 + u); h <= Math.min(H - 1, Y1 + v); h++) for (let g = Math.max(0, X1 + l); g <= Math.min(W - 1, X1 + m); g++) { const i = g - X1, j = h - Y1, e = Math.round(FEET[0] + (i * C + j * S) / size), f = Math.round(FEET[1] + (j * C - i * S) / size); if (e < 0 || f < 0 || e >= W || f >= H) continue; const c = page.dots[f * W + e]!, q = h * 2 * W2 + g * 2; if (c) half.whole(q, c); }
      return;
    }
    for (let h = Math.max(0, Math.floor((Y2 + u) * 2)); h < Math.min(H2, (Y2 + v) * 2); h++) for (let g = Math.max(0, Math.floor((X2 + l) * 2)); g < Math.min(W2, (X2 + m) * 2); g++) { const i = g / 2 - 0.25 - X2, j = h / 2 - 0.25 - Y2, e = Math.round(FEET[0] + (i * C + j * S) / size), f = Math.round(FEET[1] + (j * C - i * S) / size); if (e < 0 || f < 0 || e >= W || f >= H) continue; const c = page.dots[f * W + e]!; if (c) half.dots[h * W2 + g] = c; }
  };
  return { on, put };
}
/** On the crash of the second half the inner self jumps off her beam into the middle of the spiral, and Rin, who has the ribbon, goes after her (the director).
 *  Each of them jumps out of a hop, so she does not stop: she has the speed of her run and a push to the middle, and goes round the middle the same way as
 *  she ran. We fall with them. At the end they fall into the photo of the festival. */
const LEAPS = { she: DIVE, me: DIVE + 1.7 } as const, PUSH = 70, CURVE = 1.5;
interface Launch extends Seat { vx: number; vy: number; w: number }
const launches: Partial<Record<Who, Launch>> = {};
/** Where she is while she runs, with the height of a hop in it. */
function running(v: View, b: number, who: Who): Seat {
  const way = who === 'she' ? herWay : wayOf, q = way(b), V = viewOf(q, v.zoom, FEET), [x, y] = floorAt(v, q); return { x, y, a: angleOf(V.turned), size: lerp(SMALL, 1, clamp01((v.zoom - 1) / 0.8)) };
}
function launch(who: Who): Launch {
  const old = launches[who]; if (old) return old; const at = (b: number): Seat => { const t = timeOf(b), v = viewAt(t), s = running(v, b, who), way = who === 'she' ? herWay : wayOf, up = runAt(b, viewOf(way(b), v.zoom, FEET), way, who === 'she' ? 1 : 0, t).down * s.size; return { ...s, x: s.x - Math.sin(s.a) * up, y: s.y + Math.cos(s.a) * up }; };
  const b = LEAPS[who], e = at(b), w0 = running(viewAt(timeOf(b)), b, who), w1 = running(viewAt(timeOf(b - 0.1)), b - 0.1, who), dt = 0.1 * BEAT, [mx, my] = eyeAt(0), long = hypot(mx - e.x, my - e.y);
  return (launches[who] = { ...e, vx: (w0.x - w1.x) / dt + ((mx - e.x) / long) * PUSH, vy: (w0.y - w1.y) / dt + ((my - e.y) / long) * PUSH, w: Math.atan2((e.y - my) / 0.84, (e.x - mx) / 1.3) });
}
function seatOf(v: View, b: number, who: Who, into?: Into): Seat {
  const leap = LEAPS[who]; if (b <= leap) return running(v, b, who); const L = launch(who), s = (b - leap) * BEAT, hers = who === 'she';
  // round the middle, as she ran: up from the right, over the top, and down at the left
  const round = (s1: number): P2 => { const w = L.w - 0.2 - 0.4 * s1, far = (hers ? 38 : 72) + 3 * Math.sin(s1 * 1.7 + (hers ? 2 : 0)); return [v.mid[0] + Math.cos(w) * far * 1.3, v.mid[1] + Math.sin(w) * far * 0.84]; };
  let [x, y] = round(s); if (s < CURVE) { const [x1, y1] = round(CURVE), [x2, y2] = round(CURVE + 0.02), u = s / CURVE, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * CURVE, h2 = 3 * u2 - 2 * u3, h3 = (u3 - u2) * CURVE; x = h0 * L.x + h1 * L.vx + h2 * x1 + h3 * ((x2 - x1) / 0.02); y = h0 * L.y + h1 * L.vy + h2 * y1 + h3 * ((y2 - y1) / 0.02); }
  const near = (a: number, b: number) => { const d = b - a; return a + d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; }, to = near(L.a, -Math.PI / 2 + L.w) - 0.2 - 0.4 * s + 0.2 * Math.sin(s * 1.3), u = soft(ramp(s, 0, CURVE)), falls: Seat = { x, y, a: lerp(L.a, to, u), size: lerp(L.size, hers ? 0.8 : 0.95, u) };
  // into the photo. She is on her way round until then, and goes over into the fall that she has in the photo, without a stop: both of them move all the time
  if (!into) return falls; const e = into(who), k = ramp(timeOf(b), e.at - DIP, e.at), z = k * k * k * (k * (k * 6 - 15) + 10); return { x: lerp(falls.x, e.x, z), y: lerp(falls.y, e.y, z), a: lerp(falls.a, near(falls.a, e.a), soft(ramp(k, 0.05, 0.8))), size: falls.size * (e.size / falls.size) ** z };
}
/** Where each of them is in the photo at this time, also before she is in it: over its picture, on the same fall. `door` is where she goes through its
 *  surface, at the time `at`. */
export type Into = (who: Who) => Seat & { at: number; door: P2 };
const DIP = 1.3;
/** From here on the photo of the festival is there, and `drift` in _sleep-drift.ts draws all of it. */
export const INTO_PHOTO = 160.9;
/** What they leave on the floor: it lies under all that hangs in the air. */
function marks(p: Hand, t: number, v: View) {
  const b = beatOf(t), q = herWay(b), in1 = b > LEAPS.she, in2 = b > LEAPS.me;
  const runs = [...(in2 ? [] : [v.q]), ...(in1 ? [] : [q])];
  // their shadows lie on the floor of each
  const dark = abgr('#7c7cb8'); for (const way of runs) { const seen = new Set<number>(); for (let i = -9; i <= 9; i++) { const [c, d] = floorAt(v, way + i / SPAN / v.zoom), r = Math.abs(i) < 7 ? 1 : 0; p.each(c - r, d - r, 1 + r * 2, 1 + r * 2, (o, e, f) => { const n = f * W + e; if (seen.has(n)) return o; seen.add(n); return blend(o, dark, 14); }); } }
  // a corner, or a leap: some light flies off the floor where the foot was
  const sparks = [...runs.map((w) => [Math.floor(w), (w - Math.floor(w)) * LONG] as const), ...(['she', 'me'] as const).map((k) => [(k === 'she' ? herWay : wayOf)(LEAPS[k]), b - LEAPS[k]] as const)];
  for (const [c, s] of sparks) if (c > 0 && s >= 0 && s < 1.3) { const [X, Y0] = floorAt(v, c); for (let i = 0; i < 7; i++) { const w = i * 0.9 + c, r = 5 + 13 * Math.sqrt(s) * (0.6 + 0.4 * hash(i, c)); p.rect(X + Math.cos(w) * r, Y0 + Math.sin(w) * r, s < 0.6 ? 2 : 1, s < 0.6 ? 2 : 1, i & 1 ? '#ffd070' : '#ffffff'); } }
}
/** The two from their feet to their heads, for the photos that they knock away. */
const bodies = (t: number) => { const v = viewAt(t), b = beatOf(t); return { both: (['she', 'me'] as const).map((who): Body => { const s = seatOf(v, b, who); return [4, 12, 20, 28, 35].map((up): P2 => [s.x + Math.sin(s.a) * up * s.size, s.y - Math.cos(s.a) * up * s.size]); }), mid: v.mid, zoom: v.zoom }; };
/** The two of them. With `into` they are on their way through the photo of the festival, and who is through is not here any more. */
function chase(p: Hand, half: HalfDots, t: number, v: View, into?: Into) {
  const page = (own ??= new Hand()), b = beatOf(t), q = herWay(b), in1 = b > LEAPS.she, in2 = b > LEAPS.me, gone1 = into && t >= into('she').at, gone2 = into && t >= into('me').at, has = t >= GRAB && t < SLIP, wants = soft(ramp(t, 145, 146)), look = b % 16;
  const fallen = (who: Who): Cel => (into && t > into(who).at - DIP * 0.5 ? { pose: dropping(who, t), roll: 0 } : celOf(who, b, t)), herCel = in1 ? fallen('she') : null, myCel = in2 ? fallen('me') : null, roll = (s: Seat, c: Cel | null): Seat => { if (!c?.roll) return s; const up = 20 * s.size, x = s.x + Math.sin(s.a) * up, y = s.y - Math.cos(s.a) * up, a = s.a + c.roll; return { ...s, a, x: x - Math.sin(a) * up, y: y + Math.cos(a) * up }; };
  const at1 = roll(seatOf(v, b, 'she', into), herCel), at2 = roll(seatOf(v, b, 'me', into), myCel), hers = seat(at1), mine = seat(at2);
  const she0 = herCel ? { pose: herCel.pose, down: 0 } : runAt(b, viewOf(q, v.zoom, FEET), herWay, 1, t), me0 = myCel ? { pose: myCel.pose, down: 0 } : runAt(b, viewOf(v.q, v.zoom, FEET), wayOf, 0, t), y = FEET[1] + me0.down, Y = FEET[1] + she0.down;
  const fresh = t < LOOKS, wide = 1 - soft(ramp(t, FROM + 0.05, LOOKS)), blinks = t >= LOOKS && t < LOOKS + 0.1;
  const she: PixelPose = in1 ? she0.pose : { ...she0.pose, eyes: fresh ? 'happy' : 'open', mouth: fresh || (look > 9 && look < 13) ? 'smile' : 'small', look: lookBack(look, 9, 13, 0.3) };
  const me: PixelPose = in2 ? me0.pose : { ...me0.pose, bare: true, eyes: fresh ? 'wide' : blinks ? 'shut' : 'open', mouth: fresh ? 'o' : has ? 'smile' : 'small', reach: [null, has ? [4, 12, 0] : [2, Math.round(9 + 4 * wants + 3 * wide), Math.round(1 - 5 * wants - 4 * wide)]] };
  half.flush(p.dots); was.set(half.dots);
  // the ribbon goes from her hair over the open middle to Rin. Its end gets nearer to her hand, and at last she has it
  const air = in1 ? DOWN(t) : AIR(t), n = anchorsOf(otherPose(she, t, air)).knot, hand = anchorsOf(me).hands[1], from = hers.on([FEET[0] + n[0], Y + n[1]]), grip = mine.on([FEET[0] + hand[0], y + hand[1]]), T = held(t, 15), u = has ? 1 : t >= SLIP ? lerp(1, 0.4, soft(ramp(t, SLIP, SLIP + 0.5))) : lerp(lerp(0.42, 0.74, soft(ramp(b, 5, 23))), 1, soft(ramp(t, GRAB - 0.5, GRAB))), loose = clamp01((1 - u) * 4), end: P2 = [lerp(from[0], grip[0], u) + Math.sin(T * 5) * 3 * loose, lerp(from[1], grip[1], u) + Math.sin(T * 7) * 5 * loose];
  // on the first beats it still flies as in the room
  const flies = 1 - soft(ramp(t, FROM, FROM + GOES_OVER));
  if (!gone1) stream(p, end, from, T, 1.5 + 4.5 * loose, 4 + 4 * loose, undefined, flies > 0 ? { k: flies, at: (u) => { const [x, z] = flownAt(t, 1 - u); return [from[0] + x, from[1] + z]; } } : undefined);
  half.flush(p.dots); const xs = [at1.x, at2.x, from[0], end[0]], ys = [at1.y, at2.y, from[1], end[1]], box: Box = [Math.min(...xs) - 64, Math.min(...ys) - 64, Math.max(...xs) + 64, Math.max(...ys) + 64];
  page.t = t; if (!gone1) { page.dots.fill(0); other(page, she, FEET[0], Y, { inks: CHORUS_OTHER, fade: 0, hair: air }); hers.put(half, page, !in1); }
  if (!gone2) { page.dots.fill(0); rin(page, me, FEET[0], y, CHORUS_RIN); mine.put(half, page, !in2); } const lined = soft(ramp(t, FROM, LOOKS)); halo(half, box, !in1, Math.round(32 * lined)); half.coarse(p.dots);
  if (!gone1) FIGURES.outline('the inner self', lined); if (!gone2) FIGURES.outline('Rin', lined);
  // the photo is like water: rings go out where they went through
  if (into) for (const who of ['she', 'me'] as const) { const e = into(who), s = t - e.at; if (s > 0 && s < 0.5) for (const q of [0, 0.1]) if (s > q) ring(p, e.door[0], e.door[1], 3 + (s - q) * 70, s < 0.2 ? '#ffffff' : '#a8d8ff', 0.4, s * 1.2, 3); }
  for (const at of [GRAB, SLIP]) { const s = t - at; if (s > 0 && s < 0.4) for (let i = 0; i < 8; i++) { const w = i * 0.785 + 0.3, r = 4 + s * 34; p.rect(grip[0] + Math.cos(w) * r, grip[1] + Math.sin(w) * r, 2, 2, i & 1 ? '#ffd070' : '#ffffff'); } }
}
/** A light line, one dot thick, round all that was drawn on the half dots since `was`, so that the two are clear of the beams behind them. `box` is the part of the page to look at, in dots. With `whole` the line has whole dots, and it is there by `k` of 32: it comes up when the room is gone. */
type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const was = new Uint32Array(W2 * H2), HALO = abgr('#ffffff'), rim = new Int32Array(W2 * H2), marked = new Uint8Array(W2 * H2);
/** The half dots that are less than one dot away from a half dot: how far each of them is, in the list of all half dots. */
const ROUND = Int32Array.of(-1, 1, -W2, W2, -2, 2, -2 * W2, 2 * W2, -1 - W2, 1 - W2, W2 - 1, W2 + 1);
function halo(half: HalfDots, [a, b, c, e]: Box, whole: boolean, k = 32) {
  let n = 0; const d = half.dots, old = was, edge = rim, seen = marked, x0 = Math.max(2, Math.floor(a * 2)), x1 = Math.min(W2 - 2, Math.ceil(c * 2)), y0 = Math.max(2, Math.floor(b * 2)), y1 = Math.min(H2 - 2, Math.ceil(e * 2));
  if (whole) {
    for (let y = y0 & ~1; y < y1; y += 2) for (let x = x0 & ~1, i = y * W2 + x; x < x1; x += 2, i += 2) if (d[i] === old[i] && (d[i - 2] !== old[i - 2] || d[i + 2] !== old[i + 2] || d[i - 2 * W2] !== old[i - 2 * W2] || d[i + 2 * W2] !== old[i + 2 * W2])) edge[n++] = i;
    for (let q = 0; q < n; q++) half.whole(edge[q]!, k < 32 ? blend(d[edge[q]!]!, HALO, k) : HALO); return;
  }
  // few dots are new, so it goes from them to the dots round them. (The loop has no list of pairs and no small function in it: Firefox is slow with them)
  for (let y = y0 - 2; y < y1 + 2; y++) for (let x = x0 - 2, i = y * W2 + x; x < x1 + 2; x++, i++) if (d[i] !== old[i]) for (let k = 0; k < 12; k++) {
    const j = i + ROUND[k]!; if (d[j] !== old[j] || seen[j]) continue; const Y = Math.floor(j / W2), X = j - Y * W2; if (X >= x0 && X < x1 && Y >= y0 && Y < y1) { seen[j] = 1; edge[n++] = j; }
  }
  for (let q = 0; q < n; q++) { d[edge[q]!] = HALO; seen[edge[q]!] = 0; }
}

// ---- the words ----------------------------------------------------------------------------------------------------------------------
const VOICE = '#fffdf2', DEEP = '#27316f', LIGHT = { color: '#2c3884', edge: '#fbfcff', align: 'middle', wide: 318 } as const;
/** While they run, the words are painted on the beams behind them, a part on each beam. The paint goes away with its beam. The paint on a floor that would lie under the next words wears off. `mid` is the
 *  middle of the part along the beam. */
const PAINTED = [
  { line: 30, from: 0, to: 9, beam: 0, strip: 'inner', mid: 0.1, gap: 0.42, high: 0.33 },
  { line: 31, from: 0, to: 5, beam: 1, strip: 'outer', mid: 0, gap: 0.52, high: 0.42 }, { line: 31, from: 5, to: 9, beam: 2, strip: 'outer', mid: 0, gap: 0.52, high: 0.42 }, { line: 31, from: 9, to: 99, beam: 3, strip: 'inner', mid: 0, gap: 0.42, high: 0.35 },
  { line: 32, from: 0, to: 5, beam: 4, strip: 'outer', mid: 0, gap: 0.52, high: 0.42 }, { line: 32, from: 5, to: 8, beam: 5, strip: 'outer', mid: 0, gap: 0.52, high: 0.42 }, { line: 32, from: 8, to: 99, beam: 6, strip: 'outer', mid: 0, gap: 0.42, high: 0.44 },
] as const, BARE: ReadonlySet<number> = new Set(PAINTED.filter((q) => q.strip === 'outer').map((q) => q.beam));
function painted(k: Kit, p: Hand, t: number, v: View) {
  for (const { line, from, to, beam, strip, mid, gap, high } of PAINTED) { const gone = beam === 0 ? ramp(t, 144.6, 144.95) : beam === 6 ? ramp(t, 152.62, 152.85) : 0; if (gone >= 1) continue; const all = k.kana(line).slice(from, to), way = beam % 3 ? -1 : 1, dark = beam % 3 === 0 && strip === 'outer'; all.forEach((c, i) => { const s = t - c.at; if (s < -0.017) return; paint(p, v, { glyph: k.glyph(c.ch), beam, strip, along: mid + way * (i - (all.length - 1) / 2) * gap, high }, s < 0.16 ? (dark ? '#ffd860' : '#f08848') : dark ? '#fffdf2' : '#36418c', gone); }); }
}
/** In the fall the kana dive too: lines 33 to 35 are one long spiral round the middle. Each kana drops in from behind us when it is sung, large, and then
 *  falls with the two and gets smaller with the depth. The new one is at the bottom on the right, and the older ones are before it, so the row reads from left to right.
 *  The kana of the last line do not go into the photo of the
 *  festival (the director): it comes to us, and they go out past its edge and past us, and dissolve on the way.
 *  They are in half dots, and the line round a kana gets thinner as the kana gets smaller, a half dot at a time: it does not change all at once (the director). On the way to the middle of the spiral they dissolve, dot by dot (the director: `fades`).
 *  `near` draws the new ones, which are in front of the photos. The others are deep, behind the two and behind the festival. */
const FAR = 0.905, TURN = 0.33;
let dive: { ch: string; at: number; n: number; /** When it starts to go past. */ past: number }[] | null = null;
const divers = (k: Kit) => (dive ??= (() => { let n = 0; return [33, 34, LAST].flatMap((line) => { const all = k.kana(line).map(({ ch, at }) => ({ ch, at, n: n++, past: line === LAST ? Math.min(at + 0.65, Math.max(at + 0.2, 164.05)) : 1e9 })); n += 1.5; return all; }); })());
/** The half dots for the last kana, when they are over the festival, which has none of its own. */
const late = new HalfDots(W, H);
function diving(k: Kit, p: Hand, t: number, night: boolean, near: boolean) {
  const all = divers(k), i = all.findLastIndex((c) => t >= c.at); if (i < 0 && t < all[0]!.at - 0.04) return;
  const half = k.fine!;
  let x1 = W2, y1 = H2, x2 = 0, y2 = 0; // the part of the page with kana on it, in half dots
  // how far the spiral has turned, in kana. It never stops
  const a = all[Math.max(0, i)]!, b = all[i + 1], T = i < 0 ? 0 : b ? lerp(a.n, b.n, ramp(t, a.at, b.at)) : a.n + (t - a.at) * 2, edge = night ? '#141a50' : DEEP;
  for (const c of all) {
    const s = t - c.at, d = Math.max(0, T - c.n), gone = ramp(t, c.past, c.past + 0.45); if (s < -0.04) break; if (gone >= 1) continue; const far = FAR ** d, out = 1 + 1.1 * gone * gone, n = 2 * far * (1 + 0.7 * gone * gone), fades = ramp(-far, -0.52, -0.2); if (fades >= 1 || (d < 5) !== near) continue;
    const drop = 1 + 0.45 * (1 - ramp(s, -0.04, 0.16)) ** 2, way = 0.8 + d * TURN, x = 160 + 118 * Math.cos(way) * far * drop * out, y = 90 + 68 * Math.sin(way) * far * drop * out, m = 1.08 ** Math.round(Math.log(n * drop) / Math.log(1.08)), g = k.glyph(c.ch), m2 = m * 2, x0 = Math.round(x * 2 - (g.w * m2) / 2), y0 = Math.round(y * 2 - (g.h * m2) / 2), q = (v: number) => Math.round(v * m2), dot = (r: number, ink: string) => { const C = abgr(ink); for (const [u, v] of g.at) if ((!gone || hash(u, v, c.n, 5) > gone) && hash(u, v, c.n, 6) >= fades) half.rect(x0 + q(u) - r, y0 + q(v) - r, Math.max(1, q(u + 1) - q(u)) + r * 2, Math.max(1, q(v + 1) - q(v)) + r * 2, C); };
    const line = Math.max(gone < 0.5 && fades < 0.6 ? 1 : 0, Math.round(m2 * (1 - soft(ramp(gone, 0.05, 0.6))) * (1 - fades))), wide = line + Math.ceil(m2) + 1; x1 = Math.min(x1, x0 - wide); y1 = Math.min(y1, y0 - wide); x2 = Math.max(x2, x0 + q(g.w) + wide); y2 = Math.max(y2, y0 + q(g.h) + wide);
    dot(line, mix(edge, '#9ca0e4', soft(fades))); dot(0, s < 0.16 ? '#ffd860' : mix(VOICE, '#c4b8f0', clamp01(d / 14)));
  }
  half.coarse(p.dots, Math.max(0, x1), Math.max(0, y1), Math.min(W2, x2), Math.min(H2, y2));
}
/** The near kana of the dive, and the English of the last line. They go on into the festival (_sleep-drift.ts), where it is night (`dark`). */
export const lastWords = (k: Kit, p: Hand, t: number, off: number, dark: boolean) => { if (k.fine) k.fine.flush(p.dots); else (k.fine = late).all(p.dots); diving(k, p, t, dark, true); if (t < off) english(p, k.lines[LAST]!, t, 160, 170, dark ? { ...LIGHT, color: '#e8f0ff', edge: '#141a50' } : LIGHT); };

/** The two on their way into the photo, which is already drawn (_sleep-drift.ts). */
export const plunge = (p: Hand, half: HalfDots, t: number, into?: Into) => chase(p, half, t, viewAt(t), into);
/** With `alone` the place is there without the two. */
export function fall(k: Kit, p: Hand, t: number, alone = false, hidden?: Uint8Array) {
  p.t = t; const v = viewAt(t);
  k.fine = penrose(p, v, t, BARE, (w) => painted(k, p, t, w), hidden); flights(p, k.fine, t, false, v.mid, v.zoom); if (!alone) { roomDown(k, p, t); marks(p, t, v); k.fine.flush(p.dots); } diving(k, p, t, false, false); if (!alone) { chase(p, k.fine, t, v); k.fine.flush(p.dots); } flights(p, k.fine, t, true, v.mid, v.zoom); if (!alone) lastWords(k, p, t, 999, false);
  // (line 32 has two rows, and the painted floors go past under them, so it is at the top)
  for (const line of [30, 31, 32, 33, 34]) { const two = line === 32; if (t < k.kana(line + 1)[0]!.at - (two ? 0.03 : 0.3)) english(p, k.lines[line]!, t, 160, line === 30 || two ? 6 : 170, two ? { ...LIGHT, wide: 180 } : LIGHT); }
}
/** The two beats before the chorus: the place of the chorus is there, and the room before it goes down. The page already goes along with the two. */
export function strike(k: Kit, p: Hand, t: number) {
  p.t = t; const v = viewAt(FROM), [x, y] = cameraAt(t), [X, Y] = cameraAt(FROM); v.mid = [v.mid[0] + X - x, v.mid[1] + Y - y];
  k.fine = penrose(p, v, t, BARE); flights(p, k.fine, t, false, v.mid, v.zoom); roomDown(k, p, t); pairOff(k, p, t);
}
/** Draws the photos and finds where they knock. The way into the next part shows the photos too, so a scene that starts there needs this. */
export function memories() { develop(new Hand()); settle(FROM, INTO_PHOTO + 0.6, bodies); }
export const FALL: Part = { from: FROM, to: INTO_PHOTO, /** Some frames of all its places are drawn once, so that the first houses do not cost a slow frame. */ warm: (k) => { memories(); for (let t = FROM; t < INTO_PHOTO; t += 1.5) fall(k, k.page, t); }, shots: [{ at: FROM, name: 'fall', draw: (k, q) => fall(k, k.page, q.t) }] };
