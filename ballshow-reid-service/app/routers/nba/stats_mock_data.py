"""旧球员检索接口使用的示例名单。"""

from __future__ import annotations


def mock_players() -> list[dict]:
    return [
        {"player_id": 2544, "name": "LeBron James", "team_id": 1610612747, "team_abbr": "LAL"},
        {"player_id": 201939, "name": "Stephen Curry", "team_id": 1610612744, "team_abbr": "GSW"},
        {"player_id": 203507, "name": "Giannis Antetokounmpo", "team_id": 1610612749, "team_abbr": "MIL"},
        {"player_id": 203999, "name": "Nikola Jokic", "team_id": 1610612743, "team_abbr": "DEN"},
        {"player_id": 1629029, "name": "Luka Doncic", "team_id": 1610612742, "team_abbr": "DAL"},
        {"player_id": 1628369, "name": "Jayson Tatum", "team_id": 1610612738, "team_abbr": "BOS"},
        {"player_id": 203954, "name": "Joel Embiid", "team_id": 1610612755, "team_abbr": "PHI"},
        {"player_id": 1629627, "name": "Ja Morant", "team_id": 1610612763, "team_abbr": "MEM"},
        {"player_id": 1630162, "name": "Anthony Edwards", "team_id": 1610612750, "team_abbr": "MIN"},
        {"player_id": 1630169, "name": "Tyrese Haliburton", "team_id": 1610612754, "team_abbr": "IND"},
    ]
