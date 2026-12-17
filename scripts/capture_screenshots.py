"""Capture the README screenshots from a locally running BadgerPlan.

    python -m pip install playwright && python -m playwright install chromium
    python scripts/capture_screenshots.py

Starts the app on a spare port, opens each page at 1280x800 and writes PNGs to docs/screenshots/.
Pages that need live data (events, certificates, key dates) show whatever the machine can reach
at the moment, so run it on a computer with internet access. A page that fails is skipped with a message.
"""

from __future__ import annotations

import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screenshots"
PORT = 8765
BASE = f"http://127.0.0.1:{PORT}"

PAGES = [
    ("home", "/"),
    ("labs", "/discover/labs"),
    ("faculty", "/discover/faculty"),
    ("start-research", "/discover/research"),
    ("opportunities", "/opportunities"),
    ("tracker", "/opportunities/tracker"),
    ("key-dates", "/plan/dates"),
]


def wait_for_server() -> None:
    for _ in range(60):
        try:
            urllib.request.urlopen(BASE + "/api/meta", timeout=1).read()
            return
        except OSError:
            time.sleep(0.5)
    raise SystemExit("The app did not start")


def build_plan(page) -> None:
    """Pick a major, build a plan and wait for it, so the plan screenshots are not empty."""
    page.goto(BASE + "/plan")
    box = page.locator(".major-item input").first
    box.click()
    box.fill("Statistics, BS")
    page.locator(".major-item .combo-item[data-id]").first.dispatch_event("mousedown")
    page.click("#generateBtn")
    page.wait_for_selector("#view-plan:not(.hidden) .term-card, .term-card", timeout=20000)


def main() -> int:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise SystemExit("Install Playwright first: python -m pip install playwright && python -m playwright install chromium")
    OUT.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen([sys.executable, "-m", "uvicorn", "web_app:app", "--app-dir", "src", "--port", str(PORT)],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        wait_for_server()
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            shots = [("plan", build_plan)] + [(name, path) for name, path in PAGES]
            for name, target in shots:
                try:
                    if callable(target):
                        target(page)
                    else:
                        page.goto(BASE + target)
                    page.wait_for_load_state("networkidle")
                    time.sleep(1.2)
                    page.screenshot(path=str(OUT / f"{name}.png"))
                    print("saved", OUT / f"{name}.png")
                except Exception as error:  # keep going: one page failing should not lose the rest
                    print(f"skipped {name}: {error}")
            browser.close()
    finally:
        server.terminate()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
