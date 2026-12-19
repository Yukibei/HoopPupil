from __future__ import annotations

import re
from pathlib import Path
from typing import Sequence, cast
from urllib.parse import parse_qs, urlparse

from generator_types import (
    CapabilityEntry,
    CapabilityGroups,
    ElementValue,
    GeneratedManifest,
    ManifestScript,
    ManifestStep,
    W3Result,
)
from profiles import GENERIC_TITLES, PAGE_PROFILES
from renderer import render_manifest_js


REQUIRED_FIELDS = ("pageKey", "route", "title", "description")
ACTION_KEYWORDS = ("开始", "生成", "分析", "鉴定", "提交", "搜索", "检索", "查询", "识别", "对比", "PK", "报告")
PRIMARY_TRIGGER_PREFIXES = ("开始", "生成", "提交", "搜索", "检索", "查询", "识别", "鉴定")
GLOBAL_TRIGGER_LABELS = (
    "首页",
    "数据大屏",
    "一键集锦",
    "AI 助手",
    "AI展示台",
    "聊天消息",
    "HOVER ME CHECK IT ON GITHUB",
    "打开小龙虾聊天窗口",
    "Refresh",
)


def text_of(value: object) -> str:
    return value if isinstance(value, str) else ""


def list_of_dicts(value: object) -> list[dict[str, object]]:
    if not isinstance(value, list):
        return []
    return [cast(dict[str, object], item) for item in value if isinstance(item, dict)]


def route_to_page_key(route: str) -> str:
    parts = [part for part in route.split("/") if part]
    key = parts[-1] if parts else "home"
    return re.sub(r"[^a-zA-Z0-9-]+", "-", key).strip("-").lower() or "page"


def infer_page_key(route: str, url: str, override: str = "") -> str:
    if override:
        return override

    parsed = urlparse(url)
    path = parsed.path or route
    query = parse_qs(parsed.query)
    if path == "/reid/smart-search":
        mode = (query.get("mode") or [""])[0]
        if mode == "image":
            return "reid-image-search"
        if mode == "video":
            return "reid-video-search"
    if path == "/lifestyle/market" and (query.get("tab") or [""])[0] == "verify":
        return "shoe-verify"
    return route_to_page_key(route)


def manifest_file_name(page_key: str) -> str:
    parts = [part for part in page_key.split("-") if part]
    if not parts:
        return "pageAutoManifest.js"
    camel = parts[0] + "".join(part[:1].upper() + part[1:] for part in parts[1:])
    return f"{camel}AutoManifest.js"


def element_label(elements: dict[str, ElementValue], key: str) -> str:
    element = elements.get(key, {})
    return text_of(element.get("label")) or key


def normalize_elements(raw_elements: object) -> dict[str, ElementValue]:
    if not isinstance(raw_elements, dict):
        return {}
    elements: dict[str, ElementValue] = {}
    for key, raw_value in raw_elements.items():
        if not isinstance(key, str) or not isinstance(raw_value, dict):
            continue
        value = cast(dict[str, object], raw_value)
        elements[key] = {
            "role": text_of(value.get("role")),
            "label": text_of(value.get("label")),
            "selector": text_of(value.get("selector")),
            "source": text_of(value.get("source")),
            "confidence": float(value.get("confidence", 0)),
        }
    return elements


def apply_profile_elements(page_key: str, elements: dict[str, ElementValue]) -> dict[str, ElementValue]:
    profile = PAGE_PROFILES.get(page_key)
    if not profile or "elements" not in profile:
        return elements
    merged = dict(elements)
    for key, profile_element in profile["elements"].items():
        current = dict(merged.get(key, {}))
        current["role"] = profile_element["role"]
        current["label"] = profile_element["label"]
        current["source"] = text_of(current.get("source")) or "profile"
        current["confidence"] = max(float(current.get("confidence", 0.0)), 0.74)
        merged[key] = cast(ElementValue, current)
    return merged


def normalize_capabilities(value: object) -> CapabilityGroups:
    groups: CapabilityGroups = {"upload": [], "forms": [], "buttons": [], "results": []}
    if not isinstance(value, dict):
        return groups
    for group in groups:
        for item in list_of_dicts(value.get(group)):
            groups[group].append({
                "elementKey": text_of(item.get("elementKey")),
                "label": text_of(item.get("label")),
                "action": text_of(item.get("action")),
                "confidence": float(item.get("confidence", 0)),
            })
    return groups


def pick_title(page_key: str, w2: dict[str, object]) -> tuple[str, float]:
    raw_title = text_of(w2.get("title")).strip()
    if raw_title not in GENERIC_TITLES:
        return raw_title, 0.86
    profile = PAGE_PROFILES.get(page_key)
    if profile:
        return profile["title"], 0.9
    return page_key.replace("-", " ").title(), 0.62


def pick_description(page_key: str, title: str, w2: dict[str, object]) -> tuple[str, float]:
    profile = PAGE_PROFILES.get(page_key)
    if profile:
        return profile["description"], 0.84
    summary = text_of(w2.get("pageSummary")).strip()
    if summary:
        return summary, 0.78
    return f"{title}页面，提供页面导航、核心操作和结果查看能力。", 0.62


def infer_tags(page_key: str, title: str, description: str, elements: dict[str, ElementValue]) -> list[str]:
    tags: list[str] = []
    profile = PAGE_PROFILES.get(page_key)
    if profile:
        tags.extend(profile["tags"])
    for value in [title, description, *[text_of(item.get("label")) for item in elements.values()]]:
        for token in re.split(r"[，,、/\s]+", value):
            token = token.strip()
            if 2 <= len(token) <= 10 and token not in tags:
                tags.append(token)
    return tags[:8] if len(tags) >= 3 else [title, page_key, "页面操作"]


def intent_keywords(tags: list[str], title: str) -> set[str]:
    keywords = {keyword for keyword in ACTION_KEYWORDS if keyword in title}
    for tag in tags:
        if tag:
            keywords.add(tag)
        for keyword in ACTION_KEYWORDS:
            if keyword in tag:
                keywords.add(keyword)
    return keywords


def is_business_button(item: CapabilityEntry, elements: dict[str, ElementValue], keywords: set[str]) -> bool:
    element = elements.get(item["elementKey"], {})
    label = item["label"]
    if text_of(element.get("role")) != "button":
        return False
    if any(label == global_label or global_label in label for global_label in GLOBAL_TRIGGER_LABELS):
        return False
    return any(keyword and keyword in label for keyword in keywords)


def pick_primary_button(
    capabilities: CapabilityGroups,
    elements: dict[str, ElementValue],
    tags: list[str],
    title: str,
) -> CapabilityEntry | None:
    buttons = capabilities["buttons"]
    if not buttons:
        return None
    keywords = intent_keywords(tags, title)
    scored: list[tuple[int, CapabilityEntry]] = []
    for index, item in enumerate(buttons):
        if not is_business_button(item, elements, keywords):
            continue
        label = item["label"]
        score = 100 - index
        if label.startswith(PRIMARY_TRIGGER_PREFIXES):
            score += 420
        if any(keyword in label for keyword in ACTION_KEYWORDS):
            score += 200
        if any(keyword in label for keyword in keywords):
            score += 80
        scored.append((score, item))
    return max(scored, key=lambda item: item[0])[1] if scored else None


def add_highlight_step(steps: list[ManifestStep], page_key: str, key: str, summary: str) -> None:
    steps.append({"action": "highlight", "payload": {"pageKey": page_key, "targetKey": key}, "summary": summary})


def build_script(
    page_key: str,
    route: str,
    title: str,
    tags: list[str],
    capabilities: CapabilityGroups,
    elements: dict[str, ElementValue],
) -> ManifestScript:
    steps: list[ManifestStep] = [{"action": "navigate", "payload": {"route": route}, "summary": title}]
    if capabilities["upload"]:
        steps.append({"action": "upload_user_asset", "payload": {"pageKey": page_key}, "summary": "上传用户素材"})
        add_highlight_step(steps, page_key, capabilities["upload"][0]["elementKey"], "上传区")
    if capabilities["forms"]:
        add_highlight_step(steps, page_key, capabilities["forms"][0]["elementKey"], "表单区域")
    button = pick_primary_button(capabilities, elements, tags, title)
    if button:
        steps.append({
            "action": "trigger_button",
            "payload": {"pageKey": page_key, "buttonKey": button["elementKey"]},
            "summary": button["label"] or "触发主操作",
        })
    if capabilities["results"]:
        add_highlight_step(steps, page_key, capabilities["results"][0]["elementKey"], "结果区域")
        steps.append({"action": "read_result_summary", "payload": {"pageKey": page_key}, "summary": "读取结果摘要"})
    return {"key": f"{page_key}-auto", "goal": title, "triggers": tags[:6], "steps": steps}


def build_manifest(w2: dict[str, object], page_key: str = "", route: str = "") -> GeneratedManifest:
    final_route = route or text_of(w2.get("route")) or "/"
    page_key = infer_page_key(final_route, text_of(w2.get("url")), page_key)
    profile = PAGE_PROFILES.get(page_key)
    elements = apply_profile_elements(page_key, normalize_elements(w2.get("elements")))
    capabilities = normalize_capabilities(w2.get("capabilities"))
    title, _ = pick_title(page_key, w2)
    description, _ = pick_description(page_key, title, w2)
    tags = infer_tags(page_key, title, description, elements)
    input_required = list(profile.get("inputRequired", [])) if profile and "inputRequired" in profile else (["asset"] if capabilities["upload"] else [])
    input_optional = list(profile.get("inputOptional", [])) if profile and "inputOptional" in profile else [item["elementKey"] for item in capabilities["forms"]]
    output_fields = list(profile.get("outputFields", [])) if profile and "outputFields" in profile else (["summary"] if capabilities["results"] else [])
    manifest: GeneratedManifest = {
        "pageKey": page_key,
        "route": final_route,
        "title": title,
        "description": description,
        "intentTags": tags,
        "elements": elements,
        "capabilities": capabilities,
        "scripts": [build_script(page_key, final_route, title, tags, capabilities, elements)],
        "riskLevel": "low",
        "requiresConfirm": False,
        "inputSchema": {"required": input_required, "optional": input_optional},
        "outputSchema": {"fields": output_fields},
    }
    if profile and profile.get("parentPageKey"):
        manifest["parentPageKey"] = str(profile["parentPageKey"])
    if profile and profile.get("setupSteps"):
        manifest["setupSteps"] = list(profile["setupSteps"])
    return manifest


def validate_manifest(manifest: GeneratedManifest) -> list[str]:
    errors: list[str] = []
    for field in REQUIRED_FIELDS:
        if not manifest.get(field):
            errors.append(f"缺少必填字段: {field}")
    if not manifest["scripts"] or not manifest["scripts"][0]["steps"]:
        errors.append("scripts 不能为空")
    return errors


def build_confidence(page_key: str, w2: dict[str, object], manifest: GeneratedManifest) -> dict[str, float]:
    title_confidence = pick_title(page_key, w2)[1]
    description_confidence = pick_description(page_key, manifest["title"], w2)[1]
    w2_confidence = w2.get("confidence") if isinstance(w2.get("confidence"), dict) else {}
    caps = cast(dict[str, object], w2_confidence).get("capabilities", 0.0)
    return {
        "title": title_confidence,
        "description": description_confidence,
        "intentTags": 0.78 if PAGE_PROFILES.get(page_key) else 0.62,
        "capabilities": float(caps),
        "scripts": 0.68 if manifest["scripts"][0]["steps"] else 0.0,
    }


def generate(
    w2: dict[str, object],
    output_dir: Path | None = None,
    import_path: str = "../manifest/createPageManifest.js",
    page_key: str = "",
    route: str = "",
) -> W3Result:
    manifest = build_manifest(w2, page_key=page_key, route=route)
    errors = validate_manifest(manifest)
    result: W3Result = {
        "status": "ok" if not errors else "failed",
        "manifest": manifest,
        "confidence": build_confidence(manifest["pageKey"], w2, manifest),
        "errors": errors,
    }
    if output_dir:
        output_dir.mkdir(parents=True, exist_ok=True)
        file_path = output_dir / manifest_file_name(manifest["pageKey"])
        file_path.write_text(render_manifest_js(manifest, import_path), encoding="utf-8")
        result["manifestFilePath"] = str(file_path)
    return result
