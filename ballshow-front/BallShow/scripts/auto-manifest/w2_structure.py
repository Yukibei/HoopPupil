from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Mapping, cast

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))
sys.path.insert(0, str(CURRENT_DIR / "structure"))

from builder import W2Output, build_structure


def load_json(path: Path) -> Mapping[str, object]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} is not a JSON object")
    return cast(Mapping[str, object], value)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Auto-Manifest W2 structure and capability inference")
    parser.add_argument("--capture-json", default="logs/auto-manifest/w1/w1-capture.json")
    parser.add_argument("--vision-json", default="logs/auto-manifest/w1/w1-vision.json")
    parser.add_argument("--output-dir", default="logs/auto-manifest/w2")
    parser.add_argument("--print-json", action="store_true")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    capture = load_json(Path(args.capture_json))
    vision_path = Path(args.vision_json)
    vision: Mapping[str, object] = load_json(vision_path) if vision_path.exists() else {}
    output: W2Output = build_structure(capture, vision)
    (output_dir / "w2-structure.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    if args.print_json:
        print(json.dumps(output, ensure_ascii=True))
    else:
        print(
            "status={status} step=w2 elements={elements} buttons={buttons} results={results} output={output}".format(
                status=output["status"],
                elements=len(output["elements"]),
                buttons=len(output["capabilities"]["buttons"]),
                results=len(output["capabilities"]["results"]),
                output=output_dir / "w2-structure.json",
            )
        )
    return 0 if output["status"] == "ok" else 1


if __name__ == "__main__":
    raise SystemExit(main())
