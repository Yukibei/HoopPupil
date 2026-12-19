#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs

bash scripts/sync-uni-config.sh

# 如果目录未被占用，优先清掉旧的小程序产物，避免微信开发者工具把旧首页脚本和新目录结构混用。
# 若微信开发者工具正在占用该目录，则继续构建，并提醒关闭工具后再做一次完整重编译。
if [[ -d dist/build/mp-weixin ]] && ! rm -rf dist/build/mp-weixin 2>/dev/null; then
  echo "提示：dist/build/mp-weixin 正被微信开发者工具占用，已跳过预清理。" >&2
  echo "若仍出现旧首页缓存报错，请先关闭微信开发者工具，再重新执行一次 bash ./scripts/build-wechat.sh。" >&2
fi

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

NODE_BIN="$(command -v node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  NODE_BIN="$(resolve_windows_command node.exe || true)"
fi

if [[ -z "${NPM_BIN}" ]]; then
  echo "未找到 npm，无法执行微信小程序构建。" >&2
  exit 1
fi

if [[ -f project.config.json ]] && [[ -z "${NODE_BIN}" ]]; then
  echo "未找到 node，无法同步微信工程配置。" >&2
  exit 1
fi

"${NPM_BIN}" run build:mp-weixin | tee logs/build-wechat.log

if [[ ! -d dist/build/mp-weixin ]]; then
  echo "微信小程序构建产物缺少 dist/build/mp-weixin" >&2
  exit 1
fi

if [[ -f project.config.json ]]; then
  "${NODE_BIN}" <<'EOF'
const fs = require('fs')
const path = require('path')

const projectRoot = process.cwd()
const sourceConfigPath = path.join(projectRoot, 'project.config.json')
const targetConfigPath = path.join(projectRoot, 'dist', 'build', 'mp-weixin', 'project.config.json')

const sourceConfig = JSON.parse(fs.readFileSync(sourceConfigPath, 'utf8'))
const targetConfig = {
  ...sourceConfig,
  miniprogramRoot: './'
}

fs.writeFileSync(targetConfigPath, `${JSON.stringify(targetConfig, null, 2)}\n`, 'utf8')
EOF
fi

if [[ -f project.private.config.json ]]; then
  cp project.private.config.json dist/build/mp-weixin/project.private.config.json
fi

# 小程序端登录表单图标已改为内联矢量资源，不再依赖 static/auth 本地补拷贝。
# 这里仅保留当前小程序端仍需本地落盘的首页静态资源。
rm -rf dist/build/mp-weixin/static dist/build/mp-weixin/img 2>/dev/null || true

mkdir -p dist/build/mp-weixin/static/home
cp static/home/insight-basketball-badge.svg dist/build/mp-weixin/static/home/
cp static/home/topbar-bell.png dist/build/mp-weixin/static/home/

PRODUCT_SIZE="$(du -sh dist/build/mp-weixin 2>/dev/null | awk '{print $1}')"
echo "微信小程序构建产物大小：${PRODUCT_SIZE}（资源走 OSS）"
echo "微信开发者工具请导入以下任一目录："
echo "1) $(pwd)"
echo "2) $(pwd)/dist/build/mp-weixin"
echo "不要导入 $(pwd)/dist/build 或上一级工作区目录。"
