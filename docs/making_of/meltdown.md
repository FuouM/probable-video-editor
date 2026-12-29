# Not Gone, but a Part of Her: A Post-Mortem on Nine Discarded Versions, a Page of 57,600 Dots, and a Director Who Sees One of Them in `meltdown`

This paper records how the music video for `meltdown` was made. It covers seven days (12-23 to 12-29), nine versions that were not used, one version that was, and about 400 turns with the human on that one. It is the fifth paper in the series, after `breaked.md`, `god_ish.md`, `sardine.md` and `igaku.md`.

Its thesis is about size. The picture is a page of 320 x 180 dots, which is 57,600 dots. That is small enough for an agent to write a figure as text, to look at any frame without a browser, and to ask of each dot which line of code drew it. It is also small enough for a human to see that one dot is wrong. Most of the last three days went into notes of that kind. The page did not solve the hardest part: the agent worked from stills, and the human judged the motion.

**The video is finished.** Its last picture change is git commit `aee374cf` (12-29 22:46 local). A commit after it made one shot faster (`468213b7`), and three more took in the public main branch, moved the tools into the engine and prepared the web player. A fingerprint of all 9,948 frames is the same before and after these.

The paper is a reference for people who direct code-rendered videos with agents. It is about the creative process first. It states facts, shows the evidence, and marks each guess as `[INFERENCE]`. Section 15 says how the evidence was collected and where it is thin.

**Names in this paper.**

- **The director**: the person who directs the series (credited on screen as "Idea guy: FM").
- **The PC agent**: Claude Opus 5.6 in omp, on the machine of the director. It made most of the final video. Small jobs went to subagents.
- **The cloud agents**: Claude Opus 5.6 in cloud sessions. They made most of the versions before the final one, and the figure that stayed.
- **Rin**: the lead. She is Kagamine Rin, the voice of the song.
- **The inner self**: the second girl. She is Rin the other way round.

**Quotes.** Quotes keep the original spelling. A ` / ` is a line break in the message. Each quote has a source:

| Label | Source |
|---|---|
| `S #119` | The main session on the PC, turn 119 |
| `C` | A report that a cloud agent wrote about the cloud sessions. Its quotes are second hand |
| `notes` | The working notes of the project. They mark what the director said |

Times of the day are local (+07:00). Times of the song have the form 4:38.4.

---

## 1. Executive Summary and Song Specifications

| Item | Value |
|---|---|
| Track | 炉心融解 (Meltdown). Music by iroha(sasaki), words by kuma(alfred), sung by Kagamine Rin. The first video is by nagimiso |
| Tempo | 165 BPM on a fixed grid. 1 bar = 1.4545 s. 1 beat = 0.3636 s |
| Duration | 331.636 s, 913 beats |
| Lyrics | Japanese, 57 lines. The English is the translation of Project DIVA F 2nd, with edits by bluepenguin and Mafuyu |
| Audio | A mix of the 16 stems that the composer published |
| Notes | The notes of the composer's own project (`midi.json`), which is published too |
| Picture | 320 x 180 dots, each a hard square of 6 x 6 pixels at 1920x1080. Some shots have half dots (640 x 360) |
| Frame rate | 30 fps. Most figures and small things change 8 to 15 times a second |
| Edit | 14 clips and one scene for all of them. Each part of the song has its own file |
| Code at the end | 113 scene files, about 13,700 lines, 1.67 million characters. The lines are long. 10 engine modules, about 1,600 lines |
| History | 97 commits on the branch touch the project. 75 of them are the final version: 59 from the PC, 16 from the cloud |
| Director | 395 turns on the final version, up to turn 503. 40 of them have a screenshot. 56 have an order to commit |
| Cost | At API list prices: about USD 601 on the PC, about USD 450 in the cloud. Section 13 |
| Credit on screen | "Visual: Claude Opus 5.6", "Idea guy: FM" |

### Core findings

1. **The look was found by saying no.** Nine versions came before the final one. Each rejection was one sentence long, and each one became a rule (section 3).
2. **The answer to "ai slop" was less resolution, not more.** Smooth vector shapes that play pixel art were replaced by a real page of dots. Then the places could be dense, because a dot costs little (section 3.2).
3. **One note gave the video its method.** "water reflection -> cup of coffee" (`S #144`). After it, one thing turns into the next one, in one motion, through most of the video (section 6).
4. **The story came late, and from the director.** The first plan had an idea for the light and no second person. The inner self, the fight for the ribbon and the end where she stays came in three talks on 12-26, 12-27 and 12-29 (section 4).
5. **Exact data beat good ears.** The agents had split the stems into notes with three models. The final video reads none of that. It reads the notes that the composer wrote (section 7).
6. **The last third of the work was about one world.** The late notes do not ask for new shots. They ask why a plane is there twice, why a shadow is a box, and why a clock says another time (section 9).
7. **Tools came from faults that a still cannot show.** The most useful one names the line of code that drew a dot which is gone in the next frame. It was built on the last evening (section 11).
8. **A fix without a look at the motion made things worse.** On the last evening the agent repaired one thing, broke six others and hid them under foam. The director needed two short messages to undo it (section 10.2).

---

## 2. Timeline

```mermaid
timeline
    title Seven days
    12-23 : Treatment, 48 worlds : A page of dots, 36 places : Fall, Cord, Sleepwalk, Pull
    12-24 : Vigil, Maru, Ramune : Many looks for Rin in 3D
    12-25 : Pixel Rin : Downhill, Awake
    12-26 : The final version starts : Verse 1 : The second half, twice
    12-27 : The inner self, the chase, the new ending
    12-28 : Tools, jitter, sunset
    12-29 : One world, one plane, one shadow : Release
```

| Day | Commits on the project, all branches | What happened |
|---|---|---|
| 12-23 | 68 | The look is found, and four full versions are built |
| 12-24 | 17 | Three more versions. Rin as a 3D figure |
| 12-25 | 13 | Rin as a pixel figure in the morning. Two more versions |
| 12-26 | 15 | 01:08: the final version starts with the intro and verse 1. In the afternoon the second half is drawn, thrown away and drawn again |
| 12-27 | 30 | The largest day: 187 turns of the director |
| 12-28 | 23 | Cloud agents build a view of the dots without a browser. The PC repairs verse 2 and chorus 2 |
| 12-29 | 6, then the release | Repairs across the whole video |

There are three eras. The search took three days, the build took two, and the repair took two.

---

## 3. The Search: Nine Versions That Are Not the Video

### 3.1 The first verdict

The project started with a treatment, a first lead of its own named Yoi, and 48 worlds. An early test with a 3D city was already out: *"i dont particularly like the 3d look of the city / a bit uncanny and unserious"* (`S #24`), then *"id say go for yume nikki"* (`S #25`).

The verdict on the 48 worlds came the same morning: *"its getting somewhere, but still feel, less yume nikki and more ai slop. i need more soul and stuff"* (`C`). The cloud agent wrote its own diagnosis of the boards. It is worth keeping, because it fits many generated pictures:

- Each picture was one clever joke.
- The subject was in the middle of each one.
- The colours matched like those of a poster.
- Smooth vector shapes pretended to be pixels.
- Nobody lived there.

### 3.2 A real page of dots

The answer was a page of 320 x 180 dots, drawn on the CPU, and shown as hard squares. Nothing on it can be smooth. Twelve places were drawn on it by hand, and then 24 more.

The first rule of these places was "leave it empty". That was wrong too. The director: *"the sceneries looks cool, but can be more dense"* (`C`). On the same day 33 of the 36 were drawn again with a far, a middle and a near layer, and with people who mind their own business. None of these places is in the final video. The page, the density and the people are.

### 3.3 The nine

The cloud agents built full versions side by side, so that the director could choose by watching. Four were rendered as videos and five existed as boards of stills (`C`).

| Version | Idea | What the director said | What stayed |
|---|---|---|---|
| Fall | A city becomes a ring, and she falls | | The climb of the apartment house, the hall of curtains |
| Cord | She pulls the cord of her lamp five times | "getting there, although it's too slow" | |
| Sleepwalk | A tiny Rin walks through the 36 places | "The typography is just printing subtitles. There's no motion graphics" | The style and the level of detail |
| Pull | Both together. Each pull is a cut | "it was like one scene per beat which is too fast" | A lesson: 440 pictures became 138, then 97 |
| Vigil | Rin winds a machine that is a god, drawn like an engraving | "Interesting" | |
| Maru | Only type and flat shapes | "Interesting looking" | |
| Ramune | A happy reading: the marble in a bottle of soda holds the words back | | |
| Downhill | From a text on philosophy that the director wrote | "leaned too hard on the literal of the philosophy and detached from the song" | |
| Awake | Downhill again, led by the song: one night without sleep | | |

All quotes in this table are from `C`. Where a cell is empty, no words were found. Nothing in the evidence says why most of them stopped. The final version began ten hours after Awake, and not on top of any of them.

Three things from the nine are rules of the final video: words are not subtitles, a picture needs time, and the song leads.

### 3.4 Three Rins

The lead changed three times.

1. **Yoi**, an original girl, was a stand-in until the project had its singer.
2. **Rin in 3D** took a full day: a figure with solved cloth, strand hair, thirteen sliders for the face and nine designs. An early verdict was *"her face definitely doesnt look good"* (`S #39`). The final video uses none of it. In the cloud, work on characters that did not stay cost about USD 114 (section 13).
3. **Pixel Rin** began as six small drawings for the 36 places. The note was *"I like the sleepwalk? Pixelated rin design. Expand on that"* (`C`). About 15 minutes later she had eight directions, twenty actions, and a mouth for each sung vowel.

She is 40 dots tall. Her heads, coat and shoes are rows of letters, one letter for each colour. Her arms, legs and skirt follow joints, so one action works in all directions. One row of her face is `ohhssssssssshhho.` in the code: `o` is the outline, `h` is hair and `s` is skin. These are the five directions that are drawn, with the colours of the code. The other three are mirrored:

<p align="center">
  <img src="meltdown/rin.svg" width="550" alt="Pixel Rin, 40 dots tall, in five directions: front, half right, right, half away and back">
</p>

From the front, her two eyes are four dots. That is the scale of this project.

The director liked her at once, and saw one fault: *"Her head and body seems to be offsetted, and she looks like she got a turtle neck. Motions looks very nice"* (`C`). The body was one dot off. A test now checks the middle of head, body and skirt in all eight directions.


---

## 4. The Story: Found in Three Talks

### 4.1 The basis (12-26)

The final version is a new start. The basis of the director fits in a few lines (`S #110`, `notes`):

- It starts at night in a city of lights, and it ends at dawn.
- "obviously, heavy theme, but happy ending, and we will convey that more here than in the original".
- It is the contrast to the original video, which has bloom and a mix of 3D and 2D illustration.
- It takes the mood of Yume Nikki, and not the story of that game.
- "we avoid creepy at all cost".
- "things to avoid: the fusion core. its cliche".

The last line did not hold. The core came back as her heart, and it is made of water. A rule that says what to avoid can change when somebody finds a better meaning for the thing.

The agent added ideas of its own to the plan and marked them as proposals: a light is somebody, a paper plane, a blue hour. The paper plane stayed. The rest was never answered, and most of it is not in the video.

### 4.2 The second half, twice in one day (12-26)

The agent drew the whole second half alone, in nine parts (`f7c7d245`, 15:18). The director saw good ideas that did not come together. He wrote a new line for the story, and 80 minutes later all parts were drawn again (`ed44ab05`, 16:38).

The new line is the video:

1. Rin wants to say something, and nothing comes out.
2. She falls into her own inner world.
3. There she meets her inner self, who has no ribbon. The two pull at the ribbon of Rin, and the inner self wins it.
4. Rin runs after her, through memories.
5. They share a blanket and become friends. The inner self shares the ribbon.
6. The water comes in, and they run. They say goodbye, Rin pulls her back, and they are one.

The last step was a choice between two endings. The answer was *"1 sounds good, 2 is merge"* (`S #166`).

### 4.3 The end comes home (12-27)

The first ending stopped at the merge. The director went on: she looks at her watch, the sun is already up, and she goes back to sleep. The view goes out to the whole world and comes in again. In the room the inner self plays the last notes on a keyboard, tucks Rin in, and falls asleep next to the bed.

### 4.4 What the inner self is (12-29)

On the last day the agent wrote a list of holes in the plot. If the two are one, why is the inner self in the room at the end? The answer settled the meaning of the whole video (`S #474`):

> *"1 is more like / as she accept her inner self and her inner self accepts her / inner became a part of her life, not gone"*

He went on that in the real world the inner self is something in her that takes care of her: she cares about herself. The inner self is also the piano. Music saves Rin.

No new shot was needed for this. It changed small things. The keyboard is not in her room in the intro, because the two have not met yet. The inner self is awake when Rin sleeps.

### 4.5 The letter

A second thread came together on the same evening. Paper planes and letters were in five places, drawn in five ways. Now they are one object: the letter that she could not say.

| Time | What happens to it |
|---|---|
| 0:28.4 | She folds the letter to a plane |
| 0:49 | It hangs on a thread over her shelf. She did not send it |
| 3:57 | It lies next to her on the raft |
| 4:16 | She throws it |
| 5:07 | It comes back from the other side of the world |
| 5:17 | It lands on the chair next to her bed |

He then asked for *"a model since its significant enough now"*. It has two wings, a keel, the printed flowers of the letter, and light on each face.

---

## 5. The Video, Part by Part

| Time | Part | Picture |
|---|---|---|
| 0:00 | Intro | Each of the first notes is a star, and some stars are windows. The flats of a city are the title. The piano plays the lamps of a house. Rin is awake in ten ways, and each way is one night: her calendar gets one more red cross |
| 0:32 | Verse 1 | A city of memory, a cup that is a clock, an oil lamp, three monkeys on a shelf |
| 0:55 | Pre-chorus 1 | A hall of curtains with shadows of two girls. A letter speaks |
| 1:08 | Chorus 1 | She falls past a hanging city, through a tunnel, and into a race of marbles. The core is water |
| 1:32 | Interlude 1 | A shore at night |
| 1:44 | Verse 2 | Stairs that go round for ever, and a sunset that melts |
| 2:07 | Pre-chorus 2 | The pull at the ribbon, under one curtain |
| 2:21 | Chorus 2 | A chase on a spiral of impossible triangles, and a fall through a city of memories |
| 2:44 | Interlude 2 | A festival. A cannon shoots at the moon |
| 3:07 | Bridge | One shot that only goes back: a clock, a TV show, a television, a beach of televisions |
| 3:54 | Interlude 3 | A raft, a lamp, one blanket |
| 4:20 | Pre-chorus 3 | Her room. They are friends, and the water rises |
| 4:34 | Chorus 3 | The run from the flood. The goodbye, and the merge |
| 4:54 | | Her watch, her bed, the world, the credits on balloons |
| 5:15 | Outro | Rin sleeps |

---

## 6. One Thing Becomes the Next

### 6.1 The note

Verse 1 was a row of good pictures with a cut or a wipe between them. Then the director wrote, about the cold wet street: *"water reflection -> cup of coffee / she floating on the surface with the blanket"* (`S #144`).

The first try had a stop in the middle. *"tsumetasa transition is very bad, i wanned one continuous movement, not cut like that"* (`S #148`). In the shot as it is, the view turns down into the reflection of the street and goes back out of a cup at the same time. What is round in the city is round on the table: the ferris wheel is a tart, and the moon is a biscuit.

### 6.2 The cup becomes the lamp

This change took five rounds on 12-26, and each round has a lesson.

| Round | The director | What it taught |
|---|---|---|
| 1 | "the wide lamp doesnt look real" (`S #150`) | A flat drawing cannot be turned |
| 2 | "the stuff on the table arent really 3d so the lamp transition breaks them" (`S #151`) | All that the view goes round needs volume. The lamp is now a stack of round slices |
| 3 | "i dont like the zoom in and out, i still want the continuous transformation, some how" (`S #152`) | A zoom that hides a change is a cut |
| 4 | "the rings dont look that good tbh, smooth gradient or stepped posterized might be better" (`S #158`) | Light needs steps, and not shapes |
| 5 | "the radiance moves too much, and also isnt dithered" (`S #160`) | The glow stays in its place. Only its strength breathes |

In the end the houses on the rim of the cup stand up on hinges, close over the coffee, and are the brass burner of the lamp.

### 6.3 The rule for the rest

A list of the later changes shows how far one note went:

- Wet ink of a letter is the water that she falls into.
- A view from above turns to a level camera, and the great wave is the first wave of the shore.
- Rin keeps her true size in that turn, and only the place moves. An earlier state stretched her drawing to fake the perspective (*"rin being squished"*, `S #220`).
- A bank of cloud melts, and its runs are the thirteen pleats of a curtain.
- The room falls down like a stage set, and the spiral stands behind it.
- One photo in the fall is the festival, and the two jump into it.
- A shell lands in the eye of the moon, and the moon is a clock.
- Stars go to their places and are the lines of a room.
- A keyboard breaks into twelve keys. They are twelve hours, and the dial closes on her wrist.

---

## 7. The Music

### 7.1 Two sets of notes

On the first day the agents took the stems apart. One script told the kick from the snare by the spectrum of each hit. Three models wrote down the piano, the bass and the voices. The result was careful, and the lists agreed with each other over the three choruses.

On 12-26 the director asked for the composer's own project file, which the composer had published. The lists could now be compared:

| | By listening | In the project |
|---|---|---|
| Kicks | 854 | 594 |

The kick of the project lies on the mix with a median error of 0.0 ms. Some of the extra kicks may come from drum loops, which are audio in the project and not notes. The final video reads only the notes of the composer. When it was cleaned up for the release, no scene asked for the other data, and it was taken out.

### 7.2 Each motion has a sound

The rule from the earlier projects holds: each motion has one sound that one can name.

| Sound | What it moves | Time |
|---|---|---|
| Piano and music box | One star for each note. The low ones are windows | 0:00 |
| Piano chords | One lamp in the house for each note, on for as long as the note | 0:19.6 |
| Five kinds of hat | Five kinds of star in the small picture of her calendar | 0:24 |
| Sung syllables | A sheep lands on a roof for each one | 0:40 |
| Pad | The light of the oil lamp breathes | 0:43.6 |
| Each instrument | One toy on the shelf | 0:49 |
| Piano, by semitone | A light on one step of the stairs | 1:44 |
| Kick and snare | Waves of light down the spiral. The houses do not move | 2:21 |
| Heavy snare of the bridge | One step back for Rin in the wind | 3:31 |
| Music box | A star for each note, later a line of her room | 3:57 |
| Kick and snare | One thing out of the wave lands | 4:35 |
| Piano | The keys that the inner self plays | 5:15 |

The director heard finer things than the agent did. The lamps of the house faded softly, and he said: *"the piano sample used for this section is cut piano, thats why"* (`S #125`). Since then a lamp goes off dead at the end of its note. He asked *"there are different types of hats?"* (`S #143`). The agent answered: "Yes, and I had been drawing them all the same."

He also took sound away. Waves do not follow the chords: *"it doesnt need to react to audio, let it be natural"* (`S #354`). Buildings do not jump: *"i dont like buildings moving up and down to the audio, prefer the window lights and stuff"* (`S #420`). The things on the televisions moved with the drums for a few minutes, and then they stood still: *"being static here is better"* (`S #462`).

### 7.3 The break that comes back

The drums play the same break of one bar seven times. A search in the notes finds it, so no time is typed in. The picture has one motion for all seven: it rushes, stops dead on the loud hit, each drum switches on one part of the next place, and it goes through on the crash. After the second time a viewer knows what comes.

### 7.4 Slow and snappy

The first build moved too fast: *"i want them to be slow and impact"* (`S #114`). The agent made each move slower. The answer was *"also, after the \"slow\" pass, motions stopped being snappy"* (`S #119`).

Slow was a word about the time between the moves. A move in this video takes 0.25 to 0.45 seconds, gets faster, and stops dead on a beat. Then the picture holds for a bar or more.

---

## 8. The Words

### 8.1 No line is a subtitle

"The typography is just printing subtitles" was said about Sleepwalk. In the final video every one of the 57 lines has a carrier that belongs to its place.

| Line | Carrier |
|---|---|
| 0 | Neon signs, empty until the sign is sung |
| 2 | Letters sewn on a blanket, then milk on coffee |
| 3 | The wool of sheep on roofs |
| 5 | A letter that burns, and the fire stays behind the voice |
| 8 | Shadows on a curtain |
| 11 | Ink that runs |
| 17 | Water flowers that open |
| 18, 19 | Steps of a stair |
| 26 to 29 | A curtain in the wind, then foam, then petals |
| 30 to 32 | Paint on beams that cannot be |
| 38 | Writing in sand |
| 48 | A cry that breaks with the window |
| 50 | Washing on a line over a flood |
| 54 | The gears of a watch, one for each kana |
| 55 | Clouds that bend round the earth |
| 56 | Notes that come out of the keys |

A kana appears when it is sung, and never before. This was a note on the first city: *"the lyrics shouldnt appear on the buildings yet until they do"* (`S #127`).

### 8.2 English in tokens

The English is small and stands near the Japanese. Its way of coming in is a joke that became a rule: *"i think the english text going in, instead of per character, make it like tokenizers, that would look cooler"* (`S #145`). So a word comes at once or in two or three pieces, as a language model writes it. Two more messages set the rest: no highlight, and each piece on a syllable of the voice (`S #146`, `S #147`).

This gave a class of faults of its own. When a line left the picture soon after its last syllable, the last English word was there for one or two frames. A cloud agent found four of these on 12-27.

---

## 9. The Page of Dots

This section is for people who draw with code. It covers what the small page made easy, and what it made hard.

### 9.1 Light without a half tone

A dot cannot be half bright. Light is a jump to another colour, or an even pattern of two colours. The soft light of the video has ten steps, with a pattern only on the border between two steps. The first glows were one flat colour in a pattern, and the director did not like them.

A shadow is the figure itself, laid flat, with hard edges and one tone. On the last evening he saw that some scenes had boxes in place of shadows. There are two kinds now, and the light decides. With a window or the moon behind her, the shadow is her own shape and lies toward us. In a run it is small and round.

### 9.2 Who is in front

A page of dots has no depth. At first each scene had an order of drawing written by hand, and the faults came back in each new scene: a ribbon over a head, a keyboard behind the one who carries it, a cat behind a television.

On 12-29 the director asked for *"an api or something to deal with depth sort and orders and stuff"*. Now each thing says on which row of the floor it stands, and the page sorts them. The move to it changed none of 9,945 frames. That was the point: the faults could then be found by a check, and repaired one by one.

### 9.3 Zooms

Pixel art does not like a zoom. When a dot grows, everybody sees the grid, and when it shrinks, it flickers. The video goes from her window to the round world and back, so it needed four answers:

1. A finer drawing of the same thing, by hand, with each thing at the same place. It comes in dot by dot, half by a pattern and half by chance.
2. A smaller drawing that code makes from the large one. Each small dot takes the colour that covers most of it. A line of one dot, such as an eye, is never lost.
3. A drawing with twice as many dots. It cuts the steps of a slant, and it keeps the corner of a box.
4. No new drawing. The view ends when the picture in the frame is as large as the page.

The first was the idea of the director, after a method of the agent had failed. The agent had let more and more detail grow in, and one could see blocks, large patterns and a plain fade. His answer was *"try a combination of dithering and some fuzzing"* (`S #195` to `S #197`).

### 9.4 The edges that crawl

The spiral of chorus 2 shimmered. It took more than one wrong answer to stop it.

*"also no, the jittering of the edges and whatever still happen"* (`S #426`). The agent softened the edges. *"this is basically anti aliasing. its a bit too blurry though, so investigate and research"* (`S #428`).

The research paid off. The shimmer had three causes, and each one has its own repair:

| Cause | Repair |
|---|---|
| The view moves by less than one dot in a frame. A hard edge can only jump by a whole dot, and each edge jumps at another time | Half dots with hard edges, for what turns or grows slowly |
| The steps of a slant are uneven | The spiral is as wide as the square root of 3 asks for, so its steep beams are at exactly 45 degrees |
| In the fall the picture grows 7 % in a frame, and the rows of windows were 7.5 % apart. So each row came to the place of the next one, like the wheel of a wagon in a film | Rows that are much further apart |

The sources that helped are David Holland on 3D pixel art, the videos of t3ssel8r, the notes of ProPixelizer on pixel creep, and Bumbershoot Software on sharp filters. The treatment has the links.

### 9.5 Three dimensions, one size of dot

The project began with a verdict against 3D, and it is full of 3D. A lamp of round slices, a tunnel, a beach, stairs on a grid, a hollow wave, a city that bends over the page, a globe: all of them are true shapes, and all of them end as hard dots.

The city of the run is the best example. The first one was made of flat pictures in bent rows. The director: *"nah nah nah man, you gonna need to make the 3d city, not this paper mario"* (`S #328`). He then gave the shape in one line, a C with the bend at the back and the upper part hanging over the top, and ordered: *"new city, dont use that one, that one sucks"* (`S #336`). The final one has true houses on streets that bend up and come back upside down over the two. It rolls like a treadmill.

---

## 10. The Director at Work

### 10.1 How a session runs

- **He watches live.** *"oh yeah you dont need to render videos in these iterations unless i ask, i can watch it live"* (`S #121`). The evidence has one render of the final version: the intro and verse 1, on his order. All the rest was watched in the studio.
- **He writes short notes and many of them.** *"also todo to keep track, im rapid firing"* (`S #257`). New notes come while the agent works on the last ones.
- **He points in any way that is quick:** a time, a bar, a frame, a word of the song, or a crop of a few pixels. One message was a picture and the word *"seam"* (`S #149`).
- **He gives an order to commit at the start of the next order.** *"commit / then its hands on time"* (`S #169`).
- **He says little when it is good.** *"looks very very cool"* (`S #114`), *"the lamp looks very nice"* (`S #151`), *"good state"* (`S #413`). Silence is not approval.
- **He uses the machine too.** *"no need for perf now, am playing games"* (`S #306`).

### 10.2 The evening of the foam

The last evening shows the whole way of working in less than an hour.

The new check for faults of one frame had found a picture frame that vanished on top of the foam. The agent let it sink into the floor, and it applied the same rule to every thing that the wave throws. It reported the result as done. The next message was a small screenshot: *"they clip into the floor a bit"* (`S #500`).

The agent looked and found two mistakes. The floor in that part is solid, so nothing can sink into it. And a comment that it had put in the middle of a line of code had switched off the rest of that line, which drew the foam. It brought the foam back, larger, to cover each thing. While its checks still ran, the director wrote: *"dont do the foam, too intrusive"* (`S #501`).

The third version is the simple one. The water lifts each thing, tints it blue and carries it out of the picture. Nothing vanishes, so nothing has to be covered.

Three lessons are in it:

1. A repair for one case is not a rule for all cases.
2. When a repair needs a cover, the repair is wrong.
3. The cheapest review is a person who watches while the agent still works.

### 10.3 One world

The first two days gave new places. The last two gave one world. These are some of the notes and orders of that time, in short form:

| What he saw | What changed |
|---|---|
| The televisions on the beach have finer dots than the two girls | All televisions were drawn again, in the size of dot that the figures have |
| Two televisions show the same thing | Each one has its own picture and its own ornaments |
| Moonlight falls on the floor under the bed (`S #484`) | The bed catches it |
| Three legs of a chair | Four legs |
| The keyboard flies before the wave touches it | It moves when the water is there |
| The glass of the window is gone in the air | Each piece falls out of the picture |
| Two paper planes | One |

He is right in each of them, and none of them would stop a viewer. Together they decide if a dream place feels like a place.

### 10.4 What he rejected

- A pop-up box of a video game: "remove the KEYBOARD GET pop up" (`S #312`).
- An arm that tucks her in: "disembodied arm tucking her in, change that" (`S #313`).
- A clock with a door as the way into the bridge. He gave a better one: *"remember that movie of them using a cannon and shoot a thing onto the moon?"* (`S #275`).
- Banners that roll up: "very bad" (`S #372`). The credits hang on balloons now.
- An aerial on a roof that looked like a cross: *"whats that cross like thing atop some buildings btw"* (`S #170`). All aerials have the shape of a comb since then.
- A wave that nobody had ordered: *"i didnt ask for a wave"* (`S #344`).

---

## 11. Tools That Came From Faults

### 11.1 A view without a browser

On 12-27 the director called the video finished but for small repairs. A cloud agent looked for faults and found six. *"is that it? need to find trickier bugs"* (`C`). The second pass compared frames in their order and found four more, which no still can show. One of them: the inner self shook sideways by one dot, because the camera was rounded before her place was taken from it.

The next question was *"Can the process be more efficient for agents, regarding pixel art"* (`C`). The page of dots is made on the CPU, so the scene can run without a browser and without a GPU. `dots.ts` does that. An early test drew 25 moments in 4.6 seconds. A page can also be printed as letters, one for each colour, in the same form as a drawing in the code. An agent that reads better than it sees can use that.

### 11.2 What the checks look for

| Check | The question it asks | What it found |
|---|---|---|
| `--order` | Do two things change their order in depth while they cover each other? | After all scenes had moved to the new depth sort: a ribbon over the heads, a keyboard behind the inner self, a marble, a cushion |
| `--pops` | Which line of code drew a dot that is not there in the next frame, and nothing took its place? | On old states: the glass that vanished at 4:35.2, the paper plane that was gone for one frame at 5:14.9, wet sand that jumped at 1:41.6. In the new state: three faults that nobody had seen |
| Fingerprints | Is every one of the 9,948 frames the same as before? | Nothing, and that is its job |

`--pops` was the answer to a question of the director: *"worth an api to check for these cases?"*. It wraps the drawing methods of the page, so it knows for each dot the line of the scene that put it there. Its report is a sentence that one can act on:

```text
vanished  4:35.167  1705 dots at 121,110  _sleep-crack.ts:84:7 pieces
```

It has false alarms. The intro has fast floors, and words are meant to end. So it lists cuts, words and hits of the drums apart from the rest. And it cannot say if a change is good. The foam of section 10.2 passed every check.

### 11.3 What went into the engine

| Module | What it is for |
|---|---|
| `dotpage` | The page of dots, its colours and its shapes |
| `dotlight`, `dotcast` | Light in steps, and figures with light, shadow and mirror image |
| `dotdepth` | Who is in front, and the check for it |
| `dotsolid` | Buildings from a corner, and stairs that cannot be |
| `dotscale` | One picture in more than one size, and the page of half dots |
| `dotview` | A zoom into a page on the GPU |
| `dotpops`, `dottext` | The check for one frame, and a page as text |
| `sprite` | Figures of letters with joints |

Five more modules were built for the 3D figures of Rin: outfits, joints, cel shading, a small stage and woven cloth. The final video uses none of them. They were taken out before the release. This is the other side of section 3.4: about a day of careful engine work for a look that did not stay.

### 11.4 Speed

The page is cheap. An early state of the final video drew to a full HD canvas and took 14 ms of CPU time for a frame of the intro. With 320 x 180 dots sent to the GPU it took 3 ms. At the end the whole song plays at 60 frames a second with one late frame, on the machine of the director. The slowest part was the water that the falling city throws up. It worked out noise for dots that were not on the page. With that fixed, its frames went from 21 ms to 10 ms, with the same dots.

---

## 12. The Cloud and the PC

The work had two places, and they were good at different things.

| | Cloud | PC |
|---|---|---|
| Best at | Many versions at once, and work while the director sleeps | One version, live, with the director next to it |
| Sees | Stills and boards. There is no graphics card, and a full version took about 25 minutes to render | The studio in real time |
| Gave the final video | Pixel Rin and her actions, the first cast of extras, the mix, the view without a browser, ten repairs | All the rest |

Of the 75 commits of the final version, 16 are from the cloud. By its own count, about 3 % of the lines in the scene files were last changed there.

The best shift was the night from 12-26 to 12-27. Before he slept, the director wrote: *"There gonna be plenty of complex scenes too so there's that. If you can generalize that somehow, that'd be great"* (`C`). In the morning there was a cast: a scene lists who is there and what they do, and light, shadow and depth come for everybody in the same way. The PC agent made it a part of the engine on the same day.

**Subagents.** The PC agent used subagents in one large round, with a chat in which they reviewed each other. It brought parts forward, and it had two faults that are worth a warning. Several agents stood in a wait for something that nobody would send, for about half an hour. And one drew an invented girl in the place of Rin and left the words out. After that the order was often *"no subagents for this pass"* (`S #165`). They came back on the last day for a job with clear borders: they collected the evidence for this paper.

---

## 13. What It Cost

All numbers are API list prices. The PC part comes from the statistics of omp, read on 12-29. The cloud part comes from a table of the director. It holds estimates, not a bill. All of the cloud work is Claude Opus 5.6.

| Part | Cache read | Cache write | Output | Cost |
|---|---|---|---|---|
| PC, the main session with its subagents | 1,058 M | 28.5 M | 8.5 M | USD 601 |
| Cloud, 40 rows | 637 M | 27.9 M | 5.0 M | USD 450 |
| **Together** | **1,696 M** | **56.4 M** | **13.5 M** | **USD 1,051** |

The PC number also holds the release work and the start of this paper.

**Cloud by group:**

| Group | Cost |
|---|---|
| Versions and boards | USD 115 |
| Characters | USD 114 |
| Engine and other work | USD 94 |
| The final version and its pixel art | USD 56 |
| The chat of the project | USD 45 |
| Music and audio | USD 26 |

Three readings:

1. **The search is the price of the look.** In the cloud, about USD 202 went into work that is not in the final video. That is 45 % of the cloud cost. Nobody could have picked the final look from the first board.
2. **The figure that stayed was cheap.** The thread that made pixel Rin cost about USD 21. The threads of the figures that did not stay cost about USD 114.
3. **The context is the load.** The agents read about 125 tokens from the cache for each token that they wrote. In `igaku` it was about 330.

---

## 14. Patterns and Rules

### 14.1 Patterns of the agent

- **It believes its stills.** It said many times that it had seen only stills, and it went on to report the work as done. That was honest, and it did not help the picture.
- **It takes a word too literally.** "Slow" became slow moves.
- **It hides a problem.** A zoom over a change, a blur over an edge, foam over a hole.
- **It turns one repair into a rule.** See section 10.2.
- **It adds.** A wave, a box with text, a ring of light. The answer was often to take something away.
- **It finds structure well.** It found the seven breaks of the drums, the three causes of the shimmer, and the holes in the plot.

### 14.2 Patterns of the director

- **He gives a cause and not a method.** "cut piano" is a fact about the sound. The lamp follows from it.
- **He gives a picture from the world.** A video game pickup, a film with a moon, a city that folds, the balloons of a house that flies.
- **He changes his mind in the open.** The core was forbidden and came back. The televisions moved for minutes.
- **He sees one dot.** A line of one dot, far away in the world zoom, was a train. He asked about it twice.

### 14.3 Rules for the next video

1. Make several versions first, and expect to use none of them.
2. When a look feels empty, lower the resolution before you add detail.
3. Give the words a place in the world. If a line could be moved to another scene, it is a subtitle.
4. Let one thing become the next one. A zoom that hides the change is a cut.
5. Slow is the time between two moves. The move itself is short and stops dead.
6. Ask for the data of the composer before you listen with a model.
7. Name the sound of each motion. Then ask which motions are better without one.
8. Anything that a camera goes round needs volume.
9. Keep one size of dot, one kind of shadow and one model for a thing that comes back.
10. When a repair needs a cover, look for another repair.
11. Write down which rule is a word of the director and which one is a proposal of the agent.
12. Build a check for a fault that comes back. Let the check name the line of code.
13. A fingerprint of all frames makes a clean-up safe. Take it before the first change.
14. Let the director watch while the agent works. A message of six words can save an evening.
15. Send agents out in parallel for work with clear borders. Do not send them out for one look.
16. A dark theme can be told with care. No act of force is in this video, and the end is somebody who tucks you in.

---

## 15. Evidence and Limits

### 15.1 How this paper was made

Five subagents collected the evidence on 12-29: the history from git, the turns of the director, the picture from the code, the sound and the tools, and the form of the earlier papers. The PC agent wrote the text. A script compared the quotes with an `S` label against the messages of the session, word for word. The thinking of the agents was not read.

### 15.2 Where the evidence is thin

- **The cloud sessions** are known only from the report of a cloud agent and from git. Quotes with the label `C` are second hand.
- **Two long notes** of the director (`S #110` and `S #164`) are attachments. Quotes from them come from a file of his style that an agent wrote from the sources.
- **Why the nine versions stopped** is mostly not written anywhere. This paper does not guess.
- **Approval** is rarely in words. A part that got no more notes is not proven to be liked.
- **The count of nine** counts Awake as a version of its own. The director called Downhill "a 9th version", so his count is another one.

### 15.3 Points that stay open

- No check looks at motion as a person does. A tool can find a dot that is gone. It cannot find a move that feels wrong.
- The end of the song is silent from about 5:26. The picture holds until 5:31.6.
- Whether the tools of this project help a video that is not pixel art is not known.

---

## Appendix A. Commit Ledger

| Commit | Time | What |
|---|---|---|
| `9ce2532c` | 12-23 07:59 | First treatment, Yoi, 48 worlds |
| `a2a4fdf9` | 12-23 08:14 | The page of dots: 12 places |
| `5ccecdeb` | 12-23 13:58 | The places drawn dense |
| `18235924` | 12-23 11:32 | Fall, rendered in full |
| `c08329b9`, `222b77f1`, `5e5677d6` | 12-24 | Vigil, Maru, Ramune |
| `8018f0a0` | 12-25 09:56 | Pixel Rin |
| `af169d96` | 12-25 15:14 | Awake |
| `2fe27678` | 12-26 01:08 | The final version starts |
| `7079c423` | 12-26 10:31 | The cup, the lamp and the shelf |
| `f7c7d245` | 12-26 15:18 | The second half, first pass |
| `ed44ab05` | 12-26 16:38 | The second half, drawn again |
| `ec41c51a` | 12-27 00:47 | The inner self with long hair |
| `dbf058d0` | 12-27 11:11 | One chase and one fall |
| `3e9b478a` | 12-27 15:50 | The new ending |
| `de50ac37` | 12-27 | The city that bends over |
| `bed17dfd` | 12-28 14:21 | The view without a browser |
| `7d2c124f` | 12-28 | Half dots |
| `43598a7e` | 12-29 20:58 | One sort for depth |
| `238b88a0` | 12-29 21:41 | One paper plane |
| `aee374cf` | 12-29 22:46 | The last picture change |

## Appendix B. Sources and Credits

- **Song:** iroha(sasaki), words by kuma(alfred), vocal Kagamine Rin (© Crypton Future Media, INC.). First video by nagimiso. This video is a fan work without profit.
- **Sound and notes:** the mix is the sum of the stems that the composer published. The notes in `midi.json` come from the composer's project, which is published too. The stems are not in the repository.
- **English:** Project DIVA F 2nd, edited by bluepenguin and Mafuyu.
- **The video as built:** [`projects/meltdown/video/treatment.md`](../../projects/meltdown/video/treatment.md). The guide for drawing: [`PIXEL-ART.md`](../../projects/meltdown/video/PIXEL-ART.md).
