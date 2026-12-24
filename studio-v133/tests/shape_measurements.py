"""Exercise read-only measurements through the studio's real selection menu."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

HOOK = """
window.metricsFixture = () => {
  const assert = (condition, message) => { if (!condition) throw Error(message); };
  const check = (shape, label, value, power) => {
    const row = shapeMeasurements(shape).find(r => r[0] === label);
    assert(row && Math.abs(row[1] - value) < 1e-7 && row[2] === power, label);
  };
  const point = (x, y) => ({ x, y });
  const zero = point(0, 0), right = point(96, 0), down = point(0, 96);
  const line = { type: 'line', a: zero, b: down };
  const circle = { type: 'circle', c: zero, r: 96 };
  check(line, 'Direction (clockwise)', 90, 0);
  check(circle, 'Area', Math.PI * 96 ** 2, 2);
  check({ type: 'rectangle', a: zero, b: point(288, 384), rotation: 1 }, 'Diagonal', 480, 1);
  check({ type: 'polygon', c: zero, r: 96, angle: 0, sides: 6 }, 'Side length', 96, 1);
  check({ type: 'triangle', points: [zero, right, down] }, 'Area', 4608, 2);
  check({ type: 'triangle', points: [zero, right, down] }, 'Interior angle at first point', 90, 0);
  check({ type: 'path', c: zero, r: 96, points: [right, down], arcDirection: 1 }, 'Arc length', Math.PI * 48, 1);
  assert(!supportsShapeMeasurements({ type: 'path', closed: true }), 'No misleading compound area');
  setTool('select');
  state.shapes = [{ ...circle, id: 'metrics-circle', layerId: state.activeLayerId, color: '#ffffff', width: 1 }];
  state.units = 'in'; state.selected = 0; state.copyPanelOpen = true;
  draw();
};
window.metricsSnapshot = () => JSON.stringify([state.shapes, state.units, state.selected, state.undo, state.redo]);
window.metricsStale = () => staleLinkedGeometry.set('metrics-circle', [{ x: 0, y: 0 }]);
"""

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--chromium')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    script = (root / 'app.js').read_text().replace('  initializeStudio();', HOOK + '  initializeStudio();')
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=args.chromium)
            for width, height in [(834, 1194), (1194, 834)]:
                page = browser.new_page(viewport={'width': width, 'height': height},
                                        has_touch=True, service_workers='block', locale='en-US')
                page.route('**/app.js?*', lambda r: r.fulfill(content_type='text/javascript', body=script))
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                page.wait_for_function("window.metricsFixture && document.querySelector('#saveState').dataset.health === 'empty'")
                page.evaluate('metricsFixture()')
                before = page.evaluate('metricsSnapshot()')
                page.locator('#selectionMore summary').tap()
                page.get_by_role('button', name='Shape measurements').tap()
                dialog = page.get_by_role('dialog', name='Shape measurements')
                assert dialog.is_visible()
                values = dialog.locator('dd')
                assert values.first.inner_text() == '1 in'
                assert values.nth(1).inner_text() == '2 in'
                dialog.get_by_label('Display unit').select_option('mm')
                assert values.nth(1).inner_text() == '50.8 mm'
                assert abs(float(values.nth(3).inner_text().split()[0].replace(',', '')) - 2026.829916) < 1e-5
                dialog.get_by_role('button', name='Done').tap()
                assert not dialog.is_visible()
                assert page.evaluate('metricsSnapshot()') == before
                # Native dialog close dispatches its close event asynchronously.
                expect(page.locator('#selectionMore summary')).to_be_focused()
                page.evaluate('metricsStale()')
                page.locator('#selectionMore summary').tap()
                page.get_by_role('button', name='Shape measurements').tap()
                assert 'Stale link' in dialog.inner_text()
                assert not errors, errors
                page.close()
    print('Shape formulas, unit conversion, touch menu, focus, stale warning, and read-only behavior passed.')
