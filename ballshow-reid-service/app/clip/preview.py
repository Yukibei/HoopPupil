from __future__ import annotations

import logging
import shutil
import tempfile
from pathlib import Path
from subprocess import TimeoutExpired
from threading import BoundedSemaphore

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask

from app.clip.frames import run_ffmpeg
from app.clip.processor import VIDEO_EXTENSIONS


preview_router = APIRouter()
logger = logging.getLogger(__name__)
preview_slots = BoundedSemaphore(2)
MAX_PREVIEW_INPUT_BYTES = 500 * 1024 * 1024


@preview_router.post("/preview", response_class=FileResponse)
def create_clip_preview(file: UploadFile = File(...)) -> FileResponse:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in VIDEO_EXTENSIONS or not file.size:
        raise HTTPException(status_code=400, detail="请选择受支持的视频文件。")
    if file.size > MAX_PREVIEW_INPUT_BYTES:
        raise HTTPException(status_code=413, detail="视频不能超过 500 MB。")
    if not shutil.which("ffmpeg"):
        raise HTTPException(status_code=503, detail="视频服务未找到 FFmpeg，暂时无法生成兼容预览。")
    if not preview_slots.acquire(blocking=False):
        raise HTTPException(status_code=503, detail="预览转码正忙，请稍后重试。")

    directory = None
    completed = False
    try:
        directory = Path(tempfile.mkdtemp(prefix="ballshow-preview-"))
        source = directory / f"source{suffix}"
        output = directory / "preview.mp4"
        with source.open("wb") as target:
            shutil.copyfileobj(file.file, target)
        run_ffmpeg([
            "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error",
            "-protocol_whitelist", "file", "-format_whitelist", "mov,avi,matroska,webm",
            "-i", str(source), "-map", "0:V:0", "-map", "0:a:0?",
            "-vf", "scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "24",
            "-fps_mode", "passthrough", "-c:a", "aac", "-movflags", "+faststart", str(output),
        ], timeout=240)
        response = FileResponse(output, media_type="video/mp4", background=BackgroundTask(shutil.rmtree, directory, ignore_errors=True))
        completed = True
        return response
    except TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="兼容预览转码超时，请尝试较短的视频。") from exc
    except (OSError, RuntimeError) as exc:
        logger.exception("Could not transcode clip preview")
        raise HTTPException(status_code=422, detail="无法生成兼容预览，请确认原视频未损坏。") from exc
    finally:
        preview_slots.release()
        if not completed and directory is not None:
            shutil.rmtree(directory, ignore_errors=True)
