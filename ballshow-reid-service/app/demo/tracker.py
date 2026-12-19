"""P2: 轻量 ByteTrack 风格跟踪器。"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy.optimize import linear_sum_assignment

from app.demo.detector import Detection


@dataclass
class Track:
    x1: float
    y1: float
    x2: float
    y2: float
    track_id: int
    age: int = 0
    lost_frames: int = 0
    is_active: bool = True
    label: str = "player"


class _InternalTrack:
    _next_id: int = 1

    def __init__(self, det: Detection):
        self.track_id = _InternalTrack._next_id
        _InternalTrack._next_id += 1
        self.box = np.array([det.x1, det.y1, det.x2, det.y2])
        self.conf = det.conf
        self.label = det.label
        self.age = 1
        self.lost = 0
        self.velocity = np.zeros(4)

    def predict(self) -> None:
        self.box = self.box + self.velocity
        self.box[:2] = np.maximum(0, self.box[:2])

    def update(self, det: Detection) -> None:
        new_box = np.array([det.x1, det.y1, det.x2, det.y2])
        self.velocity = 0.7 * self.velocity + 0.3 * (new_box - self.box)
        self.box = new_box
        self.conf = det.conf
        self.label = det.label
        self.age += 1
        self.lost = 0

    def mark_lost(self) -> None:
        self.lost += 1

    def to_track(self) -> Track:
        return Track(
            x1=float(self.box[0]),
            y1=float(self.box[1]),
            x2=float(self.box[2]),
            y2=float(self.box[3]),
            track_id=self.track_id,
            age=self.age,
            lost_frames=self.lost,
            is_active=self.lost == 0,
            label=self.label,
        )


def _iou_batch(boxes_a: np.ndarray, boxes_b: np.ndarray) -> np.ndarray:
    if len(boxes_a) == 0 or len(boxes_b) == 0:
        return np.zeros((len(boxes_a), len(boxes_b)))
    x1 = np.maximum(boxes_a[:, 0:1], boxes_b[:, 0:1].T)
    y1 = np.maximum(boxes_a[:, 1:2], boxes_b[:, 1:2].T)
    x2 = np.minimum(boxes_a[:, 2:3], boxes_b[:, 2:3].T)
    y2 = np.minimum(boxes_a[:, 3:4], boxes_b[:, 3:4].T)
    inter = np.maximum(0, x2 - x1) * np.maximum(0, y2 - y1)
    area_a = (boxes_a[:, 2] - boxes_a[:, 0]) * (boxes_a[:, 3] - boxes_a[:, 1])
    area_b = (boxes_b[:, 2] - boxes_b[:, 0]) * (boxes_b[:, 3] - boxes_b[:, 1])
    union = area_a[:, None] + area_b[None, :] - inter
    return inter / (union + 1e-6)


def _hungarian_assign(iou_mat: np.ndarray, threshold: float) -> list[tuple[int, int]]:
    matches: list[tuple[int, int]] = []
    if iou_mat.size == 0:
        return matches
    cost = 1 - iou_mat
    row_ind, col_ind = linear_sum_assignment(cost)
    for row, col in zip(row_ind, col_ind):
        if iou_mat[row, col] >= threshold:
            matches.append((int(row), int(col)))
    return matches


class SimpleTracker:
    """轻量 ByteTrack 风格跟踪器。"""

    def __init__(
        self,
        high_thresh: float = 0.5,
        low_thresh: float = 0.2,
        max_lost: int = 60,
        smooth_alpha: float = 0.7,
        smooth_distance: float = 50.0,
    ):
        self.tracks: list[_InternalTrack] = []
        self.high_thresh = high_thresh
        self.low_thresh = low_thresh
        self.max_lost = max_lost
        self._smooth_alpha = smooth_alpha
        self._smooth_distance = smooth_distance
        self._prev_positions: dict[int, np.ndarray] = {}

    def update(self, detections: list[Detection]) -> list[Track]:
        high_dets = [d for d in detections if d.conf >= self.high_thresh]
        low_dets = [d for d in detections if self.low_thresh <= d.conf < self.high_thresh]

        for track in self.tracks:
            track.predict()

        active = [track for track in self.tracks if track.lost == 0]
        lost = [track for track in self.tracks if track.lost > 0]

        if active and high_dets:
            t_boxes = np.array([track.box for track in active])
            d_boxes = np.array([[d.x1, d.y1, d.x2, d.y2] for d in high_dets])
            matches = _hungarian_assign(_iou_batch(t_boxes, d_boxes), 0.3)
        else:
            matches = []

        matched_t = {match[0] for match in matches}
        matched_d = {match[1] for match in matches}
        for track_idx, det_idx in matches:
            active[track_idx].update(high_dets[det_idx])

        unmatched_dets = [high_dets[index] for index in range(len(high_dets)) if index not in matched_d]
        unmatched_tracks = [active[index] for index in range(len(active)) if index not in matched_t]

        if unmatched_tracks and low_dets:
            t_boxes = np.array([track.box for track in unmatched_tracks])
            d_boxes = np.array([[d.x1, d.y1, d.x2, d.y2] for d in low_dets])
            matches2 = _hungarian_assign(_iou_batch(t_boxes, d_boxes), 0.3)
            for track_idx, det_idx in matches2:
                unmatched_tracks[track_idx].update(low_dets[det_idx])
            still_unmatched = [
                unmatched_tracks[index]
                for index in range(len(unmatched_tracks))
                if index not in {match[0] for match in matches2}
            ]
        else:
            still_unmatched = unmatched_tracks

        if lost and unmatched_dets:
            t_boxes = np.array([track.box for track in lost])
            d_boxes = np.array([[d.x1, d.y1, d.x2, d.y2] for d in unmatched_dets])
            matches3 = _hungarian_assign(_iou_batch(t_boxes, d_boxes), 0.3)
            matched_lost_d: set[int] = set()
            for track_idx, det_idx in matches3:
                lost[track_idx].update(unmatched_dets[det_idx])
                matched_lost_d.add(det_idx)
            unmatched_dets = [
                unmatched_dets[index]
                for index in range(len(unmatched_dets))
                if index not in matched_lost_d
            ]

        for track in still_unmatched:
            track.mark_lost()

        for detection in unmatched_dets:
            self.tracks.append(_InternalTrack(detection))

        self.tracks = [track for track in self.tracks if track.lost <= self.max_lost]
        result = [track.to_track() for track in self.tracks if track.lost == 0]
        self._apply_smooth(result)
        return result

    def _apply_smooth(self, tracks: list[Track]) -> None:
        new_prev: dict[int, np.ndarray] = {}
        for track in tracks:
            cur = np.array([track.x1, track.y1, track.x2, track.y2])
            prev = self._prev_positions.get(track.track_id)
            if prev is not None:
                dist = float(np.linalg.norm(cur[:2] - prev[:2]))
                if dist < self._smooth_distance:
                    alpha = self._smooth_alpha
                    smoothed = alpha * cur + (1 - alpha) * prev
                    track.x1, track.y1 = float(smoothed[0]), float(smoothed[1])
                    track.x2, track.y2 = float(smoothed[2]), float(smoothed[3])
                    cur = smoothed
            new_prev[track.track_id] = cur
        self._prev_positions = new_prev