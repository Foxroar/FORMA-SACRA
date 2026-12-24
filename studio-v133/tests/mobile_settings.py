"""Check the mobile Settings drawer in portrait and landscape."""

import argparse
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium', help='Path to system Chromium')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))

with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium)
            for width, height in [(1280, 846), (1366, 902), (900, 415), (980, 450), (390, 844), (390, 600), (820, 1180)]:
                page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=True, is_mobile=True,
                                        reduced_motion='reduce')
                page.set_default_timeout(5000)
                assert page.goto(f'http://127.0.0.1:{server.server_port}/').ok
                expect(page.locator('#saveState')).to_have_attribute('data-health', 'empty')
                expect(page.locator('#saveState')).to_have_text('')
                expect(page.locator('#saveState')).to_be_hidden()
                if width == 390 and height == 844:
                    viewport = page.locator('meta[name="viewport"]').get_attribute('content')
                    assert 'user-scalable=no' not in viewport and 'maximum-scale=1' not in viewport
                    page.locator('#zoomReset').click()
                    page.locator('#zoomOut').click()
                    page.wait_for_function("document.querySelector('#zoomReset').textContent === '78%'")
                    page.locator('#zoomReset').click()
                    expect(page.locator('#zoomReset')).to_have_text('100%')
                tools = page.locator('#mobileToolsBtn')
                if tools.is_visible():
                    tools.tap()
                row = page.locator('.rail-navigation-row')
                expect(row.locator('small')).to_have_text(['Select', 'Pan', 'Measure'])
                assert row.evaluate("""el => el.getBoundingClientRect().bottom <=
                    document.querySelector('.rail-top').getBoundingClientRect().top""")
                if tools.is_visible():
                    tools.tap()
                drawer = page.locator('#inspector')
                toggle = page.locator('#mobileInspectorBtn')
                if toggle.is_visible():
                    toggle.tap()
                    expect(drawer).to_have_class('inspector mobile-open')
                    page.wait_for_function("document.querySelector('#inspector').getBoundingClientRect().right <= innerWidth + 1")
                expect(drawer).to_be_visible()
                assert drawer.locator('#cymaticBridgeBtn').count() == 0
                expect(drawer.locator('#editCymaticsLayer')).to_be_hidden()
                for control in ('gridEnabled', 'gridSnapEnabled', 'geometrySnapEnabled', 'bypassSnap', 'showCoordinates', 'touchMagnifierEnabled'):
                    expect(page.locator(f'#{control}')).to_be_visible()
                assert page.locator('.grid-more').count() == 0
                expect(drawer.get_by_role('button', name='Snapping guide')).to_be_visible()
                # Verify the previously hidden switches can actually be operated.
                for control in ('bypassSnap', 'showCoordinates', 'touchMagnifierEnabled'):
                    switch = page.locator(f'#{control}')
                    switch.check()
                    expect(switch).to_be_checked()
                    switch.uncheck()
                    expect(switch).not_to_be_checked()
                stats = drawer.evaluate("""drawer => {
                    const learn = drawer.querySelector('#learnBtn').getBoundingClientRect();
                    const settings = drawer.querySelector('#focusCanvas').getBoundingClientRect();
                    const grid = drawer.querySelector('.grid-settings-panel').getBoundingClientRect();
                    const canvas = drawer.querySelector('.canvas-size-panel').getBoundingClientRect();
                    const style = getComputedStyle(drawer);
                    return {
                        horizontalOverflow: drawer.scrollWidth - drawer.clientWidth,
                        learnFills: Math.abs(learn.width - (drawer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))) < 2,
                        stacked: learn.bottom <= settings.top && settings.bottom <= grid.top && grid.bottom <= canvas.top,
                        layerOverflow: getComputedStyle(drawer.querySelector('.layer-list')).overflowY
                    };
                }""")
                assert stats['learnFills'] and stats['stacked'] and stats['horizontalOverflow'] <= 1, (width, height, stats)
                if toggle.is_visible():
                    assert stats['layerOverflow'] == 'visible'
                    if drawer.evaluate('drawer => drawer.scrollHeight > drawer.clientHeight'):
                        box = drawer.bounding_box()
                        cdp = page.context.new_cdp_session(page)
                        x = round(box['x'] + box['width'] / 2)
                        y = round(box['y'] + box['height'] * .75)
                        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                        for step in range(1, 9):
                            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - 15 * step}]})
                        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                        page.wait_for_function("document.querySelector('#inspector').scrollTop > 0")
                        drawer.evaluate('drawer => { drawer.scrollTop = 0; }')
                if width >= 1001:
                    assert page.evaluate("""() => {
                        const rect = selector => document.querySelector(selector).getBoundingClientRect();
                        const center = selector => (rect(selector).top + rect(selector).bottom) / 2;
                        return Math.abs(center('.rail-tool-grid') - center('.rail-top')) < 1 &&
                            Math.abs(rect('.starters-panel').bottom - rect('.inspector-resources').bottom) <= 1;
                    }"""), (width, height)
                    for _ in range(4):
                        page.locator('#addLayerBtn').tap()
                    assert drawer.evaluate('el => el.scrollHeight <= el.clientHeight'), (width, height)
                assert page.locator('.workspace-assistance button').count() == 1
                assert page.locator('#openAskForma').evaluate("""el => {
                    const wrapper = el.parentElement.getBoundingClientRect(), button=el.getBoundingClientRect();
                    return Math.abs(wrapper.width-button.width) < 1;
                }""")
                expect(page.locator('#openWorkspaceGuide')).to_be_hidden()
                page.locator('#openAskForma').tap()
                expect(page.locator('#askFormaDialog')).to_be_visible()
                page.locator('#openWorkspaceGuide').tap()
                guide = page.locator('#workspaceGuide')
                expect(guide).to_be_visible()
                expect(guide.locator('dt')).to_have_text(page.locator('.workspace-help button').all_text_contents())
                assert page.locator('.workspace-help button').evaluate_all("""buttons => buttons.length === 4 &&
                    buttons.every(button => document.getElementById(button.getAttribute('aria-describedby')).textContent.length > 20)""")
                guide.locator('.studio-dialog-close').tap()
                expect(guide).to_be_hidden()
                expect(page.locator('#askFormaDialog')).to_be_visible()
                page.get_by_role('button',name='Close Ask Forma').tap()
                expect(page.locator('#askFormaDialog')).to_be_hidden()
                # Ask Forma returns compact layouts to the drawing; reopen Settings.
                if toggle.is_visible():
                    expect(toggle).to_have_attribute('aria-expanded', 'false')
                    expect(toggle).to_be_focused()
                    toggle.tap()
                    expect(drawer).to_have_class('inspector mobile-open')
                    page.wait_for_function("document.querySelector('#inspector').getBoundingClientRect().right <= innerWidth + 1")
                page.locator('#learnBtn').tap()
                expect(page.locator('#learningStudio')).to_be_visible()
                page.locator('#learnCymaticsBtn').tap()
                expect(page.locator('#cymaticsDialog')).to_be_visible()
                page.get_by_role('button', name='Close Cymatics Studio').tap()
                expect(page.locator('#cymaticsDialog')).to_be_hidden()
                expect(page.locator('#learningStudio')).to_be_visible()
                expect(page.locator('#learnCymaticsBtn')).to_be_focused()
                print(f'{width}×{height}: focused workspace, Learn cymatics opens and returns, settings stack, no horizontal overflow')
                page.close()
    finally:
        server.shutdown()
