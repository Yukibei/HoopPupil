from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml


@dataclass(frozen=True)
class VariantManifestEntry:
    config_file: Path | None = None
    checkpoint: Path | None = None
    num_classes: int | None = None
    camera_num: int | None = None
    view_num: int | None = None
    extra_opts: tuple[str, ...] = field(default_factory=tuple)


@dataclass(frozen=True)
class VariantManifest:
    file_path: Path | None
    entries: dict[str, VariantManifestEntry]

    def get(self, variant: str) -> VariantManifestEntry | None:
        return self.entries.get(variant)


def load_variant_manifest(manifest_file: Path | None) -> VariantManifest:
    if manifest_file is None:
        return VariantManifest(file_path=None, entries={})

    with manifest_file.open("r", encoding="utf-8") as handle:
        raw: dict[str, Any] = yaml.safe_load(handle) or {}

    variants_raw = raw.get("variants", {})
    entries = {
        str(name): _build_entry(entry_raw)
        for name, entry_raw in variants_raw.items()
        if isinstance(entry_raw, dict)
    }
    return VariantManifest(file_path=manifest_file, entries=entries)


def _build_entry(raw: dict[str, Any]) -> VariantManifestEntry:
    return VariantManifestEntry(
        config_file=_as_optional_path(raw.get("config_file")),
        checkpoint=_as_optional_path(raw.get("checkpoint")),
        num_classes=_as_optional_int(raw.get("num_classes")),
        camera_num=_as_optional_int(raw.get("camera_num")),
        view_num=_as_optional_int(raw.get("view_num")),
        extra_opts=tuple(str(item) for item in raw.get("extra_opts", [])),
    )


def _as_optional_path(raw: str | None) -> Path | None:
    if raw in (None, ""):
        return None
    return Path(raw)


def _as_optional_int(raw: Any) -> int | None:
    if raw is None:
        return None
    return int(raw)
