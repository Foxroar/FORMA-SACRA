"""Verify reversible isolation, node editing and Pencil-mode gestures."""
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from select_touch import BASE, serve


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    context = browser.new_context(viewport={"width":1440,"height":950},has_touch=True,
                                  service_workers="block")
    page = context.new_page()
    page.set_default_timeout(5500)
    page.route(BASE+"**",serve)
    page.goto(BASE)
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    el=lambda name: page.locator("#"+name)
    canvas=el("drawingCanvas")
    session=context.new_cdp_session(page)

    def coords(x,y):
        box=canvas.bounding_box()
        return round(box["x"]+box["width"]/2+x),round(box["y"]+box["height"]/2+y)

    def touch(event,*points):
        session.send("Input.dispatchTouchEvent",{"type":event,"touchPoints":[
            {"x":x,"y":y,"id":i+1} for i,(x,y) in enumerate(points)]})

    def saved():
        el("exportBtn").click()
        with page.expect_download() as file:
            page.locator('[data-export="project"]').click()
        return json.loads(Path(file.value.path()).read_bytes())["document"]

    circle={"id":"circle","type":"circle","r":80,"c":{"x":0,"y":0},"layerId":"layer-1","color":"#ffffff","width":1}
    line={"id":"line","type":"line","a":{"x":80,"y":-80},"b":{"x":80,"y":80},"layerId":"layer-1","color":"#ffffff","width":1}
    doc={"shapes":[circle,line],"layers":[{"id":"layer-1","name":"Geometry","visible":True}],
         "activeLayerId":"layer-1","units":"in","gridSnap":False,"snap":False}
    el("importInput").set_input_files(dict(name="precision.formasacra",mimeType="application/json",
        buffer=json.dumps(dict(version=1,format="synergy-project",document=doc)).encode()))
    page.wait_for_function("!document.querySelector('#importInput').value")

    page.mouse.click(*coords(80,0))
    expect(el("geometryInspectDetail")).to_have_text("Stroke 1 of 2")
    el("nextOverlap").click()
    expect(el("selectionLabel")).to_contain_text("circle",ignore_case=True)
    el("nextOverlap").click()
    expect(el("selectionLabel")).to_contain_text("line",ignore_case=True)
    page.locator("#selectionMore summary").click()
    page.locator("#selectionMore .isolate-launch").click()
    expect(el("clearIsolation")).to_be_visible()
    assert len(saved()["shapes"])==2
    page.locator("#selectionMore summary").click()
    el("showNodeHandles").click()
    page.mouse.move(*coords(80,-80)); page.mouse.down()
    page.mouse.move(*coords(95,-105),steps=5); page.mouse.up()
    assert saved()["shapes"][1]["a"]=={"x":95,"y":-105}
    el("closeNodeHandles").click(); el("clearIsolation").click()

    page.locator(".input-settings summary").click()
    el("pencilMode").check()
    el("touchUndo").check()
    page.locator('[data-tool="circle"]').click()
    touch("touchStart",coords(-50,0)); touch("touchEnd")
    expect(el("dimensionPopover")).to_be_hidden()
    assert len(saved()["shapes"])==2
    x,y=coords(-50,0)
    for event in ("mousePressed","mouseReleased"):
        session.send("Input.dispatchMouseEvent",{"type":event,"x":x,"y":y,"button":"left",
                                                "clickCount":1,"pointerType":"pen"})
    expect(el("dimensionPopover")).to_be_visible()
    el("dimensionValue").fill("1")
    page.get_by_role("button",name="Place exact").click()
    el("repeatDoneBtn").click()
    assert len(saved()["shapes"])==3
    touch("touchStart",coords(-35,0)); touch("touchStart",coords(-35,0),coords(35,0))
    touch("touchEnd")
    assert len(saved()["shapes"])==2
    page.locator('[data-tool="select"]').click()
    page.mouse.click(*coords(-80,0))
    page.locator("#selectionMore summary").click()
    el("offsetGeometry").click()
    el("offsetDistance").fill("0.25")
    el("offsetForm").get_by_role("button",name="Create offset").click()
    assert saved()["shapes"][-1]["r"]==104
    el("undoBtn").click()
    el("fabricationRole").select_option("cut")
    el("exportBtn").click(); el("openOutputBtn").click()
    el("printDialog").get_by_role("button",name="Vector",exact=True).click()
    expect(el("fabricationSummary")).to_contain_text("Cut · Geometry · 2 entities")
    with page.expect_download() as download:
        page.locator('[data-export="dxf"]').click()
    assert "CUT-1" in Path(download.value.path()).read_text()
    assert not errors,errors
    print("Overlap cycling, isolation, node edits, Pencil mode, gesture Undo and DXF roles passed",flush=True)
    browser.close()
