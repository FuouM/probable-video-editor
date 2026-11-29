// Plate 4 · Interlude (69.526 .. 80.814): Multiplayer Character Creator ("Twitch Plays Dr. Kidori"). One static shot.
//   stage   Teto fills the middle of the picture on a turntable, a big puppet that the chat plays with
//   rails   the menus run down both sides (HAIR, FACE, sliders | LEGS, POSE, TOGGLES) like a character select screen
//   cursors live multiplayer cursors click the menus, and some take hold of her and drag her parts (a drill, her
//           hand, her cheek, her head); she answers each one. ｱﾘｶﾞﾄｳ (76.40): she bows. ユ！ (80.40): EXPORT.
import type * as THREE from 'three';
import type { PostOverrides } from '@pve/engine/scene';
import { NO_FILM_POST } from '@pve/engine/post';
import { dialUp } from '@pve/engine/jpeg';
import { clamp01, lerp, prog, rnd, smooth, springImpulse } from '@pve/engine/util';
import type { AudioData } from '@pve/engine/audio';
import { FONT, P, Plate, hold, label, tone } from './_print2d';
import { burst, circle, flash, grid } from '@pve/engine/draw2d';
import { ease, easeIO, pose, pulse, tetoAt } from './_kit';
import { bubble } from './_type2d';
import { streamed } from '@pve/engine/lyricline';
import { NEWS_CUT, NEWS_FRAME, newsMic, newsYu } from './_news';
import { DRAWER, SPIDER, WILD, express, mixPoses, type CastPose, type Genes, type Hair, type Legs, type PoseName } from './_cast';
import { spiderRig } from './_gamelab';
import { BEAT, barAt, barBeat } from './_time';

/** The spidertron of chorus 1 on the turntable: its feet land on the plate, and it steps in place. */
const TURNTABLE_SPIDER = { ...SPIDER, reach: [340, 380, 340] as const, stride: 30 };

const PROMPT = '皆の苦手な物を\n教えて欲しい';
const THANKS = 'ｱﾘｶﾞﾄｳ\n皆様の弱点を学習しました';
const THANKS_AT = 76.4;

/** Everything the live multiplayer cursors can edit in the character creator. */
interface State { genes: Genes; pose: PoseName; scale: number; mirror: boolean; copies: number; blush: boolean }
const START: State = { genes: { ...WILD }, pose: 'idle', scale: 1, mirror: false, copies: 1, blush: false };

/** Menu button definition: exact UI coordinates so live cursors fly to & click the real button! */
interface Btn { id: string; label: string; x: number; y: number; w: number; h: number; apply: (s: State) => State; active: (s: State) => boolean }

// ---------- The layout: a rail of menus down each side (inner width RAIL), the stage between them ----------
const LX = 36, RX = 1532, RAIL = 352;
/** Her feet on the turntable in the middle of the stage, and her size (px per unit) before the SIZE edits. */
const STAGE = { x: 960, y: 1000, s: 0.74 };

function makeGrid(
  items: { id: string; label: string; apply: (s: State) => State; active: (s: State) => boolean }[],
  x0: number, y0: number, cols: number, bw: number, bh: number, gx: number, gy: number,
): Btn[] {
  return items.map((it, i) => ({
    ...it,
    x: x0 + (i % cols) * (bw + gx),
    y: y0 + Math.floor(i / cols) * (bh + gy),
    w: bw,
    h: bh,
  }));
}

const HAIR_BTNS = makeGrid(
  ([
    ['h_drill', 'ドリル', 'drill'],
    ['h_hammer', '鈍器', 'hammer'],
    ['h_saw', '鋸', 'saw'],
    ['h_spike', 'トゲ', 'spike'],
    ['h_ribbon', 'ほどけ', 'ribbon'],
    ['h_cube', '角', 'cube'],
    ['h_syringe', '注射器', 'syringe'],
    ['h_scissor', 'ハサミ', 'scissor'],
    ['h_plug', 'コード', 'plug'],
    ['h_wing', '翼', 'wing'],
    ['h_horn', 'ツノ', 'horn'],
    ['h_bun', '団子', 'bun'],
  ] as [string, string, Hair][]).map(([id, lbl, hair]) => ({
    id, label: lbl,
    apply: (s: State): State => ({ ...s, genes: { ...s.genes, hair, flip: false } }),
    active: (s: State) => s.genes.hair === hair,
  })),
  LX, 134, 3, 112, 50, 8, 8,
);

const LEG_BTNS = makeGrid(
  ([
    ['l_own', '通常', 'own'],
    ['l_tagame', 'タガメ', 'tagame'],
    ['l_spring', 'バネ', 'spring'],
    ['l_blade', '義足', 'blade'],
    ['l_wheel', 'タイヤ', 'wheel'],
    ['l_tent', '触手', 'tentacle'],
  ] as [string, string, Legs][]).map(([id, lbl, legs]) => ({
    id, label: lbl,
    apply: (s: State): State => ({ ...s, genes: { ...s.genes, legs } }),
    active: (s: State) => s.genes.legs === legs,
  })),
  RX, 134, 2, 172, 48, 8, 8,
);

const FACE_BTNS = makeGrid(
  [
    { id: 'e_open', label: '目:通常', apply: (s: State): State => ({ ...s, genes: { ...s.genes, eyes: 'open' } }), active: (s: State) => s.genes.eyes === 'open' },
    { id: 'e_band', label: '目:隠', apply: (s: State): State => ({ ...s, genes: { ...s.genes, eyes: 'band' } }), active: (s: State) => s.genes.eyes === 'band' },
    { id: 'e_dream', label: '目:泣', apply: (s: State): State => ({ ...s, genes: { ...s.genes, eyes: 'dream' } }), active: (s: State) => s.genes.eyes === 'dream' },
    { id: 'e_dizzy', label: '目:渦', apply: (s: State): State => ({ ...s, genes: { ...s.genes, eyes: 'dizzy' } }), active: (s: State) => s.genes.eyes === 'dizzy' },
    { id: 'e_x', label: '目:×', apply: (s: State): State => ({ ...s, genes: { ...s.genes, eyes: 'x' } }), active: (s: State) => s.genes.eyes === 'x' },
    { id: 'm_flat', label: '口:通常', apply: (s: State): State => ({ ...s, genes: { ...s.genes, mouth: 'flat' } }), active: (s: State) => s.genes.mouth === 'flat' },
    { id: 'm_taped', label: '口:貼付', apply: (s: State): State => ({ ...s, genes: { ...s.genes, mouth: 'taped' } }), active: (s: State) => s.genes.mouth === 'taped' },
    { id: 'm_shout', label: '口:叫', apply: (s: State): State => ({ ...s, genes: { ...s.genes, mouth: 'shout' } }), active: (s: State) => s.genes.mouth === 'shout' },
    { id: 'm_smile', label: '口:笑', apply: (s: State): State => ({ ...s, genes: { ...s.genes, mouth: 'smile' } }), active: (s: State) => s.genes.mouth === 'smile' },
    { id: 'm_stamp', label: '印:偽', apply: (s: State): State => ({ ...s, genes: { ...s.genes, stamp: !s.genes.stamp } }), active: (s: State) => s.genes.stamp },
  ],
  LX, 450, 2, 172, 46, 8, 8,
);

const POSE_BTNS = makeGrid(
  ([
    ['p_idle', '立ち', 'idle'],
    ['p_wave', '手振り', 'wave'],
    ['p_ears', '耳塞ぎ', 'coverEars'],
    ['p_sleep', '居眠り', 'sleep'],
    ['p_res', '踏ん張', 'resist'],
    ['p_vic', '跳躍', 'victory'],
  ] as [string, string, PoseName][]).map(([id, lbl, p]) => ({
    id, label: lbl,
    apply: (s: State): State => ({ ...s, pose: p }),
    active: (s: State) => s.pose === p,
  })),
  RX, 380, 2, 172, 48, 8, 8,
);

const TOGGLE_BTNS = makeGrid(
  [
    { id: 't_mir', label: '反転 MIRROR', apply: (s: State): State => ({ ...s, mirror: !s.mirror }), active: (s: State) => s.mirror },
    { id: 't_dup', label: '分身 COPY+', apply: (s: State): State => ({ ...s, copies: s.copies >= 3 ? 1 : s.copies + 1 }), active: (s: State) => s.copies > 1 },
    { id: 't_blush', label: '照れ BLUSH', apply: (s: State): State => ({ ...s, blush: !s.blush }), active: (s: State) => s.blush },
    { id: 't_big', label: '拡大 SIZE+', apply: (s: State): State => ({ ...s, scale: s.scale > 1.15 ? 0.72 : Math.min(1.25, s.scale + 0.16) }), active: (s: State) => s.scale > 1.05 },
    { id: 't_drill', label: 'ドリル盛', apply: (s: State): State => ({ ...s, genes: { ...s.genes, size: s.genes.size > 1.4 ? 0.8 : 1.65 } }), active: (s: State) => s.genes.size > 1.2 },
    { id: 't_reset', label: '元に戻せ', apply: (): State => ({ ...START, genes: { ...WILD } }), active: () => false },
  ],
  RX, 626, 2, 172, 48, 8, 8,
);

const ALL_BTNS: Btn[] = [...HAIR_BTNS, ...LEG_BTNS, ...FACE_BTNS, ...POSE_BTNS, ...TOGGLE_BTNS];

/** Live multiplayer cursor identities (Figma/Miro-style user tags). */
const CURSORS = [
  { name: '@kusa_99', col: P.red },
  { name: '@doc_04', col: P.ink },
  { name: '@teto_love', col: P.green },
  { name: '@anon_77', col: P.ink },
  { name: '@mod_cli', col: P.red },
  { name: '@xX_utau', col: P.ink },
  { name: '@bug_fan', col: P.red },
  { name: '@viewer42', col: P.green },
  { name: '@normie', col: P.ink },
  { name: '@chaotic', col: P.red },
  { name: '@user_08', col: P.ink },
  { name: '@flip_it', col: P.green },
];

interface Edit { at: number; btn: Btn; cursorIdx: number; cx: number; cy: number }
const BLEND = 0.22;

// The music of the interlude. User bars count from 1: bar N is barAt(a, N - 1)
/** The rising notes of bar 53 beats 3-4 (eight sixteenths): a cursor drags her left drill up a notch on each. How
 *  many notches at u (each lands in 0.04 s with a little overshoot). */
function risingSteps(a: AudioData, u: number): number {
  const n0 = barAt(a, 52) + 2 * BEAT;
  let n = 0;
  for (let k = 0; k < 8; k++) {
    const age = u - (n0 + (k * BEAT) / 4);
    if (age >= 0) n += ease(clamp01(age / 0.04)) + 0.4 * springImpulse(age, 9, 0.35);
  }
  return n;
}

/** The two snares of bar 57 beat 3 (s). */
function snaresOf(a: AudioData): number[] {
  return a.events('snare', barAt(a, 56) + 2 * BEAT - 0.05, barAt(a, 56) + 3 * BEAT - 0.1).map(([at]) => at);
}

/** The ユ！ that cuts off the wonky notes and the two snares at the end (s, as it shows on the picture). */
const YU_CUT = NEWS_CUT.yu;

/** What the chat does on each wonky note (bar 56 to the ユ！, the melody onsets there, the two snares of bar 57 beat 3
 *  among them): two cursors yank the parameter sliders, so her drills (`drill`) jump in size and her body (`scale`,
 *  about her feet: she stays planted on the turntable) a little. */
interface Wonk { drill: number; scale: number }
const WONK_REST: Wonk = { drill: 1, scale: 1 };
const WONKS: Wonk[] = [
  { drill: 1.7, scale: 0.97 }, { drill: 0.6, scale: 1.03 }, { drill: 1.4, scale: 1.015 }, { drill: 0.8, scale: 0.965 },
  { drill: 1.9, scale: 1 }, { drill: 0.5, scale: 1.03 }, { drill: 1.3, scale: 0.975 }, { drill: 1, scale: 1.035 },
];

/** The onsets of the wonky notes (s). */
function wonkNotes(a: AudioData): number[] {
  return a.events('melody', barAt(a, 55) - 0.02, YU_CUT).map(([at]) => at);
}

/** The wonky state at u: each note jumps to its target on a jelly spring (it overshoots and wobbles in). */
function wonkyAt(a: AudioData, u: number): Wonk {
  const notes = wonkNotes(a);
  let k = -1;
  for (let j = 0; j < notes.length && notes[j]! <= u; j++) k = j;
  if (k < 0 || u >= YU_CUT) return WONK_REST;
  const src = k ? WONKS[(k - 1) % WONKS.length]! : WONK_REST, dst = WONKS[k % WONKS.length]!;
  const age = u - notes[k]!, j = 1 - Math.exp(-age * 12) * Math.cos(age * 28);
  return { drill: lerp(src.drill, dst.drill, j), scale: lerp(src.scale, dst.scale, j) };
}

/** The live chat over the stage, behind her (danmaku): what the viewers type. */
const CHAT = ['草', '88888888', 'ドリル直せ', 'もっと普通にしろ', '高い所', '暗い所', 'かわいい', '触手はやめろ', 'wwwww', '平均値へ', 'テトさん!?', '分身しろ', '学習中...', 'キターー!!', 'かわいそう', 'もっと盛れ', '神回', '先生wwww'];
/** The chat on a dial-up (JPEG) note: the stream stalls. */
const CHAT_LAG = ['ラグい', '回線重い', 'カクカク', '読み込み中...', '画質ｗ', '止まった?', 'F5', '鯖落ち'];
/** The chat on the wonky notes: one comment a note, each typed in its own odd style (NicoNico comment art): its glyphs
 *  on a fixed wave, a thick outline, a column down the screen, stretched wide, squashed tall, spinning, on an
 *  ink box, up and down a scale, upside down, jittering, and a giant one fixed at the bottom. */
type WStyle = 'wave' | 'outline' | 'tate' | 'wide' | 'tall' | 'spin' | 'box' | 'stairs' | 'flip' | 'jitter' | 'giant';
const WONK_CHAT: [WStyle, string][] = [
  ['wave', 'おんていが〜'], ['outline', 'ぐにゃぁ'], ['tate', '酔う酔う'], ['wide', 'のびーる'], ['tall', 'ちぢむ'], ['spin', 'ぐるぐる'],
  ['box', 'やめたげて'], ['stairs', 'ドレミレド'], ['flip', 'さかさま'], ['jitter', 'バグった'], ['giant', '仕様です'],
];

/** Draw the wonky-note comment `k` of style `s` at x, y (its left end on the baseline), `age` s after its note. */
function wonkComment(c: CanvasRenderingContext2D, s: WStyle, txt: string, x: number, y: number, age: number, k: number) {
  const size = s === 'giant' ? 130 : s === 'outline' ? 80 : 60;
  c.save();
  c.font = `900 ${size}px ${FONT.gothic}`;
  c.textBaseline = 'alphabetic';
  const glyphs = [...txt], w = c.measureText(txt).width;
  const ink = (g: string, gx: number, gy: number, fill: string, stroke: number) => {
    if (stroke) { c.lineJoin = 'round'; c.lineWidth = stroke; c.strokeStyle = P.ink; c.strokeText(g, gx, gy); }
    c.fillStyle = fill; c.fillText(g, gx, gy);
  };
  // glyph by glyph: each at its own place along the line
  const each = (fill: string, stroke: number, off: (i: number) => [number, number]) => {
    let gx = 0;
    glyphs.forEach((g, i) => { const [dx, dy] = off(i); ink(g, x + gx + dx, y + dy, fill, stroke); gx += c.measureText(g).width; });
  };
  if (s === 'wave') each(P.red, 8, (i) => [0, Math.round(30 * Math.sin(i * 0.9))]);
  else if (s === 'outline') each(P.paper, 14, () => [0, 0]);
  else if (s === 'tate') glyphs.forEach((g, i) => ink(g, x, y + i * size * 1.05, P.ink, 0));
  else if (s === 'wide' || s === 'tall') {
    c.translate(x, y); c.scale(s === 'wide' ? 2.2 : 0.55, s === 'wide' ? 0.75 : 1.9);
    ink(txt, 0, 0, P.red, 8);
  } else if (s === 'spin') {
    c.translate(x + w / 2, y - size / 3); c.rotate(age * 9);
    ink(txt, -w / 2, size / 3, P.ink, 0);
  } else if (s === 'box') {
    c.fillStyle = P.ink; c.fillRect(x - 14, y - size, w + 28, size * 1.25);
    ink(txt, x, y, P.paper, 0);
  } else if (s === 'stairs') each(P.ink, 0, (i) => [0, -Math.round(34 * (2 - Math.abs(i - 2)))]);
  else if (s === 'flip') {
    c.translate(x + w / 2, y - size / 3); c.rotate(Math.PI);
    ink(txt, -w / 2, size / 3, P.ink, 0);
  } else if (s === 'jitter') {
    const jr = rnd(Math.floor(age * 12) * 13 + k);
    each(P.red, 6, () => [Math.round((jr() - 0.5) * 30), Math.round((jr() - 0.5) * 40)]);
  } else ink(txt, x - w / 2, y, P.red, 16);
  c.restore();
}

/** One comment: when it comes in at the right of the stage, its row (0 at the top), its text, red (a note of the music)
 *  or grey, and how fast it runs (px/s). */
interface Comment { at: number; row: number; txt: string; red: boolean; speed: number }
/** The rows of the chat. */
const ROWS = 7;

/** A part of her that a cursor takes hold of. `params`: the wonky notes, two cursors yank the parameter sliders. */
type Part = 'drillR' | 'drillL' | 'hand' | 'cheek' | 'head' | 'params';
/** A grab: cursor `cursor` takes hold of `part` at `at` and lets go at `end` (s). */
interface Grab { part: Part; at: number; end: number; cursor: number }
/** How much a grab holds at u: 0 before, 1 while it holds, back to 0 just after it lets go. */
const held = (g: Grab, u: number) => smooth((u - g.at) / 0.12) * (1 - smooth((u - g.end) / 0.12));

/** Draw one crisp Figma-style live multiplayer arrow cursor with username pill & click ripple. `pinch`: it holds a
 *  part of her (a red grip ring at its tip). */
function drawCursor(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  name: string,
  col: string,
  clickAge: number,
  pinch = false,
) {
  c.save();
  // expanding crisp click ring on button press (zero alpha fade: shrinks stroke width cleanly!)
  if (clickAge >= 0 && clickAge < 0.28) {
    const u = clickAge / 0.28;
    circle(c, x, y, 8 + u * 34);
    c.strokeStyle = col === P.paper ? P.ink : col;
    c.lineWidth = Math.max(1.2, 5 * (1 - u));
    c.stroke();
  }
  if (pinch) {
    circle(c, x, y, 13);
    c.lineWidth = 6; c.strokeStyle = P.ink; c.stroke();
    c.lineWidth = 3; c.strokeStyle = P.red; c.stroke();
  }
  const press = (clickAge >= 0 && clickAge < 0.12) || pinch ? 0.84 : 1;
  c.translate(x, y);
  c.scale(press, press);
  // sharp vector mouse pointer arrow
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 30);
  c.lineTo(8, 22);
  c.lineTo(14, 33);
  c.lineTo(20, 30);
  c.lineTo(14, 19);
  c.lineTo(24, 19);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 2.6;
  c.strokeStyle = P.paper;
  c.stroke();
  c.lineWidth = 1.4;
  c.strokeStyle = P.ink;
  c.stroke();
  // Figma-style username pill tag attached to the cursor tail
  const tw = name.length * 11 + 18;
  c.fillStyle = col;
  c.fillRect(16, 22, tw, 24);
  c.strokeStyle = P.ink;
  c.lineWidth = 2;
  c.strokeRect(16, 22, tw, 24);
  label(c, name, 24, 40, { size: 17, font: 'mono', color: P.paper });
  c.restore();
}

// The cursor motion of sardine's player track (projects/sardine/video/scenes/_playerTrack.ts), at 1920 px: a hand's
// travel time for a distance, a path that bends a little, eases out, overshoots and corrects, an arrival 2 frames
// before the click, and an idle twitch
type Vec2 = [number, number];
/** One move of a cursor (s, px). `bend`: how far the middle of the path bulges sideways, a share of its length. */
interface Seg { t0: number; t1: number; from: Vec2; to: Vec2; bend: number }
/** A frame at 30 fps: a move arrives this long before its click (2 frames). */
const LEAD = 2 / 30;
/** The travel time of a hand for a move of `dist` px. */
const travel = (dist: number) => Math.max(0.16, Math.min(0.5, 0.16 + dist / 3300));
/** Where a move is at u (0..1): a quadratic curve bent by `bend`, eased out to a little past its end, then back. */
function moveAt(s: Seg, u: number): Vec2 {
  const dx = s.to[0] - s.from[0], dy = s.to[1] - s.from[1], dist = Math.hypot(dx, dy);
  if (dist < 1) return s.to;
  const dir: Vec2 = [dx / dist, dy / dist], ov = Math.min(18, 0.05 * dist), end: Vec2 = [s.to[0] + dir[0] * ov, s.to[1] + dir[1] * ov];
  const OV = 0.78;
  if (u >= OV) {
    const k = smooth((u - OV) / (1 - OV));
    return [lerp(end[0], s.to[0], k), lerp(end[1], s.to[1], k)];
  }
  const q = ease(u / OV);
  const mx = (s.from[0] + end[0]) / 2 - dir[1] * dist * s.bend, my = (s.from[1] + end[1]) / 2 + dir[0] * dist * s.bend;
  const a = (1 - q) * (1 - q), b = 2 * (1 - q) * q, c = q * q;
  return [a * s.from[0] + b * mx + c * end[0], a * s.from[1] + b * my + c * end[1]];
}

/** Off the screen on the side nearest p, a little lower: where a cursor comes from and goes back to. */
const offAt = (p: Vec2): Vec2 => [p[0] < 960 ? -90 : 2010, p[1] + 120];

export default class Interlude extends Plate {
  private edits: Edit[] = [];
  private states: State[] = [START];
  private grabs: Grab[] = [];
  /** The moves of each cursor (`CURSORS` order). */
  private tracks: Seg[][] = [];

  /** The chat (`Comment`), in order of `at`. */
  private chat: Comment[] = [];

  protected override async setup() {
    const t0 = this.ctx.start, t1 = this.ctx.end, a = this.ctx.audio;
    const b = barBeat(a);
    // the cursors that take hold of her, on the music: a drill pulled out on bar 50, her hand lifted to wave and her
    // cheek poked on bar 52, her left drill dragged up a notch a note on the rising notes of bar 53, three pats on her
    // head on bar 54, two cursors on her drills shake her on the wonky notes of bars 56-57
    this.grabs = [
      { part: 'drillR', at: b(50, 3), end: b(51, 1), cursor: 0 },
      { part: 'hand', at: b(52, 1), end: b(52, 3) - 0.04, cursor: 2 },
      { part: 'cheek', at: b(52, 3), end: b(53, 1) - 0.08, cursor: 3 },
      { part: 'drillL', at: b(53, 3) - 0.12, end: b(54, 1) + 0.12, cursor: 1 },
      { part: 'head', at: b(54, 1), end: b(54, 4), cursor: 7 },
      { part: 'params', at: b(56, 1), end: YU_CUT, cursor: 9 },
      { part: 'params', at: b(56, 1), end: YU_CUT, cursor: 10 },
    ];
    // the clicks on the menus, between the grabs and the bow (it speeds up on the arp solo 75.8 .. 78.0)
    const wonkFrom = b(56, 1);
    const busy = (u: number) => this.grabs.some((g) => g.part !== 'params' && u > g.at - 0.4 && u < g.end + 0.2) || (u > THANKS_AT - 0.2 && u < THANKS_AT + 0.9) || (u > wonkFrom - 0.4 && u < YU_CUT + 0.2);
    const r = rnd(404);
    let curT = t0 + 0.3;
    let idx = 0;
    const clicks: (Omit<Edit, 'cursorIdx'> & { cursor?: number })[] = [];
    const at = (btn: Btn, u: number, rr = r) => ({ at: u, btn, cx: btn.x + btn.w * (0.28 + rr() * 0.44), cy: btn.y + btn.h * (0.3 + rr() * 0.4) });
    while (curT < t1 - 0.55) {
      const gap = curT < 75.8 ? 0.3 + r() * 0.22 : curT < 78.0 ? 0.16 + r() * 0.1 : 0.26 + r() * 0.16;
      // pick a button (reset only now and then, so the edits stack)
      let btn = ALL_BTNS[Math.floor(r() * ALL_BTNS.length)]!;
      if (btn.id === 't_reset' && r() < 0.72) btn = ALL_BTNS[Math.floor(r() * (ALL_BTNS.length - 1))]!;
      const e = at(btn, curT);
      if (!busy(curT)) clicks.push(e);
      curT += gap;
    }
    // the wonky notes: on each one the chat clicks a variant of each menu at once (hair, legs, face, pose, a toggle),
    // so all of her changes on the note (no reset: the edits stack; no 分身: she stays one; no 跳躍 and no 拡大 SIZE+:
    // she stays where she stands, at her size)
    const MENUS = [HAIR_BTNS, LEG_BTNS, FACE_BTNS, POSE_BTNS.filter((x) => x.id !== 'p_vic'), TOGGLE_BTNS.filter((x) => !['t_reset', 't_dup', 't_big'].includes(x.id))], wr = rnd(505);
    for (const n of wonkNotes(a)) for (const menu of MENUS) clicks.push(at(menu[Math.floor(wr() * menu.length)]!, n, wr));
    // before the rising notes the cursor that drags her left drill clicks ドリル first: her hair is drills when it pulls
    // (another hair has no drill that grows)
    const dl = this.grab('drillL'), drillBtn = HAIR_BTNS.find((x) => x.id === 'h_drill')!;
    clicks.push({ at: dl.at - 0.38, btn: drillBtn, cx: drillBtn.x + drillBtn.w / 2, cy: drillBtn.y + drillBtn.h / 2, cursor: dl.cursor });
    clicks.sort((x, y) => x.at - y.at);
    // the cursors take the clicks in turn (not the two on the sliders, 9 and 10, while they hold them); a click that
    // names its cursor keeps it
    for (const e of clicks) {
      if (e.cursor !== undefined) {
        this.edits.push({ at: e.at, btn: e.btn, cx: e.cx, cy: e.cy, cursorIdx: e.cursor });
        this.states.push(e.btn.apply(this.states[this.states.length - 1]!));
        continue;
      }
      while (e.at >= wonkFrom && e.at < YU_CUT && (idx % CURSORS.length === 9 || idx % CURSORS.length === 10)) idx++;
      this.edits.push({ ...e, cursorIdx: idx % CURSORS.length });
      this.states.push(e.btn.apply(this.states[this.states.length - 1]!));
      idx++;
    }
    // each cursor's path: it comes in from the side nearest its first button, goes from click to click, and leaves the
    // way it came when its next click is more than 1.4 s away
    this.tracks = CURSORS.map((_, ci) => {
      const segs: Seg[] = [], r2 = rnd(700 + ci);
      const move = (t0: number, from: Vec2, to: Vec2, t1 = t0 + travel(Math.hypot(to[0] - from[0], to[1] - from[1]))) => {
        segs.push({ t0, t1, from, to, bend: (r2() < 0.5 ? -1 : 1) * (0.07 + 0.1 * r2()) });
      };
      let pos: Vec2 | null = null, last = -Infinity, free = -Infinity;
      for (const e of this.edits.filter((x) => x.cursorIdx === ci)) {
        const to: Vec2 = [e.cx, e.cy];
        if (!pos || e.at - last > 1.4) {
          if (pos) { move(last + 0.3, pos, offAt(pos)); free = segs[segs.length - 1]!.t1; }
          pos = offAt(to);
        }
        const t1 = e.at - LEAD;
        move(Math.max(free, t1 - travel(Math.hypot(to[0] - pos[0], to[1] - pos[1]))), pos, to, t1);
        pos = to; last = e.at; free = t1;
      }
      if (pos) move(last + 0.3, pos, offAt(pos));
      return segs;
    });
    // the chat: a steady stream from before the cut (so the stage is full at its first frame); on each dial-up note a
    // burst of lag comments; on the rising notes one red comment a note, each a row higher, singing up the scale; a
    // few on the wonky notes
    const cr = rnd(808);
    for (let at = t0 - 3; at < t1; at += 0.16 + 0.14 * cr()) this.chat.push({ at, row: Math.floor(cr() * ROWS), txt: CHAT[Math.floor(cr() * CHAT.length)]!, red: false, speed: 480 + 120 * cr() });
    for (const n of [b(51, 4), b(51, 4.5), b(55, 3), b(55, 3.5), b(55, 4)]) {
      for (let k = 0; k < 4; k++) this.chat.push({ at: n + 0.03 * k, row: (k * 2 + Math.floor(cr() * 2)) % ROWS, txt: CHAT_LAG[Math.floor(cr() * CHAT_LAG.length)]!, red: false, speed: 700 });
    }
    ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド↑'].forEach((txt, k) => this.chat.push({ at: b(53, 3) + (k * BEAT) / 4, row: ROWS - 1 - (k % ROWS), txt, red: true, speed: 620 }));
    this.chat.sort((x, y) => x.at - y.at);
  }

  /** Cursor ci at t (px): on its move, or where its last move ended (a pixel twitch now and then), or off the screen. */
  private cursorAt(ci: number, t: number): Vec2 {
    const segs = this.tracks[ci]!;
    let k = -1;
    for (let j = 0; j < segs.length && segs[j]!.t0 <= t; j++) k = j;
    if (k < 0) return segs.length ? segs[0]!.from : [-90, 540];
    const s = segs[k]!;
    if (t < s.t1) return moveAt(s, (t - s.t0) / (s.t1 - s.t0));
    const slot = Math.floor(t * 6), tw = rnd(slot * 31 + ci);
    return t - s.t1 > 0.4 && tw() < 0.3 ? [s.to[0] + (tw() < 0.5 ? -2 : 2), s.to[1] + (tw() < 0.5 ? 0 : 2)] : s.to;
  }

  private mixAt(u: number): [State, number][] {
    // at the ユ！ the export takes her as she was made: every edit is gone at once, on the hit (a blend through the
    // edits would switch her hair and legs through other variants on the way)
    if (u >= YU_CUT) return [[START, 1]];
    let n = 0;
    while (n < this.edits.length && this.edits[n]!.at <= u) n++;
    const out: [State, number][] = [];
    let above = 0;
    for (let j = n; j >= 0; j--) {
      const s = j === 0 ? 1 : smooth((u - this.edits[j - 1]!.at) / BLEND);
      out.push([this.states[j]!, s - above]);
      above = s;
      if (s >= 1) break;
    }
    return out;
  }

  /** Her size at u (px per unit): the stage size, half of what the SIZE edits do (she stays in the picture), and the
   *  BODY SCALE that the wonky notes yank (a little). */
  private scaleAt(u: number): number {
    return STAGE.s * (1 + 0.45 * (this.mixAt(hold(u, 24)).reduce((v, [x, w]) => v + w * x.scale, 0) - 1)) * wonkyAt(this.ctx.audio, hold(u, 24)).scale;
  }

  private grab(part: Part): Grab {
    return this.grabs.find((g) => g.part === part)!;
  }

  /** Her right hand as the cursor lifts it, in figure units at u: from her side up over her head in 0.3 s, where
   *  she waves with it once a beat, then back down. */
  private handAt(u: number): [number, number] {
    const g = this.grab('hand');
    const up = ease(clamp01((u - g.at) / 0.3)) * (1 - ease(clamp01((u - g.end) / 0.25)));
    const wave = u > g.at + 0.3 && u < g.end ? 70 * Math.sin(((u - g.at - 0.3) * 2 * Math.PI) / BEAT) : 0;
    return [lerp(-150, -250, up) + wave, lerp(-470, -1010, up)];
  }

  /** The pokes on her cheek and the pats on her head so far at u (springs that add up). */
  private taps(part: 'cheek' | 'head', u: number): number {
    const g = this.grab(part), at = part === 'cheek' ? [g.at, g.at + BEAT / 2] : [0, 1, 2].map((k) => g.at + k * BEAT);
    return at.reduce((s, x) => s + (u >= x ? springImpulse(u - x, part === 'cheek' ? 9 : 8, 0.32) : 0), 0);
  }

  /** Her pose at u. A pure function of u: the springs of each frame ask for the same times of the last seconds again
   *  (their replay grid), so the poses are kept by their time. */
  private bodyAt(u: number): CastPose {
    let p = this.bodies.get(u);
    if (!p) {
      if (this.bodies.size >= 2048) this.bodies.clear();
      this.bodies.set(u, (p = this.bodyOf(u)));
    }
    return p;
  }
  private readonly bodies = new Map<number, CastPose>();

  private bodyOf(u: number): CastPose {
    const a = this.ctx.audio, th = hold(u, 24);
    const ex = { turn: th * 2, snap: pulse(a, 'kick', th, 6, 0.4) };
    let turn = 0, nod = 0;
    // she recoils from each click (from the first click of a note only: the wonky notes click five at once)
    this.edits.forEach((e, i) => {
      const age = th - e.at;
      if (age <= 0 || age > 1.2 || (i && this.edits[i - 1]!.at === e.at)) return;
      turn += springImpulse(age, 2.8, 0.5) * (i % 2 ? 0.32 : -0.45);
      nod += springImpulse(age, 4, 0.5);
    });
    const mix = this.mixAt(th);
    const mirror = mix.reduce((m, [s, w]) => m + w * (s.mirror ? -1 : 1), 0);
    const m = mixPoses(mix.map(([s, w]) => [pose(a, u, s.pose, { ...express(s.genes, ex), vocal: 0, ...(s.blush ? { blush: true } : {}) }), w]));
    const look = m.look ?? [0, 0];
    // while a cursor holds her she faces us
    const grabW = Math.max(...this.grabs.map((g) => held(g, th)));
    const p: CastPose = {
      ...m,
      yaw: (0.25 * mirror + 0.52 * Math.tanh(turn)) * (1 - grabW),
      headPitch: (m.headPitch ?? 0) - 0.08 * Math.tanh(nod),
      look: [0.65 * mirror + 0.35 * look[0], -0.15 + 0.35 * look[1]],
    };

    // her right drill pulled out: it stretches with the pull and wobbles back when the cursor lets go; she stares at it
    {
      const g = this.grab('drillR'), w = held(g, th), pull = w * ease(clamp01((th - g.at - 0.04) / 0.3));
      const wob = th > g.end ? springImpulse(th - g.end, 7, 0.3) : 0;
      p.drillR = {
        ...p.drillR, stretch: (p.drillR?.stretch ?? 1) + 0.9 * pull + 0.25 * wob, size: (p.drillR?.size ?? 1) * (1 + 0.35 * pull),
        sway: (p.drillR?.sway ?? 0) + 0.9 * pull - 0.3 * wob,
      };
      if (w > 0.3) Object.assign(p, { look: [-0.85, -0.3], eyes: 'wide', browLift: 0.7, mouth: 'o' });
    }
    // her right hand lifted: the cursor carries it (an arm reach), she waves with it and smiles
    {
      const g = this.grab('hand'), w = held(g, th);
      if (w > 0) {
        const [x, y] = this.handAt(th);
        Object.assign(p, {
          reachR: [x, y, 70], reachWR: w, handR: 'open', mouth: 'smile',
          eyes: th > g.at + 0.35 ? 'happy' : 'wide', look: [-0.5, -0.6], blush: true,
        });
      }
    }
    // her cheek poked twice: she leans away from it each time, squints, blushes and pouts
    {
      const w = held(this.grab('cheek'), th), pk = this.taps('cheek', th);
      if (w > 0) Object.assign(p, {
        body: (p.body ?? 0) + 0.25 * pk, head: (p.head ?? 0) + 0.3 * pk, squint: 0.7 * w, blush: true,
        mouth: 'flat', mouthForm: -0.6, look: [-0.7, 0.1], browTilt: 0.5,
      });
    }
    // her left drill dragged up a notch a note: it grows with each, she looks up at it with her mouth open
    {
      const g = this.grab('drillL'), w = held(g, th), n = risingSteps(a, th) * w;
      const wob = th > g.end ? springImpulse(th - g.end, 6, 0.3) : 0;
      p.drillL = {
        ...p.drillL, stretch: (p.drillL?.stretch ?? 1) + 0.1 * n + 0.3 * wob, size: (p.drillL?.size ?? 1) * (1 + 0.06 * n),
        sway: (p.drillL?.sway ?? 0) + 0.1 * n,
      };
      if (w > 0.3) Object.assign(p, { look: [0.6, -0.9], eyes: 'wide', mouth: 'o', browLift: 0.9 });
    }
    // three pats on her head: she ducks into each, eyes shut happy, shoulders up
    {
      const w = held(this.grab('head'), th), pt = this.taps('head', th);
      if (w > 0) Object.assign(p, {
        headPitch: (p.headPitch ?? 0) + 0.22 * pt, shrug: (p.shrug ?? 0) + 0.3 * w, eyes: 'happy', blush: true, mouth: 'smile',
      });
    }
    // ｱﾘｶﾞﾄｳ: she waves to the chat, a happy smile
    {
      const wb = smooth((th - THANKS_AT) / 0.18) * (1 - smooth((th - THANKS_AT - 0.75) / 0.2));
      if (wb > 0) {
        const hi = { ...p, armR: 1.78, elbowR: 0.55 + 0.42 * Math.sin(th * 18), wristR: -0.28 * Math.sin(th * 18 - 0.85), handR: 'open' as const, mouth: 'smile' as const, eyes: 'happy' as const, blush: true };
        Object.assign(p, mixPoses([[p, 1 - wb], [hi, wb]]));
      }
    }
    // the wonky notes: her drills jump in size with the DRILL SIZE slider (her body a little with BODY SCALE). She
    // answers each note with a little act of her own, in turn: hands to her cheeks, a look at her left drill and a lean
    // away from it, the same to the right, both arms up, a shrug; her eyes spin
    {
      const w = held(this.grab('params'), th), wy = wonkyAt(a, u);
      p.drillR = { ...p.drillR, size: (p.drillR?.size ?? 1) * wy.drill };
      p.drillL = { ...p.drillL, size: (p.drillL?.size ?? 1) * wy.drill };
      const notes = wonkNotes(a);
      let k = -1;
      for (let j = 0; j < notes.length && notes[j]! <= th; j++) k = j;
      if (w > 0 && k >= 0) {
        const ACTS: CastPose[] = [
          { handsTo: 'face', handsW: 1, eyes: 'wide', mouth: 'o', shrug: 0.4 },
          { look: [0.9, -0.3], body: -0.16, head: -0.12, eyes: 'dizzy', mouth: 'o' },
          { look: [-0.9, -0.3], body: 0.16, head: 0.12, eyes: 'dizzy', mouth: 'o' },
          { armR: 1.7, armL: 1.7, elbowR: 0.5, elbowL: 0.5, handR: 'spread', handL: 'spread', eyes: 'wide', mouth: 'open' },
          { shrug: 0.8, headPitch: 0.15, eyes: 'wince', mouth: 'flat', mouthForm: -0.5, armR: -0.1, elbowR: 0.6 },
        ];
        // from the act of the note before into the act of this note
        const from = k ? { ...p, ...ACTS[(k - 1) % ACTS.length]! } : p, to = { ...p, ...ACTS[k % ACTS.length]! };
        const q = smooth((th - notes[k]!) / 0.07), act = mixPoses([[from, 1 - q], [to, q]]);
        Object.assign(p, mixPoses([[p, 1 - w], [act, w]]));
      }
      // her feet and hip stay planted on the turntable whatever the pose clicks do: both soles flat where her stand puts
      // them, the hip still over them (the pose still bends her arms, her body and her head)
      // on wheels or running blades the turntable turns her near to the side: from the front a wheel is a black bar
      // and a J-blade a straight bar, and both seem to go into the plate; from the side the wheel is round and the blade
      // shows its curve and its toe
      if (w > 0) {
        const side = mix.reduce((v, [s, x]) => v + (s.genes.legs === 'wheel' || s.genes.legs === 'blade' ? x : 0), 0);
        const plant: CastPose = { ...p, footR: [-14, 0], footL: [34, 0], footPitchR: 0, footPitchL: 0, kneeR: -0.25, kneeL: 0.25, hip: [-18, 6], hipTilt: 0.05, yaw: (p.yaw ?? 0) + 0.7 * side };
        Object.assign(p, mixPoses([[p, 1 - w], [plant, w]]));
      }
    }
    // the two snares slam a seal down beside her: she flinches at each
    {
      const j = snaresOf(a).reduce((s, at) => s + (th >= at ? springImpulse(th - at, 8, 0.35) : 0), 0);
      if (j > 0.02) Object.assign(p, { shrug: (p.shrug ?? 0) + 0.6 * j, headPitch: (p.headPitch ?? 0) + 0.1 * j, ...(j > 0.3 ? { eyes: 'wince' } : {}) });
    }
    // the タガメ legs are the spidertron of chorus 1 (`spiderRig`): it stands under her on its tripods, and it unfolds
    // out of its ring (folds back into it) as the chat clicks the タガメ legs on (off). Her own legs hide from the middle
    // of that blend on
    const bug = mix.reduce((v, [s, x]) => v + (s.genes.legs === 'tagame' ? x : 0), 0);
    if (bug > 0) {
      const rig = spiderRig(u, a.downbeats[0]!, 1 - bug, TURNTABLE_SPIDER);
      Object.assign(p, { under: rig(false), hips: rig(true), hide: { ...p.hide, legs: bug >= 0.5 } });
    }
    // the ユ！ exports her: she waves bye-bye to the chat as the editor goes; on the last off-beat a reporter's mic pops
    // into her waving hand and she brings it to her chin over the cut (`newsMic`, the same in verse 2)
    Object.assign(p, newsMic(p, th));
    return p;
  }

  protected plate(c: CanvasRenderingContext2D, t: number, out: THREE.WebGLRenderTarget): PostOverrides {
    const th = hold(t, 24), a = this.ctx.audio;

    // the whole creator from frame 0 (`over_drills` drops the drills of chorus 1 off it)
    c.fillStyle = P.paper; c.fillRect(0, 0, 1920, 1080);

    let n = 0;
    while (n < this.edits.length && this.edits[n]!.at <= th) n++;
    const s = this.states[n]!, last = n ? this.edits[n - 1]! : null;
    const lastAge = last ? th - last.at : 9;
    const mix = this.mixAt(th);
    const sum = (fn: (x: State) => number) => mix.reduce((v, [x, w]) => v + w * fn(x), 0);
    const curCopies = sum((x) => x.copies), curDrillSz = sum((x) => x.genes.size), sc0 = this.scaleAt(th);

    // ユ！ exports her out of the editor: the bars and the menus fly off the screen, the stage behind her drops away
    // and the camera pushes in on her, alone on the paper, as verse 2 shows her (`gone` 0..1 is how far the editor has
    // gone, `push` how far the camera has come)
    const gone = clamp01((t - YU_CUT) / 0.2) ** 2, push = easeIO(prog(t, YU_CUT + 0.04, this.ctx.end - 0.02));
    // ---------- the top bar ----------
    this.topBar(c, t, n, gone);

    // ---------- the stage: a grid, the chat, a height chart, the turntable, Teto (and her copies from 分身) ----------
    // the wonky notes
    const wy = wonkyAt(a, th), { x: tx, y: ty } = STAGE;
    this.stage(c, t, sc0, curCopies, gone, push);
    // her drill tips in picture px (the last figure drawn is her, not a copy)
    const tips = DRAWER.drawn.drills.map((d): [number, number] => [tx + d.tip[0] * sc0, ty + d.tip[1] * sc0]);

    // the last edit, at the top left of the stage
    if (last && t < YU_CUT) {
      c.fillStyle = lastAge < 0.16 ? P.red : P.ink;
      c.fillRect(440, 92, 500, 42);
      label(c, `${CURSORS[last.cursorIdx]!.name}  clicked  [ ${last.btn.label} ]`, 456, 121, { size: 21, font: 'mono', color: P.paper });
    }

    // ---------- the rails: the menus down both sides (at the ユ！ each flies off its own side) ----------
    const drillVal = (curDrillSz + 0.11 * risingSteps(a, th) * held(this.grab('drillL'), th)) * wy.drill, bodyVal = sc0 / STAGE.s;
    if (gone <= 0) this.rails(c, t, s, last, drillVal, bodyVal);
    else for (const side of [-1, 1]) {
      c.save();
      c.beginPath(); c.rect(side < 0 ? 0 : 960, 0, 960, 1080); c.clip();
      c.translate(side * 520 * gone, 0);
      this.rails(c, t, s, last, drillVal, bodyVal);
      c.restore();
    }

    // ---------- the two snares of bar 57 beat 3: a red seal slams down beside her on each ----------
    if (t < YU_CUT) this.seals(c, t);

    // ---------- the live cursors: they fly to the buttons and click; a grab takes one to her ----------
    if (t < YU_CUT) this.cursors(c, t, sc0, tips, drillVal, bodyVal);

    // ---------- the ユ！ slams on the paper beside her as the editor goes ----------
    if (t >= YU_CUT) newsYu(c, th);
    // the mic pops into her waving hand
    const micAge = th - NEWS_CUT.pop;
    const mic = DRAWER.drawn.props.R;
    if (mic) flash(c, mic[0], mic[1], micAge, 0.14, 50, 80, { n: 8, inner: 0.45, seed: 5, fill: P.paper, edge: P.ink });

    // the dial-up: the two notes of bar 51 beat 4, and bar 55 as bar 7 of the intro
    const jpeg = dialUp(t, BEAT, [barAt(a, 50)], barAt(a, 54));
    this.p.print(out, t, { jpeg });
    return NO_FILM_POST;
  }

  /** The top bar: the name of the creator, the live editors and the count of edits (n). It flies up as the editor
   *  goes (gone 0..1). */
  private topBar(c: CanvasRenderingContext2D, t: number, n: number, gone: number) {
    const t0 = this.ctx.start, th = hold(t, 24);
    c.save();
    c.translate(0, -100 * gone);
    c.fillStyle = P.ink;
    c.fillRect(0, 0, 1920, 66);
    c.fillStyle = P.red;
    c.fillRect(0, 66, 1920, 6);
    label(c, 'CLINIC_OS // CHARACTER CREATOR v4.2 — PATIENT_ユ', 30, 44, { size: 28, font: 'mono', color: P.paper });
    const liveUsers = t < 75.8 ? Math.round(1420 + (t - t0) * 180) : Math.round(3200 + (t - 75.8) * 1450);
    c.fillStyle = Math.floor(th * 4) % 2 === 0 ? P.green : P.red;
    circle(c, 1400, 34, 9); c.fill();
    label(c, `LIVE EDITORS: ${liveUsers.toLocaleString()}   EDITS: #${String(n).padStart(3, '0')}`, 1422, 44, { size: 24, font: 'mono', color: P.paper });
    c.restore();
  }

  /** The stage: a grid, the chat, a height chart, the turntable (it drops away as the editor goes), and Teto with her
   *  copies (curCopies). sc0 is her scale; `push` how far the camera has pushed in on her at the ユ！. */
  private stage(c: CanvasRenderingContext2D, t: number, sc0: number, curCopies: number, gone: number, push: number) {
    const th = hold(t, 24), a = this.ctx.audio;
    const { x: tx, y: ty } = STAGE, rx = 330, ry = 64;
    c.save();
    // the stage's window opens to the whole frame as the editor goes, so nothing of her is cut over the push-in
    c.beginPath(); c.rect(Math.round(420 * (1 - gone)), Math.round(72 * (1 - gone)), Math.round(1080 + 840 * gone), Math.round(1008 + 72 * gone)); c.clip();
    c.save();
    c.translate(0, 1300 * gone);
    grid(c, 300, -60, 1320, 1260, 54, { major: 4, color: tone(0.88) });
    // the chat runs right to left over the stage in its rows
    for (const m of this.chat) {
      if (m.at > t) break;
      const x = 1520 - (t - m.at) * m.speed;
      if (x < -500) continue;
      const y = 170 + m.row * 112;
      label(c, m.txt, Math.round(x), y, { size: m.red ? 62 : 50, font: 'gothic', weight: 900, color: m.red ? P.red : tone(m.row % 3 ? 0.7 : 0.6) });
    }
    // on each wonky note one odd comment (`WONK_CHAT`): most run across like the others, faster; the column and the
    // giant one stand still for 0.9 s
    wonkNotes(a).forEach((at, k) => {
      const age = th - at, [style, txt] = WONK_CHAT[k % WONK_CHAT.length]!;
      if (age < 0 || t >= YU_CUT) return;
      if (style === 'tate') { if (age < 0.9) wonkComment(c, style, txt, k % 2 ? 1380 : 470, 170, age, k); return; }
      if (style === 'giant') { if (age < 0.9) wonkComment(c, style, txt, tx, 940, age, k); return; }
      const x = 1520 - age * 760;
      if (x > -700) wonkComment(c, style, txt, Math.round(x), 230 + ((k * 3) % ROWS) * 100, age, k);
    });
    // the height chart behind her: centimetres, as she is 159.5 cm tall (the top of her head 940 units over her feet); a
    // red line at the top of her head
    const cm = (v: number) => ty - (v * 940 / 159.5) * sc0;
    c.strokeStyle = P.ink;
    for (let v = 0; v <= 230; v += 10) {
      const y = Math.round(cm(v)), long = v % 50 === 0;
      c.lineWidth = long ? 4 : 2;
      c.beginPath(); c.moveTo(440, y); c.lineTo(440 + (long ? 60 : 30), y); c.moveTo(1480, y); c.lineTo(1480 - (long ? 60 : 30), y); c.stroke();
      if (long && v) label(c, `${v}`, 508, y + 8, { size: 22, font: 'mono', color: tone(0.4) });
    }
    const tall = 159.5 * (sc0 / STAGE.s), hy = Math.round(cm(159.5));
    c.strokeStyle = P.red; c.lineWidth = 3; c.setLineDash([14, 10]);
    c.beginPath(); c.moveTo(440, hy); c.lineTo(1480, hy); c.stroke();
    c.setLineDash([]);
    c.fillStyle = P.red; c.fillRect(1330, hy - 34, 150, 34);
    label(c, `${tall.toFixed(1)}cm`, 1405, hy - 9, { size: 22, font: 'mono', align: 'center', color: P.paper });
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(tx, ty + 24, rx, ry, 0, 0, Math.PI);
    c.lineTo(tx - rx, ty);
    c.ellipse(tx, ty, rx, ry, 0, Math.PI, 0, true);
    c.closePath(); c.fill();
    c.beginPath(); c.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = P.paper; c.fill();
    c.lineWidth = 5; c.strokeStyle = P.ink; c.stroke();
    const yawNow = this.bodyAt(th).yaw ?? 0;
    for (let i = 0; i < 12; i++) {
      const a0 = yawNow + (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(tx + Math.cos(a0) * (rx - 70), ty + Math.sin(a0) * (ry - 14));
      c.lineTo(tx + Math.cos(a0) * (rx - 6), ty + Math.sin(a0) * (ry - 2));
      c.lineWidth = i % 3 === 0 ? 4 : 2;
      c.strokeStyle = i % 6 === 0 ? P.red : P.ink;
      c.stroke();
    }
    c.restore();
    // Teto (and her copies, which go at the ユ！); the push-in takes her from the stage to the framing that verse 2
    // starts on (`NEWS_FRAME`)
    const N = NEWS_FRAME;
    for (let i = 2; i >= 0; i--) {
      const grow = i ? smooth(curCopies - i) * (1 - gone) : 1;
      if (grow <= 0.01) continue;
      tetoAt(c, t - i * 0.18, i ? tx + (i === 1 ? 330 : -330) : lerp(tx, N.x, push), i ? ty - 30 : lerp(ty, N.y, push), i ? sc0 * (0.8 - i * 0.08) * grow : lerp(sc0, N.s, push), (u) => this.bodyAt(u));
    }
    c.restore();
  }

  /** The rails: the menus down both sides (state s, the last edit), the sliders (drillVal, bodyVal), the status and
   *  Dr. Kidori's bubble. */
  private rails(c: CanvasRenderingContext2D, t: number, s: State, last: Edit | null, drillVal: number, bodyVal: number) {
    const t0 = this.ctx.start, th = hold(t, 24);
    const lastAge = last ? th - last.at : 9;
    c.fillStyle = tone(0.95);
    c.fillRect(0, 72, 420, 1008);
    c.fillRect(1500, 72, 420, 1008);
    c.strokeStyle = P.ink; c.lineWidth = 5;
    c.beginPath(); c.moveTo(420, 72); c.lineTo(420, 1080); c.moveTo(1500, 72); c.lineTo(1500, 1080); c.stroke();
    const sectionHdr = (x: number, num: string, title: string, y: number) => {
      c.fillStyle = P.ink;
      c.fillRect(x, y, RAIL, 34);
      label(c, `${num} // ${title}`, x + 12, y + 25, { size: 20, font: 'mono', color: P.paper });
    };
    const drawBtn = (b: Btn) => {
      const isAct = b.active(s);
      const justClicked = last?.btn.id === b.id && lastAge < 0.22;
      c.fillStyle = justClicked ? P.red : isAct ? P.ink : P.paper;
      c.fillRect(b.x, b.y, b.w, b.h);
      c.strokeStyle = justClicked ? P.ink : isAct ? P.red : P.ink;
      c.lineWidth = justClicked || isAct ? 4 : 2.5;
      c.strokeRect(b.x, b.y, b.w, b.h);
      label(c, b.label, b.x + b.w * 0.5, b.y + b.h * 0.66, {
        size: b.w < 140 ? 22 : 24, font: 'gothic', weight: 900, align: 'center', color: justClicked || isAct ? P.paper : P.ink,
      });
    };
    sectionHdr(LX, '01', 'HAIR / 髪型', 86);
    HAIR_BTNS.forEach(drawBtn);
    sectionHdr(LX, '02', 'FACE & STAMP / 表情', 400);
    FACE_BTNS.forEach(drawBtn);
    sectionHdr(RX, '03', 'LEGS / 脚部', 86);
    LEG_BTNS.forEach(drawBtn);
    sectionHdr(RX, '04', 'POSE / モーション', 332);
    POSE_BTNS.forEach(drawBtn);
    sectionHdr(RX, '05', 'TOGGLES / 操作', 578);
    TOGGLE_BTNS.forEach(drawBtn);
    // the sliders: DRILL SIZE climbs with the drag of the rising notes
    sectionHdr(LX, '06', 'PARAMETERS / 値', 744);
    const drawSlider = (lbl: string, val: number, min: number, max: number, y: number) => {
      const u = clamp01((val - min) / (max - min)), sw = 250;
      label(c, lbl, LX, y, { size: 20, font: 'mono' });
      c.fillStyle = tone(0.8); c.fillRect(LX, y + 14, sw, 12);
      c.fillStyle = P.red; c.fillRect(LX, y + 14, sw * u, 12);
      c.strokeStyle = P.ink; c.lineWidth = 2.5; c.strokeRect(LX, y + 14, sw, 12);
      c.fillStyle = P.ink; c.fillRect(LX + sw * u - 10, y + 4, 20, 32);
      c.strokeStyle = P.paper; c.lineWidth = 2; c.strokeRect(LX + sw * u - 10, y + 4, 20, 32);
      label(c, `x${val.toFixed(2)}`, LX + sw + 16, y + 30, { size: 22, font: 'mono', color: P.red });
    };
    drawSlider('DRILL SIZE', drillVal, 0.6, 1.8, 806);
    drawSlider('BODY SCALE', bodyVal, 0.55, 1.3, 870);
    // the status: syncing, then trained (at ｱﾘｶﾞﾄｳ)
    const done = t >= THANKS_AT;
    c.fillStyle = done ? P.green : P.ink;
    c.fillRect(RX, 990, RAIL, 70);
    c.strokeStyle = P.ink; c.lineWidth = 4; c.strokeRect(RX, 990, RAIL, 70);
    label(c, done ? '✓ 学習完了 // TRAINED' : 'SYNCING → BLACK BOX', RX + RAIL / 2, 1035, { size: 24, font: 'mono', align: 'center', color: done ? P.ink : P.paper });
    // Dr. Kidori asks, then answers ｱﾘｶﾞﾄｳ (in the right rail, over the status)
    if (t < THANKS_AT - 0.2) {
      bubble(c, RX, 812, RAIL, PROMPT, streamed(PROMPT, t, t0 + 0.4, 7, 24), t, { size: 26, cols: 12, tag: 'Dr.キドリ' });
    } else if (t < 80.36) {
      const kk = springImpulse(th - THANKS_AT, 5, 0.45);
      bubble(c, RX, 812 - kk * 18, RAIL, THANKS, streamed(THANKS, t, THANKS_AT, 16, 24), t, { size: 26, cols: 12, dark: true, accent: P.green, tag: 'Dr.キドリ // 回答' });
    }
  }

  /** The two snares of bar 57 beat 3: a red seal slams down beside her on each. */
  private seals(c: CanvasRenderingContext2D, t: number) {
    const th = hold(t, 24), a = this.ctx.audio;
    const SEALS: [number, number, number, number, string][] = [[700, 380, 120, -0.2, '処方'], [1220, 320, 140, 0.14, '確定']];
    snaresOf(a).forEach((at, i) => {
      const age = th - at, seal = SEALS[i];
      if (age < 0 || !seal) return;
      const [x, y, r, rot, txt] = seal, sz = r * (1 + 0.3 * (1 - clamp01(age / 0.05)));
      if (age < 0.06) burst(c, x, y, sz * 1.4, { n: 10, inner: 0.5, seed: 50 + i, fill: P.paper, edge: P.ink });
      c.save();
      c.translate(x, y); c.rotate(rot);
      circle(c, 0, 0, sz); c.fillStyle = P.paper; c.fill();
      c.lineWidth = sz * 0.09; c.strokeStyle = P.red; c.stroke();
      circle(c, 0, 0, sz * 0.8); c.lineWidth = sz * 0.03; c.stroke();
      label(c, txt, 0, Math.round(sz * 0.27), { size: Math.round(sz * 0.72), font: 'mincho', weight: 900, align: 'center', color: P.red });
      c.restore();
    });
  }

  /** The live cursors: they fly to the buttons and click; a grab takes one to her (sc0: her scale, tips: her drill
   *  tips on the screen) or to a slider thumb (drillVal, bodyVal). */
  private cursors(c: CanvasRenderingContext2D, t: number, sc0: number, tips: [number, number][], drillVal: number, bodyVal: number) {
    const th = hold(t, 24), a = this.ctx.audio;
    const { x: tx, y: ty } = STAGE;
    const fig = (x: number, y: number): [number, number] => [tx + x * sc0, ty + y * sc0];
    const thumb = (v: number, lo: number, hi: number, y: number): Vec2 => [LX + 250 * clamp01((v - lo) / (hi - lo)), y + 20];
    CURSORS.forEach((cur, ci) => {
      let prevE: Edit | null = null;
      for (const e of this.edits) if (e.cursorIdx === ci && e.at <= t) prevE = e;
      let [cx, cy] = this.cursorAt(ci, t), clickAge = prevE ? t - prevE.at : 9;
      // a grab: the cursor flies to the part in 0.33 s, holds it (and moves with it), and lets go
      let pinch = false;
      const g = this.grabs.find((x) => x.cursor === ci && th > x.at - 0.35 && th < x.end + 0.3);
      if (g) {
        const part: [number, number] = g.part === 'drillR' ? tips[0]!
          : g.part === 'drillL' ? tips[1]!
          : g.part === 'params' ? (ci === 9 ? thumb(drillVal, 0.6, 1.8, 806) : thumb(bodyVal, 0.55, 1.3, 870))
          : g.part === 'hand' ? fig(...this.handAt(th))
          : g.part === 'cheek' ? [fig(-75, -835)[0] - 14 * this.taps('cheek', th), fig(-75, -835)[1]]
          : [fig(0, -1015)[0], fig(0, -1015)[1] + 26 * this.taps('head', th)];
        // it flies to the part as to a button, then holds on to it (and moves with it) until it lets go
        const lead = ease((th - g.at + 0.35) / 0.3), away = smooth((th - g.end) / 0.3), wgt = lead * (1 - away);
        cx = lerp(cx, part[0], wgt); cy = lerp(cy, part[1], wgt);
        pinch = held(g, th) > 0.5;
        if (g.part === 'drillL') {
          const k = Math.floor((th - barAt(a, 52) - 2 * BEAT) / (BEAT / 4));
          if (k >= 0 && k < 8) clickAge = th - barAt(a, 52) - 2 * BEAT - (k * BEAT) / 4;
        }
        if (g.part === 'params') {
          const at = wonkNotes(a).filter((n) => n <= th).pop();
          if (at !== undefined) clickAge = th - at;
        }
      }
      if (cx > -60 && cx < 1980) drawCursor(c, cx, cy, cur.name, cur.col, clickAge, pinch);
    });
  }
}
