"""Check actual imported snapshot paths, units, and both edits through reopen.

Pass --cymatica to generate both files via Cymatica's browser download UI.
Without it, the same assertions use small deterministic contract fixtures.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

HOOK = """
window.bridgeTest = {
  state: () => structuredClone({shapes:state.shapes,layers:state.layers}),
  select: id => { setTool('select'); state.selected=state.shapes.findIndex(s=>s.id===id); state.copyPanelOpen=true; draw(); }
};
"""

def serve(root):
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
    Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_port}/'

def fixture(hz):
    plate = dict(materialKey='aluminum', boundary='center', width=.3, height=.2,
                 thickness=.0016, driverX=.5, driverY=.5, quality=14)
    h = plate['height'] / plate['width'] / 2
    geometry = dict(unit='mm', width=50.8, paths=[
        dict(closed=True, points=[[-.5,-h],[.5,-h],[.5,h],[-.5,h]]),
        dict(closed=False, points=[[-.5,-.1],[0,.2 if hz == 440 else -.2],[.5,.1]])])
    return dict(format='cymatica',version=2,type='plate',hz=hz,plate=plate,geometry=geometry)

def real_files(browser, path):
    server,url=serve(path)
    with server:
        p=browser.new_page(viewport={'width':1180,'height':820}, accept_downloads=True)
        p.route('https://**/*',lambda r:r.abort())
        p.set_default_timeout(6000)
        p.goto(url,wait_until='domcontentloaded')
        p.locator('.mode[data-mode=plate]').click()
        p.locator('#plate-lab summary').click()
        p.locator('#plate-height').fill('200')
        files=[]
        for freq in (440, 528):
            p.locator('#tone-frequency').fill(str(freq))
            p.locator('#tone-frequency').dispatch_event('change')
            with p.expect_download() as result:
                p.locator('#export-geometry').click()
            data=json.loads(result.value.path().read_text())
            assert data['version']==2 and data['geometry']['width']==50.8
            assert data['plate']['height']==.2 and data['hz']==freq
            assert len(data['geometry']['paths'])>1
            files.append(data)
        p.close()
    assert files[0]['geometry']['paths'][1:] != files[1]['geometry']['paths'][1:]
    return files

def check(browser,url,script,files):
    errors=[]
    def open_blank():
        page=browser.new_page(viewport={'width':1180,'height':820}, has_touch=True,
                              service_workers='block', accept_downloads=True)
        page.route('**/app.js?*',lambda r:r.fulfill(content_type='text/javascript',body=script))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
        page.set_default_timeout(6000)
        page.goto(url,wait_until='domcontentloaded')
        expect(page.locator('#saveState')).to_have_attribute('data-health', 'empty')
        assert not page.evaluate('bridgeTest.state().shapes')
        return page
    p=open_blank()
    def state():return p.evaluate('bridgeTest.state()')
    def load(data):
        p.locator('#importInput').set_input_files({'name':'test.cymatica','mimeType':'application/json',
                                                'buffer':json.dumps(data).encode()})
        expect(p.locator('#cymaticsDialog')).to_be_visible()
    def imports(hz):
        st=state()
        layers=[l for l in st['layers'] if l.get('cymatica',{}).get('hz')==hz]
        assert len(layers)==1
        layer=layers[0]
        assert not layer.get('locked') and layer['cymatica']['geometrySnapshot']['version']==2
        assert layer['cymatica']['geometrySnapshot']['sourceWidthMm']==50.8
        return [s for s in st['shapes'] if s['layerId']==layer['id']]
    def save_and_reopen(hz, point):
        expect(p.locator('#saveState')).to_contain_text('Saved on this device')
        p.reload()
        expect(p.locator('#saveState')).not_to_contain_text('Opening drawing')
        assert next(s for s in imports(hz) if s['id']==point[0])['points'][0] == point[1]
    def place(data):
        load(data)
        expect(p.locator('#cymaticsUnit')).to_have_value('mm')
        expect(p.locator('#cymaticsSize')).to_have_value('50.8')
        expect(p.locator('#cymaticFrequency')).to_have_attribute('readonly','')
        expect(p.locator('#replaceCymaticsLayer')).to_be_hidden()
        p.locator('#generateCymaticBtn').click()
        p.locator('#pastePreviewBtn').click()
        shapes=imports(data['hz'])
        expected=data['geometry']['paths']
        assert len(shapes)==len(expected)
        frame=shapes[0]['points']
        # 96 world units per inch. Compare every path in file order, relative to the frame.
        assert abs(((frame[1]['x']-frame[0]['x']) / 96 * 25.4)-50.8)<1e-6
        for shape, encoded in zip(shapes,expected):
            assert shape['closed']==encoded['closed'] and len(shape['points'])==len(encoded['points'])
            for q, (x,y) in zip(shape['points'],encoded['points']):
                assert abs(q['x']-frame[0]['x']-192*(x+.5))<1e-5
                assert abs(q['y']-frame[0]['y']-192*(y-expected[0]['points'][0][1]))<1e-5
        return shapes
    invalid=fixture(440)
    invalid['geometry']['paths'][1]['points'][0][0]=5
    load(invalid)
    expect(p.locator('#cymaticsStatus')).to_contain_text('Could not read')
    expect(p.locator('#generateCymaticBtn')).to_be_disabled()
    p.keyboard.press('Escape')
    expect(p.locator('#cymaticsDialog')).to_be_hidden()
    expect(p.locator('#importBtn')).to_be_focused()
    legacy=fixture(440); legacy['version']=1;del legacy['geometry']
    load(legacy)
    expect(p.locator('#cymaticsSize')).to_have_value('300')
    expect(p.locator('#generateCymaticBtn')).to_be_enabled()
    p.keyboard.press('Escape')
    assert not state()['shapes']
    first=place(files[0])
    def edit_node(shape, shift):
        p.evaluate('id=>bridgeTest.select(id)',shape['id'])
        p.locator('#selectionMore summary').click()
        p.locator('#editNodes').click()
        y=p.locator('#nodeY')
        y.fill(str(float(y.input_value())+shift))
        p.locator('#nodeForm button[type=submit]').click()
        return next(s for s in imports(440) if s['id']==shape['id'])['points'][0]

    touched=first[1]
    edited=edit_node(touched,.125)
    assert edited!=touched['points'][0]
    save_and_reopen(440,(touched['id'],edited))
    prior=imports(440)
    other=place(files[1])
    assert other[0]['layerId']!=prior[0]['layerId'] and imports(440)==prior
    save_and_reopen(440,(touched['id'],edited))
    assert imports(440)==prior and imports(528)==other

    # Open the downloaded file in a fresh browser context. It cannot fall
    # back to the first context's local project/gallery or recovery copy.
    p.locator('#exportBtn').click()
    with p.expect_download() as pending:
        p.locator('[data-export="project"]').click()
    download=pending.value
    name=download.suggested_filename
    assert name.endswith('.formasacra'), name
    exported=download.path().read_bytes()
    p.close()
    p=open_blank()
    p.locator('#importInput').set_input_files({'name':name,'mimeType':'application/json','buffer':exported})
    p.wait_for_function('n=>bridgeTest.state().shapes.length===n',arg=len(prior)+len(other))
    assert imports(440)==prior and imports(528)==other
    reopened=next(s for s in imports(440) if s['id']==touched['id'])
    assert reopened['points'][0]==edited
    changed=edit_node(reopened,-.25)
    assert changed!=edited and imports(528)==other and not errors,errors
    p.close()

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('--chromium')
    arg.add_argument('--cymatica',type=Path)
    options=arg.parse_args()
    root=Path(__file__).resolve().parents[1]
    script=(root/'app.js').read_text().replace('  initializeStudio();',HOOK+'  initializeStudio();')
    server,url=serve(root)
    with server,sync_playwright() as p:
        browser=p.chromium.launch(executable_path=options.chromium)
        files=real_files(browser,options.cymatica) if options.cymatica else [fixture(440),fixture(528)]
        check(browser,url,script,files)
    print('Cymatica file paths, 50.8 mm scale, legacy/corrupt inputs, node editing, autosave, and fresh-context editable project round trip passed.')
