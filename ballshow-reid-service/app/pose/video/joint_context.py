from __future__ import annotations

import logging
import os
from pathlib import Path

import cv2

from app.pose.video.advanced_features import analyze_advanced_features
from app.pose.video.joint_heatmap import build_joint_heatmap
from app.pose.video.joint_types import DetectorCue, JointActionCandidate, JointContextResult, PoseSampleFrame
from app.pose.video.support.joint_context_evidence import build_joint_evidence
from app.pose.video.support.joint_context_metrics import has_effective_detector_signal
from app.pose.video.support.joint_context_scoring import fallback_candidate, score_joint_candidates
from app.pose.video.support.joint_context_timeline import build_timeline

logger = logging.getLogger(__name__)
_MAX_DETECTOR_TARGETS = 18
_DetectorCue = DetectorCue


class JointContextAnalyzer:
    def __init__(self) -> None:
        self._detector = None
        self._detector_ready = False

    def analyze(
        self,
        video_path: Path,
        pose_samples: list[PoseSampleFrame],
        pose_action: str,
        pose_score: float,
        pose_vote_map: dict[str, float],
        total_frames: int,
    ) -> JointContextResult:
        detector_cues = self._collect_detector_cues(video_path, pose_samples)
        if detector_cues and not self._has_effective_detector_signal(detector_cues):
            logger.info(
                "joint detector produced no effective cues, fallback to pose-only: sampled_frames=%d",
                len(detector_cues),
            )
            detector_cues = []

        timeline = self._build_timeline(pose_samples, detector_cues)
        heatmap = build_joint_heatmap(pose_samples, timeline, total_frames)
        candidates = self._score_candidates(pose_samples, pose_action, pose_score, pose_vote_map, detector_cues)
        final_candidate = candidates[0] if candidates else self._fallback_candidate(pose_action, pose_score)
        ranked_candidates = candidates or [final_candidate]
        evidence = self._build_evidence(
            pose_action=pose_action,
            pose_score=pose_score,
            final_candidate=final_candidate,
            candidates=ranked_candidates,
            detector_cues=detector_cues,
        )
        return JointContextResult(
            final_action_type=final_candidate.action_type,
            final_action_label=final_candidate.action_label,
            action_candidates=ranked_candidates,
            joint_evidence=evidence,
            heatmap_overview=heatmap,
            advanced_features=analyze_advanced_features(detector_cues),
        )

    def _collect_detector_cues(
        self,
        video_path: Path,
        pose_samples: list[PoseSampleFrame],
    ) -> list[_DetectorCue]:
        detector = self._get_detector()
        if detector is None or not pose_samples:
            return []

        targets = self._select_detector_targets(pose_samples)
        cues: list[_DetectorCue] = []
        capture = cv2.VideoCapture(str(video_path))
        if not capture.isOpened():
            return cues

        try:
            for frame_index, timestamp_sec in targets:
                capture.set(cv2.CAP_PROP_POS_FRAMES, frame_index)
                ok, frame = capture.read()
                if not ok:
                    continue
                cues.append(self._detect_frame(detector, frame, frame_index, timestamp_sec))
        finally:
            capture.release()
        return cues

    @staticmethod
    def _has_effective_detector_signal(cues: list[_DetectorCue]) -> bool:
        return has_effective_detector_signal(cues)

    @staticmethod
    def _select_detector_targets(pose_samples: list[PoseSampleFrame]) -> list[tuple[int, float]]:
        targets = sorted((sample.frame_index, sample.timestamp_sec) for sample in pose_samples)
        if len(targets) <= _MAX_DETECTOR_TARGETS:
            return targets

        step = (len(targets) - 1) / max(_MAX_DETECTOR_TARGETS - 1, 1)
        selected: list[tuple[int, float]] = []
        for index in range(_MAX_DETECTOR_TARGETS):
            target = targets[round(index * step)]
            if target not in selected:
                selected.append(target)

        if selected[0] != targets[0]:
            selected[0] = targets[0]
        if selected[-1] != targets[-1]:
            selected[-1] = targets[-1]
        if len(selected) < _MAX_DETECTOR_TARGETS:
            for target in targets:
                if target not in selected:
                    selected.append(target)
                if len(selected) >= _MAX_DETECTOR_TARGETS:
                    break
        return sorted(selected[:_MAX_DETECTOR_TARGETS])

    def _detect_frame(self, detector, frame, frame_index: int, timestamp_sec: float) -> _DetectorCue:
        try:
            result = detector.detect_frame(frame, frame_idx=frame_index)
        except Exception:
            logger.exception("joint detector failed: frame=%d", frame_index)
            return _DetectorCue(frame_index, timestamp_sec, False, False, 0.0, 0.0, 0.0, 0.0, 0.0)

        ball = result.balls[0] if result.balls else None
        rim = result.rims[0] if result.rims else None
        person = self._pick_primary_person(result.persons, ball)
        control_score = self._control_score(ball, person)
        release_score = self._release_score(ball, person, control_score)
        rim_score = self._rim_score(ball, rim)
        dunk_score = self._dunk_score(ball, person, rim)
        pass_score = self._pass_score(ball, person, rim)
        return _DetectorCue(
            frame_index=frame_index,
            timestamp_sec=timestamp_sec,
            ball_visible=ball is not None,
            rim_visible=rim is not None,
            release_score=release_score,
            rim_score=rim_score,
            control_score=control_score,
            dunk_score=dunk_score,
            pass_score=pass_score,
            ball_x=ball.x if ball is not None else None,
            ball_y=ball.y if ball is not None else None,
            rim_x=rim.x if rim is not None else None,
            rim_y=rim.y if rim is not None else None,
            rim_width=rim.width if rim is not None else None,
            rim_height=rim.height if rim is not None else None,
        )

    @staticmethod
    def _score_candidates(
        pose_samples: list[PoseSampleFrame],
        pose_action: str,
        pose_score: float,
        pose_vote_map: dict[str, float],
        detector_cues: list[_DetectorCue],
    ) -> list[JointActionCandidate]:
        return score_joint_candidates(pose_samples, pose_action, pose_score, pose_vote_map, detector_cues)

    @staticmethod
    def _build_timeline(
        pose_samples: list[PoseSampleFrame],
        detector_cues: list[_DetectorCue],
    ):
        return build_timeline(pose_samples, detector_cues)

    @staticmethod
    def _build_evidence(
        *,
        pose_action: str,
        pose_score: float,
        final_candidate: JointActionCandidate,
        candidates: list[JointActionCandidate],
        detector_cues: list[_DetectorCue],
    ):
        return build_joint_evidence(pose_action, pose_score, final_candidate, candidates, detector_cues)

    @staticmethod
    def _fallback_candidate(action_type: str, pose_score: float) -> JointActionCandidate:
        return fallback_candidate(action_type, pose_score)

    def _get_detector(self):
        if self._detector_ready:
            return self._detector

        self._detector_ready = True
        api_key = os.getenv("ROBOFLOW_API_KEY", "").strip()
        if not api_key:
            logger.info("joint detector skipped: ROBOFLOW_API_KEY not set")
            return None

        try:
            from app.demo.scoring.detector import BasketballDetector

            self._detector = BasketballDetector(api_key=api_key)
            return self._detector
        except Exception:
            logger.exception("joint detector init failed")
            return None

    @staticmethod
    def _pick_primary_person(persons, ball):
        if not persons:
            return None
        if ball is None:
            return max(persons, key=lambda person: person.width * person.height)
        return min(persons, key=lambda person: abs(person.x - ball.x) + abs(person.y - ball.y))

    @staticmethod
    def _control_score(ball, person) -> float:
        if ball is None or person is None:
            return 0.0
        dx = abs(ball.x - person.x) / max(person.width, 1e-6)
        dy = abs(ball.y - person.y) / max(person.height, 1e-6)
        return max(0.0, min(1.0, 1.0 - dx * 0.55 - dy * 0.35))

    @staticmethod
    def _release_score(ball, person, control_score: float) -> float:
        if ball is None or person is None:
            return 0.0
        head_y = person.y1 + person.height * 0.18
        chest_y = person.y1 + person.height * 0.46
        horizontal = abs(ball.x - person.x) / max(person.width, 1e-6)
        score = 0.15 + control_score * 0.35
        if ball.y <= chest_y:
            score += 0.25
        if ball.y <= head_y:
            score += 0.20
        if horizontal <= 0.40:
            score += 0.15
        return max(0.0, min(1.0, score))

    @staticmethod
    def _rim_score(ball, rim) -> float:
        if ball is None or rim is None:
            return 0.0
        dx = ball.x - rim.x
        dy = ball.y - rim.y
        distance = (dx * dx + dy * dy) ** 0.5
        radius = max(rim.width, rim.height) * 3.2
        return max(0.0, min(1.0, 1.0 - distance / max(radius, 1e-6)))

    def _dunk_score(self, ball, person, rim) -> float:
        if ball is None or person is None or rim is None:
            return 0.0
        near_rim = self._rim_score(ball, rim)
        body_rim = max(0.0, min(1.0, 1.0 - abs(person.y1 - rim.y) / max(rim.height * 3.0, 1e-6)))
        ball_high = 1.0 if ball.y <= person.y1 + person.height * 0.22 else 0.0
        return near_rim * 0.45 + body_rim * 0.35 + ball_high * 0.20

    def _pass_score(self, ball, person, rim) -> float:
        if ball is None or person is None:
            return 0.0
        chest_y = person.y1 + person.height * 0.46
        chest_release = 1.0 if abs(ball.y - chest_y) <= person.height * 0.18 else 0.0
        compact = 1.0 if abs(ball.x - person.x) <= person.width * 0.42 else 0.0
        rim_penalty = self._rim_score(ball, rim) if rim is not None else 0.0
        return max(0.0, min(1.0, chest_release * 0.55 + compact * 0.30 - rim_penalty * 0.15))
