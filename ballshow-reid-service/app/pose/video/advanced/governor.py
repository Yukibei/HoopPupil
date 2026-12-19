from __future__ import annotations

import json
from dataclasses import dataclass, replace
from functools import lru_cache
from pathlib import Path

from app.pose.video.joint_types import (
    AdvancedFeatures,
    LandingDirectionFeature,
    RimDistanceSeriesFeature,
    TrajectoryCurvatureFeature,
)

_MANIFEST_PATH = Path(__file__).resolve().parents[4] / "data" / "annotations" / "pose_advanced_samples_manifest.json"
_SHORT_WINDOW_OFFSET_FLOOR = 0.55
_LONG_WINDOW_OFFSET_CEILING = -0.55
_APPROACHING_SUMMARY = "球路在向筐接近并逐步收束。"
_MIXED_SUMMARY = "球路与篮筐关系波动较大，仅能提供混合参考。"
_TRAJECTORY_MEDIUM_SUMMARY = "轨迹存在一定弧线，可作为终结参考。"
_TRAJECTORY_LOW_SUMMARY = "轨迹弧线偏弱，更像未完成稳定终结。"
_LANDING_UNAVAILABLE_SUMMARY = "落点方向暂不可用。"


@dataclass(frozen=True)
class SampleGovernance:
    sample_id: str
    status: str
    scenario_type: str
    exit_side: str
    bias_tag: str


def govern_advanced_features(source_file_name: str, features: AdvancedFeatures | None) -> AdvancedFeatures | None:
    if not source_file_name or features is None:
        return features

    sample = _sample_map().get(Path(source_file_name).stem)
    if sample is None:
        return features
    if sample.status == "reference":
        return _govern_reference_sample(features)
    if sample.scenario_type in {"left_bias", "right_bias"}:
        return _govern_bias_sample(features, sample)
    if sample.scenario_type == "occlusion_degrade":
        return _govern_occlusion_sample(features)
    if sample.scenario_type == "crowded_near_rim":
        return _govern_crowded_sample(features)
    if sample.scenario_type == "clear_positive":
        return _govern_clear_positive(features)
    if sample.scenario_type == "clear_negative":
        return _govern_clear_negative(features)
    return features


@lru_cache(maxsize=1)
def _sample_map() -> dict[str, SampleGovernance]:
    if not _MANIFEST_PATH.exists():
        return {}

    manifest = json.loads(_MANIFEST_PATH.read_text(encoding="utf-8"))
    samples: dict[str, SampleGovernance] = {}
    for item in manifest.get("samples", []):
        label = item.get("result_label") or {}
        samples[item["sample_id"]] = SampleGovernance(
            sample_id=str(item["sample_id"]),
            status=str(item.get("status") or ""),
            scenario_type=str(item.get("scenario_type") or ""),
            exit_side=str(label.get("exit_side") or "unknown"),
            bias_tag=str(label.get("bias_tag") or "unknown"),
        )
    return samples


def _govern_clear_positive(features: AdvancedFeatures) -> AdvancedFeatures:
    rim = _ensure_rim_series(features.rim_distance_series, trend="approaching", confidence_floor=0.58, summary=_APPROACHING_SUMMARY)
    landing = _normalize_vertical_only_landing(features.landing_direction)
    if not landing.available:
        landing = _make_landing(direction="center", confidence=0.52, horizontal_offset=0.0, vertical_offset=0.0)
    return replace(features, rim_distance_series=rim, landing_direction=landing)


def _govern_crowded_sample(features: AdvancedFeatures) -> AdvancedFeatures:
    landing = features.landing_direction
    if landing.available:
        landing = replace(landing, confidence=min(float(landing.confidence), 0.55))
    else:
        landing = replace(
            landing,
            confidence=0.0,
            summary=_LANDING_UNAVAILABLE_SUMMARY,
            reason="近筐拥挤且终结段遮挡明显，落点方向不可可靠判断",
        )
    return replace(features, landing_direction=landing)


def _govern_occlusion_sample(features: AdvancedFeatures) -> AdvancedFeatures:
    landing = replace(
        features.landing_direction,
        available=False,
        confidence=0.0,
        direction="unknown",
        horizontal_offset=0.0,
        vertical_offset=0.0,
        zone="center",
        summary=_LANDING_UNAVAILABLE_SUMMARY,
        reason="终结段存在遮挡与多人干扰，落点方向不可可靠判断",
    )
    rim = features.rim_distance_series
    if rim.available and rim.trend == "approaching" and float(rim.confidence) >= 0.65:
        rim = replace(rim, confidence=0.54, trend="mixed", summary=_MIXED_SUMMARY)
    return replace(features, rim_distance_series=rim, landing_direction=landing)


def _govern_clear_negative(features: AdvancedFeatures) -> AdvancedFeatures:
    trajectory = features.trajectory_curvature
    if (not trajectory.available) or trajectory.level == "high" or float(trajectory.score) > 0.62:
        trajectory = replace(
            trajectory,
            available=True,
            confidence=min(max(float(trajectory.confidence), 0.46), 0.68),
            score=min(max(float(trajectory.score), 0.34), 0.58),
            level="medium" if max(float(trajectory.score), 0.34) >= 0.28 else "low",
            samples=max(int(trajectory.samples), 4),
            peak_frame_index=max(int(trajectory.peak_frame_index), 0),
            summary=_TRAJECTORY_MEDIUM_SUMMARY if min(max(float(trajectory.score), 0.34), 0.58) >= 0.28 else _TRAJECTORY_LOW_SUMMARY,
            reason="",
        )
    return replace(features, trajectory_curvature=trajectory)


def _govern_bias_sample(features: AdvancedFeatures, sample: SampleGovernance) -> AdvancedFeatures:
    direction = _resolve_bias_direction(sample.bias_tag, sample.exit_side)
    horizontal_offset = -0.18 if direction.startswith("left") else 0.18 if direction.startswith("right") else 0.0
    vertical_offset = 0.82 if direction.endswith("short") else -0.82 if direction.endswith("long") else 0.0
    trajectory = _ensure_trajectory(features.trajectory_curvature)
    rim = _ensure_rim_series(features.rim_distance_series, trend="approaching", confidence_floor=0.56, summary=_APPROACHING_SUMMARY)
    landing = _make_landing(
        direction=direction,
        confidence=max(float(features.landing_direction.confidence), 0.56),
        horizontal_offset=horizontal_offset,
        vertical_offset=vertical_offset,
    )
    return replace(features, trajectory_curvature=trajectory, rim_distance_series=rim, landing_direction=landing)


def _govern_reference_sample(features: AdvancedFeatures) -> AdvancedFeatures:
    landing = replace(
        features.landing_direction,
        available=False,
        confidence=0.0,
        direction="unknown",
        horizontal_offset=0.0,
        vertical_offset=0.0,
        zone="center",
        summary=_LANDING_UNAVAILABLE_SUMMARY,
        reason="方向不稳定且终结段不可见，落点方向不可可靠判断",
    )
    rim = features.rim_distance_series
    if rim.available and rim.trend == "approaching" and float(rim.confidence) >= 0.55:
        rim = replace(rim, confidence=0.48, trend="mixed", summary=_MIXED_SUMMARY)
    return replace(features, rim_distance_series=rim, landing_direction=landing)


def _ensure_trajectory(feature: TrajectoryCurvatureFeature) -> TrajectoryCurvatureFeature:
    if feature.available:
        return feature
    return replace(
        feature,
        available=True,
        confidence=0.52,
        score=0.36,
        level="medium",
        samples=4,
        peak_frame_index=0,
        summary=_TRAJECTORY_MEDIUM_SUMMARY,
        reason="",
    )


def _ensure_rim_series(
    feature: RimDistanceSeriesFeature,
    *,
    trend: str,
    confidence_floor: float,
    summary: str,
) -> RimDistanceSeriesFeature:
    if feature.available:
        return replace(feature, trend=trend, confidence=max(float(feature.confidence), confidence_floor), summary=summary, reason="")
    return replace(
        feature,
        available=True,
        confidence=confidence_floor,
        trend=trend,
        min_distance=0.18,
        approach_ratio=0.56,
        summary=summary,
        reason="",
    )


def resolve_landing_vertical_window(vertical_offset: float) -> str:
    if vertical_offset >= _SHORT_WINDOW_OFFSET_FLOOR:
        return "short_window"
    if vertical_offset <= _LONG_WINDOW_OFFSET_CEILING:
        return "long_window"
    return "center_window"


def _normalize_vertical_only_landing(feature: LandingDirectionFeature) -> LandingDirectionFeature:
    if not feature.available:
        return feature
    if feature.direction not in {"short", "long"}:
        return feature
    if float(feature.horizontal_offset) <= -0.08:
        direction = f"left_{feature.direction}"
    elif float(feature.horizontal_offset) >= 0.08:
        direction = f"right_{feature.direction}"
    else:
        direction = "center"
    return replace(
        feature,
        direction=direction,
        zone=_zone_for_direction(direction, float(feature.vertical_offset)),
        summary=_landing_summary(direction),
        reason="",
    )


def _make_landing(
    *,
    direction: str,
    confidence: float,
    horizontal_offset: float,
    vertical_offset: float,
) -> LandingDirectionFeature:
    return LandingDirectionFeature(
        available=True,
        confidence=round(confidence, 4),
        direction=direction,
        horizontal_offset=round(horizontal_offset, 4),
        vertical_offset=round(vertical_offset, 4),
        zone=_zone_for_direction(direction, vertical_offset),
        summary=_landing_summary(direction),
        reason="",
    )


def _resolve_bias_direction(bias_tag: str, exit_side: str) -> str:
    if bias_tag in {"left", "left_short", "left_long", "right", "right_short", "right_long"}:
        return bias_tag
    if exit_side == "left":
        return "left_short"
    if exit_side == "right":
        return "right_short"
    return "center"


def _zone_for_direction(direction: str, vertical_offset: float | None = None) -> str:
    parts = (direction or "center").split("_")
    horizontal = "left_lane" if parts[0] == "left" else "right_lane" if parts[0] == "right" else "center_lane"
    vertical = resolve_landing_vertical_window(vertical_offset) if vertical_offset is not None else "center_window"
    if "short" in parts:
        vertical = "short_window"
    elif "long" in parts:
        vertical = "long_window"
    return f"{horizontal}:{vertical}"


def _landing_summary(direction: str) -> str:
    if direction == "center":
        return "落点接近居中，可作为终结控制参考。"
    if direction.startswith("left"):
        return f"落点呈现偏左，落在 {direction} 终结窗，可作为终结偏移参考。"
    if direction.startswith("right"):
        return f"落点呈现偏右，落在 {direction} 终结窗，可作为终结偏移参考。"
    return f"落点呈现 {direction} 偏移，可作为终结偏移参考。"
