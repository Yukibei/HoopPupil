#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
TMP_DIR="${ROOT_DIR}/.tmp/hbuilderx-plugin-install"
LOG_FILE="${LOG_DIR}/install-hbuilderx-peer-plugin.log"
PLUGIN_ID="${1:-}"
PLUGIN_PACKAGE="hbuilderx-plugin-${PLUGIN_ID}"
NPM_REGISTRY="https://registry.npmmirror.com"

# shellcheck source=/dev/null
source "${SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}" "${TMP_DIR}"
exec > >(tee -a "${LOG_FILE}") 2>&1

log() {
  echo "[install-peer-plugin] $*"
}

fail() {
  log "错误：$*" >&2
  exit 1
}

resolve_powershell_bin() {
  if command -v powershell.exe >/dev/null 2>&1; then
    printf '%s\n' "powershell.exe"
    return 0
  fi

  if [[ -f "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe" ]]; then
    printf '%s\n' "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe"
    return 0
  fi

  return 1
}

download_file() {
  local url="$1"
  local output_file="$2"
  local powershell_bin=""
  local output_windows=""
  local escaped_output_windows=""

  powershell_bin="$(resolve_powershell_bin || true)"
  if [[ -n "${powershell_bin}" ]]; then
    output_windows="$(to_windows_path "${output_file}")"
    escaped_output_windows="${output_windows//\'/\'\'}"
    if "${powershell_bin}" -NoProfile -NonInteractive -Command \
      "& { \$ErrorActionPreference = 'Stop'; Invoke-WebRequest -UseBasicParsing -Uri '${url}' -OutFile '${escaped_output_windows}' }" \
      >/dev/null; then
      if [[ -s "${output_file}" ]]; then
        return 0
      fi
    fi
  fi

  if command -v curl >/dev/null 2>&1; then
    if curl --connect-timeout 15 --retry 2 --retry-delay 2 -fL "${url}" -o "${output_file}"; then
      return 0
    fi
  fi

  return 1
}

extract_zip_archive() {
  local zip_file="$1"
  local destination_dir="$2"
  local powershell_bin=""
  local zip_windows=""
  local destination_windows=""
  local escaped_zip_windows=""
  local escaped_destination_windows=""

  if command -v unzip >/dev/null 2>&1; then
    unzip -q "${zip_file}" -d "${destination_dir}"
    return 0
  fi

  powershell_bin="$(resolve_powershell_bin || true)"
  [[ -n "${powershell_bin}" ]] || fail "未找到 unzip 或 powershell.exe"

  zip_windows="$(to_windows_path "${zip_file}")"
  destination_windows="$(to_windows_path "${destination_dir}")"
  escaped_zip_windows="${zip_windows//\'/\'\'}"
  escaped_destination_windows="${destination_windows//\'/\'\'}"
  "${powershell_bin}" -NoProfile -NonInteractive -Command \
    "& { \$ErrorActionPreference = 'Stop'; Expand-Archive -LiteralPath '${escaped_zip_windows}' -DestinationPath '${escaped_destination_windows}' -Force }" \
    >/dev/null
}

read_package_json_value() {
  local package_file="$1"
  local key="$2"

  grep -m1 "\"${key}\"" "${package_file}" | sed -E 's/.*: "([^"]+)".*/\1/'
}

read_plugin_identity() {
  local package_file="$1"
  local plugin_identity=""

  plugin_identity="$(read_package_json_value "${package_file}" "id" || true)"
  if [[ -n "${plugin_identity}" ]]; then
    printf '%s\n' "${plugin_identity}"
    return 0
  fi

  read_package_json_value "${package_file}" "name" || true
}

resolve_plugin_content_dir() {
  local extracted_dir="$1"
  local package_json=""

  if [[ -f "${extracted_dir}/package.json" ]]; then
    printf '%s\n' "${extracted_dir}"
    return 0
  fi

  package_json="$(find "${extracted_dir}" -maxdepth 3 -type f -name 'package.json' | head -n1)"
  [[ -n "${package_json}" ]] || return 1

  dirname "${package_json}"
}

resolve_npm_tarball_url() {
  local peer_version="$1"
  local package_version=""

  package_version="$(to_plugin_package_version "${peer_version}")"
  printf '%s/%s/-/%s-%s.tgz\n' \
    "${NPM_REGISTRY}" \
    "${PLUGIN_PACKAGE}" \
    "${PLUGIN_PACKAGE}" \
    "${package_version}"
}

extract_plugin_archive() {
  local archive_file="$1"
  local work_dir="$2"
  local extract_dir="$3"
  local package_dir=""
  local plugin_zip=""

  rm -rf "${extract_dir}"
  mkdir -p "${extract_dir}"

  if [[ "${archive_file}" == *.tgz ]]; then
    command -v tar >/dev/null 2>&1 || return 1
    tar -xzf "${archive_file}" -C "${work_dir}" || return 1
    package_dir="${work_dir}/package"
    [[ -d "${package_dir}" ]] || return 1
    plugin_zip="$(find "${package_dir}" -maxdepth 1 -type f -name '*.zip' | head -n1)"
    [[ -n "${plugin_zip}" ]] || return 1
    extract_zip_archive "${plugin_zip}" "${extract_dir}" || return 1
    return 0
  fi

  extract_zip_archive "${archive_file}" "${extract_dir}"
}

assert_plugin_target() {
  local plugin_root_wsl="$1"
  local plugin_target_wsl="$2"

  if [[ "${plugin_target_wsl}" != "${plugin_root_wsl}/${PLUGIN_ID}" ]]; then
    fail "插件目标路径异常：${plugin_target_wsl}"
  fi
}

main() {
  local cli_windows_path=""
  local hbx_root_windows=""
  local hbx_root_wsl=""
  local about_package_wsl=""
  local plugin_root_wsl=""
  local plugin_target_wsl=""
  local hbx_version=""
  local peer_version=""
  local plugin_url=""
  local tarball_url=""
  local work_dir=""
  local zip_file=""
  local tarball_file=""
  local extract_dir=""
  local content_dir=""
  local installed_id=""
  local installed_version=""

  [[ -n "${PLUGIN_ID}" ]] || fail "缺少插件 id 参数"

  cli_windows_path="$(resolve_hbuilderx_cli_windows || true)"
  [[ -n "${cli_windows_path}" ]] || fail "未找到 HBuilderX cli.exe"

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  about_package_wsl="${hbx_root_wsl}/plugins/about/package.json"
  plugin_root_wsl="${hbx_root_wsl}/plugins"
  plugin_target_wsl="${plugin_root_wsl}/${PLUGIN_ID}"

  [[ -f "${about_package_wsl}" ]] || fail "未找到 HBuilderX about/package.json：${about_package_wsl}"

  hbx_version="$(read_json_string_value "${about_package_wsl}" "version" || true)"
  [[ -n "${hbx_version}" ]] || fail "未解析到 HBuilderX 当前版本"

  peer_version="$(extract_peer_plugin_version "${about_package_wsl}" "${PLUGIN_ID}")"
  [[ -n "${peer_version}" ]] || fail "未解析到 ${PLUGIN_ID} 的 HBuilderX 期望版本"

  if [[ -f "${plugin_target_wsl}/package.json" ]]; then
    installed_id="$(read_plugin_identity "${plugin_target_wsl}/package.json" || true)"
    installed_version="$(read_package_json_value "${plugin_target_wsl}/package.json" "version" || true)"
    if [[ "${installed_id}" == "${PLUGIN_ID}" && "${installed_version}" == "${peer_version}" ]]; then
      log "已安装目标版本：${PLUGIN_ID} ${peer_version}"
      return 0
    fi
  fi

  plugin_url="https://update.liuyingyong.cn/hbuilderx/upgrade_repositories/${hbx_version}/win32/plugins/contents/${PLUGIN_ID}.${peer_version}.zip"
  tarball_url="$(resolve_npm_tarball_url "${peer_version}")"
  work_dir="${TMP_DIR}/${PLUGIN_ID}"
  zip_file="${work_dir}/${PLUGIN_ID}.zip"
  tarball_file="${work_dir}/${PLUGIN_PACKAGE}.tgz"
  extract_dir="${work_dir}/unzipped"

  rm -rf "${work_dir}"
  mkdir -p "${work_dir}"

  log "HBuilderX 路径：${hbx_root_windows}"
  log "目标插件：${PLUGIN_ID} ${peer_version}"
  log "下载地址：${plugin_url}"
  if ! download_file "${plugin_url}" "${zip_file}" || ! extract_plugin_archive "${zip_file}" "${work_dir}" "${extract_dir}"; then
    log "官方插件直链不可用，回退 npm 分发包：${tarball_url}"
    rm -rf "${work_dir}"
    mkdir -p "${work_dir}"
    download_file "${tarball_url}" "${tarball_file}" || fail "下载失败：${plugin_url} / ${tarball_url}"
    extract_plugin_archive "${tarball_file}" "${work_dir}" "${extract_dir}" || fail "无法解压 npm 分发包：${tarball_url}"
  fi

  content_dir="$(resolve_plugin_content_dir "${extract_dir}" || true)"
  [[ -n "${content_dir}" ]] || fail "未在插件压缩包中找到 package.json"

  installed_id="$(read_plugin_identity "${content_dir}/package.json" || true)"
  installed_version="$(read_package_json_value "${content_dir}/package.json" "version" || true)"
  [[ "${installed_id}" == "${PLUGIN_ID}" ]] || fail "解压出的插件 id 异常：${installed_id}"
  [[ "${installed_version}" == "${peer_version}" ]] || fail "解压出的插件版本异常：${installed_version}"

  assert_plugin_target "${plugin_root_wsl}" "${plugin_target_wsl}"
  rm -rf "${plugin_target_wsl}"
  mkdir -p "${plugin_target_wsl}"
  cp -R "${content_dir}/." "${plugin_target_wsl}/"

  log "插件安装完成：${plugin_target_wsl}"
  log "安装版本：${installed_version}"
}

main "$@"
