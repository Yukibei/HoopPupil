import unittest

import numpy as np

from app.court.analysis_pipeline import AnalysisConfig
from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH
from app.court.rendering.minimap import MiniMap


class AnalysisConfigDefaultsTest(unittest.TestCase):
    def test_player_detection_defaults_are_relaxed_for_basketball_scene(self) -> None:
        config = AnalysisConfig()

        self.assertEqual("models/bpdv1.pt", config.player_model_path)
        self.assertAlmostEqual(0.25, config.player_conf)
        self.assertEqual(500, config.player_min_area)


class MiniMapFullCourtTest(unittest.TestCase):
    def test_render_keeps_full_court_even_when_players_cluster_on_one_half(self) -> None:
        minimap = MiniMap(width=400, height=220)
        baseline = minimap._court_img.copy()

        for index in range(40):
            minimap.render(
                team_a=[(24.0, 7.0, index)],
                team_b=[(26.0, 8.0, index + 100)],
                team_a_color=(0, 255, 255),
                team_b_color=(255, 255, 0),
            )

        self.assertFalse(hasattr(minimap, "_half_court_side"))
        self.assertEqual(baseline.shape, minimap._court_img.shape)
        self.assertTrue(np.array_equal(baseline, minimap._court_img))

    def test_safe_px_clamps_against_full_court_bounds(self) -> None:
        minimap = MiniMap(width=400, height=220)
        left_top = minimap._safe_px(-5.0, -3.0)
        right_bottom = minimap._safe_px(FULL_COURT_LENGTH + 5.0, FULL_COURT_WIDTH + 3.0)
        origin = minimap._coord_to_px(0.0, 0.0)
        max_corner = minimap._coord_to_px(FULL_COURT_LENGTH, FULL_COURT_WIDTH)

        self.assertEqual(origin, left_top)
        self.assertEqual(max_corner, right_bottom)

    def test_render_uses_team_colors_for_player_dots(self) -> None:
        minimap = MiniMap(width=400, height=220, show_voronoi=False)
        team_a_color = (10, 20, 200)
        team_b_color = (40, 220, 30)

        image = minimap.render(
            team_a=[(6.0, 5.0, "")],
            team_b=[(22.0, 10.0, "")],
            team_a_color=team_a_color,
            team_b_color=team_b_color,
        )

        team_a_px = minimap._safe_px(6.0, 5.0)
        team_b_px = minimap._safe_px(22.0, 10.0)
        self.assertTupleEqual(team_a_color, tuple(int(v) for v in image[team_a_px[1], team_a_px[0]]))
        self.assertTupleEqual(team_b_color, tuple(int(v) for v in image[team_b_px[1], team_b_px[0]]))


if __name__ == "__main__":
    unittest.main()

