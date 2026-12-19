#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if [[ -n "${PYTHON:-}" ]]; then
  PYTHON_BIN="$PYTHON"
elif [[ -x "$REPO_ROOT/.venv/Scripts/python.exe" ]]; then
  PYTHON_BIN="$REPO_ROOT/.venv/Scripts/python.exe"
elif [[ -x "$REPO_ROOT/.venv/bin/python" ]]; then
  PYTHON_BIN="$REPO_ROOT/.venv/bin/python"
else
  PYTHON_BIN="python"
fi

VIDEO=${1:-output/样例demo2.mp4}
OUTPUT=${2:-output/样例demo2_reid_demo_filtered.mp4}
MATCH_THRESHOLD=${3:-0.74}
MIN_CROP_WIDTH=${4:-40}
MIN_CROP_HEIGHT=${5:-60}
LOG_DIR=logs
LOG_FILE="$LOG_DIR/demo_filtered_$(date +%Y%m%d_%H%M%S).log"

mkdir -p "$LOG_DIR"

echo "=== Demo Filtered Run ===" | tee "$LOG_FILE"
echo "PYTHON=$PYTHON_BIN" | tee -a "$LOG_FILE"
echo "VIDEO=$VIDEO" | tee -a "$LOG_FILE"
echo "OUTPUT=$OUTPUT" | tee -a "$LOG_FILE"
echo "MATCH_THRESHOLD=$MATCH_THRESHOLD" | tee -a "$LOG_FILE"
echo "MIN_CROP=${MIN_CROP_WIDTH}x${MIN_CROP_HEIGHT}" | tee -a "$LOG_FILE"

"$PYTHON_BIN" -m app.demo.pipeline \
  --video "$VIDEO" \
  --output "$OUTPUT" \
  --min-box-area 4500 \
  --min-box-height-ratio 0.12 \
  --min-box-width-ratio 0.025 \
  --min-aspect-ratio 0.22 \
  --max-aspect-ratio 1.05 \
  --top-reject-ratio 0.18 \
  --upper-court-bottom-ratio 0.52 \
  --side-margin-ratio 0.06 \
  --side-reject-max-width-ratio 0.08 \
  --register-min-track-age 3 \
  --match-threshold "$MATCH_THRESHOLD" \
  --min-crop-width "$MIN_CROP_WIDTH" \
  --min-crop-height "$MIN_CROP_HEIGHT" \
  --classifier-weight output/classifier_weights/best_player_classifier.pth 2>&1 | tee -a "$LOG_FILE"

echo "日志输出: $LOG_FILE"
