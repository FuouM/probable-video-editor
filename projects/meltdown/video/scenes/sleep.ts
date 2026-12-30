// The version "Sleep" of the video (treatment.md). One scene serves all clips. Each part of the song has a file with its
// shots, in the order below.
import type * as THREE from 'three';
import { BAPTISM } from './_sleep-baptism';
import { CITY } from './_sleep-city';
import { CUP } from './_sleep-cup';
import { DRIFT } from './_sleep-drift';
import { FALL } from './_sleep-fall';
import { HOME } from './_sleep-home';
import { HOUSE } from './_sleep-house';
import { Kit } from './_sleep-kit';
import { LAMP, warmLamp } from './_sleep-lamp';
import { NOISE } from './_sleep-noise';
import { ONE } from './_sleep-one';
import { RUN } from './_sleep-run';
import { WORLD } from './_sleep-world';
import { LANE } from './_sleep-lane';
import { PLAYED } from './_sleep-piano';
import { QUIET } from './_sleep-quiet';
import { SHORE } from './_sleep-shore';
import { STAIRS } from './_sleep-stairs';
import { SINK } from './_sleep-sink';
import { SKY } from './_sleep-sky';
import { ShelfZoom } from './_sleep-shelf-zoom';
import { Stage, type Part } from './_sleep-stage';
import { AWAY, FAR, Wall } from './_sleep-wall';
import { WHITE } from './_sleep-white';
import { INSIDE, LEAVES, Zoom } from './_sleep-zoom';
import type { Shot } from './_show';

/** The parts after verse 1. */
const PARTS: readonly Part[] = [LANE, SINK, BAPTISM, SHORE, STAIRS, WHITE, FALL, DRIFT, NOISE, QUIET, RUN, ONE, WORLD, HOME];

export default class Sleep extends Stage {
  protected override shots: readonly Shot<Kit>[] = [...SKY, ...HOUSE, ...FAR, ...PLAYED, ...CITY, ...CUP, ...LAMP, ...PARTS.flatMap((p) => p.shots)].sort((a, b) => Number(a.at) - Number(b.at));
  protected override rehearsal = [43.77, 48.43, 54.2, 74.83, 76, 93.5, 96.07, 103.47, 274.17, 276, 284.03];
  protected override kit() {
    const k = new Kit(this.font, this.ctx.lyrics.lines), { start, end } = this.ctx; if (start < 49 && end > 43) { warmLamp(k); this.shelf = new ShelfZoom(this.ctx, k); } if (start < INSIDE && end > LEAVES) this.zoom = new Zoom(this.ctx, k);
    for (const p of PARTS) if (start < p.to && end > p.from) { p.warm?.(k, this.ctx); this.mine.push(p); } return k;
  }
  private mine: Part[] = [];
  private wall: Wall | null = null;
  private zoom: Zoom | null = null;
  private shelf: ShelfZoom | null = null;
  override async init() { await super.init(); if (this.ctx.start < 22 && this.ctx.end > AWAY) this.wall = new Wall(this.ctx); }
  protected override picture(k: Kit): THREE.Texture { return k.zoom && this.zoom ? this.zoom.look(k.zoom) : k.shelf && this.shelf ? this.shelf.look(k.shelf) : k.wall && this.wall ? this.wall.over(this.sheet(k), k.wall, k.a) : super.picture(k); }
  override dispose() { for (const p of this.mine) p.dispose?.(); this.wall?.dispose(); this.zoom?.dispose(); this.shelf?.dispose(); super.dispose(); }
}
