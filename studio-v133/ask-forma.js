/* Ask Forma: an on-device, manual-grounded question router. No network,
 * model key, storage, drawing API or generated HTML. */
(function () {
  'use strict';
  const topics = [
    {id:'vesica', title:'Draw a Vesica Piscis', chapter:'learn', aliases:['vesica','vesica piscis','draw vesica','two overlapping circles','vesica lens','vesica challenge'],
      steps:['Open Learn → Draw your first Vesica Piscis.','Follow the guided circle placements, then the chord and triangle. Both circles have equal radii; the second center sits on the first circle’s rim.','Use Align this step if you miss a checked target. When complete, choose Keep as project. For a quick editable construction, choose Vesica Piscis in Sacred Starters and place its preview.']},
    {id:'snap', title:'Get your next point to snap', chapter:'precision', aliases:['snap','circle snap','snapping not working','snap geometry','magnet lock','mint lock','circle alignment','snap intersection','snap center','grid snapping','wrong snap','wont snap','snap point','snap circle edge','circle edges snap'],
      steps:['In Grid spacing, turn on Snap to geometry for centers, corners, midpoints and intersections; Snap to grid is a separate switch. Make sure Bypass snapping is off.','Aim near the intended anchor and look for the mint ring and label. Zoom in or hide extra guide layers if the drawing is crowded.','During touch placement, enable Touch magnifier. If several targets are close, use Next target and release at the intended lock. In Repeat, aim the copy’s center rather than its outer edge.']},
    {id:'free', title:'Place geometry without snapping', chapter:'drawing', aliases:['disable snap','turn off snapping','stop snapping','stop circle snapping','bypass snapping','free placement','freehand no snap','remove snap','unsnap','snap off','without snapping'],
      steps:['In Grid spacing, enable Bypass snapping for temporary free placement, or turn off Snap to grid and Snap to geometry separately.','With a keyboard, holding Alt temporarily bypasses snapping.','For a line, choose Off in its own Line snap control. Re-enable snapping when you want exact anchors again.']},
    {id:'grid', title:'Change the grid and coordinates', chapter:'precision', aliases:['grid','grid spacing','isometric grid','dot matrix','grid pattern','change grid size','grid units','show coordinates','xy coordinates','touch magnifier'],
      steps:['Open Grid spacing in the Inspector (Settings on a phone). All six switches are visible.','Choose Pattern (Square, Isometric or Dot matrix), then enter Spacing and Unit. Show grid controls the drawing aid; Snap to grid and Snap to geometry control alignment separately.','Turn on Show X/Y coordinates for the numeric readout or Touch magnifier for a closer view of the landing point.']},
    {id:'repeatLock', title:'Why is Repeat / Place unavailable?', chapter:'copy', aliases:['repeat disabled','place disabled','repeat locked','locked layer repeat','hidden layer repeat','source unavailable','stale repeat','cant place copy','repeat not working','place greyed out'],
      steps:['Check Layers: Repeat cannot use a locked, hidden or removed source layer. If the source becomes unavailable, the old dashed preview is cleared and Place is disabled.','Choose Done, unlock or show the correct layer if appropriate, then use Copy to select the intended source again.','If the location already contains identical geometry or shows an alignment conflict, aim at another point. A rejected placement creates no drawing edit or Undo step.']},
    {id:'repeat', title:'Repeat, rotate or invert a shape', chapter:'copy', aliases:['repeat','copy','duplicate','repeat shape','copy circle','repeat circle','rotate copy','invert copy','stamp copies','recall shape','hide repeat controls','duplicate circle'],
      steps:['Select an existing shape and choose Repeat, or tap Copy in Drawing Tools and tap the source outline. Most shape tools also enter Repeat after the first placement.','Aim the dashed preview, set Rotate or Invert if needed, then tap Place or the desired canvas point. In Pencil mode, use the Pencil or the Place button.','Tap Hide to get a clearer canvas, and restore Placement controls when needed. Done finishes. Exact duplicate geometry is blocked independently of zoom; choose a distinct location.']},
    {id:'circle', title:'Draw an exact circle', chapter:'drawing', aliases:['draw circle','circle','circle radius','circle diameter','exact circle','two inch circle','size circle','circle dimension'],
      steps:['Choose Circle in Drawing Tools, tap its center, then lift. The Exact circle panel opens.','Choose Radius or Diameter, enter a size and unit, and tap Place exact. For freehand placement, aim or tap the rim instead.','Repeat starts automatically after the first circle. Tap Done if you want just the original.']},
    {id:'shape', title:'Draw a shape to exact dimensions', chapter:'drawing', aliases:['draw rectangle','draw triangle','draw square','draw polygon','draw line','exact dimensions','rectangle dimensions','triangle angles','line length','polygon sides','rectangle','triangle','square','polygon','line'],
      steps:['Choose the shape from Drawing Tools and set its first point. Line starts at an endpoint; Rectangle uses opposite corners; Square and Polygon start at the center.','Use the exact-size panel to enter the desired measurement and unit. A rectangle takes width and height; a triangle takes a base and the two base angles.','Tap Place exact, or choose Freehand and place the next point. Most shapes enter Repeat afterward; choose Done to finish.']},
    {id:'measure', title:'Measure length or angle', chapter:'measure', aliases:['measure','measure length','measure distance','measure angle','angle measurement','convert units','change units','mm inches','change inch circle millimeter','change inches millimeters','ruler','drafting ruler'],
      steps:['Choose Measure and set two endpoints. Switch the measurement unit in the readout to convert it without changing the geometry.','For an angle, choose Measure → Angle and tap first arm, vertex and second arm. The temporary angle is not printed or saved in the drawing.','Choose Ruler for a movable drafting guide; its length and angle can be set numerically.']},
    {id:'edit', title:'Move, resize or rotate existing geometry', chapter:'transform', aliases:['move shape','resize shape','edit shape','rotate shape','change size','edit coordinates','edit nodes','move circle','select shape','lasso shapes','move group','rotate selection','array pattern','scale shape'],
      steps:['Choose Select, then tap a shape’s outline. Drag it to move or use Dimensions for numeric size, Rotate for orientation, and More for exact coordinates or other available operations.','Use Lasso around the centers to select several shapes together. Drag inside their selection or use the group controls.','For precise relationships, use Link geometry; unlock or unlink the appropriate source before attempting changes.']},
    {id:'erase', title:'Erase an entire shape or trim part of it', chapter:'layers', aliases:['erase','trim','delete shape','remove arc','trim arc','erase edge','erase segment','cut edge','remove line','erase shape','remove part'],
      steps:['Choose Erase for a whole shape or existing fill. Choose Trim for an edge or arc between corners or crossings.','On touch, highlight the intended target before lifting to confirm. Moving away or adding a second finger cancels. Locked or hidden geometry is protected.','Use Undo if you removed the wrong part. Choose Select → More → Erase tapped edge if you have selected a polygon edge.']},
    {id:'layers', title:'Protect, hide or organize layers', chapter:'layers', aliases:['layer','layers','lock layer','hide layer','guide layer','remove layer','delete layer','layer role','cut layer','engrave layer','show layer'],
      steps:['Open Layers, use + to add a new layer, and select its row to make it active. Rename it in place.','Use the visibility and lock icons to show/hide or protect a layer. Removing a layer moves its shapes to another layer rather than erasing them.','Set a layer to Guide to keep it in the editable drawing and omit it from finished artwork. Cut and Engrave roles help with geometry checks and handoff.']},
    {id:'fill', title:'Fill a bounded region', chapter:'layers', aliases:['fill','color region','fill region','fill not working','cant fill area','fill area','enclosed area','paint petal','colour petal','color petal','fill gaps'],
      steps:['Choose Fill, set its color and opacity, then tap inside a fully enclosed area.','If it cannot find the boundary, zoom in and check for gaps or hidden edges. Keep the boundaries visible.','Use a separate layer for color if you want to hide it later. Erase inside a fill to remove it.']},
    {id:'links', title:'Use linked geometry', chapter:'links', aliases:['linked geometry','link circle','link radii','equal radii','keep circles equal','link intersection','links','unlink','linked array','concentric circle'],
      steps:['Select the circle or line, open Link geometry and choose a relationship and its source shape or pair of sources.','Use Match circle radius, Center on circle edge or an intersection link as appropriate. Seed of Life and Vesica starters link related circles.','When a part must move independently, inspect the relationship and unlink it first.']},
    {id:'starters', title:'Open a sacred pattern or construction', chapter:'starters', aliases:['flower of life','seed of life','fruit of life','metatrons cube','metatron cube','sacred starter','pattern atlas','golden spiral','sacred geometry pattern','tree of life','sri yantra','hexagram','draw flower life','draw seed life'],
      steps:['Choose the desired Starter scale and Unit in the left rail. Pick a Sacred Starter such as Seed of Life, Flower of Life or Metatron’s Cube.','For more forms, open Pattern atlas and search by name. Move the named preview and tap to place it.','The editable construction lands on its own layer. Use Select to edit individual parts or the group controls to move and scale it. Learn offers worked instructions and practice.']},
    {id:'projects', title:'Save or reopen an editable project', chapter:'projects', aliases:['save project','backup','save backup','save drawing','saved locally','saved on this device','open project','reopen project','files app','transfer drawing','save to files','formasacra file','lost drawing','restore project','checkpoint'],
      steps:['Name the drawing and use Projects to see drawings saved in this browser. Save checkpoint preserves a named version.','Choose Projects → Save current backup or Export → Save editable project. Save the .formasacra file to Files or Downloads.','On another device or a blank canvas, choose Open / import and select that file. It retains editable geometry, layers, units and links. A browser-local save is not a portable backup; export before clearing site data.']},
    {id:'undo', title:'Undo, redo and recover a drawing', chapter:'projects', aliases:['undo','redo','recover autosave','restore previous','restore previous project','undo redo','accidentally deleted','recovery copy','recover drawing','drawing disappeared','lost project'],
      steps:['Use the Undo or Redo buttons in the header. Each drawing retains its recent history; a new edit clears Redo.','Open Projects to find saved drawings and earlier versions. Checkpoints open as separate editable copies.','Use Export → Review recovery copy if an interrupted autosave is available. Save an editable backup; do not clear browser data while looking for your drawing.']},
    {id:'print', title:'Print at true size and check calibration', chapter:'export', aliases:['print','print stencil','print actual size','stencil','actual size','100 percent print','print scale','printer wrong size','calibration square','one inch scale test','print size','print to scale','printing'],
      steps:['Choose Export → Print & vector export → Print / stencil. Select US Letter or A4, orientation and Finished artwork or Construction sheet.','Choose Actual Size (100%) and keep the One-inch calibration square checked. Verify the reported artwork size and that it fits the page.','Tap Print or Save stencil SVG. In the printer’s settings use Actual Size / 100%, not Fit to Page. Measure the artwork and the calibration square (25.4 × 25.4 mm between stroke centerlines).']},
    {id:'vector', title:'Export SVG, vector PDF, PNG or DXF', chapter:'export', aliases:['export','svg','pdf','dxf','png','vector export','export svg','export pdf','export rectangle pdf','export dxf','cnc','cad','laser cutting','export image','true scale svg','cut contours','check cut geometry'],
      steps:['Export → Save image · PNG makes a shareable image. Save editable project retains Forma Sacra’s drawing information.','For vector output, open Print & vector export → Use in another app. Choose inches or millimeters, then Editable SVG, True-scale SVG, Vector PDF or CNC / CAD DXF.','For cutting, assign Cut/Engrave/Guide roles and inspect Show findings on canvas. Gaps and duplicates may be intentional; review before changing anything. Verify the scale in the receiving app.']},
    {id:'trace', title:'Import a sketch or reconstruct a drawing', chapter:'trace', aliases:['trace','trace image','import image','import svg','import dxf','trace sketch','photo drawing','reconstruct','calibrate image','convert sketch','hand drawn reference'],
      steps:['Open / import and choose your sketch or supported SVG/DXF. For a photo, use good contrast and photograph it straight on.','In Trace & reconstruct, correct page corners if needed and set scale from two points with a known distance. Review the preview and adjust line/circle detections.','Choose Add editable shapes only after inspecting the preview. Keep the reference on its own layer until the reconstructed geometry is checked.']},
    {id:'cymatics', title:'Create or import a cymatic pattern', chapter:'learn', aliases:['cymatics','cymatica','frequency seal','plate contour','import cymatica','cymatic pattern','frequency pattern','change frequency','sound geometry'],
      steps:['For optional study, open Learn → Study cymatics. Choose Frequency seal or Plate contours and set its size and unit.','Choose Place on canvas and then the location. The editable circles and paths land in a separate layer. Undo removes a complete placement.','Open a .cymatica file via Open / import to transfer an editable pattern from Cymatica. Review its dimensions before placing. A new layer preserves earlier edits.']},
    {id:'workspace', title:'Navigate, zoom and find tools', chapter:'workspace', aliases:['zoom','pan','fit drawing','canvas disappeared','where tools','settings drawer','landscape','portrait','move canvas','zoom reset','drawing off screen','drawing missing','drawing disappeared','fit canvas'],
      steps:['On wide screens, Drawing Tools are on the left and Settings/Inspector on the right. On phones use their drawer buttons.','Choose Pan to move the view, pinch to zoom, or tap the zoom percentage to reset to 100%. Fit drawing frames visible artwork.','If artwork seems missing, check the layers’ visibility and Fit drawing. Canvas view hides side panels; Show panels brings them back.']},
    {id:'pencil', title:'Draw with Apple Pencil and navigate with fingers', chapter:'drawing', aliases:['apple pencil','pencil','finger navigation','pencil mode','two finger undo','touch drawing','touch pencil','palm rejection'],
      steps:['Open Touch & Pencil in the Inspector. Turn on Pencil draws, fingers navigate for that input mode.','Use the optional Two-finger tap to undo if you prefer that gesture. In Pencil mode, use Pencil to draw or tap Place for previewed copies.','For fine landing positions, enable Touch magnifier under Grid spacing.']},
    {id:'defaults', title:'Set workspace defaults', chapter:'defaults', aliases:['workspace defaults','startup','default grid','start blank','save defaults','default units','save setup','remember settings'],
      steps:['Configure the grid, snapping, units, canvas and drawing preferences the way you want.','Open Workspace defaults in the Inspector. Choose startup behavior and the starting tool, then Save current setup.','Future new canvases use this setup. Saved projects retain their own settings. Remove saved defaults to restore normal startup behavior.']},
    {id:'learn', title:'Learn and practice a construction', chapter:'learn', aliases:['learn','tutorial','lesson','draw it yourself','watch construction','compass ruler','first forms','applied geometry','practice','how to use forma sacra'],
      steps:['Open Learn and choose a lesson from Foundations, First Forms, Living Patterns or another course chapter.','Watch construction shows the sequence step by step. Draw it yourself opens a saved practice canvas with guidance or self-checks.','Compass & ruler offers paper constructions. Applied geometry includes projects and other studies. Keep a completed drawing as a project when you want to continue editing.']},
    {id:'offline', title:'Use Forma Sacra offline and protect your files', chapter:'shortcuts', aliases:['offline','without internet','private browsing','incognito','browser storage','backup browser data','storage full','clear browser data','install app','save offline'],
      steps:['Use an ordinary browser with site storage enabled. The cached workspace can reopen offline after its first successful load where browser support allows.','Projects are specific to this browser and website address. A different preview link or device does not automatically carry them over.','Always export a .formasacra backup before clearing data or switching devices. External links require internet access.']}
  ];
  topics.push({id:'symbolism', title:'Explore a form’s symbolism', chapter:'learn',
    aliases:['flower of life meaning','seed of life meaning','vesica meaning','sacred geometry symbolism','symbolism','meaning flower life','what does flower life mean'],
    steps:['Open Learn and choose the chapter for the form you want to study.','The course presents its construction, verification, and historical or symbolic context. Symbolic interpretation is separate from geometric facts.','Choose Watch construction or Draw it yourself to experience the form directly.']});
  topics.push(
    {id:'stroke', title:'Change stroke color and weight', chapter:'drawing', aliases:['stroke color','stroke width','stroke weight','change color','change colour','line thickness','make line thicker','stroke slider','color hex','hex color','stroke'],
      steps:['For new shapes, use the Stroke slider to set weight and Color in the left rail to choose the hue, tone or hex color.','Select an existing shape first to change its stroke weight. In Repeat, stroke weight also updates the source and preview.','For coloring the inside of a closed region rather than its outline, use Fill.']},
    {id:'artboard',title:'Set a canvas or artboard size',chapter:'precision',aliases:['canvas size','artboard size','paper size','change paper size','set canvas','fixed canvas','us letter','a4 canvas','custom canvas','canvas dimensions','artboard'],
      steps:['Open the Canvas panel in Settings. Choose Infinite, US Letter, A4, Square or Custom.','For Custom, choose units and enter width and height. A fixed artboard is centered at the origin.','Use Fit canvas to frame its boundaries; choose Export → Print & vector export to review the actual sheet size.']},
    {id:'assistant',title:'About Ask Forma',chapter:'workspace',aliases:['ask forma','what are you','help assistant','local help','ai assistant','does this use ai','ask forma privacy'],
      steps:['Ask Forma V1 runs on-device and matches natural-language questions to prepared answers from the included manual. It is not a live generative AI service.','Your questions are not uploaded or saved by this guide. It can explain how to use the tools but does not edit the canvas.','Use Read the manual for the related chapter or rephrase a question if there is no confident match.']}
  );
  const headings = {workspace:'Workspace and navigation',defaults:'Workspace defaults and startup',precision:'Grid, canvas and alignment',drawing:'Draw and size shapes',measure:'Measure and drafting ruler',transform:'Select, move and transform',copy:'Copy, Repeat and Recall',links:'Linked geometry',layers:'Layers, erase, trim and fill',starters:'Sacred Starters and Pattern atlas',trace:'Import images and trace geometry',projects:'Projects, backups and file transfer',export:'PNG, SVG, PDF, DXF and printing',learn:'Learn, practice and Cymatics',shortcuts:'Keyboard shortcuts and troubleshooting'};
  const aliases = {snapping:'snap',snaps:'snap',snapped:'snap',printing:'print',printed:'print',printer:'print',copies:'copy',circles:'circle',shapes:'shape',layers:'layer',coordinates:'coordinate',dimensions:'dimension',files:'file',drawing:'draw',drawings:'draw',exporting:'export',erasing:'erase',trimming:'trim',locking:'lock',locked:'lock',hidden:'hide',rotating:'rotate',inverting:'invert',measuring:'measure',saving:'save',reopening:'reopen',visica:'vesica',vescia:'vesica',vessica:'vesica',metatrons:'metatron',edges:'edge',inches:'inch',millimeters:'millimeter',millimetres:'millimeter',missing:'missing',mean:'meaning',wont:'wont',cant:'cant'};
  const stop = new Set('a an the i my me you your we our it its this that these those do does did can could would should will how what where which why when is am are was were to of in on at with and or for from if be have has had please really just get make using use about need want not no their app explain show forma sacra'.split(' '));
  function words(text) {
    return String(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/x\s*[/]\s*y/g,'xy').replace(/['’]/g,'').match(/[a-z0-9]+/g)?.map(w=>aliases[w]||w).filter(w=>!stop.has(w))||[];
  }
  function near(a,b) {
    if(a===b)return true;
    if(a.length<5||b.length<5||Math.abs(a.length-b.length)>1)return false;
    if(a.length===b.length){
      const bad=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])bad.push(i);
      return bad.length===1||(bad.length===2&&bad[1]===bad[0]+1&&a[bad[0]]===b[bad[1]]&&a[bad[1]]===b[bad[0]]);
    }
    const [s,l]=a.length<b.length?[a,b]:[b,a];let i=0,j=0,skips=0;
    while(i<s.length&&j<l.length){if(s[i]===l[j]){i++;j++;}else{j++;if(++skips>1)return false;}}
    return true;
  }
  const indexed = topics.map(t=>({...t,keys:t.aliases.map(a=>[...new Set(words(a))])}));
  function findAnswer(text) {
    const q=[...new Set(words(text))];
    if(!q.length)return null;
    if(q.some(w=>['stl','obj','3mf','dwg','gcode','gcodefile'].includes(w))){
      return {id:'unsupported',title:'That format is not documented in Forma Sacra',chapter:'export',steps:['The manual documents editable project files, PNG, SVG, vector PDF and DXF. It does not document direct export to that format.','Use a supported handoff format and confirm any downstream conversion in the receiving software.']};
    }
    let best=null;
    for(const t of indexed)for(const key of t.keys){
      const matches=key.filter(k=>q.some(w=>near(w,k))).length;
      const exact=key.filter(k=>q.includes(k)).length;
      if(!matches||matches/key.length<.75||matches/q.length<.45)continue;
      if(key.length===1&&q.length>2)continue;
      const score=matches*4+exact+matches/q.length*2+matches/key.length*2;
      if(!best||score>best.score)best={topic:t,score};
    }
    return best?.topic||null;
  }
  function mount({onOpen, onClose, openManual}) {
    const el=id=>document.getElementById(id);
    const dialog=el('askFormaDialog'),form=el('askFormaForm'),field=el('askFormaQuestion'),answer=el('askFormaAnswer'),source=el('askFormaSource');
    let chapter='';
    function render(query) {
      const result=findAnswer(query);
      answer.replaceChildren();
      if(!query.trim()){source.hidden=true;return;}
      const h=document.createElement('h3');h.textContent=result?.title||'I couldn’t find a confident match';answer.append(h);
      if(result){
        const ol=document.createElement('ol');
        for(const step of result.steps){const li=document.createElement('li');li.textContent=step;ol.append(li);}
        answer.append(ol);chapter=result.chapter;source.textContent='Read the manual · '+headings[chapter];
      }else{
        const p=document.createElement('p');p.textContent='Ask about a Forma Sacra tool, construction, or workflow. Try “draw a circle”, “save a backup”, or “print actual size”. I don’t guess when the manual has no clear answer.';answer.append(p);chapter='';source.textContent='Search the manual';
      }
      source.hidden=false;
    }
    el('openAskForma').onclick=()=>{onOpen();dialog.showModal();el('askFormaTitle').focus();};
    dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))onClose();});
    form.addEventListener('submit',event=>{event.preventDefault();render(field.value);});
    for(const button of dialog.querySelectorAll('[data-ask-question]')){
      button.onclick=()=>{field.value=button.dataset.askQuestion;render(field.value);};
    }
    source.onclick=()=>{dialog.close();openManual(chapter);};
    el('askFormaClear').onclick=()=>{field.value='';answer.replaceChildren();source.hidden=true;chapter='';field.focus();};
  }
  const api={findAnswer,mount};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.AskForma=api;
})();
