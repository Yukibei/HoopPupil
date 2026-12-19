from __future__ import annotations

import uuid
from pathlib import Path

import cv2
import numpy as np
from fastapi import HTTPException

from app.court.calibrator import CourtCalibrator
from app.court.rendering.heatmap import ShotHeatmapGenerator
from app.court.rendering.trajectory import TrajectoryVisualizer

IMG_SUFFIXES = {".jpg", ".jpeg", ".png"}
VIDEO_SUFFIXES = {".mp4", ".avi", ".mov", ".mkv"}
MAX_IMG_SIZE = 10 * 1024 * 1024
OUTPUT_DIR = Path(__file__).resolve().parents[3] / "output" / "court"
VIEWER_HTML = Path(__file__).resolve().parents[3] / "static" / "court" / "analysis_viewer.html"

calibrator = CourtCalibrator()
heatmap_generator = ShotHeatmapGenerator()
trajectory_visualizer = TrajectoryVisualizer()


def save_png(image: np.ndarray, prefix: str, output_dir: Path) -> Path:
    output_dir.mkdir(parents=True, exist_ok=True)
    path = output_dir / f"{prefix}_{uuid.uuid4().hex}.png"
    cv2.imwrite(str(path), image)
    return path



def safe_output_path(output_dir: Path, asset_path: str) -> Path:
    root = output_dir.resolve()
    target = (output_dir / asset_path).resolve()
    try:
        target.relative_to(root)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Invalid output path") from exc
    if not target.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {Path(asset_path).name}")
    return target



def latest_artifact(output_dir: Path, pattern: str) -> Path | None:
    matches = sorted(output_dir.glob(pattern))
    return matches[-1] if matches else None

