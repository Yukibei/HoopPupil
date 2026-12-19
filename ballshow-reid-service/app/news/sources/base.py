"""数据源抽象基类。"""

from __future__ import annotations

import abc

from app.news.models import NewsItem


class NewsSource(abc.ABC):
    """所有资讯数据源的抽象接口。"""

    @property
    @abc.abstractmethod
    def name(self) -> str:
        """数据源标识名，如 nba_cdn / rss_espn。"""

    @abc.abstractmethod
    async def fetch(self, limit: int = 20) -> list[NewsItem]:
        """抓取最新资讯条目。

        返回标准化 NewsItem 列表，已按时间倒序。
        实现方应自行处理异常，失败时返回空列表。
        """
