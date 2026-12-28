#!/bin/bash
# render.sh <file.blend> <frames dir> <first> <last> [session] : resumable, 6 frames at a time
set -u; export PATH=$HOME/.local/bin:$PATH; B=$(realpath "$1"); O=$2; S=${5:-render-$(basename "$1" .blend)}; mkdir -p "$O"; O=$(realpath "$O")
open(){ ba --session "$S" session.open --path "$B" >/dev/null; }
open
for ((a=$3; a<=$4; a+=6)); do
  z=$((a+5 < $4 ? a+5 : $4)); miss=0; for ((f=a; f<=z; f++)); do [ -s "$O/frame_$(printf %04d $f).png" ] || miss=1; done
  [ $miss = 0 ] && continue
  for try in 1 2 3; do ba --session "$S" render.sequence --json "{\"out_dir\":\"$O\",\"frame_start\":$a,\"frame_end\":$z}" | tail -c 300; [ -s "$O/frame_$(printf %04d $z).png" ] && break; open; done
done
ba --session "$S" session.close >/dev/null 2>&1
