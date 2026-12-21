"""Verify mint locks when moving a cut section with pointer and touch input."""

import argparse
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_move(browser, url):
    context = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    try:
        page = context.new_page()
        page.set_default_timeout(5000)
        assert page.goto(url).ok
        page.locator("#gridSnapEnabled").uncheck()
        bounds = page.locator("#drawingCanvas").bounding_box()
        cx = round(bounds["x"] + bounds["width"] / 2)
        cy = round(bounds["y"] + bounds["height"] / 2)

        def click(x, y):
            page.mouse.click(cx + x, cy + y)

        page.locator('[data-tool="line"]').click()
        page.locator("#lineSnapMode").select_option("off")
        for start, end in [((-180, -75), (-20, -75)), ((-100, -120), (-100, -30)),
                           ((70, -30), (70, 50))]:
            click(*start)
            click(*end)
        page.wait_for_function(f"() => ({SHAPES})().length === 3")
        original = page.evaluate(SHAPES)
        status = page.locator("#canvasStatus")
        page.locator('[data-tool="select"]').click()
        click(-140, -75)
        page.locator("#pickSectionBtn").click()

        def start_move():
            click(-140, -75)
            expect(page.locator("#sectionTitle")).to_have_text("1 section selected")
            page.locator("#sectionMove").click()

        start_move()
        # The moving endpoint is near the fixed midpoint. Its section center
        # is 40 units away, so a center-only snap would miss.
        page.mouse.move(cx + 24, cy + 14)
        expect(status).to_have_text("Move sections · Midpoint")
        assert page.evaluate(SHAPES) == original
        page.locator("#sectionCancel").click()
        expect(status).not_to_contain_text("Midpoint")
        assert page.evaluate(SHAPES) == original
        page.locator("#sectionMove").click()

        session = context.new_cdp_session(page)

        def touch(event, *points):
            session.send("Input.dispatchTouchEvent", {
                "type": event,
                "touchPoints": [{"x": cx + x, "y": cy + y, "id": index}
                                for index, (x, y) in enumerate(points)],
            })

        touch("touchStart", (24, 14))
        expect(status).to_have_text("Move sections · Midpoint")
        touch("touchCancel")
        assert page.evaluate(SHAPES) == original
        touch("touchStart", (6, 34))
        touch("touchMove", (24, 14))
        expect(status).to_have_text("Move sections · Midpoint")
        touch("touchEnd")
        page.wait_for_function(f"() => ({SHAPES})().length === 4")
        kept, crossing, target, moved = page.evaluate(SHAPES)
        assert crossing == original[1] and target == original[2]
        assert kept["b"] == original[0]["b"]
        assert math.isclose(kept["a"]["x"], original[1]["a"]["x"], abs_tol=1e-7)
        assert math.isclose(kept["a"]["y"], original[0]["a"]["y"], abs_tol=1e-7)
        assert math.isclose(moved["b"]["x"], target["a"]["x"], abs_tol=1e-7)
        assert math.isclose(moved["b"]["y"], (target["a"]["y"] + target["b"]["y"]) / 2, abs_tol=1e-7)
        assert math.isclose(moved["b"]["x"] - moved["a"]["x"], 80, abs_tol=1e-7)
        assert moved["a"]["y"] == moved["b"]["y"]
        page.locator("#undoBtn").click()
        page.wait_for_function(f"() => ({SHAPES})().length === 3")
        assert page.evaluate(SHAPES) == original
        print("Section Move: pointer and touch mint midpoint lock, cancel, retained stroke, and single Undo passed")
    finally:
        context.close()


def check_arc_move(browser, url):
    context = browser.new_context(viewport={"width": 1180, "height": 820})
    try:
        page = context.new_page()
        page.set_default_timeout(5000)
        assert page.goto(url).ok
        page.locator("#gridSnapEnabled").uncheck()
        bounds = page.locator("#drawingCanvas").bounding_box()
        cx = round(bounds["x"] + bounds["width"] / 2)
        cy = round(bounds["y"] + bounds["height"] / 2)

        page.locator('[data-tool="circle"]').click()
        page.mouse.click(cx - 120, cy - 60)
        page.mouse.click(cx - 60, cy - 60)
        page.locator('[data-tool="line"]').click()
        page.locator("#lineSnapMode").select_option("off")
        for start, end in [((-210, -60), (-30, -60)), ((96, 52), (96, 132))]:
            page.mouse.click(cx + start[0], cy + start[1])
            page.mouse.click(cx + end[0], cy + end[1])
        page.wait_for_function(f"() => ({SHAPES})().length === 3")
        original = page.evaluate(SHAPES)
        assert original[0]["r"] == 60

        page.locator('[data-tool="select"]').click()
        page.mouse.click(cx - 120, cy - 120)
        page.locator("#pickSectionBtn").click()
        page.mouse.click(cx - 120, cy - 120)
        page.locator("#sectionMove").click()
        status = page.locator("#canvasStatus")
        page.mouse.move(cx + 32, cy + 18)
        expect(status).to_have_text("Move sections · Line endpoint")
        page.locator(".grid-more summary").click()
        bypass = page.locator("#bypassSnap")
        bypass.check()
        expect(status).to_have_text("Move sections")
        bypass.uncheck()
        page.mouse.move(cx + 32, cy + 18)
        expect(status).to_have_text("Move sections · Line endpoint")
        page.mouse.click(cx + 32, cy + 18)
        page.wait_for_function(f"() => ({SHAPES})().length === 4")
        kept, crossing, target, moved = page.evaluate(SHAPES)
        assert crossing == original[1] and target == original[2]
        assert kept["c"] == original[0]["c"] and kept["r"] == moved["r"] == original[0]["r"]
        assert kept["arcDirection"] and moved["arcDirection"]
        end = max(moved["points"], key=lambda p: p["x"])
        assert math.isclose(end["x"], target["a"]["x"], abs_tol=1e-7)
        assert math.isclose(end["y"], target["a"]["y"], abs_tol=1e-7)
        assert math.isclose(end["x"] - moved["c"]["x"], moved["r"], abs_tol=1e-7)
        print("Section Move: semicircle endpoint lock, snapping bypass, and preserved arc radius passed")
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium)
            url = f"http://127.0.0.1:{server.server_port}/"
            check_move(browser, url)
            check_arc_move(browser, url)
