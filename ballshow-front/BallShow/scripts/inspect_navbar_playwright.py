import json
import os
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


BASE_URL = "http://localhost/login?redirect=/index"
OUTPUT_DIR = Path("logs") / "playwright-navbar"
VIEWPORT = {"width": 1600, "height": 960}
LOGIN_USERNAME = os.getenv("BALLSHOW_TEST_USERNAME", "admin")
LOGIN_PASSWORD = os.getenv("BALLSHOW_TEST_PASSWORD", "admin123")
PREFERRED_EXECUTABLES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]


def ensure_dir() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def resolve_browser_executable() -> str | None:
    for path in PREFERRED_EXECUTABLES:
        if path.exists():
            return str(path)
    return None


def is_login_page(page) -> bool:
    return page.locator('.flip-card__front input[placeholder="Username"]').first.is_visible(timeout=1000)


def login_if_needed(page) -> None:
    if page.locator(".navbar").count():
        return
    if not page.locator('input[placeholder="Username"]').count():
        page.evaluate(
            """
            () => {
              const button = document.querySelector('button.landing-btn.primary');
              if (button) {
                button.click();
              }
            }
            """
        )
        try:
            page.wait_for_selector('.flip-card__front input[placeholder="Username"]', timeout=10000)
        except PlaywrightTimeoutError:
            page.wait_for_timeout(1500)
    if not is_login_page(page):
        return

    code_input = page.locator('.flip-card__front input[placeholder="Code"]').first
    if code_input.count() and code_input.is_visible():
        raise RuntimeError("登录页启用了验证码，当前脚本无法自动通过验证码登录。")

    page.locator('.flip-card__front input[placeholder="Username"]').fill(LOGIN_USERNAME)
    page.locator('.flip-card__front input[placeholder="Password"]').fill(LOGIN_PASSWORD)
    page.locator(".flip-card__front button.flip-card__btn").click()


def wait_for_navbar(page) -> None:
    page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30000)
    login_if_needed(page)
    page.wait_for_selector(".navbar", timeout=30000)
    page.wait_for_timeout(2000)


def screenshot_navbar(page, name: str) -> str:
    target = OUTPUT_DIR / name
    page.locator(".navbar").screenshot(path=str(target))
    return str(target.resolve())


def describe(page) -> dict:
    return page.evaluate(
        """
        () => {
          const github = document.querySelector('.github-cube-entry .github-cube-button');
          const theme = document.querySelector('.theme-switch-wrapper .theme-toggle-switch');
          const chat = document.querySelector('.chat-entry-btn');
          const front = document.querySelector('.github-cube-entry .github-cube-front');
          const top = document.querySelector('.github-cube-entry .github-cube-top');
          const box = (node) => {
            if (!node) return null;
            const rect = node.getBoundingClientRect();
            return {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          };
          const style = (node, keys) => {
            if (!node) return null;
            const computed = getComputedStyle(node);
            return Object.fromEntries(keys.map((key) => [key, computed.getPropertyValue(key)]));
          };
          return {
            htmlClass: document.documentElement.className,
            githubBox: box(github),
            themeBox: box(theme),
            chatBox: box(chat),
            githubFront: style(front, ['background-color', 'color', 'font-size']),
            githubTop: style(top, ['background-color', 'color', 'font-size']),
            themeSlider: style(document.querySelector('.theme-switch-wrapper .theme-toggle-slider'), ['background-color']),
          };
        }
        """
    )


def toggle_theme(page) -> None:
    page.locator(".theme-switch-wrapper .theme-toggle-switch").click(force=True)
    page.wait_for_timeout(1400)


def hover_github(page) -> None:
    page.locator(".github-cube-entry .github-cube-button").hover()
    page.wait_for_timeout(500)


def main() -> int:
    ensure_dir()
    result = {}

    with sync_playwright() as playwright:
        executable_path = resolve_browser_executable()
        browser = playwright.chromium.launch(
            headless=True,
            executable_path=executable_path,
        )
        page = browser.new_page(viewport=VIEWPORT)
        page.set_default_timeout(30000)

        try:
            wait_for_navbar(page)

            result["light"] = {
                "metrics": describe(page),
                "screenshot": screenshot_navbar(page, "navbar-light.png"),
            }

            hover_github(page)
            result["light_hover"] = {
                "metrics": describe(page),
                "screenshot": screenshot_navbar(page, "navbar-light-hover.png"),
            }

            toggle_theme(page)
            result["dark"] = {
                "metrics": describe(page),
                "screenshot": screenshot_navbar(page, "navbar-dark.png"),
            }

            hover_github(page)
            result["dark_hover"] = {
                "metrics": describe(page),
                "screenshot": screenshot_navbar(page, "navbar-dark-hover.png"),
            }
        except (PlaywrightTimeoutError, RuntimeError) as exc:
            result["error"] = f"timeout: {exc}"
            page.screenshot(path=str((OUTPUT_DIR / "navbar-timeout.png").resolve()), full_page=True)
            browser.close()
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return 1

        browser.close()

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
