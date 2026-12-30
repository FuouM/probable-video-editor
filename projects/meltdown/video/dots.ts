// What `pve dots -p meltdown` has to know of "Sleep": where its page is, its letters, its figures and its words. The guide is PIXEL-ART.md.
import type { DotPick, DotVideo } from '@pve/engine/dotvideo';
import font from './dots-font.json';
import * as cast from './scenes/_cast';
import { Hand } from './scenes/_hand';
import { struck } from './scenes/_midi';
import { ACTS as PEOPLE_ACTS, resident, type ActName as PersonAct } from './scenes/_people';
import type { PixelPose } from './scenes/_pixel-rin';
import { ACTS as RIN_ACTS, type ActName as RinAct } from './scenes/_pixel-rin-acts';
import { FIGURES, SPACES, type Kit } from './scenes/_sleep-kit';

const SIDE = ['front', 'right', 'right', 'right', 'back', 'left', 'left', 'left'] as const;
const wayOf = (o: DotPick) => ({ way: o.way as PixelPose['way'] });

export default {
  page(scene) {
    const { k } = scene as unknown as { k: Kit };
    return { page: k.page, gpu: !!(k.wall || k.zoom || k.shelf || k.over) };
  },
  anywhere: true,
  fps: 60,
  font: font as unknown as DotVideo['font'],
  blank(t) { const p = new Hand(); p.t = t; return p; },
  things: {
    bench: () => cast.bench(), lampPost: () => cast.lampPost(), table: () => cast.table(), crates: () => cast.crates(),
    ...Object.fromEntries((Object.keys(RIN_ACTS) as RinAct[]).flatMap((a) => [[`rin.${a}`, (o: DotPick) => cast.rinDoes(a, wayOf(o))], [`other.${a}`, (o: DotPick) => cast.otherDoes(a, wayOf(o))]])),
    ...Object.fromEntries((Object.keys(PEOPLE_ACTS) as PersonAct[]).map((a) => [`person.${a}`, (o: DotPick) => cast.one(resident(o.seed), a, SIDE[o.way] === 'front' ? {} : { way: SIDE[o.way] } as never)])),
  },
  depth: SPACES,
  figures: FIGURES,
  pops: {
    methods: ['blob'],
    helpers: /^_hand\.ts$/,
    words: /^(_sleep-type|_sleep-dusk-fx)\.ts| (put|note|cloudKana|letter|written)$/,
    hits: (from, to) => (['kick', 'snare', 'crash'] as const).flatMap((d) => struck(d, from, to)),
  },
} satisfies DotVideo<Hand>;
