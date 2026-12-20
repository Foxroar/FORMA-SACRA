"""Exercise exports through the Android JavaScript API and inspect PDF dimensions.

This verifies the web side of the bridge. Android's native file picker still
needs a real device test.
"""
import argparse
import base64
import io
import json
import re
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

parser=argparse.ArgumentParser()
parser.add_argument("--chromium")
args=parser.parse_args()
root=Path(__file__).resolve().parents[2]
hook="""
window.androidFixture=()=>{
 state.shapes=[{id:'two-inch',type:'circle',c:{x:0,y:0},r:96,
    width:1,color:'#4263eb',layerId:state.activeLayerId}];
 state.snap=state.gridSnap=false;draw();
};
window.androidExport=async kind=>{
 window.exports.length=0;
 if(kind==='stencil'){openPrintPreview(true);$('#printDownloadBtn').click();}
 else if(kind==='library')$('#exportRefineLibrary').click();
 else exportDrawing(kind);
 await new Promise((resolve,reject)=>{
   let tries=0;const poll=()=>window.exports.length?resolve():++tries>300?reject(Error('Export timeout')):setTimeout(poll,10);poll();
 });
 return window.exports[0];
};
"""
script=(root/"studio-v133/app.js").read_text().replace("  initializeStudio();",hook+"  initializeStudio();")
with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"studio-v133"))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=args.chromium)
  page=browser.new_page(service_workers="block")
  page.add_init_script("window.exports=[];window.SynergyAndroid={save:(name,data)=>exports.push({name,data})};")
  page.route("**/app.js?*",lambda r:r.fulfill(content_type="text/javascript",body=script))
  page.goto(f"http://127.0.0.1:{server.server_port}/")
  page.wait_for_function("window.androidFixture && document.querySelector('#saveState').textContent.includes('No drawing saved yet')")
  page.evaluate("androidFixture()")
  for kind,name in [("pdf","forma-sacra.pdf"),("scale-test","forma-sacra-scale-test.pdf"),
                    ("svg","forma-sacra.svg"),("dxf","forma-sacra.dxf"),
                    ("project","drawing.formasacra"),("png","forma-sacra.png"),
                    ("stencil","forma-sacra-stencil.svg"),("library","forma-sacra-library.json")]:
   result=page.evaluate("androidExport",kind)
   assert result["name"]==name,result["name"]
   raw=base64.b64decode(result["data"])
   assert len(raw)>0
   if kind=="pdf":
    pdf=PdfReader(io.BytesIO(raw));assert len(pdf.pages)==1
    stream=pdf.pages[0].get_contents().get_data().decode()
    # A 2-inch circle has a 144-point span in the PDF. Check its actual
    # cubic path coordinates separately from the page's margins.
    pairs=[]
    for line in stream.splitlines():
     if line.endswith((" m"," c")):
      numbers=list(map(float,line.split()[:-1]));pairs.extend(zip(numbers[::2],numbers[1::2]))
    for axis in [0,1]:
     values=[point[axis] for point in pairs]
     assert abs(max(values)-min(values)-144)<1e-6,values
   elif kind=="scale-test":
    pdf=PdfReader(io.BytesIO(raw))
    stream=pdf.pages[0].get_contents().get_data().decode()
    assert "36 108 m" in stream and "108 108 l" in stream,stream
   elif kind=="project":assert json.loads(raw)["document"]["shapes"][0]["r"]==96
   elif kind=="stencil":assert b'width="96" height="96"' in raw
   elif kind=="png":assert raw[:8]==b"\x89PNG\r\n\x1a\n"
   elif kind=="library":assert json.loads(raw)["format"]=="forma-sacra-library"
  assert page.evaluate("navigator.serviceWorker.controller === null")
  print("Eight Android bridge formats, 2-inch PDF geometry and 1-inch calibration square passed")
  browser.close()
