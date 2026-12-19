#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts"
HBX_SCRIPT_DIR="${SCRIPT_DIR}/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
TIMESTAMP="$(date '+%Y%m%d-%H%M%S')"
RAW_LOG_FILE="${LOG_DIR}/android-logcat-${TIMESTAMP}.txt"
FILTERED_LOG_FILE="${LOG_DIR}/live-training-logcat-${TIMESTAMP}.txt"
# awk 使用 ERE，方括号会被当成字符组；这里直接匹配裸文本，避免 `ballshow-mobile`
# 因 `-` 被解释成区间而导致正则编译失败。
KEYWORD_REGEX='LIVE-TRAIN|POSE-BRIDGE-VIEW|NVUE-PROBE-V2|ballshow-mobile|bridge:error|detector:|FATAL EXCEPTION|AndroidRuntime'

# shellcheck source=/dev/null
source "${HBX_SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}"

resolve_adb_windows() {
  local override_windows="${BALLSHOW_ADB_WINDOWS_PATH:-}"
  local candidates_windows=(
    'D:\HBuilderX\plugins\launcher-tools\tools\adbs\adb.exe'
    'E:\HBuilderX\plugins\launcher-tools\tools\adbs\adb.exe'
    'C:\HBuilderX\plugins\launcher-tools\tools\adbs\adb.exe'
    'C:\Program Files\HBuilderX\plugins\launcher-tools\tools\adbs\adb.exe'
  )
  local candidate_windows=""
  local candidate_wsl=""

  if [[ -n "${override_windows}" ]]; then
    candidate_wsl="$(to_wsl_path "${override_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${override_windows}"
      return 0
    fi
  fi

  for candidate_windows in "${candidates_windows[@]}"; do
    candidate_wsl="$(to_wsl_path "${candidate_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${candidate_windows}"
      return 0
    fi
  done

  return 1
}

resolve_device_serial() {
  local adb_wsl_path="$1"
  local requested_serial="${BALLSHOW_ANDROID_SERIAL:-}"
  local devices_output=""
  local device_count=""

  if [[ -n "${requested_serial}" ]]; then
    printf '%s\n' "${requested_serial}"
    return 0
  fi

  devices_output="$("${adb_wsl_path}" devices | tr -d '\r' | sed -n '2,$p' | awk '$2=="device"{print $1}')"
  device_count="$(printf '%s\n' "${devices_output}" | sed '/^$/d' | wc -l | tr -d ' ')"

  if [[ "${device_count}" == "1" ]]; then
    printf '%s\n' "${devices_output}"
    return 0
  fi

  if [[ "${device_count}" == "0" ]]; then
    echo "未检测到 Android 设备，请先连接手机并开启 USB 调试。" >&2
    return 1
  fi

  echo "检测到多台 Android 设备，请通过 BALLSHOW_ANDROID_SERIAL 指定序列号。" >&2
  "${adb_wsl_path}" devices >&2
  return 1
}

ADB_WINDOWS_PATH="$(resolve_adb_windows || true)"
if [[ -z "${ADB_WINDOWS_PATH}" ]]; then
  echo "未找到 adb.exe，请设置 BALLSHOW_ADB_WINDOWS_PATH 或安装 HBuilderX launcher-tools。" >&2
  exit 1
fi

ADB_WSL_PATH="$(to_wsl_path "${ADB_WINDOWS_PATH}")"
DEVICE_SERIAL="$(resolve_device_serial "${ADB_WSL_PATH}")"
ADB_ARGS=(-s "${DEVICE_SERIAL}")

"${ADB_WSL_PATH}" "${ADB_ARGS[@]}" wait-for-device >/dev/null

if [[ "${BALLSHOW_LOGCAT_CLEAR:-1}" == "1" ]]; then
  "${ADB_WSL_PATH}" "${ADB_ARGS[@]}" logcat -c
fi

: > "${FILTERED_LOG_FILE}"

cat <<EOF
[capture-live-training-log] 已连接设备：${DEVICE_SERIAL}
[capture-live-training-log] adb 路径：${ADB_WINDOWS_PATH}
[capture-live-training-log] 原始日志：${RAW_LOG_FILE}
[capture-live-training-log] 关键日志：${FILTERED_LOG_FILE}
[capture-live-training-log] 现在请在手机上打开互动训练页并复现问题，完成后按 Ctrl+C 停止采集。
EOF

"${ADB_WSL_PATH}" "${ADB_ARGS[@]}" logcat -v time |
  tee "${RAW_LOG_FILE}" |
  awk -v pattern="${KEYWORD_REGEX}" -v file="${FILTERED_LOG_FILE}" '
    $0 ~ pattern {
      print
      print >> file
      fflush()
      fflush(file)
    }
  '
