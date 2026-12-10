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

## Guided Vesica release check

Run `python3 tests/vesica_release.py --chromium /usr/bin/chromium` with Python Playwright and Chromium installed. Add `--stencil /path/to/stencil.svg` to retain the exact-scale export for a print check.

- In iPad Safari, choose Learn → Draw your first Vesica Piscis. Follow the guided steps and select Keep as project. Confirm the project name and save status. Export the editable project file.
- Begin a dimension edit and close Safari before applying it. Reopen the drawing and confirm the saved geometry is intact. Apply a dimension change and confirm the updated drawing saves and reopens. If a recovery copy is offered, open it as a separate project and verify the original is still in Projects.
- In Print & vector export, confirm the artwork dimensions, units, guide setting, and page fit. Leave the stencil on Actual Size and keep the calibration square checked. Print the US Letter sheet using Actual Size (100%) in the print dialog. For the automated fixture, measure the artwork between the extreme stroke centerlines, aiming for 2.5 × 2 in (63.5 × 50.8 mm). Measure the separate square, aiming for 1 × 1 in (25.4 × 25.4 mm). Record both measurements and the printer settings.
- Repeat the Erase checks above with a finger and Apple Pencil on that build.
