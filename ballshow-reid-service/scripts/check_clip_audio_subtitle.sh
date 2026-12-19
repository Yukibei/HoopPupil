#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_ROOT="$(cd "$ROOT/.." && pwd)"
cd "$ROOT"

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"
ballshow_prepare_reid_uv_env "$ROOT"
PYTHON_BIN="$(ballshow_to_uv_path "$BALLSHOW_REID_PYTHON")"

"$BALLSHOW_REID_UV_BIN" run --python "$PYTHON_BIN" python -m py_compile \
  app/clip/audio.py \
  app/clip/frames.py \
  app/clip/music_library.py \
  app/clip/subtitle_asr.py

echo "clip audio/subtitle syntax check passed"

"$BALLSHOW_REID_UV_BIN" run --python "$PYTHON_BIN" python -m unittest discover -s tests -p test_clip_features.py
"$BALLSHOW_REID_UV_BIN" run --python "$PYTHON_BIN" python -m unittest discover -s tests -p test_clip_audio_library.py
"$BALLSHOW_REID_UV_BIN" run --python "$PYTHON_BIN" python -m unittest discover -s tests -p test_clip_subtitle_asr.py

echo "clip audio/subtitle tests passed"
