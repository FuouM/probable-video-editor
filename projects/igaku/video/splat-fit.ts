// Experiment: fits a short clip as 2D Gaussian splats over time, on the CPU, without a dependency besides ffmpeg.
//   bun projects/igaku/video/splat-fit.ts <input> <out.bin> [--n 6000] [--first 500] [--iters 70] [--fine 12] [--sheet <out.png>]
// <input> is what ffmpeg reads as one stream: a video with or without alpha, or a pattern such as 'frames/%03d.png'.
//
// The picture model (the shader of scenes/_splat.ts draws the same). A splat weighs w = exp(b - q / 2) at a pixel, q the squared
// distance in its own ellipse. The colour of a pixel is the mean of the splat colours by weight, and its alpha is W / (W + 1),
// W the sum of the weights. So the order of the splats does not matter, a splat keeps its own flat colour when it flies
// alone, and two strong neighbours meet at a sharp edge.
//
// The fit runs in time order. A frame starts from the splats of the frame before and follows the gradient (Adam). A splat
// that no longer shows moves to where the error is large: its slot gets a `jump` at that frame, and the player does not
// interpolate over it. Each slot is so one or more tracks, and the splats of a track follow the drawing.
//
// File: a JSON header line {v, n, frames, fps, w, h, ranges}, then a gzip of 11 bytes per splat and frame: x, y (uint16), log scale
// u and v, angle, b (its low bit is 0 for a jump), r, g, b (sRGB). They are stored by field, slot and frame, each byte as the
// change from the frame before.

import { clamp } from '@pve/engine/util';

const RANGES = { s: [-1.5, 5.5], b: [-6, 7] } as const;
const REC = 11;

const args = Bun.argv.slice(2);
const opt = (name: string, d: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? d : args.splice(i, 2)[1]!; };
const N = +opt('n', '6000'), FIRST = +opt('first', '500'), ITERS = +opt('iters', '70'), FINE = +opt('fine', '12');
const RATE = opt('rate', ''), SHEET = opt('sheet', '');
const [input, outFile] = args;
if (!input || !outFile) throw new Error('usage: splat-fit.ts <input> <out.bin>');

// ---- the frames: premultiplied sRGB and alpha, 0..1, at full and at half size
const probe = JSON.parse(await new Response(Bun.spawn(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', input]).stdout).text());
const { width: W, height: H, r_frame_rate } = probe.streams[0] as { width: number; height: number; r_frame_rate: string };
const [num, den] = (RATE || r_frame_rate).split('/').map(Number), fps = num! / (den || 1);
const raw = new Uint8Array(await new Response(Bun.spawn(['ffmpeg', '-v', 'error', ...(RATE ? ['-framerate', RATE] : []), '-i', input, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']).stdout).arrayBuffer());
const FRAMES = Math.floor(raw.length / (W * H * 4));

interface Img { w: number; h: number; d: Float32Array }
function full(f: number): Img {
  const d = new Float32Array(W * H * 4), o = f * W * H * 4;
  for (let i = 0; i < W * H; i++) {
    const a = raw[o + i * 4 + 3]! / 255;
    for (let c = 0; c < 3; c++) d[i * 4 + c] = (raw[o + i * 4 + c]! / 255) * a;
    d[i * 4 + 3] = a;
  }
  return { w: W, h: H, d };
}
function half(s: Img): Img {
  const w = s.w >> 1, h = s.h >> 1, d = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
    const i = ((2 * y) * s.w + 2 * x) * 4 + c;
    d[(y * w + x) * 4 + c] = (s.d[i]! + s.d[i + 4]! + s.d[i + s.w * 4]! + s.d[i + s.w * 4 + 4]!) / 4;
  }
  return { w, h, d };
}

// ---- the splats: x, y, log su, log sv, angle, b, r, g, b (px of the full frame)
const P = 9;
const p = new Float32Array(N * P), m = new Float32Array(N * P), v = new Float32Array(N * P), g = new Float32Array(N * P);
const share = new Float32Array(N), inside = new Float32Array(N), steps = new Int32Array(N);
const LR = [0.35, 0.35, 0.035, 0.035, 0.04, 0.08, 0.012, 0.012, 0.012];

let seed = 7;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

let acc = new Float64Array(0), grd = new Float64Array(0);

/** A splat ends where its weight is under exp(-5.5) = 0.004. */
const CUT = 5.5;

/** One pass at pixel size `k` (1 or 2). The weight goes along a row by two products per pixel, without an exp. Leaves the picture in `acc` (premultiplied rgb, alpha), and with `back` the gradient in `g`. */
function pass(T: Img, k: number, back: boolean): number {
  const w = T.w, h = T.h;
  if (acc.length !== w * h * 4) { acc = new Float64Array(w * h * 4); grd = new Float64Array(w * h * 4); }
  acc.fill(0);
  for (let i = 0; i < N; i++) {
    const o = i * P, X = p[o]! / k - 0.5, Y = p[o + 1]! / k - 0.5;
    const ca = Math.cos(p[o + 4]!), sa = Math.sin(p[o + 4]!), iu = Math.exp(-2 * p[o + 2]!) * k * k, iv = Math.exp(-2 * p[o + 3]!) * k * k;
    const A = ca * ca * iu + sa * sa * iv, B = ca * sa * (iu - iv), C = sa * sa * iu + ca * ca * iv;
    const Q = 2 * (p[o + 5]! + CUT); if (Q <= 0) continue;
    const ey = Math.sqrt(Q * A / (A * C - B * B)), amp = p[o + 5]!, R = p[o + 6]!, G = p[o + 7]!, BB = p[o + 8]!, step = Math.exp(-A);
    for (let y = Math.max(0, Math.ceil(Y - ey)), y1 = Math.min(h - 1, Math.floor(Y + ey)); y <= y1; y++) {
      const dy = y - Y, mid = -B * dy / A, r2 = mid * mid - (C * dy * dy - Q) / A; if (r2 <= 0) continue;
      const r = Math.sqrt(r2), x0 = Math.max(0, Math.ceil(X + mid - r)), x1 = Math.min(w - 1, Math.floor(X + mid + r)); if (x1 < x0) continue;
      const dx = x0 - X;
      let e = Math.exp(amp - 0.5 * (A * dx * dx + 2 * B * dx * dy + C * dy * dy)), q = Math.exp(-A * (dx + 0.5) - B * dy);
      for (let j = (y * w + x0) * 4, j1 = (y * w + x1) * 4; j <= j1; j += 4) {
        acc[j]! += e * R; acc[j + 1]! += e * G; acc[j + 2]! += e * BB; acc[j + 3]! += e;
        e *= q; q *= step;
      }
    }
  }
  // the picture, and dL/dw of a pixel for a splat of colour c: G . c - H
  let loss = 0;
  const t = T.d;
  for (let j = 0; j < w * h * 4; j += 4) {
    const s = 1 / (acc[j + 3]! + 1), r = acc[j]! * s, gg = acc[j + 1]! * s, b = acc[j + 2]! * s, a = 1 - s;
    const er = r - t[j]!, eg = gg - t[j + 1]!, eb = b - t[j + 2]!, ea = a - t[j + 3]!;
    acc[j] = r; acc[j + 1] = gg; acc[j + 2] = b; acc[j + 3] = a;
    loss += er * er + eg * eg + eb * eb;
    if (!back) continue;
    // between L1 and L2: thin ink lines keep a pull when most of the picture is right
    const z = s / Math.sqrt(er * er + eg * eg + eb * eb + ea * ea + 0.01);
    grd[j] = er * z; grd[j + 1] = eg * z; grd[j + 2] = eb * z;
    grd[j + 3] = (er * r + eg * gg + eb * b) * z - ea * z * s;
  }
  if (back) {
    g.fill(0);
    for (let i = 0; i < N; i++) {
      const o = i * P, X = p[o]! / k - 0.5, Y = p[o + 1]! / k - 0.5;
      const ca = Math.cos(p[o + 4]!), sa = Math.sin(p[o + 4]!), iu = Math.exp(-2 * p[o + 2]!) * k * k, iv = Math.exp(-2 * p[o + 3]!) * k * k;
      const A = ca * ca * iu + sa * sa * iv, B = ca * sa * (iu - iv), C = sa * sa * iu + ca * ca * iv;
      share[i] = 0;
      const Q = 2 * (p[o + 5]! + CUT); if (Q <= 0) continue;
      const ey = Math.sqrt(Q * A / (A * C - B * B)), amp = p[o + 5]!, R = p[o + 6]!, G = p[o + 7]!, BB = p[o + 8]!, step = Math.exp(-A);
      let s0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, cr = 0, cg = 0, cb = 0, sh = 0, on = 0;
      for (let y = Math.max(0, Math.ceil(Y - ey)), y1 = Math.min(h - 1, Math.floor(Y + ey)); y <= y1; y++) {
        const dy = y - Y, mid = -B * dy / A, r2 = mid * mid - (C * dy * dy - Q) / A; if (r2 <= 0) continue;
        const r = Math.sqrt(r2), x0 = Math.max(0, Math.ceil(X + mid - r)), x1 = Math.min(w - 1, Math.floor(X + mid + r)); if (x1 < x0) continue;
        let dx = x0 - X, t0 = 0, t1 = 0, t2 = 0;
        let e = Math.exp(amp - 0.5 * (A * dx * dx + 2 * B * dx * dy + C * dy * dy)), q = Math.exp(-A * (dx + 0.5) - B * dy);
        for (let j = (y * w + x0) * 4, j1 = (y * w + x1) * 4; j <= j1; j += 4) {
          const gr = e * grd[j]!, gG = e * grd[j + 1]!, gb = e * grd[j + 2]!;
          const s = gr * R + gG * G + gb * BB - e * grd[j + 3]!;
          cr += gr; cg += gG; cb += gb; const see = e * (1 - acc[j + 3]!); sh += see; on += see * t[j + 3]!;
          t0 += s; t1 += s * dx; t2 += s * dx * dx;
          e *= q; q *= step; dx++;
        }
        s0 += t0; sx += t1; sxx += t2; sy += t0 * dy; sxy += t1 * dy; syy += t0 * dy * dy;
      }
      share[i] = sh * k * k; inside[i] = on * k * k;
      g[o] = (A * sx + B * sy) / k; g[o + 1] = (B * sx + C * sy) / k;
      const uu = ca * ca * sxx + 2 * ca * sa * sxy + sa * sa * syy, vv = sa * sa * sxx - 2 * ca * sa * sxy + ca * ca * syy;
      const uv = ca * sa * (syy - sxx) + (ca * ca - sa * sa) * sxy;
      g[o + 2] = iu * uu; g[o + 3] = iv * vv; g[o + 4] = (iv - iu) * uv; g[o + 5] = s0;
      g[o + 6] = cr; g[o + 7] = cg; g[o + 8] = cb;
    }
  }
  return loss / (w * h * 3);
}

function adam(rate: number) {
  for (let i = 0; i < N; i++) {
    const n = ++steps[i]!, c1 = 1 - 0.9 ** n, c2 = 1 - 0.98 ** n, o = i * P;
    const size = Math.exp(Math.min(p[o + 2]!, p[o + 3]!));
    for (let c = 0; c < P; c++) {
      const j = o + c, d = g[j]!;
      m[j] = 0.9 * m[j]! + 0.1 * d; v[j] = 0.98 * v[j]! + 0.02 * d * d;
      const lr = c < 2 ? LR[c]! * clamp(size, 0.7, 6) : LR[c]!;
      p[j]! -= (rate * lr * (m[j]! / c1)) / (Math.sqrt(v[j]! / c2) + 1e-7);
    }
    p[o + 2] = clamp(p[o + 2]!, -0.7, 4); p[o + 3] = clamp(p[o + 3]!, -0.7, 4);
    p[o + 5] = clamp(p[o + 5]!, RANGES.b[0], 6);
    for (let c = 6; c < 9; c++) p[o + c] = clamp(p[o + c]!, 0, 1);
  }
}

/** Puts the slots of `list` at pixels drawn by error (`acc` against T), with the colour of the target there. */
function seedAt(T: Img, k: number, list: number[], size: number, floor = 0) {
  const n = T.w * T.h, cum = new Float64Array(n);
  let sum = 0;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = T.d[j + 3]!;
    if (a > 0.5) sum += floor + Math.abs(acc[j]! - T.d[j]!) + Math.abs(acc[j + 1]! - T.d[j + 1]!) + Math.abs(acc[j + 2]! - T.d[j + 2]!) + Math.abs(acc[j + 3]! - a);
    cum[i] = sum;
  }
  if (sum <= 0) return;
  for (const s of list) {
    const r = rnd() * sum;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid]! < r) lo = mid + 1; else hi = mid; }
    const o = s * P, a = T.d[lo * 4 + 3]!;
    p[o] = ((lo % T.w) + rnd()) * k; p[o + 1] = (Math.floor(lo / T.w) + rnd()) * k;
    p[o + 2] = p[o + 3] = Math.log(size); p[o + 4] = rnd() * Math.PI; p[o + 5] = 1;
    for (let c = 0; c < 3; c++) p[o + 6 + c] = T.d[lo * 4 + c]! / a;
    m.fill(0, o, o + P); v.fill(0, o, o + P); steps[s] = 0;
  }
}

// ---- the run
const recs = new Uint8Array(N * FRAMES * REC), view = new DataView(recs.buffer);
const q8 = (x: number, [a, b]: readonly [number, number]) => Math.round(clamp((x - a) / (b - a), 0, 1) * 255);
const t0 = performance.now(), db: number[] = [];
const shots: Buffer[] = [];
let jumps = 0, held = 0;
for (let f = 0; f < FRAMES; f++) {
  const same = f > 0 && Buffer.compare(raw.subarray(f * W * H * 4, (f + 1) * W * H * 4), raw.subarray((f - 1) * W * H * 4, f * W * H * 4)) === 0;
  const jumped = new Uint8Array(N);
  if (same) held++;
  else {
    const F = full(f), T = half(F);
    if (f === 0) { acc = new Float64Array(T.w * T.h * 4); grd = new Float64Array(T.w * T.h * 4); seedAt(T, 2, [...Array(N).keys()], 4); }
    const n = f ? ITERS : FIRST;
    for (let i = 0; i < n + FINE; i++) {
      const fine = i >= n, k = fine ? 1 : 2, X = fine ? F : T;
      pass(X, k, true);
      // the slots that show less than 1.5 px of their colour, or lie outside the drawing, move to the error
      if (!fine && i < n * 0.65 && i % (f ? 12 : 40) === 5) {
        const dead: number[] = [];
        for (let s = 0; s < N; s++) if (share[s]! < 1.5 || inside[s]! < 0.3 * share[s]!) dead.push(s);
        const few = dead.slice(0, Math.floor(N * 0.12));
        seedAt(X, k, few, 2);
        for (const s of few) { jumped[s] = 1; g.fill(0, s * P, s * P + P); }
      }
      adam(fine ? 0.35 : i > n * 0.7 ? 0.6 : 1);
    }
    db.push(-10 * Math.log10(pass(F, 1, false)));
    if (SHEET && f % Math.ceil(FRAMES / 6) === 0) {
      const b = Buffer.alloc(W * H * 3);
      for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) b[i * 3 + c] = clamp(acc[i * 4 + c]! + 0.5 * (1 - acc[i * 4 + 3]!), 0, 1) * 255;
      shots.push(b);
    }
  }
  for (let i = 0; i < N; i++) {
    const o = (f * N + i) * REC, s = i * P;
    view.setUint16(o, Math.round(clamp((p[s]! / W + 0.5) / 2, 0, 1) * 65535), true);
    view.setUint16(o + 2, Math.round(clamp((p[s + 1]! / H + 0.5) / 2, 0, 1) * 65535), true);
    recs[o + 4] = q8(p[s + 2]!, RANGES.s); recs[o + 5] = q8(p[s + 3]!, RANGES.s);
    recs[o + 6] = Math.round((((p[s + 4]! / Math.PI) % 1) + 1) % 1 * 256) & 255;
    recs[o + 7] = q8(p[s + 5]!, RANGES.b);
    for (let c = 0; c < 3; c++) recs[o + 8 + c] = Math.round(p[s + 6 + c]! * 255);
    if (jumped[i]) { recs[o + 7] = recs[o + 7]! & 254; jumps++; } else recs[o + 7] = recs[o + 7]! | 1; // the low bit of b: 0 is a jump
  }
  if (f % 6 === 0) console.log(`frame ${f}  ${db.at(-1)!.toFixed(1)} dB  ${jumped.reduce((a, b) => a + b, 0)} jumps  ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
const mean = db.reduce((a, b) => a + b, 0) / db.length;
const head = Buffer.from(JSON.stringify({ v: 1, n: N, frames: FRAMES, fps, w: W, h: H, ranges: RANGES }) + '\n');
// by field, then by slot, then by frame, each byte as the change from the frame before: it packs better
const planes = new Uint8Array(recs.length);
for (let c = 0, o = 0; c < REC; c++) for (let i = 0; i < N; i++) for (let f = 0; f < FRAMES; f++) planes[o++] = recs[(f * N + i) * REC + c]! - (f ? recs[((f - 1) * N + i) * REC + c]! : 0);
const file = Buffer.concat([head, Bun.gzipSync(planes, { level: 9 })]);
await Bun.write(outFile, file);
console.log(`${N} splats, ${FRAMES} frames (${held} held), mean ${mean.toFixed(2)} dB, worst ${Math.min(...db).toFixed(2)} dB, ${(jumps / N / FRAMES * 100).toFixed(1)} % jumps, ${(file.length / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
if (SHEET) {
  const ff = Bun.spawn(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-vf', 'tile=3x2', '-frames:v', '1', SHEET], { stdin: 'pipe' });
  for (const s of shots) ff.stdin.write(s);
  await ff.stdin.end();
  await ff.exited;
}
