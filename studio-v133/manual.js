(() => {
  const chapters = [
    ['workspace', 'Workspace and navigation', `
      <h4>Find your tools</h4>
      <p>On a wide screen, the left rail holds Drawing Tools, stroke controls, and Sacred Starters. The right Inspector holds grid spacing, canvas size, layers, learning and workspace settings. The header holds New canvas, Undo, Redo, Projects, Open / import, and Export. Inspector in the header toggles the right panel.</p>
      <p>On a phone, tap Tools on the left or Settings on the right to open a drawer. Tap its button again to close it. The header keeps New canvas and history available in portrait and landscape. On narrow screens, Open / import uses a folder icon.</p>
      <h4>Move around a drawing</h4>
      <ul>
        <li>Choose Pan and drag the canvas. On a keyboard, hold Space while dragging for temporary pan.</li>
        <li>Pinch on a touch screen or use the scroll wheel to zoom where you are pointing. Use the plus and minus buttons to zoom around the viewport center.</li>
        <li>Tap the zoom percentage to return to 100% and recenter on the origin. Fit drawing frames the visible artwork. Fit canvas in the Inspector frames the artboard.</li>
      </ul>
      <h4>Start a design</h4>
      <p>Choose New canvas, set the grid and unit, and place one reference shape. Add a second layer for finished outlines or color if you want to hide the reference geometry later.</p>
    `],
    ['defaults', 'Workspace defaults and startup', `
      <h4>Save your preferred setup</h4>
      <ol>
        <li>Set up grid visibility, pattern and spacing, snapping, canvas size, drawing units, stroke color and weight, fill opacity, polygon sides, starter scale, and ruler length and angle using the normal controls. Zoom to the magnification you want for a fresh canvas.</li>
        <li>Choose Workspace defaults in the Inspector or mobile Settings. Pick your startup behavior, starting tool, desktop Inspector visibility, and ruler visibility.</li>
        <li>Choose Save current setup. Future new canvases use the captured values, including remembered exact dimensions. The capture begins at the canvas origin.</li>
      </ol>
      <h4>Choose what opens</h4>
      <p>Resume my last project opens your last drawing with its own grid, canvas, units, and view. Start with a blank canvas saves the prior drawing in Projects and opens an empty canvas with your defaults. Use Projects to reopen the previous drawing. Remove saved defaults restores normal startup and inheritance for future canvases. Settings and drawings are stored in this browser or app installation.</p>
    `],
    ['precision', 'Grid, canvas and alignment', `
      <h4>Grid and artboard</h4>
      <p>The lower-left status shows what to do next and the active snap. Enable Show X/Y coordinates in Grid spacing when you need numeric positions. Set a Square grid, Isometric grid, or Dot matrix. Set Spacing and its unit, then set Show grid, Snap to grid, and Snap to geometry independently. Use an Infinite canvas for open composition or choose US Letter, A4, Square, or Custom to set artboard dimensions. A fixed artboard is centered at the origin. Use Fit canvas before checking its edges or export framing.</p>
      <h4>Understand mint locks</h4>
      <p>Hover, tap, or drag near an existing center, vertex, endpoint, or intersection. A mint ring and label identify the active Center, Midpoint, Intersection, Grid, or other snap. Grid snapping can help with initial placement on an empty drawing. As geometry accumulates, aim for the specific construction point you want. For a crowded drawing, zoom in or hide guide layers to make the intended anchor easier to reach.</p>
      <p>In Repeat, the six mint rings around the original circle mark exact places for the next center. Tap a ring to place a copy. Enable Touch magnifier under Grid spacing for a 3× view above the landing point. While you drag a starter, copy or selection, the preview follows your finger. The mint crosshair marks where the center will land. Pause to see the alignment, then lift to place it. The magnifier stays centered on the landing point even when an outer edge locks. If several anchors are close, use Next target while holding the placement, then release to place the selected point.</p>
      <h4>Choose Line snap behavior</h4>
      <p>Line has a separate snap control. Vertices targets nearby geometry and can follow the drafting ruler. Grid follows the grid when Snap to grid is enabled. Off gives you free placement. The live dimension and angle help you check a line before its second point.</p>
      <h4>Keep a circle pattern in phase</h4>
      <p>Repeat a circle of the same radius and aim its center at the exact crossing or on the intended circle edge. Place it when the desired lock appears. For a relationship that must survive later edits, use Link geometry and choose its source.</p>
    `],
    ['drawing', 'Draw and size shapes', `
      <p>In the Inspector, open Touch &amp; Pencil to let Pencil draw while fingers pan or pinch. Two-finger tap to undo is optional. Turn on Bypass snapping in Grid spacing for temporary free placement, or hold Alt with a keyboard.</p>
      <p>When strokes overlap, Next stroke cycles the candidates. Use Isolate selection to hide other geometry while editing, then Show all geometry to exit. Use More → Edit nodes on canvas to drag a node or open its Coordinates. Offset creates a parallel line or a concentric circle or arc. Join connected strokes combines matching straight paths on the same layer into one outline. On a linked selection, open Links and choose Show source to find the shape driving the relationship.</p>
      <h4>Place freehand or exact dimensions</h4>
      <p>Choose a shape and place its first point. Aim the second point to see the live size. Click or tap to place, or enter a value and click Place exact. Freehand hides the exact panel. The exact controls remember values by shape, dimension type, and unit. On touchscreens, lift after setting the circle center, then enter a size or tap the rim.</p>
      <ul>
        <li><strong>Line</strong> starts at the first endpoint. Aim at the second endpoint or enter a length. After each line, the tool is ready for a new first point.</li>
        <li><strong>Circle</strong> starts at its center. Place the edge, or choose Radius or Diameter and enter the exact size.</li>
        <li><strong>Triangle</strong> supports a freehand three-sided shape. Exact uses a base length and the two base angles. The third angle follows from the total of 180°. Try the Equilateral, 30–60–90, or 45–45–90 preset.</li>
        <li><strong>Square</strong> and <strong>Polygon</strong> start at the center. The point you aim at is a corner. Use Center to corner or Full span for exact entry. For Polygon, choose the side count in the picker.</li>
        <li><strong>Rectangle</strong> uses opposite corners. For exact placement, enter both width and height and aim toward the desired corner.</li>
      </ul>
      <h4>Set color and weight</h4>
      <p>Tap or drag the Stroke slider in the left rail. Click Color for the color studio, then adjust hue, tone, and intensity or enter a hex color. Select a shape first to change its stroke weight. When Repeat is active, the stroke weight also updates the source and preview. Use Fill to color an enclosed region.</p>
    `],
    ['measure', 'Measure and drafting ruler', `
      <h4>Measure a distance</h4>
      <ol>
        <li>Choose Measure and place two endpoints. The readout shows length, horizontal and vertical separation, and angle. The interval stays on the drawing.</li>
        <li>Use the unit selector next to the readout. Switch between drawing units, mm, cm, and inches. It follows the most recent unit choice in your workspace.</li>
        <li>Switch units to convert existing readouts. The endpoints and distances keep their geometry.</li>
      </ol>
      <h4>Measure an angle</h4>
      <p>Choose Measure → Angle. Tap an endpoint on the first arm, the vertex where the arms meet, then an endpoint on the second arm. Use three distinct points. If several targets are close, choose Next target to move the mint marker and Use target to confirm it.</p>
      <p>The smaller angle (0–180°) is temporary. Tap again to begin another angle or choose Cancel to clear it. The reading stays out of your project, undo history and print.</p>
      <h4>Compare two circles</h4>
      <p>Open Precision studio in Settings for numeric selection offsets, rotation, uniform scaling, position locks, drawing inspection and your personal geometry library. Library backups can be downloaded and restored on another device. Inspection reports nearby intersections, potential gaps, duplicate strokes, close radii, stale links and reflected centers. These findings may be intentional. Select a finding to inspect it before editing.</p>
      <p>Copies use the current drawing color. Turn on Keep source colors in the placement controls to retain a motif’s original palette. Moving existing geometry preserves its color. When copying, choose Choose anchor, then tap a center, vertex, midpoint or intersection on the preview. Tap any other point to use a custom reference. Center anchor restores the default. The selected reference follows rotation and Flip, and the magnifier shows its landing point.</p>
      <p>Choose Check geometry in the Inspector or select two circles with Lasso and choose Check circles. Compare their radii and center spacing in the current measurement unit.</p>
      <h4>Use the movable ruler</h4>
      <p>Choose Ruler, then drag its body to move it. Drag an end handle to rotate through a full turn. Use the angle field for an exact heading or the 15° buttons for increments. Change its physical length with the Length field and its display unit with Unit. The ruler can match nearby geometry when moved or rotated.</p>
      <p>Leave the ruler visible and choose Line with Vertices snap mode. Aim near the ruler’s upper edge to draw along it. For an interval between two points, use Measure on or near the ruler. Close the ruler with its × button.</p>
    `],
    ['transform', 'Select, move and transform', `
      <h4>Edit one shape</h4>
      <p>Choose Select, then click or tap a shape’s outline. Drag to move it or choose Erase to remove it. Tap a polygon edge and choose More → Erase tapped edge to remove only that side. Undo restores the previous shape. With Erase or Trim on a touchscreen, touch the target to highlight it and lift to confirm. Moving away or adding a second finger cancels the edit. Use Dimensions for the selected shape’s exact size when that option is available. The expanded selection controls let you scale in steps, rotate with an angle or 15° steps, and invert across the horizontal center. A rotation handle lets you turn the shape directly.</p>
      <p>Use Mark center to highlight a shape’s anchor. For a circle it is the center. The floating crosshair also helps align copies. When a copy preview is active, Move original returns to moving the source shape.</p>
      <h4>Coordinates, arrays and alignment</h4>
      <p>Open More → Edit coordinates on a selected vector to enter a point in the current units. Arrange &amp; array previews radial, linear and mirrored copies. Keep copies linked to have them follow the original. Select an original or copy and choose More → Edit linked array to change the count or spacing. Arrange also aligns or evenly distributes selected centers. Use More → Link geometry for concentric or externally tangent circles, equal radii, reflected centers, or coincident line ends.</p>
      <p>Choose Region and tap inside a bounded face. Keep outline adds its boundary on a new vector layer. Hide unrelated layers on dense artwork. Choose Canvas view in the Inspector to hide both side panels, then Show panels to return.</p>
      <p>On a touchscreen, tap and lift to set a circle’s center. The size panel stays open. Enter a radius or diameter and choose Place exact, or tap the rim on the canvas to draw freehand. Choose Freehand to leave numeric entry and aim the rim on the canvas.</p>
      <h4>Pick sections</h4>
      <p>With Select, tap a vector stroke and choose Pick section. Tap between crossings or corners to highlight a section. Tap it again to deselect it. Choose Move or Copy and tap to place the result, or choose Erase. For two intersecting circles selected with Pick parts, choose Pick lens arcs to highlight both inner arcs. Tap one arc to deselect it if you only want to edit the other.</p>
      <h4>Pick individual parts</h4>
      <p>With Select, tap a line or circle and choose Pick parts. Tap each additional stroke, or tap it again to remove it. Where strokes coincide, choose the one to add or remove. The name updates for a triangle, square, rectangle, or Vesica Piscis constructed from those parts. You can use any custom selection. Choose Use selection and drag, copy, or invert the group across its horizontal centerline. This works with whole drawn lines and circles. Done releases the selection.</p>
      <h4>Select a group</h4>
      <p>With Select or Lasso, drag from empty canvas to draw a rectangle around the centers of the elements you want to include. Drag inside the selection to move it, or use its controls to scale, rotate, erase, or copy the group. Mint locks align the group to nearby geometry. Use Done to leave the group controls.</p>
      <h4>Set an exact orientation</h4>
      <p>Choose Rotate beside Dimensions, enter the target angle in clockwise degrees, and select Apply. Use the 15° controls for incremental changes or drag the mint handle for free rotation. A single linked line endpoint acts as a pivot. Unlink an endpoint before rotating a line with both endpoints fixed.</p>
    `],
    ['copy', 'Copy, Repeat and Recall', `
      <h4>Duplicate a single shape</h4>
      <ol>
        <li>Choose Select and click an outline. Choose Copy + place for a movable copy or Repeat to stamp more copies.</li>
        <li>Alternatively choose Copy in the tool rail, then click the source. This lets you choose a particular circle or shape after placing others.</li>
        <li>Aim with the floating preview and place at its snapped anchor. Use Place to commit the dashed preview or tap the canvas. For circles, each placement suggests another available center in view. Aim at any other center to choose it yourself. In Pencil mode use Pencil on the canvas, or tap Place with a finger. Choose Cancel before the first placement or Done after placing.</li>
      </ol>
      <p>Most shape tools enter Repeat after the original is placed. When you switch to another tool or Sacred Starter, that tool takes over the next placement. Hide placement controls for a clearer canvas and restore them when needed. Rotate or Invert changes the preview before placing. An identical geometry at the same location is blocked independently of zoom.</p>
      <p>If the source layer is locked, hidden, or removed while Repeat is active, the armed preview clears and Place becomes unavailable. Choose Done, unlock or show the intended layer if appropriate, and select the source again. A rejected placement creates no drawing edit or extra Undo step.</p>
      <h4>Copy and recall groups</h4>
      <p>After lassoing, choose Copy + place. Move the preview by its crosshair, then tap to stamp the group. Continue placing copies until you choose Done. Open Recall to retrieve a recent exact shape or a saved lasso group. The saved proportions are carried into its next placement.</p>
      <p>Under Recall → On this canvas, select a group to highlight that particular placement. Choose Erase to remove all its parts in one step, or drag inside the selection to move it. Undo restores an erased group. For a placement from an older drawing, lasso its parts and choose Erase from the selection controls.</p>
    `],
    ['links', 'Linked geometry', `
      <h4>Make relationships persist when shapes change</h4>
      <p>Select a circle or line and open Link geometry in its expanded controls. Choose a relationship and the source circle or pair of circles. The nearby coordinates and dimensions in the source list help distinguish overlapping circles.</p>
      <ul>
        <li>Match circle radius copies the source’s radius. Center on circle edge keeps the target center on the edge in its chosen direction.</li>
        <li>Center at intersection locates a circle on one crossing of two sources. Start at intersection and End at intersection let a line endpoint follow a crossing.</li>
      </ul>
      <p>Seed of Life and Vesica Piscis starters already link their equal radii and edge positions. Try selecting the central circle, changing its radius in Dimensions, and seeing the surrounding circles follow. Open Link geometry to unlink a relationship before moving that part independently.</p>
    `],
    ['layers', 'Layers, erase, trim and fill', `
      <h4>Organize your drawing</h4>
      <p>Add a layer with + in Layers and click its row to make it active. Edit its name in place. Use the visibility icon to hide or show it and the lock to protect it while working on other layers. If you remove a layer, its shapes move to another layer. Use a locked reference layer beneath your construction.</p>
      <p>Mark the active layer as a guide to keep it on the canvas and in the project file while omitting it from PNG and Finished artwork printing. Construction sheet includes visible guide layers. In Vector export, switch on Include guide layers when you want them in the output.</p>
      <h4>Remove an entire shape or one segment</h4>
      <p>Use Erase to remove a full outline or an existing fill. Hover for the highlighted target, then click or tap. Use Trim for one edge or an arc between crossings. Add construction lines first when you need to create the boundaries of an arc to remove. Undo if the highlighted area was different from the one you intended.</p>
      <h4>Fill individual regions</h4>
      <ol>
        <li>Choose Fill, set a color and opacity, then click or tap inside an enclosed region.</li>
        <li>Keep the boundary lines visible while identifying the region. If the fill cannot find a boundary, zoom in and check for gaps or hidden layers.</li>
        <li>Use a dedicated layer for color so you can hide or lock it independently. Use Erase inside a fill to remove it.</li>
      </ol>
    `],
    ['starters', 'Sacred Starters and Pattern atlas', `
      <h4>Place an editable construction</h4>
      <p>Choose a Starter scale and Unit, then select a starter in the left rail. The setting carries forward to the next starter. Move the named preview to the desired region and place it on the canvas. The app adds a layer when you place the construction. Cancel leaves the layer list as it was.</p>
      <p>The placed collection is selected for group movement. Drag it, or use the Lasso controls to scale, rotate, copy, or erase it. Use Select to edit individual parts. Undo and Redo include the starter and its new layer.</p>
      <h4>Explore the Pattern atlas</h4>
      <p>Open Pattern atlas, search for a form, or filter by family. The atlas includes circle constructions, symbolic studies, and proportion studies. Try Seed, Egg, Flower and Fruit of Life, Metatron’s Cube, Tree of Life, Sri Yantra, Yin Yang, Triquetra, labyrinth, torus, the golden rectangle and spiral, Fibonacci growth, the π study, or golden-angle phyllotaxis.</p>
    `],
    ['trace', 'Import images and trace geometry', `
      <h4>Choose a reference image</h4>
      <p>Use Open / import to pick a project or sketch. Imported images can serve as reference layers. For a hand drawing, photograph square to the paper with strong contrast and even light. Images must be smaller than 25 MB. Browser support determines which image types can be decoded.</p>
      <h4>Reconstruct as editable shapes</h4>
      <ol>
        <li>Open the tracing studio with Trace &amp; reconstruct. If the photo is skewed, mark all four page corners and correct the page first.</li>
        <li>To set scale, mark two points with a known distance. Enter the distance and unit. Without marks, use the full image width.</li>
        <li>Choose Guided hybrid, Precision geometry, or Faithful trace. Adjust sensitivity, enable circles or lines, and equalize near-matching radii if the design calls for equal circles. Choose Analyze again to refresh the preview.</li>
        <li>Use Circle · mark 3 points, Line · mark 2 points, or Outline · mark corners to guide a difficult part by hand. Review the resulting marks and choose Add editable shapes.</li>
      </ol>
      <p>Inspect the new geometry against the original sketch before hiding the reference layer. Use exact dimensions or geometry links for relationships that must match precisely.</p>
      <h4>Review and calibrate the overlay</h4>
      <p>Select a detected circle or line, then drag its handles or edit its values in image pixels. Adjust the source image opacity for a clearer comparison. Use Set scale from a known distance to mark two points and enter their actual separation before adding the editable shapes.</p>
    `],
    ['projects', 'Projects, backups and file transfer', `
      <h4>Manage drawings</h4>
      <p>Undo and Redo stay with each drawing in this browser, even after you close it. The studio keeps up to 50 recent steps, fewer for large drawings. A new edit clears Redo. Older drawings can step back to earlier saved versions if available. One such step may undo several changes together. Tap Redo to return.</p>
      <p>Use Projects in the header to open your gallery. Open a drawing, rename it, duplicate it, or save a version. Earlier versions let you open a restored copy. New canvas starts an independent drawing and keeps the current drawing in the gallery.</p>
      <h4>Keep an editable backup</h4>
      <p>In Projects, open Save checkpoint on a project card and name the version. Open a named checkpoint to create a separate editable copy. The original project and checkpoint stay available.</p>
      <p>Choose Projects → Save current backup or Export → Save editable project to create a .formasacra file. It records the geometry, layers, styling, links, units, and view. Use Open / import to open that file on another device. Older .synergy project files can also be opened. Browser-local projects and course progress belong to the browser profile.</p>
      <p>If an autosave was interrupted or overwritten, use Export → Recover previous autosave to open the most recent available recovery copy. For important work, keep separate exported project files.</p>
    `],
    ['export', 'PNG, SVG, PDF, DXF and printing', `
      <h4>Pick the right output</h4>
      <ul>
        <li><strong>PNG</strong> is for sharing or photos. Choose Export → Save image · PNG. A supporting phone opens the share sheet, where you can choose Save Image if available. Otherwise, look in browser downloads. The Android app can write to Pictures / Forma Sacra.</li>
        <li><strong>Editable SVG</strong> keeps vector geometry for another drawing app. True-scale SVG is useful when dimensioned geometry needs to retain physical sizing.</li>
        <li><strong>Save editable project</strong> keeps the editable Forma Sacra document for returning to the studio.</li>
      </ul>
      <h4>Print and verify the scale</h4>
      <ol>
        <li>Open Export and choose Print &amp; vector export. Set US Letter or A4, orientation, and Finished artwork or Construction sheet. The sheet can include guides and measurements.</li>
        <li>Actual size starts at 100% artwork scale. Choose Fit to page when you want the artwork resized. Check the reported artwork dimensions and measure both the artwork and the calibration square on paper.</li>
        <li>Print or save a print SVG. In the printer dialog, choose 100% or Actual size and measure the calibration mark on the result.</li>
      </ol>
      <h4>Check a vector handoff</h4>
      <p>Use Open / import to bring in supported SVG and ASCII DXF geometry. Review the units, physical dimensions and skipped entities before importing to a new layer. SVG files can also be used as a tracing reference.
      </p><p>Open Print &amp; vector export and choose Vector for the shared 1:1 drawing preview for true-scale SVG, vector PDF, and DXF. Choose inches or millimeters. For DXF, use Show findings on canvas to locate unpaired endpoints in gold and duplicate geometry in pink. Open ends can be intentional. Assign Cut, Engrave or Guide to the active layer to include its role in the handoff preview and vector files. Set the gap threshold in millimeters and use Show findings on canvas to step through nearby gaps, partial line overlaps and self-crossings. Bridge gap adds a straight line between the highlighted endpoints. Inspect the result and use Undo if the gap is intentional.</p>
      <p>Use the separate 1-inch scale test PDF to check a print workflow at Actual size or 100%. The square measures one inch between the stroke centerlines.</p>
    `],
    ['learn', 'Learn, practice and Cymatics', `
      <h4>Follow the course</h4>
      <p>Open Learn, then choose Foundations, First Forms, Living Patterns, Proportion &amp; Rhythm, Advanced Traditions, or Master Practice. Each chapter includes geometry, a worked construction, ways to verify the result, historical and symbolic context, and knowledge checks.</p>
      <ul>
        <li><strong>Watch construction</strong> plays the illustrated construction. Pause, replay, or navigate a step at a time.</li>
        <li><strong>Draw it yourself</strong> opens a saved practice canvas. Core exercises highlight and check anchors. More open exercises give you each instruction and a way to check your own result. Return to your previous drawing from the practice coach.</li>
        <li><strong>Compass &amp; ruler</strong> shows how to build circles, Vesica Piscis, Seed of Life, and regular polygons on paper. Its labels distinguish exact constructions from measured approximations.</li>
      </ul>
      <h4>Try the Vesica challenge</h4>
      <p>Follow the circles, chord and triangle, then fill a region inside the lens. Choose Keep as project to continue editing the result on a regular canvas.</p>
      <p>Checked exercises can show the measured spacing, radius, or segment length when a step misses its target. Try the step again or choose Align this step to correct the highlighted attempt and continue.</p>
      <h4>Place a cymatic design</h4>
      <p>For optional cymatic study, open Learn and choose Study cymatics. The main drawing tools do not include a separate Cymatics shortcut. Frequency seal previews a decorative rosette generated from the selected frequency. Plate contours shows the zero-displacement lines of Cymatica’s default square plate model. Play tone is optional.</p>
      <p>Set the seal diameter or plate side in your preferred unit. Changing the unit converts the current size. Choose Place on canvas, then tap where the pattern belongs. The paths and circles go onto their own layer so you can move, trim, color, or export them. Undo removes the complete placement.</p>
      <p>To bring over a custom plate or frequency seal, choose Send to Forma Sacra in the full Cymatica lab. Review the editable preview before placing it over your current drawing. You can also save a .cymatica file in the lab and open it with Open / import. A custom plate starts at its original width and height, and subsequent resizing preserves its proportions.</p>
      <p>Select the pattern’s layer and choose Edit in Cymatics Studio to reopen its settings. Place a variation on a new layer or replace the generated shapes at their current center. Replace is available for visible, unlocked patterns with identifiable shapes that have no geometry links.</p>
      <p>Import a Cymatica PNG to use a still as a reference image. The editable transfer carries the steady-state model settings and outlines.</p>
    `],
    ['shortcuts', 'Keyboard shortcuts and troubleshooting', `
      <h4>Common keyboard commands</h4>
      <ul>
        <li><kbd>V</kbd> Select, <kbd>A</kbd> Lasso, <kbd>H</kbd> Pan, and <kbd>Space</kbd> for temporary pan.</li>
        <li><kbd>L</kbd> Line, <kbd>C</kbd> Circle, <kbd>T</kbd> Triangle, <kbd>S</kbd> Square, <kbd>R</kbd> Rectangle, <kbd>P</kbd> Polygon.</li>
        <li><kbd>M</kbd> Measure, <kbd>U</kbd> Ruler, <kbd>E</kbd> Erase, <kbd>X</kbd> Trim, <kbd>F</kbd> Fill.</li>
        <li><kbd>Ctrl</kbd> or <kbd>⌘</kbd> with <kbd>Z</kbd> for Undo. Add <kbd>Shift</kbd> for Redo. Use <kbd>C</kbd>, <kbd>V</kbd>, or <kbd>D</kbd> with the same modifier to copy, paste, or duplicate selected geometry.</li>
        <li><kbd>[</kbd> and <kbd>]</kbd> rotate a selection by 15°. <kbd>I</kbd> inverts it. <kbd>Delete</kbd> removes the selection. <kbd>Enter</kbd> places the current Repeat or paste preview when the canvas has focus. <kbd>Esc</kbd> cancels placement or closes the active panel.</li>
      </ul>
      <h4>When the drawing seems to disappear</h4>
      <p>Use Fit drawing, check that the layer is visible, and inspect artboard size and zoom. If a shape is hard to select, zoom in, switch to Select, and click its outline. For objects sharing an edge, hide extra layers while working.</p>
      <h4>Storage, offline use and mobile controls</h4>
      <p>Use a regular browser window with site storage enabled for reliable local saves. Export a project file before clearing browser data or switching devices. Browsers that support app installation can open the cached workspace offline after the first load. External resources and links still need internet access. On small screens, close the Tools or Settings drawer for more drawing space.</p>
    `]
  ];

  const nav = document.getElementById('manualNav');
  const content = document.getElementById('manualContent');
  const search = document.getElementById('manualSearch');
  const status = document.getElementById('manualSearchStatus');

  const sections = chapters.map(([id, title, body]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.setAttribute('aria-controls', `manual-${id}`);
    nav.append(button);
    const section = document.createElement('article');
    section.id = `manual-${id}`;
    section.innerHTML = `<h3 tabindex="-1">${title}</h3>${body}`;
    content.append(section);
    const heading = section.firstElementChild;
    button.onclick = () => {
      heading.scrollIntoView({ block: 'start' });
      heading.focus({ preventScroll: true });
    };
    return { button, section, index: section.textContent.toLowerCase() };
  });

  search.addEventListener('input', () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const { button, section, index } of sections) {
      const visible = terms.every(term => index.includes(term));
      button.hidden = section.hidden = !visible;
      if (visible) matches++;
    }
    status.textContent = !terms.length ? '' : matches ?
      `${matches} ${matches === 1 ? 'chapter' : 'chapters'} found` :
      'No chapters found. Try a tool name or a shorter phrase.';
    content.scrollTop = 0;
  });
})();
