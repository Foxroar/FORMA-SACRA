# Forma Sacra project guidance

## Shared source

- Start with the latest commit on the shared GitHub branch. Inspect recent changes and preserve work from both devices when merging.
- Treat `dist/` as the web source and serve that directory for browser previews. The Android wrapper reads the same web files. See `README.md` for preview and build commands.
- Keep script and stylesheet version queries in `dist/index.html` and `dist/sw.js` in sync when changing the offline app shell.

## Workspace behavior to preserve

- Keep the standalone **New canvas** button in the header. It starts a blank project and saves the previous drawing in Projects. On wide screens it sits in the center of the header.
- Keep **Projects** as a labeled header button beside **Open / import** and **Export**. Projects opens the gallery. Keep Undo and Redo reachable in both phone orientations.
- Keep the canvas clear on first launch. New users can find **Quick start** inside **Learn**.
- Preserve both **Watch construction** and **Draw it yourself** in lesson chapters and the **Compass & Ruler** workshop in Learn.
- Keep the Measure unit synchronized with the last workspace unit selected. Choosing a Sacred Starter should exit Repeat and place the selected starter.
- Keep the Manual searchable from the Inspector and Learn. Keep workspace defaults browser-local and preserve existing project settings when reopening a saved drawing.

## Browser smoke check

1. Open a fresh preview and confirm the header buttons work on desktop and in both phone orientations.
2. Draw a shape, choose **New canvas**, then reopen the original through **Projects** and confirm the shape is present.
3. Open **Learn → Quick start**, then **First Forms → Vesica Piscis**. Confirm both learning paths open.
4. Measure an interval and switch units. Draw a polygon, choose **Seed of Life**, and confirm the next placement is the starter.
5. Save custom workspace defaults, reload with blank startup enabled, and confirm the prior drawing still opens from Projects. Search the Manual for tracing.
6. Where geometry anchors are close, choose a different mint lock with **Next target** and **Use target**. Confirm placement uses the highlighted point.
7. Complete the **Vesica challenge**, save it as a project, and open **Export → Print & vector export**. Confirm the vector preview and drawing units match the saved project.
8. Open **Cymatics Studio**, preview a seal, and place a plate contour pattern at 2 in. Confirm the preview becomes editable geometry on its own layer. Switch to mm and check the same side reads 50.8 mm. Undo the whole placement in one step.
9. Confirm Metatron’s Cube places 13 circles and 78 connecting segments, and the Fibonacci starter places six squares with a continuous line of quarter-circle arcs.
10. Mark a visible layer as a guide. Confirm that finished exports omit it and that the construction sheet and vector guide toggle include it.
11. Send a rectangular plate from Cymatica and import the same pattern from a .cymatica file. Confirm both previews agree, placement creates one editable layer, and cancel leaves the drawing untouched.
12. On touch, drag to an ambiguous line endpoint, select Next target, and release. Confirm the committed endpoint matches the chosen anchor and a pinch does not commit a point.
13. Save a named checkpoint of a Cymatics layer, replace its pattern, and open the checkpoint. Confirm it opens a copy with the original frequency.
14. Miss the second Vesica center and rim, verify the measured feedback, and use Align this step to continue the same practice.
15. On a real iPad, draw an equilateral triangle with a 2-inch base and tap Place once in Repeat. With Erase, press a copied side, check the highlight, then lift to erase the copy. Undo once. Repeat with Trim to remove one side. Pinch with each tool starting on a side and confirm both triangles remain. Use Export → Save editable project, save to Files, start a blank canvas and reopen it. Check the six 2-inch sides and edit a reopened triangle. Record the build, iPad model, iPadOS version, input method and first failure or pass. Run finger and Pencil separately.
