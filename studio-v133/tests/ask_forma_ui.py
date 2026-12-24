"""Ask Forma in the actual app: UI, safe guidance, source, and no drawing edits."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
from erase_touch import SHAPES

parser=argparse.ArgumentParser()
parser.add_argument('--chromium')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium)
        for width,height in [(1194,834),(820,1180),(390,844),(844,390)]:
            page=browser.new_page(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,service_workers='block')
            page.set_default_timeout(7000)
            errors=[]
            nonlocal_requests=[]
            page.on('pageerror', lambda err:errors.append(str(err)))
            page.on('request', lambda req:nonlocal_requests.append(req.url) if not req.url.startswith(url) else None)
            assert page.goto(url).ok
            expect(page.locator('#saveState')).to_have_attribute('data-health','empty')
            # The pre-existing studio stylesheet loads two Google font families.
            # Wait for that ordinary startup traffic before testing the assistant.
            page.evaluate('document.fonts.ready.then(() => true)')
            initial_requests=nonlocal_requests[:]
            assert all(u.startswith(('https://fonts.googleapis.com/css2?family=DM+Sans:', 'https://fonts.gstatic.com/s/dmsans/', 'https://fonts.gstatic.com/s/italiana/')) for u in initial_requests),initial_requests
            nonlocal_requests.clear()
            # Put a real circle on the canvas, with an active Repeat preview.
            if page.locator('#mobileToolsBtn').is_visible():
                page.locator('#mobileToolsBtn').tap()
            page.locator('[data-tool="circle"]').tap()
            canvas=page.locator('#drawingCanvas')
            canvas.tap()
            page.locator('#dimensionValue').fill('0.5')
            page.get_by_role('button',name='Place exact').tap()
            page.wait_for_function(f"() => ({SHAPES})().length === 1")
            before=page.evaluate(SHAPES)
            expect(page.locator('#repeatToolbar')).to_be_visible()
            if page.locator('#mobileInspectorBtn').is_visible():
                page.locator('#mobileInspectorBtn').tap()
            page.locator('#openAskForma').tap()
            dialog=page.locator('#askFormaDialog')
            expect(dialog).to_be_visible()
            box=dialog.bounding_box()
            assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width+1 and box['y']+box['height']<=height+1,box
            expect(dialog.locator('header p')).to_contain_text('On-device help')
            dialog.get_by_role('button',name='Draw a Vesica').tap()
            expect(dialog.locator('#askFormaAnswer')).to_contain_text('Draw your first Vesica Piscis')
            expect(dialog.locator('#askFormaSource')).to_contain_text('Learn, practice and Cymatics')
            # Modal keyboard shortcuts must not edit the drawing.
            field=dialog.locator('#askFormaQuestion')
            field.fill("Why won't my circle snap?")
            dialog.get_by_role('button',name='Ask Forma',exact=True).tap()
            expect(dialog.locator('#askFormaAnswer')).to_contain_text('Snap to geometry')
            field.fill('What is the price of bitcoin?')
            dialog.get_by_role('button',name='Ask Forma',exact=True).tap()
            expect(dialog.locator('#askFormaAnswer')).to_contain_text('couldn’t find a confident match')
            field.fill('<img src=x onerror=alert(1)>')
            dialog.get_by_role('button',name='Ask Forma',exact=True).tap()
            assert not dialog.locator('#askFormaAnswer img').count()
            dialog.get_by_role('button',name='Save a backup').tap()
            expect(dialog.locator('#askFormaAnswer')).to_contain_text('Save current backup')
            assert page.evaluate(SHAPES)==before
            dialog.locator('#askFormaSource').tap()
            expect(dialog).to_be_hidden()
            expect(page.locator('#manualDialog')).to_be_visible()
            expect(page.locator('#manual-projects h3')).to_be_visible()
            page.get_by_role('button',name='Close manual').tap()
            assert page.evaluate(SHAPES)==before
            expect(page.locator('#repeatToolbar')).to_be_visible()
            if page.locator('#mobileInspectorBtn').is_visible():
                page.locator('#mobileInspectorBtn').tap()
            page.locator('#openAskForma').tap()
            expect(dialog).to_be_visible()
            dialog.get_by_role('button',name='Clear').tap()
            expect(field).to_have_value('')
            expect(dialog.locator('#askFormaSource')).to_be_hidden()
            dialog.get_by_role('button',name='Close Ask Forma').tap()
            assert page.evaluate(SHAPES)==before
            assert not errors,errors
            assert not nonlocal_requests,nonlocal_requests
            print(f'{width}×{height}: local answers, source chapter, safe text, no external requests or drawing edits passed')
            page.close()
        browser.close()
