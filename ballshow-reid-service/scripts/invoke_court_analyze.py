from __future__ import annotations

import argparse
import json
import time
from contextlib import ExitStack
from datetime import datetime
from pathlib import Path

import requests


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Invoke court analysis APIs and persist the response.")
    parser.add_argument("--video", required=True, help="Absolute or relative video path.")
    parser.add_argument("--annotations", help="Optional normalized shot annotation CSV path (v1 only).")
    parser.add_argument("--service-url", default="http://localhost:8000")
    parser.add_argument("--api-version", choices=("v1", "v2"), default="v2")
    parser.add_argument("--frame-interval", type=int, default=5)
    parser.add_argument("--calibration-mode", choices=("auto", "manual"), default="auto")
    parser.add_argument("--court-type", choices=("indoor", "outdoor"), default="indoor")
    parser.add_argument("--court-side", choices=("auto", "left", "right"), default="auto")
    parser.add_argument("--player-model", default="models/bpdv1.pt")
    parser.add_argument("--disable-scoring", action="store_true", help="Disable scoring detection for v2 route.")
    parser.add_argument("--output-dir", default="output/court")
    parser.add_argument("--log-dir", default="logs/court")
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--retry-delay", type=float, default=3.0)
    return parser


def build_request_url(service_url: str, api_version: str) -> str:
    base = service_url.rstrip("/")
    if api_version == "v2":
        return f"{base}/court/analyze-video-v2"
    return f"{base}/court/analyze-video"


def build_request_params(args: argparse.Namespace) -> dict[str, object]:
    if args.api_version == "v2":
        return {
            "frame_interval": args.frame_interval,
            "court_type": args.court_type,
            "court_side": args.court_side,
            "player_model": args.player_model,
            "enable_scoring": not args.disable_scoring,
        }
    return {
        "frame_interval": args.frame_interval,
        "calibration_mode": args.calibration_mode,
        "court_type": args.court_type,
    }


def build_artifact_paths(
    video_path: Path,
    api_version: str,
    output_dir: Path,
    log_dir: Path,
    timestamp: str,
) -> tuple[Path, Path]:
    del video_path
    response_path = output_dir / f"court_analysis_{api_version}_{timestamp}.json"
    log_path = log_dir / f"court_analyze_{api_version}_{timestamp}.log"
    return response_path, log_path


def main() -> None:
    args = build_parser().parse_args()
    video_path = Path(args.video).resolve()
    if not video_path.exists():
        raise SystemExit(f"Video not found: {video_path}")
    annotation_path = Path(args.annotations).resolve() if args.annotations else None
    if annotation_path is not None and not annotation_path.exists():
        raise SystemExit(f"Annotation CSV not found: {annotation_path}")
    if args.api_version == "v2" and annotation_path is not None:
        raise SystemExit("Annotations are only supported by /court/analyze-video (v1).")

    output_dir = Path(args.output_dir)
    log_dir = Path(args.log_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    log_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    response_path, log_path = build_artifact_paths(
        video_path=video_path,
        api_version=args.api_version,
        output_dir=output_dir,
        log_dir=log_dir,
        timestamp=timestamp,
    )
    url = build_request_url(args.service_url, args.api_version)
    params = build_request_params(args)

    response = _post_with_retries(
        url=url,
        params=params,
        video_path=video_path,
        annotation_path=annotation_path,
        retries=args.retries,
        retry_delay=args.retry_delay,
    )

    log_payload = {
        "url": url,
        "params": params,
        "api_version": args.api_version,
        "status_code": response.status_code,
        "video": str(video_path),
        "annotations": str(annotation_path) if annotation_path is not None else None,
        "response_path": str(response_path),
    }

    if response.headers.get("content-type", "").startswith("application/json"):
        body = response.json()
        response_path.write_text(json.dumps(body, ensure_ascii=False, indent=2), encoding="utf-8")
        log_payload["response"] = body
    else:
        text = response.text
        response_path.write_text(text, encoding="utf-8")
        log_payload["response_text"] = text

    log_path.write_text(json.dumps(log_payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"status={response.status_code}")
    print(f"response={response_path}")
    print(f"log={log_path}")
    if response.status_code >= 400:
        raise SystemExit(response.status_code)


def _post_with_retries(
    url: str,
    params: dict[str, object],
    video_path: Path,
    annotation_path: Path | None,
    retries: int,
    retry_delay: float,
) -> requests.Response:
    last_error: Exception | None = None
    attempts = max(1, retries)
    for attempt in range(1, attempts + 1):
        try:
            with ExitStack() as stack:
                video_handle = stack.enter_context(video_path.open("rb"))
                files = {"file": (video_path.name, video_handle, "video/mp4")}
                if annotation_path is not None:
                    annotation_handle = stack.enter_context(annotation_path.open("rb"))
                    files["annotation_file"] = (annotation_path.name, annotation_handle, "text/csv")
                return requests.post(url, params=params, files=files, timeout=1800)
        except requests.RequestException as exc:
            last_error = exc
            if attempt >= attempts:
                break
            print(f"retrying analyze-video request: attempt={attempt}/{attempts} delay={retry_delay}s error={exc}")
            time.sleep(retry_delay)
    if last_error is not None:
        raise last_error
    raise RuntimeError("analyze-video request failed without an explicit error.")


if __name__ == "__main__":
    main()
