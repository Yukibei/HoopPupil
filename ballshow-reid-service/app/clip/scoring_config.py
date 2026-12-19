from __future__ import annotations

DEFAULT_SCORING_OPTIONS = dict(
    rf_primary_model="basketball-xil7x/1",
    rf_assist_model="basketball-w2xcw/1",
    rf_confidence=0.3,
    made_conf_high=0.40,
    made_conf_med=0.25,
    match_threshold=0.74,
    detect_interval=1,
    reid_interval=5,
    min_crop_width=40,
    min_crop_height=60,
    min_box_area=4500.0,
    min_box_height_ratio=0.08,
    min_box_width_ratio=0.02,
    min_aspect_ratio=0.22,
    max_aspect_ratio=1.05,
    top_reject_ratio=0.10,
    upper_court_bottom_ratio=0.40,
    side_margin_ratio=0.04,
    side_reject_max_width_ratio=0.08,
    register_min_track_age=3,
    disable_play_area_filter=False,
    play_area_update_interval=15,
    play_area_resize_width=320,
    play_area_sample_start_ratio=0.55,
    classifier_weight=None,
    classifier_threshold=0.5,
    pad_before=6.0,
    pad_after=3.0,
    reid_repo="../TransReID-master_clean",
    reid_config="../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml",
    reid_checkpoint="../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth",
)


def build_phase2_params(source: dict[str, object]) -> dict[str, object]:
    params = dict(DEFAULT_SCORING_OPTIONS)
    params["log_dir"] = "logs/scoring"
    for key, default in list(params.items()):
        params[key] = source.get(key, default) if source.get(key) is not None else default
    return params


def optional_int(value: object) -> int | None:
    if value in (None, "", 0, "0"):
        return None
    return int(value)


def optional_str(value: object) -> str | None:
    if value is None:
        return None
    normalized = str(value).strip()
    return normalized or None


def as_bool(value: object) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return bool(value)
