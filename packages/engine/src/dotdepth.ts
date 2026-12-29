// Who is in front of whom, on a page of dots (`dotpage`). A scene gives its things in any order, and says for each one where it stands:
// `z` is the row of its feet on the floor, and a larger `z` is nearer to us. No scene needs a sort or a hit test of its own.
//   DotDepth     add, then draw: the things from the back to the front. It keeps the depth of each dot, so that wind, a ribbon or a spark can go
//                between them dot by dot (`over`, `dot`). `between` is for what lies between the rows: water, a gust.
//   inDepth      only the order, for a scene that draws on a page of another kind.
//   depthFaults  what an eye would see as a fault: two things on the same row that cover each other, and two that change their order while they do.
//
// What stands on another thing (`on`) has the place of that thing: a cat on a television, a cup in a hand. `under` puts it behind that thing.
import { blend, abgr, type DotPage } from './dotpage';

/** Where a thing stands. */
export interface InDepth {
  /** Its name, once in a frame. `on` and the faults use it. */
  name: string;
  /** The row of its feet, or for a view into the distance how far it is, below 0. A thing `on` another one has none. */
  z?: number;
  /** The thing that it stands on, or that holds it. */
  on?: string;
  /** It is behind the thing that it is `on`. */
  under?: boolean;
  /** The order of things in the same place: a larger one is in front (default 0). Equal ones keep the order of `add`. */
  rank?: number;
}
export interface DepthItem<P extends DotPage = DotPage> extends InDepth {
  /** Draws it on an empty page of its own. A `direct` thing and one of `glass` draw on the page itself. */
  draw: (p: P) => void;
  /** It reads the page or changes it in place, such as a figure with a soft shadow. Its dots are those that it changes. */
  direct?: boolean;
  /** How much of it is there, 0 to 1 (default 1). */
  k?: number;
  /** It reads what is behind it: light, a shadow, water. It has no depth of its own. */
  glass?: boolean;
}
/** The order of one frame, for `depthFaults`. */
export interface DepthFrame {
  /** The things from the back to the front. */
  order: readonly string[];
  /** For two things that cover each other: the one behind, the one in front, and how many dots it covers. */
  covers: readonly { back: string; front: string; dots: number; /** Both are on the same row, and no `rank` or `on` says who is in front. */ tie: boolean }[];
}
export interface DepthFault { kind: 'tie' | 'swap'; back: string; front: string; dots: number }

export class DotDepth<P extends DotPage & { t: number }> {
  /** Keeps `frame` for `depthFaults`. It costs a little for each dot. */
  watch = false;
  /** Keeps the depth of each dot, for `over` and `dot`. Without it, `direct` things cost nothing more than their drawing. */
  depths = true;
  frame: DepthFrame = { order: [], covers: [] };
  private items: DepthItem<P>[] = [];
  private gaps: ((p: P, from: number, to: number) => void)[] = [];
  private was = new Uint32Array(0);
  private stage: P | null = null;
  private depth = new Float32Array(0);
  private owner = new Int16Array(0);
  private w = 0;
  /** `make` gives an empty page as large as the page of the scene. It is made with the first drawing. */
  constructor(private readonly make: () => P) {}

  add(item: DepthItem<P>): this {
    this.items.push(item);
    return this;
  }

  /** Calls `draw` before the first thing, between two rows of things, and after the last one, with the rows `from` (not in it) to `to` (in it). So it draws there
   *  what lies behind the things at `to` and before those at `from`. */
  between(draw: (p: P, from: number, to: number) => void): this {
    this.gaps.push(draw);
    return this;
  }

  /** Draws all that was added since the last time on `p`, from the back to the front. */
  draw(p: P): void {
    const n = p.dots.length, { watch, gaps } = this, keeps = watch || this.depths, all = sorted(this.items), covers = new Map<number, number>();
    this.items = [];
    this.gaps = [];
    if (keeps) {
      if (this.depth.length !== n) {
        this.depth = new Float32Array(n);
        this.owner = new Int16Array(n);
        this.w = p.w;
      }
      this.depth.fill(-Infinity);
      if (watch) this.owner.fill(-1);
    }
    const { depth, owner } = this;
    let last = -Infinity;
    all.forEach(({ item, z }, id) => {
      if (z > last) {
        for (const draw of gaps) draw(p, last, z);
        last = z;
      }
      const k = Math.round(Math.max(0, Math.min(1, item.k ?? 1)) * 32);
      if (!k) return;
      const own = !item.glass && !item.direct;
      if (!own && k === 32 && (item.glass || !keeps)) {
        item.draw(p);
        return;
      }
      // the dots of the thing: those on its own page, or those of the page that it has changed
      let from: Uint32Array, was: Uint32Array | null = null;
      if (own) {
        const s = (this.stage ??= this.make());
        if (s.w !== p.w || s.h !== p.h) throw new Error(`DotDepth: its page is ${s.w} x ${s.h}, and the scene has ${p.w} x ${p.h}`);
        s.t = p.t;
        s.dots.fill(0);
        item.draw(s);
        from = s.dots;
      } else {
        if (this.was.length !== n) this.was = new Uint32Array(n);
        was = this.was;
        was.set(p.dots);
        item.draw(p);
        from = p.dots;
      }
      for (let i = 0; i < n; i++) {
        const v = from[i]!;
        if (was ? v === was[i] : !v) continue;
        if (k < 32) p.dots[i] = blend(was ? was[i]! : p.dots[i]!, v, k);
        else if (own) p.dots[i] = v;
        if (!keeps || item.glass) continue;
        depth[i] = z;
        if (!watch) continue;
        const back = owner[i]!;
        if (back >= 0) covers.set(back * 4096 + id, (covers.get(back * 4096 + id) ?? 0) + 1);
        owner[i] = id;
      }
    });
    for (const draw of gaps) draw(p, last, Infinity);
    if (watch) {
      this.frame = {
        order: all.map((q) => q.item.name),
        covers: [...covers].map(([key, dots]) => {
          const a = all[key >> 12]!, b = all[key & 4095]!;
          return { back: a.item.name, front: b.item.name, dots, tie: a.root !== b.root && Math.abs(a.z - b.z) < 0.5 && (a.root.rank ?? 0) === (b.root.rank ?? 0) };
        }),
      };
    }
  }

  /** True when nothing of the last `draw` is nearer to us than `z` at a dot of the page. */
  over(x: number, y: number, z: number): boolean {
    x = Math.round(x);
    y = Math.round(y);
    return x < 0 || x >= this.w || y < 0 || y * this.w + x >= this.depth.length || this.depth[y * this.w + x]! <= z;
  }

  /** One dot of a thing that has another depth at each of its dots, after `draw`: a gust, a ribbon, a feather. */
  dot(p: P, x: number, y: number, z: number, c: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= p.w || y < 0 || y >= p.h || !this.over(x, y, z)) return;
    p.dots[y * p.w + x] = abgr(c);
    this.depth[y * p.w + x] = z;
  }
}

/** The things from the back to the front. Each one takes with it what is `on` it. It makes a new list. */
export const inDepth = <T extends InDepth>(items: readonly T[]): T[] => sorted(items).map((q) => q.item);

interface Placed<T extends InDepth> { item: T; z: number; root: T }
function sorted<T extends InDepth>(items: readonly T[]): Placed<T>[] {
  const names = new Set<string>(), held = new Map<string, T[]>(), roots: T[] = [], out: Placed<T>[] = [];
  for (const q of items) {
    if (names.has(q.name)) throw new Error(`DotDepth: two things have the name ${q.name}`);
    names.add(q.name);
    if (q.on === undefined) {
      if (q.z === undefined || Number.isNaN(q.z)) throw new Error(`DotDepth: ${q.name} has no z, and it is on nothing`);
      roots.push(q);
    } else if (held.has(q.on)) held.get(q.on)!.push(q);
    else held.set(q.on, [q]);
  }
  const byRank = (a: T, b: T) => (a.rank ?? 0) - (b.rank ?? 0);
  const put = (item: T, z: number, root: T) => {
    const mine = held.get(item.name)?.sort(byRank);
    if (mine) for (const q of mine) if (q.under) put(q, z, root);
    out.push({ item, z, root });
    if (mine) for (const q of mine) if (!q.under) put(q, z, root);
  };
  for (const q of roots.sort((a, b) => a.z! - b.z! || byRank(a, b))) put(q, q.z!, q);
  if (out.length < items.length) {
    const lost = items.find((q) => !out.some((o) => o.item === q))!;
    throw new Error(`DotDepth: ${lost.name} is on ${lost.on}, which is not here`);
  }
  return out;
}

/** The faults of the order in the frame `now`. A `tie`: two things on the same row cover each other, so only the order of `add` says who is in front. A
 *  `swap`: they covered each other in the frame `before` too, the other way round, so one of them pops through the other. Fewer than `least` dots do not count. */
export function depthFaults(before: DepthFrame | null, now: DepthFrame, least = 4): DepthFault[] {
  const out: DepthFault[] = [], was = new Map((before?.covers ?? []).map((c) => [`${c.back}\n${c.front}`, c.dots]));
  for (const { back, front, dots, tie } of now.covers) {
    if (dots < least) continue;
    if (tie) out.push({ kind: 'tie', back, front, dots });
    if ((was.get(`${front}\n${back}`) ?? 0) >= least) out.push({ kind: 'swap', back, front, dots });
  }
  return out;
}
