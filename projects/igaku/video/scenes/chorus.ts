// Plates 3 and 6 · Chorus 1 (46.931 .. 69.526) and Chorus 2 (93.520 .. 116.112) (treatment v8). `params.set` is 1 or 2.
//
// Chorus 1: evolutionary genetics. The smoothing medicine makes her branch into variants.
//   カオが→鈍器     Teto-Donki: her drills are hammer heads; a 3D hammer drives one nail a beat, the camera travels
//                   along the plank
//   偽が→権利       Teto-Nise, the counterfeit, takes the certificate; a 3D stamp approves one 権利書 a beat on a belt
//   無くなってほしい煩悩が   whack-a-mole in 3D: the hammer hits one 煩悩 mole a beat (seven), the camera travels on
//   ドウヤラ                 the eighth hole is empty; a mole looks out behind the hammer
//   生き延びてしまった      3D BREAK 1: the camera leaves its track, a new low place on each beat; the moles come
//                            back, the hammer bounces off one, and on んだ!! they grow and break the cabinet
//   足が→タガメ     she falls into a game lab (after Jetpack Joyride) and sprints: her legs change with each bar; far
//                   room, corridor, props, Teto roombas, zappers, a near layer; 嘘 missiles hit the roombas on the snares
//   嘘が→動機       嘘 coins at her chest; the coin counter turns from 嘘 to 動機
//   疑ってほしい本能を      she runs at the camera and looks at us; the lab goes away down the corridor behind her;
//                            嘘 missiles hit the floor beside her on the snares
//   本心だと思った   3D BREAK 2: the corridor is 3D, its windows break, the clones of the far room run after her; on
//                   んだ!! the picture goes into her screaming mouth
//   クチョォ        the frame is squashed flat
//
// Chorus 2: Teto wins.
//   カオ→鈍器 .. 生き延びてしまったんだ!!   the versus screen (`_versus.ts`): a fighting game that Dr. Kidori plays
//                            through the HUD. Her headbutt K.O. goes to review, the judges give the copy the rights,
//                            and in round 108 she goes down and stands up at 1 HP
//   音が→機能       her coil unspools into a sine: y = 機能(t)
//   人が→偽りに集まる      the crowd walks to a giant 偽; she stands alone
//   塞がってしまえよ耳      she covers her ears; the chat and its waves do not get through
//   114.8           the accident: a variant bumps the lever, the belt reverses, Dr. Kidori's own cartridge goes into
//                   the Black Box on クチョォ
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { dialUp } from '@pve/engine/jpeg';
import { clamp01 } from '@pve/engine/util';
import { Plate, hold } from './_print2d';
import { rig } from './_rig3d';
import { backOut, prebuildTwos, pulse } from './_kit';
import { BEAT, barAt, slot } from './_time';
import { DRAWER, GENERA, express, variantAt } from './_cast';
import { Lines3D } from './_lines3d';
import { deeds, drillFlood, moles, nails, runAtUs, type One } from './_chorus1';
import { gameLab } from './_gamelab';
import { coil, coilAt, curtain, ears, idol, type Two } from './_chorus2';
import { versus, vsCrowd, vsJpeg, vsWarm } from './_versus';

/** Chorus 1: the genus of each bar, by the bar index of `slot` (counted from 0, so 33 is b34, the first bar of the
 *  chorus). The bars of the 3D break have none. */
const BARS: Record<number, string> = {
  33: 'donki', 34: 'syringe', 35: 'nise', 36: 'copy', 37: 'horn', 38: 'bonnou', 41: 'tagame', 42: 'tagame', 43: 'blade', 44: 'scissor', 45: 'plug', 46: 'wing',
};

export default class Chorus extends Plate {
  private set = 1;
  /** The 3D world of chorus 1 (set 1 only). */
  private lines!: Lines3D;

  protected override async setup() {
    const r = await rig(this.ctx);
    this.set = Number(this.ctx.params?.set ?? 1);
    if (this.set !== 1) return this.prebuild();
    this.lines = new Lines3D(r, this.L[25]!.start, this.L[26]!.start, this.ctx.end);
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    if (this.set === 1) this.one(c, t, out);
    else this.two(c, t, out);
    return NO_FILM_POST;
  }

  // ====================== chorus 1 ======================

  private one(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget) {
    const L = this.L, a = this.ctx.audio, th = hold(t, 24);
    const k = pulse(a, 'kick', th, 6, 0.4);

    // the variant of this bar, and its sub-variant of this beat
    const sl = slot(a, t, 1), genus = BARS[sl.i] ?? 'bonnou', beat = Math.max(0, Math.min(3, Math.floor(sl.u * 4)));
    const snap = clamp01(k * 1.2);
    const curGenes = variantAt(genus, beat);
    const mut = express(curGenes, { turn: th * 2 + k, snap });
    const vname = `${String(sl.i - 32).padStart(2, '0')}.${beat + 1} // Teto-${GENERA[genus]!.name}`;

    const o: One = { c, t, th, a, L, lyrics: this.ctx.lyrics, snap, curGenes, mut, vname, lines: this.lines };
    // the 3D picture under the sheet (the tool lines)
    let under: THREE.Texture | null = null;

    if (t < L[18]!.start) under = nails(o);
    else if (t < L[19]!.start) under = deeds(o);
    else if (t < L[23]!.start) under = moles(o);
    else if (t < L[25]!.start) gameLab(o);
    else if (t < L[26]!.start) under = runAtUs(o);
    else if (t < L[29]!.start) under = drillFlood(o);
    // クチョォ (from L[29]) is the transition `over_drills` over a blank sheet
    // the dial-up: the two notes of bar 35 beat 4 and of bar 43 beat 4. Under the second pair her own legs take over
    // from the spider legs (`_gamelab.ts`). Bar 47 beat 3 holds at the worst JPEG, and beat 4 tapers back
    const jpeg = dialUp(th, BEAT, [barAt(a, 34), barAt(a, 42)], barAt(a, 46));
    this.p.print(out, t, { ...(under ? { under } : {}), jpeg });
  }

  // ====================== chorus 2 ======================

  /**
   * Get the crowd of the versus screen (the portraits and the copies) ready at load, for each frame of the output grid
   * (`frameT`): solve their steadied draw layers ahead, and build as many GPU figures as two frames in a row hold (the
   * held ones of the frame before and the new ones of this frame). Playback then builds each crowd figure without the
   * steady's 4 rig solves, and no frame makes new figures.
   */
  private prebuild() {
    const L = this.L, start = this.ctx.start, g = document.createElement('canvas').getContext('2d')!;
    const times = [start];
    for (let k = Math.ceil(start * 30); k / 30 < L[46]!.start; k++) if (k / 30 > start) times.push(k / 30);
    let before = new Set<string>(), most = 0;
    for (const t of times) {
      const crowd = vsCrowd(this.ctx.audio, L, this.ctx.lyrics, t);
      const keys = new Set(crowd.map((f) => prebuildTwos(g, f.slot, f.tag, t, f.draw, f.phase, f.fps)));
      most = Math.max(most, new Set([...before, ...keys]).size);
      before = keys;
    }
    DRAWER.gl.reserve(this.p, most);
    // draw each kind of figure once and composite it, so its GPU programs compile now; then clear the sheet
    const p = this.p, gpu = p.gpu;
    p.gpu = true;
    vsWarm(p.begin(), this.ctx.audio, start);
    p.sync();
    p.begin();
    p.gpu = gpu;
  }

  private two(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget) {
    const L = this.L, a = this.ctx.audio, th = hold(t, 24);
    const k = pulse(a, 'kick', th, 6, 0.4);
    const o: Two = { c, t, th, k, a, L, lyrics: this.ctx.lyrics, end: this.ctx.end };

    const tw = coilAt(a);
    if (t < tw) {
      versus(o);
      // the snare fill of bar 74 beat 4: the curtain closes on her victory pose from both sides, a quarter on each
      // 16th
      const q = (t - (tw - BEAT)) / (BEAT / 4), i = Math.floor(q);
      if (q >= 0) curtain(c, Math.min(1, (i + backOut((q - i) / 0.35)) / 4), t);
      // bar 72 beat 3: the JPEG and the taper
      this.p.print(out, t, { jpeg: vsJpeg(a, L, t) });
      return;
    }
    // the dial-up notes of bar 76 beat 4 (user count): the coil comes in as a JPEG on a slow line
    const jpeg = dialUp(th, BEAT, [barAt(a, 75)]);
    if (t < L[47]!.start) coil(o);
    else if (t < L[48]!.start) {
      idol(o);
      this.p.print(out, t, { ground: 'ink', jpeg });
      return;
    } else ears(o);
    this.p.print(out, t, { jpeg });
  }
}
