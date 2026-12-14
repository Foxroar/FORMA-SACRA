(() => {
  'use strict';

  const tau = Math.PI * 2;
  const noise = value => Math.abs(Math.sin(value * 12.9898 + 78.233) * 43758.5453) % 1;
  const polar = (radius, angle) => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
  const circle = radius => ({ type: 'circle', c: { x: 0, y: 0 }, r: radius });
  const path = (points, closed = false) => ({ type: 'path', points, closed });
  const frequencyInRange = hz => Number.isFinite(hz) && hz >= 20 && hz <= 12000;

  // Stationary design and default aluminum plate equations from Cymatica Studio.
  // The standalone app also animates particles and blends between frequencies.
  function frequencySeal(hz) {
    if (!frequencyInRange(hz)) return null;
    const seed = Math.round(hz * 10);
    const pitch = Math.round(69 + 12 * Math.log2(hz / 440));
    const pitchClass = ((pitch % 12) + 12) % 12;
    const octave = Math.floor(pitch / 12) - 1;
    const first = noise(seed + pitch * 31), second = noise(seed + 97), third = noise(seed + 211);
    const petals = 5 + (pitchClass * 5 + octave * 3 + Math.floor(first * 7)) % 14;
    const detail = 3 + (pitchClass * 2 + Math.floor(second * 8)) % 10;
    const rings = 3 + (octave + Math.floor(second * 5)) % 5;
    const direction = third > .5 ? 1 : -1;
    const phase = second * tau;
    const shapes = [circle(.5), circle(.0135)];
    for (let ring = 1; ring <= rings; ring++) {
      shapes.push(circle(.5 * (.12 + ring / (rings + 1) * .39)));
    }
    for (let layer = 0; layer < 3; layer++) {
      const points = Array.from({ length: 360 }, (_, index) => {
        const angle = index * tau / 360;
        const petal = .17 * Math.cos(petals * angle + phase + layer * .16 * direction);
        const ripple = .025 * Math.cos(detail * angle - phase * .7);
        const radius = .5 * (1 - layer * .18) * (.69 + petal + ripple);
        return polar(radius, angle + direction * .035 * Math.sin(petals * angle + phase));
      });
      shapes.push(path(points, true));
    }
    return { shapes, petals, rings };
  }

  const squareBoundary = [{ x: -.5, y: -.5 }, { x: .5, y: -.5 }, { x: .5, y: .5 }, { x: -.5, y: .5 }];
  const plateMaterials = Object.freeze({
    aluminum: [68.3e9, 2710, .33], steel: [200e9, 7850, .29],
    brass: [100e9, 8530, .34], copper: [117e9, 8960, .34]
  });
  const boundaryFactors = Object.freeze({ center: .64, free: .64, simply: 1, clamped: 1.55 });
  const defaultPlate = Object.freeze({
    materialKey: 'aluminum', boundary: 'center', width: .3, height: .3,
    thickness: .0016, driverX: .5, driverY: .5, quality: 14
  });
  const modeCache = new WeakMap();

  function readTransfer(raw) {
    if (typeof raw !== 'string' || raw.length > 1024 * 1024) throw new Error('This Cymatica transfer is too large.');
    const source = JSON.parse(raw);
    if (source?.format !== 'cymatica' || ![1, 2].includes(source.version) || (source.version === 2 && source.type !== 'plate') ||
        !['seal', 'plate'].includes(source.type) || !frequencyInRange(source.hz)) {
      throw new Error('This Cymatica transfer format or frequency is unsupported.');
    }
    const recipe = { format: 'cymatica', version: 1, type: source.type, hz: source.hz };
    if (source.version === 1 && raw.length > 2048) throw new Error('This Cymatica recipe is too large.');
    if (source.type === 'seal') return recipe;
    const plate = source.plate;
    if (!plate || !Object.hasOwn(plateMaterials, plate.materialKey) || !Object.hasOwn(boundaryFactors, plate.boundary)) {
      throw new Error('The plate material or edge support is unsupported.');
    }
    const ranges = {
      width: [.15, .6], height: [.15, .6], thickness: [.0005, .005],
      driverX: [.05, .95], driverY: [.05, .95], quality: [5, 40]
    };
    recipe.plate = { materialKey: plate.materialKey, boundary: plate.boundary };
    for (const [parameter, [min, max]] of Object.entries(ranges)) {
      const value = plate[parameter];
      if (!Number.isFinite(value) || value < min || value > max) throw new Error('Invalid plate parameter: ' + parameter + '.');
      recipe.plate[parameter] = value;
    }
    if (source.version === 1) return recipe;
    const geometry = source.geometry, halfHeight = plate.height / plate.width / 2;
    if (!geometry || geometry.unit !== 'mm' || !Number.isFinite(geometry.width) || geometry.width < .01 ||
        geometry.width > 10000 || !Array.isArray(geometry.paths) || !geometry.paths.length || geometry.paths.length > 512) {
      throw new Error('Invalid Cymatica geometry.');
    }
    let count = 0;
    const shapes = geometry.paths.map(({ closed, points } = {}) => {
      if (typeof closed !== 'boolean' || !Array.isArray(points) || points.length < (closed ? 3 : 2) ||
          (count += points.length) > 24000) throw new Error('Invalid Cymatica contour.');
      return path(points.map(p => {
        if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite) ||
            Math.abs(p[0]) > .500001 || Math.abs(p[1]) > halfHeight + .000001) {
          throw new Error('Cymatica point is outside the plate.');
        }
        return { x:p[0], y:p[1] };
      }), closed);
    });
    // The first path is the physical frame; it defines the drawing's scale.
    const corners = [{x:-.5,y:-halfHeight},{x:.5,y:-halfHeight},{x:.5,y:halfHeight},{x:-.5,y:halfHeight}];
    if (!shapes[0].closed || shapes[0].points.length !== 4 || shapes[0].points.some((p,i)=>
      Math.hypot(p.x-corners[i].x,p.y-corners[i].y) > .000001)) throw new Error('Invalid Cymatica plate frame.');
    return {...recipe, version:2, geometry:{ widthMm:geometry.width, shapes }};
  }

  function plateModes(plate) {
    if (modeCache.has(plate)) return modeCache.get(plate);
    const [young, density, poisson] = plateMaterials[plate.materialKey];
    const { width, height, thickness, boundary } = plate;
    const rigidity = young * thickness ** 3 / (12 * (1 - poisson ** 2));
    const factor = Math.PI / 2 * Math.sqrt(rigidity / (density * thickness)) * boundaryFactors[boundary];
    const free = boundary === 'center' || boundary === 'free';
    const basis = free ? Math.cos : Math.sin;
    const modes = [];
    for (let m = 1; m <= 18; m++) for (let n = 1; n <= 18; n++) {
      const first = .45 + noise(m * 101 + n * 37) * .42;
      const second = (1 - first) * (noise(m * 59 + n * 83) > .5 ? 1 : -1);
      const magnitude = Math.max(.72, Math.hypot(first, 1 - first));
      const paired = m !== n && Math.abs(width - height) <= .0001;
      const basisField = (x, y) => {
        const u = (x + .5) * Math.PI, v = (y + .5) * Math.PI;
        const a = basis(m * u) * basis(n * v);
        return paired ? (first * a + second * basis(n * u) * basis(m * v)) / magnitude : a;
      };
      modes.push({ m, n, hz: factor * (m * m / width ** 2 + n * n / height ** 2), basisField });
    }
    modes.sort((first, second) => first.hz - second.hz);
    modeCache.set(plate, modes);
    return modes;
  }

  function plateResponse(hz, plate = defaultPlate) {
    if (!frequencyInRange(hz)) return null;
    const modes = plateModes(plate);
    const closest = modes.map(mode => ({ mode, detune: (hz - mode.hz) / mode.hz }))
      .sort((first, second) => Math.abs(first.detune) - Math.abs(second.detune));
    const { mode: primary, detune } = closest[0];
    const secondary = closest[1].mode;
    const seed = Math.round(hz * 10);
    const tertiary = closest[2 + Math.floor(noise(seed + 53) * 5)].mode;
    const driverX = plate.driverX - .5, driverY = plate.driverY - .5;
    const clamp = plate.boundary === 'clamped' ? Math.sin(plate.driverX * Math.PI) * Math.sin(plate.driverY * Math.PI) : 1;
    const coupling = .18 + .82 * Math.abs(primary.basisField(driverX, driverY) * clamp);
    const resonance = 1 / Math.sqrt(1 + (2 * plate.quality * detune) ** 2);
    const distance = 1 - Math.min(1, coupling * resonance);
    const secondaryWeight = (.06 + distance * (.22 + noise(seed + 17) * .2)) * (noise(seed + 29) > .5 ? 1 : -1);
    const tertiaryWeight = distance * (.1 + noise(seed + 91) * .18) * (noise(seed + 137) > .5 ? 1 : -1);
    const field = (x, y) => primary.basisField(x, y) + secondaryWeight * secondary.basisField(x, y) + tertiaryWeight * tertiary.basisField(x, y);
    return { m: primary.m, n: primary.n, hz: primary.hz, field };
  }

  function distanceToSegment(point, start, end) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length)) : 0;
    return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
  }

  function simplify(points) {
    const last = points.length - 1, keep = new Set([0, last]), pending = [[0, last]];
    while (pending.length) {
      const [start, end] = pending.pop();
      let distance = .0013, split = -1;
      for (let index = start + 1; index < end; index++) {
        const current = distanceToSegment(points[index], points[start], points[end]);
        if (current > distance) { distance = current; split = index; }
      }
      if (split < 0) continue;
      keep.add(split);
      pending.push([start, split], [split, end]);
    }
    return points.filter((point, index) => keep.has(index));
  }

  function zeroContours(field, cells = 128) {
    const width = cells + 1, sampleCount = width ** 2;
    const values = new Float64Array(sampleCount);
    const pointAt = index => ({ x: index % width / cells - .5, y: Math.floor(index / width) / cells - .5 });
    let hasPositive = false, hasNegative = false;
    for (let index = 0; index < sampleCount; index++) {
      const { x, y } = pointAt(index);
      const value = field(x, y);
      // Bias exact zeros consistently so a vertex shared by cells has one sign.
      values[index] = Math.abs(value) < 1e-12 ? 1e-12 : value;
      hasNegative ||= values[index] < 0;
      hasPositive ||= values[index] > 0;
    }
    if (!hasPositive || !hasNegative) return [];

    const nodes = new Map(), visited = new Set();
    function crossing(first, second) {
      if ((values[first] < 0) === (values[second] < 0)) return null;
      // Each physical grid edge gets one node regardless of which cell uses it.
      const key = first * 2 + Number(second - first === width);
      if (!nodes.has(key)) {
        const a = pointAt(first), b = pointAt(second);
        const t = values[first] / (values[first] - values[second]);
        nodes.set(key, { point: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, neighbors: [] });
      }
      return key;
    }
    function join(first, second) {
      nodes.get(first).neighbors.push(second);
      nodes.get(second).neighbors.push(first);
    }
    for (let row = 0; row < cells; row++) for (let column = 0; column < cells; column++) {
      const a = row * width + column, b = a + 1, d = a + width, c = d + 1;
      const edges = [crossing(a, b), crossing(b, c), crossing(d, c), crossing(a, d)];
      const active = edges.filter(key => key !== null);
      if (active.length === 2) {
        join(...active);
      } else if (active.length === 4) {
        // The bilinear determinant selects which pair surrounds each saddle.
        const determinant = values[a] * values[c] - values[b] * values[d];
        if (determinant > 0) {
          join(edges[0], edges[1]);
          join(edges[2], edges[3]);
        } else {
          join(edges[0], edges[3]);
          join(edges[1], edges[2]);
        }
      }
    }
    const openEnds = [...nodes.keys()].filter(key => nodes.get(key).neighbors.length === 1);
    const contours = [];
    for (const start of [...openEnds, ...nodes.keys()]) {
      if (visited.has(start)) continue;
      const points = [];
      let previous = null, key = start;
      while (key !== undefined && !visited.has(key)) {
        visited.add(key);
        const node = nodes.get(key);
        points.push(node.point);
        const next = node.neighbors.find(neighbor => neighbor !== previous);
        previous = key;
        key = next;
      }
      const closed = key === start;
      if (closed) points.push(points[0]);
      const simplified = simplify(points);
      if (closed) simplified.pop();
      const first = simplified[0], last = simplified.at(-1);
      if (closed && simplified.length >= 3 || !closed && first && last && Math.hypot(last.x - first.x, last.y - first.y) > .0013) {
        contours.push(path(simplified, closed));
      }
    }
    return contours;
  }

  function plateContours(hz, frame, plate = defaultPlate) {
    const response = plateResponse(hz, plate);
    if (!response) return null;
    // Supported edges are already represented by the frame. Sample their inside limit
    // so a zero-valued boundary does not generate a second perimeter.
    const inside = value => Math.max(-.5 + 1e-7, Math.min(.5 - 1e-7, value));
    const supported = ['simply', 'clamped'].includes(plate.boundary);
    const field = supported ? (x, y) => response.field(inside(x), inside(y)) : response.field;
    const contours = zeroContours(field);
    const shapes = (frame ? [...contours, path(squareBoundary, true)] : contours).map(shape => ({
      ...shape, points: shape.points.map(({ x, y }) => ({ x, y: y * plate.height / plate.width }))
    }));
    return { shapes, m: response.m, n: response.n, resonance: response.hz, contours: contours.length };
  }

  globalThis.FormaSacraCymatics = Object.freeze({ frequencySeal, plateResponse, plateContours, zeroContours, readTransfer, defaultPlate });
})();
