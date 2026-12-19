from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from statistics import mean

_RESULT_PATTERN = re.compile(r"(?P<video>.+)_court_analysis_(?P<run_id>\d{8}_\d{6})\.json$")


@dataclass(frozen=True)
class EvaluationEntry:
    path: Path
    video_name: str
    run_id: str
    calibration_mode: str
    calibration_source: str
    calibration_fallback: bool
    visible_keypoint_count: int
    inlier_ratio: float
    reprojection_error: float | None
    calibration_frame_idx: int | None
    calibration_time_sec: float | None
    shot_count: int
    made_count: int
    shotmap_count: int
    player_count: int
    annotation_driven: bool


@dataclass(frozen=True)
class SourceCount:
    source: str
    count: int


@dataclass(frozen=True)
class EvaluationSummary:
    total_runs: int
    fallback_runs: int
    avg_visible_keypoint_count: float
    avg_inlier_ratio: float
    avg_reprojection_error: float | None
    source_counts: list[SourceCount]
    generated_at: str


@dataclass(frozen=True)
class _ResultRef:
    path: Path
    video_name: str
    run_id: str



def collect_evaluation_files(results_dir: Path, latest_only: bool = True) -> list[Path]:
    refs = [_parse_result_ref(path) for path in sorted(results_dir.glob("*_court_analysis_*.json"))]
    valid_refs = [ref for ref in refs if ref is not None]
    if not latest_only:
        return [ref.path for ref in valid_refs]

    latest_by_video: dict[str, _ResultRef] = {}
    for ref in valid_refs:
        current = latest_by_video.get(ref.video_name)
        if current is None or ref.run_id > current.run_id:
            latest_by_video[ref.video_name] = ref
    return [ref.path for ref in sorted(latest_by_video.values(), key=lambda item: item.video_name)]



def load_evaluation_entry(path: Path) -> EvaluationEntry:
    match = _RESULT_PATTERN.match(path.name)
    if match is None:
        raise ValueError(f"Invalid court analysis filename: {path.name}")

    payload = json.loads(path.read_text(encoding="utf-8"))
    stats = _require_object(payload, "stats", path)
    return EvaluationEntry(
        path=path,
        video_name=match.group("video"),
        run_id=match.group("run_id"),
        calibration_mode=_require_str(stats, "calibration_mode", path),
        calibration_source=_require_optional_str(stats, "calibration_source") or "unknown",
        calibration_fallback=_require_bool(stats, "calibration_fallback", path),
        visible_keypoint_count=_require_int(stats, "visible_keypoint_count", path),
        inlier_ratio=_require_float(stats, "inlier_ratio", path),
        reprojection_error=_require_optional_float(stats, "reprojection_error"),
        calibration_frame_idx=_require_optional_int(stats, "calibration_frame_idx"),
        calibration_time_sec=_require_optional_float(stats, "calibration_time_sec"),
        shot_count=_require_int(stats, "shot_count", path),
        made_count=_require_int(stats, "made_count", path),
        shotmap_count=_require_int(stats, "shotmap_count", path),
        player_count=_require_int(stats, "player_count", path),
        annotation_driven=_require_bool(stats, "annotation_driven", path),
    )



def load_evaluation_entries(paths: list[Path]) -> tuple[list[EvaluationEntry], list[str]]:
    entries: list[EvaluationEntry] = []
    skipped: list[str] = []
    for path in paths:
        try:
            entries.append(load_evaluation_entry(path))
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            skipped.append(f"{path.name}: {exc}")
    return entries, skipped



def aggregate_evaluations(entries: list[EvaluationEntry]) -> EvaluationSummary:
    source_map: dict[str, int] = {}
    for entry in entries:
        source_map[entry.calibration_source] = source_map.get(entry.calibration_source, 0) + 1

    reprojection_values = [entry.reprojection_error for entry in entries if entry.reprojection_error is not None]
    return EvaluationSummary(
        total_runs=len(entries),
        fallback_runs=sum(1 for entry in entries if entry.calibration_fallback),
        avg_visible_keypoint_count=mean([entry.visible_keypoint_count for entry in entries]) if entries else 0.0,
        avg_inlier_ratio=mean([entry.inlier_ratio for entry in entries]) if entries else 0.0,
        avg_reprojection_error=mean(reprojection_values) if reprojection_values else None,
        source_counts=[SourceCount(source=source, count=count) for source, count in sorted(source_map.items())],
        generated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    )



def render_markdown_report(entries: list[EvaluationEntry], summary: EvaluationSummary) -> str:
    lines = [
        "# Court 离线评估汇总",
        "",
        f"> 生成时间：{summary.generated_at}",
        "",
        "## 汇总指标",
        "",
        "| 指标 | 值 |",
        "| --- | --- |",
        f"| 总运行数 | {summary.total_runs} |",
        f"| fallback 运行数 | {summary.fallback_runs} |",
        f"| 平均可见关键点数 | {summary.avg_visible_keypoint_count:.2f} |",
        f"| 平均 inlier_ratio | {summary.avg_inlier_ratio:.4f} |",
        f"| 平均 reprojection_error | {_format_optional(summary.avg_reprojection_error, precision=4)} |",
        "",
        "## 标定来源分布",
        "",
        "| 标定来源 | 数量 |",
        "| --- | --- |",
    ]
    lines.extend([f"| {item.source} | {item.count} |" for item in summary.source_counts])
    lines.extend([
        "",
        "## 结果明细",
        "",
        "| 视频 | 标定来源 | fallback | 可见关键点 | inlier_ratio | reprojection_error | 标定帧 | 标定秒 | shot_count | made_count | shotmap_count | 注释驱动 | 结果文件 |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ])
    for entry in entries:
        lines.append(
            "| {video} | {source} | {fallback} | {visible} | {inlier:.4f} | {reproj} | {frame_idx} | {time_sec} | {shot_count} | {made_count} | {shotmap_count} | {annotation} | {file_name} |".format(
                video=entry.video_name,
                source=entry.calibration_source,
                fallback="true" if entry.calibration_fallback else "false",
                visible=entry.visible_keypoint_count,
                inlier=entry.inlier_ratio,
                reproj=_format_optional(entry.reprojection_error, precision=4),
                frame_idx=entry.calibration_frame_idx if entry.calibration_frame_idx is not None else "-",
                time_sec=_format_optional(entry.calibration_time_sec, precision=3),
                shot_count=entry.shot_count,
                made_count=entry.made_count,
                shotmap_count=entry.shotmap_count,
                annotation="true" if entry.annotation_driven else "false",
                file_name=entry.path.name,
            )
        )
    return "\n".join(lines) + "\n"



def build_csv_rows(entries: list[EvaluationEntry]) -> list[list[str]]:
    rows = [[
        "video_name",
        "run_id",
        "calibration_mode",
        "calibration_source",
        "calibration_fallback",
        "visible_keypoint_count",
        "inlier_ratio",
        "reprojection_error",
        "calibration_frame_idx",
        "calibration_time_sec",
        "shot_count",
        "made_count",
        "shotmap_count",
        "player_count",
        "annotation_driven",
        "result_file",
    ]]
    for entry in entries:
        rows.append([
            entry.video_name,
            entry.run_id,
            entry.calibration_mode,
            entry.calibration_source,
            "true" if entry.calibration_fallback else "false",
            str(entry.visible_keypoint_count),
            f"{entry.inlier_ratio:.6f}",
            _format_optional(entry.reprojection_error, precision=6),
            str(entry.calibration_frame_idx) if entry.calibration_frame_idx is not None else "",
            _format_optional(entry.calibration_time_sec, precision=6, empty=""),
            str(entry.shot_count),
            str(entry.made_count),
            str(entry.shotmap_count),
            str(entry.player_count),
            "true" if entry.annotation_driven else "false",
            entry.path.name,
        ])
    return rows



def _parse_result_ref(path: Path) -> _ResultRef | None:
    match = _RESULT_PATTERN.match(path.name)
    if match is None:
        return None
    return _ResultRef(path=path, video_name=match.group("video"), run_id=match.group("run_id"))



def _require_object(payload: object, key: str, path: Path) -> dict[str, object]:
    if not isinstance(payload, dict):
        raise ValueError(f"{path.name} is not a JSON object")
    value = payload.get(key)
    if not isinstance(value, dict):
        raise ValueError(f"{path.name} missing object field: {key}")
    return value



def _require_str(payload: dict[str, object], key: str, path: Path) -> str:
    value = payload.get(key)
    if not isinstance(value, str):
        raise ValueError(f"{path.name} missing string field: {key}")
    return value



def _require_optional_str(payload: dict[str, object], key: str) -> str | None:
    value = payload.get(key)
    return value if isinstance(value, str) else None



def _require_bool(payload: dict[str, object], key: str, path: Path) -> bool:
    value = payload.get(key)
    if not isinstance(value, bool):
        raise ValueError(f"{path.name} missing bool field: {key}")
    return value



def _require_int(payload: dict[str, object], key: str, path: Path) -> int:
    value = payload.get(key)
    if not isinstance(value, int):
        raise ValueError(f"{path.name} missing int field: {key}")
    return value



def _require_float(payload: dict[str, object], key: str, path: Path) -> float:
    value = payload.get(key)
    if not isinstance(value, (int, float)):
        raise ValueError(f"{path.name} missing float field: {key}")
    return float(value)



def _require_optional_int(payload: dict[str, object], key: str) -> int | None:
    value = payload.get(key)
    return value if isinstance(value, int) else None



def _require_optional_float(payload: dict[str, object], key: str) -> float | None:
    value = payload.get(key)
    return float(value) if isinstance(value, (int, float)) else None



def _format_optional(value: float | None, precision: int, empty: str = "-") -> str:
    if value is None:
        return empty
    return f"{value:.{precision}f}"