"""Check cut-only inspection and finding navigation through the workspace."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


FIXTURE = """
window.contourFixture = () => {
  const point = (x, y) => ({ x, y });
  const line = (layerId, a, b) => ({ type: 'line', layerId, a, b });
  state.layers = [
    { id: 'cut', name: 'Cut', role: 'cut', visible: true },
    { id: 'engrave', name: 'Engrave', role: 'engrave', visible: true },
    { id: 'hidden', name: 'Hidden Cut', role: 'cut', visible: false }
  ];
  state.activeLayerId = 'cut';
  const p = point(-80, 0), q = point(0, 0), r = point(.2, 0), s = point(80, 0);
  const ring = { type: 'circle', layerId: 'cut', c: point(0, 60), r: 10 };
  state.shapes = [
    line('cut', p, q), line('cut', r, s), line('cut', q, p),
    ring, { ...ring }, line('engrave', q, r), line('hidden', q, r)
  ].map(shape => ensureShapeId({ ...shape, color: '#ffffff', width: 1 }));
  draw();
};
window.contourDocument = () => JSON.stringify([state.shapes, state.layers, state.undo]);
window.contourView = () => ({ zoom: state.zoom, pan: state.pan });
"""

parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
app = (root / 'app.js').read_text().replace('  initializeStudio();', FIXTURE + '  initializeStudio();')

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(viewport={'width': 1194, 'height': 834}, has_touch=True, service_workers='block')
        page.route('**/app.js?*', lambda route: route.fulfill(content_type='text/javascript', body=app))
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        expect(page.locator('#saveState')).to_have_attribute('data-health', 'empty')
        page.locator('#openGeometryCheck').tap()
        expect(page.locator('#contourSummary')).to_contain_text('Set a visible geometry layer')
        page.get_by_role('button', name='Close geometry check').tap()
        page.evaluate('contourFixture()')
        before = page.evaluate('contourDocument()')
        page.locator('#openGeometryCheck').tap()
        expect(page.locator('#contourSummary')).to_contain_text('4 open ends · 1 nearby gaps · 2 duplicates')
        limit = page.locator('#cutGapTolerance')
        limit.fill('.01')
        limit.press('Tab')
        expect(page.locator('#contourSummary')).to_contain_text('0 nearby gaps')
        limit.fill('.1')
        limit.press('Tab')
        gap = page.get_by_role('button', name='Gap 1 · 0.052917 mm')
        gap.tap()
        expect(page.locator('#geometryCheckDialog')).to_be_hidden()
        expect(page.locator('#exportFindingStatus')).to_have_text('Gap 1 · 0.052917 mm')
        expect(page.locator('#joinGap')).to_be_hidden()
        view = page.evaluate('contourView()')
        assert view['zoom'] >= 200 and abs(view['pan']['x'] / view['zoom'] + .1) < 1e-9
        page.locator('#reopenContourCheck').tap()
        page.get_by_role('button', name='Duplicate circle 2').tap()
        expect(page.locator('#exportFindingStatus')).to_have_text('Duplicate circle 2')
        page.locator('#hideExportFindings').tap()
        expect(page.locator('#exportFindingBar')).to_be_hidden()
        assert page.evaluate('contourDocument()') == before
        page.locator('#openGeometryCheck').tap()
        page.get_by_role('button', name='Compare circles').tap()
        expect(page.locator('#circleCheckResults')).to_contain_text('Equal radii')
        assert not errors, errors
        print('Cut-only counts, gap tolerance, circle duplicates, zoom, and read-only inspection passed.')
