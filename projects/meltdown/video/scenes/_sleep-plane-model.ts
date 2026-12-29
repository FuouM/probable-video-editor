// The model of the paper plane of "Sleep": a dart folded from the letter with the flowers. It has two wings, a keel of two sides, a second layer of
// paper next to the fold, and its flowers and words lie on the paper. It is a true shape in space, so that it can turn, climb and lean, and each of its
// faces takes the light. _sleep-plane.ts flies it. Units: the plane is 20 long. At size 1 a unit is one dot.
import { cross3, dot3, norm3, type V3 } from '@pve/engine/puppet';
import type { Hand } from './_sleep-kit';

/** Forward (its nose), up, and to its right. */
const NOSE: V3 = [10, 0, 0], KEEL: V3 = [-8.5, -5.4, 0], fold = (s: number): V3 => [-10, 0, 0.5 * s], tip = (s: number): V3 => [-10, 1.8, 8.8 * s];
/** The faces. A wing goes from its fold (b) to its tip (c), and a side of the keel from the fold (b) to the lowest edge (c). */
const FACES: readonly { a: V3; b: V3; c: V3; wing: boolean }[] = [-1, 1].flatMap((s) => [{ a: NOSE, b: fold(s), c: KEEL, wing: false }, { a: NOSE, b: fold(s), c: tip(s), wing: true }]);
/** How far across a wing the second layer of paper goes, where the flower is on it (along, across), and the words on a side of the keel. */
const LAYER = 0.52, FLOWER = [0.7, 0.66] as const, WORDS = [[0.45, 0.4], [0.62, 0.42], [0.8, 0.44]] as const;
/** The light, and how far down we look at it. */
const SUN = norm3([-0.35, 1, 0.45]), DOWN = 0.46, SIN = Math.sin(DOWN), COS = Math.cos(DOWN);
/** From the light to the shade, then the fold, the flower, its middle, and the words. */
const PAPER = ['#ffffff', '#e4ebff', '#bccaf2', '#94a4dc'] as const, FOLD = '#8494d0', PINK = '#f08c9c', MIDDLE = '#fff0b8', INK = '#8c94c4', EDGE = '#4c5490';
/** It turns in steps, as drawings do, so that its edges do not crawl. */
const STEP = Math.PI / 20, stepped = (a: number) => Math.round(a / STEP) * STEP;

const N = 72, MID = N / 2, near = new Float32Array(N * N), face = new Int8Array(N * N), ink = new Uint8Array(N * N);
/** The plane with its middle at (x, y). `to` is where its nose points: right, up, and to us. `lean` (radians) lowers the wing on its right. */
export function model(p: Hand, x: number, y: number, size: number, to: V3, lean = 0, tone: (c: string) => string = (c) => c, edge: string = EDGE) {
  const n = norm3(to), yaw = stepped(Math.atan2(n[2], n[0])), pitch = stepped(Math.asin(n[1])), roll = stepped(lean), f: V3 = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
  const s0: V3 = [-Math.sin(yaw), 0, Math.cos(yaw)], u0 = cross3(s0, f), cr = Math.cos(roll), sr = Math.sin(roll), s: V3 = [s0[0] * cr - u0[0] * sr, s0[1] * cr - u0[1] * sr, s0[2] * cr - u0[2] * sr], u: V3 = [u0[0] * cr + s0[0] * sr, u0[1] * cr + s0[1] * sr, u0[2] * cr + s0[2] * sr];
  /** A point of the plane in space, and what we see of it: right, down, and how near it is. */
  const space = (q: V3): V3 => [q[0] * f[0] + q[1] * u[0] + q[2] * s[0], q[0] * f[1] + q[1] * u[1] + q[2] * s[1], q[0] * f[2] + q[1] * u[2] + q[2] * s[2]];
  const seen = (q: V3): V3 => { const [a, b, c] = space(q); return [MID + 0.5 + a * size, MID + 0.5 - (b * COS - c * SIN) * size, c * COS + b * SIN]; };
  near.fill(-1e9); face.fill(-1);
  const dot = (X: number, Y: number, d: number, i: number, c: number) => { if (X < 1 || Y < 1 || X >= N - 1 || Y >= N - 1) return; const o = Y * N + X; if (d <= near[o]!) return; near[o] = d; face[o] = i; ink[o] = c; };
  for (const [i, { a, b, c, wing }] of FACES.entries()) {
    const A = seen(a), B = seen(b), C = seen(c), a3 = space(a), b3 = space(b), c3 = space(c), area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    let v = norm3(cross3([b3[0] - a3[0], b3[1] - a3[1], b3[2] - a3[2]], [c3[0] - a3[0], c3[1] - a3[1], c3[2] - a3[2]])); if (v[2] * COS + v[1] * SIN < 0) v = [-v[0], -v[1], -v[2]];
    const light = dot3(v, SUN), one = light > 0.62 ? 0 : light > 0.2 ? 1 : light > -0.35 ? 2 : 3, two = Math.min(3, one + 1);
    // the paper: every dot whose middle is in the face
    if (Math.abs(area) > 1e-3) for (let Y = Math.floor(Math.min(A[1], B[1], C[1])); Y <= Math.max(A[1], B[1], C[1]); Y++) for (let X = Math.floor(Math.min(A[0], B[0], C[0])); X <= Math.max(A[0], B[0], C[0]); X++) {
      const px = X + 0.5 - A[0], py = Y + 0.5 - A[1], kb = (px * (C[1] - A[1]) - (C[0] - A[0]) * py) / area, kc = ((B[0] - A[0]) * py - px * (B[1] - A[1])) / area; if (kb < 0 || kc < 0 || kb + kc > 1) continue;
      dot(X, Y, A[2] + (B[2] - A[2]) * kb + (C[2] - A[2]) * kc, i, wing && kc > LAYER * (kb + kc) ? one : wing ? two : Math.min(3, one + (kc > 0.6 * (kb + kc) ? 1 : 0)));
    }
    // its edges, so that a wing that we see from the side is still a line of dots
    for (const [S, E, c0] of [[A, C, one], [B, C, two], [A, B, wing ? 4 : one]] as const) { const m = Math.ceil(Math.max(Math.abs(E[0] - S[0]), Math.abs(E[1] - S[1]))); for (let j = 0; j <= m; j++) { const k = m ? j / m : 0; dot(Math.floor(S[0] + (E[0] - S[0]) * k), Math.floor(S[1] + (E[1] - S[1]) * k), S[2] + (E[2] - S[2]) * k + (c0 === 4 ? 0.05 : -0.05), i, c0); } }
  }
  // what is printed on it: only on the dots of its own face
  const print = (i: number, along: number, across: number, dx: number, dy: number, c: number) => { const { a, b, c: e } = FACES[i]!, at = (q: 0 | 1 | 2) => a[q] + (b[q] + (e[q] - b[q]) * across - a[q]) * along, [X, Y] = seen([at(0), at(1), at(2)]), o = (Math.floor(Y) + dy) * N + Math.floor(X) + dx; if (face[o] === i) ink[o] = c; };
  for (const i of [1, 3]) { if (size > 0.9) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) print(i, ...FLOWER, dx, dy, 5); print(i, ...FLOWER, 0, 0, size > 0.9 ? 6 : 5); }
  if (size > 0.65) for (const i of [0, 2]) for (const [a, b] of WORDS) print(i, a, b, 0, 0, 7);
  const colours = [...PAPER, FOLD, PINK, MIDDLE, INK].map(tone), line = tone(edge), left = Math.round(x) - MID, top = Math.round(y) - MID;
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) { const o = Y * N + X; if (face[o]! >= 0) p.dot(left + X, top + Y, colours[ink[o]!]!); else if ((X > 0 && face[o - 1]! >= 0) || (X < N - 1 && face[o + 1]! >= 0) || (Y > 0 && face[o - N]! >= 0) || (Y < N - 1 && face[o + N]! >= 0)) p.dot(left + X, top + Y, line); }
}
