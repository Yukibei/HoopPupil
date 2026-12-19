import unittest

import numpy as np

from app.training.engine import TrainingEngine
from app.training.schemas import TrainingMode


def _ball_bbox(x: float, y: float, w: float = 0.03, h: float = 0.03) -> dict:
    return {"x": x, "y": y, "w": w, "h": h, "confidence": 0.9}


class TrainingShotTrackingGuardTest(unittest.TestCase):
    def test_process_frame_skips_shot_tracking_before_hoop_is_available(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)

        rising_sequence = [
            _ball_bbox(0.45, 0.72),
            _ball_bbox(0.45, 0.62),
            _ball_bbox(0.45, 0.5),
            _ball_bbox(0.45, 0.42),
            _ball_bbox(0.45, 0.52),
            _ball_bbox(0.45, 0.66),
        ]

        for ball_bbox in rising_sequence:
            _, _, shot_result, _, _ = engine.process_frame([], ball_bbox)
            self.assertIsNone(shot_result)
            self.assertEqual("idle", engine.shot_phase)
        self.assertIsNone(engine.last_shot_attempt)

        self.assertEqual(0, engine.get_shot_stats()["total_shots"])

    def test_process_frame_uses_explicit_frame_time_for_shot_tracking(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_hoop_position(0.5, 0.3)

        captured: list[float] = []

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None

            def update(self, ball_bbox, hoop_position, now):
                captured.append(now)
                return None

            def reset(self) -> None:
                return None

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda self: {}})()

        engine._shot_tracker = _FakeTracker()

        engine.process_frame([], _ball_bbox(0.4, 0.4), frame_time_sec=12.34)

        self.assertEqual([12.34], captured)

    def test_process_frame_make_updates_spot_shooting_score(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_hoop_position(0.5, 0.3)

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None
                self._stats = {
                    "total_shots": 1,
                    "makes": 1,
                    "misses": 0,
                    "streak": 1,
                    "max_streak": 1,
                    "shot_pct": 100.0,
                }

            def update(self, ball_bbox, hoop_position, now):
                return "make"

            def reset(self) -> None:
                return None

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda _self: self._stats})()

        engine._shot_tracker = _FakeTracker()

        state, _, shot_result, _, _ = engine.process_frame([], _ball_bbox(0.4, 0.4), frame_time_sec=1.23)

        self.assertEqual("make", shot_result)
        self.assertEqual(15, state.score)
        self.assertEqual(1, state.combo)
        self.assertEqual(1, state.targets_hit)
        self.assertEqual(1, state.targets_total)
        self.assertEqual("make", state.last_shot_result)
        self.assertEqual(1, state.shot_stats["makes"])

    def test_report_made_signal_updates_free_throw_score(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.FREE_THROW, difficulty=1)

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None
                self._stats = {
                    "total_shots": 1,
                    "makes": 1,
                    "misses": 0,
                    "streak": 1,
                    "max_streak": 1,
                    "shot_pct": 100.0,
                }

            def report_made_signal(self, now):
                return "make"

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda _self: self._stats})()

        engine._shot_tracker = _FakeTracker()

        result = engine.report_made_signal(now=2.34)

        self.assertEqual("make", result)
        self.assertEqual(20, engine.state.score)
        self.assertEqual(1, engine.state.combo)
        self.assertEqual(1, engine.state.targets_hit)
        self.assertEqual(1, engine.state.targets_total)
        self.assertEqual("make", engine.state.last_shot_result)
        self.assertEqual(1, engine.state.shot_stats["makes"])

    def test_process_frame_uses_projected_hoop_when_court_is_calibrated(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_court_aware_enabled(True)

        captured: list[dict] = []

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None

            def update(self, ball_bbox, hoop_position, now):
                captured.append(hoop_position)
                return None

            def reset(self) -> None:
                return None

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda self: {}})()

        class _FakeCourtAware:
            def __init__(self) -> None:
                self.is_calibrated = True

            def reset(self) -> None:
                return None

            def prepare_frame(self, frame) -> bool:
                return True

            def project_hoop_position(self, frame):
                return {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}

            def process_frame(self, frame, keypoints, shot_result, ball_bbox, now):
                return None

        engine._shot_tracker = _FakeTracker()
        engine._court_aware = _FakeCourtAware()

        state, _, shot_result, _, _ = engine.process_frame(
            [],
            _ball_bbox(0.4, 0.4),
            frame=np.zeros((480, 640, 3), dtype="uint8"),
            frame_time_sec=6.78,
        )

        self.assertIsNone(shot_result)
        self.assertEqual([{"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}], captured)
        self.assertEqual({"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}, state.hoop_position)
        self.assertTrue(state.court_calibrated)

    def test_process_frame_keeps_previous_projected_hoop_on_transient_missing_frame(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_court_aware_enabled(True)

        captured: list[dict | None] = []

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None

            def update(self, ball_bbox, hoop_position, now):
                captured.append(hoop_position)
                return None

            def reset(self) -> None:
                return None

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda self: {}})()

        class _FakeCourtAware:
            def __init__(self) -> None:
                self.is_calibrated = True
                self._calls = 0

            def reset(self) -> None:
                return None

            def prepare_frame(self, frame) -> bool:
                return True

            def project_hoop_position(self, frame):
                self._calls += 1
                if self._calls == 1:
                    return {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}
                return None

            def process_frame(self, frame, keypoints, shot_result, ball_bbox, now):
                return None

        frame = np.zeros((480, 640, 3), dtype="uint8")
        engine._shot_tracker = _FakeTracker()
        engine._court_aware = _FakeCourtAware()

        engine.process_frame([], _ball_bbox(0.4, 0.4), frame=frame, frame_time_sec=1.0)
        state, _, shot_result, _, _ = engine.process_frame(
            [],
            _ball_bbox(0.42, 0.38),
            frame=frame,
            frame_time_sec=1.03,
        )

        self.assertIsNone(shot_result)
        self.assertEqual(
            [
                {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04},
                {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04},
            ],
            captured,
        )
        self.assertEqual({"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}, state.hoop_position)

    def test_process_frame_ignores_invalid_projected_hoop_at_top_edge(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_court_aware_enabled(True)

        captured: list[dict | None] = []

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None

            def update(self, ball_bbox, hoop_position, now):
                captured.append(hoop_position)
                return None

            def reset(self) -> None:
                return None

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda self: {}})()

        class _FakeCourtAware:
            def __init__(self) -> None:
                self.is_calibrated = True
                self._calls = 0

            def reset(self) -> None:
                return None

            def prepare_frame(self, frame) -> bool:
                return True

            def project_hoop_position(self, frame):
                self._calls += 1
                if self._calls == 1:
                    return {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}
                return {"x": 0.52, "y": 0.0, "w": 0.08, "h": 0.04}

            def process_frame(self, frame, keypoints, shot_result, ball_bbox, now):
                return None

        frame = np.zeros((480, 640, 3), dtype="uint8")
        engine._shot_tracker = _FakeTracker()
        engine._court_aware = _FakeCourtAware()

        engine.process_frame([], _ball_bbox(0.4, 0.4), frame=frame, frame_time_sec=1.0)
        state, _, shot_result, _, _ = engine.process_frame(
            [],
            _ball_bbox(0.42, 0.38),
            frame=frame,
            frame_time_sec=1.03,
        )

        self.assertIsNone(shot_result)
        self.assertEqual(
            [
                {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04},
                {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04},
            ],
            captured,
        )
        self.assertEqual({"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}, state.hoop_position)

    def test_process_frame_resets_shot_tracker_when_projected_hoop_jumps(self) -> None:
        engine = TrainingEngine()
        engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
        engine.set_court_aware_enabled(True)

        tracker_calls: list[dict | None] = []
        reset_calls = 0

        class _FakeTracker:
            def __init__(self) -> None:
                self.phase = type("Phase", (), {"value": "idle"})()
                self.last_attempt = None

            def update(self, ball_bbox, hoop_position, now):
                tracker_calls.append(hoop_position)
                return None

            def reset(self) -> None:
                nonlocal reset_calls
                reset_calls += 1

            @property
            def stats(self):
                return type("Stats", (), {"to_dict": lambda self: {}})()

        class _FakeCourtAware:
            def __init__(self) -> None:
                self.is_calibrated = True
                self._calls = 0

            def reset(self) -> None:
                return None

            def prepare_frame(self, frame) -> bool:
                return True

            def project_hoop_position(self, frame):
                self._calls += 1
                if self._calls == 1:
                    return {"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}
                return {"x": 0.78, "y": 0.52, "w": 0.08, "h": 0.04}

            def process_frame(self, frame, keypoints, shot_result, ball_bbox, now):
                return None

        frame = np.zeros((480, 640, 3), dtype="uint8")
        engine._shot_tracker = _FakeTracker()
        engine._court_aware = _FakeCourtAware()

        engine.process_frame([], _ball_bbox(0.4, 0.4), frame=frame, frame_time_sec=1.0)
        engine.process_frame([], _ball_bbox(0.42, 0.38), frame=frame, frame_time_sec=1.03)

        self.assertEqual([{"x": 0.41, "y": 0.16, "w": 0.08, "h": 0.04}], tracker_calls)
        self.assertEqual(1, reset_calls)


if __name__ == "__main__":
    unittest.main()
