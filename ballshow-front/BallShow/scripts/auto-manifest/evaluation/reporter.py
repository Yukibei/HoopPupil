from __future__ import annotations

import csv
import json
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path
from typing import Sequence

from scoring import FIELD_NAMES, SampleScore


THRESHOLDS = {
    "pageKey": 1.0,
    "route": 1.0,
    "title": 0.95,
    "description": 0.85,
    "intentTags": 0.75,
    "capabilities": 0.80,
    "scripts": 0.60,
}

FIELD_LABELS = {
    "pageKey": "pageKey",
    "route": "route",
    "title": "title",
    "description": "description",
    "intentTags": "intentTags",
    "parentPageKey": "parentPageKey",
    "setupSteps": "setupSteps",
    "elements": "elements",
    "capabilities": "capabilities",
    "scripts": "scripts",
    "inputSchema": "inputSchema",
    "outputSchema": "outputSchema",
    "riskAndConfirm": "riskLevel / requiresConfirm",
}


@dataclass(frozen=True)
class FieldSummary:
    field: str
    accuracy: float
    threshold: str
    status: str
    gap: float
    gap_share: float


def average_field_scores(sample_scores: Sequence[SampleScore]) -> dict[str, float]:
    return {
        field: round(sum(score.scores[field] for score in sample_scores) / len(sample_scores), 4)
        for field in FIELD_NAMES
    }


def build_field_summary(field_scores: dict[str, float]) -> list[FieldSummary]:
    gaps = {field: round(max(0.0, 1.0 - score), 4) for field, score in field_scores.items()}
    total_gap = sum(gaps.values()) or 1.0
    summary: list[FieldSummary] = []
    for field in FIELD_NAMES:
        threshold = THRESHOLDS.get(field)
        status = "PASS" if threshold is None or field_scores[field] >= threshold else "FAIL"
        summary.append(
            FieldSummary(
                field=field,
                accuracy=field_scores[field],
                threshold=f"{threshold:.2f}" if threshold is not None else "-",
                status=status,
                gap=gaps[field],
                gap_share=round(gaps[field] / total_gap, 4),
            )
        )
    return summary


def write_csv(path: Path, rows: Sequence[dict[str, object]], fieldnames: Sequence[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def write_outputs(output_dir: Path, paper_dir: Path, sample_scores: Sequence[SampleScore]) -> dict[str, str]:
    output_dir.mkdir(parents=True, exist_ok=True)
    paper_dir.mkdir(parents=True, exist_ok=True)
    field_scores = average_field_scores(sample_scores)
    field_summary = build_field_summary(field_scores)
    sample_rows = [
        {
            "sample": score.sample_key,
            "average": score.average,
            **{field: score.scores[field] for field in FIELD_NAMES},
            "trigger": score.notes["trigger"],
        }
        for score in sample_scores
    ]
    field_rows = [asdict(item) for item in field_summary]
    pareto_rows = sorted(field_rows, key=lambda row: float(row["gap"]), reverse=True)

    field_csv = output_dir / "field-scores.csv"
    sample_csv = output_dir / "sample-scores.csv"
    pareto_csv = output_dir / "pareto.csv"
    detail_json = output_dir / "w5-evaluation.json"
    paper_table4 = paper_dir / "U1-W5-table-4-field-accuracy.csv"
    paper_table5 = paper_dir / "U1-W5-table-5-sample-accuracy.csv"
    paper_figure5 = paper_dir / "U1-W5-figure-5-pareto.csv"
    report_path = paper_dir / "U1-W5-accuracy-report.md"

    write_csv(field_csv, field_rows, ("field", "accuracy", "threshold", "status", "gap", "gap_share"))
    write_csv(sample_csv, sample_rows, ("sample", "average", *FIELD_NAMES, "trigger"))
    write_csv(pareto_csv, pareto_rows, ("field", "accuracy", "threshold", "status", "gap", "gap_share"))
    write_csv(paper_table4, field_rows, ("field", "accuracy", "threshold", "status", "gap", "gap_share"))
    write_csv(paper_table5, sample_rows, ("sample", "average", *FIELD_NAMES, "trigger"))
    write_csv(paper_figure5, pareto_rows, ("field", "accuracy", "threshold", "status", "gap", "gap_share"))
    detail_json.write_text(
        json.dumps(
            {
                "fieldScores": field_scores,
                "samples": sample_rows,
                "pareto": pareto_rows,
                "fieldCountPolicy": "13 fields, riskLevel and requiresConfirm are merged; interpretResult is non-JSON and excluded.",
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    write_report(report_path, field_summary, sample_scores)
    return {
        "fieldCsv": str(field_csv),
        "sampleCsv": str(sample_csv),
        "paretoCsv": str(pareto_csv),
        "detailJson": str(detail_json),
        "report": str(report_path),
        "table4": str(paper_table4),
        "table5": str(paper_table5),
        "figure5": str(paper_figure5),
    }


def pct(value: float) -> str:
    return f"{value * 100:.1f}%"


def write_report(path: Path, field_summary: Sequence[FieldSummary], sample_scores: Sequence[SampleScore]) -> None:
    pass_count = sum(1 for item in field_summary if item.status == "PASS")
    threshold_items = [item for item in field_summary if item.threshold != "-"]
    threshold_pass = sum(1 for item in threshold_items if item.status == "PASS")
    top_gaps = [item for item in sorted(field_summary, key=lambda item: item.gap, reverse=True) if item.gap > 0][:5]
    top_gap_labels = "、".join(FIELD_LABELS[item.field] for item in top_gaps[:3]) or "无显著误差"
    lines = [
        "# U1 W5 13 字段准确率正式评测报告",
        "",
        f"> 生成时间：{date.today().isoformat()}  ",
        "> 口径：8 样本 W4 gate 产物 attempt-1；13 字段中将 `riskLevel` 与 `requiresConfirm` 合并为 `riskAndConfirm`；`interpretResult` 是函数字段，不进入 JSON 自动对照。",
        "",
        "## 结论",
        "",
        f"- 13 字段平均通过项：{pass_count}/13。",
        f"- spec-U1 5.2 明确门槛字段通过项：{threshold_pass}/{len(threshold_items)}。",
        f"- W4 登录态污染已消除，本轮评测主要剩余误差来自：{top_gap_labels}。",
        "",
        "## 表 4：字段准确率",
        "",
        "| 字段 | 准确率 | 门槛 | 状态 | 误差占比 |",
        "|---|---:|---:|---|---:|",
    ]
    for item in field_summary:
        threshold = item.threshold if item.threshold == "-" else pct(float(item.threshold))
        lines.append(f"| {FIELD_LABELS[item.field]} | {pct(item.accuracy)} | {threshold} | {item.status} | {pct(item.gap_share)} |")
    lines.extend([
        "",
        "## 表 5：样本平均准确率",
        "",
        "| 样本 | 平均准确率 | trigger_button 抽取 |",
        "|---|---:|---|",
    ])
    for score in sample_scores:
        lines.append(f"| {score.sample_key} | {pct(score.average)} | {score.notes['trigger']} |")
    lines.extend([
        "",
        "## 图 5：Pareto 误差来源",
        "",
        "| 排名 | 字段 | 缺口 | 误差占比 |",
        "|---:|---|---:|---:|",
    ])
    for index, item in enumerate(top_gaps, start=1):
        lines.append(f"| {index} | {FIELD_LABELS[item.field]} | {pct(item.gap)} | {pct(item.gap_share)} |")
    lines.extend(["", "## 后续优化建议", ""])
    recommendations = [
        "继续为 `elements` 增加 data-agent-key / aria-label 对齐，减少上传区、结果区、模式切换控件的语义混淆。",
        "对 `intentTags` 做同义词归一，例如“图搜 / 图像检索”“PK / 对比”等短词族合并。",
        "为 `scripts` 增加页面 profile 的主流程模板，保留自动抽取主按钮，同时减少模式切换按钮进入主流程的概率。",
    ]
    for index, item in enumerate(recommendations, start=1):
        lines.append(f"{index}. {item}")
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")
