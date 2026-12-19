from __future__ import annotations

from typing import NotRequired, TypedDict


class SetupStepProfile(TypedDict):
    action: str
    payload: dict[str, object]
    summary: str


class ElementProfile(TypedDict):
    role: str
    label: str


class PageProfile(TypedDict):
    title: str
    description: str
    tags: list[str]
    parentPageKey: NotRequired[str]
    setupSteps: NotRequired[list[SetupStepProfile]]
    elements: NotRequired[dict[str, ElementProfile]]
    inputRequired: NotRequired[list[str]]
    inputOptional: NotRequired[list[str]]
    outputFields: NotRequired[list[str]]


GENERIC_TITLES = {"", "HOOP PUPIL", "Hoop Pupil"}

PAGE_PROFILES: dict[str, PageProfile] = {
    "reid-image-search": {
        "title": "ReID图像检索",
        "description": "通过上传球员图片，使用 ReID 技术检索匹配球员",
        "tags": ["图像检索", "ReID图搜", "球员识别", "找相似球员", "以图搜人", "图片搜索"],
        "setupSteps": [
            {"action": "set_form_value", "payload": {"pageKey": "reid-image-search", "fieldKey": "mode", "value": "image"}, "summary": "切换到图片检索"}
        ],
        "elements": {
            "upload-area": {"role": "upload", "label": "上传球员图片"},
            "search-button": {"role": "button", "label": "开始检索"},
            "top-k-input": {"role": "textbox", "label": "检索全库"},
            "result-list": {"role": "result", "label": "匹配结果"},
        },
        "inputRequired": ["image"],
        "inputOptional": ["topK", "matchId"],
        "outputFields": ["playerId", "playerName", "score", "matchCount"],
    },
    "reid-video-search": {
        "title": "ReID视频检索",
        "description": "通过上传比赛视频，检测球员出场时间段",
        "tags": ["视频检索", "ReID视频", "视频搜人", "球员识别", "时间线匹配", "视频搜索"],
        "setupSteps": [
            {"action": "set_form_value", "payload": {"pageKey": "reid-video-search", "fieldKey": "mode", "value": "video"}, "summary": "切换到视频检索"}
        ],
        "elements": {
            "upload-area": {"role": "upload", "label": "上传视频"},
            "frame-interval-select": {"role": "combobox", "label": "抽帧间隔"},
            "submit-button": {"role": "button", "label": "开始检索"},
            "timeline-result": {"role": "result", "label": "时间线匹配"},
        },
        "inputRequired": ["video"],
        "inputOptional": ["frameInterval"],
        "outputFields": ["segmentCount", "topConfidence", "topTimeRange"],
    },
    "scout": {
        "title": "球探对标",
        "description": "上传图片或视频，AI分析动作特征并匹配最接近的NBA球星，生成球探级评估报告",
        "tags": ["球探对标", "球探分析", "球星匹配", "我像哪个球星", "NBA对标", "球探评估", "像谁"],
        "elements": {
            "mode-switch": {"role": "tabs", "label": "模式切换"},
            "upload-area": {"role": "upload", "label": "上传区"},
            "submit-btn": {"role": "button", "label": "开始分析"},
            "result-dashboard": {"role": "result", "label": "对标仪表板"},
            "evaluation-area": {"role": "result", "label": "LLM评价"},
        },
        "inputRequired": ["image_or_video"],
        "inputOptional": ["inputMode"],
        "outputFields": ["reportId", "topStarName", "similarity", "evaluation"],
    },
    "ai-report": {
        "title": "AI球探报告",
        "description": "为指定球员生成 AI 球探报告，包含综合评分和能力分析",
        "tags": ["AI报告", "球探报告", "生成报告", "球员分析", "能力评估", "发展建议"],
        "setupSteps": [
            {"action": "load_builtin_asset", "payload": {"pageKey": "ai-report", "assetKey": "ai-report-player"}, "summary": "导入球员数据"}
        ],
        "elements": {
            "player-select": {"role": "combobox", "label": "球员选择"},
            "season-input": {"role": "textbox", "label": "赛季"},
            "generate-button": {"role": "button", "label": "生成球探报告"},
            "report-detail-card": {"role": "result", "label": "报告详情"},
        },
        "inputRequired": ["playerId"],
        "inputOptional": ["season", "reportType"],
        "outputFields": ["overallScore", "strengths"],
    },
    "ai-video": {
        "title": "AI视频生成",
        "description": "根据素材和创意生成篮球主题AI视频，支持AI创意视频、球员视频生成、视频剪辑",
        "tags": ["视频生成", "AI视频", "生成视频", "做个视频", "视频剪辑", "创意视频", "球员视频"],
        "elements": {
            "tab-bar": {"role": "tabs", "label": "AI创意视频"},
            "prompt-input": {"role": "textbox", "label": "视频内容"},
            "generate-btn": {"role": "button", "label": "开始生成"},
            "creative-form": {"role": "form", "label": "创意表单"},
        },
        "inputRequired": ["prompt"],
        "inputOptional": ["activeTab", "aiProvider"],
        "outputFields": ["taskId", "videoUrl", "status"],
    },
    "ai-avatar": {
        "title": "AI头像生成",
        "description": "上传照片选择篮球风格模板，生成个性化AI头像，支持灌篮高手、NBA2K等多种风格",
        "tags": ["AI头像", "头像生成", "篮球头像", "生成头像", "卡通头像", "设计头像", "换头像"],
        "elements": {
            "upload-area": {"role": "upload", "label": "上传素材"},
            "style-template": {"role": "button", "label": "灌篮高手"},
            "generate-btn": {"role": "button", "label": "生成头像"},
            "result-area": {"role": "result", "label": "生成结果"},
        },
        "inputRequired": ["image"],
        "inputOptional": ["style"],
        "outputFields": ["taskId", "avatarUrl", "status"],
    },
    "shoe-verify": {
        "title": "球鞋AI鉴定",
        "description": "上传球鞋多角度照片，AI从材质、缝线、Logo等维度鉴定真伪，给出置信度和风险摘要",
        "tags": ["球鞋鉴定", "鉴定球鞋", "真假鉴定", "AI鉴定", "鉴定真伪", "这双鞋是真的吗"],
        "parentPageKey": "market",
        "setupSteps": [
            {"action": "set_form_value", "payload": {"pageKey": "market", "fieldKey": "active-tab", "value": "verify"}, "summary": "切换到球鞋鉴定"}
        ],
        "elements": {
            "upload-area": {"role": "upload", "label": "球鞋图片"},
            "verify-btn": {"role": "button", "label": "开始鉴定"},
            "result-card": {"role": "result", "label": "鉴定结果"},
        },
        "inputRequired": ["shoe_images"],
        "inputOptional": [],
        "outputFields": ["authenticity", "confidence", "riskSummary"],
    },
    "player-pk": {
        "title": "球员数据PK",
        "description": "选择两名球员进行多维度数据对比，包含雷达图、柱状图、趋势线等可视化分析",
        "tags": ["数据PK", "球员对比", "对比球员", "谁更强", "球员PK", "数据对比"],
        "elements": {
            "player-select-a": {"role": "combobox", "label": "选择球员A"},
            "player-select-b": {"role": "combobox", "label": "选择球员B"},
            "comparison-chart": {"role": "result", "label": "雷达图"},
        },
        "inputRequired": [],
        "inputOptional": ["playerA", "playerB"],
        "outputFields": ["playerA", "playerB", "comparison"],
    },
    "reid-explain": {
        "title": "ReID可解释性",
        "description": "展示 ReID 识别的关注热区和解释结果，帮助理解模型匹配依据",
        "tags": ["可解释性", "解释一下", "Grad-CAM", "热区分析", "模型关注", "特征热区"],
    },
    "reid-compare": {
        "title": "ReID热区对比",
        "description": "对比两张球员图像的 ReID 特征热区，解释差异和相似区域",
        "tags": ["热区对比", "特征对比", "两张图对比", "对比两个球员", "差异分析"],
    },
    "news": {
        "title": "赛事资讯",
        "description": "浏览篮球赛事新闻资讯，支持多数据源聚合、分类筛选和 AI 摘要",
        "tags": ["赛事资讯", "篮球新闻", "最新赛事", "NBA新闻", "看新闻", "赛事", "赛程"],
    },
}
