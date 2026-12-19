from __future__ import annotations

import io
from pathlib import Path

from PIL import Image


def load_image_from_bytes(image_bytes: bytes) -> Image.Image:
    return Image.open(io.BytesIO(image_bytes)).convert("RGB")


def load_image_from_path(path: str | Path) -> Image.Image:
    return Image.open(path).convert("RGB")


def build_img_id(path: str | Path, strategy: str) -> str:
    path = Path(path)
    if strategy == "stem":
        return path.stem
    return path.name
