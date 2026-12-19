"""Verify the Learn activities and the physical dimensions of printable nets."""
import argparse
import base64
import io
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from pypdf import PdfReader

parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--webkit', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.webkit.launch() if args.webkit else playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(viewport={'width': 1280, 'height': 846}, has_touch=True, service_workers='block')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script("window.saved = []; window.SynergyAndroid = {save: (name,data) => saved.push({name,data})};")
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        models = page.evaluate("""() => Object.keys(GeometryLab.solids).map(key => {
            const m=GeometryLab.mesh(key), net=GeometryLab.unfold(m);
            return {
                vertices:m.vertices.length, edges:m.edges.size, faces:m.faces.length, folds:net.folds,
                manifold:[...m.edges.values()].every(([a,b,...extra])=>b && !extra.length && a.a===b.b && a.b===b.a),
                uniform:net.lines.every(e=>Math.abs(Math.hypot(e.end[0]-e.start[0],e.end[1]-e.start[1])-1)<1e-8),
                overlaps:net.faces.some((face,i)=>net.faces.slice(i+1).some(other=>GeometryLab.overlaps(face,other))),
                seams:net.lines.filter(edge=>edge.seam).map(edge=>edge.seam)
            };
        })""")
        for model, (v, e, f) in zip(models, [(4, 6, 4), (8, 12, 6), (6, 12, 8), (20, 30, 12), (12, 30, 20)]):
            assert (model['vertices'], model['edges'], model['faces'], model['folds']) == (v, e, f, f-1)
            assert model['manifold'] and model['uniform'] and not model['overlaps']
            assert len(set(model['seams'])) == e - f + 1
            assert all(model['seams'].count(seam) == 2 for seam in set(model['seams']))

        page.locator('#learnBtn').tap()

        def lab():
            page.locator('#openGeometryLab').tap()
            expect(page.locator('#geometryLab')).to_be_visible()

        def tab(name):
            page.locator(f'[data-lab-tab="{name}"]').tap()

        lab()
        tab('solids')
        page.get_by_text('Predict a corner before folding', exact=True).tap()
        page.locator('#labCheckCorner').tap()
        expect(page.locator('#labCornerResult')).to_have_text('6 × 60° = 360°. The faces lie flat.')
        page.locator('#labCornerFace').select_option('5')
        page.locator('#labCornerCount').select_option('3')
        page.locator('#labCheckCorner').tap()
        expect(page.locator('#labCornerResult')).to_contain_text('324°')
        page.get_by_text('Predict a corner before folding', exact=True).tap()
        for key in ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron']:
            page.locator('#labSolid').select_option(key)
            page.locator('#labSolidView').select_option('solid')
            canvas = page.locator('#labSolidCanvas')
            before = canvas.evaluate('c => c.toDataURL()')
            page.locator('#labYaw').fill('40')
            assert canvas.evaluate('c => c.toDataURL()') != before
            page.locator('#labYaw').fill('-30')
            page.locator('#labSolidView').select_option('net')
            expect(page.locator('#labRotation')).to_be_hidden()
            page.locator('#labSaveNet').tap()
            page.wait_for_function('saved.length > 0')
            saved = page.evaluate('saved.shift()')
            assert saved['name'] == 'forma-sacra-paper-net.pdf'
            pdf = PdfReader(io.BytesIO(base64.b64decode(saved['data'])))
            sheet = pdf.pages[0]
            assert (float(sheet.mediabox.width), float(sheet.mediabox.height)) == (792, 612)
            assert 'Edge 20 mm' in sheet.extract_text()
            assert '1 inch calibration square' in sheet.extract_text()
            contents = sheet.get_contents()
            lengths = []
            for operands, operator in contents.operations:
                if operator == b'm':
                    previous = tuple(map(float, operands))
                elif operator == b'l':
                    point = tuple(map(float, operands))
                    lengths.append(math.dist(previous, point))
                    previous = point
            assert lengths and all(math.isclose(length, 72 if length > 60 else 20 * 72 / 25.4, abs_tol=2e-6)
                                   for length in lengths)
            assert any(operator == b'd' and list(operands[0]) == [4, 3] for operands, operator in contents.operations)
        page.locator('#labEdgeSize').select_option('60')
        expect(page.locator('#labSaveNet')).to_be_disabled()

        tab('nature')
        page.locator('#labNatureCompare').tap()
        expect(page.locator('#labNatureReadout')).to_have_text('120°')
        page.locator('#labNatureReference').tap()
        expect(page.locator('#labNatureReadout')).to_have_text('137.508°')
        page.locator('#labNature').select_option('spiral')
        expect(page.locator('#labNatureReadout')).to_have_text('1.618×')
        spiral = page.locator('#labNatureCanvas')
        before = spiral.evaluate('canvas => canvas.toDataURL()')
        page.locator('#labSpiralCompare').check()
        expect(page.locator('#labSpiralLegend')).to_be_visible()
        assert spiral.evaluate('canvas => canvas.toDataURL()') != before
        page.locator('#labSpiralCompare').uncheck()
        assert spiral.evaluate('canvas => canvas.toDataURL()') == before
        page.locator('#labNature').select_option('symmetry')
        page.locator('#labNatureCompare').tap()
        expect(page.locator('#labNatureReadout')).to_have_text('6')

        tab('music')
        page.locator('#labInterval').select_option('fifth')
        expect(page.locator('#labMusicReadout')).to_contain_text('330 Hz')
        expect(page.locator('#labMusicCanvas')).to_have_accessible_name(
            'Reference: 2 cycles. Higher note: 3 cycles in the same time window.')
        page.locator('#labMusicView').select_option('strings')
        expect(page.locator('#labMusicReadout')).to_contain_text('length ratio 1:0.667')
        page.locator('#labMusicView').select_option('waves')
        page.evaluate("""() => {
            const frequencies=[];
            window.tones=frequencies;
            window.AudioContext=class {
                resume(){return Promise.resolve()}
                destination={}; currentTime=0;
                createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}}
                createOscillator(){return {frequency:{set value(v){frequencies.push(v)}},connect(){},disconnect(){},start(){},stop(){}}}
            };
        }""")
        page.locator('#labPlayInterval').tap()
        page.wait_for_function('tones.length === 2')
        assert page.evaluate('tones') == [220, 330]
        page.locator('#labStopInterval').tap()

        tab('creation')
        for _ in range(6):
            page.locator('#labSeedNext').tap()
        expect(page.locator('#labSeedRule')).to_contain_text('7 of 7')
        expect(page.locator('#labSeedNext')).to_be_disabled()

        tab('projects')
        page.locator('#labProject').select_option('mosaic')
        page.locator('[data-lab-project-place]').tap()
        expect(page.locator('#pasteToolbar')).to_be_visible()
        page.locator('#pastePreviewBtn').tap()
        expect(page.locator('#multiSelectionLabel')).to_have_text('30 shapes selected')
        page.locator('#undoBtn').tap()
        expect(page.locator('#pasteToolbar')).to_be_visible()
        page.locator('#cancelPasteBtn').tap()
        page.locator('#learnBtn').tap()
        lab()
        page.locator('[data-lab-practice]').tap()
        expect(page.locator('#lessonCoach')).to_be_visible()
        expect(page.locator('#lessonCoachTitle')).to_have_text('Vesica Piscis')
        page.locator('#learnBtn').tap()
        lab()
        tab('creation')
        page.locator('[data-lab-seed-practice]').tap()
        expect(page.locator('#lessonCoachTitle')).to_have_text('Seed of Life')
        assert not errors, errors
        print('Five solid nets, calibrated bridge PDFs, nature, intervals, creation steps and editable project placement passed')
        browser.close()
