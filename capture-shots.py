#!/usr/bin/env python3
"""Capture the staged screenshot scenes for Crab Circuit GP.

Serves game/ on localhost, opens each ?shot= scene at 1280x720, waits for
window.__shotReady, and saves the frame under screenshots/. Prints each file's size
so an over-limit shot is caught here, not at submission time.
"""
import json
import os
import subprocess
import sys
import time

REPO = os.path.expanduser("~/workspace/makefun/entries/best-racing-game-20261202-2000-live")
PORT = 8901

with open(os.path.join(REPO, "shots.json")) as f:
    SHOTS = json.load(f)

server = subprocess.Popen(
    ["node", "serve.ts", "--port", str(PORT)],
    cwd=REPO,
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
time.sleep(1.5)
try:
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        for shot in SHOTS:
            url = f"http://127.0.0.1:{PORT}/{shot['query']}"
            page.goto(url)
            page.wait_for_function("window.__shotReady === true", timeout=30000)
            out = os.path.join(REPO, "screenshots", shot["name"])
            page.screenshot(path=out)
            size = os.path.getsize(out)
            print(f"{shot['name']}: {size} bytes {'OVER 256KiB!' if size > 262144 else 'ok'}")
        if errors:
            print("PAGE ERRORS:")
            for e in errors:
                print("  ", e)
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=5)
print("done")
