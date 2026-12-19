"""VLM 视觉审核模块 — 对候选集锦片段做视觉二次确认。

从每个候选片段截取关键帧，送 qwen-vl-max-latest 判断是否包含投篮/进球动作，
过滤掉明显不是进球的片段（如纯运球、争球、暂停等）。
"""
from __future__ import annotations

import asyncio
import base64
import json
import logging
import os
import tempfile
from dataclasses import dataclass
from pathlib import Path

import cv2

from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent

logger = logging.getLogger(__name__)

_BASE_VLM_REVIEW_PROMPT = """你是一个篮球视频分析专家。下面是从同一段篮球候选片段中按时间顺序截取的5帧连续画面。

请严格判断这段片段是否应该保留为“进球高光”。

请严格以 JSON 返回，不要附加任何其他文字：
{"is_scoring": true/false, "is_ball_handler_finish": true/false, "action": "描述画面主要动作", "confidence": 0-100}

判定规则：
1. `is_scoring=true` 只用于明确出现投篮、上篮、扣篮、球接近篮筐并完成终结的画面。
2. `is_ball_handler_finish=true` 只用于同一名进攻球员明显持球发起并完成终结，或者至少能确认是同一名持球球员完成最后出手。
3. 如果只是纯运球、传导、争抢篮板、防守、暂停、镜头切换、或者只是有人出现在镜头里但不是主导终结者，两个布尔值都返回 false。
4. 看不清、证据不足、或无法确认时，从严返回 false。
5. `confidence` 表示你对整体判断的确信程度。"""

# VLM 审核的最小置信度阈值
_MIN_VLM_CONFIDENCE = 40
# 每次最多审核的候选数量（控制成本）
_MAX_REVIEW_BATCH = 12
# VLM 超时（秒）
_VLM_TIMEOUT = 45


@dataclass
class VLMReviewResult:
    """单个片段的 VLM 审核结果。"""
    event_idx: int
    is_scoring: bool
    is_ball_handler_finish: bool
    action: str
    confidence: int
    raw_response: str


def review_and_filter_events(
    video_path: str,
    events: list[ScoreEvent],
    target_context: dict[str, object] | None = None,
) -> list[ScoreEvent]:
    """对候选事件做 VLM 审核，降级非进球事件。

    - strong 事件不审核（已有充分证据）
    - medium + motion_fallback 事件送 VLM 审核
    - VLM 判定非进球的降级为 weak
    - VLM 不可用时原样返回
    """
    vlm = _create_vlm_adapter()
    if vlm is None:
        logger.info("VLM 未配置，跳过视觉审核")
        return events

    # 筛选需要审核的事件
    review_indices: list[int] = []
    for i, event in enumerate(events):
        if event.level == ConfirmLevel.STRONG:
            continue  # strong 不审核
        if event.is_highlight_worthy or "motion_fallback" in (event.trigger or ""):
            review_indices.append(i)

    if not review_indices:
        logger.info("无需 VLM 审核的候选事件")
        return events

    # 限制批量大小
    review_indices = review_indices[:_MAX_REVIEW_BATCH]
    logger.info("VLM 审核 %d 个候选事件...", len(review_indices))
    strict_personal = bool((target_context or {}).get("personal_highlight_only"))

    # 截帧并审核
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0

    results: list[VLMReviewResult] = []
    for idx in review_indices:
        event = events[idx]
        frames = _extract_review_frames(cap, event.time_sec, fps)
        if not frames:
            continue
        result = _review_single_event(vlm, idx, frames, target_context)
        if result is not None:
            results.append(result)

    cap.release()

    # 应用审核结果
    filtered = list(events)
    demoted_count = 0
    promoted_count = 0
    for result in results:
        if result.event_idx >= len(filtered):
            continue
        event = filtered[result.event_idx]

        is_valid_personal = result.is_ball_handler_finish if strict_personal else True
        if (not result.is_scoring or not is_valid_personal) and result.confidence >= _MIN_VLM_CONFIDENCE:
            # VLM 确认不是进球 → 降级为 weak
            filtered[result.event_idx] = ScoreEvent(
                frame_idx=event.frame_idx,
                time_sec=event.time_sec,
                person_id=event.person_id,
                confidence=round(event.confidence * 0.3, 3),
                level=ConfirmLevel.WEAK,
                trigger=f"vlm_demoted({event.trigger}|action={result.action}|ball_handler_finish={str(result.is_ball_handler_finish).lower()})",
                signals=event.signals,
                ball_pos=event.ball_pos,
                rim_pos=event.rim_pos,
                gallery_player_id=event.gallery_player_id,
                gallery_img_id=event.gallery_img_id,
                gallery_score=event.gallery_score,
            )
            demoted_count += 1
            logger.info(
                "VLM 降级事件: time=%.1fs action=%s conf=%d",
                event.time_sec, result.action, result.confidence,
            )
        elif result.is_scoring and is_valid_personal and result.confidence >= 60:
            # VLM 确认是进球 → 提升置信度
            new_conf = min(1.0, event.confidence + 0.15)
            filtered[result.event_idx] = ScoreEvent(
                frame_idx=event.frame_idx,
                time_sec=event.time_sec,
                person_id=event.person_id,
                confidence=round(new_conf, 3),
                level=event.level,
                trigger=f"vlm_confirmed({event.trigger}|action={result.action}|ball_handler_finish={str(result.is_ball_handler_finish).lower()})",
                signals=event.signals,
                ball_pos=event.ball_pos,
                rim_pos=event.rim_pos,
                gallery_player_id=event.gallery_player_id,
                gallery_img_id=event.gallery_img_id,
                gallery_score=event.gallery_score,
            )
            promoted_count += 1

    logger.info("VLM 审核完成: 降级 %d, 确认 %d, 总候选 %d", demoted_count, promoted_count, len(review_indices))
    return filtered


def _extract_review_frames(
    cap: cv2.VideoCapture,
    time_sec: float,
    fps: float,
) -> list[bytes]:
    """截取 time_sec 前后多帧画面，给 VLM 更多持球与终结上下文。"""
    offsets = [-0.6, -0.25, 0.0, 0.25, 0.55]
    frames: list[bytes] = []

    for offset in offsets:
        target_frame = max(0, int((time_sec + offset) * fps))
        cap.set(cv2.CAP_PROP_POS_FRAMES, target_frame)
        ok, frame = cap.read()
        if not ok:
            continue

        # 缩小分辨率以减少 API 传输量
        h, w = frame.shape[:2]
        if max(h, w) > 720:
            scale = 720 / max(h, w)
            frame = cv2.resize(frame, (int(w * scale), int(h * scale)))

        success, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
        if success:
            frames.append(buf.tobytes())

    return frames


def _review_single_event(
    vlm,
    event_idx: int,
    frame_bytes: list[bytes],
    target_context: dict[str, object] | None = None,
) -> VLMReviewResult | None:
    """调用 VLM 审核单个事件的截帧。"""
    image_urls = [
        f"data:image/jpeg;base64,{base64.b64encode(fb).decode()}"
        for fb in frame_bytes
    ]

    try:
        response = _run_async_chat(vlm, _build_review_prompt(target_context), image_urls)
    except Exception as exc:
        logger.warning("VLM 调用失败 (event_idx=%d): %s", event_idx, exc)
        return None

    return _parse_vlm_response(event_idx, response)


def _run_async_chat(vlm, prompt: str, images: list[str]) -> str:
    """在同步上下文中安全执行异步 VLM chat 调用。"""
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = None

    if loop is not None and loop.is_running():
        # 已在异步上下文中（如 FastAPI），用线程池执行
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(asyncio.run, vlm.chat(prompt, images=images))
            return future.result(timeout=_VLM_TIMEOUT)
    else:
        # 非异步上下文，直接 asyncio.run
        return asyncio.run(vlm.chat(prompt, images=images))


def _parse_vlm_response(event_idx: int, response: str) -> VLMReviewResult | None:
    """解析 VLM 的 JSON 返回。"""
    try:
        # 提取 JSON 部分（VLM 可能返回 markdown 代码块）
        text = response.strip()
        if "```" in text:
            start = text.index("{")
            end = text.rindex("}") + 1
            text = text[start:end]
        elif text.startswith("{"):
            pass
        else:
            # 尝试找到 JSON
            start = text.find("{")
            end = text.rfind("}") + 1
            if start >= 0 and end > start:
                text = text[start:end]

        data = json.loads(text)
        return VLMReviewResult(
            event_idx=event_idx,
            is_scoring=bool(data.get("is_scoring", False)),
            is_ball_handler_finish=bool(
                data.get("is_ball_handler_finish", data.get("is_target_highlight", False))
            ),
            action=str(data.get("action", "")),
            confidence=int(data.get("confidence", 0)),
            raw_response=response,
        )
    except (json.JSONDecodeError, ValueError, KeyError) as exc:
        logger.warning("VLM 返回解析失败 (event_idx=%d): %s | response=%s", event_idx, exc, response[:200])
        return None


def _create_vlm_adapter():
    """创建 VLM 适配器，优先使用 CLIP_VLM_* 环境变量，其次 SHOE_VERIFY_LLM_*。"""
    from app.llm.factory import LLMFactory

    # 优先 CLIP_VLM_* 配置
    api_key = (
        os.getenv("CLIP_VLM_API_KEY", "").strip()
        or os.getenv("SHOE_VERIFY_LLM_API_KEY", "").strip()
        or os.getenv("LLM_API_KEY", "").strip()
    )
    if not api_key:
        return None

    model = (
        os.getenv("CLIP_VLM_MODEL", "").strip()
        or os.getenv("SHOE_VERIFY_LLM_MODEL", "").strip()
        or "qwen-vl-max-latest"
    )
    provider = (
        os.getenv("CLIP_VLM_PROVIDER", "").strip()
        or os.getenv("SHOE_VERIFY_LLM_PROVIDER", "").strip()
        or "dashscope"
    )

    logger.info("创建 VLM 审核适配器: provider=%s model=%s", provider, model)
    return LLMFactory.create(provider=provider, api_key=api_key, model=model)


def _build_review_prompt(target_context: dict[str, object] | None) -> str:
    context = dict(target_context or {})
    if not context.get("personal_highlight_only"):
        return _BASE_VLM_REVIEW_PROMPT

    player_name = str(context.get("target_player_name") or "").strip()
    target_line = f"目标球员：{player_name}。" if player_name else "这是专属个人集锦任务。"
    return (
        _BASE_VLM_REVIEW_PROMPT
        + "\n\n额外要求：\n"
        + f"{target_line}\n"
        + "只有当同一名进攻球员明显持球发起并完成最后终结时，`is_ball_handler_finish` 才能返回 true。\n"
        + "如果只是无球吃饼、队友主导后分球、目标球员只是同框出现、或者你无法确认主导终结者，就必须返回 false。"
    )
