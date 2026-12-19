from __future__ import annotations

from dataclasses import dataclass

from .play_area import PlayAreaFilter

@dataclass(frozen=True)
class DemoFilterConfig:
    min_box_area: float = 4500.0
    min_box_height_ratio: float = 0.12
    min_box_width_ratio: float = 0.025
    min_aspect_ratio: float = 0.22
    max_aspect_ratio: float = 1.05
    top_reject_ratio: float = 0.18
    upper_court_bottom_ratio: float = 0.52
    side_margin_ratio: float = 0.06
    side_reject_max_width_ratio: float = 0.08
    register_min_track_age: int = 3

class DemoFilter:
    def __init__(self, config: DemoFilterConfig | None = None):
        self.config = config or DemoFilterConfig()

    def keep_detection(
        self,
        det: object,
        frame_shape: tuple[int, int],
        play_area_filter: PlayAreaFilter | None = None,
    ) -> bool:
        frame_h, frame_w = frame_shape
        width = max(1.0, float(det.x2 - det.x1))
        height = max(1.0, float(det.y2 - det.y1))
        area = width * height
        aspect_ratio = width / height
        center_x = (float(det.x1) + float(det.x2)) / 2.0
        top = float(det.y1)
        bottom = float(det.y2)

        if area < self.config.min_box_area:
            return False
        if height < frame_h * self.config.min_box_height_ratio:
            return False
        if width < frame_w * self.config.min_box_width_ratio:
            return False
        if aspect_ratio < self.config.min_aspect_ratio:
            return False
        if aspect_ratio > self.config.max_aspect_ratio:
            return False
        if (
            top <= frame_h * self.config.top_reject_ratio
            and bottom <= frame_h * self.config.upper_court_bottom_ratio
        ):
            return False

        near_left = center_x <= frame_w * self.config.side_margin_ratio
        near_right = center_x >= frame_w * (1.0 - self.config.side_margin_ratio)
        if (
            near_left or near_right
        ) and width <= frame_w * self.config.side_reject_max_width_ratio:
            return False
        if play_area_filter is not None and not play_area_filter.contains_anchor(det, frame_shape):
            return False
        return True

    def keep_track(
        self,
        track: object,
        frame_shape: tuple[int, int],
        play_area_filter: PlayAreaFilter | None = None,
    ) -> bool:
        if track.age < self.config.register_min_track_age:
            return False
        return self.keep_detection(track, frame_shape, play_area_filter)

def build_demo_filter(args: object) -> DemoFilter:
    config = DemoFilterConfig(
        min_box_area=args.min_box_area,
        min_box_height_ratio=args.min_box_height_ratio,
        min_box_width_ratio=args.min_box_width_ratio,
        min_aspect_ratio=args.min_aspect_ratio,
        max_aspect_ratio=args.max_aspect_ratio,
        top_reject_ratio=args.top_reject_ratio,
        upper_court_bottom_ratio=args.upper_court_bottom_ratio,
        side_margin_ratio=args.side_margin_ratio,
        side_reject_max_width_ratio=args.side_reject_max_width_ratio,
        register_min_track_age=args.register_min_track_age,
    )
    return DemoFilter(config)
