from __future__ import annotations

from app.adapters.base import BaseReIDAdapter
from app.adapters.clipreid import ClipReIDAdapter
from app.adapters.transreid import TransReIDAdapter
from app.config import ModelSettings
from app.reid.runtime.variant_selector import resolve_active_model_settings


def build_adapter(settings: ModelSettings) -> BaseReIDAdapter:
    active_settings = resolve_active_model_settings(settings)
    if active_settings.type == "transreid":
        return TransReIDAdapter(active_settings)
    if active_settings.type == "clipreid":
        return ClipReIDAdapter(active_settings)
    raise ValueError(f"Unsupported model type: {active_settings.type}")
