import unittest

from app.court.analytics import compute_analytics


class CourtAnalyticsSummaryTest(unittest.TestCase):
    def test_compute_analytics_exposes_total_and_qualified_player_counts(self) -> None:
        trajectories = {
            "1": [
                (1.0, 1.0, 0.0),
                (1.2, 1.1, 0.1),
                (1.4, 1.2, 0.2),
                (1.6, 1.3, 0.3),
                (1.8, 1.4, 0.4),
            ],
            "2": [
                (5.0, 5.0, 0.0),
                (5.1, 5.0, 0.1),
            ],
        }

        result = compute_analytics(trajectories, min_trajectory_length=5)

        self.assertEqual(2, result.summary["total_players"])
        self.assertEqual(1, result.summary["qualified_players"])
        self.assertEqual(1, result.summary["excluded_players"])
        self.assertEqual(5, result.summary["min_trajectory_length"])
        self.assertEqual(1, len(result.player_stats))
        self.assertEqual("1", result.player_stats[0].track_id)


if __name__ == "__main__":
    unittest.main()
