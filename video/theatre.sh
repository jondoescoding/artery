#!/usr/bin/env bash
# Run in an empty output directory with the v0.1.0 artery-pulse.mp4 master.
set -euo pipefail
src=$(dirname "$(realpath "$0")")
test -r artery-pulse.mp4 || { echo 'Missing artery-pulse.mp4' >&2; exit 1; }
export SIZE=50 SAMPLES=2
blender=(uv run --python 3.11 --with bpy==4.3.0 --with 'numpy<2' python "$src/theatre.py")
"${blender[@]}" --blend
"${blender[@]}"
uv run --with numpy==2.5.5 --with pillow==13.0.0 python "$src/theatre_cut.py"
ffmpeg -v error -ss 2.8 -i artery-theatre.mp4 -frames:v 1 -q:v 2 artery-theatre.jpg
