// "Sleep", 0:19.6 to 0:32.0: one long view of the building. Her flat is in the middle and two floors high, and the piano
// plays the flats round it. Then the camera goes up a whole page at a time, and each time she does not sleep in another way.
import { model } from './_sleep-plane-model';
import { abgr } from '@pve/engine/dotpage';
import { bar, CREAM, H, LAMPS, NIGHT, W, clamp01, hash, held, mix, pickOf, ramp, rin, ring, shade, turn, type Hand, type Kit } from './_sleep-kit';
import { MOONLIT, NAVY, ON_WALL, bed, cushion, glare, heap, herRoom, swap, type Pads } from './_sleep-house';
import { person, resident, type Look } from './_people';
import { pixelRin, type Arm, type Leg } from './_pixel-rin';
import { chords, runAt, strokes, struck } from './_midi';
import { fillNear, lightsOn } from './_sleep-fill';
import { PIANO, wallAt } from './_sleep-wall';
import { city } from './_sleep-city';
import { LEAVES, crossesAt, halo, zoomAt } from './_sleep-zoom';
import { DotLights, type DotBox } from '@pve/engine/dotlight';
import { countUpTo } from '@pve/engine/util';
import type { Shot } from './_show';

const MW = 64, MH = 36, GW = 56, GH = 25;

// ---- the flats ----------------------------------------------------------------------------------------------------------
const COATS = ['#5c74a8', '#a85c6c', '#4c8c84', '#8c7c4c', '#8c64a0', '#c87c54'] as const;
const tenants = new Map<string, Look>();
/** Who lives in room `id`, made up from its number: the coat stands out from the light of the room. A guest has the number of another room, so the kind of
 *  the room and its light are a part of the key: else the first of the two that is drawn gives the look of both. */
function tenant(id: number, kind: number, lamp: string): Look { const key = `${id} ${kind} ${lamp}`; let l = tenants.get(key); if (!l) tenants.set(key, (l = resident(id + 300, { wall: lamp, ...(kind === 6 && { extra: ['phones'], tall: 0 }), ...(kind === 8 && { extra: ['party'], tall: 0 }) }))); return l; }
/** A room of 56 x 25 dots with somebody who is awake. The feet are behind the rail. */
export function room(p: Hand, id: number, lamp: string, t: number) {
  const dim = mix(lamp, '#5c3850', 0.35), dark = mix(lamp, '#140f28', 0.78), lit = mix(lamp, CREAM, 0.55), kind = (id * 7 + Math.floor(id / 10) * 3) % 10, b = turn(t, 2, 4, id), slow = turn(t, 2, 2, id), who = tenant(id, kind, lamp); p.t = t;
  p.rect(0, 0, GW, GH, lamp); p.rect(0, 0, GW, 5, lit); for (let x = 3; x < GW; x += 7) p.rect(x, 5, 1, 20, mix(lamp, dim, 0.35)); p.rect(0, 23, GW, 2, dim); p.rect(28, 0, 1, 2, dark); p.rect(27, 2, 3, 1, dark); p.rect(25, 3, 7, 1, dark); p.rect(26, 4, 5, 1, '#fffbe8');
  if (kind === 0) { // the plates never end
    p.rect(30, 17, 26, 8, '#5c7088'); p.rect(29, 16, 27, 2, '#c8d0d8'); for (let i = 0; i < 5; i++) p.rect(43 + (i & 1), 14 - i * 2, 9, 1, '#fcfcf4'); p.path([[37, 16], [37, 10], [34, 10]], '#8c94a8'); p.rect(33, 11, 1, 5, '#a8d8f0'); const { hands: [, [X, Y]], arms } = person(p, 23, 32, who, { way: 'right', nod: 1, eyes: 'down', on: [[30, 13 + b], [31, 14 - b]], late: true }); p.rect(X, Y - 4, 2, 7, '#fcfcf4'); arms(); for (let i = 0; i < 3; i++) p.dot(31 + i * 3, 8 - ((Math.floor(t * 4) + i * 2) % 6), '#fcfcfc');
  } else if (kind === 1) { // one more page
    p.rect(3, 8, 12, 17, dark); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) p.rect(4 + i * 2, 10 + j * 5, 1 + (i & 1), 4, pickOf(COATS, hash(id, i, j))); p.rect(24, 9, 18, 16, '#8c4c5c'); p.rect(22, 15, 4, 10, '#a85c6c'); p.rect(40, 15, 4, 10, '#a85c6c'); person(p, 33, 31, who, { sit: 6, eyes: 'down', on: [[28, 22], [38, 22]] }); p.rect(28, 19, 10, 5, '#38283c'); p.rect(29, 18, 4, 5, '#fcf4e0'); p.rect(33 + b, 18, 4 - b, 5, '#e8dcc4'); p.rect(49, 9, 1, 16, dark); p.poly([[45, 10], [54, 10], [52, 5], [47, 5]], '#fffbe8');
  } else if (kind === 2) { // plays with the pedal down, for the neighbours
    p.rect(3, 9, 16, 16, '#5c3040'); p.rect(3, 9, 16, 1, '#a86058'); p.rect(17, 16, 7, 3, '#fcf4e0'); p.rect(17, 19, 7, 1, '#38202c'); p.rect(12, 5, 5, 4, '#fcf4e0'); person(p, 31, 33, who, { way: 'left', sit: 7, lean: 1, nod: slow, on: [[22, 16 - b], [21, 15 + b]] }); for (let i = 0; i < 3; i++) { const u = (Math.floor(t * 6) + i * 5) % 14; p.rect(41 + i * 5 + (u & 2), 18 - u, 2, 2, dark); p.rect(42 + i * 5 + (u & 2), 15 - u, 1, 4, dark); }
  } else if (kind === 3) { // a film that she has seen, and the cat has not
    p.rect(37, 9, 16, 12, '#1c1834'); p.rect(38, 10, 12, 9, b ? '#a8e0f0' : '#6cb0e0'); p.rect(41, 13, 4, 6, '#3c5c8c'); p.rect(40, 21, 10, 4, dark); p.rect(5, 14, 20, 11, '#4c5c88'); p.rect(3, 11, 5, 14, '#5c70a0'); person(p, 15, 33, who, { way: 'right', sit: 7, on: [[24, 20], null] }); p.rect(27, 20, 6, 4, '#fcf4e8'); p.rect(31, 17, 4, 4, '#fcf4e8'); p.dot(31, 16, '#fcf4e8'); p.dot(34, 16, '#fcf4e8'); p.path([[27, 22], [25, 20 - slow * 2]], '#fcf4e8');
  } else if (kind === 4) { // the plants drink at night
    for (let i = 0; i < 4; i++) { const x = 28 + i * 7; p.rect(x, 17, 5, 5, '#b8604c'); p.rect(x, 17, 5, 1, '#e08c64'); p.path([[x + 2, 17], [x + 1 + (i & 1) * 3, 11 - (i & 1) * 3]], '#3c7c50', 2); p.path([[x + 2, 15], [x - 1, 12 + slow]], '#5ca064'); if (i & 1) p.rect(x + 2, 6, 3, 3, '#f090a8'); } p.rect(26, 22, 30, 2, dark); person(p, 14, 32, who, { way: 'right', on: [[21, 13], null] }); p.rect(21, 9, 6, 5, '#5c9cc0'); p.path([[26, 11], [30, 9]], '#5c9cc0'); for (let i = 0; i < 3; i++) p.dot(30 + (i & 1), 10 + ((Math.floor(t * 9) + i * 3) % 8), '#d0f0ff');
  } else if (kind === 5) { // it did not dry outside
    p.path([[0, 6], [20, 9], [56, 6]], dark); for (const [x, w, h, c] of [[3, 8, 9, '#fcf4e8'], [32, 7, 7, '#e88c9c'], [41, 4, 11, '#5c9cc0'], [46, 8, 8, '#f0d878']] as const) { p.rect(x + b, 9, w, h, c); p.rect(x + 1, 8, 1, 2, '#a85c48'); p.rect(x + w - 2, 8, 1, 2, '#a85c48'); } person(p, 23, 32, who, { way: 'back', on: [null, [31, 10 + slow]] });
  } else if (kind === 6) { // nobody hears this party
    for (let i = 0; i < 10; i++) p.rect(1 + i * 6, 3 + (i & 1) * 2, 2, 2, (i + slow) % 3 ? pickOf(COATS, hash(i, 5)) : '#fffbe8'); p.rect(4, 17, 13, 8, dark); p.rect(5, 15, 11, 2, '#c87c54'); p.path([[13, 14], [9, 12 + b]], '#fcf4e8'); person(p, 32 + (b ? 2 : -1), 32 - slow, who, { eyes: 'happy', mouth: 'smile', hands: [[11, b ? 21 : 12], [11, b ? 12 : 21]] });
  } else if (kind === 7) { // four fish that do not sleep either
    p.box(20, 6, 34, 15, '#24406c', '#3c88b0'); p.rect(21, 7, 32, 2, '#a8e8f0'); p.rect(21, 18, 32, 2, '#c8a868'); for (let i = 0; i < 3; i++) p.path([[26 + i * 11, 18], [25 + i * 11 + slow, 14], [27 + i * 11, 11]], '#3c7c50'); for (let i = 0; i < 4; i++) { const s = Math.floor(t * 8) + i * 17, x = i & 1 ? 50 - (s % 28) : 23 + (s % 28), f = i & 1 ? 1 : -1, y = 10 + ((i * 5) % 7); p.rect(x - 1, y, 3, 2, ['#f08c4c', '#fcf4e8', '#f0d050', '#e86c7c'][i]!); p.dot(x + f * 2, y + b, ['#f08c4c', '#fcf4e8', '#f0d050', '#e86c7c'][i]!); } p.rect(18, 21, 38, 4, dark); person(p, 11, 32, who, { way: 'right', on: [[19, 15], null] });
  } else if (kind === 8) { // a birthday starts at midnight
    const clap = b * 2, one = person(p, 12, 33, who, { way: 'right', sit: 7, eyes: 'happy', on: [[20, 17 - clap], [21, 17 + clap]], late: true }), two = person(p, 45, 33, tenant(id + 40, kind, lamp), { way: 'left', sit: 7, eyes: 'happy', on: [[37, 17 - clap], [36, 17 + clap]], late: true }); p.rect(17, 20, 23, 2, '#fcf4e8'); p.rect(19, 22, 2, 3, dark); p.rect(36, 22, 2, 3, dark); p.rect(23, 15, 11, 5, '#fcf4e8'); p.rect(23, 17, 11, 1, '#e86c7c'); for (let i = 0; i < 4; i++) { p.rect(24 + i * 3, 13, 1, 2, '#5c9cc0'); p.dot(24 + i * 3, 11 + ((b + i) & 1), '#fff0a0'); } one.arms(); two.arms();
  } else { // looks for one star
    p.rect(3, 7, 13, 12, '#1c2450'); for (let i = 0; i < 7; i++) p.dot(4 + hash(i, 1) * 11, 8 + hash(i, 2) * 10, '#f0e8c0'); const { arms } = person(p, 21, 32, who, { way: 'right', lean: 1, on: [[30, 15], null], late: true }); p.path([[28, 14], [44, 6]], '#8c94b8', 3); p.path([[41, 7], [46, 5]], '#d8dcf0', 4); arms(); p.path([[36, 12], [31, 25]], dark); p.path([[36, 12], [36, 25]], dark); p.path([[36, 12], [42, 25]], dark); if (slow) { p.dot(52, 4, '#fffbe8'); p.rect(51, 5, 3, 1, '#fffbe8'); p.dot(52, 6, '#fffbe8'); }
  }
}
/** The same room when its people sleep: cold glass, the curtain, and what still blinks. */
function sleeping(p: Hand, id: number, t: number) {
  const w = 10 + Math.floor(hash(id, 103, id * 3) * 22), left = hash(id, 104, id * 7) < 0.5, x0 = left ? 0 : GW - w; p.rect(0, 0, GW, GH, '#0d1030'); p.rect(0, 0, GW, 4, '#090a20'); p.path([[left ? 48 : 12, 2], [left ? 38 : 2, 22]], '#1c2558', 3); p.path([[left ? 52 : 17, 5], [left ? 45 : 9, 20]], '#1c2558');
  for (let i = 0; i < w; i++) p.rect(x0 + i, 0, 1, 24 - ((i >> 1) & 1), i % 4 === 0 ? '#12112e' : i % 4 === 1 ? '#27245a' : '#1d1b46');
  const o = Math.floor(hash(id, 105, id * 11) * 7), x = left ? 40 : 12; if (o === 0) { p.rect(x, 13, 7, 12, '#0a0a1c'); p.dot(x + 1, 15, turn(t, 3, 1, id) ? '#5cb08c' : '#1c3c3c'); } else if (o === 1) { p.rect(x, 18, 6, 6, '#241c40'); p.path([[x + 3, 18], [x, 11]], '#1c3c48'); p.path([[x + 3, 18], [x + 6, 10]], '#1c3c48'); p.path([[x + 2, 18], [x + 3, 8]], '#1c3c48'); } else if (o === 2) { p.rect(x - 2, 17, 9, 7, '#080818'); p.rect(x - 5, 14, 6, 6, '#080818'); p.rect(x - 5, 12, 2, 2, '#080818'); p.dot(x, 13, '#080818'); p.path([[x + 6, 20], [x + 10, 17 - turn(t, 2, 1, id)]], '#080818'); } else if (o === 3) p.rect(x, 9, 8, 5, turn(t, 2, 1, id) ? '#3c8c74' : '#24504c');
}

// ---- her flat -----------------------------------------------------------------------------------------------------------
const REST: Arm = [0, 6, 4], QUILT_INK = '#4c64b4';
/** The ten ways in which she does not sleep, from the lowest of her windows to the highest. In each hold of the camera
 *  she changes one thing. */
const AWAKE: readonly ((p: Hand, t: number) => void)[] = [
  // on her back, and the piano is not in her window. She shuts her eyes, and opens them again
  (p, t) => { bed(p); rin(p, { lie: 3, eyes: t > bar(15) && t < bar(15, 3) ? 'shut' : 'open', arms: [REST, [10, 20, 6]] }, 47, 33, MOONLIT); heap(p, 48, 78, 10 + p.beat(2, 0.9)); },
  // the other way round, and it does not help
  (p) => { bed(p, false); cushion(p, 68, 29); rin(p, { lie: 1, eyes: 'squeeze', mouth: 'frown', arms: [[10, 20, 6], REST] }, 47, 33, MOONLIT); heap(p, 17, 46, 10 + p.beat(2, 0.9)); },
  // she sits in the blanket as in a tent, and only her face looks out
  (p) => {
    bed(p, false); cushion(p, 68, 29); rin(p, { seat: 0, mouth: 'small' }, 46, 34, MOONLIT);
    for (let y = 10; y < 36; y++) { const u = (y - 10) / 25, out = Math.round(9 + 18 * u ** 0.6), hole = y < 25 ? 9 : Math.max(0, 9 - (y - 24) * 3); for (const s of [-1, 1]) { const a = s < 0 ? 46 - out : 46 + hole, w = out - hole; p.rect(a, y, w, 1, QUILT_INK); p.rect(s < 0 ? a : a + w - 1, y, 1, 1, NAVY); if (y % 6 < 2) p.rect(a + 3, y, 3, 1, '#6c84d0'); if (hole) p.rect(s < 0 ? a + w - 1 : a, y, 1, 1, '#8ca0e4'); } }
  },
  // the pillow is over her head. Her feet kick the bed, and before the response she presses the pillow down
  (p, t) => {
    bed(p, false); heap(p, 64, 77, 6); const hit = t >= bar(17, 3) ? 1 : 0, k = swap(2, 1.4, t); rin(p, { lie: 3, eyes: 'squeeze', mouth: 'frown', arms: [REST, [30, 20, 6]], legs: [[k ? 0 : 30, k ? 0 : 60, 'hang'], [k ? 30 : 0, k ? 60 : 0, 'hang']] }, 47, 33, MOONLIT);
    const y = 11 + hit, c = MOONLIT; p.poly([[22, y + 2], [43, y], [44, y + 11], [23, y + 12]], NAVY); p.rect(21, y + 3, 24, 7, NAVY); p.poly([[23, y + 3], [42, y + 1], [43, y + 10], [24, y + 11]], '#dce4fc'); p.rect(24, y + 8, 19, 2, '#a4b4e4'); p.rect(28, y + 4, 5, 1, '#a4b4e4'); p.path([[45, 23], [43, 17 + hit], [37, 14 + hit]], c.o!, 4); p.path([[45, 23], [43, 17 + hit], [37, 14 + hit]], c.g!, 2); p.rect(34, 13 + hit, 3, 3, c.s!); p.rect(37, 13 + hit, 1, 3, c.y!);
    if (hit && t < bar(18)) { p.line(18, 14, 15, 11, '#ccd8f8'); p.line(26, 9, 25, 5, '#ccd8f8'); p.line(48, 12, 51, 9, '#ccd8f8'); }
  },
  // she stands and stretches, with a yawn
  (p) => { bed(p); heap(p, 34, 77, 6); rin(p, { arms: [[168, 12, 14], [168, 12, 14]], eyes: 'shut', mouth: 'o' }, 45, 45, MOONLIT); },
  // she sits with the pillow in her arms, and her head goes down on it
  (p, t) => { bed(p, false); heap(p, 58, 77, 10); heap(p, 20, 34, 7); const low = t >= bar(18, 3.5); rin(p, { seat: 0, eyes: low ? 'shut' : 'half', nod: low ? 1 : 0, sink: low ? 1 : 0, mouth: 'small' }, 46, 34, MOONLIT); cushion(p, 46, 28 + (low ? 1 : 0)); for (const x of [38, 53]) p.rect(x, 26, 3, 3, MOONLIT.s!); },
  // upside down: her head is on the bed, and her feet walk on the wall. One blink
  (p, t) => { bed(p, false); cushion(p, 65, 29); heap(p, 17, 29, 5); const k = swap(2, 1.4, t), a: Leg = [34, 62, 'flat'], b: Leg = [64, 112, 'hang'], rows = pixelRin({ legs: k ? [a, b] : [b, a], arms: [[0, 20, 62], [0, 20, 62]], eyes: t > 26.74 && t < 26.92 ? 'shut' : 'open', mouth: 'small' }).filter((r) => /[^.]/.test(r)).reverse(); p.spr(rows, MOONLIT, 45, 36); },
  // warm milk, for the third time tonight
  (p) => { bed(p); heap(p, 34, 77, 6); rin(p, { eyes: 'down', mouth: 'smile', reach: [[4, 6, 3], [4, 6, 3]] }, 45, 45, MOONLIT); p.box(41, 27, 9, 8, NAVY, '#e8705c', '#fff8f0'); p.rect(50, 29, 2, 1, '#e8705c'); p.rect(51, 30, 1, 2, '#e8705c'); p.rect(50, 32, 2, 1, '#e8705c'); for (const x of [40, 48]) p.rect(x, 31, 3, 2, MOONLIT.s!); },
  // she has folded her letter to a paper plane (_sleep-plane-model.ts)
  (p) => { bed(p, false); cushion(p, 27, 29); heap(p, 58, 77, 8); rin(p, { seat: 0, eyes: 'left', mouth: 'smile', reach: [[5, 6, 3], [5, 6, 3]] }, 47, 34, MOONLIT); const y = 25 - p.beat(2, 2); model(p, 51, y + 6, 0.9, [1, 0.35, 0.15], 0.3); },
  // she stands in front of her calendar, and lifts her head to it
  (p, t) => { bed(p); heap(p, 46, 77, 5); rin(p, { way: 2, nod: t < bar(21, 2) ? 0 : -1, eyes: 'open', sink: Math.floor(t * 1.4) & 1, arms: [REST, REST] }, 23, 45, MOONLIT); },
];

// ---- the view -------------------------------------------------------------------------------------------------------------
/** The top of her flat on the page, and the height of a page: her flat and three floors over it. Floor `k` counts down
 *  from the upper floor of her first flat. */
const TOP = 54, PAGE = 5 * MH;
/** The camera goes up one page and lands on each of these. The piano has phrases of two bars, a call and a response. The
 *  call starts on its bar (17, 19, 21). The first chord of the response comes half a beat before its bar, and its second
 *  half starts on the third beat. The last phrase (bars 21 and 22) has no steps: the view goes into her room. */
const STEPS: readonly number[] = [bar(15, 4.5), bar(16, 3), bar(17), bar(17, 4.5), bar(18, 3), bar(19), bar(19, 4.5), bar(20, 3), bar(21)], LAST = STEPS.length;
interface Key { at: number; len: number; k: number; col: number }
/** Each note of the piano, and its flat on the page that shows then. The notes stop when the view is so near that a lit
 *  neighbour would fill the edge of the picture. The lowest note is on the lowest floor, and the whole hand walks along the building with the chords. A bass note alone walks along the lowest floor. */
const KEYS: readonly Key[] = (() => {
  const walk = [0, 1, 3, 2, 4, 3, 1, 0, 2, 4], low = [33, 56, 61, 64, 68], out: Key[] = []; let hand = 0;
  chords('piano', PIANO - 0.03, bar(21, 4.5) + 0.02).forEach((c, n) => {
    const page = countUpTo(STEPS, c.at + 0.02);
    const notes = [...c.notes].sort((a, b) => a.midi - b.midi), five = notes.length === 5, step = walk[hand % 10]!;
    notes.forEach((m, v) => { const k = five ? 2 - v : 2, col = (((five ? step + v * 2 + Math.round((m.midi - low[v]!) / 2) : n + m.midi) % 5) + 5) % 5; out.push({ at: c.at, len: m.len, k: k - 5 * page, col: col === 2 && (k === 0 || k === 1) ? (hand & 1 ? 3 : 1) : col }); });
    if (five) hand++;
  });
  return out;
})();
/** If the lamp of a flat is on (0 or 1), and `pop`, the white of its first moment. The piano of this part is a cut sample:
 *  each note starts at once and stops dead, with no tail. So a lamp is on for exactly the length of its note, and nothing
 *  fades. The chord on which the camera lands lights the new page. */
function lampOf(k: number, col: number, t: number): { on: number; pop: number } {
  let on = 0, pop = 0; for (const r of KEYS) { const s = t - r.at + 0.004; if (r.k !== k || r.col !== col || s < 0 || s >= r.len) continue; on = 1; pop = Math.max(pop, 1 - ramp(s, 0.02, 0.08)); }
  return { on, pop };
}
/** One step of the camera that lands at `at`, in dots: a small dip first, then faster and faster up to the beat, a little
 *  too far, and back on a spring. */
function climb(t: number, at: number): number {
  const u = (t - at) / 0.3 + 1; if (u <= 0) return 0; if (u < 1) return PAGE * u * u * (2.1 * u - 1.1);
  const s = t - at; return PAGE + (s < 0.36 ? 11 * Math.exp(-s * 13) * Math.sin(s * 26) : 0);
}
const cameraAt = (t: number) => Math.round(STEPS.reduce((s, at) => s + climb(t, at), 0));
/** One flat with its balcony, its upper left corner at (x, y). `on` is its lamp, and `pop` how white it is. */
function flat(p: Hand, x: number, y: number, id: number, on: number, pop: number, lamp: string, t: number) {
  const near = mix('#34336a', lamp, 0.75 * on), c = (a: string) => mix(a, '#14132c', 0.6 - on * 0.4); p.rect(x + 3, y + 1, GW + 2, GH + 2, mix('#0c0b1c', near, on ? 0.5 : 0));
  p.within(x + 4, y + 2, GW, GH, () => { if (!on) return sleeping(p, id, t); room(p, id, lamp, t); if (pop > 0) shade(p, 0, 0, GW, GH, CREAM, 0.6 * pop); });
  if (!on) p.rect(x + 31, y + 2, 1, GH, '#1b1a3c');
  p.rect(x + 2, y + 23, 60, 1, near); for (let i = 0; i < 15; i++) p.rect(x + 3 + i * 4, y + 24, 1, 6, mix('#201f48', near, on * 0.55)); p.rect(x, y + 30, MW, 3, mix('#2c2b58', near, on * 0.6)); p.rect(x, y + 30, MW, 1, near); p.rect(x, y + 33, MW, 1, '#0a0918');
  // the things that have no place inside
  const o = Math.floor(hash(id, 113, id * 5) * 7);
  if (o === 0) { p.rect(x + 44, y + 19, 15, 11, c('#a8a8c4')); p.rect(x + 46, y + 21, 8, 8, c('#3c3a64')); const a = held(t, 8) * 7; p.line(x + 50 - Math.cos(a) * 3, y + 25 - Math.sin(a) * 3, x + 50 + Math.cos(a) * 3, y + 25 + Math.sin(a) * 3, c('#c8c8dc')); }
  else if (o === 1) for (let i = 0; i < 3; i++) { p.rect(x + 5 + i * 7, y + 25, 5, 5, c('#b0604c')); p.path([[x + 7 + i * 7, y + 25], [x + 6 + i * 7 + turn(t, 2, 1.5, id + i), y + 20 - (i & 1) * 2]], c('#5c9c64'), 2); }
  else if (o === 2) { const w = turn(t, 2, 1.5, id); p.rect(x + 8, y + 22, 17, 9 + w, c('#a85c78')); p.rect(x + 11, y + 22, 2, 9 + w, c('#e8b0b8')); p.rect(x + 19, y + 22, 2, 9 + w, c('#e8b0b8')); }
  else if (o === 3) { for (const i of [44, 54]) ring(p, x + i, y + 27, 3, c('#7ca0b0')); p.path([[x + 44, y + 27], [x + 48, y + 22], [x + 54, y + 27], [x + 49, y + 27], [x + 47, y + 21]], c('#d86c5c')); }
  else if (o === 4) { p.rect(x + 49, y + 18, 8, 12, c('#6c8c9c')); p.rect(x + 49, y + 18, 8, 2, c('#a8c0c8')); p.path([[x + 5, y + 30], [x + 8, y + 17]], c('#c89858')); p.rect(x + 3, y + 26, 4, 4, c('#d8b070')); }
}
// ---- the drums on her calendar ------------------------------------------------------------------------------------------
/** The picture of the calendar is blank, and the drums play it, until they switch the city on in the break. It is a very
 *  small city: the kick is the shops, the snare is the houses, and the hats are the stars (`starsAt`). */
const SHOWS = fillNear(bar(22)).lights[0]!, KICKS = struck('kick', bar(14), SHOWS - 0.02), SNARES = struck('snare', bar(14), SHOWS - 0.02), HATS = strokes('hat', bar(14), SHOWS - 0.02), OPEN = struck('openHat', bar(14), SHOWS - 0.02);
const BLANK = abgr('#10122c'), SHOPS = ['#ffb84c', '#ffe48c'].map(abgr), HOUSES = ['#ff8cb0', '#c878d8'].map(abgr), STAR = ['#f4f8ff', '#90a8ec', '#5064b0'].map(abgr), HIGH = [3, 4, 2, 3, 2, 4, 3, 2, 3, 4, 2, 3, 2];
/** The three groups of stars, as dots of the picture (13 in a row). */
const STARS = [[1, 18, 8, 24], [16, 5, 22, 11], [3, 14, 20, 10]] as const;
/** The stars at `t`, as dots with their colour. The composer wrote five kinds of hat. A strong one (on the beat) lights four
 *  white stars, a medium one three blue stars, and a soft one two dim stars. The four quick ones on beat 4 of each second
 *  bar are a shooting star, and the open hat lights all the stars and rings longer. */
function starsAt(t: number): ReadonlyMap<number, number> {
  const out = new Map<number, number>(); if (OPEN.some((at) => t >= at - 0.004 && t < at + 0.176)) { for (const i of STARS.flat()) out.set(i, STAR[0]!); return out; }
  const n = HATS.findLastIndex((h) => t >= h.at - 0.004), h = HATS[n]; if (!h) return out;
  const s = t - h.at + 0.004, step = runAt(HATS, n);
  if (step >= 0) { if (s < 0.08) for (let q = Math.max(0, step - 1); q <= step; q++) for (let e = 0; e < 3; e++) out.set((q >> 1) * 13 + 11 - q * 3 + e, STAR[Math.min(2, e + (step - q))]!); return out; }
  if (s < 0.065) { const kind = h.v > 0.7 ? 0 : h.v > 0.5 ? 1 : 2; for (const i of STARS[n % 3]!.slice(0, 4 - kind)) out.set(i, STAR[kind]!); } return out;
}
function padsAt(t: number): Pads | null {
  if (t >= SHOWS - 0.004) return null;
  /** A hit is on for 0.11 s. Then it is cut off. */
  const on = (hits: readonly number[]) => hits.some((at) => t >= at - 0.004 && t < at + 0.106), kick = on(KICKS), snare = on(SNARES), stars = starsAt(t);
  return { dots: Array.from({ length: 91 }, (_, i) => { const x = i % 13, y = Math.floor(i / 13); return y > 4 ? (kick ? SHOPS[(x + y) & 1]! : BLANK) : y >= HIGH[x]! && snare ? HOUSES[x & 1]! : stars.get(i) ?? BLANK; }), light: t < bar(22) ? (kick ? '#e89848' : snare ? '#c060a0' : null) : null };
}
/** Her flat: two floors high, with one large window and the moon in it. `n` is the page. Each page is one night later: when
 *  the camera lands, one more day of her calendar gets a cross, up to the 18th. Her boots hop. */
function hers(p: Hand, y: number, n: number, t: number, pads: Pads | null) {
  const x = 2 * MW; p.rect(x, y, MW, 72, '#24234e'); p.rect(x, y, MW, 3, '#3a3a78'); p.rect(x, y + 3, MW, 1, NIGHT.line); p.rect(x + 1, y + 6, 62, 46, NIGHT.line); p.rect(x + 1, y + 7, 62, 44, '#5c64ac');
  p.within(x + 2, y + 8, 60, 42, () => p.within(-14, 0, 80, 42, () => { const s = n ? t - STEPS[n - 1]! - 0.06 : 9; herRoom(p, t, s < 0 ? 8 + n : 9 + n, s, n === LAST ? crossesAt(t) : [], pads); AWAKE[n]!(p, t); glare(p); }));
  p.rect(x + 1, y + 53, 62, 2, '#8480c4'); for (let i = 0; i < 16; i++) p.rect(x + 2 + i * 4, y + 55, 1, 11, '#4c4a90'); p.rect(x, y + 66, MW, 4, '#3a3a78'); p.rect(x, y + 66, MW, 1, '#7c84d0'); p.rect(x, y + 70, MW, 2, '#0a0918');
  const land = n ? t - STEPS[n - 1]! : -1; for (const [a, late] of [[47, 0], [54, 0.05]] as const) { const u = ramp(land, late, late + 0.2), Y = y - Math.round(Math.sin(u * Math.PI) * 5); p.rect(x + a, Y + 60, 3, 5, '#d8a84c'); p.rect(x + a, Y + 64, 5, 2, '#d8a84c'); p.rect(x + a, Y + 60, 3, 1, '#f0d088'); }
}
/** The colours of the light that falls out of the picture, one more for each hit that switches the city on. */
const SPILL = ['#8c94e0', '#c878b8', '#ffa85c', '#e87c9c', '#ffd080'] as const;
const lights = new DotLights(W, H);
/** 0:19.6 to 0:32.0, all in one view, until it goes in. */
function view(k: Kit, t: number) {
  const p = k.page, pads = padsAt(t); p.t = t;
  const cam = cameraAt(t), speed = cam - cameraAt(t - 1 / 60);
  p.fill('#15143a'); for (let j = -1; j < 46; j++) { const row = j - Math.floor(cam / 4); for (let i = 0; i < 28; i++) if (hash(i, row, 111) < 0.4) p.rect(i * 12 + (row & 1) * 6 - 6, j * 4 + (((cam % 4) + 4) % 4), 11, 1, '#1b1a46'); }
  const all: { x: number; y: number; id: number; on: number; pop: number; lamp: string }[] = [], first = -Math.ceil((cam + TOP) / MH) - 1;
  for (let row = first; row * MH + TOP + cam < H; row++) for (let col = 0; col < 5; col++) { const at = ((row % 5) + 5) % 5; if (col === 2 && at < 2) continue; const id = (40 - row) * 5 + col, { on, pop } = lampOf(row, col, t); all.push({ x: col * MW, y: TOP + row * MH + cam, id, on, pop, lamp: pickOf(LAMPS, hash(id, 100)) }); }
  for (const { x, y, id } of all) { if (hash(id, 112) < 0.5) { p.rect(x - 1, y - 2, 2, MH + 2, '#3a3a78'); p.rect(x + 1, y - 2, 1, MH + 2, '#0c0b1c'); p.rect(x - 2, y + 9, 5, 2, '#4a4884'); } }
  for (const a of all) flat(p, a.x, a.y, a.id, a.on, a.pop, a.lamp, t);
  // the light of the windows falls on the dark house round them, and not into a room that has its own
  const goes = t > LEAVES, windows = Array.from({ length: LAST + 1 }, (_, n) => TOP - n * PAGE + cam).filter((y) => y < H && y > -72); lights.start(p);
  for (const y of windows) lights.add(W / 2, y + 30, 62, '#5468c8', 0.34, 0.9); for (const { x, y, on, lamp } of all) if (on) lights.add(x + 32, y + 16, 60, lamp, 0.5, 0.7);
  for (const { x, y, on } of all) if (on) lights.shut([x + 4, y + 2, GW, GH]);
  for (let n = 0; n <= LAST; n++) { const y = TOP - n * PAGE + cam; if (y < H && y > -72) hers(p, y, n, t, pads); }
  // at full speed the walls, her window and the lamps that are still on leave hard lines of light over them
  if (speed > 9) {
    const line = (x: number, y: number, n: number, c: string) => { const len = Math.round(speed * (0.5 + 1.1 * hash(x, n, 131))); p.rect(x, y - len, 1, len, c); };
    for (let i = 0; i < 26; i++) line(Math.floor(hash(i, 132) * W), ((Math.floor(hash(i, 133) * 260) + cam) % 260), i, '#4a4884');
    for (let n = 0; n <= LAST; n++) { const y = TOP - n * PAGE + cam; if (y < H + 60 && y > -72) for (let i = 0; i < 16; i++) line(2 * MW + 2 + Math.floor(hash(i, n, 134) * 60), y + 8 + Math.floor(hash(i, n, 135) * 40), i, i % 3 ? '#5c70c8' : '#a4b4e4'); }
    for (const a of all) if (a.on) for (let i = 0; i < 8; i++) line(a.x + 4 + Math.floor(hash(i, a.id, 136) * GW), a.y + 3, i, a.lamp);
  }
  // a white cat goes one balcony further on two beats, and then it sits on hers
  const hits = [bar(14, 4), bar(15, 3)].filter((at) => t >= at - 0.004), n = hits.length, u = n ? clamp01((held(t, 24) - hits[n - 1]!) / 0.3) : 1, spot = [32, 90, 146] as const, x = Math.round(n ? spot[n - 1]! + (spot[n]! - spot[n - 1]!) * u : spot[0]), y = TOP + 66 + cam - Math.round(Math.sin(u * Math.PI) * 14), air = n > 0 && u < 1, cat = '#f4ecdc';
  if (air) { p.rect(x - 5, y - 6, 10, 4, cat); p.rect(x + 4, y - 9, 5, 5, cat); p.dot(x + 4, y - 10, cat); p.dot(x + 8, y - 10, cat); p.path([[x - 5, y - 6], [x - 10, y - 8]], cat); p.path([[x + 4, y - 3], [x + 8, y - 1]], cat); p.path([[x - 4, y - 3], [x - 8, y]], cat); }
  else { p.rect(x - 4, y - 6, 7, 6, cat); p.rect(x, y - 11, 6, 6, cat); p.rect(x, y - 13, 2, 2, cat); p.rect(x + 4, y - 13, 2, 2, cat); p.dot(x + 2, y - 9, '#38283c'); p.dot(x + 5, y - 9, '#38283c'); p.path([[x - 4, y - 1], [x - 8, y - 2], [x - 9, y - 6 - turn(t, 2, 2) * 2]], cat); }
  // in her room the drums on the calendar light the wall, and later the city does
  const { paper, picture } = ON_WALL, inside = 2 * MW + 2, left = inside - 14, on = lightsOn(t, fillNear(bar(22)));
  for (const top of windows) {
    const y = top + 8, glass: DotBox = [inside, y, 60, 42], cx = left + picture.x + picture.w / 2; lights.room(p, glass); lights.shut([left + paper.x, y + paper.y, paper.w, paper.h]);
    if (pads?.light) lights.add(cx, y + 8, 25, pads.light, 0.95, 0.9, glass); for (let i = 0; i < on; i++) lights.add(cx, y + picture.y + 4, 13 + i * 2.5, SPILL[i]!, 0.3, 0.85, glass);
  }
  // when the view goes in, the GPU puts the light on, in the dots of the screen
  if (goes) lights.give(p, halo); else lights.fall(p);
  // the title is still over it. Its flats go out round her window and the first flats that light up
  const near = KEYS.filter((r) => r.at < PIANO + 0.1).map((r) => [r.col * MW + 32, TOP + r.k * MH + 16] as const); near.push([W / 2, 90]);
  if (t < PIANO + 0.8) k.wall = wallAt(t, near);
  // into her room, and into the picture on her wall
  if (goes) { k.zoom = zoomAt(t); if (!pads) city(k, k.b, t); }
}

export const PLAYED: readonly Shot<Kit>[] = [{ at: PIANO, name: 'the piano and her window', draw: (k, q) => view(k, q.t) }];
