from __future__ import annotations

import argparse
import sys
from pathlib import Path
from urllib.parse import urljoin

import cv2
import numpy as np
import requests

SERVICE_URL = "http://localhost:8000"
OUTPUT_DIR = Path("output/explain")
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Generate ReID explainability sample images.")
    parser.add_argument("--service-url", default=SERVICE_URL)
    parser.add_argument("--output-dir", default=str(OUTPUT_DIR))
    parser.add_argument("--count", type=int, default=3)
    parser.add_argument("--image", action="append", dest="images", default=[], help="Explicit sample image path.")
    parser.add_argument("--search-dir", action="append", dest="search_dirs", default=[], help="Extra directory to search for sample images.")
    parser.add_argument("--method", default="rollout")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    service_url = args.service_url.rstrip("/")

    _ensure_service_ready(service_url)
    samples = _resolve_samples(args.images, args.search_dirs, args.count)
    results: list[dict[str, object]] = []
    for index, image_path in enumerate(samples, start=1):
        result = _generate_single(service_url, Path(image_path), output_dir, args.method, index)
        if result is not None:
            results.append(result)
    if not results:
        raise SystemExit("未能生成任何样例图。")
    comparison_path = _create_comparison(results, output_dir / "comparison_for_ppt.jpg")
    print(f"Comparison image: {comparison_path}")


def _ensure_service_ready(service_url: str) -> None:
    for endpoint in ["/health", "/docs"]:
        try:
            response = requests.get(f"{service_url}{endpoint}", timeout=10)
            if response.ok:
                return
        except Exception:
            continue
    raise SystemExit(f"ReID service not reachable at {service_url} (tried /health and /docs)")


def _resolve_samples(images: list[str], search_dirs: list[str], count: int) -> list[Path]:
    explicit = [Path(item).resolve() for item in images]
    if explicit:
        return explicit[:count]

    repo_root = Path(__file__).resolve().parents[1]
    workspace_root = repo_root.parent
    candidates = [
        workspace_root / "TransReID-master_clean" / "data" / "BallShow" / "bounding_box_test",
        workspace_root / "TransReID-master_clean" / "data" / "BallShow" / "bounding_box_train",
        repo_root / "data",
        repo_root / "output",
    ]
    candidates.extend(Path(item).resolve() for item in search_dirs)

    resolved: list[Path] = []
    seen_pid: set[str] = set()
    for directory in candidates:
        if not directory.exists():
            continue
        for image_path in sorted(directory.rglob("*")):
            if not image_path.is_file() or image_path.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            pid = image_path.stem.split("_")[0]
            if pid in seen_pid:
                continue
            resolved.append(image_path.resolve())
            seen_pid.add(pid)
            if len(resolved) >= count:
                return resolved
    if not resolved:
        raise SystemExit("未找到可用样例图片，请通过 --image 指定。")
    return resolved


def _generate_single(
    service_url: str,
    image_path: Path,
    output_dir: Path,
    method: str,
    index: int,
) -> dict[str, object] | None:
    with image_path.open("rb") as handle:
        response = requests.post(
            f"{service_url}/reid/explain",
            files={"file": (image_path.name, handle, "image/jpeg")},
            params={"method": method},
            timeout=60,
        )
    if response.status_code != 200:
        print(f"[sample {index}] request failed: {response.status_code} {response.text}")
        return None
    payload = response.json()
    image_url = payload["image_url"]
    image_response = requests.get(urljoin(f"{service_url}/", image_url.lstrip("/")), timeout=30)
    image_response.raise_for_status()

    output_path = output_dir / f"sample_{index}.jpg"
    output_path.write_bytes(image_response.content)
    print(f"[sample {index}] {image_path} -> {output_path}")
    return {
        "source": image_path,
        "heatmap": output_path,
        "regions": payload.get("top_regions", []),
    }


def _create_comparison(results: list[dict[str, object]], output_path: Path) -> Path:
    rows: list[np.ndarray] = []
    for result in results:
        original = cv2.imread(str(result["source"]))
        heatmap = cv2.imread(str(result["heatmap"]))
        if original is None or heatmap is None:
            continue
        target_height = 256
        original_resized = _resize_to_height(original, target_height)
        heatmap_resized = _resize_to_height(heatmap, target_height)
        cv2.putText(original_resized, "Original", (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(heatmap_resized, "Attention Map", (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        regions = result["regions"]
        if isinstance(regions, list) and regions:
            top_region = regions[0]
            label = f"Focus: {top_region['name']} ({top_region['attention_score']:.2f})"
            cv2.putText(heatmap_resized, label, (8, target_height - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 255), 1)
        separator = np.full((target_height, 8, 3), 60, dtype=np.uint8)
        rows.append(np.hstack([original_resized, separator, heatmap_resized]))

    if not rows:
        raise SystemExit("无法创建对比图，样例图读取失败。")
    max_width = max(row.shape[1] for row in rows)
    padded_rows: list[np.ndarray] = []
    for row in rows:
        if row.shape[1] < max_width:
            padding = np.full((row.shape[0], max_width - row.shape[1], 3), 34, dtype=np.uint8)
            row = np.hstack([row, padding])
        padded_rows.append(row)
    separator = np.full((8, max_width, 3), 50, dtype=np.uint8)
    canvas_parts: list[np.ndarray] = []
    for idx, row in enumerate(padded_rows):
        if idx > 0:
            canvas_parts.append(separator)
        canvas_parts.append(row)
    comparison = np.vstack(canvas_parts)
    cv2.imwrite(str(output_path), comparison)
    return output_path


def _resize_to_height(image: np.ndarray, target_height: int) -> np.ndarray:
    target_width = int(image.shape[1] * target_height / image.shape[0])
    return cv2.resize(image, (target_width, target_height))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)
