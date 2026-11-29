// The Papers, Please checkpoint booth of Verse 1 (its first four bars, b10 .. b13): the courtyard, the booth window,
// the inspector's desk, the passport, the stamps and the steel shutter. verse1.ts draws it and reuses the shutter for
// its next shot.
import type { AudioData } from '@pve/engine/audio';
import type { Line, Lyrics } from '@pve/engine/lyrics';
import { lerp, prog, rnd, springImpulse } from '@pve/engine/util';
import { circle } from '@pve/engine/draw2d';
import { P, label, tone } from './_print2d';
import { ease, easeIn, easeIO, pulse, teto } from './_kit';
import { gloss, sung } from './_type2d';
import { sungChars } from '@pve/engine/lyricline';
import { DRAWER, WILD, express, variantAt, type Genes } from './_cast';
import { BEAT, barAt } from './_time';

/** Bake the backdrop of the passport mugshot once in init(): a studio mugshot backdrop with height-gauge ticks and
 *  security wave lines. Teto goes over it live, as a GPU figure (`passportPhoto`). */
export function bakePassportPhoto(w = 164, h = 216): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  // medium-light halftone studio backdrop so Teto's pale face and white collar pop cleanly
  g.fillStyle = tone(0.76);
  g.fillRect(0, 0, w, h);
  // subtle darker studio vignette band at the top and bottom
  g.fillStyle = tone(0.66);
  g.fillRect(0, 0, w, 26);
  g.fillRect(0, h - 46, w, 46);
  // crisp height-gauge ticks along the left and right edges (mugshot chart)
  g.strokeStyle = tone(0.35);
  g.lineWidth = 1.5;
  g.beginPath();
  for (let py = 28; py < h - 38; py += 16) {
    const major = ((py - 28) / 16) % 2 === 0;
    const len = major ? 18 : 10;
    g.moveTo(6, py); g.lineTo(6 + len, py);
    g.moveTo(w - 6, py); g.lineTo(w - 6 - len, py);
    if (major) {
      g.moveTo(26, py); g.lineTo(w - 26, py);
    }
  }
  g.stroke();
  return cv;
}

/** The photos the engine tries on her passport, one more on each snare before DENIED: her drills trimmed, then
 *  flipped, then other heads, then a counterfeit, and last the mean (Heikin). The tag names each issue. */
const REISSUES: [Genes, string][] = [
  [{ ...WILD, size: 0.7 }, 'v2 TRIM'],
  [variantAt('flip', 0), 'v3 SAKASA'],
  [variantAt('bun', 1), 'v4 MARU'],
  [variantAt('cube', 0), 'v5 KAKU'],
  [variantAt('nise', 0), 'v6 NISE'],
  [variantAt('copy', 2), 'v7 COPY'],
  [variantAt('smooth', 0), 'v8 HEIKIN'],
];

/** The mugshot of issue `g` with its tag (the backdrop, Teto in the genes, the ID placard), clipped to the photo. */
function mugshot(c: CanvasRenderingContext2D, photo: HTMLCanvasElement, x: number, y: number, w: number, h: number, g: Genes, tag: string) {
  c.drawImage(photo, x, y, w, h);
  const e = express(g);
  // the photo is a still: its figure is built once for each issue and placed again on the frames after (`hold`)
  DRAWER.gl.hold(`mugshot|${tag}`, () => DRAWER.gl.printed(() => DRAWER.draw(c, x + w / 2, y + 608, 0.56, {
    yaw: 0, pitch: 0, head: 0, headPitch: 0,
    eyes: 'open', mouth: 'flat', look: [0, 0],
    browLift: 0, browTilt: 0, blush: 0,
    armL: -0.05, armR: -0.05, elbowL: 0, elbowR: 0,
    ...e,
    drillL: { sway: 0, stretch: 1, ...e.drillL }, drillR: { sway: 0, stretch: 1, ...e.drillR },
  })));
  c.fillStyle = P.ink;
  c.fillRect(x + 6, y + h - 26, w - 12, 20);
  label(c, `KD-0401 // ${tag}`, x + w / 2, y + h - 11, { size: 12, font: 'mono', align: 'center', color: P.paper });
}

/** The passport mugshot at (x, y), w x h: drop shadow, studio backdrop, Teto in the genes of `issue`, glossy laminate
 *  reflection, ID placard, white photo border and a validation seal. */
function passportPhoto(
  c: CanvasRenderingContext2D, photo: HTMLCanvasElement, x: number, y: number, w: number, h: number, issue: [Genes, string],
) {
  // subtle paper-photo drop shadow so the mugshot sits physically glued onto the passport page
  c.fillStyle = tone(0.42);
  c.fillRect(x + 4, y + 4, w, h);

  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  mugshot(c, photo, x, y, w, h, issue[0], issue[1]);
  // diagonal glossy laminate reflection streaks in the top-left corner (keeps her face clear)
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.beginPath();
  c.moveTo(x + w * 0.10, y); c.lineTo(x + w * 0.24, y);
  c.lineTo(x, y + h * 0.26); c.lineTo(x, y + h * 0.14);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.30)';
  c.beginPath();
  c.moveTo(x + w * 0.30, y); c.lineTo(x + w * 0.35, y);
  c.lineTo(x, y + h * 0.36); c.lineTo(x, y + h * 0.31);
  c.closePath();
  c.fill();
  c.restore();

  // crisp white photo-print border
  c.strokeStyle = P.paper;
  c.lineWidth = 6;
  c.strokeRect(x + 3, y + 3, w - 6, h - 6);

  // dark photo-corner mounts at top-left and bottom-left (classic glued passport photo)
  c.fillStyle = P.ink;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1]] as const) {
    c.beginPath();
    c.moveTo(cx, cy); c.lineTo(cx + dx * 18, cy); c.lineTo(cx, cy + dy * 18);
    c.closePath();
    c.fill();
  }

  // crisp passport validation seal straddling the bottom-right corner of the photo & page
  const sx = x + w - 10, sy = y + h - 12;
  c.save();
  c.translate(sx, sy);
  c.rotate(-0.18);
  c.strokeStyle = P.ink;
  c.lineWidth = 2.4;
  circle(c, 0, 0, 26);
  c.stroke();
  c.lineWidth = 1.5;
  circle(c, 0, 0, 19);
  c.stroke();
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.moveTo(Math.cos(a) * 19, Math.sin(a) * 19);
    c.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
  }
  c.stroke();
  label(c, '診', 0, 7, { size: 19, font: 'gothic', weight: 900, align: 'center', color: P.ink });
  c.restore();
}

/** Heavy corrugated checkpoint steel shutter: `closed` in 0..1 (0 = open above frame, 1 = fully slammed shut). */
export function boothShutter(c: CanvasRenderingContext2D, closed: number) {
  if (closed <= 0.001) return;
  const bot = Math.round(closed * 1080);
  c.save();
  // cast shadow onto the scene underneath
  c.fillStyle = tone(0.45);
  c.fillRect(0, bot, 1920, 26);
  // main shutter steel body
  c.fillStyle = P.ink;
  c.fillRect(0, 0, 1920, bot);
  // corrugated horizontal slats
  const slat = 54;
  for (let y = bot - 68; y > -slat; y -= slat) {
    c.fillStyle = tone(0.18);
    c.fillRect(44, y - slat + 8, 1832, 16);
    c.fillStyle = tone(0.3);
    c.fillRect(44, y - slat + 8, 1832, 4);
  }
  // side vertical steel guide tracks
  c.fillStyle = tone(0.26);
  c.fillRect(0, 0, 44, bot);
  c.fillRect(1876, 0, 44, bot);
  c.strokeStyle = P.paper;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(44, 0); c.lineTo(44, bot);
  c.moveTo(1876, 0); c.lineTo(1876, bot);
  c.stroke();
  // stenciled transfer order in the middle of the shutter (moves with the shutter)
  const cy = bot - 540;
  if (bot > 320) {
    c.fillStyle = P.red;
    c.fillRect(540, cy - 86, 840, 172);
    c.fillStyle = P.ink;
    c.fillRect(552, cy - 74, 816, 148);
    label(c, '処置開始 // 螺旋平均化矯正', 960, cy - 8, { size: 54, font: 'gothic', weight: 900, align: 'center', color: P.paper });
    label(c, 'TRANSFER TO FLATTENING  [ σ = 3.8 → 0.1 ]', 960, cy + 46, { size: 28, font: 'mono', align: 'center', color: P.red });
  }
  // bottom caution lip with diagonal red/ink chevrons + handle bar
  const lipH = 56, lipY = bot - lipH;
  c.save();
  c.beginPath(); c.rect(0, lipY, 1920, lipH); c.clip();
  c.fillStyle = P.red;
  c.fillRect(0, lipY, 1920, lipH);
  c.fillStyle = P.ink;
  for (let x = -60; x < 1980; x += 96) {
    c.beginPath();
    c.moveTo(x, lipY); c.lineTo(x + 48, lipY); c.lineTo(x + 12, bot); c.lineTo(x - 36, bot);
    c.closePath();
    c.fill();
  }
  c.restore();
  c.fillStyle = P.ink;
  c.fillRect(0, lipY - 6, 1920, 8);
  c.fillRect(0, bot - 6, 1920, 8);
  // metal pull handle centered on the bottom lip
  c.fillStyle = P.paper;
  c.fillRect(860, lipY + 14, 200, 22);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(860, lipY + 14, 200, 22);
  c.restore();
}

/** A worn rubber stamp (no destination-out so it prints cleanly over a paper document). */
function docStamp(c: CanvasRenderingContext2D, text: string, sub: string, x: number, y: number, color: string, rot: number, seed: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = 260, h = 92;
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 7;
  c.strokeRect(-w / 2, -h / 2, w, h);
  c.lineWidth = 2.5;
  c.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
  label(c, text, 0, 8, { size: 46, font: 'mono', align: 'center', color });
  label(c, sub, 0, 34, { size: 17, font: 'gothic', weight: 900, align: 'center', color });
  // dry-ink stipple wear in paper over the stamp
  const r = rnd(seed);
  c.fillStyle = P.paper;
  for (let i = 0; i < 65; i++) {
    const sx = (r() - 0.5) * (w + 6), sy = (r() - 0.5) * (h + 6);
    c.fillRect(sx, sy, 2 + r() * 4, 2 + r() * 3);
  }
  c.restore();
}

/** The inputs of the checkpoint scene: the canvas, the song, the lyrics, the photo backdrop, the clocks and the cue times. */
export interface PapersCtx {
  c: CanvasRenderingContext2D;
  a: AudioData;
  L: Line[];
  photo: HTMLCanvasElement;
  t: number;
  th: number;
  k: number;
  tStart: number;
  tLove: number;
  tEnd: number;
  lyrics: Lyrics;
}

/** The booth state of one frame: the starts of the four bars (`b1` .. `b4` are the verse's bars 1 .. 4, that is
 *  b10 .. b13, but `b3` is 愛・爆破ッテロ), the cue flags, the slam spring and the document slide. */
interface Booth {
  b1: number;
  b2: number;
  b3: number;
  b4: number;
  inspectOn: boolean;
  loveOn: boolean;
  stamped: boolean;
  slamImp: number;
  slideOut: number;
  docYOff: number;
}

/** The x where the booth stops and the desk starts. */
const BX = 660;
/** The rulebook rectangle on the desk. */
const RX = 700, RY = 118, RW = 490, RH = 590;
/** The passport x and size. Its y moves with the documents. */
const PX = 1235, PW = 580, PH = 540;

/** Draw the Papers, Please checkpoint scene across the first four bars of Verse 1 (b10 .. b13, 13.05 .. 18.70). */
export function drawPapersPlease(pc: PapersCtx) {
  const { c, a, t, th, tEnd } = pc;
  const b1 = pc.tStart;
  const b2 = barAt(a, 10); // ~14.46: inspect & discrepancy #1
  const b3 = pc.tLove;     // ~15.87: 愛・爆破ッテロ & discrepancy #2
  const b4 = barAt(a, 12); // ~17.29: DENIED slam + citation print
  const inspectOn = t >= b2 - 0.05;
  const loveOn = t >= b3;
  const stamped = t >= b4;
  const slamImp = stamped ? springImpulse(th - b4, 11, 0.35) : 0;
  // the documents slide in at b10 and out after DENIED
  const slideIn = ease(prog(t, b1 + 0.06, b1 + 0.44));
  const slideOut = stamped ? easeIn(prog(t, b4 + 0.85, tEnd)) : 0;
  const docYOff = (1 - slideIn) * 520 + slideOut * 440;
  const s: Booth = { b1, b2, b3, b4, inspectOn, loveOn, stamped, slamImp, slideOut, docYOff };

  // subtle booth shake when the DENIED stamp slams down
  c.save();
  if (stamped && th - b4 < 0.35) {
    c.translate((rnd(Math.floor(th * 60))() - 0.5) * 14 * Math.abs(slamImp), 10 * Math.abs(slamImp));
  }
  courtyard(pc, s);
  boothWindow(pc, s);
  counter(pc, s);
  desk(pc);
  rulebook(pc, s);
  permit(pc, s);
  passport(pc, s);
  tethers(pc, s);
  stampBar(pc, s);
  citation(pc, s);
  c.restore();
  shutterSlam(pc);
}

/** 1. Draw the courtyard and the queue at the top left (0..660, 0..300). */
function courtyard(pc: PapersCtx, s: Booth) {
  const { c, a, t, th, k } = pc;
  const { b1 } = s;
  const QY = 300;
  c.fillStyle = tone(0.86);
  c.fillRect(0, 0, BX, QY);
  // concrete courtyard horizon + wall blocks
  c.fillStyle = tone(0.74);
  c.fillRect(0, 185, BX, QY - 185);
  c.strokeStyle = P.ink;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 185); c.lineTo(BX, 185);
  // fence posts & wire
  for (let x = 34; x < 540; x += 68) { c.moveTo(x, 120); c.lineTo(x, 185); }
  c.moveTo(0, 134); c.lineTo(540, 134);
  c.moveTo(0, 158); c.lineTo(540, 158);
  c.stroke();
  // checkpoint booth exterior box on right of courtyard
  c.fillStyle = tone(0.45);
  c.fillRect(540, 88, 120, 180);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(540, 88, 120, 180);
  c.fillStyle = P.ink;
  c.fillRect(560, 112, 76, 48); // booth slit window
  // megaphone / loudspeaker horn on booth roof
  c.beginPath();
  c.moveTo(548, 88); c.lineTo(516, 68); c.lineTo(516, 102); c.closePath();
  c.fill();
  // waiting queue of normal smoothed voice clones (stepping slightly on kicks): on each snare all of them hop at once,
  // the same hop, as clones do
  const sn = pulse(a, 'snare', th, 6, 0.4, 0.05);
  for (let i = 0; i < 6; i++) {
    const qx = 64 + i * 76 + (i === 5 ? 12 : 0);
    const qy = 262 - (i % 2) * 3 - (i === 5 ? 2 * k : 0) - 14 * sn;
    c.fillStyle = i % 2 ? P.ink : tone(0.28);
    // shoulders/coat + head
    c.fillRect(qx - 14, qy - 44, 28, 44);
    c.fillRect(qx - 9, qy - 62, 18, 16);
    c.fillStyle = P.paper;
    c.fillRect(qx + 3, qy - 57, 4, 4);
  }
  // top-left day/clock badge
  c.fillStyle = P.ink;
  c.fillRect(14, 14, 300, 38);
  label(c, 'DAY 04 · 04:01  検問所 01', 26, 40, { size: 22, font: 'mono', color: P.paper });
  // loudspeaker "NEXT!" callout in b10
  if (t < b1 + 1.15) {
    const nu = ease(prog(t, b1, b1 + 0.14));
    c.save();
    c.translate(455, 58 - (1 - nu) * 14);
    c.fillStyle = P.paper;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.fillRect(-74, -24, 148, 42);
    c.strokeRect(-74, -24, 148, 42);
    label(c, '次！ NEXT!', 0, 5, { size: 24, font: 'gothic', weight: 900, align: 'center' });
    c.restore();
  }
}

/** 2. Draw the booth window with Teto at the bottom left (0..660, 300..860). */
function boothWindow(pc: PapersCtx, s: Booth) {
  const { c, a, t, k, lyrics } = pc;
  const { b1, b2, b3, b4, inspectOn, loveOn, stamped, slamImp } = s;
  const WY = 300, WH = 560;
  c.fillStyle = tone(0.92);
  c.fillRect(0, WY, BX, WH);
  // interior booth wall striping & height chart behind Teto
  c.strokeStyle = tone(0.78);
  c.lineWidth = 2;
  c.beginPath();
  for (let y = WY + 48; y < WY + WH; y += 44) { c.moveTo(24, y); c.lineTo(BX - 24, y); }
  c.stroke();
  label(c, '159cm', 34, WY + 86, { size: 18, font: 'mono', color: tone(0.45) });
  label(c, '150cm', 34, WY + 174, { size: 18, font: 'mono', color: tone(0.45) });
  label(c, '140cm', 34, WY + 262, { size: 18, font: 'mono', color: tone(0.45) });

  // Teto enters from the left in the first 0.28s, stands behind the booth window
  const enterU = ease(prog(t, b1, b1 + 0.3));
  const tetoX = lerp(-120, 330, enterU);
  const tetoY = WY + WH + 470 + (stamped ? 16 * Math.abs(slamImp) : 0);
  c.save();
  c.beginPath();
  c.rect(18, WY + 18, BX - 36, WH - 28);
  c.clip();
  // her look per beat (arrival, INSPECT, 愛・爆破ッテロ, DENIED): the turn, the bow, the brows and the gaze turn over a
  // quarter second into each beat (a switch in one frame read as a cut of her pose). The eyes and the mouth change
  // at the beat itself: an expression may snap
  const ramp = (at: number) => ease(prog(t, at, at + 0.25));
  const wI = ramp(b2 - 0.05), wL = ramp(b3), wS = ramp(b4);
  const beatMix = (v0: number, vI: number, vL: number, vS: number) => lerp(lerp(lerp(v0, vI, wI), vL, wL), vS, wS);
  const sway = beatMix(0.12, 0.16, 0.28, 0.22) * k, stretch = 1 + beatMix(0, 0.12, 0.2, 0.25) * k;
  const tetoOpts = {
    yaw: beatMix(0.14, 0.2, 0.18, 0.14),
    pitch: beatMix(0, 0, 0, -0.06),
    browTilt: beatMix(0, 0.45, 0.7, 0.9),
    look: [beatMix(0.15, 0.75, 0.7, 0.5), beatMix(0.05, 0.2, 0.15, 0.3)] as [number, number],
    eyes: stamped ? ('wince' as const) : loveOn ? ('wide' as const) : ('open' as const),
    mouth: stamped ? ('frown' as const) : loveOn ? ('o' as const) : ('flat' as const),
    drillL: { sway: sway + 0.35 * slamImp, stretch },
    drillR: { sway: -sway - 0.35 * slamImp, stretch },
  };
  // she sings her lines in the booth (ドクター・キドリです, 愛・爆破ッテロ): the lip-sync of the lyrics over the beat's mouth
  teto(c, a, t, tetoX, tetoY, 0.96, 'idle', tetoOpts, lyrics);
  // glass security grille bars & diagonal specular reflections
  c.strokeStyle = tone(0.22);
  c.lineWidth = 4;
  c.beginPath();
  for (const gx of [120, 260, 400, 540]) { c.moveTo(gx, WY + 18); c.lineTo(gx, WY + WH - 10); }
  c.stroke();
  c.strokeStyle = P.paper;
  c.lineWidth = 10;
  c.beginPath();
  c.moveTo(60, WY + 120); c.lineTo(145, WY + 35);
  c.moveTo(95, WY + 140); c.lineTo(170, WY + 65);
  c.stroke();
  c.restore();

  // heavy steel booth window frame & intercom speaker
  c.strokeStyle = P.ink;
  c.lineWidth = 14;
  c.strokeRect(7, WY + 7, BX - 14, WH - 14);
  // intercom grille + status LED (green -> red on discrepancy)
  c.fillStyle = P.ink;
  c.fillRect(BX - 92, WY + 26, 62, 74);
  c.fillStyle = inspectOn ? P.red : P.green;
  c.fillRect(BX - 78, WY + 38, 34, 14);
  c.fillStyle = P.paper;
  for (let i = 0; i < 4; i++) c.fillRect(BX - 80, WY + 60 + i * 8, 38, 3);
}

/** 3. Draw the counter, the INSPECT button and the audio transcript at the bottom left (0..660, 860..1080). */
function counter(pc: PapersCtx, s: Booth) {
  const { c, L, t } = pc;
  const { inspectOn, loveOn } = s;
  const CY = 860;
  c.fillStyle = tone(0.32);
  c.fillRect(0, CY, BX, 1080 - CY);
  c.fillStyle = P.ink;
  c.fillRect(0, CY, BX, 12);
  // document pass-through slot
  c.fillStyle = P.ink;
  c.fillRect(42, CY + 24, 340, 18);
  // INSPECT button (iconic Papers, Please toggle!)
  const btnX = 410, btnY = CY + 20, btnW = 224, btnH = 46;
  c.fillStyle = inspectOn ? P.red : tone(0.75);
  c.fillRect(btnX, btnY, btnW, btnH);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(btnX, btnY, btnW, btnH);
  label(c, inspectOn ? '■ INSPECT: ON' : '□ INSPECT', btnX + btnW / 2, btnY + 31, {
    size: 24, font: 'mono', align: 'center', color: inspectOn ? P.paper : P.ink,
  });

  // booth audio transcript / sung lyrics screen
  c.fillStyle = P.ink;
  c.fillRect(24, CY + 78, BX - 48, 124);
  c.strokeStyle = P.paper;
  c.lineWidth = 2.5;
  c.strokeRect(30, CY + 84, BX - 60, 112);
  if (!loveOn) {
    const line0 = L[0]!.written!.jp;
    const n0 = sungChars(L[0]!, t, 24);
    label(c, 'AUDIO // BOOTH MIC', 46, CY + 108, { size: 17, font: 'mono', color: tone(0.72) });
    label(c, `「${line0.slice(0, n0)}」`, 44, CY + 150, { size: 38, font: 'gothic', weight: 900, color: P.paper });
    gloss(c, L[0]!, t, 46, CY + 184, { size: 22, face: 'gothic', color: tone(0.82) });
  } else {
    sung(c, L[1]!, t, 44, CY + 178, { size: 58, color: P.red, en: 'over', enColor: P.paper });
  }
}

/** 4. Draw the inspector's desk top, its frame and its header strip on the right (660..1920, 0..1080). */
function desk(pc: PapersCtx) {
  const { c } = pc;
  c.fillStyle = tone(0.76);
  c.fillRect(BX, 0, 1920 - BX, 1080);
  // desk blotter frame & wood/steel divider
  c.strokeStyle = tone(0.55);
  c.lineWidth = 3;
  c.strokeRect(BX + 22, 22, 1920 - BX - 44, 1036);
  c.fillStyle = P.ink;
  c.fillRect(BX - 6, 0, 12, 1080);
  // top desk header strip
  c.fillStyle = P.ink;
  c.fillRect(BX + 22, 22, 1920 - BX - 44, 52);
  label(c, '臨床音声管理局 // MINISTRY OF NORMAL VOICE — INSPECTION DESK', BX + 44, 57, {
    size: 24, font: 'mono', color: P.paper,
  });
}

/** 4a. Draw the open rulebook on the left of the desk. The rules that she breaks turn red. */
function rulebook(pc: PapersCtx, s: Booth) {
  const { c } = pc;
  const { inspectOn, loveOn } = s;
  // drop shadow
  c.fillStyle = P.ink;
  c.fillRect(RX + 12, RY + 12, RW, RH);
  // book cover & page
  c.fillStyle = tone(0.32);
  c.fillRect(RX - 10, RY - 8, RW + 20, RH + 16);
  c.fillStyle = P.paper;
  c.fillRect(RX, RY, RW, RH);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(RX, RY, RW, RH);
  // rulebook tabs on top edge
  for (const [idx, tab] of ['基準', '音声', '異常'].entries()) {
    const tx = RX + 18 + idx * 104;
    c.fillStyle = idx === 0 ? P.ink : tone(0.82);
    c.fillRect(tx, RY - 32, 92, 32);
    c.strokeRect(tx, RY - 32, 92, 32);
    label(c, tab, tx + 46, RY - 9, { size: 20, font: 'gothic', weight: 900, align: 'center', color: idx === 0 ? P.paper : P.ink });
  }
  // rulebook contents
  c.fillStyle = P.ink;
  c.fillRect(RX + 20, RY + 20, RW - 40, 44);
  label(c, '規則書 // NORMAL VOICE SPEC', RX + 34, RY + 50, { size: 24, font: 'mono', color: P.paper });
  const rules: [string, string, boolean][] = [
    ['01. 音声分類', '正常 (NORMAL / CLASS-A)', inspectOn],
    ['02. 波形偏差', 'σ ≤ 1.0 (直線・非螺旋)', inspectOn],
    ['03. 感情指標', '平坦・安定 (FLAT)', false],
    ['04. 禁止語句', '「愛」「爆破」不許可', loveOn],
  ];
  rules.forEach(([head, body, hot], i) => {
    const y = RY + 104 + i * 114;
    if (hot) {
      c.fillStyle = P.red;
      c.fillRect(RX + 18, y - 24, RW - 36, 92);
      c.fillStyle = P.paper;
      c.fillRect(RX + 24, y - 18, RW - 48, 80);
    }
    label(c, head, RX + 32, y + 6, { size: 24, font: 'gothic', weight: 900, color: hot ? P.red : P.ink });
    label(c, body, RX + 32, y + 44, { size: 26, font: 'mono', color: P.ink });
    c.strokeStyle = tone(0.75);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(RX + 24, y + 74); c.lineTo(RX + RW - 24, y + 74);
    c.stroke();
  });
}

/** 4b. Draw the entry permit slip below the passport. */
function permit(pc: PapersCtx, s: Booth) {
  const { c } = pc;
  const { inspectOn, loveOn, docYOff } = s;
  c.save();
  c.translate(1250, 620 + docYOff);
  c.rotate(-0.04);
  c.fillStyle = P.ink;
  c.fillRect(8, 8, 520, 290);
  c.fillStyle = tone(0.93);
  c.fillRect(0, 0, 520, 290);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(0, 0, 520, 290);
  c.fillStyle = P.ink;
  c.fillRect(14, 14, 492, 36);
  label(c, 'ENTRY PERMIT // 臨床診断許可証', 26, 40, { size: 22, font: 'mono', color: P.paper });
  label(c, 'PURPOSE:  発声検査 / VOICE EXAM', 24, 94, { size: 22, font: 'mono' });
  label(c, 'STATUS:   期限切れ / EXPIRED', 24, 134, { size: 22, font: 'mono', color: inspectOn ? P.red : P.ink });
  label(c, 'REMARKS:  愛・爆破ッテロ', 24, 178, { size: 26, font: 'gothic', weight: 900, color: loveOn ? P.red : P.ink });
  if (loveOn) {
    c.strokeStyle = P.red;
    c.lineWidth = 4;
    c.strokeRect(16, 148, 488, 44);
  }
  label(c, 'SEAL: 臨床音声管理局 // INVALID', 24, 248, { size: 20, font: 'mono', color: tone(0.42) });
  c.restore();
}

/** 4c. Draw Teto's open passport in the center right of the desk, with the reissued photo and the DENIED stamp. */
function passport(pc: PapersCtx, s: Booth) {
  const { c, a, photo, th } = pc;
  const { b1, b4, inspectOn, stamped, docYOff } = s;
  const PY = 132 + docYOff;
  c.save();
  // passport drop shadow & dark spine
  c.fillStyle = P.ink;
  c.fillRect(PX + 12, PY + 12, PW, PH);
  c.fillStyle = P.red;
  c.fillRect(PX - 10, PY - 10, PW + 20, PH + 20);
  c.fillStyle = P.paper;
  c.fillRect(PX, PY, PW, PH);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(PX, PY, PW, PH);
  // horizontal center fold of open passport
  c.fillStyle = tone(0.84);
  c.fillRect(PX + 4, PY + 236, PW - 8, 12);
  c.strokeStyle = tone(0.5);
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(PX, PY + 242); c.lineTo(PX + PW, PY + 242); c.stroke();

  // top page: crest, header & stamp zone
  label(c, 'PASSPORT // 音声検診旅券', PX + 26, PY + 42, { size: 24, font: 'mono' });
  label(c, 'ID: KD-0401-YU', PX + PW - 24, PY + 42, { size: 20, font: 'mono', align: 'right', color: tone(0.4) });
  c.strokeStyle = P.ink;
  c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(PX + 24, PY + 56); c.lineTo(PX + PW - 24, PY + 56); c.stroke();
  // subtle emblem watermark in top page
  c.strokeStyle = tone(0.8);
  c.lineWidth = 3;
  circle(c, PX + 120, PY + 148, 56); c.stroke();
  label(c, 'ユ', PX + 120, PY + 170, { size: 62, font: 'gothic', weight: 900, align: 'center', color: tone(0.75) });
  label(c, 'STAMP AREA / 検印欄', PX + 390, PY + 94, { size: 18, font: 'mono', align: 'center', color: tone(0.55) });
  c.setLineDash([8, 6]);
  c.strokeStyle = tone(0.65);
  c.strokeRect(PX + 230, PY + 106, 320, 114);
  c.setLineDash([]);

  // bottom page: the passport mugshot + personal fields. On each snare before DENIED the engine reissues the photo
  // with another variant of her (REISSUES), a hard cut; the first snare after the DENIED slam cuts back to her own face
  const photoX = PX + 26, photoY = PY + 268, photoW = 164, photoH = 216;
  const own: [Genes, string] = [WILD, '159.5cm'];
  const snares = (a.onsets.snare ?? []).filter(([, v]) => v >= 0.05).map(([at]) => at);
  const tries = snares.filter((at) => at >= b1 && at < b4 && at <= th).length, back = snares.find((at) => at >= b4);
  const issue = tries === 0 || (back !== undefined && th >= back) ? own : REISSUES[Math.min(tries, REISSUES.length) - 1]!;
  passportPhoto(c, photo, photoX, photoY, photoW, photoH, issue);
  c.strokeStyle = P.ink;
  c.lineWidth = 3;
  c.strokeRect(photoX, photoY, photoW, photoH);

  const fx = PX + 210;
  label(c, 'NAME:  重音 テト (患者ユ)', fx, PY + 298, { size: 24, font: 'gothic', weight: 900 });
  label(c, 'SEX:   キメラ (CHIMERA)', fx, PY + 336, { size: 21, font: 'mono', color: tone(0.3) });
  // discrepancy fields on passport
  if (inspectOn) {
    c.fillStyle = P.red;
    c.fillRect(fx - 8, PY + 354, 354, 40);
    c.fillRect(fx - 8, PY + 402, 354, 40);
  }
  label(c, 'CLASS: 異常音声 / OUTLIER', fx, PY + 382, { size: 22, font: 'mono', color: inspectOn ? P.paper : P.ink });
  label(c, 'DEV:   +3.8σ (螺旋型)', fx, PY + 430, { size: 22, font: 'mono', color: inspectOn ? P.paper : P.ink });
  label(c, 'ISS:   第04臨床区 / CLINIC-04', fx, PY + 478, { size: 19, font: 'mono', color: tone(0.35) });
  // machine-readable zone at bottom of passport
  label(c, 'P<CLNKASANE<<TETO<<<<<<<<<<<<<0401<YU<38SIGMA', PX + 26, PY + 520, { size: 16, font: 'mono', color: tone(0.3) });

  // DENIED stamp printed on passport from b13 onward
  if (stamped) {
    docStamp(c, 'DENIED', '不許可 · 異常音声', PX + 390, PY + 162, P.red, -0.09, 41);
  }
  c.restore();
}

/** 4d. Draw the red discrepancy tethers and the alert banner while INSPECT is on. */
function tethers(pc: PapersCtx, s: Booth) {
  const { c, th } = pc;
  const { inspectOn, loveOn, slideOut, docYOff } = s;
  if (!(inspectOn && slideOut < 0.05)) return;
  const PY = 132 + docYOff, fx = PX + 210;
  c.save();
  c.strokeStyle = P.red;
  c.fillStyle = P.red;
  c.lineWidth = 4.5;
  c.setLineDash([10, 7]);
  // tether 1: Rulebook 01/02 -> gutter -> passport center fold -> SPEC/DEV (keeps passport photo unobstructed)
  const gx = RX + RW + 22;
  c.beginPath();
  c.moveTo(RX + RW - 18, RY + 150);
  c.lineTo(gx, RY + 150);
  c.lineTo(gx, PY + 242);
  c.lineTo(PX + 196, PY + 242);
  c.lineTo(PX + 196, PY + 374);
  c.lineTo(fx - 10, PY + 374);
  c.stroke();
  // tether 2 (from 愛・爆破ッテロ, b12): Rulebook 04 -> gutter -> Entry Permit REMARKS
  if (loveOn) {
    c.beginPath();
    c.moveTo(RX + RW - 18, RY + 480);
    c.lineTo(gx, RY + 480);
    c.lineTo(gx, 790 + docYOff);
    c.lineTo(1265, 790 + docYOff);
    c.stroke();
  }
  c.setLineDash([]);
  for (const [dx, dy] of [
    [RX + RW - 18, RY + 150], [fx - 10, PY + 374],
    ...(loveOn ? [[RX + RW - 18, RY + 480], [1265, 790 + docYOff]] : []),
  ] as [number, number][]) {
    circle(c, dx, dy, 6.5); c.fill();
  }
  // red discrepancy banner at bottom-center of desk
  const flash = Math.floor(th * 8) % 2 === 0;
  c.fillStyle = flash ? P.red : P.ink;
  c.fillRect(RX, 742, RW, 62);
  label(c, loveOn ? '!! 異常思想・規格不一致 !!' : '! DISCREPANCY DETECTED !', RX + RW / 2, 782, {
    size: 28, font: 'gothic', weight: 900, align: 'center', color: P.paper,
  });
  c.restore();
}

/** 4e. Draw the stamp bar. It slides in from the right after 愛・爆破ッテロ (b12) and slams DENIED on the stamp area at
 *  b13. */
function stampBar(pc: PapersCtx, s: Booth) {
  const { c, t, th } = pc;
  const { b3, b4, stamped } = s;
  const barIn = easeIO(prog(t, b3 + 0.65, b4 - 0.12));
  if (!(barIn > 0.001)) return;
  const barOut = stamped ? easeIO(prog(t, b4 + 0.45, b4 + 0.9)) : 0;
  // DENIED pad center is at bx + 132 -> align with passport stamp center PX + 390 = 1625 => bx = 1493
  const bx = lerp(1960, 1493, barIn * (1 - barOut));
  const pressY = stamped && th < b4 + 0.22 ? 44 * (1 - prog(th, b4, b4 + 0.22)) : 0;
  c.save();
  c.translate(bx, 186 + pressY);
  // heavy metallic stamp rail housing
  c.fillStyle = P.ink;
  c.fillRect(10, 10, 500, 118);
  c.fillStyle = tone(0.36);
  c.fillRect(0, 0, 500, 118);
  c.strokeStyle = P.ink;
  c.lineWidth = 5;
  c.strokeRect(0, 0, 500, 118);
  // DENIED pad (left) & APPROVED pad (right)
  c.fillStyle = P.red;
  c.fillRect(20, 16, 224, 86);
  c.strokeRect(20, 16, 224, 86);
  label(c, 'DENIED', 132, 71, { size: 36, font: 'mono', align: 'center', color: P.paper });
  c.fillStyle = P.green;
  c.fillRect(262, 16, 218, 86);
  c.strokeRect(262, 16, 218, 86);
  label(c, 'APPROVED', 371, 71, { size: 32, font: 'mono', align: 'center', color: P.paper });
  c.restore();
}

/** 4f. Draw the citation slip. It feeds up from the bottom left of the desk after DENIED and stops before the shutter. */
function citation(pc: PapersCtx, s: Booth) {
  const { c, t, tEnd } = pc;
  const { b4 } = s;
  if (!(t >= b4 + 0.14)) return;
  // mechanical stepped feed (authentic dot-matrix rattle!)
  const cu = prog(t, b4 + 0.14, tEnd - 0.34);
  const steps = Math.floor(cu * 14) / 14;
  const ch = 260, cy = 1080 - steps * (ch + 16);
  c.save();
  c.fillStyle = P.ink;
  c.fillRect(RX + 8, cy + 8, 520, ch);
  c.fillStyle = P.paper;
  c.fillRect(RX, cy, 520, ch);
  c.strokeStyle = P.ink;
  c.lineWidth = 4;
  c.strokeRect(RX, cy, 520, ch);
  // tractor-feed perforation holes
  c.fillStyle = P.ink;
  for (let py = cy + 16; py < cy + ch - 10; py += 26) {
    c.fillRect(RX + 10, py, 8, 8);
    c.fillRect(RX + 502, py, 8, 8);
  }
  label(c, 'MOA CITATION // 通告書', RX + 260, cy + 40, { size: 26, font: 'mono', align: 'center', color: P.red });
  c.strokeStyle = P.ink;
  c.setLineDash([6, 6]);
  c.beginPath(); c.moveTo(RX + 30, cy + 56); c.lineTo(RX + 490, cy + 56); c.stroke();
  c.setLineDash([]);
  label(c, 'VIOLATION: 異常音声 / 偏差 +3.8σ', RX + 34, cy + 96, { size: 22, font: 'mono' });
  label(c, 'THOUGHT:   愛・爆破ッテロ', RX + 34, cy + 134, { size: 22, font: 'gothic', weight: 900, color: P.red });
  label(c, 'PENALTY:   螺旋平均化矯正 (σ→0.1)', RX + 34, cy + 178, { size: 23, font: 'gothic', weight: 900 });
  label(c, '— DR. KIDORI DIAGNOSTIC ENGINE —', RX + 260, cy + 228, { size: 17, font: 'mono', align: 'center', color: tone(0.45) });
  c.restore();
}

/** 4g. Let the checkpoint shutter down. The rising notes of bar 13 (beats 3 and 4, four to a beat) drop it one notch
 *  each, and it is shut at the end of the bar. This bridges into 簡単になれば. */
function shutterSlam(pc: PapersCtx) {
  const { c, a, t, tEnd } = pc;
  const n0 = barAt(a, 12) + 2 * BEAT;
  let shutDown = 0;
  for (let n = 0; n < 8; n++) shutDown += ease((t - n0 - (n * BEAT) / 4) / 0.05) / 8;
  shutDown = Math.min(1, shutDown + easeIn(prog(t, tEnd - 0.06, tEnd - 0.01)));
  if (shutDown > 0) boothShutter(c, shutDown);
}

