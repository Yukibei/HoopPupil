#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/install-hbuilderx-app-safe-pack.log"
TMP_DIR="${ROOT_DIR}/.tmp/hbuilderx-plugin-install"
PLUGIN_ID="app-safe-pack"
PLUGIN_PACKAGE="hbuilderx-plugin-app-safe-pack"
NPM_REGISTRY="https://registry.npmmirror.com"

# shellcheck source=/dev/null
source "${SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}" "${TMP_DIR}"
exec > >(tee "${LOG_FILE}") 2>&1

log() {
  echo "[install-app-safe-pack] $*"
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

  if command -v curl >/dev/null 2>&1; then
    if curl -fsSL "${url}" -o "${output_file}"; then
      return 0
    fi
  fi

  powershell_bin="$(resolve_powershell_bin || true)"
  [[ -n "${powershell_bin}" ]] || fail "下载失败，且未找到可用的 powershell.exe：${url}"

  output_windows="$(to_windows_path "${output_file}")"
  escaped_output_windows="${output_windows//\'/\'\'}"

  "${powershell_bin}" -NoProfile -NonInteractive -Command \
    "& { Invoke-WebRequest -UseBasicParsing -Uri '${url}' -OutFile '${escaped_output_windows}' }" \
    >/dev/null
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
    "& { Expand-Archive -LiteralPath '${escaped_zip_windows}' -DestinationPath '${escaped_destination_windows}' -Force }" \
    >/dev/null
}

read_package_json_value() {
  local package_file="$1"
  local key="$2"

  grep -m1 "\"${key}\"" "${package_file}" | sed -E 's/.*: "([^"]+)".*/\1/'
}

resolve_tarball_url() {
  local node_wsl="$1"
  local npm_cli_wsl="$2"
  local package_version="$3"
  local tarball_url=""

  if [[ -f "${node_wsl}" && -f "${npm_cli_wsl}" ]]; then
    tarball_url="$(
      "${node_wsl}" "${npm_cli_wsl}" \
        view "${PLUGIN_PACKAGE}@${package_version}" dist.tarball \
        --registry "${NPM_REGISTRY}" 2>/dev/null | tr -d '\r'
    )"
  fi

  if [[ -n "${tarball_url}" ]]; then
    printf '%s\n' "${tarball_url}"
    return 0
  fi

  printf '%s/%s/-/%s-%s.tgz\n' \
    "${NPM_REGISTRY}" \
    "${PLUGIN_PACKAGE}" \
    "${PLUGIN_PACKAGE}" \
    "${package_version}"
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
  local node_wsl=""
  local npm_cli_wsl=""
  local peer_version=""
  local package_version=""
  local installed_version=""
  local installed_id=""
  local tarball_url=""
  local work_dir=""
  local tarball_file=""
  local zip_file=""
  local extracted_package_dir=""
  local unzipped_dir=""

  command -v tar >/dev/null 2>&1 || fail "未找到 tar"

  cli_windows_path="$(resolve_hbuilderx_cli_windows || true)"
  [[ -n "${cli_windows_path}" ]] || fail "未找到 HBuilderX cli.exe"

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  about_package_wsl="${hbx_root_wsl}/plugins/about/package.json"
  plugin_root_wsl="${hbx_root_wsl}/plugins"
  plugin_target_wsl="${plugin_root_wsl}/${PLUGIN_ID}"
  node_wsl="${hbx_root_wsl}/plugins/node/node.exe"
  npm_cli_wsl="${hbx_root_wsl}/plugins/npm/node_modules/npm/bin/npm-cli.js"

  [[ -f "${about_package_wsl}" ]] || fail "未找到 HBuilderX about/package.json：${about_package_wsl}"

  peer_version="$(extract_peer_plugin_version "${about_package_wsl}" "${PLUGIN_ID}")"
  [[ -n "${peer_version}" ]] || fail "未解析到 ${PLUGIN_ID} 的 HBuilderX 期望版本"

  package_version="$(to_plugin_package_version "${peer_version}")"

  if [[ -f "${plugin_target_wsl}/package.json" ]]; then
    installed_version="$(read_package_json_value "${plugin_target_wsl}/package.json" "version" || true)"
    installed_id="$(read_package_json_value "${plugin_target_wsl}/package.json" "id" || true)"
    if [[ "${installed_id}" == "${PLUGIN_ID}" && "${installed_version}" == "${peer_version}" ]]; then
      log "已安装目标版本：${PLUGIN_ID} ${peer_version}"
      return 0
    fi
  fi

  tarball_url="$(resolve_tarball_url "${node_wsl}" "${npm_cli_wsl}" "${package_version}")"
  work_dir="${TMP_DIR}/${PLUGIN_ID}"
  tarball_file="${work_dir}/${PLUGIN_PACKAGE}-${package_version}.tgz"
  extracted_package_dir="${work_dir}/package"
  unzipped_dir="${work_dir}/unzipped"

  rm -rf "${work_dir}"
  mkdir -p "${work_dir}"

  log "HBuilderX 路径：${hbx_root_windows}"
  log "目标插件版本：${peer_version}"
  log "下载插件包：${tarball_url}"
  download_file "${tarball_url}" "${tarball_file}"

  log "解压 npm 插件包"
  tar -xzf "${tarball_file}" -C "${work_dir}"
  [[ -d "${extracted_package_dir}" ]] || fail "未找到解压后的 package 目录：${extracted_package_dir}"

  zip_file="$(find "${extracted_package_dir}" -maxdepth 1 -type f -name '*.zip' | head -n1)"
  [[ -n "${zip_file}" ]] || fail "未找到插件 zip 包"

  log "解压 HBuilderX 插件包：$(basename "${zip_file}")"
  mkdir -p "${unzipped_dir}"
  extract_zip_archive "${zip_file}" "${unzipped_dir}"
  [[ -f "${unzipped_dir}/package.json" ]] || fail "插件 zip 中缺少 package.json"

  installed_id="$(read_package_json_value "${unzipped_dir}/package.json" "id" || true)"
  installed_version="$(read_package_json_value "${unzipped_dir}/package.json" "version" || true)"
  [[ "${installed_id}" == "${PLUGIN_ID}" ]] || fail "解压出的插件 id 异常：${installed_id}"
  [[ "${installed_version}" == "${peer_version}" ]] || fail "解压出的插件版本异常：${installed_version}"

  assert_plugin_target "${plugin_root_wsl}" "${plugin_target_wsl}"
  rm -rf "${plugin_target_wsl}"
  mkdir -p "${plugin_target_wsl}"
  cp -R "${unzipped_dir}/." "${plugin_target_wsl}/"

  log "插件安装完成：${plugin_target_wsl}"
  log "安装版本：${installed_version}"
}

main "$@"
