"""Undo restores the removed placement without changing Redo or edit history."""
import argparse
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

HOOK = """
window.repeatFixture = () => {
  state.snap = state.gridSnap = false;
  state.shapes = [];
  commit({type:'triangle', points:[{x:-40,y:20},{x:40,y:20},{x:0,y:-40}], color:'#4263eb', width:1.5});
  startRepeatMode(state.shapes[0]);
};
window.repeatSample = () => ({
  source: state.shapes[0].points,
  ghost: state.repeatGhost?.points,
  angle: repeatAngle,
  inverted: repeatInverted,
  placed: state.shapes[1]?.points,
  count: state.shapes.length
});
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
  expect(page.locator('#saveState')).to_contain_text('Saved on this device')
  page.reload()
  page.locator('#undoBtn').tap()
  expect(page.locator('#pasteToolbar b')).to_have_text('Seed of Life preview')
  page.locator('#redoBtn').tap()
  expect(page.locator('#pasteToolbar')).to_be_hidden()
  page.locator('#undoBtn').tap()
  expect(page.locator('#pasteToolbar b')).to_have_text('Seed of Life preview')
  page.evaluate('repeatFixture()')
  before = page.evaluate('repeatSample()')
  page.get_by_role('button', name='Invert', exact=True).tap()
  inverted = page.evaluate('repeatSample()')
  assert inverted['inverted'] and inverted['count'] == 1
  assert inverted['ghost'][2]['y'] > inverted['ghost'][0]['y']
  angle = page.get_by_role('spinbutton', name='Repeat rotation in degrees')
  angle.fill('90')
  angle.press('Tab')
  rotated = page.evaluate('repeatSample()')
  assert rotated['angle'] == 90 and rotated['source'] == before['source']
  assert rotated['ghost'][2]['x'] < rotated['ghost'][0]['x']
  page.locator('#hideRepeatControls').tap()
  expect(page.locator('#repeatToolbar')).to_be_hidden()
  page.locator('#showPlacementControls').tap()
  expect(angle).to_have_value('90')
  assert page.evaluate('repeatSample()') == rotated
  page.locator('#repeatPreviewBtn').tap()
  assert page.evaluate('repeatSample()')['placed'] == rotated['ghost']
  page.locator('#undoBtn').tap()
  expect(angle).to_have_value('90')
  expect(page.locator('#repeatInvertBtn')).to_have_attribute('aria-pressed', 'true')
  assert page.evaluate('repeatSample()')['count'] == 1
  page.locator('#repeatDoneBtn').tap()
  page.locator('.starter-grid [data-template="seed"]').tap()
  page.locator('#pastePreviewBtn').tap()
  page.locator('#multiCopyBtn').tap()
  place = page.locator('#pastePreviewBtn').bounding_box()
  page.locator('#hidePasteControls').tap()
  expect(page.locator('#pasteToolbar')).to_be_hidden()
  page.touchscreen.tap(place['x'] + place['width']/2, place['y'] + place['height']/2)
  expect(page.locator('#pasteCount')).to_have_text('1 placed')
  page.locator('#showPlacementControls').tap()
  expect(page.locator('#pasteToolbar')).to_be_visible()
  if not args.webkit:
   board = page.locator('#drawingCanvas').bounding_box()
   x, y = board['x'] + board['width']/2, board['y'] + board['height']/2
   touch = page.context.new_cdp_session(page)
   touch.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   touch.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':x+50,'y':y+40}]})
   expect(page.locator('#placementPreview')).to_be_visible()
   expect(page.locator('#pasteToolbar')).to_be_hidden()
   touch.send('Input.dispatchTouchEvent', {'type':'touchCancel','touchPoints':[]})
   expect(page.locator('#pasteToolbar')).to_be_visible()
  assert not errors,errors
  browser.close()
