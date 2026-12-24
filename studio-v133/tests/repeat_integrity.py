"""Real UI repeat/layer safety, exact duplicate policy, and portable backup."""
import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright
from erase_touch import SHAPES

ROOT = Path(__file__).resolve().parents[1]
HOOK = """
window.repeatPrecisionProbe = () => {
  const source = {type:'circle', c:{x:0,y:0}, r:48};
  const close = { ...source, c:{x:2,y:0}};
  const original = state.zoom;
  const decisions = [.05,.1,1,4].map(zoom => {
    state.zoom=zoom;
    return [sameRepeatPlacement(source,source),sameRepeatPlacement(source,close)];
  });
  state.zoom=original;
  return decisions;
};
"""
parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--webkit', action='store_true')
args = parser.parse_args()

def setup(browser, url):
    page = browser.new_page(viewport={'width':1280,'height':846}, has_touch=True, service_workers='block')
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    assert page.goto(url).ok
    page.locator('#gridSnapEnabled').uncheck()
    page.locator('#geometrySnapEnabled').uncheck()
    box = page.locator('#drawingCanvas').bounding_box()
    x, y = round(box['x']+box['width']/2), round(box['y']+box['height']/2)
    page.locator('[data-tool="circle"]').click()
    page.mouse.click(x,y)
    page.mouse.click(x+48,y)
    page.wait_for_function(f"() => ({SHAPES})().length === 1")
    expect(page.locator('#repeatToolbar')).to_be_visible()
    expect(page.locator('#repeatPreviewBtn')).to_be_enabled()
    return page, x, y, errors

def doc(page):
    return page.evaluate("JSON.parse(localStorage.getItem('electro-princess-sacred-guidance-v1'))")

def wait_layer(page, prop, value):
    page.wait_for_function("([prop,value]) => JSON.parse(localStorage.getItem('electro-princess-sacred-guidance-v1')).layers[0][prop] === value", arg=[prop,value])

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        browser = p.webkit.launch() if args.webkit else p.chromium.launch(executable_path=args.chromium)
        for action, prop, value in [('lock','locked',True),('visibility','visible',False)]:
            page,x,y,errors = setup(browser,url)
            before=doc(page)['shapes']
            page.locator(f'#layerList .layer-row.active [data-action="{action}"]').tap()
            wait_layer(page,prop,value)
            # The invalid ghost is cleared without making a drawing edit.
            expect(page.locator('#repeatPreviewBtn')).to_be_disabled()
            expect(page.locator('#repeatHint')).to_contain_text('Source unavailable')
            page.evaluate('document.activeElement.blur()')
            page.keyboard.press('Control+d')
            page.keyboard.press('Enter')
            page.touchscreen.tap(x+100,y+40)
            assert doc(page)['shapes']==before
            # The next Undo is the layer change, not a rejected placement.
            page.locator('#undoBtn').tap()
            wait_layer(page,prop,not value)
            assert doc(page)['shapes']==before
            # Choose the original again and demonstrate normal repeat and undo.
            page.locator('#copyToolBtn').tap()
            page.touchscreen.tap(x+48,y)
            expect(page.locator('#repeatPreviewBtn')).to_be_enabled()
            page.locator('#repeatPreviewBtn').tap()
            page.wait_for_function(f"() => ({SHAPES})().length === 2")
            page.locator('#undoBtn').tap()
            page.wait_for_function(f"() => ({SHAPES})().length === 1")
            assert doc(page)['shapes']==before
            assert not errors, errors
            page.close()
            print(f'{action}: stale Repeat button, keyboard, touch, and Undo passed')
        # Separate user-facing keyboard deletion path shares the erase safety check.
        page,x,y,errors=setup(browser,url)
        page.locator('#repeatPreviewBtn').tap()
        page.wait_for_function(f"() => ({SHAPES})().length === 2")
        page.locator('#repeatDoneBtn').tap()
        page.locator('[data-tool="lasso"]').tap()
        page.mouse.move(x-70,y-70)
        page.mouse.down()
        page.mouse.move(x+120,y+70)
        page.mouse.up()
        expect(page.locator('#multiSelectionLabel')).to_have_text('2 shapes selected')
        before=doc(page)['shapes']
        page.locator('#layerList .layer-row.active [data-action="lock"]').tap()
        wait_layer(page,'locked',True)
        page.evaluate('document.activeElement.blur()')
        page.keyboard.press('Delete')
        assert doc(page)['shapes']==before
        page.locator('#undoBtn').tap()
        wait_layer(page,'locked',False)
        assert doc(page)['shapes']==before
        # Portable backup is a real download, not simply a successful autosave.
        page.locator('#openProjectsBtn').tap()
        expect(page.locator('#projectsDialog')).to_be_visible()
        expect(page.locator('#projectsDialog header p')).to_contain_text('this browser on this device')
        with page.expect_download() as pending:
            page.locator('#gallerySaveBackupBtn').tap()
        download=pending.value
        exported=download.path().read_bytes()
        backup=json.loads(exported)
        assert backup['document']['shapes']==before
        assert download.suggested_filename.endswith('.formasacra')
        assert not errors, errors
        page.close()
        reopened=browser.new_page(viewport={'width':1280,'height':846},has_touch=True,service_workers='block')
        assert reopened.goto(url).ok
        reopened.locator('#importInput').set_input_files({'name':'Repeat-backup.formasacra','mimeType':'application/json','buffer':exported})
        reopened.wait_for_function(f"() => ({SHAPES})().length === 2")
        assert doc(reopened)['shapes']==before
        assert doc(reopened)['layers']==backup['document']['layers']
        reopened.locator('#undoBtn').tap()
        reopened.wait_for_function(f"() => ({SHAPES})().length === 1")
        assert doc(reopened)['shapes']==before[:1]
        reopened.close()
        print('Locked multi-selection Delete, actual editable backup, fresh-context reopen and Undo passed')
        page=browser.new_page(service_workers='block')
        script=(ROOT/'app.js').read_text().replace('  initializeStudio();',HOOK+'  initializeStudio();')
        page.route('**/app.js?*',lambda r:r.fulfill(content_type='text/javascript',body=script))
        assert page.goto(url).ok
        assert page.evaluate('repeatPrecisionProbe()')==[[True,False]]*4
        print('Exact duplicate vs 0.529 mm separation identical at 5%, 10%, 100%, 400%')
        browser.close()
