// Pixel art as text, for a terminal and for an agent that reads better than it sees. Two ways:
//   letters   one letter for each colour, with the list of colours under it. It is the form of a drawing in the scenes (`Rows` and `Inks`), so it
//             can be copied into the code. '.' is empty.
//   tones     one sign for how bright a dot is: a fast look at a whole page.
import { bright } from './dotpage';
import type { Rows } from './sprite';

interface Dots { readonly w: number; readonly h: number; readonly dots: Uint32Array }
/** The letters in the order that the colours get them. */
const LETTERS = 'oabcdefghijklmnpqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export const MOST_INKS = LETTERS.length;
const hex = (v: number) => '#' + [0, 8, 16].map((s) => ((v >> s) & 255).toString(16).padStart(2, '0')).join('');
const apart = (a: number, b: number) => { let d = 0; for (const s of [0, 8, 16]) d += (((a >> s) & 255) - ((b >> s) & 255)) ** 2; return d; };

/** The `most` colours that say the most. One after the other goes: the one that costs the least, by its dots and by how far the nearest colour is. */
function keep(all: readonly number[], count: ReadonlyMap<number, number>, most: number): number[] {
  const left = all.slice(0, Math.max(most, 200));
  while (left.length > most) {
    let least = Infinity, at = 0;
    for (let i = 0; i < left.length; i++) { let near = Infinity; for (let j = 0; j < left.length; j++) if (j !== i) near = Math.min(near, apart(left[i]!, left[j]!)); const cost = count.get(left[i]!)! * near; if (cost <= least) { least = cost; at = i; } }
    left.splice(at, 1);
  }
  return left;
}

export interface Lettered { rows: Rows; inks: Record<string, string>; /** Colours of the picture, before the ones that are nearly the same went together. */ colours: number }
/** The picture as letters. With more than `most` colours, those that are rare and near to another one take its
 *  letter, so a small clear highlight stays. `like` is the inks of
 *  an earlier picture: a colour that is in it keeps its letter, so two pictures can be compared. */
export function letters(p: Dots, most = 24, like: Readonly<Record<string, string>> = {}): Lettered {
  const count = new Map<number, number>(); for (const v of p.dots) if (v) count.set(v, (count.get(v) ?? 0) + 1);
  const old = new Map(Object.entries(like).map(([l, c]) => [c, l])), all = [...count.keys()].sort((a, b) => Number(old.has(hex(b))) - Number(old.has(hex(a))) || count.get(b)! - count.get(a)! || a - b);
  const kept = keep(all, count, Math.max(1, Math.min(MOST_INKS, most))), taken = new Set(kept.map((v) => old.get(hex(v))).filter((l) => l !== undefined)), free = [...LETTERS].filter((l) => !taken.has(l) && !(l in like));
  if (free.length < kept.length - taken.size) free.push(...[...LETTERS].filter((l) => !taken.has(l) && !free.includes(l)));
  const of = new Map<number, string>(), inks: Record<string, string> = {}; for (const v of kept) { const l = old.get(hex(v)) ?? free.shift()!; of.set(v, l); inks[l] = hex(v); }
  for (const v of all) if (!of.has(v)) of.set(v, of.get(kept.reduce((a, b) => (apart(v, b) < apart(v, a) ? b : a)))!);
  return { rows: Array.from({ length: p.h }, (_, y) => Array.from(p.dots.subarray(y * p.w, (y + 1) * p.w), (v) => (v ? of.get(v)! : '.')).join('')), inks, colours: count.size };
}

const TONES = ' .:-=+*#%@';
/** The picture in signs from dark to bright. A sign is twice as tall as it is wide, so it stands for two rows. `n` dots go into one sign across. */
export function tones(p: Dots, n = 2): Rows {
  const out: string[] = [];
  for (let y = 0; y < p.h; y += n * 2) { let row = ''; for (let x = 0; x < p.w; x += n) { let sum = 0, all = 0; for (let j = y; j < Math.min(p.h, y + n * 2); j++) for (let i = x; i < Math.min(p.w, x + n); i++) { sum += bright(p.dots[j * p.w + i]!); all++; } row += TONES[Math.min(TONES.length - 1, Math.floor((sum / all / 256) * TONES.length))]!; } out.push(row.trimEnd()); }
  return out;
}

/** The rows with the numbers of the dots at the left and over them. (x, y) is the number of the first dot. */
export function ruled(rows: Rows, x = 0, y = 0): string {
  const w = Math.max(...rows.map((r) => r.length)), side = String(y + rows.length - 1).length, pad = ' '.repeat(side + 1);
  let tens = '', ones = ''; for (let i = x; i < x + w; i++) { ones += Math.abs(i % 10); if (i % 10 === 0) tens = tens.padEnd(i - x) + i; }
  return [pad + tens, pad + ones, ...rows.map((r, j) => `${String(y + j).padStart(side)} ${r}`)].join('\n');
}
/** The colours as they are written in a scene. */
export const inkLine = (inks: Readonly<Record<string, string>>) => `{ ${Object.entries(inks).map(([l, c]) => `${/^\d/.test(l) ? `'${l}'` : l}: '${c}'`).join(', ')} }`;
