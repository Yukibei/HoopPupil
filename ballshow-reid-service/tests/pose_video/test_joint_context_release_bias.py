import unittest
from pathlib import Path

from app.pose.schemas import Keypoint
from app.pose.video.joint_context import JointContextAnalyzer, _DetectorCue
from app.pose.video.joint_types import PoseSampleFrame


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


def make_pose_sample(
    frame_index: int,
    *,
    overrides: dict[str, tuple[float, float]] | None = None,
) -> PoseSampleFrame:
    overrides = overrides or {}
    keypoints: list[Keypoint] = []
    for index, name in enumerate(KEYPOINT_NAMES):
        row = index // 4
        col = index % 4
        x = 0.24 + col * 0.10 + frame_index * 0.003
        y = 0.14 + row * 0.09 + frame_index * 0.003
        if name in overrides:
            x, y = overrides[name]
        keypoints.append(Keypoint(name=name, x=x, y=y, confidence=0.96))
    return PoseSampleFrame(frame_index=frame_index, timestamp_sec=frame_index * 0.1, keypoints=keypoints)


def make_short_layup_pose_samples() -> list[PoseSampleFrame]:
    return [
        make_pose_sample(0, overrides={"left_wrist": (0.45, 0.78), "right_wrist": (0.56, 0.79)}),
        make_pose_sample(1, overrides={"left_wrist": (0.46, 0.76), "right_wrist": (0.55, 0.77)}),
        make_pose_sample(2, overrides={"left_wrist": (0.47, 0.72), "right_wrist": (0.54, 0.74)}),
        make_pose_sample(3, overrides={"left_wrist": (0.48, 0.68), "right_wrist": (0.53, 0.69)}),
        make_pose_sample(
            4,
            overrides={
                "left_wrist": (0.37, 0.34),
                "right_wrist": (0.50, 0.58),
                "left_shoulder": (0.40, 0.48),
                "right_shoulder": (0.53, 0.50),
                "left_hip": (0.47, 0.63),
                "right_hip": (0.56, 0.63),
                "left_knee": (0.43, 0.65),
                "right_knee": (0.57, 0.77),
            },
        ),
        make_pose_sample(
            5,
            overrides={
                "left_wrist": (0.35, 0.29),
                "right_wrist": (0.48, 0.56),
                "left_shoulder": (0.39, 0.46),
                "right_shoulder": (0.51, 0.50),
                "left_hip": (0.46, 0.62),
                "right_hip": (0.55, 0.62),
                "left_knee": (0.42, 0.63),
                "right_knee": (0.56, 0.76),
                "nose": (0.42, 0.33),
            },
        ),
    ]


def make_release_only_cues() -> list[_DetectorCue]:
    cue_specs = [
        (0, 0.16, 0.38, 0.00, False, 0.24, 0.80, None, None),
        (1, 0.21, 0.35, 0.00, False, 0.27, 0.76, None, None),
        (2, 0.30, 0.30, 0.00, False, 0.31, 0.70, None, None),
        (3, 0.57, 0.26, 0.00, False, 0.35, 0.63, None, None),
        (4, 0.61, 0.24, 0.00, False, 0.39, 0.57, None, None),
        (5, 0.67, 0.20, 0.00, False, 0.43, 0.50, None, None),
        (6, 0.63, 0.16, 0.12, True, 0.46, 0.45, 0.54, 0.42),
        (7, 0.59, 0.12, 0.22, True, 0.48, 0.42, 0.54, 0.42),
        (8, 0.54, 0.08, 0.00, False, 0.50, 0.40, None, None),
        (9, 0.28, 0.06, 0.00, False, 0.51, 0.39, None, None),
        (10, 0.12, 0.04, 0.00, False, None, None, None, None),
        (11, 0.08, 0.02, 0.00, False, None, None, None, None),
    ]
    cues: list[_DetectorCue] = []
    for frame_index, release, control, rim_score, rim_visible, ball_x, ball_y, rim_x, rim_y in cue_specs:
        cues.append(
            _DetectorCue(
                frame_index=frame_index,
                timestamp_sec=frame_index * 0.1,
                ball_visible=ball_x is not None,
                rim_visible=rim_visible,
                release_score=release,
                rim_score=rim_score,
                control_score=control,
                dunk_score=0.0,
                pass_score=0.0,
                ball_x=ball_x,
                ball_y=ball_y,
                rim_x=rim_x,
                rim_y=rim_y,
            )
        )
    return cues


class JointContextReleaseBiasTest(unittest.TestCase):
    def test_short_layup_with_release_only_detector_should_not_default_to_shoot(self) -> None:
        analyzer = JointContextAnalyzer()
        analyzer._collect_detector_cues = lambda *_args, **_kwargs: make_release_only_cues()

        result = analyzer.analyze(
            video_path=Path("demo.mp4"),
            pose_samples=make_short_layup_pose_samples(),
            pose_action="dribble",
            pose_score=48.0,
            pose_vote_map={
                "dribble": 0.48,
                "shoot": 0.40,
                "layup": 0.08,
                "pass": 0.10,
            },
            total_frames=36,
        )

        self.assertEqual("layup", result.final_action_type)
        self.assertGreater(result.action_candidates[0].score, result.action_candidates[1].score)
        self.assertEqual("layup", result.action_candidates[0].action_type)


if __name__ == "__main__":
    unittest.main()
