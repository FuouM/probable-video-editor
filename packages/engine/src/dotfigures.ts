// The check of `pve dots --figures`: a figure that is missing for a moment, or that changes its look all at once. `dotpops` sees dots and lines of code. This
// one knows who is who, so it also finds the join of two scenes that draw the same figure in two ways.
//
// A project has one `FigureWatch`. The function that draws a figure tells it who that is (`saw`), and `video/dots.ts` gives the watch to the command
// (`figures` of `DotVideo`). While `on` is false, a call does nothing.
import { abgr } from './dotpage';

/** What can be read of a figure in one picture. */
export interface FigureLook {
  /** Words for its look, such as `{ eyes: 'open', mouth: 'smile', bow: 'on' }`. */
  marks: Readonly<Record<string, string>>;
  inks: Readonly<Record<string, string>>;
  /** How much of a light line is round it, 0 to 1. */
  outline: number;
  /** The file and the line that drew it. */
  by: string;
}
type Told = { who: string; look: FigureLook } | { who: string; line: number };

export class FigureWatch {
  on = false;
  private told: Told[] = [];
  private readonly kept = new WeakMap<object, Told[]>();
  /** `helpers` are the files that only help to draw: the line of a figure is in the first file that is none of them. */
  constructor(private readonly helpers: RegExp = /^$/) {}

  /** A figure is drawn. A drawing in one colour is a light line round it. */
  saw(who: string, marks: FigureLook['marks'], inks: FigureLook['inks']): void {
    if (!this.on) return;
    const colours = Object.values(inks);
    if (colours.length > 1 && colours.every((c) => c === colours[0])) { this.told.push({ who, line: 1 }); return; }
    this.told.push({ who, look: { marks, inks, outline: 0, by: this.line() } });
  }
  /** The light line round a figure is there by `k`, 0 to 1. The last word counts. */
  outline(who: string, k: number): void { if (this.on) this.told.push({ who, line: k }); }
  /** A picture that a scene keeps for some frames: `draw` runs when it is `fresh`. Else the figures of the last `draw` for this `key` are still there. */
  keep(key: object, fresh: boolean, draw: () => void): void {
    const from = this.told.length;
    if (fresh) draw();
    if (!this.on) return;
    if (fresh) this.kept.set(key, this.told.slice(from));
    else this.told.push(...(this.kept.get(key) ?? []));
  }
  /** All figures since the last call. A figure that was drawn more than once has the look of its last drawing. */
  take(): Map<string, FigureLook> {
    const out = new Map<string, FigureLook>(), lines = new Map<string, number>();
    for (const q of this.told) if ('look' in q) out.set(q.who, q.look); else lines.set(q.who, q.line);
    this.told = [];
    for (const [who, look] of out) out.set(who, { ...look, outline: lines.get(who) ?? 0 });
    return out;
  }
  private line(): string {
    for (const row of (new Error().stack ?? '').split('\n')) {
      const m = /[\\/]scenes[\\/]([\w-]+\.ts)[^:]*:(\d+)/.exec(row);
      if (m && !this.helpers.test(m[1]!)) return `${m[1]}:${m[2]}`;
    }
    return '';
  }
}

export interface FigureFrame { t: number; seen: ReadonlyMap<string, FigureLook>; /** The whole picture is another one. */ cut: boolean }
export interface FigureFault {
  kind: 'missing' | 'changes'; who: string; t: number;
  /** How many frames it is missing, or how many times it changes in this way until `last`. */
  times: number; last: number;
  /** What changed. */
  what: string[];
  by: string;
}

/** A gap of more frames than this is a figure that went away. */
const GAP = 12;
/** Levels of a colour that an eye sees as another light, and as another light at once. */
const LIGHT = 9, STRONG = 24;
/** So many equal changes, each less than a second after the one before it, are a rhythm, such as a flame. */
const RHYTHM = 4;

const apart = (a: string, b: string) => { const v = abgr(a), w = abgr(b); return Math.max(...[0, 8, 16].map((s) => Math.abs(((v >> s) & 255) - ((w >> s) & 255)))); };
const lightStep = (a: FigureLook['inks'], b: FigureLook['inks']) => Object.keys(a).reduce((n, k) => (b[k] === undefined || a[k] === b[k] ? n : Math.max(n, apart(a[k]!, b[k]!))), 0);

/** What changed from one picture to the next one, when it is more than a figure does by itself. A new face alone is acting, so it needs a second thing with it. */
function changed(a: FigureLook, b: FigureLook): string[] {
  const words = Object.keys({ ...a.marks, ...b.marks }).filter((k) => a.marks[k] !== b.marks[k]).map((k) => `${k} ${a.marks[k] ?? '-'} > ${b.marks[k] ?? '-'}`);
  const light = lightStep(a.inks, b.inks), line = Math.abs(a.outline - b.outline) > 0.4, file = a.by.split(':')[0] !== b.by.split(':')[0];
  const what = [...words, ...(light > LIGHT ? [`light by ${light}`] : []), ...(line ? [`outline ${a.outline.toFixed(1)} > ${b.outline.toFixed(1)}`] : [])];
  return line || light > STRONG || (light > LIGHT && words.length) || (file && words.length) || words.length > 2 ? what : [];
}

/** The faults in the frames of a run, in the order of the time. A cut ends all: after it a figure can look as it wants. */
export function figureFaults(frames: readonly FigureFrame[]): FigureFault[] {
  const out: FigureFault[] = [], last = new Map<string, { n: number; look: FigureLook }>();
  frames.forEach(({ t, seen, cut }, n) => {
    if (cut) last.clear();
    for (const [who, look] of seen) {
      const was = last.get(who); last.set(who, { n, look });
      if (!was) continue;
      const gap = n - was.n - 1;
      if (gap > GAP) continue;
      if (gap) out.push({ kind: 'missing', who, t: frames[was.n + 1]!.t, times: gap, last: frames[n - 1]!.t, what: [], by: was.look.by });
      const what = changed(was.look, look);
      if (!what.length) continue;
      const by = was.look.by.split(':')[0] === look.by.split(':')[0] ? look.by : `${was.look.by} > ${look.by}`;
      out.push({ kind: 'changes', who, t, times: 1, last: t, what, by });
    }
  });
  // the same kind of change again and again is one row
  const kindOf = (f: FigureFault) => `${f.kind} ${f.who} ${f.what.map((w) => w.split(' ')[0]).join()}`, rows: FigureFault[] = [], groups = new Map<string, FigureFault[]>();
  const close = (g: FigureFault[]) => { if (g.length >= RHYTHM && g[0]!.kind === 'changes') rows.push({ ...g[0]!, times: g.length, last: g.at(-1)!.t }); else rows.push(...g); };
  for (const f of out) { const key = kindOf(f), g = groups.get(key); if (g && f.t - g.at(-1)!.t < 1) g.push(f); else { if (g) close(g); groups.set(key, [f]); } }
  for (const g of groups.values()) close(g);
  return rows.sort((a, b) => a.t - b.t);
}

const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;
/** The list for the console. `hits` are the drums: a row says when it is on one, because a fault can hide there. */
export function figureReport(faults: readonly FigureFault[], frames: number, hits: readonly number[] = []): string {
  const onHit = (t: number) => hits.some((h) => Math.abs(t - h) < 0.026);
  return [`${frames} pictures, ${faults.length} rows to look at`, ...faults.map((f) => {
    const says = f.kind === 'missing' ? `is missing for ${f.times} frame${f.times > 1 ? 's' : ''}` : f.times > 1 ? `changes ${f.times} times until ${clock(f.last)}: ${f.what.join(', ')}` : `changes in one frame: ${f.what.join(', ')}`;
    return `  ${clock(f.t)}  ${f.who} ${says}${onHit(f.t) ? '  (on a hit)' : ''}  ${f.by}`;
  })].join('\n');
}
