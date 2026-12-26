// A WebCodecs export that the page completes alone: Mediabunny writes the MP4, and no server or ffmpeg takes part. The
// picture is the H.264 stream of the VideoEncoder, not encoded again. The sound is the mix, cut to the samples of the same
// frames (soundSamples in @pve/core, as the dev server cuts them) and encoded to AAC.
// The AAC encoder is the WebAssembly build of the ffmpeg encoder (@mediabunny/aac-encoder), in every browser: the encoder of
// the browser is missing on some systems, has lower bit rates on others, and does not report its start delay. This one
// starts 1024 samples early, and the edit list of the MP4 takes them off, as in the files of ffmpeg.
// The dialog imports this module when an export starts, so the page loads Mediabunny only then.
import { registerAacEncoder } from '@mediabunny/aac-encoder';
import {
  AudioSample, AudioSampleSource, BufferSource, BufferTarget, EncodedPacket, EncodedVideoPacketSource, FLAC, Input, MP3, MP4,
  Mp4OutputFormat, OGG, Output, Quality, StreamTarget, WAVE, type StreamTargetChunk,
} from 'mediabunny';
import { soundSamples } from '@pve/core';
import type { ExportedFile, ExportSink, VideoChunk } from './export-sink';
import { download, type SaveFile } from './save-files';

/** The rates of the AAC encoder (Hz). A mix with another rate is resampled to 48000. */
const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];
/** The bit rate of the sound: the one of the ffmpeg path. */
const AAC_QUALITY = new Quality({ bitrate: 320_000 });
/** The samples of one AAC packet. */
const AAC_FRAME = 1024;

/** Decoded sound: one array per channel, of the same length. */
export interface Sound {
  sampleRate: number;
  channels: Float32Array[];
}

/** The sample rate to decode the audio file `bytes` at: its own rate when AAC has it, else 48000. */
export async function decodeRate(bytes: ArrayBuffer): Promise<number> {
  const input = new Input({ source: new BufferSource(bytes), formats: [WAVE, MP3, FLAC, OGG, MP4] });
  try {
    const rate = await (await input.getPrimaryAudioTrack())?.getSampleRate();
    return rate !== undefined && AAC_RATES.includes(rate) ? rate : 48000;
  } catch {
    // (a container that Mediabunny does not read: the browser can still decode it)
    return 48000;
  } finally {
    input.dispose();
  }
}

/** The mix at `url`, decoded by the browser as for the playback of the studio. Null when the file is missing. */
export async function loadMix(url: string): Promise<Sound | null> {
  const res = await fetch(url);
  // (the dev server can answer a missing file with its page)
  if (res.status === 404 || res.headers.get('content-type')?.startsWith('text/html')) return null;
  if (!res.ok) throw new Error(`Cannot read the mix (HTTP ${res.status})`);
  const bytes = await res.arrayBuffer();
  const sampleRate = await decodeRate(bytes);
  const buf = await new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(bytes);
  return { sampleRate: buf.sampleRate, channels: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)) };
}

export interface BrowserExportOptions {
  /** The frame rate num/den (rationalRate). */
  rate: [number, number];
  /** The frames [f0, f1) of the edit. */
  f0: number;
  f1: number;
  /** Gives the whole mix (loadMix). Null: a video without sound. */
  mix: () => Promise<Sound | null>;
  file: SaveFile;
  /** True when the person cancelled: the start then stops early. */
  cancelled?: () => boolean;
}

/** One MP4 of frames [f0, f1). Its video starts at time 0. */
export class BrowserExport implements ExportSink {
  pendingBytes = 0;
  private failure: unknown = null;
  /** The writes of the pushed chunks, in order. */
  private writes: Promise<unknown> = Promise.resolve();
  private dropped = false;
  private silent = false;
  private video = new EncodedVideoPacketSource('avc');
  private output: Output<Mp4OutputFormat, BufferTarget | StreamTarget>;

  private constructor(private o: BrowserExportOptions, private handle: FileSystemFileHandle | null, private disk: FileSystemWritableFileStream | null) {
    const target = disk ? new StreamTarget(this.diskStream(disk), { chunked: true }) : new BufferTarget();
    // 'reserve': the index goes to the start of the file (fast start), and the frames still go to disk as they come
    this.output = new Output({ format: new Mp4OutputFormat({ fastStart: 'reserve' }), target });
    this.output.addVideoTrack(this.video, { frameRate: o.rate[0] / o.rate[1], maximumPacketCount: o.f1 - o.f0 });
  }

  /** Opens the file and writes the sound. Throws, and leaves no file, when one of them fails. */
  static async start(o: BrowserExportOptions): Promise<BrowserExport> {
    const handle = (await o.file.open?.()) ?? null;
    const run = new BrowserExport(o, handle, handle ? await handle.createWritable() : null);
    try {
      await run.addSound();
    } catch (e) {
      await run.cancel();
      throw e;
    }
    return run;
  }

  /** The stream of the file. A cancelled export aborts it: the browser then keeps nothing of what it wrote. */
  private diskStream(disk: FileSystemWritableFileStream): WritableStream<StreamTargetChunk> {
    return new WritableStream<StreamTargetChunk>({
      write: (chunk) => disk.write(chunk),
      close: () => (this.dropped ? disk.abort() : disk.close()),
      abort: (reason) => disk.abort(reason),
    });
  }

  /** Starts the output with the sound of the frames. The sound goes first: a mix that fails stops the export before the first frame. */
  private async addSound(): Promise<void> {
    const { f0, f1, rate } = this.o;
    const mix = await this.o.mix();
    this.silent = mix === null;
    const [s0, end] = mix ? soundSamples(f0, f1, rate, mix.sampleRate) : [0, 0];
    const s1 = Math.min(end, mix?.channels[0]?.length ?? 0);
    if (!mix || s1 <= s0) return this.output.start();

    registerAacEncoder();
    const audio = new AudioSampleSource({ codec: 'aac', quality: AAC_QUALITY });
    // (the packets of the samples, one for the start delay of the encoder, and spare room)
    this.output.addAudioTrack(audio, { maximumPacketCount: Math.ceil((s1 - s0) / AAC_FRAME) + 8 });
    await this.output.start();
    for (let s = s0; s < s1 && !this.o.cancelled?.(); s += mix.sampleRate) {
      const n = Math.min(mix.sampleRate, s1 - s);
      const data = new Float32Array(n * mix.channels.length);
      mix.channels.forEach((c, i) => data.set(c.subarray(s, s + n), i * n));
      const sample = new AudioSample({ data, format: 'f32-planar', numberOfChannels: mix.channels.length, sampleRate: mix.sampleRate, timestamp: (s - s0) / mix.sampleRate });
      try {
        await audio.add(sample);
      } finally {
        sample.close();
      }
    }
    audio.close();
  }

  push(chunk: VideoChunk, meta?: EncodedVideoChunkMetadata): void {
    const { rate: [num, den], f0 } = this.o;
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    // a chunk has whole microseconds: the frame number gives the exact time back
    const n = Math.round((chunk.timestamp * num) / (den * 1e6)) - f0;
    const packet = new EncodedPacket(data, chunk.type, (n * den) / num, den / num);
    this.pendingBytes += data.byteLength;
    this.writes = this.writes
      .then(() => (this.failure === null ? this.video.add(packet, meta) : undefined))
      .catch((e: unknown) => { this.failure ??= e; })
      .finally(() => { this.pendingBytes -= data.byteLength; });
  }

  async flush(): Promise<void> {
    await this.writes;
    if (this.failure !== null) throw this.failure;
  }

  async finish(): Promise<ExportedFile> {
    await this.flush();
    await this.output.finalize();
    const { handle, silent, o: { file } } = this;
    if (handle) return { outputFile: file.name, size: (await handle.getFile()).size, read: () => handle.getFile(), silent };
    const blob = new Blob([(this.output.target as BufferTarget).buffer!], { type: 'video/mp4' });
    download(blob, file.name);
    return { outputFile: file.name, size: blob.size, read: async () => blob, silent };
  }

  async cancel(): Promise<void> {
    this.dropped = true;
    this.failure ??= new Error('The export was cancelled');
    await this.writes;
    await this.output.cancel().catch(() => {});
    // (an output that never started has not closed the stream)
    await this.disk?.abort().catch(() => {});
    // the dialog made an empty file, or emptied the file that the person chose
    const handle = this.handle as (FileSystemFileHandle & { remove?: () => Promise<void> }) | null;
    await handle?.remove?.().catch(() => {});
  }
}
