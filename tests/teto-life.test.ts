// Teto's blinks, expressions and breath: every blink shows fully shut at 24 fps, a named expression keeps blinking, and
// all of it is a pure function of time.
import { describe, expect, test } from 'bun:test';
import { EXPRESSION, autoBlink, autoBreath } from '@pve/engine/puppet';
import { faceExpr } from '@pve/engine/figure/face';
import { AudioData } from '@pve/engine/audio';
import { act, ACTS } from '@pve/characters/teto/acts';
import { tetoCharacter, tetoStyle } from '@pve/characters/teto/character';
import { TETO_FACE } from '@pve/characters/teto/face';

// `_print2d.ts` patches the Canvas2D prototype at import: Bun has no canvas, a bare class stands in for it. Static
// imports would load the module before this line, so it loads after it.
Object.assign(globalThis, { CanvasRenderingContext2D: class {} });
const { pose } = await import('../projects/igaku/video/scenes/_kit');

const teto = tetoCharacter(tetoStyle({ ink: '#000000', paper: '#ffffff', accent: '#ee0022', tone: () => '#888888', sheet: { ink: 0.0035, paper: 0.89 } }), { afterHands: [], grip: () => undefined });
/** Under this opening the eye is drawn as the closed lash. */
const SHUT = TETO_FACE.gpu.eyes.closed.open;
/** Runs of values under 1 as [first index, least value]. */
const blinks = (v: number[]) => v.reduce<[number, number][]>((r, x, i) => {
  if (x < 1) { if (i && v[i - 1]! < 1) r.at(-1)![1] = Math.min(r.at(-1)![1], x); else r.push([i, x]); }
  return r;
}, []);
const audio = new AudioData({ duration: 200, bpm: 170, beats: [], downbeats: [0], sections: [], fps: 30, envelopes: {}, onsets: {} });

describe('blinks', () => {
  test('every blink is fully shut on a frame at 24 fps, at any phase of the frames', () => {
    for (let phase = 0; phase < 8; phase++) {
      for (const seed of [1, 2, 3]) {
        const v = Array.from({ length: 24 * 120 }, (_, k) => autoBlink((k + phase / 8) / 24, seed)), b = blinks(v);
        expect(b.length).toBeGreaterThan(40);
        expect(b.filter(([, least]) => least > 0)).toEqual([]);
      }
    }
  });

  test('a double blink opens the eyes in between, and a blink ends in its slot', () => {
    const v = Array.from({ length: 1000 * 120 }, (_, k) => autoBlink(k / 1000)), at = blinks(v).map(([i]) => i / 1000);
    const gaps = at.slice(1).map((t, i) => t - at[i]!);
    expect(gaps.some((g) => g < 0.3)).toBe(true);
    expect(Math.min(...gaps)).toBeGreaterThan(0.27);
    for (let k = 0; k < 40; k++) expect(autoBlink(k * 2.6)).toBe(1);
  });
});

test('the breath stays in 0..1, moves smoothly, and its lengths differ', () => {
  const v = Array.from({ length: 200 * 100 }, (_, k) => autoBreath(k / 100));
  expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...v)).toBeLessThanOrEqual(1);
  expect(Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]!)))).toBeLessThan(0.013);
  const full = v.flatMap((x, i) => (i && i < v.length - 1 && x > v[i - 1]! && x >= v[i + 1]! ? [i / 100] : [])), len = full.slice(1).map((t, i) => t - full[i]!);
  expect(Math.min(...len)).toBeGreaterThan(2.84);
  expect(Math.max(...len)).toBeLessThan(3.68);
  expect(new Set(len.map((x) => x.toFixed(1))).size).toBeGreaterThan(3);
  expect(autoBreath(0)).toBeCloseTo(0.5, 9);
});

describe('a named expression', () => {
  const times = Array.from({ length: 24 * 60 }, (_, k) => k / 24 + 0.001);
  test('keeps its own eyes between the blinks, and shuts them in every blink', () => {
    for (const expr of ['smug', 'happy', 'sad', 'angry'] as const) {
      const eyes = times.map((t) => faceExpr(pose(audio, t, 'idle', { expr })));
      expect(Math.max(...eyes.map((e) => e.eyeOpenL))).toBeCloseTo(EXPRESSION[expr].eyeOpenL, 9);
      expect(Math.max(...eyes.map((e) => e.eyeOpenR))).toBeCloseTo(EXPRESSION[expr].eyeOpenR, 9);
      for (const [, least] of blinks(eyes.map((e) => (e.eyeOpenL < EXPRESSION[expr].eyeOpenL - 1e-9 ? e.eyeOpenL : 1)))) expect(least).toBeLessThan(SHUT);
      // the rest of the face is the expression as it was
      for (const e of eyes) expect({ ...e, eyeOpenL: 0, eyeOpenR: 0 }).toEqual({ ...EXPRESSION[expr], eyeOpenL: 0, eyeOpenR: 0 });
    }
  });
  test('leaves the eyes that a scene sets itself', () => {
    for (const t of times) expect(faceExpr(pose(audio, t, 'idle', { expr: 'smug', eyeOpenL: 0.4 })).eyeOpenL).toBe(0.4);
  });
});

describe('the acting loops', () => {
  test('blink with the lids that show, dip the brows with them, and leave drawn-shut eyes alone', () => {
    const lids = new Set<string>();
    for (const name of ACTS) {
      for (let k = 0; k < 24 * 30; k++) {
        const t = k / 24, p = act(teto, name, t), open = autoBlink(t);
        if (!['open', 'half', 'wide'].includes(p.eyes!)) { expect([p.eyeOpenL, p.eyeOpenR, p.browLift]).toEqual([undefined, undefined, undefined]); continue; }
        lids.add(name);
        expect(p.eyeOpenL ?? 1).toBe(open);
        expect(p.browLift ?? 0).toBeCloseTo(-0.25 * (1 - open), 9);
      }
    }
    expect([...lids]).toEqual(['walk', 'run', 'sprint', 'kick', 'crouch', 'slam']);
  });

  test('are the same at a time in any order', () => {
    const at = Array.from({ length: 60 }, (_, k) => k * 0.37), read = (ts: number[]) => new Map(ts.map((t) => [t, JSON.stringify(ACTS.map((a) => act(teto, a, t)))]));
    const a = read(at), b = read([...at].reverse());
    for (const t of at) expect(b.get(t)).toBe(a.get(t)!);
  });
});
