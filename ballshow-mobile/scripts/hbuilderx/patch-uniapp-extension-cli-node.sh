#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/patch-hbuilderx-uniapp-extension-cli-node.log"

# shellcheck source=/dev/null
source "${SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}"
exec > >(tee "${LOG_FILE}") 2>&1

log() {
  echo "[patch-uniapp-extension-cli-node] $*"
}

fail() {
  log "错误：$*" >&2
  exit 1
}

main() {
  local cli_windows_path=""
  local hbx_root_windows=""
  local hbx_root_wsl=""
  local node_wsl_path=""
  local plugin_file=""
  local plugin_file_windows=""

  cli_windows_path="$(resolve_hbuilderx_cli_windows || true)"
  [[ -n "${cli_windows_path}" ]] || fail "未找到 HBuilderX cli.exe"

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  node_wsl_path="${hbx_root_wsl}/plugins/node/node.exe"
  plugin_file="${hbx_root_wsl}/plugins/uniapp-extension/out/index.js"
  plugin_file_windows="$(to_windows_path "${plugin_file}")"

  [[ -f "${node_wsl_path}" ]] || fail "未找到 HBuilderX 内置 node.exe：${hbx_root_windows}\\plugins\\node\\node.exe"
  [[ -f "${plugin_file}" ]] || fail "未找到 uniapp-extension 入口文件：${plugin_file_windows}"

  "${node_wsl_path}" - "${plugin_file_windows}" <<'NODE'
const fs = require('fs');

const target = process.argv[2];
if (!target) {
  throw new Error('缺少 PATCH_TARGET');
}

let source = fs.readFileSync(target, 'utf8');
const original = source;
const getNodePathMarker = 'HBuilderX 内置 Node 路径不可用';
const getCompileProgramMarker = 'ballshow-cli-node-fallback:getComplieProgram';
let changed = false;

if (!source.includes(getNodePathMarker)) {
  const replacement = 't.getNodePath=async(e,t=!1)=>{const i=process.execPath;if(!e||!t)return Promise.resolve(i);const s=()=>{try{let e=(0,r.resolve)(u.APPROOT,"plugins","node","node");return"win32"===process.platform&&(e+=".exe"),(0,n.existsSync)(e)?e:""}catch(e){return""}};try{let e="";if("win32"===process.platform){const{stdout:t}=await d("where node");e=t.split(/\\r?\\n/).find(Boolean)?.trim()||""}else{const{stdout:t}=await d("bash --login -c \\\'which node 2>/dev/null || command -v node\\\'");e=t.split(/\\r?\\n/).find(Boolean)?.trim()||""}if(e)try{const{stdout:t}=await f(e,["-v"]);if(t.trim())return e}catch{}const{stdout:t}=await d("node -v");if(t.trim())return"node"}catch(e){console.error("获取 Node 路径失败:",e)}const a=s();if(a)try{const{stdout:e}=await f(a,["-v"]);if(e.trim())return a}catch(e){console.error("HBuilderX 内置 Node 路径不可用:",e)}return""};';
  const startToken = 't.getNodePath=async(e,t=!1)=>{';
  const endToken = ';t.hxWindowShowFormDialog=';
  const start = source.indexOf(startToken);
  const end = source.indexOf(endToken, start);

  if (start < 0 || end < 0) {
    throw new Error('未匹配到 uniapp-extension getNodePath 代码块，无法注入 CLI Node fallback');
  }

  source = source.slice(0, start) + replacement + source.slice(end);
  changed = true;
}

if (!source.includes(getCompileProgramMarker)) {
  const originalMethod = 'async getComplieProgram(){const e=await(0,l.getNodePath)(this.projectDir,this.isCli);return(0,p.pathHandle)(e)}';
  const replacementMethod = 'async getComplieProgram(){let e=await(0,l.getNodePath)(this.projectDir,this.isCli);if(!e&&this.isCli){let t=(0,n.resolve)(u.APPROOT,"plugins","node","node");"win32"===process.platform&&(t+=".exe"),(0,o.existsSync)(t)&&(e=t),console.error("[ballshow-cli-node-fallback:getComplieProgram]",e||"")}return(0,p.pathHandle)(e)}';
  if (!source.includes(originalMethod)) {
    throw new Error('未匹配到 uniapp-extension getComplieProgram 代码块，无法注入 CLI 编译器 Node fallback');
  }
  source = source.replace(originalMethod, replacementMethod);
  changed = true;
}

if (!changed || source === original) {
  console.log('already-patched');
  process.exit(0);
}

fs.writeFileSync(target, source, 'utf8');
console.log('patched');
NODE

  log "已应用 uniapp-extension CLI Node fallback 补丁：${plugin_file_windows}"
}

main "$@"
