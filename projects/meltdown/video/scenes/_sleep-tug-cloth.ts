// The free curtain of pre-chorus 2 ("Sleep", _sleep-white-room.ts): one cloth on the rings of its rod, with nothing that binds it. A small net of
// points hangs from the rings, with weight and with the wind on it. The net is worked out once for all of the part, in equal steps from its
// start, so the picture at a time is always the same. The pleats are drawn on it, and they get narrow where the rings are near each other.
import { abgr } from '@pve/engine/dotpage';
import { lerp, hypot } from '@pve/engine/util';
import { fillNear } from './_sleep-fill';
import { H, W, clamp01, hash, mix, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { VEIL, step } from './_sleep-white-cloth';

const BREAK = fillNear(126);
/** The loud hit of the break: the cloth is closed over the picture. Then beat 4: it opens, up to the crash. */
export const CLOSED = BREAK.stop, OPENS = BREAK.go, OPEN = 127.27273;
/** The two beats of the drums before the chorus: the gust. */
export const GUST = [140.36364, 140.72727, 141.09091] as const;
/** The drums stop, and the wind with them. */
export const STILL = 137.27273;
/** The row of the rod, and how many pleats the cloth has. */
export const TOP = 11, PLEATS = 13;
/** Where the closed cloth starts, and how wide it is. */
export const WIDE = { x: -10, w: 340 } as const;

// ---- the wind and the rings ------------------------------------------------------------------------------------------------------------
type Side = readonly [x0: number, x1: number];
const SHUT: Side = [WIDE.x, WIDE.x + WIDE.w], LEFT: Side = [22, 156], RIGHT: Side = [164, 298];
/** The rings run to the other side and stop dead on a beat. The wind turns first. */
const RUNS: readonly { from: number; to: number; side: Side; way: number }[] = [
  { from: OPENS, to: OPEN, side: LEFT, way: -1 }, { from: 129.09, to: 129.81818, side: RIGHT, way: 1 }, { from: 132.18, to: 132.90909, side: LEFT, way: -1 }, { from: 134.91, to: 135.63636, side: RIGHT, way: 1 },
];
/** The wind in dots for each second: positive blows to the right. It is strong when it turns, and then it is a breeze. */
export function windAt(t: number): number {
  const n = RUNS.findLastIndex((r) => t >= r.from - 0.12); if (n < 0) return 0; const r = RUNS[n]!, before = n ? RUNS[n - 1]!.way * 150 : 0, on = soft(ramp(t, r.from - 0.12, r.from + 0.1));
  const breeze = 150 + 46 * Math.sin(t * 2.3) + 30 * Math.sin(t * 4.1 + 1), rush = (n ? 130 : 330) * (1 - soft(ramp(t, r.to - 0.1, r.to + 0.35)));
  return lerp(before, r.way * (breeze + rush), on) * (1 - soft(ramp(t, STILL, STILL + 0.7))) + -520 * soft(ramp(t, GUST[0], GUST[1]));
}
/** The ring at the part `u` of the cloth. The rings on the side where the wind goes run first. */
function ringAt(u: number, t: number): number {
  const n = RUNS.findLastIndex((r) => t >= r.from); if (n < 0) return lerp(...SHUT, u); const r = RUNS[n]!, a = n ? RUNS[n - 1]!.side : SHUT, lag = r.way > 0 ? 1 - u : u, v = ramp(t, r.from + lag * 0.08, r.to - (1 - lag) * 0.05);
  return lerp(lerp(...a, u), lerp(...r.side, u), n ? soft(v) : v * v * (1.8 - 0.8 * v));
}

// ---- the net ---------------------------------------------------------------------------------------------------------------------------
const NX = 35, NY = 17, N = NX * NY, FPS = 60, PARTS = 3, FRAMES = Math.ceil((GUST[2] - CLOSED) * FPS) + 2;
/** How long the cloth is from the rod to its hem. While it opens it also goes back into the room, so it gets shorter. */
const longAt = (t: number) => lerp(182, 116, soft(ramp(t, OPENS, OPENS + 0.55)));
let net: Float32Array | null = null;
export function weave(): Float32Array {
  if (net) return net; const out = new Float32Array(FRAMES * N * 3), q = new Float32Array(N * 3), old = new Float32Array(N * 3), acc = new Float32Array(N * 3), dt = 1 / FPS / PARTS, apart = WIDE.w / (NX - 1);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = (j * NX + i) * 3; q[n] = ringAt(i / (NX - 1), CLOSED); q[n + 1] = TOP + (longAt(CLOSED) * j) / (NY - 1); }
  old.set(q);
  // a pull between two points: they are never more than `far` apart, and never less than `near` from side to side
  const pull = (a: number, b: number, far: number, near: number) => {
    const x = q[b]! - q[a]!, y = q[b + 1]! - q[a + 1]!, z = q[b + 2]! - q[a + 2]!, s = x * x + y * y + z * z;
    // (most threads have a good length, and that is seen without the root)
    if (s < far * far * 0.999999 && s > near * near * 1.000001) return;
    const d = Math.sqrt(s) || 1e-6, to = d > far ? far : d < near ? near : d; if (to === d) return; const pin = a < NX * 3, k = ((d - to) / d) * (d < near ? 0.25 : 1), ka = pin ? 0 : b < NX * 3 ? 0 : 0.5, kb = b < NX * 3 ? 0 : pin ? 1 : 0.5;
    q[a] = q[a]! + x * k * ka; q[a + 1] = q[a + 1]! + y * k * ka; q[a + 2] = q[a + 2]! + z * k * ka; q[b] = q[b]! - x * k * kb; q[b + 1] = q[b + 1]! - y * k * kb; q[b + 2] = q[b + 2]! - z * k * kb;
  };
  for (let f = 0; f < FRAMES; f++) {
    out.set(q, f * N * 3);
    for (let s = 0; s < PARTS; s++) {
      const t = CLOSED + (f * PARTS + s + 1) * dt, w = windAt(t) * (t < OPEN ? 0.9 : 0.8), up = longAt(t) / (NY - 1), blow = Math.abs(w), cross = hypot(apart, up); acc.fill(0);
      for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) {
        // the wind presses on the face of the cloth and takes it along a little. It comes into the room in soft waves
        const n = (j * NX + i) * 3, l = (j * NX + Math.max(0, i - 1)) * 3, r = (j * NX + Math.min(NX - 1, i + 1)) * 3, a = n - NX * 3, b = j < NY - 1 ? n + NX * 3 : n, wave = 0.72 + 0.28 * Math.sin(i * 0.16 - Math.sign(w) * t * 4.6 + j * 0.2);
        const ux = q[r]! - q[l]!, uy = q[r + 1]! - q[l + 1]!, uz = q[r + 2]! - q[l + 2]!, vx = q[b]! - q[a]!, vy = q[b + 1]! - q[a + 1]!, vz = q[b + 2]! - q[a + 2]!; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
        const px = (w * wave - (q[n]! - old[n]!) / dt), py = -(q[n + 1]! - old[n + 1]!) / dt, pz = blow * 0.8 * wave - (q[n + 2]! - old[n + 2]!) / dt, on = (px * nx + py * ny + pz * nz) * 1.6, hem = j === NY - 1 ? 0.7 : 1;
        acc[n] = (on * nx + px * 2) * hem; acc[n + 1] = (on * ny + py * 1.5) * hem + 1100; acc[n + 2] = (on * nz + pz * 1.6) * hem;
      }
      for (let i = 0; i < NX; i++) { const x = ringAt(i / (NX - 1), t); q[i * 3] = x; old[i * 3] = x; }
      for (let n = NX * 3; n < N * 3; n++) { const v = q[n]! - old[n]!; old[n] = q[n]!; q[n] = q[n]! + v + acc[n]! * dt * dt; }
      for (let pass = 0; pass < 9; pass++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const n = (j * NX + i) * 3; if (j) pull(n - NX * 3, n, up, 0); if (i && j) pull(n - 3, n, apart, 3.7 + 1.5 * (j / NY)); if (j && i) pull(n - NX * 3 - 3, n, cross, 0); if (j && i < NX - 1) pull(n - NX * 3 + 3, n, cross, 0);
      }
    }
  }
  return (net = out);
}

const now = new Float32Array(N * 3);
/** The net at `t`, in `now`, moved by (dx, dy) on the page. In the gust the wind tears it off its rod: its left side goes first, and all of it flies up and away to the left. */
export function shape(t: number, dx = 0, dy = 0): void {
  const l = weave(), a = Math.max(0, Math.min(FRAMES - 1.001, (t - CLOSED) * FPS)), f = Math.floor(a), k = a - f, m = f * N * 3; for (let i = 0; i < N * 3; i++) now[i] = l[m + i]! + (l[m + N * 3 + i]! - l[m + i]!) * k;
  if (t <= GUST[0]) return;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = (j * NX + i) * 3, u = i / (NX - 1), v = j / (NY - 1), s = Math.max(0, t - GUST[0] - 0.09 * u - 0.03 * (1 - v)), free = Math.min(1, s * 6); now[n] = now[n]! + dx - 1500 * s ** 1.7 + 5 * free * Math.sin(v * 5 - t * 16); now[n + 1] = now[n + 1]! + dy - 190 * s * s + 9 * free * Math.sin(u * 7 - t * 15); now[n + 2] = now[n + 2]! + 20 * free * Math.sin(u * 7 - t * 15); }
}
/** The place on the page of the point `u` along the cloth and `v` from the rod to the hem, after `shape`. */
export function on(u: number, v: number): P2 {
  const a = clamp01(u) * (NX - 1), b = clamp01(v) * (NY - 1), i = Math.min(NX - 2, Math.floor(a)), j = Math.min(NY - 2, Math.floor(b)), k = a - i, m = b - j, n = (j * NX + i) * 3, at = (o: number) => lerp(lerp(now[n + o]!, now[n + 3 + o]!, k), lerp(now[n + NX * 3 + o]!, now[n + NX * 3 + 3 + o]!, k), m);
  return [at(0), at(1)];
}

// ---- the pleats -------------------------------------------------------------------------------------------------------------------------
const PROFILE = Float32Array.from({ length: 256 }, (_, i) => { const f = i / 255, side = Math.min(f, 1 - f); return 1 - 0.78 * Math.exp(-((side / 0.1) ** 1.5)) - 0.2 * soft(ramp(f, 0.55, 0.92)); });
/** How light the cloth is at the part `u` of its width and `v` of its length, 0 to 1. There is a narrow deep fold between two broad pleats. */
export function pleat(u: number, v: number, loose: number, t: number): number {
  const a = u * PLEATS + loose * (0.16 * Math.sin(v * 3.4 + u * 11 - t * 0.9) * v), n = Math.floor(a), deep = 0.82 + 0.18 * hash(n, 41); return 1 - (1 - PROFILE[((a - n) * 255) | 0]!) * deep * (1.08 - 0.3 * v * loose);
}
export type Tones = readonly number[];
/** The colours of the clouds that the curtain comes from, from the deep fold to the light. */
export const WARM = ['#9c5c94', '#c4849c', '#e4a8ac', '#f4c8bc', '#fbe0d0', '#fff4e4'] as const;
const DAYLIGHT = ['#a4b8dc', '#c0d0e8', '#d8e2ee', '#e8edf0', '#f4f2ea', '#fcf9f0'] as const, palettes = new Map<number, Tones>();
/** The colours of the cloth: -1 is the cloud, 0 the curtain in the room, 1 the light of the chorus. */
export function tonesAt(k: number): Tones { const n = Math.round(Math.max(-1, Math.min(1, k)) * 32); let v = palettes.get(n); if (!v) palettes.set(n, (v = VEIL.map((c, i) => abgr(n < 0 ? mix(c, WARM[i]!, -n / 32) : mix(c, DAYLIGHT[i]!, n / 32))))); return v; }

const depth = new Float32Array(W * H);
/** Draws the net in `now`. `lit` says how much light is behind the cloth at a place of the page: the window. */
export function drawCloth(p: Hand, t: number, tones: Tones, lit: (x: number, y: number) => number): void {
  depth.fill(-1e9); const d = p.dots, loose = soft(ramp(t, OPENS, OPEN)), n3 = NX * 3;
  const face = (a: number, b: number, c: number, ua: number, va: number, ub: number, vb: number, uc: number, vc: number) => {
    const ax = now[a]!, ay = now[a + 1]!, az = now[a + 2]!, bx = now[b]!, by = now[b + 1]!, bz = now[b + 2]!, cx = now[c]!, cy = now[c + 1]!, cz = now[c + 2]!, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-3) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))), e = -1e-4;
    // the light comes from the upper left. The back of the cloth is in the shade
    const back = area < 0 ? -0.2 : 0;
    const cya = cy - ay, bya = by - ay;
    for (let y = y0; y <= y1; y++) { const w1y = (y - ay) * (cx - ax), w2y = (bx - ax) * (y - ay); let inside = false; for (let x = x0; x <= x1; x++) {
      // (`w1` and `w2` only rise or only fall along a row, so after the triangle there is no more of it)
      const w1 = ((x - ax) * cya - w1y) / area, w2 = (w2y - bya * (x - ax)) / area; if (w1 < e || w2 < e) { if (inside) break; continue; } inside = true; const w0 = 1 - w1 - w2; if (w0 < e) continue;
      const i = y * W + x, z = w0 * az + w1 * bz + w2 * cz; if (z < depth[i]!) continue; depth[i] = z; const u = w0 * ua + w1 * ub + w2 * uc, v = w0 * va + w1 * vb + w2 * vc, bent = bend(u, v) * loose;
      d[i] = tones[step(pleat(u, v, loose, t) + bent + back + lit(x, y) - (v > 0.965 ? 0.22 : 0), 6, x, y)]!;
    } }
  };
  slopes();
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = (j * NX + i) * 3, u = i / (NX - 1), v = j / (NY - 1), U = (i + 1) / (NX - 1), V = (j + 1) / (NY - 1); face(a, a + 3, a + n3, u, v, U, v, u, V); face(a + 3, a + n3 + 3, a + n3, U, v, U, V, u, V); }
  // the hem: a dark line, and small loops of lace under each second part of it
  const dark = tones[0]!, mid = tones[1]!, pale = tones[5]!, dot = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) d[y * W + x] = c; };
  let last = on(0, 1); for (let i = 1; i <= 156; i++) { const q = on(i / 156, 1), n = Math.ceil(Math.max(Math.abs(q[0] - last[0]), Math.abs(q[1] - last[1]), 1)); for (let k = 0; k < n; k++) dot(lerp(last[0], q[0], k / n), lerp(last[1], q[1], k / n) + 1, i % 3 === 1 ? dark : mid); if (i % 3 === 0 && t > OPENS) { dot(q[0], q[1] + 1, pale); dot(q[0], q[1] + 2, pale); dot(q[0], q[1] + 3, dark); } last = q; }
  for (const u of [0, 1]) { let a = on(u, 0); for (let j = 1; j < NY; j++) { const b = on(u, j / (NY - 1)), n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1)); for (let k = 0; k < n; k++) dot(lerp(a[0], b[0], k / n) + (u ? 1 : -1), lerp(a[1], b[1], k / n), mid); a = b; } }
}
/** How each part of the net is turned to the light: a soft large shade over the pleats. */
const turned = new Float32Array(N);
function slopes() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = (j * NX + i) * 3, l = n - (i ? 3 : 0), r = n + (i < NX - 1 ? 3 : 0), a = n - (j ? NX * 3 : 0), b = n + (j < NY - 1 ? NX * 3 : 0), w = Math.abs(now[r]! - now[l]!) + 4, h = Math.abs(now[b + 1]! - now[a + 1]!) + 4; turned[j * NX + i] = Math.max(-0.3, Math.min(0.16, ((now[r + 2]! - now[l + 2]!) / w) * 0.16 - ((now[b + 2]! - now[a + 2]!) / h) * 0.13)); } }
function bend(u: number, v: number): number { const a = u * (NX - 1), b = v * (NY - 1), i = Math.min(NX - 2, Math.max(0, a | 0)), j = Math.min(NY - 2, Math.max(0, b | 0)), k = a - i, m = b - j, n = j * NX + i; return (turned[n]! * (1 - k) + turned[n + 1]! * k) * (1 - m) + (turned[n + NX]! * (1 - k) + turned[n + NX + 1]! * k) * m; }
/** The rings on the rod: one over each fold. */
export function rings(p: Hand, t: number) { for (let i = 0; i <= PLEATS; i++) ringOn(p, ringAt(i / PLEATS, t), TOP); }
/** The rings of the torn curtain: they fly away with it. */
export function tornRings(p: Hand) { for (let i = 0; i <= PLEATS; i++) ringOn(p, ...on(i / PLEATS, 0)); }
function ringOn(p: Hand, x: number, y: number) { p.rect(x - 1, y - 4, 3, 1, '#fff0c0'); p.rect(x - 2, y - 3, 1, 4, '#d8b478'); p.rect(x + 2, y - 3, 1, 4, '#b08c68'); }
