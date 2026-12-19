#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs

bash scripts/sync-uni-config.sh

TYPE_CHECK_LOG="logs/type-check.log"
READINESS_LOG="logs/mobile-release-readiness.log"

resolve_windows_command() {
  local command_name="$1"
  local windows_path
  windows_path="$(cmd.exe /c "where ${command_name}" 2>/dev/null | tr -d '\r' | head -n 1)"

  if [[ -z "${windows_path}" ]]; then
    return 1
  fi

  printf '%s\n' "${windows_path}" | sed -E 's#^([A-Za-z]):#/mnt/\L\1#; s#\\#/#g'
}

append_issue() {
  local issue="$1"
  if [[ -z "${READINESS_ISSUES}" ]]; then
    READINESS_ISSUES="${issue}"
    return
  fi

  READINESS_ISSUES="${READINESS_ISSUES}"$'\n'"- ${issue}"
}

check_readiness() {
  READINESS_ISSUES=''

  if grep -Eq '^VITE_API_BASE_URL=https://api\.example\.com$|^VITE_API_BASE_URL=http://localhost:8080$|^VITE_API_BASE_URL=$' .env.production; then
    append_issue '`.env.production` 里的 `VITE_API_BASE_URL` 仍是占位值，发布前必须替换为真实 HTTPS 后端域名。'
  fi

  if grep -Eq '"password": "ballshow"' src/manifest.json; then
    append_issue '`src/manifest.json` 仍在使用临时 Android 签名口径，正式打包前需替换成长期保存的正式证书。'
  fi

  if ! cmp -s pages.json src/pages.json; then
    append_issue '`pages.json` 与 `src/pages.json` 仍不一致，H5 / 小程序 / XBuilderX 可能读取到不同路由配置。'
  fi

  if ! cmp -s manifest.json src/manifest.json; then
    append_issue '`manifest.json` 与 `src/manifest.json` 仍不一致，发布配置存在漂移风险。'
  fi

  local splash_check_output=''
  if ! splash_check_output="$("${NODE_BIN}" <<'NODE'
const fs = require('fs')

const manifest = JSON.parse(fs.readFileSync('src/manifest.json', 'utf8'))
const appPlusSplash = manifest?.['app-plus']?.splashscreen || {}
const splash = manifest?.['app-plus']?.distribute?.splashscreen
const android = splash?.android || {}
const required = {
  hdpi: [480, 1067],
  xhdpi: [720, 1600],
  xxhdpi: [1080, 2400]
}
const issues = []

if (appPlusSplash.alwaysShowBeforeRender !== true) {
  issues.push('`src/manifest.json` 的 `app-plus.splashscreen.alwaysShowBeforeRender` 必须为 `true`。')
}

if (appPlusSplash.autoclose !== false) {
  issues.push('`src/manifest.json` 的 `app-plus.splashscreen.autoclose` 必须为 `false`。')
}

if (appPlusSplash.waiting !== false) {
  issues.push('`src/manifest.json` 的 `app-plus.splashscreen.waiting` 必须为 `false`，避免启动页显示系统等待圈。')
}

const readPngSize = filePath => {
  const buffer = fs.readFileSync(filePath)
  const pngSignature = '89504e470d0a1a0a'
  if (buffer.subarray(0, 8).toString('hex') !== pngSignature) {
    return null
  }
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)]
}

if (splash?.androidStyle !== 'default') {
  issues.push('`src/manifest.json` 的 Android 原生启动页未配置为自定义启动图模式 `androidStyle=default`。')
}

for (const key of Object.keys(required)) {
  const filePath = android[key]
  if (!filePath || typeof filePath !== 'string') {
    issues.push(`Android 原生启动图缺少 ${key} 配置。`)
    continue
  }
  if (!fs.existsSync(filePath)) {
    issues.push(`Android 原生启动图不存在：${filePath}`)
    continue
  }

  const size = readPngSize(filePath)
  const expected = required[key]
  if (!size || size[0] !== expected[0] || size[1] !== expected[1]) {
    issues.push(`Android 原生启动图 ${key} 尺寸应为 ${expected[0]}x${expected[1]}，当前为 ${size ? `${size[0]}x${size[1]}` : '非 PNG 文件'}。`)
  }
}

console.log(issues.join('\n'))
process.exit(issues.length > 0 ? 1 : 0)
NODE
  )"; then
    while IFS= read -r splash_issue; do
      [[ -n "${splash_issue}" ]] && append_issue "${splash_issue}"
    done <<< "${splash_check_output}"
  fi

  {
    echo "# 移动端发布就绪检查"
    echo
    echo "- 生成时间：$(date '+%Y-%m-%d %H:%M:%S')"
    echo "- 类型检查：通过"
    echo
    if [[ -z "${READINESS_ISSUES}" ]]; then
      echo "## 结果"
      echo
      echo "当前脚本级检查未发现新的发布阻塞项。"
    else
      echo "## 待处理项"
      echo
      printf '%s\n' "- ${READINESS_ISSUES}"
    fi
  } | tee "${READINESS_LOG}"
}

NPX_BIN="$(command -v npx || true)"
NODE_BIN="$(command -v node || true)"
if [[ -z "${NPX_BIN}" ]]; then
  NPX_BIN="$(resolve_windows_command npx.cmd)"
fi

if [[ -z "${NODE_BIN}" ]]; then
  NODE_BIN="$(resolve_windows_command node.exe)"
fi

if [[ -z "${NPX_BIN}" ]]; then
  echo "未找到 npx，无法执行类型检查。" >&2
  exit 1
fi

if [[ -z "${NODE_BIN}" ]]; then
  echo "未找到 node，无法执行发布就绪检查。" >&2
  exit 1
fi

{
  echo "[type-check] $(date '+%Y-%m-%d %H:%M:%S') 开始执行 vue-tsc"
  "${NPX_BIN}" vue-tsc --noEmit
} 2>&1 | tee "${TYPE_CHECK_LOG}"

bash scripts/sync-uni-config.sh

check_readiness
