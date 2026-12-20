"""Undo restores the removed placement without changing Redo or edit history."""
import argparse
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

HOOK = """
window.undoChoiceTest=()=>{
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const circle=(x,y,r=40)=>({type:'circle',c:{x,y},r,color:'#4263eb',width:1.5});
 state.snap=state.gridSnap=false;
 const polygon={type:'polygon',c:{x:100,y:30},r:51,sides:5,angle:.42,color:'#4263eb',width:1};
 const fixtures=[circle(100,30),polygon,
   {type:'triangle',points:[{x:30,y:20},{x:71,y:60},{x:12,y:43}],color:'#4263eb',width:1},
   {type:'rectangle',a:{x:15,y:20},b:{x:70,y:45},rotation:.7,color:'#4263eb',width:1},
   {type:'line',a:{x:20,y:40},b:{x:80,y:75},color:'#4263eb',width:1}];
 const base=state.shapes.length;
 for(const shape of fixtures){
   setTool('select'); commit(JSON.parse(JSON.stringify(shape)));
   undo();
   assert(state.shapes.length===base && state.tool==='paste','First shape retry '+shape.type);
   assert(state.pasteShapes[0].type===shape.type,'Wrong shape');
   assert(state.pasteShapes[0].r===shape.r,'Radius changed');
   assert(state.pasteShapes[0].angle===shape.angle,'Orientation changed');
   assert(state.pasteShapes[0].color===shape.color,'Color changed');
   const redoSize=state.redo.length;
   redo();assert(state.shapes.length===base+1,'Redo lost geometry');
   undo();assert(state.tool==='paste'&&state.redo.length===redoSize,'Redo/Undo lost retry');
   placeClipboard({x:250,y:100});
   assert(state.shapes.length===base+1 && !state.redo.length,'Replacement must clear Redo');
   undo();setTool('select');
 }
 state.shapes=[];state.undo=[];state.redo=[];
 for(const id of ['seed','vesica','metatron']){
   addTemplate(id);
   pasteAngle=37;pasteFlipped=true;orientPastePreview();
   const original=JSON.stringify(state.pasteShapes);
   placeClipboard({x:100,y:30});
   const count=state.shapes.length, links=state.links.length;
   setTool('select');undo();
   assert(state.pastePattern?.id===id,'Starter choice lost '+id);
   assert(pasteAngle===37&&pasteFlipped,'Starter orientation lost');
   assert(state.shapes.length===0,'Starter undo partial');
   const frame=state.redo.at(-1);
   // Exercise the real persisted history restore path.
   const history=projectHistory();
   loadProjectHistory({history,document:savedState()});
   redo();undo();
   assert(state.pastePattern?.id===id,'Restored history lost starter');
   placeClipboard({x:260,y:0});
   assert(state.shapes.length===count&&state.links.length===links,'Replacement links/count changed '+id);
   undo();setTool('select');
 }
 state.shapes=[];state.links=[];state.undo=[];state.redo=[];
 commit(circle(0,0));
 updateRepeatGhost({x:140,y:0});placeRepeatCopy();
 const sourceId=state.repeatSourceId;
 undo();assert(state.repeatMode&&state.repeatSourceId===sourceId,'Repeat source lost');
 assert(state.shapes.length===1,'Repeat undo');
 updateRepeatGhost({x:180,y:0});placeRepeatCopy();
 assert(state.shapes.length===2,'Repeat replacement');
 snapshot();state.shapes[0]={...state.shapes[0],r:50};
 setTool('select');undo();
 assert(state.tool==='select'&&!state.repeatMode,'Resize must not become placement');
 snapshot();state.shapes.pop();undo();
 assert(state.tool==='select','Erase undo must not become placement');
 state.clipboardShapes=[circle(-20,0,10),circle(20,0,10)];
 startPasteMode();
 pasteAngle=123;pasteFlipped=true;
 referenceBase={x:-20,y:0};orientPastePreview();
 placeClipboard({x:250,y:50});undo();
 assert(pasteAngle===123&&pasteFlipped&&referenceBase.x===-20,'Group transform/reference lost');
 assert(state.pasteShapes.length===2,'Copied group lost');
 state.shapes=[];state.links=[];state.undo=[];state.redo=[];setTool('select');draw();
 return 'First shapes, starters, links, persisted history, repeat source, group reference, Redo and non-placement edits passed';
};
"""
parser=argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--webkit',action='store_true')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
script=(root/'app.js').read_text().replace('  initializeStudio();',HOOK+'  initializeStudio();')
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  browser=p.webkit.launch() if args.webkit else p.chromium.launch(executable_path=args.chromium)
  page=browser.new_page(has_touch=True,service_workers='block')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/app.js?*',lambda r:r.fulfill(content_type='text/javascript',body=script))
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  page.wait_for_function("window.undoChoiceTest && document.querySelector('#saveState').textContent.includes('No drawing saved yet')")
  print(page.evaluate('undoChoiceTest()'))
  page.locator('.starter-grid [data-template="seed"]').tap()
  page.locator('#pastePreviewBtn').tap()
  expect(page.locator('#multiSelectionLabel')).to_have_text('7 shapes selected')
  page.locator('#undoBtn').tap()
  expect(page.locator('#pasteToolbar')).to_be_visible()
  expect(page.locator('#pasteToolbar b')).to_have_text('Seed of Life preview')
  board=page.locator('#drawingCanvas').bounding_box()
  page.touchscreen.tap(board['x']+board['width']/2+50,board['y']+board['height']/2)
  expect(page.locator('#multiSelectionLabel')).to_have_text('7 shapes selected')
  expect(page.locator('#saveState')).to_contain_text('Saved locally')
  page.reload()
  page.locator('#undoBtn').tap()
  expect(page.locator('#pasteToolbar b')).to_have_text('Seed of Life preview')
  page.locator('#redoBtn').tap()
  expect(page.locator('#pasteToolbar')).to_be_hidden()
  page.locator('#undoBtn').tap()
  expect(page.locator('#pasteToolbar b')).to_have_text('Seed of Life preview')
  assert not errors,errors
  browser.close()
