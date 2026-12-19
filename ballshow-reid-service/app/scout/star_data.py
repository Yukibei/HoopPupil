"""内置球星基础数据 —— 20 位 NBA 球星的体测、技术、球风信息。

后续可从 Java 后端 HTTP 接口获取，当前使用内置常量用于开发测试。
每位球星数据包含:
    - 基础信息: 英文名/中文名/位置/球队/球衣号码
    - 体测数据: 身高/臂展/体型
    - 技术标签: 与动作类型相关的技术能力
    - 球风标签: 8 维度球风中的突出维度
    - 球场能力: 擅长的球场场景

数据来源: NBA 官方体测数据 + 公开统计资料（Mock 化处理）
"""

from __future__ import annotations

# fmt: off
STAR_DATABASE: list[dict] = [
    {
        "id": 1, "name": "Stephen Curry", "name_zh": "斯蒂芬·库里",
        "position": "PG", "team": "Golden State Warriors", "number": 30,
        "height_cm": 188, "wingspan_cm": 192, "body_type": "slim",
        "tech_tags": ["scoring", "three_point", "ball_handling", "finishing"],
        "style_tags": ["shooter", "playmaker"],
        "court_abilities": ["half_court", "catch_and_shoot", "isolation", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/201939.png",
    },
    {
        "id": 2, "name": "LeBron James", "name_zh": "勒布朗·詹姆斯",
        "position": "SF", "team": "Los Angeles Lakers", "number": 23,
        "height_cm": 206, "wingspan_cm": 214, "body_type": "muscular",
        "tech_tags": ["scoring", "passing", "court_vision", "finishing", "defense"],
        "style_tags": ["allround", "slasher", "playmaker", "athletic"],
        "court_abilities": ["transition", "isolation", "half_court", "fast_break", "paint_scoring"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/2544.png",
    },
    {
        "id": 3, "name": "Kevin Durant", "name_zh": "凯文·杜兰特",
        "position": "SF", "team": "Phoenix Suns", "number": 35,
        "height_cm": 211, "wingspan_cm": 225, "body_type": "slim",
        "tech_tags": ["scoring", "three_point", "finishing", "ball_handling"],
        "style_tags": ["shooter", "slasher"],
        "court_abilities": ["isolation", "half_court", "catch_and_shoot", "paint_scoring"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/201142.png",
    },
    {
        "id": 4, "name": "Giannis Antetokounmpo", "name_zh": "扬尼斯·安特托昆博",
        "position": "PF", "team": "Milwaukee Bucks", "number": 34,
        "height_cm": 211, "wingspan_cm": 221, "body_type": "athletic",
        "tech_tags": ["finishing", "athleticism", "defense", "speed"],
        "style_tags": ["athletic", "finisher", "defender"],
        "court_abilities": ["transition", "fast_break", "paint_scoring", "perimeter_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/203507.png",
    },
    {
        "id": 5, "name": "Nikola Jokic", "name_zh": "尼古拉·约基奇",
        "position": "C", "team": "Denver Nuggets", "number": 15,
        "height_cm": 211, "wingspan_cm": 216, "body_type": "heavy",
        "tech_tags": ["passing", "court_vision", "scoring", "finishing"],
        "style_tags": ["playmaker", "post", "allround"],
        "court_abilities": ["half_court", "pick_and_roll", "paint_scoring"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/203999.png",
    },
    {
        "id": 6, "name": "Luka Doncic", "name_zh": "卢卡·东契奇",
        "position": "PG", "team": "Los Angeles Lakers", "number": 7,
        "height_cm": 201, "wingspan_cm": 207, "body_type": "athletic",
        "tech_tags": ["scoring", "passing", "court_vision", "three_point", "ball_handling"],
        "style_tags": ["playmaker", "allround", "shooter"],
        "court_abilities": ["half_court", "isolation", "pick_and_roll", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/1629029.png",
    },
    {
        "id": 7, "name": "Joel Embiid", "name_zh": "乔尔·恩比德",
        "position": "C", "team": "Philadelphia 76ers", "number": 21,
        "height_cm": 213, "wingspan_cm": 224, "body_type": "muscular",
        "tech_tags": ["scoring", "finishing", "defense", "three_point"],
        "style_tags": ["post", "defender", "athletic"],
        "court_abilities": ["paint_scoring", "half_court", "help_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/203954.png",
    },
    {
        "id": 8, "name": "Jayson Tatum", "name_zh": "杰森·塔图姆",
        "position": "SF", "team": "Boston Celtics", "number": 0,
        "height_cm": 203, "wingspan_cm": 213, "body_type": "athletic",
        "tech_tags": ["scoring", "three_point", "finishing", "ball_handling"],
        "style_tags": ["shooter", "slasher", "allround"],
        "court_abilities": ["isolation", "half_court", "catch_and_shoot", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/1628369.png",
    },
    {
        "id": 9, "name": "Kobe Bryant", "name_zh": "科比·布莱恩特",
        "position": "SG", "team": "Los Angeles Lakers (Retired)", "number": 24,
        "height_cm": 198, "wingspan_cm": 211, "body_type": "athletic",
        "tech_tags": ["scoring", "finishing", "defense", "ball_handling", "three_point"],
        "style_tags": ["shooter", "slasher", "defender"],
        "court_abilities": ["isolation", "half_court", "paint_scoring", "perimeter_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/977.png",
    },
    {
        "id": 10, "name": "Michael Jordan", "name_zh": "迈克尔·乔丹",
        "position": "SG", "team": "Chicago Bulls (Retired)", "number": 23,
        "height_cm": 198, "wingspan_cm": 213, "body_type": "athletic",
        "tech_tags": ["scoring", "finishing", "defense", "athleticism", "steal"],
        "style_tags": ["athletic", "slasher", "defender", "finisher"],
        "court_abilities": ["isolation", "fast_break", "paint_scoring", "perimeter_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/893.png",
    },
    {
        "id": 11, "name": "James Harden", "name_zh": "詹姆斯·哈登",
        "position": "SG", "team": "Los Angeles Clippers", "number": 1,
        "height_cm": 196, "wingspan_cm": 207, "body_type": "muscular",
        "tech_tags": ["scoring", "three_point", "ball_handling", "passing"],
        "style_tags": ["slasher", "shooter", "playmaker"],
        "court_abilities": ["isolation", "half_court", "pick_and_roll", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/201935.png",
    },
    {
        "id": 12, "name": "Chris Paul", "name_zh": "克里斯·保罗",
        "position": "PG", "team": "San Antonio Spurs", "number": 3,
        "height_cm": 183, "wingspan_cm": 188, "body_type": "slim",
        "tech_tags": ["passing", "court_vision", "steal", "ball_handling"],
        "style_tags": ["playmaker", "defender"],
        "court_abilities": ["half_court", "pick_and_roll", "perimeter_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/101108.png",
    },
    {
        "id": 13, "name": "Kawhi Leonard", "name_zh": "科怀·伦纳德",
        "position": "SF", "team": "Los Angeles Clippers", "number": 2,
        "height_cm": 201, "wingspan_cm": 221, "body_type": "muscular",
        "tech_tags": ["defense", "scoring", "steal", "finishing", "three_point"],
        "style_tags": ["defender", "slasher", "allround"],
        "court_abilities": ["isolation", "perimeter_defense", "half_court", "catch_and_shoot"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/202695.png",
    },
    {
        "id": 14, "name": "Allen Iverson", "name_zh": "阿伦·艾弗森",
        "position": "PG", "team": "Philadelphia 76ers (Retired)", "number": 3,
        "height_cm": 183, "wingspan_cm": 188, "body_type": "slim",
        "tech_tags": ["scoring", "ball_handling", "speed", "finishing"],
        "style_tags": ["slasher", "finisher"],
        "court_abilities": ["isolation", "transition", "paint_scoring", "fast_break"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/947.png",
    },
    {
        "id": 15, "name": "Ray Allen", "name_zh": "雷·阿伦",
        "position": "SG", "team": "Miami Heat (Retired)", "number": 34,
        "height_cm": 196, "wingspan_cm": 205, "body_type": "athletic",
        "tech_tags": ["three_point", "scoring", "finishing"],
        "style_tags": ["shooter"],
        "court_abilities": ["catch_and_shoot", "half_court", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/951.png",
    },
    {
        "id": 16, "name": "Anthony Davis", "name_zh": "安东尼·戴维斯",
        "position": "PF", "team": "Los Angeles Lakers", "number": 3,
        "height_cm": 208, "wingspan_cm": 222, "body_type": "athletic",
        "tech_tags": ["defense", "finishing", "athleticism", "scoring"],
        "style_tags": ["defender", "athletic", "finisher"],
        "court_abilities": ["help_defense", "paint_scoring", "pick_and_roll", "fast_break"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/203076.png",
    },
    {
        "id": 17, "name": "Shai Gilgeous-Alexander", "name_zh": "谢伊·亚历山大",
        "position": "SG", "team": "Oklahoma City Thunder", "number": 2,
        "height_cm": 198, "wingspan_cm": 211, "body_type": "slim",
        "tech_tags": ["scoring", "ball_handling", "finishing", "speed"],
        "style_tags": ["slasher", "finisher", "allround"],
        "court_abilities": ["isolation", "paint_scoring", "transition", "pick_and_roll"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/1628983.png",
    },
    {
        "id": 18, "name": "Victor Wembanyama", "name_zh": "维克托·文班亚马",
        "position": "C", "team": "San Antonio Spurs", "number": 1,
        "height_cm": 224, "wingspan_cm": 244, "body_type": "slim",
        "tech_tags": ["defense", "three_point", "athleticism", "finishing"],
        "style_tags": ["defender", "shooter", "athletic"],
        "court_abilities": ["help_defense", "catch_and_shoot", "paint_scoring", "perimeter_defense"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/1641705.png",
    },
    {
        "id": 19, "name": "Damian Lillard", "name_zh": "达米安·利拉德",
        "position": "PG", "team": "Milwaukee Bucks", "number": 0,
        "height_cm": 188, "wingspan_cm": 195, "body_type": "athletic",
        "tech_tags": ["scoring", "three_point", "ball_handling", "passing"],
        "style_tags": ["shooter", "playmaker", "slasher"],
        "court_abilities": ["half_court", "isolation", "catch_and_shoot", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/203081.png",
    },
    {
        "id": 20, "name": "Kyrie Irving", "name_zh": "凯里·欧文",
        "position": "PG", "team": "Dallas Mavericks", "number": 11,
        "height_cm": 188, "wingspan_cm": 193, "body_type": "slim",
        "tech_tags": ["ball_handling", "finishing", "scoring", "three_point"],
        "style_tags": ["finisher", "slasher", "shooter"],
        "court_abilities": ["isolation", "paint_scoring", "half_court", "transition"],
        "avatar_url": "https://cdn.nba.com/headshots/nba/latest/1040x760/202681.png",
    },
]
# fmt: on


def get_all_stars() -> list[dict]:
    """获取全部球星数据。"""
    return list(STAR_DATABASE)


def get_star_by_id(star_id: int) -> dict | None:
    """按 ID 获取单个球星数据。"""
    for star in STAR_DATABASE:
        if star["id"] == star_id:
            return dict(star)
    return None


def get_star_summary_list() -> list[dict[str, object]]:
    """获取球星简要列表（不含技术/球风详情）。"""
    return [
        {
            "id": s["id"],
            "name": s["name"],
            "name_zh": s["name_zh"],
            "position": s["position"],
            "team": s["team"],
            "number": s["number"],
            "height_cm": s["height_cm"],
        }
        for s in STAR_DATABASE
    ]
