#!/bin/bash
# 恢复门控阈值扫参脚本
# 扫 match_threshold = 0.74 / 0.76 / 0.78 三档，每档跑 pipeline + review 审计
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
MIN_CROP_WIDTH=40
MIN_CROP_HEIGHT=60
THRESHOLDS="0.74 0.76 0.78"

LOG_DIR=logs
SWEEP_LOG="$LOG_DIR/sweep_$(date +%Y%m%d_%H%M%S).log"
mkdir -p "$LOG_DIR"

echo "=== Threshold Sweep ===" | tee "$SWEEP_LOG"
echo "VIDEO=$VIDEO" | tee -a "$SWEEP_LOG"
echo "THRESHOLDS=$THRESHOLDS" | tee -a "$SWEEP_LOG"
echo "MIN_CROP=${MIN_CROP_WIDTH}x${MIN_CROP_HEIGHT}" | tee -a "$SWEEP_LOG"
echo "" | tee -a "$SWEEP_LOG"

for THR in $THRESHOLDS; do
  TAG="thr${THR}"
  OUTPUT="output/sweep_${TAG}.mp4"
  AUDIT_DIR="output/sweep_${TAG}_audit"
  HIGHLIGHT_DIR="output/sweep_${TAG}_highlights"

  echo "--- [$TAG] match_threshold=$THR ---" | tee -a "$SWEEP_LOG"

  # Step 1: pipeline
  "$PYTHON_BIN" -m app.demo.pipeline \
    --video "$VIDEO" \
    --output "$OUTPUT" \
    --match-threshold "$THR" \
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
    --register-min-track-age 3 \
    --classifier-weight output/classifier_weights/best_player_classifier.pth \
    2>&1 | tee -a "$SWEEP_LOG"

  # Step 2: review + audit
  "$PYTHON_BIN" -m app.demo.review \
    --video "$VIDEO" \
    --annotated-video "$OUTPUT" \
    --audit-dir "$AUDIT_DIR" \
    --highlight-dir "$HIGHLIGHT_DIR" \
    --highlight-limit 3 \
    --highlight-pad-sec 3.0 \
    --match-threshold "$THR" \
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
    --register-min-track-age 3 \
    2>&1 | tee -a "$SWEEP_LOG"

  echo "" | tee -a "$SWEEP_LOG"
done

echo "=== Sweep Complete ===" | tee -a "$SWEEP_LOG"
echo "日志输出: $SWEEP_LOG"
echo "请人工复核以下审计目录："
for THR in $THRESHOLDS; do
  echo "  output/sweep_thr${THR}_audit/"
done
