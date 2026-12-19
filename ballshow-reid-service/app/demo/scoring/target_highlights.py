from __future__ import annotations

import logging
from app.demo.scoring.scorer import ScoreEvent

def has_target_filter(args) -> bool:
    return bool(
        getattr(args, "target_player_id", None)
        or getattr(args, "target_img_id", None)
        or getattr(args, "person_id", None) is not None
    )


def filter_target_events(events: list[ScoreEvent], args) -> list[ScoreEvent]:
    filtered = list(events)
    person_id = _optional_int(getattr(args, "person_id", None))
    if person_id is not None:
        filtered = [event for event in filtered if event.person_id == person_id]

    target_player_id = _optional_int(getattr(args, "target_player_id", None))
    target_img_id = _optional_str(getattr(args, "target_img_id", None))
    if target_player_id is None and not target_img_id:
        return filtered

    return [
        event for event in filtered
        if _matches_target_identity(event, target_player_id, target_img_id)
    ]


def _matches_target_identity(
    event: ScoreEvent,
    target_player_id: int | None,
    target_img_id: str | None,
) -> bool:
    if target_player_id is not None and event.gallery_player_id is not None:
        return event.gallery_player_id == target_player_id
    return bool(target_img_id and event.gallery_img_id == target_img_id)


def log_event_summary(scoring, logger_instance: logging.Logger) -> None:
    highlights = scoring.highlight_events
    audits = scoring.audit_events
    logger_instance.info("All Events: total=%d highlight=%d audit=%d", len(scoring.events), len(highlights), len(audits))
    for idx, event in enumerate(scoring.events, 1):
        pid = f"P{event.person_id}" if event.person_id else "?"
        logger_instance.info(
            "%s%02d time=%.1fs person=%s conf=%.2f level=%s trigger=%s",
            "*" if event.is_highlight_worthy else " ",
            idx,
            event.time_sec,
            pid,
            event.confidence,
            event.level.value,
            event.trigger,
        )


def _optional_int(value: object) -> int | None:
    if value in (None, "", 0, "0"):
        return None
    return int(value)


def _optional_str(value: object) -> str | None:
    if value is None:
        return None
    normalized = str(value).strip()
    return normalized or None
