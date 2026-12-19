from __future__ import annotations

import logging
import shutil
import tempfile
from pathlib import Path

from app.clip.audio import add_bgm, burn_subtitle
from app.clip.frames import has_audio_stream
from app.clip.postprocess.voiceover import add_voiceover, build_default_voiceover_text
from app.clip.scoring_models import ScoreEventPayload

logger = logging.getLogger(__name__)

_ACTION_SUBTITLE_HINTS: dict[str, str] = {
    "three_pointer": "外线三分直接开火",
    "two_pointer": "中距离稳稳终结",
    "dunk": "强势暴扣直接点燃",
    "free_throw": "关键罚球稳稳拿下",
    "block": "防守封盖直接拒绝",
    "steal": "抢断反击一气呵成",
}
_TRIGGER_HINTS: tuple[tuple[str, str], ...] = (
    ("三分", "外线三分直接开火"),
    ("扣篮", "强势暴扣直接点燃"),
    ("暴扣", "强势暴扣直接点燃"),
    ("罚球", "关键罚球稳稳拿下"),
    ("封盖", "防守封盖直接拒绝"),
    ("抢断", "抢断反击一气呵成"),
    ("反击", "快攻反击继续提速"),
    ("上篮", "突破上篮完成终结"),
    ("投篮", "出手果断完成终结"),
)


def finalize_scoring_highlight(
    output_path: Path,
    events: list[ScoreEventPayload],
    segment_count: int,
    config: dict[str, object] | None = None,
) -> Path:
    options = dict(config or {})
    subtitle_enabled = _as_bool(options.get("auto_finish_subtitle", options.get("autoFinishSubtitle")), True)
    voiceover_enabled = _as_bool(options.get("auto_finish_voiceover", options.get("autoFinishVoiceover")), False)
    bgm_enabled = _as_bool(options.get("auto_finish_bgm", options.get("autoFinishBgm")), False)
    if not subtitle_enabled and not voiceover_enabled and not bgm_enabled:
        return output_path

    current = output_path
    temp_root = output_path.parent if output_path.parent.exists() else Path.cwd()
    with tempfile.TemporaryDirectory(prefix="ballshow_finish_", dir=str(temp_root)) as tmp:
        temp_dir = Path(tmp)
        if subtitle_enabled:
            subtitle_output = temp_dir / "highlight_subtitle.mp4"
            subtitle_config = _build_subtitle_config(options, events, current)
            current = _run_subtitle_stage(current, subtitle_output, subtitle_config) or current

        if bgm_enabled:
            bgm_output = temp_dir / "highlight_bgm.mp4"
            current = _run_bgm_stage(current, bgm_output, options) or current

        if voiceover_enabled:
            voiceover_output = temp_dir / "highlight_voiceover.mp4"
            voiceover_text = str(
                options.get("voiceover_text")
                or options.get("voiceoverText")
                or build_default_voiceover_text(
                    events,
                    segment_count,
                    player_name=_resolve_player_name(options),
                )
            ).strip()
            current = _run_voiceover_stage(current, voiceover_output, voiceover_text, options) or current

        if current != output_path and current.exists():
            if output_path.exists():
                output_path.unlink()
            shutil.move(str(current), str(output_path))
    return output_path


def _run_bgm_stage(input_path: Path, output_path: Path, config: dict[str, object]) -> Path | None:
    try:
        add_bgm(input_path, output_path, config)
    except Exception as exc:
        logger.warning("默认配乐阶段跳过: %s", exc)
        return None
    return output_path if output_path.exists() else None


def _run_subtitle_stage(input_path: Path, output_path: Path, config: dict[str, object]) -> Path | None:
    try:
        burn_subtitle(input_path, output_path, config)
    except Exception as exc:
        logger.warning("默认字幕阶段跳过: %s", exc)
        return None
    return output_path if output_path.exists() else None


def _run_voiceover_stage(
    input_path: Path,
    output_path: Path,
    narration_text: str,
    config: dict[str, object],
) -> Path | None:
    if not narration_text:
        return None
    try:
        add_voiceover(input_path, output_path, narration_text, config)
    except Exception as exc:
        logger.warning("默认配音阶段跳过: %s", exc)
        return None
    return output_path if output_path.exists() else None


def _build_subtitle_config(
    source: dict[str, object],
    events: list[ScoreEventPayload],
    input_path: Path,
) -> dict[str, object]:
    config = dict(source)
    config.setdefault("language", "zh")
    config.setdefault("auto_subtitle", True)
    config.setdefault("subtitle_style", "modern")
    config.setdefault("font_size", 18)
    config.setdefault("subtitle_highlight", True)
    config.setdefault("subtitle_enhance", True)
    config.setdefault("auto_title", True)
    config.setdefault("subtitle_text", "")
    subtitle_text = str(config.get("subtitle_text") or config.get("subtitleText") or "").strip()
    if not subtitle_text and not has_audio_stream(input_path):
        fallback_phrases = _build_event_subtitle_phrases(events)
        if fallback_phrases:
            config["subtitle_text"] = "|".join(fallback_phrases)
            config["auto_subtitle"] = False
    return config


def _as_bool(value: object, default: bool) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"0", "false", "off", "no"}:
            return False
        if normalized in {"1", "true", "on", "yes"}:
            return True
    return bool(value)


def _build_event_subtitle_phrases(events: list[ScoreEventPayload]) -> list[str]:
    phrases: list[str] = []
    highlight_events = [event for event in events if bool(event.get("is_highlight"))]
    for event in highlight_events[:3]:
        action_type = _normalize_action_type(event.get("action_type"))
        phrase = _ACTION_SUBTITLE_HINTS.get(action_type)
        if not phrase:
            phrase = _phrase_from_trigger(str(event.get("trigger") or ""))
        if phrase and phrase not in phrases:
            phrases.append(phrase)
    if phrases:
        return phrases
    return ["高光回合已经就位", "关键终结一气呵成"]


def _phrase_from_trigger(trigger: str) -> str:
    text = str(trigger or "")
    for keyword, phrase in _TRIGGER_HINTS:
        if keyword in text:
            return phrase
    return "高光回合不容错过"


def _normalize_action_type(action_type: object) -> str:
    return str(action_type or "").strip().lower()


def _resolve_player_name(options: dict[str, object]) -> str:
    return str(
        options.get("target_player_name")
        or options.get("targetPlayerName")
        or options.get("player_name")
        or options.get("playerName")
        or ""
    ).strip()
