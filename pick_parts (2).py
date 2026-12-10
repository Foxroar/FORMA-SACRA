"""Pick exact members out of a drawing and verify each transformation from export."""
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from select_touch import BASE, serve


def check(browser, width, height):
    context = browser.new_context(viewport=dict(width=width, height=height), has_touch=True,
                                  service_workers="block")
    page = context.new_page()
    page.set_default_timeout(5000)
    page.route(BASE + "**", serve)
    page.goto(BASE)
    el = lambda name: page.locator("#" + name)
    canvas = el("drawingCanvas")

    def world(x, y):
        b = canvas.bounding_box()
        return round(b["x"] + b["width"]/2 + x), round(b["y"] + b["height"]/2 + y)

    def tap(x, y):
        page.touchscreen.tap(*world(x, y))

    def shapes():
        el("exportBtn").tap()
        with page.expect_download() as file:
            page.locator('[data-export="project"]').tap()
        return json.loads(Path(file.value.path()).read_bytes())["document"]["shapes"]

    def point(x, y):
        return dict(x=x, y=y)

    a, b, c = point(-80, 40), point(60, 40), point(0, -80)
    objects = [dict(type="line", a=a, b=b), dict(type="line", a=c, b=b),
               dict(type="line", a=a, b=c), dict(type="circle", c=point(0, 0), r=35),
               dict(type="circle", c=point(35, 0), r=35)]
    for i, obj in enumerate(objects):
        obj.update(id=f"s{i}", layerId="layer-1", width=1.5, color="#aaffee")
    doc = dict(shapes=objects, layers=[dict(id="layer-1", visible=True, name="Geometry")],
               snap=False, gridSnap=False, view=dict(pan=point(0, 0), zoom=1))
    el("importInput").set_input_files(dict(name="parts.formasacra", mimeType="application/json",
        buffer=json.dumps(dict(format="synergy-project", version=1, document=doc)).encode()))
    page.wait_for_function("!document.querySelector('#importInput').value")
    tap(-60, 40)
    el("pickPartsBtn").tap()
    tap(15, -50)
    tap(-60, 10)
    expect(el("partsName")).to_have_text("Triangle · 3 parts")
    tap(-60, 10)
    expect(el("partsName")).to_have_text("Custom selection · 2 parts")
    tap(-60, 10)
    el("useParts").tap()
    el("invertParts").tap()
    reflected = shapes()
    assert reflected[3:] == objects[3:]
    for before, after in zip(objects[:3], reflected):
        for k in ("a", "b"):
            assert after[k] == point(before[k]["x"], -40 - before[k]["y"])
    page.mouse.move(*world(0, 0))
    page.mouse.down()
    page.mouse.move(*world(23, 18), steps=5)
    page.mouse.up()
    moved = shapes()
    assert moved[3:] == objects[3:]
    for before, after in zip(reflected[:3], moved):
        for k in ("a", "b"):
            assert after[k] == point(before[k]["x"] + 23, before[k]["y"] + 18)
    el("copyParts").tap()
    el("pastePreviewBtn").tap()
    copies = shapes()
    assert copies[:5] == moved and [s["type"] for s in copies[5:]] == ["line"]*3
    el("cancelPasteBtn").tap()
    tap(-35, 0)
    el("pickPartsBtn").tap()
    tap(70, 0)
    expect(el("partsName")).to_have_text("Vesica Piscis · 2 parts")
    el("useParts").tap()
    el("invertParts").tap()
    assert shapes()[3:5] == moved[3:5]
    el("pickLens").tap()
    expect(el("sectionTitle")).to_have_text("2 sections selected")
    el("sectionErase").tap()
    trimmed = shapes()
    assert all(shape.get("arcDirection") == 1 for shape in trimmed[3:5])
    assert trimmed[:3] == moved[:3] and trimmed[5:] == copies[5:]
    el("undoBtn").tap()
    assert shapes() == copies
    # A second figure includes a coincident edge and two linked circles.
    corners = [point(-70, -65), point(70, -65), point(70, 65), point(-70, 65)]
    edges = [dict(type="line", a=v, b=corners[(i+1)%4], id=f"e{i}", layerId="layer-1")
             for i, v in enumerate(corners)]
    edges.append(dict(edges[1], id="extra"))
    linked = [dict(type="circle", c=point(0, 0), r=30, id="parent", layerId="layer-1"),
              dict(type="circle", c=point(0, 30), r=30, id="child", layerId="layer-1")]
    doc.update(shapes=edges + linked, links=[dict(kind="edge", target="child", source="parent",
                                                   angle=math.pi/2)])
    el("importInput").set_input_files(dict(name="overlaps.formasacra", mimeType="application/json",
        buffer=json.dumps(dict(format="synergy-project", version=1, document=doc)).encode()))
    page.wait_for_function("!document.querySelector('#importInput').value")
    tap(0, -65)
    el("pickPartsBtn").tap()
    tap(70, 0)
    expect(el("overlapPart")).to_be_visible()
    el("overlapPart").select_option("e1")
    tap(0, 65)
    tap(-70, 0)
    expect(el("partsName")).to_have_text("Rectangle · 4 parts")
    el("useParts").tap()
    el("invertParts").tap()
    assert shapes()[4] == edges[4]
    el("closeParts").tap()
    tap(30, 0)
    el("pickPartsBtn").tap()
    el("useParts").tap()
    expect(el("invertParts")).to_be_disabled()
    expect(el("detachParts")).to_be_visible()
    el("editParts").tap()
    tap(30, 30)
    el("useParts").tap()
    expect(el("invertParts")).to_be_enabled()
    el("invertParts").tap()
    result = shapes()
    assert abs(result[-2]["c"]["y"] - 30) < 1e-7 and abs(result[-1]["c"]["y"]) < 1e-7
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.webkit.launch()
        for w, h in [(1280, 850), (390, 844)]:
            check(browser, w, h)
            print(f"{w}×{h} passed", flush=True)
        browser.close()
