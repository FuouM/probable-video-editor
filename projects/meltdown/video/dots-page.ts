// The pictures of "Sleep" without a browser: the dots of the page are made on the CPU, so Bun can draw them. This runs the scene
// itself (`scenes/sleep.ts`), with its own running order, and takes the dots before they go to the GPU. The command is `dots.ts`.
// A pass of the GPU does not run here: the wall and the zooms of the intro, the levels of the bridge and the zoom of the world. `gpu` says so.
import { nothing } from './dots-dom';
import { deflateSync } from 'node:zlib';
import { Lyrics, type LyricsInputLine } from '@pve/engine/lyrics';
import type { SceneCtx } from '@pve/engine/scene';
import { PixelFont } from '@pve/engine/type';
import { LyricMap, parseLyricMap } from '../../../packages/core/src/lyricmap';
import lyricsFile from '../user_input/lyrics.calibrated.json';
import mapFile from '../user_input/lyrics.map.json';
import song from '../generated/timing.ai.json';
import fontFile from './dots-font.json';
import video from './video.json';
import * as cast from './scenes/_cast';
import { Hand } from './scenes/_hand';
import { ACTS as PEOPLE_ACTS, resident, type ActName as PersonAct } from './scenes/_people';
import type { PixelPose } from './scenes/_pixel-rin';
import { ACTS as RIN_ACTS, type ActName as RinAct } from './scenes/_pixel-rin-acts';
import { depthFaults, type DepthFrame } from '@pve/engine/dotdepth';
import { SPACES, type Kit } from './scenes/_sleep-kit';
import Sleep from './scenes/sleep';

export const FPS = 60, W = 320, H = 180;
/** Dots in a box: a uint32 each, as `DotPage` holds them. 0 is empty. */
export interface Picture { w: number; h: number; dots: Uint32Array; label: string; /** A pass of the GPU is missing in it. */ gpu?: boolean }

// ---- the letters: `dots-font.json` has them as dots, as `PixelFont` makes them in the browser, so no canvas is needed -----------------------------------------------
const FONT = fontFile as unknown as Record<string, [wide: number, rows: string]>;
/** Letters that the scenes ask for and the file does not have. They are drawn as an empty box. */
export const missing = new Set<string>();
const BOX: [number, string] = [16, '00000' + '0fff8' + '08008'.repeat(13) + '0fff8' + '00000'.repeat(2)];
const font = {
  width: (s: string, tracking = 0) => [...s].reduce((n, ch) => n + (FONT[ch] ?? BOX)[0] + tracking, 0) - (s ? tracking : 0),
  draw(out: { put(x: number, y: number, i: number): void }, s: string, x: number, y: number, i: number, tracking = 0) {
    for (const ch of s) {
      if (!FONT[ch]) missing.add(ch);
      const [wide, rows] = FONT[ch] ?? BOX;
      for (let b = 0; b < 18; b++) { const bits = parseInt(rows.slice(b * 5, b * 5 + 5), 16); for (let a = 0; a < 17; a++) if ((bits >> (16 - a)) & 1) out.put(x + a, y + b - 14, i); }
      x += wide + tracking;
    }
    return x;
  },
};

// ---- the song ----------------------------------------------------------------------------------------------------------
/** The lines as the app gives them to a scene (`engineLines` of app/scripts/inputs.ts): the English comes from the lyric map. */
export const LINES: LyricsInputLine[] = (() => {
  const words = lyricsFile.lines.map((l) => ({ ...l, words: l.words.map((w) => ({ ...w, syl: w.syl.map(([start, end], i) => ({ text: w.sylText[i]!, start: start!, end: end! })) })) }));
  const map = new LyricMap(parseLyricMap(mapFile), { lines: words } as never), written = new Map(map.lines.map((l) => [l.i, { jp: l.jp, units: l.jpUnits, en: l.enText, phrases: l.en, ghosts: l.syl.filter((s) => s.ghost).map((s) => s.k) }]));
  return lyricsFile.lines.map((l) => ({ i: l.i, text: l.text, start: l.start, end: l.end, words: l.words.map((w) => ({ w: w.w, start: w.start, end: w.end, ...(w.syl.length > 1 ? { syl: w.syl as [number, number][], sylText: w.sylText } : {}) })), ...(written.has(l.i) ? { written: written.get(l.i)! } : {}) }));
})();
/** A part starts on the frame that is the nearest to its time, so the scene gets the frames of the video, and not those of this tool. Else the first frame of a part is not the one of the browser. */
class Film extends Sleep {
  constructor(start: number, end: number) {
    super({ renderer: nothing, comp: nothing, lyrics: new Lyrics({ lines: LINES }), audio: { duration: song.duration }, W: 1920, H: 1080, fps: video.fps, id: 'dots', params: {}, start, end, asset: () => '' } as unknown as SceneCtx);
  }
  at(t: number): Picture {
    const beat = t / (60 / 165); this.render({ t, lt: t, beat, bar: beat / 4, beatPhase: beat % 1, barPhase: (beat / 4) % 1 } as never, nothing);
    const k = (this as unknown as { k: Kit }).k;
    return { w: W, h: H, dots: k.page.dots.slice(), label: clock(t), gpu: !!(k.wall || k.zoom || k.shelf || k.over) };
  }
}
export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;
/** The page at each of the times, in seconds of the song. */
export async function film(times: readonly number[], drawn?: (t: number) => void): Promise<Picture[]> { const out: Picture[] = []; await roll(times, (p, t) => { out.push(p); drawn?.(t); }); return out; }
/** The same for a long run of times: each picture goes to `got` and is not kept. `starts` gets the page of each new scene before its first picture. */
export async function roll(times: readonly number[], got: (p: Picture, t: number) => void, starts?: (page: Hand) => void): Promise<void> {
  PixelFont.load = async () => font as unknown as PixelFont;
  let now: Film | null = null, end = -1;
  for (const [i, t] of times.entries()) {
    // one scene for a run of times, as one clip has, and a new one after a jump
    if (!now || t < times[i - 1]! || t > end) { let j = i; while (j + 1 < times.length && times[j + 1]! >= times[j]! && times[j + 1]! - times[j]! < 1) j++; end = times[j]! + 0.01; now = new Film(Math.max(0, t - 0.01), end); await now.init(); starts?.((now as unknown as { k: Kit }).k.page); }
    got(now.at(t), t);
  }
}

/** What an eye would see as a fault of the order in depth, for all scenes that use `depthSpace`: each fault once, with the times where it is. */
export async function orderFaults(times: readonly number[]): Promise<{ fault: string; at: number[]; dots: number }[]> {
  const found = new Map<string, { fault: string; at: number[]; dots: number }>(), before = new Map<(typeof SPACES)[number], DepthFrame>(); for (const s of SPACES) s.watch = true;
  await film(times, (t) => { for (const s of SPACES) {
    const was = before.get(s); if (s.frame === was || !s.frame.order.length) continue; before.set(s, s.frame);
    for (const { kind, back, front, dots } of depthFaults(was ?? null, s.frame)) { const fault = kind === 'tie' ? `${back} and ${front} are on one row` : `${front} pops before ${back}`, f = found.get(fault) ?? { fault, at: [], dots: 0 }; f.at.push(t); f.dots = Math.max(f.dots, dots); found.set(fault, f); }
  } });
  for (const s of SPACES) s.watch = false; return [...found.values()];
}

// ---- one figure or one thing -----------------------------------------------------------------------------------------------
type Make = (o: { way: number; seed: number }) => cast.Actor;
const SIDE = ['front', 'right', 'right', 'right', 'back', 'left', 'left', 'left'] as const;
/** What can be drawn alone, by name. */
export const THINGS: Record<string, Make> = {
  bench: () => cast.bench(), lampPost: () => cast.lampPost(), table: () => cast.table(), crates: () => cast.crates(),
  ...Object.fromEntries((Object.keys(RIN_ACTS) as RinAct[]).flatMap((a): [string, Make][] => [[`rin.${a}`, (o) => cast.rinDoes(a, { way: o.way as PixelPose['way'] })], [`other.${a}`, (o) => cast.otherDoes(a, { way: o.way as PixelPose['way'] })]])),
  ...Object.fromEntries((Object.keys(PEOPLE_ACTS) as PersonAct[]).map((a): [string, Make] => [`person.${a}`, (o) => cast.one(resident(o.seed), a, SIDE[o.way] === 'front' ? {} : { way: SIDE[o.way] } as never)])),
};
/** `bench` of the list, or `_cast#bench`: something that `scenes/_cast.ts` exports, an actor or a function that makes one without arguments. */
async function actorOf(name: string, o: { way: number; seed: number }): Promise<cast.Actor> {
  const [file, key] = name.split('#') as [string, string?]; if (key === undefined) { const make = THINGS[file]; if (!make) throw new Error(`no thing with the name ${name}: "list" prints them`); return make(o); }
  if (!/^[\w-]+$/.test(file)) throw new Error(`${file} is not a file of scenes/`);
  const it = ((await import(`./scenes/${file}.ts`)) as Record<string, unknown>)[key]; if (typeof it !== 'function') throw new Error(`scenes/${file}.ts does not export a function ${key}`);
  const actor: unknown = it.length === 3 ? it : it(); if (typeof actor !== 'function') throw new Error(`${name} is not an actor`); return actor as cast.Actor;
}
/** A thing alone at each of the times, all in one box. */
export async function thing(name: string, times: readonly number[], o: { way?: number; seed?: number } = {}): Promise<Picture[]> {
  const actor = await actorOf(name, { way: o.way ?? 0, seed: o.seed ?? 1 }), pages = times.map((t) => { const p = new Hand(); p.t = t; actor(p, W >> 1, 120); return p.dots; });
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (const d of pages) for (let i = 0; i < d.length; i++) if (d[i]) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) throw new Error(`${name} draws nothing`);
  return pages.map((dots, i) => crop({ w: W, h: H, dots, label: times.length > 1 ? `${name} ${times[i]!.toFixed(2)}` : name }, x0, y0, x1 - x0 + 1, y1 - y0 + 1));
}

// ---- pictures ----------------------------------------------------------------------------------------------------------
export function crop(p: Picture, x: number, y: number, w: number, h: number): Picture {
  if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > p.w || y + h > p.h) throw new Error(`the crop ${x},${y},${w},${h} is not inside ${p.w} x ${p.h}`);
  const dots = new Uint32Array(w * h); for (let j = 0; j < h; j++) dots.set(p.dots.subarray((y + j) * p.w + x, (y + j) * p.w + x + w), j * w);
  return { ...p, w, h, dots };
}
const GROUND = [0xff5a4a50, 0xff64545a] as const;
/** All pictures on one sheet, each dot `zoom` pixels wide, with the label over each one. Empty dots are a grey check. */
export function sheet(all: readonly Picture[], zoom: number, columns: number): { w: number; h: number; px: Uint32Array } {
  const gap = 4, head = 20, cw = Math.max(...all.map((p) => Math.max(p.w * zoom, font.width(title(p))))), ch = Math.max(...all.map((p) => p.h)) * zoom + head;
  const w = columns * (cw + gap) + gap, h = Math.ceil(all.length / columns) * (ch + gap) + gap, px = new Uint32Array(w * h).fill(0xff201818);
  all.forEach((p, n) => {
    const x0 = gap + (n % columns) * (cw + gap), y0 = gap + Math.floor(n / columns) * (ch + gap);
    font.draw({ put: (x, y) => { if (x < x0 + cw && y >= 0) px[y * w + x] = p.gpu ? 0xff60a0ff : 0xffe0e8f0; } }, title(p), x0, y0 + 14, 0);
    for (let j = 0; j < p.h * zoom; j++) for (let i = 0; i < p.w * zoom; i++) { const a = (i / zoom) | 0, b = (j / zoom) | 0; px[(y0 + head + j) * w + x0 + i] = p.dots[b * p.w + a]! || GROUND[(a + b) & 1]!; }
  });
  return { w, h, px };
}
const title = (p: Picture) => p.label + (p.gpu ? ' NO GPU PASS' : '');
/** A PNG file of packed pixels. */
export function png({ w, h, px }: { w: number; h: number; px: Uint32Array }): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h); let o = 0;
  for (let y = 0; y < h; y++) { raw[o++] = 0; for (let x = 0; x < w; x++) { const v = px[y * w + x]!; raw[o++] = v & 255; raw[o++] = (v >> 8) & 255; raw[o++] = (v >> 16) & 255; } }
  const chunk = (name: string, data: Buffer) => { const b = Buffer.concat([Buffer.from(name), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(Bun.hash.crc32(b) >>> 0); return Buffer.concat([n, b, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]);
}

/** What changes from one picture to the next: `changed` dots, and `back` of them that are as before one picture later. A dot
 *  that shakes, or a thing that is there or away for one frame, is in `back`. */
export const changes = (all: readonly Picture[]) => all.slice(1).map((p, i) => {
  const a = all[i]!.dots, b = p.dots, c = all[i + 2]?.dots; let changed = 0, back = 0;
  for (let n = 0; n < b.length; n++) if (a[n] !== b[n]) { changed++; if (c && a[n] === c[n]) back++; }
  return { label: p.label, changed, back };
});
