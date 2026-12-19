"""帧差法运动热点补充模块测试。"""
import math
import unittest
from unittest import mock

import numpy as np

from app.clip.highlight_fallback import (
    MotionHotspot,
    _prepare_analysis_gray,
    _compute_vertical_change,
    _resolve_analysis_settings,
    _select_hotspots,
    detect_motion_hotspots,
)


class MotionHotspotTest(unittest.TestCase):
    def test_detect_returns_empty_for_nonexistent_video(self) -> None:
        result = detect_motion_hotspots("nonexistent_video.mp4", max_count=3)
        self.assertEqual([], result)

    def test_select_hotspots_respects_min_gap(self) -> None:
        """热点之间至少间隔 4 秒。"""
        # 模拟分数：10s 和 11s 都是高分，但太近
        scores = [
            (300, 15.0, -1.0),  # 10.0s
            (330, 14.0, -0.5),  # 11.0s
            (600, 12.0, 0.3),   # 20.0s
            (900, 10.0, 0.1),   # 30.0s
        ]
        hotspots = _select_hotspots(scores, fps=30.0, duration=60.0, max_count=5, segment_radius=5.0)

        times = [h.time_sec for h in hotspots]
        for i in range(len(times) - 1):
            self.assertGreaterEqual(times[i + 1] - times[i], 4.0)

    def test_select_hotspots_limits_count(self) -> None:
        scores = [(i * 90, float(i), 0.1) for i in range(20)]
        hotspots = _select_hotspots(scores, fps=30.0, duration=60.0, max_count=3, segment_radius=3.0)
        self.assertLessEqual(len(hotspots), 3)

    def test_select_hotspots_sorts_by_time(self) -> None:
        scores = [
            (900, 20.0, 1.0),   # 30.0s - 最高分
            (300, 18.0, 0.5),   # 10.0s
            (600, 16.0, 0.3),   # 20.0s
        ]
        hotspots = _select_hotspots(scores, fps=30.0, duration=60.0, max_count=5, segment_radius=3.0)
        times = [h.time_sec for h in hotspots]
        self.assertEqual(sorted(times), times)

    def test_compute_vertical_change_detects_up_then_down(self) -> None:
        """投篮弧线：前面向上（负），后面向下（正），变化量为正。"""
        score_map = {
            90: (5.0, -2.0),   # 向上运动
            93: (8.0, -1.5),
            96: (10.0, 0.0),   # 当前帧
            99: (7.0, 1.5),    # 向下运动
            102: (5.0, 2.0),
        }
        change = _compute_vertical_change(96, score_map, fps=30.0)
        self.assertGreater(change, 0.0, "投篮弧线的垂直变化应为正值")

    def test_hotspot_segment_bounds(self) -> None:
        """热点的片段范围不应超出视频时长。"""
        scores = [(30, 15.0, 0.5)]  # 1.0s
        hotspots = _select_hotspots(scores, fps=30.0, duration=10.0, max_count=5, segment_radius=5.0)

        for h in hotspots:
            self.assertGreaterEqual(h.start_sec, 0.0)
            self.assertLessEqual(h.end_sec, 10.0)

    def test_resolve_analysis_settings_caps_sample_count_and_width(self) -> None:
        sample_stride, resize_width = _resolve_analysis_settings(
            fps=30.0,
            frame_width=1920,
            total_frames=943,
        )

        self.assertGreaterEqual(sample_stride, 6)
        self.assertEqual(320, resize_width)
        self.assertLessEqual(math.ceil(943 / sample_stride), 180)

    def test_prepare_analysis_gray_downscales_large_frame(self) -> None:
        frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
        gray = _prepare_analysis_gray(frame, resize_width=320)

        self.assertEqual(320, gray.shape[1])
        self.assertLess(gray.shape[0], 1080)


class HotspotsToEventsTest(unittest.TestCase):
    def test_hotspots_converted_to_medium_events(self) -> None:
        from app.clip.scoring_adapter import _hotspots_to_events
        from app.demo.scoring.rules import ConfirmLevel

        hotspots = [
            MotionHotspot(time_sec=10.0, motion_score=8.0, vertical_change=1.2, start_sec=5.0, end_sec=15.0),
            MotionHotspot(time_sec=25.0, motion_score=6.0, vertical_change=0.5, start_sec=20.0, end_sec=30.0),
        ]
        events = _hotspots_to_events(hotspots, existing_events=[])

        self.assertEqual(2, len(events))
        for event in events:
            self.assertEqual(ConfirmLevel.MEDIUM, event.level)
            self.assertIn("motion_fallback", event.trigger)

    def test_hotspots_skip_near_existing_events(self) -> None:
        from app.clip.scoring_adapter import _hotspots_to_events
        from app.demo.scoring.scorer import ScoreEvent
        from app.demo.scoring.rules import ConfirmLevel

        existing = [ScoreEvent(
            frame_idx=300, time_sec=10.0, person_id=None,
            confidence=0.7, level=ConfirmLevel.STRONG, trigger="test",
        )]
        hotspots = [
            MotionHotspot(time_sec=11.0, motion_score=8.0, vertical_change=1.0, start_sec=6.0, end_sec=16.0),
            MotionHotspot(time_sec=25.0, motion_score=6.0, vertical_change=0.5, start_sec=20.0, end_sec=30.0),
        ]
        events = _hotspots_to_events(hotspots, existing_events=existing)

        # 11.0s 距离 10.0s 不足 3 秒，应被跳过
        self.assertEqual(1, len(events))
        self.assertAlmostEqual(25.0, events[0].time_sec)


if __name__ == "__main__":
    unittest.main()
