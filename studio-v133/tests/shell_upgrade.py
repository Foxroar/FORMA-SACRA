"""Upgrade a saved drawing on the same origin, then reload offline."""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from erase_touch import SHAPES


parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
index = (root / 'index.html').read_text()
worker = (root / 'sw.js').read_text()
versioned_assets = set(re.findall(r'["\']([\w.-]+\.(?:css|js|webmanifest)\?v=[\w.-]+)["\']', index))
assert versioned_assets == set(re.findall(r"'\./([\w.-]+\?v=[\w.-]+)'", worker))
versions = {url.split('=')[-1] for url in versioned_assets}
assert len(versions) == 1
version = versions.pop()
assert f'forma-sacra-shell-v{version}' in worker
previous = '163-draw-and-discover'
assert version != previous

old_index = index.replace(version, previous)
old_worker = worker.replace(version, previous)
old_app = 'window.upgradeProbe = "old";\n' + (root / 'app.js').read_text()


class ReleaseHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parts = urlsplit(self.path)
        if not self.server.current:
            old_sources = {'/': old_index, '/index.html': old_index, '/sw.js': old_worker, '/app.js': old_app}
            body = old_sources.get(parts.path)
            if body is not None:
                self.send_response(200)
                self.send_header('Content-Type', 'application/javascript' if parts.path.endswith('.js') else 'text/html')
                self.end_headers()
                self.wfile.write(body.encode())
                return
        super().do_GET()


with ThreadingHTTPServer(('127.0.0.1', 0), partial(ReleaseHandler, directory=root)) as server:
    server.current = False
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        context = browser.new_context(viewport={'width': 1280, 'height': 846})
        page = context.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.wait_for_function('navigator.serviceWorker.controller && window.upgradeProbe === "old"')
        page.locator('[data-tool="circle"]').click()
        page.mouse.click(640, 440)
        page.mouse.click(740, 440)
        expect(page.locator('#saveState')).to_contain_text('Saved on this device')
        original = page.evaluate(SHAPES)
        assert len(original) == 1
        server.current = True
        page.reload()
        expect(page.locator('#saveState')).to_contain_text('Saved on this device')
        assert page.evaluate('window.upgradeProbe === undefined'), page.evaluate('''async () => ({
          probe: window.upgradeProbe,
          app: document.querySelector('script[src^="app.js"]').src,
          keys: await caches.keys()
        })''')
        assert page.evaluate(SHAPES) == original
        assert page.evaluate('''async ([oldKey, newKey]) => {
          const registration = await navigator.serviceWorker.getRegistration();
          for (let i = 0; i < 100; i++) {
            const controller = navigator.serviceWorker.controller;
            const keys = await caches.keys();
            if (controller?.state === 'activated' && controller === registration.active &&
                keys.includes(newKey) && !keys.includes(oldKey)) return true;
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          return false;
        }''', [f'forma-sacra-shell-v{previous}', f'forma-sacra-shell-v{version}'])
        context.set_offline(True)
        page.reload()
        expect(page.locator('#saveState')).to_contain_text('Saved on this device')
        assert page.evaluate('window.upgradeProbe === undefined'), page.evaluate('''async () => ({
          probe: window.upgradeProbe,
          app: document.querySelector('script[src^="app.js"]').src,
          keys: await caches.keys()
        })''')
        assert page.evaluate(SHAPES) == original
        print('Online update and offline reload kept the saved drawing and served the matching shell.')
