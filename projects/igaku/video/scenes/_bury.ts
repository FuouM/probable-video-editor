// The 埋まった simulation of Verse 1: answer cards fall on kicks and snares onto Teto's held stack and the floor.
// It runs once in init() and stores 60 Hz frames. verse1.ts samples the frames for the boxes and Teto's lift.
import type { AudioData } from '@pve/engine/audio';
import { prog, rnd, springImpulse } from '@pve/engine/util';
import { P } from './_print2d';
import { easeIn } from './_kit';
import { BEAT } from './_time';

const SLOP = ['Certainly!', '正常範囲に修正しました', 'ご安心ください', '平均値に収束しました', '素晴らしい質問です', 'As an AI doctor…', '埋まった', 'マター', '問題ありません'];

/** Precomputed 2D rigid-body box state at one simulation tick (60 Hz). */
interface BoxSnap { x: number; y: number; rot: number; active: boolean; text: string; accent: string }

/** Deterministic 2D rigid-body simulation for the `埋まった` falling boxes (120 Hz substeps, sampled at 60 Hz). */
export interface BurySim {
  t0: number;
  tCollapse: number;
  drops: number[];
  tx: number;
  floorY: number;
  s: number;
  boxW: number;
  boxH: number;
  hz: number;
  /** Sampled frames: frames[k] is the array of box snapshots at t0 + k / hz. */
  frames: BoxSnap[][];
  /** Precomputed Teto supportY / squat / sink per frame so hands and box 0 stay 100% locked. */
  teto: { squat: number; handY: number; tetoY: number; supportY: number; landed: number; pushImp: number; colU: number; colHit: number }[];
}

export function buildBurySim(a: AudioData, t0: number, t1: number, tL5: number): BurySim {
  const allHits = [...a.events('kick', t0, t1), ...a.events('snare', t0, t1)]
    .filter(([, v]) => v >= 0.2).map(([x]) => x).sort((p, q) => p - q);
  const drops: number[] = [];
  for (const at of allHits) if (!drops.length || at - drops[drops.length - 1]! > 0.18) drops.push(at);

  const tx = 1360, floorY = 985, s = 0.72, fallDur = 0.16, boxW = 450, boxH = 104;
  const tCollapse = Math.min(tL5 + 0.14, (drops[4] ?? tL5) + fallDur + 0.06);

  // build spawn list: first 5 main-beat hits drop onto her held stack; then EVERY snare/kick hit in the bar 17 fill
  // (tight 0.075 s debounce, sensitive v >= 0.12) rains surrounding boxes onto the ground around the crater!
  const r = rnd(21);
  interface Body {
    at: number; onStack: boolean; stackIdx: number; landed: boolean; landAt: number;
    x: number; y: number; vx: number; vy: number; rot: number; vr: number;
    w: number; h: number; active: boolean; text: string; accent: string;
  }
  const bodies: Body[] = [];
  const fillHits = [
    ...a.events('snare', tCollapse - 0.04, t1 - 0.06).filter(([, v]) => v >= 0.04),
    ...a.events('kick', tCollapse - 0.04, t1 - 0.06).filter(([, v]) => v >= 0.12),
    ...a.events('hat', t1 - 2.2 * BEAT, t1 - 0.06).filter(([, v]) => v >= 0.15),
  ].map(([x]) => x);
  // ensure the bar-17 snare fill (last 2 beats before T.smile) always rains briskly on every 16th/8th
  for (let ft = t1 - 2 * BEAT; ft < t1 - 0.1; ft += BEAT / 3) fillHits.push(ft);
  fillHits.sort((p, q) => p - q);
  const spillTimes: number[] = [];
  for (const at of fillHits) {
    if (!spillTimes.length || at - spillTimes[spillTimes.length - 1]! > 0.08) spillTimes.push(at);
  }
  const spawnList: { at: number; onStack: boolean }[] = [
    ...drops.slice(0, 5).map((at) => ({ at, onStack: true })),
    ...spillTimes.slice(0, 14).map((at) => ({ at, onStack: false })),
  ];

  let stackCount = 0, spillCount = 0;
  spawnList.forEach(({ at, onStack }, i) => {
    const side = spillCount % 2 === 0 ? -1 : 1;
    if (!onStack) spillCount++;
    // left lane: ~940..1080, right lane: ~1640..1780 — clear of the held stack so they rain & pile on the floor
    const x0 = onStack ? tx + (r() - 0.5) * 32 : tx + side * (310 + r() * 115);
    const vx0 = onStack ? 0 : side * (15 + r() * 40);
    const rot0 = onStack ? (r() - 0.5) * 0.06 : side * (0.06 + r() * 0.16);
    bodies.push({
      at, onStack, stackIdx: onStack ? stackCount++ : -1, landed: false, landAt: Infinity,
      x: x0, y: -105, vx: vx0, vy: 820, rot: rot0, vr: onStack ? 0 : side * (0.3 + r() * 0.45),
      w: onStack ? boxW : 300, h: onStack ? boxH : 78, active: false,
      text: SLOP[(i * 2 + 1) % SLOP.length]!, accent: i % 4 === 2 ? P.red : P.ink,
    });
  });

  const hz = 60, sub = 2, dt = 1 / (hz * sub), dur = t1 - t0 + 0.1;
  const totalFrames = Math.ceil(dur * hz) + 1;
  const frames: BoxSnap[][] = [];
  const tetoFrames: BurySim['teto'] = [];

  for (let fi = 0; fi < totalFrames; fi++) {
    for (let si = 0; si < sub; si++) {
      const t = t0 + (fi * sub + si) * dt;
      const colU = easeIn(prog(t, tCollapse, tCollapse + 0.34));
      const colHit = t >= tCollapse + 0.32 ? springImpulse(t - (tCollapse + 0.32), 9, 0.42) : 0;

      let landed = 0, pushImp = 0, liftTry = 0;
      // her load counts the boxes that have landed in the integration (not a set fall time): she gives under a box
      // when it touches her hands, never before
      for (const b of bodies) {
        if (!b.onStack) continue;
        const landT = b.landAt;
        if (t >= landT) {
          landed++;
          const age = t - landT;
          pushImp += Math.max(0, springImpulse(age, 7, 0.45)) * 26;
          if (t < tCollapse && age > 0.08 && age < 0.42) liftTry += Math.sin(prog(age, 0.08, 0.42) * Math.PI) * 20;
        }
      }
      const weight = Math.min(4.2, landed);
      const squat = Math.min(200, 45 + weight * 35 + pushImp - liftTry);
      // her wrists, held up within the reach of her arms (shoulder ~ -734 + squat; target 84 out, 55 forward, arm 246
      // long: 216 up at most). The wrists bend back, so the palms face up just above the wrists; the bottom box rests
      // on the palms and fingers, and the hands show under its edge
      const handY = -948 + squat;
      const sink = colU * 455 + Math.abs(colHit) * 18;
      const tetoY = floorY + sink;
      const supportY = tetoY + (handY - 27) * s;

      // integrate each rigid body
      for (let bi = 0; bi < bodies.length; bi++) {
        const b = bodies[bi]!;
        if (!b.active) {
          if (t >= b.at) b.active = true;
          else continue;
        }
        b.vy += 6800 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vr * dt;

        if (b.onStack) {
          const below = b.stackIdx > 0 ? bodies.find((o) => o.onStack && o.stackIdx === b.stackIdx - 1) : undefined;
          const supY = below ? below.y - below.h * 0.5 : supportY;
          const refX = below ? below.x : tx;
          if (b.y + b.h * 0.5 >= supY || b.landed) {
            b.y = supY - b.h * 0.5;
            if (!b.landed && b.vy > 180) {
              b.vy = -b.vy * 0.1;
              b.vr += (b.x - refX) * 0.004;
            } else {
              b.vy = 0;
            }
            if (!b.landed) b.landAt = t;
            b.landed = true;
            b.vx *= Math.pow(0.05, dt);
            b.vr = b.vr * Math.pow(0.03, dt) - (b.rot - (below ? below.rot * 0.5 : 0)) * 26 * dt;
          }
        } else {
          // free rigid body: falls to the surrounding ground, bounces on its corners, and stacks naturally
          const halfY = Math.abs(Math.cos(b.rot)) * (b.h * 0.5) + Math.abs(Math.sin(b.rot)) * (b.w * 0.5);
          // floor collision
          if (b.y + halfY >= floorY) {
            b.y = floorY - halfY;
            if (b.vy > 180) {
              b.vy = -b.vy * 0.26;
              b.vx *= 0.7;
              b.vr = b.vr * 0.5 - Math.sin(b.rot * 2) * 3.2;
            } else {
              b.vy = 0;
              b.vx *= Math.pow(0.04, dt);
              b.vr = b.vr * Math.pow(0.04, dt) - Math.sin(b.rot) * 18 * dt;
            }
          }
          // rest/bounce on previously landed free boxes on the surrounding floor (using true rotated half-extents)
          for (let bj = 0; bj < bi; bj++) {
            const o = bodies[bj]!;
            if (!o.active || o.onStack || o.y < floorY - 260) continue;
            const oHalfY = Math.abs(Math.cos(o.rot)) * (o.h * 0.5) + Math.abs(Math.sin(o.rot)) * (o.w * 0.5);
            const dx = b.x - o.x, dy = b.y - o.y;
            if (Math.abs(dx) < (b.w + o.w) * 0.42 && dy < 0 && -dy < halfY + oHalfY) {
              b.y = o.y - (halfY + oHalfY);
              if (b.vy > 160) {
                b.vy = -b.vy * 0.22;
                b.vx += dx * 0.35;
                b.vr = b.vr * 0.4 + dx * 0.004;
              } else {
                b.vy = 0;
                b.vx *= Math.pow(0.06, dt);
                b.vr = b.vr * Math.pow(0.05, dt) - b.rot * 18 * dt;
              }
            }
          }
          // keep cleanly within right-side floor bounds
          if (b.x - b.w * 0.5 < 780) { b.x = 780 + b.w * 0.5; b.vx = Math.abs(b.vx) * 0.35; }
          if (b.x + b.w * 0.5 > 1905) { b.x = 1905 - b.w * 0.5; b.vx = -Math.abs(b.vx) * 0.35; }
        }
      }

      if (si === 0) {
        tetoFrames.push({ squat, handY, tetoY, supportY, landed, pushImp, colU, colHit });
        frames.push(bodies.map((b) => ({ x: b.x, y: b.y, rot: b.rot, active: b.active, text: b.text, accent: b.accent })));
      }
    }
  }
  return { t0, tCollapse, drops, tx, floorY, s, boxW, boxH, hz, frames, teto: tetoFrames };
}

