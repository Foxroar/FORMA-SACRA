"""Check per-drawing history through reloads and Projects on a touch screen."""
import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


def check_project_history(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 846}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    assert page.goto(url).ok
    # Use freehand distances for the history fixture.
    page.locator("#gridSnapEnabled").uncheck()
    undo, redo = page.locator("#undoBtn"), page.locator("#redoBtn")

    def saved(count):
        page.wait_for_function(f"() => ({SHAPES})().length === {count}")
        expect(page.locator("#saveState")).to_contain_text("Saved on this device")
        return page.evaluate(SHAPES)

    expect(undo).to_be_disabled()
    expect(redo).to_be_disabled()
    page.locator('[data-tool="circle"]').click()
    page.mouse.click(640, 440)
    page.mouse.click(740, 440)
    expect(page.locator("#repeatToolbar")).to_be_visible()
    page.touchscreen.tap(740, 440)
    page.touchscreen.tap(540, 440)
    original = saved(3)
    undo.tap()
    assert saved(2) == original[:2]
    page.reload()
    expect(undo).to_be_enabled()
    expect(redo).to_be_enabled()
    undo.tap()
    assert saved(1) == original[:1]
    first = page.evaluate("JSON.parse(localStorage.getItem('forma-sacra-active-project')).id")
    page.locator("#newCanvasBtn").tap()
    saved(0)
    expect(undo).to_be_disabled()
    expect(redo).to_be_disabled()
    page.locator("#openProjectsBtn").tap()
    page.locator(f'[data-project-id="{first}"] .project-card-actions [data-project-action=open]').tap()
    assert saved(1) == original[:1]
    redo.tap()
    redo.tap()
    assert saved(3) == original
    expect(redo).to_be_disabled()

    # A pre-upgrade drawing has only coarse, newest-first versions.
    page.evaluate("""id => new Promise((resolve, reject) => {
      const request = indexedDB.open('forma-sacra-projects');
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('drawings', 'readwrite');
        const store = tx.objectStore('drawings'), current = store.get(id);
        current.onsuccess = () => {
          const record = current.result;
          delete record.history;
          const doc = JSON.parse(record.document);
          record.versions = [3, 2, 2, 1, 0].map(n => ({updated: Date.now(),
            document: JSON.stringify({...doc, grid: false, shapes: doc.shapes.slice(0, n)})}));
          store.put(record);
        };
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onabort = () => reject(tx.error);
      };
    })""", first)
    page.reload()
    undo.tap()
    expect(page.locator("#canvasStatus")).to_contain_text("Earlier saved version")
    assert saved(2) == original[:2]
    undo.tap()
    assert saved(1) == original[:1]
    expect(undo).to_be_disabled()
    page.reload()
    redo.tap()
    assert saved(2) == original[:2]
    page.locator('[data-tool="circle"]').click()
    page.mouse.click(400, 320)
    page.mouse.click(450, 320)
    expect(redo).to_be_disabled()
    # Undo before autosave. Geometry now matches the last save but Redo changed.
    undo.tap()
    assert saved(2) == original[:2]
    page.reload()
    redo.tap()
    changed = saved(3)
    assert changed[:2] == original[:2] and changed[2] != original[2]
    # Editable files can carry older or malformed entries. A bad frame must
    # not prevent opening the drawing or stepping through valid history.
    page.locator("#exportBtn").click()
    with page.expect_download() as download:
        page.locator('[data-export="project"]').click()
    project = json.loads(download.value.path().read_text())
    project["history"]["undo"].extend(["{", "null", '{"shapes":[null]}'])
    page.locator("#importInput").set_input_files({
        "name": "Reopened.formasacra", "mimeType": "application/json",
        "buffer": json.dumps(project).encode()
    })
    expect(page.locator("#activeProjectName")).to_have_value("Reopened")
    undo.tap()
    assert saved(2) == original[:2]
    page.reload()
    redo.tap()
    assert saved(3) == changed
    assert not errors, errors
    page.close()
    print("Undo, redo, reload, project switching, older versions and branching passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to system Chromium")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium)
            check_project_history(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
