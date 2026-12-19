"""PP-TSM 动作识别 API 路由。"""

from __future__ import annotations

import logging
import tempfile
import time
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.action.runtime import ensure_action_ready, get_predictor, is_available
from app.action.schemas import (
    ActionClassifyResponse,
    BatchClassifyRequest,
    BatchClassifyResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/action", tags=["action"])

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


@router.get("/health")
def action_health() -> dict:
    """动作识别模块健康检查。"""
    return {
        "status": "ok" if is_available() else "unavailable",
        "module": "pptsm_onnx",
    }


@router.post("/classify")
async def classify_video(
    file: UploadFile = File(...),
    clip_start: float = Form(default=0.0),
    clip_end: float = Form(default=-1.0),
) -> ActionClassifyResponse:
    """上传视频片段，返回篮球动作分类结果（7+1 适配结果）。"""
    ensure_action_ready()

    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"仅支持视频格式: {', '.join(VIDEO_EXTENSIONS)}",
        )

    video_bytes = await file.read()
    if not video_bytes:
        raise HTTPException(status_code=400, detail="视频文件为空")

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(video_bytes)
        tmp_path = Path(tmp.name)

    try:
        predictor = get_predictor()
        start = time.perf_counter()
        prediction = predictor.predict_video(
            tmp_path,
            clip_start=clip_start,
            clip_end=clip_end,
        )
        cost_ms = int((time.perf_counter() - start) * 1000)

        import cv2
        cap = cv2.VideoCapture(str(tmp_path))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        cap.release()
        duration = total / max(fps, 1.0)

        logger.info(
            "动作分类完成: action=%s conf=%.3f cost=%dms",
            prediction.action_type, prediction.confidence, cost_ms,
        )
        return ActionClassifyResponse(
            prediction=prediction.to_dict(),
            video_duration=round(duration, 2),
            cost_ms=cost_ms,
        )
    finally:
        tmp_path.unlink(missing_ok=True)


@router.post("/classify-batch")
async def classify_batch(payload: BatchClassifyRequest) -> BatchClassifyResponse:
    """批量视频片段动作分类。"""
    ensure_action_ready()

    predictor = get_predictor()
    start = time.perf_counter()

    segments = [
        {
            "video_path": seg.video_path,
            "start_sec": seg.start_sec,
            "end_sec": seg.end_sec,
        }
        for seg in payload.segments
    ]
    predictions = predictor.predict_batch(segments)
    cost_ms = int((time.perf_counter() - start) * 1000)

    return BatchClassifyResponse(
        results=[p.to_dict() for p in predictions],
        cost_ms=cost_ms,
    )
