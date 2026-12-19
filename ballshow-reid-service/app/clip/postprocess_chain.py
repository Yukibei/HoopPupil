"""剪辑成片后的可选处理链。"""

from __future__ import annotations

import shutil
import tempfile
from pathlib import Path

from app.clip.audio import add_bgm, burn_subtitle
from app.clip.effects import apply_effect, remove_watermark
from app.clip.enhance import enhance_video
from app.clip.volume import volume_percent


def apply_trim_postprocess(rendered_path: Path, config: dict) -> Path:
    """按固定顺序执行 effect -> subtitle -> watermark -> enhance -> bgm。"""
    stages = _resolve_stages(config)
    if not stages:
        return rendered_path

    with tempfile.TemporaryDirectory(prefix="ballshow_trim_post_") as tmp:
        temp_dir = Path(tmp)
        current = rendered_path
        for index, stage in enumerate(stages, start=1):
            output = temp_dir / f"stage_{index}_{stage.__name__}.mp4"
            current = stage(current, output, _stage_config(stage, config))

        if current != rendered_path and current.exists() and current.stat().st_size > 0:
            shutil.copy2(current, rendered_path)
    return rendered_path


def _resolve_stages(config: dict) -> list:
    stages = []
    if _needs_effect(config):
        stages.append(apply_effect)
    if _needs_subtitle(config):
        stages.append(burn_subtitle)
    if _needs_watermark(config):
        stages.append(remove_watermark)
    if _needs_enhance(config):
        stages.append(enhance_video)
    if _needs_bgm(config):
        stages.append(add_bgm)
    return stages


def _needs_effect(config: dict) -> bool:
    filter_name = str(config.get("filter") or "none").lower()
    transition = str(config.get("transition") or "cut").lower()
    intro_outro = bool(config.get("intro_outro") or config.get("introOutro"))
    return filter_name != "none" or transition not in {"", "cut"} or intro_outro


def _needs_subtitle(config: dict) -> bool:
    text = str(config.get("subtitle_text") or config.get("subtitleText") or "").strip()
    return bool(text or config.get("auto_subtitle") or config.get("subtitle_enabled"))


def _needs_watermark(config: dict) -> bool:
    positions = config.get("watermark_positions") or config.get("watermarkPositions")
    return isinstance(positions, list) and bool(positions)


def _needs_enhance(config: dict) -> bool:
    modes = config.get("enhance_modes") or config.get("enhanceModes") or []
    resolution = str(config.get("output_resolution") or config.get("outputResolution") or "original").lower()
    return (isinstance(modes, list) and bool(modes)) or resolution not in {"", "original"}


def _needs_bgm(config: dict) -> bool:
    bgm = str(config.get("bgm") or "").strip().lower()
    return bool(bgm and bgm != "none")


def _stage_config(stage, config: dict) -> dict:
    if stage is add_bgm:
        payload = dict(config)
        payload["bgm_volume"] = volume_percent(config.get("bgm_volume") or config.get("bgmVolume"), 70)
        payload["original_volume"] = volume_percent(config.get("original_volume") or config.get("originalVolume"), 80)
        return payload
    return config
