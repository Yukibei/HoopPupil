#!/bin/bash
# ============================================================
# BallShow mobile H5 dev server
# Port: 5174
# Log: logs/mobile.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile.log"
PID_FILE="$LOG_DIR/mobile.pid"
UNI_BIN="$MOBILE_DIR/node_modules/.bin/uni"
STRICT_PORT_ARGS=(--host 0.0.0.0 --port 5174 --strictPort)

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

if [ ! -f "package.json" ]; then
    echo "[ERROR] Missing ballshow-mobile/package.json."
    exit 1
fi

ballshow_sync_node_modules "$MOBILE_DIR" "$LOG_FILE"

if [ ! -x "$UNI_BIN" ]; then
    echo "[ERROR] Missing uni executable: $UNI_BIN"
    exit 1
fi

start_mobile_wsl() {
    local mobile_dir_win
    local log_file_win
    local ps_command

    mobile_dir_win="$(wslpath -w "$MOBILE_DIR")"
    log_file_win="$(wslpath -w "$LOG_FILE")"

    ps_command="\$p = Start-Process -FilePath 'cmd.exe' -WorkingDirectory '$mobile_dir_win' -ArgumentList @('/c','call node_modules\\.bin\\uni.cmd --host 0.0.0.0 --port 5174 --strictPort 2^>^&1') -RedirectStandardOutput '$log_file_win' -WindowStyle Hidden -PassThru; Write-Output \$p.Id; [Environment]::Exit(0)"
    powershell.exe -NoProfile -Command "$ps_command"
}

find_mobile_listen_pids() {
    powershell.exe -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::ASCII; Get-NetTCPConnection -LocalPort 5174 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Sort-Object -Unique | ForEach-Object { [Console]::WriteLine(\$_) }" 2>/dev/null \
        | tr -d '\r' \
        | sed '/^[[:space:]]*$/d'
}

pick_first_pid() {
    local pids="$1"
    printf '%s\n' "$pids" | head -n 1
}

mobile_http_probe() {
    powershell.exe -NoProfile -Command "try { \$r = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:5174/' -TimeoutSec 5; if (\$r.StatusCode -ge 200) { exit 0 } ; exit 1 } catch { exit 1 }" >/dev/null 2>&1
}

kill_mobile_listeners() {
    local pids="$1"
    local pid

    while IFS= read -r pid; do
        if [ -z "$pid" ]; then
            continue
        fi
        powershell.exe -NoProfile -Command "Stop-Process -Id $pid -Force" >/dev/null 2>&1 || true
    done <<< "$pids"
}

wait_for_no_mobile_listener() {
    local attempt

    for attempt in 1 2 3 4 5 6; do
        if [ -z "$(find_mobile_listen_pids || true)" ]; then
            return 0
        fi
        sleep 1
    done

    return 1
}

if [ "${MOBILE_FOREGROUND:-0}" = "1" ]; then
    echo "[INFO] Starting BallShow mobile H5 dev server in foreground..."
    if ballshow_is_wsl; then
        exec cmd.exe /c "cd /d $(wslpath -w "$MOBILE_DIR") && call node_modules\\.bin\\uni.cmd --host 0.0.0.0 --port 5174 --strictPort"
    fi
    exec "$UNI_BIN" "${STRICT_PORT_ARGS[@]}"
fi

echo "[INFO] Starting BallShow mobile H5 dev server..."
echo "[INFO] Log file: $LOG_FILE"

EXISTING_PIDS="$(find_mobile_listen_pids || true)"
if [ -n "$EXISTING_PIDS" ]; then
    if mobile_http_probe; then
        APP_PID="$(pick_first_pid "$EXISTING_PIDS")"
        echo "$APP_PID" > "$PID_FILE"
        echo "[INFO] Mobile dev server is already running (PID: $APP_PID)."
        exit 0
    fi

    echo "[WARN] Found unresponsive mobile dev listeners on 5174: $(printf '%s' "$EXISTING_PIDS" | tr '\n' ' ' | sed 's/[[:space:]]*$//')."
    echo "[WARN] Cleaning stale listeners before restart."
    kill_mobile_listeners "$EXISTING_PIDS"
    if ! wait_for_no_mobile_listener; then
        echo "[ERROR] Stale listeners on 5174 could not be cleared."
        rm -f "$PID_FILE"
        exit 1
    fi
fi

if [ -f "$PID_FILE" ]; then
    rm -f "$PID_FILE"
fi

if ballshow_is_wsl; then
    APP_PID="$(start_mobile_wsl | tr -d '\r' | tail -n 1)"
else
    nohup "$UNI_BIN" "${STRICT_PORT_ARGS[@]}" > "$LOG_FILE" 2>&1 &
    APP_PID=$!
fi

sleep 8

if ! powershell.exe -Command "Get-NetTCPConnection -LocalPort 5174 -State Listen | Out-Null" >/dev/null 2>&1; then
    echo "[ERROR] Mobile dev server failed to bind port 5174."
    echo "[ERROR] Check log file: $LOG_FILE"
    tail -n 80 "$LOG_FILE"
    rm -f "$PID_FILE"
    exit 1
fi

READY=0
for _ in 1 2 3 4 5 6; do
    if mobile_http_probe; then
        READY=1
        break
    fi
    sleep 2
done

if [ "$READY" -ne 1 ]; then
    echo "[WARN] Mobile dev server bound port 5174, but HTTP probe did not respond in time."
    echo "[WARN] Continuing because the port listener is present. Verify with logs if the page still cannot open."
fi

EXISTING_PIDS="$(find_mobile_listen_pids || true)"
APP_PID="$(pick_first_pid "$EXISTING_PIDS")"
if [ -z "$APP_PID" ]; then
    echo "[ERROR] Mobile dev server bound port 5174, but listener PID could not be resolved."
    echo "[ERROR] Check log file: $LOG_FILE"
    rm -f "$PID_FILE"
    exit 1
fi

echo "$APP_PID" > "$PID_FILE"

echo "[OK] Mobile dev server started (PID: $APP_PID)."
echo "[INFO] URL: http://localhost:5174"
