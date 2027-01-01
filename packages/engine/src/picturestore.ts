// Pictures that load when the song needs them, for a scene that puts its frames together from many of them (takes that show by
// cue, a puppet, cutouts). The scene tells the store what each moment shows (`plan`), asks for the pictures of the frame that it
// draws next (`need`, in a step of SceneCtx.beforeFrame) and reads them in its draw (`picture`). The store loads the others in the
// background, in the order of the song, and keeps at most `budget` bytes: the pictures that show soonest stay.
import type { SceneCtx } from './scene';
import { footageFrames, openFootage } from './footage';
import { SCALE } from './scale';

/** One picture of a source: `<source>:<frame>`, such as `j-finale:12` (pictureKey). */
export type PictureKey = string;

/** `at`: the part of its frame that the picture covers (x, y, width, height, as fractions). A clear border can be cut off. */
export interface StoredPicture { image: ImageBitmap; at: readonly [x: number, y: number, w: number, h: number] }

/** The `at` of a picture that is the whole frame. */
export const WHOLE: StoredPicture['at'] = [0, 0, 1, 1];

/** Where pictures come from: a footage asset (footageSource), image files, or a function that builds them from other pictures. */
export interface PictureSource {
  /** Number of frames. */
  count: number;
  /** Pixels of one frame in memory, before the first one is there (the store plans with it). */
  pixels: number;
  /** Frames that load well together: those from one key frame up to the next. 1: each one alone. */
  group: number;
  /** Loads these frames, all of one group. The store owns the pictures and closes them. */
  load(frames: readonly number[]): Promise<Map<number, StoredPicture>>;
  /** The store goes on with another source: free what only the next load would use. */
  rest?(): void;
}

export const pictureKey = (source: string, frame: number): PictureKey => `${source}:${frame}`;

/** Playback leaves the page this long between two loads (ms). */
const PAUSE = 8;
/** Frames of one load in the background: a frame that waits for another picture waits for no more than these. */
const STEPS = 4;
/** The rest of a group that started loads before the next picture of the song when it shows at most this much later (song seconds). */
const SOON = 2;
/** A frame that comes this soon after the last one (song seconds) is playback. */
const STEP = 0.25;
/** A picture that did not load is tried again after this time (ms). */
const RETRY = 5000;
/** A picture that shows now still counts as the next one (song seconds). */
const LATE = 0.05;

interface Urgent { promise: Promise<void>; resolve: () => void; reject: (e: unknown) => void }

export class PictureStore {
  private readonly loaded = new Map<PictureKey, StoredPicture>();
  private bytes = 0;
  /** Pictures that a frame waits for, in the order of the asking. */
  private readonly urgent = new Map<PictureKey, Urgent>();
  /** The pictures of the last two frames of each scene: they stay. */
  private readonly held = new Map<object, [Set<PictureKey>, Set<PictureKey>]>();
  /** When each picture shows (song seconds), and all of them in the order of the song. */
  private readonly uses = new Map<PictureKey, number[]>();
  private readonly order: [number, PictureKey][] = [];
  private sorted = true;
  /** Planned pictures that are not here. */
  private missing = 0;
  private readonly failed = new Set<PictureKey>();
  private running = false;
  private closed = false;
  /** The sources that stopped inside a group (the first frame of that group): the rest of it loads soon, while the decoder is there. */
  private readonly open = new Map<string, number>();
  private songT = 0;
  /** The next picture did not fit at this song time: no second try before the song has moved on. */
  private fullAt: number | null = null;
  private playing = false;
  private idle: ReturnType<typeof setTimeout> | undefined;
  private readonly budget: number;
  private readonly duration: number;

  /** `duration`: the length of the song (s), because it can loop. `budget`: bytes of pictures (default: no limit). */
  constructor(private readonly sources: Record<string, PictureSource>, o: { duration: number; budget?: number }) {
    this.duration = o.duration;
    this.budget = o.budget ?? Infinity;
  }

  /** The song shows `keys` at time `t`. Call it in Scene.init for each frame of the clip: Rehearsal (canvaswarm.ts) finds the keys. */
  plan(t: number, keys: Iterable<PictureKey>) {
    for (const k of keys) {
      const list = this.uses.get(k);
      if (!list) {
        this.uses.set(k, [t]);
        if (!this.loaded.has(k)) this.missing++;
      } else if (list.at(-1) !== t) list.push(t);
      else continue;
      this.order.push([t, k]);
    }
    this.sorted = false;
    this.fullAt = null;
  }

  /** The scene draws the frame at song time `t` now: call it in Scene.render. */
  drawing(t: number) {
    this.playing = t > this.songT && t - this.songT < STEP;
    this.songT = t;
    clearTimeout(this.idle);
    this.idle = setTimeout(() => { this.playing = false; }, 250);
    this.start();
  }

  has(key: PictureKey) { return this.loaded.has(key); }

  /** Picture `frame` of `source`. Throws when no step asked for it (`need`). */
  picture(source: string, frame: number): StoredPicture {
    const p = this.loaded.get(pictureKey(source, frame));
    if (!p) throw new Error(`picture store: ${pictureKey(source, frame)} is not loaded: no frame step asked for it (need)`);
    return p;
  }

  /** The next frame of `holder` (the scene) shows `keys`: null when all are here, else a promise of them, as a FrameHook returns it. */
  need(holder: object, keys: Set<PictureKey>): Promise<void> | null {
    this.held.set(holder, [keys, this.held.get(holder)?.[0] ?? keys]);
    const waits: Promise<void>[] = [];
    for (const k of keys) {
      if (this.loaded.has(k)) continue;
      let w = this.urgent.get(k);
      if (!w) {
        w = Promise.withResolvers<void>();
        void w.promise.catch(() => {});
        this.urgent.set(k, w);
      }
      waits.push(w.promise);
    }
    if (!waits.length) return null;
    this.start();
    return Promise.all(waits).then(() => {});
  }

  /** Closes all pictures. A load that runs closes its own. */
  dispose() {
    this.closed = true;
    clearTimeout(this.idle);
    for (const w of this.urgent.values()) w.reject(new Error('picture store: it is closed'));
    this.urgent.clear();
    for (const p of this.loaded.values()) p.image.close();
    this.loaded.clear();
    this.held.clear();
    this.bytes = 0;
  }

  private sort() {
    if (this.sorted) return;
    this.order.sort((a, b) => a[0] - b[0]);
    for (const list of this.uses.values()) list.sort((a, b) => a - b);
    this.sorted = true;
  }

  /** Song seconds until `key` shows next. Infinity: never. */
  private wait(key: PictureKey) {
    const list = this.uses.get(key);
    if (!list) return Infinity;
    for (const at of list) if (at >= this.songT - LATE) return at - this.songT;
    return list[0]! + this.duration - this.songT;
  }

  private size(key: PictureKey) {
    const p = this.loaded.get(key);
    return 4 * (p ? p.image.width * p.image.height : this.sources[sourceOf(key)]?.pixels ?? 0);
  }

  private add(key: PictureKey, p: StoredPicture) {
    this.drop(key);
    this.loaded.set(key, p);
    this.bytes += this.size(key);
    if (this.uses.has(key)) this.missing--;
  }

  private drop(key: PictureKey) {
    const p = this.loaded.get(key);
    if (!p) return;
    this.bytes -= this.size(key);
    this.loaded.delete(key);
    p.image.close();
    if (this.uses.has(key)) this.missing++;
  }

  /** Makes room for `bytes`. `within`: only pictures that show later than that many seconds from now may go. */
  private room(bytes: number, within = -1): boolean {
    if (this.bytes + bytes <= this.budget) return true;
    const keep = new Set<PictureKey>();
    for (const sets of this.held.values()) for (const set of sets) for (const k of set) keep.add(k);
    const far: [number, PictureKey][] = [];
    for (const k of this.loaded.keys()) if (!keep.has(k)) far.push([this.wait(k), k]);
    far.sort((a, b) => b[0] - a[0]);
    for (const [w, k] of far) {
      if (w <= within) return false;
      this.drop(k);
      if (this.bytes + bytes <= this.budget) return true;
    }
    return false;
  }

  /** The next picture to load: one that a frame waits for, else the one that shows next and is not here. */
  private next(): { key: PictureKey; urgent: boolean } | null {
    for (const key of this.urgent.keys()) return { key, urgent: true };
    if (this.missing <= 0 || (this.fullAt !== null && Math.abs(this.songT - this.fullAt) < STEP)) return null;
    this.fullAt = null;
    this.sort();
    const n = this.order.length, from = this.songT - LATE;
    let lo = 0, hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.order[mid]![0] < from) lo = mid + 1;
      else hi = mid;
    }
    for (let k = 0; k < n; k++) {
      let key = this.order[(lo + k) % n]![1];
      if (this.loaded.has(key) || this.failed.has(key)) continue;
      const until = this.wait(key) + SOON;
      for (const [name, start] of this.open) {
        const near = this.left(name, start).map((i) => pictureKey(name, i)).filter((x) => this.wait(x) <= until);
        if (near.length) { key = near[0]!; break; }
        this.open.delete(name);
      }
      // (a picture that shows later than all that are here waits)
      if (this.room(this.size(key), this.wait(key))) return { key, urgent: false };
      this.fullAt = this.songT;
      return null;
    }
    return null;
  }

  private start() {
    if (this.running || this.closed) return;
    const first = this.next();
    if (!first) return;
    this.running = true;
    void this.run(first).finally(() => {
      this.running = false;
      // (a frame can ask in the moment between the last look of `run` and its end)
      if (this.urgent.size) this.start();
    });
  }

  private async run(job: { key: PictureKey; urgent: boolean } | null) {
    /** The sources with a decoder of their own. */
    const busy = new Set<string>();
    for (; job && !this.closed; job = this.next()) {
      const { key, urgent } = job, name = sourceOf(key), first = Number(key.slice(name.length + 1)), source = this.sources[name];
      if (!source || !(Number.isInteger(first) && first >= 0 && first < source.count)) {
        this.fail([key], new Error(`picture store: there is no picture ${key}`));
        continue;
      }
      for (const other of busy) {
        if (other === name || this.open.has(other)) continue;
        this.sources[other]!.rest?.();
        busy.delete(other);
      }
      busy.add(name);
      const start = first - (first % source.group), frames = this.batch(name, source, start, first, urgent);
      try {
        const made = await source.load(frames);
        if (this.closed) {
          for (const p of made.values()) p.image.close();
          break;
        }
        let bytes = 0;
        for (const { image } of made.values()) bytes += 4 * image.width * image.height;
        this.room(bytes);
        for (const [i, p] of made) {
          const k = pictureKey(name, i);
          this.add(k, p);
          this.urgent.get(k)?.resolve();
          this.urgent.delete(k);
        }
        const lost = frames.filter((i) => !made.has(i));
        if (lost.length) throw new Error(`picture store: ${name} did not give frames ${lost.join(', ')}`);
      } catch (e) {
        console.error(`picture store: ${name}, frames ${frames.join(', ')}:`, e);
        this.fail(frames.map((i) => pictureKey(name, i)).filter((k) => !this.loaded.has(k)), e);
      }
      if (this.left(name, start).length) this.open.set(name, start);
      else this.open.delete(name);
      // (a frame that waits does not wait longer)
      await new Promise((resolve) => setTimeout(resolve, this.playing && !this.urgent.size ? PAUSE : 0));
    }
    for (const name of busy) this.sources[name]!.rest?.();
    this.open.clear();
  }

  /** The frames of the group from `start` that the song shows and that are not here. */
  private left(name: string, start: number): number[] {
    const source = this.sources[name]!, out: number[] = [];
    for (let i = start; i < Math.min(source.count, start + source.group); i++) {
      const k = pictureKey(name, i);
      if (!this.loaded.has(k) && !this.failed.has(k) && this.uses.has(k)) out.push(i);
    }
    return out;
  }

  /**
   * The frames of one load. Urgent: those of the group that a frame waits for. Else `first` and the next ones of its group. The whole
   * group loads before another source gets its turn (`open`): a decoder that stops starts again at the key frame.
   */
  private batch(name: string, source: PictureSource, start: number, first: number, urgent: boolean): number[] {
    if (urgent) return Array.from({ length: source.group }, (_, k) => start + k).filter((i) => i < source.count && this.urgent.has(pictureKey(name, i)));
    const room = Math.floor((this.budget - this.bytes) / (4 * source.pixels));
    return this.left(name, start).filter((i) => i >= first).slice(0, Math.max(1, Math.min(STEPS, room)));
  }

  private fail(keys: PictureKey[], e: unknown) {
    for (const k of keys) {
      this.failed.add(k);
      this.urgent.get(k)?.reject(e);
      this.urgent.delete(k);
    }
    setTimeout(() => {
      for (const k of keys) this.failed.delete(k);
      this.start();
    }, RETRY);
  }
}

/** The source of a key (a source name can have a colon in it, a frame number cannot). */
const sourceOf = (key: PictureKey) => key.slice(0, key.lastIndexOf(':'));

/**
 * The frames of footage asset `id` as a source. A clear border is cut off. At the output scale 0.5x a picture has half its width
 * and height: the small web pack of a wide file, else a smaller copy. Write the id as a string literal at the call.
 */
export async function footageSource(ctx: Pick<SceneCtx, 'asset' | 'assetInfo'>, id: string): Promise<PictureSource> {
  const pack = ctx.assetInfo(id).intra, { width = 0, height = 0 } = ctx.assetInfo(id).media ?? {};
  if (!pack) throw new Error(`asset '${id}' has no current intra pack: run pve assets intra ${id}`);
  const { count, index } = await openFootage(pack, `'${id}'`);
  return {
    count, group: index.gop, pixels: width * height * (SCALE < 1 ? 0.25 : 1),
    async load(frames) {
      const film = await footageFrames(ctx, id, { frames, trim: true }), small = SCALE < 1 && film.width >= width;
      const out = new Map<number, StoredPicture>();
      for (const i of frames) {
        const { x, y, w, h } = film.box(i), image = film.image(i);
        out.set(i, { image: small ? await halfPicture(image) : image, at: [x / film.width, y / film.height, w / film.width, h / film.height] });
      }
      return out;
    },
    // (the store has the pictures: the decoder and the frames that it keeps for playback can go)
    rest: () => void openFootage(pack, `'${id}'`).then((f) => f.close(), () => {}),
  };
}

let desk: OffscreenCanvas | undefined;

/**
 * A copy of `image` at half its width and height. It closes `image`. A canvas makes the copy: `createImageBitmap` with a new size
 * gives an opaque picture in Firefox when the picture is a part of raw pixels, as those of `footageFrames` are.
 */
export async function halfPicture(image: ImageBitmap): Promise<ImageBitmap> {
  const w = Math.ceil(image.width / 2), h = Math.ceil(image.height / 2);
  desk ??= new OffscreenCanvas(w, h);
  // (a new size clears the canvas, and so does the hand-over of its picture)
  if (desk.width !== w) desk.width = w;
  if (desk.height !== h) desk.height = h;
  const c = desk.getContext('2d');
  if (!c) throw new Error('halfPicture: no canvas memory');
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, 0, 0, w, h);
  image.close();
  return desk.transferToImageBitmap();
}
