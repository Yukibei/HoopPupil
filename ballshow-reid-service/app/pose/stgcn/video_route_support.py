from __future__ import annotations

from dataclasses import asdict

import numpy as np

from app.pose.stgcn.skeleton_renderer import STGCNResult
from app.pose.text_codec import normalize_payload_texts
from app.pose.video.joint_types import PoseSampleFrame

_MAX_STGCN_PLAYBACK_FRAMES = 18


def build_playback_frames(keypoints_seq: list[list], fps: float) -> list[dict[str, object]]:
    if not keypoints_seq:
        return []

    frame_count = min(len(keypoints_seq), _MAX_STGCN_PLAYBACK_FRAMES)
    sampled_indices = np.linspace(0, len(keypoints_seq) - 1, frame_count, dtype=int)
    unique_indices = sorted({int(index) for index in sampled_indices.tolist()})
    safe_fps = fps if fps and fps > 0 else 30.0
    return [
        {
            "frame_index": index,
            "timestamp_sec": round(index / safe_fps, 3),
            "keypoints": _serialize_keypoints(keypoints_seq[index]),
        }
        for index in unique_indices
    ]


def build_pose_samples(keypoints_seq: list[list], fps: float, total_frames: int) -> list[PoseSampleFrame]:
    if not keypoints_seq:
        return []

    safe_fps = fps if fps and fps > 0 else 30.0
    if total_frames <= len(keypoints_seq):
        indices = list(range(len(keypoints_seq)))
    else:
        indices = np.linspace(0, total_frames - 1, len(keypoints_seq), dtype=int).tolist()
    return [
        PoseSampleFrame(
            frame_index=int(indices[idx]),
            timestamp_sec=round(float(indices[idx] / safe_fps), 3),
            keypoints=keypoints,
        )
        for idx, keypoints in enumerate(keypoints_seq)
    ]


def merge_stgcn_video_payload(
    stgcn_result: STGCNResult,
    keypoints_seq: list[list],
    fps: float,
    total_frames: int,
    cost_ms: int,
    joint_result: object | None = None,
) -> dict[str, object]:
    safe_fps = fps if fps and fps > 0 else 30.0
    video_duration = round(total_frames / safe_fps, 2)
    joint_payload = asdict(joint_result) if joint_result is not None else {}
    payload = {
        "action_type": joint_payload.get("action_type") or stgcn_result.action_type,
        "action_label": joint_payload.get("action_label") or stgcn_result.action_label,
        "confidence": round(_resolve_primary_confidence(joint_payload, stgcn_result.confidence), 4),
        "ntu_class_name": stgcn_result.ntu_class_name,
        "ntu_confidence": round(stgcn_result.ntu_confidence, 4),
        "method": stgcn_result.method,
        "top5_ntu": [[name, round(confidence, 4)] for name, confidence in stgcn_result.top5_ntu],
        "playback_frames": build_playback_frames(keypoints_seq, fps),
        "total_frames": total_frames,
        "video_duration": video_duration,
        "cost_ms": cost_ms,
    }
    if joint_payload:
        payload["action_steps"] = joint_payload.get("action_steps", [])
        payload["action_candidates"] = joint_payload.get("action_candidates", [])
        payload["joint_evidence"] = joint_payload.get("joint_evidence")
    return normalize_payload_texts(payload)


def _serialize_keypoints(keypoints: list) -> list[dict[str, object]]:
    serialized: list[dict[str, object]] = []
    for keypoint in keypoints:
        if hasattr(keypoint, "to_dict"):
            serialized.append(keypoint.to_dict())
            continue
        serialized.append(
            {
                "name": getattr(keypoint, "name", ""),
                "x": round(float(getattr(keypoint, "x", 0.0)), 4),
                "y": round(float(getattr(keypoint, "y", 0.0)), 4),
                "confidence": round(float(getattr(keypoint, "confidence", 0.0)), 4),
            }
        )
    return serialized


def _pick_primary_action_candidate(joint_payload: dict[str, object]) -> dict[str, object] | None:
    candidates = joint_payload.get("action_candidates")
    if not isinstance(candidates, list) or not candidates:
        return None

    joint_evidence = joint_payload.get("joint_evidence")
    final_action = joint_evidence.get("final_action", "") if isinstance(joint_evidence, dict) else ""
    final_label = joint_evidence.get("final_label", "") if isinstance(joint_evidence, dict) else ""
    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue
        if final_action and candidate.get("action_type") == final_action:
            return candidate
        if final_label and candidate.get("action_label") == final_label:
            return candidate
    return candidates[0] if isinstance(candidates[0], dict) else None


def _resolve_primary_confidence(joint_payload: dict[str, object], fallback_confidence: float) -> float:
    primary_candidate = _pick_primary_action_candidate(joint_payload)
    if primary_candidate is not None:
        score = primary_candidate.get("score")
        if isinstance(score, (int, float)):
            return float(score)

    joint_evidence = joint_payload.get("joint_evidence")
    if isinstance(joint_evidence, dict):
        pose_score = joint_evidence.get("pose_score")
        if isinstance(pose_score, (int, float)):
            return float(pose_score)

    return float(fallback_confidence)
