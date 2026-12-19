"""Helpers for resilient runtime initialization."""

from __future__ import annotations

from dataclasses import replace
import logging
from typing import Any, Callable

from app.config import AppSettings
from app.reid.runtime.rerank_policy import build_rerank_policy
from app.reid.runtime.variant_selector import (
    STARTUP_FALLBACK_VARIANT,
    VariantSelection,
    resolve_variant_selection,
)

logger = logging.getLogger(__name__)


def initialize_runtime(
    settings: AppSettings,
    build_adapter: Callable[[Any], Any],
    load_gallery: Callable[[], Any],
) -> dict[str, Any]:
    rerank_policy = build_rerank_policy(settings.rerank)
    state: dict[str, Any] = {
        "settings": settings,
        "adapter": None,
        "gallery_index": None,
        "reid_ready": False,
        "variant_selection": _placeholder_selection(settings),
        "rerank_policy": rerank_policy,
        "startup_fallback_applied": False,
    }

    try:
        variant_selection = resolve_variant_selection(settings.model)
        adapter, gallery_index = _initialize_selection(variant_selection, build_adapter, load_gallery)
    except Exception as exc:
        fallback_selection = _resolve_startup_fallback(settings)
        if fallback_selection is None:
            logger.exception("ReID initialization failed, continuing with degraded mode: %s", exc)
            return state
        logger.warning(
            "ReID initialization failed for variant=%s, retrying fallback=%s: %s",
            settings.model.variant,
            fallback_selection.active_variant,
            exc,
        )
        try:
            adapter, gallery_index = _initialize_selection(fallback_selection, build_adapter, load_gallery)
        except Exception as fallback_exc:
            logger.exception(
                "ReID fallback initialization failed for requested=%s fallback=%s: %s",
                settings.model.variant,
                fallback_selection.active_variant,
                fallback_exc,
            )
            return state
        variant_selection = VariantSelection(
            requested_variant=settings.model.variant,
            active_variant=fallback_selection.active_variant,
            fallback_variant=fallback_selection.fallback_variant,
            source=fallback_selection.source,
            model_settings=fallback_selection.model_settings,
        )
        state["startup_fallback_applied"] = True

    state["adapter"] = adapter
    state["gallery_index"] = gallery_index
    state["reid_ready"] = True
    state["variant_selection"] = variant_selection
    return state


def _initialize_selection(
    variant_selection: VariantSelection,
    build_adapter: Callable[[Any], Any],
    load_gallery: Callable[[], Any],
) -> tuple[Any, Any]:
    adapter = build_adapter(variant_selection.model_settings)
    gallery_index = load_gallery()
    return adapter, gallery_index


def _resolve_startup_fallback(settings: AppSettings) -> VariantSelection | None:
    if (
        settings.model.variant == STARTUP_FALLBACK_VARIANT
        or settings.model.fallback_variant != STARTUP_FALLBACK_VARIANT
    ):
        return None
    fallback_settings = replace(settings.model, variant=settings.model.fallback_variant)
    return resolve_variant_selection(fallback_settings)


def _placeholder_selection(settings: AppSettings) -> VariantSelection:
    return VariantSelection(
        requested_variant=settings.model.variant,
        active_variant=settings.model.variant,
        fallback_variant=settings.model.fallback_variant,
        source="requested",
        model_settings=settings.model,
    )
