"""NBA 赛程解析支持。"""

from __future__ import annotations

from datetime import datetime

NBA_CDN_HEADERS: dict[str, str] = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Referer": "https://www.nba.com/",
    "Origin": "https://www.nba.com",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Connection": "keep-alive",
}


def is_schedule_date(raw_date: object, target_date: str) -> bool:
    """兼容 NBA CDN 的 MM/DD/YYYY 00:00:00 和项目内 YYYY-MM-DD。"""
    if not isinstance(raw_date, str) or not target_date:
        return False

    candidates = (raw_date.strip(), raw_date.strip().split(" ")[0])
    for candidate in candidates:
        if candidate == target_date:
            return True
        for fmt in ("%Y-%m-%d", "%m/%d/%Y"):
            try:
                if datetime.strptime(candidate, fmt).date().isoformat() == target_date:
                    return True
            except ValueError:
                continue
    return False
