from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.config import load_settings
from app.factory import build_adapter
from app.image_utils import build_img_id, load_image_from_path
from app.index_store import save_gallery_index


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export BallShow gallery feature index")
    parser.add_argument(
        "--config",
        required=True,
        help="Path to service YAML config",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    settings = load_settings(args.config)
    adapter = build_adapter(settings.model)

    image_dir = settings.gallery.image_dir
    if not image_dir.exists():
        raise FileNotFoundError(f"Gallery image directory not found: {image_dir}")

    allowed_suffixes = {".jpg", ".jpeg", ".png"}
    image_paths = sorted(
        [
            path
            for path in image_dir.iterdir()
            if path.is_file() and path.suffix.lower() in allowed_suffixes
        ]
    )
    if not image_paths:
        raise RuntimeError(f"No gallery images found in: {image_dir}")

    all_features: list[np.ndarray] = []
    all_items: list[dict[str, str]] = []
    batch_size = settings.gallery.batch_size

    for offset in range(0, len(image_paths), batch_size):
        batch_paths = image_paths[offset : offset + batch_size]
        batch_images = [load_image_from_path(path) for path in batch_paths]
        batch_features = adapter.extract_features(batch_images)
        all_features.append(batch_features)
        for path in batch_paths:
            all_items.append(
                {
                    "img_id": build_img_id(path, settings.gallery.id_strategy),
                    "path": str(path),
                }
            )

    features = np.concatenate(all_features, axis=0)
    save_gallery_index(
        features,
        all_items,
        settings.gallery.index_file,
        settings.gallery.meta_file,
    )
    print(f"Saved {len(all_items)} gallery items to {settings.gallery.index_file}")


if __name__ == "__main__":
    main()
