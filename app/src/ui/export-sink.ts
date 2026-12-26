// Where the chunks of a WebCodecs export go. The export loop (render-dialog.ts) fills one sink per span of frames:
// WebCodecsUpload (webcodecs-session.ts) sends them to the ffmpeg of the dev server, BrowserExport (browser-export.ts) writes
// the MP4 in the page.

/** The part of an EncodedVideoChunk that a sink reads. */
export type VideoChunk = Pick<EncodedVideoChunk, 'type' | 'timestamp' | 'byteLength' | 'copyTo'>;

export interface ExportedFile {
  /** What the dialog shows: a path from the repository root, or the name of a file that the browser saved. */
  outputFile: string;
  /** Bytes. */
  size: number;
  /** The file that the browser saved. The dev server has no URL for it. */
  read?: () => Promise<Blob>;
  /** The file has no sound, because the mix is missing. */
  silent?: boolean;
}

export interface ExportSink {
  /** Bytes pushed that are not sent or written yet. */
  readonly pendingBytes: number;
  /** Takes an encoded chunk (H.264, Annex B). `meta` comes with the first chunk. */
  push(chunk: VideoChunk, meta?: EncodedVideoChunkMetadata): void;
  /** Resolves when the pushed chunks are sent or written. Throws the error of an earlier chunk. */
  flush(): Promise<void>;
  /** Completes the file. */
  finish(): Promise<ExportedFile>;
  /** Drops the export and its file. Never throws. */
  cancel(): Promise<void>;
}
