// The paints that the lit boards share (`lit-board.ts`, `kit-train-board.ts`, `kit-fish-board.ts`). Each call paints a new cell of the atlas.
import type { Face, LitAtlas } from '@pve/engine/lit';

export const grassPaint = (A: LitAtlas): Face => ({ cell: A.paint(16, 16, (p) => { p.fill('#2f5a2a'); p.speckle('#3d6e33', 0.25, 7); p.speckle('#244a22', 0.2, 9); }) });
export const concretePaint = (A: LitAtlas): Face => ({ cell: A.paint(16, 16, (p) => { p.fill('#8a8a86'); p.speckle('#7a7a76', 0.3, 3); p.rect(0, 0, 16, 1, '#6c6c68'); }) });
export const woodPaint = (A: LitAtlas): Face => ({ cell: A.paint(8, 8, (p) => { p.fill('#7a5232'); p.rect(0, 3, 8, 1, '#5e3e24'); }) });
