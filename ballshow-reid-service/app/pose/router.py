"""姿态分析路由聚合入口。"""

from __future__ import annotations

from fastapi import APIRouter

from app.pose.routes_core import router as core_router
from app.pose.routes_p1 import router as p1_router
from app.pose.runtime import (
    cleanup_pose_modules,
    get_action_classifier,
    get_pose_analyzer,
    init_pose_modules,
)

router = APIRouter(prefix="/pose", tags=["pose"])
router.include_router(core_router)
router.include_router(p1_router)

__all__ = [
    "cleanup_pose_modules",
    "get_action_classifier",
    "get_pose_analyzer",
    "init_pose_modules",
    "router",
]
