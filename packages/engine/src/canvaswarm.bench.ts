// Benchmark of a Rehearsal (canvaswarm.ts): the notes of one frame with 600 drawings, as a busy Canvas2D scene makes them. A scene with a
// picture store takes these notes again before each frame.
import type { CanvasDraw, Rehearsal } from './canvaswarm';
import { defineBench } from './bench/kit';
import type { EffectBench } from './bench/types';

const draw: CanvasDraw = (c) => {
  for (let i = 0; i < 200; i++) {
    c.save();
    c.translate(i, i);
    c.rotate(0.1);
    c.fillStyle = i % 2 ? '#fff' : '#d22';
    c.beginPath();
    for (let k = 0; k < 8; k++) c.lineTo(k * i, k);
    c.closePath();
    c.fill();
    c.fillText('word', 0, 0);
    c.drawImage(`take:${i % 20}` as unknown as CanvasImageSource, 0, 0);
    c.restore();
  }
};

export const bench: EffectBench[] = [
  defineBench<{ rehearsal: Rehearsal }>({
    id: 'canvaswarm.notes',
    kind: 'helper',
    async setup() {
      const { Rehearsal } = await import('./canvaswarm');
      return { rehearsal: new Rehearsal() };
    },
    run(_, s) {
      s.rehearsal.pictures(draw);
    },
    dispose() {},
  }),
];
