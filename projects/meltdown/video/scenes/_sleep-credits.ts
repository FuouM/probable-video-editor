// The credits of "Sleep", in the outro (the director): balloons carry them on the way home (_sleep-world-life.ts). Over the city the name of the song is made of
// clouds, and five balloons have who made it, the translation, and who made the first video of it. All of them stand beside the way of the view, so they leave to the side (the director). Over her house two bunches of balloons have "Visual" and "Idea guy".
// A banner is a part of its balloon: it comes from far with it, gets larger with it, and goes past us with it. It never rolls or folds (the director).
import { BEAT, Hand, W, held, mix, type P2 } from './_sleep-kit';
import { small, smallWide } from './_sleep-type';

/** The name of the song: when each of its signs comes, and when the view leaves the sky. */
export const TITLE = { text: '炉心融解', at: 307.63636 + BEAT * 2, off: 311.85 } as const;
interface Words { what: string; who: readonly string[] }
/** What the balloons over the city carry, from the left to the right. */
export const SONG: readonly Words[] = [{ what: 'Music', who: ['iroha(sasaki)'] }, { what: 'Lyrics', who: ['kuma(alfred)'] }, { what: 'Vocal', who: ['Kagamine Rin'] },
  { what: 'Translation', who: ['Project DIVA F 2nd', 'edited by', 'bluepenguin, Mafuyu'] },
  { what: 'Original video', who: ['nagimiso'] }];
/** And those over her house. */
export const MAKERS: readonly Words[] = [{ what: 'Visual', who: ['Claude Opus 5.6'] }, { what: 'Idea guy', who: ['FM'] }];

const page = new Hand();
/** A banner under a balloon: the cords go from the basket at (x, y) to its upper edge. `k` is its size, and at 1 one can read it: there each letter has the dots of the page. */
export function banner(p: Hand, t: number, [x, y]: P2, c: Words, hem: string, ink: string, k: number) {
  const w = Math.max(...[c.what, ...c.who].map(smallWide)) + 9, h = 15 + 10 * c.who.length, wide = Math.max(2, Math.round(w * k)), high = Math.max(2, Math.round(h * k)), x0 = Math.round(x - wide / 2), y0 = Math.round(y + 1 + 5 * k), dark = mix(hem, '#4c2c54', 0.5);
  if (x0 > W || x0 + wide < 0) return; if (k > 0.3) for (const s of [-1, 1]) p.line(x, y, x + s * (wide / 2 - 2 * k), y0, '#8c6478');
  page.dots.fill(0); page.rect(0, 0, w, h, hem); page.rect(1, 2, w - 2, h - 4, '#fff8ea');
  // the cloth waves (the director). It is held at its upper edge, so the lower part moves more
  const T = held(t, 15), rim = k > 0.4;
  for (let a = rim ? -1 : 0; a < wide + (rim ? 1 : 0); a++) {
    const v = Math.sin((a / k) * 0.12 - T * 3.2) * 1.6 * k, long = high + v + k, X = x0 + a; if (X < 0 || X >= W) continue; const end = Math.round(long), side = a < 0 || a >= wide, from = Math.floor((a + 0.5) / k);
    for (let b = 0; b < end; b++) { const i = side ? 0 : page.dots[Math.min(h - 1, Math.floor(((b + 0.5) * high) / long / k)) * W + from]!; if (side) p.dot(X, y0 + b, dark); else p.each(X, y0 + b, 1, 1, () => i); }
    if (rim) { p.dot(X, y0 - 1, dark); p.dot(X, y0 + end, dark); }
  }
  // its letters stand still (the director)
  page.dots.fill(0);
  // (from far the letters are only lines)
  if (k > 0.6) { small(page, c.what, Math.round((w - smallWide(c.what)) / 2), 4, ink); c.who.forEach((s, i) => { small(page, s, Math.round((w - smallWide(s)) / 2), 14 + i * 10, '#4c3460'); }); } else if (k > 0.25) [c.what, ...c.who].forEach((s, i) => { const l = smallWide(s); page.rect((w - l) / 2, 5 + i * 10, l, 4, i ? '#a898b0' : mix(ink, '#fff8ea', 0.4)); });
  for (let b = 0; b < high; b++) for (let a = 0; a < wide; a++) { const i = page.dots[Math.floor((b + 0.5) / k) * W + Math.floor((a + 0.5) / k)]!; if (i) p.each(x0 + a, y0 + b, 1, 1, () => i); }
}
