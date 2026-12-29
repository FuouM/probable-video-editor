// The walks of the people of meltdown: a shoe that is on the ground stays on its dot.
import { expect, test } from 'bun:test';
import { ACTS, stroll } from '../projects/meltdown/video/scenes/_people';

const WALKS = ['walk', 'run', 'skip', 'carry'] as const;
for (const name of WALKS) test(`${name}: a shoe on the ground does not slide`, () => {
  const { cels, go } = ACTS[name]; expect(go.length).toBe(cels.length);
  cels.forEach((c, i) => {
    const next = cels[(i + 1) % cels.length]!, air = (p: typeof c.pose) => ('air' in p ? Number(p.air) : 0); if (air(c.pose) || air(next.pose)) return;
    for (const k of [0, 1] as const) { const a = c.pose.feet![k], b = next.pose.feet![k]; if (a[1] === 0 && b[1] === 0) expect(Math.abs(a[0] - go[i]! - b[0])).toBe(0); }
  });
});
test('stroll never goes further than the way, and it goes on through the laps', () => {
  for (const name of WALKS) { let last = -1; for (let d = -20; d < 90; d += 0.5) { const { x, cel } = stroll(name, d); expect(x).toBeLessThanOrEqual(d); expect(d - x).toBeLessThan(5); expect(cel).toBeLessThan(ACTS[name].cels.length); if (d > -20) expect(x).toBeGreaterThanOrEqual(last); last = x; } }
});
