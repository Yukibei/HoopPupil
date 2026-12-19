#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -d "$ROOT/.venv/Scripts" ]; then
  export PATH="$ROOT/.venv/Scripts:$PATH"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

"$UV_BIN" run python - <<'PY'
import sys
import types
import unittest

import numpy as np

from app.training.ball_detector import BallDetector


class FakeArray:
    def __init__(self, values):
        self._values = np.array(values, dtype=np.float32)

    def tolist(self):
        return self._values.tolist()


class FakeBox:
    def __init__(self, coords, conf, cls_id):
        self.xyxy = [FakeArray(coords)]
        self.conf = [conf]
        self.cls = [cls_id]


class FakeResult:
    def __init__(self, boxes):
        self.boxes = boxes


class FakeYOLO:
    responses = {}
    calls = []

    def __init__(self, model_path):
        self.model_path = model_path

    def __call__(self, frame, conf, verbose):
        rounded_conf = round(float(conf), 2)
        type(self).calls.append(rounded_conf)
        return [FakeResult(type(self).responses.get(rounded_conf, []))]


class BallDetectorRetryTest(unittest.TestCase):
    def setUp(self):
        self.original_ultralytics = sys.modules.get("ultralytics")
        fake_module = types.ModuleType("ultralytics")
        fake_module.YOLO = FakeYOLO
        sys.modules["ultralytics"] = fake_module
        FakeYOLO.responses = {}
        FakeYOLO.calls = []

    def tearDown(self):
        if self.original_ultralytics is None:
            sys.modules.pop("ultralytics", None)
        else:
            sys.modules["ultralytics"] = self.original_ultralytics

    def test_retry_hits_lower_confidence_pass(self):
        FakeYOLO.responses = {
            0.12: [FakeBox([20, 30, 44, 58], 0.14, 32)],
        }
        detector = BallDetector(confidence=0.18, detect_every_n=1)

        result = detector.detect(np.zeros((100, 80, 3), dtype=np.uint8))

        self.assertEqual([0.18, 0.12], FakeYOLO.calls)
        self.assertEqual(0.14, result["confidence"])


unittest.main(verbosity=2)
PY
