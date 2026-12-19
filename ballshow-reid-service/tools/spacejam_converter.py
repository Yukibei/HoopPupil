"""从 SpaceJam 数据集提取各动作关键点，生成 star_templates.json.

用法（在 ballshow-reid-service 虚拟环境中）:
    python -m tools.spacejam_converter

输出:  data/pose/star_templates.json
"""

from __future__ import annotations

import json
import logging
import os
import random
import sys
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger(__name__)

# ── SpaceJam 标签 → 动作类型 ──────────────────────────────

LABEL_TO_ACTION: dict[int, str] = {
    0: "block",
    1: "pass",
    2: "dribble",
    3: "shoot",
    4: "dunk",
    5: "rebound",
    6: "defend",
    7: "layup",
    8: "drive",
    9: "stand",
}

# 只保留有篮球意义的 6 大动作（stand/rebound/drive 不做球星模板）
TARGET_ACTIONS = {"shoot", "dribble", "pass", "defend", "layup", "dunk", "block"}

# ── 球星 → 招牌动作 ──────────────────────────────────────

STAR_ACTIONS: dict[str, list[str]] = {
    "LeBron James": ["dunk", "layup", "block"],
    "Stephen Curry": ["shoot"],
    "Michael Jordan": ["shoot", "dunk"],
    "Kobe Bryant": ["shoot", "layup"],
    "Kevin Durant": ["shoot"],
    "Allen Iverson": ["dribble"],
    "Chris Paul": ["pass", "dribble"],
    "Kawhi Leonard": ["defend", "block"],
    "James Harden": ["dribble", "shoot"],
    "Giannis Antetokounmpo": ["dunk", "block"],
    "Magic Johnson": ["pass", "layup"],
    "Tim Duncan": ["defend", "block"],
    "Shaquille O'Neal": ["dunk"],
    "Kyrie Irving": ["dribble", "layup"],
    "Dirk Nowitzki": ["shoot"],
    "Russell Westbrook": ["dunk"],
    "Steve Nash": ["pass"],
    "Dwyane Wade": ["dunk", "layup"],
    "Hakeem Olajuwon": ["block", "defend"],
    "Larry Bird": ["shoot", "pass"],
}

# 17 个标准关键点名称
KP_NAMES = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle",
]

# MediaPipe Pose 33 点到标准 17 点的索引映射
MP_TO_17 = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]

SAMPLES_PER_ACTION = 5  # 每种动作取几个样本做平均


def load_annotations(spacejam_dir: Path) -> dict[str, int]:
    ann_path = spacejam_dir / "archive" / "annotation_dict.json"
    with ann_path.open("r") as f:
        return {k: int(v) for k, v in json.load(f).items()}


def group_clips_by_action(
    annotations: dict[str, int], video_dir: Path,
) -> dict[str, list[str]]:
    """按动作类型分组可用视频."""
    groups: dict[str, list[str]] = defaultdict(list)
    for clip_id, label in annotations.items():
        action = LABEL_TO_ACTION.get(label)
        if action not in TARGET_ACTIONS:
            continue
        mp4 = video_dir / f"{clip_id}.mp4"
        if mp4.exists():
            groups[action].append(clip_id)
    return dict(groups)


def extract_keypoints_from_clip(video_path: Path) -> list[dict] | None:
    """用 MediaPipe 从视频中间帧提取 17 个标准关键点."""
    try:
        import mediapipe as mp
    except ImportError:
        logger.error("mediapipe 未安装")
        return None

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        return None

    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    mid = max(0, frame_count // 2)
    cap.set(cv2.CAP_PROP_POS_FRAMES, mid)
    ok, frame = cap.read()
    cap.release()
    if not ok or frame is None:
        return None

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    mp_pose = mp.solutions.pose
    with mp_pose.Pose(static_image_mode=True, model_complexity=1) as pose:
        result = pose.process(rgb)

    if not result.pose_landmarks:
        return None

    landmarks = result.pose_landmarks.landmark
    keypoints = []
    for i, mp_idx in enumerate(MP_TO_17):
        lm = landmarks[mp_idx]
        keypoints.append({
            "name": KP_NAMES[i],
            "x": round(float(lm.x), 4),
            "y": round(float(lm.y), 4),
            "confidence": round(float(lm.visibility), 4),
        })
    return keypoints


def average_keypoints(samples: list[list[dict]]) -> list[dict]:
    """多个样本的关键点取平均."""
    if len(samples) == 1:
        return samples[0]

    n = len(samples)
    averaged = []
    for i in range(17):
        avg_x = sum(s[i]["x"] for s in samples) / n
        avg_y = sum(s[i]["y"] for s in samples) / n
        avg_c = sum(s[i]["confidence"] for s in samples) / n
        averaged.append({
            "name": KP_NAMES[i],
            "x": round(avg_x, 4),
            "y": round(avg_y, 4),
            "confidence": round(avg_c, 4),
        })
    return averaged


def build_action_templates(
    groups: dict[str, list[str]], video_dir: Path,
) -> dict[str, list[dict]]:
    """为每种动作提取多个样本关键点并取平均，返回每种动作的关键点."""
    templates: dict[str, list[dict]] = {}

    for action, clip_ids in groups.items():
        random.seed(42)
        sampled = random.sample(clip_ids, min(SAMPLES_PER_ACTION, len(clip_ids)))
        logger.info("动作 [%s] 采样 %d 个视频", action, len(sampled))

        valid_samples: list[list[dict]] = []
        for clip_id in sampled:
            video_path = video_dir / f"{clip_id}.mp4"
            kps = extract_keypoints_from_clip(video_path)
            if kps:
                valid_samples.append(kps)
                logger.info("  %s -> OK (%d keypoints)", clip_id, len(kps))
            else:
                logger.warning("  %s -> FAILED", clip_id)

        if valid_samples:
            templates[action] = average_keypoints(valid_samples)
        else:
            logger.warning("动作 [%s] 无有效样本!", action)

    return templates


def generate_star_templates(
    action_templates: dict[str, list[dict]],
) -> list[dict]:
    """将动作模板分配给 NBA 球星."""
    star_templates = []
    for star_name, actions in STAR_ACTIONS.items():
        for action in actions:
            if action not in action_templates:
                continue
            star_templates.append({
                "star_name": star_name,
                "action_type": action,
                "template_img": "",
                "keypoints": action_templates[action],
            })
    return star_templates


def main() -> None:
    spacejam_dir = Path(os.environ.get(
        "SPACEJAM_DIR", "../SpaceJam-master"
    ))
    output_path = Path(__file__).resolve().parents[1] / "data" / "pose" / "star_templates.json"

    if not spacejam_dir.exists():
        logger.error("SpaceJam 目录不存在: %s", spacejam_dir)
        sys.exit(1)

    video_dir = spacejam_dir / "archive" / "examples"
    logger.info("加载 SpaceJam 标注...")
    annotations = load_annotations(spacejam_dir)
    logger.info("标注总数: %d", len(annotations))

    logger.info("按动作分组可用视频...")
    groups = group_clips_by_action(annotations, video_dir)
    for action, clips in sorted(groups.items()):
        logger.info("  %s: %d clips", action, len(clips))

    logger.info("从视频中提取关键点...")
    action_templates = build_action_templates(groups, video_dir)
    logger.info("成功提取 %d 种动作模板", len(action_templates))

    logger.info("分配球星模板...")
    templates = generate_star_templates(action_templates)
    logger.info("生成 %d 个球星动作模板", len(templates))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump({"templates": templates}, f, ensure_ascii=False, indent=2)
    logger.info("已写入: %s", output_path)


if __name__ == "__main__":
    main()
