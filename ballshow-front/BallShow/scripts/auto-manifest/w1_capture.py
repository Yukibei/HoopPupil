from __future__ import annotations

import argparse
import json
import os
from dataclasses import asdict
from pathlib import Path
from typing import Any

from dom_capture import capture_page
from models import CliConfig
from vision_gateway import call_vision_gateway


def parse_args() -> CliConfig:
    parser = argparse.ArgumentParser(description="Auto-Manifest W1 capture and vision tool")
    parser.add_argument("url", help="待分析页面 URL，例如 http://localhost/scout")
    parser.add_argument("--output-dir", default="logs/auto-manifest/w1")
    parser.add_argument("--auth-state", default=os.getenv("AUTO_MANIFEST_AUTH_STATE", ""))
    parser.add_argument("--sample-key", default="")
    parser.add_argument("--fixture-dir", default=os.getenv("AUTO_MANIFEST_FIXTURE_DIR", "paper-deliverables/U1-test-fixtures"))
    parser.add_argument("--strict-workbench", action="store_true")
    parser.add_argument("--backend-url", default=os.getenv("AUTO_MANIFEST_BACKEND_URL", "http://localhost:8080"))
    parser.add_argument("--token", default=os.getenv("BALLSHOW_TOKEN", ""))
    parser.add_argument("--model", default=os.getenv("AUTO_MANIFEST_VISION_MODEL", "qwen-vl-plus"))
    parser.add_argument("--prompt-hint", default="")
    parser.add_argument("--timeout-ms", type=int, default=30000)
    parser.add_argument("--skip-vision", action="store_true")
    parser.add_argument("--print-json", action="store_true")
    args = parser.parse_args()
    return CliConfig(
        url=args.url,
        output_dir=Path(args.output_dir),
        auth_state_path=Path(args.auth_state) if args.auth_state else None,
        sample_key=args.sample_key,
        fixture_dir=Path(args.fixture_dir),
        strict_workbench=args.strict_workbench,
        backend_url=args.backend_url,
        token=args.token,
        model=args.model,
        prompt_hint=args.prompt_hint,
        timeout_ms=args.timeout_ms,
        skip_vision=args.skip_vision,
        print_json=args.print_json,
    )


def write_json(path: Path, data: dict[str, Any]) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> int:
    config = parse_args()
    config.output_dir.mkdir(parents=True, exist_ok=True)

    capture = capture_page(
        config.url,
        config.output_dir,
        config.timeout_ms,
        auth_state_path=config.auth_state_path,
        sample_key=config.sample_key,
        fixture_dir=config.fixture_dir,
        strict_workbench=config.strict_workbench,
    )
    capture_json = {
        "url": capture.url,
        "route": capture.route,
        "title": capture.title,
        "screenshotPath": str(capture.screenshot_path),
        "domSnapshot": capture.dom_snapshot,
        "domElements": [asdict(element) for element in capture.dom_elements],
    }
    write_json(config.output_dir / "w1-capture.json", capture_json)

    if config.skip_vision:
        write_json(config.output_dir / "w1-vision.json", {"status": "skipped", "pageSummary": "", "elements": []})
        if getattr(config, "print_json", False):
            print(json.dumps({"status": "ok", "capture": capture_json}, ensure_ascii=True))
        else:
            print(f"status=ok step=w1 capture={config.output_dir / 'w1-capture.json'}")
        return 0

    payload = capture.to_gateway_payload(config.prompt_hint, config.model)
    response = call_vision_gateway(
        config.backend_url,
        payload,
        config.token,
        max(5, config.timeout_ms // 1000),
    )
    write_json(config.output_dir / "w1-vision.json", response)
    if getattr(config, "print_json", False):
        print(json.dumps(response, ensure_ascii=True))
    else:
        status = response.get("status", "ok")
        count = len(response.get("elements", [])) if isinstance(response.get("elements"), list) else 0
        print(f"status={status} step=w1 elements={count} vision={config.output_dir / 'w1-vision.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
