from __future__ import annotations

from app.pose.video.joint_types import DetectorCue, PoseSampleFrame, TimelineCue


def build_timeline(
    pose_samples: list[PoseSampleFrame],
    detector_cues: list[DetectorCue],
) -> list[TimelineCue]:
    detector_map = {cue.frame_index: cue for cue in detector_cues}
    timeline: list[TimelineCue] = []
    for index, sample in enumerate(pose_samples):
        cue = detector_map.get(sample.frame_index)
        release_score = cue.release_score if cue else 0.0
        rim_score = cue.rim_score if cue else 0.0
        control_score = cue.control_score if cue else 0.0
        timeline.append(
            TimelineCue(
                frame_index=sample.frame_index,
                timestamp_sec=round(sample.timestamp_sec, 3),
                pose_energy=round(_pose_energy(pose_samples, index), 4),
                release_score=round(release_score, 4),
                rim_score=round(rim_score, 4),
                control_score=round(control_score, 4),
                dominant_quadrant=_dominant_quadrant(sample),
                phase=_phase_name(release_score, rim_score, control_score),
                ball_visible=cue.ball_visible if cue else False,
                rim_visible=cue.rim_visible if cue else False,
            )
        )
    return timeline


def _pose_energy(pose_samples: list[PoseSampleFrame], index: int) -> float:
    if index <= 0:
        return 0.0
    prev = {point.name: point for point in pose_samples[index - 1].keypoints}
    curr = {point.name: point for point in pose_samples[index].keypoints}
    values = []
    for joint in ("left_wrist", "right_wrist", "left_knee", "right_knee", "left_ankle", "right_ankle"):
        if joint not in prev or joint not in curr:
            continue
        dx = curr[joint].x - prev[joint].x
        dy = curr[joint].y - prev[joint].y
        values.append((dx * dx + dy * dy) ** 0.5)
    return sum(values) / len(values) if values else 0.0


def _dominant_quadrant(sample: PoseSampleFrame) -> str:
    right_count = sum(1 for point in sample.keypoints if point.x >= 0.5)
    upper_count = sum(1 for point in sample.keypoints if point.y < 0.5)
    if upper_count >= len(sample.keypoints) / 2 and right_count >= len(sample.keypoints) / 2:
        return "upper_right"
    if upper_count >= len(sample.keypoints) / 2:
        return "upper_left"
    if right_count >= len(sample.keypoints) / 2:
        return "lower_right"
    return "lower_left"


def _phase_name(release_score: float, rim_score: float, control_score: float) -> str:
    if rim_score >= 0.65:
        return "finish"
    if release_score >= 0.58:
        return "release"
    if control_score >= 0.45:
        return "load"
    return "adjust"
