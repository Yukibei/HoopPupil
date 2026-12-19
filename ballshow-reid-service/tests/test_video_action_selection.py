import asyncio
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.pose.routes_core as routes_core
from app.pose.schemas import ActionResult, Keypoint, PoseResult, VideoAnalyzeResponse
from app.pose.video.frame_extractor import KeyFrame
from app.pose.video.joint_types import JointActionCandidate, JointContextResult, JointEvidence, PoseSampleFrame
from app.pose.video.video_analyzer import VideoAnalyzer


def make_keypoints() -> list[Keypoint]:
    names = [
        "nose", "left_eye", "right_eye", "left_ear", "right_ear",
        "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
        "left_wrist", "right_wrist", "left_hip", "right_hip",
        "left_knee", "right_knee", "left_ankle", "right_ankle",
    ]
    return [Keypoint(name=name, x=0.5, y=0.5, confidence=0.95) for name in names]


def make_frame(frame_index: int, change_score: float) -> KeyFrame:
    return KeyFrame(
        frame_index=frame_index,
        timestamp_sec=frame_index * 0.1,
        image_rgb=np.zeros((4, 4, 3), dtype=np.uint8),
        pose_result=PoseResult(keypoints=make_keypoints()),
        keypoints_3d=[],
        change_score=change_score,
    )


class StubClassifier:
    def __init__(self, predictions: list[ActionResult]) -> None:
        self._predictions = predictions
        self._index = 0

    def classify(self, _keypoints: list[Keypoint]) -> ActionResult:
        result = self._predictions[self._index]
        self._index += 1
        return result

class StubScoreClassifier(StubClassifier):
    def score_actions(self, _keypoints: list[Keypoint]) -> dict[str, float]:
        return {
            "layup": 0.72,
            "shoot": 0.28,
            "pass": 0.14,
            "dribble": 0.12,
            "defend": 0.06,
            "dunk": 0.04,
        }


class StubStageResult:
    def to_dict(self) -> dict:
        return {
            "stage_name": "finish",
            "user_score": 84.0,
            "suggestion": "保持上篮终结连贯",
        }


class StubStageAnalyzer:
    def analyze_stages(self, _keypoints_3d: list, _action_type: str) -> list[StubStageResult]:
        return [StubStageResult()]

    def compute_tech_score(self, _stage_analyses: list[StubStageResult]) -> float:
        return 84.0


class StubSafetyChecker:
    def check(self, _keypoints_3d: list, _action_type: str) -> list:
        return []

    def compute_safety_score(self, _diagnoses: list) -> float:
        return 92.0


class StubJointAnalyzer:
    def __init__(self) -> None:
        self.pose_samples: list[PoseSampleFrame] = []

    def analyze(
        self,
        *,
        video_path: Path,
        pose_samples: list[PoseSampleFrame],
        pose_action: str,
        pose_score: float,
        pose_vote_map: dict[str, float],
        total_frames: int,
    ) -> JointContextResult:
        del video_path, pose_action, pose_score, pose_vote_map, total_frames
        self.pose_samples = pose_samples
        return JointContextResult(
            final_action_type="layup",
            final_action_label="上篮",
            action_candidates=[
                JointActionCandidate(
                    action_type="layup",
                    action_label="上篮",
                    score=78.0,
                    source="pose+ball+rim",
                    reasons=["采样序列末段更接近上篮终结。"],
                )
            ],
            joint_evidence=JointEvidence(
                detector_enabled=True,
                pose_action="layup",
                pose_score=72.0,
                final_action="layup",
                final_label="上篮",
                ball_visible_ratio=0.6,
                rim_visible_ratio=0.2,
                release_ratio=0.4,
                rim_approach_ratio=0.3,
                finish_ratio=0.1,
            ),
            heatmap_overview=None,
            advanced_features=None,
        )


class StubFrameExtractorWithScan:
    def __init__(self, sampled_frames: list[KeyFrame], key_frames: list[KeyFrame]) -> None:
        self._sampled_frames = sampled_frames
        self._key_frames = key_frames

    def scan(self, _video_path: Path, _pose_analyzer) -> SimpleNamespace:
        return SimpleNamespace(
            sampled_frames=self._sampled_frames,
            key_frames=self._key_frames,
            total_frames=40,
            duration_sec=1.6,
        )


class FakeVideoAnalyzer:
    def __init__(self) -> None:
        self.calls: list[dict[str, object]] = []

    async def analyze(
        self,
        video_path: Path,
        pose_samples: list[PoseSampleFrame] | None = None,
        video_meta: tuple[float, int] | None = None,
        source_file_name: str = "",
    ) -> VideoAnalyzeResponse:
        self.calls.append(
            {
                "video_path": video_path,
                "pose_samples": pose_samples,
                "video_meta": video_meta,
                "source_file_name": source_file_name,
            }
        )
        return VideoAnalyzeResponse(
            key_frames=[],
            action_type="layup",
            action_label="上篮",
            action_steps=["gather", "finish"],
            tech_score=84.0,
            safety_score=92.0,
            final_score=87.2,
            stage_analyses=[],
            safety_diagnoses=[],
            posture_metrics=None,
            shooting_correction=None,
            action_candidates=[],
            joint_evidence=None,
            speed_heatmap=None,
            advanced_features=None,
            source_file_name=source_file_name,
            llm_advice="ok",
            llm_model="none",
            video_duration=1.6,
            total_frames=40,
            cost_ms=12,
        )


class VideoActionSelectionTest(unittest.TestCase):
    def test_sequence_vote_prefers_layup_over_single_pass_frame(self) -> None:
        analyzer = VideoAnalyzer(
            pose_analyzer=None,
            action_classifier=StubClassifier([
                ActionResult("pass", "传球", 78.0, ["观察判断"]),
                ActionResult("layup", "上篮", 72.0, ["持球突破"]),
                ActionResult("layup", "上篮", 70.0, ["单手上举"]),
            ]),
            stage_analyzer=None,
            safety_checker=None,
            frame_extractor=None,
            llm_adapter=None,
        )
        key_frames = [
            make_frame(0, 0.9),
            make_frame(1, 0.7),
            make_frame(2, 0.6),
        ]

        main_frame, action = analyzer._select_action_result(key_frames)

        self.assertEqual("layup", action.action_type)
        self.assertEqual("上篮", action.action_label)
        self.assertEqual(1, main_frame.frame_index)

    def test_analyze_should_build_temporal_pose_samples_from_single_scan(self) -> None:
        sampled_frames = [
            make_frame(0, 0.1),
            make_frame(1, 0.2),
            make_frame(2, 0.6),
            make_frame(3, 0.4),
        ]
        key_frames = [sampled_frames[1], sampled_frames[3]]
        analyzer = VideoAnalyzer(
            pose_analyzer=SimpleNamespace(),
            action_classifier=StubScoreClassifier([
                ActionResult("layup", "上篮", 72.0, ["两步收球"]),
                ActionResult("layup", "上篮", 74.0, ["单手终结"]),
            ]),
            stage_analyzer=StubStageAnalyzer(),
            safety_checker=StubSafetyChecker(),
            frame_extractor=StubFrameExtractorWithScan(sampled_frames, key_frames),
            llm_adapter=None,
        )
        joint = StubJointAnalyzer()
        analyzer._joint = joint

        with patch("app.pose.video.video_analyzer.evaluate_posture", return_value=SimpleNamespace(overall_score=88.0, metrics=[])), patch(
            "app.pose.video.video_analyzer.analyze_shooting_form",
            return_value=SimpleNamespace(overall_grade="A", form_score=86.0, summary="ok", items=[]),
        ):
            result = asyncio.run(analyzer.analyze(Path("demo.mp4"), source_file_name="demo.mp4"))

        self.assertEqual("layup", result.action_type)
        self.assertEqual(4, len(joint.pose_samples))
        self.assertEqual([0, 1, 2, 3], [sample.frame_index for sample in joint.pose_samples])


class RoutesCoreVideoAnalyzeTest(unittest.TestCase):
    def setUp(self) -> None:
        self.app = FastAPI()
        self.app.include_router(routes_core.router)
        self.client = TestClient(self.app)

    def test_video_route_should_delegate_without_prebuilding_pose_samples(self) -> None:
        fake_video_analyzer = FakeVideoAnalyzer()

        with tempfile.TemporaryDirectory() as tmpdir:
            temp_video_path = Path(tmpdir) / "layup.mp4"
            temp_video_path.write_bytes(b"fake-video")

            async def fake_save_temp_video(_file):
                return temp_video_path, ".mp4"

            with patch.object(routes_core.runtime, "ensure_ready", return_value=None), patch.object(
                routes_core.runtime,
                "get_video_analyzer",
                return_value=fake_video_analyzer,
            ), patch.object(
                routes_core,
                "save_temp_video",
                new=fake_save_temp_video,
            ):
                response = self.client.post(
                    "/analyze/video",
                    files={"file": ("layup.mp4", b"fake-video-bytes", "video/mp4")},
                )

        self.assertEqual(200, response.status_code)
        self.assertEqual(1, len(fake_video_analyzer.calls))
        self.assertIsNone(fake_video_analyzer.calls[0]["pose_samples"])
        self.assertIsNone(fake_video_analyzer.calls[0]["video_meta"])
        self.assertEqual("layup.mp4", fake_video_analyzer.calls[0]["source_file_name"])


if __name__ == "__main__":
    unittest.main()
