// What `pve dots` has to know of a video that is drawn on a page of dots. The command runs the scenes in Bun, without a browser and without a GPU,
// and shows the page before it goes to the GPU. A scene that keeps its page in a field needs nothing. For all other things the file `video/dots.ts` of the project
// has a `DotVideo` as its default export: `export default { page: ... } satisfies DotVideo<Hand>`.
import type { DotActor } from './dotcast';
import type { DotDepth } from './dotdepth';
import type { FigureWatch } from './dotfigures';
import type { DotPage } from './dotpage';
import type { Scene } from './scene';

/** The letters of a font as dots: how far each one goes on, and its 18 rows of 17 dots as five hex digits each. The base line is row 14. */
export type DotLetters = Readonly<Record<string, readonly [wide: number, rows: string]>>;
/** Which way a thing faces (0 to 7), and the number of the one that you want of a kind (`--way` and `--seed`). */
export interface DotPick { way: number; seed: number }

export interface DotVideo<P extends DotPage = DotPage> {
  /** The page of a scene after a frame, and if a pass of the GPU draws a part of that frame. The default is the largest page in a field of the scene. */
  page?(scene: Scene): { page: P; gpu?: boolean };
  /** The scenes can start at any time, so only the seconds that you ask for load. Without it a clip loads as a whole. */
  anywhere?: boolean;
  /** The frames of one second in `f240` and in a range. The default is the `fps` of the video. */
  fps?: number;
  /** The letters of `PixelFont.load`. Without them each letter is an empty box, because there is no canvas here. */
  font?: DotLetters;
  /** An empty page for a thing alone, at the time `t`. */
  blank?(t: number): P;
  /** What can be drawn alone, by name. */
  things?: Readonly<Record<string, (pick: DotPick) => DotActor<P>>>;
  /** The orders in depth of the scenes, for `--order`. */
  depth?: readonly Pick<DotDepth<never>, 'watch' | 'frame'>[];
  /** Who is drawn, for `--figures`. The functions of the project that draw a figure tell it. */
  figures?: FigureWatch;
  /** How `--pops` reads the lines of the scenes. */
  pops?: {
    /** The drawing methods that the class of the page adds to `DotPage`. */
    methods?: readonly string[];
    /** The files in `scenes/` that only help to draw. */
    helpers?: RegExp;
    /** The lines that write words, by their file and function. A word that ends is wanted. */
    words?: RegExp;
    /** The times from `from` to `to` where a sudden change is wanted: the drums. */
    hits?(from: number, to: number): number[];
  };
}
