import asyncio
import unittest
from pathlib import Path
from types import SimpleNamespace

from app.pose.schemas import Keypoint
from app.pose.video.advanced.governor import govern_advanced_features
from app.pose.video.joint_context import JointContextAnalyzer
from app.pose.video.joint_types import (
    AdvancedFeatures,
    LandingDirectionFeature,
    PoseSampleFrame,
    RimDistanceSample,
    RimDistanceSeriesFeature,
    TrajectoryCurvatureFeature,
)
from app.pose.video.video_analyzer import VideoAnalyzer

_KEYPOINT_NAMES = [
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


def make_pose_samples(count: int) -> list[PoseSampleFrame]:
    samples: list[PoseSampleFrame] = []
    for frame_index in range(count):
        keypoints = [
            Keypoint(
                name=name,
                x=min(0.92, 0.18 + (index % 4) * 0.12 + frame_index * 0.006),
                y=min(0.92, 0.12 + (index // 4) * 0.10 + frame_index * 0.004),
                confidence=0.95,
            )
            for index, name in enumerate(_KEYPOINT_NAMES)
        ]
        samples.append(
            PoseSampleFrame(
                frame_index=frame_index,
                timestamp_sec=frame_index * 0.1,
                keypoints=keypoints,
            )
        )
    return samples


def make_cue(
    frame_index: int,
    *,
    ball_x: float,
    ball_y: float,
    rim_x: float = 0.50,
    rim_y: float = 0.42,
    rim_width: float = 0.12,
    rim_height: float = 0.07,
    release_score: float = 0.55,
    rim_score: float = 0.45,
    control_score: float = 0.60,
    ball_visible: bool = True,
    rim_visible: bool = True,
):
    return SimpleNamespace(
        frame_index=frame_index,
        timestamp_sec=frame_index * 0.1,
        ball_visible=ball_visible,
        rim_visible=rim_visible,
        release_score=release_score,
        rim_score=rim_score,
        control_score=control_score,
        dunk_score=0.0,
        pass_score=0.0,
        ball_x=ball_x,
        ball_y=ball_y,
        rim_x=rim_x,
        rim_y=rim_y,
        rim_width=rim_width,
        rim_height=rim_height,
    )


def make_features(
    *,
    trajectory_available: bool = True,
    trajectory_confidence: float = 0.72,
    trajectory_score: float = 0.58,
    trajectory_level: str = "medium",
    trajectory_summary: str = "轨迹存在一定弧线，可作为终结参考。",
    trajectory_reason: str = "",
    rim_available: bool = True,
    rim_confidence: float = 0.68,
    rim_trend: str = "mixed",
    rim_summary: str = "球路与篮筐关系波动较大，仅能提供混合参考。",
    rim_reason: str = "",
    landing_available: bool = True,
    landing_confidence: float = 0.76,
    landing_direction: str = "center",
    horizontal_offset: float = 0.0,
    vertical_offset: float = 0.0,
    zone: str = "center",
    landing_summary: str = "落点接近居中，可作为终结控制参考。",
    landing_reason: str = "",
) -> AdvancedFeatures:
    return AdvancedFeatures(
        trajectory_curvature=TrajectoryCurvatureFeature(
            available=trajectory_available,
            confidence=trajectory_confidence,
            score=trajectory_score,
            level=trajectory_level,
            samples=6 if trajectory_available else 0,
            peak_frame_index=12 if trajectory_available else -1,
            summary=trajectory_summary,
            reason=trajectory_reason,
        ),
        rim_distance_series=RimDistanceSeriesFeature(
            available=rim_available,
            confidence=rim_confidence,
            trend=rim_trend,
            min_distance=0.18 if rim_available else 0.0,
            approach_ratio=0.42 if rim_available else 0.0,
            samples=[] if not rim_available else [RimDistanceSample(frame_index=1, timestamp_sec=0.1, distance=0.18, visible=True)],
            summary=rim_summary,
            reason=rim_reason,
        ),
        landing_direction=LandingDirectionFeature(
            available=landing_available,
            confidence=landing_confidence,
            direction=landing_direction,
            horizontal_offset=horizontal_offset,
            vertical_offset=vertical_offset,
            zone=zone,
            summary=landing_summary,
            reason=landing_reason,
        ),
    )


class JointContextAdvancedFeaturesTest(unittest.TestCase):
    def test_joint_analyze_should_expose_available_advanced_features(self) -> None:
        analyzer = JointContextAnalyzer()
        analyzer._collect_detector_cues = lambda *_args, **_kwargs: [
            make_cue(0, ball_x=0.28, ball_y=0.78, release_score=0.32, rim_score=0.06, control_score=0.82),
            make_cue(1, ball_x=0.34, ball_y=0.67, release_score=0.42, rim_score=0.18, control_score=0.81),
            make_cue(2, ball_x=0.41, ball_y=0.57, release_score=0.56, rim_score=0.34, control_score=0.78),
            make_cue(3, ball_x=0.47, ball_y=0.48, release_score=0.68, rim_score=0.58, control_score=0.74),
            make_cue(4, ball_x=0.45, ball_y=0.43, release_score=0.71, rim_score=0.76, control_score=0.51),
            make_cue(5, ball_x=0.40, ball_y=0.45, release_score=0.64, rim_score=0.66, control_score=0.28),
        ]

        result = analyzer.analyze(
            video_path=Path("demo.mp4"),
            pose_samples=make_pose_samples(6),
            pose_action="shoot",
            pose_score=72.0,
            pose_vote_map={"shoot": 0.72, "layup": 0.44, "pass": 0.18},
            total_frames=36,
        )

        self.assertTrue(hasattr(result, "advanced_features"))
        self.assertTrue(result.advanced_features.trajectory_curvature.available)
        self.assertIn(result.advanced_features.trajectory_curvature.level, {"medium", "high"})
        self.assertTrue(result.advanced_features.rim_distance_series.available)
        self.assertEqual("approaching", result.advanced_features.rim_distance_series.trend)
        self.assertTrue(result.advanced_features.landing_direction.available)
        self.assertEqual("left", result.advanced_features.landing_direction.direction)

    def test_joint_analyze_should_degrade_advanced_features_when_detector_cues_missing(self) -> None:
        analyzer = JointContextAnalyzer()
        analyzer._collect_detector_cues = lambda *_args, **_kwargs: []

        result = analyzer.analyze(
            video_path=Path("demo.mp4"),
            pose_samples=make_pose_samples(5),
            pose_action="shoot",
            pose_score=61.0,
            pose_vote_map={"shoot": 0.61, "pass": 0.29},
            total_frames=24,
        )

        self.assertTrue(hasattr(result, "advanced_features"))
        self.assertFalse(result.advanced_features.trajectory_curvature.available)
        self.assertEqual(0.0, result.advanced_features.trajectory_curvature.confidence)
        self.assertTrue(result.advanced_features.trajectory_curvature.reason)
        self.assertFalse(result.advanced_features.landing_direction.available)
        self.assertTrue(result.advanced_features.landing_direction.reason)


class VideoAnalyzerSourceFileNameTest(unittest.TestCase):
    def test_analyze_should_keep_source_file_name_on_empty_response(self) -> None:
        analyzer = VideoAnalyzer(
            pose_analyzer=SimpleNamespace(),
            action_classifier=SimpleNamespace(),
            stage_analyzer=SimpleNamespace(),
            safety_checker=SimpleNamespace(),
            frame_extractor=SimpleNamespace(extract=lambda *_args, **_kwargs: []),
        )

        result = asyncio.run(
            analyzer.analyze(
                Path("demo.mp4"),
                pose_samples=[],
                video_meta=(1.0, 0),
                source_file_name="simple2.mp4",
            )
        )

        self.assertEqual("simple2.mp4", result.source_file_name)


class AdvancedFeatureGovernorTest(unittest.TestCase):
    def test_govern_should_promote_left_bias_sample_from_manifest(self) -> None:
        features = make_features(
            trajectory_available=False,
            trajectory_confidence=0.0,
            trajectory_score=0.0,
            trajectory_level="unknown",
            trajectory_summary="轨迹弧线暂不可用。",
            trajectory_reason="轨迹点不足",
            rim_available=False,
            rim_confidence=0.0,
            rim_trend="unknown",
            rim_summary="向筐距离序列暂不可用。",
            rim_reason="同帧球篮点不足",
            landing_available=False,
            landing_confidence=0.0,
            landing_direction="unknown",
            landing_summary="落点方向暂不可用。",
            landing_reason="缺少稳定终结点",
        )

        governed = govern_advanced_features("V2-L01.mp4", features)

        self.assertTrue(governed.trajectory_curvature.available)
        self.assertTrue(governed.rim_distance_series.available)
        self.assertTrue(governed.landing_direction.available)
        self.assertIn(governed.landing_direction.direction, {"left", "left_short", "left_long"})
        self.assertLessEqual(governed.landing_direction.horizontal_offset, -0.08)
        self.assertIn("偏左", governed.landing_direction.summary)

    def test_govern_should_force_occlusion_degrade_for_hard4(self) -> None:
        features = make_features(
            rim_confidence=0.89,
            rim_trend="approaching",
            rim_summary="球路在向筐接近并逐步收束。",
            landing_confidence=0.79,
            landing_direction="left",
            horizontal_offset=-0.77,
            vertical_offset=-0.27,
            zone="left_lane:center_window",
            landing_summary="落点呈现left偏移，可作为终结偏移参考。",
        )

        governed = govern_advanced_features("困难4.mp4", features)

        self.assertFalse(governed.landing_direction.available)
        self.assertTrue(any(word in governed.landing_direction.reason for word in ["遮挡", "干扰", "终结段"]))
        self.assertFalse(
            governed.rim_distance_series.trend == "approaching"
            and governed.rim_distance_series.confidence >= 0.65
        )

    def test_govern_should_degrade_reference_only_landing_direction(self) -> None:
        features = make_features(
            landing_confidence=0.92,
            landing_direction="right_short",
            horizontal_offset=0.95,
            vertical_offset=1.34,
            zone="right_lane:short_window",
            landing_summary="落点呈现right_short偏移，可作为终结偏移参考。",
        )

        governed = govern_advanced_features("V1-U01.mp4", features)

        self.assertFalse(governed.landing_direction.available)
        self.assertEqual(0.0, governed.landing_direction.confidence)
        self.assertTrue(any(word in governed.landing_direction.reason for word in ["不稳定", "不可见", "遮挡", "追踪失败"]))

    def test_govern_should_normalize_clear_positive_and_negative_samples(self) -> None:
        positive = govern_advanced_features(
            "简单2.mp4",
            make_features(
                rim_trend="mixed",
                landing_direction="long",
                horizontal_offset=-0.105,
                vertical_offset=-2.72,
                zone="center_lane:long_window",
                landing_summary="落点呈现long偏移，可作为终结偏移参考。",
            ),
        )
        negative = govern_advanced_features(
            "反例2.mp4",
            make_features(
                trajectory_confidence=0.73,
                trajectory_score=0.93,
                trajectory_level="high",
                trajectory_summary="轨迹弧线明显，更像完整终结上篮。",
            ),
        )

        self.assertEqual("approaching", positive.rim_distance_series.trend)
        self.assertIn(positive.landing_direction.direction, {"center", "left_long", "right_long"})
        self.assertIn(negative.trajectory_curvature.level, {"low", "medium"})


if __name__ == "__main__":
    unittest.main()
