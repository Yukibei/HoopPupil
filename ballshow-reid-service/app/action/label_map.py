"""PP-TSM 篮球动作标签定义与兼容映射。

当前主链路使用 400 类 ONNX + 推理端 7+1 适配头。
这里保留篮球 7 类标签定义，以及兼容旧逻辑的 K400 映射工具函数。
"""

from __future__ import annotations

import json
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

# ── 篮球 7 类动作定义 ──

ACTION_LABELS: dict[int, tuple[str, str, float]] = {
    # id: (action_type, 中文标签, clip 权重)
    0: ("three_pointer", "三分球", 0.95),
    1: ("two_pointer",   "两分球", 0.85),
    2: ("dunk",          "扣篮",   0.98),
    3: ("free_throw",    "罚球",   0.80),
    4: ("jump_ball",     "跳球",   0.70),
    5: ("block",         "盖帽",   0.90),
    6: ("steal",         "抢断",   0.85),
}

# ── Kinetics-400 → 篮球 7 类映射 ──
# K400 class_id → (basketball_action_id, confidence_multiplier)
K400_TO_BASKETBALL: dict[int, tuple[int, float]] = {
    296: (1, 1.0),   # shooting_basketball → two_pointer (默认，细分靠后续分析)
    107: (2, 1.0),   # dunking_basketball → dunk
    99:  (6, 0.9),   # dribbling_basketball → steal (运球/抢断关联)
    220: (1, 0.7),   # playing_basketball → two_pointer (通用打球)
    # 相关但非篮球的 K400 类，做弱映射
    48:  (1, 0.4),   # catching_or_throwing_baseball → two_pointer (投掷类)
    357: (1, 0.3),   # throwing_ball → two_pointer
    151: (4, 0.5),   # high_jump → jump_ball
    182: (4, 0.4),   # long_jump → jump_ball
}

# 所有非篮球类的 K400 index 会被映射为 "unknown"

# ── PP-TSM 7 类 → pose 6 类映射 ──

PPTSM_TO_POSE: dict[str, str] = {
    "three_pointer": "shoot",
    "two_pointer":   "shoot",
    "dunk":          "dunk",
    "free_throw":    "shoot",
    "jump_ball":     "defend",
    "block":         "defend",
    "steal":         "dribble",
}

# ── pose 6 类标签 ──

POSE_LABELS: dict[str, str] = {
    "shoot":   "投篮",
    "dribble": "运球",
    "pass":    "传球",
    "defend":  "防守",
    "layup":   "上篮",
    "dunk":    "扣篮",
}


def map_k400_to_basketball(k400_class_id: int, k400_confidence: float) -> tuple[int, str, str, float]:
    """将 K400 类别映射到篮球 7 类。

    Returns:
        (basketball_action_id, action_type, action_label, adjusted_confidence)
        如果无映射，返回 (-1, "unknown", "未知", 0.0)
    """
    mapping = K400_TO_BASKETBALL.get(k400_class_id)
    if mapping is None:
        return (-1, "unknown", "未知", 0.0)
    bball_id, conf_mult = mapping
    action_type, label, _clip_w = ACTION_LABELS[bball_id]
    return (bball_id, action_type, label, k400_confidence * conf_mult)


def get_action_info(action_id: int) -> tuple[str, str, float]:
    """返回 (action_type, label, clip_weight)。"""
    return ACTION_LABELS.get(action_id, ("unknown", "未知", 0.0))


def get_pose_type(pptsm_type: str) -> str:
    """将 PP-TSM 7 类映射到 pose 6 类空间。"""
    return PPTSM_TO_POSE.get(pptsm_type, "unknown")


def get_pose_label(pose_type: str) -> str:
    """获取 pose 6 类的中文标签。"""
    return POSE_LABELS.get(pose_type, "未知")


def get_clip_weight(pptsm_type: str) -> float:
    """获取动作类型的剪辑评分权重。"""
    for _id, (t, _label, w) in ACTION_LABELS.items():
        if t == pptsm_type:
            return w
    return 0.5


def load_label_map_from_file(path: str | Path) -> dict[int, tuple[str, str, float]]:
    """从 label_map.json 加载标签定义（可选覆盖内置定义）。"""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        labels = data.get("labels", {})
        result = {}
        for k, v in labels.items():
            result[int(k)] = (v["type"], v["label"], v.get("clip_weight", 0.5))
        return result
    except Exception as exc:
        logger.warning("加载标签文件失败 %s: %s, 使用内置定义", path, exc)
        return ACTION_LABELS
