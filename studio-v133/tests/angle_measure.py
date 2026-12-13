"""Exercise the temporary three-point protractor with actual browser pointer dispatch."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

HOOK = """
  window.angleTest = {
    setup() {
      const line = (x,y) => ({type:'line', id:'test'+y, layerId:state.activeLayerId,
        a:{x,y},b:{x:x+80,y},color:'#fff',width:1});
      state.shapes=[line(100,0),line(100,-10),line(100*Math.sqrt(3)/2,50)];
      state.layers[0].locked=true;
      draw();
    },
    view(zoom, x, y) { state.zoom=zoom; state.pan={x,y}; draw(); },
    screen(x,y) {
      const r=canvas.getBoundingClientRect(), p=worldToScreen({x,y});
      return [p.x+r.left,p.y+r.top];
    },
    points:()=>angleCheck?.points,
    document:()=>JSON.stringify([savedState(),state.undo,state.redo,svgMarkup(),
      dxfMarkup(vectorShapes(),'in'),printShapes(),window.saveCalls]),
    unlock(){state.layers[0].locked=false;state.snap=false;}
  };
"""


def exercise(browser, url, script, webkit):
    page = browser.new_page(viewport={"width": 1280, "height": 846}, has_touch=True, service_workers="block")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/app.js?*", lambda route: route.fulfill(content_type="text/javascript", body=script))
    page.goto(url)
    page.wait_for_function("window.angleTest && document.querySelector('#saveState').textContent.includes('No drawing saved yet')")
    page.evaluate("angleTest.setup()")
    doc = lambda: page.evaluate("angleTest.document()")
    points = lambda: page.evaluate("angleTest.points()")
    screen = lambda x,y: page.evaluate("([x,y])=>angleTest.screen(x,y)", [x,y])
    tap = lambda x,y: page.touchscreen.tap(*screen(x,y))
    tool = page.locator('[data-tool="measure"]')
    angle = page.locator('#measureAngle')
    value = page.locator('#activeMeasureValue')
    detail = page.locator('#activeMeasureDetail')
    before = doc()
    tool.tap()
    expect(page.locator('#measureDistance')).to_have_attribute('aria-pressed','true')
    angle.tap()
    expect(detail).to_contain_text('first arm')
    tap(0, -110)
    expect(detail).to_contain_text('vertex')
    tap(0, -110)
    expect(detail).to_contain_text('already used')
    assert len(points()) == 1
    tap(0,0)
    expect(detail).to_contain_text('second arm')
    for bad in [(0,0),(0,-110)]:
        tap(*bad)
        assert len(points()) == 2
        expect(value).to_have_text('—')
    tap(-100,0)
    expect(value).to_have_text('90°')
    assert doc() == before
    # Two line endpoints are 10 pixels apart. The nearest gives ~84.29°,
    # while the second is a genuine right angle.
    tap(0,-110)
    tap(0,0)
    tap(101,-9)
    expect(page.locator('#snapChooser')).to_be_visible()
    assert len(points()) == 2
    page.locator('#nextSnapChoice').tap()
    page.locator('#useSnapChoice').tap()
    assert points()[2] == {'x':100,'y':0}, points()
    expect(value).to_have_text('90°')
    assert doc() == before
    page.locator('#cancelAngle').tap()
    assert points() is None
    expect(value).to_have_text('—')
    angle.tap()
    for zoom, pan in [(1,0), (1.75,-25), (.75,31)]:
        page.evaluate('([z,x])=>angleTest.view(z,x,23)',[zoom,pan])
        for first, last in [((225,0),(87,50)), ((87,50),(225,0))]:
            tap(*first)
            tap(0,0)
            tap(*last)
            expect(value).to_have_text('30°')
    page.evaluate("angleTest.view(1,0,0)")
    assert doc() == before
    page.keyboard.press("Escape")
    assert points() is None
    angle.tap()
    for x,y in [(0,-100),(0,0),(0,100)]:
        page.mouse.click(*screen(x,y))
    expect(value).to_have_text('180°')
    for x,y in [(0,-100),(0,0),(0,-150)]:
        tap(x,y)
    expect(value).to_have_text('0°')
    page.locator('[data-tool="select"]').tap()
    assert points() is None
    tool.tap()
    expect(page.locator('#measureUnit')).to_be_visible()
    angle.tap()
    tap(-110,0)
    if not webkit:
        cdp = page.context.new_cdp_session(page)

        def touch(kind, *coords):
            contacts = []
            for i, point in enumerate(coords):
                x,y = screen(*point)
                contacts.append(dict(x=x,y=y,id=i+1))
            cdp.send("Input.dispatchTouchEvent", dict(type=kind,touchPoints=contacts))

        touch('touchStart',(0,0))
        touch('touchCancel')
        assert len(points()) == 1
        touch('touchStart',(0,0))
        touch('touchStart',(0,0),(100,100))
        touch('touchMove',(-30,-30),(140,140))
        touch('touchEnd')
        assert len(points()) == 1
        page.evaluate("angleTest.view(1,0,0)")

        def pen(kind, x, y):
            a,b = screen(x,y)
            cdp.send("Input.dispatchMouseEvent",dict(type=kind,x=a,y=b,button="left",
                     buttons=int(kind=="mousePressed"),clickCount=1,pointerType="pen"))

        pen("mousePressed",0,0)
        touch('touchStart',(35,35))
        touch('touchEnd')
        pen("mouseReleased",0,0)
        assert len(points()) == 1
        for point in [(0,0),(0,110)]:
            pen("mousePressed",*point)
            pen("mouseReleased",*point)
        expect(value).to_have_text("90°")
        assert doc() == before
    page.locator('#measureDistance').tap()
    page.evaluate("angleTest.unlock()")
    tap(0,0)
    tap(-96,0)
    expect(value).to_have_text('1.00 in')
    page.locator('#undoBtn').tap()
    expect(value).to_have_text('—')
    page.locator('#redoBtn').tap()
    expect(value).to_have_text('1.00 in')
    assert not errors,errors
    print('Angles, targeting, read-only checks and distance history passed in', browser.browser_type.name)
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--webkit',action='store_true')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = (root/'app.js').read_text().replace('  initializeStudio();',HOOK+'  initializeStudio();')
    source = source.replace('function scheduleSave() {','function scheduleSave() { window.saveCalls = (window.saveCalls || 0) + 1;')
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as p:
            browser = p.webkit.launch() if args.webkit else p.chromium.launch(executable_path=args.chromium)
            exercise(browser, f'http://127.0.0.1:{server.server_port}/',source,args.webkit)
            browser.close()
