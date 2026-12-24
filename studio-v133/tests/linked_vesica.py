"""Exercise linked Vesica edits, stale recovery, and true-scale outputs."""

import argparse
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from xml.etree import ElementTree

from playwright.sync_api import expect, sync_playwright

from vesica_release import SVG, saved_drawing


def artifacts(drawing):
    shapes = drawing["shapes"]
    return ([shape for shape in shapes if shape["type"] == "circle"],
            [shape for shape in shapes if shape.get("arcDirection")],
            next(shape for shape in shapes if shape.get("name") == "Common chord"),
            next(shape for shape in shapes if shape.get("name") == "Center line"))


def point_close(first, second):
    return math.hypot(first["x"] - second["x"], first["y"] - second["y"]) < 1e-7


def check_geometry(drawing):
    circles, arcs, chord, axis = artifacts(drawing)
    assert len(circles) == len(arcs) == 2
    assert point_close(axis["a"], circles[0]["c"]) and point_close(axis["b"], circles[1]["c"])
    for circle, arc in zip(circles, arcs):
        assert arc["r"] == circle["r"] and point_close(arc["c"], circle["c"])
        for point in arc["points"]:
            distance = math.hypot(point["x"] - circle["c"]["x"], point["y"] - circle["c"]["y"])
            assert math.isclose(distance, circle["r"], abs_tol=1e-7)
    first, second = arcs
    assert point_close(chord["a"], first["points"][0]) and point_close(chord["b"], first["points"][1])
    assert point_close(chord["a"], second["points"][1]) and point_close(chord["b"], second["points"][0])


def select_circle(page, drawing, side=-1):
    circle = artifacts(drawing)[0][0]
    canvas = page.locator("#drawingCanvas").bounding_box()
    zoom, pan = drawing["view"]["zoom"], drawing["view"]["pan"]
    page.locator('[data-tool="select"]').click()
    page.mouse.click(canvas["x"] + canvas["width"] / 2 + pan["x"] + zoom * (circle["c"]["x"] + side * circle["r"]),
                     canvas["y"] + canvas["height"] / 2 + pan["y"] + zoom * circle["c"]["y"])


def set_diameter(page, inches):
    page.locator("#editShapeBtn").click()
    page.locator("#shapeEditUnit").select_option("in")
    page.locator("#shapeEditSize").fill(str(inches))
    page.locator("#applyShapeEdit").click()
    return saved_drawing(page)


def open_output(page, vector=False):
    page.locator("#exportBtn").click()
    page.locator("#openOutputBtn").click()
    if vector:
        page.locator("#showVectorOutput").click()


def close_output(page):
    page.get_by_role("button", name="Close export preview").click()


def download(page, selector):
    with page.expect_download() as pending:
        page.locator(selector).click()
    return pending.value.path().read_bytes()


def check_release(browser, url, stencil_path):
    context = browser.new_context(viewport={"width": 1280, "height": 900}, has_touch=True, accept_downloads=True)
    try:
        context.add_init_script("""window.staleTags = [];
            const fillText = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function (label, ...args) {
              if (label === 'Stale · last position') window.staleTags.push(args.slice(0, 2));
              return fillText.call(this, label, ...args);
            };""")
        page = context.new_page()
        page.set_default_timeout(6000)
        assert page.goto(url).ok
        expect(page.locator("#saveState")).to_have_attribute("data-health", "empty")
        page.locator("#starterSize").fill("4")
        page.locator("#starterUnit").select_option("in")
        page.locator('.starter-grid [data-template="vesica"]').click()
        page.locator("#pastePreviewBtn").click()
        initial = saved_drawing(page)
        check_geometry(initial)
        assert initial["layers"][-2]["guide"]
        assert initial["layers"][-1]["name"] == "Vesica lens"
        page.locator('[data-tool="select"]').click()

        open_output(page, vector=True)
        page.locator("#vectorUnit").select_option("in")
        expect(page.locator("#vectorDimensions")).to_contain_text("Drawing 2 × 3.464 in")
        vector = download(page, '[data-export="scaled-svg"]')
        svg = ElementTree.fromstring(vector)
        assert len(svg.findall(".//" + SVG + "circle")) == 0
        outline = svg.findall(".//" + SVG + "path")
        assert len(outline) == 2 and all(" A 192 192 " in path.attrib["d"] for path in outline)
        _, _, width, height = map(float, svg.attrib["viewBox"].split())
        assert math.isclose((width - 60) / 96, 2) and math.isclose((height - 60) / 96, 2 * math.sqrt(3))
        assert math.isclose(float(svg.attrib["width"].removesuffix("in")) / width, 1 / 96)
        assert math.isclose(float(svg.attrib["height"].removesuffix("in")) / height, 1 / 96)
        dxf = download(page, '[data-export="dxf"]').decode().splitlines()
        assert dxf.count("ARC") == 2
        for index, item in enumerate(dxf):
            if item == "ARC":
                radius = dxf.index("40", index + 1, index + 30)
                assert float(dxf[radius + 1]) == 2
        page.locator("#exportGuides").check()
        with_guides = ElementTree.fromstring(download(page, '[data-export="scaled-svg"]'))
        assert len(with_guides.findall(".//" + SVG + "circle")) == 2
        assert len(with_guides.findall(".//" + SVG + "line")) == 2
        page.locator("#exportGuides").uncheck()
        close_output(page)

        page.locator("#zoomIn").click()
        expect(page.locator("#zoomReset")).to_have_text("128%")
        open_output(page, vector=True)
        expect(page.locator("#vectorDimensions")).to_contain_text("Drawing 2 × 3.464 in")
        assert download(page, '[data-export="scaled-svg"]') == vector
        page.locator("#showPrintOutput").click()
        expect(page.locator("#printStatus")).to_contain_text("2 × 3.464 in")
        stencil = download(page, "#printDownloadBtn")
        sheet = ElementTree.fromstring(stencil)
        artwork, calibration = sheet.findall(SVG + "g")
        assert artwork.attrib["transform"].endswith("scale(1)")
        mark = calibration.find(SVG + "rect")
        assert mark.attrib["width"] == mark.attrib["height"] == "96"
        if stencil_path:
            stencil_path.write_bytes(stencil)
        close_output(page)

        page.locator("#zoomReset").click()
        select_circle(page, initial)
        changed = set_diameter(page, 5)
        check_geometry(changed)
        assert artifacts(changed)[0][0]["r"] == 240
        assert artifacts(changed)[1] != artifacts(initial)[1]
        assert artifacts(changed)[2] != artifacts(initial)[2]

        last_valid = artifacts(changed)[1:]
        stale = set_diameter(page, 9)
        assert artifacts(stale)[0][0]["r"] == 432
        assert artifacts(stale)[1:] == last_valid
        assert page.reload().ok
        assert artifacts(saved_drawing(page))[1:] == last_valid
        assert page.evaluate("new Set(staleTags.map(point => JSON.stringify(point))).size") == 2
        open_output(page, vector=True)
        expect(page.locator("#vectorStaleWarning")).to_contain_text("2 affected shapes")
        page.locator("#exportGuides").check()
        expect(page.locator("#vectorStaleWarning")).to_contain_text("3 affected shapes")
        warnings = []

        def cancel_output(dialog):
            warnings.append(dialog.message)
            dialog.dismiss()

        downloads = []
        page.on("download", lambda item: downloads.append(item))
        page.on("dialog", cancel_output)
        page.locator('[data-export="scaled-svg"]').click()
        assert len(warnings) == 1 and not downloads
        page.locator("#showPrintOutput").click()
        expect(page.locator("#printStaleWarning")).to_contain_text("2 affected shapes")
        page.locator("#printDownloadBtn").click()
        assert len(warnings) == 2 and not downloads
        page.remove_listener("dialog", cancel_output)
        close_output(page)

        select_circle(page, stale, side=1)
        restored = set_diameter(page, 4)
        check_geometry(restored)
        open_output(page, vector=True)
        expect(page.locator("#vectorStaleWarning")).to_have_text("")
        page.locator("#exportGuides").uncheck()
        expect(page.locator("#vectorDimensions")).to_contain_text("Drawing 2 × 3.464 in")
        print("Linked Vesica: exact arcs, 1:1 SVG and DXF, zoom invariance, stale reload, warnings, and restored crossings passed.")
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    parser.add_argument("--stencil", type=Path, help="Save the tested stencil to this path")
    args = parser.parse_args()
    directory = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium)
                check_release(browser, f"http://127.0.0.1:{server.server_port}/", args.stencil)
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
