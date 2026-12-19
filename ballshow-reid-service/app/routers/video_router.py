"""
视频 ReID 检索：优先使用球员检测 + 跟踪 + ReID 投票增强。
当增强链路异常时，回退到逐帧检索，避免服务完全不可用。
"""
from __future__ import annotations

import logging
import tempfile
import time
from pathlib import Path

import cv2
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from PIL import Image

from app.reid.video_query import get_tracked_video_query_engine

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reid", tags=["video"])

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}


def _search_gallery(
    *,
    gallery_index: object,
    query_feature,
    top_k: int,
    settings: object,
    rerank_policy: object,
):
    search_with_optional_rerank = getattr(gallery_index, "search_with_optional_rerank", None)
    if callable(search_with_optional_rerank):
        repo_root = getattr(getattr(settings, "model", None), "repo_root", None)
        return search_with_optional_rerank(
            query_feature=query_feature,
            request_top_k=top_k,
            rerank_policy=rerank_policy,
            repo_root=repo_root,
        )
    return gallery_index.search(query_feature, top_k)  # type: ignore[union-attr]


def _serialize_search_result(item: object) -> dict[str, object]:
    if isinstance(item, dict):
        return {
            "img_id": item["img_id"],
            "score": round(float(item["score"]), 6),
        }
    return {
        "img_id": getattr(item, "img_id"),
        "score": round(float(getattr(item, "score")), 6),
    }


def _extract_frames(video_path: Path, frame_interval: int) -> list[tuple[int, float, Image.Image]]:
    """
    使用 OpenCV 从视频中按间隔抽帧，无需 FFmpeg。
    Returns: [(frame_index, timestamp_sec, PIL.Image), ...]
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frames: list[tuple[int, float, Image.Image]] = []
    frame_idx = 0
    extracted_count = 0

    while True:
        ret, bgr = cap.read()
        if not ret:
            break

        if frame_idx % frame_interval == 0:
            # BGR -> RGB for PIL
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            pil_img = Image.fromarray(rgb)
            ts = frame_idx / fps if fps > 0 else 0.0
            frames.append((extracted_count + 1, ts, pil_img))
            extracted_count += 1

        frame_idx += 1

    cap.release()
    return frames


def _run_simple_video_query(
    *,
    tmp_path: Path,
    frame_interval: int,
    top_k: int,
    settings: object,
    adapter: object,
    gallery_index: object,
    rerank_policy: object,
) -> dict[str, object]:
    frames = _extract_frames(tmp_path, max(1, frame_interval))
    if not frames:
        return {
            "frames": [],
            "total_frames": 0,
            "cost_ms": 0,
        }

    start_time = time.perf_counter()
    frame_results: list[dict[str, object]] = []
    for frame_index, timestamp_sec, pil_img in frames:
        features = adapter.extract_features([pil_img])
        matches = _search_gallery(
            gallery_index=gallery_index,
            query_feature=features[0],
            top_k=top_k,
            settings=settings,
            rerank_policy=rerank_policy,
        )
        frame_results.append({
            "frame_index": frame_index,
            "timestamp_sec": round(timestamp_sec, 4),
            "results": [_serialize_search_result(item) for item in matches],
        })

    cost_ms = int((time.perf_counter() - start_time) * 1000)
    logger.info("视频检索完成(回退链路): %d 帧, 耗时 %dms", len(frames), cost_ms)
    return {
        "frames": frame_results,
        "total_frames": len(frames),
        "cost_ms": cost_ms,
    }


@router.post("/video/query")
async def video_query(
    request: Request,
    file: UploadFile = File(...),
    frame_interval: int = Form(default=30),
    top_k: int = Form(default=3),
) -> dict:
    """
    视频检索：上传视频 -> OpenCV 抽帧 -> 逐帧 ReID -> 返回每帧识别结果。
    Java 后端调用此接口，无需在 Java 端安装 FFmpeg。
    """
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"仅支持视频格式: {', '.join(VIDEO_EXTENSIONS)}"
        )

    # 读取视频到临时文件
    video_bytes = await file.read()
    if not video_bytes:
        raise HTTPException(status_code=400, detail="视频文件为空")

    settings = request.app.state.settings
    adapter = request.app.state.adapter
    gallery_index = request.app.state.gallery_index
    rerank_policy = getattr(request.app.state, "rerank_policy", None)

    if settings is None or adapter is None or gallery_index is None:
        raise HTTPException(status_code=503, detail="ReID 服务未就绪")

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(video_bytes)
        tmp_path = Path(tmp.name)

    try:
        try:
            engine = get_tracked_video_query_engine()
            return engine.query(
                video_path=tmp_path,
                frame_interval=frame_interval,
                top_k=top_k,
                adapter=adapter,
                gallery_index=gallery_index,
                settings=settings,
                rerank_policy=rerank_policy,
            )
        except Exception as exc:
            logger.exception("增强视频识别链路失败，回退到逐帧检索: %s", exc)
            return _run_simple_video_query(
                tmp_path=tmp_path,
                frame_interval=frame_interval,
                top_k=top_k,
                settings=settings,
                adapter=adapter,
                gallery_index=gallery_index,
                rerank_policy=rerank_policy,
            )
    finally:
        tmp_path.unlink(missing_ok=True)
