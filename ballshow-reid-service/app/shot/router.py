"""投篮分析 API：上传视频 → 抽帧 → 姿态检测 → 投篮筛选 → 聚类 → 区域映射。"""

from __future__ import annotations

import logging
import tempfile
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile

from app.pose.analyzer import PoseAnalyzer, is_available as pose_available
from app.pose.classifier import ActionClassifier
from app.shot.analyzer import ShotAnalyzer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/shot", tags=["shot"])
VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}

_shot_analyzer: ShotAnalyzer | None = None


def init_shot_analyzer(adapter: object) -> bool:
    """应用启动时初始化 ShotAnalyzer。"""
    global _shot_analyzer
    try:
        pose_analyzer = PoseAnalyzer() if pose_available() else None

        # 尝试获取 PP-TSM 动作识别器（可选）
        action_predictor = None
        try:
            from app.action.runtime import get_predictor as get_action_predictor
            action_predictor = get_action_predictor()
        except Exception:
            pass

        _shot_analyzer = ShotAnalyzer(
            pose_analyzer=pose_analyzer,
            action_classifier=ActionClassifier(),
            adapter=adapter,
            frame_interval=15,
            action_predictor=action_predictor,
        )
        return True
    except Exception:
        logger.exception("ShotAnalyzer 初始化失败")
        _shot_analyzer = None
        return False


def cleanup_shot_analyzer() -> None:
    global _shot_analyzer
    _shot_analyzer = None


def _get_shot_analyzer(request: Request) -> ShotAnalyzer:
    global _shot_analyzer
    if _shot_analyzer is not None:
        return _shot_analyzer
    adapter = request.app.state.adapter
    if adapter is None:
        raise HTTPException(status_code=503, detail="ReID 适配器未就绪")
    if not init_shot_analyzer(adapter):
        raise HTTPException(status_code=503, detail="ShotAnalyzer 初始化失败")
    return _shot_analyzer  # type: ignore[return-value]


@router.post("/analyze-video")
async def analyze_video(
    request: Request,
    file: UploadFile = File(...),
    frame_interval: int = Form(default=15),
    include_frame_images: bool = Form(default=True),
) -> dict:
    """
    上传视频，AI 自动检测投篮事件和位置，按 ReID 特征聚类（同一人=同一 cluster_id）。
    用户后续为每个 cluster 标注球员身份和命中结果。
    """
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
        analyzer = _get_shot_analyzer(request)
        analyzer.frame_interval = max(1, frame_interval)
        result = analyzer.analyze_video(tmp_path, include_frame_images=include_frame_images)
        return result.to_dict()
    finally:
        tmp_path.unlink(missing_ok=True)
