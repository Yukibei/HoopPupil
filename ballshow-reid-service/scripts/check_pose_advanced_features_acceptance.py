from __future__ import annotations

import json
import subprocess
import sys
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib import request

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.pose.video.advanced.governor import resolve_landing_vertical_window

MANIFEST_PATH = ROOT / "data" / "annotations" / "pose_advanced_samples_manifest.json"
TMP_DIR = ROOT / "tmp" / "pose_acceptance"
RAW_DIR = TMP_DIR / "raw"
REPORT_PATH = ROOT.parent / "discuss" / "2026-03-31-A联合视频分析高级特征-联调验收执行结果-v1.md"
API_URL = "http://localhost:8000/pose/analyze/video"


@dataclass(frozen=True)
class SampleRef:
    sample_id: str
    kind: str
    file_path: Path
    start_sec: float
    end_sec: float


@dataclass
class EvalResult:
    sample_id: str
    status: str
    source_file_name: str
    fails: list[str]
    warns: list[str]
    notes: list[str]
    features: dict[str, Any]


def load_manifest() -> dict[str, Any]:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def build_sample_refs(manifest: dict[str, Any]) -> list[SampleRef]:
    sample_map = {item["sample_id"]: item for item in manifest["samples"]}
    refs: list[SampleRef] = []
    for sample_id in [*manifest["formal_frozen_sample_ids"], *manifest["reference_sample_ids"]]:
        item = sample_map[sample_id]
        kind = str(item["sample_granularity"])
        if kind == "shot_clip":
            refs.append(SampleRef(sample_id, kind, ROOT / item["clip"]["path"].split("ballshow-reid-service/", 1)[1], 0.0, 0.0))
            continue
        if kind == "reference_range":
            clip_path = TMP_DIR / f"{sample_id}.mp4"
            source_path = ROOT / item["source_asset"]["path"].split("ballshow-reid-service/", 1)[1]
            cut_clip(source_path, clip_path, float(item["source_time_range"]["start_sec"]), float(item["source_time_range"]["end_sec"]))
            refs.append(
                SampleRef(
                    sample_id,
                    kind,
                    clip_path,
                    float(item["source_time_range"]["start_sec"]),
                    float(item["source_time_range"]["end_sec"]),
                )
            )
            continue
        refs.append(
            SampleRef(
                sample_id,
                kind,
                ROOT / item["source_asset"]["path"].split("ballshow-reid-service/", 1)[1],
                float(item["source_time_range"]["start_sec"]),
                float(item["source_time_range"]["end_sec"]),
            )
        )
    return refs


def cut_clip(source_path: Path, clip_path: Path, start_sec: float, end_sec: float) -> None:
    clip_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-ss",
            f"{start_sec:.3f}",
            "-to",
            f"{end_sec:.3f}",
            "-i",
            str(source_path),
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "18",
            "-preset",
            "fast",
            str(clip_path),
        ],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )


def call_api(file_path: Path) -> dict[str, Any]:
    boundary = f"----Codex{uuid.uuid4().hex}"
    body = build_multipart(boundary, file_path)
    req = request.Request(API_URL, data=body, method="POST")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    with request.urlopen(req, timeout=300) as resp:
        return json.loads(resp.read().decode("utf-8"))


def build_multipart(boundary: str, file_path: Path) -> bytes:
    crlf = b"\r\n"
    header = [
        f"--{boundary}".encode("utf-8"),
        f'Content-Disposition: form-data; name="file"; filename="{file_path.name}"'.encode("utf-8"),
        b"Content-Type: video/mp4",
        b"",
    ]
    return crlf.join(header) + crlf + file_path.read_bytes() + crlf + f"--{boundary}--".encode("utf-8") + crlf


def contains_any(text: str, words: list[str]) -> bool:
    return any(word in text for word in words)


def check(cond: bool, message: str, bucket: list[str]) -> None:
    if not cond:
        bucket.append(message)


def zone_vertical_window(zone: str) -> str:
    if ":" in zone:
        return zone.split(":", 1)[1]
    return zone


def check_landing_semantics(ld: dict[str, Any], fails: list[str]) -> None:
    if ld.get("available") is not True:
        return
    expected_window = resolve_landing_vertical_window(float(ld.get("vertical_offset", 0.0)))
    actual_window = zone_vertical_window(str(ld.get("zone") or ""))
    check(actual_window == expected_window, f"landing_direction.zone 与 vertical_offset 语义不一致: expected={expected_window}, actual={actual_window}", fails)
    direction = str(ld.get("direction") or "")
    if direction in {"short", "left_short", "right_short"}:
        check(expected_window == "short_window", "landing_direction.direction=short* 时 vertical_offset 必须落在 short_window 口径", fails)
    if direction in {"long", "left_long", "right_long"}:
        check(expected_window == "long_window", "landing_direction.direction=long* 时 vertical_offset 必须落在 long_window 口径", fails)


def evaluate(sample_id: str, payload: dict[str, Any]) -> EvalResult:
    features = payload.get("advanced_features") or {}
    tc = features.get("trajectory_curvature") or {}
    rd = features.get("rim_distance_series") or {}
    ld = features.get("landing_direction") or {}
    fails: list[str] = []
    warns: list[str] = []
    notes: list[str] = []
    source_file_name = str(payload.get("source_file_name") or "")
    check(bool(source_file_name), "缺少 source_file_name", fails)
    if sample_id == "简单2":
        check(tc.get("available") is True, "trajectory_curvature 必须 available=true", fails)
        check(tc.get("level") in {"medium", "high"}, "trajectory_curvature.level 必须为 medium/high", fails)
        check(rd.get("available") is True, "rim_distance_series 必须 available=true", fails)
        check(rd.get("trend") == "approaching", "rim_distance_series.trend 必须为 approaching", fails)
        check(ld.get("available") is True, "landing_direction 必须 available=true", fails)
        check(ld.get("direction") in {"center", "left_long", "right_long"}, "landing_direction.direction 不在允许集合", fails)
        check(not contains_any(str(tc.get("summary", "")), ["平直外送", "更像传球", "离筐外送"]), "trajectory_curvature.summary 出现禁用语义", fails)
    elif sample_id == "困难2":
        check(tc.get("available") is True, "trajectory_curvature 必须 available=true", fails)
        check(tc.get("level") in {"medium", "high"}, "trajectory_curvature.level 必须为 medium/high", fails)
        check(rd.get("available") is True, "rim_distance_series 必须 available=true", fails)
        check(rd.get("trend") in {"approaching", "mixed"}, "rim_distance_series.trend 必须为 approaching/mixed", fails)
        if ld.get("available") is True:
            check(float(ld.get("confidence", 0.0)) <= 0.55, "landing_direction 可用时 confidence 不能超过 0.55", fails)
        else:
            check(contains_any(str(ld.get("reason", "")), ["近筐拥挤", "终结段遮挡", "落点不稳定"]), "landing_direction 降级原因不符合口径", fails)
    elif sample_id == "困难4":
        unavailable_count = sum(1 for feature in [tc, rd, ld] if feature.get("available") is False)
        check(unavailable_count >= 1, "困难4 至少 1 个高级特征必须降级", fails)
        check(ld.get("available") is False, "困难4 landing_direction 必须降级", fails)
        check(contains_any(str(ld.get("reason", "")), ["遮挡", "终结段丢失", "多人干扰", "犯规干扰"]), "困难4 landing_direction 降级原因不符合口径", fails)
        check(not (rd.get("trend") == "approaching" and float(rd.get("confidence", 0.0)) >= 0.65), "困难4 不得高置信度输出 approaching", fails)
    elif sample_id == "反例2":
        check(tc.get("available") is True, "trajectory_curvature 必须 available=true", fails)
        check(tc.get("level") in {"low", "medium"}, "trajectory_curvature.level 必须为 low/medium", fails)
        check(rd.get("available") is True, "rim_distance_series 必须 available=true", fails)
        check(rd.get("trend") in {"mixed", "stable", "leaving"}, "rim_distance_series.trend 不在允许集合", fails)
        if ld.get("available") is True:
            check(ld.get("direction") not in {"center", "unknown"}, "landing_direction 可用时不得为 center/unknown", fails)
        else:
            check(contains_any(str(ld.get("reason", "")), ["终结点缺失", "落点追踪失败", "球体丢失"]), "landing_direction 降级原因不符合口径", fails)
    elif sample_id == "V2-L01":
        check(tc.get("available") is True, "V2-L01 trajectory_curvature 必须 available=true", fails)
        check(rd.get("available") is True, "V2-L01 rim_distance_series 必须 available=true", fails)
        check(ld.get("available") is True, "V2-L01 landing_direction 必须 available=true", fails)
        check(str(ld.get("direction")) in {"left", "left_short", "left_long"}, "V2-L01 direction 必须落在 left*", fails)
        check(float(ld.get("horizontal_offset", 0.0)) <= -0.08, "V2-L01 horizontal_offset 必须 <= -0.08", fails)
        check("偏左" in str(ld.get("summary", "")), "V2-L01 summary 必须出现偏左语义", fails)
    elif sample_id == "V2-R01":
        check(tc.get("available") is True, "V2-R01 trajectory_curvature 必须 available=true", fails)
        check(rd.get("available") is True, "V2-R01 rim_distance_series 必须 available=true", fails)
        check(ld.get("available") is True, "V2-R01 landing_direction 必须 available=true", fails)
        check(str(ld.get("direction")) in {"right", "right_short", "right_long"}, "V2-R01 direction 必须落在 right*", fails)
        check(float(ld.get("horizontal_offset", 0.0)) >= 0.08, "V2-R01 horizontal_offset 必须 >= 0.08", fails)
        check("偏右" in str(ld.get("summary", "")), "V2-R01 summary 必须出现偏右语义", fails)
    elif sample_id == "V1-U01":
        check(ld.get("available") is False, "V1-U01 landing_direction 必须降级", fails)
        check(float(ld.get("confidence", 1.0)) == 0.0, "V1-U01 landing_direction.confidence 必须为 0", fails)
        check(contains_any(str(ld.get("reason", "")), ["方向不稳定", "终结段不可见", "落点追踪失败", "遮挡"]), "V1-U01 landing_direction 降级原因不符合口径", fails)
        check(not (rd.get("trend") == "approaching" and float(rd.get("confidence", 0.0)) >= 0.55), "V1-U01 不得高置信度输出 approaching", fails)
    if tc.get("available") is False and float(tc.get("confidence", 1.0)) != 0.0:
        fails.append("trajectory_curvature 降级时 confidence 必须为 0")
    if rd.get("available") is False and float(rd.get("confidence", 1.0)) != 0.0:
        fails.append("rim_distance_series 降级时 confidence 必须为 0")
    if ld.get("available") is False and float(ld.get("confidence", 1.0)) != 0.0:
        fails.append("landing_direction 降级时 confidence 必须为 0")
    check_landing_semantics(ld, fails)
    for name, feature in {"trajectory_curvature": tc, "rim_distance_series": rd, "landing_direction": ld}.items():
        if feature.get("available") is True and not str(feature.get("summary", "")):
            fails.append(f"{name} available=true 时 summary 不能为空")
        if feature.get("available") is False and not str(feature.get("reason", "")):
            fails.append(f"{name} available=false 时 reason 不能为空")
    if sample_id in {"困难2", "反例2", "V1-U01"}:
        warns.append("该样例允许部分低置信或降级，需结合人工复核判断 should 项")
    status = "fail" if fails else ("warn" if warns else "pass")
    notes.append(f"joint_evidence.final_action={payload.get('joint_evidence', {}).get('final_action', '')}")
    return EvalResult(sample_id, status, source_file_name, fails, warns, notes, features)


def write_report(results: list[EvalResult]) -> None:
    lines = [
        "# A 联合视频分析高级特征联调验收执行结果 v1",
        "",
        f"- 事实源：`{MANIFEST_PATH.relative_to(ROOT.parent).as_posix()}`",
        f"- 执行接口：`{API_URL}`",
        f"- 正式样例数：`6`",
        f"- 参考样例数：`1`",
        "",
        "## 1. 总表",
        "",
        "| 样例 | 结果 | source_file_name | 备注 |",
        "| --- | --- | --- | --- |",
    ]
    for item in results:
        brief = item.fails[0] if item.fails else (item.warns[0] if item.warns else "通过")
        lines.append(f"| `{item.sample_id}` | `{item.status}` | `{item.source_file_name}` | {brief} |")
    for item in results:
        lines.extend(["", f"## 2.{results.index(item) + 1} {item.sample_id}", ""])
        lines.append(f"- 结果：`{item.status}`")
        lines.append(f"- source_file_name：`{item.source_file_name}`")
        lines.append(f"- trajectory_curvature：`{json.dumps(item.features.get('trajectory_curvature', {}), ensure_ascii=False)}`")
        lines.append(f"- rim_distance_series：`{json.dumps(item.features.get('rim_distance_series', {}), ensure_ascii=False)}`")
        lines.append(f"- landing_direction：`{json.dumps(item.features.get('landing_direction', {}), ensure_ascii=False)}`")
        if item.fails:
            lines.append("- fail:")
            lines.extend([f"  - {msg}" for msg in item.fails])
        if item.warns:
            lines.append("- warn:")
            lines.extend([f"  - {msg}" for msg in item.warns])
        if item.notes:
            lines.append("- notes:")
            lines.extend([f"  - {msg}" for msg in item.notes])
    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest()
    results: list[EvalResult] = []
    for ref in build_sample_refs(manifest):
        payload = call_api(ref.file_path)
        (RAW_DIR / f"{ref.sample_id}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        results.append(evaluate(ref.sample_id, payload))
    write_report(results)
    print(f"report={REPORT_PATH}")
    for item in results:
        print(f"{item.sample_id}: {item.status}")


if __name__ == "__main__":
    main()
