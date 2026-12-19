"""PP-TSM 动作识别模块生命周期管理。"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import HTTPException

logger = logging.getLogger(__name__)

_predictor = None  # ONNXActionPredictor | None
_init_attempted = False


def init_action_module() -> bool:
    """初始化 PP-TSM 动作识别模块。模型文件不存在时静默降级。"""
    global _predictor, _init_attempted
    _init_attempted = True

    service_root = Path(__file__).resolve().parents[2]

    from app.action.onnx_predictor import resolve_model_path

    model_path = resolve_model_path(
        service_root=service_root,
        env_value=os.getenv("ACTION_MODEL_PATH", ""),
    )

    if model_path is None:
        logger.warning(
            "PP-TSM ONNX 模型未找到，动作识别模块不可用。"
            "请将模型放置到 models/action/pp_tsm_basketball_7cls.onnx "
            "或设置环境变量 ACTION_MODEL_PATH"
        )
        return False

    try:
        from app.action.onnx_predictor import ONNXActionPredictor

        device = os.getenv("ACTION_DEVICE", "cuda")
        _predictor = ONNXActionPredictor(model_path=model_path, device=device)
        logger.info("PP-TSM 动作识别模块初始化成功: model=%s", model_path)
        return True
    except Exception:
        logger.exception("PP-TSM 动作识别模块初始化失败")
        _predictor = None
        return False


def cleanup_action_module() -> None:
    """释放模块资源。"""
    global _predictor, _init_attempted
    _predictor = None
    _init_attempted = False
    logger.info("PP-TSM 动作识别模块资源已释放")


def get_predictor():
    """获取 ONNXActionPredictor 实例，不可用时返回 None。"""
    return _predictor


def ensure_action_ready() -> None:
    """确保模块可用，否则抛 503。"""
    if _predictor is None:
        raise HTTPException(
            status_code=503,
            detail="PP-TSM 动作识别模块不可用，请检查模型文件是否存在",
        )


def is_available() -> bool:
    """模块是否可用。"""
    return _predictor is not None
