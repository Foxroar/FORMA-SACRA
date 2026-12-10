# Forma Sacra Studio v133

This web snapshot was retrieved from the public Forma Sacra studio on 2026-12-10. The deployed HTML, service worker, and JavaScript identify build 133. No upstream Git commit was available for the hosted build. The baseline commit on this branch records the retrieved files and preserves the older repository snapshots in their original locations.

From this directory, run `python3 -m http.server 3000 --bind 0.0.0.0` to serve the studio.

## Verify Erase

With Python Playwright and Chromium installed, run:

```sh
python3 tests/erase_touch.py --chromium /usr/bin/chromium
```

The test draws two lines, checks the visible highlight after the first tap, switches the highlight to the other line, and confirms that the next tap deletes only that line. It checks one-step Undo and verifies that cancel and pinch clear the pending erase without changing the drawing.

On a physical iPad, repeat the sequence in Safari with a finger and then with Apple Pencil. Include a pinch during the second contact and an interrupted second tap, and confirm a new tap is required to highlight the target again.
