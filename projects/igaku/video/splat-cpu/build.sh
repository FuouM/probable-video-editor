#!/usr/bin/env bash
# Builds splat.wasm from splat.c. Needs clang with the wasm32 target and wasm-ld (tested with 18).
set -euo pipefail
cd "$(dirname "$0")"
clang --target=wasm32 -msimd128 -mbulk-memory -O3 -ffp-contract=fast -fno-math-errno -ffreestanding -nostdlib -fvisibility=hidden \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,-z,stack-size=65536 -o splat.wasm splat.c
