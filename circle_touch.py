"""A finger slide on first contact must leave exact circle entry available."""
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from select_touch import BASE, serve


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    context = browser.new_context(viewport={"width":1280,"height":850}, has_touch=True,
                                  service_workers="block")
    page = context.new_page()
    page.set_default_timeout(5000)
    page.route(BASE + "**", serve)
    page.goto(BASE)
    el = lambda name: page.locator("#" + name)
    session = context.new_cdp_session(page)

    def touch(event, *points):
        session.send("Input.dispatchTouchEvent", {"type":event, "touchPoints":[
            {"id":i+1,"x":x,"y":y} for i,(x,y) in enumerate(points)]})

    def circles():
        el("exportBtn").click()
        with page.expect_download() as file:
            page.locator('[data-export="project"]').click()
        return json.loads(Path(file.value.path()).read_bytes())["document"]["shapes"]

    circle = page.locator('[data-tool="circle"]')
    circle.tap()
    box = el("drawingCanvas").bounding_box()
    x, y = round(box["x"] + box["width"]/2), round(box["y"] + box["height"]/2)
    touch("touchStart", (x,y))
    touch("touchMove", (x+34,y+23))
    touch("touchEnd")
    expect(el("dimensionValue")).to_be_visible()
    expect(el("repeatToolbar")).to_be_hidden()
    assert circles() == []
    el("dimensionMode").select_option("diameter")
    el("dimensionUnit").select_option("in")
    el("dimensionValue").fill("2.5")
    page.touchscreen.tap(x+65,y)
    expect(el("dimensionValue")).to_have_value("2.5")
    page.get_by_role("button",name="Place exact").tap()
    expect(el("repeatToolbar")).to_be_visible()
    assert [s["r"] for s in circles()] == [120]
    el("repeatDoneBtn").tap()
    circle.tap()
    touch("touchStart", (x-70,y+50))
    touch("touchStart", (x-70,y+50),(x+70,y+50))
    touch("touchMove", (x-85,y+50),(x+85,y+50))
    touch("touchEnd")
    expect(el("dimensionValue")).to_be_hidden()
    assert len(circles()) == 1
    print("First-contact slide, exact diameter, and pinch cancellation passed",flush=True)
    browser.close()
