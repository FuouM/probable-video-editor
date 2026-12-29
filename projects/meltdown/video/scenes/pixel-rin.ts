// Board of pixel Rin, no clip of the video (PIXEL-ART.md): her eight directions and faces, the drawings of each act,
// and the close-up. Page n of N stands at (n - 0.5) / N. `PIXEL_PAGES` is N.
import type * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Layer2D, clearRT } from '@pve/engine/gl';
import { Hand, W } from './_hand';
import { PIXEL_INKS, pixelRin, type Eyes, type Mouth, type Way } from './_pixel-rin';
import { ACTS, perform, type ActName } from './_pixel-rin-acts';
import { pixelRinClose, type CloseUp } from './_pixel-rin-close';

type Page = (p: Hand, label: (text: string, x: number, y: number) => void) => void;
const GROUND = '#8a8f7a', LINE = '#747a68';

const turnaround: Page = (p, label) => {
  p.fill(GROUND); p.rect(0, 59, W, 1, LINE); p.rect(0, 119, W, 1, LINE);
  for (let k = 0; k < 8; k++) { p.spr(pixelRin({ way: k as Way }), PIXEL_INKS, 22 + k * 39, 58); p.spr(perform([{ at: 0, act: 'walk', way: k as Way }], (k % 2 ? 0 : 4) / 12).rows, PIXEL_INKS, 22 + k * 39, 118); }
  label('eight directions, standing and in a step', 4, 8);
  const eyes: Eyes[] = ['open', 'half', 'shut', 'happy', 'wide', 'sad', 'left', 'right', 'down', 'squeeze'], mouths: Mouth[] = ['none', 'small', 'frown', 'smile', 'o', 'frown', 'none', 'i', 'none', 'a'];
  eyes.forEach((e, k) => { const r = pixelRin({ eyes: e, mouth: mouths[k]!, ...(e === 'sad' && { tear: 1 }), ...(e === 'happy' && { blush: true }) }); p.spr(r.slice(0, -17), PIXEL_INKS, 18 + k * 31.5, 170); });
  label('faces', 4, 128);
};
/** One row for each act: its first drawings, from left to right. */
const strips = (...acts: readonly (readonly [ActName, Way, string])[]): Page => (p, label) => {
  p.fill(GROUND);
  acts.forEach(([act, way, text], j) => {
    const y = Math.round(((j + 1) * 180) / acts.length) - 4, clip = ACTS[act], n = 8, fps = ('fps' in clip ? clip.fps : undefined) ?? 12, cels: readonly { hold?: number }[] = clip.cels; let t = 0.001;
    p.rect(0, y + 1, W, 1, LINE);
    for (let i = 0; i < n; i++) { p.spr(perform([{ at: 0, act, way }], t).rows, PIXEL_INKS, 24 + i * 39, y); t += (cels[i % cels.length]!.hold ?? 1) / fps; }
    label(text, 2, Math.max(7, y - 41));
  });
};
const closeUps = (...faces: readonly CloseUp[]): Page => (p) => { p.fill(GROUND); faces.forEach((f, k) => p.spr(pixelRinClose(f), PIXEL_INKS, 80 + k * 160, 179)); };
const PAGES: readonly Page[] = [
  turnaround,
  strips(['walk', 2, 'walk'], ['run', 2, 'run'], ['sleepwalk', 2, 'sleepwalk'], ['jump', 2, 'jump']),
  strips(['walk', 0, 'walk to us'], ['walk', 1, 'walk, three-quarter'], ['walk', 4, 'walk away'], ['spin', 0, 'spin']),
  strips(['sit', 2, 'sit down'], ['stand', 2, 'get up'], ['trip', 2, 'trip and fall'], ['pull', 2, 'pull the cord']),
  strips(['ears', 0, 'ringing in her ears'], ['cry', 0, 'cry'], ['drift', 0, 'fall through the dream'], ['dance', 0, 'dance, one step on each beat']),
  strips(['wave', 0, 'wave'], ['sing', 0, 'sing'], ['look', 0, 'look around'], ['hug', 1, 'head on her knees']),
  closeUps({}, { eyes: 'half', mouth: 'small', turn: -1 }), closeUps({ eyes: 'happy', mouth: 'a', blush: true }, { eyes: 'sad', mouth: 'frown', tear: 0.6 }),
  closeUps({ eyes: 'wide', mouth: 'o', turn: 1 }, { eyes: 'shut', nod: 1, sway: 4, bow: 1 }), closeUps({ eyes: 'squeeze', mouth: 'i' }, { eyes: 'left', mouth: 'smile' }),
];
export const PIXEL_PAGES = PAGES.length;

export default class PixelRinBoard extends Scene {
  private page = new Layer2D();
  private hand = new Hand();

  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const labels: [string, number, number][] = [], c = this.page.ctx;
    PAGES[Math.min(PAGES.length - 1, Math.floor(f.p * PAGES.length))]!(this.hand, (text, x, y) => labels.push([text, x, y]));
    this.hand.show(c); c.font = '600 34px monospace'; c.fillStyle = '#1d1a28';
    for (const [text, x, y] of labels) c.fillText(text, x * 6, y * 6);
    clearRT(this.ctx.renderer, out);
    this.ctx.comp.draw(this.ctx.renderer, this.page.upload(), out);
    return { ...NO_FILM_POST, tone: 0 };
  }

  override dispose() { this.page.dispose(); }
}
