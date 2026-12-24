"""Verify the new-canvas snap default and compact touch controls."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--webkit', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as playwright:
        browser = playwright.webkit.launch() if args.webkit else playwright.chromium.launch(executable_path=args.chromium)
        for width, height in [(1194, 834), (390, 844), (844, 390), (320, 568)]:
            page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=True, is_mobile=True, service_workers='block')
            page.set_default_timeout(6000)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url)
            snap = page.locator('#gridSnapEnabled')
            expect(snap).to_be_checked()
            drawer = page.locator('#mobileInspectorBtn')
            if drawer.is_visible():
                drawer.tap()
                page.wait_for_function("document.querySelector('#inspector').getBoundingClientRect().right <= innerWidth + 1")
            snap.uncheck()
            project = page.evaluate("JSON.parse(localStorage.getItem('forma-sacra-active-project')).id")
            page.locator('#newCanvasBtn').tap()
            expect(snap).to_be_checked()
            page.locator('#openProjectsBtn').tap()
            page.locator(f'[data-project-id="{project}"] .project-card-actions [data-project-action=open]').tap()
            expect(snap).not_to_be_checked()
            page.locator('#newCanvasBtn').tap()
            expect(snap).to_be_checked()

            def assert_fits(selector):
                target = page.locator(selector)
                expect(target).to_be_visible()
                box = target.bounding_box()
                assert 0 <= box['x'] and box['x'] + box['width'] <= width + 1, (selector, box, page.evaluate('''() => ({ scrollX, stage: document.querySelector('#stage').getBoundingClientRect().toJSON(), width: innerWidth, visual: visualViewport.width })'''))
                assert 0 <= box['y'] and box['y'] + box['height'] <= height + 1, (selector, box)
                return box

            tools = page.locator('#mobileToolsBtn')
            if tools.is_visible():
                tools.tap()
            page.locator('[data-tool="circle"]').tap()
            canvas = page.locator('#drawingCanvas')
            canvas.tap()
            assert assert_fits('#dimensionPopover')['width'] <= 224
            field = page.locator('#dimensionValue')
            assert assert_fits('#dimensionValue')['height'] >= 44
            expect(field).to_have_css('font-size', '18px')
            field.fill('0.5')
            page.get_by_role('button', name='Place exact').tap()
            assert assert_fits('#repeatToolbar')['height'] <= 104
            angle = assert_fits('#repeatAngleInput')
            assert angle['height'] >= 44 and angle['width'] >= 58
            for primary in ('#repeatDoneBtn', '#repeatPreviewBtn'):
                button = assert_fits(primary)
                assert button['height'] >= 44 and button['width'] >= 44, button
                expect(page.locator(primary)).to_have_css('font-size', '12px')
            page.get_by_role('button', name='Hide repeat placement controls').tap()
            expect(page.locator('#repeatToolbar')).to_be_hidden()
            page.locator('#showPlacementControls').tap()
            assert_fits('#repeatToolbar')
            assert not errors, errors
            print(f'{width}×{height}: new canvas snap, saved project setting, compact menus, and larger inputs passed')
            page.close()
