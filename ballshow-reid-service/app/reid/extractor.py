from __future__ import annotations

import logging
import os
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

_DEFAULT_REPO_ROOT = Path("../TransReID-master_clean")
_DEFAULT_CONFIG_RELATIVE = Path("configs/BallShow/vit_transreid_stride.yml")
_DEFAULT_CHECKPOINT_RELATIVE = Path("logs/BallShow_vit_transreid_stride/transformer_160.pth")


def _resolve_repo_root(repo_root: Path | str | None) -> Path:
    return Path(repo_root or os.getenv("TRANSREID_REPO_ROOT") or _DEFAULT_REPO_ROOT)


def _resolve_config_file(repo_root: Path, config_file: Path | str | None) -> Path:
    return Path(config_file or os.getenv("TRANSREID_CONFIG_FILE") or repo_root / _DEFAULT_CONFIG_RELATIVE)


def _resolve_checkpoint(repo_root: Path, checkpoint: Path | str | None) -> Path:
    return Path(checkpoint or os.getenv("TRANSREID_CHECKPOINT") or repo_root / _DEFAULT_CHECKPOINT_RELATIVE)


class ReIDExtractor:
    """Wraps TransReIDAdapter for use in the analysis pipeline."""

    def __init__(
        self,
        repo_root: Path | str | None = None,
        config_file: Path | str | None = None,
        checkpoint: Path | str | None = None,
        device: str = "cuda:0",
    ):
        from app.config import ModelSettings
        from app.factory import build_adapter

        resolved_repo_root = _resolve_repo_root(repo_root)
        resolved_config = _resolve_config_file(resolved_repo_root, config_file)
        resolved_checkpoint = _resolve_checkpoint(resolved_repo_root, checkpoint)
        resolved_device = os.getenv("TRANSREID_DEVICE", device)
        settings = ModelSettings(
            type="transreid",
            repo_root=resolved_repo_root,
            config_file=resolved_config,
            checkpoint=resolved_checkpoint,
            device=resolved_device,
            num_classes=0,
            camera_num=0,
        )
        self._adapter = build_adapter(settings)
        logger.info("ReID extractor initialized: %s", self._adapter.model_name)

    def extract(self, crop_bgr: np.ndarray) -> np.ndarray:
        """Extract a normalized feature vector from a BGR crop."""
        rgb = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
        features = self._adapter.extract_features([pil_img])
        feature = np.asarray(features[0], dtype=np.float32)
        norm = np.linalg.norm(feature)
        return feature / norm if norm > 0 else feature
