// Looks at the pixel art of "Sleep" without a browser and without a GPU (`dots-page.ts`). The guide is PIXEL-ART.md.
//   bun projects/meltdown/video/dots.ts 99 2:00 290                   moments of the song on one sheet
//   bun projects/meltdown/video/dots.ts 102.2..102.6 --crop 180,110,120,60   each frame of a range, only a part of the page
//   bun projects/meltdown/video/dots.ts 98..102.5 --changes           numbers only: which frames change the most, and where dots shake
//   bun projects/meltdown/video/dots.ts 98..102.5 --order             the order in depth: things on one row that cover each other, and things that pop through each other
//   bun projects/meltdown/video/dots.ts 273..277 --pops               what vanishes, blinks or jumps in one frame, with the line of the scene that drew it
//   bun projects/meltdown/video/dots.ts rin.walk@0..1 --way 2         a figure or a thing alone. `list` prints all names
//   bun projects/meltdown/video/dots.ts _cast#bench                   something that a file in scenes/ exports, such as a prop that you make now
//   bun projects/meltdown/video/dots.ts bench --ascii                 as letters, one for each colour, in the form of a drawing in the scenes
//   bun projects/meltdown/video/dots.ts 99 --ascii tones              as signs from dark to bright, for a whole page
// Options: --step <s> of a range (default a frame, for a thing 1/12), --zoom <n>, --columns <n>, --way 0..7, --seed <n>, --out <png>
// (default projects/meltdown/out/dots.png), --inks <n> letters at most (default 24), --plain without the numbers at the edge. The final check of a scene is still `pve still`, because the GPU draws a part of some shots.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { findPops, popReport } from '@pve/engine/dotpops';
import { MOST_INKS, inkLine, letters, ruled, tones } from '@pve/engine/dottext';
import { FPS, H, THINGS, W, changes, crop, film, missing, orderFaults, png, roll, sheet, thing, type Picture } from './dots-page';
import { Hand } from './scenes/_hand';
import { struck } from './scenes/_midi';

// (--ascii alone means letters)
const args = Bun.argv.slice(2).flatMap((a, i, all) => (a === '--ascii' && !['letters', 'tones'].includes(all[i + 1] ?? '') ? [a, 'letters'] : [a]));
const { values: o, positionals } = parseArgs({ args, allowPositionals: true, options: {
  crop: { type: 'string' }, step: { type: 'string' }, zoom: { type: 'string' }, columns: { type: 'string' }, way: { type: 'string' }, seed: { type: 'string' }, out: { type: 'string' }, changes: { type: 'boolean' }, order: { type: 'boolean' }, pops: { type: 'boolean' }, ascii: { type: 'string' }, inks: { type: 'string' }, plain: { type: 'boolean' },
} });
const MOST = 120;
/** The lines that write kana and English, for `--pops`. */
const WORDS = /^(_sleep-type|_sleep-dusk-fx)\.ts| (put|note|cloudKana|letter|written)$/;
/** What vanishes, blinks or jumps in these frames. A change on a kick, a snare or a crash is wanted. */
const popsOf = (times: readonly number[]) => findPops({ times, w: W, h: H, page: { prototype: Hand.prototype, methods: ['blob'] }, helpers: /^_hand\.ts$/, hits: (['kick', 'snare', 'crash'] as const).flatMap((d) => struck(d, times[0]! - 1, times.at(-1)! + 1)), roll: (all, got, starts) => roll(all, (p, t) => got(p.dots, t, !!p.gpu), starts) });
function fail(why: string): never { console.error(why); process.exit(1); }
function number(s: string, what: string): number { const n = Number(s); if (!s.trim() || !Number.isFinite(n)) fail(`${what}: "${s}" is not a number`); return n; }
/** 99.5, 1:39.5 or f5970, in seconds. */
function second(s: string): number {
  if (/^f\d+$/.test(s)) return Number(s.slice(1)) / FPS;
  const m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : number(s, 'time');
}
function timesOf(s: string, step: number): number[] {
  const [a, b] = s.split('..') as [string, string?], from = second(a); if (b === undefined) return [from];
  const to = second(b); if (to < from || step <= 0) fail(`${s} is not a range`);
  return Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);
}

if (!positionals.length) fail('what do I draw? A time (99.5, 1:39.5, f5970), a range (98..99), or a thing (rin.walk@0..1). "list" prints the things.');
if (positionals[0] === 'list') { console.log(Object.keys(THINGS).join(' ')); process.exit(0); }
const began = performance.now(), all: Picture[] = [];
for (const what of positionals) {
  const [name, when] = /^(?!f\d)[a-zA-Z_][\w-]/.test(what) ? what.split('@') as [string, string?] : [null, what], step = o.step ? number(o.step, '--step') : name ? 1 / 12 : 1 / FPS, times = timesOf(when ?? '0', step);
  if (o.order) {
    if (name) fail('--order needs a time or a range of the song');
    const faults = await orderFaults(times); console.log(`${what}: ${times.length} pictures, ${faults.length} faults of the order in depth`); for (const { fault, at, dots } of faults) console.log(`  ${fault}: ${at.length} times from ${at[0]!.toFixed(2)} to ${at.at(-1)!.toFixed(2)}, ${dots} dots`);
    continue;
  }
  if (o.pops) {
    if (name || times.length < 3) fail('--pops needs a range of the song');
    console.log(`${what}: ${popReport(await popsOf(times), WORDS)}`); continue;
  }
  if (!o.changes && times.length > MOST) fail(`${what} has ${times.length} pictures, and a sheet has at most ${MOST}: give a longer --step, or --changes`);
  const got = name ? await thing(name, times, { ...(o.way && { way: number(o.way, '--way') }), ...(o.seed && { seed: number(o.seed, '--seed') }) }).catch((e: Error) => fail(e.message)) : await film(times);
  const c = o.crop?.split(',').map((v) => number(v, '--crop')); if (c && c.length !== 4) fail('--crop is x,y,w,h in dots');
  const pictures = c ? got.map((p) => crop(p, c[0]!, c[1]!, c[2]!, c[3]!)) : got; all.push(...pictures);
  if (o.changes) {
    const list = changes(pictures), top = (key: 'changed' | 'back') => list.toSorted((a, b) => b[key] - a[key]).slice(0, 8).map((q) => `${q.label} ${q[key]}`).join('   ');
    const mid = (key: 'changed' | 'back') => list.map((q) => q[key]).sort((a, b) => a - b)[list.length >> 1] ?? 0;
    console.log(`${what}: ${pictures.length} pictures\n  dots that change (in the middle ${mid('changed')}), most:  ${top('changed')}\n  dots that go back one picture later (in the middle ${mid('back')}), most:  ${top('back')}`);
  }
}
if (all.some((p) => p.gpu)) console.log('NO GPU PASS: a part of these pictures is drawn by the GPU and is not here. Use pve still for them.');
if (missing.size) console.log(`letters that dots-font.json does not have: ${[...missing].join(' ')}`);
if (o.ascii === 'letters' || o.ascii === 'tones') {
  const [x, y] = o.crop?.split(',').map(Number) ?? [0, 0], most = o.inks ? number(o.inks, '--inks') : 24; if (most < 1 || most > MOST_INKS) fail(`--inks is 1 to ${MOST_INKS}`);
  if (o.ascii === 'letters' && all.some((p) => p.w > 160)) fail('a page is too wide for letters: give a --crop of at most 160 dots across, or --ascii tones');
  let inks: Record<string, string> = {};
  for (const p of all) {
    console.log(`\n${p.label}  ${p.w} x ${p.h} dots`); if (o.ascii === 'tones') { console.log(tones(p, p.w > 160 ? 2 : 1).join('\n')); continue; }
    const l = letters(p, most, inks); inks = { ...inks, ...l.inks };
    console.log(o.plain ? l.rows.join('\n') : ruled(l.rows, x, y)); console.log(inkLine(l.inks)); if (l.colours > Object.keys(l.inks).length) console.log(`(${l.colours} colours, and the rare ones have the letter of the nearest one: --inks gives more letters)`);
  }
} else if (!o.changes && !o.order && !o.pops) {
  const w = Math.max(...all.map((p) => p.w)), columns = o.columns ? number(o.columns, '--columns') : Math.min(all.length, Math.max(1, Math.min(8, Math.round(Math.sqrt(all.length * (Math.max(...all.map((p) => p.h)) / w) * 1.6)))));
  const zoom = o.zoom ? number(o.zoom, '--zoom') : Math.max(1, Math.min(12, Math.floor(1900 / (columns * w)))), out = path.resolve(o.out ?? path.join(import.meta.dir, '../out/dots.png')), s = sheet(all, zoom, columns);
  mkdirSync(path.dirname(out), { recursive: true }); await Bun.write(out, png(s)); console.log(`${out}  ${s.w} x ${s.h}, ${all.length} pictures, ${zoom} pixels a dot`);
}
console.log(`${Math.round(performance.now() - began)} ms`);
