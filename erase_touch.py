"""Exercise exact triangles, edit gestures, undo, and editable-file round trips."""
import json
import math
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from select_touch import BASE, serve


def run(browser, multitouch):
    context = browser.new_context(viewport={"width": 1280, "height": 850},
                                  has_touch=True, service_workers="block")
    page = context.new_page()
    page.route(BASE + "**", serve)
    page.goto(BASE)
    canvas = page.locator("#drawingCanvas")
    session = context.new_cdp_session(page) if multitouch else None

    def tool(name):
        page.locator(f'[data-tool="{name}"]').tap()

    def backup():
        page.locator("#exportBtn").click()
        with page.expect_download() as download:
            page.locator('[data-export="project"]').click()
        assert download.value.suggested_filename.endswith(".formasacra")
        return json.loads(Path(download.value.path()).read_bytes())

    def screen_edge(document):
        a, b = document["shapes"][1]["points"][:2]
        box = canvas.bounding_box()
        view = document["view"]
        return tuple(round(box[axis] + box[size] / 2 + view["pan"][axis] +
                           view["zoom"] * (a[axis] + b[axis]) / 2)
                     for axis, size in [("x", "width"), ("y", "height")])

    def send(event, *points):
        session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": [
            {"id": i + 1, "x": x, "y": y} for i, (x, y) in enumerate(points)]})

    tool("triangle")
    canvas.tap(position={"x": 290, "y": 350})
    page.locator('#dimensionUnit').select_option("in")
    page.locator('[data-triangle-preset="60,60"]').tap()
    page.locator('#dimensionValue').fill("2")
    page.get_by_role("button", name="Place exact").tap()
    page.locator("#repeatPreviewBtn").tap()
    expect(page.locator("#repeatCount")).to_contain_text("1 placed")
    page.locator("#repeatDoneBtn").tap()
    project = backup()
    original, copy = project["document"]["shapes"]
    for shape in (original, copy):
        vertices = shape["points"]
        for a, b in zip(vertices, vertices[1:] + vertices[:1]):
            assert math.isclose(math.hypot(a["x"] - b["x"], a["y"] - b["y"]), 192)

    x, y = screen_edge(project["document"])
    tool("eraser")
    page.touchscreen.tap(x, y)
    assert backup()["document"]["shapes"] == [original]
    page.locator("#undoBtn").tap()
    restored = backup()
    assert restored["document"]["shapes"] == [original, copy]
    page.locator("#newCanvasBtn").tap()
    assert not backup()["document"]["shapes"]
    page.locator("#importInput").set_input_files(dict(name="triangles.formasacra",
        mimeType="application/json", buffer=json.dumps(restored).encode()))
    page.wait_for_function("!document.querySelector('#importInput').value")
    reopened = backup()["document"]
    assert reopened["shapes"] == [original, copy]
    for key in ("view", "layers", "units", "links"):
        assert reopened[key] == restored["document"][key]

    for name in ("eraser", "segment-eraser"):
        tool(name)
        before = backup()
        x, y = screen_edge(before["document"])
        if multitouch:
            send("touchStart", (x, y))
            expect(page.locator("#coordinatePill")).to_contain_text("Lift to")
            send("touchMove", (x + 25, y))
            send("touchMove", (x, y))
            send("touchEnd")
            send("touchStart", (x, y))
            send("touchCancel")
            send("touchStart", (x, y))
            send("touchStart", (x, y), (x - 75, y + 40))
            send("touchMove", (x + 12, y), (x - 95, y + 50))
            send("touchEnd")
            after = backup()
            assert after["document"]["shapes"] == [original, copy]
            assert after["history"] == before["history"]
            assert after["document"]["view"]["zoom"] > before["document"]["view"]["zoom"]
            x, y = screen_edge(after["document"])
        page.touchscreen.tap(x, y)
        survivors = backup()["document"]["shapes"]
        assert survivors[0] == original
        if name == "eraser":
            assert len(survivors) == 1
        else:
            assert [s["type"] for s in survivors[1:]] == ["line", "line"]
        page.locator("#undoBtn").tap()
        assert backup()["document"]["shapes"] == [original, copy]
    tool("eraser")
    x, y = screen_edge(backup()["document"])
    page.mouse.click(x, y)
    assert backup()["document"]["shapes"] == [original]
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        for name in ("chromium", "webkit"):
            engine = getattr(p, name)
            browser = engine.launch(executable_path=which("chromium")) if name == "chromium" else engine.launch()
            run(browser, name == "chromium")
            browser.close()
            print(f"{name} passed", flush=True)
