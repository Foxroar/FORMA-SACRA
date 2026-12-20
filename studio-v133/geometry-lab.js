(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const PHI = (1 + Math.sqrt(5)) / 2;
  const GOLDEN_ANGLE = 360 / (PHI * PHI);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
  const unit = a => a.map(v => v / Math.hypot(...a));
  const edgeKey = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  const cyclic = ([x, y, z]) => [[x, y, z], [y, z, x], [z, x, y]];
  const seedPoints = radius => [[0, 0], ...Array.from({ length: 6 }, (_, i) => [
    radius * Math.cos(i * TAU / 6 - TAU / 4), radius * Math.sin(i * TAU / 6 - TAU / 4)
  ])];

  const box = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z])));
  const icosaVertices = [-1, 1].flatMap(a => [-1, 1].flatMap(b => cyclic([0, a, b * PHI])));
  const solids = {
    tetrahedron: { name: 'Tetrahedron', vertices: box.filter(v => v[0] * v[1] * v[2] === 1), element: 'fire' },
    cube: { name: 'Cube', vertices: box, element: 'earth' },
    octahedron: { name: 'Octahedron', vertices: cyclic([1, 0, 0]).concat(cyclic([-1, 0, 0])), element: 'air' },
    dodecahedron: { name: 'Dodecahedron', vertices: box.concat(
      [-1, 1].flatMap(a => [-1, 1].flatMap(b => cyclic([0, a * PHI, b / PHI])))
    ), element: null },
    icosahedron: { name: 'Icosahedron', vertices: icosaVertices, element: 'water' }
  };

  function mesh(key) {
    const { name, vertices, element } = solids[key];
    const planes = new Map();
    vertices.forEach((origin, i) => {
      for (let j = i + 1; j < vertices.length; j++) for (let k = j + 1; k < vertices.length; k++) {
        let normal = cross(sub(vertices[j], origin), sub(vertices[k], origin));
        if (Math.hypot(...normal) < 1e-9) continue;
        normal = unit(normal);
        const distances = vertices.map(point => dot(sub(point, origin), normal));
        if (distances.some(v => v > 1e-8) && distances.some(v => v < -1e-8)) continue;
        if (dot(origin, normal) < 0) normal = normal.map(v => -v);
        const onPlane = distances.flatMap((d, index) => Math.abs(d) <= 1e-8 ? [index] : []);
        const center = origin.map((_, axis) => onPlane.reduce((sum, index) => sum + vertices[index][axis], 0) / onPlane.length);
        const u = unit(sub(origin, center)), v = cross(normal, u);
        const angle = index => Math.atan2(dot(sub(vertices[index], center), v), dot(sub(vertices[index], center), u));
        planes.set(onPlane.join(','), { normal, corners: onPlane.slice().sort((a, b) => angle(a) - angle(b)) });
      }
    });
    const faces = [...planes.values()];
    const edges = new Map();
    faces.forEach(({ corners }, face) => corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length], id = edgeKey(a, b);
      if (!edges.has(id)) edges.set(id, []);
      edges.get(id).push({ face, a, b });
    }));
    return { name, vertices, faces, edges, element };
  }

  function overlaps(first, second) {
    // Separating axis theorem for convex polygons. Contact along a fold
    // or at a vertex is allowed.
    return ![first, second].some(polygon => polygon.some((a, i) => {
      const [x, y] = sub(polygon[(i + 1) % polygon.length], a);
      const proj = point => dot(point, [-y, x]);
      const p = first.map(proj), q = second.map(proj);
      return Math.max(...p) <= Math.min(...q) + 1e-8 || Math.max(...q) <= Math.min(...p) + 1e-8;
    }));
  }

  function unfold(model) {
    const { vertices, faces, edges } = model;
    const attached = new Map(), folds = new Set();
    function flatten(face, a, b, origin, end) {
      const along = sub(vertices[b], vertices[a]);
      const u = unit(along), v = cross(faces[face].normal, u);
      const [ux, uy] = unit(sub(end, origin)), scale = 1 / Math.hypot(...along);
      return faces[face].corners.map(index => {
        const delta = sub(vertices[index], vertices[a]);
        const x = dot(delta, u) * scale, y = dot(delta, v) * scale;
        return [origin[0] + x * ux - y * uy, origin[1] + x * uy + y * ux];
      });
    }
    const [a, b] = faces[0].corners;
    attached.set(0, flatten(0, a, b, [0, 0], [1, 0]));
    function attachFace() {
      if (attached.size === faces.length) return true;
      for (const [id, pair] of edges) {
        const parent = pair.find(edge => attached.has(edge.face));
        const child = pair.find(edge => !attached.has(edge.face));
        if (!parent || !child) continue;
        const polygon = attached.get(parent.face), corners = faces[parent.face].corners;
        const points = flatten(child.face, child.a, child.b,
          polygon[corners.indexOf(child.a)], polygon[corners.indexOf(child.b)]);
        if ([...attached.values()].some(other => overlaps(points, other))) continue;
        attached.set(child.face, points); folds.add(id);
        if (attachFace()) return true;
        folds.delete(id); attached.delete(child.face);
      }
      return false;
    }
    if (!attachFace()) throw new Error('Unable to lay out this solid');
    const lines = [];
    let seam = 0;
    for (const [id, pair] of edges) {
      const fold = folds.has(id);
      if (!fold) seam++;
      for (const { face, a, b } of fold ? pair.slice(0, 1) : pair) {
        const polygon = attached.get(face), corners = faces[face].corners;
        const start = polygon[corners.indexOf(a)], end = polygon[corners.indexOf(b)];
        const center = polygon.reduce(([x, y], p) => [x + p[0] / polygon.length, y + p[1] / polygon.length], [0, 0]);
        const label = start.map((v, i) => .72 * (v + end[i]) / 2 + .28 * center[i]);
        lines.push({ start, end, fold, seam: fold ? null : seam, label });
      }
    }
    return { faces: [...attached.values()], lines, folds: folds.size };
  }

  const asPoint = ([x, y]) => ({ x, y });
  const path = (points, closed = false) => ({ type: 'path', points: points.map(asPoint), closed });
  const line = (start, end) => ({ type: 'line', a: asPoint(start), b: asPoint(end) });

  function natureShapes(mode, value) {
    if (mode === 'seeds') return Array.from({ length: 120 }, (_, i) => {
      const angle = i * value * TAU / 360, r = 11 * Math.sqrt(i);
      return { type: 'circle', c: { x: r * Math.cos(angle), y: r * Math.sin(angle) }, r: 2.7 };
    });
    if (mode === 'spiral') return [path(Array.from({ length: 321 }, (_, i) => {
      const t = i / 320, angle = -2 * TAU * (1 - t), r = 114 * value ** (-8 * (1 - t));
      return [r * Math.cos(angle), r * Math.sin(angle)];
    }))];
    return [path(Array.from({ length: 360 }, (_, i) => {
      const angle = i * TAU / 360, r = 78 + 29 * Math.cos(value * angle);
      return [r * Math.cos(angle), r * Math.sin(angle)];
    }), true)];
  }

  function projectShapes(kind, size) {
    if (kind === 'tile') {
      const grid = [-size, 0, size];
      return grid.flatMap(p => [line([p, -size], [p, size]), line([-size, p], [size, p])])
        .concat([-size / 2, size / 2].flatMap(x => [-size / 2, size / 2].map(y =>
          path([[x, y - size / 2], [x + size / 2, y], [x, y + size / 2], [x - size / 2, y]], true))));
    }
    if (kind === 'mosaic') {
      const step = size * Math.sqrt(3), edges = new Map();
      const centers = [[0, 0], ...Array.from({ length: 6 }, (_, i) =>
        [step * Math.cos(i * TAU / 6), step * Math.sin(i * TAU / 6)])];
      const keyPoint = p => p.map(v => Math.round(v / size * 1e8)).join(',');
      for (const [x, y] of centers) {
        const points = Array.from({ length: 6 }, (_, i) =>
          [x + size * Math.cos((i + .5) * TAU / 6), y + size * Math.sin((i + .5) * TAU / 6)]);
        points.forEach((a, i) => {
          const b = points[(i + 1) % 6], key = [keyPoint(a), keyPoint(b)].sort().join('/');
          edges.set(key, line(a, b));
        });
      }
      return [...edges.values()];
    }
    const circles = [-size, 0, size].flatMap(x => [-size / 2, size / 2].map(y =>
      ({ type: 'circle', c: { x, y }, r: size * .71 })));
    return [...circles, path([[-2 * size, -1.5 * size], [2 * size, -1.5 * size],
      [2 * size, 1.5 * size], [-2 * size, 1.5 * size]], true)];
  }

  window.GeometryLab = { GOLDEN_ANGLE, PHI, solids, mesh, unfold, overlaps, seedPoints, natureShapes, projectShapes };
})();

(() => {
  'use strict';
  const lab = window.GeometryLab;
  const signedArea = points => points.reduce((sum, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    return sum + x * v - y * u;
  }, 0);
  const extent = points => ({
    left: Math.min(...points.map(p => p[0])), right: Math.max(...points.map(p => p[0])),
    top: Math.min(...points.map(p => p[1])), bottom: Math.max(...points.map(p => p[1]))
  });

  function netSheet(net, edgeMm, paper) {
    const scale = edgeMm * 96 / 25.4, margin = 36, calibration = 96;
    const [paperWidth, paperHeight] = paper === 'a4'
      ? [297 * 96 / 25.4, 210 * 96 / 25.4] : [1056, 816];
    const all = net.faces.flat();
    const space = [paperWidth - 2 * margin, paperHeight - 2 * margin - 116];
    const variants = [p => p, ([x, y]) => [-y, x]];
    for (const turn of variants) {
      const bounds = extent(all.map(turn));
      const width = (bounds.right - bounds.left) * scale, height = (bounds.bottom - bounds.top) * scale;
      if (width > space[0] + 1e-8 || height > space[1] + 1e-8) continue;
      const toSheet = point => {
        const [x, y] = turn(point);
        return { x: (x - bounds.left) * scale + (paperWidth - width) / 2,
          y: (y - bounds.top) * scale + margin + (space[1] - height) / 2 };
      };
      const shapes = net.lines.map(edge => ({ type: 'line', a: toSheet(edge.start), b: toSheet(edge.end),
        color: edge.fold ? '#677180' : '#181322', width: 1, fold: edge.fold }));
      shapes.push({ type: 'rectangle', a: { x: margin, y: paperHeight - margin - calibration },
        b: { x: margin + calibration, y: paperHeight - margin }, color: '#181322', width: 1 });
      const labels = net.lines.filter(edge => !edge.fold).map(edge => ({
        ...toSheet(edge.label), text: String(edge.seam), size: 7, centered: true
      }));
      labels.push({ x: margin + calibration + 14, y: paperHeight - margin - 44,
        text: '1 inch calibration square. Print at Actual size (100%).', size: 10 });
      labels.push({ x: margin + calibration + 14, y: paperHeight - margin - 24,
        text: `Edge ${edgeMm} mm. Cut solid lines. Fold dashed lines. Tape matching numbers.`, size: 10 });
      return { shapes, labels, bounds: { minX: 0, minY: 0, width: paperWidth, height: paperHeight } };
    }
    return null;
  }
  lab.netSheet = netSheet;

  const markup = `
    <section data-lab-panel="projects" aria-labelledby="lab-project-title">
      <h3 id="lab-project-title">Make a measured object</h3>
      <div class="lab-projects">
        <article>
          <h4>Vesica stencil</h4>
          <p>Put the second center on the first circle’s rim. Use the mint locks to join both centers to one crossing. What do you notice about the triangle’s three sides?</p>
          <p>Keep your practice drawing, then open Print &amp; vector export and choose Actual size. Measure the artwork and the one-inch calibration square on paper.</p>
          <button type="button" data-lab-practice>Draw the Vesica and triangle</button>
          <button type="button" data-lab-print>Print my current drawing</button>
        </article>
        <article>
          <h4>Tile, mosaic and panel</h4>
          <label>Project <select id="labProject"><option value="tile">Diamond tile repeat</option><option value="mosaic">Hexagonal mosaic</option><option value="panel">Circle panel</option></select></label>
          <label>Design length <select id="labProjectSize"><option value="24">¼ in</option><option value="48" selected>½ in</option><option value="96">1 in</option><option value="192">2 in</option></select></label>
          <canvas id="labProjectView" width="480" height="280" role="img" aria-label="Measured project preview"></canvas>
          <p id="labProjectGuide"></p>
          <button type="button" data-lab-project-place>Place editable design</button>
        </article>
      </div>
    </section>
    <section data-lab-panel="solids" hidden aria-labelledby="lab-solid-title">
      <h3 id="lab-solid-title">Platonic solids and paper nets</h3>
      <div class="lab-fields">
        <label>Solid <select id="labSolid">${Object.entries(lab.solids).map(([key, solid]) => `<option value="${key}">${solid.name}</option>`).join('')}</select></label>
        <label>Model view <select id="labSolidView"><option value="solid">Rotatable solid</option><option value="net">Paper net</option></select></label>
      </div>
      <canvas id="labSolidCanvas" class="lab-rotate" width="600" height="360" role="img" aria-label="Rotatable model of the tetrahedron"></canvas>
      <div class="lab-fields" id="labRotation">
        <label>Turn <input id="labYaw" type="range" min="-180" max="180" value="-30"></label>
        <label>Tilt <input id="labPitch" type="range" min="-90" max="90" value="20"></label>
        <label>Highlight face <select id="labSolidFace"></select></label>
      </div>
      <p id="labSolidStats" class="lab-reading"></p>
      <details class="lab-corner">
        <summary>Predict a corner before folding</summary>
        <p>Can six equilateral triangles meet and form a raised corner? Make a prediction, then compare squares and pentagons.</p>
        <div class="lab-fields">
          <label>Face <select id="labCornerFace"><option value="3">Triangle</option><option value="4">Square</option><option value="5">Pentagon</option><option value="6">Hexagon</option></select></label>
          <label>Faces meeting <select id="labCornerCount"><option>3</option><option>4</option><option>5</option><option selected>6</option></select></label>
          <button type="button" id="labCheckCorner">Check the corner</button>
        </div>
        <p id="labCornerResult" class="lab-reading" role="status"></p>
        <details><summary>Why are there exactly five?</summary>
          <p>At least three faces must meet at a vertex. The angles must add up to less than 360°. Try three, four, or five triangles, three squares, and three pentagons. Each gives one of the five solids. Even three hexagons use the full 360°, and polygons with more sides have larger angles.</p>
        </details>
      </details>
      <p id="labSolidTradition"></p>
      <div class="lab-fields">
        <label>Printed edge <select id="labEdgeSize"><option>15</option><option selected>20</option><option>25</option><option>30</option><option>40</option><option>50</option><option>60</option></select> mm</label>
        <label>Paper <select id="labNetPaper"><option value="letter">US Letter</option><option value="a4">A4</option></select></label>
        <button type="button" id="labSaveNet">Save paper net PDF</button>
      </div>
      <p id="labNetFit" role="status"></p>
      <p>Print at Actual size. Check the calibration square, cut the solid lines, fold the dashed lines, and tape together the edges marked with the same number.</p>
      <p class="lab-sources"><a href="https://mathcs.clarku.edu/~djoyce/java/elements/bookXIII/bookXIII.html" target="_blank" rel="noopener">Euclid, Elements XIII</a><a href="https://www.gutenberg.org/ebooks/1572" target="_blank" rel="noopener">Plato, Timaeus</a></p>
    </section>
    <section data-lab-panel="nature" hidden aria-labelledby="lab-nature-title">
      <h3 id="lab-nature-title">Patterns in nature</h3>
      <label>Model <select id="labNature"><option value="seeds">Seed arrangement</option><option value="spiral">Logarithmic spiral</option><option value="symmetry">Radial symmetry</option></select></label>
      <canvas id="labNatureCanvas" width="520" height="340" role="img" aria-label="Seed arrangement model"></canvas>
      <label><span id="labNatureLabel"></span><input id="labNatureValue" type="range"><output id="labNatureReadout"></output></label>
      <div class="lab-fields">
        <button type="button" id="labNatureReference">Golden angle</button>
        <button type="button" id="labNatureCompare">Compare with 120°</button>
        <button type="button" id="labNaturePlace">Place editable model</button>
      </div>
      <label id="labSpiralCompareRow" hidden><input type="checkbox" id="labSpiralCompare"> Overlay Fibonacci squares and arcs</label>
      <p id="labNatureGuide"></p>
      <p id="labSpiralLegend" hidden>Dashed squares are the guides. The gold curve uses quarter circles with radii 1, 1, 2, 3, 5, and 8. The mint curve grows continuously. The curves share an outer endpoint so you can compare their paths inward.</p>
      <p class="lab-sources"><a href="https://doi.org/10.1098/rsos.160091" target="_blank" rel="noopener">Sunflower spiral counts in observed plants</a></p>
    </section>
    <section data-lab-panel="music" hidden aria-labelledby="lab-music-title">
      <h3 id="lab-music-title">Music and proportion</h3>
      <label>Frequency ratio <select id="labInterval">
        <option value="unison">Unison · 1:1</option><option value="octave">Octave · 2:1</option>
        <option value="fifth">Perfect fifth · 3:2</option><option value="fourth">Perfect fourth · 4:3</option>
      </select></label>
      <label>Diagram <select id="labMusicView"><option value="waves">Wave cycles</option><option value="strings">String lengths</option></select></label>
      <canvas id="labMusicCanvas" width="540" height="230" role="img" aria-label="Comparison of vibrating string lengths"></canvas>
      <p id="labMusicReadout" class="lab-reading"></p>
      <p id="labWaveGuide">Count the cycles across the same time window, then listen to both notes.</p>
      <p id="labStringGuide" hidden>For ideal strings with equal tension and mass per length, halving the vibrating length doubles the frequency. Try the 12th fret on a guitar, then compare the other length ratios.</p>
      <p>These are just-intonation ratios. Equal-tempered fifths and fourths differ slightly from them.</p>
      <div class="lab-fields"><button type="button" id="labPlayInterval">Hear both notes</button><button type="button" id="labStopInterval" disabled>Stop sound</button></div>
      <p id="labAudioStatus" role="status"></p>
      <p class="lab-sources"><a href="https://newt.phys.unsw.edu.au/jw/strings.html" target="_blank" rel="noopener">UNSW Music Acoustics · Strings</a></p>
    </section>
    <section data-lab-panel="creation" hidden aria-labelledby="lab-creation-title">
      <h3 id="lab-creation-title">Seven circles and creation symbolism</h3>
      <canvas id="labSeedCanvas" width="520" height="340" role="img" aria-label="Seed of Life construction"></canvas>
      <div class="lab-fields">
        <button type="button" id="labSeedPrev">Previous circle</button>
        <label>Circles <input id="labSeedStep" type="range" min="1" max="7" value="1"></label>
        <button type="button" id="labSeedNext">Next circle</button>
      </div>
      <p id="labSeedRule" class="lab-reading" aria-live="polite"></p>
      <p>Keep the compass opening fixed. After placing the first outer circle, look for its crossing with the central circle to find the next center.</p>
      <button type="button" data-lab-seed-practice>Draw it yourself</button>
      <details><summary>Creation symbolism</summary>
        <p>In the Spirit Science film, a first circle represents unity. Each move of its center becomes a new act of creation. Genesis describes six days of creation and a seventh day of rest. The film reads the growing rosette alongside that story.</p>
        <p>What changes as the pattern grows? What stays the same?</p>
      </details>
      <p class="lab-sources"><a href="https://www.biblegateway.com/passage/?search=Genesis%201%3A1-2%3A3" target="_blank" rel="noopener">Genesis 1:1–2:3</a><a href="https://www.youtube.com/watch?v=FSmdSw9eEIA&amp;t=605s" target="_blank" rel="noopener">Spirit Science film</a><a href="https://www.youtube.com/watch?v=KStDRQcV-Nc" target="_blank" rel="noopener">Universal SG video</a></p>
    </section>
  `;

  function surface(canvas, bounds, padding = 25) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#100d18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const zoom = Math.min((canvas.width - padding * 2) / Math.max(1e-6, bounds.right - bounds.left),
      (canvas.height - padding * 2) / Math.max(1e-6, bounds.bottom - bounds.top));
    const point = ([x, y]) => [canvas.width / 2 + (x - (bounds.left + bounds.right) / 2) * zoom,
      canvas.height / 2 + (y - (bounds.top + bounds.bottom) / 2) * zoom];
    return { ctx, point, zoom };
  }

  function trace(ctx, points, closed) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (closed) ctx.closePath();
  }

  function drawShapes(canvas, shapes, guides = [], comparison = []) {
    const points = [...shapes, ...guides, ...comparison].flatMap(shape => {
      if (shape.type === 'circle') {
        const { x, y } = shape.c;
        return [[x - shape.r, y - shape.r], [x + shape.r, y + shape.r]];
      }
      return (shape.points || [shape.a, shape.b]).map(p => [p.x, p.y]);
    });
    const { ctx, point, zoom } = surface(canvas, extent(points));
    for (const [group, color, dash] of [
      [guides, '#9587ae', [4, 5]], [shapes, '#a9efdb', []], [comparison, '#f3cf98', []]
    ]) {
      ctx.strokeStyle = color;
      ctx.setLineDash(dash);
      ctx.lineWidth = dash.length ? 1 : 2;
      for (const shape of group) {
        if (shape.type === 'circle') {
          ctx.beginPath(); ctx.arc(...point([shape.c.x, shape.c.y]), shape.r * zoom, 0, Math.PI * 2);
        } else trace(ctx, (shape.points || [shape.a, shape.b]).map(p => point([p.x, p.y])), shape.closed);
        ctx.stroke();
      }
    }
  }

  window.mountGeometryLab = (dialog, actions) => {
    const $ = selector => dialog.querySelector(selector);
    const tabs = [...dialog.querySelectorAll('[data-lab-tab]')];
    $('#geometryLabContent').innerHTML = markup;
    const panels = [...dialog.querySelectorAll('[data-lab-panel]')];
    const titles = {
      tile: 'Diamond tile repeat', mosaic: 'Hexagonal mosaic', panel: 'Circle panel'
    };
    const projectGuide = {
      tile: 'The design length is a square’s side. Measure two adjacent edges and check the 90° corner. The diamond touches the midpoint of each edge. Repeat the square to extend the pattern.',
      mosaic: 'The design length is the hexagon edge. Three 120° corners meet at a junction. Check that adjacent tiles share a single line before continuing the mosaic.',
      panel: 'The design length is the horizontal center spacing. The frame is four lengths wide and three tall. Measure the frame before using the pattern as a panel layout.'
    };
    const format = value => Number(value.toFixed(3));
    function project() { return lab.projectShapes($('#labProject').value, Number($('#labProjectSize').value)); }
    function showProject() {
      drawShapes($('#labProjectView'), project());
      $('#labProjectGuide').textContent = projectGuide[$('#labProject').value];
    }

    let model, net;
    function showSolid() {
      model = lab.mesh($('#labSolid').value);
      net = lab.unfold(model);
      const pick = $('#labSolidFace');
      pick.replaceChildren(new Option('All faces', '-1'), ...model.faces.map((_, i) => new Option(`Face ${i + 1}`, i)));
      showModel();
      updateSheet();
    }
    function showModel() {
      const canvas = $('#labSolidCanvas'), isNet = $('#labSolidView').value === 'net';
      $('#labRotation').hidden = isNet;
      canvas.classList.toggle('lab-rotate', !isNet);
      canvas.setAttribute('aria-label', `${model.name} ${isNet ? 'paper net' : 'rotatable model'}`);
      const corners = model.faces[0].corners.length, cornersAtVertex = model.faces.filter(face => face.corners.includes(0)).length;
      const sum = cornersAtVertex * (180 - 360 / corners);
      $('#labSolidStats').textContent = `${model.vertices.length} vertices · ${model.edges.size} edges · ${model.faces.length} faces · ${cornersAtVertex} face angles total ${sum}° at each vertex`;
      $('#labSolidTradition').textContent = model.element
        ? `In the Timaeus, Plato associated the ${model.name.toLowerCase()} with ${model.element}.`
        : 'Plato describes a fifth construction used for the whole cosmos. This passage is commonly associated with the dodecahedron.';
      if (isNet) {
        const { ctx, point } = surface(canvas, extent(net.faces.flat()));
        for (const face of net.faces) { trace(ctx, face.map(point), true); ctx.fillStyle = '#28223b'; ctx.fill(); }
        ctx.font = '14px system-ui';
        ctx.textAlign = 'center';
        for (const edge of net.lines) {
          trace(ctx, [point(edge.start), point(edge.end)]);
          ctx.strokeStyle = edge.fold ? '#aea1ca' : '#a9efdb'; ctx.lineWidth = 2;
          ctx.setLineDash(edge.fold ? [5, 4] : []); ctx.stroke();
          if (edge.seam) { ctx.fillStyle = '#f3d6a6'; ctx.fillText(edge.seam, ...point(edge.label)); }
        }
        ctx.setLineDash([]);
        return;
      }
      const yaw = Number($('#labYaw').value) * Math.PI / 180, pitch = Number($('#labPitch').value) * Math.PI / 180;
      const transformed = model.vertices.map(([x, y, z]) => {
        const u = x * Math.cos(yaw) - z * Math.sin(yaw), w = x * Math.sin(yaw) + z * Math.cos(yaw);
        return [u, y * Math.cos(pitch) - w * Math.sin(pitch), y * Math.sin(pitch) + w * Math.cos(pitch)];
      });
      const projected = transformed.map(([x, y]) => [x, -y]);
      const r = Math.max(...model.vertices.map(p => Math.hypot(...p)));
      const { ctx, point } = surface(canvas, { left: -r, top: -r, right: r, bottom: r });
      const highlighted = Number($('#labSolidFace').value);
      model.faces.map(({ corners }, index) => ({
        index, points: corners.map(i => projected[i]),
        depth: corners.reduce((sum, i) => sum + transformed[i][2], 0) / corners.length
      })).sort((a, b) => a.depth - b.depth).forEach(face => {
        if (signedArea(face.points) >= 0) return;
        const color = face.index === highlighted ? '#9d753b' : `hsl(172 27% ${32 + face.depth / r * 24}%)`;
        trace(ctx, face.points.map(point), true);
        ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#beffe9'; ctx.stroke();
      });
    }
    const solidCanvas = $('#labSolidCanvas');
    let grab;
    solidCanvas.addEventListener('pointerdown', event => {
      if ($('#labSolidView').value !== 'solid') return;
      grab = [event.pointerId, event.clientX, event.clientY, Number($('#labYaw').value), Number($('#labPitch').value)];
      solidCanvas.setPointerCapture(event.pointerId);
    });
    solidCanvas.addEventListener('pointermove', event => {
      if (!grab || event.pointerId !== grab[0]) return;
      $('#labYaw').value = ((grab[3] + (event.clientX - grab[1]) * .9 + 180) % 360 + 360) % 360 - 180;
      $('#labPitch').value = Math.max(-90, Math.min(90, grab[4] + (event.clientY - grab[2]) * .9));
      showModel();
    });
    solidCanvas.addEventListener('lostpointercapture', () => { grab = null; });

    let sheet;
    function updateSheet() {
      const size = Number($('#labEdgeSize').value);
      sheet = netSheet(net, size, $('#labNetPaper').value);
      $('#labSaveNet').disabled = !sheet;
      $('#labNetFit').textContent = sheet ? `The ${size} mm net fits on one landscape sheet.` :
        'This net exceeds the printable area. Choose a smaller edge or a different page size.';
    }

    const modes = {
      seeds: { label: 'Divergence angle', pick: [90, 180, .0001, lab.GOLDEN_ANGLE],
        reference: 'Golden angle', compare: 'Compare with 120°', other: 120, unit: '°',
        guide: 'Each new point turns by the same angle while radius grows with the square root of the point number. At 120°, points form three spokes. Try an angle near 137.508° and compare how the points fill the disk. Real sunflower heads vary.' },
      spiral: { label: 'Growth per quarter turn', pick: [1.02, 1.95, .0001, lab.PHI],
        reference: 'Golden ratio', compare: 'Compare with 1.2×', other: 1.2, unit: '×',
        guide: 'After each quarter turn the radius is multiplied by this value. The golden spiral uses φ. Other growth rates give logarithmic spirals with different spacing. Compare the rule with a shell by measuring several turns.' },
      symmetry: { label: 'Number of lobes', pick: [2, 12, 1, 5],
        reference: 'Fivefold model', compare: 'Compare with 6 lobes', other: 6, unit: '',
        guide: 'A turn of 360° divided by the lobe count repeats the shape. Compare fivefold and sixfold symmetry. In a plant or snow crystal the angles and lengths can vary around the ideal.' }
    };
    function nature() { return lab.natureShapes($('#labNature').value, Number($('#labNatureValue').value)); }
    function configureNature() {
      const mode = modes[$('#labNature').value], input = $('#labNatureValue');
      [input.min, input.max, input.step, input.value] = mode.pick;
      $('#labNatureLabel').textContent = mode.label;
      $('#labNatureGuide').textContent = mode.guide;
      $('#labNatureReference').textContent = mode.reference;
      $('#labNatureCompare').textContent = mode.compare;
      showNature();
    }
    function showNature() {
      const value = Number($('#labNatureValue').value);
      $('#labNatureReadout').textContent = format(value) + modes[$('#labNature').value].unit;
      const canvas = $('#labNatureCanvas'), mode = $('#labNature').value;
      const overlay = mode === 'spiral' && $('#labSpiralCompare').checked;
      $('#labSpiralCompareRow').hidden = mode !== 'spiral';
      $('#labSpiralLegend').hidden = !overlay;
      canvas.setAttribute('aria-label', overlay ? 'Logarithmic spiral overlaid with Fibonacci squares and arcs' :
        $('#labNature').selectedOptions[0].textContent);
      const shapes = nature();
      if (overlay) {
        const { squares, arcs } = actions.fibonacciOverlay();
        // The two constructions wind in the same direction in the comparison.
        const spiral = { ...shapes[0], points: shapes[0].points.map(({ x, y }) => ({ x, y: -y })) };
        drawShapes(canvas, [spiral], squares, arcs);
      } else drawShapes(canvas, shapes);
    }

    const intervals = { unison: [1, 1], octave: [2, 1], fifth: [3, 2], fourth: [4, 3] };
    let audioContext, notes = [], audioTimer;
    function stopTone(message = '') {
      clearTimeout(audioTimer);
      for (const oscillator of notes) { try { oscillator.stop(); } catch {} oscillator.disconnect(); }
      notes = [];
      $('#labStopInterval').disabled = true;
      $('#labAudioStatus').textContent = message;
    }
    function showMusic() {
      stopTone();
      const [n, d] = intervals[$('#labInterval').value];
      const waves = $('#labMusicView').value === 'waves';
      const canvas = $('#labMusicCanvas'), { ctx, point } = surface(canvas, { left: -20, right: 330, top: -50, bottom: 120 });
      $('#labWaveGuide').hidden = !waves;
      $('#labStringGuide').hidden = waves;
      canvas.setAttribute('aria-label', waves ? `Reference: ${d} cycles. Higher note: ${n} cycles in the same time window.` :
        'Comparison of vibrating string lengths');
      ctx.textAlign = 'left';
      ctx.font = '18px system-ui';
      [d, n].forEach((cycles, i) => {
        const y = i * 75, width = waves || !i ? 300 : 300 * d / n;
        ctx.fillStyle = '#eee5fb';
        const label = waves ? `${i ? 'Comparison' : 'Reference'} · ${cycles} ${cycles === 1 ? 'cycle' : 'cycles'}` :
          (i ? 'Comparison string' : 'Reference string');
        ctx.fillText(label, ...point([0, y - 23]));
        ctx.strokeStyle = '#756888';
        ctx.lineWidth = 1;
        trace(ctx, [point([0, y]), point([width, y])]); ctx.stroke();
        for (const x of [0, width]) {
          trace(ctx, [point([x, y - 16]), point([x, y + 16])]); ctx.stroke();
        }
        ctx.strokeStyle = i ? '#f3cf98' : '#a9efdb';
        ctx.lineWidth = 3;
        const points = waves ? Array.from({ length: 161 }, (_, index) => {
          const t = index / 160;
          return point([300 * t, y - 13 * Math.sin(t * cycles * Math.PI * 2)]);
        }) : [point([0, y]), point([width, y])];
        trace(ctx, points); ctx.stroke();
      });
      $('#labMusicReadout').textContent = `220 Hz and ${format(220 * n / d)} Hz · ${waves ?
        `same ${format(d * 1000 / 220)} ms window` : `length ratio 1:${format(d / n)}`}`;
    }
    let audioRequest = 0;
    async function playInterval() {
      const request = ++audioRequest;
      stopTone();
      const [n, d] = intervals[$('#labInterval').value];
      try {
        audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
        await audioContext.resume();
        if (request !== audioRequest || !dialog.open || $('[data-lab-panel="music"]').hidden) return;
        const start = audioContext.currentTime + .03;
        [220, 220 * n / d].forEach((frequency, index) => {
          const oscillator = audioContext.createOscillator(), volume = audioContext.createGain();
          const time = start + index * .65;
          oscillator.frequency.value = frequency;
          volume.gain.setValueAtTime(0, time);
          volume.gain.linearRampToValueAtTime(.08, time + .035);
          volume.gain.linearRampToValueAtTime(0, time + .5);
          oscillator.connect(volume); volume.connect(audioContext.destination);
          oscillator.onended = () => volume.disconnect();
          oscillator.start(time); oscillator.stop(time + .51);
          notes.push(oscillator);
        });
        $('#labStopInterval').disabled = false;
        $('#labAudioStatus').textContent = 'Playing the reference, then the comparison.';
        audioTimer = setTimeout(() => stopTone(), 1300);
      } catch { if (request === audioRequest) stopTone('Sound is unavailable on this device. You can still compare the ratios.'); }
    }

    function showSeed() {
      const count = Number($('#labSeedStep').value), radius = 50;
      const { ctx, point, zoom } = surface($('#labSeedCanvas'), { left: -100, top: -100, right: 100, bottom: 100 });
      lab.seedPoints(radius).slice(0, count).forEach((center, i) => {
        const [x, y] = point(center);
        ctx.beginPath(); ctx.arc(x, y, radius * zoom, 0, Math.PI * 2);
        ctx.strokeStyle = i === count - 1 ? '#f5d29c' : '#9fe8cf'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      });
      $('#labSeedPrev').disabled = count === 1;
      $('#labSeedNext').disabled = count === 7;
      $('#labSeedRule').textContent = count === 1 ? '1 of 7. Begin with one circle and keep its radius.' :
        count === 2 ? '2 of 7. Put the second center anywhere on the first circle’s rim.' :
        count === 7 ? '7 of 7. The six outer centers form a regular hexagon. Adjacent centers and the central radius are equally spaced.' :
          `${count} of 7. Place the next equal circle on the central rim, one radius from the previous outer center.`;
    }

    function selectTab(key) {
      ++audioRequest;
      stopTone();
      panels.forEach(panel => { panel.hidden = panel.dataset.labPanel !== key; });
      tabs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.labTab === key)));
      $('#geometryLabContent').scrollTop = 0;
    }
    tabs.forEach(button => { button.onclick = () => selectTab(button.dataset.labTab); });
    dialog.addEventListener('close', () => { ++audioRequest; stopTone(); });
    $('#labProject').onchange = $('#labProjectSize').onchange = showProject;
    $('[data-lab-practice]').onclick = () => actions.practice('vesica-piscis');
    $('[data-lab-print]').onclick = actions.print;
    $('[data-lab-project-place]').onclick = () => actions.place(project(), titles[$('#labProject').value]);
    $('#labCornerFace').onchange = $('#labCornerCount').onchange = () => { $('#labCornerResult').textContent = ''; };
    $('#labCheckCorner').onclick = () => {
      const angle = 180 - 360 / Number($('#labCornerFace').value), count = Number($('#labCornerCount').value);
      const sum = angle * count;
      $('#labCornerResult').textContent = `${count} × ${angle}° = ${sum}°. ${sum < 360 ?
        'There is room to fold a raised corner.' : sum === 360 ? 'The faces lie flat.' : 'The faces overlap.'}`;
    };
    $('#labSolid').onchange = showSolid;
    $('#labSolidView').onchange = $('#labSolidFace').onchange = showModel;
    $('#labYaw').oninput = $('#labPitch').oninput = showModel;
    $('#labEdgeSize').onchange = $('#labNetPaper').onchange = updateSheet;
    $('#labSaveNet').onclick = () => { if (sheet) actions.saveNet(sheet); };
    $('#labNature').onchange = configureNature;
    $('#labNatureValue').oninput = showNature;
    $('#labSpiralCompare').onchange = showNature;
    $('#labNatureReference').onclick = () => { $('#labNatureValue').value = modes[$('#labNature').value].pick[3]; showNature(); };
    $('#labNatureCompare').onclick = () => { $('#labNatureValue').value = modes[$('#labNature').value].other; showNature(); };
    $('#labNaturePlace').onclick = () => actions.place(nature(), $('#labNature').selectedOptions[0].textContent);
    $('#labInterval').onchange = $('#labMusicView').onchange = () => { ++audioRequest; showMusic(); };
    $('#labPlayInterval').onclick = playInterval;
    $('#labStopInterval').onclick = () => { ++audioRequest; stopTone(); };
    $('#labSeedStep').oninput = showSeed;
    $('#labSeedPrev').onclick = () => { $('#labSeedStep').stepDown(); showSeed(); };
    $('#labSeedNext').onclick = () => { $('#labSeedStep').stepUp(); showSeed(); };
    $('[data-lab-seed-practice]').onclick = () => actions.practice('seed-of-life');
    showProject(); showSolid(); configureNature(); showMusic(); showSeed(); selectTab('projects');
  };
})();
