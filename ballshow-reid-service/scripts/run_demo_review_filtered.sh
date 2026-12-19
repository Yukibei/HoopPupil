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
ANNOTATED_VIDEO=${2:-output/样例demo2_reid_demo_filtered.mp4}
AUDIT_DIR=${3:-output/demo2_filtered_audit}
HIGHLIGHT_DIR=${4:-output/demo2_filtered_highlights}
MATCH_THRESHOLD=${5:-0.74}
MIN_CROP_WIDTH=${6:-40}
MIN_CROP_HEIGHT=${7:-60}
LOG_DIR=logs
LOG_FILE="$LOG_DIR/demo_review_filtered_$(date +%Y%m%d_%H%M%S).log"

mkdir -p "$LOG_DIR"

echo "=== Demo Filtered Review ===" | tee "$LOG_FILE"
echo "PYTHON=$PYTHON_BIN" | tee -a "$LOG_FILE"
echo "VIDEO=$VIDEO" | tee -a "$LOG_FILE"
echo "ANNOTATED_VIDEO=$ANNOTATED_VIDEO" | tee -a "$LOG_FILE"
echo "AUDIT_DIR=$AUDIT_DIR" | tee -a "$LOG_FILE"
echo "HIGHLIGHT_DIR=$HIGHLIGHT_DIR" | tee -a "$LOG_FILE"
echo "MATCH_THRESHOLD=$MATCH_THRESHOLD" | tee -a "$LOG_FILE"

"$PYTHON_BIN" -m app.demo.review \
  --video "$VIDEO" \
  --annotated-video "$ANNOTATED_VIDEO" \
  --audit-dir "$AUDIT_DIR" \
  --highlight-dir "$HIGHLIGHT_DIR" \
  --highlight-limit 3 \
  --highlight-pad-sec 3.0 \
  --classifier-weight output/classifier_weights/best_player_classifier.pth \
  --match-threshold "$MATCH_THRESHOLD" \
  --min-crop-width "$MIN_CROP_WIDTH" \
  --min-crop-height "$MIN_CROP_HEIGHT" \
  --min-box-area 4500 \
  --min-box-height-ratio 0.12 \
  --min-box-width-ratio 0.025 \
  --min-aspect-ratio 0.22 \
  --max-aspect-ratio 1.05 \
  --top-reject-ratio 0.18 \
  --upper-court-bottom-ratio 0.52 \
  --side-margin-ratio 0.06 \
  --side-reject-max-width-ratio 0.08 \
  --register-min-track-age 3 2>&1 | tee -a "$LOG_FILE"

echo "Log saved: $LOG_FILE"
