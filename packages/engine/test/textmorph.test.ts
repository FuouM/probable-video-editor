import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Hb, type GlyphBatch, type GlyphOpts, type HbFont } from '../src/hbtext.ts';
import { addMorph, matchText, type AddMorphOpts } from '../src/textmorph.ts';
import { addSet, setType } from '../src/typeset.ts';

const ROOT = path.join(import.meta.dir, '../../..');
let jp: HbFont;

beforeAll(async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync(path.join(ROOT, 'app/public/hb/pve-hb.wasm')), {});
  const e = instance.exports as unknown as ConstructorParameters<typeof Hb>[0];
  e._initialize();
  jp = new Hb(e).open(new Uint8Array(readFileSync(path.join(ROOT, 'projects/igaku/video/assets/type/NotoSansJP-wght.ttf'))));
});

const set = (t: string) => setType(jp, t, { size: 100, rules: true, align: 'center' });
const pairs = (a: string, b: string, o?: { cross?: boolean }) => {
  const m = matchText(set(a), set(b), o), s = (l: readonly { ch: string }[]) => l.map((g) => g.ch).join('');
  return { kept: m.kept.map(([p, q]) => `${p.ch}${p.k}>${q.k}`), gone: s(m.gone), fresh: s(m.fresh) };
};

describe('matchText', () => {
  it('keeps the start of a line that goes on', () => {
    const r = pairs('生き延びてしまった', '生き延びてしまったんだ!!');
    expect(r.kept).toEqual([...'生き延びてしまった'].map((c, i) => `${c}${i}>${i}`));
    expect([r.gone, r.fresh]).toEqual(['', 'んだ!!']);
  });
  it('keeps the common end, and the order', () => {
    const r = pairs('カオが→鈍器になっちゃうヨ', '足が→タガメになっちゃうヨ');
    expect(r.kept.map((k) => k[0]).join('')).toBe('が→になっちゃうヨ');
    expect([r.gone, r.fresh]).toEqual(['カオ鈍器', '足タガメ']);
  });
  it('takes a run that goes on before single characters', () => {
    expect(pairs('なああに', 'なに').kept).toEqual(['な0>0', 'に3>1']);
    expect(pairs('いたいた', 'いた', { cross: false }).kept.map((k) => k.slice(1))).toEqual(['0>0', '1>1']);
  });
  it('gives a left over character the nearest one of its kind, unless it may not cross', () => {
    expect(pairs('愛に生', '生に愛').kept).toHaveLength(3);
    expect(pairs('愛に生', '生に愛', { cross: false }).kept).toHaveLength(1);
  });
  it('takes lines with nothing in common, and an empty one', () => {
    expect(pairs('割った', '足')).toEqual({ kept: [], gone: '割った', fresh: '足' });
    expect(pairs('', '足')).toEqual({ kept: [], gone: '', fresh: '足' });
  });
});

describe('addMorph', () => {
  type Added = GlyphOpts & { gid: number };
  const rec = () => {
    const added: Added[] = [];
    return { added, batch: { atlas: { ref: (_: HbFont, gid: number) => ({ loc: 0, gid }) }, add: (r: { gid: number }, o: GlyphOpts) => added.push({ ...o, gid: r.gid }) } as unknown as GlyphBatch };
  };
  const at = { from: [900, 300], to: [960, 500], color: [1, 1, 1] } as const;
  const run = (p: AddMorphOpts['p'], o: Partial<AddMorphOpts> = {}) => {
    const r = rec();
    addMorph(r.batch, matchText(set('壊れて泣いてる'), set('泣いて診たんだよ')), { ...at, color: [1, 1, 1], p, ...o });
    return r.added;
  };
  const shown = (l: Added[]) => l.filter((g) => (g.alpha ?? 1) > 0).map((g) => [g.gid, g.x, g.y, g.size].map((v) => +v.toFixed(3)).join()).sort();
  const plain = (t: string, [x, y]: readonly [number, number]) => {
    const r = rec();
    addSet(r.batch, set(t), { x, y, color: [1, 1, 1] });
    return shown(r.added);
  };
  it('is the old text at 0 and the new text at 1, sharp', () => {
    for (const [p, t, xy] of [[0, '壊れて泣いてる', at.from], [1, '泣いて診たんだよ', at.to]] as const) {
      expect(shown(run(p))).toEqual(plain(t, xy));
      expect(run(p).every((g) => !g.blur && (g.alpha ?? 1) === 1)).toBe(true);
    }
  });
  it('moves the shared characters sharp, and the others out of focus', () => {
    const half = run(0.5);
    expect(half.filter((g) => !g.blur)).toHaveLength(3);
    expect(half.filter((g) => g.blur)).toHaveLength(4 + 5);
    expect(run(0.5, { soften: 0 }).every((g) => !g.blur)).toBe(true);
  });
  it('can move one character at a time', () => {
    // the first character has come, the others have not left: the old ones alone go with the first
    const l = run((g) => (g.k === 0 ? 1 : 0), { out: 0 }), old = plain('壊れて泣いてる', at.from), got = shown(l);
    expect(got.filter((g) => old.includes(g))).toHaveLength(6);
    expect(got.filter((g) => plain('泣いて診たんだよ', at.to).includes(g))).toHaveLength(1);
  });
  it('mixes the colours of the shared characters', () => {
    expect(run(0.5, { fromColor: [0, 0, 1], color: [1, 0, 0] }).find((g) => !g.blur)!.color).toEqual([0.5, 0, 0.5]);
  });
});
