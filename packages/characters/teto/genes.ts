// The genes of Teto's variants. A variant is a set of genes: what her drills became, how large, which legs, which eyes
// and mouth, which mark. `express` turns genes into fields of a `TetoPose` (`character.ts`): the face, and the gene
// data `geneHair`, `geneLegs`, `geneStamp` that `variantPart` (`variant.ts`) draws.
//   genera      a genus (`GENERA`), and four sub-variants of it, each one step further (`variantAt`)
//   wild type   Teto as she is (`WILD`)
//   stamp       `paintStamp2d`: the picture of the 偽 stamp
//   shapes      the numbers that the GPU geometry (`genesgl.ts`) reads: the root of a hair gene (`GENE_ROOT`,
//               `geneSwing`), its cords (`spikePts`, `ribbonPts`, `plugPts`), the legs (`tagameLegs`, `SPRING`,
//               `springCoil`, `bladeSpine`, `WHEEL`, `tentacles`)
import type { FigureStyle } from '@pve/engine/figure/style';
import type { TetoPose } from './character';
import type { V3, Xf } from '@pve/engine/puppet';
import type { Capsule } from '@pve/engine/drape';

/** A point of a 2D shape (x, y). */
export type Pt = [number, number];

export type Hair = 'drill' | 'hammer' | 'saw' | 'spike' | 'bun' | 'cube' | 'ribbon' | 'none' | 'smooth' | 'syringe' | 'scissor' | 'plug' | 'wing' | 'horn';
export type Legs = 'own' | 'tagame' | 'spring' | 'blade' | 'wheel' | 'tentacle';

export interface Genes {
  hair: Hair;
  /** The size of what is on her head (1 is her own drills). */
  size: number;
  /** Her drills point up (only for `drill`). */
  flip: boolean;
  legs: Legs;
  eyes: NonNullable<TetoPose['eyes']>;
  mouth: NonNullable<TetoPose['mouth']>;
  /** 偽: the counterfeit stamp on her hair. */
  stamp: boolean;
}

/** What grows in place of her drills (`TetoPose.geneHair`): the kind, its size (1 is her own drills), and `turn`
 *  (rad: the swing of a hammer, the spin of a saw). */
export interface GeneHair { kind: Exclude<Hair, 'drill' | 'smooth'>; size: number; turn: number }
/** The legs in place of hers (`TetoPose.geneLegs`): the kind, `turn` (rad), `snap` (0..1 closes the water-bug
 *  forelegs). */
export interface GeneLegs { kind: Exclude<Legs, 'own'>; turn: number; snap: number }

/** The wild type: Teto as she is. */
export const WILD: Genes = { hair: 'drill', size: 1, flip: false, legs: 'own', eyes: 'open', mouth: 'flat', stamp: false };

export interface Genus { id: string; name: string; base: Partial<Genes>; subs: [Partial<Genes>, Partial<Genes>, Partial<Genes>, Partial<Genes>] }

/** The genera of chorus 1. Each has four sub-variants: the same idea, pushed one step further on every beat. */
export const GENERA: Record<string, Genus> = Object.fromEntries(([
  ['donki', 'Donki', { hair: 'hammer', eyes: 'half' }, [{ size: 0.8 }, { size: 1.05 }, { size: 1.3, eyes: 'wince' }, { size: 1.6, mouth: 'shout' }]],
  ['saw', 'Noko', { hair: 'saw', eyes: 'wide' }, [{ size: 0.8 }, { size: 1.0, mouth: 'o' }, { size: 1.25 }, { size: 1.5, eyes: 'x', mouth: 'shout' }]],
  ['nise', 'Nise', { stamp: true, eyes: 'band', mouth: 'smile' }, [{ size: 1 }, { size: 0.8, mouth: 'taped' }, { size: 0.6 }, { hair: 'bun', size: 0.8, mouth: 'taped' }]],
  ['copy', 'Copy', { stamp: true, eyes: 'band', hair: 'cube', mouth: 'taped' }, [{ size: 1.3 }, { size: 1.0 }, { size: 0.7 }, { hair: 'none' }]],
  ['spike', 'Toge', { hair: 'spike', eyes: 'wide' }, [{ size: 0.8 }, { size: 1.0, mouth: 'o' }, { size: 1.3 }, { size: 1.6, mouth: 'shout' }]],
  ['bonnou', 'Bonnou', { eyes: 'wide', mouth: 'shout' }, [{ size: 1.1 }, { size: 1.3 }, { size: 1.5, eyes: 'happy' }, { size: 1.8 }]],
  ['tagame', 'Tagame', { legs: 'tagame', eyes: 'wide', mouth: 'shout' }, [{}, { hair: 'spike' }, { hair: 'saw' }, { size: 1.4, eyes: 'x' }]],
  ['spring', 'Bane', { legs: 'spring', eyes: 'happy', mouth: 'open' }, [{}, { hair: 'ribbon' }, { hair: 'drill', flip: true }, { hair: 'bun', eyes: 'dizzy' }]],
  ['flip', 'Sakasa', { flip: true, eyes: 'half' }, [{ size: 0.9 }, { size: 1.15, mouth: 'o' }, { size: 1.4 }, { size: 1.7, eyes: 'dizzy', mouth: 'o' }]],
  ['ribbon', 'Hodoke', { hair: 'ribbon', eyes: 'dream', mouth: 'frown' }, [{ size: 0.8 }, { size: 1.0 }, { size: 1.25, eyes: 'half' }, { size: 1.5, eyes: 'wince' }]],
  ['bun', 'Maru', { hair: 'bun', eyes: 'half', mouth: 'taped' }, [{ size: 1.3 }, { size: 1.0 }, { size: 0.7 }, { hair: 'none', eyes: 'happy' }]],
  ['cube', 'Kaku', { hair: 'cube', eyes: 'x' }, [{ size: 0.8 }, { size: 1.0, mouth: 'o' }, { size: 1.25, eyes: 'dizzy' }, { size: 1.5, mouth: 'shout' }]],
  ['smooth', 'Heikin', { hair: 'smooth', eyes: 'half', mouth: 'smile' }, [{}, { mouth: 'taped' }, { eyes: 'closed' }, { eyes: 'band', mouth: 'taped' }]],
  // Extended clinic & mechanical variants
  ['syringe', 'Chusha', { hair: 'syringe', eyes: 'half', mouth: 'smile' }, [{ size: 0.85 }, { size: 1.05, eyes: 'wide' }, { size: 1.25, mouth: 'open' }, { size: 1.45, eyes: 'happy', mouth: 'shout' }]],
  ['scissor', 'Hasami', { hair: 'scissor', eyes: 'half', mouth: 'smile' }, [{ size: 0.9 }, { size: 1.1 }, { size: 1.25, legs: 'blade' }, { size: 1.4, legs: 'blade', eyes: 'wide', mouth: 'shout' }]],
  ['plug', 'Koodo', { hair: 'plug', eyes: 'wide', mouth: 'o' }, [{ size: 0.9 }, { size: 1.1, eyes: 'dizzy' }, { size: 1.25, legs: 'wheel' }, { size: 1.4, legs: 'wheel', eyes: 'x', mouth: 'shout' }]],
  ['wing', 'Tsubasa', { hair: 'wing', eyes: 'dream', mouth: 'smile' }, [{ size: 0.9 }, { size: 1.15, eyes: 'open' }, { size: 1.35, eyes: 'happy' }, { size: 1.55, eyes: 'happy', mouth: 'open' }]],
  ['horn', 'Tsuno', { hair: 'horn', eyes: 'wide', mouth: 'smile' }, [{ size: 0.9 }, { size: 1.15, mouth: 'open' }, { size: 1.3, legs: 'tentacle' }, { size: 1.5, legs: 'tentacle', mouth: 'shout' }]],
  ['blade', 'Gisoku', { legs: 'blade', eyes: 'open', mouth: 'smile' }, [{}, { hair: 'spike', size: 1.1 }, { hair: 'syringe', size: 1.1 }, { hair: 'wing', size: 1.25, eyes: 'happy' }]],
] as [string, string, Partial<Genes>, Genus['subs']][]).map(([id, name, base, subs]) => [id, { id, name, base, subs }]));

/** The genes of sub-variant `beat` (0..3) of a genus. */
export function variantAt(genus: string, beat: number): Genes {
  const g = GENERA[genus];
  if (!g) throw new Error(`igaku: no genus '${genus}'`);
  return { ...WILD, ...g.base, ...g.subs[Math.max(0, Math.min(3, beat))]! };
}

// ---------- the shapes ----------

/** Where a hair gene grows (head space, her left side; her right side mirrors x): the root on the side of the head
 *  shell, and the outward axis, angled back a little as her drills. */
export const GENE_ROOT = { at: [66, -928, -24] as V3, out: [0.92, 0, -0.38] as V3 };
/** The swing of a hair gene about its root (rad, toward +y): it moves with `turn`. */
export const geneSwing = (turn: number) => -0.2 - Math.sin(turn) * 0.35;

/** The waveform of `spike` (hair-local units: the root at the origin, +x outward, y down): a jagged line that jumps. */
export function spikePts(turn: number): Pt[] {
  const pts: Pt[] = [[0, 0]];
  for (let i = 1; i <= 9; i++) pts.push([i * 15, (i % 2 ? -1 : 1) * (14 + i * 6) * (1 + 0.3 * Math.sin(turn * 9 + i)) + i * 9]);
  return pts;
}
/** The undone coil of `ribbon` (hair-local units): a ribbon that hangs and waves. */
export function ribbonPts(turn: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= 14; i++) pts.push([36 + Math.sin(i * 0.9 + turn * 3) * (10 + i * 2.2), -10 + i * 24]);
  return pts;
}
/** The power cord of `plug` (hair-local units): the plug hangs at its last point. */
export function plugPts(turn: number): Pt[] {
  const pts: Pt[] = [[0, 0]];
  for (let i = 1; i <= 10; i++) {
    const u = i / 10;
    pts.push([16 + i * 11, -10 + Math.sin(u * Math.PI * 3.5 + turn * 2.5) * 20 + i * 6]);
  }
  return pts;
}

/** A leg of a gene (pelvis space): its points, the radius at each, the side; `pincer`: a water-bug foreleg. */
export interface GeneLimb { pts: V3[]; w: number[]; pincer?: boolean; s: number }

/** The water-bug legs (pelvis space): two walking legs and a foreleg with a pincer a side, splayed in 3D. */
export function tagameLegs(snap: number): GeneLimb[] {
  const legs3: GeneLimb[] = [];
  for (const s of [-1, 1]) {
    legs3.push({ s, pts: [[s * 22, -480, -18], [s * 96, -300, -58], [s * 66, -70, -78], [s * 46, 0, -86]], w: [14, 11, 7, 1.5] });
    legs3.push({ s, pts: [[s * 40, -492, 0], [s * 188, -330, -8], [s * 182, -90, -10], [s * 168, 0, -12]], w: [13, 10, 6.5, 1.5] });
    const k: V3 = [s * (225 - 58 * snap), -520 - 40 * snap, 52 + 24 * snap];
    const f: V3 = [s * (290 - 160 * snap), -340 - 60 * snap, 98 + 38 * snap];
    legs3.push({ s, pts: [[s * 54, -500, 18], k, f], w: [13, 10, 8], pincer: true });
  }
  return legs3;
}

/** The coil-spring legs (pelvis space): the leg's x, its socket from `sockTop` to `sockBot`, the coil down to `y1`
 *  (`turns` turns of radius `rad`, `n` segments). */
export const SPRING = { x: 46, sockTop: -505, sockBot: -402, y1: -68, turns: 7, n: 70, rad: 25 } as const;
/**
 * The coil of the spring leg on side s (pelvis space y, down): `top` under the socket (it moves with her) and `bot`,
 * where the foot stands on the floor (figure y 0). The coil is her suspension: her hips sink, it is pressed; they rise,
 * it stretches; past its reach (a jump) the foot leaves the floor. `dy`: how far the foot is from its rest (`SPRING.y1`).
 */
export function springCoil(X: Xf, s: number): { top: number; bot: number; dy: number } {
  const cx = s * SPRING.x, top = SPRING.sockBot + 16, rest = SPRING.y1 - top;
  const p = X.apply([cx, 0, 0]), floor = X.inv().apply([p[0], 0, p[2]]);
  const bot = top + Math.max(0.5 * rest, Math.min(1.1 * rest, rest + floor[1]));
  return { top, bot, dy: bot - SPRING.y1 };
}
/** The top of a socket leg (spring, blade, wheel; pelvis space): her hip joint, so that the socket stays inside the
 *  skirt's top (it ran at the leg's x from y -505 and poked out of the skirt there). */
export const GENE_HIP = { x: 34, y: -500 } as const;

/** The J-curved running blade of the leg at x `cx` on side s (pelvis space), flexed by `flex` units; its radii are
 *  `BLADE_W`. */
export function bladeSpine(cx: number, s: number, flex: number): V3[] {
  return [
    [cx, -316, -4],
    [cx + s * 4, -240, -34 - flex],
    [cx + s * 5, -148, -46 - flex],
    [cx + s * 4, -64, -22 - flex * 0.5],
    [cx + s * 3, -16, 12],
    [cx + s * 3, -6, 36],
  ];
}
export const BLADE_W = [13, 14, 12, 10, 9, 6.5];

/** The monowheel legs (pelvis space): the leg's x, the wheel's centre height, its radius, the inner radius. */
export const WHEEL = { x: 48, y: -64, r: 64, rin: 48 } as const;

/** The four tendrils (pelvis space): their points from the hips to the floor and the radius at each. Their sway grows in
 *  from the root over the first third, so their tops stay inside the skirt's top. */
export function tentacles(turn: number): { pts: V3[]; rads: number[] }[] {
  const roots: [number, number, number, number][] = [
    [-50, -0.65, 16, 0], [-20, -0.2, -24, 1.3], [20, 0.2, 22, 2.6], [50, 0.65, -18, 3.9],
  ];
  return roots.map(([rx, spread, rz, ph]) => {
    const pts: V3[] = [], rads: number[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, grow = Math.min(1, u * 3);
      const x = rx + spread * u * 105 + Math.sin(u * 4.5 + turn * 2.6 + ph) * (14 + u * 24) * grow;
      const z = rz + Math.cos(u * 3.8 + turn * 2.2 + ph) * (18 + u * 28) * grow;
      pts.push([x, -505 + u * 505, z]);
      rads.push(13 * (1 - 0.58 * u));
    }
    return { pts, rads };
  });
}

/** The ink rim of the gene legs (units): their colliders hold the cloth off it. */
const LEG_RIM = 3;
/** The skirts reach down to here (pelvis space, the tail's hem): a leg below it touches no cloth. */
const CLOTH_LOW = -250;
/** The colliders start under here (pelvis space): above it the skirts hug the hips under the peplum, and a leg's
 *  collider pushed their top rows out through it. */
const CLOTH_TOP = -470;

/**
 * The colliders of the gene legs (pelvis space, as `_variantgl.ts` draws them, their ink rim included): her skirts drape
 * over them as over her own legs. Only the pieces between the skirts' top (`CLOTH_TOP`) and their hem (`CLOTH_LOW`).
 */
export function geneLegCaps(l: GeneLegs): Capsule[] {
  const out: Capsule[] = [];
  const chain = (pts: readonly V3[], rads: readonly number[]) => {
    for (let i = 1; i < pts.length; i++) {
      let a = pts[i - 1]!, b = pts[i]!, ra = rads[i - 1]!, rb = rads[i]!;
      if (Math.min(a[1], b[1]) > CLOTH_LOW || Math.max(a[1], b[1]) < CLOTH_TOP) continue;
      // cut the piece at the skirts' top
      const cut = (p: V3, q: V3, rp: number, rq: number): [V3, number] => {
        const u = (CLOTH_TOP - p[1]) / (q[1] - p[1]);
        return [[p[0] + (q[0] - p[0]) * u, CLOTH_TOP, p[2] + (q[2] - p[2]) * u], rp + (rq - rp) * u];
      };
      if (a[1] < CLOTH_TOP) [a, ra] = cut(a, b, ra, rb);
      else if (b[1] < CLOTH_TOP) [b, rb] = cut(b, a, rb, ra);
      out.push({ a, b, r: ra + LEG_RIM, rb: rb + LEG_RIM, name: 'gene' });
    }
  };
  if (l.kind === 'tagame') for (const L of tagameLegs(l.snap)) chain(L.pts, L.w);
  else if (l.kind === 'tentacle') for (const t of tentacles(l.turn)) chain(t.pts, t.rads);
  else {
    for (const s of [-1, 1]) {
      if (l.kind === 'spring') {
        const cx = s * SPRING.x, { sockBot, rad } = SPRING;
        chain([[s * GENE_HIP.x, GENE_HIP.y, 0], [cx, sockBot, 0]], [23, 19]);
        chain([[cx, sockBot - 4, 0], [cx, sockBot + 14, 0]], [25, 24]);
        // the coil: a tube of 3.4 round a radius of `rad`
        chain([[cx, sockBot + 16, 0], [cx, CLOTH_LOW - 30, 0]], [rad + 3.4, rad + 3.4]);
      } else if (l.kind === 'blade') {
        const cx = s * 46;
        chain([[s * GENE_HIP.x, GENE_HIP.y, 0], [cx, -358, 2]], [23, 18]);
        chain([[cx, -360, 2], [cx, -314, -4]], [19, 15]);
        chain(bladeSpine(cx, s, Math.sin(l.turn * 3) * 5), BLADE_W);
      } else {
        const cx = s * WHEEL.x;
        chain([[s * GENE_HIP.x, GENE_HIP.y, 0], [cx, -240, 0]], [22, 15]);
      }
    }
  }
  return out;
}

// ---------- the stamp ----------

/** Start a new path with a full circle of radius r about (x, y): fill or stroke it after. */
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
}

/** The feathers of `wing` (hair-local units): length, the y of the tip, the width, the ink. */
export const WING_FEATHERS: readonly [number, number, number, 'red' | 'paper'][] = [
  [152, -32, 26, 'red'], [134, 4, 24, 'paper'], [110, 36, 22, 'red'], [82, 62, 19, 'paper'], [56, 80, 16, 'red'],
];
/** The outline of `horn` and its ridge lines (hair-local units, before its turn of -0.55 rad). */
export const HORN: Pt[] = [[0, 14], [38, 12], [78, 0], [116, -26], [138, -62], [108, -42], [70, -24], [30, -16], [0, -14]];
export const HORN_RIDGES: readonly [number, number, number, number][] = [[24, -15, 28, 13], [52, -21, 58, 7], [80, -29, 88, -7], [104, -40, 112, -23]];
/** Where the 偽 stamp sits (head space): its middle and its radius. */
export const STAMP = { at: [-34, -936] as Pt, r: 30 };

/** The font family of the 偽 stamp: the host loads it (igaku: its serif face). */
export const STAMP_FAMILY = 'IgSerif';

/** 偽: the counterfeit stamp on her hair (head space), in style `st`. */
export function paintStamp2d(c: CanvasRenderingContext2D, st: FigureStyle) {
  c.save();
  c.translate(STAMP.at[0], STAMP.at[1]);
  c.rotate(-0.3);
  c.lineWidth = 4;
  c.strokeStyle = st.ink;
  c.fillStyle = st.paper;
  circle(c, 0, 0, STAMP.r); c.fill(); c.stroke();
  c.font = `900 40px ${STAMP_FAMILY}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = st.ink;
  c.fillText('偽', 0, 2);
  c.restore();
}

/**
 * The fields of a pose that a set of genes makes: the face, the drills (or the plain hair, or none), and the gene
 * data that `variantPart` draws. `turn` moves what can move (the swing of a hammer, the spin of a saw); `snap` 0..1
 * closes the water-bug forelegs.
 */
export function express(g: Genes, o: { turn?: number; snap?: number } = {}): TetoPose {
  const turn = o.turn ?? 0, snap = o.snap ?? 0;
  const p: TetoPose = { eyes: g.eyes, mouth: g.mouth };
  if (g.hair === 'drill') {
    p.drillL = { size: g.size, flip: g.flip };
    p.drillR = { size: g.size, flip: g.flip };
  } else if (g.hair === 'smooth') {
    // the average: straight-cut bangs, no drills, no ahoge
    p.hide = { ...p.hide, drills: true };
    p.plain = true;
  } else {
    p.hide = { ...p.hide, drills: true };
    p.geneHair = { kind: g.hair, size: g.size, turn };
  }
  if (g.legs !== 'own') {
    p.hide = { ...p.hide, legs: true };
    p.geneLegs = { kind: g.legs, turn, snap };
  }
  if (g.stamp) p.geneStamp = true;
  return p;
}
