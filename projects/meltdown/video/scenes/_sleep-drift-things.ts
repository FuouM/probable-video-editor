// What lives and floats in "drift" (_sleep-drift.ts): the dream dwellers with their small routines, boats, clocks, doors and
// windows. Each function draws one thing with its foot or its water line at (x, y). Nothing here keeps a state.
import { inBed, perform, person, poseOf, resident, type Look, type Pose } from './_people';
import { disc } from './_sleep-city';
import { sheep } from './_sleep-town';
import { hash, held, mix, turn, type Hand, type Kit, type P2 } from './_sleep-kit';

const LINE = '#120e2c', NIGHT_IN = '#1c2a68';
/** Somebody in the light of the night: the colours go toward blue. */
const dim = (l: Look, k: number): Look => ({ ...l, colors: Object.fromEntries(Object.entries(l.colors).map(([n, c]) => [n, mix(c, NIGHT_IN, k)])) as Look['colors'] });
const who = (seed: number, k: number, over: Parameters<typeof resident>[1] = {}) => dim(resident(seed, over), k);

// ---- heads that are windows ----------------------------------------------------------------------------------------------
export type Pane = 'lamp' | 'plant' | 'rain' | 'dark' | 'curtain' | 'cat' | 'books';
const GLASS: Record<Pane, string> = { lamp: '#ffc864', plant: '#7cc8b0', rain: '#6c9ce0', dark: '#1c2454', curtain: '#f09c84', cat: '#e8b8e0', books: '#f0dc94' };
/** What is behind a window of 13 x 13 dots, its corner at (x, y). */
function inside(p: Hand, x: number, y: number, what: Pane, t: number, seed: number) {
  const c = GLASS[what], d = mix(c, LINE, 0.62), b = turn(t, 2, 1.5, seed); p.rect(x, y, 13, 13, c); p.rect(x, y, 13, 3, mix(c, '#ffffff', 0.28));
  if (what === 'lamp') { p.rect(x + 2, y + 5, 5, 1, d); p.rect(x + 1, y + 6, 7, 2, '#fff4c0'); p.rect(x + 4, y + 8, 1, 3, d); p.rect(x, y + 11, 13, 2, d); p.rect(x + 9, y + 8, 3, 3, '#fff8e8'); p.dot(x + 9 + b, y + 6, '#fff8e8'); p.dot(x + 10 - b, y + 5, '#fff8e8'); }
  else if (what === 'plant') { p.rect(x + 4, y + 9, 5, 4, '#a85c58'); p.path([[x + 6, y + 8], [x + 6, y + 4], [x + 3 + b, y + 2]], '#285c5c'); p.path([[x + 6, y + 6], [x + 9, y + 3 + b]], '#285c5c'); p.rect(x + 9, y + 2 + b, 2, 2, '#285c5c'); p.rect(x + 2, y + 2, 2, 2, '#285c5c'); }
  else if (what === 'rain') for (let i = 0; i < 7; i++) p.rect(x + 1 + i * 2 - (i & 1), y + ((Math.floor(t * 9) + i * 5) % 12), 1, 2, i & 1 ? '#d0e8ff' : d);
  else if (what === 'curtain') { for (let i = 0; i < 5; i++) { p.rect(x + i, y, 1, 13 - i, i & 1 ? '#c86470' : '#e08488'); p.rect(x + 12 - i, y, 1, 13 - i, i & 1 ? '#c86470' : '#e08488'); } p.rect(x + 5 + b, y + 5, 3, 3, d); p.rect(x + 4 + b, y + 8, 5, 5, d); }
  else if (what === 'cat') { p.rect(x + 3, y + 8, 7, 5, d); p.rect(x + 3, y + 5, 4, 4, d); p.dot(x + 3, y + 4, d); p.dot(x + 6, y + 4, d); p.path(b ? [[x + 10, y + 11], [x + 11, y + 7]] : [[x + 10, y + 11], [x + 12, y + 9]], d); }
  else if (what === 'books') { for (let i = 0; i < 6; i++) p.rect(x + i * 2, y + 6 + (i % 3), 2, 7 - (i % 3), ['#a84c64', '#4c6cb0', '#4c9484'][i % 3]!); }
  else if (turn(t, 9, 1.5, seed) === 0) p.dot(x + 6, y + 7, '#8c94d8');
}
/** Somebody with a window for a head. */
function paneHead(p: Hand, x: number, y: number, l: Look, pose: Pose, what: Pane, t: number) {
  const [hx, hy] = person(p, x, y, l, pose).head, X = hx - 8, Y = hy - 12, f = what === 'lamp' ? '#e8d0a0' : '#b0a8d4';
  p.rect(X - 1, Y - 1, 19, 20, LINE); p.rect(X, Y, 17, 17, f); p.rect(X, Y, 17, 1, '#fff4e0'); inside(p, X + 2, Y + 2, what, t, l.seed); p.rect(X + 8, Y + 2, 1, 13, f); p.rect(X + 2, Y + 8, 13, 1, f); p.rect(X - 2, Y + 16, 21, 2, mix(f, '#ffffff', 0.35)); p.rect(X - 2, Y + 18, 21, 1, LINE);
}
const BENCH = [who(41, 0.3, { wear: 'hoodie', tall: 0, extra: [], hair: 'short' }), who(52, 0.3, { wear: 'dress', tall: 0, extra: [], hair: 'short' }), who(63, 0.08, { wear: 'sweater', tall: 1, extra: [], hair: 'short', colors: { coat: '#c86c54' } })] as const;
/** Three of them wait on a bench. The one with the warm lamp is awake all night. He lifts his cup when she goes past. */
export function bench(p: Hand, x: number, y: number, t: number, toast: number) {
  p.rect(x - 34, y - 13, 70, 1, '#a098d0'); p.rect(x - 34, y - 12, 70, 2, '#5c5494'); for (const a of [-30, 0, 30]) p.rect(x + a, y - 10, 2, 10, '#3c3670');
  p.rect(x - 34, y - 9, 70, 3, '#7c74b8'); p.rect(x - 34, y - 6, 70, 1, LINE);
  paneHead(p, x - 23, y, BENCH[0], { sit: 6, hands: [[2, 9], [2, 9]] }, 'dark', t);
  paneHead(p, x, y, BENCH[1], { sit: 6, hands: [[1, 10], [1, 10]] }, 'plant', t + 3);
  const up = Math.round(toast * 6), a = BENCH[2]; paneHead(p, x + 23, y, a, { sit: 6, hands: [[2, 9], [4 + up / 3, 10 + up]] }, 'lamp', t); { const cx = x + 27 + (up >> 2), cy = y - 12 - up; p.box(cx - 1, cy - 4, 6, 6, LINE, '#fff4e0'); p.dot(cx + 1 + turn(t, 2, 2), cy - 6, '#fff4e0'); }
}
const PANE_KID = [who(71, 0.2, { wear: 'stripes', tall: -5, extra: [], hair: 'short' }), who(77, 0.2, { wear: 'apron', tall: 2, extra: [], hair: 'short' })] as const;
/** A grown window and a small one go to the left, hand in hand. The small one has a clock as a balloon. */
export function paneWalk(p: Hand, x: number, y: number, t: number, tick: number) {
  const s = [1, 0, -1, 0][turn(t, 4, 5)]!, b = turn(t, 2, 1.2);
  p.path([[x - 13, y - 13], [x - 17, y - 26], [x - 15 + b, y - 42]], '#c8c0f0'); clock(p, x - 15 + b, y - 50, 9, tick, 1);
  paneHead(p, x + 9, y, PANE_KID[1], { way: 'left', step: s, hands: [[8, 11], null] }, 'curtain', t); paneHead(p, x - 9, y, PANE_KID[0], { way: 'left', step: -s, hands: [[-7, 10], [4, 12]] }, 'cat', t);
}

// ---- walkers under umbrellas ---------------------------------------------------------------------------------------------------
const CLOTH = [['#e8788c', '#fff0e8'], ['#68c0c8', '#e8fff4'], ['#f0b45c', '#fff4d0'], ['#a48ce8', '#f0e8ff']] as const, DROLL = [who(12, 0.22, { extra: [] }), who(29, 0.22, { extra: [], wear: 'dress' }), who(35, 0.22, { extra: ['glasses'], hair: 'bun' }), who(48, 0.22, { extra: [], tall: -5 })] as const;
export function parasol(p: Hand, x: number, y: number, r: number, i: number, t: number) {
  const [a, b] = CLOTH[i % 4]!, deep = Math.round(r * 0.62); for (const o of [1, 0]) for (let j = 0; j <= deep; j++) { const half = Math.round(Math.sqrt(1 - (1 - j / deep) ** 2) * r) + o; for (let q = -half; q <= half; q++) p.dot(x + q, y - deep + j - (o && !j ? 1 : 0), o ? LINE : Math.abs(Math.floor((q / Math.max(1, half)) * 2.5 + 0.5)) % 2 ? b : j > deep * 0.55 ? mix(a, LINE, 0.22) : a); }
  for (let q = -r; q <= r; q += 5) p.rect(x + q, y + 1, 3, 1, a); p.rect(x, y - deep - 3, 1, 3, '#fff4e0');
  // it rains only under this umbrella, and only a little
  if (i % 4 === 1) for (let q = 0; q < 6; q++) p.rect(x - r + 3 + q * 4, y + 3 + ((Math.floor(t * 12) + q * 7) % 20), 1, 2, '#b8e8ff');
}
/** Somebody who goes to the left under an umbrella. */
export function stroller(p: Hand, x: number, y: number, i: number, t: number, cel: number) {
  const pose = poseOf('walk', t, 0, { cel }), l = DROLL[i % 4]!, b = 1 - (pose.dip ?? 0), top = y - 34 - b - l.tall; person(p, x, y, l, { ...pose, way: 'left', hands: [[5, 13], pose.hands![1]] });
  p.rect(x - 5, top, 1, 21 + l.tall, '#d8d0f0'); parasol(p, x - 5, top, 13, i, t);
}

// ---- on the boardwalk --------------------------------------------------------------------------------------------------------------
const ANGLER = who(88, 0.16, { extra: ['cap'], wear: 'hoodie', hair: 'short', tall: 0 }), SWEEP = who(23, 0.2, { extra: ['band'], wear: 'apron', hair: 'bun', tall: 0 }), SELLER = who(90, 0.12, { extra: ['beret'], wear: 'stripes', hair: 'curly', tall: 0 }), BRUSH = who(17, 0.12, { extra: [], wear: 'stripes', hair: 'curly', tall: 0 }), WINDER = who(95, 0.18, { extra: ['glasses'], wear: 'shirt', hair: 'short', tall: 1 });
const spark = (p: Hand, x: number, y: number, c: string, r = 1) => { p.rect(x - r, y, r * 2 + 1, 1, c); p.rect(x, y - r, 1, r * 2 + 1, c); p.dot(x, y, '#ffffff'); };
/** Somebody fishes stars out of the water. `pull` 0 to 1 is a star on its way up. */
export function angler(p: Hand, x: number, y: number, t: number, pull: number) {
  person(p, x, y + 6, ANGLER, { way: 'right', sit: 6, hands: [[8, 13 + pull * 3], [6, 12 + pull * 2]], eyes: pull > 0.2 ? 'happy' : 'open' });
  const tip: P2 = [x + 30, y - 22 - pull * 9]; p.line(x + 7, y - 7 - pull * 3, tip[0], tip[1], '#c89c74'); const w = y + 13 - pull * 24, sx = tip[0] + Math.round(Math.sin(held(t, 8) * 2)); p.line(tip[0], tip[1], sx, w, '#a8b8f0'); if (pull > 0.1) spark(p, sx, w + 3, '#ffe890', 3); p.rect(sx - 1, w, 3, 2, '#e85c6c'); p.rect(sx - 1, w + 2, 3, 2, '#fff4e8'); if (pull < 0.05) for (const s of [-1, 1]) p.rect(sx + s * (4 + Math.floor(held(t, 3) * 3) % 3) - 1, y + 17, 3, 1, '#e0f0ff');
  p.box(x - 16, y - 7, 10, 9, LINE, '#5c7cb8'); p.rect(x - 15, y - 6, 2, 7, '#8cb0e0'); for (let i = 0; i < 3; i++) spark(p, x - 14 + i * 3, y - 7 - (turn(t, 2, 2, i)), i & 1 ? '#ffe890' : '#a8e8ff', i === 1 ? 2 : 1);
}
/** Somebody sweeps the stars that fell. */
export function sweeper(p: Hand, x: number, y: number, t: number) {
  perform(p, x, y, SWEEP, 'sweep', 'right'); for (let i = 0; i < 11; i++) { const a = hash(i, 4), h = Math.floor((1 - a) * 6 * (i % 3) / 2); if (turn(t, 5, 3, i)) spark(p, x + 15 + a * 15, y - 1 - h, ['#ffe890', '#a8e8ff', '#ffb8d0'][i % 3]!, i % 4 === 0 ? 2 : 1); }
}
/** A stall that sells light in jars. */
export function stall(p: Hand, x: number, y: number, t: number) {
  p.rect(x - 25, y - 44, 2, 44, '#4c3c70'); p.rect(x + 23, y - 44, 2, 44, '#4c3c70'); p.rect(x - 23, y - 37, 46, 26, '#2c2458'); p.rect(x - 23, y - 26, 46, 1, '#7c64a0');
  perform(p, x + 1, y - 4, SELLER, 'hum');
  p.rect(x - 27, y - 14, 54, 14, LINE); p.rect(x - 26, y - 13, 52, 2, '#c89cb8'); p.rect(x - 26, y - 11, 52, 10, '#7c4c80'); for (let i = 0; i < 6; i++) p.rect(x - 26 + i * 9, y - 11, 1, 10, '#5c3868'); p.rect(x - 7, y - 9, 14, 6, '#f8e8d0'); spark(p, x, y - 6, '#c85c78', 2);
  const jar = (X: number, Y: number, c: string, i: number) => { p.box(X - 1, Y - 7, 7, 8, LINE, mix(c, '#241c50', 0.45)); const q = turn(t, 3, 2, i); p.rect(X + 1 + (q & 1), Y - 4 + (q >> 1), 2, 2, '#ffffff'); p.dot(X + 3 - (q & 1), Y - 5 + (q >> 1), c); p.rect(X, Y - 8, 5, 1, '#d8c8a0'); p.rect(X, Y - 6, 1, 5, mix(c, '#ffffff', 0.5)); };
  for (let i = 0; i < 6; i++) { const c = ['#ffd070', '#8ce8d0', '#ff9cb8', '#a8b8ff', '#ffb070', '#d8f090'][i]!; if (i !== 2 && i !== 3) jar(x - 23 + i * 8, y - 14, c, i); jar(x - 23 + i * 8, y - 27, c, i + 9); }
  for (let i = 0; i < 9; i++) { const c = i & 1 ? '#fff0e0' : '#d8587c', X = x - 29 + i * 6.5; p.rect(X, y - 51, 7, 7, c); p.rect(X + 1, y - 44, 5, 2, c); p.rect(X + 2, y - 42, 3, 1, mix(c, LINE, 0.3)); } p.rect(x - 29, y - 52, 59, 1, '#ffd8e0');
}
/** A stall of the festival: candied apples, goldfish in a basin, or masks. It is lit from inside. */
export function booth(p: Hand, x: number, y: number, t: number, kind: 'apples' | 'fish' | 'masks') {
  const [a, b, name] = ({ apples: ['#d8485c', '#fff0e0', '#ffd0c0'], fish: ['#3c8cb0', '#eafcf4', '#c0ecf0'], masks: ['#e09038', '#fff4d8', '#ffe8b0'] } as const)[kind], back = kind === 'fish' ? '#4c3c6c' : '#6c4460';
  p.rect(x - 26, y - 46, 53, 46, LINE); p.rect(x - 25, y - 45, 51, 45, back); p.rect(x - 25, y - 40, 51, 14, mix(back, '#ffc880', 0.38)); p.rect(x - 25, y - 26, 51, 8, mix(back, '#ffc880', 0.2)); for (const s of [-26, 24]) { p.rect(x + s, y - 46, 3, 46, '#a07c98'); p.rect(x + s, y - 46, 1, 46, '#d8b8c8'); }
  const seller = { apples: KEEPERS[0]!, fish: KEEPERS[1]!, masks: KEEPERS[2]! }[kind], two = turn(t, 2, 2, seller.seed);
  if (kind === 'masks') for (let i = 0; i < 8; i++) { const m = MASKS[i % 4]!, X = x - 18 + (i % 4) * 12, Y = y - 28 + (i >> 2) * 11; if (i !== 5 && i !== 6) p.spr(m.rows, m.inks, X, Y + (i === 3 ? two : 0)); }
  perform(p, x + (kind === 'fish' ? 8 : 0), y - 4, seller, kind === 'fish' ? 'fan' : 'hum');
  if (kind === 'fish') { // the basin, with fish that go round in it, and a child with a paper net
    p.box(x - 24, y - 11, 48, 11, LINE, '#8c6480'); p.rect(x - 23, y - 10, 46, 2, '#d0a8b8'); p.rect(x - 21, y - 8, 42, 5, '#58b8d8'); for (let i = 0; i < 6; i++) p.rect(x - 20 + ((i * 9 + Math.floor(t * 2)) % 40), y - 7 + (i % 3), 3, 1, '#a8ecf4');
    for (let i = 0; i < 5; i++) { const u = held(t, 8) * (0.5 + hash(i, 4) * 0.6) + i * 1.7, X = x + Math.round(Math.cos(u) * 17), Y = y - 6 + Math.round(Math.sin(u * 1.7) * 1.4), f = Math.sin(u) > 0 ? 1 : -1; p.rect(X, Y, 3, 2, i % 3 ? '#f8683c' : '#fff4ec'); p.dot(X + (f > 0 ? 3 : -1), Y + (Math.floor(t * 8 + i) % 2), '#ffb080'); }
    const n = turn(t, 6, 3), dip = n === 2 || n === 3 ? 3 : 0, h = person(p, x - 27, y + 1, NETTER, { way: 'right', sit: 4, nod: 1, hands: [[8, 14 - dip], [5, 12]], eyes: dip ? 'open' : 'happy' }).hands[0]; p.rect(h[0] + 1, h[1], 4, 1, '#e8c890'); p.rect(h[0] + 4, h[1] - 1, 4, 3, '#fff8f0');
  } else {
    p.box(x - 28, y - 14, 57, 14, LINE, mix(a, '#38204c', 0.35)); p.rect(x - 27, y - 13, 55, 2, '#f0d0b0'); for (let i = 0; i < 7; i++) p.rect(x - 27 + i * 9, y - 10, 1, 8, mix(a, '#38204c', 0.6));
    if (kind === 'apples') for (let i = 0; i < 8; i++) { const X = x - 24 + i * 7 - (i > 3 ? 1 : 0), Y = y - 18 - (i & 1); if (i === 3 || i === 4) continue; p.rect(X, Y, 1, 5, '#f0d8b0'); disc(p, X, Y - 2, 2, '#c02c44'); p.rect(X - 1, Y - 4, 3, 2, '#f05868'); p.dot(X - 1, Y - 4, '#ffe0dc'); }
    p.rect(x - 9, y - 10, 19, 7, '#fff4e4'); if (kind === 'apples') { disc(p, x, y - 7, 2, '#d83c50'); p.dot(x + 1, y - 10, '#4c9c64'); } else { p.rect(x - 4, y - 8, 2, 1, LINE); p.rect(x + 3, y - 8, 2, 1, LINE); p.rect(x - 1, y - 6, 3, 1, '#d8485c'); }
  }
  // the roof of cloth with its waves, a row of small lamps under it, and a paper lantern at each side
  for (let j = 0; j < 9; j++) for (let q = -30 + (j < 3 ? 3 - j : 0); q <= 30 - (j < 3 ? 3 - j : 0); q++) p.dot(x + q, y - 56 + j, j === 0 ? mix(name, '#ffffff', 0.4) : Math.floor((q + 63) / 7) & 1 ? (j > 6 ? mix(a, LINE, 0.25) : a) : j > 6 ? mix(b, a, 0.3) : b);
  for (let i = 0; i < 9; i++) { const c = Math.floor((i * 7 + 33 + 3) / 7) & 1 ? a : b, X = x - 30 + i * 7 - (i ? 1 : 0); p.rect(X + 1, y - 47, 5, 2, c); p.rect(X + 2, y - 45, 3, 1, mix(c, LINE, 0.3)); } p.rect(x - 31, y - 57, 63, 1, LINE);
  for (const s of [-1, 1]) lantern(p, x + s * 29, y - 38 + (turn(t, 2, 1.4, s + 3) ? 1 : 0), name === '#c0ecf0' ? '#8ce8e0' : '#ffb868', 1, 4);
}
/** A paper lantern with its middle at (x, y), `r` dots to each side. `on` (0 to 1) is its light: a dark one is still paper, and one sees its colour. */
export function lantern(p: Hand, x: number, y: number, c: string, on: number, r = 5) {
  const lit = mix(c, '#fff8e0', 0.3), body = mix(mix(c, '#3c3c80', 0.52), lit, on), rib = mix(body, '#38205c', 0.24 + 0.1 * on), h = r + 1;
  for (let j = -h; j <= h; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (Math.abs(j) / (h + 1.2)) ** 3))); p.rect(x - w - 1, y + j, w * 2 + 3, 1, LINE); p.rect(x - w, y + j, w * 2 + 1, 1, (j + h) % 3 === 1 ? rib : body); if (on > 0.3 && Math.abs(j) < h - 1) p.rect(x - (w >> 1), y + j, w + 1, 1, mix(body, '#ffffff', ((j + h) % 3 === 1 ? 0.2 : 0.5) * on)); }
  p.rect(x - 2, y - h - 2, 5, 2, LINE); p.rect(x - 1, y - h - 1, 3, 1, '#c89c74'); p.rect(x - 2, y + h + 1, 5, 1, LINE); p.rect(x, y + h + 2, 1, 2, mix('#d85c6c', '#38285c', 0.4 - 0.4 * on));
}
const KEEPERS = [who(111, 0.05, { extra: ['band'], wear: 'apron', hair: 'bun', tall: 0, colors: { coat: '#e87c84' } }), who(123, 0.05, { extra: ['beard', 'cap'], wear: 'shirt', hair: 'short', tall: 1, colors: { coat: '#5ca4c0' } }), who(140, 0.05, { extra: ['glasses'], wear: 'sweater', hair: 'curly', tall: 0, colors: { coat: '#8c6cc0' } })] as const, NETTER = who(151, 0.08, { extra: [], wear: 'stripes', hair: 'tail', tall: -5 });
/** Masks to buy: a cat, a fox, a rabbit and a sheep. */
const MASKS: readonly { rows: readonly string[]; inks: Record<string, string> }[] = [
  { rows: ['oo...oo', 'owo.owo', 'owwwwwo', 'okwwwko', 'opwnwpo', '.owwwo.', '..ooo..'], inks: { o: LINE, w: '#fff8f0', k: '#4c3468', p: '#ff9cac', n: '#e8586c' } }, { rows: ['oo...oo', 'oao.oao', 'oaaaaao', 'okaaako', 'owwawwo', '.ownwo.', '..ooo..'], inks: { o: LINE, a: '#f0944c', w: '#fff8f0', k: '#4c3468', n: '#4c3468' } },
  { rows: ['.oo.oo.', '.opopo.', '.owowo.', 'owwwwwo', 'okwwwko', 'opwnwpo', '.ooooo.'], inks: { o: LINE, w: '#ffe4ec', p: '#ff9cac', k: '#4c3468', n: '#e8586c' } }, { rows: ['.ooooo.', 'owwwwwo', 'owsssww', 'oskskso', 'wsspssw', '.ossso.', '..ooo..'], inks: { o: LINE, w: '#fff8ec', s: '#e8c8b8', k: '#4c3468', p: '#ff9cac' } },
];
const GUESTS = [who(201, 0.14, { extra: [], wear: 'dress', hair: 'twin', tall: -5 }), who(214, 0.14, { extra: ['scarf'], wear: 'coat', hair: 'short', tall: 1 }), who(227, 0.14, { extra: [], wear: 'skirt', hair: 'long', tall: 0 }), who(238, 0.14, { extra: ['cap'], wear: 'hoodie', hair: 'short', tall: -5 }), who(249, 0.14, { extra: ['blush'], wear: 'dress', hair: 'bob', tall: 0 })] as const;
/** Somebody who has come to the festival. */
export const guest = (p: Hand, x: number, y: number, i: number, name: 'eat' | 'point' | 'gaze' | 'laugh' | 'wave' | 'clap', way?: 'left' | 'right') => { perform(p, x, y, GUESTS[i % 5]!, name, way); };
/** A small door that stands alone, and somebody who brushes his teeth in it. */
export function lonelyDoor(p: Hand, x: number, y: number, t: number) {
  p.rect(x - 14, y - 42, 28, 42, LINE); p.rect(x - 13, y - 41, 26, 41, '#c8b0a8'); p.rect(x - 10, y - 38, 20, 38, '#ffd890'); p.rect(x - 10, y - 12, 20, 12, '#e8a86c'); for (let i = 0; i < 5; i++) p.rect(x - 10, y - 36 + i * 5, 20, 1, '#f0c47c');
  const b = turn(t, 2, 5), h = person(p, x - 2, y, BRUSH, { hands: [null, [2 + b, 18]], eyes: 'shut' }); p.rect(h.hands[1][0] - 5, h.hands[1][1] - 1, 6, 1, '#68c0c8'); p.rect(h.head[0] - 1, h.head[1] + 3, 3, 2, '#ffffff'); p.dot(h.head[0] + 5 + b, h.head[1] - 8, '#e8f8ff'); p.rect(h.head[0] + 7, h.head[1] - 13 - b, 2, 2, '#e8f8ff');
  p.poly([[x + 10, y - 38], [x + 22, y - 43], [x + 22, y + 4], [x + 10, y]], LINE); p.poly([[x + 11, y - 36], [x + 21, y - 41], [x + 21, y + 2], [x + 11, y - 1]], '#4c94a0'); p.poly([[x + 13, y - 32], [x + 19, y - 35], [x + 19, y - 20], [x + 13, y - 19]], '#387484'); p.rect(x + 12, y - 18, 2, 3, '#ffe08c');
  p.rect(x - 17, y - 1, 30, 2, '#a85c78'); for (let i = 0; i < 7; i++) p.dot(x - 17 + i * 5, y + 1, '#f0b8c8');
}
/** Somebody winds up a clock that stands on a post. */
export function winder(p: Hand, x: number, y: number, t: number, tick: number) {
  p.rect(x + 9, y - 30, 4, 30, LINE); p.rect(x + 10, y - 30, 2, 30, '#8c80c0'); p.rect(x + 5, y - 2, 12, 2, '#5c5494'); clock(p, x + 11, y - 39, 11, tick, 0); const k = turn(t, 4, 3); person(p, x - 5, y - 6, WINDER, { way: 'right', hands: [[11, 24 + (k === 1 ? 2 : k === 3 ? -2 : 0)], [2, 10]] }); p.rect(x - 11, y - 6, 12, 2, '#c89c74'); p.rect(x - 10, y - 4, 2, 4, '#8c6454'); p.rect(x - 2, y - 4, 2, 4, '#8c6454'); p.rect(x + 5, y - 32 - (k & 1), 3, 3, '#ffd870');
}
/** The face of a sheep, light enough for the night. `Y` is the middle of its wool. */
function muzzle(p: Hand, x: number, Y: number) { p.spr(['...oooo..', '.oohhhho.', 'ohhhhhhoo', 'osshhheeo', 'okshkkheo', 'osssshho.', '.onsssho.', '..ooooo..'], { o: LINE, h: '#b4a4d4', s: '#d8cce8', k: LINE, n: '#e890a8', e: '#8070ac' }, x - 11.5, Y + 6); }
/** A sheep of the first verse, with an umbrella on its back. `u` as in `sheep`. */
export function umbrellaSheep(k: Kit, p: Hand, x: number, y: number, t: number) { const b = turn(t, 2, 1.5); sheep(k, p, x, y - 13, 0, 1, 0.7, '', 0.9); muzzle(p, x, y - 13); p.rect(x + 2, y - 44, 1, 22, '#d8d0f0'); parasol(p, x + 2, y - 43 + b, 15, 2, t); }

// ---- on the water ----------------------------------------------------------------------------------------------------------------------
const wet = (p: Hand, x: number, y: number, w: number, t: number, c: string) => { for (let i = 0; i < 4; i++) { const s = Math.round(Math.sin(held(t, 6) * 1.7 + i * 2) * 2); p.rect(x - w + i * 3 + s, y + 1 + i * 2, w * 2 - i * 6, 1, i & 1 ? mix(c, NIGHT_IN, 0.55) : mix(c, '#141c50', 0.72)); } };
const ROWER = who(31, 0.3, { extra: [], wear: 'sweater', hair: 'bob', tall: -1 }), BATHER = who(66, 0.28, { extra: ['beard', 'band'], hair: 'short', wear: 'shirt' }), CALLER = who(14, 0.12, { extra: [], hair: 'bob', wear: 'sweater', colors: { coat: '#4c9cb0', legs: '#3c3468', hair: '#5c3428' } }), SLEEPER = who(59, 0.3, { extra: [], hair: 'curly' });
/** A teacup is a boat, and its spoon is the oar. `pull` is the stroke. */
export function cupBoat(p: Hand, x: number, y: number, t: number, pull: number, i = 0) {
  const b = turn(t, 2, 1.1, i), c = i ? '#d0a8c8' : '#b0bce8', Y = y + b, s = Math.round(pull * 5); wet(p, x, y + 2, 21, t, c); person(p, x - 1, Y + 1, i ? CALLER : ROWER, { way: 'right', hands: [[7 - s * 0.6, 15], [6 - s * 0.6, 17]], eyes: 'down' });
  for (let j = 0; j < 14; j++) { const h = Math.round(16 * Math.sqrt(1 - (j / 15) ** 2.4)); p.rect(x - h - 1, Y - 13 + j, h * 2 + 2, 1, LINE); p.rect(x - h, Y - 13 + j, h * 2, 1, j < 1 ? '#f0f0ff' : c); p.rect(x + h - 5, Y - 13 + j, 5, 1, mix(c, NIGHT_IN, 0.4)); if (j === 4 || j === 6) for (let q = -h + 1; q < h - 1; q += 4) p.rect(x + q, Y - 13 + j, 2, 1, '#6478d0'); }
  p.path([[x - 17, Y - 10], [x - 22, Y - 10], [x - 23, Y - 6], [x - 20, Y - 3], [x - 15, Y - 3]], c, 2); p.line(x + 8 - s, Y - 22, x + 20 - s * 2, Y + 3, '#e8d8a0', 1); p.rect(x + 18 - s * 2, Y + 1, 5, 4, '#e8d8a0'); p.rect(x - 23, Y + 1, 46, 2, mix(c, '#ffffff', 0.2)); p.rect(x - 20, Y + 3, 40, 1, mix(c, NIGHT_IN, 0.5));
}
/** Somebody washes in a tub that floats, with a duck. */
export function tub(p: Hand, x: number, y: number, t: number) {
  const b = turn(t, 2, 1, 5), Y = y + b, s = turn(t, 2, 3); wet(p, x, y + 2, 20, t, '#c8d0f0'); person(p, x - 4, Y + 3, BATHER, { hands: [[4, 24 + s], [4, 25 - s]], eyes: 'shut', mouth: s ? 'o' : 'smile' });
  p.rect(x - 20, Y - 12, 40, 12, LINE); p.rect(x - 19, Y - 11, 38, 9, '#c0c8ec'); p.rect(x - 17, Y - 3, 34, 3, '#7c88c0'); p.rect(x - 21, Y - 13, 42, 2, '#eef0ff'); for (let i = 0; i < 13; i++) disc(p, x - 17 + i * 2.8, Y - 14 - (hash(i, 3) * 3), 1 + (i % 2), i % 3 ? '#f0f4ff' : '#b8c8f4'); for (let i = 0; i < 4; i++) { const u = (t * 0.3 + i / 4) % 1; p.rect(x - 10 + i * 7 + Math.round(Math.sin(u * 7 + i) * 2), Y - 20 - u * 26, 2, 2, '#b8d8ff'); }
  p.rect(x + 11, Y - 19, 5, 4, '#f0c850'); p.rect(x + 14, Y - 22, 3, 3, '#f0c850'); p.dot(x + 17, Y - 21, '#f08c4c');
}
/** A lit telephone box in the water. Somebody listens and does not speak. */
export function phoneBox(p: Hand, x: number, y: number, t: number) {
  wet(p, x, y, 11, t, '#ffb088'); p.rect(x - 12, y - 47, 24, 47, LINE); p.rect(x - 11, y - 46, 22, 46, '#b85470'); p.rect(x - 11, y - 46, 22, 2, '#f090a0'); p.rect(x - 8, y - 38, 16, 34, '#ffd898'); p.rect(x - 8, y - 43, 16, 3, '#fff4d8'); person(p, x, y - 4, CALLER, { way: 'left', hands: [[2, 19], null], eyes: 'shut' });
  for (const a of [-3, 3]) p.rect(x + a, y - 38, 1, 34, '#b85470'); for (const a of [-28, -16]) p.rect(x - 8, y + a, 16, 1, '#b85470'); if (turn(t, 4, 2) < 2) { p.path([[x + 14, y - 40], [x + 17, y - 43]], '#ffe8b0'); p.path([[x + 14, y - 35], [x + 18, y - 35]], '#ffe8b0'); }
}
/** Three sheep on one raft. The last one counts the others. */
export function raft(k: Kit, p: Hand, x: number, y: number, t: number, hop: number) {
  const b = turn(t, 2, 1, 8); wet(p, x, y + 1, 34, t, '#c8c0e0'); for (const [i, a] of [[2, 24], [1, 0], [0, -24]] as const) { const Y = y - 17 + b - (i === hop % 3 ? 2 : 0); sheep(k, p, x + a, Y, 0, i, i === hop % 3 ? 0.4 : 0.7, '', 0.72); muzzle(p, x + a, Y); }
  for (let i = 0; i < 9; i++) { p.box(x - 36 + i * 8, y - 5 + b, 8, 5, LINE, i & 1 ? '#8c6c84' : '#a07c8c'); } p.rect(x + 36, y - 32 + b, 1, 30, '#a07c8c'); p.poly([[x + 37, y - 31 + b], [x + 45, y - 28 + b], [x + 37, y - 25 + b]], '#ffd070');
}
/** Somebody asleep in a bed that floats, under a small lamp. */
export function bedBoat(p: Hand, x: number, y: number, t: number) {
  const b = turn(t, 2, 0.9, 2), Y = y + b; wet(p, x, y + 1, 26, t, '#c89cb0'); p.box(x - 27, Y - 23, 4, 24, LINE, '#a07494'); p.box(x + 23, Y - 14, 4, 15, LINE, '#a07494'); p.rect(x - 25, Y - 6, 50, 6, LINE); p.rect(x - 24, Y - 5, 48, 3, '#7c547c'); inBed(p, x - 22, Y - 7, 44, SLEEPER, '#8878c8');
  p.path([[x + 25, Y - 13], [x + 25, Y - 31], [x + 19, Y - 34]], '#a07494'); p.rect(x + 14, Y - 34, 8, 2, '#f0a860'); p.rect(x + 13, Y - 32, 10, 2, '#ffe09c'); const z = turn(t, 3, 1); for (let i = 0; i <= z; i++) { const X = x - 14 + i * 5, Q = Y - 28 - i * 6; p.rect(X, Q, 3, 1, '#c8d0ff'); p.dot(X + 1, Q + 1, '#c8d0ff'); p.rect(X, Q + 2, 3, 1, '#c8d0ff'); }
}
/** A whale asleep, with a house and a tree on its back. `blow` is its breath, 0 to 1. */
export function whale(p: Hand, x: number, y: number, t: number, blow: number) {
  const b = turn(t, 2, 0.8, 4), Y = y + b, c = '#34509c', l = '#5474c0'; for (let i = -40; i <= 40; i++) { const u = (i + 40) / 80, h = Math.round(19 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.06)) ** 0.7); p.rect(x + i, Y - h - 1, 1, h + 1, LINE); p.rect(x + i, Y - h, 1, h, c); p.rect(x + i, Y - h, 1, 2, l); if (h > 9 && hash(i >> 1, 7) < 0.13) p.dot(x + i, Y - h + 5, l); }
  p.path([[x + 38, Y - 5], [x + 46, Y - 12]], c, 4); p.path([[x + 46, Y - 12], [x + 42, Y - 19]], c, 3); p.path([[x + 46, Y - 12], [x + 54, Y - 16]], c, 3); p.rect(x - 32, Y - 6, 4, 1, '#c8d8ff'); p.rect(x - 38, Y - 2, 22, 1, '#8ca8e0'); p.dot(x - 27, Y - 7, '#c8d8ff'); wet(p, x, y + 1, 38, t, '#5474c0');
  p.box(x - 2, Y - 32, 18, 14, LINE, '#c0a0b8'); p.rect(x + 2, Y - 28, 4, 5, '#ffd070'); p.rect(x + 9, Y - 27, 4, 8, '#6c4470'); for (let i = 0; i < 6; i++) p.rect(x - 4 + i, Y - 32 - i, 22 - i * 2, 1, i & 1 ? '#a84c74' : '#c86488'); p.rect(x + 11, Y - 41, 3, 6, '#8c6484'); const s = turn(t, 3, 2); p.rect(x + 12 + s, Y - 45 - s * 2, 3, 2, '#c8c8f0');
  p.rect(x + 23, Y - 26, 2, 9, '#6c4c60'); disc(p, x + 23, Y - 29, 6, '#2c6c78'); disc(p, x + 22, Y - 31, 3, '#48949c');
  if (blow > 0) for (let i = 0; i < 26; i++) { const u = (hash(i, 2) + t * 1.4) % 1, a = (hash(i, 3) - 0.5) * 2, q = u * 2 - 0.4; p.rect(x - 20 + a * 13 * u, Y - 18 - blow * 26 * (1 - (q - 0.6) ** 2 * 0.9), 2, 2, i % 3 ? '#a8d0ff' : '#f0f8ff'); }
}
/** The train over the water, seen from far. Its head is at x. */
export function seaTrain(p: Hand, x: number, y: number, t: number) {
  for (let c = 0; c < 5; c++) {
    const X = x - 46 - c * 45; if (X > 330 || X < -60) continue; p.box(X, y - 15, 43, 14, LINE, '#7c6cac'); p.rect(X + 1, y - 14, 41, 2, '#b8a8e0'); p.rect(X + 1, y - 5, 41, 1, '#e88c8c'); p.rect(X + 43, y - 6, 2, 2, LINE);
    for (let i = 0; i < 6; i++) { p.rect(X + 3 + i * 7, y - 11, 5, 5, '#ffe09c'); const h = hash(c, i, 9); if (h < 0.6) { p.rect(X + 4 + i * 7, y - 9, 3, 3, '#4c3468'); p.rect(X + 4 + i * 7 + (h < 0.2 ? 1 : 0), y - 10, 2, 2, h < 0.3 ? '#c89cb0' : '#4c3468'); } if (h > 0.9) p.rect(X + 3 + i * 7, y - 11, 5, 3, '#c86488'); }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) if ((j + i + Math.floor(t * 5)) % 3) p.rect(X + 3 + i * 7 + Math.round(Math.sin(j * 1.7 + t * 4)), y + 2 + j, 5 - (j >> 2), 1, mix('#ffd088', '#1c2458', 0.35 + j * 0.06)); p.rect(X + 2, y - 1, 39, 1, '#c8d8ff'); for (let i = 0; i < 4; i++) p.dot(X + hash(i, c, Math.floor(t * 8)) * 43, y - 2, '#e8f0ff');
  }
  p.rect(x - 4, y - 11, 3, 5, '#fff4c0'); p.rect(x - 1, y - 6, 2, 2, '#ffffff');
}

// ---- what floats up ---------------------------------------------------------------------------------------------------------------------------
const RIMS = [['#e0b060', '#a87440', '#fff4d8'], ['#d888a8', '#985478', '#fff0ec'], ['#78b8c8', '#48789c', '#ecfcfc'], ['#a890e0', '#6c58a8', '#f4ecff']] as const;
/** A round clock. Its hands move on with `tick`, a count that can have a part. */
export function clock(p: Hand, x: number, y: number, r: number, tick: number, i: number, dimmed = 0) {
  const [a, b, f] = RIMS[i % 4]!.map((c) => mix(c, '#3c2c6c', dimmed)) as [string, string, string], ink = mix('#38285c', '#3c2c6c', dimmed); disc(p, x, y, r + 1, LINE); disc(p, x, y, r, b); disc(p, x - 0.4, y - 0.4, r - 1, a); disc(p, x, y, r - Math.max(2, r * 0.18), f);
  const n = r - Math.max(3, r * 0.3); for (let q = 0; q < 12; q += r > 8 ? 1 : 3) p.rect(x + Math.round(Math.sin(q * 0.5236) * n), y - Math.round(Math.cos(q * 0.5236) * n), r > 14 && q % 3 === 0 ? 2 : 1, r > 14 && q % 3 === 0 ? 2 : 1, ink);
  const m = tick * 0.5236 + i, h = 1 + i * 1.3 + tick * 0.0436, w = r > 13 ? 2 : 1; p.line(x, y, x + Math.sin(h) * n * 0.55, y - Math.cos(h) * n * 0.55, ink, w); p.line(x, y, x + Math.sin(m) * n * 0.85, y - Math.cos(m) * n * 0.85, mix('#c84c70', '#3c2c6c', dimmed), w); p.rect(x, y, w, w, ink);
}
/** A clock with two bells and feet. It walks on the air. */
export function alarm(p: Hand, x: number, y: number, r: number, t: number, tick: number, i: number) { const s = turn(t, 2, 3, i); for (const f of [-1, 1]) { p.line(x + f * r * 0.5, y + r * 0.8, x + f * (r * 0.7 + (s ? f : 0)), y + r + 3, LINE, 2); disc(p, x + f * r * 0.62, y - r * 0.95, r * 0.36, '#e0b060'); } p.rect(x - 1, y - r - 4, 3, 3, '#e0b060'); clock(p, x, y, r, tick, i); }
/** A small house on a thread, with a bird that looks out when `out` is 1. */
export function cuckoo(p: Hand, x: number, y: number, t: number, tick: number, out: number) {
  p.box(x - 11, y - 12, 22, 22, LINE, '#a46c78'); for (let i = 0; i < 9; i++) p.rect(x - 13 + i, y - 12 - i, 26 - i * 2, 1, i & 1 ? '#5c3c74' : '#7c5490'); clock(p, x, y + 1, 7, tick, 0); p.rect(x - 2, y - 13, 5, 5, '#38285c'); if (out > 0) { p.rect(x - 1, y - 12, 3 + Math.round(out * 5), 3, '#8ce0f0'); p.dot(x + 2 + Math.round(out * 5), y - 11, '#ffb050'); }
  const s = Math.round(Math.sin(t * 4.32) * 5); p.line(x, y + 11, x + s, y + 22, '#e0b060'); disc(p, x + s, y + 23, 2, '#ffd880'); for (const [a, l] of [[-7, 17], [7, 13]] as const) { p.line(x + a, y + 11, x + a, y + l + 2, '#c8b0d8'); p.rect(x + a - 1, y + l + 2, 3, 5, '#8c6c94'); }
}
const DOORS = [['#d86c84', '#a04468'], ['#58a8b0', '#387490'], ['#e0a858', '#a87048'], ['#8c7cd8', '#5c4ca4'], ['#78b078', '#4c7c70']] as const;
/** A small door in the sky with a step under it. `open` 0 to 1 lets the light out. */
export function skyDoor(p: Hand, x: number, y: number, w: number, h: number, i: number, open: number) {
  const [a, b] = DOORS[i % 5]!, L = x - (w >> 1), T = y - h, shut = Math.round(w * (1 - open * 0.72)); p.box(L - 3, T - 3, w + 6, h + 4, LINE, '#d8c4d0'); p.rect(L, T, w, h, '#ffe4a0'); if (open > 0.1) { p.rect(L + w * 0.5, T + h * 0.45, w * 0.4, h * 0.55, '#f0b470'); p.rect(L + w * 0.62, T + h * 0.3, 3, 3, '#a86c5c'); }
  p.rect(L, T, shut, h, b); p.rect(L, T, shut - 1, h, a); for (const [u, q] of [[0.12, 0.3], [0.52, 0.36]] as const) { p.rect(L + 2, T + h * u, Math.max(1, shut - 5), h * q, b); p.rect(L + 3, T + h * u + 1, Math.max(1, shut - 7), h * q - 2, mix(a, '#ffffff', 0.12)); } p.rect(L + shut - 3, T + h * 0.52, 2, 2, '#ffe890');
  p.rect(L - 5, y + 1, w + 10, 3, '#b8a8d8'); p.rect(L - 5, y + 4, w + 10, 2, '#6c5c9c'); p.rect(L - 2, y + 6, w + 4, 1, LINE); if (i % 2) { p.rect(L - 5, y - 4, 4, 5, '#b06458'); p.rect(L - 6, y - 8, 6, 4, '#58987c'); } else { p.rect(x - 2, T + 3, 5, 1, '#fff0c0'); }
}
const PANES: readonly Pane[] = ['curtain', 'books', 'lamp', 'cat', 'rain', 'plant'];
/** A lit window that has left its house. */
export function skyPane(p: Hand, x: number, y: number, i: number, t: number) { const f = i & 1 ? '#c8b8dc' : '#e0ccb8'; p.box(x - 9, y - 9, 18, 19, LINE, f); inside(p, x - 6, y - 6, PANES[i % 6]!, t, i); p.rect(x, y - 6, 1, 13, f); p.rect(x - 6, y, 13, 1, f); p.rect(x - 10, y + 8, 21, 2, mix(f, '#ffffff', 0.4)); p.rect(x - 10, y + 10, 21, 1, LINE); if (i % 3 === 0) for (let q = 0; q < 4; q++) { p.rect(x - 8 + q * 4, y + 5 - (q & 1), 3, 3, '#4c8c7c'); p.dot(x - 7 + q * 4, y + 4 - (q & 1), ['#ff9cb0', '#fff0a0'][q & 1]!); } }
/** The same from far away. */
export function farPane(p: Hand, x: number, y: number, i: number, k: number) { const c = mix(['#ffc864', '#f09c84', '#f0dc94', '#7cc8b0', '#e8b8e0'][i % 5]!, '#38286c', k), w = 5 + (i % 3); p.box(x - 1, y - 1, w + 2, w + 3, mix('#8c78b4', '#38286c', k), c); p.rect(x + (w >> 1), y, 1, w + 1, mix('#8c78b4', '#38286c', k)); p.rect(x, y + (w >> 1), w, 1, mix('#8c78b4', '#38286c', k)); }

/** A cat asleep, its tail round its feet. */
export function napCat(p: Hand, x: number, y: number, t: number) {
  const b = turn(t, 2, 1.2, 3), rows = ['.o...o...........', 'oaooao...........', 'oaaaaaoooooooo...', 'oaaaaaoaaAaaAao..', 'okkakkoaaAaaAaao.', 'oawpwaoaaaaaaaaao', '.owwwoaaaaaaaaaao', '.oAaaAaaAaaaaaAo.', '..ooooooooooooo..']; p.spr(b ? [...rows.slice(0, 2), '......ooooooooo..'.replace('......', 'oaaaaa'), ...rows.slice(2)] : rows, { o: '#3c2048', a: '#f0a858', A: '#c87040', w: '#fff0dc', k: '#3c2048', p: '#e88890' }, x, y);
}
// ---- small life ----------------------------------------------------------------------------------------------------------------------------------
/** A paper carp with a light in it, under the water. It swims to the right. */
export function koi(p: Hand, x: number, y: number, t: number, i: number) {
  const s = held(t, 10), [a, b, c] = i ? ['#a8c4f8', '#6484d8', '#e8f0ff'].map((v) => mix(v, '#2c74b8', 0.16)) : ['#f8a868', '#c86464', '#fff0c8'].map((v) => mix(v, '#2c74b8', 0.24)); for (let q = 0; q < 40; q++) { const u = q / 39, w = Math.max(2, Math.round(6 * Math.sin(Math.PI * Math.min(1, (1 - u) * 0.9 + 0.12)) ** 0.8 * (u < 0.25 ? 0.5 + u : 1))), dy = Math.round(Math.sin(u * 5 - s * 5) * 2.2 * (1 - u)); for (let j = -w; j <= w; j++) p.dot(x + q, y + dy + j, j === -w || j === w ? b! : (q % 6 < 3) === ((j + 9) % 4 < 2) && u < 0.75 ? a! : c!); }
  for (let q = 0; q < 10; q++) { const dy = Math.round(Math.sin(-s * 5 - q * 0.14) * 2.2); p.rect(x - q, y + dy - 1 - (q >> 1), 1, 2 + q, q & 1 ? a! : b!); } p.rect(x + 34, y - 3, 2, 2, LINE);
}
/** Where a drop fell: two steps of a flat ring. */
export function plop(p: Hand, x: number, y: number, s: number, c: string) { if (s < 0 || s > 0.55) return; const r = s < 0.2 ? 3 : s < 0.38 ? 7 : 11; for (let a = 0; a < 26; a++) if (s < 0.38 || a % 3) p.dot(x + Math.cos(a / 4.14) * r, y + Math.sin(a / 4.14) * r * 0.3, c); }
