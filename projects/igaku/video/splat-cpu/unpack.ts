// The file of a splat clip (../splat-fit.ts writes it) -> its header and the bytes of each field, for the GPU and the CPU painter.

export interface SplatHead { n: number; frames: number; fps: number; w: number; h: number; ranges: { s: [number, number]; b: [number, number] } }

export interface SplatBytes {
  head: SplatHead;
  /** Byte `c` (0 to 10) of splat `i` at frame `f`. */
  field(c: number, i: number, f: number): number;
}

/** Bytes 4, 5 and 7 (the log scales and b) -> their value in a range. */
export const span = (v: number, [a, b]: readonly [number, number]) => a + (v / 255) * (b - a);
/** Bytes `c` and `c + 1` as a place in a picture of `size` px. */
export const place = (s: SplatBytes, c: number, i: number, f: number, size: number) => (((s.field(c, i, f) + 256 * s.field(c + 1, i, f)) / 65535) * 2 - 0.5) * size;

export async function unpackSplats(url: string): Promise<SplatBytes> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`splat clip ${url}: ${res.status}`);
  const file = new Uint8Array(await res.arrayBuffer()), nl = file.indexOf(10);
  const head = JSON.parse(new TextDecoder().decode(file.subarray(0, nl))) as SplatHead, { n, frames } = head;
  const q = new Uint8Array(await new Response(new Blob([file.subarray(nl + 1)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  // by field, slot and frame, each byte as the change from the frame before
  for (let o = 0; o < q.length; o += frames) for (let f = 1; f < frames; f++) q[o + f] = q[o + f]! + q[o + f - 1]!;
  return { head, field: (c, i, f) => q[(c * n + i) * frames + f]! };
}

/** The values of a splat that splat.c reads: x, y, log su, log sv, angle, b, r, g, b. All frames, one after the other. */
export const FLOATS = 9;
export function splatFloats(s: SplatBytes): Float32Array {
  const { n, frames, w, h, ranges } = s.head, out = new Float32Array(n * frames * FLOATS);
  for (let f = 0, o = 0; f < frames; f++) {
    for (let i = 0; i < n; i++) {
      out[o++] = place(s, 0, i, f, w);
      out[o++] = place(s, 2, i, f, h);
      out[o++] = span(s.field(4, i, f), ranges.s);
      out[o++] = span(s.field(5, i, f), ranges.s);
      out[o++] = (s.field(6, i, f) / 256) * Math.PI;
      out[o++] = span(s.field(7, i, f), ranges.b);
      for (let c = 8; c < 11; c++) out[o++] = s.field(c, i, f) / 255;
    }
  }
  return out;
}
