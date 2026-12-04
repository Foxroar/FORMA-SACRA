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
