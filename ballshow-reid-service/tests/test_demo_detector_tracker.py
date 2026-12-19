import sys
import types
import unittest

import numpy as np

from app.demo.detector import Detection, PlayerDetector
from app.demo.tracker import SimpleTracker


class _FakeArray:
    def __init__(self, values: list[float]) -> None:
        self._values = np.array(values, dtype=np.float32)

    def cpu(self) -> "_FakeArray":
        return self

    def numpy(self) -> np.ndarray:
        return self._values


class _FakeBox:
    def __init__(self, coords: list[float], conf: float, cls_id: int) -> None:
        self.xyxy = [_FakeArray(coords)]
        self.conf = [conf]
        self.cls = [cls_id]


class _FakeResult:
    def __init__(self, boxes: list[_FakeBox]) -> None:
        self.boxes = boxes


class _FakeYOLO:
    names: dict[int, str] = {0: "person"}
    boxes: list[_FakeBox] = []
    last_call: dict[str, object] | None = None

    def __init__(self, model_path: str) -> None:
        self.model_path = model_path
        self.names = dict(type(self).names)

    def __call__(self, frame, verbose: bool, classes: list[int], conf: float, iou: float):
        type(self).last_call = {
            "shape": tuple(frame.shape),
            "verbose": verbose,
            "classes": list(classes),
            "conf": conf,
            "iou": iou,
        }
        return [_FakeResult(type(self).boxes)]


class PlayerDetectorLabelTest(unittest.TestCase):
    def setUp(self) -> None:
        self._original_ultralytics = sys.modules.get("ultralytics")
        fake_module = types.ModuleType("ultralytics")
        fake_module.YOLO = _FakeYOLO
        sys.modules["ultralytics"] = fake_module

    def tearDown(self) -> None:
        if self._original_ultralytics is None:
            sys.modules.pop("ultralytics", None)
        else:
            sys.modules["ultralytics"] = self._original_ultralytics

    def test_detection_defaults_to_player_label(self) -> None:
        detection = Detection(1, 2, 3, 4, 0.9)

        self.assertEqual("player", detection.label)

    def test_player_detector_uses_basketball_model_labels(self) -> None:
        _FakeYOLO.names = {0: "ball", 1: "player", 2: "referee"}
        _FakeYOLO.boxes = [
            _FakeBox([10, 10, 30, 50], 0.91, 1),
            _FakeBox([40, 15, 60, 55], 0.88, 2),
        ]
        detector = PlayerDetector(model_path="models/bpdv1.pt", conf_threshold=0.25, min_area=10, nms_iou=0.45)

        detections = detector.detect(np.zeros((64, 64, 3), dtype=np.uint8))

        self.assertEqual([1, 2], _FakeYOLO.last_call["classes"])
        self.assertEqual(["player", "referee"], [det.label for det in detections])

    def test_player_detector_maps_generic_person_to_player(self) -> None:
        _FakeYOLO.names = {0: "person"}
        _FakeYOLO.boxes = [_FakeBox([12, 8, 32, 48], 0.84, 0)]
        detector = PlayerDetector(model_path="yolov8n.pt", conf_threshold=0.25, min_area=10, nms_iou=0.45)

        detections = detector.detect(np.zeros((64, 64, 3), dtype=np.uint8))

        self.assertEqual([0], _FakeYOLO.last_call["classes"])
        self.assertEqual(["player"], [det.label for det in detections])


class SimpleTrackerLabelPropagationTest(unittest.TestCase):
    def test_update_propagates_latest_detection_label_to_track(self) -> None:
        tracker = SimpleTracker(high_thresh=0.5, low_thresh=0.2, max_lost=5)

        initial = tracker.update([Detection(10, 10, 40, 80, 0.9, label="player")])
        updated = tracker.update([Detection(12, 12, 42, 82, 0.92, label="referee")])

        self.assertEqual(1, len(initial))
        self.assertEqual("player", initial[0].label)
        self.assertEqual(1, len(updated))
        self.assertEqual(initial[0].track_id, updated[0].track_id)
        self.assertEqual("referee", updated[0].label)


if __name__ == "__main__":
    unittest.main()
