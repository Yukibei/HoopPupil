import asyncio
import tempfile
import unittest
from collections import OrderedDict
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import numpy as np
import torch

from app.pose import routes_core, runtime
from app.pose.schemas import Keypoint, Keypoint3D, PoseResult, VideoAnalyzeResponse
from app.pose.stgcn.keypoint_mapper import mediapipe_sequence_to_coco17
from app.pose.stgcn.model import STGCN
from app.pose.stgcn.predictor import normalize_checkpoint_state_dict
from app.pose.video.frame_extractor import KeyFrameExtractor
from app.pose.video.joint_context import JointContextAnalyzer
from app.pose.video.joint_types import PoseSampleFrame


def make_keypoints() -> list[Keypoint]:
    names = [
        "nose", "left_eye", "right_eye", "left_ear", "right_ear",
        "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
        "left_wrist", "right_wrist", "left_hip", "right_hip",
        "left_knee", "right_knee", "left_ankle", "right_ankle",
    ]
    return [Keypoint(name=name, x=0.5, y=0.5, confidence=0.95) for name in names]


def make_keypoints_3d() -> list[Keypoint3D]:
    names = [
        "nose", "left_eye", "right_eye", "left_ear", "right_ear",
        "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
        "left_wrist", "right_wrist", "left_hip", "right_hip",
        "left_knee", "right_knee", "left_ankle", "right_ankle",
    ]
    return [Keypoint3D(name=name, x=0.0, y=0.0, z=0.0, confidence=0.95) for name in names]


class _FakeCapture:
    def __init__(self, frame_count: int, fps: float = 30.0) -> None:
        self._frames = [np.zeros((8, 8, 3), dtype=np.uint8) for _ in range(frame_count)]
        self._fps = fps
        self._cursor = 0
        self.read_count = 0

    def isOpened(self) -> bool:
        return True

    def get(self, prop: int) -> float:
        if prop == 5:
            return self._fps
        if prop == 7:
            return float(len(self._frames))
        return 0.0

    def set(self, prop: int, value: float) -> bool:
        if prop == 1:
            self._cursor = max(0, min(int(value), len(self._frames)))
            return True
        return False

    def read(self):
        if self._cursor >= len(self._frames):
            return False, None
        frame = self._frames[self._cursor]
        self._cursor += 1
        self.read_count += 1
        return True, frame

    def release(self) -> None:
        return None


class _FakePoseAnalyzer:
    def __init__(self) -> None:
        self.pose_calls = 0
        self.pose3d_calls = 0

    def analyze(self, _rgb):
        self.pose_calls += 1
        return PoseResult(keypoints=make_keypoints())

    def analyze_3d(self, _rgb):
        self.pose3d_calls += 1
        return make_keypoints_3d()


class _FakeDetector:
    def detect_frame(self, frame, frame_idx: int):
        return SimpleNamespace(balls=[], rims=[], persons=[])


class _FakeVideoAnalyzer:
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
            source_file_name=source_file_name,
        )


class VideoPerformancePathTest(unittest.TestCase):
    def test_extract_should_cap_pose_sampling_for_medium_short_video(self) -> None:
        capture = _FakeCapture(frame_count=300)
        analyzer = _FakePoseAnalyzer()
        extractor = KeyFrameExtractor()

        with patch("app.pose.video.frame_extractor.cv2.VideoCapture", return_value=capture):
            extractor.extract(Path("fake.mp4"), analyzer)

        self.assertLessEqual(analyzer.pose_calls, 40)

    def test_extract_should_compute_3d_only_for_selected_keyframes(self) -> None:
        capture = _FakeCapture(frame_count=48)
        analyzer = _FakePoseAnalyzer()
        extractor = KeyFrameExtractor()

        with patch("app.pose.video.frame_extractor.cv2.VideoCapture", return_value=capture):
            key_frames = extractor.extract(Path("fake.mp4"), analyzer)

        self.assertEqual(16, analyzer.pose_calls)
        self.assertEqual(8, len(key_frames))
        self.assertEqual(len(key_frames), analyzer.pose3d_calls)

    def test_joint_detector_should_seek_directly_to_target_frames(self) -> None:
        capture = _FakeCapture(frame_count=30)
        analyzer = JointContextAnalyzer()
        analyzer._detector_ready = True
        analyzer._detector = _FakeDetector()
        pose_samples = [
            PoseSampleFrame(frame_index=0, timestamp_sec=0.0, keypoints=make_keypoints()),
            PoseSampleFrame(frame_index=9, timestamp_sec=0.3, keypoints=make_keypoints()),
            PoseSampleFrame(frame_index=18, timestamp_sec=0.6, keypoints=make_keypoints()),
        ]

        with patch("app.pose.video.joint_context.cv2.VideoCapture", return_value=capture):
            cues = analyzer._collect_detector_cues(Path("fake.mp4"), pose_samples)

        self.assertEqual(3, len(cues))
        self.assertEqual(len(pose_samples), capture.read_count)

    def test_joint_detector_should_cap_target_frames_for_longer_pose_samples(self) -> None:
        capture = _FakeCapture(frame_count=300)
        analyzer = JointContextAnalyzer()
        analyzer._detector_ready = True
        analyzer._detector = _FakeDetector()
        pose_samples = [
            PoseSampleFrame(
                frame_index=index * 6,
                timestamp_sec=index * 0.2,
                keypoints=make_keypoints(),
            )
            for index in range(48)
        ]

        with patch("app.pose.video.joint_context.cv2.VideoCapture", return_value=capture):
            cues = analyzer._collect_detector_cues(Path("fake.mp4"), pose_samples)

        self.assertLessEqual(len(cues), 18)
        self.assertEqual(len(cues), capture.read_count)

    def test_routes_core_should_delegate_video_route_without_prebuilding_pose_samples(self) -> None:
        fake_video_analyzer = _FakeVideoAnalyzer()

        with tempfile.TemporaryDirectory() as tmpdir:
            temp_video_path = Path(tmpdir) / "fake.mp4"
            temp_video_path.write_bytes(b"fake-video")

            async def fake_save_temp_video(_file):
                return temp_video_path, ".mp4"

            with (
                patch("app.pose.routes_core.runtime.ensure_ready", return_value=None),
                patch("app.pose.routes_core.runtime.get_video_analyzer", return_value=fake_video_analyzer),
                patch("app.pose.routes_core.save_temp_video", new=fake_save_temp_video),
            ):
                payload = asyncio.run(routes_core.analyze_video(SimpleNamespace(filename="fake.mp4")))

        self.assertEqual("layup", payload["action_type"])
        self.assertEqual(1, len(fake_video_analyzer.calls))
        self.assertIsNone(fake_video_analyzer.calls[0]["pose_samples"])
        self.assertIsNone(fake_video_analyzer.calls[0]["video_meta"])

    def test_runtime_should_create_dedicated_video_pose_analyzer(self) -> None:
        runtime.cleanup_pose_modules()
        image_pose = MagicMock()
        video_pose = MagicMock()
        star_library = MagicMock()
        video_analyzer = MagicMock()

        with (
            patch("app.pose.runtime.mp_available", return_value=True),
            patch("app.pose.runtime.PoseAnalyzer", side_effect=[image_pose, video_pose]) as pose_ctor,
            patch("app.pose.runtime.ActionClassifier", return_value=MagicMock()),
            patch("app.pose.runtime.StarLibrary", return_value=star_library),
            patch("app.pose.runtime.StarMatcher", return_value=MagicMock()),
            patch("app.pose.runtime.SafetyChecker", return_value=MagicMock()),
            patch("app.pose.runtime.StageAnalyzer", return_value=MagicMock()),
            patch("app.pose.runtime._create_llm_adapter", return_value=None),
            patch("app.pose.runtime.KeyFrameExtractor", return_value=MagicMock()),
            patch("app.pose.runtime.VideoAnalyzer", return_value=video_analyzer) as video_ctor,
            patch("app.pose.runtime.STGCNPredictor", return_value=SimpleNamespace(weights_loaded=False)),
            patch("app.pose.runtime.BiomechanicsAnalyzer", return_value=MagicMock()),
            patch("app.pose.runtime.ShootingAnalyzer", return_value=MagicMock()),
            patch("app.pose.runtime.ShootingProfileBuilder", return_value=MagicMock()),
        ):
            ready = runtime.init_pose_modules()

        self.assertTrue(ready)
        self.assertEqual(2, pose_ctor.call_count)
        self.assertEqual({}, pose_ctor.call_args_list[0].kwargs)
        self.assertEqual(
            {
                "static_image_mode": True,
                "model_complexity": 1,
                "min_detection_confidence": 0.5,
                "min_tracking_confidence": 0.5,
            },
            pose_ctor.call_args_list[1].kwargs,
        )
        self.assertIs(video_pose, video_ctor.call_args.kwargs["pose_analyzer"])
        self.assertIs(video_analyzer, runtime.get_video_analyzer())
        runtime.cleanup_pose_modules()

    def test_stgcn_model_should_accept_non_contiguous_video_tensor(self) -> None:
        model = STGCN(in_channels=3, num_classes=60, num_points=17)
        video_tensor = torch.randn(1, 30, 17, 3)
        non_contiguous = video_tensor.permute(0, 3, 1, 2)

        self.assertFalse(non_contiguous.is_contiguous())

        logits = model(non_contiguous)

        self.assertEqual((1, 60), tuple(logits.shape))

    def test_stgcn_mapper_should_emit_coco17_tensor(self) -> None:
        sequence = [make_keypoints(), make_keypoints()]

        tensor = mediapipe_sequence_to_coco17(sequence, target_frames=4)

        self.assertEqual((3, 4, 17), tuple(tensor.shape))

    def test_stgcn_checkpoint_normalization_should_map_mmaction_keys(self) -> None:
        checkpoint = {
            "state_dict": OrderedDict(
                {
                    "backbone.data_bn.weight": torch.ones(51),
                    "backbone.st_gcn_networks.0.gcn.conv.weight": torch.ones(192, 3, 1, 1),
                    "backbone.st_gcn_networks.0.tcn.0.weight": torch.ones(64),
                    "backbone.st_gcn_networks.0.tcn.2.weight": torch.ones(64, 64, 9, 1),
                    "backbone.st_gcn_networks.0.tcn.3.weight": torch.ones(64),
                    "cls_head.fc.weight": torch.ones(60, 256, 1, 1),
                    "cls_head.fc.bias": torch.ones(60),
                }
            )
        }

        normalized = normalize_checkpoint_state_dict(checkpoint)

        self.assertIn("data_bn.weight", normalized)
        self.assertIn("blocks.0.gcn.conv.weight", normalized)
        self.assertIn("blocks.0.tcn.0.weight", normalized)
        self.assertIn("blocks.0.tcn.2.weight", normalized)
        self.assertIn("blocks.0.tcn.3.weight", normalized)
        self.assertIn("fcn.weight", normalized)
        self.assertIn("fcn.bias", normalized)


if __name__ == "__main__":
    unittest.main()
