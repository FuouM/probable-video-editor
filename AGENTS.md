# pve: rules for agents

The engine guide and drawing APIs are in [`docs/ENGINE.md`](docs/ENGINE.md). The agent workflow is in [`skills/pve/SKILL.md`](skills/pve/SKILL.md).

## Evidence

- A task is done only when its acceptance command passed and the real engine produced the evidence (PNG, MP4, benchmark record). Never write a surrogate renderer, a copied golden, or a mock that a test accepts.
- Write what you ran in the commit message.
- Every change to `packages/engine` or to the `pdoom_original` scenes must pass `bun run golden`. The rule: max diff 0 for each still. One exception: a still that differs by 1 level in at most 2 pixels renders once more, and the second render must have max diff 0 (the GPU can round a float 1 level apart on a single pixel). A deliberate pixel change needs a new golden set that the human approves after a side-by-side look, in its own commit.
- A new effect (post pass, pipeline stage, drawing helper) and its benchmark entry go in the same commit. Each phase ends with one reference benchmark run in `bench/results.jsonl` (`bun run bench`, or `pve bench --record`). Other runs and render records go to the local `out/bench/results.jsonl`.

## Scope

- pve does no audio analysis. Timing comes from a Lyric-Sync song folder. Never write song files (`user_input/`, `generated/`, `lyricsync/`) from pve code. One exception: `pve swf init` writes the first song folder of a Flash movie (the sound of the SWF, a fixed beat grid, no lyrics). After that, Lyric-Sync owns it.
- `projects/pdoom_original/` keeps the original pdoom timing. Change its formats only, never its times.
- The engine has no project names. Project-only code lives in `projects/<id>/video/`.
- Use the engine first. Before you write a helper (math, easing, random, text, a pass, a shader function, a figure part), run `bun run pve api "<job>"` and import what it finds. `pve check` fails on a new copy of an engine export. Mark code that only looks like one with `// dupe-ok <reason>`. Never add a copy to `video/dupes.baseline` without the human.
- Do not add speculative engine features without a benchmark measurement that asks for them.
- The Flash parser, player and renderers are the package swfkit, https://github.com/FuouM/swfkit (MIT OR Apache-2.0, docs in its `docs/`). pve takes it from GitHub at one commit (`"swfkit": "github:FuouM/swfkit#<sha>"` in `package.json`). A change to swfkit goes into the swfkit repository first. When it is on GitHub, set the new commit in `package.json` and run `bun install`. Never edit `node_modules/swfkit`. swfkit imports nothing from pve (its `test/boundary.test.ts`). Code that does not need pve goes into swfkit: the importer, the sound mix, the oracle capture and the probe (`swfkit/node/*`), the parity page (`swfkit/parity`) and the benchmarks of its modules (`swfkit/bench/*`, wrapped in pve by `packages/engine/src/swf/kit.bench.ts`). pve keeps the project side: the `pve swf` commands, project paths, `swf init`, shots, eject, symbols, the `swf` scene, `SwfShot` and the movie page. The pve CLI drives the browser runs of swfkit (parity, the GPU benchmarks).

## Sources

- The old tree is the worktree `../probable-video-editor` (branch `feat/lyricsync-editor`). Copy files from it with file tools. Do not use `git show`, `git checkout` or `git restore` to put old files into this tree.
- Exception: a file that the agent itself deleted by mistake may come back from git, but only when the human allows it.
- Lyric-Sync is `../Lyric-Sync`. Changes there follow its own `AGENTS.md`.

## Commits and paths

- Commit only when the human asks.
- Commit with `pve commit` only, never with raw `git add`/`git commit`. It stages the files you name and nothing else, so the work of another agent in the same tree stays out. `--files <paths>` commits only your files of the project, `--exclude <paths>` leaves files out, `--patch <file.diff>` commits only your hunks, `--no-project --paths <a>,<b>` commits engine, app, CLI or docs work. Check the list with `--dry` first.
- Never stage these files: `.omp/`, `.pveignore`, `bench/results.jsonl` (unless a reference run is the point of the commit), `*.log`. `.pveignore` lists the local files that `pve gate` and `pve commit` leave out. These files are not "unexpected changes": leave them alone.
- Never write absolute, machine-specific paths (drive letters, home folders) into code, tests, fixtures or docs.
- Never delete code or files that you did not make in this task: move them to `.scratch/`. A file under `out/` goes to the Recycle Bin with `pve clean`, not with `rm`.
- Write logs into `out/` (`pve gate` writes the whole output of each step to `out/gate/<step>.log`). Never redirect output to a file in the repository root.
- A pull request shows every commit of its branch, and GitHub keeps a pull request for good. Never push the working branch for a pull request. `pve publish -p <id> --pr` pushes one squash commit (the tree of HEAD on `origin/main`) to `release/<id>` and opens the pull request from there.

## Token efficiency

- **Render server first:** at the start of a session run `bun run pve serve status`, and `bun run pve serve start` when none runs. With it, the review commands skip the start of Vite and Chrome, and `still`, `look`, `probe`, `motion` and `seam` reuse a warm page of the same clips: a still takes about 1 s instead of 5 s. A source file that is newer than a warm page makes the command boot a new page, so edits always show. It stops by itself after 30 min without a command (`--idle <min>`), and it closes a warm page that no command used for 5 min. `bun run pve serve stop` stops it. It serves one ANGLE backend (the review backend, see "Windows"): a command with another backend starts its own Chrome.
- **Render server and VRAM:** each warm page holds a whole engine in GPU memory, and the pages of a long session can fill the GPU. `pve serve status` prints the GPU memory in use. The main agent may keep its server between tasks. A subagent never starts, uses or stops the server: it runs every command with `PVE_NO_SERVE=1`, so each command starts its own Chrome and frees it when it ends. Stopping the server would also stop the main agent's pages.

Each message turn re-reads the full conversation context from prompt cache (often 100k to 200k tokens per turn). Chain commands and batch tool calls to save turns:

- **Loop seam:** run `bun run pve seam -p <id>`. Never write throwaway Python image diff scripts.
- **Order faults:** when `bun run determinism` fails or a still changes between renders, run `bun run pve order -p <id> <time> ...`. Never write throwaway probe scripts for the page.
- **Black dots and blocks:** when a still shows a black dot or a black block (or only one browser setup shows it), run `bun run pve nan -p <id> <time>` (add `PVE_ANGLE=gl` for ANGLE over OpenGL). It names the draw call and the scene file line that write NaN or Inf. Never bisect a shader with throwaway colour probes before it.
- **Review stills:** run `bun run pve still -p <id> <times...> --sheet <out.png>`. It renders the stills and compiles an annotated contact sheet in one browser run. Read that one image. For images that exist, run `bun run pve sheet a.png@x,y,w,h b.png ... -o <out.png>`. Never write grid scripts with PIL or ffmpeg. A time can be a frame (`f2675`). Review notes: `pve still --note <id>` (one tile per note, cropped to its area). Before and after: `pve still ... --before <folder>` or `pve diff <folderA> <folderB>`. An edit loop: `pve job still ... --sheet <out.png> --watch`. Page `console.log` lines: `--console`. Another video file: `pve frames <video>`.
- **Old code against new code:** run `bun run pve still <times> --base HEAD --pair <out.png>` (pictures), `bun run pve perf <clip> --base HEAD` (speed) or, for a video of dots, `bun run pve dots <range> --prints <file>` and `--against <file>` (every frame). Never copy scene files aside or make a git worktree for this.
- **Short output:** `--quiet` or `PVE_QUIET=1` prints the findings and the last line only. Do not pipe commands into `tail`.
- **Pre-commit checks:** run `bun run pve gate -p <id>`. It runs all workspace typechecks, the project linter and unit tests in parallel in ~7 s. Never run them as separate tool calls. For a quick type check alone: `bun run pve gate --only typecheck`.
- **Commits:** run `bun run pve commit -p <id> -m "<msg>" --paths <a>,<b>`. It runs the gate and commits `projects/<id>/` and the listed paths in one command. Separate the paths with commas, not spaces. Never run separate `git add`, `git commit`, `git status`, `git log` turns.
- **CLI help:** every command accepts `--help` and `-h` (such as `bun run pve look --help` or `bun run pve help look`). Never guess command options.
- **Batch tool calls:** issue independent tool calls (`read`, `grep`, `edit`) in the same turn. Never serialize independent reads across multiple turns.
- **Big files:** write a long file (a doc, a paper) in parts of a few hundred lines, each its own tool call. A rule hook that stops one call then loses one part, not the whole file.
- **Eval cells:** a kernel can restart between calls. Keep each eval cell self-contained (imports and setup in the same cell), and do not keep state between cells.

## Windows

- `bun` in `Bun.spawn` can be a shim with the real `bun.exe` as a child. Stop a process tree with `taskkill /PID <pid> /T /F`.
- Chrome uses two ANGLE backends. The commands that compare or measure pixels (`golden`, `determinism`, `order`, `nan`, `bench`, `perf`, `render`, `rig regress`, `swf parity`) use D3D11, as the goldens and the approved frames do. The review commands (`still`, `look`, `probe`, `motion`, `seam`, `board`, `props`, the other `rig` commands, the render server) use OpenGL (`gl`): D3D11 compiles a large shader in minutes, OpenGL in seconds. `PVE_ANGLE` sets one backend for every command. Persistent profiles (a pool of 8 in `out/cache/chrome-profile`, `-1` to `-7`) keep compiled shaders between runs. A command takes the first free profile and fails at once when all are busy: it never waits. With `PVE_BROWSERS=<n>` at most n commands run at the same time and the others wait. Set `PVE_BUSY=1` when the human uses the computer (one at a time, low priority). A stuck page fails the command after `PVE_READY_TIMEOUT` (boot, default 60 s) or `PVE_FRAME_TIMEOUT` (one frame, default 30 s).
- Firefox is the second browser (`--browser firefox` or `PVE_BROWSER=firefox`, see "Firefox" in `docs/ENGINE.md`). Goldens, approved frames and reference benchmarks come from Chrome only.
- Run a command that can take longer than about a minute (`look`, `render`, `bench`, `perf`, `gate`) as a job: `bun run pve job <command> [args] [--wait]` runs in the background with a hidden console (no windows pop up or steal focus). With `--wait` it blocks until the job ends, prints the log and exits with the job's code in one command. Without `--wait` it returns at once with the job id: block later with `bun run pve wait [id]`. Exit 3 means still running after timeout (default 175 s): call wait again. `--until-file <png>` returns as soon as the output file of the job is written. `bun run pve job list` shows the jobs (state, time, last log line) and `bun run pve job tail [id]` the end of a log. Do not sleep for a fixed time, and do not look for processes by hand.

## UI (studio and player)

- The studio and the player use SoulWindow (`soulwindow` in `package.json`). Import it. Never copy its CSS or components into `app/`.
- Put pve CSS in `app/src/ui/styles/` or `app/site/player.css`, in `@layer app`. Do not write unlayered rules or `!important` to win a specificity fight.
- Take colours from tokens (`--sys-*`, `--sw-*`, `--tl-*`, `--perf-*`). Literal colours live only in `app/src/ui/styles/tokens.css` and in the player's subtitle overlay (it is part of the picture). Canvas code reads tokens with `readTokens()`, at start and in `onTheme()`, never per frame.
- Take sizes from density tokens and z-index from `--z-*`.
- Use the SoulWindow primitive first (`.win-button`, `.group-box`, `.ds-modal-*`, `.daw-chip`, `.daw-tbtn`, `seekBar()`). When Lyric-Sync and pve need the same new part, add it to SoulWindow first, tag a release, then update both apps.

## Docs

- Write docs in STE-flavored English (ASD-STE100 structure rules): short sentences, active voice, no semicolons, one name for one thing.
- `docs/budgets.json` holds the most words of each file that agents load (this file, the skill). `pve gate` fails over a budget. Move details to the command help or to `docs/`, or shorten. Raise a budget only when the human agrees.
- `docs/decisions/` holds the reasons of choices that someone could want to reverse. Read the note before you propose to reverse one. Write a note only for such a choice (`docs/decisions/README.md` has the format).
- No LaTeX and no dollar signs in docs: the doc renderer reads a dollar sign as math. Write money as "USD 134". Write plain quotes, not curly ones. `bun run pve doc lint` checks the changed markdown files.

## Setup

Write exact versions into `package.json`: a repository that installs pve does not see `bun.lock`. Run `bun install`. It gets everything, also the Flash code (swfkit) and the song reader of Lyric-Sync (`lyric-sync/song-folder`, `lyric-sync/formats`), from GitHub at the commits in `package.json`. A change to Lyric-Sync goes into its repository first. When it is on GitHub, set the new commit in `package.json` and run `bun install`.

pve is one package with the name `pve`. Its parts are `pve/engine/*`, `pve/core`, `pve/characters/*`, `pve/cli/*`, `pve/app/*` (see `exports` in `package.json`). Another repository can install it from GitHub (see "Your own videos" in `README.md`). So code in `packages/` and `app/` must keep two roots apart (`pve/core/projects`): `PVE` is the folder of the pve code, and `REPO` is the repository with `projects/` and `out/`. In this repository both are the same folder.

## Commands

`bun run pve help` lists every command, one line each. `bun run pve help <command>` has its arguments, options and details. `bun run pve help <words>` finds a command or an option by its job (`pve help crop an image`). Run it before you write a script for frames, images, timing or checks. The help is the only reference of the commands: do not copy it into this file.

|Job|Commands|
|---|---|
|Read the song and the edit|`outline`, `find`, `at`, `notes`|
|Write a scene|`scene new`, `api`, `kit`, `check`|
|Look at frames|`still`, `look`, `board`, `props`, `rig`, `dots`|
|Images and videos that exist|`sheet` (a grid with a crop for each), `frames`, `diff`|
|Judge motion|`probe`, `motion`, `seam`|
|Find a fault|`diff`, `order`, `nan`, `determinism`|
|Measure|`bench`, `perf`, `live`|
|Long runs|`job`, `wait`, `serve`|
|Finish|`gate`, `commit`, `render`, `verify-export`, `publish`|

Repository scripts:

|Command|Does|
|---|---|
|`bun run typecheck`|Type-check every TypeScript file. A new folder of scripts needs an `include` entry in a `tsconfig`.|
|`bun test`|Run all unit tests.|
|`bun run golden`|Compare the golden stills (see "Evidence"). `-- --capture` writes the files.|
|`bun run determinism`|Check that frame order changes no pixel (`pdoom_original`, or `-- -p <id>`).|
|`bun run bench`|The reference benchmark run. It appends to `bench/results.jsonl`.|
|`bun run site:build`|Build the web player into `out/site/`. See `docs/SITE.md`.|
