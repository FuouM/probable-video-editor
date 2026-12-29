// "Sleep", 2:05.8 to 2:21.1, pre-chorus 2: a spring window with one free curtain, the pull at the ribbon, and words like foam that fall as petals. Then the room goes down.
import type { Kit } from './_sleep-kit';
import type { Part } from './_sleep-stage';
import { strike } from './_sleep-fall';
import { GUST, warmRoom, windowRoom } from './_sleep-white-room';

export const WHITE: Part = { from: 125.81818, to: GUST[2], warm: (k: Kit) => warmRoom(k), shots: [{ at: 125.81818, name: 'white', draw: (k, q) => (q.t < GUST[0] ? windowRoom : strike)(k, k.page, q.t) }] };
