"""Exercise the header, exact dimensions and overlapping selections in touch WebKit."""
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
BASE = "https://forma.test/"


def serve(route):
    path = DIST / (urlsplit(route.request.url).path.strip("/") or "index.html")
    if path.is_file():
        route.fulfill(path=path)
    else:
        route.fulfill(status=404)


def overlap_project():
    origin = {"x": 0, "y": 0}
    shapes = [
        dict(type="circle", c=origin, r=65),
        dict(type="line", a={"x": -50, "y": 0}, b={"x": 50, "y": 0}),
        dict(type="polygon", sides=3, c=origin, angle=0, r=60),
    ]
    for index, shape in enumerate(shapes):
        shape.update(id=f"shape-{index}", layerId="layer-1", color="#ffaa66", width=2)
    document = dict(shapes=shapes, layers=[dict(id="layer-1", name="Shapes", visible=True)],
                    activeLayerId="layer-1", view=dict(zoom=1, pan=origin), gridSnap=False)
    return json.dumps(dict(format="synergy-project", version=1, document=document)).encode()


def check(page, width, height):
    page.route(BASE + "**", serve)
    page.goto(BASE)
    element = lambda name: page.locator("#" + name)
    canvas = element("drawingCanvas")

    def tap_tool(name):
        opener = element("mobileToolsBtn")
        if opener.is_visible():
            opener.tap()
        page.locator(f'.tool[data-tool="{name}"]').tap()

    def tap_world(x, y):
        bounds = canvas.bounding_box()
        canvas.tap(position=dict(x=bounds["width"] / 2 + x, y=bounds["height"] / 2 + y))

    for name in ("newCanvasBtn", "exportBtn"):
        assert element(name).evaluate("""el => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
        }"""), name
    settings = element("mobileInspectorBtn")
    if settings.is_visible():
        settings.tap()
    learn = page.locator("#inspector > #learnBtn")
    expect(learn).to_be_visible()
    assert learn.bounding_box()["y"] + learn.bounding_box()["height"] <= page.locator(".grid-settings-panel").bounding_box()["y"] + 1
    learn.tap()
    expect(element("courseReadingTitle")).to_have_text("Quick start")
    page.locator('[data-course-read="first-circle"]').last.tap()
    element("closeLearningBtn").tap()
    expect(settings if settings.is_visible() else learn).to_be_focused()
    tap_tool("circle")
    tap_world(0, 0)
    expect(element("dimensionValue")).to_be_visible()
    if width < 701 or height < 520:
        page.wait_for_function("document.querySelector('#dimensionValue').getBoundingClientRect().height >= 48")
    element("dimensionValue").fill("1.5")
    page.get_by_role("button", name="Place exact").tap()
    expect(element("repeatToolbar")).to_be_visible()
    element("repeatDoneBtn").tap()

    element("importInput").set_input_files(dict(
        name="overlap.formasacra", mimeType="application/json", buffer=overlap_project()))
    page.wait_for_function("!document.querySelector('#importInput').value")
    tap_tool("select")
    tap_world(65, 0)
    tap_world(15, 0)
    expect(element("selectionLabel")).to_have_text("Line selected")
    element("eraseSelectedBtn").tap()
    element("undoBtn").tap()
    tap_world(-30, 22)
    expect(element("selectionLabel")).to_have_text("Polygon selected")
    page.locator("#selectionMore summary").tap()
    element("eraseTappedEdgeBtn").tap()
    element("undoBtn").tap()

    bounds = canvas.bounding_box()
    x = bounds["x"] + bounds["width"] / 2
    y = bounds["y"] + bounds["height"] / 2
    page.mouse.move(x - 88, y - 72)
    page.mouse.down()
    page.mouse.move(x + 88, y + 72, steps=8)
    page.mouse.up()
    expect(element("multiSelectionLabel")).to_have_text("3 shapes selected")
    element("multiCopyBtn").tap()
    tap_world(80, -60)
    expect(element("pasteCount")).to_have_text("1 placed")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.webkit.launch()
        for width, height in [(390, 844), (844, 390), (1280, 850)]:
            context = browser.new_context(viewport=dict(width=width, height=height),
                                          has_touch=True, service_workers="block")
            check(context.new_page(), width, height)
            print(f"{width}×{height} passed", flush=True)
            context.close()
        browser.close()
