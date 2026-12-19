from __future__ import annotations

import tempfile
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Awaitable, Callable, Iterator

import cv2
import numpy as np
from fastapi import HTTPException, UploadFile

from app.court.analysis_pipeline import AnalysisConfig, AnalysisPipeline, AnalysisStats
from app.court.api.shared import latest_artifact
from app.court.schemas import HeatmapRequest, TrajectoryRequest
from app.court.support.annotations import ShotAnnotation, load_shot_annotations_csv
from app.court.video_analysis import VideoAnalysisResult, analyze_video_to_court_assets

ThreadpoolRunner = Callable[..., Awaitable[AnalysisStats]]



def ensure_allowed_suffix(filename: str | None, allowed_suffixes: set[str], detail: str) -> str:
    suffix = Path(filename or "").suffix.lower()
    if suffix not in allowed_suffixes:
        raise HTTPException(status_code=400, detail=f"{detail}: {sorted(allowed_suffixes)}")
    return suffix



async def read_required_upload_bytes(
    file: UploadFile,
    allowed_suffixes: set[str],
    empty_detail: str,
    invalid_detail: str,
) -> tuple[str, bytes]:
    suffix = ensure_allowed_suffix(file.filename, allowed_suffixes, invalid_detail)
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail=empty_detail)
    return suffix, data



async def read_optional_annotations(annotation_file: UploadFile | None) -> list[ShotAnnotation] | None:
    if annotation_file is None:
        return None
    suffix, data = await read_required_upload_bytes(
        annotation_file,
        {".csv"},
        empty_detail="annotation_file is empty.",
        invalid_detail="annotation_file only supports CSV",
    )
    _ = suffix
    try:
        return load_shot_annotations_csv(data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc



def decode_image_frame(image_bytes: bytes) -> np.ndarray:
    frame = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=400, detail="Failed to decode uploaded image.")
    return frame



@contextmanager
def temporary_upload_path(data: bytes, suffix: str) -> Iterator[Path]:
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as handle:
        handle.write(data)
        temp_path = Path(handle.name)
    try:
        yield temp_path
    finally:
        temp_path.unlink(missing_ok=True)



def build_shot_heatmap_image(payload: HeatmapRequest, heatmap_generator) -> np.ndarray:
    shots = [(item.x, item.y) for item in payload.shots]
    made_values = [bool(item.made) for item in payload.shots] if all(item.made is not None for item in payload.shots) else None
    if payload.chart_type == "zone":
        if any(item.made is None for item in payload.shots):
            raise HTTPException(status_code=400, detail="zone chart requires the made field for every shot.")
        return heatmap_generator.generate_zone_chart(shots, [bool(item.made) for item in payload.shots])
    return heatmap_generator.generate_kde_heatmap(shots, made_values, payload.bandwidth)



def build_trajectory_image(payload: TrajectoryRequest, trajectory_visualizer) -> np.ndarray:
    trajectories = {
        player_id: [(point.x, point.y, point.t) for point in points]
        for player_id, points in payload.trajectories.items()
    }
    return trajectory_visualizer.draw_trajectory(trajectories, time_color=payload.time_color)



def analyze_uploaded_video(
    video_bytes: bytes,
    suffix: str,
    output_dir: Path,
    calibrator,
    heatmap_generator,
    trajectory_visualizer,
    frame_interval: int,
    calibration_mode: str,
    court_type: str,
    annotations: list[ShotAnnotation] | None,
) -> VideoAnalysisResult:
    with temporary_upload_path(video_bytes, suffix) as temp_path:
        return analyze_video_to_court_assets(
            video_path=temp_path,
            output_dir=output_dir,
            calibrator=calibrator,
            heatmap_generator=heatmap_generator,
            trajectory_visualizer=trajectory_visualizer,
            frame_interval=frame_interval,
            calibration_mode=calibration_mode,
            court_type=court_type,
            annotations=annotations,
        )



async def analyze_uploaded_video_v2(
    video_bytes: bytes,
    suffix: str,
    output_dir: Path,
    court_type: str,
    court_side: str,
    player_model: str,
    frame_interval: int,
    enable_scoring: bool,
    pipeline_cls: type[AnalysisPipeline],
    analysis_config_cls: type[AnalysisConfig],
    run_in_threadpool_fn: ThreadpoolRunner,
) -> tuple[str, AnalysisStats, Path | None, Path | None, Path | None]:
    request_id = uuid.uuid4().hex
    request_dir = output_dir / "analysis_v2" / request_id
    config = analysis_config_cls(
        court_type=court_type,
        court_side=court_side,
        player_model_path=player_model,
        frame_interval=frame_interval,
        enable_scoring=enable_scoring,
    )
    with temporary_upload_path(video_bytes, suffix) as temp_path:
        pipeline = pipeline_cls(config)
        stats = await run_in_threadpool_fn(pipeline.process_video, temp_path, request_dir)
    movement_video_path = request_dir / "movement_video.mp4"
    movement_map_path = latest_artifact(request_dir, "movement_map_*.png")
    trajectory_path = latest_artifact(request_dir, "trajectory_*.png")
    return (
        request_id,
        stats,
        movement_video_path if movement_video_path.exists() else None,
        movement_map_path,
        trajectory_path,
    )
