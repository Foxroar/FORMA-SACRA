# Forma Sacra project guidance

## Shared source

- Start with the latest commit on the shared GitHub branch. Inspect recent changes and preserve work from both devices when merging.
- Use `studio-v133/` for the current Forma Sacra review build in `Foxroar/FORMA-SACRA`, linked to `foxroarstudios/forma-sacra-review`. Keep archived snapshots in place. The active `android/` wrapper packages `studio-v133/` directly. The numbered Android wrappers and their `dist/` files are archived. See `README.md` for the source map.
- Keep the script and stylesheet version queries in the selected build’s `index.html` and `sw.js` in sync when changing the offline app shell.

## Forma Sacra iPad preview

- Use the long-lived `ipad-preview` branch for builds intended for Fox's iPad bookmark. Vercel automatically updates its protected branch URL on successful deployments. Keep this branch after merging a PR. Separate experiments can stay on their own branches.
- Fetch both `main` and `ipad-preview` before preparing the next review. Preserve pending work on both devices. Fast-forward to the latest shared base when possible, never force-push, and use the existing PR process against `main`.
- Before sharing the bookmark, verify that its Vercel alias points to the ready preview for the reviewed SHA, that sign-in is still required, and that the matching ZIP passed. Lead with the bookmark and use the unique deployment URL for version-specific checks.

## FOXROAR STANDING WORKFLOW | All current and future web apps

### Verify the setup

- Inventory active repositories read-only as Ready, Needs setup, or Not applicable. Leave archives alone. Verify the repository, app root, and production branch; use the intended base for review.
- Reuse existing hosting. Ask Fox before creating or linking anything. Keep preview sign-in required unless Fox approves public access. Use only test data where needed.
- When setting up the review workflow, configure GitHub Actions to test, build, and upload the runnable ZIP, and use the linked Vercel Git integration to produce the matching protected Preview. Prove both outputs on a review branch. Enter credentials only through authorized settings and keep separate apps separate.
- Add this workflow to each repository's `AGENTS.md` as you work on it, preserve other project rules, and include it in every new app template. Show Fox the PR that saves it.

### Review every change

- Test the change, push a review branch, and open or update a GitHub PR against the intended base. Wait for the Vercel Git Preview and the GitHub Actions runnable ZIP. Verify both match the PR head SHA, then test the changed interaction on that preview. Report any checks that still require a physical iPad.
- Reply in this order:
  1. **Open in Safari:** Direct app preview URL and sign-in requirement.
  2. **Review changes:** Actual GitHub PR link and status. If already merged, link the existing PR and say so.
  3. **Download ZIP:** GitHub Actions artifact link for that SHA. Attach the runnable ZIP directly where supported so GitHub sign-in is not required to download the attachment. If Fox asks for a GitHub-ready copy, also supply a separate source ZIP pinned to that SHA, with folders, tests, and workflows intact.
  4. **Verification:** Exact SHA, checks passed, and one thing to try on an iPad.
- No dashboard visit, merge, or manual upload is needed to test. If something is blocked, name the actual blocker and the one next step. Do not substitute the public Studio, an older build, or a local path.
- Never merge, push to production, promote a preview, or publish live without Fox's approval.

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
