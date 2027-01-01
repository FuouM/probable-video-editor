// The colours of old machines, and the limits of their pictures, for `mosaic.ts`: data only.
//  - `RETRO`: fixed palettes by name: machines, monitors with one colour, and palettes of pixel artists.
//  - `RETRO_LEVELS`: machines that mix a colour from a few levels of red, green and blue.
//  - `RETRO_MACHINES`: a whole look by name: the size of a pixel on a 1920 x 1080 frame, the palette, the colours that one
//    block of pixels may hold, the dither and the screen.
// An analog machine has no exact sRGB colours: each list is one usual reading of them. Sources: C64 `Colodore` by Pepto
// (colodore.com). The other machines and the named artists: the lists of lospec.com. Made here: teletext (the 8 corners of
// RGB), `gameboy-pocket`, `amber`, `phosphor`, `mono`, `pocket`, `arcade`.
import type { MosaicLook } from './mosaic';

const hex = (list: string): readonly string[] => list.trim().split(/\s+/).map((c) => `#${c}`);

export const RETRO = {
  // computers
  c64: hex('000000 4a4a4a 7b7b7b b2b2b2 ffffff 813338 c46c71 553800 8e5029 edf171 a9ff9f 56ac4d 75cec8 706deb 2e2c9b 8e3c97'),
  zx: hex('000000 0000d8 0000ff d80000 ff0000 d800d8 ff00ff 00d800 00ff00 00d8d8 00ffff d8d800 ffff00 d8d8d8 ffffff'),
  cga: hex('000000 ff55ff 55ffff ffffff'),
  'cga-warm': hex('000000 55ff55 ff5555 ffff55'),
  ega: hex('000000 555555 aaaaaa ffffff 0000aa 5555ff 00aa00 55ff55 00aaaa 55ffff aa0000 ff5555 aa00aa ff55ff aa5500 ffff55'),
  apple2: hex('000000 515c16 843d52 ea7d27 514888 e85def f5b7c9 006752 00c82c 919191 c9d199 00a6f0 98dbc9 c8c1f7 ffffff'),
  msx: hex('000000 cacaca ffffff b75e51 d96459 fe877c cac15e ddce85 3ca042 40b64a 73ce7c 5955df 7e75f0 64daee b565b3'),
  mo5: hex('000000 bbbbbb ff0000 dd7777 eebb00 ffff00 dddd77 00ff00 77dd77 00ffff bbffff ffffff ff00ff dd77ee 0000ff 7777dd'),
  teletext: hex('000000 ff0000 00ff00 ffff00 0000ff ff00ff 00ffff ffffff'),
  // consoles
  gameboy: hex('081820 346856 88c070 e0f8d0'),
  'gameboy-pocket': hex('000000 555555 aaaaaa ffffff'),
  'virtual-boy': hex('000000 550000 a40000 ef0000'),
  nes: hex(`000000 fcfcfc f8f8f8 bcbcbc 7c7c7c a4e4fc 3cbcfc 0078f8 0000fc b8b8f8 6888fc 0058f8 0000bc d8b8f8 9878f8 6844fc 4428bc f8b8f8 f878f8
    d800cc 940084 f8a4c0 f85898 e40058 a80020 f0d0b0 f87858 f83800 a81000 fce0a8 fca044 e45c10 881400 f8d878 f8b800 ac7c00 503000 d8f878 b8f818
    00b800 007800 b8f8b8 58d854 00a800 006800 b8f8d8 58f898 00a844 005800 00fcfc 00e8d8 008888 004058 f8d8f8 787878`),
  atari2600: hex('000000 404040 6c6c6c 909090 b0b0b0 c8c8c8 dcdcdc ececec 444400 646410 848424 a0a034 b8b840 d0d050 e8e85c fcfc68 702800 844414 985c28 ac783c bc8c4c cca05c dcb468 e8cc7c 841800 983418 ac5030 c06848 d0805c e09470 eca880 fcbc94 880000 9c2020 b03c3c c05858 d07070 e08888 eca0a0 fcb4b4 78005c 8c2074 a03c88 b0589c c070b0 d084c0 dc9cd0 ecb0e0 480078 602090 783ca4 8c58b8 a070cc b484dc c49cec d4b0fc 140084 302098 4c3cac 6858c0 7c70d0 9488e0 a8a0ec bcb4fc 000088 1c209c 3840b0 505cc0 6874d0 7c8ce0 90a4ec a4b8fc 00187c 1c3890 3854a8 5070bc 6888cc 7c9cdc 90b4ec a4c8fc 002c5c 1c4c78 386890 5084ac 689cc0 7cb4d4 90cce8 a4e0fc 00402c 1c5c48 387c64 509c80 68b494 7cd0ac 90e4c0 a4fcd4 003c00 205c20 407c40 5c9c5c 74b474 8cd08c a4e4a4 b8fcb8 143800 345c1c 507c38 6c9850 84b468 9ccc7c b4e490 c8fca4 2c3000 4c501c 687034 848c4c 9ca864 b4c078 ccd488 e0ec9c 442800 644818 846830 a08444 b89c58 d0b46c fce08c'),
  // monitors with one colour
  amber: hex('140800 6e3200 c86a00 ffb428'),
  phosphor: hex('001a08 00601c 12b43c 7dff8a'),
  mac: hex('000000 ffffff'),
  // fantasy consoles and pixel artists
  pico8: hex('000000 1d2b53 7e2553 008751 ab5236 5f574f c2c3c7 fff1e8 ff004d ffa300 ffec27 00e436 29adff 83769c ff77a8 ffccaa'),
  sweetie16: hex('1a1c2c 5d275d b13e53 ef7d57 ffcd75 a7f070 38b764 257179 29366f 3b5dc9 41a6f6 73eff7 f4f4f4 94b0c2 566c86 333c57'),
  db16: hex('140c1c 442434 30346d 4e4a4e 854c30 346524 d04648 757161 597dce d27d2c 8595a1 6daa2c d2aa99 6dc2ca dad45e deeed6'),
  db32: hex(`000000 222034 45283c 663931 8f563b df7126 d9a066 eec39a fbf236 99e550 6abe30 37946e 4b692f 524b24 323c39 3f3f74 306082 5b6ee1 639bff
    5fcde4 cbdbfc ffffff 9badb7 847e87 696a6a 595652 76428a ac3232 d95763 d77bba 8f974a 8a6f30`),
  endesga32: hex(`be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db
    2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569`),
  resurrect64: hex(`2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617
    f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984
    b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099
    831c5d c32454 f04f78 f68181 fca790 fdcbb0`),
  oil6: hex('fbf5ef f2d3ab c69fa5 8b6d9c 494d7e 272744'),
  'ice-cream': hex('7c3f58 eb6b6f f9a875 fff6d3'),
  kirokaze: hex('332c50 46878f 94e344 e2f3e4'),
  mono: hex('111111 606060 aeaeae f8f8f8'),
  pocket: hex('132f28 376748 8caa49 e4ef9e'),
  arcade: hex('1a1531 482878 2254a4 1699c6 52edd3 71c740 26704c b82562 fa492e ff922e ffe240 ffc38a ed85ba 9e98b5 fff5d9 ffffff'),
} as const;

/** The screens with one colour: only the lightness of the picture counts, from the darkest to the lightest of the list. */
export const RETRO_TONES: readonly string[] = ['gameboy', 'gameboy-pocket', 'virtual-boy', 'amber', 'phosphor', 'mac'];

/** How many levels of red, green and blue the machine has. All their mixes are its colours. */
export const RETRO_LEVELS = {
  /** 27 colours. */
  cpc: [3, 3, 3],
  /** 64 colours. */
  'master-system': [4, 4, 4],
  /** 512 colours: also the PC Engine and the Atari ST. */
  'mega-drive': [8, 8, 8],
  /** 256 colours: fewer blues. */
  msx2: [8, 8, 4],
  /** The 216 colours that were safe on every screen of the early web. */
  web: [6, 6, 6],
  /** 4096 colours. */
  amiga: [16, 16, 16],
  /** 32768 colours: also the Game Boy Color, the Game Boy Advance and the PlayStation. */
  snes: [32, 32, 32],
} as const;

/** The picture of a machine on a 1920 x 1080 frame. The pixels are whole px, so the grid is close to the real one, and wider for 16:9. */
export const RETRO_MACHINES = {
  /** 240 x 135 pixels, 4 greens and the gaps of the LCD. */
  gameboy: { pixelSize: 8, palette: 'gameboy', dither: 'bayer4', gap: 0.35 },
  'gameboy-pocket': { pixelSize: 8, palette: 'gameboy-pocket', dither: 'bayer4', gap: 0.25 },
  'virtual-boy': { pixelSize: 5, palette: 'virtual-boy', dither: 'bayer4', contrast: 1.25, scan: 0.25 },
  /** 4 colours for each block of 16 x 16 pixels. */
  nes: { pixelSize: 5, palette: 'nes', dither: 'bayer2', block: [16, 16], inks: 4, scan: 0.2 },
  'master-system': { pixelSize: 5, palette: 'master-system', dither: 'bayer2', scan: 0.2 },
  'mega-drive': { pixelSize: 5, palette: 'mega-drive', dither: 'checker', scan: 0.2 },
  snes: { pixelSize: 5, palette: 'snes', dither: 'bayer2', scan: 0.2 },
  atari2600: { pixelSize: [12, 6], palette: 'atari2600', dither: 'off', scan: 0.25 },
  /** Multicolour mode: wide pixels, 4 colours for each block of 4 x 8. */
  c64: { pixelSize: [12, 6], palette: 'c64', dither: 'bayer4', block: [4, 8], inks: 4, scan: 0.2 },
  /** The attribute clash: 2 colours for each block of 8 x 8. */
  zx: { pixelSize: 6, palette: 'zx', dither: 'bayer4', block: [8, 8], inks: 2, saturation: 1.3 },
  /** 2 colours for each run of 8 pixels. */
  msx: { pixelSize: 6, palette: 'msx', dither: 'bayer4', block: [8, 1], inks: 2, saturation: 1.3 },
  mo5: { pixelSize: 6, palette: 'mo5', dither: 'bayer4', block: [8, 1], inks: 2 },
  cpc: { pixelSize: [12, 6], palette: 'cpc', dither: 'bayer4' },
  cga: { pixelSize: 6, palette: 'cga', dither: 'bayer4' },
  ega: { pixelSize: 6, palette: 'ega', dither: 'bayer4' },
  apple2: { pixelSize: [14, 6], palette: 'apple2', dither: 'bayer4', scan: 0.2 },
  amiga: { pixelSize: 5, palette: 'amiga', dither: 'bayer4' },
  msx2: { pixelSize: 5, palette: 'msx2', dither: 'bayer4' },
  /** Blocks of 2 x 3 in one colour over another. */
  teletext: { pixelSize: [12, 15], palette: 'teletext', dither: 'off', block: [2, 3], inks: 2, saturation: 1.6, contrast: 1.2 },
  mac: { pixelSize: 3, palette: 'mac', dither: 'bayer8' },
  web: { pixelSize: 3, palette: 'web', dither: 'bayer4' },
  amber: { pixelSize: 4, palette: 'amber', dither: 'bayer4', scan: 0.45 },
  phosphor: { pixelSize: 4, palette: 'phosphor', dither: 'bayer4', scan: 0.45 },
  pico8: { pixelSize: 8, palette: 'pico8', dither: 'bayer4' },
} as const satisfies Record<string, MosaicLook>;

export type RetroPalette = keyof typeof RETRO | keyof typeof RETRO_LEVELS;
export type RetroMachine = keyof typeof RETRO_MACHINES;
