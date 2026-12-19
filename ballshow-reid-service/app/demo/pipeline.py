from __future__ import annotations

import logging
import sys
import time

import cv2
import numpy as np
import torch
from PIL import Image

from app.classifier.predictor import PlayerClassifier
from app.demo.detector import PlayerDetector
from app.demo.filters import DemoFilter, build_demo_filter, build_play_area_filter
from app.demo.highlight.result import PipelineResult, build_pipeline_result
from app.demo.person_registry import PersonRegistry
from app.demo.pipeline_args import build_pipeline_parser, build_player_classifier, ensure_parent_dir
from app.demo.tracker import SimpleTracker
from app.demo.visualizer import draw_tracks

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


class ReIDExtractor:
    def __init__(self, repo_root: str, config_file: str, checkpoint: str, device: str = "cuda:0"):
        import os

        old_cwd = os.getcwd()
        os.chdir(repo_root)
        sys.path.insert(0, repo_root)
        from config import cfg
        from model import make_model

        with open(config_file, "r", encoding="utf-8") as file_obj:
            yaml_cfg = cfg.load_cfg(file_obj)
        cfg.merge_from_other_cfg(yaml_cfg)
        cfg.merge_from_list(["MODEL.SIE_CAMERA", "False", "TEST.NECK_FEAT", "after"])
        cfg.freeze()

        self.device = torch.device(device)
        state = torch.load(checkpoint, map_location="cpu")
        num_classes = state["classifier.weight"].shape[0]
        self.model = make_model(cfg, num_class=num_classes, camera_num=0, view_num=1)
        self.model.load_param(checkpoint)
        self.model.to(self.device)
        self.model.eval()
        os.chdir(old_cwd)

        from torchvision import transforms

        self.transform = transforms.Compose([
            transforms.Resize(cfg.INPUT.SIZE_TEST),
            transforms.ToTensor(),
            transforms.Normalize(mean=cfg.INPUT.PIXEL_MEAN, std=cfg.INPUT.PIXEL_STD),
        ])

    def extract(self, pil_img: Image.Image) -> np.ndarray:
        tensor = self.transform(pil_img).unsqueeze(0).to(self.device)
        with torch.no_grad():
            feat = self.model(
                tensor,
                cam_label=torch.tensor([0]).to(self.device),
                view_label=torch.tensor([0]).to(self.device),
            )
        feature = feat.cpu().numpy().flatten()
        return feature / (np.linalg.norm(feature) + 1e-8)



def crop_person(frame_rgb: np.ndarray, x1: float, y1: float, x2: float, y2: float) -> Image.Image:
    height, width = frame_rgb.shape[:2]
    x1c = max(0, int(x1))
    y1c = max(0, int(y1))
    x2c = min(width, int(x2))
    y2c = min(height, int(y2))
    return Image.fromarray(frame_rgb[y1c:y2c, x1c:x2c])



def _should_extract_reid(frame_idx: int, reid_interval: int, track_id: int, registry: PersonRegistry, track: object) -> bool:
    if track_id not in registry.track_to_person:
        return True
    return frame_idx % reid_interval == 0 and track.age <= 3



def run_pipeline(
    video_path: str,
    output_path: str,
    reid_repo: str,
    reid_config: str,
    reid_checkpoint: str,
    detect_interval: int = 2,
    reid_interval: int = 5,
    match_threshold: float = 0.74,
    min_crop_width: int = 40,
    min_crop_height: int = 60,
    demo_filter: DemoFilter | None = None,
    play_area_filter: object | None = None,
    player_classifier: PlayerClassifier | None = None,
) -> PipelineResult:
    logger.info("Initializing modules...")
    detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=match_threshold)
    reid = ReIDExtractor(reid_repo, reid_config, reid_checkpoint)
    demo_filter = demo_filter or DemoFilter()

    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 28.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_shape = (height, width)
    writer = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height))

    logger.info("Video: %dx%d @ %.1ffps, %d frames", width, height, fps, total)
    logger.info("Output: %s", output_path)
    logger.info("ReID match_threshold=%.2f, min_crop=%dx%d", match_threshold, min_crop_width, min_crop_height)
    logger.info("Player classifier: %s", "enabled" if player_classifier else "disabled")

    frame_idx = 0
    last_detections: list[object] = []
    recovery_display_frames = int(fps * 2)
    recovery_expiry: dict[int, int] = {}
    raw_detection_count = 0
    kept_detection_count = 0
    skipped_track_count = 0
    classifier_rejected_count = 0
    crop_too_small_count = 0
    person_frames: dict[int, list[int]] = {}
    person_first_crop: dict[int, Image.Image] = {}
    started_at = time.time()

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        if frame_idx % detect_interval == 0:
            detections = detector.detect(frame)
            raw_detection_count += len(detections)
            if play_area_filter is not None:
                play_area_filter.update(frame, frame_idx)
            last_detections = [det for det in detections if demo_filter.keep_detection(det, frame_shape, play_area_filter)]
            kept_detection_count += len(last_detections)

        tracks = tracker.update(last_detections)
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        for track in tracks:
            if not _should_extract_reid(frame_idx, reid_interval, track.track_id, registry, track):
                continue
            if not demo_filter.keep_track(track, frame_shape, play_area_filter):
                skipped_track_count += 1
                continue

            crop = crop_person(frame_rgb, track.x1, track.y1, track.x2, track.y2)
            if crop.size[0] < min_crop_width or crop.size[1] < min_crop_height:
                crop_too_small_count += 1
                continue
            if player_classifier is not None:
                crop_bgr = cv2.cvtColor(np.array(crop), cv2.COLOR_RGB2BGR)
                if not player_classifier.is_player(crop_bgr):
                    classifier_rejected_count += 1
                    continue

            feat = reid.extract(crop)
            person_id, event_type = registry.update(track.track_id, feat, frame_idx)
            if event_type == "recovered":
                recovery_expiry[track.track_id] = frame_idx + recovery_display_frames
                logger.info("[ReID RECOVERED] frame=%d track=%d -> person=%d", frame_idx, track.track_id, person_id)

        for track in tracks:
            person_id = registry.track_to_person.get(track.track_id)
            if person_id is None:
                continue
            person_frames.setdefault(person_id, []).append(frame_idx)
            if person_id in person_first_crop:
                continue
            crop_img = crop_person(frame_rgb, track.x1, track.y1, track.x2, track.y2)
            if crop_img.size[0] >= min_crop_width and crop_img.size[1] >= min_crop_height:
                person_first_crop[person_id] = crop_img

        recent_recovery_ids = {track_id for track_id, expiry_frame in recovery_expiry.items() if frame_idx <= expiry_frame}
        annotated = draw_tracks(frame, tracks, registry.track_to_person, recent_recovery_ids)
        cv2.putText(annotated, f"Frame {frame_idx}/{total}", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        writer.write(annotated)
        frame_idx += 1

        if frame_idx % 100 == 0:
            elapsed = time.time() - started_at
            logger.info("Progress: %d/%d (%.1f fps)", frame_idx, total, frame_idx / elapsed)

    cap.release()
    writer.release()

    elapsed = time.time() - started_at
    recovery_events = registry.get_recovery_events()
    logger.info("=== Demo Complete ===")
    logger.info("Total frames: %d", frame_idx)
    logger.info("Processing time: %.1fs (%.1f fps)", elapsed, frame_idx / elapsed)
    logger.info("Raw detections: %d", raw_detection_count)
    logger.info("Kept detections: %d", kept_detection_count)
    logger.info("Skipped tracks before ReID: %d", skipped_track_count)
    logger.info("Classifier rejected: %d", classifier_rejected_count)
    logger.info("Crop too small rejected: %d", crop_too_small_count)
    logger.info("Unique persons: %d", len(registry.persons))
    logger.info("ReID recovery events: %d", len(recovery_events))
    for event in recovery_events:
        logger.info("  frame=%d track=%d -> person=%d (conf=%.3f)", event.frame_idx, event.track_id, event.person_id, event.confidence)
    logger.info("Output saved: %s", output_path)

    return build_pipeline_result(
        total_frames=frame_idx,
        fps=fps,
        person_frames=person_frames,
        person_first_crop=person_first_crop,
        recovery_events=recovery_events,
        stats={
            "raw_detections": raw_detection_count,
            "kept_detections": kept_detection_count,
            "skipped_tracks": skipped_track_count,
            "classifier_rejected": classifier_rejected_count,
            "crop_too_small": crop_too_small_count,
        },
    )



def main() -> None:
    args = build_pipeline_parser("BallShow Demo: Detection + Tracking + ReID").parse_args()
    ensure_parent_dir(args.output)
    demo_filter = build_demo_filter(args)
    play_area_filter = build_play_area_filter(args)
    player_classifier = build_player_classifier(args)
    run_pipeline(
        args.video,
        args.output,
        args.reid_repo,
        args.reid_config,
        args.reid_checkpoint,
        detect_interval=args.detect_interval,
        reid_interval=args.reid_interval,
        match_threshold=args.match_threshold,
        min_crop_width=args.min_crop_width,
        min_crop_height=args.min_crop_height,
        demo_filter=demo_filter,
        play_area_filter=play_area_filter,
        player_classifier=player_classifier,
    )


if __name__ == "__main__":
    main()
