#!/bin/bash

set -euo pipefail

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "[ERROR] ffmpeg 未安装或不在 PATH 中。" >&2
  exit 1
fi

# 用 FFmpeg 合成 5 种风格的 BGM 样本（无需外部音乐文件）
OUT_DIR="$(dirname "$0")/../static/bgm"
mkdir -p "$OUT_DIR"

# upbeat: 快节奏鼓点 + 高频 bass
ffmpeg -y -f lavfi -i "sine=frequency=220:sample_rate=44100:duration=30" \
  -f lavfi -i "sine=frequency=440:sample_rate=44100:duration=30" \
  -filter_complex "[0:a][1:a]amix=inputs=2,atempo=1.3,aecho=0.6:0.3:500:0.3" \
  "$OUT_DIR/upbeat.mp3"

# calm: 低频正弦 + 缓慢回声
ffmpeg -y -f lavfi -i "sine=frequency=261:sample_rate=44100:duration=30" \
  -af "aecho=0.8:0.7:1000:0.3,volume=0.6" \
  "$OUT_DIR/calm.mp3"

# epic: 多层叠加 + 低频震撼
ffmpeg -y -f lavfi -i "sine=frequency=130:sample_rate=44100:duration=30" \
  -f lavfi -i "sine=frequency=196:sample_rate=44100:duration=30" \
  -f lavfi -i "sine=frequency=330:sample_rate=44100:duration=30" \
  -filter_complex "[0:a][1:a][2:a]amix=inputs=3,aecho=0.7:0.5:800:0.4,volume=0.8" \
  "$OUT_DIR/epic.mp3"

# electronic: 高频叠加 + 快速回声
ffmpeg -y -f lavfi -i "sine=frequency=523:sample_rate=44100:duration=30" \
  -f lavfi -i "sine=frequency=784:sample_rate=44100:duration=30" \
  -filter_complex "[0:a][1:a]amix=inputs=2,aecho=0.5:0.3:200:0.4,atempo=1.2" \
  "$OUT_DIR/electronic.mp3"

# hiphop: 中频 + 有节奏的 tremolo
ffmpeg -y -f lavfi -i "sine=frequency=330:sample_rate=44100:duration=30" \
  -af "tremolo=f=4:d=0.7,aecho=0.6:0.4:300:0.3,volume=0.7" \
  "$OUT_DIR/hiphop.mp3"

echo "Done. BGM files generated in $OUT_DIR"