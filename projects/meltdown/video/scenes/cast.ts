// Board of the cast of "Sleep", no clip of the video: the acts as films, what two do together, and three places that show how
// `troupe` puts light, shadow and mirrors on everybody. Page n of 8 stands at (n - 0.5) / 8.
import type * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { Layer2D, clearRT } from '@pve/engine/gl';
import { bench, crates, crowd, duo, lampPost, one, otherDoes, parade, passer, rinDoes, row, table, troupe, type Player, type Together } from './_cast';
import { Hand, H, W } from './_hand';
import { ACTS, act, stroll, type ActName } from './_people';
import { BEAT, dither, glow, mix } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

const GROUND = '#8a8f7a', DARK = '#747a68';
const plain = (p: Hand) => { p.fill(GROUND); for (let y = 0; y < H; y += 36) p.rect(0, y, W, 1, DARK); };
/** Films of some acts: eight drawings of each, and those that go somewhere go. */
const film = (names: readonly ActName[]) => (p: Hand) => {
  plain(p); const t = p.t; names.forEach((name, i) => { const l = passer(i * 7 + 3), clip = ACTS[name], far = 'go' in clip; for (let k = 0; k < 10; k++) { p.t = t + k * 0.17; const s = far ? stroll(name as 'walk', k * (name === 'run' ? 3.4 : name === 'skip' ? 2.4 : 1.5) + 0.01) : null; act(p, 16 + k * 31 + (s ? s.x % 6 : 0), 33 + i * 36, l, name, s ? { cel: s.cel } : {}); } }); p.t = t;
};
const PAIRS: readonly Together[] = ['hands', 'five', 'whisper', 'talk', 'umbrella', 'lift', 'dance', 'hug'];
const pairs = (p: Hand) => { p.fill(GROUND); const t = p.t; PAIRS.forEach((what, i) => { const kid = what === 'lift' || i % 3 === 0, a = passer(i * 11 + 5, { age: 'grown' }), b = passer(i * 13 + 8, { age: kid ? 'child' : 'grown' }); for (let k = 0; k < 2; k++) { p.t = t + k * 0.62; duo(a, b, what, { cel: k * 2, color: '#e0587c' })(p, 24 + (i % 4) * 80 + k * 38, 58 + Math.floor(i / 4) * 80); } }); p.t = t; };
/** A square at night with two lamps, a wet floor and 24 people. */
const square = (p: Hand) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.dot(x, y, y < 84 ? (dither(x, y, y / 84) ? '#241c4c' : '#181438') : dither(x, y, (y - 84) / 110) ? '#2c2454' : '#241d48');
  for (let i = 0; i < 9; i++) { const h = 26 + ((i * 13) % 27); p.rect(i * 37 - 8, 86 - h, 34, h, i & 1 ? '#1c1740' : '#201a48'); for (let q = 0; q < 6; q++) if ((i * 5 + q * 7) % 4) p.rect(i * 37 - 3 + (q % 3) * 9, 92 - h + Math.floor(q / 3) * 9, 4, 5, (i + q) % 3 ? '#4c3c70' : '#f0b860'); }
  const lamps = [{ at: [92, 71] as const, color: '#ffc878', r: 130, k: 0.85 }, { at: [246, 80] as const, color: '#7ce0e0', r: 120, k: 0.8 }]; glow(p, 92, 118, 62, '#6c4870', 0.55, 0.3); glow(p, 246, 127, 58, '#34607c', 0.55, 0.3); glow(p, 92, 71, 34, '#a86c60', 0.5); glow(p, 246, 80, 32, '#3c7c90', 0.5);
  const free = (x: number, y: number) => hypot(x - 160, (y - 142) * 2) > 34 && Math.abs(x - 92) + Math.abs(y - 116) > 14 && Math.abs(x - 246) + Math.abs(y - 125) > 14 && !(x > 24 && x < 78 && y > 124 && y < 150);
  const cast: Player[] = [{ actor: lampPost(), x: 92, y: 116, plain: true }, { actor: lampPost('#a8f0e8'), x: 246, y: 125, plain: true }, { actor: bench(40), x: 50, y: 138 }, { actor: one(passer(71, { age: 'grown' }), 'sit'), x: 42, y: 139 }, { actor: one(passer(72, { age: 'child' }), 'sit'), x: 58, y: 139 }, { actor: rinDoes('dance', { beat: BEAT }), x: 148, y: 146 }, { actor: otherDoes('dance', { beat: BEAT }), x: 174, y: 145 }, { actor: duo(passer(80, { age: 'grown' }), passer(82, { age: 'grown' }), 'talk'), x: 284, y: 158 },
    ...crowd({ seed: 4, n: 17, on: [8, 100, 304, 74], free, beat: BEAT })];
  troupe(p, cast, { lamps, air: { color: '#2c2060', k: 0.16, back: 0.22 }, wet: { k: 0.4, long: 0.42 }, shade: { k: 0.35, long: 0.28 }, floor: [96, 178] });
};
/** A street in low sun: people on their way, in both directions, with long shadows. */
const street = (p: Hand) => {
  p.fill('#f0b48c'); p.rect(0, 0, W, 70, '#f8d0a0'); for (let i = 0; i < 6; i++) { p.rect(i * 56 - 10, 12 + (i % 3) * 8, 50, 90, ['#d88c80', '#c87c84', '#e09c80'][i % 3]!); for (let q = 0; q < 6; q++) p.rect(i * 56 - 3 + (q % 3) * 14, 24 + (i % 3) * 8 + Math.floor(q / 3) * 18, 8, 11, q % 4 ? '#8c5474' : '#ffe8a8'); } p.rect(0, 92, W, 12, '#b87880'); p.rect(0, 104, W, 76, '#e0a088'); for (let i = 0; i < 12; i++) p.rect(i * 30 + 4, 140, 16, 3, '#f0c0a0');
  const t = p.t, go = [['walk', 1, 116], ['carry', -1, 121], ['skip', 1, 130], ['walk', -1, 137], ['run', 1, 148], ['walk', 1, 158], ['walk', -1, 168]] as const;
  troupe(p, [{ actor: crates(3), x: 296, y: 116 }, { actor: table(), x: 34, y: 116 }, { actor: one(passer(31, { age: 'grown' }), 'drink', { way: 'right' }), x: 16, y: 117 }, { actor: one(passer(37, { age: 'grown' }), 'laugh', { way: 'left' }), x: 53, y: 117 }, ...row([1, 2, 3, 4].map((i) => passer(i + 50)), 264, 112, -17, (i) => (['point', 'talk', 'phone', 'yawn'] as const)[i]!),
    ...go.map(([how, dir, y], i) => parade(passer(i * 3 + 90, how === 'skip' ? { age: 'child' } : { age: 'grown' }), t, { from: dir > 0 ? 20 + i * 38 : 280 - i * 26, y, dir, beat: BEAT, how, ...(i === 5 && { hold: 'umbrella' as const }) }))],
  { lamps: [{ at: [420, 40], color: '#ffe8b0', k: 0.6 }], air: { color: '#e88c78', k: 0.1, back: 0.14 }, dark: '#5c2c5c', shade: { color: '#7c4470', k: 0.42, lean: -0.8, long: 0.3 }, floor: [104, 178] });
};
const PAGES: readonly ((p: Hand) => void)[] = [film(['walk', 'run', 'skip', 'carry', 'come']), film(['wave', 'cheer', 'clap', 'dance', 'stretch']), film(['read', 'drink', 'eat', 'talk', 'laugh']), film(['point', 'bow', 'umbrella', 'fan', 'sweep']), pairs, square, street,
  (p) => { p.fill(GROUND); for (let i = 0; i < 48; i++) act(p, 14 + (i % 12) * 26.5, 42 + Math.floor(i / 12) * 44, passer(i + 300, { wall: mix(GROUND, DARK, 0.5) }), i % 3 ? 'stand' : 'walk', { cel: i % 8, way: (['front', 'right', 'back', 'left'] as const)[Math.floor(i / 12)]! }); }];

export default class CastBoard extends Scene {
  private page = new Layer2D();
  private hand = new Hand();
  render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const p = this.hand, n = Math.min(PAGES.length - 1, Math.floor(f.p * PAGES.length)); p.t = Math.floor(f.lt * 12) / 12; PAGES[n]!(p); p.show(this.page.ctx);
    clearRT(this.ctx.renderer, out); this.ctx.comp.draw(this.ctx.renderer, this.page.upload(), out); return { ...NO_FILM_POST, tone: 0 };
  }
  override dispose() { this.page.dispose(); }
}
