from __future__ import annotations

import cv2
import numpy as np

from app.classifier.predictor import PlayerClassifier
from app.demo.pipeline import ReIDExtractor, crop_person
from app.demo.person_registry import PersonRegistry


def build_player_classifier(args) -> PlayerClassifier | None:
    if not args.classifier_weight:
        return None
    return PlayerClassifier(weight_path=args.classifier_weight, threshold=args.classifier_threshold)


def resolve_identity_lookup(args):
    identity_resolver = getattr(args, "identity_resolver", None)
    return identity_resolver.resolve if identity_resolver is not None else None


def update_registry(
    args,
    tracks: list,
    registry: PersonRegistry,
    reid: ReIDExtractor,
    demo_filter: object,
    play_area_filter: object,
    frame_shape: tuple[int, int],
    frame_rgb: np.ndarray,
    player_classifier: PlayerClassifier | None,
    profiler,
    frame_idx: int,
) -> None:
    for track in tracks:
        if track.track_id in registry.track_to_person and not (frame_idx % args.reid_interval == 0 and track.age <= 3):
            continue
        if not demo_filter.keep_track(track, frame_shape, play_area_filter):
            continue
        crop = crop_person(frame_rgb, track.x1, track.y1, track.x2, track.y2)
        if crop.size[0] < args.min_crop_width or crop.size[1] < args.min_crop_height:
            continue
        if player_classifier is not None:
            crop_bgr = cv2.cvtColor(np.array(crop), cv2.COLOR_RGB2BGR)
            if not player_classifier.is_player(crop_bgr):
                continue
        profiler.start("reid_extract")
        feat = reid.extract(crop)
        profiler.stop("reid_extract")
        person_id, _ = registry.update(track.track_id, feat, frame_idx)
        identity_resolver = getattr(args, "identity_resolver", None)
        if identity_resolver is not None:
            identity_resolver.observe(person_id, feat, frame_idx)
