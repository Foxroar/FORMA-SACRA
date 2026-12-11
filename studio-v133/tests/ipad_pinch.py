"""Keep canvas pinch bounded and its recovery controls usable on touch screens."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium', help='Path to system Chromium')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(viewport={'width': 820, 'height': 1180}, is_mobile=True, has_touch=True)
        assert page.goto(f'http://127.0.0.1:{server.server_port}/').ok
        canvas = page.locator('#drawingCanvas').bounding_box()
        x = round(canvas['x'] + canvas['width'] / 2)
        y = round(canvas['y'] + canvas['height'] / 2)
        session = page.context.new_cdp_session(page)

        def touch(kind, points):
            session.send('Input.dispatchTouchEvent', {
                'type': kind,
                'touchPoints': [{'id': index + 1, 'x': x + offset, 'y': y}
                                for index, offset in enumerate(points)],
            })

        touch('touchStart', [-80])
        touch('touchStart', [-80, 80])
        for span in [40, 20, 8, 2, 0]:
            touch('touchMove', [-span, span])
        touch('touchEnd', [])
        page.wait_for_timeout(100)
        zoom = page.locator('#zoomReset').inner_text()
        assert float(zoom.rstrip('%')) >= 5, zoom
        page.locator('#zoomReset').click()
        assert page.locator('#zoomReset').inner_text() == '100%'
        page.locator('#zoomOut').click()
        page.wait_for_function("document.querySelector('#zoomReset').textContent === '78%'")
        print('Pinch floor, 100% reset, and Zoom out passed')
        browser.close()
