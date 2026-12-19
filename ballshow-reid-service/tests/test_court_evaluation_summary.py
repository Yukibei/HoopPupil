import json
import tempfile
import unittest
from pathlib import Path

from app.court.support.evaluation_summary import (
    aggregate_evaluations,
    collect_evaluation_files,
    load_evaluation_entry,
    render_markdown_report,
)


class CourtEvaluationSummaryTest(unittest.TestCase):
    def test_collect_evaluation_files_keeps_latest_result_per_video(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            (base / "video1_court_analysis_20260324_120000.json").write_text("{}", encoding="utf-8")
            latest = base / "video1_court_analysis_20260324_130000.json"
            latest.write_text("{}", encoding="utf-8")
            other = base / "video2_court_analysis_20260324_121500.json"
            other.write_text("{}", encoding="utf-8")

            selected = collect_evaluation_files(base, latest_only=True)

        self.assertEqual([latest.name, other.name], [path.name for path in selected])

    def test_load_evaluation_entry_reads_stats_and_metadata(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "video1_court_analysis_20260324_165556.json"
            path.write_text(
                json.dumps(
                    {
                        "stats": {
                            "calibration_mode": "auto",
                            "calibration_source": "linear_fallback",
                            "calibration_fallback": True,
                            "visible_keypoint_count": 0,
                            "inlier_ratio": 1.0,
                            "reprojection_error": 0.02,
                            "calibration_frame_idx": 0,
                            "calibration_time_sec": 0.0,
                            "shot_count": 20,
                            "made_count": 19,
                            "shotmap_count": 20,
                            "player_count": 8,
                            "annotation_driven": True,
                        }
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            entry = load_evaluation_entry(path)

        self.assertEqual("video1", entry.video_name)
        self.assertEqual("20260324_165556", entry.run_id)
        self.assertEqual("linear_fallback", entry.calibration_source)
        self.assertEqual(20, entry.shot_count)
        self.assertTrue(entry.calibration_fallback)

    def test_render_markdown_report_contains_summary_table(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            paths = [
                base / "video1_court_analysis_20260324_165556.json",
                base / "video2_court_analysis_20260324_170100.json",
            ]
            payloads = [
                {
                    "stats": {
                        "calibration_mode": "auto",
                        "calibration_source": "linear_fallback",
                        "calibration_fallback": True,
                        "visible_keypoint_count": 0,
                        "inlier_ratio": 1.0,
                        "reprojection_error": 0.02,
                        "calibration_frame_idx": 0,
                        "calibration_time_sec": 0.0,
                        "shot_count": 20,
                        "made_count": 19,
                        "shotmap_count": 20,
                        "player_count": 8,
                        "annotation_driven": True,
                    }
                },
                {
                    "stats": {
                        "calibration_mode": "auto",
                        "calibration_source": "keypoint",
                        "calibration_fallback": False,
                        "visible_keypoint_count": 6,
                        "inlier_ratio": 0.82,
                        "reprojection_error": 0.14,
                        "calibration_frame_idx": 96,
                        "calibration_time_sec": 3.2,
                        "shot_count": 14,
                        "made_count": 11,
                        "shotmap_count": 13,
                        "player_count": 6,
                        "annotation_driven": False,
                    }
                },
            ]
            for path, payload in zip(paths, payloads):
                path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")

            entries = [load_evaluation_entry(path) for path in paths]
            summary = aggregate_evaluations(entries)
            markdown = render_markdown_report(entries, summary)

        self.assertIn("| 视频 | 标定来源 |", markdown)
        self.assertIn("| linear_fallback | 1 |", markdown)
        self.assertIn("| keypoint | 1 |", markdown)
        self.assertIn("video1", markdown)
        self.assertIn("video2", markdown)


if __name__ == "__main__":
    unittest.main()