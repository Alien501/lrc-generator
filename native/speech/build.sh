#!/bin/sh
# Builds public/speech.wasm, the speech recognition auto-sync runs in the browser. The result is committed, so only
# run this after changing native/speech. Needs rustup (https://rustup.rs); the Rust version comes from rust-toolchain.toml.
set -e
cd "$(dirname "$0")"
# SIMD128 runs in every current browser and makes it several times faster. The remaps keep this machine's paths out.
RUSTFLAGS="-C target-feature=+simd128 --remap-path-prefix=$PWD=. --remap-path-prefix=$HOME=~" \
  cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/speech.wasm ../../public/speech.wasm
ls -l ../../public/speech.wasm
