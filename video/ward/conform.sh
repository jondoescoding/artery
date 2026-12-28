#!/bin/bash
# conform.sh <frames root> <out.mp4> : the four Baku shots, graded, on one 30 fps clock. A missing frame repeats the last one.
set -euo pipefail
OUT=$(realpath -m "$2"); cd "$1"
frames() {
  while read -r shot n; do
    last=$(find "$shot" -name '*.png' -size +0 | sort | head -1)
    for ((f = 1; f <= n; f++)); do p=$shot/frame_$(printf %04d "$f").png; if [ -s "$p" ]; then last=$p; else echo "missing $p" >&2; fi; cat "$last"; done
  done <<< $'shot1 252\nshot2 300\nshot3 126\nshot4 150'
}
frames | ffmpeg -y -v error -f image2pipe -framerate 30 -c:v png -i - -vf "scale=1920:1080:flags=lanczos,unsharp=5:5:0.5,eq=contrast=1.06:brightness=0.012:saturation=1.10,vignette=PI/7,noise=alls=5:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset fast -crf 11 -g 1 -bf 0 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$OUT"
