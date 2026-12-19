from __future__ import annotations

import logging
import os
from pathlib import Path
from types import SimpleNamespace

import cv2

from app.clip.scoring_config import DEFAULT_SCORING_OPTIONS, as_bool, build_phase2_params, optional_int, optional_str
from app.clip.scoring_models import ScoreEventPayload, ScoringResult
from app.clip.cache_summary import cache_has_scoring_signals
from app.clip.selection import (
    allow_global_motion_fallback,
    filter_personal_highlight_events,
    select_motion_fallback_events,
)
from app.clip.postprocess import finalize_scoring_highlight
from app.clip.detection_phase import (
    DetectionSamplingStats,
    build_detection_cache,
    build_empty_detection_cache,
)
from app.clip.highlight_fallback import MotionHotspot, detect_motion_hotspots
from app.demo.scoring.identity import GalleryIdentityResolver
from app.demo.scoring.cache import make_cache_path
from app.demo.scoring.detector import BasketballDetector
from app.demo.scoring.highlight import generate_scoring_highlight, limit_score_events
from app.demo.scoring.scorer import ScoreEvent
from app.service_env import load_service_env

logger = logging.getLogger(__name__)
load_service_env()


def run_phase1(
    video_path: str,
    cache_dir: str = "output/cache",
    rf_api_key: str | None = None,
    rf_primary_model: str = "basketball-xil7x/1",
    rf_assist_model: str = "basketball-w2xcw/1",
    rf_confidence: float = 0.3,
    detect_interval: int = 1,
) -> Path:
    """Phase1: detect basketball-related targets and save frame cache."""
    api_key = rf_api_key or os.getenv("ROBOFLOW_API_KEY")
    if not api_key:
        return _build_phase1_fallback_cache(
            video_path=video_path,
            cache_dir=cache_dir,
            detect_interval=detect_interval,
            reason="Missing Roboflow API key",
        )

    try:
        detector = BasketballDetector(
            api_key=api_key,
            primary_model=rf_primary_model,
            assist_model=rf_assist_model,
            confidence=rf_confidence,
        )
        result = build_detection_cache(
            video_path=video_path,
            cache_dir=cache_dir,
            detector=detector,
            detect_interval=detect_interval,
            progress_callback=_log_phase1_progress,
        )
    except Exception as exc:
        return _build_phase1_fallback_cache(
            video_path=video_path,
            cache_dir=cache_dir,
            detect_interval=detect_interval,
            reason=str(exc),
            exc=exc,
        )

    logger.info(
        "Phase1 finished: cache=%s total_frames=%d sampled_frames=%d detect_interval=%d",
        result.cache_path,
        result.total_frames,
        result.sampled_frames,
        result.detect_interval,
    )
    return result.cache_path


def run_phase2(
    video_path: str,
    cache_path: Path,
    output_path: str,
    person_id: int | None = None,
    clip_count: int | None = None,
    reference_segments: list[dict[str, object]] | None = None,
    postprocess_config: dict[str, object] | None = None,
    render_output: bool = True,
    **kwargs: object,
) -> ScoringResult:
    """Phase2: replay detections from cache and generate scoring highlight."""
    params = build_phase2_params(kwargs)
    target_player_id = optional_int(kwargs.get("target_player_id") or kwargs.get("targetPlayerId"))
    target_img_id = optional_str(kwargs.get("target_img_id") or kwargs.get("targetImgId"))
    target_player_name = optional_str(kwargs.get("target_player_name") or kwargs.get("targetPlayerName"))
    args = SimpleNamespace(
        video=video_path,
        output=output_path,
        person_id=person_id,
        target_player_id=target_player_id,
        target_img_id=target_img_id,
        target_player_name=target_player_name,
        personal_highlight_only=as_bool(
            kwargs.get("personal_highlight_only") or kwargs.get("personalHighlightOnly"),
        ),
        reference_segments=reference_segments or [],
        clip_count=clip_count or 0,
        log_dir=params.pop("log_dir", "logs/scoring"),
        identity_resolver=_build_identity_resolver(target_player_id, target_img_id),
        **params,
    )

    if cache_path.exists() and not cache_has_scoring_signals(cache_path):
        logger.info("Detection cache has no scoring signals, skip Phase2 replay and use fallback candidates")
        loaded_events = []
    else:
        loaded_events = _load_phase2_events(args, cache_path)
    events = filter_personal_highlight_events(loaded_events, args)
    highlight_events = [e for e in events if e.is_highlight_worthy]

    # ── 帧差法运动热点补充：scoring 检测到的高光事件不足时启用 ──
    fallback_events: list[ScoreEvent] = []
    allow_motion_fallback = allow_global_motion_fallback(args)
    if len(highlight_events) < _MIN_HIGHLIGHT_COUNT and allow_motion_fallback:
        logger.info(
            "Scoring 检测到高光事件仅 %d 个 (< %d)，启用运动热点补充...",
            len(highlight_events), _MIN_HIGHLIGHT_COUNT,
        )
        hotspots = detect_motion_hotspots(
            video_path,
            max_count=max(4, (clip_count or 4) - len(highlight_events)),
        )
        fallback_events = _hotspots_to_events(hotspots, loaded_events)
        if fallback_events:
            logger.info("运动热点补充了 %d 个候选事件", len(fallback_events))
            events = filter_personal_highlight_events(events + fallback_events, args)

    # ── VLM 审核：对所有候选片段做视觉二次确认 ──
    _set_vlm_review_context(
        personal_highlight_only=bool(getattr(args, "personal_highlight_only", False)),
        target_player_id=getattr(args, "target_player_id", None),
        target_img_id=getattr(args, "target_img_id", None),
        target_player_name=getattr(args, "target_player_name", ""),
    )
    try:
        events = _apply_vlm_review(events, video_path)
    finally:
        _clear_vlm_review_context()

    # ── PP-TSM 动作识别增强：为事件补充动作类型标签 ──
    events = _apply_action_recognition(events, video_path)

    selected_events = _select_highlight_events(events, clip_count)
    if not selected_events and allow_motion_fallback:
        selected_events = _select_motion_fallback_events(events, clip_count)
        if selected_events:
            logger.info(
                "未确认到正式高光事件，保留 %d 个运动热点候选用于保底出片",
                len(selected_events),
            )
    elif not selected_events:
        logger.info(
            "Personal highlight mode found no valid highlight events, skip global fallback: target_player_id=%s target_img_id=%s",
            getattr(args, "target_player_id", None),
            getattr(args, "target_img_id", None),
        )
    selected_frames = {event.frame_idx for event in selected_events}
    payloads = [_event_to_dict(event, selected_frames) for event in events]

    if not render_output:
        return ScoringResult(
            output_path="",
            duration_sec=0.0,
            segment_count=len(selected_events),
            events=payloads,
            cache_path=str(cache_path),
            phase="editing",
        )

    out = Path(output_path)
    if not out.exists() and selected_events:
        _render_highlight_from_selected_events(
            args=args,
            video_path=video_path,
            output_path=out,
            selected_events=selected_events,
        )

    if out.exists() and selected_events:
        out = finalize_scoring_highlight(
            output_path=out,
            events=payloads,
            segment_count=len(selected_events),
            config=postprocess_config,
        )

    if not out.exists():
        return ScoringResult(
            output_path="",
            duration_sec=0.0,
            segment_count=0,
            events=payloads,
            cache_path=str(cache_path),
            phase="scoring",
        )

    return ScoringResult(
        output_path=str(out),
        duration_sec=_read_video_duration(out),
        segment_count=len(selected_events),
        events=payloads,
        cache_path=str(cache_path),
        phase="done",
    )


# 高光事件低于此数量时启用运动热点补充
_MIN_HIGHLIGHT_COUNT = 2


def _hotspots_to_events(
    hotspots: list[MotionHotspot],
    existing_events: list[ScoreEvent],
) -> list[ScoreEvent]:
    """将运动热点转为 ScoreEvent（标记为 MEDIUM 级别、trigger=motion_fallback）。

    跳过与已有事件时间过近的热点（<3秒）。
    """
    from app.demo.scoring.rules import ConfirmLevel

    existing_times = {e.time_sec for e in existing_events}
    fallback: list[ScoreEvent] = []
    for hotspot in hotspots:
        if any(abs(hotspot.time_sec - t) < 3.0 for t in existing_times):
            continue
        fallback.append(ScoreEvent(
            frame_idx=int(hotspot.time_sec * 30),  # 近似帧号
            time_sec=hotspot.time_sec,
            person_id=None,
            confidence=round(min(0.5, hotspot.motion_score / 20.0), 3),
            level=ConfirmLevel.MEDIUM,
            trigger=f"motion_fallback(score={hotspot.motion_score:.1f},vert={hotspot.vertical_change:.2f})",
        ))
    return fallback


def _apply_vlm_review(events: list[ScoreEvent], video_path: str) -> list[ScoreEvent]:
    """对候选事件做 VLM 视觉审核。审核失败或 VLM 不可用时静默跳过。"""
    try:
        from app.clip.vlm_reviewer import review_and_filter_events
        return review_and_filter_events(
            video_path,
            events,
            target_context=getattr(_apply_vlm_review, "_ballshow_target_context", None),
        )
    except Exception as exc:
        logger.warning("VLM 审核跳过: %s", exc)
        return events


def _set_vlm_review_context(**context: object) -> None:
    setattr(_apply_vlm_review, "_ballshow_target_context", dict(context))


def _clear_vlm_review_context() -> None:
    if hasattr(_apply_vlm_review, "_ballshow_target_context"):
        delattr(_apply_vlm_review, "_ballshow_target_context")


def _apply_action_recognition(events: list[ScoreEvent], video_path: str) -> list[ScoreEvent]:
    """对候选事件做 PP-TSM 动作识别增强。不可用时静默跳过。"""
    try:
        from app.action.clip_integration import enrich_events_with_action
        return enrich_events_with_action(events, video_path)
    except Exception as exc:
        logger.warning("PP-TSM 动作识别增强跳过: %s", exc)
        return events


def process_scoring(
    input_path: Path,
    output_dir: Path,
    config: dict[str, object] | None = None,
) -> ScoringResult:
    """Clip entrypoint: reuse cache and run scoring pipeline in phases."""
    config = config or {}
    video_path = str(input_path)
    cache_dir = str(config.get("cache_dir") or "output/cache")
    score_detect_interval = _resolve_interval(
        config,
        "score_detect_interval",
        "scoreDetectInterval",
        "detect_interval",
        "detectInterval",
        fallback=int(DEFAULT_SCORING_OPTIONS["detect_interval"]),
    )
    person_detect_interval = _resolve_interval(
        config,
        "person_detect_interval",
        "personDetectInterval",
        "detect_interval",
        "detectInterval",
        fallback=int(DEFAULT_SCORING_OPTIONS["detect_interval"]),
    )
    cache_path = make_cache_path(video_path, cache_dir, detect_interval=score_detect_interval)
    detect_only = as_bool(config.get("detect_only") or config.get("detectOnly"))
    skip_detect = as_bool(config.get("skip_detect") or config.get("skipDetect"))
    analyze_only = as_bool(config.get("analyze_only") or config.get("analyzeOnly"))

    if detect_only and skip_detect:
        raise ValueError("detect_only and skip_detect cannot both be true")
    if detect_only and analyze_only:
        raise ValueError("detect_only and analyze_only cannot both be true")

    if not skip_detect and not cache_path.exists():
        logger.info("No cache found, starting Phase1 detection...")
        cache_path = run_phase1(
            video_path=video_path,
            cache_dir=cache_dir,
            rf_api_key=str(config.get("rf_api_key") or os.getenv("ROBOFLOW_API_KEY") or ""),
            rf_primary_model=str(config.get("rf_primary_model") or DEFAULT_SCORING_OPTIONS["rf_primary_model"]),
            rf_assist_model=str(config.get("rf_assist_model") or DEFAULT_SCORING_OPTIONS["rf_assist_model"]),
            rf_confidence=float(config.get("rf_confidence") or DEFAULT_SCORING_OPTIONS["rf_confidence"]),
            detect_interval=score_detect_interval,
        )

    if detect_only:
        return ScoringResult(
            output_path="",
            duration_sec=0.0,
            segment_count=0,
            events=[],
            cache_path=str(cache_path),
            phase="detecting",
        )

    if skip_detect and not cache_path.exists():
        raise ValueError(f"Cache file does not exist: {cache_path}")

    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = str(output_dir / f"{input_path.stem}_scoring_highlight.mp4")
    phase2_config = dict(config)
    phase2_config["detect_interval"] = person_detect_interval
    return run_phase2(
        video_path=video_path,
        cache_path=cache_path,
        output_path=output_path,
        person_id=optional_int(config.get("person_id")),
        target_player_id=optional_int(config.get("target_player_id") or config.get("targetPlayerId")),
        target_img_id=optional_str(config.get("target_img_id") or config.get("targetImgId")),
        target_player_name=optional_str(config.get("target_player_name") or config.get("targetPlayerName")),
        personal_highlight_only=as_bool(
            config.get("personal_highlight_only") or config.get("personalHighlightOnly"),
        ),
        reference_segments=config.get("reference_segments") or config.get("referenceSegments") or [],
        clip_count=optional_int(config.get("clip_count") or config.get("clipCount")),
        postprocess_config=dict(config),
        render_output=not analyze_only,
        **build_phase2_params(phase2_config),
    )


def _log_phase1_progress(
    processed_frames: int,
    total_frames: int,
    throughput: float,
    stats: DetectionSamplingStats,
) -> None:
    logger.info(
        "Phase1: %d/%d (%.1f fps, sampled=%d, interval=%d)",
        processed_frames,
        total_frames,
        throughput,
        stats.sampled_frames,
        stats.detect_interval,
    )


def _build_phase1_fallback_cache(
    video_path: str,
    cache_dir: str,
    detect_interval: int,
    reason: str,
    exc: Exception | None = None,
) -> Path:
    logger.warning(
        "Phase1 basketball detection unavailable, fallback to empty cache: %s",
        reason,
        exc_info=exc,
    )
    result = build_empty_detection_cache(
        video_path=video_path,
        cache_dir=cache_dir,
        detect_interval=detect_interval,
        progress_callback=_log_phase1_progress,
    )
    logger.info(
        "Phase1 fallback cache ready: cache=%s total_frames=%d sampled_frames=%d detect_interval=%d",
        result.cache_path,
        result.total_frames,
        result.sampled_frames,
        result.detect_interval,
    )
    return result.cache_path


def _load_phase2_events(args: SimpleNamespace, cache_path: Path) -> list[ScoreEvent]:
    from app.demo.scoring.cli import phase2_scoring_with_events

    return phase2_scoring_with_events(args, cache_path, render_output=False)


def _select_highlight_events(
    events: list[ScoreEvent],
    clip_count: int | None,
) -> list[ScoreEvent]:
    highlight_events = [event for event in events if event.is_highlight_worthy]
    return limit_score_events(highlight_events, clip_count)


def _select_motion_fallback_events(
    events: list[ScoreEvent],
    clip_count: int | None,
) -> list[ScoreEvent]:
    return select_motion_fallback_events(events, clip_count)


def _render_highlight_from_selected_events(
    args: SimpleNamespace,
    video_path: str,
    output_path: Path,
    selected_events: list[ScoreEvent],
) -> None:
    fps, total_frames = _read_video_stats(Path(video_path))
    logger.info(
        "Phase2 using adapter-side highlight render: selected_events=%d output=%s",
        len(selected_events),
        output_path,
    )
    result = generate_scoring_highlight(
        video_path=video_path,
        output_path=str(output_path),
        score_events=selected_events,
        fps=fps,
        total_frames=total_frames,
        person_id=getattr(args, "person_id", None),
        pad_before_sec=float(getattr(args, "pad_before", 3.0) or 3.0),
        pad_after_sec=float(getattr(args, "pad_after", 2.0) or 2.0),
        reference_segments=getattr(args, "reference_segments", None),
    )
    logger.info(
        "Adapter-side highlight render finished: output=%s duration=%.1fs segments=%d",
        result.output_path,
        result.total_duration_sec,
        result.segment_count,
    )


def _event_to_dict(
    event: ScoreEvent,
    selected_frames: set[int],
) -> ScoreEventPayload:
    action_info = getattr(event, "_action_info", None) or {}
    return {
        "frame_idx": event.frame_idx,
        "time_sec": round(event.time_sec, 2),
        "person_id": event.person_id,
        "gallery_player_id": event.gallery_player_id,
        "gallery_img_id": event.gallery_img_id,
        "confidence": round(event.confidence, 3),
        "level": event.level.value,
        "trigger": event.trigger,
        "is_highlight": event.frame_idx in selected_frames,
        "action_type": action_info.get("action_type"),
        "action_confidence": action_info.get("action_confidence"),
    }


def _read_video_duration(video_path: Path) -> float:
    cap = cv2.VideoCapture(str(video_path))
    try:
        fps = cap.get(cv2.CAP_PROP_FPS) or 1.0
        frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0.0
    finally:
        cap.release()
    return round(frame_count / max(fps, 1.0), 2)


def _read_video_stats(video_path: Path) -> tuple[float, int]:
    cap = cv2.VideoCapture(str(video_path))
    try:
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 30.0)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    finally:
        cap.release()
    return max(fps, 1.0), max(frame_count, 1)


def _build_identity_resolver(target_player_id: int | None, target_img_id: str | None) -> GalleryIdentityResolver | None:
    if target_player_id is None and not target_img_id:
        return None
    try:
        from app.main import app_state
    except Exception:
        return None

    settings = app_state.get("settings")
    gallery_index = app_state.get("gallery_index")
    rerank_policy = app_state.get("rerank_policy")
    if settings is None or gallery_index is None:
        return None
    return GalleryIdentityResolver(
        gallery_index=gallery_index,
        settings=settings,
        rerank_policy=rerank_policy,
        top_k=3,
        refresh_gap=2,
    )


def _resolve_interval(
    config: dict[str, object],
    *keys: str,
    fallback: int,
) -> int:
    for key in keys:
        if key not in config:
            continue
        try:
            return max(1, int(config[key]))
        except (TypeError, ValueError):
            continue
    return max(1, fallback)
