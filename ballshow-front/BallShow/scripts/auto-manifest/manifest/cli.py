from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import cast

from generator import W3Result, generate


def load_json(path: Path) -> dict[str, object]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} is not a JSON object")
    return cast(dict[str, object], value)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Auto-Manifest W3 manifest generation")
    parser.add_argument("--w2-json", default="logs/auto-manifest/w2/w2-structure.json")
    parser.add_argument("--output-dir", default="logs/auto-manifest/w3")
    parser.add_argument("--manifest-output-dir", default="")
    parser.add_argument("--import-path", default="../manifest/createPageManifest.js")
    parser.add_argument("--page-key", default="")
    parser.add_argument("--route", default="")
    parser.add_argument("--print-json", action="store_true")
    return parser.parse_args()


def write_result(output_dir: Path, result: W3Result) -> Path:
    output_dir.mkdir(parents=True, exist_ok=True)
    result_path = output_dir / "w3-manifest.json"
    result_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result_path


def main() -> int:
    args = parse_args()
    output_dir = Path(args.output_dir)
    manifest_output_dir = Path(args.manifest_output_dir) if args.manifest_output_dir else output_dir / "generated-manifests"
    result = generate(
        load_json(Path(args.w2_json)),
        output_dir=manifest_output_dir,
        import_path=args.import_path,
        page_key=args.page_key,
        route=args.route,
    )
    result_path = write_result(output_dir, result)
    if args.print_json:
        print(json.dumps(result, ensure_ascii=True))
    else:
        manifest = result["manifest"]
        print(
            "status={status} step=w3 pageKey={page_key} route={route} output={output}".format(
                status=result["status"],
                page_key=manifest["pageKey"],
                route=manifest["route"],
                output=result_path,
            )
        )
    return 0 if result["status"] == "ok" else 1


if __name__ == "__main__":
    raise SystemExit(main())
