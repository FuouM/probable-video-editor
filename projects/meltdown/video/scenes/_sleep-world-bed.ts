// "Sleep", 4:57: Rin is one, and she is in her bed in the morning (the director: "and then going back to sleep"). Her arm lies on the quilt with the watch on it.
// She has looked at it, she yawns and sleeps on, and her arm stays over the blanket until the inner self tucks her in (the director). The long white ribbon lies over the quilt and goes to the floor.
import { abgr, blend } from '@pve/engine/dotpage';
import { QUILT, armOut, sleeper, warmBed } from './_sleep-home-room';
import type { PixelPose } from './_pixel-rin';
import { fillNear, lightsOn } from './_sleep-fill';
import { H, Hand, W, clamp01, dither, held, lerp, ramp, soft, through, type Kit, type P2 } from './_sleep-kit';
import { bedroom, warmRoom } from './_sleep-quiet-room';

const BREAK = fillNear(296), YAWNS = 297.95, NESTLES = 298.72727;

/** Five beams of the sun from the window to her bed, 1 to 5. The third one, on the loud hit, falls on her. */
const beams = new Uint8Array(W * H);
export function warmHerBed(k: Kit) {
  warmRoom(); warmBed(k); if (beams[70 * W + 118]) return;
  const ways = [[124, 22, 14, 30], [141, 74, 15, 40], [160, 128, 14, 46], [178, 186, 12, 40], [194, 238, 9, 34]] as const;
  for (let y = 18; y < H; y++) for (let x = 0; x < W; x++) ways.forEach(([a, b, wa, wb], i) => { const u = (y - 18) / 162, m = lerp(a, b, u ** 1.15), w = lerp(wa, wb, u) / 2, d = Math.abs(x - m); if (d < w && dither(x, y, 1.5 - d / w)) beams[y * W + x] = i + 1; });
}
/** The ribbon from her bow over the quilt to the floor. The same way as in the last picture (_sleep-home.ts). */
const WAY: readonly P2[] = [[24, 117], [30, 124], [40, 127], [52, 127], [66, 126], [77, 129], [84, 138], [92, 150], [108, 158], [124, 160], [138, 156], [152, 160], [164, 158]];
const line = through(WAY);
/** Her room at `t`, good from 294 on. */
export function herBed(k: Kit, p: Hand, t: number) {
  bedroom(k, p, t, { dawn: 1, open: 0.5, clock: '6:47', high: -11, keys: true }); const s = held(t, 12);
  const yawn = t > YAWNS && t < NESTLES, sleeps = t >= NESTLES, more: Partial<PixelPose> = yawn ? { eyes: 'squeeze', mouth: t < YAWNS + 0.12 || t > NESTLES - 0.14 ? 'o' : 'a' } : sleeps ? { eyes: 'shut', mouth: 'smile' } : { eyes: 'half', mouth: 'small' };
  sleeper(p, t, QUILT.down, false, more);
  // the ribbon. Its end on the floor moves a little in the air from the window
  const air = (i: number) => Math.round(Math.sin(i * 0.09 - s * 1.7) * 1.2 * clamp01((i - 105) / 40)), lay = (to: number, from = 0) => { for (let i = from; i < to; i++) { const [x, y] = line[i]!; p.rect(Math.round(x) - 1, Math.round(y) - 1 + air(i), 4, 4, '#9088c4'); } for (let i = from; i < to; i++) { const [x, y] = line[i]!; p.rect(Math.round(x), Math.round(y) + air(i), 2, 2, Math.sin(i * 0.14 - s * 0.5) < -0.55 ? '#d4d0f4' : '#fffdff'); } };
  lay(line.length);
  // her arm stays over the blanket
  armOut(p, t, 0, yawn && s > YAWNS + 0.1 ? -1 : 0);
  light(p, t);
}
/** The dark and the five beams of the drum break. After it the dark goes at once, and the beams fade in the time that she needs to fall asleep. */
function light(p: Hand, t: number) {
  if (t > 299.9) return; const n = lightsOn(t, BREAK), dim = Math.round(9 * soft(ramp(t, 296.02, 296.34)) * (1 - ramp(t, BREAK.lights[4]!, BREAK.there + 0.5))), fade = 1 - soft(ramp(t, 298, 299.9)), g = abgr('#fff2b4'), d = abgr('#4c3478'), lit = BREAK.lights.map((q, i) => (i < n ? Math.round((8 + 12 * (1 - ramp(t, q, q + 0.24))) * fade) : 0)), out = p.dots;
  for (let i = 18 * W; i < out.length; i++) { const b = beams[i]!; if (b) { const q = lit[b - 1]!; if (q) out[i] = blend(out[i]!, g, q); else if (dim) out[i] = blend(out[i]!, d, dim); } else if (dim) out[i] = blend(out[i]!, d, dim); } if (dim) for (let i = 0; i < 18 * W; i++) out[i] = blend(out[i]!, d, dim);
}
