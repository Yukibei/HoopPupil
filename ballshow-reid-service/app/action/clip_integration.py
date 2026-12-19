"""PP-TSM 动作识别与 Clip 评分管道的桥接。"""

from __future__ import annotations

import logging
from pathlib import Path

import cv2
import numpy as np

from app.action.label_map import get_clip_weight

logger = logging.getLogger(__name__)


def enrich_events_with_action(
    events: list,
    video_path: str,
    *,
    window_sec: float = 3.0,
    min_confidence: float = 0.5,
) -> list:
    """为 ScoreEvent 列表补充 PP-TSM 动作类型信息。

    对每个事件提取前后 window_sec 秒的视频帧，送入 PP-TSM 分类。
    在事件的 trigger 字段追加动作信息，并设置 action_type / action_confidence。

    如果 PP-TSM 不可用或推理失败，静默跳过不影响原始事件。
    """
    from app.action.runtime import get_predictor

    predictor = get_predictor()
    if predictor is None:
        return events

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        logger.warning("无法打开视频进行动作识别增强: %s", video_path)
        return events

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration = total_frames / max(fps, 1.0)

    enriched_count = 0

    for event in events:
        time_sec = getattr(event, "time_sec", None)
        if time_sec is None:
            continue

        start_sec = max(0, time_sec - window_sec)
        end_sec = min(duration, time_sec + window_sec)

        try:
            frames = _extract_window_frames(cap, fps, start_sec, end_sec, max_frames=24)
            if len(frames) < 4:
                continue

            prediction = predictor.predict_frames(frames)
            if prediction.action_id < 0 or prediction.action_type == "unknown":
                continue
            if prediction.confidence < min_confidence:
                continue

            # 追加动作信息到事件
            orig_trigger = getattr(event, "trigger", "")
            event.trigger = f"{orig_trigger}+action:{prediction.action_type}({prediction.confidence:.2f})"

            # 设置动作权重（用于后续评分提升）
            clip_weight = get_clip_weight(prediction.action_type)
            event.confidence = min(1.0, event.confidence * (0.7 + 0.3 * clip_weight))

            # 标记动作信息（存储到事件的 extra 属性）
            if not hasattr(event, "_action_info"):
                event._action_info = {}
            event._action_info["action_type"] = prediction.action_type
            event._action_info["action_label"] = prediction.action_label
            event._action_info["action_confidence"] = prediction.confidence

            enriched_count += 1
        except Exception as exc:
            logger.debug("事件 frame=%s 动作识别失败: %s", getattr(event, "frame_idx", "?"), exc)
            continue

    cap.release()
    if enriched_count > 0:
        logger.info("PP-TSM 动作识别增强了 %d/%d 个事件", enriched_count, len(events))

    return events


def _extract_window_frames(
    cap,
    fps: float,
    start_sec: float,
    end_sec: float,
    max_frames: int = 24,
) -> list[np.ndarray]:
    """从视频中提取指定时间窗口的帧。"""
    start_frame = int(start_sec * fps)
    end_frame = int(end_sec * fps)
    total_window_frames = end_frame - start_frame

    if total_window_frames <= 0:
        return []

    # 均匀采样
    if total_window_frames > max_frames:
        indices = np.linspace(start_frame, end_frame - 1, max_frames, dtype=int)
    else:
        indices = list(range(start_frame, end_frame))

    frames = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if ret:
            frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

    return frames
