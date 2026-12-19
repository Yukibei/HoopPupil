"""姿态分析模块的强类型定义。

所有模块间传递的数据结构统一在此定义，避免裸 dict 传递。
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.pose.video.joint_types import AdvancedFeatures


@dataclass(frozen=True)
class Keypoint:
    """单个关键点。"""

    name: str
    x: float        # 归一化坐标 [0, 1]
    y: float        # 归一化坐标 [0, 1]
    confidence: float  # 置信度 [0, 1]

    def to_dict(self) -> dict[str, object]:
        return {
            "name": self.name,
            "x": round(self.x, 4),
            "y": round(self.y, 4),
            "confidence": round(self.confidence, 4),
        }


@dataclass(frozen=True)
class PoseResult:
    """姿态估计结果。"""

    keypoints: list[Keypoint]

    def to_dict(self) -> dict[str, object]:
        return {"keypoints": [kp.to_dict() for kp in self.keypoints]}


@dataclass(frozen=True)
class ActionResult:
    """动作分类结果。"""

    action_type: str      # 英文标识: shoot / dribble / pass / defend / layup / dunk
    action_label: str     # 中文标签
    action_score: float   # 动作评分 0-100
    action_steps: list[str]  # 动作分解步骤

    def to_dict(self) -> dict[str, object]:
        return {
            "action_type": self.action_type,
            "action_label": self.action_label,
            "action_score": round(self.action_score, 1),
            "action_steps": self.action_steps,
        }


@dataclass(frozen=True)
class StarTemplate:
    """球星动作模板。"""

    star_name: str
    action_type: str
    template_img: str
    keypoints: list[Keypoint]


@dataclass(frozen=True)
class MatchItem:
    """单条球星匹配结果。"""

    rank: int
    star_name: str
    similarity: float
    template_img: str
    star_keypoints: list[Keypoint]

    def to_dict(self) -> dict[str, object]:
        return {
            "rank": self.rank,
            "star_name": self.star_name,
            "similarity": round(self.similarity, 4),
            "template_img": self.template_img,
            "star_keypoints": [kp.to_dict() for kp in self.star_keypoints],
        }


@dataclass
class AnalyzeResponse:
    """POST /pose/analyze 响应体。"""

    keypoints: list[dict[str, object]]
    action_type: str
    action_label: str
    action_score: float
    action_steps: list[str]
    cost_ms: int


@dataclass
class MatchResponse:
    """POST /pose/match 响应体。"""

    action_type: str
    user_keypoints: list[dict[str, object]]
    top_matches: list[dict[str, object]]
    cost_ms: int


@dataclass
class ExtractFeaturesResponse:
    """POST /pose/extract-features 响应体。"""

    keypoints: list[dict[str, object]]
    cost_ms: int


@dataclass
class EmbeddingResponse:
    """POST /pose/embedding 响应体。"""

    embedding: list[float]
    cost_ms: int


# ---------- 关键点常量 ----------

# MediaPipe 33 点到标准 17 点的映射（名称 -> MediaPipe 索引）
MEDIAPIPE_TO_STANDARD: list[tuple[str, int]] = [
    ("nose", 0),
    ("left_eye", 2),
    ("right_eye", 5),
    ("left_ear", 7),
    ("right_ear", 8),
    ("left_shoulder", 11),
    ("right_shoulder", 12),
    ("left_elbow", 13),
    ("right_elbow", 14),
    ("left_wrist", 15),
    ("right_wrist", 16),
    ("left_hip", 23),
    ("right_hip", 24),
    ("left_knee", 25),
    ("right_knee", 26),
    ("left_ankle", 27),
    ("right_ankle", 28),
]

# 17 个标准关键点名称列表
STANDARD_KEYPOINT_NAMES: list[str] = [name for name, _ in MEDIAPIPE_TO_STANDARD]

# OKS 计算中每个关键点的标准差常数（COCO 标准）
OKS_SIGMAS: list[float] = [
    0.026,  # nose
    0.025,  # left_eye
    0.025,  # right_eye
    0.035,  # left_ear
    0.035,  # right_ear
    0.079,  # left_shoulder
    0.079,  # right_shoulder
    0.072,  # left_elbow
    0.072,  # right_elbow
    0.062,  # left_wrist
    0.062,  # right_wrist
    0.107,  # left_hip
    0.107,  # right_hip
    0.087,  # left_knee
    0.087,  # right_knee
    0.089,  # left_ankle
    0.089,  # right_ankle
]


# ---------- 3D 关键点与增强分析类型 ----------


@dataclass(frozen=True)
class Keypoint3D:
    """3D关键点（含深度z）。

    x, y 为归一化图像坐标，z 为相对深度（MediaPipe 世界坐标系）。
    """

    name: str
    x: float
    y: float
    z: float
    confidence: float

    def to_dict(self) -> dict[str, object]:
        return {
            "name": self.name,
            "x": round(self.x, 4),
            "y": round(self.y, 4),
            "z": round(self.z, 4),
            "confidence": round(self.confidence, 4),
        }


@dataclass(frozen=True)
class StageAnalysis:
    """单阶段对标分析结果。"""

    stage_name: str
    stage_index: int
    user_score: float       # 0-100
    standard_score: float   # 100（标准满分）
    deviation: str          # 偏差描述
    suggestion: str         # 优化建议

    def to_dict(self) -> dict[str, object]:
        return {
            "stage_name": self.stage_name,
            "stage_index": self.stage_index,
            "user_score": round(self.user_score, 1),
            "standard_score": self.standard_score,
            "deviation": self.deviation,
            "suggestion": self.suggestion,
        }


@dataclass(frozen=True)
class SafetyDiagnosis:
    """安全诊断结果。"""

    joint_name: str
    current_angle: float
    safe_range: tuple[float, float]
    risk_level: str         # low / medium / high
    injury_type: str
    suggestion: str

    def to_dict(self) -> dict[str, object]:
        return {
            "joint_name": self.joint_name,
            "current_angle": round(self.current_angle, 1),
            "safe_range": [self.safe_range[0], self.safe_range[1]],
            "risk_level": self.risk_level,
            "injury_type": self.injury_type,
            "suggestion": self.suggestion,
        }


@dataclass
class EnhancedAnalyzeResponse:
    """POST /pose/analyze/enhanced 响应体。"""

    keypoints: list[dict]
    keypoints_3d: list[dict]
    action_type: str
    action_label: str
    action_score: float
    tech_score: float
    safety_score: float
    final_score: float
    stage_analyses: list[dict]
    safety_diagnoses: list[dict]
    llm_advice: str
    llm_model: str
    cost_ms: int


@dataclass
class VideoAnalyzeResponse:
    """POST /pose/analyze/video 响应体。"""

    key_frames: list[dict]
    action_type: str
    action_label: str
    action_steps: list[str] = field(default_factory=list)
    tech_score: float = 0.0
    safety_score: float = 0.0
    final_score: float = 0.0
    stage_analyses: list[dict] = field(default_factory=list)
    safety_diagnoses: list[dict] = field(default_factory=list)
    posture_metrics: dict[str, object] | None = None
    shooting_correction: dict[str, object] | None = None
    action_candidates: list[object] = field(default_factory=list)
    joint_evidence: object | None = None
    speed_heatmap: object | None = None
    advanced_features: AdvancedFeatures | None = None
    source_file_name: str = ""
    llm_advice: str = ""
    llm_model: str = ""
    video_duration: float = 0.0
    total_frames: int = 0
    cost_ms: int = 0
