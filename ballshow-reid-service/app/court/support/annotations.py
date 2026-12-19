from __future__ import annotations

import csv
import io
from dataclasses import dataclass

_ALLOWED_SHOT_TYPES = {"2pt", "3pt", "free_throw"}
_REPLACEMENT_CHAR = "\ufffd"
_SUSPECT_MOJIBAKE_MARKERS = ("\u951f\u65a4\u62f7", "\u00ef\u00bf\u00bd", "\ufffd\ufffd\ufffd")


@dataclass(frozen=True)
class ShotAnnotation:
    video: str
    shot_id: str
    release_time_sec: float
    release_frame_idx: int
    made: bool
    shot_type: str
    notes: str = ""

    @property
    def include_in_shotmap(self) -> bool:
        return self.shot_type != "free_throw" and "回放" not in self.notes


def load_shot_annotations_csv(content: bytes) -> list[ShotAnnotation]:
    text = _decode_csv_content(content)
    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)
    if not rows:
        raise ValueError("标注 CSV 为空。")

    annotations: list[ShotAnnotation] = []
    for index, row in enumerate(rows, start=2):
        video = _require_value(row, "video", index)
        shot_id = _require_value(row, "shot_id", index)
        release_time_sec = _parse_float(row.get("release_time_sec"), "release_time_sec", index)
        release_frame_idx = _parse_int(row.get("release_frame_idx"), "release_frame_idx", index)
        made = _parse_bool(row.get("made"), index)
        shot_type = _normalize_shot_type(row.get("shot_type"), index)
        notes = _sanitize_optional_text(row.get("notes"))
        annotations.append(
            ShotAnnotation(
                video=video,
                shot_id=shot_id,
                release_time_sec=release_time_sec,
                release_frame_idx=release_frame_idx,
                made=made,
                shot_type=shot_type,
                notes=notes,
            )
        )
    return sorted(annotations, key=lambda item: item.release_frame_idx)


def _decode_csv_content(content: bytes) -> str:
    for encoding in ("utf-8-sig", "gb18030", "utf-8"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("utf-8-sig", errors="replace")


def _require_value(row: dict[str, str | None], field: str, line_no: int) -> str:
    value = _sanitize_required_text(row.get(field))
    if not value:
        raise ValueError(f"标注 CSV 第 {line_no} 行缺少字段 {field}。")
    return value


def _parse_float(value: str | None, field: str, line_no: int) -> float:
    text = _sanitize_required_text(value)
    if not text:
        raise ValueError(f"标注 CSV 第 {line_no} 行缺少字段 {field}。")
    try:
        return float(text)
    except ValueError as exc:
        raise ValueError(f"标注 CSV 第 {line_no} 行字段 {field} 不是数字: {text}") from exc


def _parse_int(value: str | None, field: str, line_no: int) -> int:
    text = _sanitize_required_text(value)
    if not text:
        raise ValueError(f"标注 CSV 第 {line_no} 行缺少字段 {field}。")
    try:
        return int(text)
    except ValueError as exc:
        raise ValueError(f"标注 CSV 第 {line_no} 行字段 {field} 不是整数: {text}") from exc


def _parse_bool(value: str | None, line_no: int) -> bool:
    text = _sanitize_required_text(value).lower()
    if text in {"1", "true"}:
        return True
    if text in {"0", "false"}:
        return False
    raise ValueError(f"标注 CSV 第 {line_no} 行字段 made 只能是 0/1/true/false。")


def _normalize_shot_type(value: str | None, line_no: int) -> str:
    text = _sanitize_required_text(value)
    if text not in _ALLOWED_SHOT_TYPES:
        raise ValueError(
            f"标注 CSV 第 {line_no} 行字段 shot_type 非法: {text}，只允许 {sorted(_ALLOWED_SHOT_TYPES)}"
        )
    return text


def _sanitize_required_text(value: str | None) -> str:
    return _basic_cleanup(value)


def _sanitize_optional_text(value: str | None) -> str:
    raw_text = (value or "").strip()
    if _REPLACEMENT_CHAR in raw_text or any(marker in raw_text for marker in _SUSPECT_MOJIBAKE_MARKERS):
        return ""
    return _basic_cleanup(raw_text)


def _basic_cleanup(value: str | None) -> str:
    text = (value or "").replace(_REPLACEMENT_CHAR, "").strip()
    return " ".join(text.split())
