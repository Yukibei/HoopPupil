#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/patch-hbuilderx-app-safe-pack.log"

# shellcheck source=/dev/null
source "${SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}"
exec > >(tee "${LOG_FILE}") 2>&1

log() {
  echo "[patch-app-safe-pack] $*"
}

fail() {
  log "错误：$*" >&2
  exit 1
}

resolve_windows_node_wsl_path() {
  local node_windows_path=""
  node_windows_path="$(
    powershell.exe -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; (Get-Command node.exe -ErrorAction Stop).Source" \
      2>/dev/null | tr -d '\r' | tail -n 1
  )"

  [[ -n "${node_windows_path}" ]] || return 1
  to_wsl_path "${node_windows_path}"
}

main() {
  local cli_windows_path=""
  local hbx_root_windows=""
  local hbx_root_wsl=""
  local plugin_file=""
  local plugin_file_windows=""
  local project_resources_file=""
  local project_resources_file_windows=""
  local node_wsl_path=""

  cli_windows_path="$(resolve_hbuilderx_cli_windows || true)"
  [[ -n "${cli_windows_path}" ]] || fail "未找到 HBuilderX cli.exe"

  node_wsl_path="$(resolve_windows_node_wsl_path || true)"
  [[ -n "${node_wsl_path}" ]] || fail "未找到可用的 Windows node.exe"

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  plugin_file="${hbx_root_wsl}/plugins/app-safe-pack/makeapp.js"
  plugin_file_windows="$(to_windows_path "${plugin_file}")"
  project_resources_file="${hbx_root_wsl}/plugins/app-safe-pack/projectresources.js"
  project_resources_file_windows="$(to_windows_path "${project_resources_file}")"

  [[ -f "${plugin_file}" ]] || fail "未找到 app-safe-pack makeapp.js：${plugin_file_windows}"
  [[ -f "${project_resources_file}" ]] || fail "未找到 app-safe-pack projectresources.js：${project_resources_file_windows}"

  "${node_wsl_path}" - "${plugin_file_windows}" <<'NODE'
const fs = require('fs');

const target = process.argv[2];
if (!target) {
  throw new Error('缺少 PATCH_TARGET');
}

let source = fs.readFileSync(target, 'utf8');
const original = source;

if (!source.includes('var fs = require("fs")')) {
  throw new Error('未匹配到预期的 app-safe-pack 文件头，无法继续补丁');
}

if (!source.includes('function appendPackDebug(entry)')) {
  const requirePathPattern = /var path = require\("path"\);\r?\n/;
  const requirePathMatch = source.match(requirePathPattern);
  const debugHelpers = `var path = require("path");

function safeReadDir(dirPath) {
    try {
        if (!dirPath || !fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
            return [];
        }
        return fs.readdirSync(dirPath).slice(0, 40);
    } catch (e) {
        return ["<read-dir-failed:" + e.message + ">"];
    }
}

function appendPackDebug(entry) {
    try {
        var debugFile = path.join(os.tmpdir(), "ballshow-app-safe-pack-debug.log");
        var payload = Object.assign({
            at: new Date().toISOString()
        }, entry);
        fs.appendFileSync(debugFile, JSON.stringify(payload) + "\\n");
    } catch (e) {
    }
}
`;

  if (!requirePathMatch) {
    throw new Error('未匹配到 path require 代码块，无法注入调试日志');
  }
  source = source.replace(requirePathPattern, `${debugHelpers}\n`);
}

if (!source.includes('function normalizeManifestCompat(manifest)')) {
  const normalizeHelper = `
function normalizeManifestCompat(manifest) {
    if (!manifest || typeof manifest !== "object") {
        return manifest || {};
    }

    if (!manifest.id && manifest.appid) {
        manifest.id = manifest.appid;
    }
    if (!manifest.appid && manifest.id) {
        manifest.appid = manifest.id;
    }
    if (!manifest.plus && manifest["app-plus"]) {
        manifest.plus = manifest["app-plus"];
    }
    if (!manifest["app-plus"] && manifest.plus) {
        manifest["app-plus"] = manifest.plus;
    }

    return manifest;
}

function ensureCloudManifestFields(manifest, sourceManifest) {
    manifest = normalizeManifestCompat(manifest);
    sourceManifest = normalizeManifestCompat(sourceManifest);

    if (!manifest.id && sourceManifest.id) {
        manifest.id = sourceManifest.id;
    }
    if (!manifest.appid && sourceManifest.appid) {
        manifest.appid = sourceManifest.appid;
    }
    if (!manifest.name && sourceManifest.name) {
        manifest.name = sourceManifest.name;
    }
    if (!manifest.description && sourceManifest.description) {
        manifest.description = sourceManifest.description;
    }
    if (!manifest.version || typeof manifest.version !== "object") {
        manifest.version = {};
    }
    if (!manifest.version.name) {
        manifest.version.name = sourceManifest.versionName || (sourceManifest.version && sourceManifest.version.name) || "";
    }
    if (!manifest.version.code) {
        manifest.version.code = sourceManifest.versionCode || (sourceManifest.version && sourceManifest.version.code) || "";
    }
    if (!manifest.plus && sourceManifest.plus) {
        manifest.plus = sourceManifest.plus;
    }
    if (!manifest["app-plus"] && sourceManifest["app-plus"]) {
        manifest["app-plus"] = sourceManifest["app-plus"];
    }

    return manifest;
}
`;
  const insertAfterDebugPattern = /function appendPackDebug\(entry\) \{[\s\S]*?\r?\n\}/;
  const insertAfterDebugMatch = source.match(insertAfterDebugPattern);
  if (!insertAfterDebugMatch) {
    throw new Error('未匹配到 appendPackDebug 代码块，无法注入 manifest 兼容 helper');
  }
  source = source.replace(insertAfterDebugPattern, `${insertAfterDebugMatch[0]}\n${normalizeHelper}`);
}

if (!source.includes('function ensureCloudManifestFields(manifest, sourceManifest)')) {
  const ensureHelper = `
function ensureCloudManifestFields(manifest, sourceManifest) {
    manifest = normalizeManifestCompat(manifest);
    sourceManifest = normalizeManifestCompat(sourceManifest);

    if (!manifest.id && sourceManifest.id) {
        manifest.id = sourceManifest.id;
    }
    if (!manifest.appid && sourceManifest.appid) {
        manifest.appid = sourceManifest.appid;
    }
    if (!manifest.name && sourceManifest.name) {
        manifest.name = sourceManifest.name;
    }
    if (!manifest.description && sourceManifest.description) {
        manifest.description = sourceManifest.description;
    }
    if (!manifest.version || typeof manifest.version !== "object") {
        manifest.version = {};
    }
    if (!manifest.version.name) {
        manifest.version.name = sourceManifest.versionName || (sourceManifest.version && sourceManifest.version.name) || "";
    }
    if (!manifest.version.code) {
        manifest.version.code = sourceManifest.versionCode || (sourceManifest.version && sourceManifest.version.code) || "";
    }
    if (!manifest.plus && sourceManifest.plus) {
        manifest.plus = sourceManifest.plus;
    }
    if (!manifest["app-plus"] && sourceManifest["app-plus"]) {
        manifest["app-plus"] = sourceManifest["app-plus"];
    }

    return manifest;
}
`;
  const insertAfterNormalizePattern = /function normalizeManifestCompat\(manifest\) \{[\s\S]*?\r?\n\}/;
  const insertAfterNormalizeMatch = source.match(insertAfterNormalizePattern);
  if (!insertAfterNormalizeMatch) {
    throw new Error('未匹配到 normalizeManifestCompat 代码块，无法注入云端 manifest helper');
  }
  source = source.replace(insertAfterNormalizePattern, `${insertAfterNormalizeMatch[0]}\n${ensureHelper}`);
}

if (!source.includes('function dirHasPackArtifacts(dirPath)')) {
  const containsAndroidPattern = /function containsAndroid\(params\) \{\r?\n[\s\S]*?\r?\n\}/;
  const containsAndroidMatch = source.match(containsAndroidPattern);

  const helpers = `function dirHasPackArtifacts(dirPath) {
    if (!dirPath) {
        return false;
    }

    try {
        if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
            return false;
        }
    } catch (e) {
        return false;
    }

    var indexFile = path.join(dirPath, "index.html");
    var assetsDir = path.join(dirPath, "assets");
    return fs.existsSync(indexFile) || (fs.existsSync(assetsDir) && fs.statSync(assetsDir).isDirectory());
}
`;

  if (!containsAndroidMatch) {
    throw new Error('未匹配到 containsAndroid 代码块，无法注入资源目录兜底');
  }
  source = source.replace(containsAndroidPattern, `${containsAndroidMatch[0]}\n\n${helpers}`);
}

if (!source.includes('function syncRuntimeAssetDirs(sourceRoot, targetRoot)')) {
  const dirHasPackArtifactsPattern = /function dirHasPackArtifacts\(dirPath\) \{[\s\S]*?\r?\n\}/;
  const dirHasPackArtifactsMatch = source.match(dirHasPackArtifactsPattern);
  const runtimeAssetHelpers = `
function ensureDirectorySync(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

function copyDirectorySync(sourceDir, targetDir) {
    ensureDirectorySync(targetDir);
    var entries = fs.readdirSync(sourceDir, { withFileTypes: true });
    for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        var sourcePath = path.join(sourceDir, entry.name);
        var targetPath = path.join(targetDir, entry.name);
        if (entry.isDirectory()) {
            copyDirectorySync(sourcePath, targetPath);
        } else {
            ensureDirectorySync(path.dirname(targetPath));
            fs.copyFileSync(sourcePath, targetPath);
        }
    }
}

function syncRuntimeAssetDirs(sourceRoot, targetRoot) {
    if (!sourceRoot || !targetRoot) {
        return;
    }

    ["img", "static"].forEach(function(dirName) {
        var sourceDir = path.join(sourceRoot, dirName);
        var targetDir = path.join(targetRoot, dirName);
        if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) {
            return;
        }
        if (fs.existsSync(targetDir)) {
            fs.rmSync(targetDir, { recursive: true, force: true });
        }
        copyDirectorySync(sourceDir, targetDir);
    });
}
`;

  if (!dirHasPackArtifactsMatch) {
    throw new Error('未匹配到 dirHasPackArtifacts 代码块，无法注入运行时资源同步 helper');
  }
  source = source.replace(dirHasPackArtifactsPattern, `${dirHasPackArtifactsMatch[0]}\n${runtimeAssetHelpers}`);
}

const resolvePackSourceDir = `function resolvePackSourceDir(request) {
    var projectDir = request.project;
    if (!projectutil.isUniAppVue(request)) {
        console.log("[ballshow-app-safe-pack] use project path: " + projectDir);
        return projectDir;
    }

    var compilePath = projectutil.getCompilePath(request);
    var distAppPath = path.join(projectDir, "dist", "build", "app");
    var compileIndexFile = util.isStringEmpty(compilePath) ? "" : path.join(compilePath, "index.html");
    var distAppIndexFile = path.join(distAppPath, "index.html");

    if (fs.existsSync(distAppIndexFile)) {
        console.log("[ballshow-app-safe-pack] use dist app path: " + distAppPath);
        return distAppPath;
    }

    if (dirHasPackArtifacts(distAppPath)) {
        console.log("[ballshow-app-safe-pack] fallback dist app path: " + distAppPath);
        return distAppPath;
    }

    if (!util.isStringEmpty(compilePath) && fs.existsSync(compileIndexFile)) {
        console.log("[ballshow-app-safe-pack] use compile path: " + compilePath);
        return compilePath;
    }

    if (dirHasPackArtifacts(compilePath)) {
        console.log("[ballshow-app-safe-pack] fallback compile path: " + compilePath);
        return compilePath;
    }

    console.log("[ballshow-app-safe-pack] fallback project path: " + projectDir);
    return projectDir;
}
`;

const resolvePattern = /function resolvePackSourceDir\(request\) \{[\s\S]*?\r?\n\}/;
if (resolvePattern.test(source)) {
  source = source.replace(resolvePattern, resolvePackSourceDir);
} else {
  const containsAndroidPattern = /function containsAndroid\(params\) \{\r?\n[\s\S]*?\r?\n\}/;
  const containsAndroidMatch = source.match(containsAndroidPattern);
  if (!containsAndroidMatch) {
    throw new Error('未匹配到 containsAndroid 代码块，无法注入 resolvePackSourceDir');
  }
  source = source.replace(containsAndroidPattern, `${containsAndroidMatch[0]}\n\n${resolvePackSourceDir}`);
}

source = source.replace(
  /    var projectDir = request\.project;\r?\n    if \(projectutil\.isUniAppVue\(request\)\) \{\r?\n        projectDir = projectutil\.getCompilePath\(request\);\r?\n    \}/,
  `    var projectDir = resolvePackSourceDir(request);`
);

source = source.replace(
  /async function makewgt\(request\) \{\r?\n(?:    appendPackDebug\(\{[\s\S]*?    \}\);\r?\n)?/,
  `async function makewgt(request) {
    appendPackDebug({
        stage: "enter-makewgt",
        requestKeys: request ? Object.keys(request).slice(0, 60) : [],
        projectPath: request && request.project ? request.project : "",
        compilePath: request && request.compilePath ? request.compilePath : "",
        nature: request && request.nature ? request.nature : "",
        manifastKeys: request && request.manifast ? Object.keys(request.manifast).slice(0, 40) : []
    });
`
);

source = source.replace(
  /(?:(?:    if \(!request\.manifast\.id && request\.manifast\.appid\) \{\r?\n        request\.manifast\.id = request\.manifast\.appid;\r?\n    \}\r?\n)?(?:    if \(!request\.manifast\.plus && request\.manifast\["app-plus"\]\) \{\r?\n        request\.manifast\.plus = request\.manifast\["app-plus"\];\r?\n    \}\r?\n)?)(?:    request\.manifast = normalizeManifestCompat\(request\.manifast \|\| \{\}\);\r?\n)*    var phoneModules = request\.platforms;\r?\n    var appid = request\.manifast\.id;\r?\n\r?\n    \/\/ 项目下的manifast\r?\n    var appConfig = request\.manifast;/,
  `    request.manifast = normalizeManifestCompat(request.manifast || {});
    var phoneModules = request.platforms;
    var appid = request.manifast.id;

    // 项目下的manifast
    var appConfig = request.manifast;`
);

source = source.replace(
  /    var projectDir = resolvePackSourceDir\(request\);\r?\n(?:    appendPackDebug\(\{[\s\S]*?    \}\);\r?\n)*/,
  `    var projectDir = resolvePackSourceDir(request);
    appendPackDebug({
        stage: "resolve-pack-source",
        nature: request.nature || "",
        projectPath: request.project || "",
        compilePath: request.compilePath || "",
        projectDir: projectDir,
        distAppPath: path.join(request.project, "dist", "build", "app"),
        distAppPlusPath: path.join(request.project, "dist", "build", "app-plus"),
        projectDirEntries: safeReadDir(projectDir)
    });
`
);

source = source.replace(
  /    appidDir = await projectResources\.copyPackAgeResources\(request, needConfusion, true, projectDir, appidDir, appConfigJson\);\r?\n(?:    appendPackDebug\(\{[\s\S]*?    \}\);\r?\n)*/,
  `    appidDir = await projectResources.copyPackAgeResources(request, needConfusion, true, projectDir, appidDir, appConfigJson);
    syncRuntimeAssetDirs(projectDir, appidDir);
    appendPackDebug({
        stage: "after-copy-package-resources",
        appidDir: appidDir,
        appidDirEntries: safeReadDir(appidDir),
        imgEntries: safeReadDir(path.join(appidDir, "img")),
        staticEntries: safeReadDir(path.join(appidDir, "static"))
    });
`
);

source = source.replace(
  /    var appConfigJson = .*manifestUtil\.setManifestDefaultValues\(appConfig, manifestFile, request, "ALL", false, debugMode\).*;/,
  `    var appConfigJson = normalizeManifestCompat(manifestUtil.setManifestDefaultValues(appConfig, manifestFile, request, "ALL", false, debugMode));
    if (!appConfigJson.plus && appConfig.plus) {
        appConfigJson.plus = appConfig.plus;
    }
    if (!appConfigJson["app-plus"] && appConfigJson.plus) {
        appConfigJson["app-plus"] = appConfigJson.plus;
    }
    if (!appConfigJson.plus && appConfigJson["app-plus"]) {
        appConfigJson.plus = appConfigJson["app-plus"];
    }
    if (appConfigJson.plus && !appConfigJson.plus.distribute && appConfig.plus && appConfig.plus.distribute) {
        appConfigJson.plus.distribute = appConfig.plus.distribute;
    }
    appendPackDebug({
        stage: "normalized-compiled-manifest",
        appConfigJsonKeys: appConfigJson ? Object.keys(appConfigJson).slice(0, 40) : [],
        compiledHasPlus: !!(appConfigJson && appConfigJson.plus),
        compiledHasDistribute: !!(appConfigJson && appConfigJson.plus && appConfigJson.plus.distribute),
        compiledHasAppPlus: !!(appConfigJson && appConfigJson["app-plus"])
    });`
);

source = source.replace(
  /    let data = JSON\.stringify\(appConfigJson\);\r?\n    fs\.writeFileSync\(appidDir \+ "\/manifest\.json", data\);/,
  `    appConfigJson = ensureCloudManifestFields(appConfigJson, appConfig);
    appendPackDebug({
        stage: "cloud-manifest-ready",
        manifestKeys: appConfigJson ? Object.keys(appConfigJson).slice(0, 40) : [],
        hasVersion: !!(appConfigJson && appConfigJson.version),
        versionName: appConfigJson && appConfigJson.version ? appConfigJson.version.name || "" : "",
        versionCode: appConfigJson && appConfigJson.version ? appConfigJson.version.code || "" : "",
        manifestName: appConfigJson && appConfigJson.name ? appConfigJson.name : "",
        manifestId: appConfigJson && appConfigJson.id ? appConfigJson.id : ""
    });
    let data = JSON.stringify(appConfigJson);
    fs.writeFileSync(appidDir + "/manifest.json", data);`
);

source = source.replace(
  /    await util\.zipRecource\(tmp,wgtfile\);\r?\n(?:    appendPackDebug\(\{[\s\S]*?    \}\);\r?\n)*/,
  `    await util.zipRecource(tmp,wgtfile);
    appendPackDebug({
        stage: "after-zip-resource",
        tmpDir: tmp,
        tmpEntries: safeReadDir(tmp),
        appidDir: appidDir,
        appidDirEntries: safeReadDir(appidDir),
        wgtfile: wgtfile,
        wgtExists: fs.existsSync(wgtfile),
        wgtSize: fs.existsSync(wgtfile) ? fs.statSync(wgtfile).size : 0
    });
`
);

source = source.replace(
  /        ret = \{ result: res \}/,
  `        ret = { result: res, zipFilePath: res }`
);

const makeappFunctionPattern = /async function makeapp\(params\) \{[\s\S]*?\r?\n\}/;
const makeappFunctionReplacement = `async function makeapp(params) {
    var ret;
    try {
        var res = await makewgt(params);
        ret = { result: res, zipFilePath: res };
    } catch (e) {
        var errorMessage = typeof e === 'string' ? e : ((e && e.stack) ? e.stack : ((e && e.message) ? e.message : JSON.stringify(e)));
        appendPackDebug({
            stage: "makeapp-catch",
            error: errorMessage
        });
        console.error("[ballshow-app-safe-pack] makeapp failed:", errorMessage);
        ret = { error: errorMessage };
        if (typeof e !== 'string') {
            var errMsg = "提交打包失败。原因: 本地资源生成失败。";
            let outputChannel = hbuilder.window.createOutputChannel("HBuilder");
            outputChannel.show();
            outputChannel.appendLine({ "line": errMsg, "level": 'error' });
            outputChannel.appendLine({ "line": errorMessage, "level": 'error' });
        }
    }

    return ret;
}`;

if (!makeappFunctionPattern.test(source)) {
  throw new Error('未匹配到 makeapp 函数，无法注入异常日志');
}

source = source.replace(makeappFunctionPattern, makeappFunctionReplacement);

if (source === original) {
  console.log('already-patched');
  process.exit(0);
}

fs.writeFileSync(target, source, 'utf8');
console.log('patched');
NODE

  "${node_wsl_path}" - "${project_resources_file_windows}" <<'NODE'
const fs = require('fs');

const target = process.argv[2];
if (!target) {
  throw new Error('缺少 projectresources PATCH_TARGET');
}

let source = fs.readFileSync(target, 'utf8');
const original = source;

const staleDistOverridePattern = /\r?\n\r?\n    if \(projectutil\.isUniAppVue\(project\) && project && project\.project\) \{\r?\n        var distCompilePath = util\.pathReplaceSlash\(path\.join\(project\.project, "dist", "build", "app-plus"\)\);\r?\n        var distIndexFile = path\.join\(distCompilePath, "index\.html"\);\r?\n        if \(fs\.existsSync\(distIndexFile\)\) \{\r?\n            sourceFile = distCompilePath;\r?\n        \}\r?\n    \}/g;
source = source.replace(staleDistOverridePattern, '');

if (source === original) {
  console.log('already-patched-projectresources');
  process.exit(0);
}

fs.writeFileSync(target, source, 'utf8');
console.log('patched-projectresources');
NODE

  log "已应用 app-safe-pack 补丁：${plugin_file_windows}"
}

main "$@"
