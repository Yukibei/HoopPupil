from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Literal, TypedDict, cast


ElementRole = Literal["button", "textbox", "combobox", "link", "upload", "result", "generic"]


class RawElement(TypedDict, total=False):
    key: str
    tagName: str
    role: str
    label: str
    text: str
    testId: str
    ariaLabel: str
    selector: str
    x: float
    y: float
    width: float
    height: float


class RawVisionElement(TypedDict, total=False):
    key: str
    role: str
    label: str
    text: str
    selector: str
    source: str
    confidence: float
    x: float
    y: float
    width: float
    height: float


class ManifestElementJson(TypedDict, total=False):
    role: str
    label: str
    selector: str
    text: str
    source: str
    confidence: float
    x: float
    y: float
    width: float
    height: float


class CapabilityEntry(TypedDict):
    elementKey: str
    label: str
    action: str
    confidence: float


class CapabilityGroups(TypedDict):
    upload: list[CapabilityEntry]
    forms: list[CapabilityEntry]
    buttons: list[CapabilityEntry]
    results: list[CapabilityEntry]


@dataclass(frozen=True)
class DomElement:
    key: str
    tagName: str
    role: str
    label: str
    text: str
    testId: str
    ariaLabel: str
    selector: str
    x: float
    y: float
    width: float
    height: float

    @classmethod
    def from_raw(cls, raw: RawElement) -> "DomElement":
        return cls(
            key=str(raw.get("key", "")),
            tagName=str(raw.get("tagName", "")),
            role=str(raw.get("role", "")),
            label=str(raw.get("label", "")),
            text=str(raw.get("text", "")),
            testId=str(raw.get("testId", "")),
            ariaLabel=str(raw.get("ariaLabel", "")),
            selector=str(raw.get("selector", "")),
            x=float(raw.get("x", 0)),
            y=float(raw.get("y", 0)),
            width=float(raw.get("width", 0)),
            height=float(raw.get("height", 0)),
        )


@dataclass(frozen=True)
class VisionElement:
    key: str
    role: str
    label: str
    text: str
    selector: str
    source: str
    confidence: float
    x: float
    y: float
    width: float
    height: float

    @classmethod
    def from_raw(cls, raw: RawVisionElement) -> "VisionElement":
        return cls(
            key=str(raw.get("key", "")),
            role=str(raw.get("role", "")),
            label=str(raw.get("label", "")),
            text=str(raw.get("text", "")),
            selector=str(raw.get("selector", "")),
            source=str(raw.get("source", "")),
            confidence=float(raw.get("confidence", 0)),
            x=float(raw.get("x", 0)),
            y=float(raw.get("y", 0)),
            width=float(raw.get("width", 0)),
            height=float(raw.get("height", 0)),
        )


@dataclass(frozen=True)
class ManifestElement:
    key: str
    role: str
    label: str
    selector: str
    text: str
    source: str
    confidence: float
    x: float
    y: float
    width: float
    height: float

    def to_json(self) -> ManifestElementJson:
        value: ManifestElementJson = {
            "role": self.role,
            "label": self.label,
            "source": self.source,
            "confidence": round(self.confidence, 4),
        }
        if self.selector:
            value["selector"] = self.selector
        if self.text and self.text != self.label:
            value["text"] = self.text
        if self.width > 0 and self.height > 0:
            value["x"] = self.x
            value["y"] = self.y
            value["width"] = self.width
            value["height"] = self.height
        return value


@dataclass(frozen=True)
class CaptureResult:
    url: str
    route: str
    title: str
    screenshot_path: Path
    screenshot_base64: str
    dom_snapshot: str
    dom_elements: list[DomElement]

    def to_gateway_payload(self, prompt_hint: str, model: str) -> dict[str, Any]:
        return {
            "url": self.url,
            "route": self.route,
            "title": self.title,
            "screenshotBase64": self.screenshot_base64,
            "domSnapshot": self.dom_snapshot,
            "domElements": [asdict(element) for element in self.dom_elements],
            "promptHint": prompt_hint,
            "model": model,
        }


@dataclass(frozen=True)
class CliConfig:
    url: str
    output_dir: Path
    auth_state_path: Path | None
    sample_key: str
    fixture_dir: Path
    strict_workbench: bool
    backend_url: str
    token: str
    model: str
    prompt_hint: str
    timeout_ms: int
    skip_vision: bool
    print_json: bool


def parse_raw_elements(value: object) -> list[DomElement]:
    if not isinstance(value, list):
        return []
    items = cast(list[object], value)
    elements: list[DomElement] = []
    for item in items:
        if isinstance(item, dict):
            elements.append(DomElement.from_raw(cast(RawElement, item)))
    return elements


def parse_raw_vision_elements(value: object) -> list[VisionElement]:
    if not isinstance(value, list):
        return []
    items = cast(list[object], value)
    elements: list[VisionElement] = []
    for item in items:
        if isinstance(item, dict):
            elements.append(VisionElement.from_raw(cast(RawVisionElement, item)))
    return elements
