// `pve dots` on a video that says nothing about itself: the page is in a field of the scene. It runs as a command, because it puts a stand-in for the page
// into its process.
import { afterAll, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodePng } from '../src/png';
import { makeProject, VIDEO } from './fixture';

// the path as this system writes it: on Windows, Bun loads a module a second time for a path with other slashes, and `DotPage` is then not the same class
const engine = (module: string) => JSON.stringify(path.join(import.meta.dir, '../../engine/src', `${module}.ts`));
const scene = `import { DotPage } from ${engine('dotpage')};
import { FSPass } from ${engine('gl')};
import { Scene } from ${engine('scene')};
export const post = (p, x, y) => { p.rect(x, y - 3, 2, 4, '#ff0000'); };
export default class Verse extends Scene {
  pass = new FSPass('void main() { fragColor = vec4(1.0); }', {});
  page = new DotPage(8, 4);
  render(f, out) {
    this.page.fill('#000000');
    this.page.dot(Math.floor(f.lt * 10), 1, '#ffffff');
    if (Math.abs(f.lt - 0.5) < 0.001) this.page.rect(0, 0, 8, 4, '#0000ff');
    this.pass.render(this.ctx.renderer, out);
  }
}
`;
const p = makeProject({ ...VIDEO, clips: [{ id: 'verse', at: 0, scene: 'verse' }] }, { verse: scene });
afterAll(() => p.cleanup());
const dots = (...args: string[]) => {
  const r = Bun.spawnSync(['bun', path.join(import.meta.dir, '../src/main.ts'), 'dots', '-p', p.dir, ...args]);
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
};

test('a page as signs, a range in numbers, and a thing alone', () => {
  expect(dots('0.25', '--tones').out).toContain('0:00.250  8 x 4 dots');
  const { out } = dots('0.4..0.6', '--changes');
  expect(out).toContain('13 pictures');
  expect(out).toContain('0:00.500 32');
  expect(dots('verse#post', '--ascii', '--plain').out).toContain('verse#post  2 x 4 dots\noo\noo\noo\noo\n');
}, 20_000);

test('a sheet, with its times as text, because the video has no letters', () => {
  const png = path.join(p.dir, 'sheet.png'), { out } = dots('0', '0:01', '--zoom', '2', '--columns', '2', '--out', png);
  expect(out).toContain('on the sheet, row by row: 0:00.000   0:01.000');
  const s = decodePng(readFileSync(png));
  expect([s.width, s.height]).toEqual([2 * (16 + 4) + 4, 20 + 8 + 8]);
}, 20_000);

test('what cannot be drawn says why', () => {
  expect(dots('nothing').err).toContain('no thing with the name nothing');
  expect(dots('0.25', '--crop', '4,0,8,4').err).toContain('is not inside 8 x 4');
  writeFileSync(path.join(p.dir, 'video/scenes/verse.ts'), scene.replace('page = new DotPage(8, 4);', 'get page() { return new DotPage(8, 4); }'));
  expect(dots('0.25').err).toContain("the scene of clip 'verse' has no page of dots in a field");
}, 20_000);
