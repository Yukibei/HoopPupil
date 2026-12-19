from __future__ import annotations

import re

from models import DomElement


KEY_RE = re.compile(r"[^a-z0-9]+")
CAMEL_RE = re.compile(r"([a-z0-9])([A-Z])")
GENERATED_KEY_RE = re.compile(r"^(button|generic|textbox|combobox|upload|link)-\d+$")

ROLE_ALIASES = {"input": "textbox", "textarea": "textbox", "select": "combobox", "tab": "tabs"}

LABEL_TOKENS = {
    "产品能力": "product-capability",
    "视觉档案": "visual-archive",
    "社区反馈": "community-feedback",
    "进入登录": "enter-login",
    "进入系统": "enter-system",
    "查看能力": "view-capability",
    "向下查看": "scroll-capability",
    "内容预览": "content-preview",
    "上传": "upload",
    "图片": "image",
    "视频": "video",
    "文件": "file",
    "素材": "asset",
    "开始": "start",
    "分析": "analyze",
    "生成": "generate",
    "鉴定": "verify",
    "搜索": "search",
    "提交": "submit",
    "结果": "result",
    "报告": "report",
    "仪表板": "dashboard",
    "列表": "list",
    "详情": "detail",
    "分类": "category",
    "模式": "mode",
    "切换": "switch",
    "表单": "form",
    "球探": "scout",
    "球鞋": "shoe",
    "资讯": "news",
    "档案": "archive",
    "预览": "preview",
    "SCROLL": "scroll",
}

UPLOAD_KEYWORDS = ("上传", "upload", "文件")
FORM_KEYWORDS = ("表单", "输入", "筛选", "分类", "模式", "切换", "选择", "tab")
RESULT_KEYWORDS = ("结果", "报告", "摘要", "详情", "列表", "仪表板", "预览", "档案", "资讯", "明细")

GLOBAL_FRAME_SELECTORS = (
    "#breadcrumb-container",
    "#ruo-yi-git",
    "a:has-text(\"首页\")",
    "a:has-text(\"数据大屏\")",
    "a:has-text(\"一键集锦\")",
    "button:has-text(\"LOBSTER AI",
)
GLOBAL_FRAME_LABELS = (
    "智瞳篮途 HOOP PUPIL",
    "搜索页面 / 功能 / 路由",
    "聊天消息",
    "HOVER ME CHECK IT ON GITHUB",
    "打开小龙虾聊天窗口",
    "首页",
    "面包屑",
    "Refresh",
)
GLOBAL_MENU_PHRASES = ("AI 能力中心", "生活广场", "调试入口", "球迷社区")


def text_of(value: object) -> str:
    return value if isinstance(value, str) else ""


def normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip()).lower()


def clean_key(value: str) -> str:
    normalized = CAMEL_RE.sub(r"\1-\2", value.replace("_", "-")).lower()
    return KEY_RE.sub("-", normalized).strip("-")


def is_generated_key(value: str) -> bool:
    return bool(GENERATED_KEY_RE.match(value))


def label_token(label: str, text: str) -> str:
    merged = f"{label} {text}".strip()
    tokens: list[str] = []
    for phrase, token in LABEL_TOKENS.items():
        if phrase in merged and token not in tokens:
            tokens.append(token)
    if tokens:
        return "-".join(tokens[:4])

    ascii_key = clean_key(merged)
    if ascii_key and not re.fullmatch(r"[0-9-]+", ascii_key):
        return ascii_key[:64].strip("-")
    return ""


def canonical_role(role: str, label: str, text: str) -> str:
    raw_role = ROLE_ALIASES.get(role.lower(), role.lower() or "generic")
    merged = f"{label} {text}"
    if any(keyword in merged for keyword in UPLOAD_KEYWORDS):
        return "upload" if raw_role in ("textbox", "generic", "upload") else raw_role
    if raw_role in ("button", "textbox", "combobox", "link", "upload", "tabs", "form", "list", "result", "display"):
        return raw_role
    if any(keyword in merged for keyword in RESULT_KEYWORDS):
        return "result"
    if any(keyword in merged for keyword in FORM_KEYWORDS):
        return "form"
    return raw_role


def looks_like_global_frame(key: str, role: str, label: str, text: str, selector: str, x: float, y: float) -> bool:
    merged = f"{label} {text}"
    has_position = x > 0 or y > 0
    if key.startswith(("nav-", "link-hoop-pupil", "button-lobster", "button-refresh")):
        return True
    if any(pattern in selector for pattern in GLOBAL_FRAME_SELECTORS):
        return True
    if any(global_label == label for global_label in GLOBAL_FRAME_LABELS):
        return True
    if has_position and y < 82 and role in ("button", "link", "textbox", "result"):
        return True
    if has_position and x < 225 and role in ("link", "result") and y < 780:
        return True
    if x > 1000 and any(label_part in merged for label_part in ("LOBSTER", "小龙虾", "GitHub", "聊天消息")):
        return True
    return role == "result" and sum(1 for phrase in GLOBAL_MENU_PHRASES if phrase in merged) >= 2


def stable_key(raw_key: str, role: str, label: str, text: str, used: set[str]) -> str:
    cleaned_raw = clean_key(raw_key)
    if cleaned_raw and not is_generated_key(cleaned_raw):
        base = cleaned_raw
    else:
        token = label_token(label, text)
        base = f"{role}-{token}" if token else (cleaned_raw or role or "element")

    candidate = base
    suffix = 2
    while candidate in used:
        candidate = f"{base}-{suffix}"
        suffix += 1
    used.add(candidate)
    return candidate


def is_dom_candidate(element: DomElement) -> bool:
    if element.tagName.lower() == "nav":
        return False
    role = canonical_role(element.role, element.label, element.text)
    if looks_like_global_frame(element.key, role, element.label, element.text, element.selector, element.x, element.y):
        return False
    merged = f"{element.label} {element.text}"
    if role in ("button", "textbox", "combobox", "upload", "tabs", "form", "link"):
        return True
    return any(keyword in merged for keyword in RESULT_KEYWORDS)
