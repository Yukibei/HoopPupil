import unittest

from app.news.sources.nba_cdn import _game_to_news


class NbaCdnSourceTest(unittest.TestCase):
    def test_game_to_news_uses_chinese_team_names_for_finished_game(self) -> None:
        payload = {
            "gameId": "0022501046",
            "gameStatus": 3,
            "gameStatusText": "Final",
            "gameTimeUTC": "2026-03-25T02:30:00Z",
            "homeTeam": {
                "teamName": "Lakers",
                "teamTricode": "LAL",
                "teamId": 1610612747,
                "score": 120,
            },
            "awayTeam": {
                "teamName": "Warriors",
                "teamTricode": "GSW",
                "teamId": 1610612744,
                "score": 118,
            },
        }

        item = _game_to_news(payload)

        self.assertIsNotNone(item)
        assert item is not None
        self.assertEqual("【战报】勇士 118-120 湖人", item.title)
        self.assertIn("勇士客场挑战湖人", item.content)
        self.assertEqual("勇士 118-120 湖人", item.match_info)
        self.assertEqual("nba_cdn", item.source)


if __name__ == "__main__":
    unittest.main()