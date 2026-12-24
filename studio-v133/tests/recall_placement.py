"""Verify distinct Recall placements, touch aiming, and large-group movement."""
import argparse
from math import hypot
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_seed_drag(browser, url):
    """A large seven-circle starter must glide while its exact grid landing stays fixed."""
    context = browser.new_context(viewport={"width": 1366, "height": 900}, has_touch=True, device_scale_factor=2)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    assert page.goto(url).ok
    board = page.locator("#drawingCanvas").bounding_box()
    x, y = board["x"] + board["width"] / 2, board["y"] + board["height"] / 2
    page.locator("#gridSnapEnabled").check()
    page.locator("#geometrySnapEnabled").check()
    page.locator("summary").filter(has_text="More grid options").click()
    page.locator("#touchMagnifierEnabled").check()
    page.locator("#starterSize").fill("8")
    page.locator('.starter-grid [data-template="seed"]').click()
    session = context.new_cdp_session(page)

    def touch(event, *points):
        session.send("Input.dispatchTouchEvent", {
            "type": event,
            "touchPoints": [{"x": x + dx, "y": y + dy, "id": i + 1}
                            for i, (dx, dy) in enumerate(points)],
        })

    lens = page.locator("#touchMagnifier")
    preview = page.locator("#placementPreview")
    touch("touchStart", (0, 0))
    expect(lens).to_be_visible()
    assert page.locator("#touchMagnifierView").bounding_box()["width"] == 152
    # Observe frames in the browser, independent of the speed of the test driver.
    preview.evaluate("""el => {
        window.positions = [];
        new MutationObserver(() => {
          const r = el.getBoundingClientRect();
          positions.push([r.x + r.width / 2, r.y + r.height / 2]);
        }).observe(el, {attributes:true, attributeFilter:['style']});
    }""")
    touch("touchMove", (32, 20))
    page.wait_for_function("([x,y]) => positions.some(([a,b]) => Math.hypot(a-x,b-y)<2)",
                           arg=[x + 32, y + 20])
    box = lens.bounding_box()
    assert abs(box["x"] + box["width"] / 2 - x) < 1
    assert abs(box["y"] + box["height"] - y + 40) < 1
    page.wait_for_function("([x,y]) => Math.hypot(positions.at(-1)[0]-x,positions.at(-1)[1]-y)<2",
                           arg=[x, y])
    touch("touchMove", (82, 19))
    touch("touchEnd")
    expect(preview).to_be_hidden()
    page.wait_for_function(f"() => ({SHAPES})().length === 7")
    original = page.evaluate(SHAPES)
    assert original[0]["c"] == {"x": 96, "y": 0}, original[0]
    # An off-center grab should aim the group's center, even when canceled.
    touch("touchStart", (146, 30))
    touch("touchMove", (244, 31))
    page.wait_for_function("""x => {
      const r = document.querySelector('#touchMagnifier').getBoundingClientRect();
      return Math.abs(r.x + r.width / 2 - x) < 1;
    }""", arg=x + 192)
    touch("touchCancel")
    expect(preview).to_be_hidden()
    touch("touchStart", (96, 0))
    touch("touchMove", (191, 0))
    touch("touchStart", (191, 0), (250, 0))
    touch("touchEnd")
    expect(lens).to_be_hidden()
    expect(preview).to_be_hidden()
    assert page.evaluate(SHAPES) == original
    touch("touchStart", (96, 0))
    touch("touchMove", (187, 10))
    touch("touchEnd")
    page.wait_for_function(f"() => ({SHAPES})()[0].c.x === 192")
    page.locator("#undoBtn").click()
    page.wait_for_function(f"() => ({SHAPES})()[0]?.c.x === 96")
    assert page.evaluate(SHAPES) == original
    page.locator("#redoBtn").click()
    page.wait_for_function(f"() => ({SHAPES})()[0]?.c.x === 192")
    original_at_192 = page.evaluate(SHAPES)
    # A fully matching Seed sits just above and left of a two-circle crossing. Its
    # peripheral locks must not pull the new Seed away from the crosshair.
    page.locator("#gridSnapEnabled").uncheck()
    page.locator("#geometrySnapEnabled").uncheck()
    page.locator('[data-tool="circle"]').click()
    page.mouse.click(x + 172, y + 46)
    page.mouse.click(x + 222, y + 46)
    page.touchscreen.tap(x + 232, y + 46)
    page.locator("#repeatDoneBtn").click()
    page.wait_for_function(f"() => ({SHAPES})().length === 9")
    page.locator("#geometrySnapEnabled").check()
    page.locator('.starter-grid [data-template="seed"]').click()
    touch("touchStart", (240, -40))
    touch("touchMove", (203, 7))
    expect(page.locator("#touchMagnifierLabel")).to_have_text("Intersection")
    touch("touchEnd")
    page.wait_for_function(f"() => ({SHAPES})().length === 16")
    placed = page.evaluate(SHAPES)
    # Mouse and touch samples can round differently on a fractional viewport.
    # Check both actual radii, independently of the app's intersection solver.
    center = placed[9]["c"]
    assert abs(center["x"] - 202) < 1 and abs(center["y"] - 6) < 1, center
    for circle in placed[7:9]:
        distance = hypot(center["x"] - circle["c"]["x"], center["y"] - circle["c"]["y"])
        assert abs(distance - circle["r"]) < 1e-8, (center, circle)
    assert placed[:7] == original_at_192
    assert not errors, errors
    context.close()
    print("Seed intersection lock, glide, centered lens, settle, fast release, cancellation, pinch and group Undo passed.")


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

    # Build a 25-circle group with Repeat, then copy and move it through Recall.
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
        "(glass) => [...glass.getContext('2d').getImageData(glass.width / 2, glass.height / 2, 1, 1).data]"
    ) == [159, 255, 215, 255]
    touch("touchCancel")
    page.locator("#gridSnapEnabled").uncheck()
    touch("touchStart", (x + 126, y - 30))
    touch("touchMove", (x + 157, y - 35))
    expect(page.locator("#touchMagnifierLabel")).to_have_text("Free placement")
    assert page.locator("#touchMagnifierView").evaluate(
        "(glass) => [...glass.getContext('2d').getImageData(glass.width / 2, glass.height / 2, 1, 1).data]"
    ) == [244, 246, 252, 255]
    touch("touchEnd")
    expect(page.locator("#touchMagnifier")).to_be_hidden()
    page.locator("#cancelPasteBtn").click()

    def saved(count):
        page.wait_for_function(f"() => ({SHAPES})().length === {count}")
        expect(page.locator("#saveState")).to_contain_text("Saved on this device")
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
            check_seed_drag(browser, f"http://127.0.0.1:{server.server_port}/")
            check_recall_placement(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
