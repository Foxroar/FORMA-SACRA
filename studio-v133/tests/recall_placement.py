"""Verify distinct Recall placements, touch aiming, and large-group movement."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_recall_placement(browser, url):
    context = browser.new_context(viewport={"width": 1280, "height": 846}, has_touch=True, device_scale_factor=2)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    assert page.goto(url).ok
    canvas = page.locator("#drawingCanvas").bounding_box()
    x = round(canvas["x"] + canvas["width"] / 2)
    y = round(canvas["y"] + canvas["height"] / 2)
    page.locator("#gridSnapEnabled").uncheck()
    page.locator("#geometrySnapEnabled").uncheck()
    page.locator("summary").filter(has_text="More grid options").click()
    page.locator("#touchMagnifierEnabled").check()

    # 25 circles use the large-group input path. Draw one and use Repeat.
    page.locator('[data-tool="circle"]').click()
    page.mouse.click(x - 200, y - 90)
    page.mouse.click(x - 192, y - 90)
    for i in range(1, 25):
        page.touchscreen.tap(x - 200 + (i % 5) * 24, y - 90 + (i // 5) * 24)
    page.locator("#repeatDoneBtn").click()
    page.locator('[data-tool="lasso"]').click()
    page.mouse.move(x - 224, y - 117)
    page.mouse.down()
    page.mouse.move(x - 87, y + 20)
    page.mouse.up()
    expect(page.locator("#multiSelectionLabel")).to_have_text("25 shapes selected")
    page.locator("#multiCopyBtn").click()
    session = context.new_cdp_session(page)

    def touch(event, point=None):
        session.send("Input.dispatchTouchEvent", {
            "type": event,
            "touchPoints": [] if point is None else [{"x": point[0], "y": point[1], "id": 0}],
        })

    page.locator("#gridSnapEnabled").check()
    touch("touchStart", (x + 4, y + 3))
    expect(page.locator("#touchMagnifier")).to_have_class("touch-magnifier is-locked")
    assert page.locator("#touchMagnifierView").evaluate(
        "(glass) => [...glass.getContext('2d').getImageData(128, 128, 1, 1).data]"
    ) == [159, 255, 215, 255]
    touch("touchCancel")
    page.locator("#gridSnapEnabled").uncheck()
    touch("touchStart", (x + 126, y - 30))
    touch("touchMove", (x + 157, y - 35))
    expect(page.locator("#touchMagnifierLabel")).to_have_text("Free placement")
    assert page.locator("#touchMagnifierView").evaluate(
        "(glass) => [...glass.getContext('2d').getImageData(128, 128, 1, 1).data]"
    ) == [244, 246, 252, 255]
    touch("touchEnd")
    expect(page.locator("#touchMagnifier")).to_be_hidden()
    page.locator("#cancelPasteBtn").click()

    def saved(count):
        page.wait_for_function(f"() => ({SHAPES})().length === {count}")
        expect(page.locator("#saveState")).to_contain_text("Saved locally")
        return page.evaluate(SHAPES)

    placed = saved(50)
    assert len({shape["id"] for shape in placed}) == 50
    assert abs((placed[25]["c"]["x"] + placed[49]["c"]["x"]) / 2 - 157) < 1
    page.reload()

    def select_latest():
        page.locator("#recallToolBtn").click()
        expect(page.locator("[data-recall-placement]")).to_have_count(2)
        page.locator("[data-recall-placement]").first.click()
        expect(page.locator("#multiSelectionLabel")).to_have_text("25 shapes selected")

    select_latest()
    touch("touchStart", (x + 157, y - 35))
    touch("touchMove", (x + 211, y + 19))
    expect(page.locator("#touchMagnifier")).to_be_visible()
    touch("touchEnd")
    moved = saved(50)
    assert moved[:25] == placed[:25]
    for old, new in zip(placed[25:], moved[25:]):
        assert old["id"] == new["id"]
        assert abs(new["c"]["x"] - old["c"]["x"] - 54) < 1
        assert abs(new["c"]["y"] - old["c"]["y"] - 54) < 1
    page.locator("#multiEraseBtn").click()
    assert saved(25) == placed[:25]
    page.locator("#undoBtn").click()
    assert saved(50) == moved
    select_latest()
    assert not errors, errors
    context.close()
    print("Large touch placement, reticle, reload, drag, erase and Undo passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium)
            check_recall_placement(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
