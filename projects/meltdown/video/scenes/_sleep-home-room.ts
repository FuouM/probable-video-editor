// The life of her room in the last picture of "Sleep": Rin asleep in her bed, the steam of the cup, and the birds on the sill.
import { abgr, blend } from '@pve/engine/dotpage';
import { struck } from './_midi';
import { PIXEL_INKS, type PixelPose } from './_pixel-rin';
import { fillNear } from './_sleep-fill';
import { Hand, W, clamp01, dither, hash, held, rin, type Inks } from './_sleep-kit';
import { ROOM, bedroom } from './_sleep-quiet-room';

// ---- Rin in her bed ---------------------------------------------------------------------------------------------------------------
/** The first row of the quilt in each column, read from the drawing of the room. */
const tops: number[] = [];
/** Reads the quilt from the room. */
export function warmBed(k: unknown) {
  if (tops.length) return; const o = new Hand(), light = abgr('#f4fcff'), { x, w } = ROOM.bed; bedroom(k, o, 0, { dawn: 1 }); let last = 113;
  for (let i = x + 27; i <= x + w - 7; i++) { for (let y = 100; y < 126; y++) if (o.dots[y * W + i] === light) { last = y; break; } tops[i] = last; }
}
/** The quilt before and after it is pulled up: the column where it starts. */
export const QUILT = { down: 47, up: 39 } as const;
const SOFT = { ...PIXEL_INKS, m: '#d8868a' };
/** Rin sleeps on her pillow with her face free. `edge` is the column where the quilt starts, `glad` is her smile, and `more` changes her pose. */
export function sleeper(p: Hand, t: number, edge: number, glad: boolean, more: Partial<PixelPose> = {}) {
  const { x, w } = ROOM.bed, a = x + 27, b = x + w - 7, e = Math.round(edge), breath = Math.floor(t * 0.9) & 1, n = b - a + 1, y0 = 96, rows = 134 - y0, keep = new Uint32Array(n * rows);
  for (let j = 0; j < rows; j++) keep.set(p.dots.subarray((y0 + j) * W + a, (y0 + j) * W + a + n), j * n);
  // the sheet where the quilt is not
  for (let i = a; i < e; i++) { p.rect(i, 113, 1, 10, '#fff4e0'); p.rect(i, 112, 1, 1, '#ffffff'); p.rect(i, 123, 1, 1, '#e0c8a8'); p.rect(i, 124, 1, 9, '#4c2c3c'); }
  rin(p, { lie: 3, eyes: 'shut', mouth: glad ? 'smile' : 'small', blush: true, bow: [0, 1], arms: [[0, 6, 6], [0, 6, 6]], ...more }, 41, 121, SOFT);
  // the quilt lies over her and goes up and down with her breath. Its edge is turned over, so that the white side shows
  for (let i = Math.max(a, e); i <= b; i++) {
    const up = i < 82 ? 3 + breath : 0, top = tops[i]! - 1, src = i - a; for (let y = Math.max(y0 + 5, top - 6); y < 134; y++) { const q = Math.min(133, y + (y < 126 ? up : 0)); if (q >= top) p.dots[y * W + i] = keep[(q - y0) * n + src]!; }
  }
  const top = tops[Math.max(a, e)]! - 4 - breath; for (let y = top; y < 131; y++) { const bow = Math.round(Math.sin(((y - top) / (131 - top)) * Math.PI) * 1.2); p.rect(e - 1 - bow, y, 1, 1, '#8c7ca8'); p.rect(e - bow, y, 4, 1, y === top ? '#4c2c3c' : (y - top) % 6 === 5 ? '#e4d8f0' : '#fffaf4'); p.dot(e + 4 - bow, y, '#3c64b0'); }
}

/** Her arm on the quilt, as thin as her arms are: it starts at her shoulder, and the sleeve, the yellow cuff, the watch and the hand follow to the right (the director: it was
 *  an arm without a body).  Nothing of it is drawn to the left of SHOULDER. */
const ARM = ['..............xXx.....', '..oooooooooooXwwwXooo.', '.ogggggggggyyXwkwXssso', '.oggggggggGyyXwwwXssso', '.oGGGGGGGGGyyXwwwXSsSo', '..oooooooooooXXXXXooo.', '..............xXx.....'] as const, SHOULDER = 41;
const ARM_INKS = { o: '#1d1a28', s: '#f8dfd2', S: '#e0b4a8', y: '#dba940', g: '#55525f', G: '#383644', x: '#985038', X: '#e8b048', w: '#fff4dc', k: '#5c2430' };
/** The arm of Rin over the blanket, with the watch to us (the director). It starts at the shoulder that is nearer to us, on the lower edge of her coat. The middle of the watch is at (55, 118), and it goes up and down with her breath. `inside` (0 to 1) is
 *  how far it is back at her chest, under the quilt: the inner self tucks it in. */
export function armOut(p: Hand, t: number, inside: number, dy = 0) {
  const ax = 40 - Math.round(inside * 23), ay = 115 + dy - (Math.floor(t * 0.9) & 1), each = (put: (x: number, y: number, c: string) => void) => ARM.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.' && ax + i >= SHOULDER) put(ax + i, ay + j, ARM_INKS[row[i] as keyof typeof ARM_INKS]); });
  each((x, y) => { if (x > 48) p.each(x + 1, y + 1, 1, 1, (v) => blend(v, abgr('#2c3c84'), 12)); }); each((x, y, c) => p.dot(x, y, c));
}

// ---- small life --------------------------------------------------------------------------------------------------------------------
/** The steam of the cup: two soft bands that turn round each other, and a larger cloud on each chord of the synth. */
export function steam(p: Hand, t: number, chords: readonly number[]) {
  const [x, y] = ROOM.cup, s = held(t, 12), at = chords.findLast((q) => t >= q), puff = at === undefined ? 0 : Math.max(0, 1 - (t - at) / 1.6), tall = 13 + puff * 5, white = abgr('#fffaf0');
  for (let j = 0; j < tall; j++) { const u = j / tall, a = s * 1.9 - j * 0.42; for (const f of [0, Math.PI]) { const X = Math.round(x - 1 + Math.sin(a + f) * (0.8 + u * 2.6)), Y = y - 11 - j; for (const q of [0, 1]) if (dither(X + q, Y, 1.15 - u * 1.1)) { const i = Y * W + X + q; p.dots[i] = blend(p.dots[i]!, white, 22 - Math.round(u * 10)); } } }
}
const BIRD = { sit: ['..ooo..', '.obbbo.', 'yobebbo', '.owwbbo', '.owwbto', '..ooo.t'], tuck: ['.......', '..oooo.', '.obbbbo', '.obebbo', '.owwbto', '..ooo.t'], up: ['.oo...o', '.obooo.', 'yebbbo.', '.owwbt.', '..oo..t', '.......'], down: ['.......', '.ooooo.', 'yebbbo.', '.owwbt.', '.obo..t', '..o....'] } as const;
const COATS = [{ o: '#5c4468', b: '#fff0c0', w: '#fffcf0', t: '#e8b868', y: '#f08848', e: '#3c2c48' }, { o: '#4c4478', b: '#a8bcf4', w: '#f4f4ff', t: '#7c90dc', y: '#f0a848', e: '#2c2850' }] as const;
/** The fat one of the loud hit. */
const FAT = { sit: ['..ooooo...', '.obbbbbo..', 'yobebbbbo.', '.owwbbbbbo', '.owwwbbbot', '.owwwwbbot', '..ooooooo.'], tuck: ['..........', '..oooooo..', '.obbbbbbo.', '.oboobbbbo', 'yowwwbbbot', '.owwwwbbot', '..ooooooo.'], up: ['...ooo....', '..obbo....', '..oooooo..', '.obebbbbo.', 'yobbbbbbot', '.owwwwbbot', '..oooooo..'], down: ['..........', '..oooooo..', '.obebbbbo.', 'yobooobbot', '.owobbobot', '..oobbooo.', '...ooo....'] } as const;
const coat = (o: string, b: string, w: string, t: string) => ({ o, b, w, t, y: '#f08848', e: '#3c2c48' });
const BREAK = fillNear(319.5), CRASH = struck('crash', 320, 322)[0]!, SNARES = struck('snare', 316, BREAK.lights[0]! - 0.3), HOPS = [...SNARES, BREAK.stop, CRASH];
interface Bird { at: number; x: number; /** Where it comes from, to the side, and the seconds of its flight. */ from: number; fly: number; right?: boolean; fat?: boolean; coat: Inks }
/** The birds on her sill, and when each one lands. Two come early, a yellow one and a blue one who comes to her side. In the last drum break one more lands on
 *  each hit, and the fat one on the loud hit (the director: not flashes of light). They all look at the one who plays, and they stay.
 *  Each one lands where no kana flies at that time. */
const BIRDS: readonly Bird[] = [
  { at: 316.36364, x: 191, from: 6, fly: 1.1, coat: COATS[0] }, { at: 317.81818, x: 183, from: -34, fly: 1.1, coat: COATS[1] },
  ...([[120, -10, coat('#8c4468', '#f8b4c8', '#fff4f4', '#dc7c9c')], [138, -20, coat('#3c6458', '#b4e0b0', '#f8fff0', '#78b890')], [167, 12, coat('#6c4040', '#e0a478', '#fff0dc', '#a86850')], [129, -16, coat('#5c4c8c', '#ccb8f0', '#f8f4ff', '#9880d0')], [176, 18, coat('#8c5030', '#ffcc88', '#fff8e4', '#e89850')]] as const).map(([x, from, c], i): Bird => ({ at: BREAK.lights[i]!, x, from, fly: 0.75, right: x < 150, fat: i === 2, coat: c })),
];
export function birds(p: Hand, t: number) {
  BIRDS.forEach(({ at, x, from, fly, right, fat, coat: ink }, i) => {
    const s = t - at; if (s < -fly) return; const u = clamp01(1 + s / fly), hop = HOPS.findLast((q) => t >= q && q > at + 0.05), all = hop === BREAK.stop || hop === CRASH, h = hop === undefined ? 1 : (t - hop) / (all ? 0.24 : 0.18), beat = Math.floor(t * 12 + i) & 1, hops = h < 1 && (all || (i + Math.round(hop! * 10)) % 2 === 1);
    // it comes down from over the window in a bow, and sets its wings against the air at the end
    const X = x + (1 - u) * from - Math.sin(u * Math.PI) * (right ? -9 : 9), Y = 107 - (1 - u) ** 1.5 * 100 - (u < 1 ? Math.sin(u * Math.PI) * 5 : hops ? Math.sin(h * Math.PI) * (all ? (fat ? 2 : 4) : 2.4) : 0), kind = fat ? FAT : BIRD;
    p.within(ROOM.glass.x, ROOM.glass.y, ROOM.glass.w, 91, () => p.spr(u < 1 ? (beat ? kind.up : kind.down) : t > 325 + i * 0.7 ? kind.tuck : hops && all ? kind.up : kind.sit, ink, X - ROOM.glass.x, Y - ROOM.glass.y, right || (u === 1 && i === 1)));
  });
}
/** The paper plane on the chair takes the light once: a small star at its nose. */
export function glint(p: Hand, t: number, at: number) {
  const s = t - at; if (s < 0 || s > 0.9) return; const r = Math.round(Math.sin((s / 0.9) * Math.PI) * 4); for (let i = -r; i <= r; i++) { const c = Math.abs(i) < 2 ? '#ffffff' : '#ffe8a0'; p.dot(261 + i, 117, c); p.dot(261, 117 + i, c); }
}
/** Light that goes up from the quilt, slow. */
export function warmth(p: Hand, t: number, much: number) {
  for (let i = 0; i < 10; i++) { const u = (held(t, 10) * 0.16 + hash(i, 141)) % 1; if (hash(i, 142) > much) continue; p.dot(44 + hash(i, 143) * 44 + Math.sin(u * 6 + i) * 2, 108 - u * 26, u > 0.7 ? '#f8d8a0' : i & 1 ? '#fffbe0' : '#ffe098'); }
}
