"""VLM 审核模块测试（mock VLM 返回）。"""
import unittest
from unittest import mock

from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent


def _make_event(time_sec: float, level: ConfirmLevel = ConfirmLevel.MEDIUM, trigger: str = "test") -> ScoreEvent:
    return ScoreEvent(
        frame_idx=int(time_sec * 30),
        time_sec=time_sec,
        person_id=None,
        confidence=0.6,
        level=level,
        trigger=trigger,
    )


class VLMReviewerTest(unittest.TestCase):
    def test_strong_events_not_reviewed(self) -> None:
        """strong 事件不应被 VLM 审核（跳过）。"""
        from app.clip.vlm_reviewer import review_and_filter_events

        events = [
            _make_event(10.0, ConfirmLevel.STRONG, "strict_pass+made"),
            _make_event(20.0, ConfirmLevel.MEDIUM, "near_rim+shoot(no_made)"),
        ]

        mock_vlm = mock.AsyncMock()
        mock_vlm.chat.return_value = '{"is_scoring": false, "action": "运球", "confidence": 80}'

        with mock.patch("app.clip.vlm_reviewer._create_vlm_adapter", return_value=mock_vlm), \
             mock.patch("app.clip.vlm_reviewer._extract_review_frames", return_value=[b"fake_jpg"]):
            result = review_and_filter_events("fake.mp4", events)

        # strong 事件保持不变
        self.assertEqual(ConfirmLevel.STRONG, result[0].level)
        # medium 事件被 VLM 降级
        self.assertEqual(ConfirmLevel.WEAK, result[1].level)
        self.assertIn("vlm_demoted", result[1].trigger)

    def test_vlm_confirms_scoring_boosts_confidence(self) -> None:
        from app.clip.vlm_reviewer import review_and_filter_events

        events = [_make_event(15.0, ConfirmLevel.MEDIUM, "motion_fallback")]

        mock_vlm = mock.AsyncMock()
        mock_vlm.chat.return_value = '{"is_scoring": true, "action": "投篮进球", "confidence": 85}'

        with mock.patch("app.clip.vlm_reviewer._create_vlm_adapter", return_value=mock_vlm), \
             mock.patch("app.clip.vlm_reviewer._extract_review_frames", return_value=[b"fake_jpg"]):
            result = review_and_filter_events("fake.mp4", events)

        self.assertEqual(ConfirmLevel.MEDIUM, result[0].level)
        self.assertGreater(result[0].confidence, 0.6)
        self.assertIn("vlm_confirmed", result[0].trigger)

    def test_vlm_unavailable_returns_original(self) -> None:
        """VLM 不可用时应静默返回原事件。"""
        from app.clip.vlm_reviewer import review_and_filter_events

        events = [_make_event(10.0)]

        with mock.patch("app.clip.vlm_reviewer._create_vlm_adapter", return_value=None):
            result = review_and_filter_events("fake.mp4", events)

        self.assertEqual(events, result)

    def test_parse_vlm_response_extracts_json(self) -> None:
        from app.clip.vlm_reviewer import _parse_vlm_response

        # 正常 JSON
        result = _parse_vlm_response(0, '{"is_scoring": true, "action": "进球", "confidence": 90}')
        self.assertIsNotNone(result)
        self.assertTrue(result.is_scoring)
        self.assertEqual(90, result.confidence)

    def test_parse_vlm_response_handles_markdown_code_block(self) -> None:
        from app.clip.vlm_reviewer import _parse_vlm_response

        response = '```json\n{"is_scoring": false, "action": "防守", "confidence": 70}\n```'
        result = _parse_vlm_response(0, response)
        self.assertIsNotNone(result)
        self.assertFalse(result.is_scoring)
        self.assertEqual("防守", result.action)

    def test_parse_vlm_response_returns_none_for_garbage(self) -> None:
        from app.clip.vlm_reviewer import _parse_vlm_response

        result = _parse_vlm_response(0, "这不是JSON")
        self.assertIsNone(result)

    def test_motion_fallback_events_get_reviewed(self) -> None:
        """motion_fallback 事件应被 VLM 审核。"""
        from app.clip.vlm_reviewer import review_and_filter_events

        events = [_make_event(30.0, ConfirmLevel.MEDIUM, "motion_fallback(score=5.2,vert=1.3)")]

        mock_vlm = mock.AsyncMock()
        mock_vlm.chat.return_value = '{"is_scoring": true, "action": "上篮", "confidence": 75}'

        with mock.patch("app.clip.vlm_reviewer._create_vlm_adapter", return_value=mock_vlm), \
             mock.patch("app.clip.vlm_reviewer._extract_review_frames", return_value=[b"fake_jpg"]):
            result = review_and_filter_events("fake.mp4", events)

        self.assertIn("vlm_confirmed", result[0].trigger)


if __name__ == "__main__":
    unittest.main()
