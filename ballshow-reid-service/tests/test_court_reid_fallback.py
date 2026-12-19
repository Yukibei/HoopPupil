import unittest
from unittest.mock import patch

import numpy as np

from app.court.analysis_pipeline import AnalysisPipeline
from app.demo.tracker import Track


class AnalysisPipelineReIDFallbackTest(unittest.TestCase):
    def test_init_reid_extractor_falls_back_to_histogram_when_bridge_init_fails(self) -> None:
        pipeline = AnalysisPipeline()

        with patch("app.reid.extractor.ReIDExtractor", side_effect=RuntimeError("boom")):
            pipeline._init_reid_extractor()

        self.assertIsNone(pipeline._reid_extractor)

    def test_extract_reid_feature_uses_histogram_when_extractor_is_unavailable(self) -> None:
        pipeline = AnalysisPipeline()
        pipeline._reid_extractor = None
        frame = np.full((40, 30, 3), 120, dtype=np.uint8)
        track = Track(x1=2, y1=3, x2=20, y2=30, track_id=1)

        feature = pipeline._extract_reid_feature(frame, track)

        self.assertIsNotNone(feature)
        self.assertEqual((128,), feature.shape)
        self.assertAlmostEqual(1.0, float(np.linalg.norm(feature)), places=5)


if __name__ == "__main__":
    unittest.main()