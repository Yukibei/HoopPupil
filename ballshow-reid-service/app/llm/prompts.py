"""Prompt 模板库 —— 为各种 LLM 调用场景构建结构化 Prompt。

所有 Prompt 构建函数返回纯字符串，不依赖特定 LLM 厂商格式。
"""

from __future__ import annotations


def build_pose_advice_prompt(
    action_type: str,
    action_label: str,
    tech_score: float,
    safety_score: float,
    stage_analyses: list[dict],
    safety_diagnoses: list[dict],
) -> str:
    """构建动作优化建议 Prompt。

    参数:
        action_type: 动作英文标识。
        action_label: 动作中文标签。
        tech_score: 技术评分 0-100。
        safety_score: 安全评分 0-100。
        stage_analyses: 各阶段分析结果字典列表。
        safety_diagnoses: 安全诊断结果字典列表。

    返回:
        完整的 Prompt 字符串。
    """
    stage_text = _format_stages(stage_analyses)
    safety_text = _format_safety(safety_diagnoses)

    return (
        f"你是一位专业的篮球运动教练和运动科学专家。\n"
        f"请根据以下姿态分析数据，给出具体可执行的训练建议。\n\n"
        f"## 动作信息\n"
        f"- 动作类型: {action_label}（{action_type}）\n"
        f"- 技术评分: {tech_score:.1f}/100\n"
        f"- 安全评分: {safety_score:.1f}/100\n\n"
        f"## 分阶段分析\n{stage_text}\n\n"
        f"## 安全诊断\n{safety_text}\n\n"
        f"## 请给出建议\n"
        f"1. 针对评分最低的阶段，给出 2-3 条具体的纠正方法\n"
        f"2. 如有安全风险，给出预防建议\n"
        f"3. 推荐 1-2 个针对性训练动作\n"
        f"4. 请用中文回答，保持简洁实用（200字以内）"
    )


def build_scout_evaluation_prompt(
    body_features: dict,
    tech_scores: dict,
    style_tags: list[str],
    top_stars: list[dict],
) -> str:
    """构建球探评价 Prompt。

    参数:
        body_features: 身体特征数据。
        tech_scores: 各项技术评分。
        style_tags: 风格标签列表。
        top_stars: 最匹配的球星列表。

    返回:
        完整的 Prompt 字符串。
    """
    features_text = "\n".join(f"- {k}: {v}" for k, v in body_features.items())
    scores_text = "\n".join(f"- {k}: {v:.1f}" for k, v in tech_scores.items())
    stars_text = "\n".join(
        f"- {s.get('name', '未知')} (相似度: {s.get('similarity', 0):.2f})"
        for s in top_stars
    )
    tags_text = "、".join(style_tags) if style_tags else "暂无"

    return (
        f"你是一位 NBA 级别的球探，请根据以下数据撰写球员评估报告。\n\n"
        f"## 身体特征\n{features_text}\n\n"
        f"## 技术评分\n{scores_text}\n\n"
        f"## 球风标签\n{tags_text}\n\n"
        f"## 最相似球星\n{stars_text}\n\n"
        f"## 请撰写\n"
        f"1. 球员整体评价（50字）\n"
        f"2. 突出优势和需改进方面\n"
        f"3. 发展建议\n"
        f"请用中文回答，语言专业但通俗易懂（300字以内）"
    )


def build_safety_advice_prompt(safety_diagnoses: list[dict]) -> str:
    """构建安全防护建议 Prompt。

    参数:
        safety_diagnoses: 安全诊断结果字典列表。

    返回:
        完整的 Prompt 字符串。
    """
    safety_text = _format_safety(safety_diagnoses)

    return (
        f"你是一位运动康复专家和物理治疗师。\n"
        f"请根据以下运动安全诊断数据，给出专业的防护建议。\n\n"
        f"## 安全诊断\n{safety_text}\n\n"
        f"## 请给出建议\n"
        f"1. 对每项风险给出具体的防护措施\n"
        f"2. 推荐赛前热身动作\n"
        f"3. 推荐赛后拉伸方法\n"
        f"请用中文回答，保持简洁实用（200字以内）"
    )


# ---------- 内部格式化函数 ----------


def _format_stages(stages: list[dict]) -> str:
    """将阶段分析列表格式化为文本。"""
    if not stages:
        return "（无阶段分析数据）"

    lines: list[str] = []
    for s in stages:
        name = s.get("stage_name", "未知")
        score = s.get("user_score", 0)
        deviation = s.get("deviation", "")
        lines.append(f"- {name}: {score:.1f}/100 — {deviation}")
    return "\n".join(lines)


def _format_safety(diagnoses: list[dict]) -> str:
    """将安全诊断列表格式化为文本。"""
    if not diagnoses:
        return "（无安全风险）"

    lines: list[str] = []
    for d in diagnoses:
        joint = d.get("joint_name", "未知")
        angle = d.get("current_angle", 0)
        risk = d.get("risk_level", "unknown")
        safe = d.get("safe_range", [0, 0])
        injury = d.get("injury_type", "")
        lines.append(
            f"- {joint}: 当前角度 {angle:.1f}°, "
            f"安全范围 {safe[0]}-{safe[1]}°, "
            f"风险等级 {risk}, 可能伤病: {injury}"
        )
    return "\n".join(lines)
