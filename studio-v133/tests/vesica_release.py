"""Exercise guided Vesica, project recovery, and exact-scale stencil export."""

import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from xml.etree import ElementTree

from playwright.sync_api import expect, sync_playwright

DRAWING = "electro-princess-sacred-guidance-v1"
ACTIVE = "forma-sacra-active-project"
SVG = "{http://www.w3.org/2000/svg}"


def saved_drawing(page):
    expect(page.locator("#saveState")).to_have_text("Saved on this device")
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", DRAWING)


def start_lesson(page):
    page.locator("#learnBtn").click()
    page.locator("#quickVesicaBtn").click()
    expect(page.locator("#learningStudio")).to_be_hidden()


def open_dimensions(page, drawing):
    circle = next(shape for shape in drawing["shapes"] if shape["type"] == "circle")
    canvas = page.locator("#drawingCanvas").bounding_box()
    view = drawing["view"]
    page.mouse.click(
        canvas["x"] + canvas["width"] / 2 + view["pan"]["x"] + circle["c"]["x"] * view["zoom"],
        canvas["y"] + canvas["height"] / 2 + view["pan"]["y"] + (circle["c"]["y"] + circle["r"]) * view["zoom"],
    )
    page.locator("#editShapeBtn").click()
    expect(page.locator("#shapeEditForm")).to_be_visible()
    page.locator("#shapeEditUnit").select_option("in")
    return page.locator("#shapeEditSize")


def export_file(page, selector):
    page.locator("#exportBtn").click()
    with page.expect_download() as pending:
        page.locator(selector).click()
    return pending.value.path()


def check_release(browser, url, stencil_path):
    context = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True, accept_downloads=True)
    page = context.new_page()
    try:
        assert page.goto(url).ok
        start_lesson(page)
        coach = page.locator("#lessonCoachComplete")
        for _ in range(12):
            coach.click()
        expect(coach).to_have_text("Keep as project")
        coach.click()
        expect(page.locator("#lessonCoach")).to_be_hidden()
        name = "Vesica Piscis · Drawing"
        expect(page.locator("#activeProjectName")).to_have_value(name)
        drawing = saved_drawing(page)
        assert len(drawing["shapes"]) == 6
        editable = json.loads(export_file(page, '[data-export="project"]').read_text())
        assert editable["document"]["shapes"] == drawing["shapes"]

        original_id = page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).id", ACTIVE)
        open_dimensions(page, drawing).fill("2")
        page.close()
        page = context.new_page()
        assert page.goto(url).ok
        expect(page.locator("#activeProjectName")).to_have_value(name)
        expect(page.locator("#lessonCoach")).to_be_hidden()
        assert saved_drawing(page)["shapes"] == drawing["shapes"]
        start_lesson(page)
        expect(page.locator("#lessonCoach")).to_be_hidden()
        assert page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).id", ACTIVE) == original_id

        open_dimensions(page, saved_drawing(page)).fill("2")
        page.locator("#applyShapeEdit").click()
        revised = saved_drawing(page)
        assert [shape["r"] for shape in revised["shapes"] if shape["type"] == "circle"] == [96, 72]

        page.locator("#exportBtn").click()
        page.locator("#openOutputBtn").click()
        status = page.locator("#printStatus")
        expect(page.locator("#printScale")).to_have_value("actual")
        for text in ["2.5 × 2 in", "Guide layers excluded", "Fits the selected page", "Actual Size (100%)"]:
            expect(status).to_contain_text(text)
        page.locator("#printMode").select_option("construction")
        expect(status).to_contain_text("Guide layers included")
        page.locator("#printUnits").select_option("mm")
        expect(status).to_contain_text("63.5 × 50.8 mm")
        page.locator("#printMode").select_option("art")
        page.locator("#printScale").select_option("fit")
        expect(status).to_contain_text("Fit to Page scales the artwork")
        page.locator('#printDialog [aria-label="Close export preview"]').click()
        page.locator("#exportBtn").click()
        page.locator("#openOutputBtn").click()
        expect(page.locator("#printScale")).to_have_value("actual")
        with page.expect_download() as pending:
            page.locator("#printDownloadBtn").click()
        exported = pending.value.path().read_bytes()
        sheet = ElementTree.fromstring(exported)
        assert sheet.attrib["width"] == "8.5in" and sheet.attrib["height"] == "11in"
        art, marks = sheet.findall(SVG + "g")
        assert art.attrib["transform"].endswith("scale(1)")
        circles = art.findall(SVG + "circle")
        assert sorted(float(circle.attrib["r"]) for circle in circles) == [72, 96]
        mark = marks.find(SVG + "rect")
        assert mark.attrib["width"] == mark.attrib["height"] == "96"
        if stencil_path:
            stencil_path.write_bytes(exported)
        page.locator('#printDialog [aria-label="Close export preview"]').click()

        open_dimensions(page, revised).fill("20")
        page.locator("#applyShapeEdit").click()
        saved_drawing(page)
        page.locator("#exportBtn").click()
        page.locator("#openOutputBtn").click()
        expect(status).to_contain_text("Does not fit at exact scale")
        expect(page.locator("#printDownloadBtn")).to_be_disabled()
        page.locator("#printScale").select_option("fit")
        expect(page.locator("#printDownloadBtn")).to_be_enabled()
        page.locator('#printDialog [aria-label="Close export preview"]').click()
        page.locator("#undoBtn").click()
        assert saved_drawing(page)["shapes"] == revised["shapes"]

        # Simulate closing after the recovery mirror writes but before the gallery transaction finishes.
        page.evaluate("""([drawingKey, activeKey]) => {
          const mirrored = JSON.parse(localStorage.getItem(drawingKey));
          mirrored.shapes.find(shape => shape.type === 'circle').r = 120;
          localStorage.setItem(drawingKey, JSON.stringify(mirrored));
          const active = JSON.parse(localStorage.getItem(activeKey));
          active.mirrorSavedAt = Date.now() + 10000;
          localStorage.setItem(activeKey, JSON.stringify(active));
        }""", [DRAWING, ACTIVE])
        assert page.reload().ok
        expect(page.locator("#recoveryDialog")).to_be_visible()
        expect(page.locator("#recoveryDescription")).to_contain_text("separate project")
        expect(page.locator("#activeProjectName")).to_have_value(name)
        assert saved_drawing(page)["shapes"] == revised["shapes"]
        page.get_by_role("button", name="Close recovery").click()
        page.locator("#exportBtn").click()
        page.locator('[data-export="recovery"]').click()
        page.locator("#openRecoveryCopy").click()
        expect(page.locator("#recoveryDialog")).to_be_hidden()
        expect(page.locator("#activeProjectName")).to_have_value(name + " · Recovered copy")
        copy = saved_drawing(page)
        assert copy["shapes"][0]["r"] == 120
        assert page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).id", ACTIVE) != original_id
        page.locator("#openProjectsBtn").click()
        page.get_by_role("button", name="Open " + name, exact=True).click()
        expect(page.locator("#projectsDialog")).to_be_hidden()
        expect(page.locator("#lessonCoach")).to_be_hidden()
        assert saved_drawing(page)["shapes"] == revised["shapes"]
        print("Guided Vesica, editable project, interrupted edit, exact-size stencil, and recovery copy passed.")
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
