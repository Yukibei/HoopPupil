import unittest

from app.pose.video.frame_extractor import KeyFrameExtractor


class KeyFrameSelectionTest(unittest.TestCase):
    def test_selector_keeps_even_temporal_coverage_when_motion_is_flat(self) -> None:
        extractor = KeyFrameExtractor(min_frames=5, max_frames=5, change_threshold=0.2)

        indices = extractor._select_key_frame_indices([0.0] * 9)

        self.assertEqual([0, 2, 4, 6, 8], indices)

    def test_peak_selector_includes_global_maximum_at_tail(self) -> None:
        extractor = KeyFrameExtractor(min_frames=3, max_frames=4, change_threshold=0.2)

        indices = extractor._select_peak_frames([0.0, 0.18, 0.22, 0.41])

        self.assertIn(3, indices)

    def test_selector_prioritizes_motion_peaks_before_fill_frames(self) -> None:
        extractor = KeyFrameExtractor(min_frames=3, max_frames=3, change_threshold=0.2)

        indices = extractor._select_key_frame_indices([0.0, 0.35, 0.04, 0.31, 0.02, 0.01])

        self.assertIn(1, indices)
        self.assertIn(3, indices)


if __name__ == "__main__":
    unittest.main()
