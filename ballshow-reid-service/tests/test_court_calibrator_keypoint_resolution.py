import unittest
from pathlib import Path
from unittest.mock import patch

from app.court.calibrator import CourtCalibrator
from app.court.keypoint_model import KeypointModelResolution


class CourtCalibratorKeypointResolutionTest(unittest.TestCase):
    def test_resolve_keypoint_model_path_uses_shared_resolver(self) -> None:
        calibrator = CourtCalibrator()
        model_path = Path('D:/tmp/fake_best.pt')
        resolution = KeypointModelResolution(
            path=model_path,
            source='latest_best',
            message='',
            candidates=(model_path,),
        )

        with patch('app.court.calibrator.resolve_keypoint_model_path', return_value=resolution) as resolver:
            resolved = calibrator._resolve_keypoint_model_path()

        self.assertEqual(model_path, resolved)
        self.assertEqual('', calibrator._keypoint_detector_error)
        resolver.assert_called_once()


if __name__ == '__main__':
    unittest.main()
