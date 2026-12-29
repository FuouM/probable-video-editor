// Benchmark of a view into two pages of dots (dotview.ts): a rough and a fine page of 320 x 180, uploaded and drawn at the size of the video while
// the view goes in. Engine modules load with import() in setup (bun test imports this file).
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const FRAG = `uniform sampler2D uRough, uFine; uniform vec3 uView; uniform float uK;
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * vec2(1920.0, 1080.0), q = uView.xy + (px / 1920.0 - vec2(0.5, 0.28125)) * uView.z; float n = uView.z / 1920.0;
  fragColor = vec4(focus(look(uRough, vec3(0.0, 0.0, 320.0), 320.0, q, n), look(uFine, vec3(0.0, 0.0, 320.0), 320.0, q, n), uK, floor(px / 3.0)), 1.0);
}`;

export const bench: EffectBench[] = [
  defineBench({
    id: 'dotview.zoom',
    kind: 'pass',
    async setup({ renderer }) {
      const v = await import('./dotview'), { DotPage } = await import('./dotpage'), THREE = await import('three');
      const page = (c: string) => { const p = new DotPage(320, 180); p.fill('#141a3c'); for (let i = 0; i < 200; i++) p.rect((i * 37) % 320, (i * 53) % 170, 14, 9, i % 2 ? c : '#f0b04c'); return p; };
      const rough = page('#4c78b8'), fine = page('#8cc4ff');
      return { view: new v.DotView({ renderer, W: 1920, H: 1080 }, v.DOT_VIEW + FRAG, { uRough: v.pageTexture(rough.dots, 320, 180), uFine: v.pageTexture(fine.dots, 320, 180) }, { uView: new THREE.Vector3(), uK: 0 }), i: 0 };
    },
    run(_ctx, s) {
      const u = (s.i++ % 120) / 120;
      s.view.pages.uRough.needsUpdate = true;
      s.view.draw({ uView: [160, 90, 320 * (1 - 0.8 * u)], uK: u });
    },
    dispose(_ctx, s) { s.view.dispose(); },
  }),
];
