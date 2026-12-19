from __future__ import annotations

from mimetypes import guess_type

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.court.analysis_pipeline import AnalysisConfig, AnalysisPipeline
from app.court.api.responses import (
    build_analyze_video_response,
    build_analyze_video_v2_response,
    build_calibration_response,
)
from app.court.api.services import (
    analyze_uploaded_video,
    analyze_uploaded_video_v2,
    build_shot_heatmap_image,
    build_trajectory_image,
    decode_image_frame,
    read_optional_annotations,
    read_required_upload_bytes,
)
from app.court.api.shared import (
    IMG_SUFFIXES,
    MAX_IMG_SIZE,
    OUTPUT_DIR as DEFAULT_OUTPUT_DIR,
    VIEWER_HTML as DEFAULT_VIEWER_HTML,
    VIDEO_SUFFIXES,
    calibrator as DEFAULT_CALIBRATOR,
    heatmap_generator as DEFAULT_HEATMAP_GENERATOR,
    save_png,
    safe_output_path,
    trajectory_visualizer as DEFAULT_TRAJECTORY_VISUALIZER,
)
from app.court.schemas import (
    AnalyzeVideoResponse,
    AnalyzeVideoV2Response,
    CalibrationRequest,
    CalibrationResponse,
    HeatmapRequest,
    TrajectoryRequest,
)

router = APIRouter(prefix="/court", tags=["court"])
_IMG_SUFFIXES = IMG_SUFFIXES
_VIDEO_SUFFIXES = VIDEO_SUFFIXES
_MAX_IMG_SIZE = MAX_IMG_SIZE
_OUTPUT_DIR = DEFAULT_OUTPUT_DIR
_VIEWER_HTML = DEFAULT_VIEWER_HTML
_calibrator = DEFAULT_CALIBRATOR
_heatmap_generator = DEFAULT_HEATMAP_GENERATOR
_trajectory_visualizer = DEFAULT_TRAJECTORY_VISUALIZER
_build_calibration_response = build_calibration_response


@router.post("/calibrate", response_model=CalibrationResponse)
async def calibrate_manual(payload: CalibrationRequest) -> CalibrationResponse:
    result = _calibrator.calibrate_manual(payload.image_points, payload.court_points)
    return build_calibration_response(result)


@router.post("/calibrate/auto", response_model=CalibrationResponse)
async def calibrate_auto(file: UploadFile = File(...), court_type: str = Form(default="indoor")) -> CalibrationResponse:
    _, image_bytes = await read_required_upload_bytes(
        file,
        _IMG_SUFFIXES,
        empty_detail="Uploaded image is empty.",
        invalid_detail="Only image formats are allowed",
    )
    if len(image_bytes) > _MAX_IMG_SIZE:
        raise HTTPException(status_code=400, detail="Uploaded image exceeds 10MB.")
    frame = decode_image_frame(image_bytes)
    result = _calibrator.calibrate_auto(frame, court_type=court_type)
    return build_calibration_response(result)


@router.post("/shot-heatmap")
async def build_shot_heatmap(payload: HeatmapRequest) -> FileResponse:
    image = build_shot_heatmap_image(payload, _heatmap_generator)
    path = save_png(image, f"shot_{payload.chart_type}", output_dir=_OUTPUT_DIR)
    return FileResponse(path, media_type="image/png", filename=path.name)


@router.post("/trajectory")
async def build_trajectory(payload: TrajectoryRequest) -> FileResponse:
    image = build_trajectory_image(payload, _trajectory_visualizer)
    path = save_png(image, "trajectory", output_dir=_OUTPUT_DIR)
    return FileResponse(path, media_type="image/png", filename=path.name)


@router.post("/analyze-video", response_model=AnalyzeVideoResponse)
async def analyze_video(
    file: UploadFile = File(...),
    annotation_file: UploadFile | None = File(default=None),
    frame_interval: int = Query(default=5, ge=1, le=30),
    calibration_mode: str = Query(default="auto", pattern="^(auto|manual)$"),
    court_type: str = Query(default="indoor", pattern="^(indoor|outdoor)$"),
) -> AnalyzeVideoResponse:
    suffix, video_bytes = await read_required_upload_bytes(
        file,
        _VIDEO_SUFFIXES,
        empty_detail="Uploaded video is empty.",
        invalid_detail="Only video formats are allowed",
    )
    annotations = await read_optional_annotations(annotation_file)
    try:
        result = analyze_uploaded_video(
            video_bytes=video_bytes,
            suffix=suffix,
            output_dir=_OUTPUT_DIR,
            calibrator=_calibrator,
            heatmap_generator=_heatmap_generator,
            trajectory_visualizer=_trajectory_visualizer,
            frame_interval=frame_interval,
            calibration_mode=calibration_mode,
            court_type=court_type,
            annotations=annotations,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return build_analyze_video_response(result)


@router.post("/analyze-video-v2", response_model=AnalyzeVideoV2Response)
async def analyze_video_v2(
    file: UploadFile = File(...),
    frame_interval: int = Query(default=1, ge=1, le=30),
    court_type: str = Query(default="indoor", pattern="^(indoor|outdoor)$"),
    court_side: str = Query(default="auto", pattern="^(auto|left|right)$"),
    player_model: str = Query(default="models/bpdv1.pt"),
    enable_scoring: bool = Query(default=True),
) -> AnalyzeVideoV2Response:
    suffix, video_bytes = await read_required_upload_bytes(
        file,
        _VIDEO_SUFFIXES,
        empty_detail="Uploaded video is empty.",
        invalid_detail="Only video formats are allowed",
    )
    try:
        request_id, stats, movement_video_path, movement_map_path, trajectory_path = await analyze_uploaded_video_v2(
            video_bytes=video_bytes,
            suffix=suffix,
            output_dir=_OUTPUT_DIR,
            court_type=court_type,
            court_side=court_side,
            player_model=player_model,
            frame_interval=frame_interval,
            enable_scoring=enable_scoring,
            pipeline_cls=AnalysisPipeline,
            analysis_config_cls=AnalysisConfig,
            run_in_threadpool_fn=run_in_threadpool,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return build_analyze_video_v2_response(
        request_id,
        stats,
        movement_video_path,
        movement_map_path,
        trajectory_path,
    )


@router.get("/analysis-viewer")
@router.get("/tactical-review")
async def analysis_viewer() -> FileResponse:
    if not _VIEWER_HTML.exists():
        raise HTTPException(status_code=404, detail="analysis viewer not found")
    return FileResponse(_VIEWER_HTML, media_type="text/html", filename=_VIEWER_HTML.name)


@router.get("/output/{asset_path:path}")
async def get_court_output(asset_path: str) -> FileResponse:
    target = safe_output_path(_OUTPUT_DIR, asset_path)
    media_type = guess_type(str(target))[0] or "application/octet-stream"
    return FileResponse(target, media_type=media_type, filename=target.name)

