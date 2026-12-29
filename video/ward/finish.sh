#!/bin/bash
# finish.sh : frames -> footage -> Bloodshot -> artery-ward.mp4. Needs the four rendered shots and the bs-ward container.
set -euo pipefail
cd /projects/artery/scratch; K=bs/target/kit; mkdir -p $K
uv run -q --with numpy --with pillow python ../video/ward/type.py $K
uv run -q --python 3.13 --with numpy python ../video/ward/score.py $K/score.wav
../video/ward/conform.sh mh $K/footage.mp4
cat ../video/ward/cut.blood $K/type.blood > bs/src/examples/flagship/ward.blood
docker exec bs-ward ./scripts/bloodshot verify ward
docker exec bs-ward target/ward --render target/ward-raw.mp4 --shutter-samples 1
ffmpeg -y -v error -i bs/target/ward-raw.mp4 -i $K/score.wav -i bs/target/ward-fx.wav -filter_complex \
  "[1:a][2:a]amix=inputs=2:weights='1 0.8':normalize=0,alimiter=limit=0.80:level=false:latency=1[a]" \
  -map 0:v -map '[a]' -c:v copy -c:a aac -b:a 256k -movflags +faststart ../video/artery-ward.mp4
