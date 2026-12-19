"""NBA full-court keypoint coordinate mapping.

Defines the 33 keypoints used by the Roboflow basketball-court-detection-2
YOLO Pose model. Each keypoint maps to a fixed physical location on the
NBA court.

Coordinate system (full-court, meters):
  X axis: court length, 0 = left baseline, 28.65 = right baseline
  Y axis: court width,  0 = bottom sideline, 15.24 = top sideline

Reference: roboflow/sports (feat/basketball) — CourtConfiguration.
"""
from __future__ import annotations

# --- NBA dimensions in centimeters (matches Roboflow sports library) ---
_CW = 1524       # court width (sideline to sideline)
_CL = 2865       # court length (baseline to baseline), 94 ft
_3PT_R = 724     # three-point arc radius from basket center
_3PT_S = 424     # straight section of three-point line
_3PT_SL = 91     # sideline to three-point corner
_PW = 488        # paint width
_PL = 579        # paint length from baseline
_RIM = 160       # baseline to rim center
_THROW = 835     # baseline to throw-in line mark

_PS = (_CW - _PW) // 2   # paint start Y (= 518)
_MID = _CW // 2          # court width midpoint (= 762)


def _cm_to_m(x: int, y: int) -> tuple[float, float]:
    return round(x / 100.0, 4), round(y / 100.0, 4)


# 33 keypoints in full-court coordinates (meters).
# Index matches the YOLO model output order.
FULL_COURT_KEYPOINTS: list[tuple[float, float]] = [
    _cm_to_m(0,                  0),            # 00: left baseline, bottom sideline corner
    _cm_to_m(0,                  _3PT_SL),      # 01: left baseline, 3pt corner bottom
    _cm_to_m(0,                  _PS),           # 02: left baseline, paint corner bottom
    _cm_to_m(0,                  _PS + _PW),     # 03: left baseline, paint corner top
    _cm_to_m(0,                  _CW - _3PT_SL), # 04: left baseline, 3pt corner top
    _cm_to_m(0,                  _CW),           # 05: left baseline, top sideline corner
    _cm_to_m(_RIM,               _MID),          # 06: left basket (rim center)
    _cm_to_m(_3PT_S,             _3PT_SL),       # 07: left 3pt straight end, bottom
    _cm_to_m(_3PT_S,             _CW - _3PT_SL), # 08: left 3pt straight end, top
    _cm_to_m(_PL,                _PS),            # 09: left paint front, bottom
    _cm_to_m(_PL,                _PS + _PW // 2), # 10: left free-throw line center
    _cm_to_m(_PL,                _PS + _PW),      # 11: left paint front, top
    _cm_to_m(_THROW,             0),              # 12: left throw-in mark, bottom sideline
    _cm_to_m(_RIM + _3PT_R,     _MID),           # 13: left 3pt arc top (farthest from rim)
    _cm_to_m(_THROW,             _CW),            # 14: left throw-in mark, top sideline
    _cm_to_m(_CL // 2,          0),              # 15: midcourt, bottom sideline
    _cm_to_m(_CL // 2,          _MID),           # 16: midcourt center (center circle)
    _cm_to_m(_CL // 2,          _CW),            # 17: midcourt, top sideline
    _cm_to_m(_CL - _THROW,      0),              # 18: right throw-in mark, bottom sideline
    _cm_to_m(_CL - _RIM - _3PT_R, _MID),         # 19: right 3pt arc top
    _cm_to_m(_CL - _THROW,      _CW),            # 20: right throw-in mark, top sideline
    _cm_to_m(_CL - _PL,         _PS),             # 21: right paint front, bottom
    _cm_to_m(_CL - _PL,         _PS + _PW // 2),  # 22: right free-throw line center
    _cm_to_m(_CL - _PL,         _PS + _PW),       # 23: right paint front, top
    _cm_to_m(_CL - _3PT_S,      _3PT_SL),         # 24: right 3pt straight end, bottom
    _cm_to_m(_CL - _3PT_S,      _CW - _3PT_SL),   # 25: right 3pt straight end, top
    _cm_to_m(_CL - _RIM,        _MID),             # 26: right basket (rim center)
    _cm_to_m(_CL,               0),                # 27: right baseline, bottom sideline corner
    _cm_to_m(_CL,               _3PT_SL),          # 28: right baseline, 3pt corner bottom
    _cm_to_m(_CL,               _PS),              # 29: right baseline, paint corner bottom
    _cm_to_m(_CL,               _PS + _PW),        # 30: right baseline, paint corner top
    _cm_to_m(_CL,               _CW - _3PT_SL),    # 31: right baseline, 3pt corner top
    _cm_to_m(_CL,               _CW),              # 32: right baseline, top sideline corner
]

# Semantic labels for debugging/logging
KEYPOINT_LABELS: list[str] = [
    "L-base-BL", "L-base-3pt-B", "L-base-paint-B", "L-base-paint-T",
    "L-base-3pt-T", "L-base-TL", "L-rim", "L-3pt-str-B", "L-3pt-str-T",
    "L-paint-B", "L-FT-center", "L-paint-T", "L-throw-B", "L-3pt-top",
    "L-throw-T", "mid-B", "mid-center", "mid-T",
    "R-throw-B", "R-3pt-top", "R-throw-T", "R-paint-B", "R-FT-center",
    "R-paint-T", "R-3pt-str-B", "R-3pt-str-T", "R-rim",
    "R-base-BR", "R-base-3pt-B", "R-base-paint-B", "R-base-paint-T",
    "R-base-3pt-T", "R-base-TR",
]
