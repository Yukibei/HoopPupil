import os
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np


class FakeAdapter:
    def __init__(self) -> None:
        self.model_name = "fake-transreid"
        self.images = None

    def extract_features(self, images):
        self.images = images
        return np.array([[0.6, 0.8]], dtype=np.float32)


class ReIDExtractorTest(unittest.TestCase):
    def test_reid_extractor_builds_adapter_from_environment_overrides(self) -> None:
        fake_adapter = FakeAdapter()
        with patch.dict(
            os.environ,
            {
                "TRANSREID_REPO_ROOT": "D:/tmp/repo",
                "TRANSREID_CONFIG_FILE": "D:/tmp/repo/config.yml",
                "TRANSREID_CHECKPOINT": "D:/tmp/repo/model.pth",
                "TRANSREID_DEVICE": "cpu",
            },
            clear=False,
        ):
            from app.reid.extractor import ReIDExtractor

            with patch("app.factory.build_adapter", return_value=fake_adapter) as mocked_build:
                extractor = ReIDExtractor()

        settings = mocked_build.call_args.args[0]
        self.assertEqual(Path("D:/tmp/repo"), settings.repo_root)
        self.assertEqual(Path("D:/tmp/repo/config.yml"), settings.config_file)
        self.assertEqual(Path("D:/tmp/repo/model.pth"), settings.checkpoint)
        self.assertEqual("cpu", settings.device)
        self.assertIs(fake_adapter, extractor._adapter)

    def test_extract_returns_first_normalized_feature_and_converts_bgr_to_rgb(self) -> None:
        from app.reid.extractor import ReIDExtractor

        extractor = ReIDExtractor.__new__(ReIDExtractor)
        extractor._adapter = FakeAdapter()
        crop_bgr = np.array([[[5, 15, 25]]], dtype=np.uint8)

        features = extractor.extract(crop_bgr)

        self.assertTrue(np.allclose(np.array([0.6, 0.8], dtype=np.float32), features))
        pil_img = extractor._adapter.images[0]
        self.assertEqual((25, 15, 5), pil_img.getpixel((0, 0)))


if __name__ == "__main__":
    unittest.main()
