// "Sleep", 3:54.2 to 4:34.2: interlude 3 and pre-chorus 3 (the director: warmth, and then they are friends). The noise is cut dead, and one warm dot is left. It is
// the flame of the oil lamp that Rin holds up, on a raft on a still sea (_sleep-raft.ts). Each note of the music box lights a star, as at 0:00. She sits down
// next to the Other Self and shares her blanket and her cup, and small visitors come over the water to the light. A star falls, and the Other Self leans on her. She still has the ribbon. Then the stars go out to the sides and draw her room,
// and the drums switch it on. What the two do there is in _sleep-friends.ts. Behind the glass there is water, and it gets in. In the cry the glass gets
// cracks, and they run out of the room (_sleep-out.ts). The room is in _sleep-quiet-room.ts.
import { abgr, blend } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { chords } from './_midi';
import type { Leg, Reach } from './_pixel-rin';
import { tiedOther } from './_sleep-bond';
import { DEEP, HORIZON, evening, lampOn, night, raft, sheep, space, sparks, visitors } from './_sleep-raft';
import { HERS, OTHERS, PLAY, QUILT, SEAT_Y, bareBed, cushion, floats, friends, type Figure } from './_sleep-friends';
import { tilted } from './_sleep-keys';
import { cracks, cry, trembles } from './_sleep-crack';
import { leaves } from './_sleep-out';
import { warmSet } from './_sleep-run-set';
import { warmWave } from './_sleep-run-wave';
import { OTHER_INKS } from './_sleep-other';
import { laid } from './_sleep-shadow';
import { TAKES as REACHES, THROWS, arm, onRaft, raftPlane } from './_sleep-plane';
import { LINES, bedroom, inShade, lightHalf, oilLamp, smallFlame, warmRoom, ROOM } from './_sleep-quiet-room';
import type { Part } from './_sleep-stage';
import { H, W, breath, clamp01, dither, glow, hash, held, lit, mix, mixed, ramp, rin, ring, soft, type Hand, type Kit, type P2 } from './_sleep-kit';
import { english } from './_sleep-type';
import type { Place } from '@pve/engine/dotcast';
import { stand } from './_cast';

/** The music box starts. The hands of the Other Self go down, the blanket is shared, she is warm, the stars leave, they get up. */
const BOX = 237.09091, LOWERS = 244.18182, SHARES = 247.09091, TIES = 248.72727, LEAVE = 255.27273, RISE = PLAY.from;
/** The drums switch the room on, part by part, and on the crash it is there. */
const LIT = [259.63636, 259.72727, 259.81818, 260] as const, CRASH = 260.36364;
/** The last crash. After it there is no drum until the end. */
const STILL = 270.36364, OUT = 274.18182, WET = 266;

// ---- the stars ----------------------------------------------------------------------------------------------------------
interface Star { at: number; x: number; y: number; to: P2; /** When it goes to its place in the room. */ go: number; mag: number; c: string }
/** Points on the lines of the room, one for each note, and the line that each one starts. */
const { STARS, THREADS } = (() => {
  const notes = chords('box', BOX - 0.02, CRASH - 0.1).map((c) => c.at), long = (a: P2, b: P2) => hypot(b[0] - a[0], b[1] - a[1]), parts = LINES.flatMap((l) => l.slice(1).map((b, i) => ({ a: l[i]!, b })));
  // the longest part gives one more point again and again, until each note has one
  const cuts = parts.map(() => 1); for (let n = parts.length; n < notes.length; n++) { let best = 0; parts.forEach((s, i) => { if (long(s.a, s.b) / cuts[i]! > long(parts[best]!.a, parts[best]!.b) / cuts[best]!) best = i; }); cuts[best]!++; }
  const points: { at: P2; next: P2 }[] = []; parts.forEach((s, i) => { for (let j = 0; j < cuts[i]!; j++) { const on = (u: number): P2 => [lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u)]; points.push({ at: on(j / cuts[i]!), next: on((j + 1) / cuts[i]!) }); } });
  const stars: Star[] = [], tint = ['#cfe0ff', '#b4ccff', '#f4f6ff', '#fff4d8', '#ffdcb0', '#ffe8c0'], early = notes.filter((at) => at < LEAVE - 0.05).length;
  notes.slice(0, early).forEach((at, i) => { let x = 0, y = 0, best = -1; for (let k = 0; k < 6; k++) { const a = Math.round(10 + hash(i, k, 53) * 300), b = Math.round(8 + hash(i, k, 54) ** 0.85 * 104), near = hypot((a - 160) / 62, (b - 122) / 46), room = near < 1 ? -1 : Math.min(44, ...stars.map((s) => hypot(s.x - a, s.y - b))); if (room > best) { best = room; x = a; y = b; } } if (best < 0) { x = i % 2 ? 60 : 260; y = 40 + (i % 5) * 9; } stars.push({ at, x, y, to: [0, 0], go: 0, mag: hash(i, 52) ** 1.4, c: tint[i % 6]! }); });
  // each star takes the nearest free point, and the last notes light the points that are left
  const free = new Set(points.keys()), order = [...stars].sort((a, b) => Math.abs(b.x - 160) - Math.abs(a.x - 160)); order.forEach((s, i) => { let best = -1, d = Infinity; for (const q of free) { const [a, b] = points[q]!.at, e = hypot(a - s.x, (b - s.y) * 0.8); if (e < d) { d = e; best = q; } } free.delete(best); s.to = points[best]!.at; s.go = LEAVE + (i / order.length) * 2.3; });
  [...free].forEach((q, i) => { const at = notes[early + i] ?? CRASH; stars.push({ at, x: points[q]!.at[0], y: points[q]!.at[1], to: points[q]!.at, go: at - 0.8, mag: 0.5, c: tint[i % 6]! }); });
  return { STARS: stars, THREADS: points.map((q) => ({ ...q, on: stars.find((s) => s.to === q.at)!.go + 0.8 })) };
})();
/** The night round them, and the same with the warm edge. */
let dark: Uint32Array | null = null, dusk: Uint32Array | null = null;
function nights(p: Hand) { if (dark) return; night(p); dark = p.dots.slice(); dusk = evening(dark); }
/** One star: it opens like a flower at its note, and gets small. When the others leave, it goes to its place in the room. */
function star(p: Hand, t: number, s: Star, gone: number) {
  const age = t - s.at; if (age < 0) return; const u = soft(ramp(t, s.go, s.go + 0.8)), bow = Math.sin(Math.PI * u) * 14, x = Math.round(lerp(s.x, s.to[0], u) + (s.to[1] > s.y ? -bow : bow) * 0.4), y = Math.round(lerp(s.y, s.to[1], u) - bow * 0.5);
  const open = 4 + Math.round(5 * s.mag), rest = u > 0.5 || s.mag < 0.4 ? 0 : 1, big = Math.round(age < 0.25 ? 1 + (open - 1) * soft(age / 0.25) : lerp(open, rest, soft(ramp(age, 0.25, 1.3)))), away = (c: string) => mix(c, '#0c1038', gone), mid = away(mix('#1c2458', s.c, 0.62)), low = away(mix('#1c2458', s.c, 0.3));
  if (age < 1.1 && open > 5) for (let i = Math.round(open * 0.5 * (1 - age / 1.1)); i > 0; i--) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) p.dot(s.x + a * i, s.y + b * i, low);
  for (let i = big; i > 0; i--) { const c = i > big * 0.6 ? low : mid; p.cross(x, y, i, c); }
  if (u > 0 && u < 1) for (let i = 1; i < 6; i++) { const v = soft(ramp(t - i * 0.03, s.go, s.go + 0.8)); p.dot(lerp(s.x, s.to[0], v), lerp(s.y, s.to[1], v) - Math.sin(Math.PI * v) * 7, i < 3 ? mid : low); }
  p.dot(x, y, Math.floor(t * 2 + s.x * 0.37) % 6 ? away(mix(s.c, '#ffffff', 0.3)) : mid);
  // its light on the sea
  if (y < HORIZON - 4 && s.mag > 0.35 && u === 0) { const Y = Math.round(HORIZON + 2 + (HORIZON - y) * 0.45), k = age < 1.3 ? 1 - age / 1.3 : 0; for (let i = 0; i < 2 + Math.round(3 * k); i++) p.rect(x + (Math.floor(held(t, 4) * 2 + s.x + i) % 3) - 1 - (k > 0.5 && i === 1 ? 1 : 0), Y + i * 2, k > 0.5 && i === 1 ? 3 : 1, 1, mix('#0c1030', s.c, 0.3 + 0.4 * k)); }
}
/** The dotted lines between the stars, which draw the room. */
function threads(p: Hand, t: number, bright: number) {
  for (const { at: [a, b], next: [c, d], on } of THREADS) { const u = soft(ramp(t, on, on + 0.55)); if (u <= 0) continue; const n = Math.max(1, Math.round(hypot(c - a, d - b) / 3)), i0 = Math.floor(t * 5); for (let i = 0; i <= n * u; i++) p.dot(lerp(a, c, i / n), lerp(b, d, i / n), (i + i0) % 9 === 0 ? mix('#5c74c4', '#ffffff', bright) : mix('#2c3a80', '#b4c8ff', bright * 0.8)); }
}

// ---- the two of them ------------------------------------------------------------------------------------------------------
const between = (a: Reach, b: Reach, u: number): Reach => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const EARS: Reach = [8, 0, -8], KNEES: Reach = [4, 5, 5];
const LAMP_AT: P2 = [162, 166];
/** Where the lamp is: in her hand, and then on the floor. */
const lampAt = (t: number): P2 => { const u = soft(ramp(t, 240.0, 241.27273)); return [lerp(161, LAMP_AT[0], u), Math.round(lerp(116, LAMP_AT[1], u))]; };


function rinAt(t: number): Figure {
  const t12 = held(t, 12), b = breath(t, 0);
  // she holds the lamp up, and sets it down on her knees
  if (t < 242.72727) {
    const d = soft(ramp(t12, 240.0, 241.0)), [, ly] = lampAt(t12), deep: Leg = [75 * d, 125 * d, d > 0.6 ? 'toe' : 'flat'], up = 1 - soft(ramp(t12, 241.36, 241.9)) * 0.8;
    return { x: 146, y: SEAT_Y, pose: { way: 2, legs: [[60 * d, 118 * d, 'flat'], deep], lean: Math.round(2 * d), reach: [[1, 13 * up + 2, Math.min(9, lerp(-12, ly - 142, d)) * up + 6 * (1 - up)], [2, 6, 8]], eyes: t < 238.36 ? 'open' : t < 241.3 ? 'down' : 'sad', nod: t > 238.36 ? 1 : 0, sink: b, bow: [0, 0] } };
  }
  if (t < TIES) {
    const looks = t > 243.63636, smiles = t > 246.54545;
    return { x: HERS, y: SEAT_Y, pose: { way: 0, seat: 0, look: looks ? 1 : 0, sink: t < 242.9 ? 2 : b, nod: t < 243.4 ? 1 : 0, eyes: smiles ? 'open' : looks ? 'sad' : 'down', mouth: smiles ? 'smile' : 'none', ...(t > SHARES - 0.1 && t < 248.45 && { reach: [null, between([5, 4, 4], [17, 2, -1], Math.sin(Math.PI * ramp(t12, SHARES, 248.4)))] as const }) } };
  }
  // she holds out the cup, and then both look up
  if (t < 252.9) return { x: HERS, y: SEAT_Y, pose: { way: 0, seat: 0, look: 1, sink: b, eyes: t < 251 ? 'open' : 'happy', mouth: 'smile', blush: t > 251 } };
  if (t < 254.6) return { x: HERS, y: SEAT_Y, pose: { way: 0, seat: 0, nod: -1, sink: b, eyes: 'open', mouth: t < 253.7 ? 'o' : 'smile', blush: true } };
  // she takes the paper plane, throws it, and both look after it
  if (t < 255.4) return { x: HERS - 1, y: SEAT_Y, pose: { way: 0, seat: 0, look: -1, nod: t < 255.1 ? 1 : 0, sink: b, eyes: 'open', mouth: 'smile', blush: true } };
  if (t < 257.9) return { x: HERS, y: SEAT_Y, pose: { way: 0, seat: 0, look: t < THROWS + 0.15 ? 0 : 1, nod: -1, sink: b, eyes: 'open', mouth: t > THROWS && t < 256.7 ? 'o' : 'smile', blush: true } };
  return { x: HERS, y: SEAT_Y, pose: { way: 0, seat: 0, sink: b, eyes: 'open', nod: -1, mouth: 'smile', blush: true } };
}
function otherAt(t: number): Figure {
  const t12 = held(t, 12), b = breath(t, 0.6), y = SEAT_Y, shake = t > BOX && t < 240 && Math.floor(t * 8) % 5 === 0 ? 1 : 0;
  if (t < TIES) {
    // one hand, and after some time the other one
    const one = soft(ramp(t12, LOWERS, LOWERS + 0.9)), two = soft(ramp(t12, 245.45455, 246.36)), looks = t > 246.54545;
    return { x: 177 + shake - 5 * soft(ramp(t12, 247.3, 248.2)), y, pose: { way: 0, seat: 0, look: looks ? -1 : 0, reach: [one < 1 ? between(EARS, KNEES, one) : null, two < 1 ? between(EARS, KNEES, two) : null], nod: t < 243.63636 ? 1 : 0, sink: t < LOWERS ? 1 : b, eyes: t < 243.63636 ? 'shut' : t < LOWERS ? 'half' : looks ? (t > 248 ? 'open' : 'sad') : 'left', mouth: t > 248 ? 'small' : 'none', bow: [0, 1] } };
  }
  // it is warm under the blanket. She takes the cup, drinks, and there is a heart in its steam
  if (t < 252.9) return { x: OTHERS, y, pose: { way: 0, seat: 0, look: t < 251.1 ? -1 : 0, sink: b, eyes: t < 249.6 ? 'wide' : t < 251.1 ? 'open' : t < 252.3 ? 'shut' : 'happy', nod: t > 251.27 && t < 252.2 ? 1 : 0, mouth: t < 249.6 ? 'o' : t > 252.3 ? 'smile' : 'small', blush: true } };
  if (t < 254.6) return { x: OTHERS, y, pose: { way: 0, seat: 0, nod: -1, sink: b, eyes: t < 253.8 ? 'wide' : 'open', mouth: t < 253.8 ? 'o' : 'smile', blush: true } };
  // she looks after the plane, and leans on Rin
  const lean = t > 256.9, sees = t > THROWS + 0.1; return { x: OTHERS - (lean ? 3 : 0), y, pose: { way: 0, seat: 0, look: sees ? 1 : -1, head: lean ? [0, 1] : [0, 0], sink: b, eyes: sees && t < 256.9 ? 'wide' : t > 257.45 ? 'open' : 'happy', nod: sees ? -1 : 0, mouth: sees && t < 256.7 ? 'o' : 'smile', blush: true } };
}

/** The patches of the quilt in the light of the lamp: the colours that it has in the morning. */
const GOLD = ['#8c9cdc', '#b8c8f4', '#7484cc', '#f4b8a0', '#94c4cc'] as const;
/** How much of the light of the lamp is on a dot of the quilt. */
const goldAt = (x: number, y: number, warm: number) => Math.round(clamp01(1.35 - hypot((x - LAMP_AT[0]) * 0.85, (y - 151) * 1.4) / 26) * warm * 8) / 8;
/** The colours of the quilt in the hands of the Other Self (_sleep-friends.ts), in the same light. */
const GILT: Readonly<Record<string, string>> = { '#1c1c48': '#5c3048', '#b4c4f4': '#fff0d0', ...Object.fromEntries(QUILT.map((c, i) => [c, GOLD[i]!])) };

/** One dot of the quilt over them, at (x, y), `down` dots under its edge. `edge` is the line round it. */
function stitched(x: number, y: number, down: number, edge: boolean, warm: number) {
  const u = Math.floor((x - 100 + down * 0.3) / 7), v = Math.floor(down / 6), n = (u * 2 + v * 3 + 200) % 5, k = goldAt(x, y, warm), seam = down % 6 === 5 || Math.floor(x - 100 + down * 0.3) % 7 === 6, fold = Math.sin(x * 0.55) > 0.78;
  return edge ? mix('#1c1c48', '#5c3048', k) : down === 0 ? mix('#b4c4f4', '#fff0d0', k) : mix(seam ? QUILT[2] : QUILT[n]!, seam ? '#7c70b8' : GOLD[n]!, fold ? k * 0.55 : k);
}
/** The quilt over their shoulders, from x0 to x1. It is one cloth: it lies on each of the `tops` (x, and how low that head is), hangs a little between them, and its hem lies on the boards.
 *  `flat` (0 to 1) takes it to the shape that the Other Self pulls over her head in _sleep-friends.ts. */
function quilt(p: Hand, x0: number, x1: number, tops: readonly P2[], base: number, warm: number, flat: number) {
  const a0 = Math.round(x0 - 3 * (1 - flat)), a1 = Math.round(x1 + 3 * (1 - flat)), mid = (x0 + x1) / 2, [first, last] = [tops[0]!, tops.at(-1)!];
  for (let x = a0; x <= a1; x++) {
    let top = base - 2; for (const [c, low] of tops) { const d = Math.abs(x - c); top = Math.min(top, base - 11 + low + (d < 8 ? (d / 8) ** 2 * 1.6 : 1.6 + (d - 8) ** 1.25)); } if (x > first[0] && x < last[0]) top = Math.min(top, base - 7 + (first[1] + last[1]) / 2);
    top = lerp(top, base - 10 + 4 * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(x - mid) / ((x1 - x0) / 2)) ** 2.6))), flat); const a = Math.round(top), b = Math.round(base + (1 - flat) * (1.6 + 0.9 * Math.sin(x * 0.42)));
    for (let y = a - 1; y <= b; y++) p.dot(x, y, stitched(x, y, Math.max(0, y - a), y === a - 1 || y === b || x === a0 || x === a1, warm));
  }
  if (flat < 0.5) for (const [c, low] of tops) for (const s of [-1, 1]) p.rect(c + s * 3 - 1, base - 10 + low, 2, 2, c < 160 ? '#fbdcc4' : '#c8d0f4');
}

// ---- interlude 3 ----------------------------------------------------------------------------------------------------------
function heart(k: Kit, p: Hand, t: number) {
  const first = t - BOX;
  // the silence: the same dot that the noise leaves, and it breathes
  if (first < 0) { const big = Math.sin((t - 234.2) * 2.2) > 0.3 ? 3 : 2; p.fill('#07060f'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { p.dot(160 + a * big, 100 + b * big, big > 2 ? '#6c3828' : '#a85c38'); if (big > 2) p.dot(160 + a * 2, 100 + b * 2, '#c87c40'); p.dot(160 + a, 100 + b, '#ffb45c'); } p.dot(160, 100, '#fff0c0'); return; }
  nights(k.b); const cold1 = dark!, warm1 = dusk!;
  // the night comes back with the first notes, and its edge gets warm while they get warm
  const see = Math.round(soft(ramp(t, BOX, 242)) * 32), rosy = Math.round(32 * soft(ramp(t, 243, 251)) * (1 - soft(ramp(t, 256.4, 259.2)))), b = DEEP[0]!;
  if (see < 32) for (let i = 0; i < cold1.length; i++) p.dots[i] = blend(b, cold1[i]!, see); else if (!rosy) p.dots.set(cold1); else if (rosy === 32) p.dots.set(warm1); else for (let i = 0; i < cold1.length; i++) { const v = cold1[i]!, w = warm1[i]!; p.dots[i] = v === w ? v : blend(v, w, rosy); }
  const flies = soft(ramp(t, 257.9, 259.2)), [lx, ly] = lampAt(t), lampUp = 1 - flies, cosy = soft(ramp(t, SHARES, 252)), comes = soft(ramp(t, BOX, 238.6)), warm = comes * lampUp, flame: P2 = [lx - 1, ly - 16];
  for (const s of STARS) star(p, t, s, 0); threads(p, t, 1);
  // the first note opens out of the dot, and then there is light round them, on the raft and on the water
  const light = warm * (lerp(0.78, 1, soft(ramp(t, 240, 241.6))) + 0.2 * cosy) * (1 + 0.02 * Math.sin(t * 2.1)); lampOn(p, t, flame, light); visitors(p, t);
  if (first < 1.6) { const a = Math.round(15 * Math.sin(Math.PI * Math.min(1, first / 1.6) ** 0.55)); for (let i = 1; i <= a; i++) { const c = mix('#ffe8b0', '#6c3440', i / a); p.cross(160, 100, i, c); if (i < a * 0.45) for (const [f, g] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) p.dot(160 + i * f, 100 + i * g, c); } }
  const A = rinAt(t), B = otherAt(t), glowIn = Math.round(warm * 8) / 8, share = soft(ramp(t, SHARES + 0.25, 248.45));
  const own = lit('#ff9c58', 0.15), night2 = 1 - glowIn, inks = night2 > 0 && t < 239 ? mixed(own, '#07060f', night2) : own;
  const otherInks = night2 > 0 && t < 239 ? mixed(OTHER_INKS, '#07060f', night2 * 0.95) : OTHER_INKS;
  // all that is on the raft, in any order: `z` is the row where it stands (_sleep-raft.ts)
  const fire: Place = { lamps: warm > 0.04 ? [{ at: flame, color: '#ffb45c', r: 110, k: 1.05 * warm }] : [] }, seen = (a: string) => mix(a, '#ffa860', 0.16);
  space.add({ name: 'raft', z: 133, k: warm, draw: (q) => raft(q, [lx, ly], light, t < RISE ? [[A.x, A.y], [B.x, B.y]] : []) });
  if (t < RISE) {
    // (these two stay when the lamp goes)
    space.add({ name: 'cushion', z: 151, k: comes, draw: (q) => cushion(q, 207, 145, 0, seen) }); space.add({ name: 'sheep', on: 'cushion', glass: true, draw: (q) => sheep(q, t, comes) });
    // the flame is a real light for both: the side of each that looks to it is gold
    space.add({ name: 'other', z: SEAT_Y, draw: (q) => stand(q, B.x, B.y, (o, x, y) => tiedOther(o, B.pose, x, y, t, { inks: otherInks, fade: 0 }), fire) });
    space.add({ name: 'rin', z: SEAT_Y, rank: 1, draw: (q) => stand(q, A.x, A.y, (o, x, y) => rin(o, { ...A.pose, bare: true }, x, y, inks), fire) });
    if (t < 242.72727) space.add({ name: 'cape', on: 'rin', under: true, draw: (q) => cape(q, t, A, night2) });
    else space.add({ name: 'quilt', z: SEAT_Y, rank: 2, draw: (q) => {
      const x1 = share < 1 ? HERS + 12 : OTHERS + 13, tops: P2[] = [[A.x, A.pose.sink ?? 0]]; if (share >= 1) tops.push([B.x, B.pose.sink ?? 0]);
      // she lays the other half of it round her: the corner in her hand goes up, over, and down on the far side
      if (share > 0 && share < 1) { const cx = Math.round(lerp(HERS + 12, OTHERS + 13, share)), cy = SEAT_Y - 9 - Math.sin(Math.PI * share) * 6; for (let x = HERS + 8; x <= cx; x++) { const u = (x - HERS - 8) / Math.max(1, cx - HERS - 8), a = Math.round(lerp(SEAT_Y - 7, cy, u) + Math.sin(u * Math.PI) * 3); for (let y = a - 1; y <= SEAT_Y - Math.round(u * u * 3 * (1 - share)); y++) q.dot(x, y, stitched(x, y, Math.max(0, y - a), y === a - 1 || x === cx, warm)); } }
      quilt(q, HERS - 12, x1, tops, SEAT_Y, warm, soft(ramp(t, 257.6, RISE)));
    } });
  }
  if (onRaft(t)) space.add({ name: 'plane', z: t < REACHES ? 146 : SEAT_Y, rank: 4, k: warm, draw: (q) => raftPlane(q, t, seen) }); if (t > REACHES && t < RISE) space.add({ name: 'arm', z: SEAT_Y, rank: 1.5, draw: (q) => arm(q, t, seen) });
  space.add({ name: 'cup', z: 158, k: warm, draw: (q) => cup(q, t, A, B) });
  // the lamp comes over their knees. At the end its flame goes up to its place on the shelf
  space.add({ name: 'lamp', z: LAMP_AT[1], draw: (q) => { if (lampUp > 0.25) oilLamp(q, lx, ly, warm); if (flies <= 0) smallFlame(q, flame[0], flame[1], first < 0.6 ? 0.25 + first : 0.85, t); } });
  space.draw(p); if (flies <= 0) sparks(p, t, flame, warm); falling(p, t);
  if (t >= RISE) { sheep(p, t, comes); friends(p, t, (c) => mix(c, '#ffa860', 0.16 * warm), () => {}, { rin: mixed(lit('#ff9c58', 0.15 * glowIn), '#6c84d8', 0.22 * night2), fire, quilt: (c, x, y) => mix(c, GILT[c] ?? c, goldAt(x, y, warm)) }); }
  if (flies >= 1) smallFlame(p, ROOM.lamp[0] - 1, ROOM.lamp[1] - 16, 0.45, t); else if (flies > 0) smallFlame(p, lerp(flame[0], ROOM.lamp[0] - 1, flies), lerp(flame[1], ROOM.lamp[1] - 16, flies) - Math.sin(Math.PI * flies) * 26, 0.85 - flies * 0.4, t);
}
/** The quilt round her shoulders when she stands: it hangs down her back. */
function cape(p: Hand, t: number, A: Figure, night2: number) {
  const d = soft(ramp(held(t, 12), 240, 241)), top = A.y - 28 + 9 * d, X = A.x; for (let i = 0; i < 9; i++) { const from = top + (i < 2 ? 3 - i : i > 6 ? (i - 6) * 3 : 0); for (let y = Math.round(from); y < A.y - (i % 3 === 0 ? 1 : 0); y++) { const x = X - 11 + i - Math.round(((y - top) / 28) * 2.5) + (i > 5 ? 1 : 0), c = i === 0 || y === Math.round(from) ? '#1c1c48' : i === 1 ? '#8ca0e4' : QUILT[(Math.floor(i / 5) * 2 + Math.floor((y - top) / 6) * 3) % 5]!; p.dot(x, y, mix(mix(c, '#ffb468', i > 5 ? 0.3 : 0.08), '#07060f', night2)); } }
}
/** Rin's cup: it stands next to her, she holds it out, and the Other Self drinks. Its steam is a heart once. */
const CUP: P2 = [124, 158], TAKES = 249.45455, GIVES = 250.36364, DRINKS = 251.27273, WARM = 252.36364, PUTS = 254.72727;
function cup(p: Hand, t: number, A: Figure, B: Figure) {
  const c = (a: string) => mix(a, '#ffa860', 0.16), T = held(t, 20), hers: P2 = [A.x + 3, SEAT_Y - 3], theirs: P2 = [B.x - 1, SEAT_Y - 3], up = soft(ramp(T, TAKES, TAKES + 0.35)), over = soft(ramp(T, GIVES, GIVES + 0.4)), drink = soft(ramp(T, DRINKS, DRINKS + 0.25)) * (1 - soft(ramp(T, WARM - 0.3, WARM))), down = soft(ramp(T, PUTS, PUTS + 0.45));
  let x = lerp(lerp(CUP[0], hers[0], up), theirs[0], over), y = lerp(lerp(CUP[1], hers[1], up), theirs[1], over) - 12 * Math.sin(Math.PI * up) * 0.4 - 3 * Math.sin(Math.PI * over) - 3 * drink; x = Math.round(lerp(x, 190, down)); y = Math.round(lerp(y, 158, down));
  p.rect(x - 5, y - 7, 10, 8, c('#1c1c48')); p.rect(x - 4, y - 7, 8, 7, c('#dce4fc')); p.rect(x - 4, y - 4, 8, 1, c('#5c74c4')); p.rect(x + 4, y - 5, 2, 3, c('#1c1c48')); p.rect(x - 4, y - 8, 8, 1, c('#5c3c38'));
  if (up > 0.9 && down < 0.1) for (const [f, on] of [[-1, over < 0.95 || over > 0.05], [1, over > 0.05]] as const) if (on) p.rect(x + (f < 0 ? -6 : 4), y - 5, 2, 3, over > 0.5 ? '#d8d8f4' : '#fbdcc4');
  const s = Math.floor(t * 3); if (t > 241 && !drink) for (let i = 0; i < 4; i++) p.dot(x - 1 + Math.round(Math.sin(i * 1.4 + s * 0.6) * 1.5), y - 11 - i * 2, c(i % 2 ? '#8c7c94' : '#c8b8b8'));
  const h = t - WARM; if (h > 0 && h < 1.7) { const Y = y - 16 - Math.round(h * 13), X = x + Math.round(Math.sin(h * 4)), ink = mix('#ffd0c8', '#3c2c48', ramp(h, 1, 1.7)); for (const [a, b, w] of [[-3, 0, 2], [1, 0, 2], [-3, 1, 7], [-3, 2, 7], [-2, 3, 5], [-1, 4, 3], [0, 5, 1]] as const) p.rect(X + a, Y + b, w, 1, ink); }
}
/** One star falls on a note of the music box, and both look up. */
function falling(p: Hand, t: number) { const s = t - 252.90909; if (s < 0 || s > 1.1) return; const u = 1 - (1 - Math.min(1, s / 0.7)) ** 2, x = lerp(236, 88, u), y = lerp(14, 62, u), long = 34 * Math.min(1, s / 0.2) * (1 - ramp(s, 0.55, 1.1)); for (let i = 0; i < long; i++) p.dot(x + i, y - i * 0.324, mix('#ffffff', '#2c3a80', i / 34)); if (s < 0.75) { p.rect(x - 1, y, 3, 1, '#ffffff'); p.rect(x, y - 1, 1, 3, '#ffffff'); } }

// ---- the room, and pre-chorus 3 ---------------------------------------------------------------------------------------------
const PIANO = chords('piano', 260.3, 270.5).map((c) => ({ at: c.at, len: Math.min(0.32, Math.max(...c.notes.map((n) => n.len))) }));
/** Which hit switches which part on: the side of the bed, the side of the desk, the floor, the window. */
const hitOf = (x: number, y: number) => (y > 123 && x > 98 && x < 230 ? 2 : x < 98 ? 0 : x > 221 ? 1 : 3);
/** The water behind the window. It comes up in small steps with the low notes, until the glass is full. It is dark, and things that Rin did
 *  not say are in it: small kana that go up as bubbles. In the silence the first drops come through the frame. */
const FULL = (t: number) => soft(ramp(t, 262, 272.6));
function flooding(p: Hand, t: number) {
  const u = FULL(t); if (u <= 0) return; const { x: X, y: Y, w, h } = ROOM.glass, T = held(t, 12), top = Y + h - Math.round((h + 3) * u), deep = abgr('#143c8c'), pale = abgr('#7cc0f0');
  p.each(X, Math.max(Y, top - 2), w, Y + h - Math.max(Y, top - 2), (v, x, y) => { const bar = Math.abs(x - 160) < 3 || x < X + 2 || x > X + w - 3 || Math.abs(y - 49) < 1.5; if (bar) return v; const e = y - top - Math.sin(x * 0.16 + T * 2.2) * 1.4; return e < 0 ? v : e < 1.4 ? pale : blend(v, deep, 15 + Math.min(8, Math.round(e / 9)) + (Math.sin(x * 0.12 + y * 0.2 - T * 1.4) > 0.7 ? -4 : 0)); });
  for (let i = 0; i < 26; i++) { const s = (T * (0.16 + hash(i, 301) * 0.2) + hash(i, 302)) % 1, y = Y + h - s * h, x = X + 5 + hash(i, 303) * (w - 10) + Math.sin(T * 2 + i) * 2; if (y < top + 3 || Math.abs(x - 160) < 5) continue; if (i % 3) p.dot(x, y, '#a8dcfc'); else { p.rect(x - 1, y - 2, 3, 1, '#a8dcfc'); p.rect(x - 1, y + 2, 3, 1, '#a8dcfc'); p.rect(x - 2, y - 1, 1, 3, '#a8dcfc'); p.rect(x + 2, y - 1, 1, 3, '#a8dcfc'); } }
  // the drops through the frame, and the wet place under the window
  const wet = ramp(t, 266, 273); for (let i = 0; i < 9; i++) { const from = 266 + i * 0.7, s = t - from; if (s < 0) continue; const x = X - 2 + hash(i, 304) * (w + 4), f = (s * 0.8 + hash(i, 305)) % 1, y0 = 108, y = y0 + 18 * f * f; p.rect(x, y0 - 3, 1, 4 + Math.min(12, s * 4), '#a8dcfc'); p.rect(x, y, 1, 2, '#dcf4ff'); if (f > 0.9) p.rect(x - 2, 126, 5, 1, '#dcf4ff'); } if (wet > 0) p.each(100, 124, 120, 16, (v, x, y) => (hypot((x - 160) / (58 * wet), (y - 126) / (11 * wet)) + Math.sin(x * 0.3) * 0.05 < 1 ? blend(v, pale, (x + y * 3 + Math.floor(T * 4)) % 23 < 3 ? 20 : 8) : v));
}
function room(k: Kit, p: Hand, t: number) {
  const dawn = 0.015 + 0.225 * soft(ramp(t, 262, STILL)) + 0.06 * soft(ramp(t, STILL, 273.2)); bedroom(k, p, t, { dawn, clock: '2:00', keys: t < WET }); bareBed(p, t, (c) => mix(c, '#5c74c8', 0.12));
  // the flame of the lamp is on the shelf now
  { const [x, y] = ROOM.lamp; const amber = abgr('#e08c48'); p.each(x - 40, y - 52, 69, 80, (v, i, j) => { const q = 4 * (1 - hypot(i - x, j - y + 16) / 38), n = Math.floor(q); return q <= 0 ? v : blend(v, amber, (n + (dither(i, j, (q - n - 0.5) * 2 + 0.5) ? 1 : 0)) * 3); }); oilLamp(p, x, y, 0.7); smallFlame(p, x - 1, y - 16, 0.45, t); }
  if (t < CRASH) { const on = LIT.filter((at) => t >= at - 0.004).length, n = LIT.findLast((at) => t >= at - 0.004) ?? 0, hot = t - n < 0.06; p.each(0, 0, W, H, (v, x, y) => { const h = hitOf(x, y); return h >= on ? dark![y * W + x]! : hot && h === on - 1 ? blend(v, abgr('#c8d8ff'), 6) : blend(v, DEEP[1]!, 17); }); }
  // the piano plays the four fields of light on the floor
  { const n = PIANO.findLastIndex((c) => t >= c.at - 0.004), c = PIANO[n]; if (c && t < c.at + c.len) { const f = [0, 3, 1, 2][n % 4]!, pale = abgr('#b4ccff'); p.each(0, f > 1 ? 143 : 126, W, f > 1 ? H - 143 : 15, (v, x, y) => { const d = x + 0.5 - 160; return d > 0 === (f % 2 === 1) && Math.abs(d) < lightHalf(y) - 2 && !inShade(x, y) && Math.abs(d) > 2 + (y - 124) * 0.05 && dither(x, y, 0.62) ? blend(v, pale, 4) : v; }); } }
  // the two crashes throw the light of the window over the floor once
  { const s = t >= STILL ? t - STILL : t - CRASH, n = s < 0 ? 0 : Math.round((t >= STILL ? 8 : 11) * Math.exp(-s * (t >= STILL ? 1.6 : 2.6))); if (n) { const pale = abgr('#c8dcff'); p.each(0, 125, W, H - 125, (v, x, y) => { const d = Math.abs(x + 0.5 - 160); return d < lightHalf(y) && !inShade(x, y) && d > 2 + (y - 124) * 0.05 && y !== 141 && y !== 142 ? blend(v, pale, n) : v; }); } }
  if (t < CRASH + 0.8) { threads(p, t, t < CRASH ? 1 : 1 - ramp(t, CRASH, CRASH + 0.8)); for (const s of STARS) if (t < CRASH || hash(s.x, s.y) > ramp(t, CRASH, CRASH + 0.8)) star(p, t, s, t < CRASH ? 0 : 0.4 * ramp(t, CRASH, CRASH + 0.5)); }
  flooding(p, t);
  // when the water comes in, the keyboard floats on it. On the crash it is a thing of the run (_sleep-run-item.ts)
  if (t >= WET && t < OUT) { const { x, y, a } = floats(t), u = Math.round((32 * dawn) / 0.3), dim = Math.round(lerp(18, 8, soft(ramp(t, 267, 271)))), navy = abgr('#1c2454'), blue = abgr('#4478d8'); tilted(p, x, y, a, (v) => blend(blend(v, navy, dim), blend(v, blue, 10), u)); }
  if (t > 259.7) words(k, p, t, true); // on the floor, so the two, their shadows and their things are over it (the director)
  // the window throws their shadows into the room
  friends(p, t, (c) => mix(c, '#5c74c8', 0.12), (f, actor, k) => { if (t < CRASH || t >= PLAY.runs) return; laid(p, t, actor, Math.round(f.x), Math.round(f.y), '#0f1538', k, (f.x - 160) / 69); });
}
/** The cry: the glass breaks a bit more on each drum, and on the crash the water is in the room (the director). The glass and the cry are in _sleep-crack.ts. */
function breaks(k: Kit, p: Hand, t: number) {
  cracks(p, t); cry(k, p, t); const shake = trembles(t); if (shake) { const o = k.b.dots; o.set(p.dots); p.each(0, 0, W, H, (_v, x, y) => o[y * W + Math.max(0, Math.min(W - 1, x + shake))]!); }
}
/** Lines 44 to 46 are light on the floor, in the perspective of the boards, so they have no edge. When the water comes in, it moves them. In line 47 she cannot
 *  breathe: its kana are in bubbles of air that come up out of the water. A new line takes the old one away dot by dot.
 *  `floor` draws what lies on the floor, under the two. Without it come the bubbles, which are on the water in front of them, and the English. */
const WORDS = [44, 45, 46, 47] as const, PITCH = [18, 17, 24, 20] as const, NEAR = 163, TALL = 1.25;
function words(k: Kit, p: Hand, t: number, floor: boolean) {
  const T = held(t, 12), wet = soft(ramp(t, 265.5, 268)), wave = (x: number, y: number) => (wet ? Math.round(wet * Math.sin(y * 0.35 - T * 3.2 + x * 0.02)) : 0);
  WORDS.forEach((line, n) => {
    const next = WORDS[n + 1], end = next ? k.lines[next]!.start : 272.9, go = next ? ramp(t, end - 0.18, end - 0.03) : ramp(t, end, end + 0.4), kana = k.kana(line); if (go >= 1 || t < kana[0]!.at - 0.2) return;
    if ((n < 3) === floor) kana.forEach((c, i) => {
      const on = t - c.at, x = 160 + (i - (kana.length - 1) / 2) * PITCH[n]!, g = k.glyph(c.ch); if (n === 3) { bubble(k, p, t, c.ch, x, on, i, go); return; } if (on < -0.017) return; const hot = clamp01(1 - on / 0.6), top = NEAR - 16 * TALL, y0 = Math.round(NEAR - g.h * TALL - (16 - g.h) / 2);
      // the light round the letter is weak, and the floor under it is calm, so that the glitter of the water does not break the letter
      if (!go) { const calm = abgr('#101c50'); p.each(Math.round(x) - 11, y0 - 2, 22, NEAR - y0 + 4, (v, a, b) => (dither(a, b, 1.6 * (1 - hypot((a - x) / 13, (b - NEAR + 10) / 14))) ? blend(v, calm, 20) : v)); }
      if (hot > 0) glow(p, Math.round(x), NEAR - 10, 14, '#7c9cf0', 0.5 * hot, 0.6);
      for (const [a, b] of g.at) { if (go && hash(a, b, i, 9) < go) continue; for (let y = y0 + Math.round(b * TALL); y < y0 + Math.round((b + 1) * TALL); y++) { const wide = (90 + y) / (90 + NEAR), at = (q: number) => Math.round(160 + (x - 160 + q - g.w / 2) * wide) + wave(x, y); p.rect(at(a), y, Math.max(1, at(a + 1) - at(a)), 1, mix(mix('#a4bcf8', '#dce8ff', clamp01((y - top) / (16 * TALL))), '#ffffff', hot)); } }
    });
    if (!floor && go < 0.3) english(p, k.lines[line]!, t, 160, 167, { color: '#c4d8ff', edge: '#0c1238', align: 'middle' });
  });
}
/** A bubble with a kana. It comes up from the floor before its syllable, stays on the water, and breaks at the end. */
function bubble(k: Kit, p: Hand, t: number, ch: string, x: number, on: number, i: number, go: number) {
  if (on < -0.2) return; const T = held(t, 12), up = soft(ramp(on, -0.2, 0.12)), X = Math.round(x + Math.sin(T * 1.3 + i * 1.9) * 1.2), Y = Math.round(lerp(176, 157, up) + 1.6 * Math.sin(T * 1.7 + i * 1.1) - Math.min(3, Math.max(0, on) * 0.8)), r = lerp(4, 10, up), deep = abgr('#16307c');
  if (go > hash(i, 77) * 0.7) { const s = go - hash(i, 77) * 0.7; if (s < 0.25) for (let q = 0; q < 8; q++) p.dot(X + Math.cos(q * 0.785) * (r + s * 16), Y + Math.sin(q * 0.785) * (r + s * 16), '#d8f0ff'); return; }
  p.each(X - 11, Y - 11, 23, 23, (v, a, b) => (hypot(a - X, b - Y) < r ? blend(v, deep, 18) : v)); ring(p, X, Y, r, '#a8dcfc'); p.rect(X - 6, Y - 7, 2, 1, '#ffffff'); p.dot(X - 7, Y - 6, '#ffffff');
  if (on >= -0.017) k.put(p, ch, X, Y, on < 0.16 ? '#fff0b0' : '#f0f8ff');
}

/** The room as it is on the last crash, with nobody in it: the wave takes it in the run (_sleep-run.ts). */
export function lastRoom(k: Kit): Uint32Array { warmRoom(); const p = k.page, keep = p.dots.slice(); quiet(k, p, OUT); const out = p.dots.slice(); p.dots.set(keep); return out; }
/** The whole part at `t`, before the view goes with them. */
function quiet(k: Kit, p: Hand, t: number) { p.t = t; if (t < LIT[0] - 0.004) heart(k, p, t); else room(k, p, t); if (t > 259.7) words(k, p, t, false); if (t > 273.4 && t < OUT) breaks(k, p, t); }
export const QUIET: Part = { from: 234.18182, to: OUT, warm: (k) => { warmRoom(); warmSet(); warmWave(); nights(k.b); }, shots: [{ at: 234.18182, name: 'the quiet', draw: (k, q) => { quiet(k, k.page, q.t); leaves(k, k.page, q.t); } }] };
