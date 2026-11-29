# igaku: treatment v11 ("DR. KIDORI: REGRESSION TO THE MEAN", as built)

120.353 s · 170 BPM on a fixed grid · bar = 1.412 s · beat = 0.353 s · 86 bars · 30 fps, figures and acting on a 24 fps grid · 1920x1080 · 2D print sheet (ink, paper, crimson, rare green) with real 3D at the breaks · seamless loop (frame 0 = last frame, pure ink).

This file describes the video as the scene code builds it on 2026-11-29 (git `0928b3e`). v10 (11-21) set the story and the cast. Every plate was rebuilt after it in review rounds with the human. The plate notes below follow the header comments of the scene files and the times in the code. Bars are 1-counted like the labels of `pve still` and `pve look` ("b45.3" = bar 45, beat 3). The pickup is b1 (0.347 s), so the first full downbeat (1.759 s) is b2.1. In scene code `barAt(a, N - 1)` is bar N.

## The core idea

**Dr. Kidori is an LLM that diagnoses outliers and prescribes regression to the mean. Patient ユ is Kasane Teto, a statistical outlier with crooked red twin drills. Every treatment makes her weirder, not more normal. In chorus 2 she wins a rigged fight against her own average copies, and the Black Box of Dr. Kidori blows up behind her. She does not look.**

The video is a sequence of interfaces that Dr. Kidori uses on her: a bell-curve chart, a checkpoint booth, a classifier, a game lab, a character creator, a news broadcast, a casino wheel, a fighting game, an oscilloscope and an idol shrine. Each interface is a real machine with its own rules, and the song plays it.

The tone has four parts:

1. **Stark 3-ink print.** Pitch-black ink, white paper, crimson. Halftone screens and grungy edges from the print pass (`_print2d.ts`). Surgical green only where the lyric asks for poison or a forced smile.
2. **Deadpan internet satire.** Chat windows, NicoNico danmaku, a live news channel, a flame war, a stock board, a slot of a casino, a fighting game HUD, a TV test card, JPEG damage on the dial-up notes.
3. **Teto as an acting figure.** The engine figure system (`@pve/engine/figure/*`, Teto in `@pve/characters`, reached only through `_cast.ts`) draws her in 2D or on the GPU with cloth, springs, hands and lip-sync. Variants (genes) change her drills, legs and face.
4. **One quiet place.** The pre-chorus red world is slow and sad, so the rest hits harder.

## Hard rules (hold for every frame)

1. **No glitch effects.** No RGB split, no scanline slicing, no invert strobes. JPEG damage is allowed only on the dial-up notes of the song, with `dialUp()` (`@pve/engine/jpeg`).
2. **The kick moves objects, never the whole frame.** No whole-screen kick pumps. No kick squats: the beat goes into head nods, shoulders and spring bounce.
3. **No meta or DAW labels.** No stem names, BPM readouts or timecodes of the tool on screen. Readouts are part of an interface in the story (HP bars, a REW counter, a ticker).
4. **No copied motifs.** Nothing from breaked, god_ish or sardine verbatim (grids, blinking eyes, Droste).
5. **No fades.** A change is a cut, a wipe that is a physical thing (a curtain, an ink shutter, a falling panel) or a continuous move.
6. **One cause for each motion.** A motion reacts to one sound that you can name (a kick, a snare, a hat of the Hh stem, a lyric syllable, an sfx of the human's sheet). Background parts may react to the hats. The main picture does not.
7. **The camera does not move to hide a cut.** Things that arrive in a new shot are already there. A scene change is a physical event: the old picture falls off, breaks into 3D pieces, or a curtain closes.
8. **Seams carry pose, prop and caption.** The last frame of a plate and the first frame of the next show the same pose, the same props and the same text.
9. **Every sung line carries its English.** The lyric strip at the bottom (`STRIP_TOP`) shows Japanese and English. Lines that a plate stages in its own type keep the English near them.
10. **Poses connect.** No pose snaps between two unrelated poses. Feet stay planted unless she steps or jumps. A sliding sole is a fault (`pve rig check`).
11. **3D is a break of expectation.** Most plates are 2D. Real 3D enters at the breaks: the chorus 1 hammer, stamp and moles, the drill flood corridor, the verse 2 roulette, the outro slab and crater.
12. **Text never bleeds through a later fill.** A fill that covers text removes it from the text mask (`_textmask.ts`).

## Look

| Ink | Use |
|---|---|
| Ink (black) | ground of the dark plates, outlines, the Black Box, the lyric strip |
| Paper (white) | light grounds, chart paper, cards, the moon |
| Crimson (`P.red`) | Teto's hair and drills, the red world, alerts, 診, 偽, hits |
| Surgical green (`P.green`) | rare: the taped smile, 猛毒, ｱﾘｶﾞﾄｳ |

- **Print pass.** Each plate draws one Canvas2D sheet. `_print2d.ts` prints it with halftone, grungy ink and a JPEG option. 3D worlds print through the same look (`_rig3d.ts`).
- **Type.** Noto Serif and Sans JP for lyrics and cards. Fusion Pixel 12 px (ja) is the pixel face of every interface.
- **Rates.** Teto, her acting and lip-sync run on the 24 fps grid (`hold(t, 24)`). Crowds run on twos.

## Seams

| Time (s) | From → to | Carrier |
|---|---|---|
| 0.000 | outro → intro | Pure ink without grain. |
| 13.049 | intro → verse 1 | The ANOMALY // ILL lock on ユ！ cuts to the checkpoint booth. |
| 35.637 | verse 1 → pre-chorus | The dive down her drill fills the frame red, the red world opens. |
| 46.931 | pre-chorus → chorus 1 | 診 turns red in place on ユ！ (P(診) = 100%), the hammer line starts. |
| 69.526 | chorus 1 → interlude | `over_drills`: the クチョォ stamp slams onto the pile of drills. At the cut the 3D drills and the stamp drop off the screen and show the character creator behind them. |
| 80.814 | interlude → verse 2 | `_news.ts`: the same ユ！ and pose on both sides. She waves bye-bye, a reporter's mic pops into her hand on the last off-beat, the arm brings it to her chin over the cut. |
| 93.520 | verse 2 → chorus 2 | The TV test card of verse 2 runs NOW LOADING to MATCH FOUND on its last beat. Chorus 2 opens on the same card, and the VS splash wipes in on the first snare. |
| 116.112 | chorus 2 → outro | `over_outro`: on クチョォ a crimson feedback ring closes on the Black Box over one beat and slams into the cut as a flash. The box blows up on b83.1. |

## Plates

### 0 · Intro: the ride down the bell curve (0.000 to 13.049 · b1 to b9) · one shot

- 0.00: pure ink, the loop seam.
- 0.35 ゴッ♭: paper, close on her face. Her eyes open on the first downbeat.
- She stands on the peak of a hill (the mean) and slides down its right slope on her boots, faster and faster. The hill is a pile of cassettes, the normal voices. Cassettes drop on the pile on every kick and send a wave of ink through it. Behind it: chart paper, other distributions, data points. The camera zooms out without a stop.
- The UH and the snare and tom fill (b1.4 to b2): the camera punches in one step a hit on her face.
- Dial-up notes (b3.4, b7.3 to b7.4): the frame reloads as a crushed JPEG and climbs back.
- Until b4 a tracker measures the axis of each drill against the plumb line. On b4 the angle unfolds into a box on each drill. The rising notes of b5 (beats 3 and 4) carry the two boxes into one bracket on her whole figure, from b6. The numbers tick on the hats.
- From b2 a small chat window lists who made the song and the video. From b6 Dr. Kidori speaks again: it confirms the outlier, and from b8 it recommends regression to the mean.
- At b8 the zoom out stops on the whole chart. Every kick after it steps the camera in on her.
- 12.64 ユ！: she is at the foot of the hill, close. Cut to ANOMALY // ILL.

### 1 · Verse 1: checkpoint, regression, into the drill (13.049 to 35.637 · b10 to b25)

- **13.05 ドクター・キドリです / 愛・爆破ッテロ (b10 to b13): a Papers, Please checkpoint booth.** She hands her clinic passport through the window. Each snare reissues her passport photo as another gene variant (TRIM, SAKASA, MARU, KAKU, NISE, COPY, HEIKIN). Dr. Kidori flags discrepancies, slides out the stamp rail and slams DENIED on b13. A citation orders spiral correction. The shutter drops one notch per sixteenth at the end of b13.
- **18.70 簡単になれば: the coil is ironed flat.** Her coil, seen from the side, over the dashed μ axis. Each snare snips its most wobbly loop. A split-flap board steps σ from 3.8 to 0.1. The flaps start 0.1 s early so the new digit lands on the snare.
- **21.36 埋まった マター マター: buried.** Answer cards fall on the kicks and snares. She squats only on real contact with a box. The floor is a visible slab that cracks with each box, rings out in the last 0.4 s, lifts four slabs and leaves dust and chips on the floor until the cut.
- **24.34 ドクター・キドリです / 愛想良いかも: the forced smile.** The bars turn. A green paper smile is taped over her mouth. On b21.3 to b21.4 a sedative dose: rows of green smile stickers fill the monitor wall.
- **29.99 朦朧 / 埋めた / メタ: the dive.** Lyric glyphs arrive as stickers that flip over to kanji. The sticker wall cracks from her drill and falls as one plane into the drill eye. The view dives down the coils of the drill (her GPU drill hands over to the 2D spiral with the same look). Alerts fly out of the eye like paper sheets.
- **35.23 ユ！:** the drill is the whole frame: red.

### 2 · Pre-chorus: the unspooled red world (35.637 to 46.931 · b26 to b33)

- **35.64 何処にも無いから寝ていたら:** a wide crimson world. A giant pale moon, her unspooled red hair strands across the sky, tiny Teto asleep on the dark shore in widening tear rings. The lake mirrors the moon in 14 streaks. Kicks and snares send a ripple down the column. Hats break the dashes.
- **38.46 壊れて泣いてるユメを診たんだよ (b28):** a hard cut to a close-up of her crying in her sleep. The moon cracks one step on each kick and snare.
- **41.28 (b30, b31):** two bursts of five hits raise six SOUND ONLY monoliths. Kicks punch the frame. Snares flash two-frame Mincho cards. On b31 the sky blacks out with cracks and a red shockwave runs from the eye.
- **42.34 次期 / には / 嘘に診えてクルゥ:** a wide vista as she jolts awake. The lyric band moves to the top, outside the camera shake. Ground explosions alternate left and right on the kicks. A giant 見 stands in the sky, the bars turn, 診 slams over it. Tethers shoot to her wrists, ankles and drill tips.
- **46.52 ユ！:** 診 turns red in place: P(診) = 100%.

### 3 · Chorus 1: evolutionary genetics (46.931 to 69.526 · b34 to b49)

The smoothing medicine makes her branch into variants: the genus changes each bar, the sub-variant each beat (`_genes`, `variantAt`).

- **カオが→鈍器 (b34 to b35):** Teto-Donki, her drills are hammer heads. A 3D hammer drives one nail a beat. The camera travels along the plank.
- **偽が→権利 (b36 to b37):** Teto-Nise, the counterfeit, takes the certificate. A 3D stamp approves one 権利書 a beat on a belt. Four red 承認 seals climb the belt on b37.3 and ユ！ cuts them.
- **無くなってほしい煩悩が / ドウヤラ (b38 to b39):** whack-a-mole in 3D. The hammer hits one 煩悩 mole a beat. The eighth hole is empty, and a mole looks out behind the hammer. Hits get focus lines, an ink star, a shock ring and splinters.
- **生き延びてしまったんだ!! (b40 to b41): 3D break.** The camera leaves its track for a new low place on each beat. The moles come back on the orchestral hits, the hammer bounces off one, and on んだ!! they grow and break the cabinet. The lyric bar falls away under her. On the last beat of b41 she drops bottom first, and the fall runs on into the game lab.
- **足が→タガメ (b42 to b45): the game lab** (after Jetpack Joyride). She falls into the lab and sprints. Her legs change each bar: she rides a six-legged spidertron for two bars, then runs on her own legs. Roombas, zappers, 嘘 missiles on the snares. On b45 she climbs a stair, one step per rising sixteenth, runs off the top on ユ！ (63.46), hops and lands.
- **嘘が→動機:** 嘘 coins hit her chest. The coin counter turns from 嘘 to 動機.
- **疑ってほしい本能を (b46 to b47):** she runs at the camera and looks at us. The lab goes away down the corridor behind her. Chase lines run past her and decay over two beats into the flood. b47.3 holds at the worst JPEG and climbs back on beat 4.
- **本心だと思ったんだ!! (b48): 3D break, the drill flood.** The corridor is 3D. Its windows break, and 420 drills gush in tip-first on each beat and pile up. On んだ!! the picture goes into her screaming mouth.
- **クチョォ:** the frame is squashed flat (see the seam).

### 4 · Interlude: Twitch Plays Dr. Kidori (69.526 to 80.814 · b50 to b57) · one static shot

- A multiplayer character creator. Teto stands big on a turntable in the middle. Menus run down both sides (HAIR, FACE, sliders | LEGS, POSE, TOGGLES) like a character select screen. Danmaku runs right to left behind her, with a height chart readout.
- Live cursors (with the human cursor motion of sardine) click the menus. Some take hold of her: a cursor grabs a drill (b50.3), lifts her hand to wave (b52.1), pokes her cheek, drags her left drill on the 8 rising notes (DRILL SIZE), pats her head (b54). She answers each one.
- The JPEG notes stall the chat.
- Wonky notes (b56 to b57): each of 11 notes re-rolls her variants: five cursors click hair, legs, face, pose and a toggle, each note with its own NicoNico comment-art style. Her feet and hip stay planted. With spider legs on, the chorus 1 spidertron steps on the plate.
- ｱﾘｶﾞﾄｳ (76.40): she bows with a cute wave.
- ユ！ (80.46, b57.4): EXPORT. The menus fly off, the edits blend to the default, the camera pushes in to the verse 2 framing, she waves bye-bye and the mic pops into her hand.

### 5 · Verse 2: KIDORI NEWS (80.814 to 93.520 · b58 to b66) · one shot a line

- **80.81 ドクター・キドリです:** a wide field report, waist up. The news is on from the cut. The sound runs backward from b58 to the end of b60: a ◀◀ REW counter runs back over it and ends on ▶ PLAY. On the chords of b58 the paper backdrop rolls up on the bell-curve hills at dusk (dark sky, red sun, toned ranges, the μ survey flag). The crew pushes in slowly.
- **83.62 全部辞めろよ: 速報.** A hard cut to her face and the mic. Each glyph is a cut: a crimson or ink field, the glyph lands at frame height, and one part of the broadcast quits. The ticker stays. The 速報 band shows the English, a word a glyph.
- **85.25 (the echoes):** the satellite delay. Each echo cuts to a late copy of her and knocks one word off the band.
- **85.95 アティチュードが感動物に届く猛毒:** the flame war. She stands small among huge reply cards. The fire runs card to card on the syllables. 届く reaches the tearjerker post. 猛毒 floods the frame surgical green in an L-frame.
- **87.71 損得の得の方ダケ:** the market board fills the frame in perspective with a ▼得▼ ticker. ダ: scissors cut along break-even. ケ: the 損 half falls off, the 得 candles shoot up.
- **89.14 回った: 3D break, the roulette** (`_roulette.ts`). The 得 half of the board falls back flat onto the felt. The stock picture breaks into 20 3D pieces that swing along the orbit of the wheel, which stands there already. Every pocket is 得 (one 損 pocket hides in bone). She sprints against the spin, the giant 得 coin rolls after her without slipping.
- **90.16 割った 割った:** each 割った is an impact frame. The first cracks the frame and the wheel in two, the second in quarters, with red cut faces. Chips fly at the camera. On the second 割った the table opens: she, the coins and the pieces fall, the camera falls after them and they float in the frame.
- **91.41:** her voice is chopped, and the picture repeats its last sixteenth with it.
- **92.11:** CRT off: a white line, a dot, out. **92.29:** a TV test card with the beep. **92.99 (UH):** a lenny takes over the channel. The two snares of the last beat change its face, and a loading bar jumps on them to MATCH FOUND.

### 6 · Chorus 2: Teto wins (93.520 to 116.112 · b67 to b82)

**The versus screen (b67 to b74, 93.52 to 104.8, `_versus.ts`).** A 2D fighting game in the print look, the sequel of the character creator. Dr. Kidori plays the CPU side through the HUD and never shows. The beats follow the human's sfx sheet.

- カオが: the VS splash wipes in on the first snare, VS slams on the second. ROUND 1 on the snare of beat 2, FIGHT!! on its scream. The fighters dash in on the two snares of beat 3. The HP bars sweep in on beat 4.
- 鈍器になっちゃうヨ: two jabs on the snares, four on the sub kicks, a wind-up on the hook and the headbutt K.O. on DROP IT. DROP IT bounces once on the lyric strip and falls off. Hits have a two-frame impact inversion and a hit stop.
- 偽が: the K.O. goes to video review (審議中).
- 権利を取ったんだ: three judge cards flip one a beat, all Dr. Kidori, all 偽. The © 権利 seal lands on the copy's portrait. YOU LOSE rises on the rising note.
- 無くなってほしい煩悩が: ROUND 108 on the same stage. She (Teto-Bonnou) hits one copy a beat (jab, kick, uppercut, flying knee, hook, kick). The combo climbs to 108. The picture breaks into JPEG blocks on b72.3.
- ドウヤラ: the CPU restores the copies from backup. They drop in and close in on her.
- 生き延びてしまった: a montage of close shots, a cut on each of the five eighth-note hits. The copies land a direct hit on her each, her bar goes down to 1 HP.
- 生き延びてしまったんだ!!: she takes the upper hand in four close shots. On b74.2 the four copies crash at her feet (K.O.), on ん she strikes her victory pose: 生存, with a still camera. On beat 4 a cloth curtain closes from both sides on her pose.

**The coil (b75, 104.8 to 107.8).** Ink shuts in four steps on the snare fill onto a flat red line and bursts open on b75.1. 音が→機能になってしまう: an oscilloscope traces her coil as a sum of sines that splits into pairs, then four clean coils, then four green sines (`y = 機能(t)`). The trigger of each sweep comes 0 to 18 ms late at random. Spectrum bars jump on the hats.

**The false idol (107.8 to 110.5).** 人が→偽りに集まる: a crowd of 420 copies walks to the altar of a colossal 偽. Six paper banners drop on the first six kicks and sway as pendulums. Searchlights on the beat. On the rising note (b78.3) the 偽 lifts in four steps, the plaque stays on the plinth. ユ！ on b78.4. Teto stands alone in a 本物 // 孤立 frame.

**The ears (110.5 to 116.1).** 塞がってしまえよ耳: she covers her ears. Shock waves from both sides break on a bubble round her. From 届いてない every second wave is a crimson band. The waves beat with the hats. On クチョォ the waves turn back.

### 7 · Outro: the Black Box blows up (116.112 to 120.353 · b83 to b85)

- 116.11 b83.1: the box blows up. Its panels and pieces blast out of the frame. The pieces of a 3D slab and a crater (in the style of verse 1) stay until they leave the screen.
- 116.46 b83.2: the scream. The smoke burns off, the blast wind whips her drills and skirt and holds while the scream holds. She does not flinch.
- 118.40 (b84.3, second half): the sweep-up. The title lockup (イガク / 重音テト) rises where the box was. She turns to us.
- 118.93 b85.1: the sound ends. The title lands with her peace sign.
- 119.0: an iris closes on her smiling face. Its ink has no grain.
- 119.9: pure ink, no grain, to the end: frame 0.

## Sound casting

The song folder gives the timing: the fixed 170 BPM grid, the lyric syllables, and the onsets and envelopes of the stems (Lyric-Sync `beatsync`). The voice calls (Go!, ユ！) are in `video/assets/calls.json`. The hats of the Hh stem come from `generated/features.hat.json`.

| Plate | Drivers |
|---|---|
| intro | kicks drop cassettes on the pile; the fill punches the camera in; dial-up notes reload the JPEG; ユ！ locks ANOMALY |
| verse 1 | snares reissue the passport photo, snip the coil and land the σ flaps; kicks and snares drop answer cards; syllables flip the dive stickers |
| pre-chorus | kicks and snares ripple the lake and crack the moon; hats break the dashes; the two 5-hit bursts raise the monoliths; kicks fire the ground explosions |
| chorus 1 | beats drive the hammer, the stamp and the moles; orchestral hits bring the moles back; the stair steps on the rising sixteenths; snares fire 嘘 missiles; beats pour the drill flood |
| interlude | cursors act on bars and beats; the 8 rising notes drag the drill; the 11 wonky notes re-roll her variants; ｱﾘｶﾞﾄｳ and ユ！ |
| verse 2 | the reversed bars run the REW counter; glyphs of 全部辞めろよ cut; echoes knock words off; syllables spread the fire; ダ and ケ cut the board; 回った 割った 割った break the wheel; the chop, the CRT, the beep and UH |
| chorus 2 | the human's sfx sheet: snares, sub kicks, the hook and DROP IT in round 1; beats and eighth notes in round 108; hats on the spectrum, the banners' sway and the ear waves; kicks drop the banners |
| outro | b83.1 blast, the scream, the sweep-up, the end of the sound |

## Open items (11-29)

- Frame time 99.2 to 105 s is not measured again since the round 108 rework.
- `pve rig regress`: the approved frames are out of date and wait for the human's approval.
