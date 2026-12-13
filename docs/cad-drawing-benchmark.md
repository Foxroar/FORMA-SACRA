# Forma Sacra: what to borrow from CAD and drawing apps

The product should be a **precision geometry studio you can learn with a Pencil**, not a lighter clone of AutoCAD. Its distinctive workflow is learn the construction → modify it without losing the relationships → verify it → hand someone a true-size stencil. This comparison is a documentation-based benchmark, not a timed usability test of competing apps. Forma Sacra findings are from the canonical studio-v133 tree on main at f1ea326.

## What the studio already has

- Exact dimension entry and editing, a two-point Measure tool with component distances and direction, a drafting ruler, and selectable snap candidates. Avoid building duplicates with new names.
- Numeric transforms, point editing, selection isolation, Offset, trim, radial and linear arrays, a vertical mirror operation, and optional linked copies. The linked Vesica already preserves its two analytic arcs and warns when its supporting intersection goes stale.
- Layers and guides, fabrication roles, editable SVG/DXF import, and scaled vector, CNC/CAD DXF and true-size print output. Format availability isn't proof of round-trip or shop readiness.
- Guided construction, starters, and Pencil-oriented placement; its strongest difference is the link between working geometry and learning, not a raw tool count.

## Benchmarks

| Reference | Useful pattern | What to apply here |
| --- | --- | --- |
| [AutoCAD](https://help.autodesk.com/cloudhelp/ENU/AutoCAD-Web-Help/files/List-Commands/AutoCAD_Web_Help_List_Commands_MEASURE_html.html) | Snap-assisted distance, angle, and circle/arc measurements | Keep the existing two-point ruler; add object measurements now and a snap-aware three-point angle later. |
| [Shapr3D](https://support.shapr3d.com/hc/en-us/articles/7874465678236-Measure) | Measurement is distinct from an edit; accessible from the drawing workspace | Make a read-only shape check easy to find. Consider pinned dimensions only once people use the readout. |
| [Onshape](https://cad.onshape.com/help/Content/Sketch/dimension.htm) | Explicit distinction between driving and driven dimensions | Keep edit and inspect separate. If dimensions become linked annotations, make it obvious which can change the drawing. |
| [FreeCAD Sketcher](https://github.com/FreeCAD/FreeCAD-documentation/blob/main/wiki/Sketcher_Workbench.md) and [Autodesk Fusion](https://help.autodesk.com/cloudhelp/ENU/Fusion-Sketch/files/SKT-CONSTRAINTS.htm) | Relationships such as equal, parallel or tangent are explicit | Build from existing links. Consider one visible tangent relation after linked circle/arc tests, not a general-purpose constraint solver. |
| [QCAD](https://qcad.org/en/manual/scripts/pro/modify/offsetpro/doc/offsetpro/) and [LibreCAD](https://docs.librecad.org/en/latest/ref/snaps.html) | Exact offsets and specific snap modes | Keep current Offset. Prioritize previews and feedback for unsupported selections and crowded intersections before adding more toggles. |
| [Illustrator](https://helpx.adobe.com/illustrator/desktop/paint-and-fill/create-and-edit-patterns/repeat-patterns-overview.html) | Radial, grid and mirror repeats tied to the original | Extend existing linked repeat rather than add an unrelated tool. An arbitrary two-point mirror axis fits mandalas better than a duplicate vertical mirror. |
| [Affinity Designer](https://s3-eu-west-1.amazonaws.com/affinity-docs/help/designer/English.lproj/pages/Panels/transformPanel.html) | Numeric transform around a chosen anchor | Make the existing placement reference visible and reusable for rotation; distinguish object center from user-chosen pivot. |
| [Procreate](https://help.procreate.com/articles/ozqZja-drawing-guides-symmetry-mirror-grid-ruler) and [Sketchbook](https://help.sketchbook.com/docs/rulers-and-guides) | Fast symmetry and gesture-friendly guides | Keep construction guides optional and direct on the canvas. Don't trade drawing room for dense permanent inspectors. |
| [Inkscape](https://wiki.inkscape.org/wiki/index.php/AdobeToolMap) | A separate path measurement workflow | Offer centerline readings first; treat compound filled-region area as a separate topology problem, not a sum of independent paths. |

## Delivered in this review

**Select a shape → More → Shape measurements.** Read-only, in drawing units, mm, cm or in. Supported: lines (length/direction), circles (radius/diameter/circumference/area), rectangles (including rotated rectangles), regular polygons, triangles, and analytic circular arcs (radius/length/sweep). No inferred area for generic paths, self-intersecting stars, artwork with holes, or a multi-shape selection. No project format, history or export changes. A stale linked shape is labeled as such. Unit choice in the dialog doesn't change workspace units. Measurements are centerline dimensions, not physical cut allowances.

## Priorities after this review

1. **Three-point angle, then opt-in annotations.** Pick arm → vertex → arm using the existing snap target chooser. Show a 0–180° interior angle, reject coincident points and don't save an annotation unless asked. After that, let one dimension be pinned as a nonprinting inspection guide. Keep it out of cut files.
2. **Fabrication checks before adding formats.** Use one actual stencil: check true-size PDF with its printed calibration square, reimport DXF into an independent viewer, compare geometry, units and cut/score/engrave layers. For cut contours, show gaps, doubled segments, and ambiguous crossings with markers. Don't warn about intended open score lines. Do not auto-close contours or claim machine readiness. Kerf/tool compensation is a separate, machine-tested step.
3. **Mirror across two snapped points.** Preview an axis between two chosen points; make one Undo remove the result. A radial rosette variant should preserve the editable source and a clear pivot. Start here rather than building a new array engine.
4. **One tangent construction, not a universal solver.** Teach an intentional tangent relationship and expose stale or impossible geometry. Use a first fixture where moving the circle keeps the line tangent; never silently substitute a nearby intersection.

Skip DWG, 3D modeling, pressure-brush parity, a general constraint solver and CAM/toolpaths. Better proof of value: on iPad, a beginner makes a two-inch Vesica, verifies a dimension, recovers or reopens the drawing, and hands a print to someone who measures it correctly without coaching.
