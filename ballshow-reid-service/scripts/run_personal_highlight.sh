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
PERSON_ID=${2:-}
OUTPUT=${3:-}
LOG_DIR=logs
LOG_FILE="$LOG_DIR/personal_highlight_$(date +%Y%m%d_%H%M%S).log"

mkdir -p "$LOG_DIR"

echo "=== Personal Highlight Run ===" | tee "$LOG_FILE"
echo "PYTHON=$PYTHON_BIN" | tee -a "$LOG_FILE"
echo "VIDEO=$VIDEO" | tee -a "$LOG_FILE"
echo "PERSON_ID=${PERSON_ID:-<list-only>}" | tee -a "$LOG_FILE"

CMD=(
  "$PYTHON_BIN" -m app.demo.highlight.cli
  --video "$VIDEO"
  --classifier-weight output/classifier_weights/best_player_classifier.pth
)

if [[ -n "$PERSON_ID" ]]; then
  CMD+=(--person-id "$PERSON_ID")
fi
if [[ -n "$OUTPUT" ]]; then
  CMD+=(--output "$OUTPUT")
fi

"${CMD[@]}" 2>&1 | tee -a "$LOG_FILE"

echo "Log saved: $LOG_FILE"
