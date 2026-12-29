// What the web player does for meltdown (app/site/player.ts reads this module). The video carries its Japanese and its English in the picture, so the
// subtitles of the player stay off until the viewer wants them.
import type { PlayerOption } from '@pve/engine/options';

export const options: PlayerOption[] = [];

/** No motion blur: the picture is pixel art at 320 x 180, and a sub-frame average smears its dots. The player hides BLUR. */
export const motionBlur = false;
