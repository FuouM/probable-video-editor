// The far ranges of the intro (intro.ts) on the GPU: ranges of other voice distributions behind her hill, each a row
// of Gaussian hills under its own parallax zoom. One fragment pass draws them as a figure layer of the sheet
// (`Print2D.cut`), between the chart paper and the data points. It draws what the Canvas2D code drew: the polygon of
// 72 segments of each hill, its interior (contours, 1σ band, histogram terraces) clipped to the hill, the ridge, the
// dashed mean axis, the peak pin and the tag. Line widths, dashes and the tag stay the same size on the screen, as
// they did on the canvas. Coverage comes from the distance to each edge (a box filter one pixel wide). The tags are
// drawn once on a canvas at setup and copied 1:1.
//
// Why: Chrome's GPU 2D canvas on ANGLE D3D11 rasters each wide stroke and each big concave fill as a software mask
// and uploads it (about 0.25 ms each). The ranges took ~45 of them a frame, and the intro played at 29 fps.
import * as THREE from 'three';
import { FSPass, makeCanvas, SCALE } from '@pve/engine/gl';
import { label, tone, type Print2D, type SheetFigures } from './_print2d';

/** A hill: mean x, σ px, height (sheet px), tag. */
export type FarHill = [number, number, number, string];

/** A range: its parallax depth, its greys (0 ink .. 1 paper), its ridge width (screen px), its interior and hills. */
export interface FarRange {
  depth: number;
  fill: number;
  shade: number;
  line: number;
  tagCol: number;
  lw: number;
  style: 'contour' | 'band' | 'hist';
  hills: FarHill[];
}

/** The camera of one range in a frame: zoom kp about the sheet point (fx, fy). */
export interface FarCam { fx: number; fy: number; kp: number }

const STYLE = { contour: 0, band: 1, hist: 2 } as const;
/** The grey of a canvas colour `tone(v)`: its byte. */
const byte = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v))) / 255;
/** The tag cells of the atlas (sheet px): height, left margin, baseline. */
const CELL_H = 24, CELL_X = 2, CELL_BASE = 18;

const FRAG = (nRanges: number, nHills: number) => /* glsl */ `
uniform vec4 uCam[${nRanges}];      // fx, fy, kp, -
uniform vec4 uStyle[${nRanges}];    // fill, shade, line greys, style
uniform vec4 uWidth[${nRanges}];    // ridge width, -, first hill, hill count
uniform vec4 uHill[${nHills}];      // m, sd, h, -
uniform vec4 uTag[${nHills}];       // atlas x, y, w, h (device px)
uniform sampler2D uTags;
uniform float uBY;
uniform float uScale;

// distance from p to the segment ab
float frSeg(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a, ap = p - a;
  float t = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-12), 0.0, 1.0);
  return length(ap - ab * t);
}
// coverage of a pixel by an edge at signed distance d (device px, + inside)
float frEdge(float d) { return clamp(0.5 + d, 0.0, 1.0); }
// coverage of a pixel by a line of width w at distance d from its centre (device px)
float frLine(float d, float w) { return clamp(min(0.5, 0.5 * w - d) + min(0.5, 0.5 * w + d), 0.0, 1.0); }
// paint a grey g with coverage a over the premultiplied colour c
vec4 frOver(vec4 c, float g, float a) { return vec4(vec3(g) * a, a) + c * (1.0 - a); }

// the polygon of a hill: point i (0..72) of the Gaussian, z from -4.4 to 4.4
vec2 frRidge(float m, float sd, float h, int i) {
  float z = -4.4 + 8.8 * float(i) / 72.0;
  return vec2(m + z * sd, uBY - h * exp(-z * z / 2.0));
}
// a contour line at height f: point j (0..48), z from -4.2 to 4.2
vec2 frContour(float m, float sd, float h, float f, int j) {
  float z = -4.2 + 8.4 * float(j) / 48.0;
  return vec2(m + z * sd, uBY - h * f * exp(-z * z / 2.0));
}

void main() {
  vec2 dev = gl_FragCoord.xy;
  vec2 sp = dev / uScale;
  vec4 c = vec4(0.0);
  for (int r = 0; r < ${nRanges}; r++) {
    float fx = uCam[r].x, fy = uCam[r].y, kp = uCam[r].z;
    // device px per sheet px of this range
    float k = kp * uScale;
    vec2 p = vec2(fx + (sp.x - 960.0) / kp, fy + (sp.y - 540.0) / kp);
    float gFill = uStyle[r].x, gShade = uStyle[r].y, gLine = uStyle[r].z;
    int style = int(uStyle[r].w);
    int h0 = int(uWidth[r].z), hn = int(uWidth[r].w);
    for (int q = h0; q < h0 + hn; q++) {
      float m = uHill[q].x, sd = uHill[q].y, h = uHill[q].z, top = uBY - h;
      // the hill, its axis, pin and tag lie in this box (the tag: right of the axis, at most 4.4σ wide)
      if (p.x < m - 4.4 * sd - 3.0 / kp || p.x > m + 4.4 * sd + 3.0 / kp) continue;
      if (p.y > uBY + 3.0 / kp || p.y < top - 50.0 / kp) continue;

      // the polygon: its top edge near p, and the distance to its outline (the ridge)
      float segW = 8.8 * sd / 72.0;
      int i0 = clamp(int(floor((p.x - (m - 4.4 * sd)) / segW)), 0, 71);
      vec2 a = frRidge(m, sd, h, i0), b = frRidge(m, sd, h, i0 + 1);
      float yc = mix(a.y, b.y, clamp((p.x - a.x) / (b.x - a.x), 0.0, 1.0));
      float slope = (b.y - a.y) / (b.x - a.x);
      float dTop = (p.y - yc) * k / sqrt(1.0 + slope * slope);
      float dSide = min(p.x - (m - 4.4 * sd), m + 4.4 * sd - p.x) * k;
      float clipA = clamp(frEdge(dTop) + frEdge((uBY - p.y) * k) - 1.0, 0.0, 1.0) * frEdge(dSide);
      float dRidge = frSeg(p, a, b);
      if (i0 > 0) dRidge = min(dRidge, frSeg(p, frRidge(m, sd, h, i0 - 1), a));
      if (i0 < 71) dRidge = min(dRidge, frSeg(p, b, frRidge(m, sd, h, i0 + 2)));
      vec2 left = vec2(m - 4.4 * sd, uBY), right = vec2(m + 4.4 * sd, uBY);
      dRidge = min(dRidge, frSeg(p, left, frRidge(m, sd, h, 0)));
      dRidge = min(dRidge, frSeg(p, frRidge(m, sd, h, 72), left));

      c = frOver(c, gFill, clipA);

      if (clipA > 0.0) {
        if (style == 0) {
          // topographic contours at 0.82, 0.62 and 0.42 of the height
          float cstep = 8.4 * sd / 48.0;
          int j0 = clamp(int(floor((p.x - (m - 4.2 * sd)) / cstep)), 0, 47);
          int ja = max(j0 - 1, 0), jb = min(j0 + 1, 47);
          for (int n = 0; n < 3; n++) {
            float f = n == 0 ? 0.82 : n == 1 ? 0.62 : 0.42;
            float d = 1e9;
            for (int j = ja; j <= jb; j++) d = min(d, frSeg(p, frContour(m, sd, h, f, j), frContour(m, sd, h, f, j + 1)));
            c = frOver(c, gShade, frLine(d * k, 1.6 * uScale) * clipA);
          }
        } else {
          // the right slope in shade
          c = frOver(c, gShade, frEdge((p.x - m) * k) * clipA);
          if (style == 1) {
            // the ±1σ hairlines and the 1σ bar
            float y1 = uBY - h * 0.6065;
            float d = min(min(frSeg(p, vec2(m - sd, uBY), vec2(m - sd, y1)), frSeg(p, vec2(m + sd, uBY), vec2(m + sd, y1))),
              frSeg(p, vec2(m - sd, y1), vec2(m + sd, y1)));
            c = frOver(c, ${byte(0.45).toFixed(6)}, frLine(d * k, 1.4 * uScale) * clipA);
          } else {
            // histogram terraces: bars of width bw from m - 3.2σ, each with its strata
            float bw = max(16.0, sd * 0.24), x0 = m - 3.2 * sd;
            int jmax = int(floor((6.4 * sd) / bw + 1e-4));
            int j0 = int(floor((p.x - x0) / bw));
            float d = 1e9;
            for (int j = j0 - 1; j <= j0 + 1; j++) {
              if (j < 0 || j > jmax) continue;
              float bx = x0 + float(j) * bw, z = (bx + bw * 0.5 - m) / sd, bh = h * exp(-z * z / 2.0);
              if (bh < 14.0) continue;
              float yt = uBY - bh;
              d = min(d, frSeg(p, vec2(bx, uBY), vec2(bx, yt)));
              d = min(d, frSeg(p, vec2(bx, yt), vec2(bx + bw, yt)));
              d = min(d, frSeg(p, vec2(bx + bw, yt), vec2(bx + bw, uBY)));
              if (bh > 80.0) {
                float sy = max(26.0, bw * 1.15);
                float nmax = ceil((uBY - 12.0 - yt) / sy) - 1.0;
                float n = clamp(floor((p.y - yt) / sy + 0.5), 1.0, nmax);
                if (nmax >= 1.0) d = min(d, frSeg(p, vec2(bx, yt + n * sy), vec2(bx + bw, yt + n * sy)));
              }
            }
            c = frOver(c, 0.0, frLine(d * k, 1.6 * uScale) * clipA);
          }
        }
      }

      // the ridge (the outline of the polygon)
      c = frOver(c, gLine, frLine(dRidge * k, uWidth[r].x * uScale));

      // the dashed mean axis: dashes of 7 px with gaps of 7 px up from the base, round ends
      float s = (uBY - p.y) * kp, len = h * kp + 20.0, perp = abs(p.x - m) * kp;
      float kd = floor(s / 14.0), dAxis = 1e9;
      for (float e = -1.0; e <= 1.0; e += 1.0) {
        float d0 = (kd + e) * 14.0, d1 = min(d0 + 7.0, len);
        if (d0 < 0.0 || d0 >= len) continue;
        dAxis = min(dAxis, length(vec2(max(max(d0 - s, s - d1), 0.0), perp)));
      }
      c = frOver(c, gLine, frLine(dAxis * uScale, 1.4 * uScale));

      // the peak pin: a paper diamond of 5 px with a line rim
      vec2 dq = abs(vec2(p.x - m, p.y - top) * kp);
      float sdia = (5.0 - (dq.x + dq.y)) / sqrt(2.0);
      c = frOver(c, 1.0, frEdge(sdia * uScale));
      c = frOver(c, gLine, frLine(frSeg(dq, vec2(5.0, 0.0), vec2(0.0, 5.0)) * uScale, 1.4 * uScale));

      // the tag, 1:1 from the atlas: its baseline 8 px right of the axis, 12 px above the peak
      vec4 tg = uTag[q];
      vec2 org = floor((vec2(960.0 + (m - fx) * kp + 8.0, 540.0 + (top - fy) * kp - 12.0)) * uScale + 0.5);
      vec2 tp = floor(dev) - org + vec2(${(CELL_X * SCALE).toFixed(1)}, ${(CELL_BASE * SCALE).toFixed(1)});
      if (tp.x >= 0.0 && tp.y >= 0.0 && tp.x < tg.z && tp.y < tg.w) {
        vec4 t = texelFetch(uTags, ivec2(tg.xy + tp), 0);
        c = t + c * (1.0 - t.a);
      }
    }
  }
  fragColor = c;
}`;

export class FarRanges implements SheetFigures {
  private pass: FSPass;
  private atlas: THREE.CanvasTexture;
  /** The sheet layer of this frame's ranges (`Print2D.cut`), or -1. */
  private layer = -1;

  constructor(readonly renderer: THREE.WebGLRenderer, readonly ranges: readonly FarRange[], baseY: number) {
    const hills = ranges.flatMap((L) => L.hills);
    // the tags: one row each, in its range's grey, at the size the canvas drew them on the screen (15 px)
    const { cv, c } = makeCanvas(160, CELL_H * hills.length, SCALE);
    const cells: THREE.Vector4[] = [];
    let q = 0;
    for (const L of ranges) {
      for (const [, , , tag] of L.hills) {
        label(c, tag, CELL_X, q * CELL_H + CELL_BASE, { size: 15, font: 'mono', color: tone(L.tagCol) });
        cells.push(new THREE.Vector4(0, q * CELL_H * SCALE, 160 * SCALE, CELL_H * SCALE));
        q++;
      }
    }
    this.atlas = new THREE.CanvasTexture(cv);
    this.atlas.premultiplyAlpha = true;
    this.atlas.flipY = false;
    this.atlas.minFilter = THREE.NearestFilter;
    this.atlas.magFilter = THREE.NearestFilter;
    this.atlas.generateMipmaps = false;
    let first = 0;
    const width = ranges.map((L) => {
      const v = new THREE.Vector4(L.lw, 0, first, L.hills.length);
      first += L.hills.length;
      return v;
    });
    this.pass = new FSPass(FRAG(ranges.length, hills.length), {
      uCam: { value: ranges.map(() => new THREE.Vector4()) },
      uStyle: { value: ranges.map((L) => new THREE.Vector4(byte(L.fill), byte(L.shade), byte(L.line), STYLE[L.style])) },
      uWidth: { value: width },
      uHill: { value: hills.map(([m, sd, h]) => new THREE.Vector4(m, sd, h, 0)) },
      uTag: { value: cells },
      uTags: { value: this.atlas },
      uBY: { value: baseY },
      uScale: { value: SCALE },
    }, { blending: THREE.CustomBlending, transparent: true });
    const mat = this.pass.mat;
    // premultiplied colour over the layer below, as the sheet canvas composites
    mat.blendSrc = THREE.OneFactor;
    mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = THREE.OneFactor;
    mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    this.pass.warm(renderer);
  }

  /** Put the ranges on the sheet of `print` now, between what the canvas holds and what it draws next. */
  draw(print: Print2D, cams: readonly FarCam[]) {
    const layer = print.cut(this);
    if (layer < 0) throw new Error('FarRanges.draw: the sheet has a clip that is not a box: the ranges cannot follow it');
    this.layer = layer;
    const u = this.pass.u.uCam!.value as THREE.Vector4[];
    cams.forEach((cam, i) => u[i]!.set(cam.fx, cam.fy, cam.kp, 0));
  }

  render(target: THREE.WebGLRenderTarget, layer: number) {
    if (layer === this.layer) this.pass.render(this.renderer, target);
  }

  clear() {
    this.layer = -1;
  }
}
