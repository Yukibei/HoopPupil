#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -d "$ROOT/.venv/Scripts" ]; then
  export PATH="$ROOT/.venv/Scripts:$PATH"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

to_native_path() {
  local input="$1"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$input"
    return
  fi
  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "$input"
    return
  fi
  printf '%s' "$input"
}

DATA_FILE="$ROOT/data/datasets/roboflow/basketball-court-detection-2.v19i.yolov8/data.yaml"
MODEL="yolo11n-pose.pt"
EPOCHS="80"
IMGSZ="1280"
BATCH="8"
DEVICE="cpu"
PROJECT="$ROOT/output/court_keypoints"
NAME="train"
FRACTION="1.0"

usage() {
  cat <<'EOF'
Usage:
  bash scripts/train_court_keypoints.sh [options]

Options:
  --data PATH      YOLO pose data.yaml path
  --model NAME     Base pose model, default yolo11n-pose.pt
  --epochs NUM     Training epochs, default 80
  --imgsz NUM      Image size, default 1280
  --batch NUM      Batch size, default 8
  --device VALUE   Device id or cpu, default cpu
  --name VALUE     Output run name, default train
  --fraction NUM   Dataset fraction for smoke/full runs, default 1.0
  --help           Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --data) DATA_FILE="$2"; shift 2 ;;
    --model) MODEL="$2"; shift 2 ;;
    --epochs) EPOCHS="$2"; shift 2 ;;
    --imgsz) IMGSZ="$2"; shift 2 ;;
    --batch) BATCH="$2"; shift 2 ;;
    --device) DEVICE="$2"; shift 2 ;;
    --name) NAME="$2"; shift 2 ;;
    --fraction) FRACTION="$2"; shift 2 ;;
    --help|-h) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

if [ ! -f "$DATA_FILE" ]; then
  echo "Dataset file not found: $DATA_FILE" >&2
  exit 1
fi

DATA_FILE_NATIVE="$(to_native_path "$DATA_FILE")"
PROJECT_NATIVE="$(to_native_path "$PROJECT")"

LOG_DIR="$ROOT/logs/court_keypoints"
mkdir -p "$LOG_DIR" "$PROJECT"
STAMP="$(date +%Y%m%d_%H%M%S)"
LOG_FILE="$LOG_DIR/train_${STAMP}.log"

echo "log=$LOG_FILE"
"$UV_BIN" run yolo pose train \
  model="$MODEL" \
  data="$DATA_FILE_NATIVE" \
  epochs="$EPOCHS" \
  imgsz="$IMGSZ" \
  batch="$BATCH" \
  device="$DEVICE" \
  project="$PROJECT_NATIVE" \
  name="$NAME" \
  fraction="$FRACTION" \
  exist_ok=True 2>&1 | tee "$LOG_FILE"
