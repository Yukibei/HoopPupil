"""P1: YOLO 球员检测封装。"""
from __future__ import annotations

from dataclasses import dataclass
import logging

import numpy as np

logger = logging.getLogger(__name__)


@dataclass
class Detection:
    x1: float
    y1: float
    x2: float
    y2: float
    conf: float
    label: str = "player"


def _nms_filter(detections: list[Detection], iou_thresh: float = 0.5) -> list[Detection]:
    """Post-hoc NMS to remove duplicate boxes missed by YOLO's internal NMS."""
    if len(detections) <= 1:
        return detections

    boxes = np.array([[d.x1, d.y1, d.x2, d.y2] for d in detections])
    scores = np.array([d.conf for d in detections])
    order = scores.argsort()[::-1]

    keep: list[int] = []
    while len(order) > 0:
        i = order[0]
        keep.append(i)
        if len(order) == 1:
            break
        rest = order[1:]
        xx1 = np.maximum(boxes[i, 0], boxes[rest, 0])
        yy1 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx2 = np.minimum(boxes[i, 2], boxes[rest, 2])
        yy2 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = np.maximum(0, xx2 - xx1) * np.maximum(0, yy2 - yy1)
        area_i = (boxes[i, 2] - boxes[i, 0]) * (boxes[i, 3] - boxes[i, 1])
        area_rest = (boxes[rest, 2] - boxes[rest, 0]) * (boxes[rest, 3] - boxes[rest, 1])
        iou = inter / (area_i + area_rest - inter + 1e-6)
        order = rest[iou <= iou_thresh]

    return [detections[i] for i in keep]


class PlayerDetector:
    """基于 YOLOv8 的球员检测器，兼容通用 person 模型和篮球专用模型。"""

    def __init__(
        self,
        model_path: str = "yolov8n.pt",
        conf_threshold: float = 0.5,
        min_area: int = 2000,
        nms_iou: float = 0.45,
        player_classes: list[int] | None = None,
    ):
        self.model = None
        self.conf_threshold = conf_threshold
        self.min_area = min_area
        self.nms_iou = nms_iou
        self.player_classes = player_classes
        self._class_names: dict[int, str] = {}
        self._is_basketball_model = False
        try:
            from ultralytics import YOLO

            self.model = YOLO(model_path)
            self._class_names = self._normalize_class_names(self.model.names)
            self._is_basketball_model = "player" in self._class_names.values()
        except Exception:
            logger.warning(
                "PlayerDetector 初始化失败（ultralytics 不可用），球员检测将降级为跳过",
                exc_info=True,
            )

    @property
    def available(self) -> bool:
        return self.model is not None

    @staticmethod
    def _normalize_class_names(names: object) -> dict[int, str]:
        if isinstance(names, dict):
            return {int(key): str(value) for key, value in names.items()}
        if isinstance(names, list):
            return {index: str(value) for index, value in enumerate(names)}
        return {}

    @staticmethod
    def _normalize_label(label: str) -> str:
        return "player" if label == "person" else label

    def _target_classes(self) -> list[int]:
        if self.player_classes is not None:
            return self.player_classes
        if self._is_basketball_model:
            return [
                class_id
                for class_id, name in self._class_names.items()
                if name in {"player", "referee"}
            ]
        return [0]

    def detect(self, frame: np.ndarray) -> list[Detection]:
        if self.model is None:
            return []
        target_classes = self._target_classes()
        try:
            results = self.model(
                frame,
                verbose=False,
                classes=target_classes,
                conf=self.conf_threshold,
                iou=self.nms_iou,
            )
        except Exception:
            logger.warning("PlayerDetector 推理失败，当前帧跳过球员检测", exc_info=True)
            return []
        detections: list[Detection] = []
        for box in results[0].boxes:
            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            label = self._normalize_label(self._class_names.get(cls_id, "player"))
            area = (x2 - x1) * (y2 - y1)
            if area >= self.min_area:
                detections.append(
                    Detection(
                        x1=float(x1),
                        y1=float(y1),
                        x2=float(x2),
                        y2=float(y2),
                        conf=conf,
                        label=label,
                    )
                )

        return _nms_filter(detections, self.nms_iou)
