import { describe, expect, it } from 'bun:test';
import { FRAME_SKEW, FRAME_STEP } from '../src/skew.ts';
import { cameraDistance, cutSpan, dueBy, formatTime, lastTime, pad0, project3D, sinceStart, started, stepsSince } from '../src/util.ts';

describe('project3D', () => {
  it('projects target point to screen center', () => {
    const res = project3D([0, 0, 0], [0, 0, 5], [0, 0, 0], Math.PI / 3);
    expect(res.x).toBeCloseTo(960, 2);
    expect(res.y).toBeCloseTo(540, 2);
    expect(res.z).toBeCloseTo(5, 2);
  });

  it('projects points to the right with x > 960', () => {
    const res = project3D([1, 0, 0], [0, 0, 5], [0, 0, 0], Math.PI / 3);
    expect(res.x).toBeGreaterThan(960);
    expect(res.y).toBeCloseTo(540, 2);
  });

  it('projects points above with y < 540 (y down in screen pixels)', () => {
    const res = project3D([0, 1, 0], [0, 0, 5], [0, 0, 0], Math.PI / 3);
    expect(res.x).toBeCloseTo(960, 2);
    expect(res.y).toBeLessThan(540);
  });

  it('supports object-style vector inputs', () => {
    const res = project3D({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, Math.PI / 3);
    expect(res.x).toBeCloseTo(960, 2);
    expect(res.y).toBeCloseTo(540, 2);
  });
});

describe('cutSpan', () => {
  const clips = [{ start: 0, end: 10 }, { start: 10, end: 20 }, { start: 18, end: 19 }];
  it('is bounded by the nearest boundaries either side of t', () => {
    expect(cutSpan(clips, 5)).toEqual([0, 10]);
    expect(cutSpan(clips, 14)).toEqual([10, 18]);
  });
  it('puts a frame exactly on a cut after it, as the compositor does', () => {
    expect(cutSpan(clips, 10)).toEqual([10, 18]);
  });
  it('is open beyond the first start and the last end', () => {
    expect(cutSpan(clips, 25)).toEqual([20, Infinity]);
  });
});

describe('formatting helpers', () => {
  it('pad0 pads numbers with zeros', () => {
    expect(pad0(5, 2)).toBe('05');
    expect(pad0(12, 2)).toBe('12');
    expect(pad0(7, 4)).toBe('0007');
  });

  it('formatTime formats seconds into song timestamp', () => {
    expect(formatTime(65.4, 1)).toBe('1:05.4');
    expect(formatTime(9.2, 1)).toBe('0:09.2');
    expect(formatTime(125, 0)).toBe('2:05');
  });

  it('cameraDistance computes distance for matching viewport height', () => {
    const d = cameraDistance(30, 1080);
    expect(d).toBeCloseTo(1080 / 2 / Math.tan((15 * Math.PI) / 180), 2);
  });
});

describe('the start of a thing', () => {
  /** Runs `f` as the engine does for a frame of the export: the frame step, and the skew of a sub-frame at `u` of the shutter. */
  const at = <T>(n: number, fps: number, u: number, f: (t: number) => T): T => {
    const t = n / fps, sub = t + u / fps, was = FRAME_STEP.value;
    FRAME_STEP.value = 1 / fps;
    FRAME_SKEW.value = t - sub;
    try { return f(sub); } finally { FRAME_STEP.value = was; FRAME_SKEW.value = 0; }
  };

  it('shows from the nearest output frame, at every frame rate', () => {
    for (const fps of [24, 30, 36, 60]) for (let k = 0; k < 500; k++) {
      const start = 1 + k * 0.01237;
      let n = Math.floor(start * fps) - 2;
      while (!at(n, fps, 0, (t) => started(t, start))) n++;
      expect(Math.abs(n / fps - start)).toBeLessThanOrEqual(0.502 / fps);
    }
  });

  it('gives one answer in all the sub-frames of a frame', () => {
    for (let n = 30; n < 40; n++) for (let k = 0; k < 100; k++) {
      const start = 1 + k / 300;
      const got = [-0.25, -0.1, 0, 0.1, 0.25].map((u) => at(n, 30, u, (t) => `${started(t, start)} ${stepsSince(t, start, 12)}`));
      expect(new Set(got).size).toBe(1);
    }
  });

  it('takes a time that a file rounded up on its own frame, not one frame late', () => {
    const start = 1.777778; // beat 4 at 135 BPM: frame 64 at 36 fps
    expect(64 / 36 >= start).toBe(false);
    expect(at(64, 36, 0, (t) => started(t, start))).toBe(true);
    expect(at(63, 36, 0, (t) => started(t, start))).toBe(false);
  });

  it('counts steps from the frame that shows the start, and the seconds from 0', () => {
    const start = 1.01; // between frames 30 and 31, nearer to 30
    expect([29, 30, 31, 32].map((n) => at(n, 30, 0, (t) => stepsSince(t, start, 30)))).toEqual([-1, 0, 1, 2]);
    expect(at(30, 30, 0, (t) => sinceStart(t, start))).toBe(0);
    expect(at(31, 30, 0, (t) => sinceStart(t, start))).toBeCloseTo(31 / 30 - start, 9);
    expect(at(29, 30, 0, (t) => sinceStart(t, start))).toBeLessThan(0);
  });

  it('finds the last hit of a list', () => {
    expect(at(30, 30, 0, (t) => lastTime([0.5, 1.01, 1.03], dueBy(t)))).toBe(1.01);
  });
});
