from __future__ import annotations

import argparse
import shutil
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

from app.demo.detector import PlayerDetector
from app.demo.filters import build_demo_filter, build_play_area_filter
from app.demo.person_registry import PersonRegistry
from app.demo.pipeline import ReIDExtractor, crop_person
from app.demo.pipeline_args import build_pipeline_parser, build_player_classifier
from app.demo.tracker import SimpleTracker

@dataclass(frozen=True)
class RecoverySample:
    frame_idx: int
    time_sec: float
    person_id: int
    track_id: int
    confidence: float
    gap_sec: float
    crop: np.ndarray

@dataclass
class ReviewResult:
    total_frames: int
    fps: float
    unique_persons: int
    recoveries: list[RecoverySample]
    person_first_crop: dict[int, np.ndarray]
    person_first_frame: dict[int, int]

def collect_review_data(
    args: argparse.Namespace,
    demo_filter: object,
    play_area_filter: object | None,
    player_classifier: object | None,
) -> ReviewResult:
    detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=args.match_threshold)
    reid = ReIDExtractor(args.reid_repo, args.reid_config, args.reid_checkpoint)

    cap = cv2.VideoCapture(args.video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    frame_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    frame_shape = (frame_h, frame_w)

    person_first_crop: dict[int, np.ndarray] = {}
    person_first_frame: dict[int, int] = {}
    person_last_seen_frame: dict[int, int] = {}
    recoveries: list[RecoverySample] = []
    frame_idx = 0
    last_detections: list[object] = []

    print(f"Scanning filtered review video: {total} frames")
    while True:
        ok, frame = cap.read()
        if not ok:
            break

        if frame_idx % args.detect_interval == 0:
            detections = detector.detect(frame)
            if play_area_filter is not None:
                play_area_filter.update(frame, frame_idx)
            last_detections = [
                det
                for det in detections
                if demo_filter.keep_detection(det, frame_shape, play_area_filter)
            ]

        tracks = tracker.update(last_detections)
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        for track in tracks:
            known_pid = registry.track_to_person.get(track.track_id)
            if known_pid is not None:
                person_last_seen_frame[known_pid] = frame_idx

            need_reid = known_pid is None
            if known_pid is not None and frame_idx % args.reid_interval == 0 and track.age <= 3:
                need_reid = True
            if not need_reid:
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

            feat = reid.extract(crop)
            person_id, event_type = registry.update(track.track_id, feat, frame_idx)
            crop_array = np.array(crop)
            if event_type == "new" and person_id not in person_first_crop:
                person_first_crop[person_id] = crop_array
                person_first_frame[person_id] = frame_idx

            previous_frame = person_last_seen_frame.get(
                person_id,
                person_first_frame.get(person_id, frame_idx),
            )
            gap_sec = max(0.0, (frame_idx - previous_frame) / fps)
            person_last_seen_frame[person_id] = frame_idx
            if event_type == "recovered":
                recoveries.append(
                    RecoverySample(
                        frame_idx=frame_idx,
                        time_sec=frame_idx / fps,
                        person_id=person_id,
                        track_id=track.track_id,
                        confidence=registry.events[-1].confidence,
                        gap_sec=gap_sec,
                        crop=crop_array,
                    )
                )

        frame_idx += 1
        if frame_idx % 100 == 0:
            print(f"  progress {frame_idx}/{total}")

    cap.release()
    return ReviewResult(
        total_frames=total,
        fps=fps,
        unique_persons=len(registry.persons),
        recoveries=recoveries,
        person_first_crop=person_first_crop,
        person_first_frame=person_first_frame,
    )

def choose_audit_samples(result: ReviewResult) -> list[RecoverySample]:
    if len(result.recoveries) <= 10:
        return result.recoveries
    indices = np.linspace(0, len(result.recoveries) - 1, 10, dtype=int)
    return [result.recoveries[index] for index in indices]

def save_audit_images(result: ReviewResult, audit_dir: Path) -> list[RecoverySample]:
    audit_dir.mkdir(parents=True, exist_ok=True)
    samples = choose_audit_samples(result)
    for index, sample in enumerate(samples, 1):
        first_crop = result.person_first_crop.get(sample.person_id)
        recovery_crop = sample.crop
        height = 200
        images: list[np.ndarray] = []
        if first_crop is not None:
            scale = height / first_crop.shape[0]
            images.append(cv2.resize(first_crop, (max(1, int(first_crop.shape[1] * scale)), height)))
        scale = height / recovery_crop.shape[0]
        images.append(cv2.resize(recovery_crop, (max(1, int(recovery_crop.shape[1] * scale)), height)))
        separator = np.ones((height, 3, 3), dtype=np.uint8) * 128
        combined = images[0]
        if len(images) == 2:
            combined = np.concatenate([images[0], separator, images[1]], axis=1)

        combined_bgr = cv2.cvtColor(combined, cv2.COLOR_RGB2BGR)
        cv2.putText(combined_bgr, f"FIRST (P{sample.person_id})", (5, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        if len(images) == 2:
            x_offset = images[0].shape[1] + 10
            text = f"RECOVERED (conf={sample.confidence:.3f}, gap={sample.gap_sec:.2f}s)"
            cv2.putText(combined_bgr, text, (x_offset, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 1)

        file_name = f"audit_{index:02d}_P{sample.person_id}_f{sample.frame_idx}_conf{sample.confidence:.2f}.png"
        cv2.imwrite(str(audit_dir / file_name), combined_bgr)
    return samples

def choose_highlights(result: ReviewResult, limit: int) -> list[RecoverySample]:
    candidates = [sample for sample in result.recoveries if sample.time_sec >= 2.0]
    if not candidates:
        candidates = list(result.recoveries)
    scored = sorted(candidates, key=lambda item: (-item.gap_sec, -item.confidence, item.frame_idx))
    selected: list[RecoverySample] = []
    for sample in scored:
        if any(abs(sample.time_sec - chosen.time_sec) < 1.5 for chosen in selected):
            continue
        selected.append(sample)
        if len(selected) >= limit:
            break
    return selected

def clip_video(src_path: str, out_path: Path, center_sec: float, pad_sec: float) -> None:
    cap = cv2.VideoCapture(src_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    start_frame = max(0, int((center_sec - pad_sec) * fps))
    end_frame = max(start_frame + 1, int((center_sec + pad_sec) * fps))
    writer = cv2.VideoWriter(str(out_path), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height))
    cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)
    for _ in range(end_frame - start_frame):
        ok, frame = cap.read()
        if not ok:
            break
        writer.write(frame)
    writer.release()
    cap.release()

def save_highlights(
    result: ReviewResult,
    raw_video: str,
    annotated_video: str,
    highlight_dir: Path,
    limit: int,
    pad_sec: float,
) -> list[RecoverySample]:
    highlight_dir.mkdir(parents=True, exist_ok=True)
    selected = choose_highlights(result, limit)
    for index, sample in enumerate(selected, 1):
        stem = f"highlight_{index}_P{sample.person_id}_{sample.time_sec:.1f}s_gap{sample.gap_sec:.2f}_conf{sample.confidence:.2f}"
        clip_video(raw_video, highlight_dir / f"{stem}.mp4", sample.time_sec, pad_sec)
        clip_video(annotated_video, highlight_dir / f"{stem}_annotated.mp4", sample.time_sec, pad_sec)
    return selected

def reset_output_dir(path: Path) -> None:
    if path.exists():
        shutil.rmtree(path)
    path.mkdir(parents=True, exist_ok=True)

def parse_args() -> argparse.Namespace:
    parser = build_pipeline_parser(
        "Filtered Demo review generator",
        include_output=False,
        include_classifier=True,
    )
    parser.add_argument("--annotated-video", required=True)
    parser.add_argument("--audit-dir", default="output/demo2_filtered_audit")
    parser.add_argument("--highlight-dir", default="output/demo2_filtered_highlights")
    parser.add_argument("--highlight-limit", type=int, default=3)
    parser.add_argument("--highlight-pad-sec", type=float, default=3.0)
    return parser.parse_args()

def main() -> None:
    args = parse_args()
    demo_filter = build_demo_filter(args)
    play_area_filter = build_play_area_filter(args)
    player_classifier = build_player_classifier(args)
    audit_dir = Path(args.audit_dir)
    highlight_dir = Path(args.highlight_dir)
    reset_output_dir(audit_dir)
    reset_output_dir(highlight_dir)

    review = collect_review_data(args, demo_filter, play_area_filter, player_classifier)
    audit_samples = save_audit_images(review, audit_dir)
    highlight_samples = save_highlights(
        review,
        args.video,
        args.annotated_video,
        highlight_dir,
        args.highlight_limit,
        args.highlight_pad_sec,
    )

    print("\n=== Filtered Review Complete ===")
    print(f"Total frames: {review.total_frames}")
    print(f"Unique persons: {review.unique_persons}")
    print(f"Recovery events: {len(review.recoveries)}")
    print(f"Audit samples: {len(audit_samples)} -> {args.audit_dir}")
    print(f"Highlights: {len(highlight_samples)} -> {args.highlight_dir}")
    print("\n=== Manual Audit Table ===")
    print(f"{'#':>3} {'PID':>5} {'Frame':>7} {'Time':>6} {'Gap':>6} {'Conf':>6}  Verdict")
    print("-" * 66)
    for index, sample in enumerate(audit_samples, 1):
        print(
            f"{index:3d} P{sample.person_id:>4d} {sample.frame_idx:>7d} "
            f"{sample.time_sec:>5.1f}s {sample.gap_sec:>5.2f}s {sample.confidence:>6.3f}  ____"
        )

    print("\n=== Highlight Candidates ===")
    for index, sample in enumerate(highlight_samples, 1):
        print(f"{index:2d}. P{sample.person_id} @ {sample.time_sec:.1f}s gap={sample.gap_sec:.2f}s conf={sample.confidence:.3f}")

if __name__ == "__main__":
    main()
