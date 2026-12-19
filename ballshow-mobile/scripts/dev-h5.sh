#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs

bash scripts/sync-uni-config.sh

# 当前 uni/vite 依赖链固定在 Vite 5.2.8，会触发 Dart Sass legacy API 告警。
export SASS_SILENCE_DEPRECATIONS="${SASS_SILENCE_DEPRECATIONS:+${SASS_SILENCE_DEPRECATIONS},}legacy-js-api"

resolve_windows_command() {
  local command_name="$1"
  local windows_path
  windows_path="$(cmd.exe /c "where ${command_name}" 2>/dev/null | tr -d '\r' | head -n 1)"

  if [[ -z "${windows_path}" ]]; then
    return 1
  fi

  printf '%s\n' "${windows_path}" | sed -E 's#^([A-Za-z]):#/mnt/\L\1#; s#\\#/#g'
}

NPM_BIN="$(command -v npm || true)"
if [[ -z "${NPM_BIN}" ]]; then
  NPM_BIN="$(resolve_windows_command npm.cmd)"
fi

if [[ -z "${NPM_BIN}" ]]; then
  echo "未找到 npm，无法启动 H5 预览。" >&2
  exit 1
fi

"${NPM_BIN}" run dev:h5 -- --host 0.0.0.0 2>&1 | tee logs/dev-h5.log
