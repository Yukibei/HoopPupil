"""scoring 子包：篮球场景检测 + 进球判定 + 得分集锦。"""
from .detector import BasketballDetector, Detection, FrameDetections
from .rules import ConfirmLevel, ScoringSignals, VoteStrength
from .scorer import ScoreEvent, ScoringContext
from .highlight import ScoringHighlightResult, generate_scoring_highlight

__all__ = [
    "BasketballDetector",
    "ConfirmLevel",
    "Detection",
    "FrameDetections",
    "ScoreEvent",
    "ScoringContext",
    "ScoringHighlightResult",
    "ScoringSignals",
    "VoteStrength",
    "generate_scoring_highlight",
]
