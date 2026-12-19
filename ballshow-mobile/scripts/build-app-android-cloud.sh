#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts"
HBX_SCRIPT_DIR="${SCRIPT_DIR}/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/build-app-android-cloud.log"
CONFIG_FILE="${LOG_DIR}/build-app-android-cloud.json"
STATUS_FILE="${LOG_DIR}/build-app-android-cloud.status.json"
PID_FILE="${LOG_DIR}/build-app-android-cloud.pid"
MANIFEST_FILE="${ROOT_DIR}/manifest.json"
MIN_HBUILDERX_VERSION="4.84.0"
RUNTIME_PLUGIN_IDS=("launcher" "launcher-tools" "amazon-corretto")
SUBMITTED_STATUS_MAX_AGE_SECONDS=10800
SAFE_MODE_DEFAULT="true"
CUSTOM_BASE_DEFAULT="false"
HBUILDERX_NODE_MAX_OLD_SPACE_SIZE="${BALLSHOW_HBUILDERX_NODE_MAX_OLD_SPACE_SIZE:-8192}"

# shellcheck source=/dev/null
source "${HBX_SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}"

configure_hbuilderx_node_memory() {
  local desired_option="--max-old-space-size=${HBUILDERX_NODE_MAX_OLD_SPACE_SIZE}"

  if [[ "${NODE_OPTIONS:-}" != *"--max-old-space-size="* ]]; then
    export NODE_OPTIONS="${NODE_OPTIONS:+${NODE_OPTIONS} }${desired_option}"
  fi

  case ":${WSLENV:-}:" in
    *":NODE_OPTIONS/u:"*) ;;
    *) export WSLENV="NODE_OPTIONS/u${WSLENV:+:${WSLENV}}" ;;
  esac
}

configure_hbuilderx_node_memory

bash "${SCRIPT_DIR}/assert-hbuilderx-home.sh"
bash "${SCRIPT_DIR}/check-uts-mediapipe-deps.sh"
bash "${SCRIPT_DIR}/sync-uni-config.sh"
bash "${SCRIPT_DIR}/clean-app-cloud-resources.sh"

# 当前 uni/vite 依赖链固定在 Vite 5.2.8，会触发 Dart Sass legacy API 告警。
export SASS_SILENCE_DEPRECATIONS="${SASS_SILENCE_DEPRECATIONS:+${SASS_SILENCE_DEPRECATIONS},}legacy-js-api"

PROJECT_NAME="$(basename "${ROOT_DIR}")"
LAST_PACK_OUTPUT=""
LAST_PACK_SUBMITTED=0
LAST_PACK_SUCCEEDED=0

cleanup_runtime_files() {
  rm -f "${PID_FILE}"
}

trap cleanup_runtime_files EXIT

extract_manifest_value() {
  local key="$1"
  local file="$2"
  sed -n 's/.*"'${key}'"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "${file}" | head -n 1
}

run_hbuilderx_cli_capture() {
  "${HBX_CLI_WSL_PATH}" "$@" 2>&1 | tr -d '\r'
}

extract_last_matching_line() {
  local pattern="$1"
  local content="$2"

  printf '%s\n' "${content}" | grep -E "${pattern}" | tail -n 1 || true
}

extract_first_url() {
  local content="$1"

  printf '%s\n' "${content}" | grep -Eo 'https://[^ )]+' | head -n 1 || true
}

extract_cloud_download_url() {
  local content="$1"

  printf '%s\n' "${content}" |
    grep -Eo 'https://app\.liuyingyong\.cn/build/download/[^ )"]+' |
    head -n 1 || true
}

extract_cloud_queue_url() {
  local content="$1"

  printf '%s\n' "${content}" |
    grep -Eo 'https://dev\.dcloud\.net\.cn/pages/common/redirect\?[^ )"]+' |
    head -n 1 || true
}

is_valid_cloud_status_reference() {
  local task_id="$1"
  local queue_position="$2"
  local detail_url="$3"

  if [[ -n "${task_id}" || -n "${queue_position}" ]]; then
    return 0
  fi

  if [[ "${detail_url}" =~ ^https://dev\.dcloud\.net\.cn/pages/common/redirect\? ]]; then
    return 0
  fi

  if [[ "${detail_url}" =~ ^https://app\.liuyingyong\.cn/build/download/ ]]; then
    return 0
  fi

  return 1
}

get_status_file_age_seconds() {
  if [[ ! -f "${STATUS_FILE}" ]]; then
    return 1
  fi

  local now modified_at
  now="$(date +%s)"
  modified_at="$(date -r "${STATUS_FILE}" +%s 2>/dev/null || true)"
  if [[ -z "${modified_at}" ]]; then
    return 1
  fi

  printf '%s\n' "$((now - modified_at))"
}

read_status_json_field() {
  local field="$1"

  if [[ ! -f "${STATUS_FILE}" ]]; then
    return 0
  fi

  sed -n 's/.*"'${field}'": "\([^"]*\)".*/\1/p' "${STATUS_FILE}" | head -n 1
}

short_circuit_if_recent_submission_exists() {
  local age state task_id queue_position eta_minutes detail_url

  if [[ "${BALLSHOW_FORCE_NEW_CLOUD_BUILD:-0}" == "1" ]]; then
    return 0
  fi

  age="$(get_status_file_age_seconds || true)"
  if [[ -z "${age}" || "${age}" -gt "${SUBMITTED_STATUS_MAX_AGE_SECONDS}" ]]; then
    return 0
  fi

  state="$(read_status_json_field "state")"
  if [[ "${state}" != "submitted" ]]; then
    return 0
  fi

  task_id="$(read_status_json_field "taskId")"
  queue_position="$(read_status_json_field "queuePosition")"
  eta_minutes="$(read_status_json_field "etaMinutes")"
  detail_url="$(read_status_json_field "detailUrl")"

  if ! is_valid_cloud_status_reference "${task_id}" "${queue_position}" "${detail_url}"; then
    echo "[build-app-android-cloud] 检测到历史状态文件缺少有效任务标识，忽略旧状态并继续重新提交。" | tee -a "${LOG_FILE}"
    rm -f "${STATUS_FILE}"
    return 0
  fi

  echo "[build-app-android-cloud] 检测到最近 3 小时内已有云打包任务在排队，当前不再重复提交。" | tee -a "${LOG_FILE}"
  if [[ -n "${task_id}" ]]; then
    echo "[build-app-android-cloud] 当前任务 ID：${task_id}" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${queue_position}" ]]; then
    echo "[build-app-android-cloud] 上次记录的队列位置：${queue_position}" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${eta_minutes}" ]]; then
    echo "[build-app-android-cloud] 上次记录的预计等待时间：约 ${eta_minutes} 分钟。" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${detail_url}" ]]; then
    echo "[build-app-android-cloud] 云端详情：${detail_url}" | tee -a "${LOG_FILE}"
  fi
  echo "[build-app-android-cloud] 如果确认要重新提交，请先删除 ${STATUS_FILE}，或设置 BALLSHOW_FORCE_NEW_CLOUD_BUILD=1。" | tee -a "${LOG_FILE}"
  exit 0
}

write_cloud_pack_status_file() {
  local state="$1"
  local queue_position="$2"
  local eta_minutes="$3"
  local task_id="$4"
  local detail_url="$5"
  local updated_at

  updated_at="$(date '+%Y-%m-%d %H:%M:%S')"

  cat > "${STATUS_FILE}" <<EOF
{
  "project": "${PROJECT_NAME}",
  "state": "${state}",
  "queuePosition": "${queue_position}",
  "etaMinutes": "${eta_minutes}",
  "taskId": "${task_id}",
  "detailUrl": "${detail_url}",
  "updatedAt": "${updated_at}"
}
EOF
}

handle_cloud_pack_submission() {
  local output="$1"
  local status_line queue_position eta_minutes detail_url task_id

  status_line="$(extract_last_matching_line '项目 .+ 的打包状态：' "${output}")"
  queue_position="$(printf '%s\n' "${status_line}" | sed -n 's/.*当前打包任务位于队列第 \([0-9]\+\) 位.*/\1/p')"
  eta_minutes="$(printf '%s\n' "${status_line}" | sed -n 's/.*预计 \([0-9]\+\) 分钟内进入打包状态.*/\1/p')"
  detail_url="$(extract_cloud_queue_url "${output}")"
  if [[ -z "${detail_url}" ]]; then
    detail_url="$(extract_cloud_download_url "${output}")"
  fi
  if [[ -z "${detail_url}" ]]; then
    detail_url="$(extract_first_url "${output}")"
  fi
  task_id="$(printf '%s\n' "${detail_url}" | sed -n 's/.*id%3D\([^&]\+\).*/\1/p')"
  if [[ -z "${task_id}" ]]; then
    task_id="$(printf '%s\n' "${detail_url}" | sed -n 's#.*build/download/\([0-9a-fA-F-]\+\).*#\1#p')"
  fi

  write_cloud_pack_status_file "submitted" "${queue_position}" "${eta_minutes}" "${task_id}" "${detail_url}"

  echo "[build-app-android-cloud] 云打包任务已提交，当前处于异步云端队列，不再视为失败。" | tee -a "${LOG_FILE}"
  if [[ -n "${queue_position}" ]]; then
    echo "[build-app-android-cloud] 当前队列位置：${queue_position}" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${eta_minutes}" ]]; then
    echo "[build-app-android-cloud] HBuilderX 估算进入打包时间：约 ${eta_minutes} 分钟。" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${STATUS_FILE}" ]]; then
    echo "[build-app-android-cloud] 状态文件：${STATUS_FILE}" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${detail_url}" ]]; then
    echo "[build-app-android-cloud] 云端详情：${detail_url}" | tee -a "${LOG_FILE}"
  fi
}

handle_cloud_pack_completion() {
  local output="$1"
  local detail_url task_id

  detail_url="$(extract_cloud_download_url "${output}")"
  if [[ -z "${detail_url}" ]]; then
    detail_url="$(extract_first_url "${output}")"
  fi
  task_id="$(printf '%s\n' "${detail_url}" | sed -n 's#.*build/download/\([0-9a-fA-F-]\+\).*#\1#p')"

  write_cloud_pack_status_file "completed" "" "" "${task_id}" "${detail_url}"

  echo "[build-app-android-cloud] 云打包已完成。" | tee -a "${LOG_FILE}"
  if [[ -n "${task_id}" ]]; then
    echo "[build-app-android-cloud] 当前任务 ID：${task_id}" | tee -a "${LOG_FILE}"
  fi
  if [[ -n "${detail_url}" ]]; then
    echo "[build-app-android-cloud] 下载地址：${detail_url}" | tee -a "${LOG_FILE}"
  fi
}

process_pack_output_line() {
  local line="$1"

  LAST_PACK_OUTPUT+="${line}"$'\n'
  printf '%s\n' "${line}" | tee -a "${LOG_FILE}"

  if [[ "${line}" == *"已成功提交到云端"* || "${line}" == *"当前打包任务位于队列第"* || "${line}" == *"正在获取打包状态"* ]]; then
    LAST_PACK_SUBMITTED=1
  fi

  if [[ "${line}" == *"打包成功"* || "${line}" == *"https://app.liuyingyong.cn/build/download/"* ]]; then
    LAST_PACK_SUCCEEDED=1
  fi
}

drain_pack_output_file() {
  local output_file="$1"
  local last_line_number="$2"
  local total_lines line

  if [[ ! -f "${output_file}" ]]; then
    printf '%s\n' "${last_line_number}"
    return 0
  fi

  total_lines="$(wc -l < "${output_file}" 2>/dev/null || printf '0\n')"
  if (( total_lines <= last_line_number )); then
    printf '%s\n' "${last_line_number}"
    return 0
  fi

  while IFS= read -r line; do
    process_pack_output_line "${line}" >&2
  done < <(sed -n "$((last_line_number + 1)),${total_lines}p" "${output_file}")

  printf '%s\n' "${total_lines}"
}

run_hbuilderx_pack_stream() {
  local pack_stream_pid=0
  local pack_output_file=""
  local wait_status=0
  local last_line_number=0

  LAST_PACK_OUTPUT=""
  LAST_PACK_SUBMITTED=0
  LAST_PACK_SUCCEEDED=0

  pack_output_file="$(mktemp "${LOG_DIR}/build-app-android-cloud.runtime.XXXXXX.log")"
  : > "${pack_output_file}"

  (
    "${HBX_CLI_WSL_PATH}" pack --config "${CONFIG_WINDOWS_PATH}" 2>&1 | tr -d '\r'
  ) > "${pack_output_file}" &
  pack_stream_pid=$!

  while kill -0 "${pack_stream_pid}" >/dev/null 2>&1; do
    last_line_number="$(drain_pack_output_file "${pack_output_file}" "${last_line_number}")"
    sleep 2
  done

  set +e
  wait "${pack_stream_pid}"
  wait_status=$?
  set -e

  last_line_number="$(drain_pack_output_file "${pack_output_file}" "${last_line_number}")"
  rm -f "${pack_output_file}"

  if [[ "${LAST_PACK_SUCCEEDED}" -eq 1 ]]; then
    handle_cloud_pack_completion "${LAST_PACK_OUTPUT}"
    return 0
  fi

  if [[ "${LAST_PACK_SUBMITTED}" -eq 1 ]]; then
    handle_cloud_pack_submission "${LAST_PACK_OUTPUT}"
    return 0
  fi

  return "${wait_status}"
}

install_hbuilderx_runtime_plugins() {
  local plugin_id=""

  for plugin_id in "$@"; do
    [[ -n "${plugin_id}" ]] || continue
    bash "${HBX_SCRIPT_DIR}/install-peer-plugin.sh" "${plugin_id}" 2>&1 | tee -a "${LOG_FILE}"
  done
}

wait_for_hbuilderx_user_ready() {
  local attempt output

  for attempt in $(seq 1 20); do
    output="$(run_hbuilderx_cli_capture user info || true)"
    if [[ "${output}" == *"0:user info:OK"* ]]; then
      echo "[build-app-android-cloud] HBuilderX 登录态已就绪：${output%%$'\n'*}" | tee -a "${LOG_FILE}"
      return 0
    fi

    echo "[build-app-android-cloud] 等待 HBuilderX 登录态恢复（第 ${attempt}/20 次）：${output}" | tee -a "${LOG_FILE}"
    sleep 3
  done

  echo "[build-app-android-cloud] HBuilderX 登录态未恢复。" | tee -a "${LOG_FILE}"
  return 1
}

wait_for_hbuilderx_project_ready() {
  local attempt output

  for attempt in $(seq 1 20); do
    output="$(run_hbuilderx_cli_capture project list || true)"
    if [[ "${output}" == *"${PROJECT_NAME}"* && "${output}" == *"0:project list:OK"* ]]; then
      echo "[build-app-android-cloud] HBuilderX 项目索引已就绪：${PROJECT_NAME}" | tee -a "${LOG_FILE}"
      return 0
    fi

    echo "[build-app-android-cloud] 等待 HBuilderX 项目索引恢复（第 ${attempt}/20 次）：${output}" | tee -a "${LOG_FILE}"
    sleep 3
  done

  echo "[build-app-android-cloud] HBuilderX 项目索引未恢复：${PROJECT_NAME}" | tee -a "${LOG_FILE}"
  return 1
}

run_pack_with_retry() {
  local attempt output status missing_plugins_raw
  local -a missing_plugins=()

  for attempt in $(seq 1 3); do
    echo "[build-app-android-cloud] 开始 Android 云打包（第 ${attempt}/3 次）..." | tee -a "${LOG_FILE}"

    set +e
    run_hbuilderx_pack_stream
    status=$?
    set -e

    output="${LAST_PACK_OUTPUT}"

    if [[ "${output}" == *"TypeError:"* || "${output}" == *"ReferenceError:"* || "${output}" == *"SyntaxError:"* || "${output}" == *"[ballshow-app-safe-pack] makeapp failed:"* ]]; then
      echo "[build-app-android-cloud] 云打包插件执行失败，停止重试。" | tee -a "${LOG_FILE}"
      return 1
    fi

    if [[ "${output}" == *"user not login"* ]]; then
      if [[ "${attempt}" -eq 3 ]]; then
        echo "[build-app-android-cloud] HBuilderX 登录态在 3 次尝试后仍未完成同步。" | tee -a "${LOG_FILE}"
        return 1
      fi

      echo "[build-app-android-cloud] HBuilderX 账号已缓存但登录态尚未完全同步，等待后重试..." | tee -a "${LOG_FILE}"
      sleep 8
      wait_for_hbuilderx_user_ready || true
      wait_for_hbuilderx_project_ready || true
      continue
    fi

    if [[ "${LAST_PACK_SUBMITTED}" -eq 1 ]]; then
      return 0
    fi

    if [[ "${output}" == *"正在下载依赖插件，请稍后重试"* ]]; then
      if [[ "${attempt}" -eq 3 ]]; then
        echo "[build-app-android-cloud] HBuilderX 仍在下载云打包依赖插件，3 次重试后仍未完成。" | tee -a "${LOG_FILE}"
        return 1
      fi

      echo "[build-app-android-cloud] HBuilderX 正在后台下载云打包依赖插件，等待后自动重试..." | tee -a "${LOG_FILE}"
      sleep 20
      wait_for_hbuilderx_user_ready || true
      wait_for_hbuilderx_project_ready || true
      continue
    fi

    missing_plugins_raw="$(
      printf '%s\n' "${output}" |
        sed -n 's/.*依赖插件【\([^】]\+\)】.*/\1/p' |
        sort -u
    )"
    if [[ -n "${missing_plugins_raw}" ]]; then
      mapfile -t missing_plugins <<<"${missing_plugins_raw}"
      echo "[build-app-android-cloud] 检测到缺失运行时插件：${missing_plugins[*]}" | tee -a "${LOG_FILE}"
      install_hbuilderx_runtime_plugins "${missing_plugins[@]}"
      echo "[build-app-android-cloud] 已补齐缺失插件，准备重启 HBuilderX 后重试。" | tee -a "${LOG_FILE}"
      "${HBX_CLI_WSL_PATH}" app quit >> "${LOG_FILE}" 2>&1 || true
      sleep 2
      "${HBX_CLI_WSL_PATH}" open >> "${LOG_FILE}" 2>&1 || true
      wait_for_hbuilderx_user_ready || true
      "${HBX_CLI_WSL_PATH}" project open --path "${PROJECT_WINDOWS_PATH}" >> "${LOG_FILE}" 2>&1 || true
      wait_for_hbuilderx_project_ready || true
      sleep 3
      continue
    fi

    if [[ "${status}" -eq 0 ]]; then
      return 0
    fi

    echo "[build-app-android-cloud] 云打包命令返回非零退出码：${status}" | tee -a "${LOG_FILE}"
    return "${status}"
  done

  return 1
}

echo "$$" > "${PID_FILE}"
short_circuit_if_recent_submission_exists

if [[ ! -f "${MANIFEST_FILE}" ]]; then
  echo "未找到 manifest.json，无法生成 Android 云打包配置。" >&2
  exit 1
fi

PACKAGE_NAME="$(extract_manifest_value 'packagename' "${MANIFEST_FILE}")"
CERT_ALIAS="$(extract_manifest_value 'aliasname' "${MANIFEST_FILE}")"
CERT_PASSWORD="$(extract_manifest_value 'password' "${MANIFEST_FILE}")"
KEYSTORE_RELATIVE_PATH="$(extract_manifest_value 'keystore' "${MANIFEST_FILE}")"
KEYSTORE_ABSOLUTE_PATH="${ROOT_DIR}/${KEYSTORE_RELATIVE_PATH}"

if [[ -z "${PACKAGE_NAME}" || -z "${CERT_ALIAS}" || -z "${CERT_PASSWORD}" || -z "${KEYSTORE_RELATIVE_PATH}" ]]; then
  echo "manifest.json 中缺少 Android 云打包所需字段。" >&2
  exit 1
fi

if [[ ! -f "${KEYSTORE_ABSOLUTE_PATH}" ]]; then
  echo "未找到 Android 签名文件：${KEYSTORE_ABSOLUTE_PATH}" >&2
  exit 1
fi

HBX_CLI_WINDOWS_PATH="$(resolve_hbuilderx_cli_windows || true)"
if [[ -z "${HBX_CLI_WINDOWS_PATH}" ]]; then
  echo "未找到 HBuilderX cli.exe，无法执行 Android 云打包。" >&2
  exit 1
fi

HBX_ABOUT_PACKAGE_WSL="$(read_hbuilderx_about_package_wsl "${HBX_CLI_WINDOWS_PATH}")"
if [[ ! -f "${HBX_ABOUT_PACKAGE_WSL}" ]]; then
  echo "未找到 HBuilderX about/package.json，无法校验版本：${HBX_ABOUT_PACKAGE_WSL}" >&2
  exit 1
fi

HBX_CURRENT_VERSION="$(read_json_string_value "${HBX_ABOUT_PACKAGE_WSL}" "version" || true)"
if [[ -z "${HBX_CURRENT_VERSION}" ]]; then
  echo "未解析到 HBuilderX 当前版本，无法执行 Android 云打包。" >&2
  exit 1
fi

HBX_CLI_WSL_PATH="$(to_wsl_path "${HBX_CLI_WINDOWS_PATH}")"
if prepend_hbuilderx_node_to_path "${HBX_CLI_WINDOWS_PATH}"; then
  HBX_NODE_WINDOWS_PATH="$(get_windows_node_first_path || true)"
else
  HBX_NODE_WINDOWS_PATH=""
fi
PROJECT_WINDOWS_PATH="$(to_windows_path "${ROOT_DIR}")"
KEYSTORE_WINDOWS_PATH="$(to_windows_path "${KEYSTORE_ABSOLUTE_PATH}")"
CONFIG_WINDOWS_PATH="$(to_windows_path "${CONFIG_FILE}")"
PROJECT_WINDOWS_JSON_PATH="$(normalize_windows_json_path "${PROJECT_WINDOWS_PATH}")"
KEYSTORE_WINDOWS_JSON_PATH="$(normalize_windows_json_path "${KEYSTORE_WINDOWS_PATH}")"
CUSTOM_BASE_ENABLED="${BALLSHOW_APP_CUSTOM_BASE:-${CUSTOM_BASE_DEFAULT}}"
SAFE_MODE_ENABLED="${BALLSHOW_APP_SAFE_MODE:-${SAFE_MODE_DEFAULT}}"

if [[ "${CUSTOM_BASE_ENABLED}" == "true" ]]; then
  SAFE_MODE_ENABLED="false"
fi

cat > "${CONFIG_FILE}" <<EOF
{
  "project": "${PROJECT_WINDOWS_JSON_PATH}",
  "platform": "android",
  "iscustom": ${CUSTOM_BASE_ENABLED},
  "safemode": ${SAFE_MODE_ENABLED},
  "android": {
    "packagename": "${PACKAGE_NAME}",
    "androidpacktype": "0",
    "certalias": "${CERT_ALIAS}",
    "certfile": "${KEYSTORE_WINDOWS_JSON_PATH}",
    "certpassword": "${CERT_PASSWORD}",
    "storepassword": "${CERT_PASSWORD}",
    "channels": ""
  },
  "isconfusion": false,
  "splashads": false,
  "rpads": false,
  "pushads": false,
  "exchange": false
}
EOF

echo "[build-app-android-cloud] 使用 HBuilderX CLI：${HBX_CLI_WINDOWS_PATH}" | tee "${LOG_FILE}"
echo "[build-app-android-cloud] 当前 HBuilderX 版本：${HBX_CURRENT_VERSION}" | tee -a "${LOG_FILE}"
if [[ -n "${HBX_NODE_WINDOWS_PATH}" ]]; then
  echo "[build-app-android-cloud] Windows Node 探测优先项：${HBX_NODE_WINDOWS_PATH}" | tee -a "${LOG_FILE}"
else
  echo "[build-app-android-cloud] 警告：未能在 Windows PATH 中探测到 node。" | tee -a "${LOG_FILE}"
fi
echo "[build-app-android-cloud] 项目路径：${PROJECT_WINDOWS_PATH}" | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 包名：${PACKAGE_NAME}" | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 配置文件：${CONFIG_WINDOWS_PATH}" | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 安心打包：${SAFE_MODE_ENABLED}" | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 自定义调试基座：${CUSTOM_BASE_ENABLED}" | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] HBuilderX Node 内存参数：${NODE_OPTIONS}" | tee -a "${LOG_FILE}"

if ! hbuilderx_version_gte "${HBX_CURRENT_VERSION}" "${MIN_HBUILDERX_VERSION}"; then
  echo "[build-app-android-cloud] 当前 HBuilderX 版本低于脚本要求的 ${MIN_HBUILDERX_VERSION}。" | tee -a "${LOG_FILE}"
  echo "[build-app-android-cloud] 已确认 4.76 会在 App 云打包进入原生提交阶段后卡住，请升级到 5.06 或至少 4.84+ 后重试。" | tee -a "${LOG_FILE}"
  exit 1
fi

echo "[build-app-android-cloud] 先校验本地 App 构建产物..." | tee -a "${LOG_FILE}"
bash "${SCRIPT_DIR}/clean-app-cloud-resources.sh" 2>&1 | tee -a "${LOG_FILE}"
bash "${SCRIPT_DIR}/build-app-artifacts.sh" 2>&1 | tee -a "${LOG_FILE}"

echo "[build-app-android-cloud] 检查 app-safe-pack 插件..." | tee -a "${LOG_FILE}"
bash "${HBX_SCRIPT_DIR}/install-app-safe-pack.sh" 2>&1 | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 检查 Android 云打包运行时插件..." | tee -a "${LOG_FILE}"
install_hbuilderx_runtime_plugins "${RUNTIME_PLUGIN_IDS[@]}"
echo "[build-app-android-cloud] 修正 app-safe-pack 与当前 HBuilderX 的兼容问题..." | tee -a "${LOG_FILE}"
bash "${HBX_SCRIPT_DIR}/patch-app-safe-pack.sh" 2>&1 | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 修正 uniapp-extension CLI Node 探测兼容问题..." | tee -a "${LOG_FILE}"
bash "${HBX_SCRIPT_DIR}/patch-uniapp-extension-cli-node.sh" 2>&1 | tee -a "${LOG_FILE}"
echo "[build-app-android-cloud] 尝试退出已打开的 HBuilderX，以便重新加载插件和 PATH..." | tee -a "${LOG_FILE}"
"${HBX_CLI_WSL_PATH}" app quit >> "${LOG_FILE}" 2>&1 || true
sleep 2
stop_hbuilderx_process_tree 2>&1 | tee -a "${LOG_FILE}" || true
echo "[build-app-android-cloud] 尝试启动 HBuilderX 并打开项目..." | tee -a "${LOG_FILE}"

"${HBX_CLI_WSL_PATH}" open >> "${LOG_FILE}" 2>&1 || true
wait_for_hbuilderx_user_ready
"${HBX_CLI_WSL_PATH}" project open --path "${PROJECT_WINDOWS_PATH}" >> "${LOG_FILE}" 2>&1 || true
wait_for_hbuilderx_project_ready
sleep 3

run_pack_with_retry
