from __future__ import annotations

from collections.abc import Mapping, Sequence

_MOJIBAKE_MARKERS = (
    "锛",
    "鏈",
    "鍔",
    "鐞",
    "浼",
    "鎶",
    "闃",
    "瑙",
    "璺",
    "绔",
    "鏍",
    "鍏",
    "鍙",
    "鍑",
    "鍘",
    "楂",
    "浣",
    "鏃",
    "鍓",
    "鏉",
    "鑲",
    "鑶",
    "鑵",
    "鈥",
    "�",
)


def fix_mojibake_text(value: str) -> str:
    if not value:
        return value
    if _mojibake_score(value) <= 0:
        return value

    try:
        converted = value.encode("gbk").decode("utf-8")
    except UnicodeError:
        return value

    return converted if _mojibake_score(converted) < _mojibake_score(value) else value


def normalize_payload_texts(payload):
    if isinstance(payload, str):
        return fix_mojibake_text(payload)
    if isinstance(payload, Mapping):
        return {key: normalize_payload_texts(value) for key, value in payload.items()}
    if isinstance(payload, Sequence) and not isinstance(payload, (bytes, bytearray)):
        return [normalize_payload_texts(item) for item in payload]
    return payload


def _mojibake_score(value: str) -> int:
    return sum(value.count(marker) for marker in _MOJIBAKE_MARKERS)
