"""姿态分析 P1 扩展路由。"""

from __future__ import annotations

import base64
import io
import logging
import time

from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image
from pydantic import BaseModel

from app.pose import runtime
from app.pose.io_utils import decode_video_frames, frames_to_2d_keypoints, frames_to_3d_keypoints, read_image, save_temp_video
from app.pose.shooting_analyzer import KeyFrame, ShootingComparison
from app.pose.stgcn.skeleton_renderer import render_skeleton
from app.pose.stgcn.video_route_support import build_playback_frames, build_pose_samples, merge_stgcn_video_payload

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/analyze/stgcn")
async def analyze_stgcn(file: UploadFile = File(...)) -> dict:
    runtime.ensure_p1_ready("ST-GCN")
    pose_analyzer = runtime.get_pose_analyzer()
    stgcn_predictor = runtime.get_stgcn_predictor()
    assert pose_analyzer is not None and stgcn_predictor is not None
    image_rgb = await read_image(file)
    start = time.perf_counter()

    pose = pose_analyzer.analyze(image_rgb)
    result = stgcn_predictor.predict_single(pose.keypoints)
    skeleton_image = render_skeleton(image_rgb, pose.keypoints, result)
    buffer = io.BytesIO()
    Image.fromarray(skeleton_image).save(buffer, format="JPEG", quality=90)
    skeleton_b64 = base64.b64encode(buffer.getvalue()).decode()
    cost_ms = int((time.perf_counter() - start) * 1000)

    return {
        "action_type": result.action_type,
        "action_label": result.action_label,
        "confidence": round(result.confidence, 4),
        "ntu_class_name": result.ntu_class_name,
        "ntu_confidence": round(result.ntu_confidence, 4),
        "method": result.method,
        "top5_ntu": [[name, round(confidence, 4)] for name, confidence in result.top5_ntu],
        "skeleton_image_base64": skeleton_b64,
        "playback_frames": build_playback_frames([pose.keypoints], fps=1.0),
        "cost_ms": cost_ms,
    }


@router.post("/analyze/stgcn/video")
async def analyze_stgcn_video(file: UploadFile = File(...)) -> dict:
    runtime.ensure_p1_ready("ST-GCN视频")
    stgcn_predictor = runtime.get_stgcn_predictor()
    video_analyzer = runtime.get_video_analyzer()
    assert stgcn_predictor is not None
    video_path, _ = await save_temp_video(file)
    try:
        start = time.perf_counter()
        frames, fps, total_frames = decode_video_frames(video_path)
        keypoints_seq = frames_to_2d_keypoints(frames)
        result = stgcn_predictor.predict_sequence(keypoints_seq)
        joint_result = None
        if video_analyzer is not None:
            try:
                joint_result = await video_analyzer.analyze(
                    video_path,
                    pose_samples=build_pose_samples(keypoints_seq, fps, total_frames),
                    video_meta=((total_frames / fps) if fps > 0 else 0.0, total_frames),
                    source_file_name=file.filename or "",
                )
            except Exception:
                logger.exception("ST-GCN video joint analyzer failed, fallback to raw ST-GCN result")
        cost_ms = int((time.perf_counter() - start) * 1000)
        return merge_stgcn_video_payload(
            stgcn_result=result,
            keypoints_seq=keypoints_seq,
            fps=fps,
            total_frames=total_frames,
            cost_ms=cost_ms,
            joint_result=joint_result,
        )
    finally:
        video_path.unlink(missing_ok=True)


@router.post("/dynamics")
async def analyze_dynamics(file: UploadFile = File(...)) -> dict:
    runtime.ensure_p1_ready("动力学分析")
    biomechanics = runtime.get_biomechanics()
    assert biomechanics is not None
    video_path, _ = await save_temp_video(file)
    try:
        start = time.perf_counter()
        frames, fps, total_frames = decode_video_frames(video_path)
        keypoints_3d_seq = frames_to_3d_keypoints(frames)
        dynamics = biomechanics.generate_dynamics_curve(keypoints_3d_seq, fps=fps)
        velocity = biomechanics.compute_velocity_profile(keypoints_3d_seq, fps=fps)
        cost_ms = int((time.perf_counter() - start) * 1000)
        return {
            "dynamics": {
                "joint_angles": dynamics.joint_angles,
                "timestamps": [round(timestamp, 4) for timestamp in dynamics.timestamps],
                "fps": dynamics.fps,
                "total_frames": dynamics.total_frames,
            },
            "velocity": {
                "velocities": velocity.velocities,
                "peak_velocity_joint": velocity.peak_velocity_joint,
                "peak_velocity_value": round(velocity.peak_velocity_value, 4),
                "peak_acceleration_joint": velocity.peak_acceleration_joint,
                "peak_acceleration_value": round(velocity.peak_acceleration_value, 4),
            },
            "cost_ms": cost_ms,
        }
    finally:
        video_path.unlink(missing_ok=True)


@router.post("/shooting/analyze")
async def analyze_shooting(file: UploadFile = File(...), template_name: str = "standard_jump_shot") -> dict:
    runtime.ensure_p1_ready("投篮分析")
    biomechanics = runtime.get_biomechanics()
    shooting_analyzer = runtime.get_shooting_analyzer()
    assert biomechanics is not None and shooting_analyzer is not None
    video_path, _ = await save_temp_video(file)
    try:
        start = time.perf_counter()
        frames, fps, _ = decode_video_frames(video_path)
        keypoints_3d_seq = frames_to_3d_keypoints(frames)
        dynamics = biomechanics.generate_dynamics_curve(keypoints_3d_seq, fps=fps)
        comparison = shooting_analyzer.compare_with_standard(dynamics, template_name)
        cost_ms = int((time.perf_counter() - start) * 1000)
        return {
            "template_name": comparison.template_name,
            "overall_similarity": round(comparison.overall_similarity, 1),
            "joint_similarities": {key: round(value, 1) for key, value in comparison.joint_similarities.items()},
            "joint_deviations": {key: round(value, 1) for key, value in comparison.joint_deviations.items()},
            "key_frames": [
                {
                    "frame_index": key_frame.frame_index,
                    "timestamp": round(key_frame.timestamp, 3),
                    "stage_name": key_frame.stage_name,
                    "joint_angles": {key: round(value, 1) for key, value in key_frame.joint_angles.items()},
                }
                for key_frame in comparison.key_frames_user
            ],
            "feedback": comparison.feedback,
            "cost_ms": cost_ms,
        }
    finally:
        video_path.unlink(missing_ok=True)


class ShootingRecord(BaseModel):
    template_name: str
    overall_similarity: float
    joint_similarities: dict[str, float]
    joint_deviations: dict[str, float]
    key_frames_user: list[dict] = []
    feedback: list[str] = []


class ShootingProfileRequest(BaseModel):
    records: list[ShootingRecord]


@router.post("/shooting/profile")
async def shooting_profile(body: ShootingProfileRequest) -> dict:
    profile_builder = runtime.get_profile_builder()
    if profile_builder is None:
        raise HTTPException(503, "投篮画像模块不可用")
    if not body.records:
        raise HTTPException(400, "records 不能为空")

    start = time.perf_counter()
    comparisons: list[ShootingComparison] = []
    for record in body.records:
        key_frames = [
            KeyFrame(
                frame_index=key_frame.get("frame_index", 0),
                timestamp=key_frame.get("timestamp", 0.0),
                stage_name=key_frame.get("stage_name", ""),
                joint_angles=key_frame.get("joint_angles", {}),
            )
            for key_frame in record.key_frames_user
        ]
        comparisons.append(
            ShootingComparison(
                template_name=record.template_name,
                overall_similarity=record.overall_similarity,
                joint_similarities=record.joint_similarities,
                joint_deviations=record.joint_deviations,
                key_frames_user=key_frames,
                feedback=record.feedback,
            )
        )

    profile = profile_builder.build(comparisons)
    cost_ms = int((time.perf_counter() - start) * 1000)
    return {
        "total_shots": profile.total_shots,
        "avg_similarity": round(profile.avg_similarity, 1),
        "consistency_score": round(profile.consistency_score, 1),
        "joint_avg_deviation": {key: round(value, 1) for key, value in profile.joint_avg_deviation.items()},
        "joint_std_deviation": {key: round(value, 1) for key, value in profile.joint_std_deviation.items()},
        "joint_avg_similarity": {key: round(value, 1) for key, value in profile.joint_avg_similarity.items()},
        "strongest_joint": profile.strongest_joint,
        "weakest_joint": profile.weakest_joint,
        "suggestions": profile.suggestions,
        "cost_ms": cost_ms,
    }
