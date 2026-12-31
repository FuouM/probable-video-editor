# Pixel art of meltdown: a guide for agents

Read this page before you draw or change a thing in this video. It says what to use, how to look at it, and what goes wrong. The plan of the video is in [treatment.md](treatment.md). Read only the part of the shot that you change.

## Look first

`pve dots` draws the scene in Bun, without a browser and without a GPU. `video/dots.ts` tells it about this video. The first picture comes in less than a second.

| Command (`bun run pve dots -p meltdown ...`) | Shows |
|---|---|
| `99 2:00 f17400` | Moments of the song on one sheet |
| `102.2..102.6 --crop 180,110,120,60` | Each frame of a range, only a part of the page |
| `98..102.5 --changes` | Numbers: the frames that change the most, and the dots that go back one frame later |
| `98..102.5 --order` | The order in depth: things on one row that cover each other, and things that pop through each other |
| `273..277 --pops` | What vanishes, blinks or jumps in one frame, with the line of the scene that drew it |
| `273..277 --figures` | Where Rin or the inner self is missing for a moment, or changes her look in one frame |
| `rin.walk@0..1 --way 2` | A figure alone. `list` prints all names |
| `_cast#bench` | A thing that a file in `scenes/` exports |
| `_cast#bench --ascii` | The thing as letters, with its colours |
| `99 --crop 80,130,50,30 --ascii` | A part of the page as letters, with the numbers of the dots |
| `99 --tones` | The whole page as signs from dark to bright |

The sheet goes to `projects/meltdown/out/dots.png`. `--out` gives it another place.

- **To place a thing:** crop the page with `--ascii`. The numbers at the edge are the dots of the page.
- **To copy a drawing into the code:** use `--ascii --plain`. The rows and the colours have the form of `Rows` and `Inks`.
- **To judge motion:** look at a range, not at one still. `--changes` helps most in a shot where the camera is still.
- **To find a fault of one frame:** run `--pops` on the range after each change of a time, a part or a thing that flies. It knows which line drew each dot. The rows have these words:
  - `gone for 1 frame`: a line drew nothing and then drew again. This is nearly always a fault, such as a join of two parts.
  - `vanished`: a line stopped in the middle of the picture. A thing has to leave at the edge, sink, get smaller or go behind something. It is right for a flash or a bubble that breaks.
  - `there for 1 frame`: a line drew in one frame only.
  - `jumps`: a part of the picture changed much more than in the frames round it. This also finds what a scene writes into the page itself, such as wet sand.
  - Cuts, words that end, and what is on a kick, a snare or a crash have a line of their own at the end, because they are wanted. The intro with its fast floors has many rows that are right.
  - Look at each row in a sheet of its frames before you change something. A run of 14 seconds takes about 40 seconds.
- **To check the join of two scenes:** run `--figures` on a range round it, or on the whole song. It knows Rin and the inner self, so it finds what `--pops` cannot see, also on a drum hit. The rows have these words:
  - `is missing for 1 frame`: one scene stopped to draw her before the next one started. This is a fault.
  - `changes in one frame`: her face, her light, her outline or her bow is another one, and no cut is there. At a join this is a fault: let the new look come slowly. On a new act of hers it can be right.
  - A picture that a scene keeps for some frames goes through `FIGURES.keep`, and a line round her that is not a drawing in one colour tells it with `FIGURES.outline`.
- **NO GPU PASS** on a picture means that the GPU draws a part of that shot: the wall and the zooms of the intro, the levels of the bridge, the zoom of the world. Use `pve still` for these.
- **The last check of a shot is still `pve still` and `pve order`.** `pve dots` does not replace the evidence that `AGENTS.md` asks for.

## What to use

| Job | Use |
|---|---|
| A new thing in a place | An actor in `_cast.ts`: a function that draws with its feet at (x, y), such as `bench` |
| A small thing that never changes its size | Rows of letters with their inks, and `spr` or `rows` of the page |
| A shape on the page itself | `box` (with its outline), `cross` and `rows` of the page, and `blob` of `Hand` in `_hand.ts` |
| A pass of the GPU over the full picture | `DotView` of `@pve/engine/dotview`: give it a shader, pages and uniforms |
| A thing that a zoom shows in more than one size | `DotShrink`, `reduced` and `finer` of `@pve/engine/dotscale` |
| A thing that turns or grows slowly | `HalfDots` of `@pve/engine/dotscale` |
| Rin, the inner self | `rinDoes`, `otherDoes` of `_cast.ts`. The acts are in `_pixel-rin-acts.ts` |
| Somebody else, two together, a crowd | `one`, `duo`, `crowd`, `row`, `parade` of `_cast.ts` |
| Light, shadow and mirror image of a figure | `stand` or `troupe` of `_cast.ts`, with the lamps of the place |
| Soft light, fog | `glow`, `haze`, `shade` of the engine. See "A page of dots" in `docs/ENGINE.md` |
| Kana, English | `Kit.put`, `Kit.kana`, and `english` of `_sleep-type.ts` |
| A move on the beat | `ramp`, `soft`, `slam`, `jolt`, `bar` of `_sleep-kit.ts` |

- Write one statement on a line, and put a new place in its own file. The old files have lines of several hundred letters, which are hard to change.
- Do not write a finished scene again only to use helpers. This was tried on all of Sleep with the same dots in each frame. It made the code 0.5 % shorter and not faster, because nearly each line draws something of its own.

## What goes wrong

- **A figure shakes by one dot.** The camera was rounded before the place of the figure was taken from it. Take the exact difference first, and round once: `Math.round(x - cam)`, where `cam` is not rounded.
- **A thing is there or away for one frame.** Look at the frames on both sides of each cut and of each time in the code.
- **A thing is in front of what it is behind.** Draw from the back to the front. Use `troupe` for figures: the feet decide.
- **A picture depends on the frame before it.** The pages `k.a` and `k.b` still hold what the last shot drew. Fill a page before you use it. `pve order` finds this.
- **Words touch other words or go over the edge.** Look at the frame where the full line is there, not at its start.
- **A cut figure.** An actor has 48 dots to each side, 72 up and 8 down.
- **A ribbon ends in the air.** Take the point from `anchorsOf`, never a guessed place.
- **A frame is slow.** Draw what never changes once, at load (`warm` of the part), and copy its dots.
- **Never use** `Math.random` or the clock. Use `hash(i, seed)`.

## Rules of the look

- The page is 320 x 180 dots. There is one size of dot and no smooth edge. Soft light is steps of colour, with dots between two steps.
- Rin is 40 dots tall, and other people are about 28.
- An outline stays dark in each light. So a figure stays sharp.

## Rin

The 40 dot Rin of "Sleep", with joints, acts and a close-up. The director likes this design, so the look stays: the same heads, the same inks, the same height. `_hand-lead.ts` has the drawings that she comes from.

| File | Holds |
|---|---|
| `scenes/_pixel-rin.ts` | `pixelRin(pose)`: four hand-drawn heads, five coats (eight directions with the mirror), ten kinds of eyes, seven mouths, arms, legs, skirt, sitting, lying |
| `scenes/_pixel-rin-acts.ts` | `ACTS`: her clips. `perform(acts, t)`: plays a list of cues |
| `scenes/_pixel-rin-close.ts` | `pixelRinClose(face)`: head and shoulders, 140 dots tall, with the same faces |
| `scenes/pixel-rin.ts` | The board. Page n of N is at (n - 0.5) / N |

### Use in a scene

```ts
const acts: Act[] = [
  { at: 0, act: 'walk', way: 2, x: 40, y: 160, beat: 60 / 165 },
  { at: 2, act: 'look', way: 0 },
  { at: 4, act: 'ears' },
];
const she = perform(acts, t);
hand.spr(she.rows, PIXEL_INKS, she.x, she.y);
```

- `way` is 0 to us, 2 right, 4 away, 6 left. A cue without `x` and `y` goes on from where she is.
- `beat` puts her steps on the beat. `on` of the result says when a step or a landing comes on.
- `with` changes a part of a clip: `{ hold: 'umbrella', arms }` on a walk.
- `mouth` takes a function of time. `mouthFor(vowel)` gives the mouth of a sung vowel.
- Bow, hair and hem trail by themselves. She blinks by herself. Only the hair of a row trails (`swung`): her cheek and her chin stay with her face.

### Her proportions

The director on the first version: "Her head and body seems to be offsetted, and she looks like she got a turtle neck". So head, body and skirt share one middle in all eight directions, and a test checks it. The ribbon and the open collar show right under her chin. The collar row is narrower than the shoulders, and the arms start one row lower.

### Add an act

Write a clip in `ACTS`: a list of poses with a hold. Angles are in degrees, forward is positive. `reach` puts a hand on a point. Look at it in the strips of the board before you use it in a shot.

Rules for arms, hair and heads, so that a pose never needs its own fix:

- A girl who sits has two arms. With `reach`, the drawing without the arms round her knees is used, and a hand without a point rests on her knee.
- From the side, long hair falls down her back and behind her near arm, so that her coat can be seen.
- There is no face from the side. A body from the side has the head that is turned a little to us, for both girls. The director did not like the profile: at this size it is a strip of face with one eye.
- The elbow hangs, but an arm that is stretched forward is straight.
- With her body turned a little, a far arm that she lifts at her side is behind her head: a wave, or a hand on her ear.

Board: `bun run pve board video/scenes/pixel-rin.ts -p meltdown --at 0.05 --out <png>`. Tests: `tests/pixel-rin.test.ts`.
