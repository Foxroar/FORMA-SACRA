"""Test complete dense-scene snapping, reference placement and project protection."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import argparse
from playwright.sync_api import sync_playwright
HOOK="""
window.precisionTest=async()=>{
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const circle=(x,y,r=40)=>({id:'c'+x+':'+y,layerId:state.activeLayerId,type:'circle',c:{x,y},r});
 const shapes=Array.from({length:321},(_,i)=>circle(i%20*120,Math.floor(i/20)*120));
 const results=[];
 for(const scene of [shapes,shapes.slice().reverse()]){
   state.shapes=scene;state.snap=true;state.gridSnap=false;setTool('paste',{redraw:false});
   const result=snapShapeGroup([circle(0,-15,4),circle(0,15,4)],3,1920);
   results.push(boundsCenter(shapeGroupBounds(result.shapes)));
 }
 assert(results.every(p=>p.x===0&&p.y===1920),'Order-dependent dense snapping');
 state.shapes=[];state.snap=false;state.gridSnap=true;state.gridSize=96;
 startPasteMode({shapes:[circle(0,0,40)],suggestion:{x:0,y:0}});
 placementReference=referenceBase={x:40,y:0};
 updatePasteGhost({x:97,y:0});
 assert(state.pasteGhosts[0].c.x===56,'Rim anchor must land at 96 while center stays at 56');
 pasteAngle=90;orientPastePreview();
 assert(Math.abs(placementReference.x)<1e-8&&Math.abs(placementReference.y-40)<1e-8,'Reference rotation');
 pasteFlipped=true;orientPastePreview();
 assert(Math.abs(placementReference.y-40)<1e-8,'Reference inversion preserves base');
 setTool('select');state.snap=state.gridSnap=false;
 state.shapes=[circle(0,0)];state.selected=0;draw();
 $('#refineX').value='1';$('#refineY').value='0';$('#refineAngle').value='0';$('#refineScale').value='100';state.units='in';
 $('#applyRefine').click();
 assert(state.shapes[0].c.x===96,'Numeric inch offset');
 $('#lockRefine').click();assert(!isCopyable(state.shapes[0]),'Position lock');
 $('#unlockRefine').click();assert(isCopyable(state.shapes[0]),'Position unlock');
 state.selected=0;$('#refineName').value='Test circle';$('#saveRefine').click();
 assert(personalLibrary.at(-1).name==='Test circle','Personal library');
 assert(personalLibrary.at(-1).shapes[0].c.x===0,'Library normalization');
 state.shapes.push({...state.shapes[0],id:'duplicate'});
 await $('#auditRefine').onclick();
 assert($('#refineFindings').textContent.includes('Duplicate geometry'),'Audit duplicates');
 saveStatus.textContent='Recovery copy saved · gallery unavailable';
 await new Promise(resolve=>setTimeout(resolve,0));
 assert(!backupWarning.hidden&&saveStatus.dataset.health==='warning','Save failure warning');
 // Copy colors follow the drawing color without changing the source.
 const gold={...circle(0,0,25),color:'#f6d58a'};
 const blue='#4263eb', purple='#7950f2';
 state.shapes=[gold];state.stroke=blue;state.snap=state.gridSnap=false;
 startPasteMode({shapes:[gold],suggestion:{x:100,y:0}});
 assert(state.pasteGhosts[0].color===blue,'Copy must use active blue');
 assert(gold.color==='#f6d58a','Source color changed');
 state.stroke=purple;draw();
 assert(state.pasteGhosts[0].color===purple,'Changing active color during placement');
 $('#pasteKeepColors').checked=true;$('#pasteKeepColors').onchange();
 assert(state.pasteGhosts[0].color==='#f6d58a','Preserve source colors');
 $('#pasteKeepColors').checked=false;$('#pasteKeepColors').onchange();
 placeClipboard({x:100,y:0});
 assert(state.shapes[1].color===purple,'Committed copy color');
 startPasteMode({shapes:[gold],moveIndex:0,suggestion:{x:0,y:0}});
 assert(state.pasteGhosts[0].color==='#f6d58a','Moving must preserve source color');
 // The background solver must agree with a synchronous calculation.
 const moving=Array.from({length:30},(_,i)=>({...circle(i%6*80,Math.floor(i/6)*80,50),id:'moving'+i}));
 const fixed=moving.map((shape,i)=>({...translatedShape(shape,-100,-60),id:'fixed'+i}));
 // The moving group's bounds center is (200,160). The crossed lines are
 // closer to the aim than the matching 30-circle array at (100,100).
 const line=(a,b)=>({id:'line'+a.x,type:'line',layerId:state.activeLayerId,a,b});
 state.shapes=[...fixed,line({x:84,y:103},{x:146,y:103}),line({x:104,y:63},{x:104,y:120})];
 state.snap=true;state.gridSnap=false;
 startPasteMode({shapes:moving,suggestion:{x:0,y:0}});
 touchPlacementCandidate={mode:'paste',pointerId:78};draw();
 updatePasteGhost({x:-96,y:-57},true);
 assert(motion.worker && motion.awaitingSnap,'Large selection must use background solver');
 await new Promise((resolve,reject)=>{
   const deadline=performance.now()+8000;
   const poll=()=>{if(!motion.awaitingSnap)return resolve();if(performance.now()>deadline)return reject(Error('Worker timeout'));setTimeout(poll,10);};poll();
 });
 assert(!motion.workerFailed && state.snapTargets[0]?.kind==='intersection','Worker must prefer the center crossing');
 assert(dist(pasteReferenceWorld(),{x:104,y:103})<1e-8,'Worker landing point');
 const actual=state.pasteGhosts.map(shape=>shape.c);
 const expected=snapShapeGroup(state.pasteShapes,-96,-57,state.pasteExcludedIndices).shapes.map(shape=>shape.c);
 assert(JSON.stringify(actual)===JSON.stringify(expected),'Worker snap differs from synchronous solver');
 assert(snapChoice.candidates.length>1,'Missing alternative registrations');
 const alternate=snapChoice.candidates[1];
 snapChoice.pinned=alternate.target;
 updatePasteGhost({x:-96,y:-57});
 assert(dist(pasteReferenceWorld(),{x:104+alternate.dx,y:103+alternate.dy})<1e-8,'Explicit target must win');
 touchPlacementCandidate=null;draw();
 // Touch input positions the cached preview before the expensive snap frame.
 touchPlacementCandidate={mode:'paste',pointerId:77};
 updateTouchLens(300,300);draw();
 queuePointerMove({pointerId:77,pointerType:'touch',clientX:330,clientY:320});
 assert(queuedGroupMove && previewLayer.style.transform.includes('translate3d'),'Immediate motion transform');
 cancelGroupMoveFrame();touchPlacementCandidate=touchLens=null;draw();
 return 'Dense snapping, anchor rotation, numeric movement, position locks, library, audit, backup warnings, copy colors and immediate preview passed';
};
"""
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--chromium');args=parser.parse_args()
 root=Path(__file__).resolve().parents[1]
 script=(root/'app.js').read_text().replace('  initializeStudio();',HOOK+'  initializeStudio();')
 with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server:
  Thread(target=server.serve_forever,daemon=True).start()
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=args.chromium)
   page=browser.new_page(service_workers='block')
   page.route('**/app.js?*',lambda route:route.fulfill(content_type='text/javascript',body=script))
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{server.server_port}/')
   page.wait_for_function("window.precisionTest && document.querySelector('#saveState').textContent.includes('No drawing saved yet')")
   print(page.evaluate('precisionTest()'))
   assert not errors,errors
