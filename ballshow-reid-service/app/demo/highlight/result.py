from __future__ import annotations

from dataclasses import dataclass, field

from PIL import Image

from app.demo.person_registry import ReIDEvent


@dataclass
class PersonAppearance:
    person_id: int
    intervals: list[tuple[int, int]] = field(default_factory=list)
    first_crop: Image.Image | None = None


@dataclass
class PipelineResult:
    total_frames: int
    fps: float
    persons: dict[int, PersonAppearance] = field(default_factory=dict)
    recovery_events: list[ReIDEvent] = field(default_factory=list)
    stats: dict[str, int] = field(default_factory=dict)



def merge_frame_set_to_intervals(
    frames: list[int],
    gap_tolerance: int = 30,
) -> list[tuple[int, int]]:
    if not frames:
        return []
    sorted_frames = sorted(frames)
    intervals: list[tuple[int, int]] = []
    start = sorted_frames[0]
    end = sorted_frames[0]
    for frame_idx in sorted_frames[1:]:
        if frame_idx - end <= gap_tolerance:
            end = frame_idx
            continue
        intervals.append((start, end))
        start = frame_idx
        end = frame_idx
    intervals.append((start, end))
    return intervals



def build_pipeline_result(
    total_frames: int,
    fps: float,
    person_frames: dict[int, list[int]],
    person_first_crop: dict[int, Image.Image],
    recovery_events: list[ReIDEvent],
    stats: dict[str, int],
) -> PipelineResult:
    persons: dict[int, PersonAppearance] = {}
    for person_id, frames_list in person_frames.items():
        persons[person_id] = PersonAppearance(
            person_id=person_id,
            intervals=merge_frame_set_to_intervals(frames_list),
            first_crop=person_first_crop.get(person_id),
        )
    return PipelineResult(
        total_frames=total_frames,
        fps=fps,
        persons=persons,
        recovery_events=recovery_events,
        stats=stats,
    )
