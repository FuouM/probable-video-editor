# pve is one package with two roots

## Problem

The engine, the core, the CLI and the characters were packages with their own names (`@pve/engine` and others). They worked only inside this repository. A person who wanted to keep videos in another repository needed a copy of pve.

## Decision

The root `package.json` has the name `pve` and exports the parts (`pve/engine/*`, `pve/core`, `pve/cli/*`). Another repository installs pve from GitHub with one line. Code keeps two roots apart in `packages/core/src/projects.ts`: `PVE` is the folder of the pve code, and `REPO` is the repository with `projects/` and `out/`. Commit a2327539 made the change.

## Alternatives

**Packages with their own names.** This was the state before. The names resolved only inside this workspace, so another repository could not install them from GitHub.

**A checkout of Lyric-Sync next to pve, with `bun link`.** This was also the state before. An installed pve has no folder next to it, so Lyric-Sync now comes from GitHub at one commit.

## Consequences

- The root `package.json` lists every dependency with an exact version, because a repository that installs pve does not see `bun.lock`.
- Code that mixes up `PVE` and `REPO` works here, where both are the same folder, and fails in another repository. Test such a change in a repository that `pve new` made.
- A change to Lyric-Sync, swfkit or SoulWindow must be on GitHub before pve can use it.
