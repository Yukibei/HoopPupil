import os
import tempfile
import unittest
from pathlib import Path

from app.court.keypoint_model import resolve_keypoint_model_path


class CourtKeypointModelResolutionTest(unittest.TestCase):
    def test_prefers_existing_env_model_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            env_model = root / "custom" / "weights" / "best.pt"
            env_model.parent.mkdir(parents=True, exist_ok=True)
            env_model.write_bytes(b"env-model")

            result = resolve_keypoint_model_path(service_root=root, env_value=str(env_model))

            self.assertEqual(env_model, result.path)
            self.assertEqual("env", result.source)
            self.assertEqual((), result.candidates)

    def test_falls_back_to_latest_best_weight_when_default_missing(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            older = root / "output" / "court_keypoints" / "smoke_test_v2" / "weights" / "best.pt"
            latest = root / "output" / "court_keypoints" / "smoke_test_v3" / "weights" / "best.pt"
            older.parent.mkdir(parents=True, exist_ok=True)
            latest.parent.mkdir(parents=True, exist_ok=True)
            older.write_bytes(b"older")
            latest.write_bytes(b"latest")

            older_ts = 1710000000
            latest_ts = 1720000000
            os.utime(older, (older_ts, older_ts))
            os.utime(latest, (latest_ts, latest_ts))

            result = resolve_keypoint_model_path(service_root=root, env_value="", allow_latest_best=True)

            self.assertEqual(latest, result.path)
            self.assertEqual("latest_best", result.source)
            self.assertEqual((older, latest), result.candidates)

    def test_skips_latest_best_without_opt_in(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            latest = root / "output" / "court_keypoints" / "smoke_test_v3" / "weights" / "best.pt"
            latest.parent.mkdir(parents=True, exist_ok=True)
            latest.write_bytes(b"latest")

            result = resolve_keypoint_model_path(service_root=root, env_value="")

            self.assertIsNone(result.path)
            self.assertIsNone(result.source)
            self.assertIn("COURT_KEYPOINT_MODEL_PATH", result.message)

    def test_returns_error_when_no_model_exists(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)

            result = resolve_keypoint_model_path(service_root=root, env_value="")

            self.assertIsNone(result.path)
            self.assertIsNone(result.source)
            self.assertIn("COURT_KEYPOINT_MODEL_PATH", result.message)


if __name__ == "__main__":
    unittest.main()
