// "Sleep", 4:33.45 to 4:35.7: the way out of her room (the director: improve the transition from pre-chorus 3 to chorus 3). Her room, her door and the gallery of the
// house are one place, so there is no cover and no cut: the two run, the view goes with them through the wall, and the wave takes the room behind them.
//   273.45  the cymbal of the cry: the first crack, and they run. Each of the next three snares is another crack
//   274.18  the crash: the window bursts, the door flies open, and the wave comes in
//   274.41  they are through the door
// The camera is `camOf` in _sleep-run-way.ts, and the room is in _sleep-quiet.ts.
import { abgr, blend } from '@pve/engine/dotpage';
import { H, W, ramp, soft, type Hand, type Kit } from './_sleep-kit';
import { cryFlies, gush, pieces } from './_sleep-crack';
import { drawGallery } from './_sleep-run-set';
import { CRASH, DOOR_X, FLEES, camOf } from './_sleep-run-way';
import { dry } from './_sleep-run-barrel';
import { drawFoam, drawSurf, drawWave } from './_sleep-run-wave';

/** The page place of the outer side of her wall. */
const wallAt = (t: number) => DOOR_X - camOf(t);
/** True while a part of the room is on the page. */
export const inRoom = (t: number) => t < 276 && wallAt(t) > 0;
/** The floor of the room is some dots lower than that of the gallery, so the view goes down with them. */
const FEET = 7, lowAt = (t: number) => Math.round(FEET * soft(ramp(t, FLEES, CRASH)));
/** The rows of the door, how thick the wall is, and how wide the door is. */
const TOP = 86, SILL = 141, THICK = 6, LEAF = 18;

/** Puts the picture of the room on the page, with its wall cut open and the door in it. */
function put(p: Hand, room: Uint32Array, t: number) {
  const wall = wallAt(t), dx = wall - W, low = lowAt(t), d = p.dots;
  for (let y = 0; y < H; y++) { const from = y + low < H ? y + low : 2 * H - 1 - y - low, x0 = Math.max(0, dx), x1 = Math.min(W, wall); if (x1 > x0) d.set(room.subarray(from * W + x0 - dx, from * W + x1 - dx), y * W + x0); }
  if (wall >= W) return;
  const down = FEET - low, part = (y: number, h: number) => { p.rect(wall - THICK, y, THICK, h, '#23234e'); p.rect(wall - THICK + 1, y, THICK - 2, h, '#6c6aac'); p.rect(wall - THICK + 1, y, 1, h, '#a09cd8'); }; part(0, TOP + down); part(SILL + down, H); p.rect(wall - THICK, TOP + down - 2, THICK, 2, '#23234e'); p.rect(wall - THICK, SILL + down, THICK, 1, '#c0bcf0');
  // the opening in the wall: we see its far side
  const y = TOP + down, h = SILL - TOP; p.rect(wall - THICK, y, THICK, h, '#3a3870'); p.rect(wall - THICK, y, 1, h, '#23234e'); p.rect(wall - 1, y, 1, h, '#23234e'); p.rect(wall - THICK + 1, y + h - 1, THICK - 2, 1, '#6c6aac');
  // the door. It is in the wall, so while it is shut we see only its edge. On the crash the water throws it open: it swings out on its hinge at the far side, hits the wall of the gallery, and
  // comes back a little. Its free side is nearer to us on the way, so it is taller there
  const s = t - CRASH + 0.03, turn = s <= 0 ? 0 : s < 0.1 ? (s / 0.1) ** 1.6 : 1 - 0.16 * Math.exp(-(s - 0.1) * 9) * Math.abs(Math.sin((s - 0.1) * 17)), a = (turn * Math.PI) / 2, wide = Math.round(LEAF * Math.sin(a)), near = 5 * Math.cos(a);
  if (wide < 3) { p.rect(wall - THICK + 1, y, THICK - 2, h, '#5c3050'); p.rect(wall - THICK + 1, y, 1, h, '#94506c'); p.rect(wall - 2, y + 27, 3, 3, '#ffe8a0'); return; }
  const [F, L, D] = ['#94506c', '#c47c90', '#5c3050']; for (let q = 0; q < wide; q++) {
    const u = (q + 0.5) / wide, X = wall + q, up = Math.round(near * u), top = y - up, tall = h + Math.round(near * u * 0.6) + up, at = (v: number) => top + Math.round((v / 55) * tall), frame = u < 0.12 || u > 0.88, end = q === 0 || q === wide - 1;
    p.rect(X, top, 1, tall, end ? '#23234e' : F); if (end) continue; p.rect(X, top, 1, 1, '#23234e'); p.rect(X, top + 1, 1, 1, L); if (!frame) for (const [from, to] of [[5, 25], [30, 49]] as const) { p.rect(X, at(from), 1, at(to) - at(from), D); p.rect(X, at(to), 1, 1, L); }
    if (u > 0.8 && u < 0.92) p.rect(X, at(26), 1, 4, '#ffe8a0');
  }
}
/** The water of the room runs out of the door and along the gallery, before the wave gets there. */
function runsOut(p: Hand, t: number) {
  const s = t - CRASH, wall = wallAt(t), long = 110 * soft(ramp(s, 0.02, 0.6)), deep = abgr('#2c68b8'); if (s < 0 || long < 2) return;
  for (let i = 0; i < long; i++) { const x = wall - THICK + i, u = i / long, high = Math.round((13 * (1 - u) ** 0.8 + 1) * (1 - ramp(s, 0.7, 1.4)) + Math.sin(x * 0.35 - t * 16) * 0.9); if (x < 0 || x >= W) continue; for (let y = SILL - high; y < SILL; y++) p.dots[y * W + x] = y === SILL - high || u > 0.93 ? abgr('#ffffff') : blend(p.dots[y * W + x]!, deep, y < SILL - high + 3 ? 16 : 23); }
}
const before = new Uint32Array(W * H), DEEP = abgr('#1c54a8');
/** What `draw` paints stands in the water of the room as long as it is in the room: she has it up to her knees. */
export function wades(p: Hand, t: number, draw: () => void) {
  if (!inRoom(t)) { draw(); return; } const wall = Math.min(W, wallAt(t) - THICK), top = SILL - 16; before.set(p.dots); draw(); for (let y = top; y < H; y++) for (let x = 0; x < wall; x++) { const i = y * W + x; if (p.dots[i] !== before[i]) p.dots[i] = blend(p.dots[i]!, DEEP, 15); }
}
/** Where the room is on the page: a place (x, y) of the room is at (x + ox, y - FEET). */
const roomAt = (t: number) => wallAt(t) - W;
/** What flies out of the window on the crash: the glass and the cry. All of it has left the picture before the time is over. Draw it over the wave. */
export function bursts(k: Kit, p: Hand, t: number) { if (t > CRASH + 2.2) return; pieces(p, t, roomAt(t), -FEET); cryFlies(k, p, t, roomAt(t), -FEET); }

const picture = new Uint32Array(W * H);
/** Before the crash. The page has the room from its own view, and gets the view that goes with them. */
export function leaves(k: Kit, p: Hand, t: number) {
  if (t < FLEES) return; picture.set(p.dots); const down = FEET - lowAt(t);
  if (wallAt(t) < W) { drawGallery(k, p, t); drawSurf(p, t); if (down) p.dots.copyWithin(down * W, 0, (H - down) * W); } put(p, picture, t); dry(); drawWave(p, t); drawFoam(p, t);
}
/** After the crash: what is left of the room, over the gallery and behind the wave. The water comes through the frame of the window. */
export function behindThem(p: Hand, room: Uint32Array, t: number) {
  if (!inRoom(t)) return; picture.set(room); put(p, picture, t); gush(p, t, roomAt(t), -FEET); runsOut(p, t);
}
