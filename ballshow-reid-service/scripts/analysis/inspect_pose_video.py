from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.pose.classifier import ActionClassifier
from app.pose.runtime import _lazy_action_predictor
from app.pose.video.frame_extractor import KeyFrameExtractor
from app.pose.video.support.pose_only_candidates import build_pose_only_candidates
from app.pose.video.temporal_pose import (
    build_action_result_from_votes,
    decide_temporal_pose_action,
    merge_pose_vote_maps,
)
from app.pose.video.video_analyzer import VideoAnalyzer
from app.pose.analyzer import PoseAnalyzer
from app.pose.safety_checker import SafetyChecker
from app.pose.stage_analyzer import StageAnalyzer


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="检查视频姿态链路中的 pose-only 候选打分。")
    parser.add_argument("--video", required=True, help="待检查的视频路径。")
    parser.add_argument("--output", default="", help="可选，保存 JSON 调试结果。")
    return parser


def main() -> int:
    args = build_parser().parse_args()
    video_path = Path(args.video).expanduser().resolve()
    if not video_path.is_file():
        raise SystemExit(f"视频不存在: {video_path}")

    analyzer = VideoAnalyzer(
        pose_analyzer=PoseAnalyzer(),
        action_classifier=ActionClassifier(),
        stage_analyzer=StageAnalyzer(),
        safety_checker=SafetyChecker(),
        frame_extractor=KeyFrameExtractor(),
        action_predictor_factory=_lazy_action_predictor,
    )

    scan_result = analyzer._extractor.scan(video_path, analyzer._pose)
    pose_samples = analyzer._build_pose_samples(scan_result.sampled_frames)
    temporal_pose = decide_temporal_pose_action(analyzer._classifier, pose_samples)
    keyframe_vote_map = analyzer._build_pose_vote_map(scan_result.key_frames)
    pose_vote_map = merge_pose_vote_maps(temporal_pose.vote_map, keyframe_vote_map)
    pose_action = build_action_result_from_votes(pose_vote_map, temporal_pose)
    candidates = build_pose_only_candidates(
        pose_samples=pose_samples,
        pose_action=pose_action.action_type,
        pose_score=pose_action.action_score,
        pose_vote_map=pose_vote_map,
    )

    payload = {
        "video": str(video_path),
        "sampled_frames": len(scan_result.sampled_frames),
        "key_frames": len(scan_result.key_frames),
        "temporal_pose": {
            "action_type": temporal_pose.action_type,
            "action_score": temporal_pose.action_score,
            "vote_map": temporal_pose.vote_map,
        },
        "keyframe_vote_map": keyframe_vote_map,
        "merged_pose_vote_map": pose_vote_map,
        "pose_action_from_last_keyframe": {
            "action_type": analyzer._classifier.classify(scan_result.key_frames[-1].pose_result.keypoints).action_type,
            "action_score": analyzer._classifier.classify(scan_result.key_frames[-1].pose_result.keypoints).action_score,
        },
        "pose_action_from_merged_votes": {
            "action_type": pose_action.action_type,
            "action_score": pose_action.action_score,
        },
        "pose_only_candidates": [
            {
                "action_type": item.action_type,
                "score": item.score,
                "source": item.source,
                "reasons": item.reasons,
            }
            for item in candidates
        ],
    }

    serialized = json.dumps(payload, ensure_ascii=False, indent=2)
    print(serialized)

    if args.output:
        output_path = Path(args.output).expanduser().resolve()
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(serialized, encoding="utf-8")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
