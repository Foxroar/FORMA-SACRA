"""Regression for equal circles placed from a vertical first spoke."""
import argparse
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_circle_locks(browser, url):
    for mode in ("repeat", "copy", "zoomed", "horizontal"):
        page = browser.new_page(viewport={"width": 1280, "height": 846}, has_touch=True)
        page.set_default_timeout(4000)
        assert page.goto(url).ok
        page.locator("#gridSnapEnabled").uncheck()
        page.locator("#geometrySnapEnabled").check()
        box = page.locator("#drawingCanvas").bounding_box()
        x, y = [round(box[a] + box[b] / 2) for a, b in (("x", "width"), ("y", "height"))]
        page.locator('[data-tool="circle"]').click()
        page.mouse.click(x, y)
        if mode == "zoomed":
            page.locator("#dimensionUnit").select_option("in")
            page.locator("#dimensionMode").select_option("diameter")
            page.locator("#dimensionValue").fill("8")
            page.locator('#dimensionPopover button[type="submit"]').click()
            for _ in range(5):
                page.locator("#zoomOut").click()
            expect(page.locator("#zoomReset")).to_have_text("29%")
        else:
            page.mouse.click(x + 116, y)
        expect(page.locator("#repeatToolbar")).to_be_visible()
        if mode == "copy":
            page.locator("#repeatDoneBtn").click()
            page.locator('[data-tool="select"]').click()
            page.mouse.click(x + 116, y)
            page.locator("#copySelectedBtn").click()
        # Off-center touches, including the roughly 11 px miss at upper right.
        for dx, dy in [(2, -115), (111, -63), (106, 56), (-2, 116), (-99, 57), (-102, -57)]:
            if mode == "horizontal":
                dx, dy = -dy, dx
            page.touchscreen.tap(x + dx, y + dy)
        page.wait_for_function(f"() => ({SHAPES})().length === 7")
        circles = page.evaluate(SHAPES)
        origin, ring = circles[0], circles[1:]
        r = origin["r"]
        for i, circle in enumerate(ring):
            a = (0 if mode == "horizontal" else -math.pi / 2) + i * math.pi / 3
            error = math.hypot(circle["c"]["x"] - origin["c"]["x"] - r * math.cos(a),
                               circle["c"]["y"] - origin["c"]["y"] - r * math.sin(a))
            assert circle["r"] == r and error < 1e-8, (mode, i, error, circles)
        if mode == "repeat":
            page.locator("#geometrySnapEnabled").uncheck()
            page.touchscreen.tap(x + 4, y - 230)
            page.wait_for_function(f"() => ({SHAPES})().length === 8")
            free = page.evaluate(SHAPES)[-1]["c"]
            assert free == {"x": origin["c"]["x"] + 4, "y": origin["c"]["y"] - 230}
        page.close()
        print(mode, "six exact center locks passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium)
            check_circle_locks(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
