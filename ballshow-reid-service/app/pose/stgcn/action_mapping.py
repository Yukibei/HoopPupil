"""NTU RGB+D 60-class to basketball action mapping.

Since the NTU dataset has no basketball-specific classes, we use a
heuristic mapping based on motion similarity.  Each NTU class is
assigned to the closest basketball action with an affinity score.

When no strong mapping exists, a fallback heuristic based on
upper/lower body motion magnitude is used.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from app.pose.schemas import Keypoint

# ---------------------------------------------------------------------------
# NTU 60 class names (subset relevant to basketball mapping)
# ---------------------------------------------------------------------------

NTU_CLASS_NAMES: dict[int, str] = {
    0: "drink_water", 1: "eat_meal", 2: "brush_teeth", 3: "brush_hair",
    4: "drop", 5: "pickup", 6: "throw", 7: "sit_down", 8: "stand_up",
    9: "clapping", 10: "reading", 11: "writing", 12: "tear_up_paper",
    13: "wear_jacket", 14: "take_off_jacket", 15: "wear_a_shoe",
    16: "take_off_a_shoe", 17: "wear_on_glasses", 18: "take_off_glasses",
    19: "put_on_a_hat", 20: "take_off_a_hat", 21: "cheer_up",
    22: "hand_waving", 23: "kicking_something", 24: "reach_into_pocket",
    25: "hopping", 26: "jump_up", 27: "phone_call", 28: "play_with_phone",
    29: "type_on_keyboard", 30: "point_to_something", 31: "taking_a_selfie",
    32: "check_time", 33: "rub_two_hands", 34: "nod_head_bow",
    35: "shake_head", 36: "wipe_face", 37: "salute", 38: "put_palms_together",
    39: "cross_hands_in_front", 40: "sneeze_cough", 41: "staggering",
    42: "falling_down", 43: "headache", 44: "chest_pain", 45: "back_pain",
    46: "neck_pain", 47: "nausea_vomiting", 48: "fan_self",
    49: "punch_slap", 50: "kicking", 51: "pushing", 52: "pat_on_back",
    53: "point_finger", 54: "hugging", 55: "giving_object",
    56: "touch_pocket", 57: "shaking_hands", 58: "walking_towards",
    59: "walking_apart",
}


# ---------------------------------------------------------------------------
# Mapping table
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class _Mapping:
    basketball_action: str
    basketball_label: str
    affinity: float  # 0.0 to 1.0


# NTU class_id -> basketball mapping
_NTU_TO_BASKETBALL: dict[int, _Mapping] = {
    6:  _Mapping("pass", "传球", 0.85),
    26: _Mapping("shoot", "投篮", 0.75),
    25: _Mapping("layup", "上篮", 0.65),
    49: _Mapping("pass", "传球", 0.50),
    50: _Mapping("defend", "防守", 0.50),
    51: _Mapping("defend", "防守", 0.55),
    23: _Mapping("defend", "防守", 0.45),
    42: _Mapping("dunk", "扣篮", 0.30),
    5:  _Mapping("dribble", "运球", 0.40),
    37: _Mapping("shoot", "投篮", 0.35),
    21: _Mapping("shoot", "投篮", 0.35),
    8:  _Mapping("shoot", "投篮", 0.25),
    7:  _Mapping("defend", "防守", 0.30),
    22: _Mapping("pass", "传球", 0.30),
    58: _Mapping("dribble", "运球", 0.25),
    59: _Mapping("defend", "防守", 0.25),
}


def map_ntu_to_basketball(
    ntu_class_id: int,
    confidence: float,
    keypoints: Optional[list[Keypoint]] = None,
) -> tuple[str, str, float]:
    """Map an NTU class prediction to a basketball action.

    Args:
        ntu_class_id: predicted NTU 60 class index.
        confidence: softmax confidence for the NTU class.
        keypoints: optional MediaPipe keypoints for fallback heuristic.

    Returns:
        (action_type, action_label_cn, adjusted_confidence)
    """
    mapping = _NTU_TO_BASKETBALL.get(ntu_class_id)
    if mapping is not None:
        adj_conf = round(confidence * mapping.affinity, 3)
        return mapping.basketball_action, mapping.basketball_label, adj_conf

    # Fallback: heuristic based on upper/lower body position
    if keypoints is not None:
        return _fallback_heuristic(keypoints, confidence)

    return "defend", "防守", round(confidence * 0.2, 3)


def _fallback_heuristic(
    keypoints: list[Keypoint], confidence: float,
) -> tuple[str, str, float]:
    """Coarse classification based on body posture when NTU class is unmapped.

    Checks both left and right sides, using the more prominent one to avoid
    misclassification for left-handed players.
    """
    kp_map = {kp.name: kp for kp in keypoints}

    # Check both sides for hand-raised detection
    r_wrist = kp_map.get("right_wrist")
    r_shoulder = kp_map.get("right_shoulder")
    l_wrist = kp_map.get("left_wrist")
    l_shoulder = kp_map.get("left_shoulder")

    r_raised = (
        r_wrist is not None and r_shoulder is not None
        and r_wrist.y < r_shoulder.y - 0.05
    )
    l_raised = (
        l_wrist is not None and l_shoulder is not None
        and l_wrist.y < l_shoulder.y - 0.05
    )

    # Hand raised above shoulder -> shoot/pass (either side)
    if r_raised or l_raised:
        return "shoot", "投篮", round(confidence * 0.3, 3)

    # Low center of gravity -> defend/dribble (check both sides)
    r_knee = kp_map.get("right_knee")
    r_hip = kp_map.get("right_hip")
    l_knee = kp_map.get("left_knee")
    l_hip = kp_map.get("left_hip")

    r_low = r_knee is not None and r_hip is not None and r_knee.y - r_hip.y < 0.25
    l_low = l_knee is not None and l_hip is not None and l_knee.y - l_hip.y < 0.25

    if r_low or l_low:
        return "defend", "防守", round(confidence * 0.25, 3)

    return "dribble", "运球", round(confidence * 0.2, 3)


def get_ntu_class_name(class_id: int) -> str:
    """Return human-readable NTU class name."""
    return NTU_CLASS_NAMES.get(class_id, f"unknown_{class_id}")
