import json
import sys
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5174"
OUTPUT_DIR = Path("logs") / "mobile-release"
SYSTEM_BROWSERS = (
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
)


def resolve_browser() -> str | None:
    for browser_path in SYSTEM_BROWSERS:
        if browser_path.exists():
            return str(browser_path)
    return None


def main() -> int:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    console_errors = []
    page_errors = []
    failed_responses = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=resolve_browser())
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on(
            "response",
            lambda response: failed_responses.append({"url": response.url, "status": response.status})
            if response.url.startswith(BASE_URL) and response.status >= 400
            else None,
        )

        page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30_000)
        try:
            page.wait_for_load_state("networkidle", timeout=5_000)
        except PlaywrightTimeoutError:
            pass
        page.wait_for_timeout(2_000)

        metrics = page.evaluate(
            """
            () => ({
              viewportWidth: window.innerWidth,
              documentWidth: document.documentElement.scrollWidth,
              bodyTextLength: document.body.innerText.trim().length,
              incompleteImages: [...document.images].filter((image) => !image.complete).length,
            })
            """
        )
        page.screenshot(path=str(OUTPUT_DIR / "mobile-home.png"), full_page=True)
        browser.close()

    result = {
        "baseUrl": BASE_URL,
        "metrics": metrics,
        "horizontalOverflow": metrics["documentWidth"] > metrics["viewportWidth"] + 1,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "failedSameOriginResponses": failed_responses,
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))

    passed = (
        metrics["bodyTextLength"] > 0
        and metrics["incompleteImages"] == 0
        and not result["horizontalOverflow"]
        and not console_errors
        and not page_errors
        and not failed_responses
    )
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
