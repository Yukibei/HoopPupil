#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ "$#" -ge 1 ]; then
  VIDEO="$1"
elif [ -f "$ROOT/output/sample2.mp4" ]; then
  VIDEO="$ROOT/output/sample2.mp4"
elif [ -f "$ROOT/output/sample1.mp4" ]; then
  VIDEO="$ROOT/output/sample1.mp4"
else
  echo "usage: $0 <video-path>" >&2
  exit 1
fi

SERVICE_URL="${SERVICE_URL:-http://127.0.0.1:8000}"
OUTPUT_DIR="${OUTPUT_DIR:-output/api_validation_v2}"
LOG_DIR="${LOG_DIR:-logs/court}"
PLAYER_MODEL="${PLAYER_MODEL:-models/bpdv1.pt}"
COURT_SIDE="${COURT_SIDE:-auto}"
FRAME_INTERVAL="${FRAME_INTERVAL:-5}"
MIN_PLAYER_COUNT="${MIN_PLAYER_COUNT:-8}"

if [ -d "$ROOT/.venv/Scripts" ]; then
  export PATH="$ROOT/.venv/Scripts:$PATH"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

cleanup() {
  bash "$ROOT/scripts/stop_reid_service.sh" 8000 >/dev/null 2>&1 || true
}
trap cleanup EXIT

bash "$ROOT/scripts/stop_reid_service.sh" 8000 >/dev/null 2>&1 || true
bash "$ROOT/scripts/start_reid_service.sh"

"$UV_BIN" run python - "$SERVICE_URL" <<'PY'
import sys
import time
import requests

base_url = sys.argv[1].rstrip("/")
ready_url = f"{base_url}/docs"
last_error = None
for _ in range(60):
    try:
        response = requests.get(ready_url, timeout=5)
        if response.status_code < 500:
            print(f"service_ready={ready_url}")
            raise SystemExit(0)
        last_error = RuntimeError(f"status={response.status_code}")
    except Exception as exc:
        last_error = exc
    time.sleep(2)
raise SystemExit(f"service_not_ready: {last_error}")
PY

invoke_output="$(bash "$ROOT/scripts/run_court_analyze_video.sh" \
  --video "$VIDEO" \
  --service-url "$SERVICE_URL" \
  --api-version v2 \
  --frame-interval "$FRAME_INTERVAL" \
  --court-type indoor \
  --court-side "$COURT_SIDE" \
  --player-model "$PLAYER_MODEL" \
  --disable-scoring \
  --output-dir "$OUTPUT_DIR" \
  --log-dir "$LOG_DIR")"

printf '%s\n' "$invoke_output"
response_path="$(printf '%s\n' "$invoke_output" | awk -F= '/^response=/{print $2}' | tail -n 1 | tr -d '\r')"
if [ -z "$response_path" ]; then
  echo "response path not found in invoke output" >&2
  exit 1
fi

"$UV_BIN" run python - "$response_path" "$MIN_PLAYER_COUNT" <<'PY'
import json
import sys
from pathlib import Path

response_path = Path(sys.argv[1])
min_player_count = int(sys.argv[2])
payload = json.loads(response_path.read_text(encoding="utf-8"))
stats = payload["stats"]
assert stats["player_count"] >= min_player_count, stats
assert stats["unique_player_count"] >= min_player_count, stats
print(f"request_id={payload.get('request_id', '')}")
print(f"player_count={stats['player_count']}")
print(f"unique_player_count={stats['unique_player_count']}")
print(f"team_a_players={stats['team_a_players']}")
print(f"team_b_players={stats['team_b_players']}")
print(f"peak_referee_count={stats['peak_referee_count']}")
PY
