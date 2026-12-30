// The running order of the video: one scene serves every clip of video.json, with a list of shots by bar. It draws no
// picture of its own.
import type * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Layer2D, clearRT } from '@pve/engine/gl';
import type { Line } from '@pve/engine/lyrics';
import { PixelFont } from '@pve/engine/type';
import { clamp } from '@pve/engine/util';

/** What a shot gets on each frame. All times are song seconds. */
export interface Cue {
  t: number;
  /** Seconds since the cut, seconds of the shot, and 0..1 through it. */
  lt: number;
  dur: number;
  p: number;
  from: number;
  beat: number;
  bar: number;
  beatPhase: number;
  /** The line that is sung now, or the last one of this shot. */
  line: Line | null;
}
export interface Shot<K> {
  /** Bar and beat of the cut, as `pve outline` prints them ('49.1'), or seconds of the song. */
  at: string | number;
  name: string;
  draw: (k: K, q: Cue) => void;
}

/** A full version: subclasses give the kit that the shots draw with, and the shots of the whole song in order. */
export abstract class Show<K> extends Scene {
  protected page = new Layer2D();
  protected font!: PixelFont;
  private cuts: number[] = [];
  protected abstract shots: readonly Shot<K>[];
  protected abstract kit(): K;
  /** Moments of the song whose frame is much slower than the ones after it, because it is the first one with its things. They are drawn once at load, so that they are fast in the video. */
  protected rehearsal: readonly number[] = [];
  /** Runs before the shot draws. */
  protected begin(_k: K, _q: Cue): void {}
  /** Puts the finished picture on the page (a dot grid does it here). */
  protected flush(_k: K, _q: Cue): void {}
  /** The picture as a texture: the page. A version whose picture is only dots gives a texture of the dots, which is faster. */
  protected picture(_k: K): THREE.Texture { return this.page.upload(); }
  private k!: K;

  /** The time of 'bar.beat'. */
  time(at: string): number {
    const [bar, beat] = at.split('.').map(Number) as [number, number], a = this.ctx.audio, t = a.downbeats[bar - 1];
    if (t === undefined) throw new Error(`no bar ${bar}`);
    return t + ((beat || 1) - 1) * (60 / a.bpm);
  }
  override async init() {
    this.font = await PixelFont.load('DotGothic16', this.ctx.asset('dotgothic16'), 16, 'あいうアイウ');
    this.cuts = this.shots.map((s, i) => (!i ? 0 : typeof s.at === 'number' ? s.at : this.time(s.at)));
    this.cuts.forEach((c, i) => { if (i && c <= this.cuts[i - 1]!) throw new Error(`shot ${this.shots[i]!.name} does not follow the shot before it`); });
    this.k = this.kit();
    const { start, end, audio } = this.ctx;
    for (const t of this.rehearsal) if (t >= start && t < end) { const beat = (t * audio.bpm) / 60; this.paint(t, { beat, bar: beat / 4, beatPhase: beat % 1 }); }
  }
  /** Draws the shot of the time `t` on the page. */
  private paint(t: number, f: Pick<Frame, 'beat' | 'bar' | 'beatPhase'>) {
    const half = 0.5 / this.ctx.fps;
    let i = 0; while (i + 1 < this.cuts.length && this.cuts[i + 1]! <= t + half) i++;
    const from = this.cuts[i]!, dur = (this.cuts[i + 1] ?? this.ctx.audio.duration) - from, lt = Math.max(0, t - from);
    const line = this.ctx.lyrics.lastLine(t), q: Cue = { t, lt, dur, p: clamp(lt / dur, 0, 1), from, beat: f.beat, bar: f.bar, beatPhase: f.beatPhase, line: line && line.end > from ? line : null };
    this.page.clear();
    this.begin(this.k, q);
    this.shots[i]!.draw(this.k, q);
    this.flush(this.k, q);
  }
  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    this.paint(f.t, f);
    clearRT(this.ctx.renderer, out);
    this.ctx.comp.draw(this.ctx.renderer, this.picture(this.k), out);
    return { ...NO_FILM_POST, tone: 0 };
  }
  override dispose() { this.page.dispose(); }
}
