from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml


@dataclass
class ServiceSettings:
    host: str = "0.0.0.0"
    port: int = 8000
    allowed_extensions: list[str] = field(
        default_factory=lambda: [".jpg", ".jpeg", ".png"]
    )


@dataclass
class ModelSettings:
    type: str
    repo_root: Path
    config_file: Path
    checkpoint: Path
    device: str = "cuda:0"
    num_classes: int = 0
    camera_num: int = 0
    view_num: int = 1
    query_camid: int = 0
    query_viewid: int = 0
    extra_opts: list[str] = field(default_factory=list)
    variant: str = "base"
    fallback_variant: str = "base"
    manifest_file: Path | None = None


@dataclass
class RerankSettings:
    enabled: bool = False
    candidate_top_k: int = 20
    max_candidate_top_k: int = 50
    k1: int = 6
    k2: int = 2
    lambda_value: float = 0.5


@dataclass
class GallerySettings:
    image_dir: Path
    index_file: Path
    meta_file: Path
    batch_size: int = 32
    id_strategy: str = "filename"


@dataclass
class AppSettings:
    service: ServiceSettings
    model: ModelSettings
    gallery: GallerySettings
    rerank: RerankSettings


def _as_path(raw: str | Path) -> Path:
    return raw if isinstance(raw, Path) else Path(raw)


def _as_optional_path(raw: str | Path | None) -> Path | None:
    if raw in (None, ""):
        return None
    return _as_path(raw)


def _as_bool(raw: Any, default: bool = False) -> bool:
    if raw is None:
        return default
    if isinstance(raw, bool):
        return raw
    if isinstance(raw, str):
        return raw.strip().lower() in {"1", "true", "yes", "on"}
    return bool(raw)


def load_settings(config_path: str | Path) -> AppSettings:
    config_path = _as_path(config_path)
    with config_path.open("r", encoding="utf-8") as handle:
        raw: dict[str, Any] = yaml.safe_load(handle) or {}

    service_raw = raw.get("service", {})
    model_raw = raw.get("model", {})
    gallery_raw = raw.get("gallery", {})
    rerank_raw = raw.get("rerank", {})

    settings = AppSettings(
        service=ServiceSettings(
            host=service_raw.get("host", "0.0.0.0"),
            port=int(service_raw.get("port", 8000)),
            allowed_extensions=list(
                service_raw.get("allowed_extensions", [".jpg", ".jpeg", ".png"])
            ),
        ),
        model=ModelSettings(
            type=str(model_raw["type"]).lower(),
            repo_root=_as_path(model_raw["repo_root"]),
            config_file=_as_path(model_raw["config_file"]),
            checkpoint=_as_path(model_raw["checkpoint"]),
            device=str(model_raw.get("device", "cuda:0")),
            num_classes=int(model_raw.get("num_classes", 0)),
            camera_num=int(model_raw.get("camera_num", 0)),
            view_num=int(model_raw.get("view_num", 1)),
            query_camid=int(model_raw.get("query_camid", 0)),
            query_viewid=int(model_raw.get("query_viewid", 0)),
            extra_opts=list(model_raw.get("extra_opts", [])),
            variant=str(model_raw.get("variant", "base")),
            fallback_variant=str(model_raw.get("fallback_variant", "base")),
            manifest_file=_as_optional_path(model_raw.get("manifest_file")),
        ),
        gallery=GallerySettings(
            image_dir=_as_path(gallery_raw["image_dir"]),
            index_file=_as_path(gallery_raw["index_file"]),
            meta_file=_as_path(gallery_raw["meta_file"]),
            batch_size=int(gallery_raw.get("batch_size", 32)),
            id_strategy=str(gallery_raw.get("id_strategy", "filename")),
        ),
        rerank=RerankSettings(
            enabled=_as_bool(rerank_raw.get("enabled", False)),
            candidate_top_k=int(rerank_raw.get("candidate_top_k", 20)),
            max_candidate_top_k=int(rerank_raw.get("max_candidate_top_k", 50)),
            k1=int(rerank_raw.get("k1", 6)),
            k2=int(rerank_raw.get("k2", 2)),
            lambda_value=float(rerank_raw.get("lambda_value", 0.5)),
        ),
    )
    return settings
