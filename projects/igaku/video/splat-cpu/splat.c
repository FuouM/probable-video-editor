// Experiment: draws a splat clip (../splat-fit.ts has the picture model) on the CPU, to RGBA bytes with premultiplied sRGB colour.
// One source for WebAssembly (4 lanes) and for native code (8 or 16 lanes, bench only). build.sh compiles it.
//
// What makes it fast: nothing is sorted (the picture is a weighted mean), a band of 16 rows fits the cache of a core, a splat
// touches only the pixels inside its ellipse, the weight goes from one block of lanes to the next by two products, and the
// exponential is a short polynomial. Bands do not share anything, so each one can go to another thread.
#include <stdint.h>

#ifndef LANES
#define LANES 4
#endif
typedef float vf __attribute__((vector_size(LANES * 4), aligned(4)));
typedef int32_t vi __attribute__((vector_size(LANES * 4), aligned(4)));
#define API __attribute__((visibility("default")))

enum { MAXN = 16384, MAXW = 1920, MAXH = 1080, BAND = 16, BANDS = (MAXH + BAND - 1) / BAND };

/** x, y, log su, log sv, angle, b, r, g, b of each splat for the frame to draw. The caller writes it. */
API float splats[MAXN * 9];
API uint8_t pixels[MAXW * MAXH * 4] __attribute__((aligned(64)));

typedef struct { float x, y, A, B, C, Q, amp, r, g, b, iA, det; int y0, y1; } Item;
static Item items[MAXN];
static int count, width, height, start[BANDS + 1], listed[MAXN * 8];
static int dirty[BANDS][2]; // the columns that each band wrote last time

static inline vf all(float x) { return x - (vf){0}; }

/** e^x for x up to 87, error under 3e-5 of the value. Under -87 it stays at e^-87. */
static inline vf vexp(vf x) {
  const vi in = x > -87.0f;
  x = (vf)(((vi)x & in) | ((vi)all(-87) & ~in)) * 1.44269504f;
  vf t = x + 12582912.0f; // (round to the nearest whole number)
  vi n = (vi)t - 0x4B400000;
  vf f = x - (t - 12582912.0f);
  vf p = 1.0f + f * (0.693147f + f * (0.2402265f + f * (0.0555041f + f * (0.0096181f + f * 0.0013333f))));
  return (vf)((vi)p + (n << 23));
}
static inline float sexp(float x) { return vexp(all(x))[0]; }
static inline float root(float x) { return __builtin_sqrtf(x); }
static inline float sine(float x) { // 0..pi/2 folds of -pi..2pi
  const float pi = 3.14159265f;
  x -= 2 * pi * __builtin_floorf(x / (2 * pi) + 0.5f);
  if (x > pi / 2) x = pi - x;
  if (x < -pi / 2) x = -pi - x;
  float q = x * x;
  return x * (1 + q * (-0.16666667f + q * (0.0083333f + q * (-0.00019841f + q * 0.0000027f))));
}

/** Sets up a frame: `n` splats of a clip of w x h, drawn at `scale`. A splat ends where its weight is under e^-cut. Returns the number of bands. */
API int prepare(int n, int w, int h, float scale, float cut) {
  width = w; height = h;
  int bands = (h + BAND - 1) / BAND, per[BANDS + 1] = {0};
  count = 0;
  for (int i = 0; i < n; i++) {
    const float *s = splats + i * 9;
    float Q = 2 * (s[5] + cut);
    if (Q <= 0) continue;
    float c = sine(s[4] + 1.57079633f), sn = sine(s[4]), k = 1 / (scale * scale);
    float iu = sexp(-2 * s[2]) * k, iv = sexp(-2 * s[3]) * k;
    Item *o = &items[count];
    o->x = s[0] * scale - 0.5f; o->y = s[1] * scale - 0.5f;
    o->A = c * c * iu + sn * sn * iv; o->B = c * sn * (iu - iv); o->C = sn * sn * iu + c * c * iv;
    o->Q = Q; o->amp = s[5]; o->r = s[6]; o->g = s[7]; o->b = s[8];
    o->iA = 1 / o->A; o->det = iu * iv;
    float ey = root(Q * o->A / o->det);
    int y0 = (int)__builtin_ceilf(o->y - ey), y1 = (int)__builtin_floorf(o->y + ey);
    if (y0 < 0) y0 = 0;
    if (y1 > h - 1) y1 = h - 1;
    if (y0 > y1) continue;
    o->y0 = y0; o->y1 = y1;
    for (int b = y0 / BAND; b <= y1 / BAND; b++) per[b]++;
    count++;
  }
  int sum = 0;
  for (int b = 0; b < bands; b++) { start[b] = sum; sum += per[b]; per[b] = start[b]; }
  start[bands] = sum;
  if (sum > MAXN * 8) return -1;
  for (int i = 0; i < count; i++) for (int b = items[i].y0 / BAND; b <= items[i].y1 / BAND; b++) listed[per[b]++] = i;
  return bands;
}

/** Pixels times splats of the prepared frame: the work of the inner loop. */
API double work(void) {
  double s = 0;
  for (int i = 0; i < count; i++) s += 3.14159265 * items[i].Q / root(items[i].det);
  return s;
}

/** Bytes of memory that each thread gives to `band`. */
enum { STRIDE = (MAXW + 2 * LANES + 15) & ~15, ACC = STRIDE * BAND * 4 };
API int accSize(void) { return ACC * 4 + 64; }

/** Draws band `k` into `pixels`. */
API void band(int k, float *acc) {
  acc = (float *)(((uintptr_t)acc + 63) & ~(uintptr_t)63);
  const int top = k * BAND, rows = height - top < BAND ? height - top : BAND;
  vf ramp;
  for (int i = 0; i < LANES; i++) ramp[i] = i;

  // the columns that the band needs: only these are cleared
  float left = width, right = -1;
  for (int q = start[k]; q < start[k + 1]; q++) {
    const Item *o = &items[listed[q]];
    const float ex = root(o->Q * o->C / o->det);
    if (o->x - ex < left) left = o->x - ex;
    if (o->x + ex > right) right = o->x + ex;
  }
  int lo = left < 0 ? 0 : (int)left, hi = right > width - 1 ? width - 1 : (int)right;
  lo &= ~(LANES - 1);
  for (int y = 0; y < rows * 4; y++) for (int x = lo; x <= hi + LANES; x += LANES) *(vf *)(acc + y * STRIDE + x) = all(0);

  for (int q = start[k]; q < start[k + 1]; q++) {
    const Item *o = &items[listed[q]];
    const int y0 = o->y0 > top ? o->y0 : top, y1 = o->y1 < top + rows - 1 ? o->y1 : top + rows - 1;
    const float A = o->A, step = LANES * A;
    const vf r = all(o->r), g = all(o->g), b = all(o->b), hop = all(sexp(-step * LANES));
    for (int y = y0; y <= y1; y++) {
      // around the middle of the row the exponent is A (x - cx)^2 + det / A dy^2
      const float dy = y - o->y, far = o->det * dy * dy * o->iA, r2 = (o->Q - far) * o->iA;
      if (r2 <= 0) continue;
      const float e = root(r2), cx = o->x - o->B * dy * o->iA;
      int x0 = (int)__builtin_ceilf(cx - e), x1 = (int)__builtin_floorf(cx + e);
      if (x0 < 0) x0 = 0;
      if (x1 > width - 1) x1 = width - 1;
      if (x0 > x1) continue;
      float *W = acc + (y - top) * 4 * STRIDE, *R = W + STRIDE, *G = R + STRIDE, *B = G + STRIDE;
      const vf d = (x0 - cx) + ramp;
      vf w = vexp((o->amp - 0.5f * far) - (0.5f * A) * d * d);
      for (int x = x0;;) {
        *(vf *)(W + x) += w; *(vf *)(R + x) += w * r; *(vf *)(G + x) += w * g; *(vf *)(B + x) += w * b;
        if ((x += LANES) > x1) break;
        if (x == x0 + LANES) { // the second block: from here on two products give the next one
          vf t = vexp(-step * (d + LANES * 0.5f));
          w *= t;
          for (;;) {
            *(vf *)(W + x) += w; *(vf *)(R + x) += w * r; *(vf *)(G + x) += w * g; *(vf *)(B + x) += w * b;
            if ((x += LANES) > x1) break;
            t *= hop; w *= t;
          }
          break;
        }
      }
    }
  }

  // the picture: colour / (W + 1) and W / (W + 1) as bytes. What the last frame left beside it goes
  const int was0 = dirty[k][0], was1 = dirty[k][1];
  for (int y = 0; y < rows; y++) {
    uint32_t *out = (uint32_t *)pixels + (top + y) * width;
    for (int x = was0; x < was1 && x < lo; x++) out[x] = 0;
    for (int x = hi + 1 > was0 ? hi + 1 : was0; x < was1; x++) out[x] = 0;
    const float *W = acc + y * 4 * STRIDE, *R = W + STRIDE, *G = R + STRIDE, *B = G + STRIDE;
    int x = lo;
    for (; x + LANES <= width && x <= hi; x += LANES) {
      const vf w = *(const vf *)(W + x), s = 255.0f / (w + 1.0f), h = all(0.5f);
      const vi p = __builtin_convertvector(*(const vf *)(R + x) * s + h, vi) | __builtin_convertvector(*(const vf *)(G + x) * s + h, vi) << 8
        | __builtin_convertvector(*(const vf *)(B + x) * s + h, vi) << 16 | __builtin_convertvector(w * s + h, vi) << 24;
      *(vi *)(out + x) = p;
    }
    for (; x <= hi; x++) {
      const float s = 255.0f / (W[x] + 1.0f);
      out[x] = (uint32_t)(R[x] * s + 0.5f) | (uint32_t)(G[x] * s + 0.5f) << 8 | (uint32_t)(B[x] * s + 0.5f) << 16 | (uint32_t)(W[x] * s + 0.5f) << 24;
    }
  }
  const int end = ((hi - lo) / LANES + 1) * LANES + lo;
  dirty[k][0] = lo; dirty[k][1] = end > width ? width : end;
  if (hi < lo) dirty[k][0] = dirty[k][1] = 0;
}

#ifdef __wasm__
/** The memory of `band` for the one thread of a WebAssembly instance. */
API float scratch[ACC + 16];
#endif
/** The columns [from, to) that band `k` holds now: 2 numbers from here. */
API int *columns(int k) { return dirty[k]; }
