// The bond of the two in the last part of "Sleep": one white ribbon, with a bow in the hair of each and the long middle between them. The Other Self
// wears it alone until pre-chorus 3. Then she shares it. After the merge it is the long ribbon of the one Rin (the director: floaty and long).
import { PIXEL_H, PIXEL_W, pixelRin, type PixelPose } from './_pixel-rin';
import { OTHER_INKS, other, ribbon, type OtherLook } from './_sleep-other';
import { held, mix, type Hand, type P2 } from './_sleep-kit';

/** Where the white knot goes: the lowest dot of the bow, from the point that she stands on. */
const knots = new Map<string, P2>();
export function knotOf(pose: PixelPose): P2 {
  const key = JSON.stringify(pose); let q = knots.get(key);
  if (!q) { const rows = pixelRin(pose); let x = 0, n = 0, y = 0; for (let j = rows.length - 1; j >= 0 && !n; j--) { const r = rows[j]!; for (let i = 0; i < r.length; i++) if (r[i] === 'b' || r[i] === 'B') { y = j; x += i; n++; } } q = [Math.round(x / Math.max(1, n)) - Math.round(PIXEL_W / 2) + 1, y - PIXEL_H + 1]; if (knots.size > 500) knots.clear(); knots.set(key, q); }
  return q;
}
/** The Other Self after Rin has tied the white ribbon round her bow: it stands, and the two ends of the ribbon move behind her head.
 *  The same arguments as `other`, and the time. Use this from 3:56 to the merge. */
export function tiedOther(p: Hand, pose: PixelPose, x: number, y: number, t: number, o: OtherLook = {}) {
  const full: PixelPose = { bow: [0, 0], ...pose }, [kx, ky] = knotOf(full), X = Math.round(x) + kx, Y = Math.round(y) + ky, gone = o.gone ?? 0, white = '#fbf8ff', shadeOf = '#a8a8e0', s = held(t, 6);
  other(p, full, x, y, { ...o, inks: { ...(o.inks ?? OTHER_INKS), b: white, B: '#b4b4ec' } });
  if (gone > 0.85) return; for (const f of [-1, 1]) for (let i = 1; i < 6; i++) { const a = X + f * (1 + i * 0.8 + Math.sin(s * 1.7 + i * 0.6 + f) * (i / 9)), b = Y + i; p.dot(a, b, white); p.dot(a + f, b, i > 4 ? white : shadeOf); }
  p.rect(X - 1, Y - 2, 3, 4, white); p.dot(X - 1, Y + 1, shadeOf); p.dot(X + 1, Y, shadeOf);
}
/** The place of the white knot on the page for a figure with her feet at (x, y). */
export const knotAt = (pose: PixelPose, x: number, y: number): P2 => { const [a, b] = knotOf({ bow: [0, 0], ...pose }); return [Math.round(x) + a, Math.round(y) + b]; };
/** The ribbon between two points: from the knot of one to the knot of the other, or to a hand. `sag` is how far its middle hangs, and `wave` how much the wind has it. `tight` (0 to 1) pulls it
 *  straight, and at 1 it is as `taut` (_sleep-one-ribbon.ts) draws it. */
export const bond = (p: Hand, t: number, a: P2, b: P2, sag = 8, wave = 1.4, tight = 0) => ribbon(p, a, b, { sag: sag * (1 - tight), wave: wave * (1 - tight), flat: tight, t: held(t, 10), wide: 3, color: mix('#fdfaff', '#fffdf8', tight), dark: mix('#a8a8e0', '#8c86c4', tight) });
