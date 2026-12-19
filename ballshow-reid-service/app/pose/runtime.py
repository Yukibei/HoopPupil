from __future__ import annotations

import logging
import os

from fastapi import HTTPException

from app.llm.base import LLMAdapter
from app.llm.factory import LLMFactory
from app.pose.analyzer import PoseAnalyzer, is_available as mp_available
from app.pose.biomechanics import BiomechanicsAnalyzer
from app.pose.classifier import ActionClassifier
from app.pose.matcher import StarMatcher
from app.pose.safety_checker import SafetyChecker
from app.pose.shooting_analyzer import ShootingAnalyzer
from app.pose.shooting_profile import ShootingProfileBuilder
from app.pose.stage_analyzer import StageAnalyzer
from app.pose.star_library import StarLibrary
from app.pose.stgcn.predictor import STGCNPredictor
from app.pose.video.frame_extractor import KeyFrameExtractor
from app.pose.video.video_analyzer import VideoAnalyzer

logger = logging.getLogger(__name__)

_VIDEO_POSE_ANALYZER_CONFIG = {
    "static_image_mode": True,
    "model_complexity": 1,
    "min_detection_confidence": 0.5,
    "min_tracking_confidence": 0.5,
}

_pose_analyzer: PoseAnalyzer | None = None
_video_pose_analyzer: PoseAnalyzer | None = None
_action_classifier: ActionClassifier | None = None
_star_library: StarLibrary | None = None
_star_matcher: StarMatcher | None = None
_safety_checker: SafetyChecker | None = None
_stage_analyzer: StageAnalyzer | None = None
_video_analyzer: VideoAnalyzer | None = None
_llm_adapter: LLMAdapter | None = None
_stgcn_predictor: STGCNPredictor | None = None
_biomechanics: BiomechanicsAnalyzer | None = None
_shooting_analyzer: ShootingAnalyzer | None = None
_profile_builder: ShootingProfileBuilder | None = None


def init_pose_modules() -> bool:
    global _pose_analyzer, _video_pose_analyzer, _action_classifier
    global _star_library, _star_matcher, _safety_checker, _stage_analyzer
    global _video_analyzer, _llm_adapter, _stgcn_predictor
    global _biomechanics, _shooting_analyzer, _profile_builder

    if not mp_available():
        logger.warning("MediaPipe unavailable, pose endpoints will return 503")
        return False

    try:
        _pose_analyzer = PoseAnalyzer()
        _video_pose_analyzer = _create_video_pose_analyzer(_pose_analyzer)
    except RuntimeError:
        logger.warning("PoseAnalyzer init failed", exc_info=True)
        return False

    _action_classifier = ActionClassifier()
    _star_library = StarLibrary()
    _star_library.load_templates()
    _star_matcher = StarMatcher(top_k=3)
    _safety_checker = SafetyChecker()
    _stage_analyzer = StageAnalyzer()
    _llm_adapter = _create_llm_adapter()

    _video_analyzer = VideoAnalyzer(
        pose_analyzer=_video_pose_analyzer or _pose_analyzer,
        action_classifier=_action_classifier,
        stage_analyzer=_stage_analyzer,
        safety_checker=_safety_checker,
        frame_extractor=KeyFrameExtractor(),
        llm_adapter=_llm_adapter,
        action_predictor_factory=_lazy_action_predictor,
    )

    try:
        _stgcn_predictor = STGCNPredictor()
        _biomechanics = BiomechanicsAnalyzer()
        _shooting_analyzer = ShootingAnalyzer(biomechanics=_biomechanics)
        _profile_builder = ShootingProfileBuilder()
        logger.info(
            "P1 modules initialized: ST-GCN(weights=%s), biomechanics, shooting analyzer",
            _stgcn_predictor.weights_loaded,
        )
    except Exception:
        logger.warning("P1 modules init failed; related endpoints will return 503", exc_info=True)

    logger.info("Pose modules initialized")
    return True


def _create_video_pose_analyzer(default_pose_analyzer: PoseAnalyzer) -> PoseAnalyzer:
    try:
        analyzer = PoseAnalyzer(**_VIDEO_POSE_ANALYZER_CONFIG)
        logger.info("Video PoseAnalyzer initialized with lightweight config")
        return analyzer
    except Exception:
        logger.warning("Video PoseAnalyzer init failed, fallback to default analyzer", exc_info=True)
        return default_pose_analyzer


def _create_llm_adapter() -> LLMAdapter:
    api_key = os.getenv("LLM_API_KEY", "")
    base_url = os.getenv("LLM_BASE_URL", "")
    model = os.getenv("LLM_MODEL", "")
    if not api_key:
        logger.info("LLM_API_KEY not configured, using mock adapter")
        return LLMFactory.create("mock")
    return LLMFactory.create("openai_compat", api_key=api_key, model=model, base_url=base_url)


def _lazy_action_predictor():
    """延迟获取 PP-TSM predictor，解决启动顺序问题。

    init_pose_modules() 先于 init_action_module() 执行，
    构造时 action 模块尚未初始化。通过延迟调用确保在实际推理时获取。
    """
    try:
        from app.action.runtime import get_predictor
        return get_predictor()
    except Exception:
        return None


def cleanup_pose_modules() -> None:
    global _pose_analyzer, _video_pose_analyzer, _video_analyzer
    global _action_classifier, _star_library, _star_matcher
    global _safety_checker, _stage_analyzer, _llm_adapter
    global _stgcn_predictor, _biomechanics, _shooting_analyzer, _profile_builder

    if _video_pose_analyzer is not None and _video_pose_analyzer is not _pose_analyzer:
        _video_pose_analyzer.close()
    if _pose_analyzer is not None:
        _pose_analyzer.close()

    _pose_analyzer = None
    _video_pose_analyzer = None
    _video_analyzer = None
    _action_classifier = None
    _star_library = None
    _star_matcher = None
    _safety_checker = None
    _stage_analyzer = None
    _llm_adapter = None
    _stgcn_predictor = None
    _biomechanics = None
    _shooting_analyzer = None
    _profile_builder = None
    logger.info("Pose module resources released")


def ensure_ready() -> None:
    if _pose_analyzer is None:
        raise HTTPException(status_code=503, detail="Pose service unavailable")


def ensure_p1_ready(module_name: str = "P1") -> None:
    ensure_ready()
    if _stgcn_predictor is None or _biomechanics is None:
        raise HTTPException(status_code=503, detail=f"{module_name} module unavailable")


def get_pose_analyzer() -> PoseAnalyzer | None:
    return _pose_analyzer


def get_video_pose_analyzer() -> PoseAnalyzer | None:
    return _video_pose_analyzer or _pose_analyzer


def get_action_classifier() -> ActionClassifier | None:
    return _action_classifier


def get_star_library() -> StarLibrary | None:
    return _star_library


def get_star_matcher() -> StarMatcher | None:
    return _star_matcher


def get_safety_checker() -> SafetyChecker | None:
    return _safety_checker


def get_stage_analyzer() -> StageAnalyzer | None:
    return _stage_analyzer


def get_video_analyzer() -> VideoAnalyzer | None:
    return _video_analyzer


def get_llm_adapter() -> LLMAdapter | None:
    return _llm_adapter


def get_stgcn_predictor() -> STGCNPredictor | None:
    return _stgcn_predictor


def get_biomechanics() -> BiomechanicsAnalyzer | None:
    return _biomechanics


def get_shooting_analyzer() -> ShootingAnalyzer | None:
    return _shooting_analyzer


def get_profile_builder() -> ShootingProfileBuilder | None:
    return _profile_builder
