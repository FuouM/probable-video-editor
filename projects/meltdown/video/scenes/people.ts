// Board of the people of "Sleep", no clip of the video: the views and hair, the acts, poses at furniture and in sleep, and
// people made up from seeds. Then all rooms: 1 to 16, 17 to 20 and those that sleep, the piano rooms, and the rooms that are
// only seen from far away. Page n of N stands at (n - 0.5) / N, and N is 9.
import type * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Layer2D, clearRT } from '@pve/engine/gl';
import { Hand, W } from './_hand';
import { LAMPS } from './_sleep-kit';
import { ROOMS } from './_sleep-house';
import { room } from './_sleep-piano';
import { ACTS, inBed, napping, perform, person, resident, shadowOf, type ActName, type Extra, type Facing, type Hair, type Wear } from './_people';

const GROUND = '#8a8f7a', DARK = '#747a68';
/** Up to 16 rooms from the house. `z` is the seconds since the lamp went off, below 0 while it is on. */
const house = (list: readonly (readonly [id: number, z: number])[], hit = Infinity) => (p: Hand) => list.forEach(([id, z], i) => p.within((i % 4) * 80, Math.floor(i / 4) * 45, 79, 42, () => ROOMS[id]!(p, { t: p.t, hit, z })));
const ids = (from: number, to: number, z: number) => Array.from({ length: to - from }, (_, i) => [from + i, z] as const);
const PAGES: readonly ((p: Hand) => void)[] = [
  (p) => {
    const hairs: Hair[] = ['short', 'bob', 'long', 'tail', 'bun', 'curly', 'bald'], wears: Wear[] = ['shirt', 'sweater', 'dress', 'hoodie', 'apron', 'stripes', 'sweater'], extras: Extra[] = ['glasses', 'beard', 'cap', 'beret', 'band', 'phones', 'party'];
    hairs.forEach((hair, i) => (['front', 'right', 'back', 'left'] as Facing[]).forEach((way, j) => person(p, 12 + i * 22, 38 + j * 44, resident(i + 3, { hair, wear: wears[i]!, extra: [], tall: 0 }), { way })));
    extras.forEach((e, i) => (['front', 'right', 'back', 'left'] as Facing[]).forEach((way, j) => person(p, 170 + i * 22, 38 + j * 44, resident(i + 20, { extra: [e], hair: i & 1 ? 'short' : 'bob', tall: 0 }), { way })));
  },
  (p) => (Object.keys(ACTS) as ActName[]).forEach((a, i) => { const t = p.t; for (let k = 0; k < 2; k++) { p.t = t + k * 1.05 / Math.min(2, ACTS[a].fps ?? 12); perform(p, 22 + (i % 7) * 44 + k * 20, 42 + Math.floor(i / 7) * 44, resident(i + 40), a); } p.t = t; }),
  (p) => {
    // arms at every height, from the side and from the front, then seats and sleep
    for (let i = 0; i < 9; i++) { const a = (-100 + i * 25) * (Math.PI / 180), h = (r: number): [number, number] => [Math.cos(a) * r, 17 - Math.sin(a) * r]; person(p, 18 + i * 34, 42, resident(5, { tall: 0 }), { way: 'right', hands: [h(8), null] }); person(p, 18 + i * 34, 84, resident(9, { tall: 0 }), { hands: [h(8), h(8)] }); }
    for (const [i, sit] of [7, 7, 7, 1, 1].entries()) person(p, 20 + i * 34, 126, resident(60 + i), { way: (['right', 'front', 'left', 'right', 'front'] as const)[i]!, sit, hands: [[7, 12], [8, 12]] });
    for (let i = 0; i < 3; i++) person(p, 194 + i * 34, 126, resident(70 + i, { tall: 0 }), { way: 'right', lean: i * 2, nod: i });
    person(p, 300, 126, shadowOf(resident(3), '#3c2c44'), { hands: [[8, 24], null] });
    for (let i = 0; i < 4; i++) { p.rect(12 + i * 36, 165, 30, 3, '#5c4454'); napping(p, 26 + i * 36, 165, resident(80 + i)); } inBed(p, 170, 168, 40, resident(90)); inBed(p, 220, 168, 40, resident(91, { hair: 'long' })); inBed(p, 270, 168, 40, resident(92), '#7c9c5c', false);
  },
  (p) => { for (let i = 0; i < 48; i++) perform(p, 14 + (i % 12) * 26.5, 40 + Math.floor(i / 12) * 44, resident(i + 200, { wall: GROUND }), (Object.keys(ACTS) as ActName[])[(i * 5) % 13]!, i & 1 ? 'left' : 'right'); },
  house(ids(0, 16, -9), 0.6), house([...ids(16, 20, -9), ...ids(9, 20, 2), [1, -9]]), house([...ids(9, 20, -0.3), [8, -9]]),
  (p) => { for (let i = 0; i < 30; i++) p.within((i % 5) * 64 + 4, Math.floor(i / 5) * 30 + 2, 56, 25, () => room(p, i, LAMPS[i % LAMPS.length]!, p.t)); },
  house(ids(20, 31, -9)),
];

export default class PeopleBoard extends Scene {
  private page = new Layer2D();
  private hand = new Hand();

  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const p = this.hand; p.t = Math.floor(f.lt * 12) / 12; p.fill(GROUND); for (let y = 0; y < 180; y += 44) p.rect(0, y, W, 1, DARK);
    PAGES[Math.min(PAGES.length - 1, Math.floor(f.p * PAGES.length))]!(p); p.show(this.page.ctx);
    clearRT(this.ctx.renderer, out); this.ctx.comp.draw(this.ctx.renderer, this.page.upload(), out);
    return { ...NO_FILM_POST, tone: 0 };
  }

  override dispose() { this.page.dispose(); }
}
