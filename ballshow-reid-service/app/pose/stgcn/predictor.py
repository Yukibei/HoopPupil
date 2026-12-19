"""ST-GCN predictor -- end-to-end inference from MediaPipe keypoints."""

from __future__ import annotations

import logging
import os
from pathlib import Path
from typing import Any

import numpy as np
import torch

from app.pose.schemas import Keypoint
from app.pose.stgcn.action_mapping import get_ntu_class_name, map_ntu_to_basketball
from app.pose.stgcn.keypoint_mapper import mediapipe_sequence_to_coco17, mediapipe_to_coco17
from app.pose.stgcn.model import STGCN
from app.pose.stgcn.model_asset import STGCN_MODEL_ENV, resolve_stgcn_model_path
from app.pose.stgcn.skeleton_renderer import STGCNResult

logger = logging.getLogger(__name__)


def normalize_checkpoint_state_dict(checkpoint: Any) -> dict[str, torch.Tensor]:
    """Normalize MMAction2 checkpoint keys to the local ST-GCN model layout."""
    if isinstance(checkpoint, dict):
        raw_state = checkpoint.get("state_dict", checkpoint)
    else:
        raw_state = checkpoint

    normalized: dict[str, torch.Tensor] = {}
    for key, value in raw_state.items():
        normalized_key = key
        if normalized_key.startswith("module."):
            normalized_key = normalized_key[len("module."):]
        if normalized_key.startswith("backbone."):
            normalized_key = normalized_key[len("backbone."):]
        if normalized_key.startswith("st_gcn_networks."):
            normalized_key = normalized_key.replace("st_gcn_networks.", "blocks.", 1)
        if normalized_key.startswith("cls_head.fc."):
            normalized_key = normalized_key.replace("cls_head.fc.", "fcn.", 1)
        if normalized_key == "A":
            continue
        normalized[normalized_key] = value
    return normalized


class STGCNPredictor:
    """High-level ST-GCN inference wrapper."""

    def __init__(
        self,
        model_path: str | Path | None = None,
        device: str = "cpu",
        num_classes: int = 60,
        target_frames: int = 300,
        service_root: Path | None = None,
    ) -> None:
        self._device = torch.device(device)
        self._target_frames = target_frames
        self._num_classes = num_classes
        self._service_root = service_root or Path(__file__).resolve().parents[3]
        self._resolved_model_path = self._resolve_model_path(model_path)

        self._model = STGCN(
            in_channels=3,
            num_classes=num_classes,
            num_points=17,
            layout="coco",
        ).to(self._device)

        self._weights_loaded = self._load_weights(self._resolved_model_path)
        self._model.eval()

    @property
    def weights_loaded(self) -> bool:
        return self._weights_loaded

    @property
    def resolved_model_path(self) -> Path | None:
        return self._resolved_model_path

    def predict_single(self, keypoints: list[Keypoint]) -> STGCNResult:
        coco_data = mediapipe_to_coco17(keypoints)
        coco_data = np.tile(coco_data, (1, self._target_frames, 1))
        return self._infer(coco_data, keypoints)

    def predict_sequence(self, keypoints_seq: list[list[Keypoint]]) -> STGCNResult:
        coco_data = mediapipe_sequence_to_coco17(
            keypoints_seq,
            target_frames=self._target_frames,
        )
        last_kps = keypoints_seq[-1] if keypoints_seq else []
        return self._infer(coco_data, last_kps)

    def _infer(self, ntu_data: np.ndarray, keypoints: list[Keypoint]) -> STGCNResult:
        tensor = torch.from_numpy(ntu_data).unsqueeze(0).to(self._device)

        with torch.no_grad():
            logits = self._model(tensor)
            probs = torch.softmax(logits, dim=-1)[0]

        top5_indices = probs.argsort(descending=True)[:5]
        top5 = [
            (get_ntu_class_name(int(idx)), round(float(probs[idx]), 4))
            for idx in top5_indices
        ]

        best_idx = int(top5_indices[0])
        best_conf = float(probs[best_idx])
        ntu_name = get_ntu_class_name(best_idx)

        action_type, action_label, adj_conf = map_ntu_to_basketball(
            best_idx,
            best_conf,
            keypoints or None,
        )

        return STGCNResult(
            action_type=action_type,
            action_label=action_label,
            confidence=adj_conf,
            ntu_class_id=best_idx,
            ntu_class_name=ntu_name,
            ntu_confidence=round(best_conf, 4),
            top5_ntu=top5,
            method="stgcn_ntu_pretrained" if self._weights_loaded else "stgcn_random_init",
        )

    def _resolve_model_path(self, raw_model_path: str | Path | None) -> Path | None:
        if raw_model_path not in (None, ""):
            candidate = Path(raw_model_path).expanduser()
            if not candidate.is_absolute():
                candidate = (self._service_root / candidate).resolve()
            return candidate

        resolution = resolve_stgcn_model_path(
            service_root=self._service_root,
            env_value=os.getenv(STGCN_MODEL_ENV, ""),
        )
        if resolution.path is not None:
            logger.info(
                "ST-GCN model resolved: path=%s source=%s",
                resolution.path,
                resolution.source,
            )
            return resolution.path

        logger.warning(resolution.message)
        return None

    def _load_weights(self, model_path: Path | None) -> bool:
        if model_path is None:
            return False

        if not model_path.exists():
            logger.warning(
                "ST-GCN weights not found at %s. Using random initialization. "
                "Classification results will be unreliable, but skeleton visualization will still work.",
                model_path,
            )
            return False

        try:
            checkpoint = torch.load(str(model_path), map_location=self._device, weights_only=True)
            state_dict = normalize_checkpoint_state_dict(checkpoint)
            model_state = self._model.state_dict()
            compatible_state = {
                key: value
                for key, value in state_dict.items()
                if key in model_state and tuple(value.shape) == tuple(model_state[key].shape)
            }
            load_result = self._model.load_state_dict(compatible_state, strict=False)
            logger.info(
                "ST-GCN weights loaded from %s (matched=%s missing=%s unexpected=%s)",
                model_path,
                len(compatible_state),
                len(load_result.missing_keys),
                len(load_result.unexpected_keys),
            )
            if len(compatible_state) < 100:
                logger.warning("ST-GCN checkpoint compatibility is too low: matched=%s", len(compatible_state))
                return False
            return True
        except (RuntimeError, ValueError, FileNotFoundError, KeyError, EOFError) as error:
            logger.exception("Failed to load ST-GCN weights from %s: %s", model_path, error)
            return False
