from __future__ import annotations

import json

from generator_types import GeneratedManifest


def render_manifest_js(manifest: GeneratedManifest, import_path: str = "../manifest/createPageManifest.js") -> str:
    body = json.dumps(manifest, ensure_ascii=False, indent=2)
    title = manifest["title"]
    return (
        f"import {{ createPageManifest }} from '{import_path}'\n\n"
        f"const manifest = {body}\n\n"
        "manifest.interpretResult = function interpretResult(data) {\n"
        f"  if (!data) return '{title}任务已提交。'\n"
        f"  return '{title}已返回结果，请查看页面结果区域。'\n"
        "}\n\n"
        "export default createPageManifest(manifest)\n"
    )
