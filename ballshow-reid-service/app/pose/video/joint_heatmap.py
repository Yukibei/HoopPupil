from __future__ import annotations

from collections import defaultdict

from app.pose.video.joint_types import BodyHeatmap, JointHeatmapOverview, PoseSampleFrame, QuadrantIntensity, TimelineCue

TRACK_JOINTS = (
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
)

QUADRANT_LABELS = {
    "upper_left": "上肢左侧",
    "upper_right": "上肢右侧",
    "lower_left": "下肢左侧",
    "lower_right": "下肢右侧",
}


def build_joint_heatmap(
    pose_samples: list[PoseSampleFrame],
    timeline_cues: list[TimelineCue],
    total_frames: int,
    rows: int = 16,
    cols: int = 10,
) -> JointHeatmapOverview:
    grid = [[0.0 for _ in range(cols)] for _ in range(rows)]
    quadrant_weights: defaultdict[str, float] = defaultdict(float)
    speeds: list[float] = []

    for index in range(1, len(pose_samples)):
        previous_map = _keypoint_map(pose_samples[index - 1])
        current_map = _keypoint_map(pose_samples[index])
        dt = max(pose_samples[index].timestamp_sec - pose_samples[index - 1].timestamp_sec, 0.08)

        for joint_name in TRACK_JOINTS:
            prev_point = previous_map.get(joint_name)
            curr_point = current_map.get(joint_name)
            if prev_point is None or curr_point is None:
                continue

            dx = curr_point.x - prev_point.x
            dy = curr_point.y - prev_point.y
            speed = ((dx * dx + dy * dy) ** 0.5) / dt
            row = min(rows - 1, max(0, int(curr_point.y * rows)))
            col = min(cols - 1, max(0, int(curr_point.x * cols)))
            grid[row][col] += speed
            quadrant_weights[_resolve_quadrant(row, col, rows, cols)] += speed
            speeds.append(speed)

    normalized_grid, peak_region = _normalize_grid(grid)
    quadrants = _build_quadrants(quadrant_weights)
    compact_timeline = _compact_timeline(timeline_cues)

    return JointHeatmapOverview(
        layout="joint-overview",
        body_heatmap=BodyHeatmap(
            rows=rows,
            cols=cols,
            grid=normalized_grid,
            peak_region=list(peak_region),
            peak_label=QUADRANT_LABELS.get(quadrants.dominant, "上肢右侧"),
        ),
        quadrant_intensity=quadrants,
        timeline=compact_timeline,
        avg_speed=round(_average(speeds), 4),
        max_speed=round(max(speeds, default=0.0), 4),
        total_frames=total_frames,
        note=_build_note(quadrants, compact_timeline),
    )


def _keypoint_map(sample: PoseSampleFrame) -> dict[str, object]:
    return {point.name: point for point in sample.keypoints}


def _normalize_grid(grid: list[list[float]]) -> tuple[list[list[float]], tuple[int, int]]:
    max_value = 0.0
    peak_region = (0, 0)
    for row_index, row in enumerate(grid):
        for col_index, value in enumerate(row):
            if value > max_value:
                max_value = value
                peak_region = (row_index, col_index)

    if max_value <= 0:
        return [[0.0 for _ in row] for row in grid], peak_region

    normalized = [[round(value / max_value, 4) for value in row] for row in grid]
    return normalized, peak_region


def _build_quadrants(quadrant_weights: dict[str, float]) -> QuadrantIntensity:
    total_weight = sum(quadrant_weights.values())
    if total_weight <= 0:
        return QuadrantIntensity(upper_left=25.0, upper_right=25.0, lower_left=25.0, lower_right=25.0, dominant="upper_right")

    values = {name: round(quadrant_weights.get(name, 0.0) / total_weight * 100, 1) for name in QUADRANT_LABELS}
    dominant = max(values, key=values.get)
    return QuadrantIntensity(
        upper_left=values["upper_left"],
        upper_right=values["upper_right"],
        lower_left=values["lower_left"],
        lower_right=values["lower_right"],
        dominant=dominant,
    )


def _compact_timeline(timeline_cues: list[TimelineCue], max_points: int = 18) -> list[TimelineCue]:
    if len(timeline_cues) <= max_points:
        return timeline_cues
    step = len(timeline_cues) / max_points
    return [timeline_cues[min(int(round(index * step)), len(timeline_cues) - 1)] for index in range(max_points)]


def _resolve_quadrant(row: int, col: int, rows: int, cols: int) -> str:
    upper = row < rows / 2
    left = col < cols / 2
    if upper and left:
        return "upper_left"
    if upper:
        return "upper_right"
    if left:
        return "lower_left"
    return "lower_right"


def _build_note(quadrants: QuadrantIntensity, timeline_cues: list[TimelineCue]) -> str:
    dominant_label = QUADRANT_LABELS.get(quadrants.dominant, "上肢右侧")
    release_peak = max((cue.release_score for cue in timeline_cues), default=0.0)
    rim_peak = max((cue.rim_score for cue in timeline_cues), default=0.0)
    if release_peak >= 0.6 and rim_peak >= 0.5:
        return f"{dominant_label}参与最活跃，出手到近筐的衔接相对完整。"
    if release_peak >= 0.5:
        return f"{dominant_label}参与最活跃，当前更接近出手发力阶段。"
    return f"{dominant_label}移动最集中，建议结合时间轴查看节奏切换。"


def _average(values: list[float]) -> float:
    if not values:
        return 0.0
    return sum(values) / len(values)
