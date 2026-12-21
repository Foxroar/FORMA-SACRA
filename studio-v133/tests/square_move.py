"""Check Move orientation and square midpoint locks at circle intersections."""

import argparse
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_square_move(browser, url):
    context = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    try:
        page = context.new_page()
        assert page.goto(url).ok
        page.locator("#gridSnapEnabled").uncheck()
        canvas = page.locator("#drawingCanvas").bounding_box()
        cx = round(canvas["x"] + canvas["width"] / 2)
        cy = round(canvas["y"] + canvas["height"] / 2)

        def click(x, y):
            page.mouse.click(cx + x, cy + y)

        page.locator('[data-tool="circle"]').click()
        for center_x in (-60, 60):
            click(center_x, 0)
            click(center_x + 100, 0)
        page.locator('[data-tool="square"]').click()
        click(-180, 0)
        click(-100, 0)
        page.wait_for_function(f"() => ({SHAPES})().some(s => s.name === 'Square')")
        original = page.evaluate(SHAPES)
        square = next(shape for shape in original if shape.get("name") == "Square")
        assert square["angle"] == 0 and square["r"] == 80

        page.locator('[data-tool="select"]').click()
        click(-100, 0)
        expect(page.locator("#selectionActions")).to_be_visible()

        def start_move():
            page.locator("#moveSelectedBtn").click()
            expect(page.locator("#pasteToolbar")).to_be_visible()
            expect(page.locator("#pasteAngleInput")).to_have_attribute(
                "aria-label", "Move shape orientation in degrees")
            assert "Orientation" in page.locator("#pasteToolbar").inner_text()
            page.locator("#pasteAngleInput").fill("45")
            page.locator("#pasteAngleInput").press("Tab")
            expect(page.locator("#pasteAngleInput")).to_have_value("45")

        start_move()
        page.mouse.move(cx, cy + 24)
        expect(page.locator("#canvasStatus")).to_have_text(
            "Move shape · tap or choose Place · Intersection")
        assert page.evaluate(SHAPES) == original
        page.locator("#cancelPasteBtn").click()
        assert page.evaluate(SHAPES) == original

        # Cancel ends the preview without changing the square. Select again to
        # start a fresh Move and align its top midpoint with the circle crossing.
        click(-100, 0)
        start_move()
        session = context.new_cdp_session(page)

        def touch(kind, points):
            session.send("Input.dispatchTouchEvent", {
                "type": kind,
                "touchPoints": [{"id": index + 1, "x": cx + x, "y": cy + y}
                                for index, (x, y) in enumerate(points)],
            })

        touch("touchStart", [(0, 24)])
        touch("touchStart", [(0, 24), (35, 24)])
        touch("touchEnd", [])
        assert page.evaluate(SHAPES) == original
        expect(page.locator("#pasteToolbar")).to_be_visible()

        touch("touchStart", [(0, 24)])
        expect(page.locator("#canvasStatus")).to_have_text(
            "Move shape · tap or choose Place · Intersection")
        touch("touchEnd", [])
        page.wait_for_function(f"() => ({SHAPES})().find(s => s.name === 'Square').c.x !== -180")
        moved = page.evaluate(SHAPES)
        revised = next(shape for shape in moved if shape.get("name") == "Square")
        assert len(moved) == len(original)
        assert [shape for shape in moved if shape.get("type") == "circle"] == [
            shape for shape in original if shape.get("type") == "circle"]
        assert revised["id"] == square["id"] and revised["layerId"] == square["layerId"]
        assert math.isclose(revised["angle"], math.pi / 4, abs_tol=1e-8)
        midpoint_y = revised["c"]["y"] + revised["r"] / math.sqrt(2)
        assert math.isclose(revised["c"]["x"], 0, abs_tol=1e-7)
        assert math.isclose(midpoint_y, 80, abs_tol=1e-7)

        page.locator("#undoBtn").click()
        page.wait_for_function(f"() => ({SHAPES})().find(s => s.name === 'Square').c.x === -180")
        assert page.evaluate(SHAPES) == original
        print("Square Move: direct orientation, circle intersection midpoint lock, pinch/cancel safety, and one Undo passed")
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
            check_square_move(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
