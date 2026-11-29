// Subset the igaku fonts to the characters the video draws.
//
//   bun projects/igaku/video/hb/subset.ts
//
// Characters: every char of user_input/lyrics.jp.txt and lyrics.en.txt, printable
// ASCII, full-width digits and Latin, half-width katakana (U+FF61..FF9F), the
// ideographic space, and every char of hb/charset.txt (append characters there
// and run again). The union is written to hb/charset.all.txt for reference.
//
// Source fonts (full, not committed) live in .scratch/igaku-hb/fonts/. Missing
// Noto fonts download from the google/fonts repository. Fusion Pixel (OFL) ships
// only in zip files: put fusion-pixel-12px-proportional-ja.ttf of the release
// fusion-pixel-font-12px-proportional-ttf (github.com/TakWolf/fusion-pixel-font)
// in that folder by hand. Output goes to
// video/assets/type/ with the variation tables and the kern, palt, vert, vrt2
// and liga features. Tools: fontTools from .scratch/tools/py
// (pip install --target .scratch/tools/py fonttools brotli).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const HERE = import.meta.dir;
const ROOT = resolve(HERE, '../../../..');
const PROJECT = resolve(HERE, '../..');
const SRC = join(ROOT, '.scratch/igaku-hb/fonts');
const OUT = join(PROJECT, 'video/assets/type');
const TMP = join(ROOT, '.scratch/tmp/t');
const GF = 'https://raw.githubusercontent.com/google/fonts/main/ofl';

const FONTS = [
  { src: 'NotoSansJP-wght.full.ttf', url: `${GF}/notosansjp/NotoSansJP%5Bwght%5D.ttf`, out: 'NotoSansJP-wght.ttf' },
  { src: 'NotoSerifJP-wght.full.ttf', url: `${GF}/notoserifjp/NotoSerifJP%5Bwght%5D.ttf`, out: 'NotoSerifJP-wght.ttf' },
  { src: 'fusion-pixel-12px-proportional-ja.ttf', url: undefined, out: 'FusionPixel12-ja.ttf' },
  { src: 'NotoSans-wght.full.ttf', url: `${GF}/notosans/NotoSans%5Bwdth,wght%5D.ttf`, out: 'NotoSans-wght.ttf' },
];

function charset(): string {
  const s = new Set<string>();
  const add = (text: string) => { for (const c of text) if (c.codePointAt(0)! >= 0x20) s.add(c); };
  const range = (a: number, b: number) => { for (let i = a; i <= b; i++) s.add(String.fromCodePoint(i)); };
  add(readFileSync(join(PROJECT, 'user_input/lyrics.jp.txt'), 'utf8'));
  add(readFileSync(join(PROJECT, 'user_input/lyrics.en.txt'), 'utf8'));
  add(readFileSync(join(HERE, 'charset.txt'), 'utf8'));
  // every string the scenes draw: all non-ASCII chars of the scene files
  const scenes = join(PROJECT, 'video/scenes');
  for (const f of readdirSync(scenes)) if (f.endsWith('.ts')) add(readFileSync(join(scenes, f), 'utf8').replace(/[\x00-\x7f]/g, ''));
  range(0x20, 0x7e);
  range(0xff10, 0xff19); range(0xff21, 0xff3a); range(0xff41, 0xff5a);
  range(0xff61, 0xff9f);
  s.add('\u3000');
  return [...s].sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!).join('');
}

async function main() {
  mkdirSync(SRC, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  mkdirSync(TMP, { recursive: true });
  const chars = charset();
  const textFile = join(HERE, 'charset.all.txt');
  await Bun.write(textFile, chars + '\n');
  console.log(`charset: ${[...chars].length} chars`);

  for (const f of FONTS) {
    const src = join(SRC, f.src);
    if (!existsSync(src)) {
      if (!f.url) throw new Error(`missing source font ${src} (see the head of this file)`);
      const r = await fetch(f.url);
      if (!r.ok) throw new Error(`download ${f.url}: ${r.status}`);
      await Bun.write(src, await r.arrayBuffer());
    }
    const out = join(OUT, f.out);
    const p = Bun.spawnSync([
      'python', '-m', 'fontTools.subset', src,
      `--text-file=${textFile}`, `--output-file=${out}`,
      '--layout-features=kern,palt,vert,vrt2,liga',
      '--no-hinting', '--notdef-outline', '--name-IDs=*', '--name-languages=*',
    ], {
      env: { ...process.env, PYTHONPATH: join(ROOT, '.scratch/tools/py'), TMP, TEMP: TMP, PIP_CACHE_DIR: join(ROOT, '.scratch/tmp/pip') },
      stdout: 'inherit', stderr: 'inherit',
    });
    if (p.exitCode !== 0) throw new Error(`pyftsubset failed for ${f.src}`);
    console.log(`${f.out}: ${(statSync(src).size / 1024).toFixed(0)} KB -> ${(statSync(out).size / 1024).toFixed(1)} KB`);
  }
}

await main();
