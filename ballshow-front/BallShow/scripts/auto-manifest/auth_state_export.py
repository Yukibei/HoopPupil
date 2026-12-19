from __future__ import annotations

import argparse
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


TOKEN_NAMES = ("Admin-Token", "token", "sessionId", "Authorization")


def has_login_state(state: dict[str, object]) -> bool:
    cookies = state.get("cookies")
    if isinstance(cookies, list) and any(isinstance(cookie, dict) and cookie.get("value") for cookie in cookies):
        return True
    origins = state.get("origins")
    if not isinstance(origins, list):
        return False
    for origin in origins:
        if not isinstance(origin, dict):
            continue
        storage = origin.get("localStorage")
        if isinstance(storage, list):
            for item in storage:
                if isinstance(item, dict) and item.get("name") in TOKEN_NAMES and item.get("value"):
                    return True
    return False


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export Playwright storageState after manual login")
    parser.add_argument("--login-url", default="http://localhost/login?redirect=/index")
    parser.add_argument("--output", default="paper-deliverables/U1-test-fixtures/auth-state.json")
    parser.add_argument("--timeout-ms", type=int, default=300000)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    print("[INFO] Browser opened. Complete login manually, including captcha.")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=False)
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        page = context.new_page()
        page.goto(args.login_url, wait_until="domcontentloaded", timeout=args.timeout_ms)
        try:
            page.wait_for_url(lambda url: "/login" not in url, timeout=args.timeout_ms)
            page.wait_for_load_state("networkidle", timeout=10000)
        except PlaywrightTimeoutError:
            print("[ERROR] Login was not completed before timeout.")
            browser.close()
            return 1
        state = context.storage_state(path=str(output))
        browser.close()
    if not has_login_state(state):
        print("[ERROR] Login state looks empty. auth-state.json was not accepted.")
        output.unlink(missing_ok=True)
        return 1
    print(f"[INFO] Auth state saved: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
