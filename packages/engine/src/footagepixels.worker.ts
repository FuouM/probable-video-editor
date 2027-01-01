// The worker of footageFrames: the planes of a decoded frame -> an ImageBitmap, off the main thread (footagepicture.ts starts it).
import { opaqueBox, planesToRgba, rgbPixels, type PixelBox } from './footagepixels';

/** `planes`: the planes of a frame, or a copy of a frame that the browser converted to RGB (the worker closes it). */
export interface PictureJob { n: number; planes: Uint8Array | ImageBitmap; w: number; h: number; alpha: boolean; trim: number | null }
export type PictureDone = { n: number; image: ImageBitmap; box: PixelBox } | { n: number; error: string };

// (the types of the engine are those of a page)
const port = self as unknown as { onmessage: (e: MessageEvent<PictureJob>) => void; postMessage(m: PictureDone, move?: Transferable[]): void };
port.onmessage = async ({ data: { n, planes, w, h, alpha, trim } }) => {
  try {
    const px = planes instanceof Uint8Array ? planesToRgba(planes, w, h, alpha) : rgbPixels(planes, w, h, alpha);
    if (!(planes instanceof Uint8Array)) planes.close();
    const box = trim === null ? { x: 0, y: 0, w, h } : opaqueBox(px, w, h, trim);
    const image = await createImageBitmap(new ImageData(px, w, h), box.x, box.y, box.w, box.h);
    port.postMessage({ n, image, box }, [image]);
  } catch (e) {
    port.postMessage({ n, error: String(e) });
  }
};
