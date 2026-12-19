from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Mapping, cast

CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

from ground_truth import SAMPLES
from reporter import write_outputs
from scoring import score_sample


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Auto-Manifest W5 field accuracy evaluation")
    parser.add_argument("--w4-dir", default="logs/auto-manifest/w4")
    parser.add_argument("--attempt", default="1")
    parser.add_argument("--output-dir", default="logs/auto-manifest/w5")
    parser.add_argument("--paper-dir", default="paper-deliverables")
    parser.add_argument("--print-json", action="store_true")
    return parser.parse_args()


def load_manifest(path: Path) -> Mapping[str, object]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict):
        raise ValueError(f"{path} is not a JSON object")
    if payload.get("status") != "ok":
        raise ValueError(f"{path} status is not ok")
    manifest = payload.get("manifest")
    if not isinstance(manifest, dict):
        raise ValueError(f"{path} missing manifest object")
    return cast(Mapping[str, object], manifest)


def manifest_path(w4_dir: Path, sample_key: str, attempt: str) -> Path:
    return w4_dir / sample_key / f"attempt-{attempt}" / "w3" / "w3-manifest.json"


def main() -> int:
    args = parse_args()
    w4_dir = Path(args.w4_dir)
    sample_scores = []
    for truth in SAMPLES:
        path = manifest_path(w4_dir, truth.sample_key, args.attempt)
        if not path.exists():
            print(f"[ERROR] missing W4 artifact: {path}", file=sys.stderr)
            return 1
        sample_scores.append(score_sample(truth, load_manifest(path)))

    outputs = write_outputs(Path(args.output_dir), Path(args.paper_dir), sample_scores)
    average = sum(score.average for score in sample_scores) / len(sample_scores)
    result = {"status": "ok", "samples": len(sample_scores), "average": round(average, 4), "outputs": outputs}
    if args.print_json:
        print(json.dumps(result, ensure_ascii=True))
    else:
        print(
            "status=ok step=w5 samples={samples} average={average:.4f} report={report}".format(
                samples=result["samples"],
                average=result["average"],
                report=outputs["report"],
            )
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
