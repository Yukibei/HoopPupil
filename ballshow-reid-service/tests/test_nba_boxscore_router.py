import unittest

from app.routers.nba.boxscore import (
    BOXSCORE_CACHE_TTL,
    _is_player_active,
    _parse_iso_minutes,
)


class NbaBoxscoreRouterTest(unittest.TestCase):
    def test_boxscore_cache_ttl_supports_live_refresh(self):
        self.assertLessEqual(BOXSCORE_CACHE_TTL, 30)

    def test_parse_iso_minutes_keeps_live_seconds(self):
        self.assertEqual(_parse_iso_minutes("PT24M21.00S"), "24:21")
        self.assertEqual(_parse_iso_minutes("PT17M"), "17:00")

    def test_is_player_active_accepts_live_cdn_player_shape(self):
        player = {"status": "ACTIVE", "played": 1}
        stats = {"points": 10, "reboundsTotal": 4, "assists": 2}

        self.assertTrue(_is_player_active(player, stats))

    def test_is_player_active_accepts_missing_played_with_stats(self):
        player = {"status": "ACTIVE"}
        stats = {"points": 0, "reboundsTotal": 5, "assists": 0}

        self.assertTrue(_is_player_active(player, stats))

    def test_is_player_active_rejects_empty_inactive_player(self):
        player = {"status": "ACTIVE", "played": "0"}
        stats = {
            "points": 0,
            "reboundsTotal": 0,
            "assists": 0,
            "steals": 0,
            "blocks": 0,
        }

        self.assertFalse(_is_player_active(player, stats))


if __name__ == "__main__":
    unittest.main()
