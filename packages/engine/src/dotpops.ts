// Finds what is there in one frame of a scene of dots and not in the next one: a check of a video, not a part of it. It knows who drew each dot, because
// the drawing methods of the page tell it, with the line of the scene that called them. So it can say "this line drew 80 dots in the middle of the
// picture, and now it draws none".
//   gone      a line draws nothing for a frame or some frames, and then it draws again
//   vanished  a line stops in the middle of the picture: not at the edge, not behind something, and no other line draws in its place
//   once      a line draws in one frame only
//   jump      a part of the picture changes far more in one frame than in the frames round it (this one looks at the dots, so it also finds what is written into the page)
// What comes with a cut, or on one of the `hits`, is counted and not listed: there it is wanted. `projects/meltdown/video/dots.ts --pops` is a full example.
import { DotPage } from './dotpage';
import { apart } from './dotscale';

/** One fault: where and when, and how many dots. */
export interface Pop { kind: 'gone' | 'vanished' | 'once' | 'jump'; t: number; /** For `gone`: how many frames. */ frames: number; dots: number; x: number; y: number; /** The line of the scene, or nothing for a jump. */ by: string }

// ---- who draws ----------------------------------------------------------------------------------------------------------------
/** How `findPops` runs a scene and reads its lines. */
export interface PopRun {
  /** The times of the frames, which follow each other, in seconds. */
  times: readonly number[];
  /** Draws the frames in their order. It calls `starts` with the page of the scene before its first frame (and again when it makes a new scene), and `got` with each finished
   *  picture. `gpu` says that the GPU draws a part of it: then only the drawing lines are looked at. */
  roll: (times: readonly number[], got: (dots: Uint32Array, t: number, gpu: boolean) => void, starts: (page: DotPage) => void) => Promise<void>;
  /** The size of the page in dots. */
  w: number;
  h: number;
  /** The class of the page, when it has drawing methods of its own, and the names of these. */
  page?: { prototype: DotPage; methods: readonly string[] };
  /** The files that are scenes, by their path, and those of them that only help to draw. The default is a folder `scenes`. */
  scenes?: RegExp;
  helpers?: RegExp;
  /** Times where a sudden change is wanted: the drums. */
  hits?: readonly number[];
}
/** What one line of a scene drew in one frame: the place and the colour of each dot. Of a background only the number is kept. */
interface Mark { n: number; at: number[]; ink: number[] }
const MOST = 9000, SHAPES = ['box', 'cross', 'rows', 'line', 'path', 'poly', 'spr', 'dot', 'put', 'rect', 'each', 'bands'];
let W = 0, H = 0, page: DotPage | null = null, scenes = /[\\/]scenes[\\/]/, helpers: RegExp | null = null, marks = new Map<string, Mark>(), mark: Mark | null = null, deep = 0;
const names = new Map<string, string>();
/** The innermost line of a scene in a stack. The page itself and the cast are not it. */
function siteOf(stack: string): string {
  let name = names.get(stack); if (name !== undefined) return name; name = '';
  for (const row of stack.split('\n')) { const m = /(?:at (?:async )?([\w.<> ]*?) ?\()?([^()]*[\\/])([\w.-]+\.ts):(\d+):(\d+)/.exec(row); if (m && scenes.test(m[2]!) && !helpers?.test(m[3]!)) { name = `${m[3]}:${m[4]}:${m[5]}${m[1] ? ` ${m[1]}` : ''}`; break; } }
  if (names.size > 200_000) names.clear(); names.set(stack, name); return name;
}
/** The page with what `within` has set. */
type Page = { dots: Uint32Array; w: number; ox: number; oy: number; x0: number; x1: number; y0: number; y1: number };
function put(p: Page, x: number, y: number, c: number) { const m = mark!; m.n++; if (m.at.length < MOST) { m.at.push(y * p.w + x); m.ink.push(c); } }
/** V8 and JavaScriptCore have it, and the types of a browser do not. */
const depth = Error as unknown as { stackTraceLimit: number };
/** The drawing methods as they are, so that `off` can give them back. */
const old: [object, string, unknown][] = [];
function on(own: PopRun['page']) {
  for (const name of [...SHAPES, ...(own?.methods ?? [])]) {
    const proto = (own && Object.hasOwn(own.prototype, name) ? own.prototype : DotPage.prototype) as unknown as Record<string, (...a: never[]) => unknown>, f = proto[name]!; old.push([proto, name, f]);
    const raw = name === 'put' || name === 'rect'; // (`dot` calls `put`, and `each` calls `bands`)
    proto[name] = function (this: Page, ...a: never[]) {
      if (this as unknown !== page) return f.apply(this, a);
      if (!deep) { const by = siteOf(new Error().stack!); mark = marks.get(by) ?? null; if (!mark) marks.set(by, mark = { n: 0, at: [], ink: [] }); }
      deep++;
      try {
        if (name === 'bands') {
          const g = a[4] as (o: number, a: number, b: number, y: number) => void;
          return f.apply(this, [a[0], a[1], a[2], a[3], (o: number, x0: number, x1: number, y: number) => { const was = this.dots.slice(o + x0, o + x1); g(o, x0, x1, y); for (let x = x0; x < x1; x++) { const c = this.dots[o + x]!; if (c !== was[x - x0]) put(this, x + this.ox, y + this.oy, c); } }] as never[]);
        }
        const out = f.apply(this, a); if (!raw) return out;
        const X = Math.round(a[0]!) + this.ox, Y = Math.round(a[1]!) + this.oy, w = name === 'put' ? 1 : Math.ceil(a[2]!), h = name === 'put' ? 1 : Math.ceil(a[3]!);
        for (let y = Math.max(this.y0, Y); y < Math.min(this.y1, Y + h); y++) for (let x = Math.max(this.x0, X); x < Math.min(this.x1, X + w); x++) put(this, x, y, this.dots[y * this.w + x]!);
        return out;
      } finally { deep--; }
    };
  }
}
function off() { for (const [proto, name, f] of old.splice(0)) (proto as Record<string, unknown>)[name] = f; page = null; }

// ---- what an eye would see -----------------------------------------------------------------------------------------------------
/** Dots that one has to see before something is worth a line, how near the edge a thing can leave, and the frames round a frame that say what is usual there. */
const LEAST = 24, EDGE = 10, ROUND = 20;
interface Seen { n: number; /** The dots of it that are in the finished picture, away from the edge. */ at: number[] }
interface Shown { t: number; dots: Uint32Array; seen: Map<string, Seen>; gpu: boolean }
const inside = (i: number) => { const x = i % W, y = (i / W) | 0; return x >= EDGE && x < W - EDGE && y >= EDGE && y < H - EDGE; };
function frameOf(dots: Uint32Array, t: number, gpu: boolean): Shown {
  const seen = new Map<string, Seen>(); for (const [by, m] of marks) { const at = new Set<number>(); for (let q = 0; q < m.at.length; q++) { const i = m.at[q]!; if (dots[i] === m.ink[q] && inside(i)) at.add(i); } seen.set(by, { n: m.n, at: m.n >= MOST ? [] : [...at] }); }
  return { t, dots, seen, gpu };
}
const middle = (at: readonly number[]) => { const xs = at.map((i) => i % W).sort((a, b) => a - b), ys = at.map((i) => (i / W) | 0).sort((a, b) => a - b); return { x: xs[xs.length >> 1] ?? 0, y: ys[ys.length >> 1] ?? 0 }; };
/** How far the whole picture moved from `a` to `b`: a camera moves all dots, and that is no jump. */
function moved(a: Uint32Array, b: Uint32Array): [number, number] {
  const score = (dx: number, dy: number) => { let n = 0; for (let y = 14; y < H - 14; y += 5) for (let x = 14; x < W - 14; x += 3) { const v = b[y * W + x]!; if (v === a[(y - dy) * W + x - dx] && v !== b[y * W + x - 1]) n++; } return n; };
  let best: [number, number] = [0, 0], most = score(0, 0) * 1.1 + 4; for (let dy = -6; dy <= 6; dy++) for (let dx = -12; dx <= 12; dx++) { const n = dx || dy ? score(dx, dy) : 0; if (n > most) { most = n; best = [dx, dy]; } } return best;
}
const TILE = 20;
/** How far two colours are from each other when an eye sees it: light that goes one step up or down is less. */
const PLAIN = 30;
/** How many dots of each tile are plainly new from `a` to `b`. */
function newIn(a: Uint32Array, b: Uint32Array): Uint16Array {
  const [dx, dy] = moved(a, b), ACROSS = Math.ceil(W / TILE), out = new Uint16Array(ACROSS * Math.ceil(H / TILE)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - dx, Y = y - dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = b[y * W + x]!, u = a[Y * W + X]!; if (v !== u && apart(v, u) > PLAIN) out[((y / TILE) | 0) * ACROSS + ((x / TILE) | 0)]!++; } return out;
}

export interface Pops { pops: Pop[]; /** What came with a cut or on a hit. */ wanted: number; cuts: number[]; /** Frames where the GPU draws a part, so that only the drawing lines were looked at. */ gpu: number; frames: number }
/** All of them in the frames of a run. It changes the drawing methods of the page while it runs, so it is for a tool and not for a scene. */
export async function findPops(run: PopRun): Promise<Pops> {
  const { times, hits = [] } = run, step = times.length > 1 ? times[1]! - times[0]! : 1 / 60, onHit = (t: number) => hits.some((h) => t - h > -0.6 * step && t - h < 1.6 * step);
  const pops: Pop[] = [], cuts: number[] = [], news: (Uint16Array | null)[] = [], away = new Map<string, { since: number; f: number; at: number[] }>(), came = new Map<string, number>(); let was: Shown | null = null, wanted = 0, gpu = 0, f = 0;
  const ACROSS = Math.ceil(run.w / TILE), TILES = ACROSS * Math.ceil(run.h / TILE), deepest = depth.stackTraceLimit; W = run.w; H = run.h; scenes = run.scenes ?? /[\\/]scenes[\\/]/; helpers = run.helpers ?? null; names.clear(); marks = new Map(); depth.stackTraceLimit = 14; on(run.page);
  try {
    await run.roll(times, (dots, t, part) => {
      const now = frameOf(dots.slice(), t, part); marks = new Map(); if (now.gpu) gpu++; let cut = false;
      if (was) {
        let changed = 0; for (let i = 0; i < now.dots.length; i += 7) if (now.dots[i] !== was.dots[i]) changed++;
        const lost = [...was.seen].filter(([by, s]) => s.at.length >= LEAST && (now.seen.get(by)?.n ?? 0) < 0.3 * s.n), kept = [...was.seen].filter(([by, s]) => s.at.length >= LEAST && now.seen.has(by)).length; cut = lost.length > 4 && lost.length > 1.5 * kept && changed * 7 > 0.4 * now.dots.length; if (cut) cuts.push(t);
        // what other lines draw now and did not draw before: a thing that is drawn by another line from now on is still there
        const fresh = new Set<number>(); if (lost.length) for (const [by, s] of now.seen) if ((was.seen.get(by)?.n ?? 0) < 0.3 * s.n) for (const i of s.at) fresh.add(i);
        for (const [by, s] of lost) { const other = s.at.reduce((n, i) => n + (fresh.has(i) ? 1 : 0), 0); if (other < 0.4 * s.at.length && !cut) away.set(by, { since: t, f, at: s.at }); }
        for (const [by, s] of now.seen) {
          const old = was.seen.get(by), gone = away.get(by); if (gone && s.n > 0.5 * gone.at.length && f > gone.f) { if (f - gone.f <= 6) pops.push({ kind: 'gone', t: gone.since, frames: f - gone.f, dots: gone.at.length, ...middle(gone.at), by }); away.delete(by); }
          if (s.at.length >= LEAST * 2 && (old?.n ?? 0) < 0.1 * s.n && !cut) came.set(by, f);
        }
        for (const [by, at] of came) if (at < f) { const s = was.seen.get(by); if (at === f - 1 && s && (now.seen.get(by)?.n ?? 0) < 0.1 * s.n && !cut) { const g = away.get(by); if (g?.f === f) away.delete(by); if (onHit(was.t)) wanted++; else pops.push({ kind: 'once', t: was.t, frames: 1, dots: s.at.length, ...middle(s.at), by }); } came.delete(by); }
      }
      // it did not come back
      for (const [by, g] of away) if (f - g.f > 6) { if (onHit(g.since)) wanted++; else pops.push({ kind: 'vanished', t: g.since, frames: 0, dots: g.at.length, ...middle(g.at), by }); away.delete(by); }
      news.push(was && !cut && !now.gpu && !was.gpu ? newIn(was.dots, now.dots) : null); was = now; f++;
    }, (p) => { page = p; });
  } finally { off(); depth.stackTraceLimit = deepest; }
  for (const [by, g] of away) if (onHit(g.since)) wanted++; else pops.push({ kind: 'vanished', t: g.since, frames: 0, dots: g.at.length, ...middle(g.at), by });
  // the jumps: a frame against the frames round it, tile by tile
  news.forEach((a, n) => {
    if (!a || n < 3) return; const near = news.slice(Math.max(0, n - ROUND), n + ROUND + 1).filter((v, i) => v && i !== Math.min(n, ROUND)) as Uint16Array[]; if (near.length < ROUND) return;
    let dots = 0, x = 0, y = 0, many = 0; for (let q = 0; q < TILES; q++) { const usual = near.reduce((m, v) => Math.max(m, v[q]!), 0); if (a[q]! < 90 || a[q]! < 2.5 * usual) continue; many++; dots += a[q]!; x += a[q]! * ((q % ACROSS) + 0.5) * TILE; y += a[q]! * (((q / ACROSS) | 0) + 0.5) * TILE; }
    if (many < 2) return; if (onHit(times[n]!)) wanted++; else pops.push({ kind: 'jump', t: times[n]!, frames: 1, dots, x: Math.round(x / dots), y: Math.round(y / dots), by: '' });
  });
  // what jumps again and again at one place does it in a rhythm, such as a figure that has eight drawings a second
  const still = pops.filter((p) => p.kind !== 'jump' || pops.filter((q) => q.kind === 'jump' && Math.abs(q.x - p.x) < 30 && Math.abs(q.y - p.y) < 24 && Math.abs(q.t - p.t) < 5).length < 3);
  return { pops: still.sort((a, b) => a.t - b.t), wanted, cuts, gpu, frames: times.length };
}
const SAYS = { gone: 'gone for', vanished: 'vanished', once: 'there for 1 frame', jump: 'jumps' } as const, ORDER = ['gone', 'vanished', 'once', 'jump'] as const;
const SURE = 3, CROWD = 5;
/** A time as minutes and seconds, as the lists have it. */
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;
/** The list for the console: the surest faults first, and one row for all that happens in one frame. More than CROWD lines that stop in one frame are a cut inside of a shot, such as a step of a camera. A
 *  line that does the same thing many times blinks, and has one row. `words` are the lines that write letters: they come and go with the song, so they have a list of their own, and only a word that is gone for a frame or two
 *  is a sure fault. */
export function popReport({ pops, wanted, cuts, gpu, frames }: Pops, words?: RegExp): string {
  const lines = (p: Pop, more: number) => `  ${SAYS[p.kind]}${p.kind === 'gone' ? ` ${p.frames} frame${p.frames > 1 ? 's' : ''}` : ''}  ${clock(p.t)}  ${p.dots} dots at ${p.x},${p.y}  ${p.by}${more ? `  (and ${more} more line${more > 1 ? 's' : ''})` : ''}`;
  const isWord = (p: Pop) => !!words?.test(p.by) && !(p.kind === 'gone' && p.frames < SURE), body: string[] = [], steps: number[] = [], letters: Pop[] = pops.filter(isWord);
  for (const kind of ORDER) {
    const at = new Map<string, Pop[]>(); for (const p of pops) if (p.kind === kind && !isWord(p)) { const key = p.t.toFixed(3); at.set(key, [...(at.get(key) ?? []), p]); }
    const by = new Map<string, { p: Pop; more: number; t: number[] }>();
    for (const list of at.values()) { list.sort((a, b) => b.dots - a.dots); const p = list[0]!; if (list.length > CROWD) { steps.push(p.t); continue; } const key = p.by || clock(p.t), row = by.get(key); if (!row) by.set(key, { p, more: list.length - 1, t: [p.t] }); else { row.t.push(p.t); if (p.dots > row.p.dots) { row.p = p; row.more = list.length - 1; } } }
    for (const { p, more, t } of [...by.values()].sort((a, b) => a.t.length - b.t.length || b.p.dots - a.p.dots)) body.push(lines(p, more) + (t.length > 1 ? `  (${t.length} times, ${clock(t[0]!)} to ${clock(t.at(-1)!)})` : ''));
  }
  const some = (t: number[]) => [...new Set(t.map((v) => v.toFixed(3)))].sort((a, b) => Number(a) - Number(b)).map((v) => clock(Number(v))), short = (l: string[]) => (l.length > 12 ? `${l.slice(0, 12).join(' ')} and ${l.length - 12} more` : l.join(' '));
  return [`${frames} pictures, ${body.length} rows to look at`, ...body, ...(steps.length ? [`many things change at once, as in a cut: ${short(some(steps))}`] : []), ...(cuts.length ? [`cuts: ${short(some(cuts))}`] : []), ...(letters.length ? [`words end in one frame: ${short(some(letters.map((p) => p.t)))}`] : []), ...(wanted ? [`${wanted} more are on a hit`] : []), ...(gpu ? [`${gpu} pictures have a part of the GPU: there only the drawing lines were looked at. Use pve still for the rest.`] : [])].join('\n');
}
