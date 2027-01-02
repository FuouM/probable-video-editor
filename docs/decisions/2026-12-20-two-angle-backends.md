# Pixel checks use D3D11, review commands use OpenGL (Windows)

## Problem

Chrome on Windows draws through ANGLE. With D3D11, a large shader goes through the FXC compiler, which can be very slow. The raymarch stills of the old project duvet took more than 10 minutes on D3D11 and 13 s on OpenGL (2026-11-19).

## Decision

The commands that compare or measure pixels (`golden`, `determinism`, `render`, `bench` and others) use D3D11. The review commands (`still`, `look`, `probe` and others) use OpenGL. `ANGLE` and `REVIEW_ANGLE` in `packages/cli/src/browser.ts` set this. Commit dda34e20 added the split.

## Alternatives

**D3D11 for everything.** Each review still would equal the final frame. On 2027-01-02, `pve look clips` with no shader cache took 0.5 to 8.4 s longer on D3D11 than on OpenGL in six projects, and no project took minutes. A new raymarch shader can still take minutes, so the split stays for now.

**OpenGL for everything.** Almost all goldens fail on OpenGL (2026-11-21), so they would need a new capture and a new approval. OpenGL also draws slightly other pixels on the first compile of a shader.

## Consequences

- A review still is not proof of the final frame. Most differences are small, but GLSL that the standard leaves undefined can draw another picture. In meltdown at 0:16, `%` of a negative int chose other rooms on OpenGL.
- Before you report a shot with a new shader as done, render one still of it with `PVE_ANGLE=d3d11` and compare.
- The render server serves one backend. A pixel check starts its own Chrome.
