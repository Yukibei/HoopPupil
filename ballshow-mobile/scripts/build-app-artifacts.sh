#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs
bash scripts/assert-hbuilderx-home.sh
bash scripts/check-uts-mediapipe-deps.sh
bash scripts/sync-uni-config.sh

# 当前 uni/vite 依赖链固定在 Vite 5.2.8，会触发 Dart Sass legacy API 告警。
export SASS_SILENCE_DEPRECATIONS="${SASS_SILENCE_DEPRECATIONS:+${SASS_SILENCE_DEPRECATIONS},}legacy-js-api"

rm -rf dist/build/app dist/build/app-plus

BOOT_DIAGNOSTICS_ENABLED="${BALLSHOW_APP_DEBUG_BOOT:-0}"
POSE_MODEL_RELATIVE_PATH="static/models/pose_landmarker_lite.task"

assert_required_file() {
  local file_path="$1"
  local label="$2"

  if [[ ! -f "${file_path}" ]]; then
    echo "${label}：${file_path}" >&2
    exit 1
  fi
}

assert_no_uts_compile_errors() {
  local log_file="$1"

  if [[ ! -f "${log_file}" ]]; then
    echo "App 构建日志不存在，无法检查 UTS 编译错误：${log_file}" >&2
    exit 1
  fi

  if grep -E '(^|[[:space:]])error:[[:space:]].*找不到名称|"com\.google\.mediapipe|uts插件\[.*\]编译失败|UTS[[:space:]-]*error|找不到名称"mediapipe"' "${log_file}" >/dev/null; then
    echo "检测到 UTS 编译错误，禁止继续使用假成功产物：${log_file}" >&2
    grep -En '(^|[[:space:]])error:[[:space:]].*找不到名称|"com\.google\.mediapipe|uts插件\[.*\]编译失败|UTS[[:space:]-]*error|找不到名称"mediapipe"' "${log_file}" >&2 || true
    exit 1
  fi
}

force_runtime_manifest_autoclose() {
  local manifest_path="$1"
  local node_bin="$2"

  if [[ ! -f "${manifest_path}" ]]; then
    echo "运行时 manifest 不存在：${manifest_path}" >&2
    exit 1
  fi

  "${node_bin}" -e "
const fs = require('fs');
const manifestPath = process.argv[1];
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.plus = manifest.plus || {};
manifest.plus.splashscreen = {
  ...(manifest.plus.splashscreen || {}),
  alwaysShowBeforeRender: true,
  autoclose: false,
  waiting: false
};
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\\n');
" "${manifest_path}"
}

assert_runtime_manifest_splash_manual_close() {
  local manifest_path="$1"

  if ! grep -Eq '"autoclose"[[:space:]]*:[[:space:]]*false' "${manifest_path}"; then
    echo "运行时 manifest 未切到手动关闭 splash：${manifest_path}" >&2
    exit 1
  fi

  if ! grep -Eq '"waiting"[[:space:]]*:[[:space:]]*false' "${manifest_path}"; then
    echo "运行时 manifest 未关闭 splash waiting 圈：${manifest_path}" >&2
    exit 1
  fi

  if ! grep -Eq '"alwaysShowBeforeRender"[[:space:]]*:[[:space:]]*true' "${manifest_path}"; then
    echo "运行时 manifest 未保持原生 splash 提前展示：${manifest_path}" >&2
    exit 1
  fi
}

ensure_runtime_manifest() {
  local target_manifest="$1"

  if [[ -f "${target_manifest}" ]]; then
    return 0
  fi

  if [[ ! -f manifest.json ]]; then
    echo "项目 manifest.json 不存在，无法补齐运行时 manifest：${target_manifest}" >&2
    exit 1
  fi

  cp manifest.json "${target_manifest}"
  echo "已补齐 App 运行时 manifest：${target_manifest}"
}

inject_debug_block_into_app_entry() {
  local source_html="${PWD}/index.html"
  local target_html="$1"

  if [[ ! -f "${source_html}" || ! -f "${target_html}" ]]; then
    return 0
  fi

  if grep -q '/static/debug/eruda.min.js' "${target_html}"; then
    return 0
  fi

  local debug_block_file=""
  debug_block_file="$(mktemp)"
  sed -n '/<!-- DEBUG:/,/<!-- \/DEBUG -->/p' "${source_html}" > "${debug_block_file}"

  if [[ ! -s "${debug_block_file}" ]]; then
    rm -f "${debug_block_file}"
    return 0
  fi

  local temp_file=""
  temp_file="$(mktemp)"

  awk -v insert_file="${debug_block_file}" '
    !inserted && /<\/head>/ {
      while ((getline line < insert_file) > 0) {
        print line
      }
      close(insert_file)
      inserted = 1
    }
    { print }
  ' "${target_html}" > "${temp_file}"

  mv "${temp_file}" "${target_html}"
  rm -f "${debug_block_file}"
  echo "已注入 App 调试脚本：${target_html}"
}

inject_static_boot_marker_into_app_entry() {
  local target_html="$1"

  if [[ ! -f "${target_html}" ]]; then
    return 0
  fi

  if grep -q '__boot_static__' "${target_html}"; then
    return 0
  fi

  local static_block=""
  static_block="$(cat <<'EOF'
<style id="__boot_static_style__">
html, body {
  background: #071018 !important;
}
#__boot_static__ {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2147483646;
  padding: 10px 12px;
  background: #0f172a;
  color: #67e8f9;
  font: 14px/1.5 monospace;
  white-space: pre-wrap;
}
</style>
<div id="__boot_static__">BOOT HTML STATIC</div>
EOF
)"

  local temp_file=""
  temp_file="$(mktemp)"

  awk -v static_block="${static_block}" '
    !inserted && /<body[^>]*>/ {
      print
      print static_block
      inserted = 1
      next
    }
    { print }
  ' "${target_html}" > "${temp_file}"

  mv "${temp_file}" "${target_html}"
  echo "已注入 App 静态启动标记：${target_html}"
}

inject_runtime_safe_area_script() {
  local target_html="$1"

  if [[ ! -f "${target_html}" ]]; then
    return 0
  fi

  if grep -q 'ballshow-safe-area-runtime' "${target_html}"; then
    return 0
  fi

  local temp_file=""
  temp_file="$(mktemp)"

  awk '
    !inserted && /<\/head>/ {
      print "<script id=\"ballshow-safe-area-runtime\">"
      print "(function () {"
      print "  if (window.__ballshowSafeAreaRuntimeInstalled__) { return; }"
      print "  window.__ballshowSafeAreaRuntimeInstalled__ = true;"
      print ""
      print "  function parsePx(value) {"
      print "    var parsed = Number.parseFloat(value || \"0\");"
      print "    return Number.isFinite(parsed) ? parsed : 0;"
      print "  }"
      print ""
      print "  function readEnvInset(side) {"
      print "    var host = document.body || document.documentElement;"
      print "    if (!host) { return 0; }"
      print "    var probe = document.createElement(\"div\");"
      print "    probe.style.cssText = \"position:fixed;visibility:hidden;pointer-events:none;\" +"
      print "      \"padding-top:constant(safe-area-inset-top);padding-top:env(safe-area-inset-top);\" +"
      print "      \"padding-bottom:constant(safe-area-inset-bottom);padding-bottom:env(safe-area-inset-bottom);\";"
      print "    host.appendChild(probe);"
      print "    var computed = window.getComputedStyle(probe);"
      print "    var value = side === \"bottom\" ? parsePx(computed.paddingBottom) : parsePx(computed.paddingTop);"
      print "    host.removeChild(probe);"
      print "    return value;"
      print "  }"
      print ""
      print "  function resolveStatusBarHeight() {"
      print "    try {"
      print "      if (window.plus && plus.navigator && typeof plus.navigator.getStatusbarHeight === \"function\") {"
      print "        return parsePx(String(plus.navigator.getStatusbarHeight()));"
      print "      }"
      print "    } catch (error) {"
      print "      console.error(\"[ballshow-mobile] resolve status bar height failed\", error);"
      print "    }"
      print "    return 0;"
      print "  }"
      print ""
      print "  function applySafeAreaVars() {"
      print "    var root = document.documentElement;"
      print "    if (!root) { return; }"
      print "    var envTop = readEnvInset(\"top\");"
      print "    var envBottom = readEnvInset(\"bottom\");"
      print "    var statusBarHeight = resolveStatusBarHeight();"
      print "    var topCompensation = Math.max(statusBarHeight - envTop, 0);"
      print "    root.style.setProperty(\"--status-bar-height\", statusBarHeight + \"px\");"
      print "    root.style.setProperty(\"--app-safe-top-offset\", topCompensation + \"px\");"
      print "    root.style.setProperty(\"--app-runtime-top-inset\", Math.max(statusBarHeight, envTop) + \"px\");"
      print "    root.style.setProperty(\"--app-runtime-bottom-inset\", envBottom + \"px\");"
      print "  }"
      print ""
      print "  if (document.readyState === \"loading\") {"
      print "    document.addEventListener(\"DOMContentLoaded\", applySafeAreaVars, { once: true });"
      print "  } else {"
      print "    applySafeAreaVars();"
      print "  }"
      print ""
      print "  document.addEventListener(\"plusready\", applySafeAreaVars);"
      print "  window.addEventListener(\"resize\", applySafeAreaVars);"
      print "  setTimeout(applySafeAreaVars, 120);"
      print "  setTimeout(applySafeAreaVars, 600);"
      print "})();"
      print "</script>"
      inserted = 1
    }
    { print }
  ' "${target_html}" > "${temp_file}"

  mv "${temp_file}" "${target_html}"
  echo "已注入 App 安全区运行时脚本：${target_html}"
}

instrument_uni_app_view_script() {
  local target_html="$1"
  local node_bin="$2"

  if [[ ! -f "${target_html}" ]]; then
    return 0
  fi

  if grep -q 'uni-app-view-loaded' "${target_html}"; then
    return 0
  fi

  "${node_bin}" -e "
const fs = require('fs');
const targetPath = process.argv[1];
const source = fs.readFileSync(targetPath, 'utf8');
const needle = '<script src=\"uni-app-view.umd.js\"></script>';
const replacement = '<script src=\"uni-app-view.umd.js\" onload=\"window.__bootMark&&window.__bootMark(\\'uni-app-view-loaded\\')\" onerror=\"window.__bootFail&&window.__bootFail(\\'uni-app-view-load-failed\\')\"></script>';
if (!source.includes(needle)) {
  process.exit(0);
}
fs.writeFileSync(targetPath, source.replace(needle, replacement));
" "${target_html}"
  echo "已注入 uni-app-view 运行时探针：${target_html}"
}

apply_boot_diagnostics() {
  local target_html="$1"
  local node_bin="$2"

  if [[ "${BOOT_DIAGNOSTICS_ENABLED}" != "1" ]]; then
    return 0
  fi

  inject_static_boot_marker_into_app_entry "${target_html}"
  inject_debug_block_into_app_entry "${target_html}"
  instrument_uni_app_view_script "${target_html}" "${node_bin}"
}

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
  echo "未找到 npm，无法执行 App 本地构建。" >&2
  exit 1
fi

NODE_BIN="$(command -v node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  NODE_BIN="$(resolve_windows_command node.exe)"
fi

if [[ -z "${NODE_BIN}" ]]; then
  echo "未找到 node，无法修正 App 运行时 manifest。" >&2
  exit 1
fi

"${NPM_BIN}" run build:app | tee logs/build-app-artifacts.log
assert_no_uts_compile_errors logs/build-app-artifacts.log
ensure_runtime_manifest dist/build/app/manifest.json

bash scripts/copy-runtime-assets.sh dist/build/app
force_runtime_manifest_autoclose dist/build/app/manifest.json "${NODE_BIN}"
assert_runtime_manifest_splash_manual_close dist/build/app/manifest.json
inject_runtime_safe_area_script dist/build/app/__uniappview.html
apply_boot_diagnostics dist/build/app/__uniappview.html "${NODE_BIN}"

assert_required_file "dist/build/app/static/ai/pose/hero.png" "App 构建产物缺少关键资源"
assert_required_file "dist/build/app/img/market-shoe.png" "App 构建产物缺少关键资源"
assert_required_file "dist/build/app/${POSE_MODEL_RELATIVE_PATH}" "App 构建产物缺少姿态模型"
assert_required_file "dist/build/app/static/call-icons/light/hangup.png" "App 构建产物缺少通话挂断图标"
assert_required_file "dist/build/app/static/call-icons/dark/mic.png" "App 构建产物缺少通话麦克风图标"

"${NODE_BIN}" -e "
const fs = require('fs');
fs.rmSync('dist/build/app-plus', { recursive: true, force: true });
fs.cpSync('dist/build/app', 'dist/build/app-plus', { recursive: true, force: true });
"
force_runtime_manifest_autoclose dist/build/app-plus/manifest.json "${NODE_BIN}"
assert_runtime_manifest_splash_manual_close dist/build/app-plus/manifest.json
inject_runtime_safe_area_script dist/build/app-plus/__uniappview.html
apply_boot_diagnostics dist/build/app-plus/__uniappview.html "${NODE_BIN}"

if [[ ! -f dist/build/app-plus/app-service.js ]]; then
  echo "App 构建产物缺少 dist/build/app-plus/app-service.js" >&2
  exit 1
fi

assert_required_file "dist/build/app-plus/${POSE_MODEL_RELATIVE_PATH}" "App App-Plus 镜像产物缺少姿态模型"
assert_required_file "dist/build/app-plus/static/call-icons/light/hangup.png" "App App-Plus 镜像产物缺少通话挂断图标"
assert_required_file "dist/build/app-plus/static/call-icons/dark/mic.png" "App App-Plus 镜像产物缺少通话麦克风图标"

if ! grep -q 'api\.hooppupil\.me' dist/build/app-plus/app-service.js; then
  echo "App 构建产物仍未注入生产 API 域名：dist/build/app-plus/app-service.js" >&2
  exit 1
fi

if grep -q '47\.97\.253\.79' dist/build/app-plus/app-service.js; then
  echo "App 构建产物仍包含已废弃的直连 IP：dist/build/app-plus/app-service.js" >&2
  exit 1
fi

assert_release_pattern_absent() {
  local pattern="$1"
  local label="$2"

  if grep -q "$pattern" dist/build/app-plus/app-service.js; then
    echo "App 构建产物仍包含不允许发布的静态外链 ${label}：dist/build/app-plus/app-service.js" >&2
    exit 1
  fi
}

assert_release_pattern_absent 'https://lh3\.googleusercontent\.com' 'Google 用户内容图片'
assert_release_pattern_absent 'https://[^"'"'"' ]*aida-public' 'AIDA 公共资源'
assert_release_pattern_absent 'https://images\.unsplash\.com' 'Unsplash 演示图片'
assert_release_pattern_absent 'https://i\.pravatar\.cc' 'Pravatar 演示头像'

echo "App 构建产物已生成并同步：dist/build/app 与 dist/build/app-plus"
