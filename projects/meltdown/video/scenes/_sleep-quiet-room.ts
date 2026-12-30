// "Sleep": her real bedroom, wide and quiet, seen from the side. It is the room of the intro (`herRoom` in _sleep-house.ts, and the
// near wall in _sleep-zoom.ts) with the shelf and the lamp of verse 1: the same wall, the same quilt, the same calendar. The still
// part is drawn once in four lights (night, blue hour, rose, gold), and each frame goes from one of them to the next.
import { abgr, blend } from '@pve/engine/dotpage';
import { aerial, disc } from './_sleep-city';
import { CROSS, PAPER } from './_sleep-house';
import { keyboard } from './_sleep-keys';
import { smallShelf } from './_sleep-shelf';
import { H, Hand, W, clamp01, dither, hash, haze, held, mix, ramp, soft, type P2 } from './_sleep-kit';
import { hypot } from '@pve/engine/util';

/** Where the things are, for hands, light and notes: the middle of a thing, or the point that it stands on. */
export const ROOM = {
  /** The glass of the window, without its frame. */
  glass: { x: 116, y: 18, w: 88, h: 89 },
  /** The row where the wall ends and the floor starts. */
  floor: 124,
  /** The box of the 19th on the calendar is 3 x 3 dots round this point. */
  day19: [91, 55] as P2, calendar: { x: 68, y: 28, w: 30, h: 40 },
  clock: { x: 238, y: 90, w: 25, h: 12 }, cup: [277, 101] as P2, lamp: [291, 58] as P2,
  /** The lamp in the house over the street that is on the whole night, and by day the middle of its window (the second one on the third floor in `outside`). */
  neighbour: [147, 82] as P2, neighbourByDay: [144, 83] as P2,
  bed: { x: 6, y: 114, w: 92, foot: 142 }, desk: { x: 230, y: 102, w: 84, foot: 143 },
} as const;
const { glass: G, floor: FLOOR, calendar: CAL, clock: CLOCK, bed: BED, desk: DESK } = ROOM;
/** The seams between the boards of the floor. They lie nearer to each other far away. */
export const SEAMS = [124, 128, 133, 139, 146, 154, 163, 173] as const;
/** The light of the window on the floor: how far it goes to each side at row y. */
export const lightHalf = (y: number) => 42 + (y - FLOOR) * 2.05;
/** The bed stands in the light of the window (the director). So the floor under it and a piece of the floor in front of it, away from the window, are in its shade. */
export const inShade = (x: number, y: number) => (y <= BED.foot ? x < BED.x + BED.w : x < 160 - ((160 - BED.x - BED.w) * lightHalf(y)) / lightHalf(BED.foot) && dither(x, y, (158 - y) / 5));
/** And the light lies on the foot of the bed: true where a dot of the bed has it. */
export const onBed = (x: number, y: number) => dither(x, y, 0.5 + (x - 88 + (y - 108) * 0.32) / 5);

/** Figures of 3 x 5 dots. */
const SEGMENTS: readonly string[] = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
export function figures(p: Hand, s: string, x: number, y: number, c: string) {
  for (const ch of s) { if (ch === ':') { p.dot(x, y + 1, c); p.dot(x, y + 3, c); x += 2; continue; } if (ch === ' ') { x += 2; continue; } const g = SEGMENTS[Number(ch)]!; for (let i = 0; i < 15; i++) if (g[i] === '1') p.dot(x + (i % 3), y + Math.floor(i / 3), c); x += 4; }
}

const LAMP_ROWS = ['.....kk......', '.....bk......', '....bbbk.....', '...lbbbbk.kk.', '....bmmkkkmk.', '...gGGGGg.kk.', '..gwGGGGGg...', '.gwGGGGGGGg..', '.gwoooooooq..', '.goooooooqg..', '..gooooqqg...', '...gGqqgg....', '.....bk......', '....lbmk.....', '...lbbbmk....', '..lbbbbbmkk..'] as const;
/** The oil lamp of verse 1, small. It stands on (x, y), and it gives back where its flame starts. `warm` is 0 to 1. */
export function oilLamp(p: Hand, x: number, y: number, warm: number, night = 0.4): P2 {
  const c = (a: string) => mix(mix(a, '#1c2454', night * (1 - warm)), '#ffb050', warm * 0.16);
  p.spr(LAMP_ROWS, { k: c('#4a2e28'), m: c('#94622c'), b: c('#d89c40'), l: c('#ffe08c'), g: c('#a8c0ec'), G: c('#5c5474'), w: '#f4f8ff', o: c('#e08434'), q: c('#a85424') }, x, y); return [x - 1, y - 16];
}
/** A small flame on (x, y), `size` 1 is 11 dots tall. */
export function smallFlame(p: Hand, x: number, y: number, size: number, t: number) {
  const s = Math.floor(t * 7), h = Math.max(1, Math.round(10 * size + hash(s, 3) * 1.6 * size)), bow = (hash(s, 9) - 0.5) * 2 * size;
  for (const [c, w, k] of [['#e8742c', 2.6, 1], ['#ffb43c', 1.9, 0.78], ['#fff2b8', 1.1, 0.5]] as const) for (let j = 0; j < h * k; j++) { const u = j / (h * k), r = w * Math.sqrt(size) * Math.min(1, 0.5 + u * 2.2) * (1 - u ** 1.8); p.rect(x - r + bow * u * u, y - j, Math.max(1, Math.round(r * 2)), 1, c); }
}

/** Night, blue hour, the rose of the first sun, gold, and the `dawn` of each. */
type Light = 0 | 1 | 2 | 3;
const DAWNS = [0, 0.3, 0.62, 1] as const, ROSE = '#b0689c', roseOf = (gold: string) => mix(gold, ROSE, 0.36);
/** True where the page shows the open sky, and where it shows the back wall with its window, and no thing in front of it. */
const SKY = new Uint8Array(W * H), WALL = new Uint8Array(W * H);
const SKIES = [['#0a0e2c', '#0e1438', '#141c4c', '#1c2860', '#263674'], ['#20489c', '#3464bc', '#5088d8', '#84b0ec', '#c8dcf4'], ['#4c70c8', '#8088dc', '#c898d4', '#f8a8b0', '#ffd0a4'], ['#68a4e0', '#9cc8ec', '#f0dcc0', '#ffd08c', '#ffb464']] as const;

/** The house over the street and its neighbours, behind the glass. */
function outside(p: Hand, L: Light, c: (n: string, g: string) => string) {
  const S = SKIES[L].map(abgr); p.each(G.x, G.y, G.w, 72, (_v, x, y) => { const q = ((y - G.y) / 72) * 4.2, n = Math.min(3, Math.floor(q)); return S[dither(x, y, q - n) ? n + 1 : n]!; });
  const base = p.dots.slice(), wall = c('#1a2050', '#a87870'), wall2 = c('#141a44', '#8c6470'), edge = c('#3a4888', '#ffd8a0'), dark = c('#0c1030', '#6c4c60');
  p.within(G.x, G.y, G.w, G.h, () => {
    // far roofs, and a pylon
    for (let i = 0; i < 12; i++) { const x = i * 8 - 3, h = 8 + Math.floor(hash(i, 61) * 9); p.rect(x, 62 - h, 9, 30, c('#182050', '#c89890')); p.rect(x, 62 - h, 9, 1, c('#26306c', '#f0c0a0')); }
    p.path([[74, 60], [77, 32], [80, 60]], wall); p.path([[71, 38], [83, 38]], wall); p.path([[72, 43], [82, 43]], wall); p.path([[75, 52], [79, 46]], wall);
    // the house over the street: a flat roof with a tank and an aerial, five windows on each floor
    p.rect(12, 46, 56, 50, wall); p.rect(64, 47, 4, 50, wall2); p.rect(10, 44, 60, 3, edge); p.rect(10, 46, 60, 1, dark); p.rect(18, 35, 13, 9, wall2); p.rect(17, 34, 15, 1, edge); p.rect(20, 44, 1, 1, dark); aerial((a, b, w, h) => p.rect(a, b, w, h, edge), 52, 33, 11); for (let i = 0; i < 9; i++) p.rect(34 + i * 2, 41, 1, 3, wall2); p.rect(34, 41, 17, 1, edge);
    for (let j = 0; j < 4; j++) { p.rect(12, 58 + j * 12, 52, 1, dark); for (let i = 0; i < 5; i++) { const x = 15 + i * 10, y = 50 + j * 12; p.box(x, y, 7, 7, dark, c(hash(i, j, 62) < 0.4 ? '#202a64' : '#161c4c', hash(i, j, 62) < 0.4 ? '#ffe4a8' : '#b8a8b8')); p.rect(x + 3, y + 1, 1, 5, dark); if (hash(i, j, 63) < 0.5) p.rect(x + 1, y + 1, 2, 5, c('#303c80', '#e8a890')); p.rect(x - 1, y + 7, 9, 1, edge); } }
    // houses to the left and to the right, nearer
    p.poly([[-6, 74], [4, 60], [15, 74]], c('#0e1238', '#7c4c58')); p.rect(-2, 73, 14, 20, c('#121844', '#946468')); p.poly([[69, 70], [80, 58], [93, 70]], c('#0e1238', '#7c4c58')); p.rect(72, 69, 18, 30, c('#121844', '#946468')); p.rect(77, 74, 6, 6, c('#1c2660', '#ffe4a8')); p.rect(79, 74, 1, 6, dark);
    // the tops of the trees in the street, and the wires
    for (let i = 0; i < 11; i++) p.blob(i * 9 - 2, 90, 7, 5 + (i % 3), c('#0c1234', '#6c7058'), i, 0.1, false); for (let i = 0; i < 16; i++) p.rect(hash(i, 64) * 86, 84 + hash(i, 65) * 5, 2, 1, c('#1c2864', '#b8a868'));
    for (const [a, b] of [[24, 30], [28, 35]] as const) for (let i = 0; i < 88; i++) p.dot(i, a + ((b - a) * i) / 88 + 9 * (i / 88) * (1 - i / 88) * 2, c('#0c1030', '#6c5470'));
  });
  if (L === 0) for (let y = G.y; y < G.y + 72; y++) for (let x = G.x; x < G.x + G.w; x++) SKY[y * W + x] = p.dots[y * W + x] === base[y * W + x] ? 1 : 0;
}

function still(L: Light): Uint32Array {
  const p = new Hand(), c = (n: string, g: string) => (L === 0 ? n : L === 1 ? mix(n, '#4478d8', 0.28) : L === 2 ? roseOf(g) : g), INK = c('#0c1030', '#4c2c3c');
  // the wall with its paper, and the board at its foot
  p.fill(c('#1c2454', '#e4b48c')); for (let x = 3; x < W; x += 7) p.rect(x, 0, 1, FLOOR, c('#202a60', '#ecc49c')); for (let x = 0; x < W; x += 14) for (let y = 10 + (x % 28 ? 12 : 0); y < FLOOR; y += 24) { p.dot(x, y, c('#2c3872', '#f4d4ac')); p.dot(x - 1, y + 1, c('#28346c', '#f4d4ac')); p.dot(x + 1, y + 1, c('#28346c', '#f4d4ac')); p.dot(x, y + 2, c('#2c3872', '#f4d4ac')); }
  p.rect(0, 0, W, 5, c('#161c46', '#c48c70')); p.rect(0, 5, W, 1, c('#3a4888', '#f8dcb4')); p.rect(0, FLOOR - 7, W, 7, c('#2a3570', '#c08868')); p.rect(0, FLOOR - 7, W, 1, c('#4c5ca4', '#f0c8a0')); p.rect(0, FLOOR - 1, W, 1, INK);
  // the wall is darker away from the window
  haze(p, 0, 6, W, FLOOR - 13, c('#141a42', '#cc9474'), (x, y) => clamp01((Math.abs(x - 160) - 84) / 120) * 0.75 + (y < 22 ? (22 - y) / 60 : 0));
  // the floor: long boards, their ends, the grain
  SEAMS.forEach((y, j) => {
    const end = SEAMS[j + 1] ?? H, h = end - y; p.rect(0, y, W, h, c(j % 2 ? '#1a2250' : '#182049', j % 2 ? '#b87c50' : '#b07448')); p.rect(0, y, W, 1, c('#0f1538', '#7c4c38')); p.rect(0, y + 1, W, 1, c('#222c62', '#cc9464'));
    for (let i = 0; i < 5; i++) { const x = ((hash(j, 71) + i) / 4.6) * W, far = (x - 160) / 160, dx = far * h * 0.9; p.line(x, y, x + dx, end - 1, c('#0f1538', '#7c4c38')); }
    for (let i = 0; i < 16; i++) p.rect(hash(i, j, 72) * W, y + 2 + hash(i, j, 73) * (h - 2), 5 + hash(i, j, 74) * 20, 1, c(i % 3 ? '#151c44' : '#222c62', i % 3 ? '#a06840' : '#c88c5c'));
  });
  haze(p, 0, FLOOR, W, H - FLOOR, c('#10163a', '#8c5840'), (x, y) => clamp01((Math.abs(x - 160) - 70 - (y - FLOOR) * 1.6) / 130) * 0.8);
  outside(p, L, c);
  // the frame of the window, and its sill
  const F = c('#5468b4', '#fff0d8'), FD = c('#2c3a7c', '#c8946c'), FL = c('#8c9cd8', '#ffffff'); p.rect(111, 14, 98, 1, INK); for (const [x, y, w, h] of [[112, 14, 96, 4], [112, 14, 4, 95], [204, 14, 4, 95]] as const) p.rect(x, y, w, h, F); p.rect(112, 14, 96, 1, FL); p.rect(115, 18, 1, 89, FD); p.rect(204, 18, 1, 89, FD); p.rect(116, 17, 88, 1, FD);
  p.rect(107, 107, 106, 4, F); p.rect(107, 107, 106, 1, FL); p.rect(107, 111, 106, 1, FD); p.rect(110, 112, 100, 2, c('#121840', '#b07c60'));
  // the light of the window on the floor, with the shadow of its bars, and dots at its edge
  { const glow1 = abgr(c('#4a62b4', '#ffe0a0')), glow2 = abgr(c('#6c88d4', '#fff4c8')), k = [13, 18, 17, 20][L]!; p.each(0, FLOOR + 1, W, H - FLOOR - 1, (v, x, y) => { const h = lightHalf(y), d = Math.abs(x + 0.5 - 160), far = (h - d) / (3 + (y - FLOOR) * 0.12); if (inShade(x, y) || !dither(x, y, 0.5 + far * 0.5) || d < 1.6 + (y - FLOOR) * 0.05 || (y >= 141 && y < 143)) return v; return blend(v, dither(x, y, 1.1 - (y - FLOOR) / 46) ? glow2 : glow1, k); }); }
  // the rod of the curtains
  p.rect(98, 9, 124, 2, c('#7c5c70', '#a86c48')); p.rect(98, 9, 124, 1, c('#a08094', '#e0a070')); for (const x of [96, 221]) p.rect(x, 8, 4, 4, c('#c08c50', '#f0b860'));

  const bare = L ? null : p.dots.slice();
  // the wall over the bed: photos with tape, and the calendar of December with the city
  for (const [i, [x, y]] of ([[17, 56], [32, 48], [47, 60]] as const).entries()) { p.rect(x + 1, y + 2, 12, 14, c('#10163a', '#b88064')); p.rect(x, y, 12, 14, c('#b8c4e8', '#fff8ec')); p.rect(x + 1, y + 1, 10, 9, c(['#6474b8', '#685078', '#4c78a4'][i]!, ['#8cb0e8', '#e89890', '#7cc0d8'][i]!)); p.rect(x + 4, y - 1, 4, 2, c('#8c9cd0', '#f0d890')); const q = (dx: number, dy: number, w: number, h: number, a: string) => p.rect(x + dx, y + dy, w, h, L === 0 ? a : mix(a, c('#ffffff', '#ffe0b0'), 0.15)); if (i === 0) { q(3, 6, 6, 4, '#dce4f8'); q(3, 4, 4, 3, '#dce4f8'); q(3, 3, 1, 1, '#dce4f8'); q(6, 3, 1, 1, '#dce4f8'); q(4, 5, 1, 1, '#0c1030'); } else if (i === 1) { q(2, 4, 3, 3, '#d8a484'); q(2, 3, 3, 2, '#3c2c44'); q(2, 7, 3, 3, '#5c6cb0'); q(6, 5, 3, 3, '#ecc4a4'); q(6, 4, 3, 2, '#e8c060'); q(6, 8, 3, 2, '#d8586c'); } else { p.poly([[x + 2, y + 9], [x + 6, y + 3], [x + 10, y + 9]], c('#8ca4dc', '#e8f4ff')); q(8, 2, 2, 2, '#f0e4b8'); } }
  { const { x, y, w, h } = CAL; p.rect(x + 2, y + 2, w, h, c('#10163a', '#b88064')); p.rect(x, y, w, h, c(PAPER, '#fffaf0')); p.rect(x + w - 1, y, 1, h, c('#8c9ccc', '#e0c4a0')); p.rect(x, y + h - 1, w, 1, c('#8c9ccc', '#e0c4a0')); for (let i = 0; i < 7; i++) p.rect(x + 2 + i * 4, y - 1, 1, 2, c('#7484c0', '#a88470')); p.path([[x + 15, y - 6], [x + 9, y - 1]], c('#8c9cd0', '#a88470')); p.path([[x + 15, y - 6], [x + 21, y - 1]], c('#8c9cd0', '#a88470'));
    p.rect(x + 2, y + 2, 26, 14, c('#2c1c4c', '#54386c')); p.rect(x + 2, y + 9, 26, 5, c('#54386c', '#a05878')); disc(p, x + 24, y + 5, 1, '#ffe4a4'); for (let i = 0; i < 8; i++) { p.rect(x + 2 + i * 3 + (i > 4 ? 2 : 0), y + 7 + (i * 5) % 4, 3, 8, ['#4c2c5c', '#38305e', '#5a3052'][i % 3]!); p.dot(x + 3 + i * 3, y + 10 + (i % 3), '#ffc070'); } for (let i = 0; i < 9; i++) p.dot(x + 8 + Math.cos(i * 0.7) * 3, y + 7 + Math.sin(i * 0.7) * 3, '#d08cb0'); p.rect(x + 2, y + 14, 26, 1, '#ffd070'); p.rect(x + 2, y + 15, 26, 1, '#241634');
    // red crosses up to the 18th. The 19th has none
    for (let d = 1; d <= 31; d++) { const a = x + 2 + (d % 7) * 4, b = y + 18 + Math.floor(d / 7) * 4; if (d < 19) { for (const [i, j] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] as const) p.dot(a + i, b + j, c(CROSS, '#d84c58')); } else p.rect(a, b, 2, 2, c(d === 19 ? '#5c6cb0' : '#8c9ccc', d === 19 ? '#7c6c8c' : '#c8b4a8')); } }
  // the paper star on its thread
  { const x = 60, y = 24, a = c('#b4c2ec', '#fff0b8'); p.rect(x, 6, 1, y - 6, c('#5468b4', '#c08c70')); p.poly([[x, y], [x + 3, y + 4], [x + 8, y + 5], [x + 4, y + 9], [x + 6, y + 14], [x, y + 11], [x - 6, y + 14], [x - 4, y + 9], [x - 8, y + 5], [x - 3, y + 4]], a); p.poly([[x, y + 1], [x + 2, y + 6], [x, y + 10]], c('#dce4fc', '#ffffff')); }

  // the bed: its head on the left, the pillow, and the quilt of many pieces, thrown back at one corner
  const noBed = p.dots.slice();
  { const { x, w, foot } = BED, wood = c('#4c3c5c', '#a86848'), woodL = c('#7c648c', '#d89868'); p.rect(x + 4, foot - 1, w - 6, 3, c('#0c1232', '#6c4434')); p.box(x - 4, 92, 8, foot - 92, INK, wood); p.rect(x - 3, 93, 6, 2, woodL); p.rect(x - 3, 93, 1, foot - 94, woodL); p.box(x + w - 6, 110, 6, foot - 110, INK, wood, woodL);
    p.rect(x + 4, 117, w - 10, 19, INK); p.rect(x + 4, 118, w - 10, 5, c('#a4b4e4', '#fff4e0')); p.rect(x + 4, 118, w - 10, 1, c('#ccd8f8', '#ffffff')); p.rect(x + 4, 123, w - 10, 1, c('#7c8cc8', '#e0c8a8')); p.rect(x + 4, 133, w - 10, 4, wood); p.rect(x + 4, 133, w - 10, 1, woodL);
    // the pillow with the hollow of a head
    for (let i = 0; i < 26; i++) { const h = Math.round(9 * Math.min(1, Math.sin((i / 25) * Math.PI) * 1.9 + 0.2) - (i > 7 && i < 17 ? 1.6 : 0)); p.rect(x + 5 + i, 117 - h, 1, h + 1, i > 20 ? c('#a4b4e4', '#e8d0b4') : c('#dce4fc', '#fffaf0')); p.dot(x + 5 + i, 116 - h, INK); if (i % 5 === 2) p.dot(x + 5 + i, 114, c('#a4b4e4', '#e8d0b4')); }
    const Q = [c('#4c64b4', '#6c9ce0'), c('#6c84d0', '#9cc4f4'), c('#3c50a0', '#5080cc'), c('#5c5cac', '#f0b4a0'), c('#4470b8', '#88c8c8')], x0 = x + 27, n = w - 34; for (let i = 0; i <= n; i++) { const u = i / n, up = Math.round(4 + 5 * Math.sin(u * 2.6) + 2.2 * Math.sin(u * 13) + (u < 0.12 ? (0.12 - u) * 40 : 0)), low = 132 + (Math.sin(u * 21) > 0.2 ? 1 : 0); for (let y = 119 - up; y <= low; y++) { const a = Math.floor((i + (y - 119) * 0.2) / 8), b = Math.floor((y - 119 + up) / 7), e = (y - 119 + up) % 7 === 6 || Math.floor(i + (y - 119) * 0.2) % 8 === 7; p.dot(x0 + i, y, e ? Q[2]! : Q[(a * 2 + b * 3 + 10) % 5]!); } p.dot(x0 + i, 118 - up, INK); p.dot(x0 + i, 119 - up, c('#8ca0e4', '#f4fcff')); p.dot(x0 + i, low, INK); }
    // her sheep on the quilt, and her slippers under its edge: the inner self walks past in front of them (the director: she stepped on them)
    p.spr(['...www....', '..wwwwww..', '.wwwwwwkk.', 'wwwwwwkkkk', 'wwwwwwkekk', '.wwwwwwkk.', '..kw..kw..'], { w: c('#dce4fc', '#fffaf0'), k: c('#5c5c8c', '#6c5058'), e: '#f4f8ff' }, x + 64, 113); for (const q of [58, 67]) { p.rect(x + q, 139, 7, 3, INK); p.rect(x + q + 1, 138, 5, 2, c('#7c88c8', '#f0a8a0')); p.rect(x + q + 1, 138, 2, 1, c('#dce4fc', '#fffaf0')); } }

  // the light on the foot of it
  { const line = abgr(INK), pale = abgr(c('#a0b4f4', '#fffdf4')); p.each(76, 92, BED.x + BED.w - 76, BED.foot - 92, (v, x, y) => (v !== noBed[y * W + x] && v !== line && onBed(x, y) ? blend(v, pale, L ? 10 : 11) : v)); }

  // the shelf of the monkeys: the drawing of the lamp room, without her, in this light
  { const o = new Hand(); smallShelf(o, 48, true); const to = abgr(c('#26347c', '#ffc88c')), k = [13, 11, 8, 5][L]!; for (let y = 34; y < 90; y++) for (let x = 212; x < W; x++) { const v = o.dots[y * W + x]!; if (!v) continue; p.dots[y * W + x] = blend(v, to, k); } if (L < 2) p.rect(216, 84, 98, 1, c('#161d48', '#c89070')); }
  oilLamp(p, ...ROOM.lamp, L / 3, 0.5);

  // the desk: a clock with green numbers, a cup, a book with a pencil, and a drawer that is not closed
  { const { x, y, w, foot } = DESK, wood = c('#3c3058', '#b87850'), woodL = c('#7c6490', '#e8b080'), woodD = c('#2a2248', '#8c5840'); p.rect(x + 4, foot - 1, w - 6, 3, c('#0c1232', '#6c4434')); p.rect(x + 3, y + 3, w - 6, 14, INK); p.rect(x + 5, y + 4, w - 10, 6, woodD);
    for (const q of [x + 3, x + w - 32]) { p.rect(q, y + 3, 5, foot - y - 3, INK); p.rect(q + 1, y + 3, 3, foot - y - 4, wood); p.rect(q + 1, y + 3, 1, foot - y - 4, woodL); } p.box(x + w - 28, y + 3, 26, foot - y - 5, INK, wood); for (let j = 0; j < 3; j++) { const o = j === 1 ? 1 : 0; p.box(x + w - 26 - o, y + 5 + j * 11, 22 + o * 2, 10, woodL, wood); p.rect(x + w - 17, y + 9 + j * 11, 5, 1, c('#c08c50', '#ffd880')); }
    p.box(x - 1, y - 1, w + 2, 5, INK, wood, woodL); for (let i = 0; i < 9; i++) p.rect(x + 4 + hash(i, 75) * 70, y + 1 + (i & 1), 6, 1, woodD);
    p.rect(CLOCK.x, CLOCK.y, CLOCK.w, CLOCK.h, INK); p.rect(CLOCK.x + 1, CLOCK.y + 1, CLOCK.w - 2, 1, c('#4c5ca4', '#a89cb8')); p.rect(CLOCK.x + 2, CLOCK.y + 3, CLOCK.w - 4, 7, c('#0a1428', '#2c3844')); p.rect(CLOCK.x + 3, CLOCK.y - 2, 5, 2, c('#4c5ca4', '#a89cb8'));
    const [a, b] = ROOM.cup, china = c('#c8d4f4', '#fffaf0'); p.rect(a - 5, b - 8, 10, 9, INK); p.rect(a - 4, b - 8, 8, 8, china); p.rect(a + 2, b - 7, 2, 7, c('#8c9cd4', '#e8ccb0')); p.rect(a - 4, b - 5, 8, 1, c('#5c74c4', '#6c98e0')); p.rect(a + 5, b - 6, 2, 1, INK); p.rect(a + 7, b - 6, 1, 4, INK); p.rect(a + 5, b - 2, 2, 1, INK); p.rect(a - 6, b, 13, 1, china); p.rect(a - 4, b - 9, 8, 1, c('#3c2c3c', '#7c4838'));
    p.box(x + 57, y - 4, 20, 4, INK, c('#7c4c74', '#e87c80')); p.rect(x + 59, y - 2, 17, 1, c('#dce4fc', '#fffaf0')); p.rect(x + 60, y - 7, 16, 3, INK); p.rect(x + 61, y - 6, 14, 2, c('#3c6c94', '#5cb0b8')); p.line(x + 60, y - 9, x + 71, y - 8, '#d84c5c'); p.dot(x + 72, y - 8, '#e8c890');
    // the chair, turned to the room. It is empty until the paper plane comes home (_sleep-plane.ts)
// (the director: its legs looked odd. It has four now: the two far ones are shorter, darker and nearer to the middle of the room)
    const X = 240, s = 121, far = c('#4c3c6c', '#a8684c'), post = (a: number, top: number, end: number, wood: string) => { p.rect(a, top, 4, end - top, INK); p.rect(a + 1, top + 1, 2, end - top - 2, wood); };
    p.rect(X - 3, 149, 27, 3, c('#0c1232', '#6c4434')); post(X - 3, 95, 147, far); post(X + 15, s, 147, far); p.rect(X + 1, 134, 15, 1, far); p.rect(X + 1, 135, 15, 1, INK);
    for (const b of [100, 107]) { p.rect(X - 1, b, 3, 4, INK); p.rect(X - 1, b + 1, 3, 2, far); } post(X, 98, 152, woodL); post(X + 18, s, 152, woodL); p.rect(X + 4, 139, 14, 4, INK); p.rect(X + 4, 140, 14, 2, woodL);
    p.poly([[X + 2, s - 5], [X + 20, s - 5], [X + 23, s], [X + 2, s]], INK); p.poly([[X + 2, s - 4], [X + 19, s - 4], [X + 22, s], [X + 2, s]], c('#8ca0e4', '#ffd0b8')); p.box(X - 1, s - 1, 24, 5, INK, c('#5c74c4', '#f0a898')); p.rect(X, 98, 4, s - 100, INK); p.rect(X + 1, 99, 2, s - 101, woodL); }
  if (bare) for (let i = 0; i < FLOOR * W; i++) WALL[i] = bare[i] === p.dots[i] ? 1 : 0;
  return p.dots;
}

let lights: readonly Uint32Array[] | null = null;
/** Draws the room in its four lights. At load, so that no frame waits for it. */
export const warmRoom = () => (lights ??= [still(0), still(1), still(2), still(3)]);
interface RoomLook {
  /** 0 is night, 0.3 the blue hour, 1 full gold. */
  dawn?: number;
  /** How far the window is open, 0 to 1. Its two halves turn into the room, and the curtains move in the wind. */
  open?: number;
  /** What the clock shows. Without it, the clock follows `dawn`: 5:20 at night, 6:00 in the blue hour, 6:47 in full gold. */
  clock?: string;
  /** How many dots the sun stands higher. */
  high?: number;
  /** Her keyboard stands under the window. In the last part it does not: the inner self has set it up. */
  keys?: boolean;
  /** False takes the sun out of the sky, for a scene that has its own. */
  sun?: boolean;
  /** How much of the back wall is there, with its window and its curtains (default 1). At 0 the dots that are on the page stay in its place,
   *  and only the floor and the things are drawn. Between 0 and 1 it is open round the window first. */
  wall?: number;
}
/** Her real bedroom without people. Rin stands well at (124, 148). */
export function bedroom(_k: unknown, p: Hand, t: number, o: RoomLook = {}) {
  p.t = t; const dawn = clamp01(o.dawn ?? 0), open = clamp01(o.open ?? 0), L = warmRoom(), step = dawn < DAWNS[1] ? 0 : dawn < DAWNS[2] ? 1 : 2, first = step === 0, A = L[step]!, B = L[step + 1]!, u = ramp(dawn, DAWNS[step]!, DAWNS[step + 1]!), k = Math.round(u * 32), t8 = held(t, 8);
  const wall = clamp01(o.wall ?? 1), before = wall < 1 ? p.dots.slice() : null;
  const tone = (n: string, b: string, g: string) => (first ? mix(n, b, u) : step === 1 ? mix(b, roseOf(g), u) : mix(roseOf(g), g, u));
  if (k === 0) p.dots.set(A); else if (k === 32) p.dots.set(B); else for (let i = 0; i < A.length; i++) { const v = A[i]!, w = B[i]!; p.dots[i] = v === w ? v : blend(v, w, k); }
  // the first light comes up from the sky line: low rows of the sky are ahead of the high ones
  if (first && u > 0) for (let y = 0; y < 72; y++) { const q = Math.round(32 * clamp01(u * 1.9 - (1 - y / 60) * 0.9 * (1 - u))); for (let x = G.x, i = (G.y + y) * W + G.x; x < G.x + G.w; x++, i++) if (SKY[i]) p.dots[i] = blend(A[i]!, B[i]!, q); }
  const inSky = (x: number, y: number, c: string) => { if (SKY[Math.round(y) * W + Math.round(x)]) p.dot(x, y, c); }, stars = 1 - ramp(dawn, 0.1, 0.42);
  if (stars > 0) for (let i = 0; i < 34; i++) { const x = G.x + hash(i, 91) * G.w, y = G.y + hash(i, 92) * 52, m = hash(i, 93); if (Math.floor(t * 1.6 + m * 9) % 7 === 0) continue; const c = mix(tone('#1c2860', '#5088d8', '#9cc8ec'), '#e8f0ff', stars * (0.3 + m * 0.7)); inSky(x, y, c); if (m > 0.86) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) inSky(x + a, y + b, mix(tone('#1c2860', '#5088d8', '#9cc8ec'), '#a8c0f0', stars * 0.6)); }
  // the sun comes up at the right of the house over the street
  const sun = o.sun === false ? 0 : ramp(dawn, 0.52, 1); if (sun > 0) { const X = 189, Y = 84 - 34 * soft(sun) - (o.high ?? 0); for (let j = -26; j <= 26; j++) for (let i = -26; i <= 26; i++) { const d = hypot(i, j), x = X + i, y = Math.round(Y) + j; if (x >= G.x && x < G.x + G.w && y >= G.y && d < 26 && (d < 9 || dither(x, y, 0.75 * (1 - (d - 9) / 17)))) inSky(x, y, d < 7 ? '#fffbe0' : d < 9 ? '#fff0b0' : '#ffd88c'); } }
  // clouds: thin lines that go slowly to the right
  for (let i = 0; i < 5; i++) { const w = 14 + hash(i, 94) * 22, x = G.x - 30 + ((hash(i, 95) * 140 + t * (0.7 + hash(i, 96))) % 140), y = G.y + 14 + i * 9; for (let q = 0; q < w; q++) if (x + q >= G.x && x + q < G.x + G.w) { inSky(x + q, y, tone('#1e2a66', '#8cb8ec', '#fff4e0')); if (q > 4 && q < w - 6) inSky(x + q, y - 1, tone('#1a2458', '#a8ccf4', '#ffffff')); } }
  // the neighbour who is awake: one lamp, and sometimes a head in it. By night the lamp with its glow is over the window, which one hardly sees. By day one sees the window, so the light is only in its two
  // panes, and it has no glow (the director: the light was beside the window)
  { const head = Math.floor(t * 0.22) % 3 > 0, c = tone('#ffc860', '#ffd070', '#ffe8b0'); if (dawn < 0.5) { const [x, y] = ROOM.neighbour; haze(p, x - 9, y - 8, 19, 17, tone('#8c5c50', '#c89c70', '#ffe0a8'), (i, j) => 0.42 * (1 - hypot(i - x, j - y) / 9)); p.rect(x - 2, y - 3, 5, 6, c); p.rect(x - 2, y - 3, 5, 1, '#fff4c8'); if (head) { p.rect(x, y, 2, 3, '#7c4448'); p.dot(x, y - 1, '#7c4448'); } }
    else { const [x, y] = ROOM.neighbourByDay; for (const a of [x - 2, x + 1]) { p.rect(a, y - 2, 2, 5, c); p.rect(a, y - 2, 2, 1, '#fff4c8'); } if (head) { p.rect(x + 1, y + 1, 2, 2, '#7c4448'); p.dot(x + 1, y, '#7c4448'); } } }

  if (o.keys) keyboard(p, 134, 112, new Set(), 1, (c) => tone(mix(c, '#1c2454', 0.55), mix(c, '#4478d8', 0.3), mix(c, '#ffb478', 0.14)));
  // the two halves of the window. They turn on their outer sides, and what comes into the room gets taller
  const F = tone('#5468b4', '#7c9ce0', '#fff0d8'), FD = tone('#2c3a7c', '#4868b8', '#d0a07c'), FL = tone('#8c9cd8', '#b4ccf8', '#ffffff'), turn = open * 1.32, wide = Math.max(5, Math.round(44 * Math.cos(turn))), grow = 9 * Math.sin(turn), shine = abgr(tone('#8ca4e8', '#d8e8ff', '#ffffff'));
  for (const s of [0, 1]) for (let i = 0; i < wide; i++) {
    const x = s ? G.x + G.w - 1 - i : G.x + i, v = i / wide, a = Math.round(G.y - v * grow * 0.4), b = Math.round(G.y + G.h - 1 + v * grow), h = b - a, bar = a + Math.round(h * 0.34);
    if (i < 2 || i >= wide - 2) { p.rect(x, a, 1, h + 1, i === 0 || i === wide - 1 ? F : FL); if (i === wide - 3 + 2 && !open) p.rect(x, a, 1, h + 1, FD); continue; }
    // the light on the glass is two stripes that move with the leaf
    p.each(x, a, 1, h, (c, _x, y) => { const q = (i * 44) / wide + (y - a) * 0.55 - 22 - s * 9 - open * 30; return (q > 0 && q < 5) || (q > 8 && q < 10) ? (dither(x, y, 0.3 + open * 0.3) ? blend(c, shine, 12) : c) : c; });
    p.rect(x, a, 1, 2, F); p.rect(x, b - 2, 1, 3, F); p.rect(x, b, 1, 1, FD); p.rect(x, bar, 1, 2, F); p.rect(x, bar + 2, 1, 1, FD);
  }
  // the latch
  if (open < 0.05) { p.rect(158, 66, 4, 6, tone('#c08c50', '#d8a868', '#f8c868')); p.rect(159, 64, 2, 5, tone('#e0b070', '#f0c888', '#fff0b0')); }
  // the curtains, tied back. They breathe, and they fly in when the window is open
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const tie = 70, C = [tone('#54406c', '#6c64a8', '#f0b498'), tone('#44345c', '#58549c', '#dc9880'), tone('#685080', '#8078bc', '#ffd0b4')]; for (let y = 11; y < 122; y++) { const d = y < tie ? (tie - y) / 58 : (y - tie) / 58, w = 7 + 6 * Math.min(1, d * 1.3), wind = y > tie ? (y - tie) / 50 : 0; if (i > w) continue; const x = 160 + s * (57.5 - i * (w / 13) + (y < tie ? 0 : -open * wind * wind * (15 + 5 * Math.sin(t8 * 3 + y * 0.09)))) + Math.sin(t8 * 0.9 + y * 0.05 + s) * 0.7 * wind; p.dot(x, y, C[i % 4 === 0 ? 2 : i % 4 < 3 ? 0 : 1]!); } if (i < 8) p.rect(160 + s * (57.5 - i), tie - 1, 1, 3, tone('#c08c50', '#d0a070', '#ffe0a0')); }

  // the clock on the shelf, and the one on the desk: green numbers, and its two dots blink with the seconds. Both have the same time
  { const m = first ? 320 + u * 40 : 360 + ramp(dawn, 0.3, 1) * 47, s = o.clock ?? `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`, c = tone('#5cd8b0', '#6ce8c0', '#a8ffd8'), wide = s.length * 4 - 3; if (dawn < 0.7) haze(p, CLOCK.x - 6, CLOCK.y - 6, CLOCK.w + 12, CLOCK.h + 6, tone('#28546c', '#4884a8', '#88b8a8'), (x, y) => (x >= CLOCK.x && x < CLOCK.x + CLOCK.w && y >= CLOCK.y ? 0 : 0.3)); { const [h, min] = s.split(':').map(Number) as [number, number], ink = tone('#2c3468', '#34407c', '#5c3850'), hand = (a: number, n: number) => { for (let i = 0; i <= n; i++) p.dot(307 + Math.sin(a) * i, 39 - Math.cos(a) * i, ink); }; for (const [a, b] of [[0, -3], [3, 0], [0, 3], [-3, 0]] as const) p.dot(307 + a, 39 + b, tone('#7c84b8', '#7c88c0', '#d8a890')); hand(((h % 12) + min / 60) * (Math.PI / 6), 2); hand(min * (Math.PI / 30), 3); } figures(p, Math.floor(t * 2) & 1 ? s : s.replace(':', ' '), CLOCK.x + Math.round((CLOCK.w - wide) / 2), CLOCK.y + 4, c); }
  // dust in the light, slow
  for (let i = 0; i < 26; i++) { const y = 176 - ((hash(i, 97) * 130 + t * (1.4 + hash(i, 98) * 2)) % 130), x = 160 + (hash(i, 99) - 0.5) * 2 * (y < FLOOR ? 48 : lightHalf(y)) * 0.95 + Math.sin(t8 * 0.6 + i) * 3; if (y < 112 && Math.abs(x - 160) < 44) continue; if (Math.sin(t * 1.1 + i * 2.4) > -0.3) p.dot(x, y, tone(i % 3 ? '#4c62b0' : '#8ca4e4', i % 3 ? '#88ace8' : '#dcecff', i % 3 ? '#ffe8b0' : '#ffffff')); }
  if (before) for (let y = 0, i = 0; y < FLOOR; y++) for (let x = 0; x < W; x++, i++) if (WALL[i] && !dither(x, y, wall * 2.2 - 1.2 * (1 - Math.min(1, hypot(x - 160, (y - 62) * 1.3) / 185)))) p.dots[i] = before[i]!;
}

/** The lines of the room, for the stars that draw it. They lie on the edges of the drawing. */
export const LINES: readonly (readonly P2[])[] = [
  [[0, 5], [319, 5]], [[0, 123], [98, 123]], [[214, 123], [319, 123]], [[98, 123], [214, 123]],
  [[112, 111], [112, 14], [207, 14], [207, 111]], [[107, 111], [213, 111]], [[160, 18], [160, 106]], [[116, 49], [203, 49]],
  [[98, 10], [221, 10]], [[104, 12], [109, 70], [103, 121]], [[216, 12], [211, 70], [217, 121]],
  [[2, 142], [2, 92], [9, 92], [9, 117], [92, 117], [92, 110], [98, 110], [98, 142]], [[9, 136], [92, 136]], [[11, 116], [14, 108], [33, 108], [36, 116]],
  [[68, 28], [98, 28], [98, 68], [68, 68], [68, 28]], [[60, 6], [60, 24], [68, 29], [66, 38], [60, 35], [54, 38], [52, 29], [60, 24]],
  [[215, 59], [316, 59], [316, 65], [215, 65], [215, 59]], [[217, 70], [314, 70]], [[285, 58], [291, 43], [297, 58]], [[229, 58], [229, 44], [277, 44], [277, 58]],
  [[230, 102], [314, 102]], [[234, 105], [234, 143]], [[286, 105], [286, 143], [312, 143], [312, 105]], [[238, 101], [238, 90], [263, 90], [263, 101]], [[241, 150], [241, 98]], [[240, 121], [262, 121], [262, 150]],
  [[0, 146], [319, 146]], [[0, 163], [319, 163]], [[118, 124], [44, 179]], [[202, 124], [276, 179]],
];
