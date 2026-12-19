from __future__ import annotations

import logging
import tempfile
import time
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.clip.processor import VIDEO_EXTENSIONS, VideoClipProcessor
from app.clip.preview import preview_router
from app.clip.schemas import ClipRequest, ClipResponse


router = APIRouter(prefix="/clip", tags=["clip"])
router.include_router(preview_router)
processor = VideoClipProcessor()
logger = logging.getLogger(__name__)


@router.post("/process", response_model=ClipResponse)
async def process_clip(payload: ClipRequest) -> ClipResponse:
    input_path = Path(payload.input_path)
    if not input_path.exists():
        raise HTTPException(status_code=400, detail=f"Input video does not exist: {input_path}")

    output_dir = Path(payload.output_dir or (Path(tempfile.gettempdir()) / "ballshow_clip" / "results"))
    start_time = time.perf_counter()
    config = payload.config or {}
    logger.info(
        "clip/process start clip_type=%s input=%s output_dir=%s detect_only=%s skip_detect=%s detect_interval=%s reid_interval=%s",
        payload.clip_type,
        input_path,
        output_dir,
        config.get("detect_only") or config.get("detectOnly"),
        config.get("skip_detect") or config.get("skipDetect"),
        config.get("detect_interval") or config.get("detectInterval"),
        config.get("reid_interval") or config.get("reidInterval"),
    )

    try:
        result = processor.process(payload.clip_type, input_path, output_dir, payload.config)

        if isinstance(result, dict):
            logger.info(
                "clip/process done clip_type=%s duration=%.3fs phase=%s output=%s cache=%s",
                payload.clip_type,
                time.perf_counter() - start_time,
                result.get("phase"),
                result.get("output_path"),
                result.get("cache_path"),
            )
            return ClipResponse(
                status="done",
                output_path=result.get("output_path", ""),
                duration_sec=round(time.perf_counter() - start_time, 3),
                error=None,
                events=result.get("events"),
                segment_count=result.get("segment_count"),
                cache_path=result.get("cache_path"),
                phase=result.get("phase"),
            )

        logger.info(
            "clip/process done clip_type=%s duration=%.3fs output=%s",
            payload.clip_type,
            time.perf_counter() - start_time,
            result,
        )
        return ClipResponse(
            status="done",
            output_path=str(result),
            duration_sec=round(time.perf_counter() - start_time, 3),
            error=None,
        )
    except Exception as exc:
        logger.exception("clip/process failed clip_type=%s input=%s", payload.clip_type, input_path)
        return ClipResponse(
            status="failed",
            output_path=None,
            duration_sec=round(time.perf_counter() - start_time, 3),
            error=str(exc),
        )


@router.post("/upload")
async def upload_clip_video(file: UploadFile = File(...)) -> dict[str, str | int]:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix and suffix not in VIDEO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported video format: {suffix}")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Video file is empty")

    upload_dir = Path(tempfile.gettempdir()) / "ballshow_clip" / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    target_path = upload_dir / f"{uuid.uuid4().hex}{suffix or '.mp4'}"
    target_path.write_bytes(content)
    return {
        "path": str(target_path),
        "name": file.filename or target_path.name,
        "size": len(content),
    }
