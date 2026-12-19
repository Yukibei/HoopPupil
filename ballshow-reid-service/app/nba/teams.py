"""NBA 球队常量。"""

from __future__ import annotations

_TEAMS: list[tuple[str, str, int]] = [
    ("Hawks", "老鹰", 1610612737),
    ("Celtics", "凯尔特人", 1610612738),
    ("Nets", "篮网", 1610612751),
    ("Hornets", "黄蜂", 1610612766),
    ("Bulls", "公牛", 1610612741),
    ("Cavaliers", "骑士", 1610612739),
    ("Mavericks", "独行侠", 1610612742),
    ("Nuggets", "掘金", 1610612743),
    ("Pistons", "活塞", 1610612765),
    ("Warriors", "勇士", 1610612744),
    ("Rockets", "火箭", 1610612745),
    ("Pacers", "步行者", 1610612754),
    ("Clippers", "快船", 1610612746),
    ("Lakers", "湖人", 1610612747),
    ("Grizzlies", "灰熊", 1610612763),
    ("Heat", "热火", 1610612748),
    ("Bucks", "雄鹿", 1610612749),
    ("Timberwolves", "森林狼", 1610612750),
    ("Pelicans", "鹈鹕", 1610612740),
    ("Knicks", "尼克斯", 1610612752),
    ("Thunder", "雷霆", 1610612760),
    ("Magic", "魔术", 1610612753),
    ("76ers", "76人", 1610612755),
    ("Suns", "太阳", 1610612756),
    ("Trail Blazers", "开拓者", 1610612757),
    ("Kings", "国王", 1610612758),
    ("Spurs", "马刺", 1610612759),
    ("Raptors", "猛龙", 1610612761),
    ("Jazz", "爵士", 1610612762),
    ("Wizards", "奇才", 1610612764),
]

TEAM_CN: dict[str, str] = {en: cn for en, cn, _ in _TEAMS}
TEAM_ID: dict[str, int] = {en: team_id for en, _, team_id in _TEAMS}
CN_TO_ID: dict[str, int] = {cn: team_id for _, cn, team_id in _TEAMS}
