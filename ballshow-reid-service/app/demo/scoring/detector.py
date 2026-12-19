"""篮球场景检测器：双模型方案。

主模型 basketball-xil7x/1: human/ball/rim 全程稳定检测
辅助模型 basketball-w2xcw/1: shoot/made 仅在疑似投篮窗口运行
"""
from __future__ import annotations

import base64
import logging
from dataclasses import dataclass, field

import cv2
import httpx
import numpy as np

logger = logging.getLogger(__name__)

DEFAULT_ROBOFLOW_API_URLS = (
    "https://serverless.roboflow.com",
    "https://detect.roboflow.com",
)
_RETRYABLE_STATUS_CODES = {402, 403, 404, 408, 409, 425, 429, 500, 502, 503, 504}


@dataclass
class Detection:
    """单个检测结果。"""
    class_name: str
    confidence: float
    x: float
    y: float
    width: float
    height: float

    @property
    def x1(self) -> float:
        return self.x - self.width / 2

    @property
    def y1(self) -> float:
        return self.y - self.height / 2

    @property
    def x2(self) -> float:
        return self.x + self.width / 2

    @property
    def y2(self) -> float:
        return self.y + self.height / 2

    @property
    def center(self) -> tuple[float, float]:
        return (self.x, self.y)


@dataclass
class FrameDetections:
    """单帧所有检测结果，按类别分组。"""
    frame_idx: int
    persons: list[Detection] = field(default_factory=list)
    balls: list[Detection] = field(default_factory=list)
    rims: list[Detection] = field(default_factory=list)
    shoots: list[Detection] = field(default_factory=list)
    mades: list[Detection] = field(default_factory=list)

    @property
    def has_made(self) -> bool:
        return len(self.mades) > 0

    @property
    def has_ball(self) -> bool:
        return len(self.balls) > 0

    @property
    def has_rim(self) -> bool:
        return len(self.rims) > 0


@dataclass
class _HostedPrediction:
    class_name: str
    confidence: float
    x: float
    y: float
    width: float
    height: float


@dataclass
class _HostedResult:
    predictions: list[_HostedPrediction] = field(default_factory=list)


class _RoboflowHostedModel:
    """基于 Roboflow Hosted API 的轻量模型包装。

    端点变更说明(2026-05):
    - 默认优先 serverless.roboflow.com，并以内置 detect.roboflow.com 兜底
    - 可通过 ROBOFLOW_API_URLS 配置逗号分隔的端点列表
    - 可通过 ROBOFLOW_API_URL 覆盖为单端点兼容模式
    """

    def __init__(
        self,
        model_id: str,
        api_key: str,
        *,
        api_url: str | None = None,
        timeout_sec: float = 12.0,
    ) -> None:
        self._model_id = model_id
        self._api_urls = _resolve_api_urls(api_url)
        self._active_url_index = 0
        self._api_key = api_key
        self._client = httpx.Client(timeout=timeout_sec)

    def infer(self, frame: np.ndarray, confidence: float) -> _HostedResult:
        ok, encoded = cv2.imencode(".jpg", frame)
        if not ok:
            raise ValueError(f"failed to encode frame for model {self._model_id}")

        encoded_frame = base64.b64encode(encoded.tobytes())
        endpoint_order = self._endpoint_order()
        last_error: Exception | None = None

        for attempt, endpoint_index in enumerate(endpoint_order, start=1):
            api_url = self._api_urls[endpoint_index]
            try:
                payload = self._post(api_url, encoded_frame, confidence)
                if endpoint_index != self._active_url_index:
                    logger.info(
                        "Roboflow hosted endpoint switched model=%s endpoint=%s",
                        self._model_id,
                        api_url,
                    )
                    self._active_url_index = endpoint_index
                return _parse_hosted_result(payload)
            except httpx.HTTPError as exc:
                last_error = exc
                if attempt == len(endpoint_order) or not _is_retryable_hosted_error(exc):
                    raise
                logger.warning(
                    "Roboflow hosted endpoint failed model=%s endpoint=%s reason=%s; trying fallback",
                    self._model_id,
                    api_url,
                    _hosted_error_reason(exc),
                )

        if last_error is not None:
            raise last_error
        raise RuntimeError(f"no Roboflow endpoint configured for model {self._model_id}")

    def _endpoint_order(self) -> list[int]:
        indexes = list(range(len(self._api_urls)))
        if self._active_url_index <= 0:
            return indexes
        return indexes[self._active_url_index:] + indexes[:self._active_url_index]

    def _post(
        self,
        api_url: str,
        encoded_frame: bytes,
        confidence: float,
    ) -> dict[str, object]:
        response = self._client.post(
            f"{api_url}/{self._model_id}",
            params={
                "api_key": self._api_key,
                "confidence": _confidence_percent(confidence),
                "format": "json",
            },
            content=encoded_frame,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict):
            return {}
        return payload


def _parse_hosted_result(payload: dict[str, object]) -> _HostedResult:
    raw_predictions = payload.get("predictions", [])
    if not isinstance(raw_predictions, list):
        return _HostedResult()

    predictions = [
        _HostedPrediction(
            class_name=str(item.get("class") or item.get("class_name") or ""),
            confidence=_float_or_zero(item.get("confidence")),
            x=_float_or_zero(item.get("x")),
            y=_float_or_zero(item.get("y")),
            width=_float_or_zero(item.get("width")),
            height=_float_or_zero(item.get("height")),
        )
        for item in raw_predictions
        if isinstance(item, dict)
    ]
    return _HostedResult(predictions=predictions)


def _confidence_percent(confidence: float) -> int:
    return max(0, min(100, int(round(confidence * 100))))


def _float_or_zero(value: object) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def _resolve_api_urls(api_url: str | None) -> list[str]:
    import os

    if api_url:
        raw_urls = [api_url]
    else:
        env_urls = os.getenv("ROBOFLOW_API_URLS", "")
        legacy_url = os.getenv("ROBOFLOW_API_URL", "")
        if env_urls.strip():
            raw_urls = env_urls.split(",")
        elif legacy_url.strip():
            raw_urls = [legacy_url]
        else:
            raw_urls = list(DEFAULT_ROBOFLOW_API_URLS)

    urls: list[str] = []
    seen: set[str] = set()
    for raw_url in raw_urls:
        url = raw_url.strip().rstrip("/")
        if url and url not in seen:
            urls.append(url)
            seen.add(url)
    return urls or list(DEFAULT_ROBOFLOW_API_URLS)


def _is_retryable_hosted_error(exc: httpx.HTTPError) -> bool:
    if isinstance(exc, httpx.HTTPStatusError):
        return exc.response.status_code in _RETRYABLE_STATUS_CODES
    return isinstance(exc, (httpx.TimeoutException, httpx.NetworkError, httpx.ProtocolError))


def _hosted_error_reason(exc: httpx.HTTPError) -> str:
    if isinstance(exc, httpx.HTTPStatusError):
        return f"HTTP {exc.response.status_code}"
    return exc.__class__.__name__


class BasketballDetector:
    """双模型篮球检测器。

    主模型全程跑 human/ball/rim；
    辅助模型仅在 ball+rim 同时出现时跑 shoot/made。
    """

    # 主模型类别映射 (human -> person 统一)
    PRIMARY_MAP = {"human": "person", "ball": "ball", "rim": "rim"}

    def __init__(
        self,
        api_key: str,
        primary_model: str = "basketball-xil7x/1",
        assist_model: str = "basketball-w2xcw/1",
        confidence: float = 0.3,
    ):
        logger.info("Loading primary model: %s", primary_model)
        self._primary = _RoboflowHostedModel(model_id=primary_model, api_key=api_key)

        logger.info("Loading assist model: %s", assist_model)
        self._assist = _RoboflowHostedModel(model_id=assist_model, api_key=api_key)

        self._confidence = confidence
        self._assist_calls = 0
        logger.info("Basketball detector ready (hosted dual-model).")

    def detect_frame(
        self,
        frame: np.ndarray,
        frame_idx: int = 0,
        confidence: float | None = None,
    ) -> FrameDetections:
        """对单帧做检测：主模型全跑，辅助模型按需。"""
        result = FrameDetections(frame_idx=frame_idx)
        infer_confidence = self._confidence if confidence is None else float(confidence)

        # 1. 主模型：human/ball/rim
        primary_out = self._primary.infer(frame, confidence=infer_confidence)
        if isinstance(primary_out, list):
            primary_out = primary_out[0]

        for pred in primary_out.predictions:
            det = self._to_detection(pred)
            mapped = self.PRIMARY_MAP.get(pred.class_name)
            if mapped == "person":
                result.persons.append(det)
            elif mapped == "ball":
                result.balls.append(det)
            elif mapped == "rim":
                result.rims.append(det)

        # 2. 辅助模型：仅当 ball+rim 同时出现才跑
        if result.has_ball and result.has_rim:
            self._run_assist(frame, result, infer_confidence)

        return result

    def _run_assist(
        self,
        frame: np.ndarray,
        result: FrameDetections,
        confidence: float | None = None,
    ) -> None:
        """辅助模型检测 shoot/made 信号。"""
        self._assist_calls += 1
        assist_confidence = self._confidence if confidence is None else float(confidence)
        assist_out = self._assist.infer(frame, confidence=assist_confidence)
        if isinstance(assist_out, list):
            assist_out = assist_out[0]

        for pred in assist_out.predictions:
            det = self._to_detection(pred)
            if pred.class_name == "shoot":
                result.shoots.append(det)
            elif pred.class_name == "made":
                result.mades.append(det)

    @property
    def assist_call_count(self) -> int:
        return self._assist_calls

    @staticmethod
    def _to_detection(pred) -> Detection:
        return Detection(
            class_name=pred.class_name,
            confidence=pred.confidence,
            x=pred.x, y=pred.y,
            width=pred.width, height=pred.height,
        )
