#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts"
LOG_DIR="${ROOT_DIR}/logs"
PID_FILE="${LOG_DIR}/mobile.pid"
START_LOG="${LOG_DIR}/mobile-start.log"
H5_PORT="${BALLSHOW_H5_PORT:-5174}"

mkdir -p "${LOG_DIR}"

usage() {
  cat <<'EOF'
用法：
  bash scripts/mobile.sh start
  bash scripts/mobile.sh stop
  bash scripts/mobile.sh build-h5
  bash scripts/mobile.sh build-app-artifacts
  bash scripts/mobile.sh generate-brand-splash
  bash scripts/mobile.sh build-app-android
  bash scripts/mobile.sh clean-app-cloud-resources
  bash scripts/mobile.sh open-hbuilderx-high-memory
  bash scripts/mobile.sh build-app-custom-base
  bash scripts/mobile.sh build-app-android-repack
  bash scripts/mobile.sh check-uts-mediapipe-deps
  bash scripts/mobile.sh capture-live-training-log
  bash scripts/mobile.sh install-app-safe-pack
  bash scripts/mobile.sh patch-app-safe-pack
  bash scripts/mobile.sh build-wechat
  bash scripts/mobile.sh type-check
  bash scripts/mobile.sh test-ai-live-training
  bash scripts/mobile.sh test-ai-live-training-shell
  bash scripts/mobile.sh test-ai-live-training-app-bridge
  bash scripts/mobile.sh test-ai-pose-training
  bash scripts/mobile.sh test-ai-floating-lobster
  bash scripts/mobile.sh test-mobile-agent-protocol
  bash scripts/mobile.sh test-basketball-home
  bash scripts/mobile.sh test-app-startup-navigation
EOF
}

is_running() {
  if [[ ! -f "${PID_FILE}" ]]; then
    return 1
  fi

  local pid
  pid="$(cat "${PID_FILE}")"

  if [[ -z "${pid}" ]]; then
    return 1
  fi

  kill -0 "${pid}" >/dev/null 2>&1
}

run_script() {
  local script_name="$1"
  shift
  bash "${SCRIPT_DIR}/${script_name}" "$@"
}

stop_windows_h5_port_listener() {
  if ! command -v powershell.exe >/dev/null 2>&1; then
    return 0
  fi

  powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "\
\$connections = Get-NetTCPConnection -LocalPort ${H5_PORT} -State Listen -ErrorAction SilentlyContinue; \
foreach (\$connection in \$connections) { \
  if (\$connection.OwningProcess -gt 0) { \
    cmd.exe /c \"taskkill /PID \$(\$connection.OwningProcess) /T /F\" | Out-Null; \
    Write-Output \"已停止占用 ${H5_PORT} 端口的 H5 预览进程：PID=\$(\$connection.OwningProcess)\"; \
  } \
}" | tr -d '\r' || true
}

start_h5() {
  if is_running; then
    echo "H5 预览已在运行，PID=$(cat "${PID_FILE}")"
    return 0
  fi

  nohup bash "${SCRIPT_DIR}/dev-h5.sh" >> "${START_LOG}" 2>&1 &
  local pid=$!
  echo "${pid}" > "${PID_FILE}"
  sleep 2

  if kill -0 "${pid}" >/dev/null 2>&1; then
    echo "H5 预览已启动，PID=${pid}"
    echo "日志：${START_LOG}"
    return 0
  fi

  rm -f "${PID_FILE}"
  echo "H5 预览启动失败，请查看 ${START_LOG}" >&2
  return 1
}

stop_h5() {
  if ! is_running; then
    rm -f "${PID_FILE}"
    echo "当前没有运行中的 H5 预览。"
    return 0
  fi

  local pid
  pid="$(cat "${PID_FILE}")"
  kill "${pid}" >/dev/null 2>&1 || true
  sleep 2

  if kill -0 "${pid}" >/dev/null 2>&1; then
    kill -9 "${pid}" >/dev/null 2>&1 || true
  fi

  rm -f "${PID_FILE}"
  stop_windows_h5_port_listener
  echo "H5 预览已停止。"
}

ACTION="${1:-}"

case "${ACTION}" in
  start)
    start_h5
    ;;
  stop)
    stop_h5
    ;;
  build-h5)
    run_script build-h5.sh
    ;;
  build-app-artifacts)
    run_script build-app-artifacts.sh
    ;;
  generate-brand-splash)
    run_script generate-brand-splash.sh
    ;;
  build-app-android)
    run_script build-app-android-cloud.sh
    ;;
  clean-app-cloud-resources)
    run_script clean-app-cloud-resources.sh
    ;;
  open-hbuilderx-high-memory)
    run_script open-hbuilderx-high-memory.sh "${@:2}"
    ;;
  build-app-custom-base)
    run_script build-app-android-custom-base.sh
    ;;
  build-app-android-repack)
    run_script build-app-android-repack.sh
    ;;
  check-uts-mediapipe-deps)
    run_script assert-hbuilderx-home.sh
    run_script check-uts-mediapipe-deps.sh
    ;;
  capture-live-training-log)
    run_script capture-live-training-log.sh
    ;;
  install-app-safe-pack)
    run_script hbuilderx/install-app-safe-pack.sh
    ;;
  patch-app-safe-pack)
    run_script hbuilderx/patch-app-safe-pack.sh
    ;;
  build-wechat)
    run_script build-wechat.sh
    ;;
  type-check)
    run_script type-check.sh
    ;;
  test-ai-live-training)
    run_script test-ai-live-training.sh
    ;;
  test-ai-live-training-shell)
    run_script test-ai-live-training-shell.sh
    ;;
  test-ai-live-training-app-bridge)
    run_script test-ai-live-training-app-bridge.sh
    ;;
  test-ai-pose-training)
    run_script test-ai-pose-training.sh
    ;;
  test-ai-floating-lobster)
    run_script test-ai-floating-lobster.sh
    ;;
  test-mobile-agent-protocol)
    run_script test-mobile-agent-protocol.sh
    ;;
  test-basketball-home)
    run_script test-basketball-home.sh
    ;;
  test-app-startup-navigation)
    run_script test-app-startup-navigation.sh
    ;;
  *)
    usage
    exit 1
    ;;
esac
