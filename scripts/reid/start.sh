#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/reid.log"
PID_FILE="$LOG_DIR/reid.pid"
CONFIG_FILE="${BALLSHOW_REID_CONFIG:-$REID_DIR/configs/service.example.yml}"
PORT="${BALLSHOW_REID_PORT:-18000}"
LOCAL_FFMPEG_DIR="$PROJECT_ROOT/tmp/runtime"

if [ -x "$LOCAL_FFMPEG_DIR/ffmpeg.exe" ]; then
    export PATH="$LOCAL_FFMPEG_DIR:$PATH"
fi

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

mkdir -p "$LOG_DIR"
cd "$REID_DIR"

find_reid_listen_pid() {
    if ballshow_is_wsl; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort $PORT -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
            | tr -d '\r' \
            | grep -E '^[0-9]+$' \
            | head -n 1
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti ":$PORT" 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk -v port=":$PORT" '$0 ~ port && /LISTEN/ {print $NF; exit}'
}

check_reid_health() {
    if command -v curl >/dev/null 2>&1; then
        curl -fsS --max-time 3 "http://127.0.0.1:$PORT/health" 2>/dev/null \
            | grep -q '"reidReady"'
        return
    fi

    if command -v powershell.exe >/dev/null 2>&1; then
        powershell.exe -NoProfile -Command "\
            try { \
                \$response = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:$PORT/health' -TimeoutSec 3; \
                if (\$response.StatusCode -eq 200 -and \$response.Content -match '\"reidReady\"') { exit 0 } \
            } catch { } \
            exit 1" >/dev/null 2>&1
        return
    fi

    return 1
}

wait_for_reid_ready() {
    local max_attempts="${1:-90}"
    local sleep_seconds="${2:-2}"
    local attempt
    local pid

    for attempt in $(seq 1 "$max_attempts"); do
        pid="$(find_reid_listen_pid || true)"
        if [ -n "$pid" ] && check_reid_health; then
            printf '%s\n' "$pid"
            return 0
        fi
        sleep "$sleep_seconds"
    done

    return 1
}

ballshow_ensure_reid_requirements "$REID_DIR" ultralytics

EXISTING_PID="$(find_reid_listen_pid || true)"
if [ -n "$EXISTING_PID" ]; then
    if check_reid_health; then
        echo "[WARN] ReID service already listening on port $PORT (PID: $EXISTING_PID)."
        echo "$EXISTING_PID" > "$PID_FILE"
        exit 0
    fi
    echo "[ERROR] Port $PORT is occupied by a non-BallShow service (PID: $EXISTING_PID)."
    exit 1
fi

echo "[INFO] Starting ReID service..."
echo "[INFO] Config file: $CONFIG_FILE"
echo "[INFO] Log file: $LOG_FILE"

UV_PYTHON_PATH="$BALLSHOW_REID_PYTHON"
UV_CONFIG_PATH="$CONFIG_FILE"
if ballshow_is_wsl; then
    UV_PYTHON_PATH="$(wslpath -w "$BALLSHOW_REID_PYTHON")"
    UV_CONFIG_PATH="$(wslpath -w "$CONFIG_FILE")"
fi

ballshow_configure_uv_environment
BALLSHOW_REID_CONFIG="$UV_CONFIG_PATH" nohup "$BALLSHOW_REID_UV_BIN" run --python "$UV_PYTHON_PATH" -m uvicorn app.main:app \
    --host 0.0.0.0 --port "$PORT" > "$LOG_FILE" 2>&1 &

BOOT_PID=$!
LISTEN_PID="$(wait_for_reid_ready 90 2 || true)"
if [ -z "$LISTEN_PID" ]; then
    echo "[ERROR] ReID service failed to become ready on port $PORT."
    echo "[ERROR] Check log file: $LOG_FILE"
    if kill -0 "$BOOT_PID" >/dev/null 2>&1; then
        tail -n 80 "$LOG_FILE"
    fi
    rm -f "$PID_FILE"
    exit 1
fi

echo "$LISTEN_PID" > "$PID_FILE"
echo "[OK] ReID service started (listener PID: $LISTEN_PID)."
echo "[INFO] URL: http://localhost:$PORT/health"
