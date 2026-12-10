// Extract the unchanged application functions from the snapshot; stub only browser and persistence boundaries.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const source = readFileSync(join(__dirname, '../dist/app.js'), 'utf8');
const names = ['shapeSegments','segmentDistance','pointInTriangle','hitTest','nearestSegment','eraseWholeShape','aimTouchErase','eraseShapeSegment','pointerDown','pointerMove','pointerUp','projectPayload','validateProject','importProject'];
const definitions = names.map(name => {
  const re = new RegExp('^  (?:async )?function '+name+'\\(', 'm');
  const start = source.search(re);
  assert.ok(start >= 0, name+' exists');
  const end = source.indexOf('\n  }', start);
  assert.ok(end > start, name+' ends');
  return source.slice(start, end + 4);
}).join('\n');
const fixture = {
  shapes: [
    { id:'triangle',type:'triangle',points:[{x:0,y:0},{x:96,y:0},{x:48,y:Math.sqrt(3)*48}],layerId:'precision',width:1 },
    { id:'circle',type:'circle',c:{x:48,y:-17},r:42,layerId:'precision',width:1 },
  ],
  layers: [{id:'precision',name:'Precision',visible:true,locked:false}],
  gridUnit: 'in'
};
function setup(tool='eraser') {
  const state={...structuredClone(fixture),zoom:1,tool,selected:-1,undo:[],redo:[]};
  const counters={ snapshots:0, saves:0, draws:0, gallerySaves:0 };
  const coordinate={textContent:''}, saveStatus={lastChild:{textContent:''}}, importInput={value:''};
  const sandbox=vm.createContext({
    state, counters, coordinate, saveStatus, importInput,
    projectBusy:false, shapeEdit:null, canvas:{setPointerCapture(){},style:{}},
    screenToWorld:(x,y)=>({x,y}), drawingPoint:p=>p,
    touchPointers:new Map(), touchPlacementCandidate:null, touchLens:null,
    recentSnapChoice:null, snapChoice:null, pinchGesture:null, pinchFrame:0,
    touchDraftStarted:false, shapeRotation:null, zoomAnimation:0, zoomTarget:1,
    practiceSession:null, hitRuler:()=>null, selectedRotationGrip:()=>null,
    dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),
    layerForShape:s=>state.layers.find(l=>l.id===s.layerId),
    shapeDescription:s=>s.id, ensureShapeId:s=>{s.id ||= 'trim-'+Math.random();},
    draw:()=>counters.draws++, scheduleSave:()=>counters.saves++, snapshot:()=>{counters.snapshots++;state.undo.push(JSON.stringify(state.shapes));},
    $:id=>({ '#coordinatePill':coordinate,'#saveState':saveStatus,'#importInput':importInput })[id],
    PROJECT_FORMAT:'synergy-project',PROJECT_VERSION:1,
    savedState:()=>({shapes:state.shapes,layers:state.layers,gridUnit:state.gridUnit}),
    saveGalleryProject:async()=>{counters.gallerySaves++;}, clearProjectInteraction:()=>{},
    activeProjectId:null, activeProjectName:null, projectId:()=> 'reopened',
    learning:{activeLessonId:null},saveLearning:()=>{},
    restoreDocument:(doc,preserve)=>{assert.equal(preserve,true);Object.assign(state,structuredClone(doc));},
    syncDocumentUI:()=>{},persistState:()=>{},console
  });
  vm.runInContext(definitions+';\nthis.testApi = {hitTest, pointerDown, pointerMove, pointerUp, projectPayload, importProject};',sandbox);
  return { ...sandbox.testApi,state,counters,coordinate,saveStatus,sandbox };
}
const touch=(type,x=48,y=-3,pointerId=1)=>({type,pointerType:'touch',pointerId,clientX:x,clientY:y});
const ids = state => state.shapes.map(s=>s.id);
test('straight triangle edge takes priority over a containing circle on touch',()=>{
  const s=setup();
  s.pointerDown(touch('pointerdown'));
  assert.deepEqual(ids(s.state),['triangle','circle']);
  assert.equal(s.counters.snapshots,0);
  assert.match(s.coordinate.textContent,/Lift to erase triangle/);
  s.pointerUp(touch('pointerup'));
  assert.deepEqual(ids(s.state),['circle']);
  assert.equal(s.counters.snapshots,1);
});
test('pointer cancel or starting pinch leaves both shapes and undo untouched',()=>{
  let s=setup();s.pointerDown(touch('pointerdown'));s.pointerUp(touch('pointercancel'));
  assert.deepEqual(ids(s.state),['triangle','circle']);
  assert.equal(s.counters.snapshots,0);
  s=setup();s.pointerDown(touch('pointerdown'));s.pointerDown(touch('pointerdown',80,20,2));
  s.pointerUp(touch('pointerup',48,-3,1));s.pointerUp(touch('pointerup',80,20,2));
  assert.deepEqual(ids(s.state),['triangle','circle']);
  assert.equal(s.counters.snapshots,0);
});
test('unpreviewed target on release is not erased',()=>{
  const s=setup();s.pointerDown(touch('pointerdown'));s.pointerUp(touch('pointerup',48,-55));
  assert.deepEqual(ids(s.state),['triangle','circle']);
  assert.equal(s.counters.snapshots,0);
});
test('re-aiming updates the preview before committing its highlighted target',()=>{
  const s=setup();s.pointerDown(touch('pointerdown'));s.pointerMove(touch('pointermove',48,-55));
  assert.match(s.coordinate.textContent,/Lift to erase circle/);
  s.pointerUp(touch('pointerup',48,-55));
  assert.deepEqual(ids(s.state),['triangle']);
});
test('Trim previews without changing geometry and commits two retained edges on release',()=>{
  const s=setup('segment-eraser');s.pointerDown(touch('pointerdown'));
  assert.deepEqual(ids(s.state),['triangle','circle']);
  assert.match(s.coordinate.textContent,/Lift to trim/);
  s.pointerUp(touch('pointerup'));
  assert.equal(s.state.shapes.filter(x=>x.type==='line').length,2);
  assert.equal(s.state.shapes.some(x=>x.id==='circle'),true);
  assert.equal(s.counters.snapshots,1);
});
test('mouse erase stays immediate but uses edge priority',()=>{
  const s=setup();s.pointerDown({...touch('pointerdown'),pointerType:'mouse'});
  assert.deepEqual(ids(s.state),['circle']);
});
test('editable JSON file round-trip retains dimensions, layers, undo and redo',async()=>{
  const s=setup();s.pointerDown(touch('pointerdown'));s.pointerUp(touch('pointerup'));
  const afterEdit=structuredClone(s.state.shapes);
  const previous=JSON.parse(s.state.undo.pop()); s.state.redo.push(JSON.stringify(afterEdit)); s.state.shapes=previous;
  const encoded=JSON.stringify(s.projectPayload());
  s.state.shapes=[];s.state.layers=[];s.state.undo=[];s.state.redo=[];
  await s.importProject({name:'test.formasacra',size:encoded.length,text:async()=>encoded});
  assert.deepEqual(s.state.shapes,fixture.shapes);
  assert.deepEqual(s.state.layers,fixture.layers);
  assert.equal(s.state.gridUnit,'in');
  assert.deepEqual(JSON.parse(s.state.redo[0]),afterEdit);
  assert.equal(s.counters.gallerySaves,1);
  assert.equal(s.saveStatus.lastChild.textContent,' Project opened');
});
