from __future__ import annotations

from typing import Mapping, TypedDict

from models import (
    CapabilityEntry,
    CapabilityGroups,
    DomElement,
    ManifestElement,
    ManifestElementJson,
    VisionElement,
    parse_raw_elements,
    parse_raw_vision_elements,
)
from normalizer import (
    FORM_KEYWORDS,
    RESULT_KEYWORDS,
    canonical_role,
    is_dom_candidate,
    looks_like_global_frame,
    normalize_text,
    stable_key,
    text_of,
)


class W2Confidence(TypedDict):
    elements: float
    capabilities: float


class W2Output(TypedDict):
    status: str
    url: str
    route: str
    title: str
    pageSummary: str
    elements: dict[str, ManifestElementJson]
    capabilities: CapabilityGroups
    confidence: W2Confidence
    warnings: list[str]
    errors: list[str]


def build_dom_indexes(dom_elements: list[DomElement]) -> tuple[dict[str, DomElement], dict[str, DomElement], dict[str, DomElement]]:
    by_key: dict[str, DomElement] = {}
    by_selector: dict[str, DomElement] = {}
    by_label_role: dict[str, DomElement] = {}
    for element in dom_elements:
        if element.key:
            by_key[element.key] = element
        if element.selector:
            by_selector[element.selector] = element
        label = normalize_text(element.label or element.text)
        role = canonical_role(element.role, element.label, element.text)
        if label:
            by_label_role[f"{role}:{label}"] = element
    return by_key, by_selector, by_label_role


def match_dom(
    vision: VisionElement,
    by_key: dict[str, DomElement],
    by_selector: dict[str, DomElement],
    by_label_role: dict[str, DomElement],
) -> DomElement | None:
    if vision.selector and vision.selector in by_selector:
        return by_selector[vision.selector]
    label = normalize_text(vision.label or vision.text)
    role = canonical_role(vision.role, vision.label, vision.text)
    if label and f"{role}:{label}" in by_label_role:
        return by_label_role[f"{role}:{label}"]
    if vision.source and vision.source in by_key:
        return by_key[vision.source]
    return None


def is_vision_global_frame(vision: VisionElement, dom: DomElement | None) -> bool:
    role = canonical_role(vision.role or (dom.role if dom else ""), vision.label, vision.text)
    label = vision.label or (dom.label if dom else "")
    text = vision.text or (dom.text if dom else "")
    selector = vision.selector or (dom.selector if dom else "")
    x = dom.x if dom else vision.x
    y = dom.y if dom else vision.y
    return looks_like_global_frame(vision.key, role, label, text, selector, x, y)


def merge_vision(vision: VisionElement, dom: DomElement | None, key: str) -> ManifestElement:
    label = vision.label or (dom.label if dom else "") or vision.text
    text = vision.text or (dom.text if dom else "")
    role = canonical_role(vision.role or (dom.role if dom else ""), label, text)
    confidence = vision.confidence if vision.confidence > 0 else 0.72
    if dom:
        confidence = max(confidence, 0.84)
    return ManifestElement(
        key=key,
        role=role,
        label=label,
        selector=(dom.selector if dom else "") or vision.selector,
        text=text,
        source="vision+dom" if dom else "vision",
        confidence=min(confidence, 0.99),
        x=dom.x if dom else vision.x,
        y=dom.y if dom else vision.y,
        width=dom.width if dom else vision.width,
        height=dom.height if dom else vision.height,
    )


def dom_to_manifest(element: DomElement, key: str) -> ManifestElement:
    label = element.label or element.text or key
    role = canonical_role(element.role, label, element.text)
    return ManifestElement(
        key=key,
        role=role,
        label=label,
        selector=element.selector,
        text=element.text,
        source="dom",
        confidence=0.68,
        x=element.x,
        y=element.y,
        width=element.width,
        height=element.height,
    )


def add_capability(groups: CapabilityGroups, group: str, key: str, element: ManifestElementJson) -> None:
    action_by_group = {
        "upload": "upload_user_asset",
        "forms": "set_form_value",
        "buttons": "trigger_button",
        "results": "read_result_summary",
    }
    entry: CapabilityEntry = {
        "elementKey": key,
        "label": text_of(element.get("label")),
        "action": action_by_group[group],
        "confidence": float(element.get("confidence", 0)),
    }
    groups[group].append(entry)


def infer_capabilities(elements: dict[str, ManifestElementJson]) -> CapabilityGroups:
    groups: CapabilityGroups = {"upload": [], "forms": [], "buttons": [], "results": []}
    for key, element in elements.items():
        role = text_of(element.get("role"))
        label = text_of(element.get("label"))
        text = text_of(element.get("text"))
        merged = f"{label} {text}"
        if role == "upload":
            add_capability(groups, "upload", key, element)
        elif role in ("textbox", "combobox", "tabs", "form") or any(keyword in merged for keyword in FORM_KEYWORDS):
            add_capability(groups, "forms", key, element)
        elif role in ("button", "link"):
            add_capability(groups, "buttons", key, element)
        if role in ("result", "list", "display"):
            add_capability(groups, "results", key, element)
        elif role not in ("button", "link") and any(keyword in merged for keyword in RESULT_KEYWORDS):
            add_capability(groups, "results", key, element)
    return groups


def average_confidence(elements: dict[str, ManifestElementJson]) -> float:
    if not elements:
        return 0.0
    values = [float(element.get("confidence", 0)) for element in elements.values()]
    return round(sum(values) / len(values), 4)


def collect_elements(dom_elements: list[DomElement], vision_elements: list[VisionElement]) -> dict[str, ManifestElementJson]:
    by_key, by_selector, by_label_role = build_dom_indexes(dom_elements)
    used_keys: set[str] = set()
    used_selectors: set[str] = set()
    elements: dict[str, ManifestElementJson] = {}

    for vision_element in vision_elements:
        dom = match_dom(vision_element, by_key, by_selector, by_label_role)
        if dom and not is_dom_candidate(dom):
            continue
        if is_vision_global_frame(vision_element, dom):
            continue
        role = canonical_role(vision_element.role, vision_element.label, vision_element.text)
        key = stable_key(vision_element.key, role, vision_element.label, vision_element.text, used_keys)
        merged = merge_vision(vision_element, dom, key)
        elements[key] = merged.to_json()
        if merged.selector:
            used_selectors.add(merged.selector)

    for dom_element in dom_elements:
        if not is_dom_candidate(dom_element) or dom_element.selector in used_selectors:
            continue
        role = canonical_role(dom_element.role, dom_element.label, dom_element.text)
        key = stable_key(dom_element.key, role, dom_element.label, dom_element.text, used_keys)
        merged = dom_to_manifest(dom_element, key)
        elements[key] = merged.to_json()
        if merged.selector:
            used_selectors.add(merged.selector)
    return elements


def build_structure(capture: Mapping[str, object], vision: Mapping[str, object]) -> W2Output:
    dom_elements = parse_raw_elements(capture.get("domElements"))
    vision_elements = parse_raw_vision_elements(vision.get("elements"))
    warnings = [] if vision_elements else ["vision.elements 为空，当前结果仅基于 DOM 候选元素推断。"]
    elements = collect_elements(dom_elements, vision_elements)
    capabilities = infer_capabilities(elements)
    element_confidence = average_confidence(elements)
    cap_count = sum(len(items) for items in capabilities.values())
    confidence: W2Confidence = {
        "elements": element_confidence,
        "capabilities": round(min(1.0, cap_count / max(1, len(elements))) * element_confidence, 4),
    }
    status = "ok" if elements else "failed"
    return {
        "status": status,
        "url": text_of(capture.get("url")),
        "route": text_of(capture.get("route")),
        "title": text_of(capture.get("title")),
        "pageSummary": text_of(vision.get("pageSummary")),
        "elements": elements,
        "capabilities": capabilities,
        "confidence": confidence,
        "warnings": warnings,
        "errors": [] if elements else ["未能生成可用 elements"],
    }
