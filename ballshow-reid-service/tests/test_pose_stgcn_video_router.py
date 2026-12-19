import tempfile
import unittest
from dataclasses import dataclass, field
from pathlib import Path
from unittest.mock import patch

import numpy as np
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.pose.routes_p1 as routes_p1
from app.pose.schemas import Keypoint, VideoAnalyzeResponse
from app.pose.stgcn.skeleton_renderer import STGCNResult
from app.pose.video.joint_types import JointActionCandidate, JointEvidence, PoseSampleFrame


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


def make_keypoints(offset: float = 0.0) -> list[Keypoint]:
    keypoints: list[Keypoint] = []
    for index, name in enumerate(KEYPOINT_NAMES):
        row = index // 4
        col = index % 4
        keypoints.append(
            Keypoint(
                name=name,
                x=0.22 + col * 0.11 + offset,
                y=0.18 + row * 0.09 + offset,
                confidence=0.96,
            )
        )
    return keypoints


class FakePredictor:
    def predict_sequence(self, keypoints_seq: list[list[Keypoint]]) -> STGCNResult:
        return STGCNResult(
            action_type="defend",
            action_label="raw-defend",
            confidence=0.24,
            ntu_class_id=7,
            ntu_class_name="fall down",
            ntu_confidence=0.31,
            top5_ntu=[
                ("fall down", 0.31),
                ("walking apart", 0.22),
                ("standing up", 0.18),
            ],
            method="stgcn_ntu_pretrained",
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
                "pose_samples": pose_samples or [],
                "video_meta": video_meta,
                "source_file_name": source_file_name,
            }
        )
        return VideoAnalyzeResponse(
            key_frames=[],
            action_type="layup",
            action_label="joint-layup",
            action_steps=["gather", "finish"],
            action_candidates=[
                JointActionCandidate(
                    action_type="layup",
                    action_label="joint-layup",
                    score=78.6,
                    source="pose+ball+rim",
                    reasons=["release and finish cues align with layup"],
                ),
                JointActionCandidate(
                    action_type="shoot",
                    action_label="joint-shoot",
                    score=41.2,
                    source="pose+ball+rim",
                    reasons=["release cue exists but rim finish is weaker"],
                ),
            ],
            joint_evidence=JointEvidence(
                detector_enabled=True,
                pose_action="layup",
                pose_score=74.3,
                final_action="layup",
                final_label="joint-layup",
                ball_visible_ratio=0.88,
                rim_visible_ratio=0.46,
                release_ratio=0.62,
                rim_approach_ratio=0.54,
                finish_ratio=0.37,
                confidence_level="medium",
                is_uncertain=False,
                top_gap=18.4,
                primary_evidence=["late release plus finish near rim"],
                summary="joint analyzer overrides raw stgcn label",
            ),
            video_duration=2.0,
            total_frames=50,
            cost_ms=83,
        )


@dataclass(frozen=True)
class FakeFastActionFusionResult:
    action_type: str
    action_label: str
    action_steps: list[str] = field(default_factory=list)
    action_candidates: list[JointActionCandidate] = field(default_factory=list)
    joint_evidence: JointEvidence | None = None


class FakeFastActionFusionAnalyzer:
    def __init__(self) -> None:
        self.calls: list[dict[str, object]] = []

    def analyze(self, video_path: Path, pose_samples: list[PoseSampleFrame], total_frames: int) -> FakeFastActionFusionResult:
        self.calls.append(
            {
                "video_path": video_path,
                "pose_samples": pose_samples,
                "total_frames": total_frames,
            }
        )
        return FakeFastActionFusionResult(
            action_type="layup",
            action_label="fast-layup",
            action_steps=["gather", "finish"],
            action_candidates=[
                JointActionCandidate(
                    action_type="layup",
                    action_label="fast-layup",
                    score=81.2,
                    source="pose+ball+rim",
                    reasons=["fast fusion keeps the joint override"],
                )
            ],
            joint_evidence=JointEvidence(
                detector_enabled=True,
                pose_action="layup",
                pose_score=76.4,
                final_action="layup",
                final_label="fast-layup",
                ball_visible_ratio=0.82,
                rim_visible_ratio=0.44,
                release_ratio=0.58,
                rim_approach_ratio=0.49,
                finish_ratio=0.33,
                confidence_level="medium",
                is_uncertain=False,
                top_gap=16.2,
                primary_evidence=["fast path still sees stable layup cues"],
            ),
        )


class PoseStgcnVideoRouterTest(unittest.TestCase):
    def setUp(self) -> None:
        self.app = FastAPI()
        self.app.include_router(routes_p1.router)
        self.client = TestClient(self.app)

    def test_stgcn_video_route_should_use_joint_video_analyzer_as_primary_label(self) -> None:
        frames = [np.zeros((4, 4, 3), dtype=np.uint8) for _ in range(3)]
        keypoints_seq = [
            make_keypoints(0.00),
            make_keypoints(0.01),
            make_keypoints(0.02),
        ]
        fake_video_analyzer = FakeVideoAnalyzer()

        with tempfile.TemporaryDirectory() as tmpdir:
            temp_video_path = Path(tmpdir) / "layup.mp4"
            temp_video_path.write_bytes(b"fake-video")

            async def fake_save_temp_video(_file):
                return temp_video_path, ".mp4"

            with patch.object(routes_p1.runtime, "ensure_p1_ready", return_value=None), patch.object(
                routes_p1.runtime,
                "get_stgcn_predictor",
                return_value=FakePredictor(),
            ), patch.object(
                routes_p1.runtime,
                "get_video_analyzer",
                return_value=fake_video_analyzer,
            ), patch.object(
                routes_p1,
                "save_temp_video",
                new=fake_save_temp_video,
            ), patch.object(
                routes_p1,
                "decode_video_frames",
                return_value=(frames, 25.0, 50),
            ), patch.object(
                routes_p1,
                "frames_to_2d_keypoints",
                return_value=keypoints_seq,
            ):
                response = self.client.post(
                    "/analyze/stgcn/video",
                    files={"file": ("layup.mp4", b"fake-video-bytes", "video/mp4")},
                )

        self.assertEqual(200, response.status_code)
        payload = response.json()

        self.assertEqual("layup", payload["action_type"])
        self.assertEqual("joint-layup", payload["action_label"])
        self.assertEqual(78.6, payload["confidence"])
        self.assertEqual("fall down", payload["ntu_class_name"])
        self.assertEqual(3, len(payload["playback_frames"]))
        self.assertEqual(50, payload["total_frames"])
        self.assertEqual(2.0, payload["video_duration"])
        self.assertEqual("layup", payload["action_candidates"][0]["action_type"])
        self.assertEqual("layup", payload["joint_evidence"]["final_action"])

        self.assertEqual(1, len(fake_video_analyzer.calls))
        self.assertEqual((2.0, 50), fake_video_analyzer.calls[0]["video_meta"])
        self.assertEqual("layup.mp4", fake_video_analyzer.calls[0]["source_file_name"])
        self.assertEqual(3, len(fake_video_analyzer.calls[0]["pose_samples"]))

    def test_stgcn_video_route_should_keep_full_joint_video_analyzer_path(self) -> None:
        frames = [np.zeros((4, 4, 3), dtype=np.uint8) for _ in range(3)]
        keypoints_seq = [
            make_keypoints(0.00),
            make_keypoints(0.01),
            make_keypoints(0.02),
        ]
        fake_fast_analyzer = FakeFastActionFusionAnalyzer()
        fake_video_analyzer = FakeVideoAnalyzer()

        with tempfile.TemporaryDirectory() as tmpdir:
            temp_video_path = Path(tmpdir) / "layup.mp4"
            temp_video_path.write_bytes(b"fake-video")

            async def fake_save_temp_video(_file):
                return temp_video_path, ".mp4"

            with patch.object(routes_p1.runtime, "ensure_p1_ready", return_value=None), patch.object(
                routes_p1.runtime,
                "get_stgcn_predictor",
                return_value=FakePredictor(),
            ), patch.object(
                routes_p1.runtime,
                "get_video_action_fusion_analyzer",
                return_value=fake_fast_analyzer,
                create=True,
            ), patch.object(
                routes_p1.runtime,
                "get_video_analyzer",
                return_value=fake_video_analyzer,
            ), patch.object(
                routes_p1,
                "save_temp_video",
                new=fake_save_temp_video,
            ), patch.object(
                routes_p1,
                "decode_video_frames",
                return_value=(frames, 25.0, 50),
            ), patch.object(
                routes_p1,
                "frames_to_2d_keypoints",
                return_value=keypoints_seq,
            ):
                response = self.client.post(
                    "/analyze/stgcn/video",
                    files={"file": ("layup.mp4", b"fake-video-bytes", "video/mp4")},
                )

        self.assertEqual(200, response.status_code)
        payload = response.json()
        self.assertEqual("joint-layup", payload["action_label"])
        self.assertEqual(78.6, payload["confidence"])
        self.assertEqual(0, len(fake_fast_analyzer.calls))
        self.assertEqual(1, len(fake_video_analyzer.calls))


if __name__ == "__main__":
    unittest.main()
