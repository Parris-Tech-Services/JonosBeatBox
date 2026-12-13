#!/usr/bin/env python3
"""Real-browser acceptance for the checked-out three-page app. No Lenovo needed.
Run: python tools/test-playground-browser.py --engine chromium
Use --engine firefox with an installed Playwright Firefox browser.
Screenshots are local evidence and are not automatically uploaded.
"""
import argparse
import functools
import http.server
import os
from pathlib import Path
import threading
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ALLOWED = {"/", "/index.html", "/drum-tutor.html", "/beat-lab.html"}

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ALLOWED:
            self.send_error(404)
            return
        if self.path == "/":
            self.path = "/index.html"
        super().do_GET()
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'")
        super().end_headers()
    def log_message(self, *args):
        pass

def run(page, base, output):
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    def route(r):
        if r.request.url.startswith(base + "/"):
            r.continue_()
        else:
            external.append(r.request.url)
            r.abort()
    page.route("**/*", route)
    page.goto(base + "/beat-lab.html", wait_until="load")
    expect(page.locator("#pg-old")).to_be_visible()
    expect(page.locator("#pg-nav button")).to_have_count(5)
    expect(page.locator("#grid button")).to_have_count(64)
    page.locator("#pg-nav [data-tab=stage]").click()
    expect(page.locator("#pg-canvas")).to_be_visible()
    page.locator("#pg-pads [data-lane=low]").click()
    expect(page.locator("#pg-now")).to_contain_text("LOW")
    page.wait_for_timeout(80)
    assert page.evaluate("window.__beatboxPlayground.stage.stats().energy[0]") > 0
    page.locator("#pg-reduce").check()
    page.locator("#pg-pads [data-lane=high]").click()
    page.wait_for_timeout(100)
    assert page.evaluate("window.__beatboxPlayground.stage.stats().particles") == 0
    page.screenshot(path=str(output / "stage-dark.png"), full_page=True)
    page.locator("#pg-theme-toggle").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    page.locator("#pg-nav [data-tab=stage]").click()
    page.screenshot(path=str(output / "stage-light.png"), full_page=True)
    page.locator("#pg-nav [data-tab=adventure]").click()
    expect(page.locator("#pg-map .pg-zone")).to_have_count(5)
    expect(page.locator("#pg-map .pg-zone button:disabled")).to_have_count(14)
    expect(page.locator("#pg-badges")).to_contain_text("Stage Star")
    page.screenshot(path=str(output / "adventure.png"), full_page=True)
    page.locator("#pg-nav [data-tab=arcade]").click()
    page.locator("#pg-game").select_option("echo")
    page.locator("#pg-tempo").fill("160")
    page.locator("#pg-start").click()
    page.wait_for_function("window.__beatboxPlayground.state().kind==='arcade'")
    page.locator("#pg-stop").click()
    assert page.evaluate("window.__beatboxPlayground.state().kind") is None
    page.locator("#pg-nav [data-tab=jam]").click()
    page.locator("#pg-mode").select_option("leader")
    page.locator("#pg-band").click()
    page.wait_for_function("window.__beatboxPlayground.state().wait")
    page.locator("#pg-pads [data-lane=mid]").click()
    page.wait_for_function("window.__beatboxPlayground.state().kind==='band' && !window.__beatboxPlayground.state().wait")
    page.wait_for_timeout(700)
    page.locator("#pg-stop").click()
    page.locator("#pg-nav [data-tab=create]").click()
    expect(page.locator("#pg-old")).to_be_visible()
    assert page.evaluate("window.__beatboxPlayground.state().kind") is None
    page.goto(base + "/beat-lab.html?activity=stage")
    expect(page.locator("#pg-title")).to_have_text("Neon Drum Stage")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), "Mobile horizontal overflow"
    page.screenshot(path=str(output / "stage-mobile.png"), full_page=True)
    # Verify preserved page navigation and shared theme.
    page.locator(".pg-top-nav a", has_text="Drum Studio").click()
    expect(page.locator("#pattern")).to_be_visible()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    page.locator("a[href='index.html']").first.click()
    expect(page.locator("#screen")).to_be_visible()
    assert not external, external
    assert not errors, errors
    print("PASS: real browser navigation, stage, reduced motion, shared theme, arcade, band, adventure, mobile layout, zero external requests")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "firefox"), default="chromium")
    parser.add_argument("--output", type=Path, default=Path("/tmp/beatbox-browser-evidence"))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT)))
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as p:
            browser_type = getattr(p, args.engine)
            launch = {"headless": True}
            if args.engine == "chromium" and Path("/usr/bin/chromium").is_file():
                launch.update(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
            browser = browser_type.launch(**launch)
            context = browser.new_context(viewport={"width": 1366, "height": 768}, reduced_motion="no-preference")
            try:
                run(context.new_page(), f"http://127.0.0.1:{server.server_port}", args.output)
            finally:
                context.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join(2)

if __name__ == "__main__":
    main()
