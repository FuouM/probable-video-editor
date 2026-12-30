// How the spiral of chorus 2 in "Sleep" is drawn: its beams and the city on them, in half dots, with the lamps and the painted words. The way of the two and of the view is in
// _sleep-penrose.ts. All of it is computed for each dot, in the units of the beam that is the floor now.
import { abgr, blend } from '@pve/engine/dotpage';
import { HalfDots } from '@pve/engine/dotscale';
import { W2 } from './_hand';
import { H, W, hash, mix, ramp, soft, type Hand, type P2 } from './_sleep-kit';
import { COS, DIVE, FRONT, MID, OUT, STEP, THIRD, WIDE, beatOf, type View } from './_sleep-penrose';
import { keysAt, kickAt, snareAt } from './_sleep-penrose-music';
import { hypot } from '@pve/engine/util';

// ---- the colours --------------------------------------------------------------------------------------------------------------------------------
/** The three ways that a face can look: up (the floor), to the side, and to us (under the floor). The light does not turn with the place. The last
 *  colour is the way from the first to the second, so that a face is never grey in a turn. */
type Tones = readonly [up: string, side: string, front: string, between: string];
const FACE: Tones = ['#fff6dc', '#b8c8f6', '#5a69c0', '#efecfb'], SEAM: Tones = ['#ecd8b8', '#98a8e4', '#6c7ccc', '#d6d2ee'], PANE: Tones = ['#ffd890', '#fff0b8', '#7484d0', '#ffe8b4'], LINE = '#36418c', AIR = '#f6f9ff';
/** The ground, from the light in the middle to the outside. */
const GROUND = ['#ffffff', '#fcfdff', '#f5f8ff', '#edf3fe', '#e5edfc', '#dde8fa'];
/** Where each colour of `Tones` is, in corners away from the floor. From dark to light it goes by way of the other two. */
const STOPS = [[0, 0], [0.5, 3], [1, 1], [2, 2], [2.4, 1], [2.7, 3], [3, 0]] as const;
/** The colour of a face that is `x` corners away from the floor. In a turn it goes over from one to the next. */
const tone = (c: Tones, x: number) => { const m = ((x % 3) + 3) % 3, i = STOPS.findLastIndex((s) => s[0] <= m), [a, from] = STOPS[i]!, [b, to] = STOPS[i + 1]!; return mix(c[from], c[to], (m - a) / (b - a)); };
/** Beams from the outside inward: what stands on a near beam is in front of the ones further down. */
const ORDER = Array.from({ length: 19 }, (_, i) => i - 5), LOW = 6, NONE = -9;
/** Which thing a dot is of: a face has the number of its beam, and a house has 100 or more. */
const faces = new Int16Array(W * H);
/** For each dot, a dot to the right of it (or itself) that no beam has yet, or one on the way there: so a beam goes over the dots of nearer beams in one step. */
const open = new Int32Array(W * H + 1);
/** `open` with no dot open: each one points to the dot after it. */
const SHUT = Int32Array.from({ length: W * H + 1 }, (_, i) => Math.min(i + 1, W * H));
/** `open` with all dots open: each one points to itself. */
const CLEAR = Int32Array.from({ length: W * H + 1 }, (_, i) => Math.min(i, W * H));
const nextOpen = (i: number) => { let j = i; while (open[j] !== j) j = open[j]!; while (open[i] !== j) { const k = open[i]!; open[i] = j; i = k; } return j; };
/** From this beam on there are houses, and `GROWN` beams later the city is full. */
const TOWN = 8, GROWN = 6, DUSK = '#6a5cb4';
const WALLS = ['#eef2ff', '#f8dfe6', '#dfe8fb', '#fdeed6', '#d9d8f8', '#d4ecf0'], ROOFS = ['#e88c9c', '#5c78cc', '#54a8b4', '#f0b060', '#8c74cc'];
/** How wide a house is, in units, and how high the highest one is. The back row is higher and paler. */
const ROWS = [{ wide: 0.3, high: 0.34 }, { wide: 0.41, high: 0.6 }] as const, FRONT_WIDE = ROWS[0].wide, BACK_WIDE = ROWS[1].wide, /** The highest house of the front row with its roof. */ FRONT_TOP = ROWS[0].high + 0.131;
/** What stands on the beam `k`: the houses of both rows, which of their windows have light, and the windows in the wall of the beam. A place `n` along the
 *  beam goes from -FIRST on. Each of the windows has its own size from which on it is seen, so they come one by one. */
interface House { h: number; w0: number; kind: number; tall: number; one: number; lit: Float32Array }
interface Street { rows: readonly (readonly House[])[]; wall: Float32Array }
const FIRST = 16, PLACES = 32, streets = new Map<number, Street>();
function street(k: number): Street {
  let s = streets.get(k); if (s) return s; const wide = 4, windows = (seed: number, n: number, share: number) => Float32Array.from({ length: n }, (_, i) => (hash(k, seed, i) > share ? 1 : -1) * (1 + 0.5 * hash(k, seed, i, 1)));
  s = { rows: ROWS.map((q, row) => Array.from({ length: PLACES }, (_, i): House => { const n = i - FIRST; return { h: hash(k, n, row), w0: 0.04 + 0.12 * hash(k, n, row + 4), kind: Math.floor(hash(k, n, row + 8) * 4), tall: (0.32 + 0.68 * hash(k, n, row + 12)) * q.high, one: Math.floor(hash(k, n, row + 16) * 6), lit: windows(n * 2 + row, wide * 10, 0.74) }; })), wall: windows(99, PLACES * 3, 0.45) }; streets.set(k, s); return s;
}
/** The walls of the front row (in the light and beside it), those of the back row, and the roofs. */
const CITY = [WALLS, WALLS.map((c) => mix(c, '#7c88d8', 0.45)), WALLS.map((c) => mix(c, '#a8b4ec', 0.5)), WALLS.map((c) => mix(c, '#8490d8', 0.6)), ROOFS];
/** How far apart two rows of windows are, in units. In the fall the picture grows by 7 % in a frame of 1/30 s. When the rows are as near to each other as that, each row
 *  comes to the place of the next one, and they flicker and seem to go back, as the wheel of a wagon in a film (the director). So they are far apart, and the windows are large. */
const FLOORS = 0.2, PAIR = 0.4;
/** The keys of the beam that is drawn now. */
const pressed = new Float32Array(PLACES);
/** The part of each column in the place of a dot, in units. */
const colC = new Float64Array(W), colS = new Float64Array(W);
/** A house as it is in this frame: how high it is, its colours with the glow of its key in them, and if it is large enough for a face of its own and for windows. */
interface Built { w0: number; span: number; kind: number; tall: number; most: number; key: number; face: number; roof: number; wall: number; side: number; floors: number; big: number; lit: Float32Array }
/** All colours of a beam, and the keys that are pressed on it. */
interface Colours { keys: Float32Array; kick: number; snare: number; spark: number; rose: number; gold: number; hot: number; street: Street | null; built: (Built | null | undefined)[]; px: number; top: number; topSeam: number; low: number; lowSeam: number; pane: number; walls: number[]; sides: number[]; pale: number[]; paler: number[]; roofs: number[]; light: number; dark: number }
/** What all drawings of a frame have together: its colours. Far away all of it goes over to the colour of the air, and deep down it is dusk. */
interface Look { t: number; deep: number; side: number; zoom: number; air: string; tint: (c: string, k?: number) => string; city: string[][]; beams: Map<number, Colours>; lines: Lines | null }
/** The lines round the beams, round the houses, and between two faces of one beam. The number of a colour is the number of a beam, from -LOW on. */
interface Lines { edge: number[]; wall: number[]; inner: number[] }
let kept: Look | null = null;
function lookOf(v: View, t: number): Look {
  if (kept && kept.t === t && kept.deep === v.deep && kept.side === v.side && kept.zoom === v.zoom) return kept; const dusk = soft(ramp(v.side + v.deep, TOWN + 3, TOWN + 50)), tint = (c: string, k = 0.34) => mix(c, DUSK, dusk * k);
  return (kept = { t, deep: v.deep, side: v.side, zoom: v.zoom, air: mix(AIR, '#e2c8f0', dusk), tint, city: CITY.map((set) => set.map((c) => tint(c))), beams: new Map(), lines: null });
}
/** How much of the air is before the beam `o`. */
const airAt = (v: View, o: number) => soft(ramp(o - v.deep, 1.4, 11)) * 0.86;
/** The colours of the beam `o`, on which a dot is `dotted` units long. */
function coloursOf(look: Look, v: View, t: number, o: number, dotted: number, town: number): Colours {
  const x = o - v.turn, far = airAt(v, o), inAir = (c: string) => abgr(mix(c, look.air, far)), ink = (c: string, k?: number) => inAir(look.tint(c, k)), [walls, sides, pale, paler, roofs] = town ? look.city.map((set) => set.map(inAir)) : [[], [], [], [], []];
  const deep = o - v.deep, kick = kickAt(t, deep), snare = snareAt(t, deep), keys = keysAt(t, deep, new Float32Array(PLACES), FIRST);
  const c: Colours = { keys, kick, snare, spark: ink('#ffe05c', 0), rose: ink('#ff9cb8', 0.1), gold: ink('#ffcc70', 0.1), hot: ink('#fffbe0', 0), street: town ? street(v.side + o) : null, built: new Array<Built | null | undefined>(PLACES * 2).fill(undefined), px: 0.5 * dotted, top: ink(tone(FACE, x)), topSeam: ink(tone(SEAM, x)), low: ink(tone(FACE, x - 1)), lowSeam: ink(tone(SEAM, x - 1)), pane: ink(tone(PANE, x - 1), 0), walls: walls!, sides: sides!, pale: pale!, paler: paler!, roofs: roofs!, light: ink('#ffd878', 0), dark: ink('#7484c8') }; look.beams.set(o, c); return c;
}
function linesOf({ air, t }: Look, v: View): Lines {
  const lines = (c: string, k: number) => Array.from({ length: 24 }, (_, i) => abgr(mix(c, air, soft(ramp(i - LOW - v.deep, 1, 9)) * k)));
  return { edge: lines(LINE, 0.9), wall: lines('#5a68b8', 0.9), inner: lines('#8c9ae0', 0.8).map((c, i) => (snareAt(t, i - LOW - v.deep) > 0.25 ? abgr(mix('#ffcc50', air, soft(ramp(i - LOW - v.deep, 1, 9)) * 0.5)) : c)) };
}
/** The ground of a beam for its houses: how long a dot is in units, how far the houses are grown, how high they can be, and how many of them are there. */
interface Plot { o: number; dotted: number; height: number; rise: number; there: number }
/** The house at the place `n` of a row, or null where none stands. */
function build(c: Colours, { o, dotted, height, rise, there }: Plot, row: number, n: number): Built | null {
  const house = c.street!.rows[row]![n + FIRST]; if (!house || house.h > there) return null; const { w0, kind, one } = house, key = c.keys[n + FIRST]!, big = (row ? BACK_WIDE : FRONT_WIDE) * (1 - 2 * w0) / dotted, tall = house.tall * height, shines = Math.round(key * 27), glow = shines ? blend(c.rose, c.gold, Math.min(32, shines * 1.6 | 0)) : 0, lights = (ink: number, k: number) => (shines ? blend(ink, glow, k) : ink);
  return { w0, span: 1 - 2 * w0, kind, tall, most: tall + 0.131 * rise, key, face: big > 5 ? 100 + (o + LOW) * 100 + (n & 31) + row * 40 : o, roof: lights(c.roofs[(one + kind) % 5]!, shines), wall: lights((row ? c.pale : c.walls)[one]!, shines), side: lights((row ? c.paler : c.sides)[one]!, shines * 0.75 | 0), floors: Math.max(1, Math.round(house.tall / FLOORS)), big, lit: house.lit };
}
/** The turn of the view, for one dot in units. */
const turnOf = (v: View) => ({ c0: Math.cos(v.turn * THIRD) / v.unit, s0: Math.sin(v.turn * THIRD) / v.unit });
/** Each beam is painted from the outside inward, only where it can be on a row, and only on the dots that are `open`. The beams in `bare` have words on their outer strip, so they have no windows. */
function beams(dot: Uint32Array, look: Look, v: View, t: number, bare?: ReadonlySet<number>) {
  // (a loop that asks for a list of the module again on each dot is slower in Firefox, so it has names of its own)
  const whose = faces, next = open, across = colC, down = colS, { c0, s0 } = turnOf(v), r = v.rho, [mx, my] = v.mid, inner = 1 / r, middle = MID / r, outer = OUT * r, lowest = -MID - OUT * r, sideways = 2 * COS;
  for (const o of ORDER) {
    // `n` points out of the beam, and `l` out of the beam before it
    const size = r ** o, angle = Math.PI / 2 - o * THIRD, nx = Math.cos(angle) / size, ny = Math.sin(angle) / size, lx = Math.cos(angle + THIRD) / size, ly = Math.sin(angle + THIRD) / size, dotted = 1 / (v.unit * size), fine = v.unit * size > 9;
    const town = soft(ramp(v.side + o, TOWN, TOWN + GROWN)), grow = soft(ramp(v.unit * size, 7, 15)), rise = town * grow;
    // the beam and its houses (0.73 is the highest one with its roof) are between four lines: how each goes over the page, and its limit
    const ax = c0 * nx - s0 * ny, ay = s0 * nx + c0 * ny, bx = c0 * lx - s0 * ly, by = s0 * lx + c0 * ly, least = rise ? Math.max(0.3, 1 - 0.74 * rise) : 1, gx = [-ax, ax, bx, -ax - bx], gy = [-ay, ay, by, -ay - by], most = [-least, OUT, MID / r, OUT * r];
    // on a steep beam the houses stand square to it on the page
    const upright = ((WIDE * WIDE - 1) * Math.sin(angle) * Math.cos(angle)) / (WIDE * WIDE * Math.sin(angle) ** 2 + Math.cos(angle) ** 2);
    const plot: Plot = { o, dotted, height: town * grow, rise, there: 0.25 + 0.75 * town }; let m = look.beams.get(o) ?? null;
    for (let y = 0; y < H; y++) {
      const Y = y + 0.5 - my; let lo = 0, hi = W - 1;
      for (let e = 0; e < 4; e++) { const g = gx[e]!; if (Math.abs(g) < 1e-12) { if (gy[e]! * Y > most[e]! + 1e-6) lo = W; continue; } const x = ((most[e]! - gy[e]! * Y) / g) * WIDE + mx - 0.5; if (g > 0) { if (x + 1 < hi) hi = Math.floor(x + 1); } else if (x - 1 > lo) lo = Math.ceil(x - 1); }
      if (lo > hi) continue; const { street: stands, built, px, kick, snare, spark, hot, top, topSeam, low, lowSeam, pane, light, dark } = (m ??= coloursOf(look, v, t, o, dotted, town)), Ys = Y * s0, Yc = Y * c0;
      for (let left = y * W, i = left + lo, end = left + hi; ; i++) {
        if (next[i] !== i) i = nextOpen(i); if (i > end) break;
        const x = i - left, qx = across[x]! + Ys, qy = Yc - down[x]!, a = qx * nx + qy * ny; if (a < least || a >= OUT) continue; const b = qx * lx + qy * ly, c = -a - b; let face = o, ink = 0;
        if (a < 1) { // the houses on this beam: a front row, and a back row that looks over it
          if (!stands || !grow || b > inner || c > r) continue; const up = 1 - a, along = (c - b) / sideways - up * upright; let hit = false;
          for (let row = up > FRONT_TOP * rise ? 1 : 0; row < 2 && !hit; row++) {
            const wide = row ? BACK_WIDE : FRONT_WIDE, u = along / wide + row * 0.37, n = Math.floor(u), f = u - n; if (n < -FIRST || n >= PLACES - FIRST) continue; const at = row * PLACES + n + FIRST; let house = built[at]; if (house === undefined) house = built[at] = build(m, plot, row, n); if (!house || up > house.most) continue; const { w0, tall } = house; if (f < w0 || f > 1 - w0) continue;
            const g = (f - w0) / house.span; if (up > tall) { const { kind } = house, e = Math.abs(g - 0.5) * 2, cap = kind === 0 ? (1 - e) * 0.11 : kind === 1 ? Math.sqrt(Math.max(0, 1 - e * e)) * 0.08 : kind === 2 ? (e < 0.55 ? 0.07 : 0.02) : e < 0.07 ? 0.13 : 0.02; if (up > tall + cap * town * grow) continue; hit = true; face = house.face; ink = house.roof; break; }
            hit = true; face = house.face; ink = g > 0.7 ? house.side : house.wall; const big = house.big;
            if (big > 9) { const A = g * 2, floors = house.floors, B = (up / tall) * floors, col = Math.floor(A), fl = Math.floor(B), aa = A - col, bb = B - fl; if (aa > 0.28 && aa < 0.74 && bb > 0.26 && bb < 0.74 && fl < floors) { const e2 = house.lit[Math.min(9, fl) * 4 + col]!; if (big > 9 * Math.abs(e2)) ink = house.key > (Math.abs(e2) - 1) * 1.2 + 0.05 ? hot : e2 > 0 ? light : dark; } }
          }
          if (!hit) continue;
        } else if (a < MID) { // the strip that they run on: from the inner edge of the beam before to the outer edge of the next one
          if (b > inner || c > outer) continue; ink = top; if (fine && c < r) { const u = c / COS / 0.6, d = Math.abs(u - Math.round(u)) * 0.6 * COS; if (d < px) ink = topSeam; }
        } else { // the strip under it, with windows in pairs. In the city it has rows of them, and doors
          if (b > middle || b < lowest) continue; face = o - 1; ink = low; const h = (a - MID) / FRONT;
          if (stands && town > 0.3 && b < inner) { const u = b / COS / PAIR, n = Math.floor(u), f = u - n, g = h * 2, row = Math.floor(g), e = g - row; const w = stands.wall[Math.min(PLACES - 1, Math.max(0, n + FIRST)) * 3 + row]!; if (f > 0.28 && f < 0.74 && e > 0.25 && e < 0.78 && PAIR / dotted > 6 * Math.abs(w)) ink = (row ? kick : snare) > (Math.abs(w) - 1) * 1.6 + 0.1 ? spark : w > 0 ? light : pane; else if (h > 0.94) ink = lowSeam; }
          else if (fine && b < inner && !bare?.has(v.side + o)) { const u = b / COS / 0.6 + 0.5, f = u - Math.floor(u); if (h > 0.3 && h < 0.7 && (Math.floor(u) & 3) < 2 && f > 0.3 && f < 0.72) ink = (Math.floor(u) & 1 ? kick : snare) > 0.15 ? spark : pane; else if (h > 0.86 && h - 0.86 < (px * 2) / FRONT) ink = lowSeam; }
        }
        whose[i] = face; dot[i] = ink; next[i] = i + 1;
      }
    }
  }
}
/** The light in the middle, on the dots that no beam has. */
function ground(dot: Uint32Array, look: Look, v: View, again: boolean, hidden?: Uint8Array) {
  const { c0, s0 } = turnOf(v), my = v.mid[1], back = GROUND.map((c) => abgr(look.tint(c, 0.4)));
  for (let y = 0; y < H; y++) { const Y = y + 0.5 - my, Ys = Y * s0, Yc = Y * c0, left = y * W, last = again ? nearRow[y + 1]! : left + W; for (let j = again ? nearRow[y]! : left; j < last; j++) { const i = again ? nearAt[j]! : j, x = i - left; if (faces[i] !== NONE) continue; if (hidden?.[i]) { dot[i] = back[0]!; continue; } const qx = colC[x]! + Ys, qy = Yc - colS[x]!, k = Math.max(qy, -qx * COS - qy * 0.5, qx * COS - qy * 0.5) * v.unit; dot[i] = back[Math.min(5, Math.floor(Math.max(0, k) / 17))]!; } }
}
/** A line where one face ends: dark round the beams and the houses, and light between two faces of one beam. It is one dot thick, and it is on only one of the two sides:
 *  on a house, or on the nearer beam. So the line of an edge does not step where the thing behind it changes (the director). */
function outline(dot: Uint32Array, look: Look, v: View, again: boolean) {
  const { edge, wall, inner } = (look.lines ??= linesOf(look, v)), whose = (f: number) => Math.floor(f / 100) - 1;
  for (let y = 0; y < H; y++) for (let left = y * W, last = again ? nearRow[y + 1]! : left + W, j = again ? nearRow[y]! : left; j < last; j++) {
    const i = again ? nearAt[j]! : j, x = i - left, f = faces[i]!; if (f === NONE) continue;
    const a = x < W - 1 ? faces[i + 1]! : f, b = x ? faces[i - 1]! : f, c = y < H - 1 ? faces[i + W]! : f, e = y ? faces[i - W]! : f; if (a === f && b === f && c === f && e === f) continue; const g = Math.min(a, b, c, e);
    if (f >= 100) { if (g < f) dot[i] = wall[g >= 100 ? Math.min(whose(f), whose(g)) : whose(f)]!; } else if (g === NONE) dot[i] = edge[f + LOW]!; else if ((a > f && a < 100) || (b > f && b < 100) || (c > f && c < 100) || (e > f && e < 100)) dot[i] = inner[f + LOW]!;
  }
}
/** One drawing of the spiral on the page of whole dots, from the near beams to the far ones. At `t` the piano and the drums play on it (_sleep-penrose-music.ts). `moved` is where
 *  the view of this drawing is, and `again` draws only the dots near an edge of the first drawing (`nearAt`). */
function once(p: Hand, v: View, t: number, moved: P2, again: boolean, bare?: ReadonlySet<number>, hidden?: Uint8Array) {
  const look = lookOf(v, t), { c0, s0 } = turnOf(v);
  for (let x = 0; x < W; x++) { const X = (x + 0.5 - v.mid[0]) / WIDE; colC[x] = X * c0; colS[x] = X * s0; }
  open.set(again || hidden ? SHUT : CLEAR);
  if (again) for (let j = 0; j < nearRow[H]!; j++) { const i = nearAt[j]!; faces[i] = NONE; if (!hidden?.[i]) open[i] = i; }
  else { faces.fill(NONE); if (hidden) for (let i = 0; i < faces.length; i++) if (!hidden[i]) open[i] = i; }
  beams(p.dots, look, v, t, bare); ground(p.dots, look, v, again, hidden); outline(p.dots, look, v, again); lamps(p, look, v, t, moved);
}
const fine = new HalfDots(W, H), near = new Uint8Array(W * H);
/** The dots that are 1 in `near`, row after row. Those of the row y are from `nearRow[y]` to `nearRow[y + 1]`. */
const nearAt = new Int32Array(W * H), nearRow = new Int32Array(H + 1);
/** Where the view is moved to for each drawing of `penrose`, in dots: a quarter to each side while they run, and only up and down in the fast fall. */
const FOUR: readonly P2[] = [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]], TWO: readonly P2[] = [[0, 0.25], [0, -0.25]];
/** The spiral at `t`, with `also` on it (the words on the beams). The view moves by less than a dot in a frame. A hard edge can only jump by a whole dot, and each edge jumps
 *  at another time, so all of it jitters (the director). Tones between two colours stop that, but they are a blur (the director). So the spiral has half dots with hard edges: it is drawn
 *  some times, each time moved by half a dot, and each drawing gives its own half dots. Only the dots near an edge of the first drawing (`near`) are drawn again.
 *  A dot that is 1 in `hidden` is under a thing that comes on top, so no beam is drawn there. */
export function penrose(p: Hand, v: View, t: number, bare?: ReadonlySet<number>, also?: (v: View) => void, hidden?: Uint8Array): HalfDots {
  const all = beatOf(t) < DIVE + 2.5 ? FOUR : TWO, d = p.dots;
  all.forEach((at, k) => {
    const w = { ...v, mid: [v.mid[0] + at[0], v.mid[1] + at[1]] as P2 }; once(p, w, t, at, k > 0, bare, hidden); also?.(w);
    if (k) share(d, all === TWO, k); else { edges(d); fine.all(d); }
  });
  fine.base.set(d); return fine;
}
/** Marks the dots of `near`: those beside an edge between two colours. */
function edges(d: Uint32Array) {
  near.fill(0); for (let i = W; i < d.length - 2 * W; i++) { const c = d[i]!; if (c !== d[i + 1]) near[i - 1] = near[i] = near[i + 1] = near[i + 2] = near[i - W] = near[i + 1 - W] = near[i + W] = near[i + 1 + W] = 1; if (c !== d[i + W]) near[i - W] = near[i] = near[i + W] = near[i + 2 * W] = 1; }
  near.fill(1, 0, W); near.fill(1, d.length - 2 * W);
  let n = 0; for (let y = 0, i = 0; y < H; y++) { nearRow[y] = n; for (let x = 0; x < W; x++, i++) { nearAt[n] = i; n += near[i]!; } } nearRow[H] = n;
}
/** The drawing `k` gives its own half dots near an edge: the lower two of each dot when there are only `two` drawings, and else one of the four. */
function share(d: Uint32Array, two: boolean, k: number) {
  const f = fine.dots; for (let y = 0; y < H; y++) for (let j = nearRow[y]!; j < nearRow[y + 1]!; j++) { const i = nearAt[j]!, c = d[i]!, q = y * 2 * W2 + (i - y * W) * 2; if (two) f[q + W2] = f[q + W2 + 1] = c; else f[q + (k & 1) + (k >> 1) * W2] = c; }
}
/** Small lamps on the two edges of the beams that have no houses: a pair for each key of the piano on the upper edge, and the kick runs along the lower one. They are squares
 *  in one straight row, also on the steep beams. All numbers here are half dots, and `moved` says which of them this drawing has. */
function lamps(p: Hand, look: Look, v: View, t: number, moved: P2) {
  for (const o of ORDER) {
    const size = v.unit * v.rho ** o; if (size < 9 || soft(ramp(v.side + o, TOWN, TOWN + GROWN)) >= 0.3) continue;
    const deep = o - v.deep, kick = kickAt(t, deep) > 0.3, angle = Math.PI / 2 - o * THIRD, s = Math.sin(angle), c = Math.cos(angle), flat = Math.abs(c) < 0.01, n = Math.max(2, Math.round(size / 16)), light = (((o - 1) % 3) + 3) % 3 === 0, ink = abgr(mix(light ? '#f08c3c' : '#ffe05c', look.air, airAt(v, o))), mx = v.mid[0] - moved[0], my = v.mid[1] - moved[1], ox = moved[0] < 0 ? 1 : 0, oy = moved[1] < 0 ? 1 : 0; keysAt(t, deep, pressed, FIRST);
    for (let q = -9; q <= 9; q++) for (const low of [false, true]) if (low ? kick : pressed[q + FIRST]! > 0.12) for (const half of [0.25, 0.75]) {
      const along = (q - 0.5 + half) * 0.32 * size, out = (MID + FRONT * (low ? 0.82 : 0.13)) * size, w = flat ? n * 2 : n; let x = Math.round(2 * (mx + WIDE * (c * out + s * along))), y: number;
      // on a steep beam all lamps of a row have the same x + y, or x - y
      if (flat) { y = Math.round(2 * (my + s * out)); x -= n; } else { const way = c * s > 0 ? 1 : -1, row = Math.round(2 * (my + way * mx + (s + way * WIDE * c) * out)); y = row - way * x; if (way > 0) y -= n - 1; }
      for (let b = y; b < y + n; b++) for (let a = x; a < x + w; a++) { if ((a & 1) !== ox || (b & 1) !== oy) continue; const X = a >> 1, Y = b >> 1; if (X >= 0 && Y >= 0 && X < W && Y < H && faces[Y * W + X] === o - 1) p.dots[Y * W + X] = ink; }
    }
  }
}

// ---- paint on the beams ---------------------------------------------------------------------------------------------------------------------------
/** A letter that is painted on a beam: its dots, the number of the beam, which strip, its place along the beam and its height, both in units of the beam. */
export interface Paint { glyph: { at: readonly P2[]; w: number; h: number }; beam: number; strip: 'inner' | 'outer'; along: number; high: number }
/** Paints it on the page of `penrose`, only where its face is seen, so a nearer beam covers it. It goes with the beam and gets larger with it. On the
 *  two steep beams its top is to the outside, so that it is never upside down. `gone` (0 to 1) wears it off. */
export function paint(p: Hand, v: View, { glyph: { at, w, h }, beam, strip, along, high }: Paint, ink: string, gone = 0) {
  const o = beam - v.side, size = v.unit * v.rho ** o, angle = Math.PI / 2 - o * THIRD, floor = ((beam % 3) + 3) % 3 === 0, way = floor ? 1 : -1, face = strip === 'inner' ? o : o - 1, off = strip === 'inner' ? 1 + STEP / 2 : MID + FRONT / 2;
  // across the strip, and along it, for one unit on the page
  const bx = WIDE * Math.cos(angle) * size, by = Math.sin(angle) * size, ax = WIDE * Math.sin(angle) * size, ay = -Math.cos(angle) * size, one = high / 16, long = hypot(ax, ay), thick = Math.abs(bx * ay - by * ax) / long, slim = (one * thick) / long, side = Math.sign(-bx * ay + by * ax);
  const X = v.mid[0] + bx * off + ax * along, Y = v.mid[1] + by * off + ay * along, rx = ax * slim * way, ry = ay * slim * way, dx = ((-ay * side) / long) * thick * one * way, dy = ((ax * side) / long) * thick * one * way, det = rx * dy - ry * dx, reach = Math.ceil((Math.abs(rx) + Math.abs(ry) + Math.abs(dx) + Math.abs(dy)) * 9);
  if (X < -reach || Y < -reach || X > W + reach || Y > H + reach || hypot(dx, dy) < 0.4) return; const on = new Uint8Array(w * h), c = abgr(ink); for (const [a, b] of at) if (hash(a, b, beam, w) >= gone) on[b * w + a] = 1;
  // a corner of a dot is this far from its middle on the letter at most, so a dot with its middle farther out has no paint
  const farA = (0.3 * (Math.abs(dx) + Math.abs(dy))) / Math.abs(det) + 0.001, farB = (0.3 * (Math.abs(rx) + Math.abs(ry))) / Math.abs(det) + 0.001;
  const hit = (x: number, y: number) => { const a = Math.floor((x * dy - y * dx) / det + w / 2), b = Math.floor((y * rx - x * ry) / det + h / 2); return a >= 0 && b >= 0 && a < w && b < h && on[b * w + a] === 1; };
  // (the box round the letter, with a dot of room)
  const wide = (Math.abs(rx) * w + Math.abs(dx) * h) / 2 + 1, tall = (Math.abs(ry) * w + Math.abs(dy) * h) / 2 + 1;
  for (let y = Math.max(0, Math.floor(Y - tall)); y <= Math.min(H - 1, Y + tall); y++) for (let x = Math.max(0, Math.floor(X - wide)); x <= Math.min(W - 1, X + wide); x++) { if (faces[y * W + x] !== face) continue; const q = x + 0.5 - X, e = y + 0.5 - Y, a = (q * dy - e * dx) / det + w / 2, b = (e * rx - q * ry) / det + h / 2; if (a < -farA || b < -farB || a > w + farA || b > h + farB) continue; if (hit(q - 0.3, e - 0.3) || hit(q + 0.3, e + 0.3) || hit(q + 0.3, e - 0.3) || hit(q - 0.3, e + 0.3)) p.dots[y * W + x] = c; }
}
