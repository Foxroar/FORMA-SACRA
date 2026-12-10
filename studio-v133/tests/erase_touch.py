"""Verify Erase through real Chromium input dispatch for touch and pen pointers."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

HINT = "Erase · tap highlighted shape again"
SHAPES = """() => JSON.parse(
  localStorage.getItem('electro-princess-sacred-guidance-v1') || '{}'
).shapes || []"""


def tap_pen(session, point):
    for event, buttons in [("mousePressed", 1), ("mouseReleased", 0)]:
        session.send("Input.dispatchMouseEvent", {
            "type": event, **point, "pointerType": "pen", "button": "left",
            "buttons": buttons, "clickCount": 1,
        })


def check_erase(browser, url, input_type):
    context = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    try:
        page = context.new_page()
        response = page.goto(url)
        assert response and response.ok
        canvas = page.locator("#drawingCanvas")
        expect(canvas).to_be_visible()
        page.locator('[data-tool="line"]').click()
        bounds = canvas.bounding_box()
        x = round(bounds["x"] + bounds["width"] / 2)
        y = round(bounds["y"] + bounds["height"] / 2)
        for offset in [-65, 65]:
            page.mouse.click(x - 110, y + offset)
            page.mouse.click(x + 110, y + offset)
        page.wait_for_function(f"() => ({SHAPES})().length === 2")
        original = page.evaluate(SHAPES)
        a, b = [{"x": x, "y": y + offset} for offset in [-65, 65]]
        session = context.new_cdp_session(page)

        def touch(event, *points):
            session.send("Input.dispatchTouchEvent", {
                "type": event,
                "touchPoints": [{**point, "id": index} for index, point in enumerate(points)],
            })

        def tap(point):
            if input_type == "pen":
                tap_pen(session, point)
            else:
                touch("touchStart", point)
                touch("touchEnd")

        def highlighted(point):
            return canvas.evaluate("""(canvas, point) => {
              const rect = canvas.getBoundingClientRect();
              const x = Math.round((point.x - rect.left) * canvas.width / rect.width);
              const y = Math.round((point.y - rect.top) * canvas.height / rect.height);
              const pixels = canvas.getContext('2d').getImageData(x - 2, y - 2, 5, 5).data;
              for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i] > 180 && pixels[i + 1] < 165 && pixels[i + 2] > pixels[i + 1] + 20) return true;
              }
              return false;
            }""", point)

        page.locator('[data-tool="eraser"]').click()
        status = page.locator("#canvasStatus")
        tap(a)
        expect(status).to_have_text(HINT, timeout=2000)
        assert highlighted(a) and not highlighted(b)
        assert page.evaluate(SHAPES) == original
        tap(b)
        expect(status).to_have_text(HINT)
        assert highlighted(b) and not highlighted(a)
        assert page.evaluate(SHAPES) == original
        tap(b)
        page.wait_for_function(f"() => ({SHAPES})().length === 1")
        assert page.evaluate(SHAPES) == original[:1]
        page.locator("#undoBtn").click()
        page.wait_for_function(f"() => ({SHAPES})().length === 2")
        assert page.evaluate(SHAPES) == original

        # Cancel and pinch while a confirmation is pending. Neither may
        # delete, and the next tap must arm a new confirmation.
        tap(a)
        touch("touchStart", a)
        touch("touchCancel")
        expect(status).not_to_have_text(HINT)
        assert highlighted(a) is False
        tap(a)
        expect(status).to_have_text(HINT)
        touch("touchStart", a)
        touch("touchStart", a, {"x": x + 25, "y": y + 5})
        touch("touchMove", a, {"x": x + 50, "y": y + 20})
        touch("touchEnd")
        expect(status).not_to_have_text(HINT)
        assert page.evaluate(SHAPES) == original
        tap(a)
        expect(status).to_have_text(HINT)
        assert page.evaluate(SHAPES) == original
        print(f"{input_type}: highlight, retarget, delete, Undo, cancel and pinch passed")
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(args.directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=args.chromium)
                for input_type in ["touch", "pen"]:
                    check_erase(browser, f"http://127.0.0.1:{server.server_port}/", input_type)
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
