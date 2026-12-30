// The parts of the comparison and release tools that decide something: which frames differ, what a flash is, which line is private,
// what `pve clean --kinds other` takes, and the median of repeated runs.
import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { countUpTo } from '@pve/engine/util';
import { removeTree } from '../src/basetree';
import { cleanItems } from '../src/clean';
import type { PerfResult } from '../src/perf';
import { mergeRuns } from '../src/perfruns';
import { comparePrints, formatPrints, parsePrints } from '../src/prints';
import { privateLines } from '../src/squash';
import { changeOf, FlashMeter, type Small } from '../src/videochange';

let dirs: string[] = [];
afterEach(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); dirs = []; });
const temp = () => { const d = mkdtempSync(path.join(tmpdir(), 'pve-tools-')); dirs.push(d); return d; };

describe('fingerprints of frames', () => {
  const h = (n: number) => n.toString(16).padStart(16, '0');
  test('the text form keeps every frame', () => {
    const prints = new Map([[0, h(1)], [1, h(2)], [250, h(3)]]);
    expect(parsePrints(`$ bun main.ts\n${formatPrints(prints)}`)).toEqual(prints);
  });
  test('frames that differ join into ranges, and frames without a base count apart', () => {
    const base = new Map([0, 1, 2, 3, 4, 5].map((f) => [f, h(f)])), now = new Map([0, 1, 2, 3, 4, 5, 6].map((f) => [f, h(f)]));
    now.set(1, h(99)); now.set(2, h(99)); now.set(5, h(99));
    expect(comparePrints(base, now)).toEqual({ runs: [[1, 2], [5, 5]], differ: 3, missing: 1 });
  });
});

describe('changes and flashes of a video', () => {
  const frame = (t: number, level: number, part = 1): Small => { const px = new Uint8Array(160 * 90).fill(20); px.fill(level, 0, Math.round(px.length * part)); return { label: String(t), t, px }; };
  const flashes = (hz: number, part = 1) => { const m = new FlashMeter(); for (let i = 0; i < 90; i++) m.add(frame(i / 30, Math.floor((i / 30) * hz * 2) % 2 ? 235 : 20, part)); return m.spans(); };
  test('five flashes a second fail, two do not', () => {
    expect(flashes(5).length).toBe(1);
    expect(flashes(5)[0]!.flashes).toBeGreaterThan(3);
    expect(flashes(2)).toEqual([]);
  });
  test('a small lamp that blinks is no flash of the picture', () => expect(flashes(5, 0.1)).toEqual([]));
  test('a slow fade is one change', () => {
    const m = new FlashMeter();
    for (let i = 0; i <= 60; i++) m.add(frame(i / 30, 20 + i * 3));
    expect(m.changes.length).toBe(1);
  });
  test('the box of a change is in picture px', () => {
    const a = frame(0, 20), b = frame(1, 20);
    b.px[2 * 160 + 3] = 200;
    expect(changeOf(a, b).box).toEqual([36, 24, 12, 12]);
    expect(changeOf(a, a)).toMatchObject({ mean: 0, box: null });
  });
});

test('privateLines finds machine paths and listed words in added lines only', () => {
  const diff = ['+++ b/docs/a.md', '-old line with Secret', ' context Secret', '+a line with SECRET in it', '+see D:' + '/work/pve', '+fine: a/b'].join('\n');
  const found = privateLines(diff, ['secret']);
  expect(found.length).toBe(2);
  expect(found[0]).toStartWith('docs/a.md: "secret"');
  expect(found[1]).toContain('/work/pve');
});

test('clean --kinds other takes what no kind and no keep names', () => {
  const dir = temp();
  for (const n of ['stills', 'render', 'chat', 'boards', 'swf-oracle', 'mine', 'refs']) mkdirSync(path.join(dir, 'out', n), { recursive: true });
  for (const n of ['thumbnail.png', 'covers2.png', 'loose.png']) writeFileSync(path.join(dir, 'out', n), 'x');
  const names = (keep: string[]) => cleanItems([dir], ['other'], Infinity, keep).map((i) => path.basename(i.path)).sort();
  expect(names([])).toEqual(['covers2.png', 'loose.png', 'mine', 'refs']);
  expect(names(['covers*.png', 'refs'])).toEqual(['loose.png', 'mine']);
});

test('removeTree leaves what a link or a hard link points to', () => {
  const dir = temp(), out = path.join(dir, 'outside'), tree = path.join(dir, 'tree');
  mkdirSync(out); mkdirSync(path.join(tree, 'a'), { recursive: true });
  writeFileSync(path.join(out, 'song.wav'), 'song');
  symlinkSync(out, path.join(tree, 'a/link'), 'junction');
  linkSync(path.join(out, 'song.wav'), path.join(tree, 'song.wav'));
  removeTree(tree);
  expect(existsSync(tree)).toBe(false);
  expect(existsSync(path.join(out, 'song.wav'))).toBe(true);
});

test('mergeRuns takes the median of each frame over the runs', () => {
  const run = (cpu: number[]): PerfResult => {
    const none = { median: 0, p90: 0, max: 0 };
    return { refreshMs: 16, rows: [{ clip: 'a', frames: cpu.length, cpu: none, interval: none, missed: 0, fps: 60, worst: [], detail: cpu.map((c, n) => ({ n, t: n / 60, cpu: c, interval: 16, missed: false })) }] };
  };
  const [row] = mergeRuns([run([1, 90]), run([2, 5]), run([50, 4])]);
  expect(row!.slowest).toEqual([{ t: 1 / 60, cpu: 5 }, { t: 0, cpu: 2 }]);
});

test('countUpTo counts the times at or before t', () => {
  expect([0, 1, 1.5, 2, 9].map((t) => countUpTo([1, 2, 2, 3], t))).toEqual([0, 1, 1, 3, 4]);
  expect(countUpTo([], 5)).toBe(0);
});
