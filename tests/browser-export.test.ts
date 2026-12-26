// The browser export of the studio (app/src/ui/browser-export.ts) on real data: ffmpeg makes the H.264 stream and the mix, the
// export writes the MP4 with Mediabunny and its AAC encoder, and ffmpeg reads it back. The same stream and mix go through the
// dev server path (api-webcodecs.ts), and the two files must hold the same picture at the same times, and the sound at the
// same sample. The parts that need a browser (VideoEncoder, the decode of the mix, the file dialogs) are not here.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, openSync, closeSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { rationalRate, soundSamples } from '../packages/core/src';
import { REPO } from '../packages/core/src/projects';
import { webcodecsApi } from '../app/scripts/api-webcodecs';
import { BrowserExport, decodeRate, type Sound } from '../app/src/ui/browser-export';
import type { VideoChunk } from '../app/src/ui/export-sink';

const root = mkdtempSync(path.join(tmpdir(), 'pve-browser-export-'));
const SONG = path.join(import.meta.dir, '../packages/core/test/fixtures/song');
const dir = path.join(root, 'song');
const SECONDS = 6;

function run(cmd: string, ...args: string[]): Buffer {
  const r = Bun.spawnSync([cmd, ...args], { cwd: root, stdin: 'ignore' });
  if (r.exitCode !== 0) throw new Error(r.stderr.toString());
  return r.stdout as Buffer;
}
const ffmpeg = (...args: string[]) => run('ffmpeg', '-nostdin', '-v', 'error', '-y', ...args);

beforeAll(() => cpSync(SONG, dir, { recursive: true }));
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** A quiet stereo mix with one loud sample at each of `clicks`, as user_input/mix.wav. */
function makeMix(sampleRate: number, clicks: number[]): Sound {
  const n = SECONDS * sampleRate;
  const channels = [new Float32Array(n), new Float32Array(n)];
  for (const s of clicks) for (const c of channels) c[s] = 0.9;
  const both = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) both.set([channels[0]![i]!, channels[1]![i]!], 2 * i);
  writeFileSync(path.join(root, 'mix.f32'), both);
  ffmpeg('-f', 'f32le', '-ar', String(sampleRate), '-ac', '2', '-i', 'mix.f32', '-c:a', 'pcm_s24le', path.join(dir, 'user_input/mix.wav'));
  return { sampleRate, channels };
}

/** `frames` frames as an H.264 Annex B stream, cut into the chunks that a VideoEncoder gives for frames f0, f0 + 1, ... */
function encode(f0: number, frames: number, [num, den]: [number, number]): { stream: Buffer; chunks: VideoChunk[] } {
  ffmpeg('-f', 'lavfi', '-i', `testsrc2=size=320x180:rate=${num}/${den}`, '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-bf', '0', '-g', '30', '-x264-params', 'aud=1:repeat-headers=1', '-f', 'h264', 'v.h264');
  const stream = readFileSync(path.join(root, 'v.h264'));
  // (each frame starts with an access unit delimiter)
  const starts: number[] = [];
  for (let at = stream.indexOf(Buffer.from([0, 0, 0, 1, 9])); at >= 0; at = stream.indexOf(Buffer.from([0, 0, 0, 1, 9]), at + 4)) starts.push(at);
  const chunks = starts.map((at, i): VideoChunk => {
    const data = stream.subarray(at, starts[i + 1]);
    return { type: i % 30 === 0 ? 'key' : 'delta', timestamp: Math.round(((f0 + i) * 1e6 * den) / num), byteLength: data.length, copyTo: (to) => (to as Uint8Array).set(data) };
  });
  expect(chunks.length).toBe(frames);
  return { stream, chunks };
}

/** A file on disk with the methods of a FileSystemFileHandle that the export calls. */
function diskFile(file: string) {
  let fd = -1;
  const stream = {
    write: async ({ data, position }: { data: Uint8Array; position: number }) => void writeSync(fd, data, 0, data.length, position),
    close: async () => closeSync(fd),
    abort: async () => { closeSync(fd); writeFileSync(file, ''); },
  };
  const handle = {
    name: path.basename(file),
    createWritable: async () => { fd = openSync(file, 'w'); return stream; },
    getFile: async () => Bun.file(file),
    remove: async () => rmSync(file),
  };
  return { name: handle.name, open: async () => handle as unknown as FileSystemFileHandle };
}

const META: EncodedVideoChunkMetadata = { decoderConfig: { codec: 'avc1.640028', codedWidth: 320, codedHeight: 180 } };

async function browserExport(file: string, chunks: VideoChunk[], f0: number, rate: [number, number], mix: Sound | null) {
  const sink = await BrowserExport.start({ rate, f0, f1: f0 + chunks.length, mix: async () => mix, file: diskFile(file) });
  chunks.forEach((c, i) => sink.push(c, i === 0 ? META : undefined));
  await sink.flush();
  expect(sink.pendingBytes).toBe(0);
  return sink.finish();
}

/** The MP4 that the dev server writes for the same stream. */
async function serverExport(stream: Buffer, f0: number, frames: number, rate: [number, number]): Promise<string> {
  const h = webcodecsApi(() => dir);
  const call = (action: string, query: string, body?: Buffer) => new Promise<{ sessionId: string; outputFile: string }>((resolve, reject) => {
    const res: any = { statusCode: 200, setHeader() {}, end: (s: string) => (res.statusCode === 200 ? resolve(JSON.parse(s)) : reject(new Error(s))) };
    h(Readable.from(body ? [body] : []) as never, res, 'song', action, new URLSearchParams(query)).catch(reject);
  });
  const { sessionId } = await call('start', `f0=${f0}&f1=${f0 + frames}&rate=${rate.join('/')}&scale=1`);
  await call('chunk', `session=${sessionId}`, stream);
  return path.resolve(REPO, (await call('finish', `session=${sessionId}`)).outputFile);
}

const probe = (file: string) => JSON.parse(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', file).toString()) as { streams: Record<string, string>[]; format: Record<string, string> };
const frameTimes = (file: string) => run('ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', file).toString().trim().split(/[,\s]+/).map(Number);
const picture = (file: string) => run('ffmpeg', '-v', 'error', '-i', file, '-map', '0:v', '-fps_mode', 'passthrough', '-f', 'md5', '-').toString().trim();
/** The samples of the left channel, as a player hears them: from time 0, with the start delay of the encoder taken off. */
function sound(file: string): Float32Array {
  const pcm = run('ffmpeg', '-v', 'error', '-i', file, '-map', '0:a', '-af', 'pan=mono|c0=c0', '-f', 'f32le', '-');
  return new Float32Array(new Uint8Array(pcm).buffer);
}
/** The loudest sample within `reach` of `at`. */
function peak(x: Float32Array, at: number, reach = 3000): number {
  let best = Math.max(0, at - reach);
  for (let i = best; i < Math.min(x.length, at + reach); i++) if (Math.abs(x[i]!) > Math.abs(x[best]!)) best = i;
  return best;
}

describe('the browser export and the dev server write the same video', () => {
  for (const [fps, sampleRate, f0] of [[30, 44100, 0], [30, 48000, 37], [29.97, 44100, 37], [23.976, 48000, 41]] as const) {
    test(`${fps} fps, a ${sampleRate} Hz mix, from frame ${f0}`, async () => {
      const rate = rationalRate(fps), frames = 75;
      const [s0, s1] = soundSamples(f0, f0 + frames, rate, sampleRate);
      // a click at the start of these frames of the export
      const clickFrames = [10, 40, 70];
      const clicks = clickFrames.map((n) => soundSamples(f0 + n, f0 + n, rate, sampleRate)[0]);
      const mix = makeMix(sampleRate, clicks);
      const { stream, chunks } = encode(f0, frames, rate);
      const file = path.join(root, `browser-${fps}-${f0}.mp4`);
      const out = await browserExport(file, chunks, f0, rate, mix);
      const server = await serverExport(stream, f0, frames, rate);

      expect(out).toMatchObject({ outputFile: path.basename(file), size: statSync(file).size, silent: false });
      expect(picture(file)).toBe(picture(server));
      const times = frameTimes(file);
      expect(times.length).toBe(frames);
      times.forEach((t, n) => expect(Math.abs(t - (n * rate[1]) / rate[0])).toBeLessThan(2e-6));

      const mine = sound(file), theirs = sound(server);
      for (const c of clicks) {
        expect(peak(mine, c - s0)).toBe(c - s0);
        expect(peak(theirs, c - s0)).toBe(c - s0);
      }
      // the sound covers the frames, and at most the rest of the last AAC packet after them
      expect(mine.length - (s1 - s0)).toBeGreaterThanOrEqual(0);
      expect(mine.length - (s1 - s0)).toBeLessThan(1024);

      const { streams } = probe(file);
      expect(streams.map((s) => s.codec_name)).toEqual(['h264', 'aac']);
      expect(streams[0]!.r_frame_rate).toBe(probe(server).streams[0]!.r_frame_rate);
      expect(streams[1]).toMatchObject({ sample_rate: String(sampleRate), channels: 2 });
      // fast start: the index is before the frames
      const bytes = readFileSync(file);
      expect(bytes.indexOf('moov')).toBeLessThan(bytes.indexOf('mdat'));
    }, 30_000);
  }
});

test('a mix that ends early, or a missing one, still gives every frame', async () => {
  const rate = rationalRate(30);
  const mix = makeMix(44100, [100]);
  const { chunks } = encode(0, 45, rate);
  const short: Sound = { sampleRate: 44100, channels: mix.channels.map((c) => c.subarray(0, 22050)) };
  const a = path.join(root, 'short.mp4'), b = path.join(root, 'silent.mp4');
  await browserExport(a, chunks, 0, rate, short);
  expect(frameTimes(a).length).toBe(45);
  expect(sound(a).length).toBeLessThan(22050 + 1024);
  expect((await browserExport(b, chunks, 0, rate, null)).silent).toBe(true);
  expect(probe(b).streams.map((s) => s.codec_name)).toEqual(['h264']);
  expect(frameTimes(b).length).toBe(45);
});

test('a cancel, a mix that fails and a bad stream leave no file', async () => {
  const rate = rationalRate(30);
  const mix = makeMix(44100, [100]);
  const { chunks } = encode(0, 45, rate);
  const file = path.join(root, 'gone.mp4');
  const o = { rate, f0: 0, f1: 45, mix: async () => mix, file: diskFile(file) };

  const sink = await BrowserExport.start(o);
  chunks.slice(0, 20).forEach((c, i) => sink.push(c, i === 0 ? META : undefined));
  expect(existsSync(file)).toBe(true);
  await sink.cancel();
  expect(existsSync(file)).toBe(false);

  expect(BrowserExport.start({ ...o, mix: () => Promise.reject(new Error('no such mix')) })).rejects.toThrow('no such mix');
  await Bun.sleep(50);
  expect(existsSync(file)).toBe(false);

  const bad = await BrowserExport.start(o);
  // (the first packet has no SPS and PPS)
  bad.push(chunks[1]!, META);
  expect(bad.flush()).rejects.toThrow();
  await bad.cancel();
  expect(existsSync(file)).toBe(false);
});

test('decodeRate reads the rate of the mix, and gives 48000 for a rate that AAC does not have', async () => {
  const read = (f: string) => { const b = readFileSync(path.join(root, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  mkdirSync(path.join(root, 'rates'), { recursive: true });
  for (const [f, rate, want] of [['a.wav', 44100, 44100], ['b.wav', 192000, 48000], ['c.mp3', 44100, 44100], ['d.flac', 96000, 96000]] as const) {
    ffmpeg('-f', 'lavfi', '-i', `sine=duration=0.5:sample_rate=${rate}`, path.join('rates', f));
    expect(await decodeRate(read(`rates/${f}`))).toBe(want);
  }
  writeFileSync(path.join(root, 'rates/e.wav'), 'not a sound');
  expect(await decodeRate(read('rates/e.wav'))).toBe(48000);
});
