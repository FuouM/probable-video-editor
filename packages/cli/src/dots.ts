// `pve dots`: the pictures of a video of dots (`@pve/engine/dotpage`) without a browser. The page is made on the CPU, so Bun can run the scene itself and
// take the dots before they go to the GPU. A pass of the GPU does not run here, and `gpu` says so. A project describes itself in `video/dots.ts` (`DotVideo`).
import { nothing } from './dots-dom';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ResolvedClip } from '@pve/core';
import { AudioData } from '@pve/engine/audio';
import type { DotActor } from '@pve/engine/dotcast';
import { depthFaults, type DepthFrame } from '@pve/engine/dotdepth';
import { DotPage } from '@pve/engine/dotpage';
import { findPops, popReport } from '@pve/engine/dotpops';
import { figureFaults, figureReport, type FigureFrame } from '@pve/engine/dotfigures';
import type { DotLetters, DotPick, DotVideo } from '@pve/engine/dotvideo';
import { Lyrics } from '@pve/engine/lyrics';
import type { Scene, SceneClass, SceneCtx } from '@pve/engine/scene';
import { PixelFont } from '@pve/engine/type';
import { engineLines } from '../../../app/scripts/inputs';
import { CliError, UsageError } from './out';
import type { Image } from './png';
import { clipAt, SCENES_DIR, type Project } from './project';

/** Dots in a box: a uint32 each, as `DotPage` holds them. 0 is empty. */
export interface Picture { w: number; h: number; dots: Uint32Array; label: string; /** A pass of the GPU is missing in it. */ gpu?: boolean }

// ---- the letters: a project has them as dots, as `PixelFont` makes them in the browser, so no canvas is needed ---------------------------------------------
const BOX = [16, '00000' + '0fff8' + '08008'.repeat(13) + '0fff8' + '00000'.repeat(2)] as const;
class Letters {
  /** Letters that a scene asks for and the font does not have. They are drawn as an empty box. */
  readonly missing = new Set<string>();
  constructor(private readonly font: DotLetters) {}
  width(s: string, tracking = 0) { return [...s].reduce((n, ch) => n + (this.font[ch] ?? BOX)[0] + tracking, 0) - (s ? tracking : 0); }
  draw(out: { put(x: number, y: number, i: number): void }, s: string, x: number, y: number, i: number, tracking = 0) {
    for (const ch of s) {
      if (!this.font[ch]) this.missing.add(ch);
      const [wide, rows] = this.font[ch] ?? BOX;
      for (let b = 0; b < 18; b++) {
        const bits = parseInt(rows.slice(b * 5, b * 5 + 5), 16);
        for (let a = 0; a < 17; a++) if ((bits >> (16 - a)) & 1) out.put(x + a, y + b - 14, i);
      }
      x += wide + tracking;
    }
    return x;
  }
}

/** The largest page in a field of a scene. */
function pageIn(scene: Scene, id: string): { page: DotPage } {
  const pages = Object.values(scene).filter((v): v is DotPage => v instanceof DotPage).sort((a, b) => b.w * b.h - a.w * a.h);
  if (!pages[0]) throw new CliError({ rule: 'dots', message: `the scene of clip '${id}' has no page of dots in a field`, fix: 'write video/dots.ts and give the page of a scene there (DotVideo of @pve/engine/dotvideo). For a video with no page of dots, use pve still' });
  return { page: pages[0] };
}
export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;

interface Film { scene: Scene; clip: ResolvedClip; start: number; end: number }

/** The video of a project as dots. */
export class DotFilm {
  readonly font: Letters;
  private readonly audio: AudioData;
  private readonly lyrics: Lyrics;
  private readonly classes = new Map<string, SceneClass>();
  constructor(private readonly p: Project, readonly about: DotVideo) {
    const { timing, features } = p.song;
    this.font = new Letters(about.font ?? {});
    this.audio = new AudioData({ duration: p.resolved.duration, bpm: p.timing.bpm, beats: timing.beats, downbeats: timing.downbeats, sections: timing.sections, fps: features.fps, envelopes: features.envelopes, onsets: features.onsets });
    this.lyrics = new Lyrics({ lines: engineLines(p.song) });
  }
  static async open(p: Project): Promise<DotFilm> {
    const file = path.join(p.dir, 'video/dots.ts');
    return new DotFilm(p, existsSync(file) ? ((await import(file)) as { default: DotVideo }).default : {});
  }

  private async open(clip: ResolvedClip, start: number, end: number): Promise<Film> {
    if (!clip.scene) throw new CliError({ rule: 'dots', message: `clip '${clip.id}' has no scene`, fix: 'give it one in video/video.json' });
    const ctx = {
      renderer: nothing, comp: nothing, audio: this.audio, lyrics: this.lyrics, W: 1920, H: 1080, fps: this.p.resolved.fps, id: clip.id, params: clip.params ?? {}, start, end,
      asset: () => '', assetInfo: () => nothing, beforeFrame() {}, mapTileMask() {}, ensureClip: async () => {}, renderClip: () => null, slice() {}, memo: <T>(_: string, compute: () => T) => compute(),
    } satisfies Record<keyof Omit<SceneCtx, 'projectUrl'>, unknown>;
    try {
      let make = this.classes.get(clip.scene);
      if (!make) this.classes.set(clip.scene, (make = ((await import(path.join(this.p.dir, SCENES_DIR, `${clip.scene}.ts`))) as { default: SceneClass }).default));
      const scene = new make(ctx as unknown as SceneCtx);
      await scene.init();
      return { scene, clip, start, end };
    } catch (e) {
      throw new CliError({ rule: 'dots', message: `the scene of clip '${clip.id}' does not load without a browser: ${e instanceof Error ? e.message : e}`, fix: 'use pve still' });
    }
  }
  /** The time of each `render` of the scenes so far, in ms, when a caller sets a list here (`pve dots --time`). */
  cost: { t: number; ms: number }[] | null = null;
  private at({ scene, clip: { id }, start, end }: Film, t: number, dt: number): Picture {
    const beat = this.audio.beatAt(t), bar = this.audio.barAt(t);
    const from = this.cost ? performance.now() : 0;
    scene.render({ t, ft: t, dt, lt: t - start, p: (t - start) / (end - start), start, end, seeked: dt === 0, preroll: false, beat, bar, beatPhase: beat - Math.floor(beat), barPhase: bar - Math.floor(bar), a: this.audio.sample(t), under: null, tin: 1, tout: 1 }, nothing);
    this.cost?.push({ t, ms: performance.now() - from });
    const { page, gpu } = this.pageOf(scene, id);
    return { w: page.w, h: page.h, dots: page.dots.slice(), label: clock(t), gpu: !!gpu };
  }
  private pageOf(scene: Scene, id: string): { page: DotPage; gpu?: boolean } { return this.about.page?.(scene) ?? pageIn(scene, id); }

  /** The page at each of the times, in seconds of the song. */
  async film(times: readonly number[], drawn?: (t: number) => void): Promise<Picture[]> {
    const out: Picture[] = [];
    await this.roll(times, (p, t) => { out.push(p); drawn?.(t); });
    return out;
  }
  /** The same for a long run of times: each picture goes to `got` and is not kept. `starts` gets the page of each new scene before its first picture. */
  async roll(times: readonly number[], got: (p: Picture, t: number) => void, starts?: (page: DotPage) => void): Promise<void> {
    PixelFont.load = async () => this.font as unknown as PixelFont;
    let now: Film | null = null;
    for (const [i, t] of times.entries()) {
      const clip = clipAt(this.p, t), was = times[i - 1];
      if (!clip) throw new CliError({ rule: 'dots', message: `no clip at ${clock(t)}`, fix: 'pve outline lists the clips' });
      // one scene for a run of times, as one clip has, and a new one after a jump
      const same: boolean = !!now && t >= was! && t <= now.end && (this.about.anywhere ? clip.scene === now.clip.scene : clip.id === now.clip.id);
      if (!same) {
        if (this.about.anywhere) {
          let j = i;
          while (j + 1 < times.length && times[j + 1]! >= times[j]! && times[j + 1]! - times[j]! < 1) j++;
          now = await this.open(clip, Math.max(0, t - 0.01), times[j]! + 0.01);
        } else now = await this.open(clip, clip.start, clip.end);
        starts?.(this.pageOf(now.scene, clip.id).page);
      }
      got(this.at(now!, t, same ? t - was! : 0), t);
    }
  }

  /** What an eye would see as a fault of the order in depth: each fault once, with the times where it is. */
  async orderFaults(times: readonly number[]): Promise<{ fault: string; at: number[]; dots: number }[]> {
    const spaces = this.about.depth ?? [], found = new Map<string, { fault: string; at: number[]; dots: number }>(), before = new Map<(typeof spaces)[number], DepthFrame>();
    for (const s of spaces) s.watch = true;
    await this.film(times, (t) => {
      for (const s of spaces) {
        const was = before.get(s);
        if (s.frame === was || !s.frame.order.length) continue;
        before.set(s, s.frame);
        for (const { kind, back, front, dots } of depthFaults(was ?? null, s.frame)) {
          const fault = kind === 'tie' ? `${back} and ${front} are on one row` : `${front} pops before ${back}`, f = found.get(fault) ?? { fault, at: [], dots: 0 };
          f.at.push(t);
          f.dots = Math.max(f.dots, dots);
          found.set(fault, f);
        }
      }
    });
    for (const s of spaces) s.watch = false;
    return [...found.values()];
  }

  /** What vanishes, blinks or jumps in these frames, as a list. A change on one of the `hits` is wanted. */
  async pops(times: readonly number[]): Promise<string> {
    const { methods = [], helpers, words = /^$/, hits } = this.about.pops ?? {};
    let page: DotPage | null = null;
    await this.roll(times.slice(0, 1), () => {}, (p) => { page = p; });
    const { w, h } = page! as DotPage;
    const pops = await findPops({
      times, w, h, page: { prototype: Object.getPrototypeOf(page) as DotPage, methods }, helpers,
      hits: hits?.(times[0]! - 1, times.at(-1)! + 1), roll: (all, got, starts) => this.roll(all, (p, t) => got(p.dots, t, !!p.gpu), starts),
    });
    return popReport(pops, words);
  }

  /** Who is drawn in each frame, for `figureFaults`. */
  async figures(times: readonly number[]): Promise<FigureFrame[]> {
    const watch = this.about.figures;
    if (!watch) throw new CliError({ rule: 'dots', message: 'this video does not tell who is drawn', fix: 'give a FigureWatch of @pve/engine/dotfigures as `figures` in video/dots.ts, and call its `saw` where a figure is drawn' });
    const frames: FigureFrame[] = [];
    let was: Uint32Array | null = null;
    watch.on = true;
    try {
      await this.roll(times, ({ dots }, t) => {
        let other = 0;
        if (was) for (let i = 0; i < dots.length; i += 7) if (dots[i] !== was[i]) other++;
        frames.push({ t, seen: watch.take(), cut: other * 7 > 0.85 * dots.length });
        was = dots;
      }, () => { watch.take(); });
    } finally { watch.on = false; }
    return frames;
  }
  /** The list of `--figures`: where a figure is missing for a moment, or changes its look all at once. */
  figureList(frames: readonly FigureFrame[]): string { return figureReport(figureFaults(frames), frames.length, this.about.pops?.hits?.(frames[0]!.t - 1, frames.at(-1)!.t + 1)); }

  /** `bench` of the list, or `_cast#bench`: something that `scenes/_cast.ts` exports, an actor or a function that makes one without arguments. */
  private async actorOf(name: string, pick: DotPick): Promise<DotActor> {
    const [file, key] = name.split('#') as [string, string?];
    if (key === undefined) {
      const make = Object.hasOwn(this.about.things ?? {}, file) ? this.about.things![file] : undefined;
      if (!make) throw new UsageError(`no thing with the name ${name}: "list" prints them`);
      return make(pick);
    }
    const from = path.join(this.p.dir, SCENES_DIR, `${file}.ts`);
    if (!/^[\w-]+$/.test(file) || !existsSync(from)) throw new UsageError(`${file} is not a file of ${SCENES_DIR}/`);
    const it = ((await import(from)) as Record<string, unknown>)[key];
    if (typeof it !== 'function') throw new UsageError(`${SCENES_DIR}/${file}.ts does not export a function ${key}`);
    const actor: unknown = it.length === 3 ? it : it();
    if (typeof actor !== 'function') throw new UsageError(`${name} is not an actor`);
    return actor as DotActor;
  }
  /** A thing alone at each of the times, all in one box. */
  async thing(name: string, times: readonly number[], pick: DotPick): Promise<Picture[]> {
    const actor = await this.actorOf(name, pick), blank = this.about.blank ?? (() => new DotPage(320, 180));
    const pages = times.map((t) => { const p = blank(t); actor(p, p.w >> 1, Math.round((p.h * 2) / 3)); return p; }), { w, h } = pages[0]!;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (const { dots } of pages) for (let i = 0; i < dots.length; i++) if (dots[i]) {
      const x = i % w, y = (i / w) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) throw new UsageError(`${name} draws nothing`);
    return pages.map(({ dots }, i) => crop({ w, h, dots, label: times.length > 1 ? `${name} ${times[i]!.toFixed(2)}` : name }, x0, y0, x1 - x0 + 1, y1 - y0 + 1));
  }

  /** All pictures on one sheet, each dot `zoom` pixels wide, with the label over each one. Empty dots are a grey check. */
  sheet(all: readonly Picture[], zoom: number, columns: number): Image {
    const gap = 4, head = 20, title = (p: Picture) => p.label + (p.gpu ? ' NO GPU PASS' : ''), label = this.about.font ? this.font : null;
    const cw = Math.max(...all.map((p) => Math.max(p.w * zoom, label?.width(title(p)) ?? 0))), ch = Math.max(...all.map((p) => p.h)) * zoom + head;
    const w = columns * (cw + gap) + gap, h = Math.ceil(all.length / columns) * (ch + gap) + gap, px = new Uint32Array(w * h).fill(0xff201818);
    all.forEach((p, n) => {
      const x0 = gap + (n % columns) * (cw + gap), y0 = gap + Math.floor(n / columns) * (ch + gap);
      label?.draw({ put: (x, y) => { if (x < x0 + cw && y >= 0) px[y * w + x] = p.gpu ? 0xff60a0ff : 0xffe0e8f0; } }, title(p), x0, y0 + 14, 0);
      for (let j = 0; j < p.h * zoom; j++) for (let i = 0; i < p.w * zoom; i++) {
        const a = (i / zoom) | 0, b = (j / zoom) | 0;
        px[(y0 + head + j) * w + x0 + i] = p.dots[b * p.w + a]! || GROUND[(a + b) & 1]!;
      }
    });
    return { width: w, height: h, data: new Uint8Array(px.buffer) };
  }
}
const GROUND = [0xff5a4a50, 0xff64545a] as const;

export function crop(p: Picture, x: number, y: number, w: number, h: number): Picture {
  if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > p.w || y + h > p.h) throw new UsageError(`the crop ${x},${y},${w},${h} is not inside ${p.w} x ${p.h}`);
  const dots = new Uint32Array(w * h);
  for (let j = 0; j < h; j++) dots.set(p.dots.subarray((y + j) * p.w + x, (y + j) * p.w + x + w), j * w);
  return { ...p, w, h, dots };
}

/** What changes from one picture to the next: `changed` dots, and `back` of them that are as before one picture later. A dot
 *  that shakes, or a thing that is there or away for one frame, is in `back`. */
export const changes = (all: readonly Picture[]) => all.slice(1).map((p, i) => {
  const a = all[i]!.dots, b = p.dots, c = all[i + 2]?.dots;
  let changed = 0, back = 0;
  for (let n = 0; n < b.length; n++) if (a[n] !== b[n]) { changed++; if (c && a[n] === c[n]) back++; }
  return { label: p.label, changed, back };
});
