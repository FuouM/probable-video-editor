// A figure that is missing for a moment, or that changes its look all at once (`dotfigures`).
import { expect, test } from 'bun:test';
import { FigureWatch, figureFaults, figureReport, type FigureFrame } from '../src/dotfigures';

const INKS = { h: '#e0c060', g: '#404050' }, COLD = { h: '#a090a0', g: '#303070' }, OPEN = { eyes: 'open', mouth: 'small' };
/** Runs `draw` for each of 60 frames, with cuts at `cuts`. */
function run(draw: (w: FigureWatch, n: number) => void, cuts: readonly number[] = []) {
  const w = new FigureWatch(); w.on = true;
  return figureFaults(Array.from({ length: 60 }, (_, n): FigureFrame => { draw(w, n); return { t: n / 60, seen: w.take(), cut: cuts.includes(n) }; }));
}
const kinds = (...a: Parameters<typeof run>) => run(...a).map((f) => `${f.kind} ${Math.round(f.t * 60)} x${f.times}`);

test('a figure that is away for one frame is missing, and one that leaves is not', () => {
  expect(kinds((w, n) => { if (n !== 30) w.saw('rin', OPEN, INKS); })).toEqual(['missing 30 x1']);
  expect(kinds((w, n) => { if (n < 20 || n > 45) w.saw('rin', OPEN, INKS); })).toEqual([]);
});
test('a new face alone is acting, and a new face in another light is a fault', () => {
  expect(kinds((w, n) => w.saw('rin', n < 30 ? OPEN : { eyes: 'happy', mouth: 'smile' }, INKS))).toEqual([]);
  expect(kinds((w, n) => w.saw('rin', n < 30 ? OPEN : { eyes: 'happy', mouth: 'smile' }, n < 30 ? INKS : COLD))).toEqual(['changes 30 x1']);
});
test('an outline that is there at once is a fault, and one that comes slowly is not', () => {
  const line = { h: '#ffffff', g: '#ffffff' };
  expect(kinds((w, n) => { if (n >= 30) w.saw('rin', OPEN, line); w.saw('rin', OPEN, INKS); })).toEqual(['changes 30 x1']);
  expect(kinds((w, n) => { w.saw('rin', OPEN, line); w.saw('rin', OPEN, INKS); w.outline('rin', Math.min(1, n / 40)); })).toEqual([]);
});
test('after a cut a figure can look as it wants', () => { expect(kinds((w, n) => w.saw('rin', OPEN, n < 30 ? INKS : COLD), [30])).toEqual([]); });
test('a light that flickers is one row', () => { expect(kinds((w, n) => w.saw('rin', OPEN, Math.floor(n / 6) % 2 ? INKS : COLD))).toEqual(['changes 6 x9']); });
test('a picture that a scene keeps still has its figures, also when it was drawn a frame too late', () => {
  const photo = {};
  expect(kinds((w, n) => w.keep(photo, n % 2 === 0, () => w.saw('she', OPEN, INKS)))).toEqual([]);
  // she leaves the spiral at 31, and the photo has her from its next picture on
  expect(kinds((w, n) => { if (n < 31) w.saw('she', OPEN, INKS); w.keep(photo, n % 2 === 0, () => { if (n >= 31) w.saw('she', OPEN, INKS); }); })).toEqual(['missing 31 x1']);
});
test('without a tool it keeps nothing, and still draws', () => { const w = new FigureWatch(); let drawn = 0; w.saw('rin', OPEN, INKS); w.keep(w, true, () => { drawn++; }); w.keep(w, false, () => { drawn++; }); expect([drawn, w.take().size]).toEqual([1, 0]); });
test('the list says when a fault is on a hit', () => { expect(figureReport(run((w, n) => { if (n !== 30) w.saw('rin', OPEN, INKS); }), 60, [0.5])).toContain('rin is missing for 1 frame  (on a hit)'); });
