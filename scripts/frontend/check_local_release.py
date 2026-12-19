import json
import sys
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1"
OUTPUT_DIR = Path("logs") / "local-release"
SYSTEM_BROWSERS = (
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
)


def wait_for_app(page) -> None:
    page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30_000)
    try:
        page.wait_for_load_state("networkidle", timeout=5_000)
    except PlaywrightTimeoutError:
        pass


def resolve_browser() -> str | None:
    for browser_path in SYSTEM_BROWSERS:
        if browser_path.exists():
            return str(browser_path)
    return None


def inspect_view(page, name: str) -> dict:
    page.wait_for_timeout(1_000)
    viewport_width = page.evaluate("window.innerWidth")
    document_width = page.evaluate("document.documentElement.scrollWidth")
    page.screenshot(path=str(OUTPUT_DIR / f"{name}.png"), full_page=True)
    return {
        "viewportWidth": viewport_width,
        "documentWidth": document_width,
        "horizontalOverflow": document_width > viewport_width + 1,
    }


def main() -> int:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    console_errors = []
    page_errors = []
    failed_same_origin_responses = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=resolve_browser())
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on(
            "response",
            lambda response: failed_same_origin_responses.append(
                {"url": response.url, "status": response.status}
            )
            if response.url.startswith(BASE_URL) and response.status >= 400
            else None,
        )

        wait_for_app(page)
        landing_visible = page.locator(".landing-screen").is_visible()
        title = page.title()
        local_video = page.locator('video[src*="login-hero-1.mp4"], video[src*="login-hero-2.mp4"]').count() == 2

        if landing_visible:
            page.wait_for_timeout(4_000)
            page.get_by_role("button", name="进入系统").first.click()
            page.wait_for_selector(".auth-screen", timeout=10_000)
            auth_brand = page.locator(".auth-brand-title").inner_text()
            auth_panel = inspect_view(page, "auth-desktop")
        else:
            auth_brand = ""
            auth_panel = {}

        page.set_viewport_size({"width": 390, "height": 844})
        wait_for_app(page)
        mobile = inspect_view(page, "auth-mobile" if page.locator(".auth-screen").count() else "landing-mobile")

        result = {
            "baseUrl": BASE_URL,
            "title": title,
            "landingVisible": landing_visible,
            "localVideoPresent": local_video,
            "authBrand": auth_brand,
            "desktop": auth_panel,
            "mobile": mobile,
            "consoleErrors": console_errors,
            "pageErrors": page_errors,
            "failedSameOriginResponses": failed_same_origin_responses,
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        browser.close()

    checks = [
        title.startswith("智瞳篮途"),
        landing_visible,
        local_video,
        auth_brand == "智瞳篮途" if landing_visible else True,
        not auth_panel.get("horizontalOverflow", False),
        not mobile["horizontalOverflow"],
        not console_errors,
        not page_errors,
        not failed_same_origin_responses,
    ]
    return 0 if all(checks) else 1


if __name__ == "__main__":
    raise SystemExit(main())
