from app.pose.schemas import Keypoint
from app.pose.video.joint_types import DetectorCue, PoseSampleFrame


KEYPOINT_NAMES = [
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


def make_cue(
    frame_index: int,
    *,
    release: float,
    control: float,
    rim: float = 0.0,
    pass_score: float = 0.0,
    ball_visible: bool = True,
    rim_visible: bool = False,
) -> DetectorCue:
    return DetectorCue(
        frame_index=frame_index,
        timestamp_sec=frame_index * 0.1,
        ball_visible=ball_visible,
        rim_visible=rim_visible,
        release_score=release,
        rim_score=rim,
        control_score=control,
        dunk_score=0.0,
        pass_score=pass_score,
    )


def make_pose_sample(frame_index: int, offset_x: float = 0.0, offset_y: float = 0.0) -> PoseSampleFrame:
    keypoints: list[Keypoint] = []
    for index, name in enumerate(KEYPOINT_NAMES):
        row = index // 4
        col = index % 4
        x = min(0.92, 0.22 + col * 0.11 + offset_x)
        y = min(0.92, 0.14 + row * 0.09 + offset_y)
        keypoints.append(Keypoint(name=name, x=x, y=y, confidence=0.96))
    return PoseSampleFrame(
        frame_index=frame_index,
        timestamp_sec=frame_index * 0.1,
        keypoints=keypoints,
    )


def make_pose_sample_with_overrides(
    frame_index: int,
    *,
    overrides: dict[str, tuple[float, float]],
    offset_x: float = 0.0,
    offset_y: float = 0.0,
) -> PoseSampleFrame:
    base = make_pose_sample(frame_index, offset_x=offset_x, offset_y=offset_y)
    points = []
    for point in base.keypoints:
        x, y = overrides.get(point.name, (point.x, point.y))
        points.append(Keypoint(name=point.name, x=x, y=y, confidence=point.confidence))
    return PoseSampleFrame(frame_index=base.frame_index, timestamp_sec=base.timestamp_sec, keypoints=points)


def make_pose_samples(count: int) -> list[PoseSampleFrame]:
    return [make_pose_sample(index, offset_x=index * 0.005, offset_y=index * 0.004) for index in range(count)]


def make_tail_finish_pose_samples() -> list[PoseSampleFrame]:
    return [
        make_pose_sample_with_overrides(
            0,
            overrides={
                "left_wrist": (0.47, 0.78),
                "right_wrist": (0.56, 0.79),
                "left_knee": (0.44, 0.78),
                "right_knee": (0.57, 0.78),
            },
        ),
        make_pose_sample_with_overrides(
            1,
            overrides={
                "left_wrist": (0.46, 0.76),
                "right_wrist": (0.55, 0.77),
                "left_knee": (0.44, 0.76),
                "right_knee": (0.57, 0.77),
            },
        ),
        make_pose_sample_with_overrides(
            2,
            overrides={
                "left_wrist": (0.47, 0.67),
                "right_wrist": (0.53, 0.67),
                "left_knee": (0.43, 0.74),
                "right_knee": (0.57, 0.76),
            },
        ),
        make_pose_sample_with_overrides(
            3,
            overrides={
                "left_wrist": (0.48, 0.66),
                "right_wrist": (0.52, 0.67),
                "left_knee": (0.42, 0.72),
                "right_knee": (0.56, 0.76),
            },
        ),
        make_pose_sample_with_overrides(
            4,
            overrides={
                "left_wrist": (0.36, 0.31),
                "right_wrist": (0.50, 0.58),
                "left_shoulder": (0.39, 0.47),
                "right_shoulder": (0.52, 0.50),
                "left_hip": (0.46, 0.63),
                "right_hip": (0.56, 0.63),
                "left_knee": (0.44, 0.65),
                "right_knee": (0.57, 0.76),
                "nose": (0.43, 0.34),
            },
        ),
        make_pose_sample_with_overrides(
            5,
            overrides={
                "left_wrist": (0.35, 0.28),
                "right_wrist": (0.47, 0.56),
                "left_shoulder": (0.39, 0.46),
                "right_shoulder": (0.51, 0.50),
                "left_hip": (0.46, 0.62),
                "right_hip": (0.55, 0.62),
                "left_knee": (0.43, 0.64),
                "right_knee": (0.56, 0.75),
                "nose": (0.42, 0.33),
            },
        ),
    ]
