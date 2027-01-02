# Pixel checks use D3D11, review commands use OpenGL (Windows)

## Problem

Chrome on Windows draws through ANGLE. With D3D11, ANGLE compiles a large shader in minutes. With OpenGL it takes seconds. An agent looks at many stills in one edit loop, so the compile time decides how fast it can work.

## Decision

The commands that compare or measure pixels (`golden`, `determinism`, `render`, `bench` and others) use D3D11. The review commands (`still`, `look`, `probe` and others) use OpenGL. `ANGLE` and `REVIEW_ANGLE` in `packages/cli/src/browser.ts` set this, and the `review` field of a command selects it. `PVE_ANGLE` sets one backend for every command. Commit dda34e20 added the split.

## Alternatives

**D3D11 for everything.** One backend would make each review still equal to the final frame. The review loop would then wait minutes for each new large shader.

**OpenGL for everything.** The goldens and the approved frames come from D3D11, so all of them would need a new capture and a new approval. OpenGL also draws slightly other pixels on the first compile of a shader than from the shader cache. A check with max diff 0 cannot accept that.

## Consequences

- A review still can differ from the rendered frame by small amounts. Do not compare a review still with a golden.
- A fault can show on one backend only. `PVE_ANGLE=gl` on `pve nan` and a run on D3D11 tell which one.
- The render server serves one backend. A pixel check starts its own Chrome.
