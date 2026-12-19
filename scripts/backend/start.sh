#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
agent_token_file="$PROJECT_ROOT/ballshow-agent-service/.state/local.token"
if command -v cygpath >/dev/null; then
    agent_token_file="$(cygpath -w "$agent_token_file")"
fi
export BALLSHOW_AGENT_TOKEN_FILE="${BALLSHOW_AGENT_TOKEN_FILE:-$agent_token_file}"
BACKEND_DIR="$PROJECT_ROOT/ballshow-back/BallShow"
ADMIN_DIR="$BACKEND_DIR/ballshow-admin"
LOG_DIR="$PROJECT_ROOT/logs"
RUNTIME_DIR="$PROJECT_ROOT/tmp/runtime/backend"
MAVEN_REPOSITORY="$PROJECT_ROOT/tmp/runtime/maven-repository"
LOG_FILE="$LOG_DIR/backend.log"
ERR_LOG_FILE="$LOG_DIR/backend.err.log"
PID_FILE="$LOG_DIR/backend.pid"
MVN_SCRIPT="$SCRIPT_DIR/mvn.sh"
START_PS1="$SCRIPT_DIR/start-java.ps1"
REFRESH_RUNTIME_PS1="$SCRIPT_DIR/refresh-runtime-jar.ps1"
JAR_FILE="$ADMIN_DIR/target/ballshow-admin.jar"
RUNTIME_JAR="$RUNTIME_DIR/ballshow-admin.jar"
REID_SERVICE_PORT="${BALLSHOW_REID_PORT:-18000}"
REID_SERVICE_URL="${BALLSHOW_REID_SERVICE_URL:-http://localhost:$REID_SERVICE_PORT}"
ROCKETMQ_NAMESRV="${BALLSHOW_ROCKETMQ_NAMESRV:-127.0.0.1:9876}"
TRADE_TIMEOUT_CONSUMER_ENABLED="${BALLSHOW_TRADE_TIMEOUT_CONSUMER_ENABLED:-false}"

mkdir -p "$LOG_DIR" "$RUNTIME_DIR" "$MAVEN_REPOSITORY"

is_wsl() {
    grep -qi microsoft /proc/version 2>/dev/null
}

find_backend_listen_pid() {
    if is_wsl; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
            | tr -d '\r' \
            | tail -n 1
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti :8080 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk '/:8080/ && /LISTEN/ {print $NF; exit}'
}

start_backend_wsl() {
    local admin_dir_win
    local runtime_jar_win
    local log_dir_win
    local log_file_win
    local err_log_file_win
    local start_ps1_win

    admin_dir_win="$(wslpath -w "$ADMIN_DIR")"
    runtime_jar_win="$(wslpath -w "$RUNTIME_JAR")"
    log_dir_win="$(wslpath -w "$LOG_DIR")"
    log_file_win="$(wslpath -w "$LOG_FILE")"
    err_log_file_win="$(wslpath -w "$ERR_LOG_FILE")"
    start_ps1_win="$(wslpath -w "$START_PS1")"

    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$start_ps1_win" \
        -WorkingDirectory "$admin_dir_win" \
        -JarPath "$runtime_jar_win" \
        -LogDirectory "$log_dir_win" \
        -ReidServiceUrl "$REID_SERVICE_URL" \
        -RocketMqNameServer "$ROCKETMQ_NAMESRV" \
        -TradeTimeoutConsumerEnabled "$TRADE_TIMEOUT_CONSUMER_ENABLED" \
        -StdoutPath "$log_file_win" \
        -StderrPath "$err_log_file_win" \
        | tr -d '\r' \
        | tail -n 1
}

refresh_runtime_jar() {
    if is_wsl; then
        local backend_dir_win
        local runtime_jar_win
        local refresh_ps1_win

        backend_dir_win="$(wslpath -w "$BACKEND_DIR")"
        runtime_jar_win="$(wslpath -w "$RUNTIME_JAR")"
        refresh_ps1_win="$(wslpath -w "$REFRESH_RUNTIME_PS1")"

        powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$refresh_ps1_win" \
            -RuntimeJarPath "$runtime_jar_win" \
            -BackendDir "$backend_dir_win" \
            | tr -d '\r'
        return
    fi

    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$REFRESH_RUNTIME_PS1" \
        -RuntimeJarPath "$RUNTIME_JAR" \
        -BackendDir "$BACKEND_DIR"
}

if [ ! -f "$MVN_SCRIPT" ]; then
    echo "[ERROR] Missing Maven helper script: $MVN_SCRIPT"
    exit 1
fi

if [ ! -f "$START_PS1" ]; then
    echo "[ERROR] Missing PowerShell launcher: $START_PS1"
    exit 1
fi

if [ ! -f "$REFRESH_RUNTIME_PS1" ]; then
    echo "[ERROR] Missing runtime refresh helper: $REFRESH_RUNTIME_PS1"
    exit 1
fi

if [ "${1:-}" = "--restart" ]; then
    if [ ! -f "$RUNTIME_JAR" ]; then
        echo "[ERROR] No existing runtime jar. Use scripts/backend.sh start first."
        exit 1
    fi
    bash "$SCRIPT_DIR/stop.sh"
else
    bash "$SCRIPT_DIR/migrate-local.sh"
fi

EXISTING_PID="$(find_backend_listen_pid || true)"
if [ -n "$EXISTING_PID" ]; then
    echo "[WARN] Backend already listening on port 8080 (PID: $EXISTING_PID)."
    echo "$EXISTING_PID" > "$PID_FILE"
    exit 0
fi

if [ "${1:-}" != "--restart" ]; then
    echo "[INFO] Packaging backend modules..."
    bash "$MVN_SCRIPT" "-Dmaven.repo.local=$MAVEN_REPOSITORY" -pl ballshow-admin -am -DskipTests package >> "$LOG_FILE" 2>&1

    if [ ! -f "$JAR_FILE" ]; then
        echo "[ERROR] Missing runnable jar: $JAR_FILE"
        exit 1
    fi

    cp -f "$JAR_FILE" "$RUNTIME_JAR"
    echo "[INFO] Refreshing runtime jar with latest module artifacts..."
    refresh_runtime_jar >> "$LOG_FILE" 2>&1
    echo "[INFO] Prepared runtime jar: $RUNTIME_JAR"
else
    echo "[INFO] Restarting existing runtime; no build or migration."
fi

if [ "${BACKEND_FOREGROUND:-0}" = "1" ]; then
    echo "[INFO] Starting BallShow backend in foreground..."
    if is_wsl; then
        exec powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(wslpath -w "$START_PS1")" \
            -WorkingDirectory "$(wslpath -w "$ADMIN_DIR")" \
            -JarPath "$(wslpath -w "$RUNTIME_JAR")" \
            -LogDirectory "$(wslpath -w "$LOG_DIR")" \
            -ReidServiceUrl "$REID_SERVICE_URL" \
            -RocketMqNameServer "$ROCKETMQ_NAMESRV" \
            -TradeTimeoutConsumerEnabled "$TRADE_TIMEOUT_CONSUMER_ENABLED"
    fi
    cd "$ADMIN_DIR"
    exec java -DLOG_PATH="$LOG_DIR" -jar "$RUNTIME_JAR" \
        "--ballshow.reid-service-url=$REID_SERVICE_URL" \
        "--reid.api.url=$REID_SERVICE_URL/reid/query" \
        "--pose.api.url=$REID_SERVICE_URL/pose" \
        "--rocketmq.name-server=$ROCKETMQ_NAMESRV" \
        "--trade.timeout.consumer-enabled=$TRADE_TIMEOUT_CONSUMER_ENABLED"
fi

echo "[INFO] Starting BallShow backend..."
echo "[INFO] Log file: $LOG_FILE"
APP_PID=""
if is_wsl; then
    APP_PID="$(start_backend_wsl || true)"
else
    cd "$ADMIN_DIR"
    nohup java -DLOG_PATH="$LOG_DIR" -jar "$RUNTIME_JAR" \
        "--ballshow.reid-service-url=$REID_SERVICE_URL" \
        "--reid.api.url=$REID_SERVICE_URL/reid/query" \
        "--pose.api.url=$REID_SERVICE_URL/pose" \
        "--rocketmq.name-server=$ROCKETMQ_NAMESRV" \
        "--trade.timeout.consumer-enabled=$TRADE_TIMEOUT_CONSUMER_ENABLED" \
        > "$LOG_FILE" 2> "$ERR_LOG_FILE" &
    APP_PID=$!
fi

sleep 20

LISTEN_PID="$(find_backend_listen_pid || true)"
if [ -z "$LISTEN_PID" ]; then
    echo "[ERROR] Backend failed to bind port 8080."
    echo "[ERROR] Check log files: $LOG_FILE , $ERR_LOG_FILE"
    tail -n 120 "$LOG_FILE" || true
    tail -n 120 "$ERR_LOG_FILE" || true
    rm -f "$PID_FILE"
    exit 1
fi

echo "$LISTEN_PID" > "$PID_FILE"

echo "[OK] Backend started (listener PID: $LISTEN_PID, launcher PID: ${APP_PID:-unknown})."
echo "[INFO] URL: http://localhost:8080"
