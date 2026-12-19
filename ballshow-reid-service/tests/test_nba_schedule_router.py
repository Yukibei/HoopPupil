import unittest

from app.routers.nba_router import _parse_schedule_league_date, _parse_scoreboard, parse_espn_scoreboard


class NbaScheduleRouterTest(unittest.TestCase):
    def test_parse_scoreboard_keeps_game_time_utc_for_backend_persistence(self) -> None:
        payload = {
            "scoreboard": {
                "games": [
                    {
                        "gameId": "0022501046",
                        "gameStatus": 3,
                        "gameTimeUTC": "2026-03-24T02:30:00Z",
                        "homeTeam": {
                            "teamName": "Clippers",
                            "teamId": 1610612746,
                            "score": 129,
                        },
                        "awayTeam": {
                            "teamName": "Bucks",
                            "teamId": 1610612749,
                            "score": 96,
                        },
                    }
                ]
            }
        }

        result = _parse_scoreboard(payload)

        self.assertEqual(1, len(result))
        self.assertEqual("0022501046", result[0]["gameId"])
        self.assertEqual("2026-03-24T02:30:00Z", result[0]["gameTimeUTC"])

    def test_parse_schedule_league_date_extracts_scheduled_games_for_target_date(self) -> None:
        payload = {
            "leagueSchedule": {
                "gameDates": [
                    {
                        "gameDate": "2026-04-13",
                        "games": [
                            {
                                "gameId": "0022600001",
                                "gameStatus": 1,
                                "gameDateTimeUTC": "2026-04-13T02:00:00Z",
                                "homeTeam": {
                                    "teamName": "Lakers",
                                    "teamId": 1610612747,
                                },
                                "awayTeam": {
                                    "teamName": "Warriors",
                                    "teamId": 1610612744,
                                },
                            }
                        ],
                    }
                ]
            }
        }

        result = _parse_schedule_league_date(payload, "2026-04-13")

        self.assertEqual(1, len(result))
        self.assertEqual("0022600001", result[0]["gameId"])
        self.assertEqual("scheduled", result[0]["status"])
        self.assertEqual("湖人", result[0]["homeTeam"])
        self.assertEqual("勇士", result[0]["awayTeam"])
        self.assertEqual("2026-04-13T02:00:00Z", result[0]["gameTimeUTC"])

    def test_parse_schedule_league_date_accepts_nba_cdn_date_text(self) -> None:
        payload = {
            "leagueSchedule": {
                "gameDates": [
                    {
                        "gameDate": "05/15/2026 00:00:00",
                        "games": [
                            {
                                "gameId": "0042500206",
                                "gameStatus": 1,
                                "gameDateTimeUTC": "2026-05-15T23:00:00Z",
                                "homeTeam": {"teamName": "Cavaliers", "teamId": 1610612739},
                                "awayTeam": {"teamName": "Pistons", "teamId": 1610612765},
                            }
                        ],
                    }
                ]
            }
        }

        result = _parse_schedule_league_date(payload, "2026-05-15")

        self.assertEqual(1, len(result))
        self.assertEqual("0042500206", result[0]["gameId"])
        self.assertEqual("骑士", result[0]["homeTeam"])
        self.assertEqual("活塞", result[0]["awayTeam"])

    def test_parse_espn_scoreboard_maps_real_games_to_dashboard_shape(self) -> None:
        payload = {
            "events": [
                {
                    "id": "401871338",
                    "date": "2026-05-15T23:00Z",
                    "competitions": [
                        {
                            "date": "2026-05-15T23:00Z",
                            "status": {"period": 0, "type": {"state": "pre", "completed": False}},
                            "competitors": [
                                {
                                    "homeAway": "home",
                                    "score": "0",
                                    "team": {"name": "Cavaliers", "shortDisplayName": "Cavaliers"},
                                },
                                {
                                    "homeAway": "away",
                                    "score": "0",
                                    "team": {"name": "Pistons", "shortDisplayName": "Pistons"},
                                },
                            ],
                        }
                    ],
                }
            ]
        }

        result = parse_espn_scoreboard(payload)

        self.assertEqual(1, len(result))
        self.assertEqual("ESPN401871338", result[0]["gameId"])
        self.assertEqual("骑士", result[0]["homeTeam"])
        self.assertEqual("活塞", result[0]["awayTeam"])
        self.assertEqual(1610612739, result[0]["homeTeamId"])
        self.assertEqual(1610612765, result[0]["awayTeamId"])
        self.assertEqual("scheduled", result[0]["status"])
        self.assertEqual("07:00", result[0]["gameTime"])


if __name__ == "__main__":
    unittest.main()
