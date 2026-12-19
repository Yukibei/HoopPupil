"""互动训练数据结构定义。"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from enum import Enum
from typing import Optional


class TrainingMode(str, Enum):
    DRIBBLE_TOUCH = "dribble_touch"
    SHOOTING_FORM = "shooting_form"
    DEFENSE_SLIDE = "defense_slide"
    FREE_PRACTICE = "free_practice"
    SPOT_SHOOTING = "spot_shooting"
    FREE_THROW = "free_throw"


class ShotPhase(str, Enum):
    """投篮阶段。"""

    IDLE = "idle"
    BALL_RISING = "ball_rising"
    BALL_PEAK = "ball_peak"
    BALL_DESCENDING = "ball_descending"


@dataclass
class TargetPoint:
    """屏幕上的训练目标点。"""

    id: int
    x: float
    y: float
    radius: float
    color: str
    label: str
    timeout_sec: float
    created_at: float = 0.0

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class TrainingState:
    """互动训练会话状态。"""

    mode: TrainingMode = TrainingMode.FREE_PRACTICE
    score: int = 0
    combo: int = 0
    max_combo: int = 0
    targets_hit: int = 0
    targets_total: int = 0
    elapsed_sec: float = 0.0
    current_targets: list[TargetPoint] = field(default_factory=list)
    is_running: bool = False
    difficulty: int = 1
    # -- 投篮追踪扩展字段（向后兼容，默认 None）--
    shot_stats: Optional[dict] = None
    last_shot_result: Optional[str] = None
    hoop_position: Optional[dict] = None
    # -- 实时生物力学开关 --
    biomechanics_enabled: bool = False
    # -- 球场感知扩展字段（向后兼容，默认值不影响现有逻辑）--
    court_calibrated: bool = False
    court_aware_enabled: bool = False

    def to_dict(self) -> dict:
        d = {
            "mode": self.mode.value,
            "score": self.score,
            "combo": self.combo,
            "max_combo": self.max_combo,
            "targets_hit": self.targets_hit,
            "targets_total": self.targets_total,
            "elapsed_sec": round(self.elapsed_sec, 1),
            "current_targets": [target.to_dict() for target in self.current_targets],
            "is_running": self.is_running,
            "difficulty": self.difficulty,
        }
        # 投篮字段仅在有数据时输出，不破坏现有前端解析
        if self.shot_stats is not None:
            d["shot_stats"] = self.shot_stats
        if self.last_shot_result is not None:
            d["last_shot_result"] = self.last_shot_result
        if self.hoop_position is not None:
            d["hoop_position"] = self.hoop_position
        # 球场感知字段仅在启用时输出
        if self.court_aware_enabled:
            d["court_calibrated"] = self.court_calibrated
            d["court_aware_enabled"] = self.court_aware_enabled
        return d


@dataclass
class FrameResult:
    """每帧推送给前端的识别结果。"""

    keypoints: list[dict]
    action_type: str = ""
    action_confidence: float = 0.0
    ball_bbox: dict | None = None
    targets: list[dict] = field(default_factory=list)
    hit_target_id: int | None = None
    state: dict = field(default_factory=dict)
    fps: float = 0.0
    client_ts: float = 0.0
    server_process_ms: int = 0
    # -- 投篮追踪扩展字段 --
    shot_result: Optional[str] = None       # "make" | "miss" | None
    shot_phase: Optional[str] = None        # ShotPhase 值
    hoop_position: dict | None = None       # 篮筐位置
    # -- 实时生物力学指标 --
    biomechanics: Optional[dict] = None     # RealtimeBiomechanics.to_dict()
    # -- 球场感知扩展字段 --
    court_position: Optional[dict] = None   # {"court_x", "court_y", "zone"}

    def to_dict(self) -> dict:
        d = asdict(self)
        # 移除值为 None 的可选字段，保持向后兼容
        for key in ("shot_result", "shot_phase", "hoop_position",
                     "biomechanics", "court_position"):
            if d.get(key) is None:
                d.pop(key, None)
        return d


@dataclass
class ShotAttempt:
    """单次投篮尝试记录。"""

    start_time: float = 0.0
    release_point: Optional[dict] = None   # {"x": float, "y": float}
    peak_point: Optional[dict] = None
    trajectory: list = field(default_factory=list)  # [{"x", "y", "t"}]
    result: Optional[str] = None           # "make" | "miss" | None
    arc_height: float = 0.0
    distance_zone: str = ""                # close_range / mid_range / three_point


@dataclass
class ShotStats:
    """投篮统计（命中率、连续命中等）。"""

    total_shots: int = 0
    makes: int = 0
    misses: int = 0
    streak: int = 0
    max_streak: int = 0
    shot_pct: float = 0.0

    def record_make(self) -> None:
        """记录一次命中。"""
        self.total_shots += 1
        self.makes += 1
        self.streak += 1
        self.max_streak = max(self.max_streak, self.streak)
        self._update_pct()

    def record_miss(self) -> None:
        """记录一次未命中。"""
        self.total_shots += 1
        self.misses += 1
        self.streak = 0
        self._update_pct()

    def _update_pct(self) -> None:
        if self.total_shots > 0:
            self.shot_pct = round(self.makes / self.total_shots * 100, 1)
        else:
            self.shot_pct = 0.0

    def to_dict(self) -> dict:
        """序列化为字典。"""
        return {
            "total_shots": self.total_shots,
            "makes": self.makes,
            "misses": self.misses,
            "streak": self.streak,
            "max_streak": self.max_streak,
            "shot_pct": self.shot_pct,
        }


@dataclass
class ShotResult:
    """单次投篮结果事件。

    用于 WebSocket 推送独立的投篮结果消息。
    """

    result: str                    # "make" | "miss"
    timestamp: float = 0.0
    arc_height: float = 0.0        # 投篮弧高（归一化）
    distance_zone: str = ""        # close_range / mid_range / three_point
    release_point: Optional[dict] = None  # {"x": float, "y": float}
    peak_point: Optional[dict] = None     # {"x": float, "y": float}

    def to_dict(self) -> dict:
        d = asdict(self)
        for key in ("release_point", "peak_point"):
            if d.get(key) is None:
                d.pop(key, None)
        return d


@dataclass
class ShotMapSummary:
    """训练投篮地图摘要。

    用于 WebSocket 推送 get_shot_map 响应和训练结束时的摘要附加数据。
    """

    shot_count: int = 0
    made_count: int = 0
    shot_pct: float = 0.0
    zone_stats: dict = field(default_factory=dict)
    shots: list = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)
