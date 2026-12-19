from __future__ import annotations

import base64
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright

from models import CaptureResult, parse_raw_elements


DOM_EXTRACTOR = """
() => {
  const selectorFor = (element) => {
    if (element.dataset?.testid) return `[data-testid="${element.dataset.testid}"]`;
    if (element.id) return `#${CSS.escape(element.id)}`;
    const tag = element.tagName.toLowerCase();
    const text = (element.innerText || element.value || "").trim().slice(0, 24);
    if (text) return `${tag}:has-text("${text.replace(/"/g, '\\"')}")`;
    return tag;
  };

  const roleFor = (element) => {
    const explicit = element.getAttribute("role");
    if (explicit) return explicit;
    const tag = element.tagName.toLowerCase();
    const type = (element.getAttribute("type") || "").toLowerCase();
    if (tag === "button" || type === "button" || type === "submit") return "button";
    if (tag === "textarea" || tag === "input") return type === "file" ? "upload" : "textbox";
    if (tag === "select") return "combobox";
    if (tag === "a") return "link";
    return "generic";
  };

  const labelFor = (element) => {
    const labelledBy = element.getAttribute("aria-labelledby");
    const labelledNode = labelledBy ? document.getElementById(labelledBy) : null;
    return element.getAttribute("aria-label")
      || labelledNode?.innerText
      || element.getAttribute("placeholder")
      || element.getAttribute("title")
      || element.innerText
      || element.value
      || "";
  };

  const selectors = [
    "button", "input", "textarea", "select", "a[href]",
    "[role]", "[aria-label]", "[data-testid]",
    "[class*='upload']", "[class*='result']", "[class*='action']"
  ];
  const seen = new Set();
  const nodes = Array.from(document.querySelectorAll(selectors.join(",")));
  return nodes
    .filter((node) => {
      if (seen.has(node)) return false;
      seen.add(node);
      const rect = node.getBoundingClientRect();
      const style = window.getComputedStyle(node);
      return rect.width > 1 && rect.height > 1 && style.visibility !== "hidden";
    })
    .slice(0, 120)
    .map((node, index) => {
      const rect = node.getBoundingClientRect();
      const ariaLabel = node.getAttribute("aria-label") || "";
      const text = (node.innerText || node.value || "").trim().replace(/\\s+/g, " ").slice(0, 160);
      const label = labelFor(node).trim().replace(/\\s+/g, " ").slice(0, 160);
      return {
        key: node.dataset?.agentKey || node.dataset?.testid || `${roleFor(node)}-${index + 1}`,
        tagName: node.tagName.toLowerCase(),
        role: roleFor(node),
        label,
        text,
        testId: node.dataset?.testid || "",
        ariaLabel,
        selector: selectorFor(node),
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      };
    });
}
"""

DOM_TREE_EXTRACTOR = """
() => {
  const describe = (node, depth) => {
    if (!node || depth > 5) return [];
    if (node.nodeType !== Node.ELEMENT_NODE) return [];

    const element = node;
    const tag = element.tagName.toLowerCase();
    const attrs = ["id", "role", "aria-label", "data-testid", "placeholder", "type"]
      .map((name) => {
        const value = element.getAttribute(name);
        return value ? `${name}="${value}"` : "";
      })
      .filter(Boolean)
      .join(" ");
    const text = (element.innerText || "")
      .trim()
      .replace(/\\s+/g, " ")
      .slice(0, 80);
    const line = `${"  ".repeat(depth)}<${tag}${attrs ? " " + attrs : ""}>${text ? " " + text : ""}`;
    const children = Array.from(element.children)
      .slice(0, 16)
      .flatMap((child) => describe(child, depth + 1));
    return [line, ...children];
  };
  return describe(document.body, 0).slice(0, 260).join("\\n");
}
"""

LANDING_MARKERS = ("BASKETBALL INTELLIGENCE PLATFORM", "进入系统", "产品能力", "视觉档案")

READY_MARKERS: dict[str, tuple[str, ...]] = {
    "reid-image": ("开始搜索", "上传", "智能检索", "图像"),
    "reid-video": ("开始抽帧", "上传", "视频", "识别"),
    "scout": ("开始分析", "上传", "球探", "对标"),
    "ai-report": ("生成报告", "球员", "比赛", "报告"),
    "ai-video": ("生成视频", "提示词", "创意", "视频"),
    "ai-avatar": ("生成头像", "头像", "风格"),
    "shoe-verify": ("开始鉴定", "鉴定", "上传", "球鞋"),
    "player-pk": ("球员", "PK", "对比", "雷达"),
}

DEMO_LABELS: dict[str, tuple[str, ...]] = {
    "reid-image": ("加载演示素材", "演示素材", "示例图片", "加载示例"),
    "scout": ("加载演示素材", "演示素材", "示例图片", "加载示例"),
    "shoe-verify": ("进入鉴定", "球鞋鉴定", "AI鉴定", "开始鉴定"),
}


def infer_sample_key(url: str) -> str:
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    path = parsed.path
    if path == "/reid/smart-search":
        return "reid-video" if (query.get("mode") or [""])[0] == "video" else "reid-image"
    if path == "/ai-pose/scout":
        return "scout"
    if path == "/basketball/ai-report":
        return "ai-report"
    if path == "/ai-video":
        return "ai-video"
    if path == "/ai-avatar":
        return "ai-avatar"
    if path == "/lifestyle/market":
        return "shoe-verify" if (query.get("tab") or [""])[0] == "verify" else "market"
    if path == "/basketball/pk":
        return "player-pk"
    return ""


def wait_network_idle(page: object, timeout_ms: int) -> None:
    try:
        page.wait_for_load_state("networkidle", timeout=min(5000, timeout_ms))
    except PlaywrightTimeoutError:
        pass


def body_text(page: object) -> str:
    try:
        return page.locator("body").inner_text(timeout=3000)
    except PlaywrightTimeoutError:
        return ""


def is_landing_page(text: str) -> bool:
    return sum(1 for marker in LANDING_MARKERS if marker in text) >= 3


def click_first_text(page: object, labels: tuple[str, ...]) -> bool:
    for label in labels:
        locator = page.get_by_text(label, exact=False).first
        try:
            if locator.count() > 0 and locator.is_visible(timeout=1200):
                locator.click(timeout=3000)
                wait_network_idle(page, 5000)
                return True
        except PlaywrightTimeoutError:
            continue
    return False


def choose_first_select_options(page: object, count: int) -> None:
    selects = page.locator("select")
    total = min(selects.count(), count)
    for index in range(total):
        select = selects.nth(index)
        try:
            values = select.locator("option").evaluate_all(
                "(options) => options.map((option) => option.value).filter(Boolean)"
            )
            if values:
                select.select_option(values[min(index, len(values) - 1)])
        except PlaywrightTimeoutError:
            continue


def upload_video_fixture(page: object, fixture_dir: Path) -> None:
    video_path = fixture_dir / "sample-player-clip.mp4"
    if not video_path.exists():
        raise FileNotFoundError(f"[AutoManifest] missing video fixture: {video_path}")
    inputs = page.locator("input[type='file']")
    if inputs.count() <= 0:
        raise RuntimeError("[AutoManifest] no file input found for reid-video setup")
    inputs.first.set_input_files(str(video_path))
    wait_network_idle(page, 5000)


def assert_workbench_ready(page: object, sample_key: str) -> None:
    text = body_text(page)
    if "/login" in page.url:
        raise RuntimeError("[AutoManifest] auth state expired: browser is on login page")
    if is_landing_page(text):
        raise RuntimeError("[AutoManifest] landing page detected after setup")
    markers = READY_MARKERS.get(sample_key, ())
    if markers and not any(marker in text for marker in markers):
        raise RuntimeError(f"[AutoManifest] workbench markers not found for sample: {sample_key}")


def apply_setup_steps(page: object, url: str, sample_key: str, fixture_dir: Path, strict_workbench: bool, timeout_ms: int) -> None:
    sample = sample_key or infer_sample_key(url)
    wait_network_idle(page, timeout_ms)
    if sample == "reid-video":
        upload_video_fixture(page, fixture_dir)
    elif sample in DEMO_LABELS:
        click_first_text(page, DEMO_LABELS[sample])
    elif sample == "ai-report":
        choose_first_select_options(page, 1)
    elif sample == "player-pk":
        choose_first_select_options(page, 2)
    wait_network_idle(page, timeout_ms)
    if strict_workbench:
        assert_workbench_ready(page, sample)


def capture_page(
    url: str,
    output_dir: Path,
    timeout_ms: int,
    auth_state_path: Path | None = None,
    sample_key: str = "",
    fixture_dir: Path | None = None,
    strict_workbench: bool = False,
) -> CaptureResult:
    output_dir.mkdir(parents=True, exist_ok=True)
    screenshot_path = output_dir / "w1-screenshot.png"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context_options: dict[str, object] = {"viewport": {"width": 1440, "height": 1200}, "device_scale_factor": 1}
        if auth_state_path:
            if not auth_state_path.exists():
                raise FileNotFoundError(f"[AutoManifest] auth state not found: {auth_state_path}")
            context_options["storage_state"] = str(auth_state_path)
        context = browser.new_context(**context_options)
        page = context.new_page()
        page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
        apply_setup_steps(page, url, sample_key, fixture_dir or output_dir, strict_workbench, timeout_ms)
        title = page.title()
        dom_snapshot = page.evaluate(DOM_TREE_EXTRACTOR)
        raw_elements = page.evaluate(DOM_EXTRACTOR)
        page.screenshot(path=str(screenshot_path), full_page=True)
        context.close()
        browser.close()

    screenshot_base64 = base64.b64encode(screenshot_path.read_bytes()).decode("ascii")
    return CaptureResult(
        url=url,
        route=urlparse(url).path or "/",
        title=title,
        screenshot_path=screenshot_path,
        screenshot_base64=screenshot_base64,
        dom_snapshot=dom_snapshot,
        dom_elements=parse_raw_elements(raw_elements),
    )
