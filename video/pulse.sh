#!/usr/bin/env bash
# Run from the Bloodshot checkout (12081b8) after studio setup.
set -euo pipefail
src=$(dirname "$(realpath "$0")")
uv run --with numpy==2.5.5 --with pillow==13.0.0 python "$src/pulse.py"
cp "$src/pulse.blood" src/examples/flagship/
./scripts/bloodshot verify pulse
target/pulse --render target/pulse-raw.mp4 --shutter-samples 1
ffmpeg -i target/pulse-raw.mp4 -i target/pulse-fx.wav -i target/icu/monitor.wav \
  -filter_complex "[1:a][2:a]amix=inputs=2:weights='1 1.15':normalize=0,alimiter=limit=0.76:level=false:latency=1[a]" \
  -map 0:v -map '[a]' -c:v copy -c:a aac -b:a 256k -movflags +faststart target/artery-pulse.mp4
ffmpeg -ss 6.1 -i target/artery-pulse.mp4 -frames:v 1 -q:v 2 target/artery-pulse.jpg
