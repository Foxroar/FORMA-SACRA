"""Compare indexed snapping with the previous full scan in Chromium."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

HOOK = r"""
  window.measurePenSnap = () => {
    state.shapes = Array.from({length: 240}, (_, i) => ({
      id: 'fixture-' + i, type: 'circle', c: {x: (i % 20 - 10) * 22, y: (Math.floor(i / 20) - 6) * 22},
      r: 12, layerId: state.activeLayerId, color: '#f0d58a', width: 1
    }));
    state.zoom = 1;
    state.pan = {x: 0, y: 0};
    state.snap = true;
    state.gridSnap = false;
    setTool('line');
    state.lineSnapMode = 'vertices';

    const indexed = snapToGeometryAnchor;
    const fullScan = (point, excludeIndex = -1, thresholdPixels = 18) => {
      const tolerance = Math.max(.05 / state.zoom, .00001);
      const targets = clusterAnchors(anchors(excludeIndex), tolerance);
      const best = bestAnchorMatch([point], targets, thresholdPixels / state.zoom, .25 / state.zoom, 'point');
      return best ? {...best.target, snapped: true, snapKind: best.target.kind || 'exact vertex lock'} : null;
    };
    const points = Array.from({length: 80}, (_, i) => ({
      x: (i % 20 - 10) * 22 + i % 5 - 2, y: (Math.floor(i / 20) - 2) * 22 + i % 7 - 3
    }));
    const selection = target => ({
      target, alternatives: (snapChoice?.candidates || []).map(item => item.target)
    });
    const stats = times => {
      const ordered = [...times].sort((a, b) => a - b);
      return {median: ordered[Math.floor(ordered.length * .5)], p95: ordered[Math.floor(ordered.length * .95)]};
    };
    function measure(snap) {
      const handlerTimes = [], snapTimes = [], targets = [];
      snapToGeometryAnchor = (...args) => {
        const start = performance.now();
        const chosen = snap(...args);
        snapTimes.push(performance.now() - start);
        return chosen;
      };
      try {
        snapChoice = null;
        const rect = canvas.getBoundingClientRect();
        function move(point) {
          const start = performance.now();
          canvas.dispatchEvent(new PointerEvent('pointermove', {
            pointerType: 'pen', pointerId: 3, bubbles: true,
            clientX: rect.left + rect.width / 2 + point.x,
            clientY: rect.top + rect.height / 2 + point.y
          }));
          handlerTimes.push(performance.now() - start);
        }
        move(points[0]);
        handlerTimes.length = snapTimes.length = 0;
        for (const point of points) {
          move(point);
          targets.push(selection(state.hover));
        }
      } finally {
        snapToGeometryAnchor = indexed;
      }
      return {handler: stats(handlerTimes), snap: stats(snapTimes), targets};
    }
    const before = measure(fullScan), after = measure(indexed);
    function verify(point, excluded) {
      snapChoice = null;
      const expected = selection(fullScan(point, excluded));
      snapChoice = null;
      const actual = selection(indexed(point, excluded));
      if (JSON.stringify(expected) !== JSON.stringify(actual)) throw Error('Snap target or order changed');
    }
    const point = state.shapes[0].c;
    verify(point, -1);
    verify(point, 0);
    state.shapes[0] = {...state.shapes[0], r: 8};
    verify(point, -1);
    state.layers[0].visible = false;
    verify(point, -1);
    state.layers[0].visible = true;
    state.zoom = 1.6;
    verify(point, -1);
    return {before, after};
  };
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    source = Path(__file__).resolve().parents[1]
    app = (source / "app.js").read_text()
    instrumented = app.replace("  initializeStudio();", HOOK + "  initializeStudio();")
    handler = partial(SimpleHTTPRequestHandler, directory=str(source))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium)
                page = browser.new_page(viewport={"width": 1180, "height": 820}, has_touch=True, service_workers="block")
                page.route("**/app.js?*", lambda route: route.fulfill(content_type="text/javascript", body=instrumented))
                assert page.goto(f"http://127.0.0.1:{server.server_port}/").ok
                page.wait_for_function("window.measurePenSnap && document.querySelector('#saveState').textContent.includes('No drawing saved yet')")
                result = page.evaluate("measurePenSnap()")
                before, after = result["before"], result["after"]
                assert before.pop("targets") == after.pop("targets"), "Selected snap targets or alternatives changed"
                print(f"80 simulated pen moves, 240 circles; handler and snap times in ms: {before} → {after}")
                print("Chosen targets and ordered alternatives match; edit, visibility, zoom and exclusion invalidation passed.")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
