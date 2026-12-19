from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ElementSpec:
    role: str
    label: str


@dataclass(frozen=True)
class SampleTruth:
    sample_key: str
    source_path: str
    page_key: str
    route: str
    title: str
    description: str
    intent_tags: tuple[str, ...]
    parent_page_key: str
    setup_actions: tuple[str, ...]
    elements: tuple[ElementSpec, ...]
    capability_groups: tuple[str, ...]
    script_actions: tuple[str, ...]
    trigger_labels: tuple[str, ...]
    input_required: tuple[str, ...]
    input_optional: tuple[str, ...]
    output_fields: tuple[str, ...]
    risk_level: str
    requires_confirm: bool


FRONT = "ballshow-front/BallShow/src/components/ai-agent"

SAMPLES: tuple[SampleTruth, ...] = (
    SampleTruth(
        sample_key="reid-image",
        source_path=f"{FRONT}/knowledge/capabilityDirectory.js; {FRONT}/page-adapters/reidImageSearchAdapter.js",
        page_key="reid-image-search",
        route="/reid/smart-search",
        title="ReID图像检索",
        description="通过上传球员图片，使用 ReID 技术检索匹配球员",
        intent_tags=("图搜", "球员检索", "上传图片搜索", "找球员", "识别球员", "图片搜索"),
        parent_page_key="",
        setup_actions=("set_form_value",),
        elements=(
            ElementSpec("upload", "上传球员图片"),
            ElementSpec("button", "开始检索"),
            ElementSpec("textbox", "检索全库"),
            ElementSpec("result", "匹配结果"),
        ),
        capability_groups=("upload", "forms", "buttons", "results"),
        script_actions=("navigate", "upload_user_asset", "trigger_button", "read_result_summary"),
        trigger_labels=("开始检索",),
        input_required=("image",),
        input_optional=("topK", "matchId"),
        output_fields=("playerId", "playerName", "score", "matchCount"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="reid-video",
        source_path=f"{FRONT}/knowledge/capabilityDirectory.js; {FRONT}/page-adapters/reidVideoSearchAdapter.js",
        page_key="reid-video-search",
        route="/reid/smart-search",
        title="ReID视频检索",
        description="通过上传比赛视频，检测球员出场时间段",
        intent_tags=("视频检索", "视频搜索", "视频中找球员", "时间线检索", "视频分析", "上传视频搜索"),
        parent_page_key="",
        setup_actions=("set_form_value",),
        elements=(
            ElementSpec("upload", "上传视频"),
            ElementSpec("combobox", "抽帧间隔"),
            ElementSpec("button", "开始检索"),
            ElementSpec("result", "时间线匹配"),
        ),
        capability_groups=("upload", "forms", "buttons", "results"),
        script_actions=("navigate", "upload_user_asset", "set_form_value", "trigger_button"),
        trigger_labels=("开始检索",),
        input_required=("video",),
        input_optional=("frameInterval",),
        output_fields=("segmentCount", "topConfidence", "topTimeRange"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="scout",
        source_path=f"{FRONT}/manifests/scoutManifest.js",
        page_key="scout",
        route="/ai-pose/scout",
        title="球探对标",
        description="上传图片或视频，AI分析动作特征并匹配最接近的NBA球星，生成球探级评估报告",
        intent_tags=("球探对标", "球探分析", "像哪个球星", "球星匹配", "NBA对标", "球探评估"),
        parent_page_key="",
        setup_actions=(),
        elements=(
            ElementSpec("tabs", "模式切换"),
            ElementSpec("upload", "上传区"),
            ElementSpec("button", "开始分析"),
            ElementSpec("result", "对标仪表板"),
            ElementSpec("result", "LLM评价"),
        ),
        capability_groups=("upload", "buttons", "results"),
        script_actions=("navigate", "upload_user_asset", "highlight", "trigger_button"),
        trigger_labels=("开始分析",),
        input_required=("image_or_video",),
        input_optional=("inputMode",),
        output_fields=("reportId", "topStarName", "similarity", "evaluation"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="ai-report",
        source_path=f"{FRONT}/knowledge/capabilityDirectory.js; {FRONT}/page-adapters/aiReportAdapter.js",
        page_key="ai-report",
        route="/basketball/ai-report",
        title="AI球探报告",
        description="为指定球员生成 AI 球探报告，包含综合评分和能力分析",
        intent_tags=("球探报告", "生成报告", "球员分析", "综合评价", "AI报告", "能力分析"),
        parent_page_key="",
        setup_actions=("load_builtin_asset",),
        elements=(
            ElementSpec("combobox", "球员选择"),
            ElementSpec("textbox", "赛季"),
            ElementSpec("button", "生成球探报告"),
            ElementSpec("result", "报告详情"),
        ),
        capability_groups=("forms", "buttons", "results"),
        script_actions=("navigate", "load_builtin_asset", "trigger_button", "read_result_summary"),
        trigger_labels=("生成球探报告",),
        input_required=("playerId",),
        input_optional=("season", "reportType"),
        output_fields=("overallScore", "strengths"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="ai-video",
        source_path=f"{FRONT}/manifests/aiVideoManifest.js",
        page_key="ai-video",
        route="/ai-video",
        title="AI视频生成",
        description="根据素材和创意生成篮球主题AI视频，支持AI创意视频、球员视频生成、视频剪辑",
        intent_tags=("视频生成", "生成视频", "AI视频", "做个视频", "球员视频", "视频剪辑"),
        parent_page_key="",
        setup_actions=(),
        elements=(
            ElementSpec("tabs", "AI创意视频"),
            ElementSpec("textbox", "视频内容"),
            ElementSpec("button", "开始生成"),
            ElementSpec("form", "创意表单"),
        ),
        capability_groups=("forms", "buttons"),
        script_actions=("navigate", "set_form_value", "highlight", "trigger_button"),
        trigger_labels=("开始生成",),
        input_required=("prompt",),
        input_optional=("activeTab", "aiProvider"),
        output_fields=("taskId", "videoUrl", "status"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="ai-avatar",
        source_path=f"{FRONT}/manifests/aiAvatarManifest.js",
        page_key="ai-avatar",
        route="/ai-avatar",
        title="AI头像生成",
        description="上传照片选择篮球风格模板，生成个性化AI头像，支持灌篮高手、NBA2K等多种风格",
        intent_tags=("AI头像", "生成头像", "头像生成", "换头像", "篮球头像", "设计头像"),
        parent_page_key="",
        setup_actions=(),
        elements=(
            ElementSpec("upload", "上传素材"),
            ElementSpec("button", "灌篮高手"),
            ElementSpec("button", "生成头像"),
            ElementSpec("result", "生成结果"),
        ),
        capability_groups=("upload", "forms", "buttons", "results"),
        script_actions=("navigate", "upload_user_asset", "set_form_value", "trigger_button", "read_result_summary"),
        trigger_labels=("生成头像",),
        input_required=("image",),
        input_optional=("style",),
        output_fields=("taskId", "avatarUrl", "status"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="shoe-verify",
        source_path=f"{FRONT}/manifests/shoeVerifyManifest.js",
        page_key="shoe-verify",
        route="/lifestyle/market",
        title="球鞋AI鉴定",
        description="上传球鞋多角度照片，AI从材质、缝线、Logo等维度鉴定真伪，给出置信度和风险摘要",
        intent_tags=("球鞋鉴定", "鉴定球鞋", "真假鉴定", "AI鉴定", "鉴定真伪", "这双鞋是真的吗"),
        parent_page_key="market",
        setup_actions=("set_form_value",),
        elements=(
            ElementSpec("upload", "球鞋图片"),
            ElementSpec("button", "开始鉴定"),
            ElementSpec("result", "鉴定结果"),
        ),
        capability_groups=("upload", "buttons", "results"),
        script_actions=("navigate", "set_form_value", "upload_user_asset", "trigger_button"),
        trigger_labels=("开始鉴定",),
        input_required=("shoe_images",),
        input_optional=(),
        output_fields=("authenticity", "confidence", "riskSummary"),
        risk_level="low",
        requires_confirm=False,
    ),
    SampleTruth(
        sample_key="player-pk",
        source_path=f"{FRONT}/manifests/playerPkManifest.js",
        page_key="player-pk",
        route="/basketball/pk",
        title="球员数据PK",
        description="选择两名球员进行多维度数据对比，包含雷达图、柱状图、趋势线等可视化分析",
        intent_tags=("数据PK", "球员对比", "对比球员", "数据对比", "谁更强", "球员PK"),
        parent_page_key="",
        setup_actions=(),
        elements=(
            ElementSpec("combobox", "选择球员A"),
            ElementSpec("combobox", "选择球员B"),
            ElementSpec("result", "雷达图"),
        ),
        capability_groups=("forms", "results"),
        script_actions=("navigate", "highlight"),
        trigger_labels=(),
        input_required=(),
        input_optional=("playerA", "playerB"),
        output_fields=("playerA", "playerB", "comparison"),
        risk_level="low",
        requires_confirm=False,
    ),
)
