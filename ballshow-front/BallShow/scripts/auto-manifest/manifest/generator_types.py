from __future__ import annotations

from typing import NotRequired, TypedDict


class ElementValue(TypedDict, total=False):
    role: str
    label: str
    selector: str
    source: str
    confidence: float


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


class ManifestStep(TypedDict):
    action: str
    payload: dict[str, object]
    summary: str


class ManifestScript(TypedDict):
    key: str
    goal: str
    triggers: list[str]
    steps: list[ManifestStep]


class GeneratedManifest(TypedDict):
    pageKey: str
    route: str
    title: str
    description: str
    intentTags: list[str]
    parentPageKey: NotRequired[str]
    setupSteps: NotRequired[list[ManifestStep]]
    elements: dict[str, ElementValue]
    capabilities: CapabilityGroups
    scripts: list[ManifestScript]
    riskLevel: str
    requiresConfirm: bool
    inputSchema: dict[str, list[str]]
    outputSchema: dict[str, list[str]]


class W3Result(TypedDict):
    status: str
    manifest: GeneratedManifest
    confidence: dict[str, float]
    errors: list[str]
    manifestFilePath: NotRequired[str]
