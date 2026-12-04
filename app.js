(() => {
  const canvas = document.getElementById('drawingCanvas');
  const stage = document.getElementById('stage');
  let ctx = canvas.getContext('2d');
  const STORAGE_KEY = 'electro-princess-sacred-guidance-v1';
  const RECOVERY_KEY = 'synergy-recovery-v1';
  const PROJECT_FORMAT = 'synergy-project';
  const PROJECT_VERSION = 1;
  const unitFactors = { units: 1, mm: 0.264583, cm: 0.0264583, in: 1 / 96 };
  const exactTools = ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon'];
  const state = {
    tool: 'select', grid: true, gridSnap: true, snap: true, gridType: 'square', gridValue: 1, gridUnit: 'in', gridSize: 96,
    stroke: '#f6d58a', strokeWidth: 1.5, sides: 6, units: 'units',
    shapes: [], layers: [{ id: 'layer-1', name: 'Geometry 1', visible: true, locked: false }], activeLayerId: 'layer-1',
    undo: [], redo: [], draft: null, hover: { x: 0, y: 0 }, pan: { x: 0, y: 0 }, zoom: 1,
    dragging: false, dragOrigin: null, shapeDrag: null, snapTargets: [], selected: -1, spaceDown: false, copyPanelOpen: false,
    lastCopyId: null,
    repeatMode: false, repeatSourceId: null, repeatGhost: null, repeatCount: 0, copyPickHover: -1, phaseConflict: false,
    ruler: { visible: false, c: { x: 0, y: 0 }, angle: 0, length: 1152, lengthValue: 12, unit: 'in', lengthCustomized: false }, rulerDrag: null,
    canvasPreset: 'infinite', canvasWidth: 12, canvasHeight: 12, canvasUnit: 'in',
    dimensionMemory: {}, lastDimensionMode: { line: 'length', circle: 'radius', triangle: 'angles', square: 'radius', rectangle: 'size', polygon: 'radius' }, lastDimensionUnit: 'units',
    recentShapes: [], lassoGroups: [], eraseHover: -1, segmentEraseHover: null,
    multiSelected: [], lassoStart: null, lassoCurrent: null, multiDrag: null,
    clipboardShapes: [], pasteGhosts: [], pasteCount: 0, pasteExcludedIndices: new Set(), pasteLastRaw: null, pasteSingle: false, pasteLabel: '',
    starterSize: 2, starterUnit: 'in', fillOpacity: .42,
    recentFillColors: [], exporting: false
  };
  const patternCatalog = [
    { id: 'vesica', name: 'Vesica Piscis', category: 'circle', icon: '◒', detail: 'Two equal circles, each centered on the other.' },
    { id: 'seed', name: 'Seed of Life', category: 'circle', icon: '✿', detail: 'Seven-circle foundational rosette.' },
    { id: 'egg', name: 'Egg of Life', category: 'circle', icon: '⬡', detail: 'Staggered seven-circle lattice.' },
    { id: 'flower', name: 'Flower of Life', category: 'circle', icon: '❉', detail: 'Nineteen interlocking equal circles.' },
    { id: 'fruit', name: 'Fruit of Life', category: 'circle', icon: '⊙', detail: 'Thirteen circles selected from the flower.' },
    { id: 'metatron', name: "Metatron's Cube", category: 'circle', icon: '◇', detail: 'Thirteen centers joined into a line matrix.' },
    { id: 'tree', name: 'Tree of Life', category: 'symbol', icon: '♧', detail: 'Ten spheres connected through the traditional tree.' },
    { id: 'sri', name: 'Sri Yantra Study', category: 'symbol', icon: '△', detail: 'Nine interwoven triangles with bindu and gates.' },
    { id: 'yin-yang', name: 'Yin Yang', category: 'symbol', icon: '☯', detail: 'Balanced circle with an exact S-curve.' },
    { id: 'merkaba', name: 'Merkaba', category: 'symbol', icon: '✡', detail: 'Star-tetrahedron projection and circumsphere.' },
    { id: 'triquetra', name: 'Triquetra', category: 'symbol', icon: '♢', detail: 'Threefold interlocking lens form.' },
    { id: 'labyrinth', name: 'Seven-circuit Labyrinth', category: 'symbol', icon: '◎', detail: 'A contemplative unicursal path study.' },
    { id: 'hexagram', name: 'Hexagram', category: 'symbol', icon: '✡', detail: 'Interlaced upward and downward triangles.' },
    { id: 'pentagram', name: 'Pentagram', category: 'symbol', icon: '☆', detail: 'Fivefold star governed by φ.' },
    { id: 'torus', name: 'Torus Field', category: 'symbol', icon: '◉', detail: 'Meridian circles suggesting a toroidal field.' },
    { id: 'golden-rectangle', name: 'Golden Rectangle', category: 'ratio', icon: 'φ', detail: 'Rectangle divided at the golden ratio.' },
    { id: 'golden-spiral', name: 'Golden Spiral', category: 'ratio', icon: 'ϕ', detail: 'Logarithmic spiral growing by φ.' },
    { id: 'fibonacci', name: 'Fibonacci Sequence', category: 'ratio', icon: '1·1·2', detail: '1, 1, 2, 3, 5, 8 square progression.' },
    { id: 'phi-spiral', name: 'Phi Spiral Pair', category: 'ratio', icon: '∞', detail: 'Mirrored golden logarithmic spirals.' },
    { id: 'pi-circle', name: 'π Circle Study', category: 'ratio', icon: 'π', detail: 'Diameter, circumference, and π-length reference.' },
    { id: 'square-circle', name: 'Squaring the Circle', category: 'ratio', icon: '□', detail: 'Equal-area circle and square comparison.' },
    { id: 'phyllotaxis', name: 'Golden-angle Phyllotaxis', category: 'nature', icon: '❋', detail: '137.5° sunflower packing spiral.' }
  ];
  const symbolicMeanings = {
    vesica: 'Often read as the cosmic womb: two worlds overlap and generate a third space of creation, union, and passage.',
    seed: 'In modern sacred-geometry practice, its seven circles suggest emergence from unity, generative potential, and the first flowering of form.',
    egg: 'A contemporary symbol of gestation and formative possibility—the interval where a living pattern begins to organize itself.',
    flower: 'Often contemplated as an image of interconnection: one center becomes many while every circle remains held within a larger order.',
    fruit: 'Read as ripening and completion—the hidden architecture within the Flower becoming available for further creation.',
    metatron: 'In contemporary esoteric practice, this line matrix is associated with integration, protection, and the unseen order linking diverse forms.',
    tree: 'In Kabbalistic traditions, the Tree of Life maps divine emanation and paths of consciousness; it is studied as a living relationship, not merely ornament.',
    sri: 'Within Śrīvidyā, the Śrī Yantra is a sacred instrument of the Goddess: the cosmos unfolds from the bindu and contemplation returns awareness to that source.',
    'yin-yang': 'In Daoist thought, yin and yang express complementary forces continually becoming one another—dynamic interdependence rather than static opposition.',
    merkaba: 'Merkavah originally evokes the divine chariot in Jewish mysticism; modern esoteric practice also reads the star tetrahedron as a vehicle of integrated consciousness.',
    triquetra: 'Its unbroken threefold movement has been associated with continuity, eternity, and relational trinities in Celtic revival and Christian symbolism.',
    labyrinth: 'A single path toward the center and outward again, traditionally used as a contemplative image of pilgrimage, surrender, and return.',
    hexagram: 'A meeting of upward and downward triangles; across traditions it can signify the union of complementary realms, including the Magen David and Hindu shatkona.',
    pentagram: 'A fivefold emblem often linked with the human microcosm, the elements, proportion, and protection in Western esoteric traditions.',
    torus: 'Modern contemplative traditions use the torus as an image of circulation, reciprocity, and return: energy moving outward while remaining connected to its center.',
    'golden-rectangle': 'A study of self-similar proportion, often used symbolically for harmony, recursive order, and the relationship between part and whole.',
    'golden-spiral': 'A modern emblem of unfolding growth—movement that expands without abandoning the pattern from which it began.',
    fibonacci: 'Its additive rhythm is contemplated as continuity and inheritance: each new stage carries the memory of those before it.',
    'phi-spiral': 'Mirrored spirals suggest reciprocity—expansion and return, outward becoming and inward remembrance held in balance.',
    'pi-circle': 'The finite circle contains an inexhaustible ratio; contemplatively, π evokes mystery within measure and the infinite concealed in a bounded form.',
    'square-circle': 'The ancient challenge of squaring the circle became an emblem of reconciling heaven and earth, spirit and matter, or the immeasurable and the constructed.',
    phyllotaxis: 'The golden-angle pattern reflects how living forms distribute space efficiently; symbolically it invites trust in growth, rhythm, and natural emergence.'
  };
  const lessonSymbolicMeanings = {
    'first-circle': 'The circle is widely read as unity, wholeness, and undivided source: a boundary whose every point remains equally related to its center.',
    'line-between-points': 'A line can symbolize relationship—the first journey from one state, being, or idea toward another.',
    'measure-interval': 'Conscious measurement becomes a practice of discernment: learning to perceive proportion before imposing form.',
    'equilateral-triangle': 'The balanced triangle is often associated with manifestation, stability, and a threefold relationship such as source, expression, and return.',
    'revealed-petals': 'Bringing a hidden region forward becomes a meditation on revelation: meaning may already be present before attention gives it form.',
    'lasso-transform': 'Transformation without losing relationship mirrors a central esoteric theme: form changes while an organizing essence remains.',
    'radial-composition': 'Radiation from a shared center evokes the mandala principle—many expressions held in coherent relation to one source.',
    'original-seal': 'A personal seal joins geometry with intention, turning repeated forms into a contemplative language unique to its maker.'
  };
  const LEARNING_KEY = 'sacred-guidance-guided-path-v1';
  const learningLevels = [
    { id: 'foundations', number: 'I', title: 'Foundations', subtitle: 'Compass, point & line', ornament: '⊙', description: 'Learn the three gestures beneath every construction: locating a center, carrying a radius, and measuring without approximation.', lessons: [
      { id: 'first-circle', icon: '○', title: 'The first circle', minutes: 4, description: 'Place a center, open the compass, and understand radius as a living interval.', hint: 'Choose a center, then place the circumference. The live readout carries your radius.', action: { kind: 'tool', value: 'circle', target: 'circle' } },
      { id: 'line-between-points', icon: '／', title: 'The line between points', minutes: 4, description: 'Use exact endpoints and mint locks to establish a clean geometric axis.', hint: 'Place a line between two existing anchors. Wait for the mint ring before committing.', action: { kind: 'tool', value: 'line', target: 'line' } },
      { id: 'measure-interval', icon: '↔', title: 'Measure an interval', minutes: 3, description: 'Read any distance in units, millimeters, centimeters, or inches.', hint: 'Open the ruler, choose its unit, then place two measurement points.', action: { kind: 'tool', value: 'measure', target: 'measure' } }
    ]},
    { id: 'first-forms', number: 'II', title: 'First Forms', subtitle: 'From two circles to seven', ornament: '◒', description: 'Discover how repeated equal circles create lenses, axes, triangles, and the first complete field of life.', lessons: [
      { id: 'vesica-piscis', icon: '◒', title: 'Vesica Piscis', minutes: 6, description: 'Two equal circles whose centers rest on one another reveal the primal lens.', hint: 'Move the live Vesica preview. Place its crosshair where the construction should begin.', action: { kind: 'template', value: 'vesica', target: 'vesica' } },
      { id: 'equilateral-triangle', icon: '△', title: 'The equilateral triangle', minutes: 6, description: 'Use 60° relationships to find the triangle hidden inside paired circles.', hint: 'Place three equal angles. Exact triangle controls will preserve all 60° relationships.', action: { kind: 'tool', value: 'triangle', target: 'triangle' } },
      { id: 'seed-of-life', icon: '✿', title: 'Seed of Life', minutes: 8, description: 'Build the seven-circle rosette that becomes the grammar for larger lattices.', hint: 'Place the Seed at your chosen center, then use lasso and repeat to continue its rhythm.', action: { kind: 'template', value: 'seed', target: 'seed' } }
    ]},
    { id: 'living-patterns', number: 'III', title: 'Living Patterns', subtitle: 'Lattices & emergent form', ornament: '❉', description: 'Let a single interval propagate. Learn how flowers, fruits, cubes, and hidden regions emerge from consistent repetition.', lessons: [
      { id: 'flower-of-life', icon: '❉', title: 'Flower of Life', minutes: 10, description: 'Extend the hexagonal circle lattice into a complete nineteen-circle field.', hint: 'Position the Flower preview, then tap once. Every circle remains editable afterward.', action: { kind: 'template', value: 'flower', target: 'flower' } },
      { id: 'metatrons-cube', icon: '◇', title: "Metatron's Cube", minutes: 11, description: 'Connect the thirteen Fruit of Life centers to reveal a multidimensional line matrix.', hint: 'Place the construction and inspect how its centers become the vertices of every line.', action: { kind: 'template', value: 'metatron', target: 'metatron' } },
      { id: 'revealed-petals', icon: '◒', title: 'Imbue the hidden petals', minutes: 5, description: 'Use translucent color to bring an enclosed lens or petal forward without obscuring its construction.', hint: 'Choose a color, then tap inside any fully enclosed region of your geometry.', action: { kind: 'tool', value: 'reveal', target: 'fill' } }
    ]},
    { id: 'proportion', number: 'IV', title: 'Proportion & Rhythm', subtitle: 'φ, π & sequence', ornament: 'φ', description: 'Study the mathematical rhythms that organize growth: golden proportion, Fibonacci accumulation, and the circle constant.', lessons: [
      { id: 'golden-rectangle', icon: 'φ', title: 'Golden rectangle', minutes: 8, description: 'See how a square gives birth to a self-similar rectangle governed by φ.', hint: 'Place the golden rectangle, then scale it to see the proportion remain unchanged.', action: { kind: 'template', value: 'golden-rectangle', target: 'golden-rectangle' } },
      { id: 'fibonacci-growth', icon: '1·1·2', title: 'Fibonacci growth', minutes: 9, description: 'Follow the additive square sequence and its relationship to natural expansion.', hint: 'Place the Fibonacci study. Its squares and spiral remain individually editable.', action: { kind: 'template', value: 'fibonacci', target: 'fibonacci' } },
      { id: 'pi-study', icon: 'π', title: 'Circle & π', minutes: 7, description: 'Compare diameter and circumference through a direct geometric π study.', hint: 'Place the π construction and use Measure to test the relationships for yourself.', action: { kind: 'template', value: 'pi-circle', target: 'pi-circle' } }
    ]},
    { id: 'traditions', number: 'V', title: 'Advanced Traditions', subtitle: 'Yantras & symbolic systems', ornament: '✦', description: 'Explore culturally rooted systems with respect and precision, treating each as a field for deeper study rather than ornament alone.', lessons: [
      { id: 'sri-yantra', icon: '△', title: 'Sri Yantra study', minutes: 14, description: 'Examine the interpenetrating upward and downward triangles surrounding the bindu.', hint: 'Place the study, then use Select to inspect and transform its individual triangles.', action: { kind: 'template', value: 'sri', target: 'sri' } },
      { id: 'tree-of-life', icon: '♧', title: 'Tree of Life', minutes: 12, description: 'Study ten spheres and their connective paths as an ordered contemplative diagram.', hint: 'Place the Tree and examine how its three columns balance one another.', action: { kind: 'template', value: 'tree', target: 'tree' } },
      { id: 'yin-yang', icon: '☯', title: 'Yin Yang balance', minutes: 8, description: 'Construct dynamic equilibrium with an exact outer circle, S-curve, and paired centers.', hint: 'Place the symbol, then reveal opposite regions with two complementary colors.', action: { kind: 'template', value: 'yin-yang', target: 'yin-yang' } }
    ]},
    { id: 'master-practice', number: 'VI', title: 'Master Practice', subtitle: 'Compose your own language', ornament: '∞', description: 'Move from following constructions to composing them. Combine precision, selection, transformation, color, and rhythm into an original seal.', lessons: [
      { id: 'lasso-transform', icon: '⬚', title: 'Transform a motif', minutes: 8, description: 'Lasso several elements, then move, scale, rotate, and copy them as one coherent unit.', hint: 'Drag a lasso around several shapes. Use the floating controls to scale, rotate, or copy the motif.', action: { kind: 'tool', value: 'lasso', target: 'lasso' } },
      { id: 'radial-composition', icon: '✺', title: 'Radial composition', minutes: 12, description: 'Repeat a chosen motif around a shared center while preserving exact anchor relationships.', hint: 'Select any motif, choose Copy + place, and let the mint locks establish its next exact position.', action: { kind: 'tool', value: 'select', target: 'copy' } },
      { id: 'original-seal', icon: '✦', title: 'Create an original seal', minutes: 20, description: 'Combine at least three forms, one measured interval, and one revealed region into a personal construction.', hint: 'There is no single answer. Compose freely, then mark this final practice complete when the symbol feels resolved.', action: { kind: 'tool', value: 'circle', target: 'manual' } }
    ]}
  ];
  const allLessons = learningLevels.flatMap(level => level.lessons.map(lesson => ({ ...lesson, levelId: level.id, levelTitle: level.title })));
  let learning = { selectedLevel: 'foundations', completed: [], activeLessonId: null };
  const FIRST_DRAWING_KEY = 'synergy-first-drawing-seen';
  let firstDrawing = null;
  const $ = q => document.querySelector(q);
  const $$ = q => [...document.querySelectorAll(q)];
  const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const clean = n => Math.abs(n) < .005 ? 0 : n;
  const imageCache = new Map();
  const intersectionMemo = new WeakMap();
  let dpr = 1;
  let zoomTarget = 1, zoomAnimation = 0, zoomFocus = null;
  const touchPointers = new Map();
  let pinchGesture = null, pinchFrame = 0, shapeRotation = null;
  let touchDraftStarted = false, touchPlacementCandidate = null;
  const clampZoom = zoom => Math.max(.001, Math.min(4, zoom));
  let saveTimer, lastRecoveryAt = 0;
  let traceSession = { imageIndex: -1, detections: [], sourceWidth: 0, sourceHeight: 0, previewImage: null, run: 0 };

  function safeUnit(unit, fallback = 'units') { return Object.prototype.hasOwnProperty.call(unitFactors, unit) ? unit : fallback; }
  function positiveNumber(value, fallback) { const number = Number(value); return Number.isFinite(number) && number > 0 ? number : fallback; }
  function toWorldUnits(value, unit) { return positiveNumber(value, 0) / unitFactors[safeUnit(unit)]; }
  function fromWorldUnits(value, unit) { return Number(value) * unitFactors[safeUnit(unit)]; }
  function normalizeHex(value) {
    let hex = String(value || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split('').map(character => character + character).join('');
    return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
  }
  function hexToHsl(value) {
    const hex = normalizeHex(value); if (!hex) return null;
    const red = parseInt(hex.slice(1, 3), 16) / 255, green = parseInt(hex.slice(3, 5), 16) / 255, blue = parseInt(hex.slice(5, 7), 16) / 255;
    const maximum = Math.max(red, green, blue), minimum = Math.min(red, green, blue), delta = maximum - minimum;
    let hue = 0; const lightness = (maximum + minimum) / 2;
    if (delta) {
      if (maximum === red) hue = ((green - blue) / delta) % 6;
      else if (maximum === green) hue = (blue - red) / delta + 2;
      else hue = (red - green) / delta + 4;
      hue = (hue * 60 + 360) % 360;
    }
    const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0;
    return { h: Math.round(hue), s: Math.round(saturation * 100), l: Math.round(lightness * 100) };
  }
  function hslToHex(hue, saturation, lightness) {
    const h = ((Number(hue) % 360) + 360) % 360, s = Math.max(0, Math.min(100, Number(saturation))) / 100, l = Math.max(0, Math.min(100, Number(lightness))) / 100;
    const chroma = (1 - Math.abs(2 * l - 1)) * s, component = chroma * (1 - Math.abs((h / 60) % 2 - 1)), match = l - chroma / 2;
    let red = 0, green = 0, blue = 0;
    if (h < 60) [red, green] = [chroma, component]; else if (h < 120) [red, green] = [component, chroma]; else if (h < 180) [green, blue] = [chroma, component]; else if (h < 240) [green, blue] = [component, chroma]; else if (h < 300) [red, blue] = [component, chroma]; else [red, blue] = [chroma, component];
    return `#${[red, green, blue].map(channel => Math.round((channel + match) * 255).toString(16).padStart(2, '0')).join('')}`;
  }
  function updateGridSize() {
    state.gridUnit = safeUnit(state.gridUnit);
    state.gridValue = positiveNumber(state.gridValue, 1);
    state.gridSize = Math.max(.001, Math.min(1e6, toWorldUnits(state.gridValue, state.gridUnit)));
  }
  function activeLayer() { return state.layers.find(layer => layer.id === state.activeLayerId) || state.layers[0]; }
  function layerForShape(shape) { return state.layers.find(layer => layer.id === (shape.layerId || 'layer-1')) || state.layers[0]; }
  function shapeIsVisible(shape) { return layerForShape(shape)?.visible !== false; }
  function ensureShapeId(shape) {
    if (!shape.id) shape.id = `shape-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    return shape;
  }
  function isCopyable(shape) { return Boolean(shape && shapeIsVisible(shape) && !layerForShape(shape)?.locked); }
  function rememberCopySource(shape) { if (shape) state.lastCopyId = ensureShapeId(shape).id; }
  function copySource() {
    const selected = state.shapes[state.selected];
    if (isCopyable(selected)) return selected;
    let source = state.shapes.find(shape => shape.id === state.lastCopyId && isCopyable(shape));
    if (!source) source = [...state.shapes].reverse().find(isCopyable);
    if (source) rememberCopySource(source);
    return source;
  }
  function canvasWorldSize() {
    if (state.canvasPreset === 'infinite') return null;
    return { width: toWorldUnits(state.canvasWidth, state.canvasUnit), height: toWorldUnits(state.canvasHeight, state.canvasUnit) };
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(r.width * dpr));
    canvas.height = Math.max(1, Math.floor(r.height * dpr));
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    draw();
  }
  function screenToWorld(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left - r.width / 2 - state.pan.x) / state.zoom, y: (clientY - r.top - r.height / 2 - state.pan.y) / state.zoom };
  }
  function worldToScreen(point) {
    const r = canvas.getBoundingClientRect();
    return { x: r.width / 2 + state.pan.x + point.x * state.zoom, y: r.height / 2 + state.pan.y + point.y * state.zoom };
  }

  function boxCorners(shape) {
    const center = shapeAnchor(shape);
    const width = shape.a ? Math.abs(shape.b.x - shape.a.x) : shape.w;
    const height = shape.a ? Math.abs(shape.b.y - shape.a.y) : shape.h;
    return [[-1,-1], [1,-1], [1,1], [-1,1]].map(([x,y]) =>
      rotatedPoint({ x: center.x + x * width / 2, y: center.y + y * height / 2 }, center, shape.rotation || 0));
  }

  function traceBox(context, shape) {
    boxCorners(shape).forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath();
  }

  function shapeAnchors(shape) {
    const points = [];
    if (shape.type === 'line' || shape.type === 'measure') points.push(
      { ...shape.a, kind: 'endpoint' }, { ...shape.b, kind: 'endpoint' },
      { x: (shape.a.x + shape.b.x) / 2, y: (shape.a.y + shape.b.y) / 2, kind: 'midpoint' }
    );
    if (shape.type === 'circle') points.push(
        { ...shape.c, kind: 'center' },
        { x: shape.c.x + shape.r, y: shape.c.y, kind: 'quadrant' },
        { x: shape.c.x - shape.r, y: shape.c.y, kind: 'quadrant' },
        { x: shape.c.x, y: shape.c.y + shape.r, kind: 'quadrant' },
        { x: shape.c.x, y: shape.c.y - shape.r, kind: 'quadrant' }
      );
    if (shape.type === 'polygon') {
      points.push({ ...shape.c, kind: 'center' });
      const vertices = [];
      for (let i = 0; i < shape.sides; i++) vertices.push({ x: shape.c.x + Math.cos(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r, y: shape.c.y + Math.sin(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r });
      points.push(...vertices.map(point => ({ ...point, kind: 'vertex' })));
      vertices.forEach((point, index) => { const next = vertices[(index + 1) % vertices.length]; points.push({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2, kind: 'midpoint' }); });
    }
    if (shape.type === 'rectangle') {
      const corners = boxCorners(shape);
      points.push(...corners.map(point => ({ ...point, kind: 'vertex' })), { ...shapeAnchor(shape), kind: 'center' });
      corners.forEach((point, index) => {
        const next = corners[(index + 1) % corners.length];
        points.push({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2, kind: 'midpoint' });
      });
    }
    if (shape.type === 'triangle' && shape.points?.length === 3) {
      const center = shape.points.reduce((sum, point) => ({ x: sum.x + point.x / 3, y: sum.y + point.y / 3 }), { x: 0, y: 0 });
      points.push(...shape.points.map(point => ({ ...point, kind: 'vertex' })), { ...center, kind: 'center' });
      shape.points.forEach((point, index) => { const next = shape.points[(index + 1) % 3]; points.push({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2, kind: 'midpoint' }); });
    }
    if (shape.type === 'path' && shape.points?.length) {
      points.push({ ...shape.points[0], kind: 'endpoint' }, { ...shape.points.at(-1), kind: 'endpoint' });
      if (shape.snapPoints) points.push(...shape.snapPoints.map(point => ({ ...point, kind: 'vertex' })));
    }
    if (shape.type === 'image' || shape.type === 'fill') {
      points.push(...boxCorners(shape).map(point => ({ ...point, kind: 'vertex' })), { ...shape.c, kind: 'center' });
    }
    return points;
  }
  function circleIntersections(first, second) {
    const centerDistance = dist(first.c, second.c), epsilon = .0001;
    if (centerDistance < epsilon || centerDistance > first.r + second.r + epsilon || centerDistance < Math.abs(first.r - second.r) - epsilon) return [];
    const along = (first.r ** 2 - second.r ** 2 + centerDistance ** 2) / (2 * centerDistance);
    const heightSquared = Math.max(0, first.r ** 2 - along ** 2), height = Math.sqrt(heightSquared);
    const baseX = first.c.x + along * (second.c.x - first.c.x) / centerDistance;
    const baseY = first.c.y + along * (second.c.y - first.c.y) / centerDistance;
    const offsetX = -(second.c.y - first.c.y) * height / centerDistance;
    const offsetY = (second.c.x - first.c.x) * height / centerDistance;
    const points = [{ x: baseX + offsetX, y: baseY + offsetY, kind: 'intersection' }];
    if (height > epsilon) points.push({ x: baseX - offsetX, y: baseY - offsetY, kind: 'intersection' });
    return points;
  }
  function shapeSegments(shape) {
    if (shape.type === 'line' || shape.type === 'measure') return [{ a: shape.a, b: shape.b }];
    let points = null, closed = false;
    if (shape.type === 'polygon') {
      points = Array.from({ length: shape.sides }, (_, index) => ({
        x: shape.c.x + Math.cos(shape.angle + index * Math.PI * 2 / shape.sides) * shape.r,
        y: shape.c.y + Math.sin(shape.angle + index * Math.PI * 2 / shape.sides) * shape.r
      }));
      closed = true;
    }
    if (shape.type === 'rectangle') {
      points = boxCorners(shape); closed = true;
    }
    if (shape.type === 'triangle') { points = shape.points; closed = true; }
    if (shape.type === 'path') { points = shape.points; closed = Boolean(shape.closed); }
    if (!points?.length || points.length < 2) return [];
    const segments = points.slice(1).map((point, index) => ({ a: points[index], b: point }));
    if (closed) segments.push({ a: points.at(-1), b: points[0] });
    return segments;
  }
  function segmentIntersection(first, second) {
    const rx = first.b.x - first.a.x, ry = first.b.y - first.a.y, sx = second.b.x - second.a.x, sy = second.b.y - second.a.y;
    const cross = rx * sy - ry * sx, epsilon = .0001;
    if (Math.abs(cross) < epsilon) return [];
    const qx = second.a.x - first.a.x, qy = second.a.y - first.a.y;
    const t = (qx * sy - qy * sx) / cross, u = (qx * ry - qy * rx) / cross;
    if (t < -epsilon || t > 1 + epsilon || u < -epsilon || u > 1 + epsilon) return [];
    return [{ x: first.a.x + t * rx, y: first.a.y + t * ry, kind: 'intersection' }];
  }
  function circleSegmentIntersections(circle, segment) {
    const dx = segment.b.x - segment.a.x, dy = segment.b.y - segment.a.y;
    const fx = segment.a.x - circle.c.x, fy = segment.a.y - circle.c.y;
    const a = dx * dx + dy * dy, epsilon = .0001; if (a < epsilon) return [];
    const b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - circle.r * circle.r;
    const discriminant = b * b - 4 * a * c; if (discriminant < -epsilon) return [];
    const root = Math.sqrt(Math.max(0, discriminant)), values = [(-b - root) / (2 * a)];
    if (root > epsilon) values.push((-b + root) / (2 * a));
    return values.filter(value => value >= -epsilon && value <= 1 + epsilon).map(value => ({ x: segment.a.x + value * dx, y: segment.a.y + value * dy, kind: 'intersection' }));
  }
  function uniquePoints(points, tolerance = .02) {
    return points.filter((point, index) => points.findIndex(candidate => dist(point, candidate) < tolerance) === index);
  }
  function clusterAnchors(points, tolerance = 8 / state.zoom) {
    if (!points.length) return [];
    const cellSize = Math.max(tolerance, .0001), clusters = [], buckets = new Map();
    const cellKey = (x, y) => `${x},${y}`;
    points.forEach(point => {
      const cellX = Math.floor(point.x / cellSize), cellY = Math.floor(point.y / cellSize);
      let best = null, bestDistance = tolerance;
      for (let x = cellX - 1; x <= cellX + 1; x++) for (let y = cellY - 1; y <= cellY + 1; y++) {
        (buckets.get(cellKey(x, y)) || []).forEach(cluster => {
          const center = { x: cluster.sumX / cluster.members.length, y: cluster.sumY / cluster.members.length }, distance = dist(point, center);
          if (distance < bestDistance) { best = cluster; bestDistance = distance; }
        });
      }
      if (!best) {
        best = { members: [], sumX: 0, sumY: 0, cellX, cellY }; clusters.push(best);
        const key = cellKey(cellX, cellY); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(best);
      }
      best.members.push(point); best.sumX += point.x; best.sumY += point.y;
    });
    return clusters.map(cluster => {
      const canonical = cluster.members.reduce((best, candidate) => {
        const score = cluster.members.reduce((sum, point) => sum + dist(candidate, point) ** 2, 0);
        return !best || score < best.score ? { point: candidate, score } : best;
      }, null).point;
      const owners = [...new Set(cluster.members.flatMap(point => point.owners || []))];
      return { ...canonical, owners, count: cluster.members.length };
    });
  }
  function bestAnchorMatch(sources, targets, threshold, preferenceRange = 7 / state.zoom) {
    const candidates = [];
    sources.forEach(source => targets.forEach(target => {
      const distance = dist(source, target); if (distance < threshold) candidates.push({ source, target, distance });
    }));
    if (!candidates.length) return null;
    const nearest = Math.min(...candidates.map(candidate => candidate.distance));
    return candidates.filter(candidate => candidate.distance <= nearest + preferenceRange).sort((first, second) =>
      (second.target.count || 1) - (first.target.count || 1) || first.distance - second.distance
    )[0];
  }
  function anchorPairWeight(source, target) {
    if (source.kind === target.kind) return source.kind === 'center' ? 7 : source.kind === 'intersection' ? 6 : 4;
    if (source.kind === 'center' || target.kind === 'center') return 1.25;
    if (source.kind === 'intersection' || target.kind === 'intersection') return 1;
    return .5;
  }
  function bestGroupTranslation(sources, targets, threshold, minimumSupport = 2, minimumOwnerCoverage = 1) {
    if (!sources.length || !targets.length) return null;
    const bin = Math.max(.08 / state.zoom, .00001), buckets = new Map();
    sources.forEach(source => targets.forEach(target => {
      const distance = dist(source, target); if (distance >= threshold) return;
      const dx = target.x - source.x, dy = target.y - source.y;
      const key = `${Math.round(dx / bin)},${Math.round(dy / bin)}`, weight = anchorPairWeight(source, target);
      let bucket = buckets.get(key);
      if (!bucket) { bucket = { dx, dy, score: 0, count: 0, bestWeight: 0, distance }; buckets.set(key, bucket); }
      bucket.score += weight; bucket.count += 1;
      if (weight > bucket.bestWeight || (weight === bucket.bestWeight && distance < bucket.distance)) Object.assign(bucket, { dx, dy, bestWeight: weight, distance });
    }));
    const candidates = [...buckets.values()].sort((a, b) => b.score - a.score || b.count - a.count || a.distance - b.distance).slice(0, 32);
    let best = null;
    candidates.forEach(candidate => {
      const usedTargets = new Set(), matches = [];
      sources.forEach(source => {
        let nearest = null;
        targets.forEach((target, targetIndex) => {
          if (usedTargets.has(targetIndex)) return;
          const distance = Math.hypot(source.x + candidate.dx - target.x, source.y + candidate.dy - target.y);
          if (distance <= bin * 1.5 && (!nearest || distance < nearest.distance)) nearest = { target, targetIndex, distance, weight: anchorPairWeight(source, target) };
        });
        if (nearest) { usedTargets.add(nearest.targetIndex); matches.push({ ...nearest, source }); }
      });
      const strongMatches = matches.filter(match => match.weight >= 1), support = strongMatches.length;
      const sourceOwners = new Set(strongMatches.flatMap(match => match.source.owners || []));
      const targetOwners = new Set(strongMatches.flatMap(match => match.target.owners || []));
      const score = strongMatches.reduce((sum, match) => sum + match.weight, 0);
      const ownerCoverage = Math.min(sourceOwners.size, targetOwners.size);
      if (support >= minimumSupport && ownerCoverage >= minimumOwnerCoverage && (!best || ownerCoverage > best.ownerCoverage || (ownerCoverage === best.ownerCoverage && score > best.score) || (ownerCoverage === best.ownerCoverage && score === best.score && support > best.support) || (ownerCoverage === best.ownerCoverage && score === best.score && support === best.support && candidate.distance < best.distance))) {
        best = { ...candidate, score, support, ownerCoverage, matches: strongMatches };
      }
    });
    return best;
  }
  function shapeIntersections(first, second) {
    const points = [], firstSegments = shapeSegments(first), secondSegments = shapeSegments(second);
    if (first.type === 'circle' && second.type === 'circle') points.push(...circleIntersections(first, second));
    if (first.type === 'circle') secondSegments.forEach(segment => points.push(...circleSegmentIntersections(first, segment)));
    if (second.type === 'circle') firstSegments.forEach(segment => points.push(...circleSegmentIntersections(second, segment)));
    firstSegments.forEach(firstSegment => secondSegments.forEach(secondSegment => points.push(...segmentIntersection(firstSegment, secondSegment))));
    return uniquePoints(points);
  }
  function cachedShapeIntersections(first, second) {
    let firstCache = intersectionMemo.get(first);
    if (!firstCache) { firstCache = new WeakMap(); intersectionMemo.set(first, firstCache); }
    if (firstCache.has(second)) return firstCache.get(second);
    const points = shapeIntersections(first, second); firstCache.set(second, points);
    let secondCache = intersectionMemo.get(second);
    if (!secondCache) { secondCache = new WeakMap(); intersectionMemo.set(second, secondCache); }
    secondCache.set(first, points);
    return points;
  }
  function intersectionAnchors(excludeIndex = -1) {
    const shapes = state.shapes.map((shape, index) => ({ shape, index })).filter(item => item.index !== excludeIndex && shapeIsVisible(item.shape));
    const points = [];
    for (let i = 0; i < shapes.length && points.length < 1600; i++) for (let j = i + 1; j < shapes.length && points.length < 1600; j++) points.push(...cachedShapeIntersections(shapes[i].shape, shapes[j].shape));
    return points.slice(0, 1600);
  }
  function anchors(excludeIndex = -1) {
    const points = [];
    state.shapes.forEach((shape, index) => {
      if (index === excludeIndex || !shapeIsVisible(shape)) return;
      points.push(...shapeAnchors(shape));
    });
    points.push(...intersectionAnchors(excludeIndex));
    return points;
  }

  function groupAnchors(shapes, cached = false) {
    const points = [];
    shapes.forEach((shape, shapeIndex) => points.push(...shapeAnchors(shape).map(point => ({ ...point, owners: [shapeIndex] }))));
    for (let first = 0; first < shapes.length && points.length < 1600; first++) {
      for (let second = first + 1; second < shapes.length && points.length < 1600; second++) {
        const intersections = cached ? cachedShapeIntersections(shapes[first], shapes[second]) : shapeIntersections(shapes[first], shapes[second]);
        points.push(...intersections.map(point => ({ ...point, owners: [first, second] })));
      }
    }
    // Only collapse anchors that are numerically the same point.  A wider
    // visual tolerance made nearby sacred-geometry intersections behave as
    // one anchor and could move a group onto the wrong vertex.
    return clusterAnchors(points.slice(0, 1600), Math.max(.05 / state.zoom, .00001));
  }

  function snapShapeGroup(shapes, dx, dy, excludedIndices = new Set()) {
    let moved = shapes.map(shape => translatedShape(shape, dx, dy));
    if (!state.snap || !moved.length) return { shapes: moved, matches: [] };
    const fixedShapes = state.shapes.filter((shape, index) => !excludedIndices.has(index) && shapeIsVisible(shape));
    const fixed = groupAnchors(fixedShapes, true), moving = groupAnchors(moved);
    const ownerCoverage = shapes.length > 1 ? Math.min(3, shapes.length) : 1;
    const best = bestGroupTranslation(moving, fixed, 16 / state.zoom, shapes.length > 1 ? 2 : 1, ownerCoverage);
    if (!best) {
      const center = boundsCenter(shapeGroupBounds(moved)), grid = snapToGrid(center);
      if (!grid.snapped) return { shapes: moved, matches: [] };
      moved = moved.map(shape => translatedShape(shape, grid.x - center.x, grid.y - center.y));
      return { shapes: moved, matches: [{ ...grid, kind: grid.snapKind, snapped: true }] };
    }
    moved = moved.map(shape => translatedShape(shape, best.dx, best.dy));
    const matches = best.matches.map(match => ({ x: match.target.x, y: match.target.y, kind: match.target.kind || 'group anchor', snapped: true }));
    return { shapes: moved, matches: matches.slice(0, 160) };
  }

  function selectedIntersections() {
    const selected = state.shapes[state.selected];
    if (!selected || !shapeIsVisible(selected)) return [];
    const points = [];
    state.shapes.forEach((shape, index) => {
      if (index !== state.selected && shapeIsVisible(shape)) points.push(...cachedShapeIntersections(selected, shape));
    });
    return clusterAnchors(points, Math.max(.05 / state.zoom, .00001)).slice(0, 160).map(point => ({ ...point, snapped: true }));
  }
  function sceneIntersections(shape, excludeIndex = -1) {
    const points = [];
    state.shapes.forEach((other, index) => {
      if (index !== excludeIndex && shapeIsVisible(other)) points.push(...shapeIntersections(shape, other));
    });
    return clusterAnchors(points, Math.max(.05 / state.zoom, .00001)).slice(0, 160).map(point => ({ ...point, snapped: true }));
  }
  function snapToGeometryAnchor(point, excludeIndex = -1, thresholdPixels = 18) {
    const tolerance = Math.max(.05 / state.zoom, .00001);
    const targets = clusterAnchors(anchors(excludeIndex), tolerance);
    // Distance is decisive.  Anchor popularity is only allowed to break a
    // sub-pixel tie, so the mint ring and the committed coordinate agree.
    const best = bestAnchorMatch([point], targets, thresholdPixels / state.zoom, .25 / state.zoom);
    if (!best) return null;
    return { x: best.target.x, y: best.target.y, snapped: true, snapKind: best.target.kind || 'exact vertex lock' };
  }
  function snapToGrid(point) {
    if (!state.gridSnap) return { ...point, snapped: false };
    const spacing = Math.max(.001, state.gridSize);
    if (state.gridType !== 'iso') return { x: Math.round(point.x / spacing) * spacing, y: Math.round(point.y / spacing) * spacing, snapped: true, snapKind: 'grid lock' };
    const height = spacing * .8660254038, rowGuess = Math.round(point.y / height), columnGuess = Math.round(point.x / spacing - rowGuess / 2);
    let closest = null;
    for (let row = rowGuess - 1; row <= rowGuess + 1; row++) for (let column = columnGuess - 1; column <= columnGuess + 1; column++) {
      const candidate = { x: (column + row / 2) * spacing, y: row * height }, distance = dist(point, candidate);
      if (!closest || distance < closest.distance) closest = { ...candidate, distance };
    }
    return { x: closest.x, y: closest.y, snapped: true, snapKind: 'isometric grid lock' };
  }
  function snapPoint(point, excludeIndex = -1) {
    if (!state.snap) return { ...point, snapped: false };
    const geometryLock = snapToGeometryAnchor(point, excludeIndex);
    return geometryLock || snapToGrid(point);
  }
  let linePointer = null;
  function drawingPoint(raw) {
    if (state.tool === 'line') {
      linePointer = raw;
      const mode = $('#lineSnapMode').value;
      if (mode === 'grid') return snapToGrid(raw);
      if (mode === 'vertices') return snapToGeometryAnchor(raw, -1, 8) || snapToRuler(raw) || { ...raw, snapped: false };
      return { ...raw, snapped: false };
    }
    const point = snapPoint(raw);
    return state.tool === 'measure' && (!point.snapped || point.snapKind?.includes('grid')) ? snapToRuler(raw) || point : point;
  }

  function sacredCircleTargets(circle, excludeIndex) {
    if (circle.type !== 'circle' || !(circle.r > 0)) return { targets: [], dualTargets: [], conflict: false };
    const radiusTolerance = Math.max(.04, circle.r * .0025);
    const peers = state.shapes.map((shape, index) => ({ shape, index })).filter(({ shape, index }) => index !== excludeIndex && shapeIsVisible(shape) && shape.type === 'circle' && Math.abs(shape.r - circle.r) <= radiusTolerance);
    const targets = [], dualTargets = [], threshold = 20 / state.zoom;
    peers.forEach(({ shape }) => {
      // Equal circles belong on a discrete hexagonal lattice.  The previous
      // radial projection followed the pointer continuously, which looked
      // locked while still allowing the construction to drift out of phase.
      for (let step = 0; step < 6; step++) {
        const angle = step * Math.PI / 3, cosine = Math.cos(angle), sine = Math.sin(angle);
        targets.push({ x: shape.c.x + cosine * circle.r, y: shape.c.y + sine * circle.r, kind: 'sacred hex lock', count: 12 });
        targets.push({ x: shape.c.x + cosine * circle.r * 2, y: shape.c.y + sine * circle.r * 2, kind: 'sacred tangent lock', count: 10 });
      }
      targets.push(
        { x: shape.c.x + circle.r, y: shape.c.y, kind: 'sacred axis lock', count: 7 },
        { x: shape.c.x - circle.r, y: shape.c.y, kind: 'sacred axis lock', count: 7 },
        { x: shape.c.x, y: shape.c.y + circle.r, kind: 'sacred axis lock', count: 7 },
        { x: shape.c.x, y: shape.c.y - circle.r, kind: 'sacred axis lock', count: 7 },
        { x: shape.c.x + circle.r * 2, y: shape.c.y, kind: 'sacred tangent axis lock', count: 9 },
        { x: shape.c.x - circle.r * 2, y: shape.c.y, kind: 'sacred tangent axis lock', count: 9 },
        { x: shape.c.x, y: shape.c.y + circle.r * 2, kind: 'sacred tangent axis lock', count: 9 },
        { x: shape.c.x, y: shape.c.y - circle.r * 2, kind: 'sacred tangent axis lock', count: 9 }
      );
    });
    for (let first = 0; first < peers.length; first++) for (let second = first + 1; second < peers.length; second++) {
      circleIntersections({ c: peers[first].shape.c, r: circle.r }, { c: peers[second].shape.c, r: circle.r }).forEach(point => {
        const target = { ...point, kind: 'sacred dual lock', count: 14 }; targets.push(target); dualTargets.push(target);
      });
    }
    const nearPhasePeers = peers.filter(({ shape }) => Math.abs(dist(circle.c, shape.c) - circle.r) < threshold);
    const hasReachableDualLock = dualTargets.some(target => dist(circle.c, target) < threshold);
    return { targets: uniquePoints(targets, .01), dualTargets: uniquePoints(dualTargets, .01), conflict: nearPhasePeers.length >= 2 && !hasReachableDualLock };
  }

  function snapTranslatedShape(shape, dx, dy, excludeIndex) {
    let moved = translatedShape(shape, dx, dy);
    if (!state.snap) return { shape: moved, matches: [] };
    const fixed = clusterAnchors(anchors(excludeIndex), Math.max(.05 / state.zoom, .00001)), primary = shapeAnchor(moved);
    const sacred = sacredCircleTargets(moved, excludeIndex);
    // A circle-circle dual intersection is the strongest possible sacred
    // lock, followed by an existing exact vertex, then the phase lattice.
    let best = bestAnchorMatch([primary], sacred.dualTargets, 20 / state.zoom, .25 / state.zoom);
    let sacredLock = Boolean(best);
    if (!best) best = bestAnchorMatch([primary], fixed, 18 / state.zoom, .25 / state.zoom);
    if (!best) { best = bestAnchorMatch([primary], sacred.targets, 16 / state.zoom, .25 / state.zoom); sacredLock = Boolean(best); }
    if (!best) best = bestAnchorMatch(shapeAnchors(moved), fixed, 12 / state.zoom, .25 / state.zoom);
    if (!best) {
      const grid = snapToGrid(primary);
      if (!grid.snapped) return { shape: moved, matches: [] };
      moved = translatedShape(moved, grid.x - primary.x, grid.y - primary.y);
      return { shape: moved, matches: [{ ...grid, kind: grid.snapKind, snapped: true }], phaseConflict: false };
    }
    moved = translatedShape(moved, best.target.x - best.source.x, best.target.y - best.source.y);
    const matches = sacredLock ? [{ x: best.target.x, y: best.target.y, kind: best.target.kind, snapped: true }] : [];
    shapeAnchors(moved).forEach(source => fixed.forEach(target => {
      if (dist(source, target) < .025 / state.zoom && !matches.some(point => dist(point, target) < .025 / state.zoom)) {
        matches.push({ x: target.x, y: target.y, kind: target.kind, snapped: true });
      }
    }));
    return { shape: moved, matches, phaseConflict: false };
  }

  function drawSnapMarker(point) {
    if (!point?.snapped || state.exporting) return;
    const radius = 7 / state.zoom;
    ctx.save(); ctx.strokeStyle = '#9fffd7'; ctx.fillStyle = '#9fffd7'; ctx.lineWidth = 1.25 / state.zoom;
    ctx.shadowColor = '#9fffd7'; ctx.shadowBlur = 9 / state.zoom;
    ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(point.x, point.y, 2 / state.zoom, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function snapLabel(point) {
    const kind = point?.snapKind || point?.kind || '';
    if (kind.includes('grid')) return 'Grid';
    if (kind.includes('intersection') || kind.includes('dual')) return 'Intersection';
    if (kind === 'center') return 'Center';
    if (kind.startsWith('sacred')) return 'Circle lattice';
    if (kind.includes('ruler')) return 'Ruler';
    if (kind === 'edge angle') return 'Edge angle';
    return kind === 'midpoint' ? 'Midpoint' : 'Anchor';
  }
  function drawSnapLabel(point) {
    if (!point?.snapped || state.exporting) return;
    const scale = 1 / state.zoom, at = worldToScreen(point), label = snapLabel(point);
    ctx.save();
    ctx.font = `${12 * scale}px system-ui`;
    const width = ctx.measureText(label).width + 12 * scale;
    const x = point.x + (at.x + width / scale + 14 > canvas.clientWidth ? -width - 12 * scale : 12 * scale);
    const y = point.y + (at.y < 29 ? 12 : -29) * scale;
    ctx.fillStyle = '#151321'; ctx.fillRect(x, y, width, 20 * scale);
    ctx.fillStyle = '#baffdf'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6 * scale, y + 10 * scale);
    ctx.restore();
  }
  function liveValue(value, unit = state.units) {
    const converted = Math.abs(fromWorldUnits(value, unit));
    return converted.toFixed(converted < 10 ? 2 : converted < 100 ? 1 : 0);
  }
  function liveDimensionLabel(shape) {
    const unit = state.units;
    if (shape.type === 'line' || shape.type === 'measure') {
      const angle = Math.atan2(shape.b.y - shape.a.y, shape.b.x - shape.a.x) * 180 / Math.PI;
      return `${liveValue(dist(shape.a, shape.b))} ${unit}  ·  ${Math.round(angle)}°`;
    }
    if (shape.type === 'circle') {
      const circleUnit = state.draft?.measured ? $('#dimensionUnit').value : unit;
      return `R ${liveValue(shape.r, circleUnit)} ${circleUnit}  ·  Ø ${liveValue(shape.r * 2, circleUnit)} ${circleUnit}`;
    }
    if (shape.type === 'rectangle') return `${liveValue(shape.b.x - shape.a.x)} × ${liveValue(shape.b.y - shape.a.y)} ${unit}`;
    if (shape.type === 'polygon') {
      const side = 2 * shape.r * Math.sin(Math.PI / shape.sides);
      return `${shape.name || `${shape.sides}-gon`}  ·  R ${liveValue(shape.r)} ${unit}  ·  side ${liveValue(side)} ${unit}`;
    }
    return '';
  }
  function drawLiveDimension(shape, anchor) {
    if (!shape || !anchor || state.exporting) return;
    const label = liveDimensionLabel(shape); if (!label) return;
    ctx.save(); ctx.translate(anchor.x, anchor.y); ctx.scale(1 / state.zoom, 1 / state.zoom);
    ctx.font = '600 11px DM Sans, sans-serif'; const width = ctx.measureText(label).width + 20;
    const x = 14, y = -34, height = 26;
    ctx.fillStyle = 'rgba(17, 13, 24, .94)'; ctx.strokeStyle = '#9fffd7'; ctx.lineWidth = 1;
    ctx.shadowColor = 'rgba(159,255,215,.38)'; ctx.shadowBlur = 10;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, 8); else ctx.rect(x, y, width, height);
    ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#d9fff0'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 10, y + height / 2 + .5);
    ctx.restore();
  }

  function setTransform() {
    const r = canvas.getBoundingClientRect();
    ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, dpr * (r.width / 2 + state.pan.x), dpr * (r.height / 2 + state.pan.y));
  }
  function drawArtboard() {
    const size = canvasWorldSize(); if (!size) return;
    ctx.save();
    ctx.fillStyle = '#100d17'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 28 / state.zoom;
    ctx.fillRect(-size.width / 2, -size.height / 2, size.width, size.height);
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(246,213,138,.34)'; ctx.lineWidth = 1 / state.zoom;
    ctx.strokeRect(-size.width / 2, -size.height / 2, size.width, size.height); ctx.restore();
  }
  function drawGrid() {
    if (!state.grid) return;
    const r = canvas.getBoundingClientRect();
    const left = (-r.width / 2 - state.pan.x) / state.zoom, right = (r.width / 2 - state.pan.x) / state.zoom;
    const top = (-r.height / 2 - state.pan.y) / state.zoom, bottom = (r.height / 2 - state.pan.y) / state.zoom;
    let spacing = Math.max(.001, state.gridSize);
    while (spacing * state.zoom < 8) spacing *= 5;
    ctx.lineWidth = 1 / state.zoom;
    if (state.gridType === 'square') {
      const x0 = Math.floor(left / spacing) * spacing, y0 = Math.floor(top / spacing) * spacing;
      for (let x = x0; x < right + spacing; x += spacing) {
        ctx.strokeStyle = Math.round(x / spacing) % 5 === 0 ? 'rgba(246,213,138,.10)' : 'rgba(218,207,235,.048)';
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
      }
      for (let y = y0; y < bottom + spacing; y += spacing) {
        ctx.strokeStyle = Math.round(y / spacing) % 5 === 0 ? 'rgba(246,213,138,.10)' : 'rgba(218,207,235,.048)';
        ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
      }
    } else if (state.gridType === 'iso') {
      ctx.strokeStyle = 'rgba(218,207,235,.055)';
      const height = spacing * .866;
      for (let y = Math.floor(top / height) * height; y < bottom + height; y += height) { ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke(); }
      const span = (bottom - top) / .5774;
      for (let x = Math.floor((left - span) / spacing) * spacing; x < right + span; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + (bottom - top) / 1.732, bottom); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - (bottom - top) / 1.732, bottom); ctx.stroke();
      }
    } else {
      const x0 = Math.floor(left / spacing) * spacing, y0 = Math.floor(top / spacing) * spacing;
      ctx.fillStyle = 'rgba(233,226,255,.23)';
      for (let x = x0; x < right + spacing; x += spacing) for (let y = y0; y < bottom + spacing; y += spacing) {
        const major = Math.round(x / spacing) % 5 === 0 && Math.round(y / spacing) % 5 === 0;
        ctx.beginPath(); ctx.arc(x, y, (major ? 1.45 : .8) / state.zoom, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(246,213,138,.18)'; ctx.lineWidth = 1 / state.zoom;
    ctx.beginPath(); ctx.moveTo(left, 0); ctx.lineTo(right, 0); ctx.moveTo(0, top); ctx.lineTo(0, bottom); ctx.stroke();
  }

  function renderRecentFillColors() {
    const palette = $('#recentFillColors');
    palette.hidden = !state.recentFillColors.length;
    palette.replaceChildren(...state.recentFillColors.map(color => {
      const button = document.createElement('button');
      button.type = 'button'; button.style.backgroundColor = color;
      button.setAttribute('aria-label', `Use recent fill color ${color}`);
      button.title = color;
      button.onclick = () => { state.stroke = color; syncRailColor(); syncColorStudio(color); scheduleSave(); draw(); };
      return button;
    }));
  }
  function setRevealStatus(message, tone = '') {
    const status = $('#revealStatus'); status.textContent = message; status.className = tone;
  }
  function strokeBoundary(context, shape) {
    if (shape.type === 'fill' || shape.type === 'image' || shape.type === 'measure') return;
    context.beginPath();
    if (shape.type === 'circle') context.arc(shape.c.x, shape.c.y, shape.r, 0, Math.PI * 2);
    else if (shape.type === 'line') { context.moveTo(shape.a.x, shape.a.y); context.lineTo(shape.b.x, shape.b.y); }
    else if (shape.type === 'polygon') {
      for (let index = 0; index < shape.sides; index++) { const point = polar(shape.r, shape.angle + index * Math.PI * 2 / shape.sides, shape.c); index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y); } context.closePath();
    } else if (shape.type === 'triangle') { shape.points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)); context.closePath(); }
    else if (shape.type === 'rectangle') traceBox(context, shape);
    else if (shape.type === 'path' && shape.points?.length) { shape.points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)); if (shape.closed) context.closePath(); }
    else return;
    context.stroke();
  }
  function hexColor(value) {
    const match = /^#([0-9a-f]{6})$/i.exec(value || '');
    if (!match) return [246, 213, 138];
    const number = Number.parseInt(match[1], 16); return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
  }
  function createRevealFill(clientX, clientY) {
    const rect = canvas.getBoundingClientRect(), width = Math.max(1, Math.round(rect.width)), height = Math.max(1, Math.round(rect.height));
    if (!state.shapes.some(shape => shapeIsVisible(shape) && !['fill', 'image', 'measure'].includes(shape.type))) { setRevealStatus('Draw or place geometry first, then tap an enclosed region.', 'error'); return; }
    const boundary = document.createElement('canvas'); boundary.width = width; boundary.height = height;
    const boundaryContext = boundary.getContext('2d', { willReadFrequently: true });
    boundaryContext.setTransform(state.zoom, 0, 0, state.zoom, width / 2 + state.pan.x, height / 2 + state.pan.y);
    boundaryContext.strokeStyle = '#fff'; boundaryContext.lineWidth = Math.max(4 / state.zoom, state.strokeWidth / state.zoom + 2 / state.zoom); boundaryContext.lineCap = 'round'; boundaryContext.lineJoin = 'round';
    state.shapes.forEach(shape => { if (shapeIsVisible(shape)) strokeBoundary(boundaryContext, shape); });
    const data = boundaryContext.getImageData(0, 0, width, height).data, total = width * height, visited = new Uint8Array(total), queue = new Int32Array(total);
    let seedX = Math.max(0, Math.min(width - 1, Math.round(clientX - rect.left))), seedY = Math.max(0, Math.min(height - 1, Math.round(clientY - rect.top)));
    const blocked = index => data[index * 4 + 3] > 12;
    if (blocked(seedY * width + seedX)) {
      let found = false;
      for (let radius = 1; radius <= 8 && !found; radius++) for (let oy = -radius; oy <= radius && !found; oy++) for (let ox = -radius; ox <= radius; ox++) {
        const x = seedX + ox, y = seedY + oy; if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if (!blocked(y * width + x)) { seedX = x; seedY = y; found = true; break; }
      }
      if (!found) { setRevealStatus('That point is on a construction line. Tap just inside the region.', 'error'); return; }
    }
    let head = 0, tail = 0, minX = seedX, maxX = seedX, minY = seedY, maxY = seedY, touchesEdge = false;
    const start = seedY * width + seedX; visited[start] = 1; queue[tail++] = start;
    while (head < tail) {
      const index = queue[head++], x = index % width, y = Math.floor(index / width);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesEdge = true;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      const neighbors = [index - 1, index + 1, index - width, index + width];
      for (let n = 0; n < 4; n++) { const next = neighbors[n]; if (next < 0 || next >= total || visited[next]) continue; const nx = next % width; if ((n === 0 || n === 1) && Math.abs(nx - x) !== 1) continue; if (blocked(next)) continue; visited[next] = 1; queue[tail++] = next; }
    }
    if (touchesEdge || tail > total * .58) { setRevealStatus('That area is open. Tap inside a fully enclosed lens, petal, or polygon.', 'error'); return; }
    if (tail < 18) { setRevealStatus('That region is too small to fill at this zoom. Zoom in and try again.', 'error'); return; }
    const padding = 1; minX = Math.max(0, minX - padding); minY = Math.max(0, minY - padding); maxX = Math.min(width - 1, maxX + padding); maxY = Math.min(height - 1, maxY + padding);
    const cropWidth = maxX - minX + 1, cropHeight = maxY - minY + 1, mask = document.createElement('canvas'); mask.width = cropWidth; mask.height = cropHeight;
    const maskContext = mask.getContext('2d'), pixels = maskContext.createImageData(cropWidth, cropHeight), [red, green, blue] = hexColor(state.stroke), alpha = Math.round(state.fillOpacity * 255);
    for (let index = 0; index < tail; index++) { const source = queue[index], x = source % width, y = Math.floor(source / width); if (x < minX || x > maxX || y < minY || y > maxY) continue; const target = ((y - minY) * cropWidth + x - minX) * 4; pixels.data[target] = red; pixels.data[target + 1] = green; pixels.data[target + 2] = blue; pixels.data[target + 3] = alpha; }
    maskContext.putImageData(pixels, 0, 0);
    const left = (minX - width / 2 - state.pan.x) / state.zoom, top = (minY - height / 2 - state.pan.y) / state.zoom, worldWidth = cropWidth / state.zoom, worldHeight = cropHeight / state.zoom;
    ensureWritableLayer(); snapshot(); const fill = ensureShapeId({ type: 'fill', name: 'Imbued accent', c: { x: left + worldWidth / 2, y: top + worldHeight / 2 }, w: worldWidth, h: worldHeight, src: mask.toDataURL('image/png'), opacity: 1, color: state.stroke, layerId: state.activeLayerId });
    state.recentFillColors = [state.stroke, ...state.recentFillColors.filter(color => color !== state.stroke)].slice(0, 8);
    renderRecentFillColors();
    state.shapes.push(fill); state.selected = -1; state.multiSelected = []; scheduleSave(); setRevealStatus('Region filled. Tap another enclosed area to continue.', 'success'); draw();
    notifyLearningAction('shape', 'fill');
  }

  function polygonPath(shape) {
    ctx.beginPath();
    for (let i = 0; i < shape.sides; i++) {
      const point = { x: shape.c.x + Math.cos(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r, y: shape.c.y + Math.sin(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r };
      i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y);
    }
    ctx.closePath();
  }
  function trianglePath(shape) {
    ctx.beginPath();
    shape.points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.closePath();
  }
  function drawCenterCrosshair(shape) {
    const center = shapeAnchor(shape);
    const arm = 10 / state.zoom;
    const gap = 3.5 / state.zoom;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#9fffd7'; ctx.fillStyle = '#9fffd7';
    ctx.lineWidth = 1.35 / state.zoom;
    ctx.shadowBlur = 11 / state.zoom; ctx.shadowColor = '#9fffd7';
    ctx.beginPath();
    ctx.moveTo(center.x - arm, center.y); ctx.lineTo(center.x - gap, center.y);
    ctx.moveTo(center.x + gap, center.y); ctx.lineTo(center.x + arm, center.y);
    ctx.moveTo(center.x, center.y - arm); ctx.lineTo(center.x, center.y - gap);
    ctx.moveTo(center.x, center.y + gap); ctx.lineTo(center.x, center.y + arm);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(center.x, center.y, 2 / state.zoom, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(center.x, center.y, 4 / state.zoom, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function renderShape(shape, preview = false, index = -1) {
    ctx.save();
    ctx.lineWidth = (shape.width || 1.5) / state.zoom; ctx.strokeStyle = shape.color || state.stroke; ctx.fillStyle = shape.color || state.stroke;
    ctx.globalAlpha = preview ? .72 : 1;
    const selected = index >= 0 && index === state.selected;
    const eraseHovered = index >= 0 && index === state.eraseHover;
    if (!state.exporting && (selected || state.multiSelected.includes(index))) {
      ctx.strokeStyle = '#9fffd7'; ctx.shadowColor = '#9fffd7';
      ctx.shadowBlur = 12 / state.zoom; ctx.lineWidth = Math.max(ctx.lineWidth, 2.2 / state.zoom);
    }
    const isRepeatSource = index >= 0 && state.repeatMode && shape.id === state.repeatSourceId;
    const isCopyPickHover = index >= 0 && state.tool === 'copy-pick' && index === state.copyPickHover;
    if (isRepeatSource || isCopyPickHover) { ctx.strokeStyle = '#9fffd7'; ctx.fillStyle = '#9fffd7'; ctx.shadowBlur = 13 / state.zoom; ctx.shadowColor = '#9fffd7'; ctx.lineWidth = Math.max(ctx.lineWidth, 2.2 / state.zoom); }
    if (eraseHovered) { ctx.strokeStyle = '#ff789e'; ctx.fillStyle = '#ff789e'; ctx.shadowBlur = 14 / state.zoom; ctx.shadowColor = '#ff789e'; ctx.lineWidth = Math.max(ctx.lineWidth, 2.5 / state.zoom); }
    if (shape.type === 'image' || shape.type === 'fill') {
      ctx.save(); ctx.translate(shape.c.x, shape.c.y); ctx.rotate(shape.rotation || 0); ctx.translate(-shape.c.x, -shape.c.y);
      let image = imageCache.get(shape.src);
      if (!image) { image = new Image(); image.onload = draw; image.src = shape.src; imageCache.set(shape.src, image); }
      if (image.complete) { ctx.globalAlpha = preview ? .5 : (shape.opacity ?? (shape.type === 'fill' ? 1 : .45)); ctx.drawImage(image, shape.c.x - shape.w / 2, shape.c.y - shape.h / 2, shape.w, shape.h); }
      if (selected || eraseHovered) { ctx.globalAlpha = 1; ctx.setLineDash([6 / state.zoom, 4 / state.zoom]); ctx.strokeRect(shape.c.x - shape.w / 2, shape.c.y - shape.h / 2, shape.w, shape.h); ctx.setLineDash([]); }
      ctx.restore();
    }
    if (shape.type === 'line') { ctx.beginPath(); ctx.moveTo(shape.a.x, shape.a.y); ctx.lineTo(shape.b.x, shape.b.y); ctx.stroke(); }
    if (shape.type === 'circle') {
      ctx.beginPath(); ctx.arc(shape.c.x, shape.c.y, shape.r, 0, Math.PI * 2); ctx.stroke();
    }
    if (shape.type === 'polygon') { polygonPath(shape); ctx.stroke(); }
    if (shape.type === 'triangle') { trianglePath(shape); ctx.stroke(); }
    if (shape.type === 'path' && shape.points?.length) {
      ctx.beginPath(); shape.points.forEach((point, pointIndex) => pointIndex ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      if (shape.closed) ctx.closePath(); ctx.stroke();
    }
    if (shape.type === 'rectangle') {
      ctx.beginPath(); traceBox(ctx, shape); ctx.stroke();
    }
    if (shape.type === 'measure') {
      ctx.setLineDash([5 / state.zoom, 4 / state.zoom]); ctx.beginPath(); ctx.moveTo(shape.a.x, shape.a.y); ctx.lineTo(shape.b.x, shape.b.y); ctx.stroke(); ctx.setLineDash([]);
      const midpoint = { x: (shape.a.x + shape.b.x) / 2, y: (shape.a.y + shape.b.y) / 2 }, label = formatDistance(dist(shape.a, shape.b));
      ctx.save(); ctx.translate(midpoint.x, midpoint.y); ctx.scale(1 / state.zoom, 1 / state.zoom); ctx.font = '500 10px DM Sans, sans-serif';
      const width = ctx.measureText(label).width; ctx.fillStyle = 'rgba(13,11,19,.9)'; ctx.fillRect(-width / 2 - 5, -17, width + 10, 15);
      ctx.fillStyle = shape.color; ctx.textAlign = 'center'; ctx.fillText(label, 0, -6); ctx.restore();
    }
    if (shape.centerMark && !preview && !state.exporting) drawCenterCrosshair(shape);
    ctx.restore();
  }
  function rulerLocal(point) {
    const dx = point.x - state.ruler.c.x, dy = point.y - state.ruler.c.y, cosine = Math.cos(state.ruler.angle), sine = Math.sin(state.ruler.angle);
    return { x: dx * cosine + dy * sine, y: -dx * sine + dy * cosine };
  }
  function rulerWorld(point) {
    const cosine = Math.cos(state.ruler.angle), sine = Math.sin(state.ruler.angle);
    return { x: state.ruler.c.x + point.x * cosine - point.y * sine, y: state.ruler.c.y + point.x * sine + point.y * cosine };
  }
  const rulerHeight = 30;
  function rulerGrips() {
    const half = state.ruler.length / 2, scale = 1 / state.zoom;
    const center = { x: 0, y: -23 * scale };
    return half / scale >= 70 ? [center, { x: -half, y: 15 * scale }, { x: half, y: 15 * scale }] : [center];
  }
  function drawRotationGrip(x, y, radius = 10) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(1 / state.zoom, 1 / state.zoom);
    ctx.fillStyle = '#17131f'; ctx.strokeStyle = '#9fffd7'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -.72, 4.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-2, -4); ctx.lineTo(-5, -3); ctx.stroke();
    ctx.restore();
  }
  function drawRuler() {
    if (!state.ruler.visible || state.exporting) return;
    const length = state.ruler.length, scale = 1 / state.zoom, height = rulerHeight * scale, left = -length / 2;
    const rulerUnit = safeUnit(state.ruler.unit, 'in');
    const tickValue = rulerUnit === 'in' ? .25 : rulerUnit === 'cm' ? .5 : rulerUnit === 'mm' ? 5 : Math.max(.25, state.ruler.lengthValue / 16);
    const tickStep = toWorldUnits(tickValue, rulerUnit);
    const tickStride = Math.max(1, 4 ** Math.ceil(Math.log(Math.max(1, 4 * scale / tickStep, length / (240 * tickStep))) / Math.log(4)));
    const majorStride = Math.max(4, tickStride, 4 ** Math.ceil(Math.log(Math.max(1, 28 * scale / tickStep)) / Math.log(4)));
    const count = Math.floor(length / tickStep);
    ctx.save();
    ctx.translate(state.ruler.c.x, state.ruler.c.y);
    ctx.rotate(state.ruler.angle);
    const glass = ctx.createLinearGradient(0, 0, 0, height);
    glass.addColorStop(0, 'rgba(25,68,72,.93)');
    glass.addColorStop(1, 'rgba(13,22,38,.95)');
    ctx.fillStyle = glass;
    ctx.strokeStyle = 'rgba(124,233,228,.46)';
    ctx.lineWidth = scale;
    ctx.beginPath();
    ctx.roundRect(left, 0, length, height, Math.min(6 * scale, height / 2, length / 2));
    ctx.fill(); ctx.stroke();

    // The luminous upper edge is the exact zero line used for snapping.
    ctx.strokeStyle = '#81f5e5';
    ctx.shadowColor = '#63d9e3'; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(left, 0); ctx.lineTo(-left, 0); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cbfffa'; ctx.textAlign = 'center';
    ctx.font = `${9 * scale}px ui-monospace, monospace`;
    for (let index = 0; index <= count; index += tickStride) {
      const x = left + index * tickStep, major = index % majorStride === 0;
      const tickHeight = (major ? 11 : index % 2 === 0 ? 8 : 5) * scale;
      ctx.strokeStyle = major ? '#b8fcf0' : 'rgba(138,225,230,.55)';
      ctx.beginPath(); ctx.moveTo(x, scale); ctx.lineTo(x, tickHeight); ctx.stroke();
      if (major && index > 0 && -left - x > 12 * scale) {
        ctx.fillText(String(Number((index * tickValue).toFixed(2))), x, 24 * scale);
      }
    }
    if (length > 43 * scale) {
      ctx.fillStyle = '#90c9ce'; ctx.textAlign = 'right';
      ctx.fillText(rulerUnit, -left - 6 * scale, 24 * scale);
    }
    ctx.strokeStyle = 'rgba(129,245,229,.6)';
    ctx.beginPath(); ctx.moveTo(0, -13 * scale); ctx.lineTo(0, 0); ctx.stroke();
    ctx.restore();
    rulerGrips().map(rulerWorld).forEach(grip => drawRotationGrip(grip.x, grip.y, 8));
  }
  function hitRuler(point) {
    if (!state.ruler.visible) return null;
    const local = rulerLocal(point), height = rulerHeight / state.zoom;
    if (rulerGrips().some(grip => dist(local, grip) <= 17 / state.zoom)) return 'rotate';
    if (local.x >= -state.ruler.length / 2 && local.x <= state.ruler.length / 2 && local.y >= -5 / state.zoom && local.y <= height + 5 / state.zoom) return 'move';
    return null;
  }
  function snapToRuler(point) {
    if (!state.ruler.visible) return null;
    const local = rulerLocal(point), margin = 12 / state.zoom;
    if (Math.abs(local.y) > margin || Math.abs(local.x) > state.ruler.length / 2 + margin) return null;
    return { ...rulerWorld({ x: Math.max(-state.ruler.length / 2, Math.min(state.ruler.length / 2, local.x)), y: 0 }), snapped: true, snapKind: 'ruler edge' };
  }
  function updateRulerUI() {
    $('#rulerControls').hidden = !state.ruler.visible;
    $('#rulerToolBtn').classList.toggle('active', state.ruler.visible); $('#rulerToolBtn').setAttribute('aria-pressed', String(state.ruler.visible));
    $('#rulerToolBtn').title = state.ruler.visible ? 'Hide drafting ruler (U)' : 'Show drafting ruler (U)';
    const degrees = (state.ruler.angle * 180 / Math.PI + 360) % 360;
    $('#rulerAngleInput').value = Number(degrees.toFixed(1));
    $('#rulerLengthInput').value = Number(state.ruler.lengthValue.toFixed(3));
    $('#rulerUnit').value = state.ruler.unit;
  }
  function syncRulerLength() {
    state.ruler.unit = safeUnit(state.ruler.unit, 'in');
    state.ruler.lengthValue = positiveNumber(state.ruler.lengthValue, 12);
    state.ruler.length = Math.max(24, Math.min(100000, toWorldUnits(state.ruler.lengthValue, state.ruler.unit)));
  }
  function rulerSnapCandidates() {
    const half = state.ruler.length / 2;
    return [rulerWorld({ x: -half, y: 0 }), { ...state.ruler.c }, rulerWorld({ x: half, y: 0 })];
  }
  function rulerAngleLock(angle) {
    let nearest = 6 * Math.PI / 180, match = null;
    for (const shape of state.shapes) {
      if (!shapeIsVisible(shape) || ['image', 'fill', 'measure'].includes(shape.type)) continue;
      for (const { a, b } of shapeSegments(shape)) {
        if (dist(a, b) < 1 || segmentDistance(state.ruler.c, a, b) > 24 / state.zoom) continue;
        const heading = Math.atan2(b.y - a.y, b.x - a.x);
        const delta = heading - angle - Math.round((heading - angle) / Math.PI) * Math.PI;
        if (Math.abs(delta) < nearest) {
          nearest = Math.abs(delta);
          match = { angle: angle + delta, points: [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, a, b] };
        }
      }
    }
    return match;
  }
  function snapRulerPosition() {
    const fixed = clusterAnchors(anchors());
    const best = bestAnchorMatch(rulerSnapCandidates(), fixed, 6 / state.zoom, .25 / state.zoom);
    if (!best) { state.snapTargets = []; return; }
    state.ruler.c.x += best.target.x - best.source.x; state.ruler.c.y += best.target.y - best.source.y;
    state.snapTargets = [{ ...best.target, snapped: true, kind: best.target.kind || 'ruler lock' }];
  }
  function toggleRuler(force) {
    state.ruler.visible = typeof force === 'boolean' ? force : !state.ruler.visible;
    if (state.ruler.visible) {
      const screen = worldToScreen(state.ruler.c), rect = canvas.getBoundingClientRect();
      if (screen.x < 24 || screen.x > rect.width - 24 || screen.y < 36 || screen.y > rect.height - 36) {
        state.ruler.c = screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
      if (state.repeatMode) stopRepeatMode();
      setTool('select');
    }
    state.rulerDrag = null; updateRulerUI(); scheduleSave(); draw();
  }
  function rotateRuler(degrees) {
    state.ruler.angle += degrees * Math.PI / 180;
    if (state.ruler.angle > Math.PI) state.ruler.angle -= Math.PI * 2;
    if (state.ruler.angle <= -Math.PI) state.ruler.angle += Math.PI * 2;
    updateRulerUI(); scheduleSave(); draw();
  }
  function draw() {
    if (shapeEdit && !canKeepShapeEdit()) closeShapeEdit();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); setTransform(); drawArtboard(); drawGrid();
    state.shapes.forEach((shape, index) => { if (shape.type === 'fill' && shapeIsVisible(shape)) renderShape(shape, false, index); });
    state.shapes.forEach((shape, index) => {
      if (shape.type === 'fill' || !shapeIsVisible(shape)) return;
      const preview = shapeEdit?.index === index && shapeEdit.preview;
      if (preview) {
        renderShape({ ...preview, color: '#9fffd7' }, true);
        drawPlacementCrosshair(shapeAnchor(preview));
      }
      else renderShape(shape, false, index);
    });
    let draftPreview = null;
    if (state.draft) {
      const a = state.draft.a, b = state.hover; let preview;
      if (state.tool === 'line' || state.tool === 'measure') preview = { type: state.tool, a, b, color: state.stroke, width: state.strokeWidth };
      if (state.tool === 'circle') {
        const radius = state.draft.measured ? exactCircleRadius() : dist(a, b);
        if (radius > 0) preview = { type: 'circle', c: a, r: radius, color: state.stroke, width: state.strokeWidth };
      }
      if (state.tool === 'polygon') preview = { type: 'polygon', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.sides, color: state.stroke, width: state.strokeWidth };
      if (state.tool === 'triangle' || state.tool === 'square') preview = { type: 'polygon', name: state.tool === 'triangle' ? 'Triangle' : 'Square', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.tool === 'triangle' ? 3 : 4, color: state.stroke, width: state.strokeWidth };
      if (state.tool === 'rectangle') preview = { type: 'rectangle', a, b, name: 'Rectangle', color: state.stroke, width: state.strokeWidth };
      if (preview) { draftPreview = preview; renderShape(preview, true); }
    }
    if (state.repeatMode && state.repeatGhost) {
      const source = repeatSource();
      if (source) state.repeatGhost.width = source.width;
      renderShape({ ...state.repeatGhost, color: state.phaseConflict ? '#ff7fa8' : '#9fffd7' }, true);
      if (!state.phaseConflict) drawPlacementCrosshair(shapeAnchor(state.repeatGhost));
    }
    state.pasteGhosts.forEach(shape => renderShape(shape, true));
    if (state.tool === 'paste' && state.pasteGhosts.length) drawPlacementCrosshair(boundsCenter(shapeGroupBounds(state.pasteGhosts)));
    drawRuler();
    if (!state.dragging && ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon', 'measure'].includes(state.tool)) drawSnapMarker(state.hover);
    if (draftPreview) {
      if (state.tool !== 'line') sceneIntersections(draftPreview).forEach(drawSnapMarker);
      drawLiveDimension(draftPreview, state.hover);
    }
    if (state.repeatMode && state.repeatGhost && !state.phaseConflict) sceneIntersections(state.repeatGhost).forEach(drawSnapMarker);
    if (state.tool === 'select' && state.selected >= 0 && !shapeEdit && !pinchGesture && !shapeRotation && !state.rulerDrag && !zoomAnimation) selectedIntersections().forEach(drawSnapMarker);
    const grip = selectedRotationGrip();
    if (grip && !state.exporting && !pinchGesture && !state.rulerDrag) drawRotationGrip(grip.x, grip.y, 12);
    state.snapTargets.forEach(drawSnapMarker);
    const activeSnap = state.snapTargets[0] || (!state.dragging && ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon', 'measure'].includes(state.tool) ? state.hover : null);
    drawSnapLabel(activeSnap);
    drawLasso();
    drawSegmentEraseHover();
    updateSelectionUI();
    $('#linePlacement').hidden = state.tool !== 'line';
    const width = currentStrokeWidth();
    if (Number($('#strokeWidth').value) !== width) syncStrokeWidthControl(width);
  }

  function shapeAnchor(shape) {
    if (shape.c) return { ...shape.c };
    if (shape.points?.length) return shape.points.reduce((sum, point) => ({ x: sum.x + point.x / shape.points.length, y: sum.y + point.y / shape.points.length }), { x: 0, y: 0 });
    if (shape.a && shape.b) return { x: (shape.a.x + shape.b.x) / 2, y: (shape.a.y + shape.b.y) / 2 };
    return { ...shape.a };
  }
  function shapeBounds(shape) {
    let points = [];
    if (shape.type === 'circle' || shape.type === 'polygon') return { left: shape.c.x - shape.r, right: shape.c.x + shape.r, top: shape.c.y - shape.r, bottom: shape.c.y + shape.r };
    if (['rectangle', 'image', 'fill'].includes(shape.type)) points = boxCorners(shape);
    else if (shape.a && shape.b) points = [shape.a, shape.b];
    if (shape.points?.length) points = shape.points;
    if (!points.length) { const c = shapeAnchor(shape); return { left: c.x, right: c.x, top: c.y, bottom: c.y }; }
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }
  function boundsCenter(bounds) { return { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 }; }
  function shapeGroupBounds(shapes) {
    const boxes = shapes.map(shapeBounds).filter(Boolean);
    if (!boxes.length) return { left: 0, right: 0, top: 0, bottom: 0 };
    return { left: Math.min(...boxes.map(box => box.left)), right: Math.max(...boxes.map(box => box.right)), top: Math.min(...boxes.map(box => box.top)), bottom: Math.max(...boxes.map(box => box.bottom)) };
  }
  function drawPlacementCrosshair(point) {
    if (!point || state.exporting) return;
    const arm = 14 / state.zoom, gap = 4 / state.zoom, radius = 8 / state.zoom;
    ctx.save();
    ctx.strokeStyle = '#9fffd7'; ctx.fillStyle = '#9fffd7'; ctx.lineWidth = 1.5 / state.zoom;
    ctx.shadowColor = '#9fffd7'; ctx.shadowBlur = 10 / state.zoom;
    ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(point.x - arm, point.y); ctx.lineTo(point.x - gap, point.y);
    ctx.moveTo(point.x + gap, point.y); ctx.lineTo(point.x + arm, point.y);
    ctx.moveTo(point.x, point.y - arm); ctx.lineTo(point.x, point.y - gap);
    ctx.moveTo(point.x, point.y + gap); ctx.lineTo(point.x, point.y + arm);
    ctx.stroke();
    ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(point.x, point.y, 1.6 / state.zoom, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function selectionBounds(indices) {
    const boxes = indices.map(index => shapeBounds(state.shapes[index])).filter(Boolean);
    if (!boxes.length) return null;
    return { left: Math.min(...boxes.map(box => box.left)), right: Math.max(...boxes.map(box => box.right)), top: Math.min(...boxes.map(box => box.top)), bottom: Math.max(...boxes.map(box => box.bottom)) };
  }
  function scaledShape(shape, factor, origin) {
    const copy = JSON.parse(JSON.stringify(shape));
    const scalePoint = point => ({ x: origin.x + (point.x - origin.x) * factor, y: origin.y + (point.y - origin.y) * factor });
    if (copy.c) copy.c = scalePoint(copy.c);
    if (copy.a) { copy.a = scalePoint(copy.a); copy.b = scalePoint(copy.b); }
    if (copy.points) copy.points = copy.points.map(scalePoint);
    if (copy.snapPoints) copy.snapPoints = copy.snapPoints.map(scalePoint);
    if (Number.isFinite(copy.r)) copy.r *= factor;
    if (Number.isFinite(copy.w)) copy.w *= factor;
    if (Number.isFinite(copy.h)) copy.h *= factor;
    return copy;
  }
  function invertedShape(shape, origin) {
    const copy = JSON.parse(JSON.stringify(shape));
    const invertPoint = point => ({ x: point.x, y: origin.y * 2 - point.y });
    if (copy.c) copy.c = invertPoint(copy.c);
    if (copy.a) { copy.a = invertPoint(copy.a); copy.b = invertPoint(copy.b); }
    if (copy.points) copy.points = copy.points.map(invertPoint);
    if (copy.snapPoints) copy.snapPoints = copy.snapPoints.map(invertPoint);
    if (Number.isFinite(copy.angle)) copy.angle = -copy.angle;
    if (Number.isFinite(copy.rotation)) copy.rotation = -copy.rotation;
    return copy;
  }
  function transformMulti(mode, factor = 1) {
    const indices = state.multiSelected.filter(index => isCopyable(state.shapes[index]));
    const bounds = selectionBounds(indices); if (!bounds) return;
    snapshot(); const origin = boundsCenter(bounds);
    indices.forEach(index => { state.shapes[index] = mode === 'rotate' ? rotatedShape(state.shapes[index], factor, origin) : scaledShape(state.shapes[index], factor, origin); });
    scheduleSave(); draw();
  }
  function copySelectionForPlacement(startPlacement = true) {
    const indices = state.multiSelected.length ? state.multiSelected : state.selected >= 0 ? [state.selected] : [];
    let shapes = indices.map(index => state.shapes[index]).filter(isCopyable);
    if (!shapes.length) { const ready = copySource(); if (ready) shapes = [ready]; }
    if (!shapes.length) return;
    if (state.multiSelected.length) rememberLassoGroup(shapes);
    const bounds = shapeGroupBounds(shapes);
    const center = boundsCenter(bounds);
    state.clipboardShapes = shapes.map(shape => { const copy = translatedShape(shape, -center.x, -center.y); delete copy.id; return copy; });
    state.pasteSingle = false; state.pasteLabel = '';
    if (!startPlacement) { draw(); return; }
    startPasteMode({ x: center.x + Math.max(state.gridSize, (bounds.right - bounds.left) / 2), y: center.y }); notifyLearningAction('tool', 'copy');
  }
  function startPasteMode(suggestion) {
    if (!state.clipboardShapes.length) return;
    touchPlacementCandidate = null;
    state.selected = -1; state.multiSelected = []; state.tool = 'paste'; state.pasteGhosts = []; state.snapTargets = []; state.copyPanelOpen = false; state.pasteCount = 0; state.pasteExcludedIndices = new Set(); state.pasteLastRaw = null;
    $('#pasteCount').textContent = '0 placed';
    if (!state.pasteSingle) { $('#pasteToolbar b').textContent = 'Place copies'; $('#pasteToolbar small').textContent = 'Tap to place or drag and release'; }
    $('#cancelPasteBtn').textContent = state.pasteSingle ? 'Cancel' : 'Done';
    const rect = canvas.getBoundingClientRect();
    if (suggestion) {
      const preview = shapeGroupBounds(state.clipboardShapes);
      const halfWidth = (preview.right - preview.left) / 2;
      const halfHeight = (preview.bottom - preview.top) / 2;
      const start = screenToWorld(rect.left, rect.top), end = screenToWorld(rect.right, rect.bottom);
      const fit = (value, low, high, half) => low + half < high - half
        ? Math.max(low + half, Math.min(high - half, value))
        : (low + high) / 2;
      suggestion = { x: fit(suggestion.x, start.x, end.x, halfWidth), y: fit(suggestion.y, start.y, end.y, halfHeight) };
    }
    updatePasteGhost(suggestion || screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2));
    $$('.tool[data-tool]').forEach(button => button.classList.remove('active')); $('#toolBadge').textContent = 'Paste'; canvas.style.cursor = 'crosshair'; draw();
  }
  let pasteAim;
  function updatePasteGhost(raw) {
    pasteAim = raw;
    if (state.pasteLastRaw && dist(raw, state.pasteLastRaw) > 20 / state.zoom) { state.pasteExcludedIndices = new Set(); state.pasteLastRaw = null; }
    const result = snapShapeGroup(state.clipboardShapes, raw.x, raw.y, state.pasteExcludedIndices);
    state.pasteGhosts = result.shapes; state.snapTargets = result.matches;
  }
  function placeClipboard(raw) {
    if (!state.clipboardShapes.length) return;
    if (!state.pasteGhosts.length && raw) updatePasteGhost(raw);
    if (!state.pasteGhosts.length) return;
    const position = boundsCenter(shapeGroupBounds(state.pasteGhosts));
    if (!state.pasteSingle && state.pasteLastRaw && dist(position, state.pasteLastRaw) < .1 / state.zoom) {
      $('#pasteCount').textContent = 'Aim at another point';
      return;
    }
    ensureWritableLayer(); snapshot(); const start = state.shapes.length;
    state.pasteGhosts.forEach(source => { const shape = JSON.parse(JSON.stringify(source)); shape.layerId = state.activeLayerId; delete shape.id; ensureShapeId(shape); state.shapes.push(shape); });
    state.pasteCount += 1; $('#pasteCount').textContent = `${state.pasteCount} placed`;
    if (state.pasteSingle) {
      const placedPatternId = patternCatalog.find(pattern => pattern.name === state.pasteLabel)?.id;
      const indices = Array.from({ length: state.shapes.length - start }, (_, offset) => start + offset);
      const placedShapes = indices.map(index => state.shapes[index]); rememberLassoGroup(placedShapes);
      state.selected = -1; state.multiSelected = indices; state.tool = 'lasso'; state.pasteGhosts = []; state.snapTargets = []; state.clipboardShapes = [];
      state.pasteSingle = false; state.pasteLabel = ''; state.copyPanelOpen = false;
      $$('.tool[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === 'lasso'));
      $('#toolBadge').textContent = 'Lasso'; canvas.style.cursor = 'crosshair'; scheduleSave(); draw();
      if (placedPatternId) notifyLearningAction('template', placedPatternId);
      return;
    }
    state.pasteExcludedIndices = new Set(state.shapes.map((shape, index) => index).slice(start)); state.pasteLastRaw = position;
    state.selected = -1; state.multiSelected = []; state.pasteGhosts = []; state.snapTargets = [];
    canvas.style.cursor = 'crosshair';
    scheduleSave(); draw();
  }
  function drawLasso() {
    if (!state.lassoStart || !state.lassoCurrent || state.exporting) return;
    const left = Math.min(state.lassoStart.x, state.lassoCurrent.x), top = Math.min(state.lassoStart.y, state.lassoCurrent.y);
    ctx.save(); ctx.fillStyle = 'rgba(159,255,215,.07)'; ctx.strokeStyle = '#9fffd7'; ctx.lineWidth = 1 / state.zoom; ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
    ctx.fillRect(left, top, Math.abs(state.lassoCurrent.x - state.lassoStart.x), Math.abs(state.lassoCurrent.y - state.lassoStart.y)); ctx.strokeRect(left, top, Math.abs(state.lassoCurrent.x - state.lassoStart.x), Math.abs(state.lassoCurrent.y - state.lassoStart.y)); ctx.restore();
  }
  function translatedShape(shape, dx, dy) {
    const copy = JSON.parse(JSON.stringify(shape));
    if (copy.c) { copy.c.x += dx; copy.c.y += dy; }
    if (copy.a) { copy.a.x += dx; copy.a.y += dy; copy.b.x += dx; copy.b.y += dy; }
    if (copy.points) copy.points = copy.points.map(point => ({ x: point.x + dx, y: point.y + dy }));
    if (copy.snapPoints) copy.snapPoints = copy.snapPoints.map(point => ({ x: point.x + dx, y: point.y + dy }));
    return copy;
  }
  function updateSelectionUI() {
    const selected = state.shapes[state.selected], shape = copySource();
    const visible = isCopyable(shape), hasCopyableShapes = state.shapes.some(isCopyable);
    const hasMulti = state.multiSelected.length > 0;
    $('#selectionActions').hidden = !state.copyPanelOpen || state.repeatMode || hasMulti || state.tool === 'paste';
    $('#multiActions').hidden = !hasMulti || state.tool === 'paste';
    $('#pasteToolbar').hidden = state.tool !== 'paste';
    $('#pastePreviewBtn').disabled = !state.pasteGhosts.length;
    $('#repeatPreviewBtn').disabled = !state.repeatGhost || state.phaseConflict;
    if (hasMulti) $('#multiSelectionLabel').textContent = `${state.multiSelected.length} shape${state.multiSelected.length === 1 ? '' : 's'} selected`;
    $('#repeatToolbar').hidden = !state.repeatMode;
    $('#copyPickerToolbar').hidden = state.tool !== 'copy-pick';
    $('#copySelectedBtn').disabled = !visible;
    $('#repeatCopyBtn').disabled = !visible;
    $('#copyToolBtn').disabled = !hasCopyableShapes;
    $('#copyToolBtn').classList.toggle('active', state.tool === 'copy-pick');
    $('#copyToolBtn').title = hasCopyableShapes ? 'Choose any drawn shape to repeat' : 'Draw a shape first';
    const shapeName = visible ? shape.name || shape.type[0].toUpperCase() + shape.type.slice(1) : '';
    $('#selectionLabel').textContent = visible ? `${shapeName} ${selected === shape ? 'selected' : 'ready to copy'}` : 'Select a shape to copy';
    const dimensions = state.tool === 'select' && isCopyable(selected) ? exactShapeDimensions(selected) : null;
    $('#editShapeBtn').hidden = !hasEditableDimensions(dimensions);
    if (selected?.type === 'circle' && dimensions) {
      const unit = state.lastDimensionUnit || state.units;
      $('#selectionLabel').textContent = `Circle · R ${liveValue(selected.r, unit)} ${unit}`;
    }
    $('#selectionMore').hidden = !isTransformable(selected);
    if ($('#selectionActions').hidden || $('#selectionMore').hidden) $('#selectionMore').open = false;
    $('#transformControls').hidden = !isTransformable(selected);
    $('#centerMarkBtn').hidden = !isTransformable(selected);
    $('#centerMarkBtn').classList.toggle('active', Boolean(selected?.centerMark));
    $('#centerMarkBtn').setAttribute('aria-pressed', String(Boolean(selected?.centerMark)));
    $('#centerMarkBtn').textContent = selected?.centerMark ? '⌖ Center shown' : '⌖ Mark center';
    const imageSelected = isCopyable(selected) && selected.type === 'image';
    $('#imageOptions').hidden = !imageSelected;
    if (imageSelected) { $('#imageOpacity').value = Math.round((shape.opacity ?? .45) * 100); $('#imageOpacityOutput').textContent = `${$('#imageOpacity').value}%`; }
  }
  function toggleSelectedCenterMark() {
    const shape = state.shapes[state.selected]; if (!isTransformable(shape)) return;
    snapshot(); shape.centerMark = !shape.centerMark; scheduleSave(); draw();
  }
  function isTransformable(shape) { return isCopyable(shape) && shape.type !== 'measure'; }
  function selectedRotationGrip() {
    const shape = state.shapes[state.selected];
    if (state.tool !== 'select' || shapeEdit || !isTransformable(shape)) return null;
    const center = shapeAnchor(shape), rect = canvas.getBoundingClientRect();
    const points = shape.points || (shape.type === 'line' ? [shape.a, shape.b] :
      ['rectangle', 'image', 'fill'].includes(shape.type) ? boxCorners(shape) : []);
    const radius = shape.r ?? points.reduce((furthest, point) => Math.max(furthest, dist(point, center)), 0);
    const arm = (shapeRotation?.arm || Math.min(115, Math.max(32, radius * state.zoom + 23))) / state.zoom;
    const target = rotatedPoint({ x: center.x, y: center.y - arm }, center, shape.rotation || 0);
    const screen = worldToScreen(target);
    return { ...screenToWorld(rect.left + Math.max(18, Math.min(rect.width - 18, screen.x)),
      rect.top + Math.max(18, Math.min(rect.height - 18, screen.y))), arm: arm * state.zoom };
  }
  function pointerAngle(point, center) { return Math.atan2(point.y - center.y, point.x - center.x); }
  function dragAngle(point, center, start, steps) {
    const delta = pointerAngle(point, center) - start;
    return steps ? Math.round(delta / steps) * steps : delta;
  }
  function rotatedPoint(point, center, radians) {
    const dx = point.x - center.x, dy = point.y - center.y, cosine = Math.cos(radians), sine = Math.sin(radians);
    return { x: center.x + dx * cosine - dy * sine, y: center.y + dx * sine + dy * cosine };
  }
  function rotatedShape(shape, radians, pivot = shapeAnchor(shape)) {
    const center = shapeAnchor(shape), rotatedCenter = rotatedPoint(center, pivot, radians);
    const transformed = translatedShape(shape, rotatedCenter.x - center.x, rotatedCenter.y - center.y);
    if (transformed.type === 'polygon') transformed.angle = (transformed.angle || 0) + radians;
    if (transformed.points) transformed.points = transformed.points.map(point => rotatedPoint(point, rotatedCenter, radians));
    if (transformed.type === 'line') {
      transformed.a = rotatedPoint(transformed.a, rotatedCenter, radians);
      transformed.b = rotatedPoint(transformed.b, rotatedCenter, radians);
    }
    if (transformed.snapPoints) transformed.snapPoints = transformed.snapPoints.map(point => rotatedPoint(point, rotatedCenter, radians));
    transformed.rotation = ((transformed.rotation || 0) + radians) % (2 * Math.PI);
    return transformed;
  }
  let shapeEdit = null;
  const degreesPerRadian = 180 / Math.PI;

  function exactShapeDimensions(shape) {
    switch (shape.type) {
      case 'circle': return { label: 'Diameter', size: shape.r * 2 };
      case 'rectangle': return {
        label: 'Width', size: Math.abs(shape.b.x - shape.a.x),
        height: Math.abs(shape.b.y - shape.a.y), rotation: shape.rotation || 0
      };
      case 'line': return { label: 'Length', size: dist(shape.a, shape.b), rotation: pointerAngle(shape.b, shape.a) };
      case 'triangle': return {
        label: 'Base length', size: dist(shape.points[0], shape.points[1]), rotation: pointerAngle(shape.points[1], shape.points[0])
      };
      case 'polygon':
        if (shape.sides === 4 && shape.name === 'Square') {
          return { label: 'Side length', size: shape.r * Math.SQRT2, rotation: (shape.angle || 0) + Math.PI / 4 };
        }
        return { label: 'Circumdiameter', size: shape.r * 2, rotation: shape.angle || 0 };
      default: return null;
    }
  }

  function hasEditableDimensions(dimensions) {
    return Boolean(dimensions && Number.isFinite(dimensions.size) && dimensions.size > 0
      && (dimensions.height === undefined || (Number.isFinite(dimensions.height) && dimensions.height > 0)));
  }

  function canKeepShapeEdit() {
    const { source, index } = shapeEdit;
    return state.tool === 'select' && state.selected === index && state.shapes[index] === source
      && state.copyPanelOpen && !state.multiSelected.length && isCopyable(source);
  }

  function closeShapeEdit() {
    shapeEdit = null;
    $('#shapeEditForm').hidden = true;
    $('#editShapeBtn').setAttribute('aria-expanded', 'false');
  }

  function showShapeEdit() {
    const source = state.shapes[state.selected];
    if (!isCopyable(source) || state.tool !== 'select') return;
    const dimensions = exactShapeDimensions(source);
    if (!hasEditableDimensions(dimensions)) return;
    const unit = state.lastDimensionUnit || state.units;
    shapeEdit = { source, index: state.selected, dimensions, unit, preview: null };
    $('#selectionMore').open = false;
    $('#shapeEditTitle').textContent = `Edit ${source.name || (source.type === 'polygon' ? 'polygon' : source.type)}`;
    $('#shapeEditSizeLabel').textContent = dimensions.label;
    $('#shapeEditUnit').value = unit;
    $('#shapeEditSize').value = displayShapeEditSize(dimensions.size, unit);
    $('#shapeEditHeight').value = dimensions.height === undefined ? '' : displayShapeEditSize(dimensions.height, unit);
    $('#shapeEditAngle').value = dimensions.rotation === undefined ? '' : Number((dimensions.rotation * degreesPerRadian).toPrecision(12));
    for (const [field, enabled] of [['Height', dimensions.height !== undefined], ['Angle', dimensions.rotation !== undefined]]) {
      $('#shapeEdit' + field + 'Field').hidden = !enabled;
      $('#shapeEdit' + field).disabled = !enabled;
      $('#shapeEdit' + field).required = enabled;
    }
    $('#shapeEditForm').hidden = false;
    $('#editShapeBtn').setAttribute('aria-expanded', 'true');
    updateShapeEditPreview();
    if (shapeEdit) $('#shapeEditTitle').focus({ preventScroll: true });
  }

  function displayShapeEditSize(value, unit) {
    return Number(fromWorldUnits(value, unit).toPrecision(12));
  }

  function nearlySameSize(first, second) {
    return Math.abs(first - second) <= Math.max(Math.abs(first), Math.abs(second)) * 1e-11;
  }

  function editedShape() {
    const { source, dimensions, unit } = shapeEdit;
    const size = toWorldUnits($('#shapeEditSize').valueAsNumber, unit);
    const height = dimensions.height === undefined ? undefined : toWorldUnits($('#shapeEditHeight').valueAsNumber, unit);
    const degrees = dimensions.rotation === undefined ? 0 : $('#shapeEditAngle').valueAsNumber;
    if (!size || height === 0 || !Number.isFinite(degrees)) return null;
    const scale = nearlySameSize(size, dimensions.size) ? 1 : size / dimensions.size;
    const heightScale = height === undefined || nearlySameSize(height, dimensions.height) ? 1 : height / dimensions.height;
    let turn = dimensions.rotation === undefined ? 0 : ((degrees % 360) / degreesPerRadian - dimensions.rotation) % (2 * Math.PI);
    if (Math.abs(Math.sin(turn / 2)) < 1e-11) turn = 0;
    if (![scale, heightScale].every(Number.isFinite)) return null;
    if (scale === 1 && heightScale === 1 && !turn) return source;
    const center = shapeAnchor(source);
    let changed;
    if (source.type === 'rectangle') {
      const resizeCorner = point => ({
        x: center.x + (point.x - center.x) * scale,
        y: center.y + (point.y - center.y) * heightScale
      });
      changed = { ...source, a: resizeCorner(source.a), b: resizeCorner(source.b) };
    } else {
      changed = scale === 1 ? { ...source } : scaledShape(source, scale, center);
    }
    if (turn) changed = rotatedShape(changed, turn);
    if (!Object.values(shapeBounds(changed)).every(Number.isFinite) || !hasEditableDimensions(exactShapeDimensions(changed))) return null;
    delete changed.recallLabel;
    return changed;
  }

  function updateShapeEditPreview() {
    if (!shapeEdit) return;
    const changed = editedShape();
    shapeEdit.preview = changed === shapeEdit.source ? null : changed;
    $('#shapeEditError').hidden = Boolean(changed);
    $('#applyShapeEdit').disabled = !shapeEdit.preview;
    draw();
  }

  function convertShapeEditUnit() {
    if (!shapeEdit) return;
    const unit = $('#shapeEditUnit').value;
    for (const input of [$('#shapeEditSize'), $('#shapeEditHeight')]) {
      const value = input.valueAsNumber;
      if (!input.disabled && Number.isFinite(value)) {
        const world = value / unitFactors[shapeEdit.unit];
        const converted = displayShapeEditSize(world, unit);
        if (Number.isFinite(converted)) input.value = converted;
      }
    }
    shapeEdit.unit = unit;
    window.getSelection()?.removeAllRanges();
    updateShapeEditPreview();
  }

  function endShapeEdit(apply = false) {
    if (!shapeEdit) return;
    if (apply && canKeepShapeEdit()) {
      const changed = editedShape();
      if (!changed || changed === shapeEdit.source) return;
      snapshot();
      state.shapes[shapeEdit.index] = changed;
      rememberCopySource(changed);
      state.snapTargets = [];
      scheduleSave();
    }
    closeShapeEdit();
    draw();
    $('#editShapeBtn').focus({ preventScroll: true });
  }

  function transformSelected(mode, degrees) {
    const source = state.shapes[state.selected]; if (!isTransformable(source)) return;
    if (mode === 'rotate' && (!Number.isFinite(degrees) || degrees % 360 === 0)) return;
    snapshot(); const center = shapeAnchor(source);
    const transformed = mode === 'scale' ? scaledShape(source, degrees, center) : mode === 'invert' ? invertedShape(source, center) : rotatedShape(source, degrees * Math.PI / 180);
    state.shapes[state.selected] = transformed; rememberCopySource(transformed);
    state.snapTargets = []; scheduleSave(); draw();
  }
  function repeatSource() { return state.shapes.find(shape => shape.id === state.repeatSourceId && isCopyable(shape)); }
  function sameRepeatPlacement(first, second) {
    if (!first || !second || first.type !== second.type) return false;
    const tolerance = Math.max(.001, .35 / Math.max(state.zoom, .01));
    const samePoint = (a, b) => Boolean(a && b) && dist(a, b) <= tolerance;
    const sameNumber = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) <= tolerance;
    const samePoints = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((point, index) => samePoint(point, b[index]));
    if (first.type === 'circle') return samePoint(first.c, second.c) && sameNumber(first.r, second.r);
    if (first.type === 'line' || first.type === 'measure') return (samePoint(first.a, second.a) && samePoint(first.b, second.b)) || (samePoint(first.a, second.b) && samePoint(first.b, second.a));
    if (first.type === 'rectangle') {
      const corners = boxCorners(second);
      return boxCorners(first).every(point => corners.some(other => samePoint(point, other)));
    }
    if (first.type === 'polygon') return samePoint(first.c, second.c) && sameNumber(first.r, second.r) && first.sides === second.sides && Math.abs(Math.sin((first.angle || 0) - (second.angle || 0))) <= tolerance;
    if (first.points || second.points) return samePoints(first.points, second.points);
    return samePoint(shapeAnchor(first), shapeAnchor(second));
  }
  function suggestedRepeatPoint(source) {
    const anchor = shapeAnchor(source);
    if (source.type === 'circle') return { x: anchor.x + source.r, y: anchor.y };
    const bounds = shapeBounds(source);
    return { x: anchor.x + Math.max(state.gridSize, (bounds.right - bounds.left) || state.gridSize), y: anchor.y };
  }
  function stopRepeatMode() {
    if (!state.repeatMode) return;
    if (state.selected < 0) state.selected = state.shapes.indexOf(repeatSource());
    touchPlacementCandidate = null;
    state.repeatMode = false; state.repeatSourceId = null; state.repeatGhost = null; state.snapTargets = []; state.phaseConflict = false; state.tool = 'select'; state.copyPanelOpen = Boolean(copySource());
    $$('.tool[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === 'select')); $('#copyToolBtn').classList.remove('active');
    $('#toolBadge').textContent = 'Select'; canvas.style.cursor = 'default'; draw();
  }
  function startRepeatMode(sourceOverride) {
    const source = sourceOverride || copySource(); if (!source) return;
    touchPlacementCandidate = null;
    state.repeatMode = true; state.repeatSourceId = source.id; state.repeatGhost = null; state.repeatCount = 0; state.selected = -1; state.tool = 'repeat'; state.shapeDrag = null; state.draft = null; state.snapTargets = []; state.phaseConflict = false;
    $$('.tool[data-tool]').forEach(button => button.classList.remove('active'));
    $('#copyToolBtn').classList.remove('active');
    $('#repeatLabel').textContent = `Repeat ${shapeDescription(source)}`; $('#repeatCount').textContent = '0 placed'; $('#toolBadge').textContent = 'Repeat';
    canvas.style.cursor = 'crosshair'; hideDimensionPopover();
    // Enter repeat with a visible, precision-snapped preview instead of an
    // invisible copy sitting directly on top of the source shape.
    updateRepeatGhost(suggestedRepeatPoint(source));
    draw();
  }
  function moveRepeatOriginal() {
    const sourceId = state.repeatSourceId;
    stopRepeatMode();
    const index = state.shapes.findIndex(shape => shape.id === sourceId && isCopyable(shape));
    if (index < 0) return;
    state.selected = index; state.copyPanelOpen = true; rememberCopySource(state.shapes[index]);
    $('#selectionLabel').textContent = `${shapeDescription(state.shapes[index])} selected`;
    canvas.style.cursor = 'move'; draw();
  }
  function startCopyPicker() {
    if (!state.shapes.some(isCopyable)) return;
    touchPlacementCandidate = null;
    state.repeatMode = false; state.repeatSourceId = null; state.repeatGhost = null; state.repeatCount = 0;
    state.tool = 'copy-pick'; state.selected = -1; state.copyPickHover = -1; state.copyPanelOpen = false; state.shapeDrag = null; state.draft = null; state.snapTargets = [];
    $$('.tool[data-tool]').forEach(button => button.classList.remove('active')); $('#copyToolBtn').classList.add('active');
    $('#toolBadge').textContent = 'Choose shape'; canvas.style.cursor = 'pointer'; hideDimensionPopover(); draw();
  }
  function snapRepeatedCircle(source, raw) {
    const anchor = source.c;
    const rowHeight = source.r * Math.sqrt(3) / 2;
    const phaseTargets = sacredCircleTargets({ ...source, c: raw }, -1).targets.filter(target => {
      const row = Math.round((target.y - anchor.y) / rowHeight);
      const column = Math.round((target.x - anchor.x) / source.r - row / 2);
      // Use the source circle's lattice, even when the drawing already
      // contains circles placed off phase.
      return Math.hypot(
        target.x - (anchor.x + (column + row / 2) * source.r),
        target.y - (anchor.y + row * rowHeight)
      ) < 1e-7 * source.r;
    });
    const best = bestAnchorMatch([raw], phaseTargets, 20 / state.zoom, .25 / state.zoom);
    const target = best?.target || snapToGrid(raw);
    const shape = translatedShape(source, target.x - anchor.x, target.y - anchor.y);
    shape.c = { x: target.x, y: target.y };
    const matches = best || target.snapped ? [{ x: target.x, y: target.y, kind: target.kind || target.snapKind, snapped: true }] : [];
    return { shape, matches };
  }
  let repeatAim;
  function updateRepeatGhost(raw) {
    repeatAim = raw;
    const source = repeatSource(); if (!source) { stopRepeatMode(); return; }
    const anchor = shapeAnchor(source);
    const result = state.snap && source.type === 'circle' && source.r > 0
      ? snapRepeatedCircle(source, raw)
      : snapTranslatedShape(source, raw.x - anchor.x, raw.y - anchor.y, -1);
    state.repeatGhost = result.shape; state.snapTargets = result.matches; state.phaseConflict = Boolean(result.phaseConflict);
  }
  function placeRepeatCopy() {
    if (!state.repeatGhost) return;
    if (state.phaseConflict) { $('#repeatCount').textContent = 'Aim at another point'; return; }
    if (state.shapes.some(shape => shapeIsVisible(shape) && sameRepeatPlacement(shape, state.repeatGhost))) {
      $('#repeatCount').textContent = 'Aim at another point';
      draw();
      return;
    }
    snapshot(); const duplicate = JSON.parse(JSON.stringify(state.repeatGhost)); delete duplicate.id; ensureShapeId(duplicate);
    if (duplicate.type === 'circle') duplicate.centerMark = true;
    state.shapes.push(duplicate); state.selected = state.shapes.length - 1; rememberCopySource(duplicate); state.repeatCount++;
    if (firstDrawing?.step === 'copy' && state.repeatSourceId === firstDrawing.circleId) setFirstDrawingStep('export');
    state.repeatGhost = null; state.snapTargets = [];
    $('#repeatCount').textContent = `${state.repeatCount} placed`; scheduleSave(); draw();
  }
  function duplicateSelected() {
    const source = copySource();
    if (!source) return;
    snapshot();
    state.tool = 'select'; state.draft = null; state.shapeDrag = null; state.snapTargets = []; hideDimensionPopover();
    $$('.tool[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === 'select'));
    $('#toolBadge').textContent = 'Select'; $('#sidesField').classList.remove('visible'); canvas.style.cursor = 'default';
    const duplicate = translatedShape(source, state.gridSize, 0);
    delete duplicate.id; ensureShapeId(duplicate);
    if (duplicate.type === 'circle') duplicate.centerMark = true;
    state.shapes.push(duplicate);
    state.selected = state.shapes.length - 1;
    rememberCopySource(duplicate);
    state.copyPanelOpen = true;
    scheduleSave(); draw();
  }

  function historyState() { return { shapes: state.shapes, layers: state.layers, activeLayerId: state.activeLayerId }; }
  function restoreHistory(raw) {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) state.shapes = data.map(ensureShapeId);
    else {
      state.layers = Array.isArray(data.layers) && data.layers.length ? data.layers : state.layers;
      state.activeLayerId = data.activeLayerId && state.layers.some(layer => layer.id === data.activeLayerId) ? data.activeLayerId : state.layers[0].id;
      state.shapes = Array.isArray(data.shapes) ? data.shapes.map(shape => ensureShapeId({ ...shape, layerId: shape.layerId || state.layers[0].id })) : [];
    }
  }
  function snapshot() { state.undo.push(JSON.stringify(historyState())); if (state.undo.length > 50) state.undo.shift(); state.redo = []; }
  function commit(shape) {
    snapshot(); shape.layerId = state.activeLayerId; ensureShapeId(shape); state.shapes.push(shape); state.selected = state.shapes.length - 1; state.multiSelected = []; state.draft = null;
    rememberCopySource(shape);
    if (shape.type === 'circle' && firstDrawing?.step === 'circle') {
      firstDrawing.circleId = shape.id;
      setFirstDrawingStep('copy');
    }
    state.copyPanelOpen = true;
    if (shape.type !== 'measure') rememberShape(shape);
    hideDimensionPopover(); scheduleSave(); notifyLearningAction('shape', shape.type === 'polygon' && shape.sides === 3 ? 'triangle' : shape.type);
    if (shape.type === 'measure' || shape.type === 'line') draw(); else startRepeatMode(shape);
  }
  function undo() { if (!state.undo.length) return; state.redo.push(JSON.stringify(historyState())); restoreHistory(state.undo.pop()); state.selected = -1; state.multiSelected = []; renderLayers(); scheduleSave(); draw(); }
  function redo() { if (!state.redo.length) return; state.undo.push(JSON.stringify(historyState())); restoreHistory(state.redo.pop()); state.selected = -1; state.multiSelected = []; renderLayers(); scheduleSave(); draw(); }
  function savedState() {
    return {
      shapes: state.shapes, layers: state.layers, activeLayerId: state.activeLayerId,
      grid: state.grid, gridSnap: state.gridSnap, gridType: state.gridType, gridValue: state.gridValue, gridUnit: state.gridUnit,
      units: state.units, dimensionMemory: state.dimensionMemory, recentShapes: state.recentShapes, lassoGroups: state.lassoGroups,
      lastDimensionMode: state.lastDimensionMode, lastDimensionUnit: state.lastDimensionUnit,
      lastCopyId: state.lastCopyId, canvasPreset: state.canvasPreset, canvasWidth: state.canvasWidth,
      canvasHeight: state.canvasHeight, canvasUnit: state.canvasUnit, ruler: state.ruler,
      starterSize: state.starterSize, starterUnit: state.starterUnit, stroke: state.stroke, strokeWidth: state.strokeWidth, fillOpacity: state.fillOpacity,
      recentFillColors: state.recentFillColors,
      view: { pan: state.pan, zoom: state.zoom }
    };
  }
  function archiveRecoverySnapshot(raw) {
    if (!raw || raw.length > 1500000) return;
    try {
      const entries = JSON.parse(localStorage.getItem(RECOVERY_KEY) || '[]');
      if (entries[0]?.document === raw) return;
      entries.unshift({ savedAt: new Date().toISOString(), document: raw });
      localStorage.setItem(RECOVERY_KEY, JSON.stringify(entries.slice(0, 5)));
    } catch (error) { console.warn('Could not create recovery snapshot', error); }
  }
  function persistState() {
    clearTimeout(saveTimer);
    try {
      const next = JSON.stringify(savedState()), previous = localStorage.getItem(STORAGE_KEY);
      if (previous && previous !== next && Date.now() - lastRecoveryAt > 60000) { archiveRecoverySnapshot(previous); lastRecoveryAt = Date.now(); }
      localStorage.setItem(STORAGE_KEY, next);
      $('#saveState').lastChild.textContent = ' Saved locally';
    } catch (error) { console.warn('Could not save drawing', error); $('#saveState').lastChild.textContent = ' Storage full · export a copy'; }
  }
  function scheduleSave() {
    $('#saveState').lastChild.textContent = ' Saving…'; clearTimeout(saveTimer);
    saveTimer = setTimeout(persistState, 350);
  }
  function restoreDocument(data, restoreView = false) {
      if (!data || typeof data !== 'object') return false;
      if (data.layers?.length) state.layers = data.layers;
      if (data.activeLayerId && state.layers.some(layer => layer.id === data.activeLayerId)) state.activeLayerId = data.activeLayerId;
      if (data.shapes) state.shapes = data.shapes.map(shape => ensureShapeId({ ...shape, layerId: shape.layerId || state.layers[0].id }));
      if (data.gridType) state.gridType = data.gridType;
      state.gridValue = positiveNumber(data.gridValue, positiveNumber(data.gridSize, 1));
      state.gridUnit = data.gridValue ? safeUnit(data.gridUnit) : data.gridSize ? 'units' : 'in';
      if (data.units) state.units = safeUnit(data.units);
      if (data.dimensionMemory) state.dimensionMemory = data.dimensionMemory;
      if (Array.isArray(data.recentShapes)) state.recentShapes = data.recentShapes.slice(0, 8);
      if (Array.isArray(data.lassoGroups)) state.lassoGroups = data.lassoGroups;
      if (data.lastDimensionMode) state.lastDimensionMode = { ...state.lastDimensionMode, ...data.lastDimensionMode };
      if (data.lastDimensionUnit) state.lastDimensionUnit = safeUnit(data.lastDimensionUnit);
      if (data.lastCopyId) state.lastCopyId = data.lastCopyId;
      if (data.canvasPreset) state.canvasPreset = data.canvasPreset;
      if (data.canvasWidth > 0) state.canvasWidth = data.canvasWidth;
      if (data.canvasHeight > 0) state.canvasHeight = data.canvasHeight;
      if (data.canvasUnit) state.canvasUnit = safeUnit(data.canvasUnit, 'in');
      if (data.ruler) {
        const savedRuler = data.ruler;
        const legacyDefault = savedRuler.lengthCustomized === undefined && savedRuler.unit === 'in' && savedRuler.lengthValue === 4;
        state.ruler = {
          ...state.ruler, ...savedRuler,
          c: { ...state.ruler.c, ...(savedRuler.c || {}) },
          lengthValue: legacyDefault ? 12 : savedRuler.lengthValue,
          lengthCustomized: savedRuler.lengthCustomized === true,
          visible: false
        };
      }
      if (data.starterSize > 0) state.starterSize = data.starterSize;
      if (data.starterUnit) state.starterUnit = safeUnit(data.starterUnit, 'in');
      if (/^#[0-9a-f]{6}$/i.test(data.stroke || '')) state.stroke = data.stroke;
      if (data.strokeWidth > 0) state.strokeWidth = Math.min(12, data.strokeWidth);
      state.recentFillColors = Array.isArray(data.recentFillColors) ? data.recentFillColors.filter(color => /^#[0-9a-f]{6}$/i.test(color)).slice(0, 8) : [];
      if (data.fillOpacity > 0) state.fillOpacity = Math.min(1, data.fillOpacity);
      if (restoreView && data.view?.pan && Number.isFinite(data.view.pan.x) && Number.isFinite(data.view.pan.y)) state.pan = { x: data.view.pan.x, y: data.view.pan.y };
      if (restoreView && Number.isFinite(data.view?.zoom)) state.zoom = clampZoom(data.view.zoom);
      state.grid = data.grid !== false; state.gridSnap = typeof data.gridSnap === 'boolean' ? data.gridSnap : state.grid;
      state.snap = true; syncRulerLength();
      if (!state.lastCopyId && state.shapes.length) rememberCopySource(state.shapes.at(-1));
      return true;
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY)); if (!data) return;
      restoreDocument(data, true);
    } catch (error) { console.warn('Could not restore drawing', error); }
  }
  function shapeDescription(shape) {
    if (shape.recallLabel) return shape.recallLabel;
    const unit = state.lastDimensionUnit || state.units;
    const value = number => Number(fromWorldUnits(number, unit).toFixed(3));
    if (shape.type === 'circle') return `Circle · Ø ${value(shape.r * 2)} ${unit}`;
    if (shape.type === 'line') return `Line · ${value(dist(shape.a, shape.b))} ${unit}`;
    if (shape.type === 'rectangle') return `Rectangle · ${value(Math.abs(shape.b.x - shape.a.x))} × ${value(Math.abs(shape.b.y - shape.a.y))} ${unit}`;
    if (shape.type === 'triangle') return `Triangle · ${value(dist(shape.points[0], shape.points[1]))} ${unit} · ${(shape.angles || []).map(angle => `${Number(angle.toFixed(1))}°`).join(' / ')}`;
    if (shape.type === 'image') return shape.name || 'Imported sketch';
    if (shape.type === 'polygon') return `${shape.name || `${shape.sides}-sided polygon`} · span ${value(shape.r * 2)} ${unit}`;
    return shape.name || shape.type;
  }
  function rememberShape(shape) {
    const anchor = shapeAnchor(shape), preset = translatedShape(shape, -anchor.x, -anchor.y);
    delete preset.id; delete preset.layerId; delete preset.centerMark;
    preset.recallLabel = shapeDescription(shape);
    const signature = JSON.stringify({ ...preset, recallLabel: undefined });
    state.recentShapes = state.recentShapes.filter(item => JSON.stringify({ ...item, recallLabel: undefined }) !== signature);
    state.recentShapes.unshift(preset);
    state.recentShapes = state.recentShapes.slice(0, 8);
    renderRecall();
  }
  function lassoGroupLabel(shapes) {
    const names = shapes.reduce((counts, shape) => {
      const name = shape.name || (shape.type === 'polygon' ? `${shape.sides}-sided polygon` : shape.type);
      counts[name] = (counts[name] || 0) + 1; return counts;
    }, {});
    const summary = Object.entries(names).map(([name, count]) => `${count} ${name}${count === 1 ? '' : 's'}`).join(' + ');
    return `Lasso group · ${summary}`;
  }
  function rememberLassoGroup(shapes) {
    if (!shapes.length) return;
    const center = boundsCenter(shapeGroupBounds(shapes));
    const normalized = shapes.map(shape => {
      const copy = translatedShape(shape, -center.x, -center.y);
      delete copy.id; delete copy.layerId; delete copy.centerMark; delete copy.recallLabel;
      return copy;
    });
    const preset = { type: 'group', shapes: normalized, recallLabel: lassoGroupLabel(shapes) };
    const signature = JSON.stringify(normalized);
    state.lassoGroups = state.lassoGroups.filter(item => JSON.stringify(item.shapes) !== signature);
    state.lassoGroups.unshift(preset); renderRecall(); scheduleSave();
  }
  function renderRecall() {
    const list = $('#recallList'), empty = $('#recallEmpty');
    if (!list || !empty) return;
    const groups = state.lassoGroups.map((shape, index) => `<button class="recall-item recall-group" type="button" data-recall-kind="group" data-recall-index="${index}"><i>⌖</i><span><b>${escapeHTML(shapeDescription(shape))}</b><small>Paste this complete lasso selection</small></span></button>`).join('');
    const shapes = state.recentShapes.map((shape, index) => `<button class="recall-item" type="button" data-recall-kind="shape" data-recall-index="${index}"><i>${shape.type === 'circle' ? '○' : shape.type === 'line' ? '╱' : shape.type === 'triangle' ? '△' : shape.type === 'rectangle' ? '▭' : '◇'}</i><span>${escapeHTML(shapeDescription(shape))}</span></button>`).join('');
    empty.hidden = Boolean(state.lassoGroups.length || state.recentShapes.length);
    list.innerHTML = groups + shapes;
  }
  function recallShape(index, kind = 'shape') {
    if (kind === 'group') {
      const preset = state.lassoGroups[index]; if (!preset?.shapes?.length) return;
      state.clipboardShapes = JSON.parse(JSON.stringify(preset.shapes)); $('#recallPopover').hidden = true; startPasteMode(); return;
    }
    const preset = state.recentShapes[index]; if (!preset) return;
    ensureWritableLayer(); snapshot();
    let shape = JSON.parse(JSON.stringify(preset));
    const rect = canvas.getBoundingClientRect(), target = screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const anchor = shapeAnchor(shape), offset = (state.shapes.length % 3) * Math.min(state.gridSize, 36);
    shape = translatedShape(shape, target.x - anchor.x + offset, target.y - anchor.y + offset);
    shape.layerId = state.activeLayerId;
    delete shape.id; ensureShapeId(shape); state.shapes.push(shape); state.selected = state.shapes.length - 1; state.copyPanelOpen = true; rememberCopySource(shape);
    scheduleSave(); draw();
  }
  function segmentDistance(point, a, b) {
    const lengthSquared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    if (!lengthSquared) return dist(point, a);
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / lengthSquared));
    return dist(point, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }
  function pointInTriangle(point, points) {
    const sign = (p, a, b) => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
    const d1 = sign(point, points[0], points[1]), d2 = sign(point, points[1], points[2]), d3 = sign(point, points[2], points[0]);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }
  function hitTest(point) {
    let best = -1, score = 12 / state.zoom;
    state.shapes.forEach((shape, index) => {
      const layer = layerForShape(shape); if (!layer?.visible || layer.locked) return;
      let distance = Infinity;
      if (shape.type === 'circle') {
        const radialDistance = dist(point, shape.c);
        distance = (['eraser', 'lasso'].includes(state.tool) || index === state.selected) && radialDistance <= shape.r ? 0 : Math.abs(radialDistance - shape.r);
      }
      if (shape.type === 'line' || shape.type === 'measure') {
        const lengthSquared = (shape.b.x - shape.a.x) ** 2 + (shape.b.y - shape.a.y) ** 2;
        const t = Math.max(0, Math.min(1, ((point.x - shape.a.x) * (shape.b.x - shape.a.x) + (point.y - shape.a.y) * (shape.b.y - shape.a.y)) / lengthSquared));
        distance = dist(point, { x: shape.a.x + t * (shape.b.x - shape.a.x), y: shape.a.y + t * (shape.b.y - shape.a.y) });
      }
      if (shape.type === 'polygon') {
        const radialDistance = dist(point, shape.c);
        distance = (['eraser', 'lasso'].includes(state.tool) || index === state.selected) && radialDistance <= shape.r ? 0 : Math.abs(radialDistance - shape.r);
      }
      if (shape.type === 'triangle') {
        distance = (['eraser', 'lasso'].includes(state.tool) || index === state.selected) && pointInTriangle(point, shape.points) ? 0 : Math.min(
          segmentDistance(point, shape.points[0], shape.points[1]),
          segmentDistance(point, shape.points[1], shape.points[2]),
          segmentDistance(point, shape.points[2], shape.points[0])
        );
      }
      if (shape.type === 'path' && shape.points?.length > 1) {
        distance = Math.min(...shape.points.slice(1).map((pointB, pointIndex) => segmentDistance(point, shape.points[pointIndex], pointB)));
      }
      if (shape.type === 'image' || shape.type === 'fill') {
        const local = rotatedPoint(point, shape.c, -(shape.rotation || 0));
        const inside = Math.abs(local.x - shape.c.x) <= shape.w / 2 && Math.abs(local.y - shape.c.y) <= shape.h / 2;
        if (inside) distance = 0;
      }
      if (shape.type === 'rectangle') {
        const left = Math.min(shape.a.x, shape.b.x), right = Math.max(shape.a.x, shape.b.x), top = Math.min(shape.a.y, shape.b.y), bottom = Math.max(shape.a.y, shape.b.y);
        const local = rotatedPoint(point, shapeAnchor(shape), -(shape.rotation || 0));
        const inside = local.x >= left && local.x <= right && local.y >= top && local.y <= bottom;
        distance = (['eraser', 'lasso'].includes(state.tool) || index === state.selected) && inside ? 0 :
          Math.min(...shapeSegments(shape).map(segment => segmentDistance(point, segment.a, segment.b)));
      }
      const topmostEraseTie = state.tool === 'eraser' && Number.isFinite(distance) && distance === score;
      if (distance < score || topmostEraseTie) { score = distance; best = index; }
    });
    return best;
  }
  function nearestSegment(point) {
    let best = null, bestDistance = 14 / state.zoom;
    state.shapes.forEach((shape, index) => {
      const layer = layerForShape(shape); if (!layer?.visible || layer.locked || shape.type === 'image' || shape.type === 'fill') return;
      if (shape.type === 'circle') {
        const distance = Math.abs(dist(point, shape.c) - shape.r);
        if (distance < bestDistance) { bestDistance = distance; best = { index, segmentIndex: 0, angle: Math.atan2(point.y - shape.c.y, point.x - shape.c.x) }; }
        return;
      }
      shapeSegments(shape).forEach((segment, segmentIndex) => {
        const distance = segmentDistance(point, segment.a, segment.b);
        if (distance < bestDistance) { bestDistance = distance; best = { index, segmentIndex, segment }; }
      });
    });
    return best;
  }
  function drawSegmentEraseHover() {
    const hover = state.segmentEraseHover; if (!hover || state.exporting) return;
    const shape = state.shapes[hover.index]; if (!shape) return;
    ctx.save(); ctx.strokeStyle = '#ffb17f'; ctx.lineWidth = 4 / state.zoom; ctx.shadowColor = '#ff8e76'; ctx.shadowBlur = 12 / state.zoom; ctx.lineCap = 'round';
    ctx.beginPath();
    if (shape.type === 'circle') { const gap = Math.max(.13, 18 / Math.max(shape.r, 1)); ctx.arc(shape.c.x, shape.c.y, shape.r, hover.angle - gap, hover.angle + gap); }
    else if (hover.segment) { ctx.moveTo(hover.segment.a.x, hover.segment.a.y); ctx.lineTo(hover.segment.b.x, hover.segment.b.y); }
    ctx.stroke(); ctx.restore();
  }
  function eraseShapeSegment(hover) {
    if (!hover) return; const shape = state.shapes[hover.index]; if (!shape) return;
    snapshot(); const replacements = [], common = { color: shape.color, width: shape.width, layerId: shape.layerId };
    if (shape.type === 'circle') {
      const gap = Math.max(.13, 18 / Math.max(shape.r, 1)), count = 80, start = hover.angle + gap, span = Math.PI * 2 - gap * 2;
      const points = Array.from({ length: count + 1 }, (_, index) => ({ x: shape.c.x + Math.cos(start + span * index / count) * shape.r, y: shape.c.y + Math.sin(start + span * index / count) * shape.r }));
      replacements.push({ type: 'path', name: 'Open circle arc', points, closed: false, ...common });
    } else if (shape.type === 'path' && shape.points?.length > 1) {
      const index = hover.segmentIndex;
      if (shape.closed) {
        const points = [...shape.points.slice(index + 1), ...shape.points.slice(0, index + 1)]; if (points.length > 1) replacements.push({ ...shape, points, closed: false });
      } else {
        const left = shape.points.slice(0, index + 1), right = shape.points.slice(index + 1);
        if (left.length > 1) replacements.push({ ...shape, points: left, closed: false });
        if (right.length > 1) replacements.push({ ...shape, points: right, closed: false });
      }
    } else {
      shapeSegments(shape).forEach((segment, index) => { if (index !== hover.segmentIndex) replacements.push({ type: 'line', a: { ...segment.a }, b: { ...segment.b }, name: `${shape.name || shape.type} segment`, ...common }); });
    }
    replacements.forEach(replacement => { delete replacement.id; ensureShapeId(replacement); });
    state.shapes.splice(hover.index, 1, ...replacements); state.selected = -1; state.multiSelected = []; state.segmentEraseHover = null;
    scheduleSave(); draw();
  }

  function addLayer(name) {
    const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    state.layers.push({ id, name: name || `Geometry ${state.layers.length + 1}`, visible: true, locked: false }); state.activeLayerId = id;
    renderLayers(); scheduleSave(); draw(); return state.layers.at(-1);
  }
  function ensureWritableLayer() { return activeLayer()?.locked ? addLayer() : activeLayer(); }
  function renderLayers() {
    $('#layerList').innerHTML = state.layers.map(layer => `
      <div class="layer-row ${layer.id === state.activeLayerId ? 'active' : ''}" data-layer-id="${layer.id}">
        <button class="visibility ${layer.visible ? 'on' : ''}" data-action="visibility" aria-label="${layer.visible ? 'Hide' : 'Show'} ${layer.name}">${layer.visible ? '◉' : '○'}</button>
        <button class="lock ${layer.locked ? 'locked' : ''}" data-action="lock" aria-label="${layer.locked ? 'Unlock' : 'Lock'} ${layer.name}">${layer.locked ? '◆' : '◇'}</button>
        <input value="${escapeHTML(layer.name)}" aria-label="Layer name" />
        <button class="remove-layer" data-action="remove" aria-label="Remove ${layer.name}">×</button>
      </div>`).join('');
  }

  function showDimensionPopover(isTouch) {
    if (!exactTools.includes(state.tool)) return;
    const popover = $('#dimensionPopover'), mode = $('#dimensionMode'), isRectangle = state.tool === 'rectangle', isTriangle = state.tool === 'triangle';
    const names = { line: 'line', circle: 'circle', triangle: 'triangle', square: 'square', rectangle: 'rectangle', polygon: 'polygon' };
    $('#dimensionTitle').textContent = `Exact ${names[state.tool]}`;
    $('#dimensionHint').textContent = state.tool === 'circle'
      ? (isTouch ? 'Drag or tap the edge, or enter a size.' : 'Aim at the edge, or enter a size.')
      : 'Aim at the endpoint, or enter a size.';
    mode.innerHTML = state.tool === 'line' ? '<option value="length">Length</option>' : isRectangle ? '<option value="size">Width × height</option>' : isTriangle ? '<option value="angles">Base + angles</option>' : state.tool === 'circle'
      ? '<option value="radius">Radius</option><option value="diameter">Diameter</option>'
      : '<option value="radius">Center to corner</option><option value="diameter">Full span</option>';
    const defaultMode = state.tool === 'line' ? 'length' : isRectangle ? 'size' : isTriangle ? 'angles' : 'radius';
    const rememberedMode = state.lastDimensionMode[state.tool];
    mode.value = [...mode.options].some(option => option.value === rememberedMode) ? rememberedMode : defaultMode;
    $('#dimensionUnit').value = state.lastDimensionUnit || state.units;
    const memoryKey = `${state.tool}:${mode.value}:${$('#dimensionUnit').value}`;
    $('#dimensionValue').value = state.dimensionMemory[memoryKey] ?? Number(fromWorldUnits(state.gridSize, $('#dimensionUnit').value).toFixed(3));
    $('#dimensionValue2').hidden = !(isRectangle || isTriangle);
    $('#dimensionValue3').hidden = !isTriangle;
    $('#triangleOptions').hidden = !isTriangle;
    $('.dimension-fields').classList.toggle('rectangle-mode', isRectangle);
    $('.dimension-fields').classList.toggle('triangle-mode', isTriangle);
    popover.classList.toggle('rectangle-mode', isRectangle);
    popover.classList.toggle('triangle-mode', isTriangle);
    if (isRectangle) $('#dimensionValue2').value = state.dimensionMemory[`${state.tool}:height:${$('#dimensionUnit').value}`] ?? Number(fromWorldUnits(state.gridSize, $('#dimensionUnit').value).toFixed(3));
    if (isTriangle) {
      $('#dimensionValue').setAttribute('aria-label', 'Triangle base length');
      $('#dimensionValue2').setAttribute('aria-label', 'First triangle angle');
      $('#dimensionValue3').setAttribute('aria-label', 'Second triangle angle');
      $('#dimensionValue2').value = state.dimensionMemory['triangle:angle-a'] ?? 60;
      $('#dimensionValue3').value = state.dimensionMemory['triangle:angle-b'] ?? 60;
      updateTriangleAngleHint();
    } else $('#dimensionValue').setAttribute('aria-label', 'Exact dimension');
    popover.hidden = false;
    popover.style.left = 'auto'; popover.style.top = ''; popover.style.right = '';
  }
  function hideDimensionPopover() { $('#dimensionPopover').hidden = true; }
  function updateTriangleAngleHint() {
    const angleA = Number($('#dimensionValue2').value), angleB = Number($('#dimensionValue3').value), angleC = 180 - angleA - angleB;
    const valid = angleA > 0 && angleB > 0 && angleC > 0;
    $('#triangleAngleHint').textContent = valid ? `Third angle: ${Number(angleC.toFixed(2))}°` : 'Angles must total less than 180°';
    $('#triangleAngleHint').classList.toggle('invalid', !valid);
  }
  function rememberDimension() {
    if (!exactTools.includes(state.tool)) return;
    const mode = $('#dimensionMode').value;
    const unit = $('#dimensionUnit').value;
    const value = Number($('#dimensionValue').value);
    state.lastDimensionMode[state.tool] = mode;
    state.lastDimensionUnit = unit;
    if (value > 0) state.dimensionMemory[`${state.tool}:${mode}:${unit}`] = value;
    if (state.tool === 'rectangle' && Number($('#dimensionValue2').value) > 0) state.dimensionMemory[`${state.tool}:height:${unit}`] = Number($('#dimensionValue2').value);
    if (state.tool === 'triangle') {
      const angleA = Number($('#dimensionValue2').value), angleB = Number($('#dimensionValue3').value);
      if (angleA > 0) state.dimensionMemory['triangle:angle-a'] = angleA;
      if (angleB > 0) state.dimensionMemory['triangle:angle-b'] = angleB;
      updateTriangleAngleHint();
    }
    scheduleSave();
  }
  function exactCircleRadius() {
    const radius = toWorldUnits($('#dimensionValue').value, $('#dimensionUnit').value);
    return $('#dimensionMode').value === 'diameter' ? radius / 2 : radius;
  }
  function previewExactCircle() {
    if (state.tool !== 'circle' || !state.draft) return;
    state.draft.measured = true;
    draw();
  }
  function commitCircle(radius) {
    commit({ type: 'circle', c: state.draft.a, r: radius, color: state.stroke, width: state.strokeWidth });
  }
  function circleTouchPoint(raw) {
    const anchor = state.draft?.a;
    if (!state.snap) return raw;
    const point = snapToGeometryAnchor(raw, -1, 10) || snapToGrid(raw);
    return dist(raw, point) <= 10 / state.zoom && (!anchor || dist(anchor, point) > .00001) ? point : raw;
  }
  function applyExactDimension() {
    if (!state.draft || !exactTools.includes(state.tool)) return;
    const displayValue = Number($('#dimensionValue').value); if (!(displayValue > 0)) return;
    rememberDimension();
    let magnitude = toWorldUnits(displayValue, $('#dimensionUnit').value);
    if ($('#dimensionMode').value === 'diameter') magnitude /= 2;
    const a = state.draft.a, angle = dist(a, state.hover) > .01 ? Math.atan2(state.hover.y - a.y, state.hover.x - a.x) : 0;
    const b = { x: a.x + Math.cos(angle) * magnitude, y: a.y + Math.sin(angle) * magnitude };
    if (state.tool === 'line') commit({ type: 'line', a, b, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'circle') commitCircle(exactCircleRadius());
    if (state.tool === 'polygon') commit({ type: 'polygon', c: a, r: magnitude, angle, sides: state.sides, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'triangle') {
      const angleA = Number($('#dimensionValue2').value), angleB = Number($('#dimensionValue3').value), angleC = 180 - angleA - angleB;
      if (!(angleA > 0 && angleB > 0 && angleC > 0)) { updateTriangleAngleHint(); return; }
      const sideAC = magnitude * Math.sin(angleB * Math.PI / 180) / Math.sin(angleC * Math.PI / 180);
      const third = { x: a.x + Math.cos(angle - angleA * Math.PI / 180) * sideAC, y: a.y + Math.sin(angle - angleA * Math.PI / 180) * sideAC };
      const unit = $('#dimensionUnit').value;
      commit({ type: 'triangle', name: 'Triangle', points: [a, b, third], angles: [angleA, angleB, angleC], recallLabel: `Triangle · ${displayValue} ${unit} · ${Number(angleA.toFixed(1))}° / ${Number(angleB.toFixed(1))}° / ${Number(angleC.toFixed(1))}°`, color: state.stroke, width: state.strokeWidth });
    }
    if (state.tool === 'square') commit({ type: 'polygon', name: 'Square', c: a, r: magnitude, angle, sides: 4, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'rectangle') {
      const heightValue = Number($('#dimensionValue2').value); if (!(heightValue > 0)) return;
      const height = toWorldUnits(heightValue, $('#dimensionUnit').value), xDirection = state.hover.x < a.x ? -1 : 1, yDirection = state.hover.y < a.y ? -1 : 1;
      commit({ type: 'rectangle', name: 'Rectangle', a, b: { x: a.x + magnitude * xDirection, y: a.y + height * yDirection }, color: state.stroke, width: state.strokeWidth });
    }
  }

  function setTool(tool) {
    linePointer = null;
    shapeRotation = null;
    touchPlacementCandidate = null;
    state.repeatMode = false; state.repeatSourceId = null; state.repeatGhost = null;
    state.tool = tool; state.draft = null; state.shapeDrag = null; state.multiDrag = null; state.snapTargets = []; state.eraseHover = -1; state.segmentEraseHover = null; state.copyPickHover = -1; state.lassoStart = null; state.lassoCurrent = null; state.pasteGhosts = []; state.pasteCount = 0; state.pasteExcludedIndices = new Set(); state.pasteLastRaw = null; state.pasteSingle = false; state.pasteLabel = ''; state.multiSelected = []; hideDimensionPopover();
    $$('.tool[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === tool));
    $('#copyToolBtn').classList.remove('active');
    $('#polygonPicker').open = tool === 'polygon';
    $('#toolBadge').textContent = tool[0].toUpperCase() + tool.slice(1); $('#sidesField').classList.toggle('visible', tool === 'polygon');
    $('#revealOptions').hidden = tool !== 'reveal';
    if (tool === 'reveal') setRevealStatus('Choose a color, then tap inside any fully enclosed petal, lens, or geometric region.');
    canvas.style.cursor = tool === 'pan' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'; draw();
  }
  function pointerDown(event) {
    if (shapeEdit && !state.spaceDown) closeShapeEdit();
    canvas.setPointerCapture(event.pointerId); const raw = screenToWorld(event.clientX, event.clientY);
    if (!state.repeatMode && state.tool !== 'paste') state.snapTargets = [];
    if (event.pointerType === 'touch') {
      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touchPointers.size > 2) return;
      if (touchPointers.size === 2) {
        touchPlacementCandidate = null;
        const points = [...touchPointers.values()], midpoint = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
        pinchGesture = { distance: Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y)), midpoint };
        if (touchDraftStarted) { state.draft = null; hideDimensionPopover(); touchDraftStarted = false; }
        if (shapeRotation?.moved || state.shapeDrag?.moved || state.multiDrag?.moved || state.rulerDrag) scheduleSave();
        shapeRotation = null; state.rulerDrag = null; state.multiDrag = null; state.lassoStart = null; state.lassoCurrent = null;
        state.dragging = false; state.shapeDrag = null; state.snapTargets = [];
        if (zoomAnimation) cancelAnimationFrame(zoomAnimation); zoomAnimation = 0; zoomTarget = state.zoom;
        draw(); return;
      }
    }
    state.hover = event.pointerType === 'touch' && state.tool === 'circle' ? circleTouchPoint(raw) : drawingPoint(raw);
    if (state.spaceDown || state.tool === 'pan') { state.dragging = true; state.dragOrigin = { client: { x: event.clientX, y: event.clientY }, pan: { ...state.pan } }; canvas.style.cursor = 'grabbing'; return; }
    if (state.tool === 'reveal') {
      if (event.pointerType === 'touch') touchPlacementCandidate = { pointerId: event.pointerId, mode: 'reveal', startX: event.clientX, startY: event.clientY, moved: false };
      else createRevealFill(event.clientX, event.clientY);
      return;
    }
    const rulerHit = hitRuler(raw);
    if (rulerHit && (!['line', 'measure'].includes(state.tool) || rulerHit === 'rotate')) {
      state.rulerDrag = { mode: rulerHit, start: raw, c: { ...state.ruler.c }, startAngle: state.ruler.angle, pointerAngle: Math.atan2(raw.y - state.ruler.c.y, raw.x - state.ruler.c.x) };
      canvas.style.cursor = 'grabbing'; return;
    }
    const grip = selectedRotationGrip();
    if (grip && dist(raw, grip) <= 20 / state.zoom) {
      const shape = state.shapes[state.selected], center = shapeAnchor(shape);
      shapeRotation = { id: event.pointerId, index: state.selected, shape, center, arm: grip.arm,
        angle: pointerAngle(raw, center), moved: false };
      state.shapeDrag = null; state.snapTargets = []; canvas.style.cursor = 'grabbing'; return;
    }
    if (state.repeatMode) {
      updateRepeatGhost(raw);
      if (event.pointerType === 'touch') touchPlacementCandidate = { pointerId: event.pointerId, mode: 'repeat', startX: event.clientX, startY: event.clientY, moved: false };
      else placeRepeatCopy();
      return;
    }
    if (state.tool === 'paste') {
      updatePasteGhost(raw);
      if (event.pointerType === 'touch') touchPlacementCandidate = { pointerId: event.pointerId, mode: 'paste', startX: event.clientX, startY: event.clientY, moved: false };
      else placeClipboard(raw);
      return;
    }
    if (state.tool === 'lasso') {
      const indices = state.multiSelected.filter(index => isCopyable(state.shapes[index]));
      const bounds = selectionBounds(indices);
      if (bounds && raw.x >= bounds.left && raw.x <= bounds.right && raw.y >= bounds.top && raw.y <= bounds.bottom) {
        state.multiDrag = { start: raw, origins: new Map(indices.map(index => [index, JSON.parse(JSON.stringify(state.shapes[index]))])), moved: false };
        canvas.style.cursor = 'move';
      } else {
        state.selected = -1; state.multiSelected = []; state.lassoStart = raw; state.lassoCurrent = raw;
      }
      draw(); return;
    }
    if (state.tool === 'copy-pick') {
      const target = hitTest(raw);
      if (target >= 0) {
        const source = state.shapes[target]; state.selected = target; rememberCopySource(source); state.copyPickHover = -1; startRepeatMode(source);
      }
      return;
    }
    if (state.tool === 'eraser') {
      const target = hitTest(raw);
      if (target >= 0) {
        snapshot(); state.shapes.splice(target, 1);
        if (state.selected === target) state.selected = -1; else if (state.selected > target) state.selected--;
        state.eraseHover = -1; scheduleSave(); draw();
      }
      return;
    }
    if (state.tool === 'segment-eraser') { eraseShapeSegment(nearestSegment(raw)); return; }
    if (state.tool === 'select') {
      state.selected = hitTest(raw);
      if (state.selected >= 0) {
        state.copyPanelOpen = true;
        rememberCopySource(state.shapes[state.selected]);
        const origin = JSON.parse(JSON.stringify(state.shapes[state.selected]));
        state.shapeDrag = { index: state.selected, start: raw, origin, anchor: shapeAnchor(origin), moved: false };
        canvas.style.cursor = 'move';
      } else state.shapeDrag = null;
      draw(); return;
    }
    ensureWritableLayer();
    const starting = !state.draft, isTouch = event.pointerType === 'touch';
    if (starting) {
      touchDraftStarted = isTouch;
      state.draft = { a: { x: state.hover.x, y: state.hover.y } };
      showDimensionPopover(isTouch);
    }
    if (isTouch && state.tool === 'circle') {
      touchPlacementCandidate = { pointerId: event.pointerId, mode: 'circle', startX: event.clientX, startY: event.clientY, starting, draft: state.draft, moved: false };
      draw(); return;
    }
    if (starting) { draw(); return; }
    if (state.tool === 'circle' && state.draft.measured) {
      if ($('#dimensionValue').reportValidity()) applyExactDimension();
      return;
    }
    const a = state.draft.a, b = { x: state.hover.x, y: state.hover.y };
    if (dist(a, b) < (state.tool === 'line' ? .00001 : 1)) return;
    if (state.tool === 'line') commit({ type: 'line', a, b, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'circle') commitCircle(dist(a, b));
    if (state.tool === 'polygon') commit({ type: 'polygon', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.sides, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'triangle' || state.tool === 'square') commit({ type: 'polygon', name: state.tool === 'triangle' ? 'Triangle' : 'Square', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.tool === 'triangle' ? 3 : 4, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'rectangle') commit({ type: 'rectangle', name: 'Rectangle', a, b, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'measure') { commit({ type: 'measure', a, b, color: state.stroke, width: 1 }); updateMeasurement(a, b); }
  }
  function pointerMove(event) {
    if (event.pointerType === 'touch' && touchPointers.has(event.pointerId)) {
      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinchGesture && touchPointers.size < 2) return;
      if (pinchGesture) {
        const points = [...touchPointers.values()].slice(0, 2), midpoint = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
        const distance = Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y));
        const factor = Math.pow(distance / pinchGesture.distance, 1.45);
        updateZoomAt(factor, pinchGesture.midpoint, midpoint);
        pinchGesture = { distance, midpoint };
        if (!pinchFrame) pinchFrame = requestAnimationFrame(() => { pinchFrame = 0; draw(); });
        return;
      }
      if (touchPlacementCandidate?.pointerId === event.pointerId) {
        if (Math.hypot(event.clientX - touchPlacementCandidate.startX, event.clientY - touchPlacementCandidate.startY) > 12) touchPlacementCandidate.moved = true;
        if (touchPlacementCandidate.mode === 'reveal') return;
        const raw = screenToWorld(event.clientX, event.clientY);
        if (touchPlacementCandidate.mode === 'circle') {
          if (touchPlacementCandidate.draft !== state.draft || !touchPlacementCandidate.moved) return;
          state.hover = circleTouchPoint(raw);
        } else {
          state.hover = raw;
          if (touchPlacementCandidate.mode === 'repeat') updateRepeatGhost(raw); else updatePasteGhost(raw);
        }
        draw(); return;
      }
    }
    if (shapeRotation) {
      if (event.pointerId !== shapeRotation.id) return;
      const raw = screenToWorld(event.clientX, event.clientY);
      const { index, shape, center, angle } = shapeRotation;
      if (dist(raw, center) < 8 / state.zoom) return;
      const delta = dragAngle(raw, center, angle, event.shiftKey ? Math.PI / 12 : 0);
      if (!shapeRotation.moved) {
        if (Math.abs(delta) < .005) return;
        snapshot(); shapeRotation.moved = true;
      }
      state.shapes[index] = rotatedShape(shape, delta); draw(); return;
    }
    if (state.dragging) { state.pan.x = state.dragOrigin.pan.x + event.clientX - state.dragOrigin.client.x; state.pan.y = state.dragOrigin.pan.y + event.clientY - state.dragOrigin.client.y; draw(); return; }
    if (state.rulerDrag) {
      const raw = screenToWorld(event.clientX, event.clientY);
      if (state.rulerDrag.mode === 'move') {
        state.ruler.c = { x: state.rulerDrag.c.x + raw.x - state.rulerDrag.start.x, y: state.rulerDrag.c.y + raw.y - state.rulerDrag.start.y };
        snapRulerPosition();
      } else {
        if (dist(raw, state.ruler.c) < 8 / state.zoom) return;
        let angle = state.rulerDrag.startAngle + dragAngle(raw, state.ruler.c, state.rulerDrag.pointerAngle, 0);
        if (event.shiftKey) angle = Math.round(angle / (Math.PI / 12)) * Math.PI / 12;
        const lock = event.shiftKey ? null : rulerAngleLock(angle);
        if (lock) angle = lock.angle;
        state.ruler.angle = Math.atan2(Math.sin(angle), Math.cos(angle));
        state.snapTargets = lock ? lock.points.map(point => ({ ...point, snapped: true, kind: 'edge angle' })) : [];
        updateRulerUI();
      }
      draw(); return;
    }
    if (state.repeatMode) {
      const raw = screenToWorld(event.clientX, event.clientY); state.hover = raw; updateRepeatGhost(raw);
      $('#coordinatePill').innerHTML = `X ${clean(raw.x).toFixed(1)} &nbsp; Y ${clean(raw.y).toFixed(1)}${state.phaseConflict ? ' &nbsp; · phase conflict' : state.snapTargets.length ? ` &nbsp; · ${snapLabel(state.snapTargets[0])}` : ''}`;
      draw(); return;
    }
    if (state.tool === 'paste') {
      const raw = screenToWorld(event.clientX, event.clientY); state.hover = raw; updatePasteGhost(raw);
      $('#coordinatePill').innerHTML = `X ${clean(raw.x).toFixed(1)} &nbsp; Y ${clean(raw.y).toFixed(1)}${state.snapTargets.length ? ' &nbsp; · exact group lock' : ''}`;
      draw(); return;
    }
    if (state.multiDrag) {
      const raw = screenToWorld(event.clientX, event.clientY), dx = raw.x - state.multiDrag.start.x, dy = raw.y - state.multiDrag.start.y;
      if (Math.hypot(dx, dy) > 1 / state.zoom) {
        if (!state.multiDrag.moved) snapshot();
        const indices = [...state.multiDrag.origins.keys()], originals = indices.map(index => state.multiDrag.origins.get(index));
        const result = snapShapeGroup(originals, dx, dy, new Set(indices));
        indices.forEach((index, shapeIndex) => { state.shapes[index] = result.shapes[shapeIndex]; });
        state.snapTargets = result.matches; state.multiDrag.moved = true;
        $('#coordinatePill').innerHTML = `X ${clean(raw.x).toFixed(1)} &nbsp; Y ${clean(raw.y).toFixed(1)}${state.snapTargets.length ? ' &nbsp; · exact group lock' : ''}`;
      }
      draw(); return;
    }
    if (state.tool === 'lasso' && state.lassoStart) { state.lassoCurrent = screenToWorld(event.clientX, event.clientY); draw(); return; }
    if (state.tool === 'copy-pick') {
      const raw = screenToWorld(event.clientX, event.clientY); state.copyPickHover = hitTest(raw); state.hover = raw;
      canvas.style.cursor = 'crosshair';
      $('#coordinatePill').innerHTML = state.copyPickHover >= 0 ? `Choose ${shapeDescription(state.shapes[state.copyPickHover])}` : 'Tap a shape to repeat';
      draw(); return;
    }
    if (state.shapeDrag) {
      const raw = screenToWorld(event.clientX, event.clientY);
      if (dist(raw, state.shapeDrag.start) > 1 / state.zoom) {
        if (!state.shapeDrag.moved) snapshot();
        const result = snapTranslatedShape(state.shapeDrag.origin, raw.x - state.shapeDrag.start.x, raw.y - state.shapeDrag.start.y, state.shapeDrag.index);
        state.shapes[state.shapeDrag.index] = result.shape;
        state.snapTargets = result.matches;
        state.shapeDrag.moved = true;
      }
      draw(); return;
    }
    const raw = screenToWorld(event.clientX, event.clientY); state.hover = drawingPoint(raw);
    if (state.tool === 'select') {
      const grip = selectedRotationGrip();
      canvas.style.cursor = hitRuler(raw) || (grip && dist(raw, grip) <= 20 / state.zoom) ? 'grab' : 'default';
    }
    if (state.tool === 'eraser') { state.eraseHover = hitTest(raw); draw(); }
    if (state.tool === 'segment-eraser') { state.segmentEraseHover = nearestSegment(raw); draw(); }
    if (state.tool === 'eraser') $('#coordinatePill').textContent = state.eraseHover >= 0 ? `Crosshair · erase ${shapeDescription(state.shapes[state.eraseHover])}` : 'Crosshair · choose a shape';
    else if (state.tool === 'segment-eraser') $('#coordinatePill').textContent = state.segmentEraseHover ? 'Crosshair · erase highlighted segment' : 'Crosshair · choose a segment';
    else $('#coordinatePill').innerHTML = `X ${clean(state.hover.x).toFixed(1)} &nbsp; Y ${clean(state.hover.y).toFixed(1)}${state.hover.snapped ? ` &nbsp; · ${state.hover.snapKind}` : ''}`;
    if (state.draft && state.tool === 'measure') updateMeasurement(state.draft.a, state.hover); draw();
  }
  function pointerUp(event) {
    if (event?.pointerType === 'touch') {
      touchPointers.delete(event.pointerId);
      if (pinchGesture) {
        if (!touchPointers.size) { pinchGesture = null; if (!pinchFrame) draw(); }
        touchPlacementCandidate = null;
        touchDraftStarted = false; canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'select' ? 'default' : 'crosshair';
        return;
      }
      if (touchPlacementCandidate?.pointerId === event.pointerId) {
        const candidate = touchPlacementCandidate; touchPlacementCandidate = null;
        if (candidate.mode === 'circle') {
          if (candidate.draft === state.draft) {
            const travelled = Math.hypot(event.clientX - candidate.startX, event.clientY - candidate.startY);
            if (event.type === 'pointercancel') {
              if (candidate.starting) { state.draft = null; hideDimensionPopover(); }
            } else if (!candidate.starting || travelled > 12) {
              const raw = screenToWorld(event.clientX, event.clientY);
              state.hover = circleTouchPoint(raw);
              if (state.draft.measured) {
                if ($('#dimensionValue').reportValidity()) applyExactDimension();
              } else {
                const radius = dist(state.draft.a, state.hover);
                if (radius * state.zoom >= 6) commitCircle(radius);
              }
            }
          }
        } else if (event.type !== 'pointercancel') {
          const raw = screenToWorld(event.clientX, event.clientY);
          if (candidate.mode === 'paste') { updatePasteGhost(raw); placeClipboard(raw); }
          else if (!candidate.moved && candidate.mode === 'repeat') { updateRepeatGhost(raw); placeRepeatCopy(); }
          else if (!candidate.moved && candidate.mode === 'reveal') createRevealFill(event.clientX, event.clientY);
        }
        touchDraftStarted = false; draw(); return;
      }
      touchDraftStarted = false;
    }
    if (shapeRotation?.id === event.pointerId) {
      const { index, moved } = shapeRotation;
      shapeRotation = null;
      if (moved) { rememberCopySource(state.shapes[index]); scheduleSave(); }
      canvas.style.cursor = 'default'; draw(); return;
    }
    if (state.rulerDrag) {
      const { mode, start } = state.rulerDrag;
      if (mode === 'move' && event.type !== 'pointercancel' && dist(start, screenToWorld(event.clientX, event.clientY)) > 2 / state.zoom) snapRulerPosition();
      state.rulerDrag = null; canvas.style.cursor = state.tool === 'select' ? 'default' : 'crosshair'; scheduleSave(); draw();
    }
    if (state.multiDrag) { if (state.multiDrag.moved) scheduleSave(); state.multiDrag = null; canvas.style.cursor = 'crosshair'; draw(); }
    if (state.tool === 'lasso' && state.lassoStart && state.lassoCurrent) {
      const left = Math.min(state.lassoStart.x, state.lassoCurrent.x), right = Math.max(state.lassoStart.x, state.lassoCurrent.x), top = Math.min(state.lassoStart.y, state.lassoCurrent.y), bottom = Math.max(state.lassoStart.y, state.lassoCurrent.y);
      state.multiSelected = state.shapes.map((shape, index) => ({ index, center: boundsCenter(shapeBounds(shape)), shape })).filter(item => isCopyable(item.shape) && item.center.x >= left && item.center.x <= right && item.center.y >= top && item.center.y <= bottom).map(item => item.index);
      state.lassoStart = null; state.lassoCurrent = null; state.copyPanelOpen = false; draw();
      if (state.multiSelected.length) notifyLearningAction('tool', 'lasso');
    }
    if (state.shapeDrag) {
      if (state.shapeDrag.moved) scheduleSave();
      state.shapeDrag = null;
      state.snapTargets = [];
      canvas.style.cursor = 'default';
      draw();
    }
    if (state.dragging) {
      state.dragging = false;
      canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'select' ? 'default' : 'crosshair';
    }
  }
  function updateZoomAt(factor, from, to = from) {
    const before = screenToWorld(from.x, from.y);
    state.zoom = clampZoom(state.zoom * factor);
    const after = worldToScreen(before), rect = canvas.getBoundingClientRect();
    state.pan.x += to.x - rect.left - after.x;
    state.pan.y += to.y - rect.top - after.y;
    updateZoom();
  }
  function zoomAt(factor, clientX, clientY) {
    updateZoomAt(factor, { x: clientX, y: clientY }); draw();
  }
  function animateZoom() {
    const logDifference = Math.log(zoomTarget / state.zoom);
    if (Math.abs(logDifference) < .0007) {
      zoomAnimation = 0;
      if (state.zoom !== zoomTarget) zoomAt(zoomTarget / state.zoom, zoomFocus.x, zoomFocus.y);
      else draw();
      return;
    }
    zoomAt(Math.exp(logDifference * .46), zoomFocus.x, zoomFocus.y);
    zoomAnimation = requestAnimationFrame(animateZoom);
  }
  function queueZoom(factor, clientX, clientY) {
    zoomFocus = { x: clientX, y: clientY };
    zoomTarget = clampZoom((zoomAnimation ? zoomTarget : state.zoom) * factor);
    if (!zoomAnimation) zoomAnimation = requestAnimationFrame(animateZoom);
  }
  function updateZoom() { $('#zoomReset').textContent = `${state.zoom < .01 ? (state.zoom * 100).toFixed(1) : Math.round(state.zoom * 100)}%`; }
  function updateCanvasControls() {
    $('#canvasPreset').value = state.canvasPreset; $('#canvasUnit').value = state.canvasUnit;
    $('#canvasWidth').value = Number(state.canvasWidth.toFixed(3)); $('#canvasHeight').value = Number(state.canvasHeight.toFixed(3));
    const infinite = state.canvasPreset === 'infinite'; $('#canvasDimensionFields').classList.toggle('is-infinite', infinite);
    $('#canvasSizeHint').textContent = infinite ? 'Infinite workspace · no fixed edge' : `${state.canvasWidth} × ${state.canvasHeight} ${state.canvasUnit} · centered artboard`;
  }
  function readCanvasDimensions() {
    state.canvasUnit = safeUnit($('#canvasUnit').value, 'in');
    state.canvasWidth = positiveNumber($('#canvasWidth').value, state.canvasWidth);
    state.canvasHeight = positiveNumber($('#canvasHeight').value, state.canvasHeight);
    if (state.canvasPreset !== 'infinite') state.canvasPreset = 'custom';
  }
  function chooseCanvasPreset(preset) {
    state.canvasPreset = preset;
    if (preset === 'letter') { state.canvasWidth = 8.5; state.canvasHeight = 11; state.canvasUnit = 'in'; }
    if (preset === 'a4') { state.canvasWidth = 210; state.canvasHeight = 297; state.canvasUnit = 'mm'; }
    if (preset === 'square') { state.canvasWidth = 12; state.canvasHeight = 12; state.canvasUnit = 'in'; }
    updateCanvasControls(); scheduleSave(); draw();
  }
  function fitCanvas() {
    if (zoomAnimation) cancelAnimationFrame(zoomAnimation);
    zoomAnimation = 0;
    if (state.canvasPreset !== 'infinite') readCanvasDimensions();
    const size = canvasWorldSize();
    if (!size) { state.zoom = 1; state.pan = { x: 0, y: 0 }; }
    else { const rect = canvas.getBoundingClientRect(); state.zoom = Math.max(.05, Math.min(4, Math.min((rect.width - 72) / size.width, (rect.height - 72) / size.height))); state.pan = { x: 0, y: 0 }; }
    zoomTarget = state.zoom; updateZoom(); draw();
  }
  function fitDrawing() {
    const shapes = visibleShapes();
    if (!shapes.length) { fitCanvas(); return; }
    if (zoomAnimation) cancelAnimationFrame(zoomAnimation);
    zoomAnimation = 0;
    const bounds = shapeGroupBounds(shapes), center = boundsCenter(bounds), rect = canvas.getBoundingClientRect();
    const padding = Math.min(42, rect.width * .13, rect.height * .13);
    const stroke = shapes.reduce((widest, shape) => Math.max(widest, Number(shape.width) || 0), 0);
    const width = Math.max(1, bounds.right - bounds.left);
    const height = Math.max(1, bounds.bottom - bounds.top);
    state.zoom = clampZoom(Math.min(
      (rect.width - 2 * padding - stroke) / width, (rect.height - 2 * padding - stroke) / height));
    state.pan = { x: -center.x * state.zoom, y: -center.y * state.zoom };
    zoomTarget = state.zoom; updateZoom(); scheduleSave(); draw();
  }
  function formatDistance(value) { const converted = fromWorldUnits(value, state.units); return `${converted.toFixed(converted < 10 ? 2 : 1)} ${state.units}`; }
  function updateMeasurement(a, b) {
    $('#measureValue').textContent = formatDistance(dist(a, b));
    const dx = fromWorldUnits(Math.abs(b.x - a.x), state.units), dy = fromWorldUnits(Math.abs(b.y - a.y), state.units);
    $('#measureDetail').textContent = `ΔX ${dx.toFixed(dx < 10 ? 2 : 1)} · ΔY ${dy.toFixed(dy < 10 ? 2 : 1)} ${state.units} · ${Math.round(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI)}°`;
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
  }
  function loadImageSource(src) {
    return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src; });
  }

  function traceRandom(seed) {
    let value = seed >>> 0;
    return () => ((value = Math.imul(1664525, value) + 1013904223 >>> 0) / 4294967296);
  }
  function traceCircumcircle(a, b, c) {
    const determinant = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(determinant) < .01) return null;
    const aa = a.x * a.x + a.y * a.y, bb = b.x * b.x + b.y * b.y, cc = c.x * c.x + c.y * c.y;
    const x = (aa * (b.y - c.y) + bb * (c.y - a.y) + cc * (a.y - b.y)) / determinant;
    const y = (aa * (c.x - b.x) + bb * (a.x - c.x) + cc * (b.x - a.x)) / determinant;
    const radius = Math.hypot(a.x - x, a.y - y);
    return Number.isFinite(radius) ? { x, y, radius } : null;
  }
  function refineTraceCircle(seed, points) {
    let circle = seed;
    // Refit the radial residuals of both ink edges around the same center.
    for (let pass = 0; pass < 4; pass++) {
      let xx = 0, xy = 0, yy = 0, x = 0, y = 0, dx = 0, dy = 0, dr = 0, n = 0;
      for (const point of points) {
        const a = point.x - circle.x, b = point.y - circle.y, distance = Math.hypot(a, b);
        if (!distance) continue;
        const u = a / distance, v = b / distance, residual = distance - circle.radius;
        xx += u * u; xy += u * v; yy += v * v;
        x += u; y += v; dx += u * residual; dy += v * residual; dr += residual; n++;
      }
      if (!n) break;
      xx -= x * x / n; xy -= x * y / n; yy -= y * y / n;
      dx -= x * dr / n; dy -= y * dr / n;
      const determinant = xx * yy - xy * xy;
      if (determinant < 1e-6) break;
      const stepX = (dx * yy - dy * xy) / determinant;
      const stepY = (dy * xx - dx * xy) / determinant;
      circle = { x: circle.x + stepX, y: circle.y + stepY, radius: circle.radius + (dr - x * stepX - y * stepY) / n };
    }
    return circle;
  }
  function traceCircleDetections(sourcePoints, width, height, mode, random) {
    const settings = {
      precision: { tolerance: 1.75, coverage: .7, support: 32, density: 1.15, limit: 10 },
      hybrid: { tolerance: 2.35, coverage: .58, support: 28, density: .82, limit: 14 },
      faithful: { tolerance: 3, coverage: .42, support: 22, density: .5, limit: 18 }
    }[mode];
    let points = [...sourcePoints]; const circles = [], maximumRadius = Math.hypot(width, height) * .62;
    while (circles.length < settings.limit && points.length >= settings.support) {
      let best = null;
      for (let trial = 0; trial < 520; trial++) {
        const a = points[Math.floor(random() * points.length)], b = points[Math.floor(random() * points.length)], c = points[Math.floor(random() * points.length)];
        if (a === b || b === c || a === c) continue;
        const circle = traceCircumcircle(a, b, c);
        if (!circle || circle.radius < 7 || circle.radius > maximumRadius || circle.x < -circle.radius * .35 || circle.x > width + circle.radius * .35 || circle.y < -circle.radius * .35 || circle.y > height + circle.radius * .35) continue;
        const inliers = [], bins = new Set();
        for (let index = 0; index < points.length; index++) {
          const point = points[index], error = Math.abs(Math.hypot(point.x - circle.x, point.y - circle.y) - circle.radius);
          if (error <= settings.tolerance) { inliers.push(index); bins.add(Math.floor(((Math.atan2(point.y - circle.y, point.x - circle.x) + Math.PI) / (Math.PI * 2)) * 36) % 36); }
        }
        const coverage = bins.size / 36, score = inliers.length * Math.min(1, coverage / .72), minimumSupport = Math.max(settings.support, circle.radius * settings.density);
        if (inliers.length >= minimumSupport && coverage >= settings.coverage && (!best || score > best.score)) best = { ...circle, inliers, coverage, score };
      }
      if (!best) break;
      const band = Math.max(5.5, settings.tolerance * 2.6);
      const nearStroke = points.filter(point => Math.abs(Math.hypot(point.x - best.x, point.y - best.y) - best.radius) <= band);
      const fitted = refineTraceCircle(best, nearStroke);
      const circle = fitted.radius > 0 && dist(fitted, best) <= band && Math.abs(fitted.radius - best.radius) <= band ? fitted : best;
      const duplicate = circles.some(other => dist(other, circle) < 7 && Math.abs(other.radius - circle.radius) < 7);
      if (!duplicate) circles.push({ type: 'circle', x: circle.x, y: circle.y, radius: circle.radius, confidence: Math.min(1, best.coverage * 1.35) });
      const removed = new Set(best.inliers);
      points = points.filter((point, index) => !removed.has(index) && Math.abs(Math.hypot(point.x - circle.x, point.y - circle.y) - circle.radius) > band);
    }
    return circles;
  }
  function traceLineDetections(sourcePoints, width, height, mode, random) {
    const settings = {
      precision: { tolerance: 1.45, support: 24, limit: 10 },
      hybrid: { tolerance: 2.05, support: 20, limit: 12 },
      faithful: { tolerance: 2.75, support: 16, limit: 18 }
    }[mode];
    let points = [...sourcePoints]; const lines = [], minimumLength = Math.max(20, Math.min(width, height) * .075);
    while (lines.length < settings.limit && points.length >= settings.support) {
      let best = null;
      for (let trial = 0; trial < 220; trial++) {
        const a = points[Math.floor(random() * points.length)], b = points[Math.floor(random() * points.length)], dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
        if (length < minimumLength * .65) continue;
        const ux = dx / length, uy = dy / length, inliers = [], projections = [];
        for (let index = 0; index < points.length; index++) {
          const point = points[index], px = point.x - a.x, py = point.y - a.y;
          if (Math.abs(px * uy - py * ux) <= settings.tolerance) { inliers.push(index); projections.push(px * ux + py * uy); }
        }
        if (inliers.length < settings.support) continue;
        projections.sort((left, right) => left - right);
        const low = projections[Math.floor(projections.length * .04)], high = projections[Math.ceil(projections.length * .96) - 1], span = high - low;
        if (span < minimumLength) continue;
        const occupied = new Set(), binCount = 24;
        projections.forEach(projection => occupied.add(Math.max(0, Math.min(binCount - 1, Math.floor((projection - low) / Math.max(1, span) * binCount)))));
        const continuity = occupied.size / binCount, density = inliers.length / span;
        if (continuity < (mode === 'faithful' ? .42 : .52) || density < (mode === 'faithful' ? .16 : .24)) continue;
        const score = inliers.length * continuity;
        if (!best || score > best.score) best = { a: { x: a.x + ux * low, y: a.y + uy * low }, b: { x: a.x + ux * high, y: a.y + uy * high }, inliers, score, span };
      }
      if (!best) break;
      const bestAngle = Math.atan2(best.b.y - best.a.y, best.b.x - best.a.x), midpoint = { x: (best.a.x + best.b.x) / 2, y: (best.a.y + best.b.y) / 2 };
      const duplicate = lines.some(line => {
        const angle = Math.atan2(line.b.y - line.a.y, line.b.x - line.a.x), difference = Math.abs(Math.atan2(Math.sin(bestAngle - angle), Math.cos(bestAngle - angle)));
        const parallelDifference = Math.min(difference, Math.abs(Math.PI - difference)), lineLength = Math.max(1, Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y));
        return parallelDifference < .06 && Math.abs((midpoint.x - line.a.x) * (line.b.y - line.a.y) / lineLength - (midpoint.y - line.a.y) * (line.b.x - line.a.x) / lineLength) < 7;
      });
      if (!duplicate) lines.push({ type: 'line', a: best.a, b: best.b, confidence: Math.min(1, best.inliers.length / Math.max(40, best.span * .55)) });
      const removed = new Set(best.inliers); points = points.filter((point, index) => !removed.has(index));
    }
    return lines;
  }
  function traceRaster(image) {
    const scale = Math.min(1, 520 / Math.max(image.naturalWidth, image.naturalHeight));
    const work = document.createElement('canvas');
    work.width = Math.max(1, Math.round(image.naturalWidth * scale));
    work.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = work.getContext('2d', { willReadFrequently: true });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, work.width, work.height);
    context.drawImage(image, 0, 0, work.width, work.height);
    return work;
  }
  function rectifyTrace(source, corners, aspect) {
    const [a, b, c, d] = corners;
    const cross = (p, q, r) => (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    if (corners.some((point, i) => cross(point, corners[(i + 1) % 4], corners[(i + 2) % 4]) < 10)) throw new Error('Mark the corners clockwise, starting at top left.');
    const dx = b.x - c.x, dy = d.x - c.x, ex = b.y - c.y, ey = d.y - c.y;
    const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y;
    const determinant = dx * ey - dy * ex;
    const g = (sx * ey - dy * sy) / determinant, h = (dx * sy - sx * ex) / determinant;
    const estimatedWidth = Math.max(dist(a, b), dist(c, d)), estimatedHeight = Math.max(dist(a, d), dist(b, c));
    const ratio = aspect > 0 ? aspect : estimatedWidth / estimatedHeight;
    const edge = Math.max(16, Math.min(520, Math.max(estimatedWidth, estimatedHeight)));
    const work = document.createElement('canvas');
    work.width = Math.max(2, Math.round(edge * Math.min(1, ratio)));
    work.height = Math.max(2, Math.round(edge * Math.min(1, 1 / ratio)));
    const context = work.getContext('2d'), output = context.createImageData(work.width, work.height);
    const pixels = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
    for (let y = 0; y < work.height; y++) for (let x = 0; x < work.width; x++) {
      const u = x / (work.width - 1), v = y / (work.height - 1), denominator = 1 + g * u + h * v;
      const px = Math.round((a.x + (b.x * (1 + g) - a.x) * u + (d.x * (1 + h) - a.x) * v) / denominator);
      const py = Math.round((a.y + (b.y * (1 + g) - a.y) * u + (d.y * (1 + h) - a.y) * v) / denominator);
      const index = (y * work.width + x) * 4;
      const input = (Math.max(0, Math.min(source.height - 1, py)) * source.width + Math.max(0, Math.min(source.width - 1, px))) * 4;
      output.data.set(pixels.subarray(input, input + 4), index);
    }
    context.putImageData(output, 0, 0);
    return work;
  }
  function buildTraceEdges(work, sensitivity, mode) {
    const context = work.getContext('2d', { willReadFrequently: true });
    const pixels = context.getImageData(0, 0, work.width, work.height).data, grey = new Float32Array(work.width * work.height);
    for (let index = 0; index < grey.length; index++) grey[index] = pixels[index * 4] * .299 + pixels[index * 4 + 1] * .587 + pixels[index * 4 + 2] * .114;
    const modeShift = mode === 'precision' ? 12 : mode === 'faithful' ? -10 : 0, threshold = Math.max(36, 205 - sensitivity * 1.85 + modeShift), points = [];
    for (let y = 1; y < work.height - 1; y++) for (let x = 1; x < work.width - 1; x++) {
      const index = y * work.width + x;
      const gx = -grey[index - work.width - 1] + grey[index - work.width + 1] - 2 * grey[index - 1] + 2 * grey[index + 1] - grey[index + work.width - 1] + grey[index + work.width + 1];
      const gy = -grey[index - work.width - 1] - 2 * grey[index - work.width] - grey[index - work.width + 1] + grey[index + work.width - 1] + 2 * grey[index + work.width] + grey[index + work.width + 1];
      if (Math.hypot(gx, gy) >= threshold) points.push({ x, y });
    }
    if (points.length > 3400) {
      const stride = points.length / 3400;
      return { work, points: Array.from({ length: 3400 }, (_, index) => points[Math.floor(index * stride)]) };
    }
    return { work, points };
  }
  function drawTracePreview(source, detections) {
    const preview = $('#tracePreview'), context = preview.getContext('2d'); preview.width = source.width; preview.height = source.height;
    context.fillStyle = '#09070d'; context.fillRect(0, 0, preview.width, preview.height); context.globalAlpha = .34; context.drawImage(source, 0, 0); context.globalAlpha = 1;
    context.lineCap = 'round'; context.lineJoin = 'round';
    detections.forEach(detection => {
      context.globalAlpha = detection.excluded ? .28 : 1;
      context.strokeStyle = detection.type === 'circle' ? '#9fffd7' : '#f6d58a'; context.lineWidth = Math.max(1.4, preview.width / 420); context.shadowColor = context.strokeStyle; context.shadowBlur = 7;
      context.beginPath();
      if (detection.type === 'circle') context.arc(detection.x, detection.y, detection.radius, 0, Math.PI * 2);
      else if (detection.type === 'line') { context.moveTo(detection.a.x, detection.a.y); context.lineTo(detection.b.x, detection.b.y); }
      else {
        detection.points.forEach(({ x, y }, index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
        context.closePath();
      }
      context.stroke(); context.shadowBlur = 0;
      if (detection.type === 'circle') {
        context.strokeStyle = 'rgba(159,255,215,.72)'; context.lineWidth = 1; const arm = Math.max(3, preview.width / 140);
        context.beginPath(); context.moveTo(detection.x - arm, detection.y); context.lineTo(detection.x + arm, detection.y); context.moveTo(detection.x, detection.y - arm); context.lineTo(detection.x, detection.y + arm); context.stroke();
      }
    });
    context.globalAlpha = 1;
  }
  function reviewedTrace() {
    const detections = traceSession.detections.flatMap((shape, index) => traceSession.excluded.has(index) ? [] : [{ ...shape, index }]);
    if (!$('#traceEqualRadii').checked) return detections;
    const circles = detections.filter(shape => shape.type === 'circle').sort((a, b) => a.radius - b.radius);
    const groups = [];
    for (const circle of circles) {
      const group = groups.at(-1);
      if (group && circle.radius <= group[0].radius * 1.05) group.push(circle);
      else groups.push([circle]);
    }
    const radii = new Map();
    for (const group of groups) {
      const radius = group.reduce((sum, circle) => sum + circle.radius, 0) / group.length;
      group.forEach(circle => radii.set(circle, radius));
    }
    return detections.map(shape => radii.has(shape) ? { ...shape, radius: radii.get(shape) } : shape);
  }
  function refreshTracePreview() {
    if (!traceSession.previewImage) return;
    const source = traceSession.pick === 'corners' ? traceSession.original : traceSession.previewImage;
    const detections = reviewedTrace();
    const excluded = traceSession.detections.flatMap((shape, index) => traceSession.excluded.has(index) ? [{ ...shape, excluded: true }] : []);
    drawTracePreview(source, traceSession.pick === 'corners' ? [] : [...excluded, ...detections]);
    const context = $('#tracePreview').getContext('2d');
    const marks = traceSession.pick === 'corners' ? traceSession.corners : traceSession.pick === 'scale' || !traceSession.pick ? traceSession.calibration : traceSession.manualMarks;
    $('#traceFinishOutline').hidden = traceSession.pick !== 'outline';
    $('#traceFinishOutline').disabled = traceSession.manualMarks.length < 3;
    $('#traceCancelMarks').hidden = !['circle', 'line', 'outline'].includes(traceSession.pick);
    marks.forEach((point, index) => {
      context.fillStyle = '#9fffd7';
      context.font = 'bold 14px sans-serif';
      context.fillText(String(index + 1), point.x + 5, point.y - 5);
      context.beginPath(); context.arc(point.x, point.y, 3, 0, Math.PI * 2); context.fill();
    });
    if (traceSession.detections.length) {
      const count = traceSession.detections.length;
      $('#traceSummary').textContent = `${detections.length} of ${count} shapes selected. Tap an outline to include or exclude it.`;
    }
    $('#traceAcceptBtn').disabled = !detections.length || Boolean(traceSession.pick) || $('#traceAnalyzeBtn').disabled;
  }
  function renderTraceReview() {
    const detections = traceSession.detections;
    $('#traceReview').replaceChildren(...detections.map((shape, index) => {
      const label = document.createElement('label'), checkbox = document.createElement('input');
      checkbox.type = 'checkbox'; checkbox.checked = !traceSession.excluded.has(index);
      checkbox.onchange = () => {
        if (checkbox.checked) traceSession.excluded.delete(index);
        else traceSession.excluded.add(index);
        refreshTracePreview();
      };
      label.append(checkbox, `${shape.type === 'circle' ? 'Circle' : shape.type === 'line' ? 'Line' : 'Outline'} ${index + 1}`);
      return label;
    }));
  }
  function finishTraceMarks(shape) {
    if (!shape) return;
    traceSession.manual.push(shape);
    traceSession.detections.push(shape);
    traceSession.manualMarks = []; traceSession.pick = null;
    $('#traceStatus').textContent = 'Review the overlay';
    renderTraceReview(); refreshTracePreview();
  }
  async function analyzeTrace() {
    const imageShape = state.shapes[traceSession.imageIndex]; if (!imageShape || imageShape.type !== 'image') return closeTraceStudio();
    if (traceSession.pick) return;
    const run = ++traceSession.run, mode = $('#traceMode').value, sensitivity = Number($('#traceSensitivity').value);
    $('#traceStatus').textContent = 'Finding geometric structure…'; $('#traceAcceptBtn').disabled = true; $('#traceAnalyzeBtn').disabled = true;
    await new Promise(resolve => requestAnimationFrame(resolve));
    try {
      const image = imageCache.get(imageShape.src) || await loadImageSource(imageShape.src); imageCache.set(imageShape.src, image);
      if (run !== traceSession.run) return;
      const original = traceSession.original || traceRaster(image);
      const corrected = traceSession.corners.length === 4 ? rectifyTrace(original, traceSession.corners, Number($('#traceAspect').value)) : original;
      const { work, points } = buildTraceEdges(corrected, sensitivity, mode);
      const random = traceRandom((work.width * 73856093) ^ (work.height * 19349663) ^ sensitivity);
      const detections = [], circleDetections = $('#traceCircles').checked ? traceCircleDetections(points, work.width, work.height, mode, random) : [];
      detections.push(...circleDetections);
      if ($('#traceLines').checked) {
        const linePoints = circleDetections.length ? points.filter(point => !circleDetections.some(circle => Math.abs(Math.hypot(point.x - circle.x, point.y - circle.y) - circle.radius) < 4.5)) : points;
        detections.push(...traceLineDetections(linePoints, work.width, work.height, mode, random));
      }
      if (run !== traceSession.run) return;
      detections.push(...traceSession.manual);
      traceSession = { ...traceSession, detections, sourceWidth: work.width, sourceHeight: work.height, previewImage: work, original, excluded: new Set(), run };
      $('#traceResetCorners').hidden = traceSession.corners.length !== 4;
      renderTraceReview();
      $('#traceSummary').textContent = detections.length ? '' : 'No shapes selected.';
      $('#traceStatus').textContent = detections.length ? 'Review the overlay' : 'No clear geometry found · adjust detection or add missing geometry';
    } catch (error) {
      traceSession.detections = [];
      $('#traceReview').replaceChildren();
      console.warn('Trace analysis failed', error); $('#traceStatus').textContent = traceSession.corners.length === 4 ? 'Check the corner order or reset page correction' : 'Could not analyze this image'; $('#traceSummary').innerHTML = '<b>No reconstruction created</b><small>Keep the reference or try another image.</small>';
    } finally { if (run === traceSession.run) { $('#traceAnalyzeBtn').disabled = false; refreshTracePreview(); } }
  }
  function openTraceStudio(index = state.selected) {
    const shape = state.shapes[index]; if (!shape || shape.type !== 'image') return;
    traceSession = { imageIndex: index, detections: [], sourceWidth: 0, sourceHeight: 0, previewImage: null, run: traceSession.run + 1, corners: [], calibration: [], manual: [], manualMarks: [], excluded: new Set(), pick: null };
    $('#traceReview').replaceChildren();
    $('#traceCancelMarks').hidden = true; $('#traceFinishOutline').hidden = true;
    $('#traceKnownWidth').value = '';
    $('#traceAspect').value = '';
    $('#traceEqualRadii').checked = false;
    $('#traceResetCorners').hidden = true;
    $('#traceStudio').hidden = false; $('#traceSummary').innerHTML = '<b>Reading the sketch…</b><small>The original remains untouched on its reference layer.</small>'; $('#traceStatus').textContent = 'Preparing image…';
    analyzeTrace();
  }
  function closeTraceStudio() { traceSession.run++; $('#traceStudio').hidden = true; }
  function acceptTraceReconstruction() {
    const imageShape = state.shapes[traceSession.imageIndex], detections = reviewedTrace();
    if (!imageShape || imageShape.type !== 'image' || !detections.length || !traceSession.sourceWidth) return;
    const knownDistance = Number($('#traceKnownWidth').value), knownUnit = $('#traceKnownUnit').value;
    if (!$('#traceKnownWidth').reportValidity()) return;
    if (traceSession.calibration.length === 2 && !(knownDistance > 0)) {
      $('#traceStatus').textContent = 'Enter the known distance between the marks';
      $('#traceKnownWidth').focus();
      return;
    }
    const referenceDistance = traceSession.calibration.length === 2 ? dist(...traceSession.calibration) : traceSession.sourceWidth;
    const scale = knownDistance > 0 ? toWorldUnits(knownDistance, knownUnit) / referenceDistance : imageShape.w / traceSession.sourceWidth;
    snapshot();
    const width = traceSession.sourceWidth * scale, height = traceSession.sourceHeight * scale;
    if (traceSession.corners.length === 4) layerForShape(imageShape).visible = false;
    else { imageShape.w = width; imageShape.h = height; }
    const layer = addLayer(`Reconstruction · ${imageShape.name || 'Sketch'}`);
    const left = imageShape.c.x - width / 2, top = imageShape.c.y - height / 2;
    const map = point => rotatedPoint({ x: left + point.x * scale, y: top + point.y * scale }, imageShape.c, imageShape.rotation || 0);
    const created = detections.map(detection => detection.type === 'circle'
      ? ensureShapeId({ type: 'circle', name: 'Traced circle', c: map({ x: detection.x, y: detection.y }), r: detection.radius * scale, color: state.stroke, width: state.strokeWidth, layerId: layer.id })
      : detection.type === 'line'
        ? ensureShapeId({ type: 'line', name: 'Traced line', a: map(detection.a), b: map(detection.b), color: state.stroke, width: state.strokeWidth, layerId: layer.id })
        : ensureShapeId({ type: 'path', name: 'Traced outline', points: detection.points.map(map), closed: true, color: state.stroke, width: state.strokeWidth, layerId: layer.id }));
    const firstIndex = state.shapes.length; state.shapes.push(...created); imageShape.opacity = Math.min(imageShape.opacity ?? .45, .28); state.selected = -1; state.multiSelected = created.map((shape, index) => firstIndex + index); state.snapTargets = [];
    closeTraceStudio(); setTool('pan'); renderLayers(); scheduleSave(); draw();
  }
  async function importSketch(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 25 * 1024 * 1024) { $('#saveState').lastChild.textContent = ' Image must be under 25 MB'; return; }
    $('#saveState').lastChild.textContent = ' Preparing sketch…';
    try {
      const source = await readFileAsDataURL(file), sourceImage = await loadImageSource(source), maxEdge = 1400;
      const rasterScale = Math.min(1, maxEdge / Math.max(sourceImage.naturalWidth, sourceImage.naturalHeight));
      const raster = document.createElement('canvas'); raster.width = Math.max(1, Math.round(sourceImage.naturalWidth * rasterScale)); raster.height = Math.max(1, Math.round(sourceImage.naturalHeight * rasterScale));
      const rasterContext = raster.getContext('2d'); rasterContext.fillStyle = '#ffffff'; rasterContext.fillRect(0, 0, raster.width, raster.height); rasterContext.drawImage(sourceImage, 0, 0, raster.width, raster.height);
      const compressedSource = raster.toDataURL('image/webp', .86), stageRect = stage.getBoundingClientRect();
      const fit = Math.min((stageRect.width * .72 / state.zoom) / raster.width, (stageRect.height * .72 / state.zoom) / raster.height, 1);
      const target = screenToWorld(stageRect.left + stageRect.width / 2, stageRect.top + stageRect.height / 2);
      setTool('select');
      snapshot(); const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Imported sketch'; const layer = addLayer(`Reference · ${cleanName}`);
      const shape = ensureShapeId({ type: 'image', name: cleanName, c: target, w: raster.width * fit, h: raster.height * fit, src: compressedSource, opacity: .45, layerId: layer.id });
      state.shapes.unshift(shape); state.selected = 0; state.copyPanelOpen = true; rememberCopySource(shape);
      imageCache.set(compressedSource, await loadImageSource(compressedSource)); scheduleSave(); renderLayers(); draw();
      requestAnimationFrame(() => openTraceStudio(0));
    } catch (error) { console.warn('Could not import sketch', error); $('#saveState').lastChild.textContent = ' Import failed'; }
    finally { $('#importInput').value = ''; }
  }

  function projectPayload() {
    return {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      app: 'Forma Sacra',
      savedAt: new Date().toISOString(),
      document: savedState(),
      history: { undo: state.undo.slice(-50), redo: state.redo.slice(-50) }
    };
  }
  function validateProject(payload) {
    if (!payload || payload.format !== PROJECT_FORMAT || !Number.isInteger(payload.version)) throw new Error('Choose a Forma Sacra or legacy Synergy project.');
    if (payload.version > PROJECT_VERSION) throw new Error('This project was created by a newer version of the studio.');
    const documentState = payload.document;
    if (!documentState || !Array.isArray(documentState.shapes) || !Array.isArray(documentState.layers) || !documentState.layers.length) throw new Error('The project is incomplete or damaged.');
    if (documentState.shapes.length > 20000 || documentState.layers.length > 200) throw new Error('The project is larger than this version can safely open.');
    const allowedTypes = new Set(['circle', 'line', 'measure', 'triangle', 'polygon', 'rectangle', 'path', 'image', 'fill']);
    documentState.shapes = documentState.shapes.filter(shape => shape && allowedTypes.has(shape.type));
    return payload;
  }
  async function importProject(file) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { $('#saveState').lastChild.textContent = ' Project must be under 50 MB'; return; }
    $('#saveState').lastChild.textContent = ' Opening project…';
    try {
      const payload = validateProject(JSON.parse(await file.text())), documentState = payload.document;
      archiveRecoverySnapshot(JSON.stringify(savedState()));
      state.undo = []; state.redo = []; state.selected = -1; state.multiSelected = []; state.draft = null; state.repeatMode = false; state.pasteGhosts = []; state.snapTargets = [];
      restoreDocument(documentState, true);
      if (Array.isArray(payload.history?.undo)) state.undo = payload.history.undo.filter(item => typeof item === 'string').slice(-50);
      if (Array.isArray(payload.history?.redo)) state.redo = payload.history.redo.filter(item => typeof item === 'string').slice(-50);
      syncDocumentUI(); persistState(); draw();
      $('#saveState').lastChild.textContent = ' Project opened';
    } catch (error) {
      console.warn('Could not open drawing project', error);
      $('#saveState').lastChild.textContent = ` ${error.message || 'Project could not be opened'}`;
    } finally { $('#importInput').value = ''; }
  }

  function newCanvas() {
    if (state.shapes.length || state.layers.length !== 1 || state.layers[0].name !== 'Geometry 1' || state.layers[0].locked || !state.layers[0].visible) {
      archiveRecoverySnapshot(JSON.stringify(savedState()));
      lastRecoveryAt = Date.now();
      snapshot();
    }
    state.shapes = [];
    state.layers = [{ id: 'layer-1', name: 'Geometry 1', visible: true, locked: false }];
    state.activeLayerId = 'layer-1';
    state.selected = -1;
    state.lastCopyId = null;
    state.clipboardShapes = [];
    state.copyPanelOpen = false;
    if (zoomAnimation) cancelAnimationFrame(zoomAnimation);
    zoomAnimation = 0;
    zoomTarget = 1;
    state.pan = { x: 0, y: 0 };
    state.zoom = 1;
    closeShapeEdit();
    updateZoom();
    renderLayers();
    setTool('select');
    persistState();
  }

  function polar(radius, angle, center = { x: 0, y: 0 }) { return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }; }
  function arcPoints(center, radius, start, end, steps = 36) { return Array.from({ length: steps + 1 }, (_, index) => polar(radius, start + (end - start) * index / steps, center)); }
  function spiralPoints(scale, turns, growth = .12, mirror = 1) {
    return Array.from({ length: 181 }, (_, index) => { const angle = turns * Math.PI * 2 * index / 180, radius = scale * Math.exp(growth * angle); return { x: Math.cos(angle) * radius * mirror, y: Math.sin(angle) * radius }; });
  }
  function patternIconMarkup(id) {
    const svg = body => `<svg class="pattern-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
    const circle = (x, y, radius, className = '') => `<circle${className ? ` class="${className}"` : ''} cx="${x}" cy="${y}" r="${radius}"/>`;
    const line = (x1, y1, x2, y2, className = '') => `<line${className ? ` class="${className}"` : ''} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    const polygon = (points, className = '') => `<polygon${className ? ` class="${className}"` : ''} points="${points}"/>`;
    const radialCenters = (radius, count = 6, offset = -Math.PI / 2) => Array.from({ length: count }, (_, index) => [24 + Math.cos(offset + index * Math.PI * 2 / count) * radius, 24 + Math.sin(offset + index * Math.PI * 2 / count) * radius]);
    const rings = (centers, radius, className = '') => centers.map(([x, y]) => circle(x.toFixed(2), y.toFixed(2), radius, className)).join('');
    const seedCenters = [[24, 24], ...radialCenters(8)];
    const flowerCenters = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 2) flowerCenters.push([24 + q * 8 + r * 4, 24 + r * 6.93]);
    const fruitCenters = [[24, 24], ...radialCenters(8), ...radialCenters(16)];
    const starPoints = Array.from({ length: 10 }, (_, index) => { const radius = index % 2 ? 7.2 : 18; const angle = -Math.PI / 2 + index * Math.PI / 5; return `${(24 + Math.cos(angle) * radius).toFixed(1)},${(24 + Math.sin(angle) * radius).toFixed(1)}`; }).join(' ');
    const spiralPath = 'M24 24c0-3 4-4 6-2 3 3 1 8-3 10-7 4-15-1-15-9 0-11 11-18 21-13 13 7 14 25 4 34';
    const icons = {
      vesica: rings([[19, 24], [29, 24]], 12),
      seed: `${circle(24,24,17,'soft')}${rings(seedCenters, 8)}`,
      egg: `${rings([[20,14],[28,14],[16,21],[24,21],[32,21],[20,28],[28,28]],8)}${circle(24,24,18,'soft')}`,
      flower: `${circle(24,24,20,'soft')}${rings(flowerCenters, 7.8)}`,
      fruit: `${rings(fruitCenters,3.4)}${polygon('24,8 37.9,16 37.9,32 24,40 10.1,32 10.1,16','soft')}`,
      metatron: `${rings(fruitCenters,2.5)}${polygon('24,8 37.9,16 37.9,32 24,40 10.1,32 10.1,16')}${polygon('24,8 37.9,32 10.1,32')}${polygon('24,40 37.9,16 10.1,16')}${line(10.1,16,37.9,32,'soft')}${line(37.9,16,10.1,32,'soft')}`,
      tree: `${line(24,7,24,41,'soft')}${line(24,12,14,20)}${line(24,12,34,20)}${line(14,20,24,27)}${line(34,20,24,27)}${line(14,20,14,32)}${line(34,20,34,32)}${line(14,32,24,40)}${line(34,32,24,40)}${rings([[24,8],[24,14],[14,20],[34,20],[24,26],[14,32],[34,32],[24,37],[24,42],[24,31]],2.5)}`,
      sri: `${polygon('24,5 42,39 6,39')}${polygon('24,43 40,13 8,13')}${polygon('24,10 37,34 11,34','soft')}${polygon('24,38 35,17 13,17','soft')}${polygon('24,14 33,31 15,31','soft')}${circle(24,24,1.5,'point')}`,
      'yin-yang': `${circle(24,24,18)}<path d="M24 6a9 9 0 0 1 0 18 9 9 0 0 0 0 18"/><path d="M24 6a18 18 0 0 1 0 36" class="soft"/>${circle(24,15,2,'point')}${circle(24,33,2)}`,
      merkaba: `${circle(24,24,20,'soft')}${polygon('24,6 41,36 7,36')}${polygon('24,42 41,12 7,12')}${circle(24,24,3,'accent')}`,
      triquetra: `<ellipse cx="24" cy="17" rx="7" ry="15" transform="rotate(0 24 24)"/><ellipse cx="24" cy="17" rx="7" ry="15" transform="rotate(120 24 24)"/><ellipse cx="24" cy="17" rx="7" ry="15" transform="rotate(240 24 24)"/>${circle(24,24,3,'soft')}`,
      labyrinth: `<path d="M24 42c-10 0-18-8-18-18S14 6 24 6s18 8 18 18-8 14-14 14S12 31 12 24s6-12 12-12 12 5 12 11-5 10-10 10-9-4-9-9 3-7 7-7 7 3 7 7-3 6-6 6-5-2-5-5"/>${circle(24,24,1.5,'point')}`,
      hexagram: `${polygon('24,6 42,37 6,37')}${polygon('24,42 42,11 6,11')}${circle(24,24,5,'soft')}`,
      pentagram: `${polygon(starPoints)}${circle(24,24,19,'soft')}`,
      torus: `${circle(24,24,18,'soft')}<ellipse cx="24" cy="24" rx="18" ry="7"/><ellipse cx="24" cy="24" rx="7" ry="18"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(45 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(-45 24 24)"/>`,
      'golden-rectangle': `<rect x="5" y="10" width="38" height="28"/>${line(28,10,28,38)}${line(28,24,43,24)}<path d="M5 38a28 28 0 0 1 28-28M28 38a14 14 0 0 1 14-14" class="soft"/>`,
      'golden-spiral': `<path d="${spiralPath}"/>${circle(24,24,19,'soft')}`,
      fibonacci: `<rect x="6" y="12" width="30" height="30"/>${line(24,12,24,42)}${line(24,30,36,30)}${line(30,30,30,36)}${line(30,33,36,33)}<path d="M6 42a30 30 0 0 1 30-30M24 42a18 18 0 0 1 18-18M24 30a12 12 0 0 1 12 12" class="soft"/>`,
      'phi-spiral': `<path d="${spiralPath}"/><path d="${spiralPath}" transform="translate(48 0) scale(-1 1)" class="soft"/>`,
      'pi-circle': `${circle(24,24,17)}${line(7,24,41,24)}<text x="24" y="17">π</text>`,
      'square-circle': `${circle(24,24,17)}<rect x="12" y="12" width="24" height="24" transform="rotate(45 24 24)"/>${circle(24,24,2,'accent')}`,
      phyllotaxis: Array.from({ length: 30 }, (_, index) => { const angle = index * 2.39996, radius = 2.7 * Math.sqrt(index); return circle((24 + Math.cos(angle) * radius).toFixed(2), (24 + Math.sin(angle) * radius).toFixed(2), Math.max(.7, 1.45 - index * .018), 'point'); }).join('')
    };
    return svg(icons[id] || `${circle(24,24,16)}${circle(24,24,2,'point')}`);
  }
  function renderPatternLibrary() {
    const query = $('#patternSearch').value.trim().toLowerCase(), category = $('#patternCategory').value;
    const matches = patternCatalog.filter(pattern => (category === 'all' || pattern.category === category) && `${pattern.name} ${pattern.detail}`.toLowerCase().includes(query));
    $('#patternGrid').innerHTML = matches.length ? matches.map(pattern => `<button class="pattern-card" type="button" data-template="${pattern.id}"><i>${patternIconMarkup(pattern.id)}</i><span><b>${pattern.name}</b><small>${pattern.detail}</small><em><strong>Symbolic lens</strong>${escapeHTML(symbolicMeanings[pattern.id] || '')}</em></span></button>`).join('') : '<p class="pattern-empty">No matching construction. Try another name or family.</p>';
  }
  function addTemplate(name) {
    const pattern = patternCatalog.find(item => item.id === name); if (!pattern) return;
    state.starterSize = positiveNumber($('#starterSize').value, state.starterSize);
    state.starterUnit = safeUnit($('#starterUnit').value, state.starterUnit);
    const radius = Math.max(.001, toWorldUnits(state.starterSize, state.starterUnit) / 2);
    const base = { color: state.stroke, width: state.strokeWidth }, items = [];
    const circle = (x, y, r, extra = {}) => items.push({ type: 'circle', c: { x, y }, r, ...base, ...extra });
    const line = (a, b, extra = {}) => items.push({ type: 'line', a, b, ...base, ...extra });
    const path = (points, extra = {}) => items.push({ type: 'path', points, ...base, ...extra });
    const triangle = points => items.push({ type: 'triangle', name: 'Triangle', points, ...base });
    const rectangle = (a, b) => items.push({ type: 'rectangle', name: 'Rectangle', a, b, ...base });
    const regular = (sides, r, angle = -Math.PI / 2) => items.push({ type: 'polygon', c: { x: 0, y: 0 }, r, angle, sides, ...base });
    const ring = (distance, count, fn) => { for (let i = 0; i < count; i++) { const point = polar(distance, i * Math.PI * 2 / count - Math.PI / 2); fn(point, i); } };

    if (name === 'vesica') { circle(-radius / 2, 0, radius); circle(radius / 2, 0, radius); }
    if (name === 'seed') { circle(0, 0, radius); ring(radius, 6, point => circle(point.x, point.y, radius)); }
    if (name === 'egg') {
      [[0,0],[-.5,-.866],[.5,-.866],[-.5,0],[.5,0],[-.5,.866],[.5,.866]].forEach(([x,y]) => circle(x * radius, y * radius, radius));
    }
    if (name === 'flower') {
      for (let q = -2; q <= 2; q++) for (let s = -2; s <= 2; s++) { const t = -q - s; if (Math.max(Math.abs(q), Math.abs(s), Math.abs(t)) <= 2) circle(radius * (q + s / 2), radius * .8660254 * s, radius); }
    }
    if (name === 'fruit') { circle(0, 0, radius * .55); ring(radius * 1.8, 6, point => circle(point.x, point.y, radius * .55)); ring(radius * 3.6, 6, point => circle(point.x, point.y, radius * .55)); }
    if (name === 'metatron') {
      const points = [{ x: 0, y: 0 }]; ring(radius, 6, point => points.push(point)); ring(radius * 2, 6, point => points.push(point));
      points.forEach(point => circle(point.x, point.y, radius * .27));
      for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (dist(points[i], points[j]) <= radius * 2.05) line(points[i], points[j], { width: Math.max(.7, state.strokeWidth * .6) });
    }
    if (name === 'tree') {
      const p = [{x:0,y:-2.45},{x:.85,y:-1.65},{x:-.85,y:-1.65},{x:.85,y:-.65},{x:-.85,y:-.65},{x:0,y:0},{x:.85,y:.95},{x:-.85,y:.95},{x:0,y:1.65},{x:0,y:2.45}].map(point => ({x:point.x*radius,y:point.y*radius}));
      [[0,1],[0,2],[1,2],[1,3],[1,5],[2,4],[2,5],[3,4],[3,5],[3,6],[4,5],[4,7],[5,6],[5,7],[5,8],[6,7],[6,8],[7,8],[8,9]].forEach(([a,b]) => line(p[a],p[b],{width:Math.max(.7,state.strokeWidth*.65)}));
      p.forEach(point => circle(point.x, point.y, radius * .27));
    }
    if (name === 'sri') {
      circle(0, 0, radius * 2.5); circle(0, 0, radius * 2.15); circle(0, 0, radius * .16);
      const upward = [[[-2.1,1.45],[2.1,1.45],[0,-2.15]], [[-1.72,.88],[1.72,.88],[0,-1.72]], [[-1.35,.35],[1.35,.35],[0,-1.34]], [[-.95,-.2],[.95,-.2],[0,-.96]]];
      const downward = [[[-2.05,-1.22],[2.05,-1.22],[0,2.18]], [[-1.78,-.7],[1.78,-.7],[0,1.72]], [[-1.45,-.18],[1.45,-.18],[0,1.34]], [[-1.12,.3],[1.12,.3],[0,1.02]], [[-.78,.62],[.78,.62],[0,.28]]];
      [...upward,...downward].forEach(coords => triangle(coords.map(([x,y]) => ({x:x*radius,y:y*radius}))));
      const gate = radius * 2.75; rectangle({x:-gate,y:-gate},{x:gate,y:gate});
      [-1,1].forEach(side => { line({x:side*gate,y:-radius*.45},{x:side*(gate+radius*.35),y:-radius*.45}); line({x:side*gate,y:radius*.45},{x:side*(gate+radius*.35),y:radius*.45}); });
    }
    if (name === 'yin-yang') {
      const r = radius * 2; circle(0, 0, r); path([...arcPoints({x:0,y:-r/2},r/2,-Math.PI/2,Math.PI/2),...arcPoints({x:0,y:r/2},r/2,-Math.PI/2,-Math.PI*3/2).slice(1)]);
      circle(0,-r/2,r*.11); circle(0,r/2,r*.11);
    }
    if (name === 'merkaba' || name === 'hexagram') { const r = radius * 2.15; triangle([polar(r,-Math.PI/2),polar(r,Math.PI/6),polar(r,Math.PI*5/6)]); triangle([polar(r,Math.PI/2),polar(r,Math.PI*7/6),polar(r,Math.PI*11/6)]); if (name === 'merkaba') { circle(0,0,r); regular(6,r*.58); } }
    if (name === 'triquetra') { const r = radius * 1.6; ring(radius * .72,3,point => circle(point.x,point.y,r)); circle(0,0,radius*.72); }
    if (name === 'labyrinth') { path(Array.from({length:280},(_,i)=>{const a=-Math.PI/2+i/279*Math.PI*7, r=radius*(.3+i/279*2.7);return polar(r,a);})); circle(0,0,radius*.22); }
    if (name === 'pentagram') { const points=Array.from({length:5},(_,i)=>polar(radius*2.2,-Math.PI/2+i*Math.PI*2/5)), order=[0,2,4,1,3,0]; path(order.map(index=>points[index]),{closed:true,snapPoints:points}); circle(0,0,radius*2.2); }
    if (name === 'torus') { circle(0,0,radius*2.2); for(let i=-5;i<=5;i++){const x=i*radius*.22, r=Math.sqrt(Math.max(0,(radius*2.2)**2-x*x)); circle(x,0,r);} }
    if (name === 'golden-rectangle') { const phi=(1+Math.sqrt(5))/2, h=radius*2, w=h*phi; rectangle({x:-w/2,y:-h/2},{x:w/2,y:h/2}); line({x:w/2-h,y:-h/2},{x:w/2-h,y:h/2}); path(spiralPoints(radius*.05,2.4,.306).map(point=>({x:point.x-w*.18,y:point.y+h*.16}))); }
    if (name === 'golden-spiral') { path(spiralPoints(radius*.08,2.8,.306)); circle(0,0,radius*.12); }
    if (name === 'phi-spiral') { path(spiralPoints(radius*.07,2.65,.306,1)); path(spiralPoints(radius*.07,2.65,.306,-1)); }
    if (name === 'fibonacci') { const unit=radius*.22, values=[1,1,2,3,5,8]; let x=-radius*2.4; values.forEach(value=>{rectangle({x,y:-value*unit/2},{x:x+value*unit,y:value*unit/2});x+=value*unit;}); path(spiralPoints(radius*.05,2.2,.306).map(point=>({x:point.x-radius*.35,y:point.y}))); }
    if (name === 'pi-circle') { const r=radius*1.3; circle(-radius*1.15,0,r); line({x:-radius*1.15-r,y:0},{x:-radius*1.15+r,y:0}); const start={x:radius*.45,y:0}, end={x:start.x+Math.PI*r*2,y:0}; line(start,end); for(let i=0;i<=3;i++) line({x:start.x+i*r*2,y:-radius*.16},{x:start.x+i*r*2,y:radius*.16},{width:Math.max(.7,state.strokeWidth*.7)}); }
    if (name === 'square-circle') { const r=radius*1.8, side=r*Math.sqrt(Math.PI); circle(0,0,r); rectangle({x:-side/2,y:-side/2},{x:side/2,y:side/2}); line({x:-r,y:0},{x:r,y:0}); }
    if (name === 'phyllotaxis') { const golden=Math.PI*(3-Math.sqrt(5)); for(let i=1;i<=100;i++){const p=polar(radius*.25*Math.sqrt(i),i*golden);circle(p.x,p.y,Math.max(1.7,radius*.045),{width:Math.max(.6,state.strokeWidth*.65)});} }

    if (!items.length) return;
    const layer = addLayer(pattern.name);
    state.clipboardShapes = items.map(item => { const copy = JSON.parse(JSON.stringify(item)); copy.layerId = layer.id; delete copy.id; return copy; });
    state.pasteSingle = true; state.pasteLabel = pattern.name;
    $('#pasteToolbar b').textContent = `Place ${pattern.name}`;
    $('#pasteToolbar small').textContent = `Tap to place or drag and release · ${state.starterSize} ${state.starterUnit}`;
    $('#patternLibrary').hidden = true; startPasteMode(); state.pasteSingle = true; state.pasteLabel = pattern.name;
    scheduleSave(); renderLayers(); draw();
  }

  function cymaticHash(value) { return Math.abs(Math.sin(value * 12.9898 + 78.233) * 43758.5453) % 1; }
  function cymaticProfile(frequency) {
    const hz = Math.max(20, Math.min(8000, frequency || 528)), seed = Math.round(hz * 10), pitchFloat = 69 + 12 * Math.log2(hz / 440), pitch = Math.round(pitchFloat);
    const pitchClass = (pitch % 12 + 12) % 12, octave = Math.floor(pitch / 12) - 1, h1 = cymaticHash(seed + pitch * 31), h2 = cymaticHash(seed + 97), h3 = cymaticHash(seed + 211), direction = h3 > .5 ? 1 : -1;
    return { petals: 5 + (pitchClass * 5 + octave * 3 + Math.floor(h1 * 7)) % 14, inner: 3 + (pitchClass * 2 + Math.floor(h2 * 8)) % 10, rings: 3 + (octave + Math.floor(h2 * 5)) % 5, twist: direction * (.42 + h1 * .92), phase: h2 * Math.PI * 2 };
  }
  function generateCymaticSeal() {
    const frequency = Math.max(20, Math.min(8000, Number($('#cymaticFrequency').value) || 528)), scale = Number($('#cymaticScale').value) || 2.3;
    $('#cymaticFrequency').value = Number(frequency.toFixed(2));
    const profile = cymaticProfile(frequency), radius = Math.max(56, Math.min(190, state.gridSize * scale));
    const layer = addLayer(`Cymatic · ${Number(frequency.toFixed(2))} Hz`); snapshot();
    const base = { color: state.stroke, width: state.strokeWidth, layerId: layer.id, cymaticFrequency: frequency }, items = [];
    for (let layerIndex = 0; layerIndex < 3; layerIndex++) {
      const points = [];
      for (let index = 0; index <= 240; index++) {
        const a = index / 240 * Math.PI * 2, ring = radius * (.29 + layerIndex * .23), wave = radius * (.12 - layerIndex * .014) * Math.cos(profile.petals * a + profile.phase + layerIndex * .52), detail = radius * .045 * Math.cos(profile.inner * a - profile.phase);
        const r = ring + wave + detail, angle = a + profile.twist * (r / radius) * .34;
        points.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
      }
      items.push({ type: 'path', name: `Cymatic ${frequency} Hz`, points, closed: true, snapPoints: points.filter((_, index) => index % 30 === 0), ...base });
    }
    for (let ring = 1; ring <= Math.min(5, Math.max(1, profile.rings)); ring++) items.push({ type: 'circle', c: { x: 0, y: 0 }, r: radius * (.11 + ring * .095), ...base });
    items.push({ type: 'circle', name: `Cymatic seal · ${frequency} Hz`, c: { x: 0, y: 0 }, r: radius, ...base });
    items.push({ type: 'circle', c: { x: 0, y: 0 }, r: radius * .055, ...base });
    const rect = canvas.getBoundingClientRect(), target = screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const placed = items.map(item => ensureShapeId(translatedShape(item, target.x, target.y)));
    state.shapes.push(...placed); state.selected = state.shapes.length - 1; state.copyPanelOpen = true; rememberCopySource(placed.at(-1));
    scheduleSave(); renderLayers(); draw();
  }

  function visibleShapes() { return state.shapes.filter(shapeIsVisible).sort((first, second) => (first.type === 'fill' ? -1 : 0) - (second.type === 'fill' ? -1 : 0)); }
  function vectorShapes() {
    return visibleShapes().filter(shape => !['image', 'fill', 'measure'].includes(shape.type));
  }
  function svgBounds(shapes) {
    const points = shapes.flatMap(shape => {
      const { left, right, top, bottom } = shapeBounds(shape);
      return [{ x: left, y: top }, { x: right, y: bottom }];
    });
    const xs = points.map(point => point.x), ys = points.map(point => point.y), artboard = canvasWorldSize();
    const minX = artboard ? -artboard.width / 2 : Math.min(...xs) - 30, minY = artboard ? -artboard.height / 2 : Math.min(...ys) - 30;
    const width = artboard ? artboard.width : Math.max(...xs) - Math.min(...xs) + 60, height = artboard ? artboard.height : Math.max(...ys) - Math.min(...ys) + 60;
    return { minX, minY, width, height };
  }
  function svgMarkup(geometryOnly = false) {
    const shapes = geometryOnly ? vectorShapes() : visibleShapes();
    if (!shapes.length) return '';
    const { minX, minY, width, height } = svgBounds(shapes);
    const elements = shapes.map(shape => {
      const common = `fill="none" stroke="${shape.color}" stroke-width="${shape.width}"`;
      if (shape.type === 'circle') return `<circle cx="${shape.c.x}" cy="${shape.c.y}" r="${shape.r}" ${common}/>`;
      if (shape.type === 'line' || shape.type === 'measure') return `<line x1="${shape.a.x}" y1="${shape.a.y}" x2="${shape.b.x}" y2="${shape.b.y}" ${common}${shape.type === 'measure' ? ' stroke-dasharray="5 4"' : ''}/>`;
      if (shape.type === 'polygon') {
        const polygonPoints = Array.from({ length: shape.sides }, (_, i) => `${shape.c.x + Math.cos(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r},${shape.c.y + Math.sin(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r}`).join(' ');
        return `<polygon points="${polygonPoints}" ${common}/>`;
      }
      if (shape.type === 'triangle') return `<polygon points="${shape.points.map(point => `${point.x},${point.y}`).join(' ')}" ${common}/>`;
      if (shape.type === 'path') return `<${shape.closed ? 'polygon' : 'polyline'} points="${shape.points.map(point => `${point.x},${point.y}`).join(' ')}" ${common}/>`;
      if (shape.type === 'image' || shape.type === 'fill') {
        const rotation = shape.rotation ? ` transform="rotate(${shape.rotation * 180 / Math.PI} ${shape.c.x} ${shape.c.y})"` : '';
        return `<image href="${shape.src}" x="${shape.c.x - shape.w / 2}" y="${shape.c.y - shape.h / 2}" width="${shape.w}" height="${shape.h}" opacity="${shape.opacity ?? (shape.type === 'fill' ? 1 : .45)}"${rotation}/>`;
      }
      if (shape.type === 'rectangle') return `<polygon points="${boxCorners(shape).map(point => `${point.x},${point.y}`).join(' ')}" ${common}/>`;
      return '';
    }).join('');
    const dimensions = geometryOnly ? `width="${width / 96}in" height="${height / 96}in"` : `width="${width}" height="${height}"`;
    const background = geometryOnly ? '' : `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#0d0b13"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" ${dimensions}>${background}${elements}</svg>`;
  }
  function download(content, type, name) { downloadBlob(new Blob([content], { type }), name); }
  function downloadBlob(blob, name) {
    if (typeof window.SynergyAndroid?.save === 'function') {
      const reader = new FileReader();
      reader.onload = () => window.SynergyAndroid.save(name, reader.result.split(',')[1]);
      reader.onerror = () => alert('Could not prepare the export.');
      reader.readAsDataURL(blob);
      return;
    }
    const anchor = document.createElement('a'); anchor.href = URL.createObjectURL(blob); anchor.download = name; anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  }
  async function exportPng() {
    const svg = svgMarkup(); if (!svg) return;
    const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1]?.split(/\s+/).map(Number); if (!viewBox?.every(Number.isFinite)) return;
    const worldWidth = Math.max(1, viewBox[2]), worldHeight = Math.max(1, viewBox[3]);
    const scale = Math.min(2, 4096 / Math.max(worldWidth, worldHeight));
    const raster = document.createElement('canvas'); raster.width = Math.max(1, Math.round(worldWidth * scale)); raster.height = Math.max(1, Math.round(worldHeight * scale));
    const rasterContext = raster.getContext('2d'), previousContext = ctx, previousZoom = state.zoom, previousSelected = state.selected, previousEraseHover = state.eraseHover;
    let dataUrl;
    try {
      ctx = rasterContext; state.zoom = 1; state.selected = -1; state.eraseHover = -1; state.exporting = true;
      ctx.setTransform(scale, 0, 0, scale, -viewBox[0] * scale, -viewBox[1] * scale);
      ctx.fillStyle = '#0d0b13'; ctx.fillRect(viewBox[0], viewBox[1], worldWidth, worldHeight);
      visibleShapes().forEach(shape => renderShape(shape));
      dataUrl = raster.toDataURL('image/png', 1);
    } finally {
      ctx = previousContext; state.zoom = previousZoom; state.selected = previousSelected; state.eraseHover = previousEraseHover; state.exporting = false; draw();
    }
    const binary = atob(dataUrl.split(',')[1]), bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    const file = new File([bytes], 'forma-sacra.png', { type: 'image/png' });
    const mobileShare = !window.SynergyAndroid && matchMedia('(pointer: coarse)').matches && navigator.share && navigator.canShare?.({ files: [file] });
    if (mobileShare) {
      try { await navigator.share({ files: [file], title: 'Forma Sacra', text: 'My sacred geometry drawing' }); }
      catch (error) { if (error?.name === 'AbortError') return false; downloadBlob(file, file.name); }
    } else downloadBlob(file, file.name);
    return true;
  }
  function exportDrawing(type) {
    setExportMenu(false);
    if (type === 'project') download(JSON.stringify(projectPayload(), null, 2), 'application/vnd.synergy+json', 'drawing.formasacra');
    else if (type === 'recovery') restoreLatestRecovery();
    else if (type === 'svg' || type === 'scaled-svg') { const svg = svgMarkup(type === 'scaled-svg'); if (svg) download(svg, 'image/svg+xml', 'forma-sacra.svg'); }
    else {
      const lesson = firstDrawing;
      return exportPng().then(exported => {
        if (exported && firstDrawing === lesson && lesson?.step === 'export') setFirstDrawingStep('complete');
      }).catch(error => {
        console.error('Could not export PNG', error);
        if (firstDrawing === lesson && lesson?.step === 'export') $('#firstDrawingHint').textContent = 'PNG export failed. Try again or use the Export menu.';
      });
    }
  }

  function restoreLatestRecovery() {
    try {
      const entries = JSON.parse(localStorage.getItem(RECOVERY_KEY) || '[]');
      if (!entries.length) { $('#saveState').lastChild.textContent = ' No recovery snapshot yet'; return; }
      const recovery = JSON.parse(entries[0].document);
      if (state.shapes.length && !confirm(`Recover the autosave from ${new Date(entries[0].savedAt).toLocaleString()}? Your current canvas will become the next recovery snapshot.`)) return;
      archiveRecoverySnapshot(JSON.stringify(savedState()));
      state.undo = []; state.redo = []; state.selected = -1; state.multiSelected = []; state.draft = null;
      restoreDocument(recovery, true); syncDocumentUI(); persistState(); draw();
      $('#saveState').lastChild.textContent = ' Autosave recovered';
    } catch (error) { console.warn('Could not recover autosave', error); $('#saveState').lastChild.textContent = ' Recovery snapshot is damaged'; }
  }

  function loadLearning() {
    try {
      const saved = JSON.parse(localStorage.getItem(LEARNING_KEY));
      if (saved && typeof saved === 'object') learning = {
        selectedLevel: learningLevels.some(level => level.id === saved.selectedLevel) ? saved.selectedLevel : 'foundations',
        completed: Array.isArray(saved.completed) ? saved.completed.filter(id => allLessons.some(lesson => lesson.id === id)) : [],
        activeLessonId: allLessons.some(lesson => lesson.id === saved.activeLessonId) ? saved.activeLessonId : null
      };
    } catch (error) { console.warn('Could not restore learning progress', error); }
  }
  function saveLearning() {
    try { localStorage.setItem(LEARNING_KEY, JSON.stringify(learning)); }
    catch (error) { console.warn('Could not save learning progress', error); }
  }
  function activeLesson() { return allLessons.find(lesson => lesson.id === learning.activeLessonId) || null; }
  function meaningForLesson(lesson) {
    if (!lesson) return '';
    if (lessonSymbolicMeanings[lesson.id]) return lessonSymbolicMeanings[lesson.id];
    return symbolicMeanings[lesson.action?.value] || symbolicMeanings[lesson.action?.target] || 'This practice invites reflection on relationship, proportion, and the way unity expresses itself through form.';
  }
  const lessonGeometry = {
    'first-circle': 'Every point on the circle is one radius from its center. Diameter = 2 × radius.',
    'vesica-piscis': 'The two centers are one radius apart. The common chord is √3 times the center spacing.',
    'equilateral-triangle': 'All three sides are equal and each interior angle is 60°. Its height is √3 ÷ 2 times the side length.',
    'seed-of-life': 'Seven equal circles. Six outer centers sit one radius from the middle center, spaced 60° apart.',
    'flower-of-life': 'Nineteen equal circles in this construction. The center has rings of six and twelve lattice points.',
    'metatrons-cube': 'Connecting each pair of thirteen centers gives 78 segments before accounting for overlapping segments.',
    'golden-rectangle': 'The long side divided by the short side is φ ≈ 1.618. Removing a square leaves a smaller rectangle with the same ratio.',
    'fibonacci-growth': 'Each term is the sum of the prior two. Ratios of successive positive terms approach φ.',
    'pi-study': 'Circumference ÷ diameter = π ≈ 3.14159. A circle of diameter 4 in has circumference about 12.566 in.',
    'yin-yang': 'In this construction, two semicircles with half the outer radius make the S-shaped divider.'
  };
  const lessonConnections = {
    'first-circle': {
      observation: 'In an ideal ripple spreading across still water, the wavefront stays circular when the wave speed is the same in every direction. Its radius grows as speed × time.',
      practice: 'Draw two circles from the same center with radii 1 in and 2 in. Imagine them as two snapshots of one ripple. What stays fixed as the boundary grows?'
    },
    'line-between-points': {
      observation: 'In a uniform medium, the straight segment between two points is the shortest route between them. In optics, a ray follows a straight path through material with a uniform refractive index.',
      practice: 'Connect two existing centers and measure the interval. Consider how a single line changes two isolated points into a relationship.'
    },
    'measure-interval': {
      observation: 'Measurement compares an interval with a standard. An inch is exactly 25.4 mm, so switching between inches and millimeters changes the number while preserving the length.',
      practice: 'Measure one interval in inches and millimeters. Ask what the choice of unit reveals about the way you describe the same form.'
    },
    'vesica-piscis': {
      observation: 'The overlap resembles a lens in cross-section. In a real optical lens, refraction bends rays at the curved boundaries. The material and surface curvature determine how strongly the rays bend.',
      practice: 'Join one intersection to both centers. You get an equilateral triangle. Look at the lens as a shared space made by two equal boundaries.'
    },
    'equilateral-triangle': {
      observation: 'An ideal pin-jointed triangle stays rigid in its plane as long as its side lengths stay fixed. That property is used in trusses.',
      practice: 'Compare a triangle and a square. Add a diagonal to the square, then consider what the new line does to the structure.'
    },
    'seed-of-life': {
      observation: 'Six is the number of equal disks that can touch one equal disk in a plane without overlapping one another. The Seed uses the same 60° arrangement of centers, with closer spacing so its circles overlap.',
      practice: 'Measure from the middle center to any outer center. Follow the six centers around the ring and notice what one repeated interval makes possible.'
    },
    'flower-of-life': {
      observation: 'An ideal sheet of graphene has a honeycomb arrangement of carbon atoms. Its sixfold symmetry also appears in the Flower, though the atom positions form a honeycomb and the drawing’s circle centers form a triangular lattice.',
      practice: 'Trace a hexagon through six intersections, then find a triangle inside the surrounding pattern. Notice how changing what you attend to reveals a different form.'
    },
    'metatrons-cube': {
      observation: 'A flat projection can suggest depth, as a blueprint does. A crossing between projected edges can represent edges at different depths in the object.',
      practice: 'Pick out a cube-like frame among the lines. Compare the edges you perceive with the straight segments actually on the page.'
    },
    'revealed-petals': {
      observation: 'Boundaries divide space into regions. In a photograph, a change in brightness can make an existing edge easier for the eye to follow.',
      practice: 'Fill one enclosed petal, then fill its opposite. Notice which boundaries were already there and how color changes what you see first.'
    },
    'golden-rectangle': {
      observation: 'The golden ratio is a specific form of geometric self-similarity. In physics, similarity between scales is often approximate and holds over a limited range, as with a branching pattern.',
      practice: 'Find the square and the smaller rectangle. Measure both rectangles and see how the same proportion can be present at different scales.'
    },
    'fibonacci-growth': {
      observation: 'Some plants show spiral counts from neighboring Fibonacci numbers. These counts describe many observed arrangements, with variation between species and individuals.',
      practice: 'Read the square sizes in order and check each new size against the previous two. Consider how a simple rule can give rise to variety.'
    },
    'pi-study': {
      observation: 'A full turn is 2π radians. For circular motion, the distance traveled along the arc equals the radius multiplied by the angle in radians.',
      practice: 'Draw a 4-inch circle and imagine rolling it one full turn. Compare the distance it would travel, about 12.566 in, with the diameter you can measure on the canvas.'
    },
    'sri-yantra': {
      observation: 'Symmetry provides a practical way to inspect a construction. Mirrored points should have equal perpendicular distances from their axis.',
      practice: 'Locate the bindu, the central point in the Śrī Yantra. Follow a triangle outward, then return your attention to the center, as a short contemplative exercise.'
    },
    'tree-of-life': {
      observation: 'A network can be studied through its nodes and connections. Two diagrams can preserve the same network even when their node positions and line lengths differ.',
      practice: 'Follow two paths in Forma Sacra’s Tree diagram. Compare the connections you travel with the way the spheres are arranged on the page.'
    },
    'yin-yang': {
      observation: 'Rotating the ideal diagram by 180° exchanges the two lobes and their dots. Each lobe occupies half the disk before the dots are added.',
      practice: 'Compare the curved boundary and the two dots. In the yin–yang tradition, the opposite-colored dots invite reflection on how qualities can coexist and change.'
    },
    'lasso-transform': {
      observation: 'Translation and rotation preserve lengths and angles. Uniform scaling changes lengths and preserves angles.',
      practice: 'Scale a motif and compare an angle before and after. Which relationships help you recognize the same motif at a different size?'
    },
    'radial-composition': {
      observation: 'A regular sixfold arrangement maps onto itself after a 60° turn, as in an idealized snow crystal viewed along its main axis.',
      practice: 'Repeat a motif six times around one center, then imagine rotating it by one step. Observe where a small irregularity becomes visible.'
    },
    'original-seal': {
      observation: 'Symmetry, scale, and contrast can be inspected independently. Changing one of them gives you a way to see how it affects the whole composition.',
      practice: 'Choose one intention for the seal. Change a single interval or color and observe whether the drawing still expresses that intention.'
    }
  };
  function lessonNotes(lesson) {
    const geometry = lessonGeometry[lesson.id];
    const { observation, practice } = lessonConnections[lesson.id];
    return `<details class="lesson-notes"><summary>Explore this pattern</summary>
      ${geometry ? `<p><strong>Geometry</strong> ${escapeHTML(geometry)}</p>` : ''}
      <p><strong>Physics and nature</strong> ${escapeHTML(observation)}</p>
      <p><strong>Spiritual perspective</strong> ${escapeHTML(meaningForLesson(lesson))}</p>
      <p><strong>Try on the canvas</strong> ${escapeHTML(practice)}</p>
    </details>`;
  }
  function renderLearning() {
    const completed = new Set(learning.completed), percent = Math.round(completed.size / allLessons.length * 100);
    $('#learningProgressValue').textContent = `${percent}%`;
    $('#learningProgressRing').style.setProperty('--progress', percent);
    $('#learningCompletedCount').textContent = `${completed.size} of ${allLessons.length} complete`;
    $('#learningLevels').innerHTML = learningLevels.map(level => {
      const levelCompleted = level.lessons.filter(lesson => completed.has(lesson.id)).length;
      return `<button class="learning-level-button ${level.id === learning.selectedLevel ? 'active' : ''}" type="button" data-learning-level="${level.id}"><i class="learning-level-number">${level.number}</i><span><b>${escapeHTML(level.title)}</b><small>${escapeHTML(level.subtitle)}</small></span><i class="learning-level-check ${levelCompleted === level.lessons.length ? '' : 'incomplete'}">${levelCompleted === level.lessons.length ? '✓' : `${levelCompleted}/${level.lessons.length}`}</i></button>`;
    }).join('');
    const level = learningLevels.find(item => item.id === learning.selectedLevel) || learningLevels[0];
    $('#learningDetail').innerHTML = `<section class="learning-level-intro"><div><div class="learning-ornament">${level.ornament}</div><h3>${escapeHTML(level.title)}</h3><p>${escapeHTML(level.description)}</p></div><span class="learning-level-meta">${level.lessons.length} lessons · ${level.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)} min</span></section><div class="lesson-list">${level.lessons.map(lesson => {
      const done = completed.has(lesson.id), running = learning.activeLessonId === lesson.id;
      return `<article class="lesson-card ${done ? 'complete' : ''}"><i class="lesson-icon">${lesson.icon}</i><div class="lesson-copy"><b>${escapeHTML(lesson.title)}${done ? '<i>✓ Complete</i>' : running ? '<i>In progress</i>' : ''}</b><p>${escapeHTML(lesson.description)}</p>${lessonNotes(lesson)}<small>${lesson.minutes} min · practice on your canvas</small></div><button class="lesson-start" type="button" data-learning-lesson="${lesson.id}">${running ? 'Continue' : done ? 'Practice again' : 'Begin lesson'}</button></article>`;
    }).join('')}</div>`;
  }
  function renderLessonCoach(success = false) {
    const lesson = activeLesson();
    $('#lessonCoach').hidden = !lesson;
    if (!lesson) return;
    $('#lessonCoach').classList.toggle('success', success);
    $('#lessonCoachLevel').textContent = `${lesson.levelTitle} · Guided Path`;
    $('#lessonCoachTitle').textContent = success ? `${lesson.title} complete` : lesson.title;
    $('#lessonCoachHint').textContent = success ? 'Beautiful. The next lesson is ready whenever you are.' : lesson.hint;
    $('#lessonCoachGeometry').textContent = success ? '' : lessonGeometry[lesson.id] || '';
    $('#lessonCoachMeaning').textContent = success ? '' : `Symbolic lens · ${meaningForLesson(lesson)}`;
    $('#lessonCoachComplete').textContent = success ? 'View path' : 'Complete';
  }
  function openLearning(levelId) {
    if (levelId && learningLevels.some(level => level.id === levelId)) learning.selectedLevel = levelId;
    renderLearning(); $('#learningStudio').hidden = false; saveLearning();
  }
  const firstDrawingSteps = {
    welcome: ['Make your first drawing', 'Draw a circle, snap a copy, and export your work.', 'Start'],
    circle: ['1 of 3 · Draw a circle', 'Tap the canvas for the center, then tap again to set the size.', 'Select Circle'],
    copy: ['2 of 3 · Snap a copy', 'Place the preview where the two circles meet, or aim and tap on the canvas.', 'Snap copy'],
    export: ['3 of 3 · Export your drawing', 'Save a PNG. Your drawing stays on the canvas.', 'Export PNG'],
    complete: ['First drawing complete', 'Your circles are ready to keep working on.', 'Done']
  };
  function setFirstDrawingStep(step) {
    firstDrawing = { ...firstDrawing, step };
    const [title, hint, button] = firstDrawingSteps[step];
    $('#firstDrawing').hidden = false;
    $('#firstDrawingTitle').textContent = title;
    $('#firstDrawingHint').textContent = hint;
    $('#firstDrawingAction').textContent = button;
    $('#firstDrawingSkip').hidden = step === 'complete';
  }
  function closeFirstDrawing() {
    firstDrawing = null;
    $('#firstDrawing').hidden = true;
    try { localStorage.setItem(FIRST_DRAWING_KEY, '1'); } catch { /* The lesson is still dismissible in this session. */ }
  }
  $('#firstDrawingSkip').onclick = closeFirstDrawing;
  $('#firstDrawingReplay').onclick = () => {
    closeLearning(); closeMobileInspector(); firstDrawing = null; setFirstDrawingStep('welcome');
  };
  $('#firstDrawingAction').onclick = async () => {
    if (!firstDrawing) return;
    const { step, circleId } = firstDrawing;
    if (step === 'welcome' || step === 'circle') {
      closeMobileTools(); setTool('circle'); setFirstDrawingStep('circle');
    } else if (step === 'copy') {
      const circle = state.shapes.find(shape => shape.id === circleId && isCopyable(shape));
      if (!circle) { setTool('circle'); setFirstDrawingStep('circle'); return; }
      if (state.repeatSourceId !== circleId) startRepeatMode(circle);
      placeRepeatCopy();
    } else if (step === 'export') {
      stopRepeatMode();
      await exportDrawing('png');
    } else closeFirstDrawing();
  };
  function closeLearning() { $('#learningStudio').hidden = true; }
  function startLearningLesson(id) {
    const lesson = allLessons.find(item => item.id === id); if (!lesson) return;
    learning.activeLessonId = lesson.id; learning.selectedLevel = lesson.levelId; saveLearning(); closeLearning(); renderLessonCoach();
    if (lesson.action.kind === 'template') addTemplate(lesson.action.value);
    else setTool(lesson.action.value);
  }
  function completeActiveLesson() {
    const lesson = activeLesson(); if (!lesson) return;
    if (!learning.completed.includes(lesson.id)) learning.completed.push(lesson.id);
    saveLearning(); renderLearning(); renderLessonCoach(true);
  }
  function notifyLearningAction(kind, value) {
    const lesson = activeLesson(); if (!lesson || learning.completed.includes(lesson.id)) return;
    const action = lesson.action;
    const matchesShape = kind === 'shape' && action.kind === 'tool' && action.target === value;
    const matchesTemplate = kind === 'template' && action.kind === 'template' && action.target === value;
    const matchesTool = kind === 'tool' && action.kind === 'tool' && action.target === value;
    if (matchesShape || matchesTemplate || matchesTool) completeActiveLesson();
  }

  $$('.tool[data-tool]').forEach(button => button.addEventListener('click', () => setTool(button.dataset.tool === 'lasso' && state.tool === 'lasso' ? 'select' : button.dataset.tool)));
  const syncRailColor = () => $('#railColorPreview').style.setProperty('--current-stroke', state.stroke);
  const syncColorStudio = (color = state.stroke) => {
    const hsl = hexToHsl(color) || { h: 42, s: 81, l: 75 }, studio = $('#colorStudio');
    $('#colorHue').value = hsl.h; $('#colorTone').value = hsl.l; $('#colorIntensity').value = hsl.s;
    $('#colorHueOutput').textContent = `${hsl.h}°`; $('#colorToneOutput').textContent = `${hsl.l}%`; $('#colorIntensityOutput').textContent = `${hsl.s}%`;
    $('#colorHexInput').value = (normalizeHex(color) || state.stroke).toUpperCase();
    studio.style.setProperty('--picker-color', normalizeHex(color) || state.stroke);
    studio.style.setProperty('--tone-gradient', `linear-gradient(90deg,#07050b,hsl(${hsl.h} ${Math.max(35, hsl.s)}% 50%),#fff)`);
    studio.style.setProperty('--intensity-gradient', `linear-gradient(90deg,hsl(${hsl.h} 0% ${hsl.l}%),hsl(${hsl.h} 100% ${hsl.l}%))`);
  };
  const applyColorStudio = () => {
    const hue = Number($('#colorHue').value), tone = Number($('#colorTone').value), intensity = Number($('#colorIntensity').value);
    state.stroke = hslToHex(hue, intensity, tone); syncRailColor(); syncColorStudio(state.stroke); scheduleSave(); draw();
  };
  const closeRailColor = () => { $('#railColorPopover').hidden = true; $('#railColorButton').setAttribute('aria-expanded', 'false'); };
  function syncDocumentUI() {
    updateGridSize();
    renderRecentFillColors();
    $('#gridEnabled').checked = state.grid;
    $('#gridSnapEnabled').checked = state.gridSnap;
    $('#gridType').value = state.gridType; $('#gridValue').value = state.gridValue; $('#gridUnit').value = state.gridUnit;
    updateCanvasControls();
    state.units = state.ruler.unit; updateRulerUI();
    $('#starterSize').value = state.starterSize; $('#starterUnit').value = state.starterUnit;
    $('#strokeWidth').value = state.strokeWidth; syncStrokeWidthControl(state.strokeWidth); syncRailColor(); syncColorStudio();
    $('#revealOpacity').value = Math.round(state.fillOpacity * 100); $('#revealOpacityOutput').textContent = `${Math.round(state.fillOpacity * 100)}%`;
    zoomTarget = state.zoom; updateZoom();
    const lastMeasurement = [...state.shapes].reverse().find(shape => shape.type === 'measure');
    if (lastMeasurement) updateMeasurement(lastMeasurement.a, lastMeasurement.b);
    renderLayers(); renderRecall(); renderPatternLibrary(); renderLearning(); renderLessonCoach();
  }

  $('#railColorButton').onclick = event => {
    event.stopPropagation();
    const willOpen = $('#railColorPopover').hidden;
    $('#railColorPopover').hidden = !willOpen;
    $('#railColorButton').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      const button = event.currentTarget.getBoundingClientRect();
      const popover = $('#railColorPopover');
      const panel = $('#drawingTools').getBoundingClientRect();
      popover.style.left = `${Math.max(8, Math.min(panel.right + 7, window.innerWidth - popover.offsetWidth - 8))}px`;
      popover.style.top = `${Math.max(8, Math.min(button.top, window.innerHeight - popover.offsetHeight - 8))}px`;
      syncColorStudio();
    }
  };
  $('#railColorPopover').addEventListener('click', event => event.stopPropagation());
  document.addEventListener('click', closeRailColor);
  $('#drawingTools').addEventListener('scroll', closeRailColor, { passive: true });
  window.addEventListener('resize', closeRailColor);
  $('#learnBtn').onclick = () => {
    setWorkspaceMenu(false);
    setExportMenu(false);
    closeMobileInspector();
    openLearning();
    $('#closeLearningBtn').focus();
  };
  $('#closeLearningBtn').onclick = () => {
    closeLearning();
    const opener = mobileDrawers.matches ? '#mobileInspectorBtn'
      : $('main').classList.contains('inspector-collapsed') ? '#inspectorToggle' : '#learnBtn';
    $(opener).focus();
  };
  $('#learningStudio').addEventListener('click', event => { if (event.target === $('#learningStudio')) closeLearning(); });
  $('#learningLevels').addEventListener('click', event => { const button = event.target.closest('[data-learning-level]'); if (button) { learning.selectedLevel = button.dataset.learningLevel; saveLearning(); renderLearning(); } });
  $('#learningDetail').addEventListener('click', event => { const button = event.target.closest('[data-learning-lesson]'); if (button) startLearningLesson(button.dataset.learningLesson); });
  $('#lessonCoachComplete').onclick = () => { const lesson = activeLesson(); if (!lesson) return; if (learning.completed.includes(lesson.id)) openLearning(lesson.levelId); else completeActiveLesson(); };
  $('#lessonCoachClose').onclick = () => { learning.activeLessonId = null; saveLearning(); renderLessonCoach(); };
  ['colorHue', 'colorTone', 'colorIntensity'].forEach(id => $(`#${id}`).addEventListener('input', applyColorStudio));
  $('#colorHexInput').addEventListener('input', event => {
    const color = normalizeHex(event.target.value); if (!color) return;
    state.stroke = color; syncRailColor(); syncColorStudio(color); scheduleSave(); draw();
  });
  $('#colorHexInput').addEventListener('change', event => { const color = normalizeHex(event.target.value); if (color) { state.stroke = color; syncRailColor(); syncColorStudio(color); scheduleSave(); draw(); } else syncColorStudio(); });
  $$('.starter-grid [data-template]').forEach(button => button.addEventListener('click', () => {
    closeMobileTools();
    addTemplate(button.dataset.template);
  }));
  $('#openPatternLibrary').onclick = () => { closeMobileTools(); renderPatternLibrary(); $('#patternLibrary').hidden = false; $('#patternSearch').focus(); };
  $('#closePatternLibrary').onclick = () => { $('#patternLibrary').hidden = true; };
  $('#patternSearch').oninput = renderPatternLibrary;
  $('#patternCategory').onchange = renderPatternLibrary;
  $('#patternGrid').addEventListener('click', event => { const button = event.target.closest('[data-template]'); if (button) addTemplate(button.dataset.template); });
  $('#patternLibrary').addEventListener('click', event => { if (event.target === $('#patternLibrary')) $('#patternLibrary').hidden = true; });
  $('#gridEnabled').onchange = event => {
    state.grid = event.target.checked;
    scheduleSave(); draw();
  };
  $('#gridSnapEnabled').onchange = event => {
    state.gridSnap = event.target.checked;
    state.snapTargets = [];
    state.hover = { ...state.hover, snapped: false };
    if (state.repeatGhost && repeatAim) updateRepeatGhost(repeatAim);
    if (state.pasteGhosts.length && pasteAim) updatePasteGhost(pasteAim);
    scheduleSave(); draw();
  };
  $('#gridType').onchange = event => { state.gridType = event.target.value; scheduleSave(); draw(); };
  const syncGridValue = event => {
    state.gridValue = positiveNumber(event.target.value, state.gridValue);
    updateGridSize(); scheduleSave(); draw();
  };
  $('#gridValue').oninput = syncGridValue; $('#gridValue').onchange = syncGridValue;
  $('#gridUnit').onchange = event => {
    const worldSpacing = state.gridSize;
    state.gridUnit = safeUnit(event.target.value);
    state.gridValue = Number(fromWorldUnits(worldSpacing, state.gridUnit).toFixed(4));
    $('#gridValue').value = state.gridValue;
    updateGridSize(); scheduleSave(); draw();
  };
  $('#canvasPreset').onchange = event => chooseCanvasPreset(event.target.value);
  $('#canvasUnit').onchange = event => {
    const width = canvasWorldSize()?.width ?? toWorldUnits(state.canvasWidth, state.canvasUnit), height = canvasWorldSize()?.height ?? toWorldUnits(state.canvasHeight, state.canvasUnit);
    state.canvasUnit = event.target.value; state.canvasWidth = Number(fromWorldUnits(width, state.canvasUnit).toFixed(3)); state.canvasHeight = Number(fromWorldUnits(height, state.canvasUnit).toFixed(3));
    if (state.canvasPreset !== 'infinite') state.canvasPreset = 'custom'; updateCanvasControls(); scheduleSave(); draw();
  };
  const updateCanvasDimension = event => {
    readCanvasDimensions(); $('#canvasPreset').value = 'custom';
    $('#canvasSizeHint').textContent = `${state.canvasWidth} × ${state.canvasHeight} ${state.canvasUnit} · centered artboard`;
    scheduleSave(); draw();
    if (event?.type === 'change') updateCanvasControls();
  };
  $('#canvasWidth').oninput = updateCanvasDimension; $('#canvasHeight').oninput = updateCanvasDimension;
  $('#canvasWidth').onchange = updateCanvasDimension; $('#canvasHeight').onchange = updateCanvasDimension; $('#fitCanvasBtn').onclick = fitCanvas;
  $('#fitDrawingBtn').onclick = fitDrawing;
  const syncStrokeWidthControl = value => {
    const input = $('#strokeWidth'), numeric = Math.max(Number(input.min), Math.min(Number(input.max), Number(value)));
    const progress = (numeric - Number(input.min)) / (Number(input.max) - Number(input.min)) * 100;
    input.value = numeric;
    $('#strokeOutput').textContent = Number(numeric.toFixed(2));
    $('#railStrokeThumb').style.setProperty('--stroke-position', `${progress}%`);
    $('#railSliderTrack').setAttribute('aria-valuenow', String(Number(numeric.toFixed(2))));
  };
  function strokeTargets() {
    let shapes = [];
    if (state.repeatMode) shapes = [repeatSource()];
    else if (state.tool === 'lasso') shapes = state.multiSelected.map(index => state.shapes[index]);
    else if (state.tool === 'select') shapes = [state.shapes[state.selected]];
    return shapes.filter(shape => isCopyable(shape) && shape.type !== 'image' && shape.type !== 'fill');
  }
  function currentStrokeWidth() {
    const [shape] = strokeTargets();
    return shape ? shape.width || 1.5 : state.strokeWidth;
  }
  let strokePointer = null;
  function applyStrokeWidth(value) {
    const input = $('#strokeWidth'), step = Number(input.step) || .25;
    const numeric = Math.max(Number(input.min), Math.min(Number(input.max), Math.round(Number(value) / step) * step));
    if (!Number.isFinite(numeric)) return;
    const changed = strokeTargets().filter(shape => (shape.width || 1.5) !== numeric);
    if (changed.length && !strokePointer?.hasSnapshot) {
      snapshot();
      if (strokePointer) strokePointer.hasSnapshot = true;
    }
    state.strokeWidth = numeric;
    changed.forEach(shape => { shape.width = numeric; });
    syncStrokeWidthControl(numeric); scheduleSave(); draw();
  }
  $('#strokeWidth').oninput = event => applyStrokeWidth(event.target.value);
  const strokeWidthFromPointer = event => {
    const track = $('#railSliderTrack'), input = $('#strokeWidth'), rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / Math.max(1, rect.height)));
    applyStrokeWidth(Number(input.min) + ratio * (Number(input.max) - Number(input.min)));
  };
  $('#railSliderTrack').addEventListener('pointerdown', event => {
    if (event.button !== 0 || strokePointer) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    strokePointer = { id: event.pointerId, hasSnapshot: false };
    event.currentTarget.setPointerCapture(event.pointerId); strokeWidthFromPointer(event);
  });
  $('#railSliderTrack').addEventListener('pointermove', event => { if (strokePointer?.id === event.pointerId) strokeWidthFromPointer(event); });
  const finishStrokeSlide = event => { if (strokePointer?.id === event.pointerId) strokePointer = null; };
  $('#railSliderTrack').addEventListener('pointerup', finishStrokeSlide);
  $('#railSliderTrack').addEventListener('pointercancel', finishStrokeSlide);
  $('#railSliderTrack').addEventListener('lostpointercapture', finishStrokeSlide);
  $('#railSliderTrack').addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const input = $('#strokeWidth'), step = Number(input.step) || .25;
    const next = event.key === 'Home' ? Number(input.min) : event.key === 'End' ? Number(input.max) : Number(input.value) + (['ArrowUp', 'ArrowRight'].includes(event.key) ? step : -step);
    applyStrokeWidth(next);
  });
  $('#revealOpacity').oninput = event => { state.fillOpacity = Number(event.target.value) / 100; $('#revealOpacityOutput').textContent = `${event.target.value}%`; scheduleSave(); };
  const syncStarterMeasurement = () => { state.starterSize = positiveNumber($('#starterSize').value, state.starterSize); state.starterUnit = safeUnit($('#starterUnit').value, state.starterUnit); scheduleSave(); };
  $('#starterSize').oninput = syncStarterMeasurement; $('#starterSize').onchange = syncStarterMeasurement; $('#starterUnit').onchange = syncStarterMeasurement;
  const polygonNames = ['Triangle', 'Square', 'Pentagon', 'Hexagon', 'Heptagon', 'Octagon', 'Nonagon', 'Decagon', 'Hendecagon', 'Dodecagon', 'Tridecagon', 'Tetradecagon', 'Pentadecagon', 'Hexadecagon', 'Heptadecagon', 'Octadecagon', 'Enneadecagon', 'Icosagon', 'Henicosagon', 'Docosagon', 'Tricosagon', 'Tetracosagon'];
  $('#polygonGallery').innerHTML = polygonNames.map((name, index) => {
    const count = index + 3, points = Array.from({ length: count }, (_, i) => {
      const point = polar(9, i * Math.PI * 2 / count - Math.PI / 2, { x: 12, y: 12 });
      return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
    }).join(' ');
    return `<button type="button" data-polygon-sides="${count}" aria-pressed="${count === state.sides}"><svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="${points}" fill="none" stroke="currentColor" /></svg>${name}</button>`;
  }).join('');
  $('#polygonGallery').onclick = event => {
    const option = event.target.closest('[data-polygon-sides]');
    if (!option) return;
    state.sides = Number(option.dataset.polygonSides);
    $('#polygonChoice').textContent = polygonNames[state.sides - 3];
    $$('#polygonGallery button').forEach(button => button.setAttribute('aria-pressed', String(button === option)));
    $('#polygonPicker').open = false; draw();
  };
  $('#addLayerBtn').onclick = () => { snapshot(); addLayer(); };
  $('#layerList').addEventListener('click', event => {
    const row = event.target.closest('.layer-row'); if (!row) return;
    const layer = state.layers.find(item => item.id === row.dataset.layerId); if (!layer) return;
    const action = event.target.closest('button')?.dataset.action;
    if (!action) { state.activeLayerId = layer.id; renderLayers(); scheduleSave(); return; }
    snapshot();
    if (action === 'visibility') layer.visible = !layer.visible;
    if (action === 'lock') layer.locked = !layer.locked;
    if (action === 'remove' && state.layers.length > 1) {
      const fallback = state.layers.find(item => item.id !== layer.id);
      state.shapes.forEach(shape => { if ((shape.layerId || state.layers[0].id) === layer.id) shape.layerId = fallback.id; });
      state.layers = state.layers.filter(item => item.id !== layer.id); state.activeLayerId = fallback.id;
    }
    renderLayers(); scheduleSave(); draw();
  });
  $('#layerList').addEventListener('change', event => {
    if (!event.target.matches('input')) return;
    const layer = state.layers.find(item => item.id === event.target.closest('.layer-row').dataset.layerId);
    if (layer) { snapshot(); layer.name = event.target.value.trim() || layer.name; } renderLayers(); scheduleSave();
  });
  $('#dimensionPopover').onsubmit = event => { event.preventDefault(); applyExactDimension(); };
  $('#lineSnapMode').onchange = () => {
    if (linePointer && state.tool === 'line') state.hover = drawingPoint(linePointer);
    draw();
  };
  $('#dimensionValue').oninput = previewExactCircle;
  $('#dimensionValue').onchange = rememberDimension;
  $('#dimensionValue2').onchange = rememberDimension;
  $('#dimensionValue3').onchange = rememberDimension;
  $('#dimensionValue2').oninput = () => { if (state.tool === 'triangle') updateTriangleAngleHint(); };
  $('#dimensionValue3').oninput = () => { if (state.tool === 'triangle') updateTriangleAngleHint(); };
  $$('[data-triangle-preset]').forEach(button => button.onclick = () => {
    const [angleA, angleB] = button.dataset.trianglePreset.split(',').map(Number);
    $('#dimensionValue2').value = angleA; $('#dimensionValue3').value = angleB; rememberDimension();
  });
  $('#dimensionMode').onchange = event => {
    const previousMode = state.lastDimensionMode[state.tool];
    const key = `${state.tool}:${event.target.value}:${$('#dimensionUnit').value}`;
    if (state.tool === 'circle') {
      const value = positiveNumber($('#dimensionValue').value, 0);
      const converted = previousMode === event.target.value ? value : event.target.value === 'diameter' ? value * 2 : value / 2;
      if (converted > 0) $('#dimensionValue').value = converted;
    } else if (state.dimensionMemory[key] != null) $('#dimensionValue').value = state.dimensionMemory[key];
    rememberDimension();
    previewExactCircle();
  };
  $('#dimensionUnit').onchange = event => {
    const previousUnit = state.lastDimensionUnit || state.units;
    const currentValue = $('#dimensionValue').value;
    const currentWorldValue = positiveNumber(toWorldUnits(currentValue, previousUnit), state.gridSize);
    const currentWorldHeight = toWorldUnits(Number($('#dimensionValue2').value) || state.gridSize, previousUnit);
    state.lastDimensionUnit = event.target.value;
    const key = `${state.tool}:${$('#dimensionMode').value}:${event.target.value}`;
    const converted = Number(fromWorldUnits(currentWorldValue, event.target.value).toPrecision(10));
    $('#dimensionValue').value = state.tool === 'circle' ? (currentValue === '' ? '' : converted) : state.dimensionMemory[key] ?? converted;
    if (state.tool === 'rectangle') $('#dimensionValue2').value = state.dimensionMemory[`${state.tool}:height:${event.target.value}`] ?? Number(fromWorldUnits(currentWorldHeight, event.target.value).toFixed(3));
    rememberDimension();
    previewExactCircle();
  };
  const resumeFreehand = () => {
    rememberDimension();
    if (state.draft) state.draft.measured = false;
    hideDimensionPopover(); draw();
  };
  $('#freehandBtn').onclick = resumeFreehand;
  $('#dimensionCloseBtn').onclick = resumeFreehand;
  $('#editShapeBtn').onclick = () => shapeEdit ? endShapeEdit() : showShapeEdit();
  $('#cancelShapeEdit').onclick = () => endShapeEdit();
  $('#shapeEditForm').onsubmit = event => { event.preventDefault(); endShapeEdit(true); };
  for (const input of $$('#shapeEditForm input')) input.oninput = updateShapeEditPreview;
  $('#shapeEditUnit').onchange = convertShapeEditUnit;
  $('#selectionMore').addEventListener('toggle', event => {
    if (event.currentTarget.open && shapeEdit) { closeShapeEdit(); draw(); }
  });
  $('#copySelectedBtn').onclick = () => copySelectionForPlacement(true);
  $('#centerMarkBtn').onclick = toggleSelectedCenterMark;
  $('#scaleDownBtn').onclick = () => transformSelected('scale', .9);
  $('#scaleUpBtn').onclick = () => transformSelected('scale', 1.1);
  $('#rotateLeftBtn').onclick = () => transformSelected('rotate', -15);
  $('#rotateRightBtn').onclick = () => transformSelected('rotate', 15);
  $('#applyShapeRotation').onclick = () => {
    const input = $('#shapeRotationInput'), degrees = Number(input.value);
    if (degrees && Number.isFinite(degrees) && input.reportValidity()) transformSelected('rotate', degrees);
  };
  $('#shapeRotationInput').onkeydown = event => {
    if (event.key === 'Enter') { event.preventDefault(); $('#applyShapeRotation').click(); }
  };
  $('#invertSelectedBtn').onclick = () => transformSelected('invert');
  $('#multiScaleDownBtn').onclick = () => transformMulti('scale', .9);
  $('#multiScaleUpBtn').onclick = () => transformMulti('scale', 1.1);
  $('#multiRotateForm').onsubmit = event => {
    event.preventDefault();
    const angle = $('#multiRotateAngle');
    if (angle.reportValidity() && Number.isFinite(angle.valueAsNumber) && angle.valueAsNumber % 360) transformMulti('rotate', angle.valueAsNumber * Math.PI / 180);
  };
  $('#multiEraseBtn').onclick = () => {
    const indices = new Set(state.multiSelected.filter(index => isCopyable(state.shapes[index])));
    if (!indices.size) return;
    snapshot();
    state.shapes = state.shapes.filter((_, index) => !indices.has(index));
    state.selected = -1; state.multiSelected = []; state.snapTargets = [];
    scheduleSave(); draw();
  };
  $('#multiCopyBtn').onclick = () => copySelectionForPlacement(true);
  $('#closeMultiActions').onclick = () => setTool('select');
  $('#cancelPasteBtn').onclick = () => setTool('select');
  $('#pastePreviewBtn').onclick = () => { if (state.pasteGhosts.length) placeClipboard(); };
  $('#repeatPreviewBtn').onclick = placeRepeatCopy;
  $('#repeatCopyBtn').onclick = () => startRepeatMode();
  $('#copyToolBtn').onclick = startCopyPicker;
  $('#cancelCopyPickBtn').onclick = () => setTool('select');
  $('#rulerToolBtn').onclick = () => toggleRuler();
  $('#rulerRotateLeft').onclick = () => rotateRuler(-15);
  $('#rulerRotateRight').onclick = () => rotateRuler(15);
  $('#rulerAngleInput').oninput = event => { const degrees = Number(event.target.value); if (Number.isFinite(degrees)) { const normalized = ((degrees % 360) + 360) % 360; state.ruler.angle = normalized * Math.PI / 180; state.snapTargets = []; scheduleSave(); draw(); } };
  $('#rulerLengthInput').oninput = event => {
    const value = event.target.valueAsNumber;
    if (!Number.isFinite(value) || value <= 0) return;
    state.ruler.lengthValue = value;
    state.ruler.lengthCustomized = true;
    syncRulerLength(); scheduleSave(); draw();
  };
  $('#rulerUnit').onchange = event => {
    const worldLength = state.ruler.length;
    state.ruler.unit = safeUnit(event.target.value, 'in');
    state.units = state.ruler.unit;
    state.ruler.lengthValue = Number(fromWorldUnits(worldLength, state.ruler.unit).toFixed(4));
    syncRulerLength(); updateRulerUI();
    const last = [...state.shapes].reverse().find(shape => shape.type === 'measure');
    if (last) updateMeasurement(last.a, last.b);
    scheduleSave(); draw();
  };
  $('#rulerHideBtn').onclick = () => toggleRuler(false);
  $('#repeatDoneBtn').onclick = stopRepeatMode;
  $('#repeatMoveBtn').onclick = moveRepeatOriginal;
  $('#closeSelectionActions').onclick = () => { state.copyPanelOpen = false; draw(); };
  $('#recallToolBtn').onclick = () => { renderRecall(); $('#recallPopover').hidden = !$('#recallPopover').hidden; };
  $('#closeRecallBtn').onclick = () => { $('#recallPopover').hidden = true; };
  $('#recallList').addEventListener('click', event => {
    const button = event.target.closest('[data-recall-index]'); if (button) recallShape(Number(button.dataset.recallIndex), button.dataset.recallKind);
  });
  $('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
  $('#newCanvasBtn').onclick = newCanvas;
  const mobileDrawers = matchMedia('(max-width: 700px), (max-width: 1000px) and (orientation: landscape) and (pointer: coarse), (max-width: 900px) and (orientation: landscape)');
  const closeMobileTools = () => {
    $('.toolrail').classList.remove('mobile-open'); closeRailColor(); $('#mobileToolsBtn').setAttribute('aria-expanded', 'false'); $('#mobileToolsBtn').setAttribute('aria-label', 'Open drawing tools');
  };
  $('#mobileToolsBtn').onclick = () => {
    const open = !$('.toolrail').classList.contains('mobile-open');
    closeMobileInspector();
    $('.toolrail').classList.toggle('mobile-open', open); $('#mobileToolsBtn').setAttribute('aria-expanded', String(open)); $('#mobileToolsBtn').setAttribute('aria-label', open ? 'Close drawing tools' : 'Open drawing tools');
  };
  $('.toolrail').addEventListener('click', event => { if (event.target.closest('.tool') && mobileDrawers.matches) closeMobileTools(); });
  const closeMobileInspector = () => { $('#inspector').classList.remove('mobile-open'); $('#mobileInspectorBtn').setAttribute('aria-expanded', 'false'); $('#mobileInspectorBtn').setAttribute('aria-label', 'Open drawing settings'); };
  $('#mobileInspectorBtn').onclick = () => { const open = !$('#inspector').classList.contains('mobile-open'); closeMobileTools(); $('#inspector').classList.toggle('mobile-open', open); $('#mobileInspectorBtn').setAttribute('aria-expanded', String(open)); $('#mobileInspectorBtn').setAttribute('aria-label', open ? 'Close drawing settings' : 'Open drawing settings'); };
  $('#inspectorToggle').onclick = () => {
    const collapsed = $('main').classList.toggle('inspector-collapsed');
    $('#inspectorToggle').setAttribute('aria-expanded', String(!collapsed));
    resize();
  };
  function setWorkspaceMenu(open) {
    $('#workspaceMenu').classList.toggle('is-open', open);
    $('#workspaceMenuToggle').setAttribute('aria-expanded', String(open));
    if (open) setExportMenu(false);
  }
  $('#workspaceMenuToggle').onclick = () => {
    const open = !$('#workspaceMenu').classList.contains('is-open');
    setWorkspaceMenu(open);
    if (open) $('#cymaticBridgeBtn').focus({ preventScroll: true });
  };
  $('#workspaceMenuActions').addEventListener('click', event => {
    if (!mobileDrawers.matches || !event.target.closest('button')) return;
    setWorkspaceMenu(false);
    if ($('#workspaceMenuActions').contains(document.activeElement)) $('#workspaceMenuToggle').focus({ preventScroll: true });
  });
  mobileDrawers.addEventListener('change', () => { closeMobileTools(); closeMobileInspector(); setWorkspaceMenu(false); setExportMenu(false); });
  let mobileHintTimer;
  const showMobileActionHint = button => {
    if (!matchMedia('(max-width: 700px) and (orientation: portrait)').matches) return;
    clearTimeout(mobileHintTimer); $('#mobileActionHint').textContent = button.dataset.mobileLabel; $('#mobileActionHint').hidden = false;
  };
  const hideMobileActionHint = (delay = 0) => { clearTimeout(mobileHintTimer); mobileHintTimer = setTimeout(() => { $('#mobileActionHint').hidden = true; }, delay); };
  $$('[data-mobile-label]').forEach(button => {
    button.addEventListener('pointerenter', () => showMobileActionHint(button));
    button.addEventListener('pointerleave', () => hideMobileActionHint());
    button.addEventListener('focus', () => showMobileActionHint(button));
    button.addEventListener('blur', () => hideMobileActionHint());
    button.addEventListener('pointerdown', () => { showMobileActionHint(button); hideMobileActionHint(1200); });
  });
  $('#importBtn').onclick = () => $('#importInput').click();
  const setCymaticDock = open => { $('#cymaticDock').hidden = !open; $('#cymaticBridgeBtn').setAttribute('aria-expanded', String(open)); };
  $('#cymaticBridgeBtn').onclick = () => setCymaticDock($('#cymaticDock').hidden);
  $('#closeCymaticDock').onclick = () => setCymaticDock(false);
  $('#cymaticImportBtn').onclick = () => { setCymaticDock(false); $('#importInput').click(); };
  $('#generateCymaticBtn').onclick = generateCymaticSeal;
  $('#importInput').onchange = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (/\.(formasacra|synergy)$/i.test(file.name) || file.type === 'application/json' || file.type === 'application/vnd.synergy+json') importProject(file);
    else importSketch(file);
  };
  $('#traceSketchBtn').onclick = () => openTraceStudio();
  $('#closeTraceStudio').onclick = closeTraceStudio;
  $('#traceCancelBtn').onclick = () => { closeTraceStudio(); setTool('pan'); };
  $('#traceCorners').onclick = () => {
    if (!traceSession.original || $('#traceAnalyzeBtn').disabled) return;
    traceSession.pick = 'corners'; traceSession.corners = []; traceSession.calibration = []; traceSession.manual = [];
    $('#traceResetCorners').hidden = false;
    $('#traceStatus').textContent = 'Tap page corners clockwise, starting at top left';
    refreshTracePreview();
  };
  $('#traceResetCorners').onclick = () => {
    traceSession.pick = null; traceSession.corners = []; traceSession.calibration = []; traceSession.manual = [];
    analyzeTrace();
  };
  $('#traceAspect').onchange = () => {
    if (traceSession.corners.length !== 4) return;
    traceSession.calibration = []; traceSession.manual = [];
    analyzeTrace();
  };
  $('#traceCalibrate').onclick = () => {
    if (!traceSession.previewImage || $('#traceAnalyzeBtn').disabled || traceSession.pick === 'corners') return;
    traceSession.pick = 'scale'; traceSession.calibration = [];
    $('#traceStatus').textContent = 'Tap the first point of a known distance';
    refreshTracePreview();
  };
  $('#traceEqualRadii').onchange = refreshTracePreview;
  for (const [id, kind, hint] of [
    ['traceAddCircle', 'circle', 'Tap three widely spaced points on the circle'],
    ['traceAddLine', 'line', 'Tap both line endpoints'],
    ['traceAddOutline', 'outline', 'Tap each corner in order, then close the outline']
  ]) {
    $(`#${id}`).onclick = () => {
      if (!traceSession.previewImage || $('#traceAnalyzeBtn').disabled) return;
      traceSession.pick = kind; traceSession.manualMarks = [];
      $('#traceStatus').textContent = hint;
      refreshTracePreview();
    };
  }
  $('#traceFinishOutline').onclick = () => {
    if (traceSession.manualMarks.length >= 3) finishTraceMarks({ type: 'outline', points: traceSession.manualMarks });
  };
  $('#traceCancelMarks').onclick = () => {
    traceSession.pick = null; traceSession.manualMarks = [];
    $('#traceStatus').textContent = 'Review the overlay';
    refreshTracePreview();
  };
  $('#tracePreview').onclick = event => {
    const { pick, corners, calibration } = traceSession;
    const preview = event.currentTarget, rect = preview.getBoundingClientRect();
    const point = { x: (event.clientX - rect.left) * preview.width / rect.width, y: (event.clientY - rect.top) * preview.height / rect.height };
    if (!pick) {
      if ($('#traceAnalyzeBtn').disabled) return;
      let closest = -1, limit = 14 * preview.width / rect.width;
      const reviewed = new Map(reviewedTrace().map(shape => [shape.index, shape]));
      traceSession.detections.forEach((original, index) => {
        const shape = reviewed.get(index) || original;
        const distance = shape.type === 'circle' ? Math.abs(dist(point, shape) - shape.radius)
          : shape.type === 'line' ? segmentDistance(point, shape.a, shape.b)
          : Math.min(...shape.points.map((start, i) => segmentDistance(point, start, shape.points[(i + 1) % shape.points.length])));
        if (distance < limit) { closest = index; limit = distance; }
      });
      if (closest >= 0) $('#traceReview').querySelectorAll('input')[closest].click();
      return;
    }
    if (pick === 'corners') {
      corners.push(point);
      if (corners.length === 4) { traceSession.pick = null; analyzeTrace(); return; }
      $('#traceStatus').textContent = `${corners.length} of 4 corners marked`;
    } else if (pick === 'scale') {
      if (calibration.length && dist(calibration[0], point) < 2) return;
      calibration.push(point);
      if (calibration.length === 2) {
        traceSession.pick = null;
        $('#traceStatus').textContent = 'Enter the known distance between the marks';
        $('#traceKnownWidth').focus();
      } else $('#traceStatus').textContent = 'Tap the second point';
    }
    if (['circle', 'line', 'outline'].includes(pick)) {
      const points = traceSession.manualMarks;
      if (points.length >= 200 || points.some(mark => dist(mark, point) < 2)) return;
      points.push(point);
      if (pick === 'line' && points.length === 2) { finishTraceMarks({ type: 'line', a: points[0], b: points[1] }); return; }
      if (pick === 'circle' && points.length === 3) {
        const circle = traceCircumcircle(...points);
        if (circle && circle.radius <= Math.hypot(preview.width, preview.height)) { finishTraceMarks({ type: 'circle', ...circle }); return; }
        traceSession.manualMarks = [];
        $('#traceStatus').textContent = 'Try three points farther apart around the circle';
      }
    }
    refreshTracePreview();
  };
  $('#traceAnalyzeBtn').onclick = analyzeTrace;
  $('#traceAcceptBtn').onclick = acceptTraceReconstruction;
  $('#traceSensitivity').oninput = event => { $('#traceSensitivityOutput').textContent = `${event.target.value}%`; };
  $('#traceSensitivity').onchange = analyzeTrace;
  $('#traceMode').onchange = analyzeTrace;
  $('#traceCircles').onchange = analyzeTrace;
  $('#traceLines').onchange = analyzeTrace;
  $('#traceStudio').addEventListener('click', event => { if (event.target === $('#traceStudio')) closeTraceStudio(); });
  $('#imageOpacity').oninput = event => {
    const shape = state.shapes[state.selected]; if (!shape || shape.type !== 'image') return;
    shape.opacity = Number(event.target.value) / 100; $('#imageOpacityOutput').textContent = `${event.target.value}%`; draw();
  };
  $('#imageOpacity').onchange = scheduleSave;
  $('#clearBtn').onclick = () => { if (state.shapes.length && confirm('Clear every shape from this drawing?')) { snapshot(); state.shapes = []; state.selected = -1; state.multiSelected = []; state.lastCopyId = null; scheduleSave(); draw(); } };
  function setExportMenu(open) {
    $('#exportMenu').hidden = !open;
    $('#exportBtn').setAttribute('aria-expanded', String(open));
    if (open) {
      setWorkspaceMenu(false);
      const shapes = vectorShapes();
      $('#vectorExport').open = false;
      $('[data-export="scaled-svg"]').disabled = !shapes.length;
      const bounds = shapes.length ? svgBounds(shapes) : null;
      $('#vectorDimensions').textContent = bounds
        ? `True-scale page ${(bounds.width / 96).toFixed(3)} × ${(bounds.height / 96).toFixed(3)} in`
        : 'Add visible geometry for a true-scale export.';
    }
  }
  $('#exportBtn').onclick = () => setExportMenu($('#exportMenu').hidden);
  $$('[data-export]').forEach(button => button.onclick = () => exportDrawing(button.dataset.export));
  $('#zoomIn').onclick = () => { const r = canvas.getBoundingClientRect(); queueZoom(1.28, r.left + r.width / 2, r.top + r.height / 2); };
  $('#zoomOut').onclick = () => { const r = canvas.getBoundingClientRect(); queueZoom(1 / 1.28, r.left + r.width / 2, r.top + r.height / 2); };
  $('#zoomReset').onclick = () => { if (zoomAnimation) cancelAnimationFrame(zoomAnimation); zoomAnimation = 0; zoomTarget = 1; state.zoom = 1; state.pan = { x: 0, y: 0 }; updateZoom(); draw(); };
  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', pointerMove); canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const unitScale = event.deltaMode === 1 ? 14 : event.deltaMode === 2 ? 120 : 1;
    const delta = Math.max(-90, Math.min(90, event.deltaY * unitScale));
    queueZoom(Math.exp(-delta * .0022), event.clientX, event.clientY);
  }, { passive: false });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const menuTrigger = !$('#exportMenu').hidden ? $('#exportBtn') : $('#workspaceMenu').classList.contains('is-open') ? $('#workspaceMenuToggle') : null;
      if (menuTrigger) {
        setExportMenu(false); setWorkspaceMenu(false); menuTrigger.focus(); return;
      }
      if (shapeEdit) { endShapeEdit(); return; }
      if ($('#selectionMore').open) { $('#selectionMore').open = false; $('#selectionMore summary').focus(); return; }
    }
    if (event.target.matches('input,select')) return;
    if (event.code === 'Space' && !event.target.closest('button,summary,a')) { state.spaceDown = true; canvas.style.cursor = 'grab'; event.preventDefault(); }
    const key = event.key.toLowerCase(), map = { v: 'select', a: 'lasso', h: 'pan', e: 'eraser', x: 'segment-eraser', f: 'reveal', l: 'line', c: 'circle', t: 'triangle', s: 'square', r: 'rectangle', p: 'polygon', m: 'measure' };
    if (map[key] && !event.metaKey && !event.ctrlKey && !event.altKey) setTool(map[key]);
    if (key === 'u' && !event.metaKey && !event.ctrlKey && !event.altKey) toggleRuler();
    if ((event.metaKey || event.ctrlKey) && key === 'z') { event.preventDefault(); event.shiftKey ? redo() : undo(); }
    if ((event.metaKey || event.ctrlKey) && key === 'd') { event.preventDefault(); state.repeatMode ? placeRepeatCopy() : duplicateSelected(); }
    if ((event.metaKey || event.ctrlKey) && key === 'c') { event.preventDefault(); copySelectionForPlacement(false); }
    if ((event.metaKey || event.ctrlKey) && key === 'v' && state.clipboardShapes.length) { event.preventDefault(); startPasteMode(); }
    if (key === '[' && state.selected >= 0) { event.preventDefault(); transformSelected('rotate', -15); }
    if (key === ']' && state.selected >= 0) { event.preventDefault(); transformSelected('rotate', 15); }
    if (key === 'i' && state.selected >= 0) { event.preventDefault(); transformSelected('invert'); }
    if (event.key === 'Enter' && state.repeatMode) { event.preventDefault(); placeRepeatCopy(); }
    if (event.key === 'Escape') { if (!$('#learningStudio').hidden) closeLearning(); else if (!$('#traceStudio').hidden) closeTraceStudio(); else if (state.repeatMode) stopRepeatMode(); else if (state.tool === 'paste') setTool('select'); else { state.draft = null; state.multiSelected = []; hideDimensionPopover(); $('#patternLibrary').hidden = true; draw(); } }
    if ((event.key === 'Backspace' || event.key === 'Delete') && state.multiSelected.length) { snapshot(); state.shapes = state.shapes.filter((shape, index) => !state.multiSelected.includes(index)); state.multiSelected = []; scheduleSave(); draw(); }
    else if ((event.key === 'Backspace' || event.key === 'Delete') && state.selected >= 0 && !layerForShape(state.shapes[state.selected])?.locked) { snapshot(); state.shapes.splice(state.selected, 1); state.selected = -1; scheduleSave(); draw(); }
  });
  window.addEventListener('keyup', event => { if (event.code === 'Space') { state.spaceDown = false; canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'select' ? 'default' : 'crosshair'; } });
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', persistState);
  document.addEventListener('click', event => {
    if (!event.target.closest('.export-wrap')) setExportMenu(false);
    if (!event.target.closest('#workspaceMenu')) setWorkspaceMenu(false);
    if (!event.target.closest('#selectionMore')) $('#selectionMore').open = false;
  });

  load(); loadLearning();
  $$('[data-pattern-icon]').forEach(element => { element.innerHTML = patternIconMarkup(element.dataset.patternIcon); });
  syncDocumentUI(); resize();
  if (!state.shapes.length) {
    try { if (!localStorage.getItem(FIRST_DRAWING_KEY)) setFirstDrawingStep('welcome'); }
    catch { /* Drawing works when storage is unavailable. */ }
  }
  if (!window.SynergyAndroid && 'serviceWorker' in navigator && ['https:', 'http:'].includes(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline mode could not start', error)));
  }
})();
