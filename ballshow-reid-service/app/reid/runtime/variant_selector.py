from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from app.config import ModelSettings
from app.reid.runtime.variant_manifest import load_variant_manifest

SUPPORTED_RUNTIME_VARIANTS: tuple[str, ...] = ("base", "oaa", "oaa_jersey", "final_motion")
STARTUP_FALLBACK_VARIANT = "base"

_ALLOWED_ACTIVE_VARIANTS = set(SUPPORTED_RUNTIME_VARIANTS)
_EXTRA_OPT_PATH_KEYS = {"MODEL.PRETRAIN_PATH", "TEST.WEIGHT", "OUTPUT_DIR"}


@dataclass(frozen=True)
class VariantSelection:
    requested_variant: str
    active_variant: str
    fallback_variant: str
    source: str
    model_settings: ModelSettings


def resolve_variant_selection(settings: ModelSettings) -> VariantSelection:
    _validate_m2_boundary(settings)
    manifest = load_variant_manifest(settings.manifest_file)
    entry = manifest.get(settings.variant)
    if entry is None and settings.variant == "base":
        return VariantSelection(
            requested_variant=settings.variant,
            active_variant="base",
            fallback_variant=settings.fallback_variant,
            source="inline",
            model_settings=settings,
        )
    if entry is None:
        raise ValueError(f"Variant '{settings.variant}' is not defined in manifest")

    return VariantSelection(
        requested_variant=settings.variant,
        active_variant=settings.variant,
        fallback_variant=settings.fallback_variant,
        source="manifest",
        model_settings=_merge_variant_settings(settings, entry),
    )


def resolve_active_model_settings(settings: ModelSettings) -> ModelSettings:
    return resolve_variant_selection(settings).model_settings


def _validate_m2_boundary(settings: ModelSettings) -> None:
    if settings.variant not in _ALLOWED_ACTIVE_VARIANTS:
        supported = ", ".join(SUPPORTED_RUNTIME_VARIANTS)
        raise ValueError(f"Unsupported runtime variant for M2: {settings.variant}. Supported variants: {supported}")
    if settings.fallback_variant != STARTUP_FALLBACK_VARIANT:
        raise ValueError(f"Unsupported fallback variant for M2: {settings.fallback_variant}")


def _merge_variant_settings(settings: ModelSettings, entry) -> ModelSettings:
    return ModelSettings(
        type=settings.type,
        repo_root=settings.repo_root,
        config_file=_resolve_model_path(settings.repo_root, entry.config_file) or settings.config_file,
        checkpoint=_resolve_model_path(settings.repo_root, entry.checkpoint) or settings.checkpoint,
        device=settings.device,
        num_classes=entry.num_classes if entry.num_classes is not None else settings.num_classes,
        camera_num=entry.camera_num if entry.camera_num is not None else settings.camera_num,
        view_num=entry.view_num if entry.view_num is not None else settings.view_num,
        query_camid=settings.query_camid,
        query_viewid=settings.query_viewid,
        extra_opts=(
            _resolve_extra_opts(settings.repo_root, entry.extra_opts)
            if entry.extra_opts
            else list(settings.extra_opts)
        ),
        variant=settings.variant,
        fallback_variant=settings.fallback_variant,
        manifest_file=settings.manifest_file,
    )


def _resolve_model_path(repo_root: Path, raw_path: Path | None) -> Path | None:
    if raw_path is None:
        return None
    if raw_path.is_absolute():
        return raw_path
    return (repo_root / raw_path).resolve()


def _resolve_extra_opts(repo_root: Path, extra_opts: tuple[str, ...]) -> list[str]:
    resolved: list[str] = []
    index = 0
    while index < len(extra_opts):
        key = str(extra_opts[index])
        resolved.append(key)
        if index + 1 >= len(extra_opts):
            break
        value = str(extra_opts[index + 1])
        if key.upper().endswith("PATH") or key in _EXTRA_OPT_PATH_KEYS:
            candidate = Path(value)
            resolved.append(str(candidate if candidate.is_absolute() else (repo_root / candidate).resolve()))
        else:
            resolved.append(value)
        index += 2
    return resolved
