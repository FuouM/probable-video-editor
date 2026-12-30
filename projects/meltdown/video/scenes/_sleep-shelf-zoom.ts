// "Sleep", 0:48.4 to 0:48.9: from the lamp into the shelf on the wall. The shelf in the room is the large drawing of it, three times smaller. Its
// fine dots come while the view goes in (`focus` in `@pve/engine/dotview`). The light of the lamp comes last, in the dots of the screen.
import { abgr } from '@pve/engine/dotpage';
import * as THREE from 'three';
import type { SceneCtx } from '@pve/engine/scene';
import { DOT_VIEW, DotView, pageTexture } from '@pve/engine/dotview';
import { FIGURES, H, Hand, W, type Kit } from './_sleep-kit';
import { FAR, NOOK, farDot } from './_sleep-shelf';

/** What the shot asks for. The page of the room is on `page`, with the alpha 0 where light falls on the wall, 128 for other things that are behind
 *  the flame, and 255 for the rest. */
export interface ShelfView {
  /** The corner of the view and its width, and the row where the shelf starts, in dots of the room. */
  x: number; y: number; w: number; top: number;
  /** How much of the fine drawing is there, 0 to 1. */
  fine: number;
  /** Draws the shelf from near as it is at `at`. It is drawn again only when `at` is another time. */
  at: number; draw: (p: Hand) => void;
  /** Puts the light of the lamp on a page that shows this view. */
  light: (p: Hand) => void;
  /** The glow round the flame, in dots of the screen: its middle, its radius and how thick it is. */
  halo: readonly [x: number, y: number, r: number, k: number];
}
const vec = (c: string) => { const v = abgr(c); return `vec3(${[v & 255, (v >> 8) & 255, (v >> 16) & 255].map((q) => (q / 255).toFixed(4)).join()})`; };
const FRAG = /* glsl */ `
uniform sampler2D uRoom, uFar, uNear, uShade; uniform vec4 uView, uHalo; uniform float uIn;
${DOT_VIEW}
void main() {
  vec3 sum = vec3(0.0); float n = uView.z / 1920.0 * 0.5;
  for (int i = 0; i < 4; i++) {
    vec2 d = vec2(vUv.x * 320.0, (1.0 - vUv.y) * 180.0) + (vec2(float(i & 1), float(i >> 1)) - 0.5) / 12.0, q = uView.xy + d * uView.z / 320.0, at = vec2(${NOOK.x.toFixed(1)}, uView.w), p = (q - at) * ${NOOK.n.toFixed(1)};
    vec3 c; float a = 0.0;
    if (p.x >= 0.0 && p.y >= 0.0 && p.x < 320.0 && p.y < 180.0) {
      vec2 dot3 = floor(p), rough = clamp(q + loose(dot3, uIn, 1.0), at + 0.01, at + vec2(${(W / NOOK.n - 0.01).toFixed(3)}, ${(H / NOOK.n - 0.01).toFixed(3)}));
      vec3 far = vec3(at, ${FAR.w.toFixed(1)}), fine = look(uNear, vec3(at, ${(W / NOOK.n).toFixed(5)}), 320.0, q, n); vec2 size = vec2(${FAR.w.toFixed(1)}, ${FAR.h.toFixed(1)});
      c = same(lookAt(uFar, far, size, q, n).rgb, fine) ? fine : focus(lookAt(uFar, far, size, rough, n).rgb, fine, uIn, dot3);
    } else { ivec2 r = clamp(ivec2(floor(q)), ivec2(0), ivec2(319, 179)); c = look(uRoom, vec3(0.0, 0.0, 320.0), 320.0, q, n); a = texelFetch(uRoom, ivec2(r.x, 179 - r.y), 0).a; }
    // the light: what it leaves of a colour, and what it adds
    vec2 dot1 = floor(d); if (a < 0.25) { vec4 s = texelFetch(uShade, ivec2(int(dot1.x), 179 - int(dot1.y)), 0); c = toLight(toPage(c) * s.a + s.rgb); }
    if (a < 0.75 && uHalo.w * (1.0 - length(dot1 - uHalo.xy) / uHalo.z) > bayer(d)) c = toLight(${vec('#ffc060')});
    sum += c;
  }
  fragColor = vec4(sum / 4.0, 1.0);
}`;

export class ShelfZoom {
  private far = new Uint32Array(FAR.w * FAR.h); private shade = new Uint32Array(W * H);
  private near = new Hand(); private black = new Hand(); private white = new Hand(); private at = NaN;
  private over: DotView<Record<'uRoom' | 'uFar' | 'uNear' | 'uShade', THREE.DataTexture>>;
  constructor(ctx: SceneCtx, k: Kit) {
    this.over = new DotView(ctx, FRAG, { uRoom: pageTexture(k.page.dots, W, H), uFar: pageTexture(this.far, FAR.w, FAR.h), uNear: pageTexture(this.near.dots, W, H), uShade: pageTexture(this.shade, W, H, false) }, { uView: new THREE.Vector4(), uHalo: new THREE.Vector4(), uIn: 0 });
  }
  look(v: ShelfView): THREE.Texture {
    const { far, near, shade, black, white, over: { pages } } = this; pages.uRoom.needsUpdate = pages.uShade.needsUpdate = true;
    FIGURES.keep(near, v.at !== this.at, () => { this.at = v.at; v.draw(near); for (let y = 0; y < FAR.h; y++) for (let x = 0; x < FAR.w; x++) far[y * FAR.w + x] = farDot(near.dots, x, y); pages.uFar.needsUpdate = pages.uNear.needsUpdate = true; });
    // the light on a black and on a white page shows what it does to each colour
    black.fill('#000000'); white.fill('#ffffff'); v.light(black); v.light(white); for (let i = 0; i < shade.length; i++) { const a = black.dots[i]!; shade[i] = ((a & 0xffffff) | (((white.dots[i]! & 255) - (a & 255)) << 24)) >>> 0; }
    return this.over.draw({ uIn: v.fine, uView: [v.x, v.y, v.w, v.top], uHalo: [...v.halo] });
  }
  dispose() { this.over.dispose(); }
}
