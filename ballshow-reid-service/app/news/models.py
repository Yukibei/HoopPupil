"""赛事资讯标准化数据结构。"""

from __future__ import annotations

from pydantic import BaseModel, Field


class NewsItem(BaseModel):
    """聚合后的标准资讯条目。"""

    id: str = Field(description="唯一标识，如 nba:12345 / rss:xxhash")
    title: str
    content: str = Field(default="", description="摘要或正文")
    cover_img: str = Field(default="", description="封面图 URL")
    news_type: str = Field(default="general", description="preview|result|transfer|general")
    source: str = Field(description="来源标识: nba_cdn / rss_espn / rss_hupu / local")
    team_name: str | None = Field(default=None, description="关联球队中文名")
    match_info: str | None = Field(default=None, description="如 湖人 118-112 勇士")
    publish_time: str = Field(description="ISO 8601 时间")
    url: str | None = Field(default=None, description="原文链接")
    view_count: int = 0


class NewsFeedResponse(BaseModel):
    """/news/feed 接口响应。"""

    items: list[NewsItem]
    total: int
    sources_status: dict[str, str] = Field(
        default_factory=dict,
        description="各数据源状态: ok / error / disabled",
    )
