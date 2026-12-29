// "Sleep", 4:53.5 to 5:14.9 (the director: "as she look at the watch on her hands, the gears, telling the time is already sunrise, and then going back to
// sleep", "then we zoom from inside room -> apartment complex -> the world, then we zoom back in for the outro"). Only the watch is a cut.
//   4:53.8  a cut to her watch (the director). A gear for each kana of line 54, and the hands go to 6:47 (_sleep-world-watch.ts)
//   4:56.4  the drums switch five beams of the sun on. On the crash a cut to her bed, with the watch on her wrist (_sleep-world-bed.ts)
//   5:00.4  out through her window: the house. 5:01.8 the city, 5:03.3 the coast, 5:06.2 the small round world (_sleep-world-globe.ts)
//   5:07.6  the same way home, later in the morning, behind the paper plane, which flies into her room (_sleep-plane.ts). It ends in the room of the last part (_sleep-home.ts)
// The view and the GPU are in _sleep-world-view.ts. The sky, the words and the small life are in _sleep-world-life.ts.
import { DotPage, abgr, blend } from '@pve/engine/dotpage';
import { HOME, homeRoom } from './_sleep-home';
import { pageTexture } from '@pve/engine/dotview';
import { BEAT, H, Hand, W, bayer, dither, held, jolt, lerp, ramp, soft, type Kit } from './_sleep-kit';
import { Street, quarterOf } from './_sleep-morning-house';
import { ONE, one } from './_sleep-one';
import { ribbon } from './_sleep-other';
import type { Part } from './_sleep-stage';
import { english } from './_sleep-type';
import { herBed, warmHerBed } from './_sleep-world-bed';
import { globe } from './_sleep-world-globe';
import { clouds, life, plane, sky, title, warmLife, words } from './_sleep-world-life';
import { under, warmUnder } from './_sleep-world-pov';
import { BREAK, Ball, CRASH, HOUSE, TURN, viewAt } from './_sleep-world-view';
import { WH, WW, frontAt, warmWatch, watch } from './_sleep-world-watch';

const FROM = 293.45455, TO = 314.90909, CUT = FROM + BEAT, LINE = 54;
let face: DotPage | null = null, street: Street | null = null, ball: Ball | null = null;
/** Two clips can have this part at the same time, and in a reload the new clip starts before the old one goes: the last one that goes takes the pages with it. */
let users = 0;

/** How far the sun has come down the houses when the view is there, and the band of light that brings it. */
function sunOn(t: number): { sun: number; band: number } { const s = t - HOUSE - 0.12, at = -150 + s * 1500; return s < 0 ? { sun: -1e3, band: -1e4 } : { sun: at + Math.max(0, s - 1.1) ** 3 * 24000, band: at > 2100 ? -1e4 : at }; }
/** Five beams of the sun over the watch, 1 to 5, one for each hit of the break. */
const beams = new Uint8Array(W * H);
function warmBeams() { for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) [[1.42, 0.07], [1.17, 0.07], [0.95, 0.1], [0.77, 0.055], [0.63, 0.05]].forEach(([mid, wide], j) => { const e = Math.abs(Math.atan2(y + 264, 524 - x) - mid!) / wide!; if (e < 1 && 1.5 - e > bayer(x, y)) beams[i] = j + 1; }); }
/** Her watch, as she sees it. The roof under her is behind her arm (_sleep-world-pov.ts), and an end of the ribbon goes past. */
function near(k: Kit, p: Hand, t: number) {
  under(p, t); const gold = abgr('#ffdc9c'), front = frontAt(t) - (WW - W) / 2, d = p.dots; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const e = x + y * 0.5 - front; if (e > -24) d[i] = blend(d[i]!, gold, dither(x, y, (e + 24) / 48) ? 9 : 0); }
  const s = held(t, 12); ribbon(p, [-12, 38 + 4 * Math.sin(s * 1.3)], [176, -12], { wide: 7, wave: 5, sag: -6, t: s * 0.8, color: '#fffdff', dark: '#b8a8dc' });
  const f = face!, up = jolt(t, CUT, 3) + jolt(t, BREAK.stop, 2), x0 = (WW - W) / 2, y0 = (WH - H) / 2; watch(k, f, t); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = f.dots[(y + y0 + up) * WW + x + x0]!; if (v) d[y * W + x] = v; }
  // the drum break: it gets a little darker, and each of the five hits switches a beam of the sun on
  const dim = Math.round(9 * soft(ramp(t, 296.02, 296.34))), white = abgr('#fff2b4'), night = abgr('#4c3478'); if (dim) { const lit = BREAK.lights.map((q) => (t >= q - 0.004 ? Math.round(9 + 12 * (1 - ramp(t, q, q + 0.24))) : 0)); for (let i = 0; i < d.length; i++) { const n = beams[i]!, q = n ? lit[n - 1]! : 0; d[i] = q ? blend(d[i]!, white, q) : blend(d[i]!, night, dim); } }
  english(p, k.lines[LINE]!, t, 272, 127, { color: '#fff6e0', edge: '#241c48', align: 'middle', wide: 84, lead: 11 });
}
function world(k: Kit, p: Hand, t: number) {
  p.dots.fill(0); if (t < CUT) { one(k, p, t); return; } if (t < CRASH) { near(k, p, t); words(k, p, t); return; }
  const v = viewAt(t), house = street!, home = t > TURN, open = 1 - 0.225 * (1 - soft(ramp(v.s, 1.2, 3))); if (v.s > 0.048) { if (home) homeRoom(k, house.room, t); else herBed(k, house.room, t); }
  const sun = home ? { sun: 1e6, band: -1e4 } : sunOn(t); if (v.s >= 4) { words(k, p, t); k.over = (page) => house.over(page, { ...v, t, ...sun, open, lamp: !home }); if (home) plane(p, t); return; }
  // over the city the plane goes over the banners, and over her house behind them
  const b = ball!; sky(b.sky, v, t); clouds(p, v, t); const behind = t > 311.6; if (home && behind) plane(p, t); life(p, v, t); if (home && !behind) plane(p, t); if (!home) words(k, p, t); if (home && t < 308) words(k, p, t); if (home) title(k, p, t);
  const late = soft(ramp(t, 307.3, 309)); k.over = (page) => b.look(page, { view: v, t, ...sun, from: [lerp(0.8, 0.45, late), lerp(0.42, 0.75, late), lerp(0.3, 0.6, late)], air: 0.6 * soft(ramp(-Math.log(v.s), -Math.log(0.02), -Math.log(0.006))), open });
}
export const WORLD: Part = {
  from: FROM, to: TO, shots: [{ at: FROM, name: 'world', draw: (k, q) => world(k, k.page, q.t) }],
  warm: (k, ctx) => {
    if (users++) return;
    ONE.warm?.(k, ctx); HOME.warm?.(k, ctx); warmHerBed(k); const p = new Hand(); herBed(k, p, 299.9); const small = quarterOf(p.dots); warmWatch(); warmBeams(); warmUnder();
    face = new DotPage(WW, WH); street = new Street(ctx); const g = globe({ lamp: { on: 0, pull: 0, sun: 1, wave: false }, room: small }); warmLife(g); ball = new Ball(ctx, street, g);
    // one picture of each kind is drawn now, so that no picture of the film waits for a page, a target or a glyph that is new to the GPU
    const gl = ctx.renderer, old = gl.getRenderTarget(), page = pageTexture(k.page.dots, W, H); for (const t of [293.6, 293.95, 294.9, 295.4, 296.9, 297.7, 298.4, 300.35, 301.4, 302, 303.4, 305, 306.3, 307, 307.7, 309.2, 312.2, 313.6, 314.7]) { world(k, k.page, t); page.needsUpdate = true; k.over?.(page); } page.dispose(); gl.setRenderTarget(old); k.over = null; k.page.dots.fill(0);
  },
  dispose: () => { if (--users) return; for (const x of [street, ball]) x?.dispose(); face = street = ball = null; },
};
