import asyncio
import unittest

import numpy as np

from app.pose.schemas import ActionResult, Keypoint, PoseResult
from app.pose.video.frame_extractor import KeyFrame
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


class StubScoreClassifier:
    def __init__(self, items: list[tuple[ActionResult, dict[str, float]]]) -> None:
        self._items = items
        self._index = 0

    def classify(self, _keypoints: list[Keypoint]) -> ActionResult:
        return self._items[self._index][0]

    def score_actions(self, _keypoints: list[Keypoint]) -> dict[str, float]:
        result = self._items[self._index][1]
        self._index += 1
        return result


class SlowLlm:
    async def chat(self, prompt: str, images=None) -> str:
        await asyncio.sleep(0.05)
        return prompt

    def get_model_name(self) -> str:
        return "slow-llm"


class FailingLlm:
    async def chat(self, prompt: str, images=None) -> str:
        raise RuntimeError("boom")

    def get_model_name(self) -> str:
        return "failing-llm"


class VideoActionSelectionScaleTest(unittest.TestCase):
    def test_sequence_vote_keeps_action_score_in_percentage_scale(self) -> None:
        analyzer = VideoAnalyzer(
            pose_analyzer=None,
            action_classifier=StubScoreClassifier([
                (
                    ActionResult("layup", "上篮", 78.0, ["持球突破"]),
                    {"layup": 0.8, "pass": 0.1},
                ),
                (
                    ActionResult("layup", "上篮", 72.0, ["单手上举"]),
                    {"layup": 0.6, "pass": 0.2},
                ),
            ]),
            stage_analyzer=None,
            safety_checker=None,
            frame_extractor=None,
            llm_adapter=None,
        )
        key_frames = [
            make_frame(0, 0.5),
            make_frame(1, 1.0),
        ]

        _, action = analyzer._select_action_result(key_frames)

        self.assertEqual("layup", action.action_type)
        self.assertAlmostEqual(64.1, action.action_score, places=1)


class VideoLlmFallbackTest(unittest.IsolatedAsyncioTestCase):
    async def test_timeout_should_fallback_to_local_advice(self) -> None:
        analyzer = VideoAnalyzer(
            pose_analyzer=None,
            action_classifier=None,
            stage_analyzer=None,
            safety_checker=None,
            frame_extractor=None,
            llm_adapter=SlowLlm(),
            llm_timeout_seconds=0.01,
        )

        advice, model = await analyzer._get_llm_advice(
            "layup",
            "上篮",
            78.0,
            82.0,
            [{"stage_name": "收球起步", "user_score": 68.0, "suggestion": "收球后两步衔接要更顺"}],
            [{"joint_name": "膝关节", "risk_level": "medium", "suggestion": "落地时注意缓冲"}],
        )

        self.assertEqual("local-fallback", model)
        self.assertIn("上篮", advice)
        self.assertNotIn("LLM 调用失败", advice)

    async def test_exception_should_fallback_to_local_advice(self) -> None:
        analyzer = VideoAnalyzer(
            pose_analyzer=None,
            action_classifier=None,
            stage_analyzer=None,
            safety_checker=None,
            frame_extractor=None,
            llm_adapter=FailingLlm(),
            llm_timeout_seconds=0.01,
        )

        advice, model = await analyzer._get_llm_advice(
            "shoot",
            "投篮",
            70.0,
            76.0,
            [{"stage_name": "出手", "user_score": 65.0, "suggestion": "手腕下压要更完整"}],
            [],
        )

        self.assertEqual("local-fallback", model)
        self.assertIn("投篮", advice)
        self.assertNotIn("LLM 调用失败", advice)


if __name__ == "__main__":
    unittest.main()
