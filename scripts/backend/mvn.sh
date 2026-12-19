#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/ballshow-back/BallShow"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/backend-mvn.log"
SETTINGS_FILE="$PROJECT_ROOT/maven-settings.xml"
# Keep a modest default footprint, but leave enough headroom for package/repackage.
DEFAULT_JVM_HEAP_OPTS="-Xms128m -Xmx512m -Xss512k -XX:MaxMetaspaceSize=256m -XX:+UseSerialGC -Xint -XX:ActiveProcessorCount=1"

mkdir -p "$LOG_DIR"

export MAVEN_OPTS="${MAVEN_OPTS:-$DEFAULT_JVM_HEAP_OPTS}"
export JAVA_TOOL_OPTIONS="${JAVA_TOOL_OPTIONS:-$DEFAULT_JVM_HEAP_OPTS}"

if [ "$#" -eq 0 ]; then
    echo "鐢ㄦ硶: bash scripts/backend/mvn.sh <maven-args...>"
    exit 1
fi

run_wsl_windows_maven() {
    local backend_dir_win
    local settings_file_win
    local mvn_cmd
    local ps_cmd
    local mvn_args

    backend_dir_win="$(wslpath -w "$BACKEND_DIR")"
    settings_file_win="$(wslpath -w "$SETTINGS_FILE")"
    mvn_cmd="mvn"
    if [ -f "$BACKEND_DIR/mvnw.cmd" ]; then
        mvn_cmd=".\mvnw.cmd"
    fi

    mvn_args=""
    if [ -f "$SETTINGS_FILE" ]; then
        mvn_args="-gs $settings_file_win -s $settings_file_win"
    fi
    for arg in "$@"; do
        if [ -n "$mvn_args" ]; then
            mvn_args="$mvn_args "
        fi
        mvn_args="$mvn_args$arg"
    done

    ps_cmd="\$env:MAVEN_OPTS='$MAVEN_OPTS'; \$env:JAVA_TOOL_OPTIONS='$JAVA_TOOL_OPTIONS'; Set-Location '$backend_dir_win'; & $mvn_cmd --% $mvn_args"
    echo "[INFO] 鎵ц Maven 鍛戒护: $mvn_cmd --% $mvn_args" | tee -a "$LOG_FILE"
    powershell.exe -NoProfile -Command "$ps_cmd" 2>&1 | tee -a "$LOG_FILE"
    return ${PIPESTATUS[0]}
}

if grep -qi microsoft /proc/version 2>/dev/null; then
    run_wsl_windows_maven "$@"
    exit $?
fi

cd "$BACKEND_DIR"

if [ -f "./mvnw" ]; then
    MVN_CMD=("./mvnw")
elif command -v mvn >/dev/null 2>&1; then
    MVN_CMD=("mvn")
else
    echo "[ERROR] 鏈壘鍒?mvn 鎴?mvnw"
    exit 1
fi

MVN_SETTINGS=()
if [ -f "$SETTINGS_FILE" ]; then
    MVN_SETTINGS=("-gs" "$SETTINGS_FILE" "-s" "$SETTINGS_FILE")
fi

echo "[INFO] 鎵ц Maven 鍛戒护: ${MVN_CMD[*]} ${MVN_SETTINGS[*]} $*" | tee -a "$LOG_FILE"
"${MVN_CMD[@]}" "${MVN_SETTINGS[@]}" "$@" 2>&1 | tee -a "$LOG_FILE"
