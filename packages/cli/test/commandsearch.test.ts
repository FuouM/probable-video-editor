import { expect, test } from 'bun:test';
import path from 'node:path';

const MAIN = path.join(import.meta.dir, '../src/main.ts');
async function pve(...args: string[]) {
  const p = Bun.spawn([process.execPath, MAIN, ...args], { stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { out, err, code };
}

// jobs that agents did with scripts of their own, in the words that they would use: [words, command, option]
const JOBS: [string, string, string?][] = [
  ['crop image', 'still', 'crop'],
  ['zoom into a part of a frame', 'still', 'crop'],
  ['compare two images', 'diff'],
  ['image diff', 'diff'],
  ['montage of stills', 'still', 'sheet'],
  ['make a grid of stills', 'still', 'sheet'],
  ['montage of existing images', 'sheet'],
  ['side by side', 'sheet'],
  ['stitch png files together', 'sheet'],
  ['before and after', 'still', 'pair'],
  ['run tests', 'gate'],
  ['type check', 'gate'],
  ['when is a word sung', 'at'],
  ['wait for a render', 'wait'],
  ['screenshot of a frame', 'still'],
  ['extract frames from a video', 'frames'],
  ['count draw calls', 'perf', 'draws'],
  ['git commit my files', 'commit', 'files'],
];

test('help finds the command for a job in plain words', async () => {
  const got = await Promise.all(JOBS.map(async ([q, name, option]) => {
    const { out } = await pve('help', ...q.split(' '));
    const top = out.split(/^(?=pve )/m).find((h) => h.startsWith(`pve ${name}:`));
    return [q, top ? (!option || top.includes(`--${option}:`) ? 'found' : `no --${option} in: ${top}`) : `no ${name} in: ${out}`];
  }));
  expect(got).toEqual(JOBS.map(([q]) => [q, 'found']));
}, 30_000);

test('help of a command with a subcommand is its help, and words that fit nothing fail', async () => {
  const [sub, none] = await Promise.all([pve('help', 'scene', 'new'), pve('help', 'quantum', 'banana')]);
  expect(sub.out).toContain('usage: pve scene new <name>');
  expect(none.code).toBe(2);
  expect(none.err).toContain('no command fits');
}, 30_000);

test('api names the command for a job on frames, and stays quiet for scene code', async () => {
  const [crop, ease] = await Promise.all([pve('api', 'crop image'), pve('api', 'ease out')]);
  expect(crop.out).toMatch(/^pve \w+:[\s\S]*--crop:/);
  expect(ease.out).not.toContain('commands of pve');
}, 30_000);
