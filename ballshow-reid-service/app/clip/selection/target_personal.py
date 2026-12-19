from __future__ import annotations

import logging

from app.demo.scoring.scorer import ScoreEvent
from app.demo.scoring.target_highlights import filter_target_events, has_target_filter

logger = logging.getLogger(__name__)

_TRUTHY_VALUES = {"1", "true", "yes", "on"}


def is_personal_highlight_request(args) -> bool:
    explicit = getattr(args, "personal_highlight_only", None)
    return has_target_filter(args) or str(explicit).strip().lower() in _TRUTHY_VALUES


def filter_personal_highlight_events(
    events: list[ScoreEvent],
    args,
) -> list[ScoreEvent]:
    if not is_personal_highlight_request(args):
        return list(events)
    if not has_target_filter(args):
        return []

    filtered = filter_target_events(events, args)
    logger.info(
        "Personal highlight mode: input_events=%d filtered_events=%d target_player_id=%s target_img_id=%s",
        len(events),
        len(filtered),
        getattr(args, "target_player_id", None),
        getattr(args, "target_img_id", None),
    )
    return filtered


def allow_global_motion_fallback(args) -> bool:
    return not is_personal_highlight_request(args)
