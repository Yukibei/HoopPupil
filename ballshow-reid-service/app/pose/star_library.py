"""StarLibrary —— 球星动作模板库的加载与管理。

职责：从 JSON 文件加载球星典型动作的关键点模板数据，
     供 StarMatcher 进行相似度匹配。

时间复杂度：O(N) 加载，N 为模板数量
空间复杂度：O(N*K)，K 为关键点数量（17）
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path

import pymysql

from app.pose.schemas import Keypoint, StarTemplate

logger = logging.getLogger(__name__)

# 默认模板文件路径
_DEFAULT_TEMPLATE_PATH = (
    Path(__file__).resolve().parents[2] / "data" / "pose" / "star_templates.json"
)


class StarLibrary:
    """管理球星动作模板数据。

    模板在首次加载后缓存于内存中，支持按 action_type 过滤。
    """

    def __init__(self) -> None:
        self._templates: list[StarTemplate] = []
        self._loaded = False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def template_count(self) -> int:
        return len(self._templates)

    def load_templates(self, path: str | Path | None = None) -> None:
        """从 JSON 文件加载球星动作模板。

        参数:
            path: 模板文件路径。为 None 时使用默认路径。

        异常:
            FileNotFoundError: 文件不存在。
            json.JSONDecodeError: JSON 格式错误。
        """
        if os.getenv("POSE_TEMPLATE_SOURCE", "").lower() == "mysql":
            self._load_templates_from_mysql()
            return

        file_path = Path(path) if path else _DEFAULT_TEMPLATE_PATH

        if not file_path.exists():
            logger.warning("球星模板文件不存在: %s", file_path)
            self._templates = []
            self._loaded = False
            return

        with file_path.open("r", encoding="utf-8") as f:
            raw = json.load(f)

        templates_raw = raw.get("templates", [])
        self._templates = [self._parse_template(t) for t in templates_raw]
        self._loaded = True
        logger.info("已加载 %d 个球星动作模板", len(self._templates))

    def get_all(self) -> list[StarTemplate]:
        """返回全部模板。"""
        return list(self._templates)

    def get_by_action(self, action_type: str) -> list[StarTemplate]:
        """按动作类型过滤模板。

        参数:
            action_type: 动作类型（shoot/dribble/pass/defend/layup/dunk）。

        返回:
            匹配的模板列表。
        """
        return [t for t in self._templates if t.action_type == action_type]

    @staticmethod
    def _parse_template(raw: dict) -> StarTemplate:
        """将原始字典解析为 StarTemplate 强类型。"""
        keypoints = [
            Keypoint(
                name=kp["name"],
                x=float(kp["x"]),
                y=float(kp["y"]),
                confidence=float(kp.get("confidence", 1.0)),
            )
            for kp in raw.get("keypoints", [])
        ]
        return StarTemplate(
            star_name=raw["star_name"],
            action_type=raw["action_type"],
            template_img=raw.get("template_img", ""),
            keypoints=keypoints,
        )

    def _load_templates_from_mysql(self) -> None:
        """从 MySQL 的 bball_nba_star.pose_templates 加载动作模板。

        环境变量:
            POSE_DB_HOST / POSE_DB_PORT / POSE_DB_USER / POSE_DB_PASSWORD / POSE_DB_NAME
            POSE_TEMPLATE_SOURCE=mysql
        """
        host = os.getenv("POSE_DB_HOST", "127.0.0.1")
        port = int(os.getenv("POSE_DB_PORT", "3306"))
        user = os.getenv("POSE_DB_USER", "root")
        password = os.getenv("POSE_DB_PASSWORD", "")
        db_name = os.getenv("POSE_DB_NAME", "ballshow")

        try:
            conn = pymysql.connect(
                host=host,
                port=port,
                user=user,
                password=password,
                database=db_name,
                charset="utf8mb4",
                cursorclass=pymysql.cursors.DictCursor,
                autocommit=True,
            )
        except Exception:
            logger.exception("连接 MySQL 失败，回退到本地 JSON 模板")
            self._templates = []
            self._loaded = False
            return

        templates: list[StarTemplate] = []
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT
                        star_id,
                        player_name,
                        player_name_zh,
                        avatar_url,
                        poster_url,
                        pose_templates
                    FROM bball_nba_star
                    WHERE del_flag = '0' AND status = '0' AND pose_templates IS NOT NULL
                    """
                )
                rows = cur.fetchall() or []

            for row in rows:
                star_name = (row.get("player_name_zh") or row.get("player_name") or "").strip()
                if not star_name:
                    continue
                template_img = (row.get("poster_url") or row.get("avatar_url") or "").strip()

                raw_json = row.get("pose_templates")
                if raw_json is None:
                    continue

                try:
                    payload = raw_json if isinstance(raw_json, (dict, list)) else json.loads(raw_json)
                except Exception:
                    logger.warning("pose_templates JSON 解析失败: star=%s", star_name, exc_info=True)
                    continue

                # 期望结构:
                #   { "dunk": { "keypoints": [...] , "template_img": "..." }, "shoot": {...} }
                # 兼容:
                #   { "dunk": [ ...keypoints... ] }
                if not isinstance(payload, dict):
                    logger.warning("pose_templates 结构非法(非对象): star=%s", star_name)
                    continue

                for action_type, v in payload.items():
                    if not action_type:
                        continue
                    keypoints_raw: list[dict] | None = None
                    img_override = ""

                    if isinstance(v, dict):
                        if isinstance(v.get("keypoints"), list):
                            keypoints_raw = v.get("keypoints")
                        elif isinstance(v.get("standard_keypoints"), list):
                            keypoints_raw = v.get("standard_keypoints")
                        img_override = str(v.get("template_img") or "").strip()
                    elif isinstance(v, list):
                        keypoints_raw = v

                    if not keypoints_raw:
                        continue

                    try:
                        keypoints = [
                            Keypoint(
                                name=str(kp.get("name", "")),
                                x=float(kp.get("x", 0.0)),
                                y=float(kp.get("y", 0.0)),
                                confidence=float(kp.get("confidence", 1.0)),
                            )
                            for kp in keypoints_raw
                        ]
                    except Exception:
                        logger.warning("关键点解析失败: star=%s action=%s", star_name, action_type, exc_info=True)
                        continue

                    templates.append(
                        StarTemplate(
                            star_name=star_name,
                            action_type=str(action_type),
                            template_img=img_override or template_img,
                            keypoints=keypoints,
                        )
                    )

            self._templates = templates
            self._loaded = True
            logger.info("已从 MySQL 加载 %d 个球星动作模板", len(self._templates))
        finally:
            try:
                conn.close()
            except Exception:
                pass
