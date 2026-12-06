"""Exercise the precision tools through their normal canvas and dialog entry points."""
import json
import math
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from select_touch import BASE, serve

with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    context = browser.new_context(viewport={"width":1440,"height":950}, service_workers="block")
    page = context.new_page()
    page.set_default_timeout(5500)
    errors=[]
    page.on("pageerror",lambda error: (print(error,flush=True),errors.append(str(error))))
    page.route(BASE+"**",serve)
    page.goto(BASE)
    el=lambda name:page.locator("#"+name)
    layer={"id":"layer-1","name":"Geometry","visible":True,"locked":False}
    def circle(id,x,y,r):
        return {"id":id,"type":"circle","c":{"x":x,"y":y},"r":r,"width":1,"layerId":layer["id"]}
    def line(id,a,b):
        return {"id":id,"type":"line","a":{"x":a,"y":130},"b":{"x":b,"y":130},"width":1,"layerId":layer["id"]}
    def upload(name, data, mime):
        el("importInput").set_input_files(dict(name=name,mimeType=mime,buffer=data.encode()))
    def open_project(shapes,links=()):
        doc=dict(shapes=shapes,layers=[layer],links=list(links),activeLayerId=layer["id"],gridSnap=False,units="in")
        upload("fixture.formasacra",json.dumps(dict(version=1,format="synergy-project",document=doc)),"application/json")
        page.wait_for_function("!document.querySelector('#importInput').value")
    def saved():
        el("exportBtn").click()
        with page.expect_download() as f:
            page.locator('[data-export="project"]').click()
        return json.loads(Path(f.value.path()).read_bytes())["document"]
    def point(x,y):
        box=el("drawingCanvas").bounding_box()
        page.mouse.click(box["x"]+box["width"]/2+x,box["y"]+box["height"]/2+y)
    a,b=circle("a",-48,0,96),circle("b",48,0,96)
    open_project([a,b])
    point(-48,-96)
    page.locator("#selectionMore summary").click()
    page.locator("#selectionMore .arrange-launch").click()
    el("arrangeMode").select_option("linear")
    el("arrayCount").fill("2"); el("arrayX").fill("-2"); el("arrayY").fill("0")
    el("arrangeForm").get_by_role("button",name="Apply",exact=True).click()
    doc=saved()
    assert doc["shapes"][-1]["c"]["x"]==-240 and doc["links"][-1]["kind"]=="array"
    open_project(doc["shapes"],doc["links"])
    point(-48,-96)
    page.locator("#selectionMore summary").click()
    el("editNodes").click()
    el("nodeY").fill("-0.25")
    el("nodeForm").get_by_role("button",name="Apply point").click()
    assert [x["c"]["y"] for x in saved()["shapes"]]==[-24,0,-24]
    point(-48,-120); page.locator("#selectionMore summary").click(); el("editLinkedArray").click()
    el("arrayCount").fill("3")
    el("arrangeForm").get_by_role("button",name="Apply",exact=True).click()
    edited=saved()
    assert edited["shapes"][2]["id"]==doc["shapes"][2]["id"]
    assert [s["c"]["x"] for s in edited["shapes"][-2:]]==[-240,-432]
    point(48,-96); page.locator("#selectionMore summary").click(); el("linkGeometryBtn").click()
    el("geometryLinkKind").select_option("tangent")
    el("geometryLinkSource").select_option("a")
    el("applyGeometryLink").click()
    page.keyboard.press("Escape")
    new=saved()["shapes"]
    assert math.isclose(math.dist(tuple(new[0]["c"].values()),tuple(new[1]["c"].values())),192)
    open_project([a,b])
    page.locator('[data-tool="region"]').click()
    point(0,0)
    expect(el("keepRegion")).to_be_enabled()
    el("keepRegion").click()
    arcs=saved()["shapes"][2:]
    assert len(arcs)==2 and all(s.get("arcDirection") for s in arcs)
    upload("ruler.svg",'<svg xmlns="http://www.w3.org/2000/svg" width="2in" height="1in" viewBox="0 0 200 100"><line x1="0" y1="50" x2="100" y2="50"/></svg>',"image/svg+xml")
    expect(el("vectorImportSummary")).to_contain_text("1 editable entities")
    el("placeVectorImport").click()
    shape=saved()["shapes"][-1]
    assert math.isclose(shape["b"]["x"]-shape["a"]["x"],96)
    dxf="\n".join(map(str,[0,"SECTION",2,"HEADER",9,"$INSUNITS",70,4,0,"ENDSEC",0,"SECTION",2,"ENTITIES",0,"CIRCLE",10,25.4,20,0,40,25.4,0,"ENDSEC",0,"EOF"]))
    upload("circle.dxf",dxf,"application/dxf")
    expect(el("vectorImportSummary")).to_contain_text("DXF header units")
    el("placeVectorImport").click()
    assert math.isclose(saved()["shapes"][-1]["r"],96)
    open_project([line("left",-50,0),line("right",.2,50)])
    el("exportBtn").click(); el("openOutputBtn").click()
    el("printDialog").get_by_role("button",name="Vector",exact=True).click()
    expect(el("vectorDxfChecks")).to_contain_text("1 nearby gaps")
    el("showExportFindings").click(); el("nextGap").click()
    expect(el("exportFindingStatus")).to_contain_text("0.052917 mm")
    el("joinGap").click()
    assert len(saved()["shapes"])==3
    el("focusCanvas").click(); expect(el("inspector")).to_be_hidden()
    el("exitCanvasFocus").click(); expect(el("inspector")).to_be_visible()
    assert not errors,errors
    print("Linked copy, constraints, region, SVG/DXF, cut findings and canvas view passed",flush=True)
    browser.close()
