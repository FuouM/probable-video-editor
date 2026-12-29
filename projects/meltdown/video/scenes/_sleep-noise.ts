// "Sleep", 3:06.0 to 3:54.2, the bridge: the noise. It is one long shot that goes back all the time (the director), and each level is a picture in the next:
//   186.0   the clock: we still look through the telescope of _sleep-drift-moon.ts at the moon, and the clock is its other side. Line 36 is on its face
//   193.45  the studio: the wall is the back of the set of a TV show. The host is a sheep, and line 37 is in the lamps of its desk
//   198.55  the television: the studio is the picture in its glass. Somebody whom we do not see writes line 38 in the sand
//   201.45  the beach: many televisions, and some that still float. The inner self sits between them in the dark, and Rin sits on the sand
//   207.27  they all laugh, and line 39 comes out of them in bubbles
//   210.91  "allegro": all programmes go. The televisions are one screen, and one wave goes through all of them
//   212     the wave is a wind. It pushes Rin away from the inner self. She goes one step on each heavy snare, and slides back
//   222.55  the two do not get smaller any more, and only the televisions do
//   233.45  her last step: she holds out her hand. The crash cuts it dead at 234.18, and one warm dot stays
// The steps back are in STEPS of _sleep-bridge-view.ts, and the GPU puts the levels together there.
import { drift } from './_sleep-drift';
import { beachPage, nearPage, opened, sandFar, sandWords, setsPage, warmBeach } from './_sleep-bridge-beach';
import { clockPage, farLabel, labelPage, studioPage, studioSize } from './_sleep-bridge-studio';
import { AGAIN, BEACH, CRASH, CUT, FROM, FUZZ, HOST, LAUGHS, Nest, OFF, TO_BEACH, TO_SET, clockIn, inside, lowAt, seenAt, viewAt } from './_sleep-bridge-view';
import { ember, forks, lampAt, wind, words } from './_sleep-bridge-wind';
import { H, W, held, type Hand, type Kit } from './_sleep-kit';
import type { Part } from './_sleep-stage';
import type { SceneCtx } from '@pve/engine/scene';

/** Two clips can have this part at the same time: the last one that goes takes the pages with it. */
let nest: Nest | null = null, users = 0;
/** The levels at `t`. Each page is drawn only while it can be seen. The studio is drawn 24 times a second when it is far. */
function levels(k: Kit, p: Hand, t: number, to: Nest) {
  const v = viewAt(t), last = t >= AGAIN, drawn = { clock: clockIn(t) > 0, /** (before this, the near wall of the clock fills the picture) */ studio: t > HOST - 0.4 && t < TO_SET + FUZZ, /** (it makes its room some frames before one sees it) */ sizes: [t > TO_SET - 0.25 && t < TO_BEACH + FUZZ, t > TO_BEACH - 0.3 && t < 210.7], near: t < TO_BEACH + FUZZ && !inside(v), beach: t >= TO_BEACH - FUZZ, sets: !inside(v), words: t > 198 && t < LAUGHS + 0.3, label: t > TO_SET - FUZZ && t < TO_BEACH + FUZZ };
  if (drawn.label) labelPage(k, to.label, t); if (t > TO_BEACH - FUZZ && t < 210.7) farLabel(k, to.label2, t); if (t >= TO_BEACH && t < LAUGHS + 0.3) sandFar(k, to.words2, t);
  if (drawn.words) sandWords(k, to.words, t);
  drawn.sizes.forEach((on, i) => { if (on) studioSize(k, to.sizes[i]!, held(t, 24), i); });
  if (drawn.clock) clockPage(k, to.clock, t); if (drawn.studio) studioPage(k, to.studio, v.w > 60 ? held(t, 24) : t); if (drawn.near) nearPage(k, to.near, t, (q, ox, oy) => wind(k, q, t, ox, oy, (a, b) => [ox + a, oy + b]));
  if (drawn.beach) { const w = v.w / 2 + 2, h = (v.w * H) / W / 2 + 2, x = v.x - BEACH.x, y = v.y - BEACH.y; beachPage(k, to.beach, t, [x - w, y - h, x + w, y + h], (q, ox, oy) => { forks(q, t, ox, oy); if (!last) wind(k, q, t, ox, oy, (a, b) => [ox + a, oy + b]); }); }
  if (drawn.sets) { const w = v.w / 2 + 2, h = (v.w * H) / W / 2 + 2; to.changed(setsPage(k, to.sets, opened(t) >= 1 ? held(t, 24) : t, [v.x - w, v.y - h, v.x + w, v.y + h])); }
  p.dots.fill(0); if (last) wind(k, p, t, 0, lowAt(v), (a, b) => seenAt(v, a, b)); if (t > OFF) words(k, p, t); k.over = (page) => to.look(page, t, last ? lampAt(t) : 0, drawn, opened(t));
}
export function noise(k: Kit, p: Hand, t: number) {
  p.t = t; if (t >= CUT - 1e-3) { p.fill('#05040c'); ember(p, t); return; }
  if (t < CRASH) drift(k, p, t); else levels(k, p, t, nest!);
}

/** The first frames of the places are slow ones, so they are drawn once at load. They have pages of their own, because the pages of the video keep what is not in the view. */
function rehearse(k: Kit, ctx: SceneCtx) { const spare = new Nest(ctx); for (const t of [193.23, 197.07, 201]) if (t >= ctx.start && t < ctx.end) levels(k, k.page, t, spare); spare.dispose(); }

export const NOISE: Part = {
  from: FROM, to: CUT, shots: [{ at: FROM, name: 'noise', draw: (k, q) => noise(k, k.page, q.t) }],
  warm: (k, ctx) => { warmBeach(k); rehearse(k, ctx); nest ??= new Nest(ctx); users++; }, dispose: () => { if (--users) return; nest?.dispose(); nest = null; },
};
