"""NBA basketball court template, image-based.

Loads the static court diagram at `static/court/court_full.png` and provides
meter-to-pixel coordinate converters.

Court coordinate system (full court, meters):
  - X axis: court length, left baseline -> right baseline
  - Y axis: court width, top sideline -> bottom sideline
  - Left hoop at (1.575, 7.5), right hoop at (26.425, 7.5)

For half-court usage (calibrator outputs y in [0, COURT_LENGTH]):
  - Use x = court_x (sideline, 0..15.24m) mapped to the image Y axis
  - Use y = court_y (baseline, 0..14.326m) mapped to the image X axis
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Callable

import cv2
import numpy as np

COURT_WIDTH = 15.24
COURT_LENGTH = 14.326
FULL_COURT_LENGTH = 28.65
FULL_COURT_WIDTH = 15.24

HOOP_X = COURT_WIDTH / 2
HOOP_Y = 1.575
THREE_POINT_RADIUS = 7.24
THREE_POINT_CORNER = 6.71
FREE_THROW_DIST = 5.79
PAINT_WIDTH = 4.88
RESTRICTED_RADIUS = 1.22
CENTER_CIRCLE_RADIUS = 1.83

_IMG_COURT_LEFT = 84
_IMG_COURT_TOP = 53
_IMG_COURT_RIGHT = 944
_IMG_COURT_BOTTOM = 506
_IMG_COURT_W = _IMG_COURT_RIGHT - _IMG_COURT_LEFT
_IMG_COURT_H = _IMG_COURT_BOTTOM - _IMG_COURT_TOP

_COURT_IMAGE_PATH = Path(__file__).resolve().parent.parent.parent.parent / "static" / "court" / "court_full.png"


def _load_court_image() -> np.ndarray:
    """Load the court diagram image."""
    path = os.environ.get("COURT_IMAGE_PATH", str(_COURT_IMAGE_PATH))
    img = cv2.imread(path)
    if img is None:
        raise FileNotFoundError(f"Court image not found: {path}")
    return img



def _make_full_court_converter() -> Callable[[float, float], tuple[int, int]]:
    """Create a converter from full-court meters to image pixels."""
    scale_x = _IMG_COURT_W / FULL_COURT_LENGTH
    scale_y = _IMG_COURT_H / FULL_COURT_WIDTH

    def court_to_pixel(x_m: float, y_m: float) -> tuple[int, int]:
        px = int(_IMG_COURT_LEFT + x_m * scale_x)
        py = int(_IMG_COURT_TOP + y_m * scale_y)
        return px, py

    return court_to_pixel



def _make_halfcourt_converter() -> Callable[[float, float], tuple[int, int]]:
    """Create a converter from half-court meters to image pixels."""
    scale_x = _IMG_COURT_W / FULL_COURT_LENGTH
    scale_y = _IMG_COURT_H / FULL_COURT_WIDTH

    def court_to_pixel(half_x: float, half_y: float) -> tuple[int, int]:
        full_x = half_y
        full_y = half_x * (FULL_COURT_WIDTH / COURT_WIDTH)
        px = int(_IMG_COURT_LEFT + full_x * scale_x)
        py = int(_IMG_COURT_TOP + full_y * scale_y)
        return px, py

    return court_to_pixel



def draw_full_court_template(
    width_px: int | None = None,
    height_px: int | None = None,
    **_kwargs,
) -> tuple[np.ndarray, Callable[[float, float], tuple[int, int]]]:
    """Load the full-court image and return `(image, converter)`."""
    img = _load_court_image()
    converter = _make_full_court_converter()

    if width_px is not None and height_px is not None:
        orig_h, orig_w = img.shape[:2]
        img = cv2.resize(img, (width_px, height_px), interpolation=cv2.INTER_AREA)
        sx = width_px / orig_w
        sy = height_px / orig_h

        def scaled_converter(x_m: float, y_m: float) -> tuple[int, int]:
            px, py = converter(x_m, y_m)
            return int(px * sx), int(py * sy)

        return img, scaled_converter

    return img, converter



def draw_half_court_template(
    side: str = "left",
    width_px: int | None = None,
    height_px: int | None = None,
    **_kwargs,
) -> tuple[np.ndarray, Callable[[float, float], tuple[int, int]]]:
    """Load one half of the court image with a full-court converter."""
    img = _load_court_image()
    full_converter = _make_full_court_converter()

    mid_x_m = FULL_COURT_LENGTH / 2.0
    mid_px, _ = full_converter(mid_x_m, 0)

    orig_h, orig_w = img.shape[:2]
    if side == "left":
        crop_left = 0
        crop_right = mid_px + 10
        x_min, x_max = 0.0, mid_x_m
    else:
        crop_left = max(0, mid_px - 10)
        crop_right = orig_w
        x_min, x_max = mid_x_m, FULL_COURT_LENGTH

    cropped = img[:, crop_left:crop_right].copy()

    def half_converter(x_m: float, y_m: float) -> tuple[int, int]:
        x_m = max(x_min, min(x_max, x_m))
        px, py = full_converter(x_m, y_m)
        return px - crop_left, py

    if width_px is not None and height_px is not None:
        ch, cw = cropped.shape[:2]
        cropped = cv2.resize(cropped, (width_px, height_px), interpolation=cv2.INTER_AREA)
        sx = width_px / cw
        sy = height_px / ch

        def scaled_half_converter(x_m: float, y_m: float) -> tuple[int, int]:
            px, py = half_converter(x_m, y_m)
            return int(px * sx), int(py * sy)

        return cropped, scaled_half_converter

    return cropped, half_converter



def draw_court_template(
    width_px: int | None = None,
    height_px: int | None = None,
    **_kwargs,
) -> tuple[np.ndarray, Callable[[float, float], tuple[int, int]]]:
    """Load the full-court image with a half-court coordinate converter."""
    img = _load_court_image()
    converter = _make_halfcourt_converter()

    if width_px is not None and height_px is not None:
        orig_h, orig_w = img.shape[:2]
        img = cv2.resize(img, (width_px, height_px), interpolation=cv2.INTER_AREA)
        sx = width_px / orig_w
        sy = height_px / orig_h

        def scaled_converter(x_m: float, y_m: float) -> tuple[int, int]:
            px, py = converter(x_m, y_m)
            return int(px * sx), int(py * sy)

        return img, scaled_converter

    return img, converter