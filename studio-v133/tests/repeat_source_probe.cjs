/* Source-level probe of the exact Repeat commit and geometry comparison.
 * Uses a synthetic drawing; no rendering, persistence, or browser claims.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(process.argv[2] || require('node:path').join(__dirname,'../app.js'),'utf8');
const block=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const code = [
  block('  function activeLayer()', '  function canvasWorldSize()'),
  block('  function repeatSource()', '  function suggestedRepeatPoint('),
  block('  function repeatPositionOccupied(', '  function suggestNextCircle('),
  block('  function placeRepeatCopy()', '  function duplicateSelected()')
].join('\n');
function ctx(mode,zoom=1){
  const source={id:'source',type:'circle',c:{x:0,y:0},r:48,layerId:'layer-1'};
  const ghost={...source,c:{x:48,y:0}};
  const state={shapes:[source],layers:[{id:'layer-1',visible:mode!=='hidden',locked:mode==='locked'}],
    selected:-1,repeatMode:true,repeatSourceId:'source',repeatGhost:ghost,repeatCount:0,phaseConflict:false,
    snapTargets:[],zoom,activeLayerId:'layer-1'};
  if(mode==='removed'){source.layerId='layer-2';state.layers=[{id:'layer-2',visible:true,locked:false}];}
  const c={state,isolatedIds:null,recentSnapChoice:null,snapChoice:null,repeatAim:null,repeatNotice:'',
    touchPlacementCandidate:null,canvasNotice:'', repeatAngle:0,repeatInverted:false,
    dist:(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),snapshot:()=>c.frames++,scheduleSave:()=>c.saves++,
    draw:()=>{},suggestNextCircle:()=>{},$:()=>({}),frames:0,saves:0};
  vm.createContext(c);vm.runInContext(code,c);return c;
}
let fail=0;
for(const mode of ['locked','hidden','removed','normal']){
  const c=ctx(mode);
  vm.runInContext('placeRepeatCopy()',c);
  const want=mode==='normal'?2:1;
  try{assert.equal(c.state.shapes.length,want);assert.equal(c.frames,want-1);assert.equal(c.saves,want-1);
    if(want===1)assert.equal(c.state.repeatGhost,null);
    console.log(mode, 'PASS',c.state.shapes.length,c.frames,c.saves);
  }catch(e){fail++;console.log(mode,'FAIL',c.state.shapes.length,c.frames,c.saves,e.message);}
}
for(const z of [.05,.1,1,4]){
  const c=ctx('normal',z);
  const result=vm.runInContext(`[sameRepeatPlacement(state.shapes[0],state.shapes[0]),sameRepeatPlacement(state.shapes[0],{...state.shapes[0],c:{x:2,y:0}})]`,c);
  if(!result[0]||result[1])fail++;
  console.log('zoom',z,'duplicate / distinct',...result);
}
if(fail)process.exitCode=1;
