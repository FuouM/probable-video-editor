# meltdown: treatment ("Sleep", as built)

"炉心融解" (Meltdown) by iroha(sasaki), words by kuma(alfred), sung by Kagamine Rin. 331.636 s, 165 BPM, 30 fps. Every picture is a page of 320 x 180 dots, drawn in code, and each dot is a hard square of 6 x 6 pixels.

This file describes the video as the scene code builds it on 2026-12-29. "The director" marks what he said. The drawing guide is [PIXEL-ART.md](PIXEL-ART.md). How the video was made is in [`docs/making_of/meltdown.md`](../../../docs/making_of/meltdown.md).

## The idea

**Rin cannot sleep for ten nights. She falls into her own inner world, and there she meets herself.** The inner self is Rin the other way round: long blue hair, golden eyes, and no ribbon. The two fight for the ribbon, become friends, run from a flood hand in hand, and at the end they are one. The inner self is also the music: she plays the keyboard, and she takes care of Rin while Rin sleeps.

- The theme is heavy and the ending is happy, more than in the original video. There is no act of force in the picture, and nothing looks like blood.
- The art borrows the mood of Yume Nikki and not its story. Dream things are odd and cute, never creepy.
- The original has bloom and a mix of 3D and 2D illustration. This version is the contrast to it.

## The song in pictures

| Time | Part | Picture | Goes over into the next one by |
|---|---|---|---|
| 0:00 | Intro | Each of the first 18 notes is a star, and the low ones are windows. The camera climbs a house, and goes back until the flats of the city are the title. The piano switches flats on, one for each note. Rin is awake in ten ways: ten nights, ten crosses on her calendar | The view goes into the picture of the calendar, which the drums switch on |
| 0:31.8 | Verse 1 | The city of her memory. A cup of coffee that is a clock at 2 AM, with a town on its rim. The cup turns into an oil lamp, and a letter burns over it. Three monkeys on her shelf, and toys that play the song | One photo on the shelf |
| 0:54.7 | Pre-chorus 1 | A hall of curtains with the shadows of two girls. Rin wants to speak, and her bubble stays empty. A letter speaks, and she picks it up | The wet ink of the letter is water |
| 1:08.4 | Chorus 1 | She falls past a city that hangs on threads, then a tunnel of flats, then a race of marbles into the core. The core is water, and it washes the ink away | A great wave takes her to a shore |
| 1:32.4 | Interlude 1 | The shore at night, wide and still | A tower comes up at the horizon |
| 1:43.8 | Verse 2 | Rain on a window, and stairs that go round for ever. The two walk on them, one step apart from meeting. The sunset melts | The clouds are the pleats of a curtain |
| 2:06.7 | Pre-chorus 2 | The two pull at the ribbon of Rin, and the inner self wins it | The room falls down like a stage set |
| 2:21.1 | Chorus 2 | A spiral of impossible triangles, and the chase on it. Both jump into its middle and fall through a city of memories, past instant photos | One photo is a festival, and they jump in |
| 2:44.4 | Interlude 2 | The festival at the dock. A cannon shoots a shell into the eye of the moon | The moon becomes a clock |
| 3:06.9 | Bridge | One long shot that goes back: the clock, the studio of a TV show, the television, a beach of televisions. The noise is a wind that pushes the two apart | The crash leaves one warm dot |
| 3:54.2 | Interlude 3 | A raft on a still sea, a lamp and one blanket for two. Rin throws the paper plane | The room comes on round them |
| 4:18.2 | Pre-chorus 3 | They are friends. A quilt is a ghost, a cushion bursts, and they share the ribbon. Water comes in | The window breaks on the cry |
| 4:34.2 | Chorus 3 | The run from the flood: the gallery of the house, the roofs, a road of piano keys. The wave carries off what Rin was afraid of. On the last roof they say goodbye, and Rin pulls her back: they are one | The keyboard is the dial of a watch |
| 4:53.5 | | The watch says that the sun is up, and she goes back to sleep. The view goes out to the world | It comes back with the credits on balloons |
| 5:14.9 | Outro | Rin sleeps. The inner self plays the last notes, tucks her in and falls asleep next to the bed | |

## What goes through all of it

- **The letter and the paper plane** are one thing: what Rin could not say. She folds it at 0:28.4, it hangs over her shelf at 0:49, she throws it at 4:16.0, and at 5:07.3 it comes back from the other side of the world. It lands on the chair next to her bed.
- **The ribbon** belongs to Rin until 2:12.4. The inner self wears it until 4:28.7, and then they share it.
- **The break of the drums** comes seven times (0:30.5, 0:53.8, 1:30.9, 2:05.8, 2:42.9, 4:56.0, 5:19.3), and it always has the same motion: the picture rushes, each hit switches a part of the next place on, and it goes through on the crash. `_sleep-fill.ts` finds the breaks in the notes.
- **The inner self is the choir.** The backing voices sing only in the pre-choruses, and their words are hers.

## Rules

1. **One size of dot, hard edges.** No blur and no mixed colours. What turns or grows slowly has half dots.
2. **Slow, and with impact.** The time between two moves is long, and the move itself takes 0.25 to 0.45 s and stops dead on a beat.
3. **Each motion has a sound that one can name.** The notes come from the composer's project.
4. **Nothing pops.** A thing leaves at the edge, sinks, or goes behind something. A change of place is one motion.
5. **Words live in the place:** on neon signs, on sheep, on washing, in the sand. A kana appears when it is sung. The English is small, near the Japanese, and lands on the syllables.
6. **Rin keeps her size and her face.** Only the place turns, bends or grows round her.

## The files

`scenes/sleep.ts` is the scene of all clips. It lists the parts, and each part of the song has its own file.

| File in `video/scenes/` | Holds |
|---|---|
| `_sleep-sky.ts`, `_sleep-house.ts`, `_sleep-wall.ts`, `_sleep-piano.ts`, `_sleep-zoom.ts` | The intro: stars, the climb, the title, the piano, the calendar |
| `_sleep-city.ts`, `_sleep-cup.ts`, `_sleep-town.ts`, `_sleep-lamp.ts`, `_sleep-shelf*.ts` | Verse 1 |
| `_sleep-lane.ts`, `_sleep-hall.ts` | Pre-chorus 1 |
| `_sleep-sink*.ts`, `_sleep-race.ts`, `_sleep-baptism.ts` | Chorus 1 |
| `_sleep-shore.ts`, `_sleep-coast.ts` | Interlude 1 |
| `_sleep-stairs.ts`, `_sleep-maze.ts`, `_sleep-dusk-*.ts`, `_sleep-flock.ts` | Verse 2 |
| `_sleep-white*.ts`, `_sleep-tug-*.ts` | Pre-chorus 2 |
| `_sleep-fall.ts`, `_sleep-penrose*.ts`, `_sleep-dive.ts` | Chorus 2 |
| `_sleep-drift*.ts` | Interlude 2 |
| `_sleep-noise*.ts`, `_sleep-bridge-*.ts` | The bridge |
| `_sleep-quiet*.ts`, `_sleep-raft.ts`, `_sleep-friends.ts`, `_sleep-crack.ts` | Interlude 3 and pre-chorus 3 |
| `_sleep-run*.ts`, `_sleep-one*.ts` | Chorus 3 |
| `_sleep-world*.ts`, `_sleep-home*.ts`, `_sleep-credits.ts` | The world, the credits, the end |
| `_sleep-other.ts`, `_sleep-bond.ts`, `_sleep-keys.ts`, `_sleep-plane*.ts` | The inner self, the ribbon, the keyboard, the paper plane |
| `_pixel-rin*.ts`, `_people.ts`, `_cast.ts` | Rin, everybody else, and figures in the light of a place |
| `thumbnail.ts` | The cover |

`cast.ts`, `people.ts` and `pixel-rin.ts` are boards of the figures, for `pve board`.

## Sources

- **The song:** "炉心融解" by iroha(sasaki) and kuma(alfred). Vocal: Kagamine Rin, © Crypton Future Media, INC. The first video is by nagimiso. This is a fan work without profit.
- **The mix** is the sum of the stems that the composer published. The stems are not here, and nobody may share them.
- **The notes:** `midi.json` has the notes of the Cubase project that the composer published. `midi-json.ts` writes it from a MIDI file of that project. `scenes/_midi.ts` gives them to the scenes.
- **The English:** the translation of Project DIVA F 2nd, with edits by bluepenguin and Mafuyu (`user_input/lyrics.map.json`).
- **The font:** DotGothic16 (SIL Open Font License).
- **For the jitter of turning pixel art:** David Holland, [3D Pixel Art Rendering](https://www.davidhol.land/articles/3d-pixel-art-rendering), the videos of t3ssel8r, ProPixelizer, [Eliminating Pixel Creep](https://propixelizer.github.io/docs/usage/eliminate-pixel-creep), and Bumbershoot Software, [Sharp Bilinear Filters](https://bumbershootsoft.wordpress.com/2025/10/11/sharp-bilinear-filters-big-clean-pixels-for-pixel-art).
