from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

@dataclass(frozen=True)
class PlayAreaConfig:
    update_interval: int = 15
    resize_width: int = 320
    sample_start_ratio: float = 0.55
    cluster_count: int = 3
    sample_stride: int = 4
    keep_cluster_count: int = 2
    min_component_ratio: float = 0.015
    bottom_band_ratio: float = 0.65
    morph_kernel_size: int = 5

class PlayAreaFilter:
    def __init__(self, config: PlayAreaConfig | None = None):
        self.config = config or PlayAreaConfig()
        self.mask: np.ndarray | None = None
        self._last_update_frame = -1

    def update(self, frame: np.ndarray, frame_idx: int) -> np.ndarray | None:
        if self.mask is not None and frame_idx - self._last_update_frame < self.config.update_interval:
            return self.mask
        self.mask = self._estimate_mask(frame)
        self._last_update_frame = frame_idx
        return self.mask

    def contains_anchor(self, det: object, frame_shape: tuple[int, int]) -> bool:
        if self.mask is None:
            return True
        frame_h, frame_w = frame_shape
        if self.mask.shape[:2] != (frame_h, frame_w):
            return True
        center_x = int(round((float(det.x1) + float(det.x2)) / 2.0))
        anchor_y = int(round(float(det.y2) - 2.0))
        center_x = max(0, min(frame_w - 1, center_x))
        anchor_y = max(0, min(frame_h - 1, anchor_y))
        return bool(self.mask[anchor_y, center_x] > 0)

    def _estimate_mask(self, frame: np.ndarray) -> np.ndarray:
        height, width = frame.shape[:2]
        scale = self.config.resize_width / max(width, 1)
        resized_h = max(1, int(round(height * scale)))
        resized = cv2.resize(frame, (self.config.resize_width, resized_h))
        hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV)

        sample_start = int(round(resized_h * self.config.sample_start_ratio))
        sample_region = hsv[sample_start:, :, :].reshape(-1, 3)
        if len(sample_region) == 0:
            return self._fallback_mask(height, width)

        sample = sample_region[:: self.config.sample_stride].astype(np.float32)
        if len(sample) < self.config.cluster_count * 10:
            return self._fallback_mask(height, width)

        criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
        _compactness, labels, centers = cv2.kmeans(
            sample,
            self.config.cluster_count,
            None,
            criteria,
            3,
            cv2.KMEANS_PP_CENTERS,
        )
        counts = np.bincount(labels.flatten(), minlength=self.config.cluster_count)
        keep_labels = counts.argsort()[-self.config.keep_cluster_count :]

        flat_hsv = hsv.reshape(-1, 3).astype(np.float32)
        distances = np.linalg.norm(flat_hsv[:, None, :] - centers[None, :, :], axis=2)
        nearest = distances.argmin(axis=1).reshape(resized_h, self.config.resize_width)
        mask_small = np.isin(nearest, keep_labels).astype(np.uint8) * 255

        kernel = np.ones((self.config.morph_kernel_size, self.config.morph_kernel_size), dtype=np.uint8)
        mask_small = cv2.morphologyEx(mask_small, cv2.MORPH_CLOSE, kernel)
        mask_small = cv2.morphologyEx(mask_small, cv2.MORPH_OPEN, kernel)
        mask_small = self._keep_playable_components(mask_small)

        if mask_small.max() == 0:
            return self._fallback_mask(height, width)
        return cv2.resize(mask_small, (width, height), interpolation=cv2.INTER_NEAREST)

    def _keep_playable_components(self, mask_small: np.ndarray) -> np.ndarray:
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(mask_small)
        kept = np.zeros_like(mask_small)
        image_h, image_w = mask_small.shape[:2]
        min_area = int(image_h * image_w * self.config.min_component_ratio)
        bottom_limit = int(image_h * self.config.bottom_band_ratio)

        for label in range(1, num_labels):
            _x, y, _w, h, area = stats[label]
            bottom = y + h
            touches_bottom = bottom >= image_h - 1
            if area < min_area:
                continue
            if not touches_bottom and bottom < bottom_limit:
                continue
            kept[labels == label] = 255
        return kept

    def _fallback_mask(self, height: int, width: int) -> np.ndarray:
        mask = np.zeros((height, width), dtype=np.uint8)
        start_y = int(round(height * self.config.sample_start_ratio))
        mask[start_y:, :] = 255
        return mask

def build_play_area_filter(args: object) -> PlayAreaFilter | None:
    if args.disable_play_area_filter:
        return None
    config = PlayAreaConfig(
        update_interval=args.play_area_update_interval,
        resize_width=args.play_area_resize_width,
        sample_start_ratio=args.play_area_sample_start_ratio,
    )
    return PlayAreaFilter(config)
