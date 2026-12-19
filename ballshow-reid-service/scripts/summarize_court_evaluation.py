from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.court.support.evaluation_summary import (
    aggregate_evaluations,
    build_csv_rows,
    collect_evaluation_files,
    load_evaluation_entries,
    render_markdown_report,
)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Summarize offline court calibration results.")
    parser.add_argument("--results-dir", default="output/court")
    parser.add_argument("--summary-dir", default="output/court/evaluation")
    parser.add_argument("--log-dir", default="logs/court")
    parser.add_argument("--all-runs", action="store_true", help="Include all runs instead of only the latest run per video.")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    results_dir = Path(args.results_dir)
    summary_dir = Path(args.summary_dir)
    log_dir = Path(args.log_dir)
    summary_dir.mkdir(parents=True, exist_ok=True)
    log_dir.mkdir(parents=True, exist_ok=True)

    paths = collect_evaluation_files(results_dir, latest_only=not args.all_runs)
    entries, skipped = load_evaluation_entries(paths)
    if not entries:
        raise SystemExit("No valid court analysis result files were found.")

    summary = aggregate_evaluations(entries)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    markdown_path = summary_dir / f"court_evaluation_summary_{timestamp}.md"
    csv_path = summary_dir / f"court_evaluation_summary_{timestamp}.csv"
    log_path = log_dir / f"court_evaluation_summary_{timestamp}.log"

    markdown_path.write_text(render_markdown_report(entries, summary), encoding="utf-8")
    with csv_path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerows(build_csv_rows(entries))

    log_payload = {
        "results_dir": str(results_dir),
        "summary_dir": str(summary_dir),
        "run_mode": "all" if args.all_runs else "latest_only",
        "entry_count": len(entries),
        "skipped": skipped,
        "markdown_path": str(markdown_path),
        "csv_path": str(csv_path),
    }
    log_path.write_text(json.dumps(log_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"entries={len(entries)}")
    print(f"skipped={len(skipped)}")
    print(f"markdown={markdown_path}")
    print(f"csv={csv_path}")
    print(f"log={log_path}")


if __name__ == "__main__":
    main()
