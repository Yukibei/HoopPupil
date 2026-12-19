"""MediaPipe 17-keypoint to COCO-17 tensor mapper for ST-GCN."""

from __future__ import annotations

import numpy as np

from app.pose.schemas import Keypoint

COCO_KEYPOINT_NAMES = [
    "nose",
    "left_eye",
    "right_eye",
    "left_ear",
    "right_ear",
    "left_shoulder",
    "right_shoulder",
    "left_elbow",
    "right_elbow",
    "left_wrist",
    "right_wrist",
    "left_hip",
    "right_hip",
    "left_knee",
    "right_knee",
    "left_ankle",
    "right_ankle",
]


def mediapipe_to_coco17(keypoints: list[Keypoint]) -> np.ndarray:
    """Convert a single MediaPipe frame into ST-GCN COCO input [C, T, V]."""
    keypoint_map = {keypoint.name: keypoint for keypoint in keypoints}
    coco = np.zeros((len(COCO_KEYPOINT_NAMES), 3), dtype=np.float32)

    for index, name in enumerate(COCO_KEYPOINT_NAMES):
        keypoint = keypoint_map.get(name)
        if keypoint is None:
            continue
        coco[index] = [keypoint.x, keypoint.y, keypoint.confidence]

    return coco.T.reshape(3, 1, len(COCO_KEYPOINT_NAMES))


def mediapipe_sequence_to_coco17(
    keypoints_seq: list[list[Keypoint]],
    target_frames: int = 300,
) -> np.ndarray:
    """Convert a MediaPipe sequence into ST-GCN COCO input [C, T, V]."""
    if not keypoints_seq:
        return np.zeros((3, target_frames, len(COCO_KEYPOINT_NAMES)), dtype=np.float32)

    frames = [mediapipe_to_coco17(keypoints) for keypoints in keypoints_seq]
    stacked = np.concatenate(frames, axis=1)
    actual_frames = stacked.shape[1]

    if actual_frames == target_frames:
        return stacked

    if actual_frames < target_frames:
        repeats = int(np.ceil(target_frames / actual_frames))
        return np.tile(stacked, (1, repeats, 1))[:, :target_frames, :]

    indices = np.linspace(0, actual_frames - 1, target_frames, dtype=int)
    return stacked[:, indices, :]
