// The settings of a mosaic (mosaic.ts), its palettes (retro.ts) and the params of its clip (mosaicscene.ts). The picture needs a browser.
import { describe, expect, test } from 'bun:test';
import { mosaicGrid, mosaicSettings, type MosaicLook } from '../src/mosaic';
import { mosaicClip } from '../src/mosaicscene';
import { RETRO, RETRO_MACHINES, type RetroMachine } from '../src/retro';

describe('the look of a mosaic', () => {
  test('a field of the look goes over the machine, and undefined does not', () => {
    const s = mosaicSettings({ machine: 'c64', dither: 'off', palette: undefined });
    expect([s.pixelSize, s.palette, s.dither, s.block]).toEqual([[12, 6], 'c64', 'off', [4, 8]]);
  });

  test('a machine with blocks takes a palette without a list when the blocks are off', () => {
    expect(() => mosaicSettings({ machine: 'zx', palette: 'snes' })).toThrow("block needs a list of colours, and 'snes' is none");
    expect(mosaicSettings({ machine: 'zx', palette: 'snes', block: null }).palette).toBe('snes');
  });

  test('cells that the edge cuts count', () => {
    expect([mosaicGrid([15, 15]), mosaicGrid([23, 23]), mosaicGrid([1, 1]), mosaicGrid([12, 6])]).toEqual([[128, 72], [84, 47], [1920, 1080], [160, 180]]);
  });

  test('values that are not allowed', () => {
    const bad: Record<string, unknown>[] = [
      { pixelSize: 0 }, { pixelSize: 129 }, { pixelSize: 3.5 }, { pixelSize: [4] }, { strength: -1 }, { strength: NaN }, { dither: 'random' }, { palette: 'toString' },
      { palette: ['#123456'] }, { palette: ['white', 'red'] }, { palette: Array(129).fill('#880099') }, { fit: 'fill' }, { alphaCutoff: 1.1 }, { pale: 1 },
      { machine: 'constructor' }, { block: [17, 8], palette: 'zx' }, { inks: 5 }, { gap: 2 }, { saturation: -1 },
    ];
    for (const b of bad) expect(() => mosaicSettings(b as MosaicLook), JSON.stringify(b)).toThrow('mosaic: ');
  });
});

test('every machine and every palette is a look that works', () => {
  for (const machine of Object.keys(RETRO_MACHINES) as RetroMachine[]) expect(() => mosaicSettings({ machine }), machine).not.toThrow();
  for (const [name, list] of Object.entries(RETRO)) {
    expect(() => mosaicSettings({ palette: list }), name).not.toThrow();
    expect(new Set(list).size, name).toBe(list.length);
  }
});

test('the params of a clip: those of the kit work, and a wrong name is an error', () => {
  const kit = { footage: 'take', pixelSize: 12, palette: 'jack', dither: 'jack', strength: 1, alphaCutoff: 0, fit: 'contain', pale: true, repeat: 'pingpong' };
  expect(mosaicClip(kit)).toEqual(kit as never);
  expect(() => mosaicClip({ footage: 'take', pixleSize: 5 })).toThrow("no param 'pixleSize'");
  expect(() => mosaicClip({})).toThrow('params.footage');
  expect(() => mosaicClip({ footage: 'take', repeat: 'back' })).toThrow('params.repeat');
  expect(() => mosaicClip({ footage: 'take', machine: 'psx' })).toThrow("no machine 'psx'");
});
