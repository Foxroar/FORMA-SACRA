(() => {
  const canvas = document.getElementById('drawingCanvas');
  const stage = document.getElementById('stage');
  let ctx = canvas.getContext('2d');
  const STORAGE_KEY = 'electro-princess-sacred-guidance-v1';
  const RECOVERY_KEY = 'synergy-recovery-v1';
  const PROJECT_FORMAT = 'synergy-project';
  const PROJECT_VERSION = 1;
  const WORKSPACE_DEFAULTS_KEY = 'forma-sacra-workspace-defaults-v1';
  const unitFactors = { units: 1, mm: 25.4 / 96, cm: 2.54 / 96, in: 1 / 96 };
  const exactTools = ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon'];
  let tappedEdge = null;
  let partSelection = null;
  let regionPreview = [];
  let sections = [], sectionPlacement = null, sectionMessage = '';
  const state = {
    tool: 'select', grid: true, gridSnap: true, snap: true, gridType: 'square', gridValue: 1, gridUnit: 'in', gridSize: 96, lineSnapMode: 'vertices',
    stroke: '#f6d58a', strokeWidth: 1.5, sides: 6, units: 'in',
    shapes: [], links: [], placedGroups: [], layers: [{ id: 'layer-1', name: 'Geometry 1', visible: true, locked: false }], activeLayerId: 'layer-1',
    undo: [], redo: [], draft: null, hover: { x: 0, y: 0 }, pan: { x: 0, y: 0 }, zoom: 1,
    dragging: false, dragOrigin: null, snapTargets: [], selected: -1, spaceDown: false, copyPanelOpen: false,
    lastCopyId: null,
    repeatMode: false, repeatSourceId: null, repeatGhost: null, repeatCount: 0, copyPickHover: -1, phaseConflict: false,
    ruler: { visible: false, c: { x: 0, y: 0 }, angle: 0, length: 1152, lengthValue: 12, unit: 'in', lengthCustomized: false }, rulerDrag: null,
    canvasPreset: 'infinite', canvasWidth: 12, canvasHeight: 12, canvasUnit: 'in',
    dimensionMemory: {}, lastDimensionMode: { line: 'length', circle: 'radius', triangle: 'angles', square: 'radius', rectangle: 'size', polygon: 'radius' },
    recentShapes: [], lassoGroups: [], placedGroups: [], eraseHover: -1, segmentEraseHover: null,
    multiSelected: [], lassoStart: null, lassoCurrent: null, multiDrag: null,
    clipboardShapes: [], pasteShapes: [], pastePattern: null, pasteGhosts: [], pasteCount: 0, pasteExcludedIndices: new Set(), pasteLastRaw: null,
    starterSize: 2, starterUnit: 'in', fillOpacity: .42,
    recentFillColors: [], exporting: false
  };
  const patternCatalog = [
    { id: 'vesica', name: 'Vesica Piscis', category: 'circle', icon: '◒', detail: 'Two equal circles, each centered on the other.' },
    { id: 'seed', name: 'Seed of Life', category: 'circle', icon: '✿', detail: 'Seven-circle foundational rosette.' },
    { id: 'egg', name: 'Egg of Life', category: 'circle', icon: '⬡', detail: 'Staggered seven-circle lattice.' },
    { id: 'flower', name: 'Flower of Life', category: 'circle', icon: '❉', detail: 'Nineteen interlocking equal circles.' },
    { id: 'fruit', name: 'Fruit of Life', category: 'circle', icon: '⊙', detail: 'Thirteen equal circles. The two rings of centers are two and four radii from the middle.' },
    { id: 'metatron', name: "Metatron's Cube", category: 'circle', icon: '◇', detail: 'Thirteen Fruit of Life centers linked by all 78 segments.' },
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
    { id: 'foundations', number: 'I', title: 'Foundations', subtitle: 'Compass, point & line', ornament: '⊙', description: 'Start with the center, the line, and the measured interval. These three ideas give you the tools to build every construction that follows.', lessons: [
      { id: 'first-circle', icon: '○', title: 'The first circle', minutes: 4, description: 'Place a center, choose a radius, and watch how that single distance defines the whole circle.', hint: 'Choose a center, then place the circumference. The live readout carries your radius.', action: { kind: 'tool', value: 'circle', target: 'circle' } },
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
      { id: 'revealed-petals', icon: '◒', title: 'Reveal the hidden petals', minutes: 5, description: 'Use translucent color to bring an enclosed lens or petal forward without obscuring its construction.', hint: 'Choose a color, then tap inside any fully enclosed region of your geometry.', action: { kind: 'tool', value: 'reveal', target: 'fill' } }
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
  let learning = { selectedLevel: 'foundations', completed: [], activeLessonId: null, knowledge: {}, capstone: [] };
  const $ = q => document.querySelector(q);
  const $$ = q => [...document.querySelectorAll(q)];
  const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const imageCache = new Map();
  const intersectionMemo = new WeakMap();
  let dpr = 1;
  let zoomTarget = 1, zoomAnimation = 0, zoomFocus = null;
  const touchPointers = new Map();
  let navigationFinger = null, touchUndoGesture = null;
  let canvasNotice = '', lastCanvasPoint = null, showCoordinates = false;
  let pencilMode = false, touchUndo = false, bypassSnap = false, altSnap = false;
  let isolatedIds = null, overlaps = [], overlapPoint = null, linkHighlight = [];
  let nodeModeId = null, nodeDrag = null;
  const snapsBypassed = () => bypassSnap || altSnap;
  const editContacts = new Set();
  let pendingErase = null;
  let highlightedEraseShape = null;
  let pinchGesture = null, pinchFrame = 0, shapeRotation = null;
  let touchDraftStarted = false, touchPlacementCandidate = null, touchLens = null;
  const clampZoom = zoom => Math.max(.05, Math.min(4, zoom));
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
  function layerShowsShape(shape) { return layerForShape(shape)?.visible !== false; }
  function shapeIsVisible(shape) {
    return layerShowsShape(shape) && (!isolatedIds || state.exporting || isolatedIds.has(shape.id));
  }
  function ensureShapeId(shape) {
    if (!shape.id) shape.id = `shape-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    return shape;
  }
  function isCopyable(shape) { return Boolean(shape && !shape.positionLocked && shapeIsVisible(shape) && !layerForShape(shape)?.locked); }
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
      { ...shape.a, kind: 'endpoint', detail: shape.type === 'line' ? 'Line endpoint' : 'Measure endpoint' }, { ...shape.b, kind: 'endpoint', detail: shape.type === 'line' ? 'Line endpoint' : 'Measure endpoint' },
      { x: (shape.a.x + shape.b.x) / 2, y: (shape.a.y + shape.b.y) / 2, kind: 'midpoint' }
    );
    if (shape.type === 'circle') points.push(
        { ...shape.c, kind: 'center', detail: 'Circle center' },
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
    const arc = shape.arcDirection && SectionGeometry.arc(shape);
    if (arc) return [0, .5, 1].map(t => ({ ...SectionGeometry.at(arc, t), kind: t === .5 ? 'midpoint' : 'endpoint' }));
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
    const points = [{ x: baseX + offsetX, y: baseY + offsetY, kind: 'intersection', detail: 'Circle intersection' }];
    if (height > epsilon) points.push({ x: baseX - offsetX, y: baseY - offsetY, kind: 'intersection', detail: 'Circle intersection' });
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
  let snapChoice = null, recentSnapChoice = null;
  function offerSnapChoice(scope, raw, best, options) {
    if (!best) return best;
    const near = [best, ...options.sort((a, b) => a.distance - b.distance)];
    const candidates = [];
    for (const item of near) {
      if (candidates.length === 5) break;
      if (!candidates.some(candidate => dist(candidate.target, item.target) < .1 / state.zoom)) candidates.push(item);
    }
    const prior = snapChoice?.scope === scope && dist(snapChoice.raw, raw) <= 12 / state.zoom ? snapChoice.pinned : null;
    const selected = prior && candidates.find(item => dist(item.target, prior) < .1 / state.zoom) || best;
    snapChoice = { scope, raw, candidates, selected, pinned: selected === best && !prior ? null : selected.target };
    return selected;
  }
  function bestAnchorMatch(sources, targets, threshold, preferenceRange = 7 / state.zoom, scope = '') {
    const candidates = [];
    sources.forEach(source => targets.forEach(target => {
      const distance = dist(source, target); if (distance < threshold) candidates.push({ source, target, distance });
    }));
    if (!candidates.length) return scope ? offerSnapChoice(scope, sources[0], null, []) : null;
    const nearest = Math.min(...candidates.map(candidate => candidate.distance));
    const best = candidates.filter(candidate => candidate.distance <= nearest + preferenceRange).sort((first, second) =>
      (second.target.count || 1) - (first.target.count || 1) || first.distance - second.distance
    )[0];
    return scope ? offerSnapChoice(scope, sources[0], best, candidates) : best;
  }
  function anchorPairWeight(source, target) {
    if (source.kind === target.kind) return source.kind === 'center' ? 7 : source.kind === 'intersection' ? 6 : 4;
    if (source.kind === 'center' || target.kind === 'center') return 1.25;
    if (source.kind === 'intersection' || target.kind === 'intersection') return 1;
    return .5;
  }
  const groupTargetIndices = new WeakMap();
  function groupTargetIndex(targets, size) {
    const saved = groupTargetIndices.get(targets);
    if (saved?.size === size) return saved.cells;
    const cells = new Map();
    targets.forEach((point, index) => {
      const x = Math.floor(point.x / size), y = Math.floor(point.y / size);
      if (!cells.has(x)) cells.set(x, new Map());
      const column = cells.get(x);
      if (!column.has(y)) column.set(y, []);
      column.get(y).push(index);
    });
    groupTargetIndices.set(targets, { size, cells });
    return cells;
  }
  function bestGroupTranslation(sources, targets, threshold, minimumSupport = 2, minimumOwnerCoverage = 1, placementCenter = null, scope = 'paste') {
    if (!sources.length || !targets.length) return null;
    const bin = Math.max(.08 / state.zoom, .00001);
    const tolerance = bin * 1.5, reach = threshold + tolerance;
    const cells = groupTargetIndex(targets, reach), buckets = new Map();
    const stride = 2 * Math.ceil(reach / bin) + 5;
    sources.forEach((source, i) => {
      const cx = Math.floor(source.x / reach), cy = Math.floor(source.y / reach);
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
        const cell = cells.get(x)?.get(y);
        if (!cell) continue;
        for (const j of cell) {
          const target = targets[j], dx = target.x - source.x, dy = target.y - source.y;
          if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
          const key = Math.round(dx / bin) + stride * Math.round(dy / bin);
          let bucket = buckets.get(key);
          if (!bucket) {
            bucket = { key, pairs: [], score: 0, count: 0, bestWeight: 0, firstPair: Infinity };
            buckets.set(key, bucket);
          }
          const pair = i * targets.length + j;
          bucket.pairs.push(pair);
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared >= threshold * threshold) continue;
          const weight = anchorPairWeight(source, target);
          bucket.score += weight; bucket.count++;
          bucket.firstPair = Math.min(bucket.firstPair, pair);
          if (weight > bucket.bestWeight || (weight === bucket.bestWeight && (distanceSquared < bucket.distanceSquared ||
              (distanceSquared === bucket.distanceSquared && pair < bucket.bestPair)))) {
            bucket.dx = dx; bucket.dy = dy; bucket.bestWeight = weight;
            bucket.distanceSquared = distanceSquared; bucket.bestPair = pair;
          }
        }
      }
    });
    // Keep the same best 32 offsets without sorting thousands of discarded bins.
    const rank = (a, b) => b.score - a.score || b.count - a.count ||
      a.distanceSquared - b.distanceSquared || a.firstPair - b.firstPair;
    const candidates = [];
    for (const bucket of buckets.values()) {
      if (!bucket.count || (candidates.length === 32 && rank(bucket, candidates[31]) >= 0)) continue;
      let pos = candidates.length;
      while (pos && rank(bucket, candidates[pos - 1]) < 0) pos--;
      candidates.splice(pos, 0, bucket);
      if (candidates.length > 32) candidates.pop();
    }
    let best = null;
    const registered = [];
    // Reuse per-source lists and mark target ownership by candidate number.
    // The source order and target-index tie break are part of the snap contract.
    const possible = new Array(sources.length), used = new Uint8Array(targets.length);
    candidates.forEach((candidate, index) => {
      const stamp = index + 1;
      for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) {
        const bucket = buckets.get(candidate.key + x + y * stride);
        if (!bucket) continue;
        for (const pair of bucket.pairs) {
          const i = Math.floor(pair / targets.length);
          (possible[i] ||= []).push(pair % targets.length);
        }
      }
      const pairs = [], sourceOwners = new Set(), targetOwners = new Set();
      let score = 0;
      for (let i = 0; i < possible.length; i++) {
        const choices = possible[i];
        if (!choices?.length) continue;
        const source = sources[i];
        let nearest = -1, distance = Infinity;
        for (const j of choices) {
          if (used[j] === stamp) continue;
          const target = targets[j];
          const d = Math.hypot(source.x + candidate.dx - target.x, source.y + candidate.dy - target.y);
          if (d <= tolerance && (d < distance || (d === distance && j < nearest))) {
            nearest = j; distance = d;
          }
        }
        choices.length = 0;
        if (nearest < 0) continue;
        used[nearest] = stamp;
        const target = targets[nearest], weight = anchorPairWeight(source, target);
        if (weight < 1) continue;
        pairs.push(i * targets.length + nearest);
        score += weight;
        for (const owner of source.owners) sourceOwners.add(owner);
        for (const owner of target.owners) targetOwners.add(owner);
      }
      const support = pairs.length, ownerCoverage = Math.min(sourceOwners.size, targetOwners.size);
      if (support >= minimumSupport && ownerCoverage >= minimumOwnerCoverage) {
        const result = { dx: candidate.dx, dy: candidate.dy, distance: Math.sqrt(candidate.distanceSquared),
          score, support, ownerCoverage, pairs, target: targets[pairs[0] % targets.length] };
        if (placementCenter) registered.push(result);
        if (!best || ownerCoverage > best.ownerCoverage || (ownerCoverage === best.ownerCoverage && score > best.score) || (ownerCoverage === best.ownerCoverage && score === best.score && support > best.support) || (ownerCoverage === best.ownerCoverage && score === best.score && support === best.support && result.distance < best.distance)) best = result;
      }
    });
    // The crosshair is a placement anchor in its own right. A nearby crossing
    // can have just two owners, even when a more distant offset fits every
    // circle. Keep that whole-pattern alignment as a Next target alternative.
    if (placementCenter && minimumSupport > 1 && (scope === 'paste' || scope === 'group-drag')) {
      const cx = Math.floor(placementCenter.x / reach), cy = Math.floor(placementCenter.y / reach);
      const direct = [];
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
        for (const j of cells.get(x)?.get(y) || []) {
          const target = targets[j], distance = dist(placementCenter, target);
          if (distance >= 14 / state.zoom) continue;
          direct.push({ centerLock: true, target, distance, dx: target.x - placementCenter.x, dy: target.y - placementCenter.y });
        }
      }
      if (direct.length) {
        direct.sort((a, b) => a.distance - b.distance);
        direct.length = Math.min(5, direct.length); // The chooser exposes at most five locks.
        best = direct[0];
        // A registration at the same offset is the same placement, even
        // when its first matching point is out on the rim.
        for (const candidate of direct) {
          const index = registered.findIndex(item =>
            Math.hypot(item.dx - candidate.dx, item.dy - candidate.dy) * state.zoom < .1);
          if (index >= 0) candidate.pairs = registered.splice(index, 1)[0].pairs;
        }
        registered.unshift(...direct);
      }
    }
    if (!best && placementCenter) snapChoice = null;
    const selected = placementCenter ? offerSnapChoice(scope, placementCenter, best, registered) : best;
    if (!selected) return null;
    const matches = (selected.pairs || []).map(pair => ({
      source: sources[Math.floor(pair / targets.length)], target: targets[pair % targets.length]
    }));
    if (selected.centerLock) {
      const duplicate = matches.findIndex(match => match.target === selected.target);
      if (duplicate >= 0) matches.splice(duplicate, 1);
      matches.unshift({ source: placementCenter, target: selected.target });
    }
    return { ...selected, matches };
  }
  function shapeIntersections(first, second) {
    const firstEdges = sectionEdges(first), secondEdges = sectionEdges(second);
    const points = firstEdges.flatMap(a => secondEdges.flatMap(b =>
      SectionGeometry.crossings(a, b).map(point => ({ ...point, kind: 'intersection' }))));
    return uniquePoints(points, 1e-8);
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
  function overlappingShapePairs(shapes, visit) {
    const boxes = shapes.map((shape, i) => ({ ...shapeBounds(shape), i })).sort((a,b) => a.left-b.left);
    for (let a=0; a<boxes.length; a++) for (let b=a+1; b<boxes.length && boxes[b].left<=boxes[a].right; b++) {
      if (boxes[b].top<=boxes[a].bottom && boxes[b].bottom>=boxes[a].top)
        visit(Math.min(boxes[a].i,boxes[b].i),Math.max(boxes[a].i,boxes[b].i));
    }
  }
  function intersectionAnchors(excludeIndex = -1) {
    const shapes = state.shapes.map((shape, index) => ({ shape, index })).filter(item => item.index !== excludeIndex && shapeIsVisible(item.shape));
    const points = [];
    overlappingShapePairs(shapes.map(item=>item.shape), (i,j) => points.push(...cachedShapeIntersections(shapes[i].shape, shapes[j].shape)));
    return points;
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
    overlappingShapePairs(shapes, (first,second) => {
      const intersections = cached ? cachedShapeIntersections(shapes[first], shapes[second]) : shapeIntersections(shapes[first], shapes[second]);
      points.push(...intersections.map(point => ({...point, owners:[first,second]})));
    });
    // Only collapse anchors that are numerically the same point.  A wider
    // visual tolerance made nearby sacred-geometry intersections behave as
    // one anchor and could move a group onto the wrong vertex.
    return clusterAnchors(points, Math.max(.05 / state.zoom, .00001));
  }

  let stationaryGroupCache;
  function stationaryGroupAnchors(shapes) {
    const last = stationaryGroupCache;
    if (last?.zoom === state.zoom && last.shapes.length === shapes.length &&
        shapes.every((shape, index) => shape === last.shapes[index])) return last.anchors;
    const anchors = groupAnchors(shapes, true);
    stationaryGroupCache = { shapes, zoom: state.zoom, anchors };
    return anchors;
  }
  function snapShapeGroup(shapes, dx, dy, excludedIndices = new Set(), sectionRemainders = null) {
    const translate = (shape, x, y) => translateShapeCoordinates({ ...shape }, x, y);
    let moved = shapes.map(shape => translate(shape, dx, dy));
    if (!moved.length) return { shapes: moved, matches: [] };
    if (state.tool === 'paste' && placementReference) {
      const source = {x:placementReference.x+dx,y:placementReference.y+dy};
      const fixed = state.snap && !snapsBypassed() ? stationaryGroupAnchors(state.shapes.filter((shape,index)=>!excludedIndices.has(index)&&shapeIsVisible(shape))) : [];
      const threshold=18/state.zoom, cells=groupTargetIndex(fixed,threshold), near=[];
      const x=Math.floor(source.x/threshold), y=Math.floor(source.y/threshold);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const i of cells.get(x+dx)?.get(y+dy)||[])near.push(fixed[i]);
      const match = bestAnchorMatch([source],near,threshold,.25/state.zoom,'paste');
      const target = match ? {...match.target,snapped:true} : snapToGrid(source);
      const delta = {x:target.x-source.x,y:target.y-source.y};
      return {shapes:moved.map(shape=>translate(shape,delta.x,delta.y)),matches:target.snapped?[target]:[]};
    }
    if (snapsBypassed()) return { shapes: moved, matches: [] };
    if (moved.length === 1 && !sectionRemainders && moved[0].type === 'circle') {
      const lock = circleCenterLock(moved[0], excludedIndices, state.tool === 'paste' ? 'paste' : '');
      if (lock) return { shapes: [lock.shape], matches: lock.matches };
    }
    const fixedShapes = state.shapes.filter((shape, index) => !excludedIndices.has(index) && shapeIsVisible(shape));
    const stationary = sectionRemainders ? fixedShapes.flatMap(shape => sectionRemainders.get(shape) ?? [shape]) : fixedShapes;
    const fixed = state.snap ? stationaryGroupAnchors(stationary) : [];
    const ownerCoverage = shapes.length > 1 ? Math.min(3, shapes.length) : 1;
    const center = boundsCenter(shapeGroupBounds(moved));
    const scope = sectionRemainders ? 'section-move' :
      state.tool === 'paste' ? 'paste' : touchLens && state.multiDrag ? 'group-drag' : '';
    let moving = [];
    if (fixed.length) {
      if (pasteAnchorCache?.shapes !== shapes || pasteAnchorCache.zoom !== state.zoom) {
        pasteAnchorCache = { shapes, zoom: state.zoom, anchors: groupAnchors(shapes, true) };
      }
      // Rigid translation carries the exact internal crossings with the group.
      moving = pasteAnchorCache.anchors.map(point => ({ ...point, x: point.x + dx, y: point.y + dy }));
    }
    const best = bestGroupTranslation(moving, fixed, 16 / state.zoom, shapes.length > 1 ? 2 : 1, ownerCoverage, scope ? center : null, scope);
    if (!best) {
      // A cut endpoint can lock to a midpoint or an intersection even when the group cannot register.
      const match = (sectionRemainders || (state.tool === 'paste' && pasteMoveIndex >= 0)) &&
        bestAnchorMatch(moving, fixed, 12 / state.zoom, 7 / state.zoom, scope);
      if (match) {
        moved = moved.map(shape => translate(shape, match.target.x - match.source.x, match.target.y - match.source.y));
        return { shapes: moved, matches: [{ ...match.target, snapped: true }] };
      }
      const anchor = bestAnchorMatch([center], fixed, 14 / state.zoom, .25 / state.zoom, scope)?.target;
      const target = anchor ? { ...anchor, snapped: true } : snapToGrid(center);
      if (!target.snapped) return { shapes: moved, matches: [] };
      moved = moved.map(shape => translate(shape, target.x - center.x, target.y - center.y));
      return { shapes: moved, matches: [target] };
    }
    moved = moved.map(shape => translate(shape, best.dx, best.dy));
    const matches = best.matches.filter(({ source, target }) => Math.hypot(source.x + best.dx - target.x, source.y + best.dy - target.y) <= 1e-8).map(match => ({ x: match.target.x, y: match.target.y, kind: match.target.kind || 'group anchor', detail: match.target.detail, snapped: true }));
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
  let pointSnapIndex;
  function nearbyPointAnchors(point, excludeIndex, threshold) {
    const tolerance = Math.max(.05 / state.zoom, .00001);
    const cellSize = 18 / state.zoom;
    if (pointSnapIndex?.zoom !== state.zoom || pointSnapIndex.excludeIndex !== excludeIndex ||
        pointSnapIndex.shapes.length !== state.shapes.length ||
        state.shapes.some((shape, index) => shape !== pointSnapIndex.shapes[index] ||
          shapeIsVisible(shape) !== pointSnapIndex.visible[index])) {
      const cells = new Map();
      const targets = clusterAnchors(anchors(excludeIndex), tolerance);
      targets.forEach((target, index) => {
        const key = Math.floor(target.x / cellSize) + ',' + Math.floor(target.y / cellSize);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(index);
      });
      pointSnapIndex = { zoom: state.zoom, excludeIndex, shapes: state.shapes.slice(),
        visible: state.shapes.map(shapeIsVisible), cells, targets };
    }
    const { cells, targets } = pointSnapIndex;
    const nearby = [];
    for (let x = Math.floor((point.x - threshold) / cellSize); x <= Math.floor((point.x + threshold) / cellSize); x++) {
      for (let y = Math.floor((point.y - threshold) / cellSize); y <= Math.floor((point.y + threshold) / cellSize); y++) {
        const cell = cells.get(x + ',' + y);
        if (cell) for (const index of cell) nearby.push(index);
      }
    }
    // Preserve the full scan's order when two candidates have equal scores.
    return nearby.sort((a, b) => a - b).map(index => targets[index]);
  }
  function snapToGeometryAnchor(point, excludeIndex = -1, thresholdPixels = 18) {
    if (!state.snap || snapsBypassed()) return null;
    const threshold = thresholdPixels / state.zoom;
    const targets = nearbyPointAnchors(point, excludeIndex, threshold);
    // Distance is decisive.  Anchor popularity is only allowed to break a
    // sub-pixel tie, so the mint ring and the committed coordinate agree.
    const best = bestAnchorMatch([point], targets, threshold, .25 / state.zoom, 'point');
    if (!best) return null;
    return { ...best.target, snapped: true, snapKind: best.target.kind || 'exact vertex lock' };
  }
  function snapToGrid(point) {
    if (!state.gridSnap || snapsBypassed()) return { ...point, snapped: false };
    const spacing = Math.max(.001, state.gridSize);
    if (state.gridType !== 'iso') return { x: Math.round(point.x / spacing) * spacing, y: Math.round(point.y / spacing) * spacing, snapped: true, snapKind: 'grid lock' };
    const height = spacing * Math.sqrt(3) / 2, rowGuess = Math.round(point.y / height), columnGuess = Math.round(point.x / spacing - rowGuess / 2);
    let closest = null;
    for (let row = rowGuess - 1; row <= rowGuess + 1; row++) for (let column = columnGuess - 1; column <= columnGuess + 1; column++) {
      const candidate = { x: (column + row / 2) * spacing, y: row * height }, distance = dist(point, candidate);
      if (!closest || distance < closest.distance) closest = { ...candidate, distance };
    }
    return { x: closest.x, y: closest.y, snapped: true, snapKind: 'isometric grid lock' };
  }
  function snapPoint(point, excludeIndex = -1) {
    const geometryLock = snapToGeometryAnchor(point, excludeIndex);
    return geometryLock || snapToGrid(point);
  }
  function snapToShapeEdge(point) {
    if (!state.snap || snapsBypassed()) return null;
    let closest = null;
    let distance = 18 / state.zoom;
    for (const shape of state.shapes) {
      if (!shapeIsVisible(shape) || !isCopyable(shape)) continue;
      for (const edge of sectionEdges(shape)) {
        const near = SectionGeometry.nearest(edge, point);
        if (near.distance < distance) {
          distance = near.distance;
          closest = { ...SectionGeometry.at(edge, near.t), snapped: true,
            snapKind: 'shape edge lock', kind: 'edge' };
        }
      }
    }
    return closest;
  }
  // Angle is a temporary inspection session. Never create a drawing draft,
  // request a writable layer, or include the picked points in savedState.
  let angleCheck = null;
  const angleSteps = ['Tap the first arm endpoint', 'Tap the vertex', 'Tap the second arm endpoint', 'Tap to measure another angle'];

  function angleSweep([a, vertex, b]) {
    const ax = a.x - vertex.x, ay = a.y - vertex.y;
    const bx = b.x - vertex.x, by = b.y - vertex.y;
    return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  function angleValue() {
    if (angleCheck.points.length !== 3) return '—';
    const degrees = Math.abs(angleSweep(angleCheck.points)) * 180 / Math.PI;
    return Number(degrees.toFixed(4)) + '°';
  }
  function clearAngleAim() {
    angleCheck.pointer = null;
    angleCheck.choosing = false;
    touchLens = recentSnapChoice = snapChoice = null;
    state.hover = { ...state.hover, snapped: false };
  }
  function pickAnglePoint(point) {
    const { points } = angleCheck;
    clearAngleAim();
    if (points.length === 3) points.length = 0;
    if (points.some(p => dist(p, point) <= 1e-9)) {
      angleCheck.message = 'Point already used. ' + angleSteps[points.length];
    } else {
      points.push({ x: point.x, y: point.y });
      angleCheck.message = '';
    }
    draw();
  }
  function drawAngleCheck() {
    const { points } = angleCheck;
    if (!points.length || state.exporting) return;
    const [a, vertex] = points, px = 1 / state.zoom;
    ctx.save();
    ctx.strokeStyle = '#9fffd7';
    ctx.lineWidth = 1.6 * px;
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (points.length === 3) {
      const start = Math.atan2(a.y - vertex.y, a.x - vertex.x);
      const sweep = angleSweep(points);
      const radius = Math.min(32 * px, dist(a, vertex) / 2, dist(points[2], vertex) / 2);
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, radius, start, start + sweep, sweep < 0);
      ctx.stroke();
      drawCanvasTag(vertex, angleValue(), '#9fffd7', true);
    }
    for (const point of points) {
      ctx.beginPath();
      ctx.fillStyle = point === vertex ? '#f6d58a' : '#151321';
      ctx.arc(point.x, point.y, 4 * px, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  let linePointer = null;
  function drawingPoint(raw) {
    if (snapChoice?.scope === 'point' && dist(raw, snapChoice.raw) > 12 / state.zoom) snapChoice = null;
    const guided = !angleCheck && practiceAim(raw);
    if (guided) return guided;
    if (snapsBypassed()) return { ...raw, snapped:false };
    if (state.tool === 'line') {
      linePointer = raw;
      const mode = state.lineSnapMode;
      if (mode === 'grid') return snapToGrid(raw);
      if (mode === 'vertices') return snapToGeometryAnchor(raw) || snapToShapeEdge(raw) || snapToRuler(raw) || { ...raw, snapped: false };
      return { ...raw, snapped: false };
    }
    const point = snapPoint(raw);
    return state.tool === 'measure' && (!point.snapped || point.snapKind?.includes('grid')) ? snapToRuler(raw) || point : point;
  }

  const hexDirections = Array.from({ length: 6 }, (_, index) => polar(1, index * Math.PI / 3));
  // A first spoke may be horizontal or vertical. Once a neighbor is exactly
  // one radius away, use that direction for the six spokes of this ring.
  const initialSpokes = [...hexDirections, ...hexDirections.map(({x,y}) => ({x:-y, y:x}))];
  function circleSpokes(circle, peers = state.shapes) {
    const neighbor = peers.find(other => other !== circle && other.type === 'circle' &&
      Math.abs(other.r - circle.r) <= circle.r * 1e-10 && shapeIsVisible(other) &&
      Math.abs(dist(other.c, circle.c) - circle.r) <= circle.r * 1e-10);
    if (!neighbor) return initialSpokes;
    const angle = Math.atan2(neighbor.c.y - circle.c.y, neighbor.c.x - circle.c.x);
    return hexDirections.map((_, i) => polar(1, angle + i * Math.PI / 3));
  }

  function circleCenterLock(circle, excluded, scope) {
    if (!state.snap || snapsBypassed() || circle.type !== 'circle' || !(circle.r > 0)) return null;
    const { r, c } = circle, reach = 20 / state.zoom;
    const peers = state.shapes.filter((other, index) => other.type === 'circle' &&
      !excluded.has(index) && Math.abs(other.r - r) <= r * 1e-10 && shapeIsVisible(other) &&
      dist(other.c, c) <= 3 * r + reach);
    const targets = [], crossingPeers = [];
    for (const peer of peers) {
      const distance = dist(peer.c, c);
      const onRing = Math.abs(distance - r) <= reach;
      const tangent = Math.abs(distance - 2 * r) <= reach;
      if (!onRing && !tangent) continue;
      if (onRing) crossingPeers.push(peer);
      for (const {x, y} of circleSpokes(peer, peers)) {
        if (onRing) targets.push({ x: peer.c.x + x*r, y: peer.c.y + y*r, kind: 'sacred hex lock', count: 12 });
        if (tangent) targets.push({ x: peer.c.x + x*2*r, y: peer.c.y + y*2*r, kind: 'sacred tangent lock', count: 10 });
      }
    }
    // Only circles within one snap distance of the pointer's intended
    // center can contribute a shared intersection. Never average positions.
    crossingPeers.forEach((peer, i) => {
      for (let j = 0; j < i; j++) {
        for (const point of circleIntersections(peer, crossingPeers[j])) {
          targets.push({ ...point, kind: 'sacred dual lock', count: 14 });
        }
      }
    });
    const best = bestAnchorMatch([c], targets, reach, .25 / state.zoom, scope);
    if (!best) return null;
    const {x, y} = best.target;
    const shape = translatedShape(circle, x - c.x, y - c.y);
    shape.c = {x, y};
    return {shape, matches: [{...best.target, snapped: true}]};
  }

  function snapTranslatedShape(shape, dx, dy, excludeIndex) {
    let moved = translatedShape(shape, dx, dy);
    if (snapsBypassed()) return { shape:moved,matches:[],phaseConflict:false };
    const lock = circleCenterLock(moved, new Set([excludeIndex]), state.repeatMode ? 'repeat' : '');
    if (lock) return lock;
    // Repeat aims the center. A nearby rim must never displace that center.
    if (state.repeatMode && moved.type === 'circle') {
      const fixed = state.snap ? nearbyPointAnchors(moved.c, excludeIndex, 18 / state.zoom) : [];
      const match = bestAnchorMatch([moved.c], fixed, 18 / state.zoom, .25 / state.zoom, 'repeat');
      const target = match?.target || snapToGrid(moved.c);
      moved.c = { x: target.x, y: target.y };
      return { shape: moved, matches: match || target.snapped ?
        [{ ...target, kind: target.kind || target.snapKind, snapped: true }] : [] };
    }
    const fixed = state.snap ? clusterAnchors(anchors(excludeIndex), Math.max(.05 / state.zoom, .00001)) : [];
    const primary = shapeAnchor(moved);
    const scope = state.repeatMode ? 'repeat' : '';
    let best = bestAnchorMatch([primary], fixed, 18 / state.zoom, .25 / state.zoom, scope);
    if (!best) best = bestAnchorMatch(shapeAnchors(moved), fixed, 12 / state.zoom, .25 / state.zoom);
    if (!best) {
      const grid = snapToGrid(primary);
      if (!grid.snapped) return { shape: moved, matches: [] };
      moved = translatedShape(moved, grid.x - primary.x, grid.y - primary.y);
      return { shape: moved, matches: [{ ...grid, kind: grid.snapKind, snapped: true }], phaseConflict: false };
    }
    moved = translatedShape(moved, best.target.x - best.source.x, best.target.y - best.source.y);
    const matches = [{ x: best.target.x, y: best.target.y, kind: best.target.kind, detail: best.target.detail, snapped: true }];
    shapeAnchors(moved).forEach(source => fixed.forEach(target => {
      if (dist(source, target) < 1e-8 && !matches.some(point => dist(point, target) < .025 / state.zoom)) {
        matches.push({ x: target.x, y: target.y, kind: target.kind, snapped: true });
      }
    }));
    return { shape: moved, matches, phaseConflict: false };
  }

  const mintBadges = new Map();
  function drawMintBadge(point, kind) {
    const symbol = point.kind || point.snapKind || '';
    const key = kind + ':' + symbol + ':' + dpr;
    let badge = mintBadges.get(key);
    if (!badge) {
      badge = document.createElement('canvas');
      badge.width = badge.height = Math.ceil(32 * dpr);
      const pen = badge.getContext('2d');
      pen.scale(badge.width / 32, badge.height / 32);
      pen.translate(16, 16);
      const active = kind === 'active', center = kind === 'center';
      const radius = active ? 7 : center ? 3.6 : 5.5;
      pen.lineWidth = active ? 1.6 : 1.25;
      pen.strokeStyle = active ? '#bdffe3' : '#96e9cf';
      pen.fillStyle = '#13372f';
      pen.shadowColor = '#63e7b9';
      pen.shadowBlur = active ? 4 : 1.5;
      pen.beginPath();
      if (symbol.includes('intersection')) { pen.moveTo(0,-radius);pen.lineTo(radius,0);pen.lineTo(0,radius);pen.lineTo(-radius,0);pen.closePath(); }
      else if (symbol.includes('vertex') || symbol==='endpoint') pen.rect(-radius,-radius,2*radius,2*radius);
      else if (symbol==='midpoint') { pen.moveTo(0,-radius);pen.lineTo(radius,radius);pen.lineTo(-radius,radius);pen.closePath(); }
      else pen.arc(0,0,radius,0,Math.PI*2);
      pen.fill(); pen.stroke();
      pen.shadowBlur = 0;
      if (active || center) {
        const arm = radius + 3;
        pen.beginPath();
        pen.moveTo(-arm, 0); pen.lineTo(-radius, 0);
        pen.moveTo(radius, 0); pen.lineTo(arm, 0);
        pen.moveTo(0, -arm); pen.lineTo(0, -radius);
        pen.moveTo(0, radius); pen.lineTo(0, arm); pen.stroke();
        pen.fillStyle = '#d9ffed';
        pen.beginPath(); pen.arc(0, 0, active ? 1.8 : 1, 0, Math.PI * 2); pen.fill();
      }
      mintBadges.set(key, badge);
    }
    const size = 32 / state.zoom;
    ctx.save(); ctx.shadowBlur = 0;
    ctx.drawImage(badge, point.x - size / 2, point.y - size / 2, size, size);
    ctx.restore();
  }
  function drawSnapMarker(point, passive = false) {
    if (!passive && point?.snapped && snapChoice?.pinned && dist(point,snapChoice.pinned)<.1/state.zoom)
      drawCanvasTag(point,'Target locked','#bdffe3',true);
    if (point?.snapped && !state.exporting) drawMintBadge(point, passive ? 'available' : 'active');
  }
  function snapLabel(point) {
    if (point?.detail) return point.detail;
    const kind = point?.snapKind || point?.kind || '';
    if (kind.includes('grid')) return 'Grid';
    if (kind.includes('dual')) return 'Circle intersection';
    if (kind.includes('intersection')) return 'Intersection';
    if (kind.includes('tangent')) return 'Circle tangency';
    if (kind === 'endpoint') return 'Endpoint';
    if (kind === 'center') return 'Center';
    if (kind.startsWith('sacred')) return 'Circle lattice';
    if (kind === 'ruler endpoint') return 'Ruler endpoint';
    if (kind === 'ruler midpoint') return 'Ruler midpoint';
    if (kind.includes('ruler')) return 'Ruler';
    if (kind.includes('vertex')) return 'Vertex';
    if (kind === 'lesson target') return 'Lesson target';
    if (kind === 'edge angle') return 'Edge angle';
    return kind === 'midpoint' ? 'Midpoint' : 'Anchor';
  }
  function updateCanvasStatus(activeSnap) {
    const tool = state.tool, selected = state.shapes[state.selected];
    const instructions = {
      select: selected && state.copyPanelOpen ? shapeDescription(selected) + ' selected' : 'Select · tap a shape',
      pan: 'Pan · drag the canvas', lasso: 'Lasso · drag around shapes',
      circle: state.draft ? (state.draft.measured ? 'Circle · choose Place exact' : 'Circle · tap rim or enter size') : 'Circle · tap center',
      line: state.draft ? 'Line · tap end or enter length' : 'Line · tap start',
      measure: angleCheck
        ? (angleCheck.points.length === 3 ? 'Angle · temporary' : `Angle · ${angleCheck.points.length + 1} of 3`)
        : state.draft ? 'Measure · tap second point' : 'Measure · tap first point',
      reveal: 'Fill · tap an enclosed area', region: 'Region · tap inside a shape',
      section: sectionPlacement?.mode === 'move' ? 'Move sections' : 'Section · tap a stroke',
      paste: pasteMoveIndex >= 0 ? 'Move shape · tap or choose Place' : 'Copy · tap or choose Place',
      repeat: pencilMode ? 'Repeat · use Pencil or Place' : 'Repeat · tap a new center',
      'copy-pick': 'Repeat · tap the source shape',
      eraser: highlightedEraseShape ? 'Erase · tap highlighted shape again' : state.eraseHover >= 0 ? 'Erase · highlighted shape' : 'Erase · tap a stroke',
      'segment-eraser': pendingErase ? 'Lift to trim the highlighted segment' : 'Trim · tap an edge or arc'
    };
    let label = canvasNotice || (nodeModeId ? 'Nodes · drag a handle' : partSelection?.picking ? 'Pick parts · tap a stroke' :
      state.multiSelected.length ? `${state.multiSelected.length} shapes selected` :
      instructions[tool] || (state.draft ? 'Tap the next point or enter a size' : `${$('#toolBadge').textContent} · tap to start`));
    if (!canvasNotice && state.phaseConflict) label = 'Alignment conflict · choose another point';
    else if (!canvasNotice && activeSnap?.snapped && !snapsBypassed()) label += ' · ' + snapLabel(activeSnap);
    const status = $('#canvasStatus'), coordinates = $('#canvasCoordinates');
    if (status.textContent !== label) status.textContent = label;
    coordinates.hidden = !showCoordinates;
    if (showCoordinates) {
      const p = activeSnap?.snapped ? activeSnap : lastCanvasPoint || {x:0,y:0};
      const position = `X ${liveValue(p.x)}  Y ${liveValue(p.y)} ${state.units}`;
      if (coordinates.textContent !== position) coordinates.textContent = position;
    }
  }
  function drawSnapLabel(point) {
    if (!point?.snapped || state.exporting) return;
    drawCanvasTag(point, snapLabel(point), '#daffed', false);
  }
  function cycleSnapChoice(direction) {
    if ($('#snapChooser').hidden || !recentSnapChoice) return;
    const choice = snapChoice = recentSnapChoice, current = choice.candidates.indexOf(choice.selected);
    choice.pinned = choice.candidates[(current + direction + choice.candidates.length) % choice.candidates.length].target;
    if (choice.scope === 'group-drag' && touchLens && state.multiDrag) aimGroupDrag(touchLens.raw);
    else if (touchPlacementCandidate?.mode === 'circle' && choice.scope === 'point') {
      const start = touchPlacementCandidate.starting && !touchPlacementCandidate.moved;
      state.hover = circleTouchPoint(choice.raw, !start);
      if (start && state.draft) state.draft.a = { x: state.hover.x, y: state.hover.y };
    } else if (choice.scope === 'repeat') updateRepeatGhost(choice.raw);
    else if (choice.scope === 'paste') updatePasteGhost(pasteAim = choice.pointer);
    else if (choice.scope === 'section-move') aimSectionPlacement(choice.pointer);
    else state.hover = drawingPoint(choice.raw);
    draw();
  }
  $('#nextSnapChoice').onclick = () => cycleSnapChoice(1);
  $('#useSnapChoice').onclick = () => {
    if (!recentSnapChoice || touchLens) return;
    const choice = snapChoice = recentSnapChoice;
    choice.pinned = choice.selected.target;
    if (angleCheck) {
      if (angleCheck.pointer === null) pickAnglePoint(choice.selected.target);
      return;
    }
    if (choice.scope === 'repeat') { updateRepeatGhost(choice.raw); placeRepeatCopy(); }
    else if (choice.scope === 'paste') placeClipboard(choice.pointer);
    else if (choice.scope === 'section-move') sectionTap(choice.pointer);
    else {
      state.hover = drawingPoint(choice.raw);
      ensureWritableLayer();
      if (!state.draft) {
        state.draft = { a: { x: state.hover.x, y: state.hover.y } };
        showDimensionPopover(false);
        recentSnapChoice = snapChoice = null;
        draw();
      } else commitDraftPoint();
    }
  };
  function updateTouchLens(clientX, clientY) {
    touchLens = { x: clientX, y: clientY, raw: screenToWorld(clientX, clientY) };
  }
  function drawTouchLens(activeSnap, landing) {
    const lens = $('#touchMagnifier');
    lens.hidden = !$('#touchMagnifierEnabled').checked || !touchLens || !!pinchGesture || state.exporting;
    if (lens.hidden) return;
    const rect = stage.getBoundingClientRect(), board = canvas.getBoundingClientRect();
    const locked = activeSnap?.snapped || activeSnap?.exactSize;
    const target = landing ? worldToScreen(landing) : locked ? worldToScreen(activeSnap) :
      { x: touchLens.x - board.left, y: touchLens.y - board.top };
    const glass = $('#touchMagnifierView'), pen = glass.getContext('2d');
    const diameter = glass.getBoundingClientRect().width;
    const crop = diameter / 3;
    const pixels = Math.round(diameter * dpr);
    if (pixels !== glass.width) glass.width = glass.height = pixels;
    const peripheral = landing && locked && dist(activeSnap, landing) * state.zoom > .1;
    const label = motion?.awaitingSnap ? 'Finding alignment' : peripheral ? 'Group aligned' : activeSnap?.snapped ? snapLabel(activeSnap) :
      activeSnap?.exactSize ? 'Exact radius' : 'Free placement';
    lens.classList.toggle('is-locked', Boolean(locked));
    if ($('#touchMagnifierLabel').textContent !== label) $('#touchMagnifierLabel').textContent = label;

    const dprX = canvas.width / board.width, dprY = canvas.height / board.height;
    pen.fillStyle = '#100e18';
    pen.fillRect(0, 0, glass.width, glass.height);
    pen.drawImage(canvas, (target.x - crop / 2) * dprX, (target.y - crop / 2) * dprY,
      crop * dprX, crop * dprY, 0, 0, glass.width, glass.height);
    pen.save();
    pen.scale(pixels / 304, pixels / 304);
    const mid = 152;
    pen.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      pen.moveTo(mid + 13 * dx, mid + 13 * dy);
      pen.lineTo(mid + 36 * dx, mid + 36 * dy);
    }
    pen.moveTo(mid + 9, mid);
    pen.arc(mid, mid, 9, 0, 2 * Math.PI);
    pen.lineWidth = 8;
    pen.strokeStyle = '#100e18';
    pen.stroke();
    pen.lineWidth = 3;
    pen.strokeStyle = locked ? '#9fffd7' : '#f4f6fc';
    pen.stroke();
    pen.fillStyle = pen.strokeStyle;
    pen.fillRect(mid - 2, mid - 2, 4, 4);
    pen.restore();

    // The lens, its reticle and the mint crosshair all refer to the same world point.
    const x = board.left - rect.left + target.x, y = board.top - rect.top + target.y;
    const width = lens.offsetWidth, height = lens.offsetHeight;
    const clamp = (v, max) => Math.max(5, Math.min(max - 5, v));
    let left = x - width / 2;
    let top = y - height - 40;
    if (top < 5) {
      if (rect.height - y >= height + 45) top = y + 40;
      else if (y >= height + 20) top = 5;
      else if (rect.height - y >= height + 20) top = rect.height - height - 5;
      else {
        // In a very short landscape window only a side position clears the target.
        left = x < rect.width / 2 ? x + 40 : x - width - 40;
        top = y - height / 2;
      }
    }
    lens.style.transform = `translate3d(${clamp(left, rect.width - width)}px,${clamp(top, rect.height - height)}px,0)`;
  }
  function drawCanvasTag(point, label, color, below) {
    const scale = 1 / state.zoom, at = worldToScreen(point);
    ctx.save();
    ctx.font = `600 ${12 * scale}px system-ui`;
    const width = ctx.measureText(label).width + 12 * scale;
    const x = point.x + (at.x + width / scale + 14 > canvas.clientWidth ? -width - 12 * scale : 12 * scale);
    const y = point.y + ((below ? at.y < canvas.clientHeight - 32 : at.y < 29) ? 12 : -29) * scale;
    ctx.fillStyle = '#151321'; ctx.fillRect(x, y, width, 20 * scale);
    ctx.fillStyle = color; ctx.textBaseline = 'middle';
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
    ctx.font = '600 12px DM Sans, sans-serif'; const width = ctx.measureText(label).width + 20;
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
    const arc = SectionGeometry.arc(shape);
    if (arc) context.arc(arc.c.x, arc.c.y, arc.r, arc.start, arc.start + arc.sweep, arc.sweep < 0);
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
    if (challengeNeedsFill()) {
      const point = screenToWorld(clientX, clientY);
      if (pairedCircles.some(step => dist(point, step.a) >= practiceRadius)) {
        setRevealStatus('Choose a region inside the two overlapping circles.', 'error');
        return;
      }
    }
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
    state.shapes.push(fill); state.selected = -1; state.multiSelected = []; scheduleSave(); setRevealStatus('Region filled. Tap another enclosed area to continue.', 'success');
    if (discoveryChallenge()) renderLessonCoach();
    draw();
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
    drawMintBadge(shapeAnchor(shape), 'center');
  }
  function renderShape(shape, preview = false, index = -1, placement = false) {
    if (ctx === canvas.getContext('2d') && !state.exporting && !preview && shape.type !== 'measure') {
      const bounds = shapeBounds(shape), r = canvas.getBoundingClientRect(), margin = 32/state.zoom;
      const a = screenToWorld(r.left,r.top), b = screenToWorld(r.right,r.bottom);
      if (bounds.right<a.x-margin || bounds.left>b.x+margin || bounds.bottom<a.y-margin || bounds.top>b.y+margin) return;
    }
    ctx.save();
    ctx.lineWidth = (shape.width || 1.5) / state.zoom; ctx.strokeStyle = shape.color || state.stroke; ctx.fillStyle = shape.color || state.stroke;
    ctx.globalAlpha = preview ? .72 : 1;
    if (placement) {
      ctx.setLineDash([7 / state.zoom, 4 / state.zoom]);
      ctx.lineWidth = Math.max(ctx.lineWidth, 1.8 / state.zoom);
    }
    const selected = index >= 0 && index === state.selected && !state.repeatMode;
    const eraseHovered = index >= 0 && index === state.eraseHover;
    if (!state.exporting && (selected || state.multiSelected.includes(index))) {
      ctx.strokeStyle = '#9fffd7'; ctx.shadowColor = '#9fffd7';
      if (state.multiSelected.length < 24) ctx.shadowBlur = 12 / state.zoom;
      ctx.lineWidth = Math.max(ctx.lineWidth, 2.2 / state.zoom);
    }
    const isRepeatSource = index >= 0 && state.repeatMode && shape.id === state.repeatSourceId;
    const isCopyPickHover = index >= 0 && state.tool === 'copy-pick' && index === state.copyPickHover;
    if (!state.exporting && (isRepeatSource || isCopyPickHover)) { ctx.strokeStyle = '#9fffd7'; ctx.fillStyle = '#9fffd7'; ctx.shadowBlur = 13 / state.zoom; ctx.shadowColor = '#9fffd7'; ctx.lineWidth = Math.max(ctx.lineWidth, 2.2 / state.zoom); }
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
      ctx.beginPath();
      const arc = SectionGeometry.arc(shape);
      if (arc) ctx.arc(arc.c.x, arc.c.y, arc.r, arc.start, arc.start + arc.sweep, arc.sweep < 0);
      else shape.points.forEach((point, pointIndex) => pointIndex ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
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
    const local = rulerLocal(point), margin = 12 / state.zoom, half = state.ruler.length / 2;
    if (Math.abs(local.y) > margin || Math.abs(local.x) > half + margin) return null;
    const grip = [-half, 0, half].find(x => Math.abs(local.x - x) <= margin / 2);
    const x = grip ?? Math.max(-half, Math.min(half, local.x));
    const snapKind = grip === 0 ? 'ruler midpoint' : grip === undefined ? 'ruler edge' : 'ruler endpoint';
    return { ...rulerWorld({ x, y: 0 }), snapped: true, snapKind };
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
    const fixed = state.snap ? clusterAnchors(anchors()) : [];
    const best = bestAnchorMatch(rulerSnapCandidates(), fixed, 12 / state.zoom, .25 / state.zoom);
    state.snapTargets = [];
    if (best) {
      state.ruler.c.x += best.target.x - best.source.x;
      state.ruler.c.y += best.target.y - best.source.y;
      state.snapTargets = [{ ...best.target, snapped: true }];
      for (const point of rulerSnapCandidates()) {
        const target = bestAnchorMatch([point], fixed, .05 / state.zoom)?.target;
        if (target && !state.snapTargets.some(match => dist(match, target) < .05 / state.zoom)) {
          state.snapTargets.push({ ...target, snapped: true });
        }
      }
    } else {
      const grid = snapToGrid(state.ruler.c);
      if (grid.snapped && dist(grid, state.ruler.c) <= 12 / state.zoom) {
        state.ruler.c = { x: grid.x, y: grid.y };
        state.snapTargets = [grid];
      }
    }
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
  // During a rigid drag the main canvas is the stationary scene. Only the
  // transparent preview moves. Snapping and commits always use world coordinates.
  const previewLayer = $('#placementPreview'), markLayer = $('#placementMarks');
  let motion = null, settleTimer = 0, lastMotionInput = 0;

  let groupWorkerUrl;
  function queueGroupSnap(shapes, dx, dy, excluded, apply) {
    const session=motion;
    if (!session || shapes.length<24 || typeof Worker==='undefined' || session.workerFailed) return false;
    if (!session.worker) {
      try {
        if (!groupWorkerUrl) {
          const source = `
            const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
            const groupTargetIndices=new WeakMap();
            let state, fixed, originals, snapChoice=null;
            ${groupTargetIndex.toString()}
            ${anchorPairWeight.toString()}
            ${offerSnapChoice.toString()}
            ${bestGroupTranslation.toString()}
            onmessage=event=>{
              const m=event.data;
              if(m.init){state={zoom:m.zoom};fixed=m.fixed;originals=m.originals;return;}
              snapChoice=m.choice;
              const moving=originals.map(p=>({...p,x:p.x+m.dx,y:p.y+m.dy}));
              const best=bestGroupTranslation(moving,fixed,16/state.zoom,2,3,m.center,m.scope);
              const matches=best ? best.matches.filter(({source,target})=>
                Math.hypot(source.x+best.dx-target.x,source.y+best.dy-target.y)<=1e-8)
                .slice(0,160).map(({target})=>({...target,snapped:true})) : [];
              const choice=snapChoice && {...snapChoice,candidates:snapChoice.candidates.map(({pairs,matches,...rest})=>rest),selected:null};
              if(choice) choice.selected=choice.candidates.find(c=>c.dx===snapChoice.selected.dx&&c.dy===snapChoice.selected.dy);
              postMessage({id:m.id,dx:m.dx,dy:m.dy,result:best?{dx:best.dx,dy:best.dy,matches}:null,choice});
            };`;
          groupWorkerUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        }
        session.worker=new Worker(groupWorkerUrl);
        session.fixed=stationaryGroupAnchors(state.shapes.filter((shape,index)=>!excluded.has(index)&&shapeIsVisible(shape)));
        session.worker.postMessage({init:true,zoom:state.zoom,fixed:session.fixed,originals:groupAnchors(shapes,true)});
        session.worker.onmessage=event=>{
          if(motion!==session)return;
          const response=event.data, job=session.inFlight;
          if(!job || response.id!==job.id)return;
          session.inFlight=null;
          // A target from an old pointer location must never masquerade as
          // the current landing point. The next queued sample replaces it.
          if(session.latest.id===job.id){
            session.awaitingSnap=false;
            let offset=response.result;
            if(!offset){
              const anchor=state.snap && !snapsBypassed() ?
                bestAnchorMatch([job.center],session.fixed,14/state.zoom,.25/state.zoom)?.target:null;
              const target=anchor?{...anchor,snapped:true}:snapToGrid(job.center);
              offset={dx:target.x-job.center.x,dy:target.y-job.center.y,matches:target.snapped?[target]:[]};
            }
            snapChoice=response.choice || null;
            job.apply(job.dx+offset.dx,job.dy+offset.dy,offset.matches);
            paintMotion(true);
          }
          if(session.latest.id!==job.id)sendGroupJob(session);
        };
        session.worker.onerror=()=>{
          if(motion!==session)return;
          session.workerFailed=true;session.awaitingSnap=false;session.worker.terminate();session.worker=null;
          const job=session.latest;
          if(job){
            const result=snapShapeGroup(shapes,job.dx,job.dy,excluded);
            job.apply(job.dx,job.dy,result.matches,result.shapes);paintMotion(true);
          }
        };
      }catch{session.workerFailed=true;return false;}
    }
    const center={x:session.center.x+dx,y:session.center.y+dy};
    session.latest={id:(session.serial||0)+1,dx,dy,center,apply,scope:state.tool==='paste'?'paste':'group-drag'};
    session.serial=session.latest.id;
    session.awaitingSnap=true;
    state.snapTargets=[];
    const provisional=shapes.map(shape=>translateShapeCoordinates({...shape},dx,dy));
    apply(dx,dy,[],provisional);
    if(!session.inFlight)sendGroupJob(session);
    return true;
  }
  function sendGroupJob(session) {
    const job=session.inFlight=session.latest;
    const choice=snapChoice ? {scope:snapChoice.scope,raw:snapChoice.raw,pinned:snapChoice.pinned}:null;
    session.worker.postMessage({id:job.id,dx:job.dx,dy:job.dy,center:job.center,scope:job.scope,choice});
  }

  function endMotion() {
    clearTimeout(settleTimer);
    motion?.worker?.terminate();
    motion = null;
    for (const layer of [previewLayer, markLayer]) {
      if (!layer.hidden) {
        layer.hidden = true;
        layer.width = layer.height = 1;
      }
    }
  }

  function withLayer(layer, paint) {
    const previous = ctx;
    try {
      ctx = layer.getContext('2d');
      paint();
    } finally { ctx = previous; }
  }

  function beginMotion() {
    if (state.exporting || pinchGesture || state.dragging) return;
    const group = state.multiDrag;
    if (group?.single && !group.moved) return; // Selecting alone keeps the usual edit handles.
    const mode = group ? 'group' : touchPlacementCandidate?.mode;
    const shapes = group ? group.originals : mode === 'paste' ? state.pasteShapes :
      mode === 'repeat' && state.repeatGhost ? [state.repeatGhost] : [];
    if (!shapes.length || !shapes[0]) return;
    const bounds = shapeGroupBounds(shapes);
    const center = mode === 'paste' && placementReference ? placementReference : mode === 'repeat' || group?.single ? shapeAnchor(shapes[0]) : boundsCenter(bounds);
    const margin = 32;
    const width = Math.ceil((bounds.right - bounds.left) * state.zoom) + margin * 2;
    const height = Math.ceil((bounds.bottom - bounds.top) * state.zoom) + margin * 2;
    // Bound backing-store memory even when a shape extends far beyond the iPad.
    const scale = Math.min(dpr, 3072 / Math.max(width, height), Math.sqrt(4194304 / (width * height)));
    const origin = { x: (center.x - bounds.left) * state.zoom + margin, y: (center.y - bounds.top) * state.zoom + margin };
    motion = { mode, center, origin, group };
    previewLayer.width = Math.ceil(width * scale);
    previewLayer.height = Math.ceil(height * scale);
    previewLayer.style.width = previewLayer.width / scale + 'px';
    previewLayer.style.height = previewLayer.height / scale + 'px';
    previewLayer.hidden = false;
    withLayer(previewLayer, () => {
      ctx.setTransform(scale * state.zoom, 0, 0, scale * state.zoom,
        scale * (margin - bounds.left * state.zoom), scale * (margin - bounds.top * state.zoom));
      shapes.forEach((shape, i) => {
        if (group) renderShape(shape, false, group.indices[i]);
        else renderShape({ ...shape, color: state.phaseConflict ? '#ff7fa8' : shape.color || state.stroke }, true, -1, true);
      });
    });
    markLayer.hidden = false;
  }

  function positionPreview(point) {
    const { x, y } = worldToScreen(point);
    const { origin } = motion;
    previewLayer.style.transform = `translate3d(${x - origin.x}px,${y - origin.y}px,0)`;
  }

  function pasteReferenceWorld() {
    if (!placementReference || !state.pasteGhosts.length) return boundsCenter(shapeGroupBounds(state.pasteGhosts));
    const a=shapeAnchor(state.pasteGhosts[0]), b=shapeAnchor(state.pasteShapes[0]);
    return {x:a.x-b.x+placementReference.x,y:a.y-b.y+placementReference.y};
  }
  function paintMotion(moving = false) {
    if (!motion) { draw(); return; }
    const { center, group, mode } = motion;
    const raw = group ? group.aim || group.start : mode === 'paste' ? pasteAim : repeatAim;
    const offset = group ? group.start : mode === 'repeat' || (mode === 'paste' && placementReference) ? center : { x: 0, y: 0 };
    const free = { x: center.x + raw.x - offset.x, y: center.y + raw.y - offset.y };
    const landing = group ? group.landing || center : mode === 'repeat' ? shapeAnchor(state.repeatGhost) :
      pasteReferenceWorld();
    const active = state.snapTargets[0];
    clearTimeout(settleTimer);
    const pinned = snapChoice?.pinned && active && dist(snapChoice.pinned, active) * state.zoom < .1;
    if (moving && active && !pinned && dist(free, landing) * state.zoom > .1) {
      positionPreview(free);
      settleTimer = setTimeout(() => {
        if (motion && !queuedGroupMove && performance.now() - lastMotionInput >= 115) positionPreview(landing);
      }, 120);
    } else positionPreview(landing);
    // While crossing one grid cell only the preview needs to move.
    const last = motion.last;
    if (!last || last.landing.x !== landing.x || last.landing.y !== landing.y ||
        last.conflict !== state.phaseConflict || last.points.length !== state.snapTargets.length ||
        state.snapTargets.some((p, i) => p.x !== last.points[i].x || p.y !== last.points[i].y ||
          snapLabel(p) !== snapLabel(last.points[i]))) {
      motion.last = { landing, points: state.snapTargets, conflict: state.phaseConflict };
      drawTouchLens(active, landing);
      paintLandingMarks(landing, active);
    }
    updateCanvasStatus(active);
    updateSnapChooser(active);
    if (mode === 'repeat') $('#repeatPreviewBtn').disabled = !repeatPreviewSource() || !state.repeatGhost || state.phaseConflict;
  }

  function paintLandingMarks(landing, active) {
    const intersections = motion.mode === 'repeat' && state.snap && !state.phaseConflict ?
      sceneIntersections(state.repeatGhost) : [];
    const points=[landing,...state.snapTargets,...intersections].map(worldToScreen);
    const board=canvas.getBoundingClientRect();
    const left=Math.max(-176,Math.min(...points.map(p=>p.x))-32);
    const top=Math.max(-44,Math.min(...points.map(p=>p.y))-44);
    const right=Math.min(board.width+176,Math.max(...points.map(p=>p.x))+176);
    const bottom=Math.min(board.height+44,Math.max(...points.map(p=>p.y))+44);
    const width=Math.max(1,Math.ceil(right-left)),height=Math.max(1,Math.ceil(bottom-top));
    const pixelsW=Math.ceil(width*dpr),pixelsH=Math.ceil(height*dpr);
    if(markLayer.width!==pixelsW || markLayer.height!==pixelsH){
      markLayer.width=pixelsW;markLayer.height=pixelsH;
      markLayer.style.width=width+'px';markLayer.style.height=height+'px';
    }
    markLayer.style.transform=`translate3d(${left}px,${top}px,0)`;
    withLayer(markLayer, () => {
      ctx.resetTransform();
      ctx.clearRect(0,0,markLayer.width,markLayer.height);
      ctx.setTransform(dpr*state.zoom,0,0,dpr*state.zoom,
        dpr*(board.width/2+state.pan.x-left),dpr*(board.height/2+state.pan.y-top));
      intersections.forEach(point => drawSnapMarker(point, true));
      if (!state.phaseConflict) drawPlacementCrosshair(landing, Boolean(active));
      state.snapTargets.forEach((point, i) => drawSnapMarker(point, i > 0));
      drawSnapLabel(active);
    });
  }

  function updateSnapChooser(activeSnap) {
    const choice = snapChoice;
    const canChoose = !state.exporting && !pinchGesture && !state.dragging && !state.multiDrag?.single &&
      (!state.multiDrag || touchLens) && !state.rulerDrag;
    if (canChoose && choice?.candidates.length > 1 && activeSnap?.snapped && dist(activeSnap, choice.selected.target) < .1 / state.zoom) {
      recentSnapChoice = { ...choice, pointer: choice.scope === 'section-move' ? sectionPlacement?.raw : pasteAim };
    } else if (touchLens) recentSnapChoice = null;
    const shown = recentSnapChoice;
    $('#snapChooser').hidden = !canChoose || !shown;
    $('#useSnapChoice').hidden = Boolean(touchLens);
    if (canChoose && shown) {
      const target = shown.selected.target;
      const text = `${snapLabel(target)} · ${shown.candidates.indexOf(shown.selected) + 1} of ${shown.candidates.length}`;
      if ($('#snapChoiceLabel').textContent !== text) $('#snapChoiceLabel').textContent = text;
    }
  }

  function draw() {
    refreshPasteColors();
    endMotion();
    updateLinkedGeometry();
    if (state.repeatMode && state.repeatGhost && !repeatPreviewSource()) invalidateRepeatPreview();
    beginMotion();
    if (state.tool === 'section') {
      const valid = sections.filter(s => state.shapes.includes(s.source) && isCopyable(s.source));
      if (valid.length !== sections.length) { sections = valid; cancelSectionPlacement(); }
    }
    if (partSelection) syncParts();
    if (shapeEdit && !canKeepShapeEdit()) closeShapeEdit();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); setTransform(); drawArtboard(); drawGrid();
    state.shapes.forEach((shape, index) => { if (shape.type === 'fill' && !motion?.group?.excluded.has(index) && shapeIsVisible(shape)) renderShape(shape, false, index); });
    state.shapes.forEach((shape, index) => {
      if (shape.type === 'fill' || motion?.group?.excluded.has(index) || !shapeIsVisible(shape)) return;
      const preview = nodeDrag?.id===shape.id ? nodeDrag.preview : shapeEdit?.index === index && shapeEdit.preview;
      if (preview) {
        renderShape({ ...preview, color: '#9fffd7' }, true);
        drawPlacementCrosshair(shapeAnchor(preview));
      }
      else renderShape(shape, false, index);
    });
    const activeSnap = state.snapTargets[0] || (!state.dragging && ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon', 'measure'].includes(state.tool) ? state.hover : null);
    if (motion) paintMotion(true); else drawTouchLens(activeSnap);
    if (angleCheck) drawAngleCheck();
    drawPracticeGuide();
    drawStaleIntersections();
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
    if (!motion && state.repeatMode && state.repeatGhost) {
      const source = repeatSource();
      if (source) state.repeatGhost.width = source.width;
      renderShape({ ...state.repeatGhost, color: state.phaseConflict ? '#ff7fa8' : '#aad6ff' }, true, -1, true);
      if (!state.phaseConflict) drawPlacementCrosshair(shapeAnchor(state.repeatGhost), state.snapTargets.length > 0);
    }
    if (!motion) state.pasteGhosts.forEach(shape => renderShape(shape, true, -1, true));
    if (!motion && state.tool === 'paste' && state.pasteGhosts.length) drawPlacementCrosshair(pasteReferenceWorld(), state.snapTargets.length > 0);
    drawRuler();
    if (!state.dragging && ['line', 'circle', 'triangle', 'square', 'rectangle', 'polygon', 'measure'].includes(state.tool)) drawSnapMarker(state.hover);
    if (draftPreview) {
      if (state.snap && state.tool !== 'line') sceneIntersections(draftPreview).forEach(point => drawSnapMarker(point, true));
      drawLiveDimension(draftPreview, state.hover);
    }
    if (state.snap && !snapsBypassed() && state.repeatMode && !state.exporting) {
      const source = repeatSource();
      if (source?.type === 'circle') {
        for (const direction of circleSpokes(source)) {
          drawSnapMarker({ x: source.c.x + direction.x * source.r,
            y: source.c.y + direction.y * source.r, snapped: true }, true);
        }
      }
    }
    if (!motion && state.snap && state.repeatMode && state.repeatGhost && !state.phaseConflict) sceneIntersections(state.repeatGhost).forEach(point => drawSnapMarker(point, true));
    if (!motion && state.tool === 'select' && state.selected >= 0 && !shapeEdit && !pinchGesture && !shapeRotation && !state.rulerDrag && !zoomAnimation) selectedIntersections().forEach(point => drawSnapMarker(point, true));
    const grip = selectedRotationGrip();
    if (!motion && grip && !state.exporting && !pinchGesture && !state.rulerDrag) drawRotationGrip(grip.x, grip.y, 12);
    if (!motion) state.snapTargets.forEach((point, index) => drawSnapMarker(point, index > 0));
    if (!state.exporting && !practiceSession && !shapeEdit && !pinchGesture) {
      const subject = state.repeatMode ? repeatSource() : state.tool === 'select' && state.copyPanelOpen ? state.shapes[state.selected] : null;
      if (!motion?.group && subject && shapeIsVisible(subject)) drawCanvasTag(shapeAnchor(subject), state.repeatMode ? 'Original' : 'Selected', '#baffdf', true);
    }
    if (!motion) {
      drawSnapLabel(activeSnap);
      updateCanvasStatus(activeSnap);
      updateSnapChooser(activeSnap);
    }
    drawLasso();
    drawVectorFindings();
    drawSegmentEraseHover();
    drawSections();
    drawLinkHighlights();
    drawNodeHandles();
    if (state.tool === 'region' && !state.exporting) {
      for (const shape of regionPreview) renderShape({ ...shape, color:'#9fffd7' }, true, -1, true);
    }
    $('#regionBar').hidden = state.tool !== 'region';
    $('#keepRegion').disabled = !regionPreview.length;
    updateSelectionUI();
    $('#linePlacement').hidden = state.tool !== 'line';
    $('#measureControls').hidden = state.tool !== 'measure';
    if (state.tool === 'measure' || state.ruler.visible) refreshMeasurementReadout();
    const picked = state.multiSelected.map(index => state.shapes[index]);
    $('#checkLassoCircles').hidden = picked.length !== 2 || picked.some(shape => shape?.type !== 'circle');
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
    if (shape.points?.length) {
      const arc = shape.arcDirection && SectionGeometry.arc(shape);
      points = arc ? SectionGeometry.extrema(arc) : shape.points;
    }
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
  function drawPlacementCrosshair(point, locked = true) {
    if (!point || state.exporting) return;
    const arm = 14 / state.zoom, gap = 4 / state.zoom, radius = 8 / state.zoom;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = locked ? '#9fffd7' : '#aad6ff'; ctx.lineWidth = 1.5 / state.zoom;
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
    if (copy.arcDirection) copy.arcDirection *= -1;
    if (copy.snapPoints) copy.snapPoints = copy.snapPoints.map(invertPoint);
    if (Number.isFinite(copy.angle)) copy.angle = -copy.angle;
    if (Number.isFinite(copy.rotation)) copy.rotation = -copy.rotation;
    return copy;
  }
  function partName(shapes) {
    if (!shapes.length) return 'Pick parts';
    if (shapes.length === 1) return shapes[0].type === 'circle' ? 'Circle' : 'Line';
    if (shapes.length === 2 && shapes.every(shape => shape.type === 'circle')) {
      const [a, b] = shapes, spacing = dist(a.c, b.c), epsilon = Math.max(a.r, b.r) * 1e-7;
      if (a.r > 0 && Math.abs(a.r - b.r) <= epsilon && Math.abs(spacing - a.r) <= epsilon) return 'Vesica Piscis';
    }
    if (![3, 4].includes(shapes.length) || shapes.some(s => s.type !== 'line')) return 'Custom selection';
    const tolerance = Math.max(...shapes.map(s => dist(s.a, s.b))) * 1e-7;
    const equal = (a, b) => dist(a, b) <= tolerance;
    const remaining = shapes.slice(1), vertices = [shapes[0].a, shapes[0].b];
    while (remaining.length) {
      const end = vertices.at(-1);
      const i = remaining.findIndex(line => equal(line.a, end) || equal(line.b, end));
      if (i < 0) return 'Custom selection';
      const [line] = remaining.splice(i, 1);
      vertices.push(equal(line.a, end) ? line.b : line.a);
    }
    if (!equal(vertices.pop(), vertices[0])) return 'Custom selection';
    const sides = vertices.map((p, i) => {
      const q = vertices[(i + 1) % vertices.length];
      return { x: q.x - p.x, y: q.y - p.y };
    });
    const lengths = sides.map(v => Math.hypot(v.x, v.y));
    if (lengths.some(l => l <= tolerance)) return 'Custom selection';
    const turns = sides.map((v, i) => {
      const w = sides[(i + 1) % sides.length];
      return (v.x*w.y - v.y*w.x) / (lengths[i] * lengths[(i + 1) % sides.length]);
    });
    if (turns.some(t => Math.abs(t) < 1e-7)) return 'Custom selection';
    if (sides.length === 3) return 'Triangle';
    if (turns.every(t => Math.abs(Math.abs(t) - 1) < 1e-10) && turns.every(t => t * turns[0] > 0))
      return Math.max(...lengths) - Math.min(...lengths) <= tolerance ? 'Square' : 'Rectangle';
    return 'Custom selection';
  }
  function pickablePart(shape) {
    return isCopyable(shape) && (shape.type === 'line' || shape.type === 'circle');
  }
  function pickAt(point) {
    const hits = [];
    state.shapes.forEach((shape, index) => {
      if (!pickablePart(shape)) return;
      const distance = shape.type === 'circle' ? Math.abs(dist(point, shape.c) - shape.r) : segmentDistance(point, shape.a, shape.b);
      if (distance <= 12 / state.zoom) hits.push({ shape, index, distance });
    });
    hits.sort((a, b) => a.distance - b.distance || b.index - a.index);
    const choices = hits.length ? hits.filter(h => h.distance <= hits[0].distance + 2 / state.zoom) : [];
    const menu = $('#overlapPart');
    menu.hidden = choices.length < 2;
    if (choices.length === 1) togglePart(choices[0].shape.id);
    else if (choices.length) {
      menu.replaceChildren(new Option('Choose stroke…', ''), ...choices.map(({ shape, index }) =>
        new Option((partSelection.ids.has(shape.id) ? 'Remove ' : 'Add ') + (shape.name || shape.type) + ' · ' + (index + 1), shape.id)));
    }
  }
  function togglePart(id) {
    if (partSelection.ids.has(id)) partSelection.ids.delete(id);
    else partSelection.ids.add(id);
    partSelection.name = null;
    draw();
  }
  function outsidePartLink(link) {
    const ids = [link.target, ...linkSources(link)];
    return ids.some(id => partSelection.ids.has(id)) && ids.some(id => !partSelection.ids.has(id));
  }
  function sectionEdges(shape) {
    const arc = SectionGeometry.arc(shape);
    return arc ? [arc] : shapeSegments(shape);
  }
  function makeSection(source, index, edge, interval) {
    return {source, index, edge, interval, piece:SectionGeometry.piece(edge, ...interval, source)};
  }
  function startSections() {
    setTool('section', {redraw:false});
    state.selected = -1; state.copyPanelOpen = false; draw();
  }
  function pickSection(raw) {
    sectionMessage = '';
    const geometry = state.shapes.filter(shapeIsVisible).map(source => ({source, edges:sectionEdges(source)}));
    let hit, best = 12 / state.zoom;
    for (const {source, edges} of geometry) {
      if (!isCopyable(source)) continue;
      edges.forEach((edge,index) => {
        const near = SectionGeometry.nearest(edge,raw);
        if (near.distance <= best) { best = near.distance; hit = {source,index,edge,t:near.t}; }
      });
    }
    if (!hit) { sectionMessage = 'Tap directly on a stroke.'; draw(); return; }
    const {source,index,edge,t} = hit;
    const previous = sections.find(s => s.source===source && s.index===index && [t,t+1].some(v =>
      v>=s.interval[0]-1e-9 && v<=s.interval[1]+1e-9));
    if (previous) sections = sections.filter(s => s!==previous);
    else sections.push(makeSection(source,index,edge,SectionGeometry.sectionAt(edge,t,geometry.flatMap(g=>g.edges))));
    draw();
  }
  function pickLens() {
    const pair = state.multiSelected.map(i=>state.shapes[i]);
    if (pair.length!==2 || !pair.every(s=>isCopyable(s) && s.type==='circle')) return;
    const intervals = SectionGeometry.lens(...pair);
    if (!intervals) return;
    startSections();
    sections = pair.map((s,i)=>makeSection(s,0,SectionGeometry.arc(s),intervals[i]));
    draw();
  }
  function sectionRemainder(source, picked) {
    const kept = [];
    const curved = !!SectionGeometry.arc(source);
    for (const [i,edge] of sectionEdges(source).entries()) {
      const cuts = picked.filter(s=>s.index===i).map(s=>s.interval);
      for (const [a,b] of SectionGeometry.complement(cuts,edge.loop)) kept.push(SectionGeometry.piece(edge,a,b,source));
    }
    if (curved || kept.length<2) return kept;
    // Keep contiguous surviving sides editable as one open outline.
    const runs = [];
    for (const line of kept) {
      const last = runs.at(-1);
      if (last && dist(last.at(-1),line.a)<1e-8) last.push(line.b);
      else runs.push([line.a,line.b]);
    }
    if (runs.length>1 && dist(runs.at(-1).at(-1),runs[0][0])<1e-8)
      runs[0] = runs.pop().concat(runs[0].slice(1));
    const style = {color:source.color,width:source.width,layerId:source.layerId};
    return runs.map(points=>points.length===2 ? {...style,type:'line',a:points[0],b:points[1]} :
      {...style,type:'path',closed:false,points});
  }
  function beginSectionPlacement(mode) {
    if (!sections.length) return;
    const pieces = sections.map(section => section.piece);
    const anchor = boundsCenter(shapeGroupBounds(pieces));
    const remainders = new Map();
    if (mode === 'move') {
      for (const source of new Set(sections.map(section => section.source))) {
        remainders.set(source, sectionRemainder(source, sections.filter(section => section.source === source)));
      }
    }
    state.snapTargets = [];
    recentSnapChoice = snapChoice = null;
    sectionPlacement = { mode, anchor, aim: anchor, pieces, remainders };
    sectionMessage = '';
    draw();
  }
  function aimSectionPlacement(raw) {
    const placement = sectionPlacement;
    if (placement.mode !== 'move') {
      placement.aim = drawingPoint(raw);
      return;
    }
    const { anchor, pieces, remainders } = placement;
    const result = snapShapeGroup(pieces, raw.x - anchor.x, raw.y - anchor.y, undefined, remainders);
    placement.raw = raw;
    placement.preview = result.shapes;
    placement.aim = boundsCenter(shapeGroupBounds(result.shapes));
    state.snapTargets = result.matches;
    recentSnapChoice = null;
    if (!result.matches.length) snapChoice = null;
  }
  function cancelSectionPlacement() {
    sectionPlacement = null;
    state.snapTargets = [];
    recentSnapChoice = snapChoice = null;
  }
  function finishSections(mode, aim) {
    if (!sections.length || sections.some(s=>!state.shapes.includes(s.source) || !isCopyable(s.source))) return;
    const delta = aim ? {x:aim.x-sectionPlacement.anchor.x,y:aim.y-sectionPlacement.anchor.y} : {x:0,y:0};
    if (mode==='move' && Math.hypot(delta.x,delta.y)<1e-9) { cancelSectionPlacement(); draw(); return; }
    const changed = new Set(sections.map(s=>s.source.id));
    const next = state.shapes.flatMap(shape => {
      if (mode==='copy' || !changed.has(shape.id)) return [shape];
      return sectionRemainder(shape,sections.filter(s=>s.source===shape)).map(ensureShapeId);
    });
    if (mode !== 'erase') {
      const placed = sectionPlacement.preview ?? sections.map(section => translatedShape(section.piece, delta.x, delta.y));
      next.push(...placed.map(ensureShapeId));
    }
    snapshot();
    if (mode!=='copy') state.links=state.links.filter(link=>![link.target,...linkSources(link)].some(id=>changed.has(id)));
    state.shapes=next; setTool('select'); scheduleSave();
  }
  function sectionTap(raw) {
    if (!sectionPlacement) { pickSection(raw); return; }
    aimSectionPlacement(raw);
    finishSections(sectionPlacement.mode, sectionPlacement.aim);
  }
  function drawSections() {
    if (state.tool!=='section' || state.exporting) return;
    ctx.save(); ctx.strokeStyle='#ffb292'; ctx.lineWidth=3/state.zoom; ctx.lineCap='round';
    for (const s of sections) {
      ctx.beginPath();
      if (s.edge.c) ctx.arc(s.edge.c.x,s.edge.c.y,s.edge.r,s.edge.start+s.edge.sweep*s.interval[0],
        s.edge.start+s.edge.sweep*s.interval[1],s.edge.sweep<0);
      else { ctx.moveTo(s.piece.a.x,s.piece.a.y);ctx.lineTo(s.piece.b.x,s.piece.b.y); }
      ctx.stroke();
    }
    if (sectionPlacement) {
      const { aim, anchor, pieces, preview } = sectionPlacement;
      if (!preview) ctx.translate(aim.x - anchor.x, aim.y - anchor.y);
      for (const piece of preview ?? pieces) renderShape({ ...piece, color: '#9fffd7' }, true, -1, true);
    }
    ctx.restore();
  }
  function sectionUI() {
    $('#sectionBar').hidden=state.tool!=='section';
    if (state.tool!=='section') return;
    const count=sections.length, mode=sectionPlacement?.mode;
    $('#sectionTitle').textContent = mode ? (mode==='move'?'Move sections':'Place a copy') :
      count ? count + (count===1?' section selected':' sections selected') : 'Pick section';
    const ids=new Set(sections.map(s=>s.source.id));
    const linked=state.links.some(l=>[l.target,...linkSources(l)].some(id=>ids.has(id)));
    const hint=mode === 'move' ? 'Tap or drag to place. Mint markers show geometry locks.' : mode ? 'Tap the new center to place.' : sectionMessage || 'Tap between crossings or corners. Tap again to remove.';
    $('#sectionHint').textContent=hint+(linked && mode!=='copy'?' Cutting releases links to the edited shapes.':'');
    for (const button of [$('#sectionMove'),$('#sectionCopy'),$('#sectionErase')]) {
      button.disabled=!count; button.hidden=!!mode;
    }
    $('#sectionCancel').hidden=!mode;
  }
  function syncParts() {
    const indices = [], shapes = [];
    state.shapes.forEach((shape, i) => {
      if (partSelection.ids.has(shape.id) && pickablePart(shape)) { indices.push(i); shapes.push(shape); }
    });
    state.multiSelected = indices;
    if (indices.length !== partSelection.ids.size) {
      partSelection.ids = new Set(shapes.map(s => s.id)); partSelection.name = null;
      $('#overlapPart').hidden = true;
    }
    partSelection.name ??= partName(shapes);
    if (!indices.length) partSelection.picking = true;
    const picking = partSelection.picking, linked = state.links.some(outsidePartLink);
    const title = partSelection.name + (indices.length ? ' · ' + indices.length + (indices.length === 1 ? ' part' : ' parts') : '');
    if ($('#partsName').textContent !== title) $('#partsName').textContent = title;
    const hint = picking ? 'Tap a stroke to add or remove it.' : linked ? 'Linked to other geometry. Copy freely, or unlink to move and invert.' : 'Drag inside the selection to move it.';
    if ($('#partsHint').textContent !== hint) $('#partsHint').textContent = hint;
    $('#useParts').hidden = !picking; $('#useParts').disabled = !indices.length;
    $('#editParts').hidden = $('#copyParts').hidden = $('#invertParts').hidden = picking;
    $('#invertParts').disabled = linked;
    $('#detachParts').hidden = picking || !linked;
    $('#pickLens').hidden = !(shapes.length===2 && shapes.every(s=>s.type==='circle') && SectionGeometry.lens(...shapes));
    if (!picking) $('#overlapPart').hidden = true;
  }
  function transformMulti(mode, factor = 1) {
    const indices = state.multiSelected.filter(index => isCopyable(state.shapes[index]));
    const bounds = selectionBounds(indices); if (!bounds) return;
    snapshot(); const origin = boundsCenter(bounds);
    indices.forEach(index => { state.shapes[index] = mode === 'rotate' ? rotatedShape(state.shapes[index], factor, origin) : scaledShape(state.shapes[index], factor, origin); });
    if (mode === 'rotate' && state.links.length) {
      const ids = new Set(indices.map(index => state.shapes[index].id));
      state.links = state.links.map(link => link.kind === 'edge' && ids.has(link.target) && ids.has(link.source) ? { ...link, angle: link.angle + factor } : link);
    }
    scheduleSave(); draw();
  }
  function copySelectionForPlacement(startPlacement = true) {
    const indices = state.multiSelected.length ? state.multiSelected : state.selected >= 0 ? [state.selected] : [];
    let shapes = indices.map(index => state.shapes[index]).filter(isCopyable);
    if (!shapes.length) { const ready = copySource(); if (ready) shapes = [ready]; }
    if (!shapes.length) return;
    if (state.multiSelected.length) {
      rememberPlacedGroup(shapes);
      rememberLassoGroup(shapes);
    }
    const bounds = shapeGroupBounds(shapes);
    const center = boundsCenter(bounds);
    state.clipboardShapes = shapes.map(shape => { const copy = translatedShape(shape, -center.x, -center.y); delete copy.id; return copy; });
    if (!startPlacement) { draw(); return; }
    startPasteMode({ suggestion: { x: center.x + Math.max(state.gridSize, (bounds.right - bounds.left) / 2), y: center.y } });
  }
  let pasteBaseShapes = [], pasteAngle = 0, pasteFlipped = false, pasteMoveIndex = -1;
  let pastePaintColor = null;
  function refreshPasteColors() {
    if (state.tool !== 'paste' || !state.pasteShapes.length || pasteMoveIndex >= 0) return;
    const preserve = $('#pasteKeepColors').checked, key = preserve ? 'source' : state.stroke;
    if (pastePaintColor === key) return;
    pastePaintColor = key;
    state.pasteShapes = state.pasteShapes.map((shape,i) => ['image','fill'].includes(shape.type) ? shape :
      {...shape,color:preserve ? pasteBaseShapes[i].color : state.stroke});
    pasteAnchorCache = null;
    if (pasteAim) updatePasteGhost(pasteAim);
  }
  function startPasteMode({ suggestion, shapes = state.clipboardShapes, pattern = null, moveIndex = -1 } = {}) {
    if (!shapes.length) return;
    setTool('paste', { redraw: false });
    pasteMoveIndex = moveIndex;
    state.pasteExcludedIndices = moveIndex >= 0 ? new Set([moveIndex]) : new Set();
    state.selected = -1; state.copyPanelOpen = false;
    pasteBaseShapes = shapes.map(shape => JSON.parse(JSON.stringify(shape)));
    pasteAngle = 0; pasteFlipped = false; placementReference = referenceBase = null;
    $('#pasteAngleInput').value = '0';
    $('#pasteInvertBtn').setAttribute('aria-pressed', 'false');
    state.pasteShapes = shapes; state.pastePattern = pattern;
    pastePaintColor = null;
    $('#pasteKeepColors').closest('label').hidden = moveIndex >= 0;
    refreshPasteColors();
    $('#pasteToolbar').classList.toggle('is-starter', Boolean(pattern));
    $('#pasteCount').textContent = moveIndex >= 0 || pattern ? '' : '0 placed';
    $('#pasteToolbar b').textContent = moveIndex >= 0 ? 'Move shape' : pattern ? `${pattern.name} preview` : 'Copy preview';
    $('#pasteToolbar small').textContent = moveIndex >= 0 ? 'Set orientation, then tap to move' : 'Tap to place · or drag and release';
    $('#pasteAngleInput').parentElement.firstChild.textContent = moveIndex >= 0 ? 'Orientation ' : 'Angle ';
    $('#pasteAngleInput').setAttribute('aria-label', moveIndex >= 0 ? 'Move shape orientation in degrees' : 'Copied shape rotation in degrees');
    $('#cancelPasteBtn').textContent = 'Cancel';
    const rect = canvas.getBoundingClientRect();
    if (suggestion) {
      const preview = shapeGroupBounds(shapes);
      const halfWidth = (preview.right - preview.left) / 2;
      const halfHeight = (preview.bottom - preview.top) / 2;
      const start = screenToWorld(rect.left, rect.top), end = screenToWorld(rect.right, rect.bottom);
      const fit = (value, low, high, half) => low + half < high - half
        ? Math.max(low + half, Math.min(high - half, value))
        : (low + high) / 2;
      suggestion = { x: fit(suggestion.x, start.x, end.x, halfWidth), y: fit(suggestion.y, start.y, end.y, halfHeight) };
    }
    updatePasteGhost(suggestion || screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2));
    draw();
  }
  let pasteAim, pasteAnchorCache;
  function orientPastePreview() {
    if (state.tool !== 'paste' || !pasteBaseShapes.length) return;
    const pivot = boundsCenter(shapeGroupBounds(pasteBaseShapes));
    if (referenceBase) placementReference = rotatedPoint(pasteFlipped ? {x:referenceBase.x,y:2*pivot.y-referenceBase.y}:referenceBase,pivot,pasteAngle*Math.PI/180);
    state.pasteShapes = pasteBaseShapes.map(shape => {
      const flipped = pasteFlipped ? invertedShape(shape, pivot) : shape;
      return rotatedShape(flipped, pasteAngle * Math.PI / 180, pivot);
    });
    state.pasteExcludedIndices = pasteMoveIndex >= 0 ? new Set([pasteMoveIndex]) : new Set();
    state.pasteLastRaw = null;
    pastePaintColor = null; refreshPasteColors();
    updatePasteGhost(pasteAim || pivot);
    draw();
  }
  function updatePasteGhost(raw, interactive = false) {
    if (state.tool !== 'paste' || !state.pasteShapes.length) return;
    pasteAim = raw;
    if (placementReference) raw = {x:raw.x-placementReference.x,y:raw.y-placementReference.y};
    const hint = pasteMoveIndex >= 0 ? 'Set orientation, then tap to move' : 'Tap to place · or drag and release';
    if ($('#pasteToolbar small').textContent !== hint) $('#pasteToolbar small').textContent = hint;
    if (state.pasteLastRaw && dist(raw, state.pasteLastRaw) > 20 / state.zoom) {
      state.pasteExcludedIndices = pasteMoveIndex >= 0 ? new Set([pasteMoveIndex]) : new Set();
      state.pasteLastRaw = null;
    }
    if(interactive && !placementReference && state.snap && !snapsBypassed() &&
        queueGroupSnap(state.pasteShapes,raw.x,raw.y,state.pasteExcludedIndices,(dx,dy,matches,pieces)=>{
          state.pasteGhosts=pieces||state.pasteShapes.map(shape=>translateShapeCoordinates({...shape},dx,dy));
          state.snapTargets=matches;
        }))return;
    const result = snapShapeGroup(state.pasteShapes, raw.x, raw.y, state.pasteExcludedIndices);
    state.pasteGhosts = result.shapes; state.snapTargets = result.matches;
  }
  function placeClipboard(raw) {
    if (state.tool !== 'paste' || !state.pasteShapes.length) return;
    if (raw) updatePasteGhost(raw);
    recentSnapChoice = snapChoice = null;
    if (!state.pasteGhosts.length) return;
    if (pasteMoveIndex >= 0) {
      const index = pasteMoveIndex, original = state.shapes[index];
      if (!isCopyable(original)) return;
      snapshot();
      state.shapes[index] = { ...state.pasteGhosts[0], id: original.id, layerId: original.layerId };
      pasteMoveIndex = -1;
      setTool('select', { redraw: false });
      state.selected = index; state.copyPanelOpen = true;
      rememberCopySource(state.shapes[index]); scheduleSave(); draw();
      return;
    }
    const pattern = state.pastePattern;
    const position = boundsCenter(shapeGroupBounds(state.pasteGhosts));
    if (!pattern && state.pasteLastRaw && dist(position, state.pasteLastRaw) < .1 / state.zoom) {
      $('#pasteToolbar small').textContent = 'Already placed here · aim at another point';
      return;
    }
    if (pattern?.id === 'vesica' && (state.links.length + 4 > 1000 || state.shapes.length + 6 > 20000)) {
      $('#pasteToolbar small').textContent = 'This drawing has reached its geometry or link limit.';
      return;
    }
    snapshot(placementChoice());
    const layer = pattern ? addLayer(pattern.name, { redraw: false }) : ensureWritableLayer();
    const start = state.shapes.length;
    const placed = state.pasteGhosts.map(source => {
      const shape = JSON.parse(JSON.stringify(source));
      shape.layerId = layer.id;
      delete shape.id;
      return ensureShapeId(shape);
    });
    state.shapes.push(...placed);
    const indices = placed.map((_, index) => start + index);
    if (pattern?.cymatica) {
      layer.cymatica = pattern.cymatica;
      layer.cymaticaShapeIds = placed.map(shape => shape.id);
    }
    if (pattern) {
      if (pattern.id === 'vesica') {
        layer.name = 'Vesica construction';
        layer.guide = true;
        const extras = addLinkedVesica(placed, layer);
        extras.forEach((_, index) => indices.push(start + placed.length + index));
      }
      rememberPlacedGroup(indices.map(index => state.shapes[index]), pattern.name);
      rememberLassoGroup(placed);
      linkStarterCircles(pattern.id, placed);
      setTool('lasso', { redraw: false });
      state.multiSelected = indices;
      state.copyPanelOpen = false;
      renderLayers(); scheduleSave(); draw();
      return;
    }
    rememberPlacedGroup(placed);
    state.pasteCount++;
    $('#pasteCount').textContent = `${state.pasteCount} placed`;
    $('#cancelPasteBtn').textContent = 'Done';
    state.pasteExcludedIndices = new Set(indices);
    state.pasteLastRaw = position;
    state.pasteGhosts = []; state.snapTargets = [];
    scheduleSave(); draw();
  }
  function drawLasso() {
    if (!state.lassoStart || !state.lassoCurrent || state.exporting) return;
    const left = Math.min(state.lassoStart.x, state.lassoCurrent.x), top = Math.min(state.lassoStart.y, state.lassoCurrent.y);
    ctx.save(); ctx.fillStyle = 'rgba(159,255,215,.07)'; ctx.strokeStyle = '#9fffd7'; ctx.lineWidth = 1 / state.zoom; ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
    ctx.fillRect(left, top, Math.abs(state.lassoCurrent.x - state.lassoStart.x), Math.abs(state.lassoCurrent.y - state.lassoStart.y)); ctx.strokeRect(left, top, Math.abs(state.lassoCurrent.x - state.lassoStart.x), Math.abs(state.lassoCurrent.y - state.lassoStart.y)); ctx.restore();
  }
  function translatedShape(shape, dx, dy) {
    return translateShapeCoordinates(JSON.parse(JSON.stringify(shape)), dx, dy);
  }
  function translateShapeCoordinates(copy, dx, dy) {
    const offset = point => ({ x: point.x + dx, y: point.y + dy });
    if (copy.c) copy.c = offset(copy.c);
    if (copy.a) { copy.a = offset(copy.a); copy.b = offset(copy.b); }
    if (copy.points) copy.points = copy.points.map(offset);
    if (copy.snapPoints) copy.snapPoints = copy.snapPoints.map(offset);
    return copy;
  }
  function updateSelectionUI() {
    const selected = state.shapes[state.selected], shape = copySource();
    syncGeometryInspection(selected);
    $('#clearIsolation').hidden = !isolatedIds;
    $('#editLinkedArray').hidden = !isCopyable(selected) || !state.links.some(l =>
      l.kind === 'array' && l.group && (l.source === selected.id || l.target === selected.id));
    $('#offsetGeometry').hidden = !isCopyable(selected) ||
      !(['line','circle'].includes(selected.type) || selected.arcDirection);
    for (const button of $$('.join-launch')) button.hidden = state.multiSelected.length<2 || Boolean(partSelection?.picking);
    $('#editNodes').hidden = !isCopyable(selected) || !nodePoints(selected).length;
    $('#showNodeHandles').hidden = $('#editNodes').hidden || Boolean(selected?.arcDirection);
    $('#nodeHandleBar').hidden = !nodeModeId;
    for (const button of $$('.arrange-launch')) button.hidden = !arrangeSelection().length || Boolean(partSelection?.picking);
    const visible = isCopyable(shape), hasCopyableShapes = state.shapes.some(isCopyable);
    const hasMulti = state.multiSelected.length > 0;
    $('#selectionActions').hidden = Boolean(nodeModeId) || !state.copyPanelOpen || state.repeatMode || hasMulti || state.tool === 'paste';
    sectionUI();
    $('#pickSectionBtn').hidden = state.tool!=='select' || !isCopyable(selected) || ['image','fill'].includes(selected.type);
    $('#partsBar').hidden = !partSelection;
    $('#pickPartsBtn').hidden = state.tool !== 'select' || !pickablePart(selected);
    if (partSelection) $('#selectionActions').hidden = true;
    $('#multiActions').hidden = Boolean(partSelection) || !hasMulti || state.tool === 'paste';
    $('#pasteToolbar').hidden = state.tool !== 'paste' || placementControlsHidden;
    $('#showPlacementControls').hidden = !placementControlsHidden || !(state.repeatMode || state.tool === 'paste');
    $('#pastePreviewBtn').disabled = !state.pasteGhosts.length;
    $('#repeatPreviewBtn').disabled = !repeatPreviewSource() || !state.repeatGhost || state.phaseConflict;
    if (hasMulti) $('#multiSelectionLabel').textContent = `${state.multiSelected.length} shape${state.multiSelected.length === 1 ? '' : 's'} selected`;
    $('#repeatToolbar').hidden = !state.repeatMode || placementControlsHidden;
    if (state.repeatMode) {
      const hint = state.phaseConflict ? 'Alignment conflict · choose another point' : repeatNotice ||
        (state.repeatGhost ? (pencilMode ? 'Dashed copy · use Pencil or the Place button' : 'Dashed copy · tap the canvas or choose Place') :
          (pencilMode ? 'Aim with Pencil, or turn off Pencil mode in Settings' : 'Tap a new center to place the next copy'));
      if ($('#repeatHint').textContent !== hint) $('#repeatHint').textContent = hint;
    }
    $('#copyPickerToolbar').hidden = state.tool !== 'copy-pick';
    $('#eraseTappedEdgeBtn').hidden = !tappedEdge || tappedEdge.shape !== selected;
    $('#eraseSelectedBtn').hidden = !isCopyable(selected);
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
      const unit = state.units;
      $('#selectionLabel').textContent = `Selected circle · R ${liveValue(selected.r, unit)} ${unit}`;
    }
    $('#selectionRotate').hidden = !isTransformable(selected);
    if ($('#selectionActions').hidden || $('#selectionRotate').hidden) $('#selectionRotate').open = false;
    $('#selectionMore').hidden = !isTransformable(selected);
    $('#inspectMeasurements').hidden = state.tool !== 'select' || state.multiSelected.length > 0 ||
      !isTransformable(selected) || !supportsShapeMeasurements(selected);
    if ($('#selectionActions').hidden || $('#selectionMore').hidden) $('#selectionMore').open = false;
    $('#transformControls').hidden = !isTransformable(selected);
    $('#linkGeometryBtn').hidden = !isCopyable(selected) || !(['circle', 'line'].includes(selected.type) || state.links.some(link => link.kind === 'array' && link.target === selected.id));
    $('#centerMarkBtn').hidden = !isTransformable(selected);
    $('#centerMarkBtn').classList.toggle('active', Boolean(selected?.centerMark));
    $('#centerMarkBtn').setAttribute('aria-pressed', String(Boolean(selected?.centerMark)));
    $('#centerMarkBtn').textContent = selected?.centerMark ? '⌖ Center shown' : '⌖ Mark center';
    if (isCopyable(selected) && state.links.some(link => link.target === selected.id)) {
      $('#selectionLabel').textContent += ' · Linked';
    }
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
    if (state.tool !== 'select' || shapeEdit || !isTransformable(shape) || !rotationPivot(shape)) return null;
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
    if (transformed.type === 'line' || transformed.type === 'measure') {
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

  function supportsShapeMeasurements(shape) {
    return ['line', 'circle', 'rectangle', 'polygon', 'triangle'].includes(shape?.type)
      || (shape?.type === 'path' && !shape.closed && Boolean(shape.arcDirection));
  }

  function shapeMeasurements(shape) {
    const angle = (label, value) => [label, value, 0];
    const length = (label, value) => [label, value, 1];
    const area = value => ['Area', value, 2];
    if (shape.type === 'line') {
      const size = dist(shape.a, shape.b);
      return [length('Length', size), ...(size > 0 ? [angle('Direction (clockwise)', (orientationDegrees(shape) % 360 + 360) % 360)] : [])];
    }
    if (shape.type === 'circle') return [
      length('Radius', shape.r), length('Diameter', 2 * shape.r),
      length('Circumference', 2 * Math.PI * shape.r), area(Math.PI * shape.r ** 2)
    ];
    if (shape.type === 'rectangle') {
      const { size: width, height } = exactShapeDimensions(shape);
      return [length('Width', width), length('Height', height), length('Diagonal', Math.hypot(width, height)),
        length('Perimeter', 2 * (width + height)), area(width * height)];
    }
    if (shape.type === 'polygon') {
      const halfStep = Math.PI / shape.sides;
      const side = 2 * shape.r * Math.sin(halfStep);
      const apothem = shape.r * Math.cos(halfStep);
      return [length('Side length', side), length('Center to edge', apothem), length('Center to vertex', shape.r),
        length('Perimeter', shape.sides * side), area(shape.sides * side * apothem / 2),
        angle('Interior angle', 180 - 360 / shape.sides)];
    }
    if (shape.type === 'triangle') {
      const [a, b, c] = shape.points;
      const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
      const interior = (p, q, r) => Math.atan2(Math.abs(cross(p, q, r)),
        (q.x - p.x) * (r.x - p.x) + (q.y - p.y) * (r.y - p.y)) * degreesPerRadian;
      const twiceArea = Math.abs(cross(a, b, c));
      const sides = [dist(a, b), dist(b, c), dist(c, a)];
      return [...sides.map((value, i) => length(`Side ${i + 1}`, value)),
        length('Perimeter', sides.reduce((sum, value) => sum + value, 0)), area(twiceArea / 2),
        ...(twiceArea > 0 ? [angle('Interior angle at first point', interior(a, b, c)),
          angle('Interior angle at second point', interior(b, c, a)), angle('Interior angle at third point', interior(c, a, b))] : [])];
    }
    const arc = SectionGeometry.arc(shape);
    return arc ? [length('Radius', arc.r), length('Arc length', arc.r * Math.abs(arc.sweep)),
      angle('Sweep', Math.abs(arc.sweep) * degreesPerRadian)] : [];
  }

  function rotationPivot(shape) {
    if (shape.type !== 'line') return shapeAnchor(shape);
    const endpoints = state.links.filter(link => link.target === shape.id);
    const start = endpoints.some(link => link.kind === 'start');
    const end = endpoints.some(link => link.kind === 'end');
    if (start && end) return null;
    return start ? shape.a : end ? shape.b : shapeAnchor(shape);
  }

  function orientationDegrees(shape) {
    let angle = exactShapeDimensions(shape)?.rotation;
    if (angle === undefined && shape.points?.length > 1) {
      const start = shape.points[0];
      const next = shape.points.find(point => dist(start, point) > 1e-8);
      if (next) angle = pointerAngle(next, start);
    }
    return (angle ?? shape.rotation ?? 0) * degreesPerRadian;
  }

  function syncRotationPanel() {
    const shape = state.shapes[state.selected];
    if (!isTransformable(shape)) return;
    const locked = !rotationPivot(shape);
    $('#shapeRotationForm').hidden = locked;
    $('#shapeRotationLocked').hidden = !locked;
    const degrees = orientationDegrees(shape);
    $('#shapeRotationInput').value = Number((((degrees % 360) + 360) % 360).toFixed(9)) % 360;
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
    const unit = state.units;
    shapeEdit = { source, index: state.selected, dimensions, unit, preview: null };
    $('#selectionMore').open = false;
    $('#selectionRotate').open = false;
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
    $('#shapeEditError').textContent = 'Enter a positive size and a valid rotation.';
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
    setMeasurementUnit(unit); scheduleSave();
    window.getSelection()?.removeAllRanges();
    updateShapeEditPreview();
  }

  function endShapeEdit(apply = false) {
    if (!shapeEdit) return;
    if (apply && canKeepShapeEdit()) {
      const changed = editedShape();
      if (!changed || changed === shapeEdit.source) return;
      if (!canReviseLinkedRadius(changed)) { $('#shapeEditError').textContent = 'Unlock the source circle before changing the linked radius.'; $('#shapeEditError').hidden = false; return; }
      snapshot(); reviseLinkedRadius(changed);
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
    const center = mode === 'rotate' ? rotationPivot(source) : shapeAnchor(source);
    if (mode === 'rotate' && (!center || !Number.isFinite(degrees) || Math.abs(degrees % 360) < 1e-9)) return;
    if (mode === 'scale' && !canReviseLinkedRadius(source)) return;
    snapshot();
    const transformed = mode === 'scale' ? scaledShape(source, degrees, center) : mode === 'invert' ? invertedShape(source, center)
      : rotatedShape(source, (degrees % 360) / degreesPerRadian, center);
    if (mode === 'scale') reviseLinkedRadius(transformed);
    state.shapes[state.selected] = transformed; rememberCopySource(transformed);
    state.snapTargets = []; scheduleSave(); draw();
    if ($('#selectionRotate').open) syncRotationPanel();
  }
  function repeatSource() { return state.shapes.find(shape => shape.id === state.repeatSourceId && isCopyable(shape)); }
  function repeatPreviewSource() {
    const source = repeatSource();
    if (!source) return null;
    // The ghost still belongs to the source layer. A removed layer can
    // relocate the source, but must not allow a stale ghost into that layer.
    const layerId = shape => shape.layerId || state.layers[0]?.id;
    return state.repeatGhost && layerId(state.repeatGhost) !== layerId(source) ? null : source;
  }
  function invalidateRepeatPreview() {
    state.repeatSourceId = null;
    state.repeatGhost = null;
    state.snapTargets = [];
    state.phaseConflict = false;
    repeatAim = null;
    recentSnapChoice = snapChoice = null;
    if (touchPlacementCandidate?.mode === 'repeat') touchPlacementCandidate = null;
    repeatNotice = 'Source unavailable · Done, then select it again';
    canvasNotice = repeatNotice;
    $('#repeatPreviewBtn').disabled = true;
  }
  function sameRepeatPlacement(first, second) {
    if (!first || !second || first.type !== second.type) return false;
    // Duplicate geometry is a world-space decision, not a screen-space hit
    // test. Retain the former numeric floor for round-off (~0.00026 mm).
    const tolerance = .001;
    const samePoint = (a, b) => Boolean(a && b) && dist(a, b) <= tolerance;
    const sameNumber = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) <= tolerance;
    const samePoints = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((point, index) => samePoint(point, b[index]));
    if (first.type === 'circle') return samePoint(first.c, second.c) && sameNumber(first.r, second.r);
    if (first.type === 'line' || first.type === 'measure') return (samePoint(first.a, second.a) && samePoint(first.b, second.b)) || (samePoint(first.a, second.b) && samePoint(first.b, second.a));
    if (first.type === 'rectangle') {
      const corners = boxCorners(second);
      return boxCorners(first).every(point => corners.some(other => samePoint(point, other)));
    }
    if (first.type === 'polygon') {
      const step = 2 * Math.PI / first.sides, delta = (first.angle || 0) - (second.angle || 0);
      const remainder = delta - Math.round(delta / step) * step;
      return samePoint(first.c, second.c) && sameNumber(first.r, second.r) && first.sides === second.sides &&
        2 * first.r * Math.abs(Math.sin(remainder / 2)) <= tolerance;
    }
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
    setTool('select', { redraw: false });
    state.copyPanelOpen = Boolean(copySource());
    draw();
  }
  function startRepeatMode(sourceOverride, orientation) {
    const source = sourceOverride || copySource(); if (!source) return;
    setTool('repeat', { redraw: false });
    state.repeatMode = true; state.repeatSourceId = source.id; state.repeatCount = 0;
    repeatAngle = normalizedPlacementAngle(orientation?.angle);
    const canInvert = !['image', 'fill'].includes(source.type);
    repeatInverted = canInvert && orientation?.inverted === true;
    $('#repeatInvertBtn').disabled = !canInvert;
    repeatAim = null;
    syncRepeatOrientation();
    $('#repeatDoneBtn').textContent = 'Done';
    state.selected = -1;
    $('#repeatLabel').textContent = `Repeat ${shapeDescription(source)}`; $('#repeatCount').textContent = '0 placed'; $('#toolBadge').textContent = 'Repeat';
    canvas.style.cursor = 'crosshair'; hideDimensionPopover();
    // Enter repeat with a visible, precision-snapped preview instead of an
    // invisible copy sitting directly on top of the source shape.
    if (source.type === 'circle') suggestNextCircle(source);
    else updateRepeatGhost(suggestedRepeatPoint(source));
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
    setTool('copy-pick', { redraw: false });
    state.selected = -1; state.copyPanelOpen = false;
    $('#copyToolBtn').classList.add('active');
    $('#toolBadge').textContent = 'Choose shape'; canvas.style.cursor = 'pointer'; draw();
  }
  let repeatAim, repeatNotice = '', repeatAngle = 0, repeatInverted = false;
  let placementControlsHidden = false;
  function normalizedPlacementAngle(degrees) {
    if (!Number.isFinite(degrees)) return 0;
    const angle = degrees % 360;
    return angle < 0 ? angle + 360 : angle || 0;
  }
  function syncRepeatOrientation() {
    $('#repeatAngleInput').value = String(repeatAngle);
    $('#repeatInvertBtn').setAttribute('aria-pressed', String(repeatInverted));
  }
  function orientedRepeatSource(source) {
    if (!repeatInverted && !repeatAngle) return source;
    const pivot = shapeAnchor(source);
    const shape = repeatInverted ? invertedShape(source, pivot) : source;
    return repeatAngle ? rotatedShape(shape, repeatAngle / degreesPerRadian, pivot) : shape;
  }
  function refreshRepeatOrientation() {
    syncRepeatOrientation();
    endMotion();
    recentSnapChoice = snapChoice = null;
    if (repeatAim) updateRepeatGhost(repeatAim);
    draw();
  }
  function updateRepeatGhost(raw) {
    repeatAim = raw;
    repeatNotice = '';
    const source = repeatPreviewSource(); if (!source) { invalidateRepeatPreview(); return; }
    const shape = orientedRepeatSource(source), anchor = shapeAnchor(shape);
    const result = snapTranslatedShape(shape, raw.x - anchor.x, raw.y - anchor.y, -1);
    state.repeatGhost = result.shape; state.snapTargets = result.matches; state.phaseConflict = Boolean(result.phaseConflict);
  }
  function repeatPositionOccupied(ghost) {
    return state.shapes.some(shape => shapeIsVisible(shape) && sameRepeatPlacement(shape,ghost));
  }
  function suggestNextCircle(source) {
    state.repeatGhost = null;
    state.snapTargets = [];
    state.phaseConflict = false;
    repeatNotice = '';
    if (!source || source.type !== 'circle') return;
    const oriented = orientedRepeatSource(source);
    const sacred = state.snap && !snapsBypassed();
    const step = !sacred && state.gridSnap && !snapsBypassed() ? Math.max(source.r,state.gridSize) : source.r;
    for (let ring = 1; ring <= 3; ring++) {
      for (const {x,y} of (sacred ? circleSpokes(source) : hexDirections)) {
        const raw = {x:source.c.x+x*step*ring,y:source.c.y+y*step*ring};
        const center = sacred ? raw : snapToGrid(raw);
        const screen = worldToScreen(center);
        if (screen.x < 16 || screen.y < 16 || screen.x > canvas.clientWidth-16 || screen.y > canvas.clientHeight-16) continue;
        const candidate = {...oriented,c:{x:center.x,y:center.y}};
        if (repeatPositionOccupied(candidate)) continue;
        repeatAim = raw;
        state.repeatGhost = candidate;
        state.snapTargets = sacred || center.snapped ?
          [{...candidate.c,snapped:true,kind:sacred?'sacred hex lock':center.snapKind}] : [];
        return;
      }
    }
  }
  function placeRepeatCopy() {
    recentSnapChoice = snapChoice = null;
    if (!state.repeatMode) return;
    if (!repeatPreviewSource()) { invalidateRepeatPreview(); draw(); return; }
    if (!state.repeatGhost) return;
    if (state.phaseConflict) return;
    if (repeatPositionOccupied(state.repeatGhost)) {
      repeatNotice = 'Already placed here · aim at another point';
      draw();
      return;
    }
    snapshot({ shapes: [state.repeatGhost], sourceId: state.repeatSourceId,
      repeatOrientation: { angle: repeatAngle, inverted: repeatInverted } });
    const duplicate = JSON.parse(JSON.stringify(state.repeatGhost)); delete duplicate.id; ensureShapeId(duplicate);
    if (duplicate.type === 'circle') duplicate.centerMark = true;
    state.shapes.push(duplicate); state.selected = state.shapes.length - 1; rememberCopySource(duplicate); state.repeatCount++;
    suggestNextCircle(repeatSource());
    $('#repeatCount').textContent = `${state.repeatCount} placed`;
    $('#repeatDoneBtn').textContent = 'Done';
    scheduleSave(); draw();
  }
  function duplicateSelected() {
    const source = copySource();
    if (!source) return;
    snapshot();
    state.tool = 'select'; state.draft = null; state.multiDrag = null; state.snapTargets = []; hideDimensionPopover();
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

  const historyLimit = 50;
  function historyState({ shapes, links = [], layers, activeLayerId, placedGroups = [] } = state) {
    return { shapes, links, layers, activeLayerId, placedGroups };
  }
  function syncHistoryButtons() {
    $('#undoBtn').disabled = !state.undo.length;
    $('#redoBtn').disabled = !state.redo.length;
  }
  function projectHistory(budget = Infinity) {
    // Keep the nearest steps in both directions. Image-heavy projects can
    // otherwise multiply a large reference image across every autosave.
    const history = { undo: [], redo: [] };
    for (let depth = 1; depth <= historyLimit; depth++) {
      for (const key of ['undo', 'redo']) {
        const raw = state[key].at(-depth);
        if (history[key].length !== depth - 1 || !raw || raw.length > budget) continue;
        history[key].unshift(raw);
        budget -= raw.length;
      }
    }
    return history;
  }
  function readHistoryFrame(raw) {
    if (typeof raw !== 'string') return null;
    try {
      const data = JSON.parse(raw);
      const doc = Array.isArray(data) ? { shapes: data, layers: state.layers } : data;
      const count = doc.shapes.length;
      validateProject({ format: PROJECT_FORMAT, version: PROJECT_VERSION, document: doc });
      if (count !== doc.shapes.length || !doc.layers.every(layer => layer?.id)) return null;
      return data;
    } catch { return null; }
  }
  function loadProjectHistory({ history, versions, document }) {
    const stack = entries => Array.isArray(entries)
      ? entries.slice(-historyLimit).filter(raw => readHistoryFrame(raw)) : [];
    state.undo = stack(history?.undo);
    state.redo = stack(history?.redo);
    // Before per-edit history existed, Projects saved occasional versions,
    // newest first. Ignore empty autosaves and view-only changes.
    if (!history && Array.isArray(versions)) {
      let last = JSON.stringify(historyState(document));
      for (const version of versions.slice(0, historyLimit)) {
        const prior = readHistoryFrame(version?.document);
        if (!prior?.shapes?.length) continue;
        const frame = historyState(prior);
        const key = JSON.stringify(frame);
        if (key === last) continue;
        state.undo.unshift(JSON.stringify({ ...frame, earlierVersion: true }));
        last = key;
      }
    }
    syncHistoryButtons();
  }
  function restoreHistory(raw) {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) state.shapes = data.map(ensureShapeId);
    else {
      state.layers = Array.isArray(data.layers) && data.layers.length ? data.layers : state.layers;
      state.activeLayerId = data.activeLayerId && state.layers.some(layer => layer.id === data.activeLayerId) ? data.activeLayerId : state.layers[0].id;
      state.shapes = Array.isArray(data.shapes) ? data.shapes.map(shape => ensureShapeId({ ...shape, layerId: shape.layerId || state.layers[0].id })) : [];
    }
    state.links = parseGeometryLinks(data.links);
    state.placedGroups = readPlacedGroups(data.placedGroups);
    return data.earlierVersion;
  }
  function snapshot(retryPlacement = null) {
    state.undo.push(JSON.stringify({ ...historyState(), ...(retryPlacement ? { retryPlacement } : {}) }));
    if (state.undo.length > historyLimit) state.undo.shift();
    state.redo = [];
    syncHistoryButtons();
  }
  function commit(shape) {
    recentSnapChoice = snapChoice = null;
    if (!validatePracticeShape(shape)) return;
    snapshot(shape.type === 'measure' || practiceSession ? null : { shapes: [shape] }); shape.layerId = state.activeLayerId; ensureShapeId(shape); state.shapes.push(shape); state.selected = state.shapes.length - 1; state.multiSelected = []; state.draft = null;
    rememberCopySource(shape);
    state.copyPanelOpen = true;
    if (shape.type !== 'measure') rememberShape(shape);
    hideDimensionPopover(); scheduleSave();
    if (finishPracticeStep()) return;
    if (shape.type === 'measure' || shape.type === 'line') draw(); else startRepeatMode(shape);
  }
  function refreshAfterHistory(earlierVersion) {
    syncHistoryButtons();
    practiceAttempt = null; practiceFeedback = '';
    const placement = ['repeat', 'paste', 'copy-pick'].includes(state.tool);
    setTool(currentPracticeStep()?.type || (placement ? 'select' : state.tool), { redraw: false });
    state.selected = -1; state.copyPanelOpen = false;
    if (earlierVersion) canvasNotice = 'Earlier saved version · Redo to return';
    renderLayers();
    if (practiceSession) renderLessonCoach();
    scheduleSave(); draw();
  }
  function placementChoice() {
    return {
      shapes: pasteBaseShapes, patternId: state.pastePattern?.id,
      angle: pasteAngle, flipped: pasteFlipped, reference: referenceBase,
      keepColors: $('#pasteKeepColors').checked, color: state.stroke
    };
  }
  function resumePlacement(choice) {
    if (!choice?.shapes?.length || choice.shapes.some(shape => shape.type === 'measure')) return;
    // Project history may have come from an imported file. Apply the same
    // geometry validation used by the project importer before showing a retry.
    const document = { shapes: JSON.parse(JSON.stringify(choice.shapes)), layers: state.layers };
    try {
      const count = document.shapes.length;
      validateProject({ format: PROJECT_FORMAT, version: PROJECT_VERSION, document });
      if (count !== document.shapes.length) return;
    } catch { return; }
    const source = state.shapes.find(shape => shape.id === choice.sourceId && isCopyable(shape));
    if (source) { startRepeatMode(source, choice.repeatOrientation); return; }
    const center = boundsCenter(shapeGroupBounds(document.shapes));
    const shapes = document.shapes.map(shape => {
      const copy = translatedShape(shape, -center.x, -center.y);
      delete copy.id; delete copy.layerId; delete copy.positionLocked;
      return copy;
    });
    const pattern = patternCatalog.find(pattern => pattern.id === choice.patternId) || null;
    if (normalizeHex(choice.color)) state.stroke = normalizeHex(choice.color);
    $('#pasteKeepColors').checked = choice.keepColors ?? true;
    startPasteMode({ shapes, pattern });
    pasteAngle = Number.isFinite(choice.angle) ? choice.angle : 0;
    pasteFlipped = choice.flipped === true;
    referenceBase = Number.isFinite(choice.reference?.x) && Number.isFinite(choice.reference?.y)
      ? { x: choice.reference.x - center.x, y: choice.reference.y - center.y } : null;
    $('#pasteAngleInput').value = String(pasteAngle);
    $('#pasteInvertBtn').setAttribute('aria-pressed', String(pasteFlipped));
    orientPastePreview();
  }
  function undo() {
    if (!state.undo.length) return;
    const raw = state.undo.pop(), frame = JSON.parse(raw);
    let retryPlacement = frame.retryPlacement;
    // Older files have document-only frames. Recover a removed placement only
    // when every remaining shape is unchanged, so edits and erasures stay edits.
    if (!retryPlacement && !frame.earlierVersion) {
      const prior = Array.isArray(frame) ? frame : frame.shapes || [];
      const ids = new Set(prior.map(shape => shape.id));
      const removed = state.shapes.filter(shape => !ids.has(shape.id));
      if (removed.length && prior.every(shape =>
          JSON.stringify(shape) === JSON.stringify(state.shapes.find(current => current.id === shape.id)))) {
        retryPlacement = { shapes: removed };
      }
    }
    state.redo.push(JSON.stringify({ ...historyState(), ...(retryPlacement ? { retryPlacement } : {}) }));
    const earlierVersion = restoreHistory(raw);
    refreshAfterHistory(earlierVersion);
    if (!earlierVersion && !practiceSession) resumePlacement(retryPlacement);
  }
  function redo() {
    if (!state.redo.length) return;
    const raw = state.redo.pop(), frame = JSON.parse(raw);
    state.undo.push(JSON.stringify({ ...historyState(), ...(frame.retryPlacement ? { retryPlacement: frame.retryPlacement } : {}) }));
    refreshAfterHistory(restoreHistory(raw));
  }
  function savedState() {
    return {
      shapes: state.shapes, links: state.links, layers: state.layers, activeLayerId: state.activeLayerId,
      grid: state.grid, gridSnap: state.gridSnap, snap: state.snap, gridType: state.gridType, gridValue: state.gridValue, gridUnit: state.gridUnit,
      lineSnapMode: state.lineSnapMode, sides: state.sides, units: state.units, dimensionMemory: state.dimensionMemory, recentShapes: state.recentShapes, lassoGroups: state.lassoGroups,
      placedGroups: livePlacedGroups(),
      lastDimensionMode: state.lastDimensionMode, lastDimensionUnit: state.units, measurementUnit: state.units,
      lastCopyId: state.lastCopyId, canvasPreset: state.canvasPreset, canvasWidth: state.canvasWidth,
      canvasHeight: state.canvasHeight, canvasUnit: state.canvasUnit, ruler: state.ruler,
      starterSize: state.starterSize, starterUnit: state.starterUnit, stroke: state.stroke, strokeWidth: state.strokeWidth, fillOpacity: state.fillOpacity,
      recentFillColors: state.recentFillColors,
      view: { pan: state.pan, zoom: state.zoom }
    };
  }
  function archiveRecoverySnapshot(raw, project) {
    if (!raw || raw.length > 1500000) return false;
    try {
      const entries = JSON.parse(localStorage.getItem(RECOVERY_KEY) || '[]');
      if (entries[0]?.document === raw && entries[0]?.projectId === project.id) return true;
      entries.unshift({ savedAt: new Date().toISOString(), projectId: project.id, name: project.name, document: raw });
      localStorage.setItem(RECOVERY_KEY, JSON.stringify(entries.slice(0, 5)));
      return true;
    } catch (error) { console.warn('Could not create recovery snapshot', error); return false; }
  }
  function persistState() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    updateLinkedGeometry();
    const next = JSON.stringify(savedState()), sequence = ++projectSaveSequence;
    let mirrored = false;
    try {
      const previous = localStorage.getItem(STORAGE_KEY);
      const previousProject = readActiveProject();
      if (previousProject.id === activeProjectId && previousProject.mirrorSavedAt &&
          previous && previous !== next && Date.now() - lastRecoveryAt > 60000) {
        archiveRecoverySnapshot(previous, previousProject); lastRecoveryAt = Date.now();
      }
      localStorage.setItem(STORAGE_KEY, next); mirrored = true; mirrorSavedAt = Date.now();
    } catch (error) { console.warn('Could not update the browser recovery copy', error); }
    indexActiveProject();
    saveGalleryProject(false, next).then(() => {
      if (sequence === projectSaveSequence) $('#saveState').lastChild.textContent = ' Saved on this device';
    }).catch(error => {
      console.warn('Could not save this project', error);
      if (sequence === projectSaveSequence) $('#saveState').lastChild.textContent = mirrored ? ' Recovery copy saved · gallery unavailable' : ' Storage unavailable · export a copy';
    });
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
      state.links = parseGeometryLinks(data.links);
      if (['square', 'iso', 'dot'].includes(data.gridType)) state.gridType = data.gridType;
      state.lineSnapMode = ['vertices', 'grid', 'off'].includes(data.lineSnapMode) ? data.lineSnapMode : 'vertices';
      state.sides = Number.isInteger(data.sides) && data.sides >= 3 && data.sides <= 24 ? data.sides : 6;
      state.gridValue = positiveNumber(data.gridValue, positiveNumber(data.gridSize, 1));
      state.gridUnit = data.gridValue ? safeUnit(data.gridUnit) : data.gridSize ? 'units' : 'in';
      state.units = safeUnit(data.measurementUnit, safeUnit(data.lastDimensionUnit, safeUnit(data.units, state.units)));
      if (data.dimensionMemory) state.dimensionMemory = data.dimensionMemory;
      if (Array.isArray(data.recentShapes)) state.recentShapes = data.recentShapes.slice(0, 8);
      if (Array.isArray(data.lassoGroups)) state.lassoGroups = data.lassoGroups;
      state.placedGroups = readPlacedGroups(data.placedGroups);
      if (data.lastDimensionMode) state.lastDimensionMode = { ...state.lastDimensionMode, ...data.lastDimensionMode };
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
      state.grid = data.grid !== false; state.gridSnap = data.gridSnap === true;
      state.snap = data.snap !== false; syncRulerLength();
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
    const unit = state.units;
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
  function readPlacedGroups(groups) {
    return Array.isArray(groups) ? groups.filter(group =>
      typeof group?.label === 'string' && Array.isArray(group.ids) &&
      group.ids.length > 0 && group.ids.every(id => typeof id === 'string')) : [];
  }
  function livePlacedGroups() {
    const ids = new Set(state.shapes.map(shape => shape.id));
    return state.placedGroups.flatMap(group => {
      const remaining = group.ids.filter(id => ids.has(id));
      return remaining.length ? [{ ...group, ids: remaining }] : [];
    });
  }
  function rememberPlacedGroup(shapes, label) {
    if (shapes.length < 2) return;
    const ids = new Set(shapes.map(shape => shape.id));
    const groups = livePlacedGroups();
    if (groups.some(group => group.ids.length === ids.size && group.ids.every(id => ids.has(id)))) return;
    state.placedGroups = [{ label: label || lassoGroupLabel(shapes).replace('Lasso group · ', ''), ids: [...ids] }, ...groups];
  }
  function placedGroupSelection(group, byId = new Map(state.shapes.map((shape, index) => [shape.id, index]))) {
    return [...new Set(group.ids)].map(id => byId.get(id)).filter(index => index !== undefined);
  }
  function selectRecalledGroup(index) {
    const group = state.placedGroups[index];
    if (!group) return;
    const indices = placedGroupSelection(group);
    if (!indices.length || indices.some(i => !isCopyable(state.shapes[i]))) { renderRecall(); return; }
    setTool('lasso', { redraw: false });
    state.selected = -1;
    state.multiSelected = indices;
    state.copyPanelOpen = false;
    $('#recallPopover').hidden = true;
    canvasNotice = 'Group selected · choose Erase or drag to move';
    draw();
  }
  function renderRecall() {
    const list = $('#recallList'), empty = $('#recallEmpty');
    if (!list || !empty) return;
    const groups = state.lassoGroups.map((shape, index) => `<button class="recall-item recall-group" type="button" data-recall-kind="group" data-recall-index="${index}"><i>⌖</i><span><b>${escapeHTML(shapeDescription(shape))}</b><small>Paste this complete lasso selection</small></span></button>`).join('');
    const shapes = state.recentShapes.map((shape, index) => `<button class="recall-item" type="button" data-recall-kind="shape" data-recall-index="${index}"><i>${shape.type === 'circle' ? '○' : shape.type === 'line' ? '╱' : shape.type === 'triangle' ? '△' : shape.type === 'rectangle' ? '▭' : '◇'}</i><span>${escapeHTML(shapeDescription(shape))}</span></button>`).join('');
    const byId = new Map(state.shapes.map((shape, index) => [shape.id, index]));
    const placements = state.placedGroups.map((group, index) => {
      const indices = placedGroupSelection(group, byId);
      if (!indices.length) return '';
      const available = indices.every(i => isCopyable(state.shapes[i]));
      const detail = available ? `${indices.length} parts · select to move or erase` : 'Some parts are hidden or locked';
      return `<button class="recall-item recall-placement" type="button" data-recall-placement="${index}" ${available ? '' : 'disabled'}><i aria-hidden="true">⌖</i><span><b>Group ${state.placedGroups.length - index} · ${escapeHTML(group.label)}</b><small>${detail}</small></span></button>`;
    }).join('');
    empty.hidden = Boolean(placements || groups || shapes);
    list.innerHTML = (placements ? `<h3>On this canvas</h3>${placements}` : '') +
      (groups || shapes ? `<h3>Place a copy</h3>${groups}${shapes}` : '');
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
  function pickShapeEdge(shape, point) {
    if (!shape || shape.arcDirection || !['polygon', 'triangle', 'rectangle', 'path'].includes(shape.type)) return null;
    let closest = null, limit = 12 / state.zoom;
    shapeSegments(shape).forEach(({ a, b }, segmentIndex) => {
      const distance = segmentDistance(point, a, b);
      if (distance <= limit) { closest = { shape, segmentIndex }; limit = distance; }
    });
    return closest;
  }
  function hitTest(point, candidates = null) {
    let best = -1, interior = -1, score = 12 / state.zoom;
    state.shapes.forEach((shape, index) => {
      if (!isCopyable(shape)) return;
      let distance = Infinity, inside = false;
      if (shape.type === 'circle') {
        const radial = dist(point, shape.c);
        distance = Math.abs(radial - shape.r);
        inside = radial <= shape.r;
      } else if (shape.arcDirection && SectionGeometry.arc(shape)) {
        distance = SectionGeometry.nearest(SectionGeometry.arc(shape), point).distance;
      } else if (shape.type === 'image' || shape.type === 'fill') {
        const local = rotatedPoint(point, shape.c, -(shape.rotation || 0));
        inside = Math.abs(local.x - shape.c.x) <= shape.w / 2 && Math.abs(local.y - shape.c.y) <= shape.h / 2;
      } else {
        const segments = shapeSegments(shape);
        let crossings = 0;
        for (const { a, b } of segments) {
          distance = Math.min(distance, segmentDistance(point, a, b));
          if ((a.y > point.y) !== (b.y > point.y) && point.x < a.x + (point.y - a.y) * (b.x - a.x) / (b.y - a.y)) crossings++;
        }
        inside = ['polygon', 'rectangle', 'triangle'].includes(shape.type) && crossings % 2 === 1;
      }
      if (inside && (index === state.selected || ['eraser','lasso'].includes(state.tool) || ['image','fill'].includes(shape.type))) interior = index;
      if (candidates && distance <= 12 / state.zoom) candidates.push({index,distance});
      if (distance <= score) { best = index; score = distance; }
    });
    return best >= 0 ? best : interior;
  }
  function nearestSegment(point) {
    let best = null, bestDistance = 14 / state.zoom;
    state.shapes.forEach((shape, index) => {
      const layer = layerForShape(shape); if (!layer?.visible || layer.locked || shape.type === 'image' || shape.type === 'fill') return;
      const arc = SectionGeometry.arc(shape);
      if (arc) {
        const { t, distance } = SectionGeometry.nearest(arc, point);
        if (distance < bestDistance) {
          const half = Math.min(.45, Math.max(.13, 18 / Math.max(arc.r, 1)) / Math.abs(arc.sweep));
          const interval = arc.loop
            ? [((t - half) % 1 + 1) % 1, ((t - half) % 1 + 1) % 1 + 2 * half]
            : [Math.max(0, t - half), Math.min(1, t + half)];
          bestDistance = distance;
          best = { index, segmentIndex: 0, arc, interval };
        }
        return;
      }
      shapeSegments(shape).forEach((segment, segmentIndex) => {
        const distance = segmentDistance(point, segment.a, segment.b);
        if (distance < bestDistance) { bestDistance = distance; best = { index, segmentIndex, segment }; }
      });
    });
    return best;
  }
  function eraseTarget(point) {
    if (state.tool === 'segment-eraser') return nearestSegment(point);
    const index = hitTest(point);
    return index < 0 ? null : { index };
  }
  function commitErase(target) {
    if (!target) return;
    if (target.segmentIndex !== undefined) { eraseShapeSegment(target); return; }
    snapshot();
    state.shapes.splice(target.index, 1);
    if (state.selected === target.index) state.selected = -1;
    else if (state.selected > target.index) state.selected--;
    state.eraseHover = -1;
    scheduleSave(); draw();
  }
  function clearErasePreview() {
    pendingErase = null;
    highlightedEraseShape = null;
    state.eraseHover = -1;
    state.segmentEraseHover = null;
  }
  function cancelErasePreview() {
    if (pendingErase || highlightedEraseShape) { clearErasePreview(); draw(); }
  }
  function eraseDrifted(event) {
    return Math.hypot(event.clientX - pendingErase.x, event.clientY - pendingErase.y) > 12;
  }
  function finishErase(event) {
    const { target, shape } = pendingErase;
    const release = event.type === 'pointerup' && !eraseDrifted(event)
      ? eraseTarget(screenToWorld(event.clientX, event.clientY)) : null;
    const confirmed = highlightedEraseShape === shape;
    clearErasePreview();
    const sameTarget = release && state.shapes[release.index] === shape &&
      release.index === target.index && release.segmentIndex === target.segmentIndex;
    if (sameTarget && (state.tool === 'segment-eraser' || confirmed)) {
      commitErase(target);
      return;
    }
    if (sameTarget && state.tool === 'eraser') {
      highlightedEraseShape = shape;
      state.eraseHover = release.index;
    }
    draw();
  }
  function drawSegmentEraseHover() {
    const hover = state.segmentEraseHover; if (!hover || state.exporting) return;
    const shape = state.shapes[hover.index]; if (!shape) return;
    ctx.save(); ctx.strokeStyle = '#ffb17f'; ctx.lineWidth = 4 / state.zoom; ctx.shadowColor = '#ff8e76'; ctx.shadowBlur = 12 / state.zoom; ctx.lineCap = 'round';
    ctx.beginPath();
    if (hover.arc) {
      const { arc, interval: [a, b] } = hover;
      ctx.arc(arc.c.x, arc.c.y, arc.r, arc.start + a * arc.sweep, arc.start + b * arc.sweep, arc.sweep < 0);
    }
    else if (hover.segment) { ctx.moveTo(hover.segment.a.x, hover.segment.a.y); ctx.lineTo(hover.segment.b.x, hover.segment.b.y); }
    ctx.stroke(); ctx.restore();
  }
  function eraseShapeSegment(hover) {
    if (!hover) return; const shape = state.shapes[hover.index]; if (!shape) return;
    snapshot(); const replacements = [], common = { color: shape.color, width: shape.width, layerId: shape.layerId };
    if (hover.arc) {
      for (const [a, b] of SectionGeometry.complement([hover.interval], hover.arc.loop)) {
        replacements.push(SectionGeometry.piece(hover.arc, a, b, shape));
      }
      state.links = state.links.filter(link => ![link.target, ...linkSources(link)].includes(shape.id));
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
    state.placedGroups = state.placedGroups.map(group => group.ids.includes(shape.id) ?
      { ...group, ids: group.ids.flatMap(id => id === shape.id ? replacements.map(item => item.id) : [id]) } : group);
    state.shapes.splice(hover.index, 1, ...replacements); state.selected = -1; state.multiSelected = []; state.segmentEraseHover = null;
    scheduleSave(); draw();
  }

  function addLayer(name, { redraw = true } = {}) {
    const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    state.layers.push({ id, name: name || `Geometry ${state.layers.length + 1}`, visible: true, locked: false }); state.activeLayerId = id;
    if (redraw) { renderLayers(); scheduleSave(); draw(); }
    return state.layers.at(-1);
  }
  function ensureWritableLayer() { return activeLayer()?.locked ? addLayer() : activeLayer(); }
  function renderLayers() {
    const list = $('#layerList');
    $('#activeGuideLayer').checked = activeLayer()?.guide === true;
    $('#fabricationRole').value = fabricationRole(activeLayer()) === 'artwork' ? '' : fabricationRole(activeLayer());
    $('#editCymaticsLayer').hidden = !activeLayer()?.cymatica || Boolean(activeLayer()?.cymatica?.geometrySnapshot);
    list.innerHTML = state.layers.map(layer => `
      <div class="layer-row ${layer.id === state.activeLayerId ? 'active' : ''}" data-layer-id="${layer.id}">
        <button class="visibility ${layer.visible ? 'on' : ''}" data-action="visibility" aria-label="${layer.visible ? 'Hide' : 'Show'} ${layer.name}">${layer.visible ? '◉' : '○'}</button>
        <button class="lock ${layer.locked ? 'locked' : ''}" data-action="lock" aria-label="${layer.locked ? 'Unlock' : 'Lock'} ${layer.name}">${layer.locked ? '◆' : '◇'}</button>
        <input value="${escapeHTML(layer.name)}" aria-label="Layer name" />
        <button class="remove-layer" data-action="remove" aria-label="Remove ${layer.name}">×</button>
      </div>`).join('');
    const activeRow = list.querySelector('.active');
    if (activeRow && list.scrollHeight > list.clientHeight) {
      const viewport = list.getBoundingClientRect();
      const row = activeRow.getBoundingClientRect();
      if (row.top < viewport.top) list.scrollTop += row.top - viewport.top;
      else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom;
    }
  }

  function showDimensionPopover(isTouch) {
    if (!exactTools.includes(state.tool)) return;
    const popover = $('#dimensionPopover'), mode = $('#dimensionMode'), isRectangle = state.tool === 'rectangle', isTriangle = state.tool === 'triangle';
    const names = { line: 'line', circle: 'circle', triangle: 'triangle', square: 'square', rectangle: 'rectangle', polygon: 'polygon' };
    $('#dimensionTitle').textContent = `Exact ${names[state.tool]}`;
    $('#dimensionHint').textContent = state.tool === 'circle'
      ? (isTouch ? 'Lift to set the center. Enter a size or tap the edge.' : 'Aim at the edge, or enter a size.')
      : 'Aim at the endpoint, or enter a size.';
    mode.innerHTML = state.tool === 'line' ? '<option value="length">Length</option>' : isRectangle ? '<option value="size">W × H</option>' : isTriangle ? '<option value="angles">Base + °</option>' : state.tool === 'circle'
      ? '<option value="radius">Radius</option><option value="diameter">Diameter</option>'
      : '<option value="radius">Center to corner</option><option value="diameter">Full span</option>';
    const defaultMode = state.tool === 'line' ? 'length' : isRectangle ? 'size' : isTriangle ? 'angles' : 'radius';
    const rememberedMode = state.lastDimensionMode[state.tool];
    mode.value = [...mode.options].some(option => option.value === rememberedMode) ? rememberedMode : defaultMode;
    $('#dimensionUnit').value = state.units;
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
    if (unit !== state.units) setMeasurementUnit(unit);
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
    $('#dimensionHint').textContent = 'Choose Place exact to use this size.';
    draw();
  }
  function commitCircle(radius) {
    commit({ type: 'circle', c: state.draft.a, r: radius, color: state.stroke, width: state.strokeWidth });
  }
  function circleTouchPoint(raw, excludeCenter = true) {
    const guided = practiceAim(raw);
    if (guided) return guided;
    if (snapsBypassed()) return { ...raw, snapped:false };
    const anchor = excludeCenter ? state.draft?.a : null;
    const geometry = snapToGeometryAnchor(raw, -1, 10);
    if (anchor && state.draft.measured) {
      const radius = exactCircleRadius();
      if (radius > 0) {
        if (geometry && Math.abs(dist(anchor, geometry) - radius) <= radius * 1e-7) return geometry;
        const offset = polar(radius, Math.atan2(raw.y - anchor.y, raw.x - anchor.x), anchor);
        return { ...offset, exactSize: true };
      }
    }
    if (geometry && (!anchor || dist(anchor, geometry) > .00001)) return geometry;
    return snapToGrid(raw);
  }
  function applyExactDimension() {
    if (!state.draft || !exactTools.includes(state.tool)) return;
    const displayValue = Number($('#dimensionValue').value); if (!(displayValue > 0)) return;
    ensureWritableLayer();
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

  function setTool(tool, { redraw = true } = {}) {
    cancelGroupMoveFrame();
    if (angleCheck) clearAngleAim();
    angleCheck = null;
    if (tool !== 'paste') pasteMoveIndex = -1;
    canvasNotice='';
    overlaps=[]; overlapPoint=null; linkHighlight=[]; nodeModeId=null; nodeDrag=null;
    if (!['select','lasso','pan'].includes(tool)) isolatedIds=null;
    partSelection = null; regionPreview=[]; sections=[]; sectionPlacement=null; sectionMessage='';
    clearErasePreview();
    pasteAnchorCache = stationaryGroupCache = null;
    recentSnapChoice = snapChoice = null;
    linePointer = null;
    pasteAim = null;
    touchDraftStarted = false;
    shapeRotation = null;
    touchPlacementCandidate = null; touchLens = null;
    state.repeatMode = false; state.repeatSourceId = null; state.repeatGhost = null; state.phaseConflict = false;
    pickingReference = false;
    placementControlsHidden = false;
    state.tool = tool; state.draft = null; state.multiDrag = null; state.snapTargets = []; state.eraseHover = -1; state.segmentEraseHover = null; state.copyPickHover = -1; state.lassoStart = null; state.lassoCurrent = null; state.pasteGhosts = []; state.pasteCount = 0; state.pasteExcludedIndices = new Set(); state.pasteLastRaw = null; state.pasteShapes = []; state.pastePattern = null; state.multiSelected = []; hideDimensionPopover();
    $$('.tool[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === tool));
    $('#copyToolBtn').classList.remove('active');
    $('#polygonPicker').open = tool === 'polygon';
    $('#toolBadge').textContent = tool[0].toUpperCase() + tool.slice(1); $('#sidesField').classList.toggle('visible', tool === 'polygon');
    $('#revealOptions').hidden = tool !== 'reveal';
    if (tool === 'reveal') setRevealStatus('Choose a color, then tap inside any fully enclosed petal, lens, or geometric region.');
    canvas.style.cursor = tool === 'pan' ? 'grab' : tool === 'select' ? 'default' : 'crosshair';
    if (practiceSession) renderLessonCoach();
    if (redraw) draw();
  }
  function pointerDown(event) {
    cancelGroupMoveFrame();
    if (pickingReference && state.tool === 'paste') {
      event.preventDefault();
      const raw = screenToWorld(event.clientX,event.clientY);
      const offset = {x:shapeAnchor(state.pasteGhosts[0]).x-shapeAnchor(state.pasteShapes[0]).x,y:shapeAnchor(state.pasteGhosts[0]).y-shapeAnchor(state.pasteShapes[0]).y};
      const local = {x:raw.x-offset.x,y:raw.y-offset.y};
      const candidates = groupAnchors(state.pasteShapes,true).sort((a,b)=>dist(a,local)-dist(b,local));
      placementReference = candidates[0] && dist(candidates[0],local)*state.zoom<24 ? {x:candidates[0].x,y:candidates[0].y} : local;
      referenceBase = rotatedPoint(placementReference,boundsCenter(shapeGroupBounds(pasteBaseShapes)),-pasteAngle*Math.PI/180);
      if (pasteFlipped) referenceBase.y=2*boundsCenter(shapeGroupBounds(pasteBaseShapes)).y-referenceBase.y;
      pickingReference = false;
      updatePasteGhost(raw); draw(); return;
    }
    if (projectBusy || (pencilMode && event.pointerType === 'pen' && touchPointers.size)) return;
    if (shapeEdit && !state.spaceDown) closeShapeEdit();
    canvas.setPointerCapture(event.pointerId); const raw = screenToWorld(event.clientX, event.clientY);
    canvasNotice=''; lastCanvasPoint=raw;
    if (!state.repeatMode && state.tool !== 'paste') state.snapTargets = [];
    if (event.pointerType === 'touch') {
      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touchPointers.size > 2) { touchUndoGesture = null; return; }
      if (touchPointers.size === 2) {
        touchPlacementCandidate = null; touchLens = null;
        recentSnapChoice = snapChoice = null;
        const points = [...touchPointers.values()];
        touchUndoGesture = touchUndo && !angleCheck ? { start:performance.now(), points:new Map(touchPointers), moved:false } : null;
        navigationFinger = null; nodeDrag=null;
        const midpoint = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
        pinchGesture = { distance: Math.max(24, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y)), midpoint };
        if (touchDraftStarted) { state.draft = null; hideDimensionPopover(); touchDraftStarted = false; }
        if (shapeRotation?.moved || state.rulerDrag) scheduleSave();
        shapeRotation = null; state.rulerDrag = null; state.multiDrag = null; state.lassoStart = null; state.lassoCurrent = null;
        state.dragging = false; state.snapTargets = [];
        if (zoomAnimation) cancelAnimationFrame(zoomAnimation); zoomAnimation = 0; zoomTarget = state.zoom;
        draw(); return;
      }
    }
    if (pencilMode && event.pointerType === 'touch') {
      navigationFinger = { id:event.pointerId, x:event.clientX, y:event.clientY, pan:{...state.pan} };
      return;
    }
    if (event.pointerType === 'touch') {
      if (sectionPlacement?.mode !== 'move') recentSnapChoice = snapChoice = null;
      if (state.repeatMode || ['paste', 'line', 'circle', 'triangle', 'square', 'rectangle', 'polygon', 'measure'].includes(state.tool)) {
        updateTouchLens(event.clientX, event.clientY);
      }
    }
    if (!state.repeatMode && state.tool !== 'paste' && sectionPlacement?.mode !== 'move') {
      state.hover = event.pointerType === 'touch' && state.tool === 'circle' ? circleTouchPoint(raw) : drawingPoint(raw);
    }
    if (angleCheck && !state.spaceDown) {
      if (event.button !== 0 || editContacts.size > 1 || pinchGesture || angleCheck.pointer !== null) {
        clearAngleAim();
      } else {
        angleCheck.pointer = event.pointerId;
        angleCheck.choosing = false;
        angleCheck.message = '';
      }
      draw();
      return;
    }
    if (state.spaceDown || state.tool === 'pan') { state.dragging = true; state.dragOrigin = { client: { x: event.clientX, y: event.clientY }, pan: { ...state.pan } }; canvas.style.cursor = 'grabbing'; return; }
    if (nodeModeId) {
      const shape = state.shapes.find(s=>s.id===nodeModeId && isCopyable(s));
      const hit = nodePoints(shape).map(n=>({...n,distance:dist(n.point,raw)})).sort((a,b)=>a.distance-b.distance)[0];
      if (hit?.distance<=15/state.zoom && !nodeIsLinked(shape,hit.key)) {
        nodeDrag={id:shape.id, original:shape, key:hit.key, pointer:event.pointerId, start:raw, preview:shape};
      }
      return;
    }
    if (state.tool === 'region') {
      if (event.pointerType === 'touch') touchPlacementCandidate={mode:'region',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY};
      else selectRegion(raw);
      return;
    }
    if (state.tool==='section') {
      if (event.pointerType === 'touch') {
        touchPlacementCandidate = { mode: 'section', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
        if (sectionPlacement?.mode === 'move') { aimSectionPlacement(raw); draw(); }
      }
      else sectionTap(raw);
      return;
    }
    if (partSelection?.picking) {
      if (event.pointerType === 'touch') touchPlacementCandidate = { mode: 'parts', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
      else pickAt(raw);
      return;
    }
    if (state.tool === 'reveal') {
      if (event.pointerType === 'touch') touchPlacementCandidate = { pointerId: event.pointerId, mode: 'reveal', startX: event.clientX, startY: event.clientY, moved: false };
      else createRevealFill(event.clientX, event.clientY);
      return;
    }
    if (state.repeatMode) {
      updateRepeatGhost(raw);
      if (event.pointerType === 'touch') {
        touchPlacementCandidate = { pointerId: event.pointerId, mode: 'repeat', startX: event.clientX, startY: event.clientY, moved: false };
        draw();
      } else placeRepeatCopy();
      return;
    }
    if (state.tool === 'paste') {
      if (event.pointerType === 'touch') {
        updatePasteGhost(raw);
        touchPlacementCandidate = { pointerId: event.pointerId, mode: 'paste', startX: event.clientX, startY: event.clientY, moved: false };
        draw();
      } else placeClipboard(raw);
      return;
    }
    const guidedStep = practiceSession?.guides && currentPracticeStep();
    if (guidedStep && state.tool === guidedStep.type) {
      if (event.pointerType === 'touch') {
        touchPlacementCandidate = { mode: 'lesson', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
        draw();
      } else placeLessonPoint(raw);
      return;
    }
    const rulerHit = hitRuler(raw);
    if (rulerHit && (!['line', 'measure'].includes(state.tool) || rulerHit === 'rotate')) {
      touchLens = null;
      state.rulerDrag = { mode: rulerHit, start: raw, c: { ...state.ruler.c }, startAngle: state.ruler.angle, pointerAngle: Math.atan2(raw.y - state.ruler.c.y, raw.x - state.ruler.c.x) };
      canvas.style.cursor = 'grabbing'; return;
    }
    const grip = selectedRotationGrip();
    if (grip && dist(raw, grip) <= 20 / state.zoom) {
      const shape = state.shapes[state.selected], center = rotationPivot(shape);
      shapeRotation = { id: event.pointerId, index: state.selected, shape, center, arm: grip.arm,
        angle: pointerAngle(raw, center), moved: false };
      state.multiDrag = null; state.snapTargets = []; canvas.style.cursor = 'grabbing'; return;
    }
    if (state.tool === 'lasso' || (state.tool === 'select' && state.multiSelected.length)) {
      const indices = state.multiSelected.filter(index => isCopyable(state.shapes[index]));
      const bounds = selectionBounds(indices);
      if (bounds && raw.x >= bounds.left && raw.x <= bounds.right && raw.y >= bounds.top && raw.y <= bounds.bottom) {
        if (partSelection && state.links.some(outsidePartLink)) return;
        state.snapTargets = [];
        state.multiDrag = { pointerId: event.pointerId, start: raw, indices, excluded: new Set(indices), originals: indices.map(index => state.shapes[index]), moved: false };
        if (event.pointerType === 'touch') updateTouchLens(event.clientX, event.clientY);
        canvas.style.cursor = 'move';
      } else {
        partSelection = null;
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
    if (state.tool === 'eraser' || state.tool === 'segment-eraser') {
      const target = eraseTarget(raw);
      if (event.pointerType === 'mouse') {
        if (!editContacts.size) {
          if (state.tool === 'eraser') cancelErasePreview();
          commitErase(target);
        }
      } else if (editContacts.size === 1 && !pinchGesture && target) {
        pendingErase = { pointerId: event.pointerId, x: event.clientX, y: event.clientY,
          target, shape: state.shapes[target.index] };
        state.eraseHover = state.tool === 'eraser' ? target.index : -1;
        state.segmentEraseHover = state.tool === 'segment-eraser' ? target : null;
        draw();
      } else if (state.tool === 'eraser' && !target) {
        cancelErasePreview();
      }
      return;
    }
    if (state.tool === 'select') {
      const candidates = [];
      state.selected = hitTest(raw,candidates);
      overlaps = candidates.sort((a,b)=>a.distance-b.distance || b.index-a.index)
        .map(item=>state.shapes[item.index].id);
      overlapPoint = raw;
      linkHighlight = [];
      tappedEdge = pickShapeEdge(state.shapes[state.selected], raw);
      if (state.selected >= 0) {
        state.copyPanelOpen = true;
        rememberCopySource(state.shapes[state.selected]);
        state.multiDrag = { single: true, pointerId: event.pointerId, start: raw, indices: [state.selected],
          excluded: new Set([state.selected]), originals: [state.shapes[state.selected]], moved: false };
        canvas.style.cursor = 'move';
      } else {
        state.multiDrag = null; state.copyPanelOpen = false;
        state.lassoStart = raw; state.lassoCurrent = raw;
      }
      draw(); return;
    }
    const starting = !state.draft, isTouch = event.pointerType === 'touch';
    if (!isTouch) ensureWritableLayer();
    if (isTouch && state.tool !== 'circle') {
      touchPlacementCandidate = { pointerId: event.pointerId, mode: 'draw', startX: event.clientX, startY: event.clientY, starting, draft: state.draft };
      draw();
      return;
    }
    if (starting) {
      if (!isTouch) recentSnapChoice = snapChoice = null;
      touchDraftStarted = isTouch;
      state.draft = { a: { x: state.hover.x, y: state.hover.y } };
      if (!practiceSession?.guides || currentPracticeStep()?.type !== state.tool) showDimensionPopover(isTouch);
    }
    if (isTouch && state.tool === 'circle') {
      touchPlacementCandidate = { pointerId: event.pointerId, mode: 'circle', startX: event.clientX, startY: event.clientY, starting, draft: state.draft, moved: false };
      draw(); return;
    }
    if (starting) { draw(); return; }
    commitDraftPoint();
  }
  function commitDraftPoint() {
    if (state.tool === 'circle' && state.draft.measured) return;
    const a = state.draft.a, b = { x: state.hover.x, y: state.hover.y };
    if (dist(a, b) < (state.tool === 'line' ? .00001 : 1)) return;
    if (state.tool === 'line') commit({ type: 'line', a, b, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'circle') commitCircle(dist(a, b));
    if (state.tool === 'polygon') commit({ type: 'polygon', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.sides, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'triangle' || state.tool === 'square') commit({ type: 'polygon', name: state.tool === 'triangle' ? 'Triangle' : 'Square', c: a, r: dist(a, b), angle: Math.atan2(b.y - a.y, b.x - a.x), sides: state.tool === 'triangle' ? 3 : 4, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'rectangle') commit({ type: 'rectangle', name: 'Rectangle', a, b, color: state.stroke, width: state.strokeWidth });
    if (state.tool === 'measure') commit({ type: 'measure', a, b, color: state.stroke, width: 1 });
  }
  let groupMoveFrame = 0, queuedGroupMove;
  function cancelGroupMoveFrame() {
    if (groupMoveFrame) cancelAnimationFrame(groupMoveFrame);
    groupMoveFrame = 0;
    queuedGroupMove = null;
  }
  function queuePointerMove(event) {
    if (motion && event.pointerType === 'touch' && !pinchGesture && !navigationFinger) {
      // Move the cached raster immediately. Snap solving uses the latest sample
      // on the next frame, independently of this inexpensive transform.
      lastMotionInput = performance.now();
      clearTimeout(settleTimer);
      const raw=screenToWorld(event.clientX,event.clientY);
      const offset=motion.group ? motion.group.start :
        motion.mode==='repeat'||placementReference ? motion.center : {x:0,y:0};
      positionPreview({x:motion.center.x+raw.x-offset.x,y:motion.center.y+raw.y-offset.y});
    }

    const placement = state.multiDrag || state.tool === 'paste' || touchPlacementCandidate?.mode === 'repeat';
    if (!placement || pinchGesture || navigationFinger || state.dragging) { pointerMove(event); return; }
    queuedGroupMove = event;
    if (!groupMoveFrame) groupMoveFrame = requestAnimationFrame(() => {
      const latest = queuedGroupMove;
      cancelGroupMoveFrame();
      pointerMove(latest);
    });
  }
  function pointerMove(event) {
    lastCanvasPoint=screenToWorld(event.clientX,event.clientY);
    if (event.pointerType === 'touch' && touchPointers.has(event.pointerId)) {
      touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const start = touchUndoGesture?.points.get(event.pointerId);
      if (start && Math.hypot(event.clientX-start.x,event.clientY-start.y)>7) touchUndoGesture.moved=true;
      if (navigationFinger?.id === event.pointerId) {
        state.pan = { x:navigationFinger.pan.x+event.clientX-navigationFinger.x,
          y:navigationFinger.pan.y+event.clientY-navigationFinger.y };
        draw(); return;
      }
      if (pinchGesture && touchPointers.size < 2) return;
      if (pinchGesture) {
        const points = [...touchPointers.values()].slice(0, 2), midpoint = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
        const distance = Math.max(24, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y));
        const factor = Math.max(.8, Math.min(1.25, distance / pinchGesture.distance));
        if (!touchUndoGesture || touchUndoGesture.moved) updateZoomAt(factor, pinchGesture.midpoint, midpoint);
        pinchGesture = { distance, midpoint };
        if (!pinchFrame) pinchFrame = requestAnimationFrame(() => { pinchFrame = 0; draw(); });
        return;
      }
      if (touchPlacementCandidate?.pointerId === event.pointerId) {
        if (Math.hypot(event.clientX - touchPlacementCandidate.startX, event.clientY - touchPlacementCandidate.startY) > 12) touchPlacementCandidate.moved = true;
        const candidate = touchPlacementCandidate;
        if (candidate.mode==='section') {
          if (sectionPlacement) { aimSectionPlacement(lastCanvasPoint); draw(); }
          return;
        }
        if (['reveal','parts','region'].includes(candidate.mode)) return;
        updateTouchLens(event.clientX, event.clientY);
        const raw = touchLens.raw;
        if (candidate.mode === 'draw' || candidate.mode === 'lesson') state.hover = drawingPoint(raw);
        else if (candidate.mode === 'circle') {
          if (candidate.draft !== state.draft || candidate.starting && !candidate.moved) return;
          state.hover = circleTouchPoint(raw);
        } else {
          state.hover = raw;
          if (touchPlacementCandidate.mode === 'repeat') updateRepeatGhost(raw); else updatePasteGhost(raw, true);
          paintMotion(true); return;
        }
        draw(); return;
      }
    }
    if (angleCheck && !state.dragging) {
      if (angleCheck.choosing || (angleCheck.pointer !== null && angleCheck.pointer !== event.pointerId)) return;
      if (event.pointerType === 'touch') {
        if (angleCheck.pointer !== event.pointerId) return;
        updateTouchLens(event.clientX, event.clientY);
      }
      state.hover = drawingPoint(lastCanvasPoint);
      draw();
      return;
    }
    if (nodeDrag?.pointer===event.pointerId) {
      const raw=screenToWorld(event.clientX,event.clientY);
      if (dist(raw,nodeDrag.start)>2/state.zoom) {
        const index=state.shapes.indexOf(nodeDrag.original);
        nodeDrag.preview=replaceNode(nodeDrag.original,nodeDrag.key,snapPoint(raw,index));
        draw();
      }
      return;
    }
    if (editContacts.size && (state.tool === 'eraser' || state.tool === 'segment-eraser') && !state.dragging && !state.rulerDrag && !shapeRotation) {
      if (pendingErase?.pointerId === event.pointerId && eraseDrifted(event)) cancelErasePreview();
      return;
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
      state.shapes[index] = rotatedShape(shape, delta, center); draw(); return;
    }
    if (state.dragging) { state.pan.x = state.dragOrigin.pan.x + event.clientX - state.dragOrigin.client.x; state.pan.y = state.dragOrigin.pan.y + event.clientY - state.dragOrigin.client.y; draw(); return; }
    if (state.tool==='section') {
      if (sectionPlacement) { aimSectionPlacement(lastCanvasPoint); draw(); }
      return;
    }
    if (state.rulerDrag) {
      const raw = screenToWorld(event.clientX, event.clientY);
      if (state.rulerDrag.mode === 'move') {
        state.ruler.c = { x: state.rulerDrag.c.x + raw.x - state.rulerDrag.start.x, y: state.rulerDrag.c.y + raw.y - state.rulerDrag.start.y };
        snapRulerPosition();
      } else {
        if (dist(raw, state.ruler.c) < 8 / state.zoom) return;
        let angle = state.rulerDrag.startAngle + dragAngle(raw, state.ruler.c, state.rulerDrag.pointerAngle, 0);
        if (event.shiftKey) angle = Math.round(angle / (Math.PI / 12)) * Math.PI / 12;
        const lock = event.shiftKey || !state.snap ? null : rulerAngleLock(angle);
        if (lock) angle = lock.angle;
        state.ruler.angle = Math.atan2(Math.sin(angle), Math.cos(angle));
        state.snapTargets = lock ? lock.points.map(point => ({ ...point, snapped: true, kind: 'edge angle' })) : [];
        updateRulerUI();
      }
      draw(); return;
    }
    if (state.repeatMode) {
      const raw = screenToWorld(event.clientX, event.clientY); state.hover = raw; updateRepeatGhost(raw);
      draw(); return;
    }
    if (state.tool === 'paste') {
      const raw = screenToWorld(event.clientX, event.clientY); state.hover = raw; updatePasteGhost(raw);
      draw(); return;
    }
    if (state.multiDrag) {
      if (event.pointerId !== state.multiDrag.pointerId) return;
      if (event.pointerType === 'touch') updateTouchLens(event.clientX, event.clientY);
      aimGroupDrag(lastCanvasPoint, true);
      if (state.multiDrag.moved) paintMotion(true);
      return;
    }
    if (state.lassoStart) { state.lassoCurrent = screenToWorld(event.clientX, event.clientY); draw(); return; }
    if (state.tool === 'copy-pick') {
      const raw = screenToWorld(event.clientX, event.clientY); state.copyPickHover = hitTest(raw); state.hover = raw;
      canvas.style.cursor = 'crosshair';
      draw(); return;
    }
    const raw = screenToWorld(event.clientX, event.clientY); state.hover = drawingPoint(raw);
    if (state.tool === 'select') {
      const grip = selectedRotationGrip();
      canvas.style.cursor = hitRuler(raw) || (grip && dist(raw, grip) <= 20 / state.zoom) ? 'grab' : 'default';
    }
    if (state.tool === 'eraser') {
      state.eraseHover = highlightedEraseShape ? state.shapes.indexOf(highlightedEraseShape) : hitTest(raw);
      draw();
    }
    if (state.tool === 'segment-eraser') { state.segmentEraseHover = nearestSegment(raw); draw(); }
    draw();
  }
  function aimGroupDrag(raw, interactive = false) {
    const group = state.multiDrag;
    const dx = raw.x - group.start.x, dy = raw.y - group.start.y;
    if (!group.moved && Math.hypot(dx, dy) <= 1 / state.zoom) return;
    canvasNotice = '';
    group.aim=raw;group.moved=true;
    if(interactive && !group.single && state.snap && !snapsBypassed() &&
        queueGroupSnap(group.originals,dx,dy,group.excluded,(x,y,matches,pieces)=>{
          group.preview=pieces||group.originals.map(shape=>translateShapeCoordinates({...shape},x,y));
          group.landing=boundsCenter(shapeGroupBounds(group.preview));
          state.snapTargets=matches;
        }))return;
    if (group.single) {
      const result = snapTranslatedShape(group.originals[0], dx, dy, group.indices[0]);
      group.preview = [result.shape];
      group.landing = shapeAnchor(result.shape);
      state.snapTargets = result.matches;
    } else {
      const result = snapShapeGroup(group.originals, dx, dy, group.excluded);
      group.preview = result.shapes;
      group.landing = boundsCenter(shapeGroupBounds(result.shapes));
      state.snapTargets = result.matches;
    }
    group.aim = raw;
    group.moved = true;
  }
  function pointerUp(event) {
    cancelGroupMoveFrame();
    if (angleCheck && angleCheck.pointer === event.pointerId) {
      touchPointers.delete(event.pointerId);
      if (event.type !== 'pointerup' || pinchGesture || editContacts.size) {
        clearAngleAim();
        draw();
        return;
      }
      angleCheck.pointer = null;
      touchLens = null;
      state.hover = drawingPoint(screenToWorld(event.clientX, event.clientY));
      // Give a single finger access to the existing chooser after lift.
      if (snapChoice?.candidates.length > 1 && !snapChoice.pinned && state.hover.snapped &&
          dist(snapChoice.selected.target, state.hover) < .1 / state.zoom) {
        angleCheck.choosing = true;
        draw();
      } else pickAnglePoint(state.hover);
      return;
    }
    // Resolve the release sample even when it beats the scheduled preview frame.
    const group = state.multiDrag;
    if (group && group.pointerId !== event.pointerId) return;
    if (group && event.type === 'pointerup') {
      aimGroupDrag(screenToWorld(event.clientX, event.clientY));
      if (group.moved) {
        snapshot();
        group.indices.forEach((index, i) => { state.shapes[index] = group.preview[i]; });
        scheduleSave();
      }
    }
    if (nodeDrag?.pointer===event.pointerId) {
      touchPointers.delete(event.pointerId);
      const {original,preview}=nodeDrag, index=state.shapes.indexOf(original);
      nodeDrag=null;
      if (event.type==='pointerup' && index>=0 && preview!==original && isCopyable(original)) {
        snapshot(); state.shapes[index]=preview; updateLinkedGeometry(); scheduleSave();
      }
      draw(); return;
    }
    if (pendingErase?.pointerId === event.pointerId) {
      touchPointers.delete(event.pointerId);
      finishErase(event);
      return;
    }
    if (event?.pointerType === 'touch') {
      const finalAim = touchLens;
      touchLens = null;
      touchPointers.delete(event.pointerId);
      if (navigationFinger?.id === event.pointerId) { navigationFinger=null; scheduleSave(); return; }
      if (pinchGesture) {
        if (event.type === 'pointercancel') touchUndoGesture=null;
        if (!touchPointers.size) {
          const tap = touchUndoGesture && !touchUndoGesture.moved && performance.now()-touchUndoGesture.start<320;
          touchUndoGesture=null; pinchGesture=null;
          if (tap) undo();
          else if (!pinchFrame) draw();
        }
        touchPlacementCandidate = null;
        touchDraftStarted = false; canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'select' ? 'default' : 'crosshair';
        return;
      }
      if (touchPlacementCandidate?.pointerId === event.pointerId) {
        const candidate = touchPlacementCandidate; touchPlacementCandidate = null;
        if (candidate.mode === 'circle') {
          if (candidate.draft === state.draft) {
            if (event.type === 'pointercancel') {
              if (candidate.starting) { state.draft = null; hideDimensionPopover(); }
            } else if (!candidate.starting && !state.draft.measured) {
              // The first contact sets the center even if the finger slides.
              // Once the numeric draft is active, Place exact commits it.
              const raw = screenToWorld(event.clientX, event.clientY);
              state.hover = circleTouchPoint(raw);
              const radius = dist(state.draft.a, state.hover);
              if (radius * state.zoom >= 6) { ensureWritableLayer(); commitCircle(radius); }
            }
          }
        } else if (event.type !== 'pointercancel') {
          const raw = screenToWorld(event.clientX, event.clientY);
          if (candidate.mode === 'draw' && candidate.draft === state.draft) {
            if (!finalAim || finalAim.x !== event.clientX || finalAim.y !== event.clientY) state.hover = drawingPoint(raw);
            if (candidate.starting) {
              state.draft = { a: { x: state.hover.x, y: state.hover.y } };
              showDimensionPopover(true);
            } else {
              ensureWritableLayer();
              commitDraftPoint();
            }
          } else if (candidate.mode === 'lesson') {
            if (!state.draft && candidate.moved) {
              const start = screenToWorld(candidate.startX, candidate.startY);
              if (practiceAim(start)) placeLessonPoint(start);
            }
            placeLessonPoint(raw);
          } else if (candidate.mode === 'paste') placeClipboard(raw);
          else if (candidate.mode === 'repeat') { updateRepeatGhost(raw); placeRepeatCopy(); }
          else if (candidate.mode === 'region' && !candidate.moved &&
              Math.hypot(event.clientX-candidate.startX,event.clientY-candidate.startY)<=12) selectRegion(raw);
          else if (candidate.mode==='section' && state.tool==='section' &&
              (sectionPlacement || (!candidate.moved && Math.hypot(event.clientX-candidate.startX,event.clientY-candidate.startY)<=12))) sectionTap(raw);
          else if (candidate.mode === 'parts' && partSelection?.picking && !candidate.moved &&
              Math.hypot(event.clientX - candidate.startX, event.clientY - candidate.startY) <= 12) pickAt(raw);
          else if (!candidate.moved && candidate.mode === 'reveal') createRevealFill(event.clientX, event.clientY);
        }
        recentSnapChoice = snapChoice = null;
        touchDraftStarted = false; draw(); return;
      }
      recentSnapChoice = snapChoice = null;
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
    if (state.multiDrag) {
      canvas.style.cursor = state.multiDrag.single ? 'default' : 'crosshair';
      state.multiDrag = null; state.snapTargets = [];
      draw();
    }
    if (state.lassoStart && state.lassoCurrent) {
      const left = Math.min(state.lassoStart.x, state.lassoCurrent.x), right = Math.max(state.lassoStart.x, state.lassoCurrent.x), top = Math.min(state.lassoStart.y, state.lassoCurrent.y), bottom = Math.max(state.lassoStart.y, state.lassoCurrent.y);
      state.multiSelected = state.shapes.map((shape, index) => ({ index, center: boundsCenter(shapeBounds(shape)), shape })).filter(item => isCopyable(item.shape) && item.center.x >= left && item.center.x <= right && item.center.y >= top && item.center.y <= bottom).map(item => item.index);
      state.lassoStart = null; state.lassoCurrent = null; state.copyPanelOpen = false; draw();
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
    if (['letter', 'a4', 'square'].includes(preset)) setMeasurementUnit(state.canvasUnit);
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
  function formatDistance(value) {
    const converted = fromWorldUnits(value, state.units);
    return `${converted.toFixed(converted < 10 ? 2 : 1)} ${state.units}`;
  }
  function refreshMeasurementReadout() {
    if ($('#measureUnit').hidden !== Boolean(angleCheck)) {
      $('#measureDistance').setAttribute('aria-pressed', String(!angleCheck));
      $('#measureAngle').setAttribute('aria-pressed', String(!!angleCheck));
      $('#measureUnit').hidden = !!angleCheck;
      $('#cancelAngle').hidden = !angleCheck;
      $('#activeMeasureValue').setAttribute('aria-label', angleCheck ? 'Measured angle' : 'Measured distance');
      $('#activeMeasureValue').setAttribute('aria-live', angleCheck ? 'polite' : 'off');
    }
    const pair = state.tool === 'measure' && state.draft
      ? { a: state.draft.a, b: state.hover }
      : state.shapes.findLast(shape => shape.type === 'measure' && shapeIsVisible(shape));
    const distance = pair ? formatDistance(dist(pair.a, pair.b)) : '—';
    let detail = 'Place two points to measure';
    if (pair) {
      const dx = fromWorldUnits(Math.abs(pair.b.x - pair.a.x), state.units), dy = fromWorldUnits(Math.abs(pair.b.y - pair.a.y), state.units);
      const angle = Math.round(Math.atan2(pair.b.y - pair.a.y, pair.b.x - pair.a.x) * 180 / Math.PI);
      detail = `ΔX ${dx.toFixed(dx < 10 ? 2 : 1)} · ΔY ${dy.toFixed(dy < 10 ? 2 : 1)} ${state.units} · ${angle}°`;
    }
    const prompt = angleCheck?.choosing ? 'Choose a point, then tap Use target' :
      angleCheck && (angleCheck.message || angleSteps[angleCheck.points.length]);
    for (const [id, value] of [['#measureValue', distance], ['#activeMeasureValue', angleCheck ? angleValue() : distance],
      ['#measureDetail', detail], ['#activeMeasureDetail', prompt || detail]]) {
      const field = $(id);
      if (field.textContent !== value) field.textContent = value;
    }
  }
  function setMeasurementUnit(value) {
    const unit = safeUnit(value, state.units);
    state.units = unit;
    $('#measureUnit').value = unit;
    if (state.ruler.unit !== unit) {
      state.ruler.lengthValue = fromWorldUnits(state.ruler.length, unit);
      state.ruler.unit = unit;
    }
    updateRulerUI();
    refreshMeasurementReadout();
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
  function traceHandles(shape) {
    if (shape?.type === 'circle') {
      const side = shape.x + shape.radius <= traceSession.sourceWidth ? 1 : -1;
      return [{ x: shape.x, y: shape.y }, { x: shape.x + side * shape.radius, y: shape.y }];
    }
    if (shape?.type === 'line') return [shape.a, shape.b];
    return [];
  }
  function drawTracePreview(source, detections) {
    const preview = $('#tracePreview'), context = preview.getContext('2d'); preview.width = source.width; preview.height = source.height;
    context.fillStyle = '#09070d'; context.fillRect(0, 0, preview.width, preview.height); context.globalAlpha = Number($('#traceSourceOpacity').value) / 100; context.drawImage(source, 0, 0); context.globalAlpha = 1;
    context.lineCap = 'round'; context.lineJoin = 'round';
    detections.forEach(detection => {
      context.globalAlpha = detection.excluded ? .28 : 1;
      context.strokeStyle = detection.active ? '#c6adff' : detection.type === 'circle' ? '#9fffd7' : '#f6d58a';
      context.lineWidth = Math.max(detection.active ? 2.5 : 1.4, preview.width / 420);
      context.shadowColor = context.strokeStyle;
      context.shadowBlur = 7;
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
    for (const handle of traceHandles(detections.find(shape => shape.active))) {
      const radius = Math.max(4, preview.width / Math.max(1, preview.clientWidth) * 5);
      context.beginPath();
      context.arc(handle.x, handle.y, radius, 0, 2 * Math.PI);
      context.fillStyle = '#231737';
      context.fill();
      context.strokeStyle = '#e3d4ff';
      context.lineWidth = Math.max(1.5, radius / 3);
      context.stroke();
    }
  }
  function reviewedTrace() {
    const detections = traceSession.detections.flatMap((shape, index) => traceSession.excluded.has(index) ? [] : [{ ...shape, index }]);
    if (!$('#traceEqualRadii').checked) return detections;
    const circles = detections.filter(shape => shape.type === 'circle' && !traceSession.originalShapes.has(shape.index)).sort((a, b) => a.radius - b.radius);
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
    const overlay = [...excluded, ...detections.map(shape => ({ ...shape, active: !traceSession.pick && shape.index === traceSession.selectedShape }))];
    drawTracePreview(source, traceSession.pick === 'corners' ? [] : overlay);
    const active = detections.find(shape => shape.index === traceSession.selectedShape);
    const referenceMarks = active?.type === 'line' || active?.type === 'circle' ? active.referenceMarks ?? [] : [];
    const deviations = referenceMarks.map(point => active.type === 'circle'
      ? Math.abs(Math.hypot(point.x - active.x, point.y - active.y) - active.radius)
      : segmentDistance(point, active.a, active.b));
    const delta = $('#traceDeviation');
    delta.textContent = deviations.length
      ? `${deviations.length} marked points · Mean offset ${(deviations.reduce((sum, value) => sum + value, 0) / deviations.length).toFixed(2)} px · Max ${Math.max(...deviations).toFixed(2)} px`
      : 'Use manual marks to measure the outline’s distance from your reference.';
    if (active && !traceSession.pick && referenceMarks.length) {
      const pen = $('#tracePreview').getContext('2d');
      pen.fillStyle = '#fff0b2';
      for (const point of referenceMarks) {
        pen.beginPath(); pen.arc(point.x, point.y, Math.max(2, source.width / 240), 0, Math.PI * 2); pen.fill();
      }
    }
    $('#traceShapeEditor').hidden = Boolean(traceSession.pick) || traceSession.excluded.has(traceSession.selectedShape)
      || !traceHandles(traceSession.detections[traceSession.selectedShape]).length;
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
      $('#traceSummary').textContent = `${detections.length} of ${count} shapes included. Tap an outline to review it.`;
    }
    const distance = $('#traceKnownWidth');
    const unit = $('#traceKnownUnit').value;
    $('#traceScaleStatus').textContent = distance.valueAsNumber > 0
      ? `${traceSession.calibration.length === 2 ? 'Marked interval' : 'Image width'} = ${distance.valueAsNumber} ${unit}`
      : 'Using the reference image’s current size.';
    $('#traceAcceptBtn').disabled = !detections.length || Boolean(traceSession.pick) || !distance.validity.valid || $('#traceAnalyzeBtn').disabled;
  }
  function traceShapeName(shape, index) {
    return `${shape.type === 'circle' ? 'Circle' : shape.type === 'line' ? 'Line' : 'Outline'} ${index + 1}`;
  }
  function renderTraceShapeEditor() {
    const index = traceSession.selectedShape, shape = traceSession.detections[index];
    const fields = $('#traceShapeFields');
    fields.replaceChildren();
    if (!traceHandles(shape).length) return;
    const displayed = reviewedTrace().find(item => item.index === index) || shape;
    const values = shape.type === 'circle'
      ? [['Center X', 'x', displayed.x], ['Center Y', 'y', displayed.y], ['Radius', 'radius', displayed.radius]]
      : [['Start X', 'a.x', displayed.a.x], ['Start Y', 'a.y', displayed.a.y], ['End X', 'b.x', displayed.b.x], ['End Y', 'b.y', displayed.b.y]];
    $('#traceShapeTitle').textContent = `${traceShapeName(shape, index)} · image px`;
    $('#traceResetShape').disabled = !traceSession.originalShapes.has(index);
    for (const [label, key, value] of values) {
      const row = document.createElement('label'), input = document.createElement('input');
      input.type = 'number';
      input.step = 'any';
      input.required = true;
      input.value = Number(value.toFixed(3));
      if (key === 'radius') input.min = '0.1';
      input.onchange = () => {
        if (!input.reportValidity() || !Number.isFinite(input.valueAsNumber)) {
          input.value = Number(value.toFixed(3));
          return;
        }
        const [field, axis] = key.split('.');
        const current = reviewedTrace().find(item => item.index === index) || traceSession.detections[index];
        const next = axis ? { ...current, [field]: { ...current[field], [axis]: input.valueAsNumber } }
          : { ...current, [field]: input.valueAsNumber };
        if (next.type === 'line' && dist(next.a, next.b) < .1) {
          input.value = value;
          $('#traceStatus').textContent = 'Use two different endpoints for the line.';
          return;
        }
        adjustTraceShape(index, next);
        $('#traceResetShape').disabled = false;
        refreshTracePreview();
      };
      row.append(label, input);
      fields.append(row);
    }
  }
  function adjustTraceShape(index, next) {
    if (!traceSession.originalShapes.has(index)) traceSession.originalShapes.set(index, traceSession.detections[index]);
    traceSession.detections[index] = next;
  }
  function selectTraceShape(index) {
    traceSession.selectedShape = index;
    $('#traceReviewPanel').open = true;
    $$('#traceReview button').forEach((button, row) => button.setAttribute('aria-pressed', String(row === index)));
    renderTraceShapeEditor();
    refreshTracePreview();
  }
  function renderTraceReview() {
    const detections = traceSession.detections;
    $('#traceReview').replaceChildren(...detections.map((shape, index) => {
      const row = document.createElement('div');
      const checkbox = document.createElement('input'), button = document.createElement('button');
      checkbox.type = 'checkbox';
      const name = traceShapeName(shape, index);
      checkbox.setAttribute('aria-label', `Include ${name}`);
      checkbox.checked = !traceSession.excluded.has(index);
      checkbox.onchange = () => {
        if (checkbox.checked) traceSession.excluded.delete(index);
        else traceSession.excluded.add(index);
        refreshTracePreview();
      };
      button.type = 'button';
      button.textContent = name;
      button.setAttribute('aria-pressed', String(index === traceSession.selectedShape));
      button.onclick = () => selectTraceShape(index);
      row.append(checkbox, button);
      return row;
    }));
  }
  function finishTraceMarks(shape) {
    if (!shape) return;
    shape.referenceMarks = traceSession.manualMarks.map(point => ({ ...point }));
    traceSession.manual.push(shape);
    traceSession.detections.push(shape);
    traceSession.manualMarks = []; traceSession.pick = null;
    $('#traceStatus').textContent = 'Review the overlay';
    renderTraceReview();
    selectTraceShape(traceSession.detections.length - 1);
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
      traceSession = { ...traceSession, detections, sourceWidth: work.width, sourceHeight: work.height, previewImage: work, original, excluded: new Set(), selectedShape: -1, originalShapes: new Map(), run };
      $('#traceResetCorners').hidden = traceSession.corners.length !== 4;
      renderTraceReview();
      $('#traceSummary').textContent = detections.length ? '' : 'No shapes selected.';
      $('#traceStatus').textContent = detections.length ? 'Review the overlay' : 'No clear geometry found · adjust detection or add missing geometry';
    } catch (error) {
      traceSession.selectedShape = -1;
      traceSession.detections = [];
      $('#traceReview').replaceChildren();
      console.warn('Trace analysis failed', error); $('#traceStatus').textContent = traceSession.corners.length === 4 ? 'Check the corner order or reset page correction' : 'Could not analyze this image'; $('#traceSummary').innerHTML = '<b>No reconstruction created</b><small>Keep the reference or try another image.</small>';
    } finally { if (run === traceSession.run) { $('#traceAnalyzeBtn').disabled = false; refreshTracePreview(); } }
  }
  function openTraceStudio(index = state.selected) {
    const shape = state.shapes[index]; if (!shape || shape.type !== 'image') return;
    traceSession = { imageIndex: index, detections: [], sourceWidth: 0, sourceHeight: 0, previewImage: null, run: traceSession.run + 1, corners: [], calibration: [], manual: [], manualMarks: [], excluded: new Set(), selectedShape: -1, originalShapes: new Map(), pick: null };
    $('#traceReview').replaceChildren();
    $('#traceCancelMarks').hidden = true; $('#traceFinishOutline').hidden = true;
    $('#traceKnownWidth').value = '';
    $('#traceKnownUnit').value = state.units;
    $('#traceScalePanel').open = false;
    $('#traceAspect').value = '';
    $('#traceEqualRadii').checked = false;
    $('#traceSourceOpacity').value = 55;
    $('#traceShapeEditor').hidden = true;
    $('#traceReviewPanel').open = true;
    $('#traceResetCorners').hidden = true;
    $('#traceStudio').hidden = false; $('#traceSummary').innerHTML = '<b>Reading the sketch…</b><small>The original remains untouched on its reference layer.</small>'; $('#traceStatus').textContent = 'Preparing image…';
    analyzeTrace();
  }
  function closeTraceStudio() { traceSession.run++; $('#traceStudio').hidden = true; }
  function acceptTraceReconstruction() {
    const imageShape = state.shapes[traceSession.imageIndex], detections = reviewedTrace();
    if (!imageShape || imageShape.type !== 'image' || !detections.length || !traceSession.sourceWidth
        || !$('#traceKnownWidth').reportValidity()) return;
    const knownDistance = Number($('#traceKnownWidth').value), knownUnit = $('#traceKnownUnit').value;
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

  const linkKinds = {
    radius: { property: 'r', label: 'Match circle radius' },
    concentric: { property: 'c', label: 'Concentric centers' },
    tangent: { property: 'c', label: 'Externally tangent circles' },
    symmetric: { property: 'c', label: 'Reflect center across canvas Y axis' },
    joinStart: { property: 'a', label: 'Start coincident with source end', source: 'line' },
    joinEnd: { property: 'b', label: 'End coincident with source start', source: 'line' },
    array: { property: 'shape', label: 'Linked array copy' },
    edge: { property: 'c', label: 'Center on circle edge' },
    center: { property: 'c', label: 'Center at intersection' },
    start: { property: 'a', label: 'Start at intersection' },
    end: { property: 'b', label: 'End at intersection' },
    vesicaArc: { property: 'shape', label: 'Vesica arc' },
    vesicaChord: { property: 'shape', label: 'Common chord' },
    vesicaAxis: { property: 'shape', label: 'Line between centers' }
  };
  const usesIntersection = kind => ['center', 'start', 'end'].includes(kind);
  const vesicaLink = kind => ['vesicaArc', 'vesicaChord', 'vesicaAxis'].includes(kind);
  const usesTwoCircles = kind => usesIntersection(kind) || vesicaLink(kind);
  const linkSources = link => usesTwoCircles(link.kind) ? [link.source, link.second] : [link.source];
  const lineLinks = ['start', 'end', 'joinStart', 'joinEnd'];
  function validLinkTypes(kind, target, source) {
    if (!target || !source || target === source) return false;
    if (kind === 'array') return true;
    if (vesicaLink(kind)) return source.type === 'circle' &&
      (kind === 'vesicaArc' ? target.type === 'path' && Boolean(target.arcDirection) : target.type === 'line');
    return source.type === (linkKinds[kind].source || 'circle') &&
      target.type === (lineLinks.includes(kind) ? 'line' : 'circle');
  }
  const arrayMemo = new WeakMap();
  function arrayCopy(source, link) {
    const { mode, x, y, step } = link;
    if (mode === 'radial') return rotatedShape(source, step, { x, y });
    if (mode === 'linear') return translatedShape(source, x, y);
    const center = { x, y: 0 };
    return rotatedShape(invertedShape(source, center), Math.PI, center);
  }
  let linkDialogShapeId = null;
  const staleLinkedGeometry = new Map();
  const vesicaMemo = new WeakMap();

  function vesicaGeometry(first, second) {
    let cached = vesicaMemo.get(first);
    if (cached?.second === second) return cached.geometry;
    const intervals = SectionGeometry.lens(first, second);
    let geometry = null;
    if (intervals) {
      const arcs = [first, second].map((circle, index) => {
        const arc = SectionGeometry.arc(circle);
        return { c: circle.c, r: circle.r, arcDirection: 1,
          points: intervals[index].map(t => SectionGeometry.at(arc, t)) };
      });
      const [a, b] = arcs[0].points;
      // Use the very same crossing coordinates on both arcs and the chord.
      arcs[1].points = [b, a];
      geometry = { arcs, chord: { a, b } };
    }
    vesicaMemo.set(first, { second, geometry });
    return geometry;
  }

  function addLinkedVesica([first, second], guides) {
    const geometry = vesicaGeometry(first, second);
    if (!geometry) return [];
    const { color, width } = first;
    const artwork = addLayer('Vesica lens', { redraw: false });
    const shapes = [];
    function add(kind, name, layerId, data, branch) {
      const type = kind === 'vesicaArc' ? 'path' : 'line';
      const shape = ensureShapeId({ type, name, layerId, color, width, ...data });
      shapes.push(shape);
      state.links.push({ kind, target: shape.id, source: first.id, second: second.id, branch });
    }
    add('vesicaAxis', 'Center line', guides.id, { a: first.c, b: second.c });
    add('vesicaChord', 'Common chord', guides.id, geometry.chord);
    geometry.arcs.forEach((arc, index) => add('vesicaArc', 'Vesica arc', artwork.id, arc, index));
    state.shapes.push(...shapes);
    return shapes;
  }

  function geometryLinkOrder(links) {
    const byTarget = new Map();
    for (const link of links) {
      if (!byTarget.has(link.target)) byTarget.set(link.target, []);
      byTarget.get(link.target).push(link);
    }
    for (const group of byTarget.values()) group.sort((a,b)=>(b.kind==='radius')-(a.kind==='radius'));
    const pending = new Set(), visited = new Set(), ordered = [];
    function visit(target) {
      if (pending.has(target)) return false;
      if (visited.has(target)) return true;
      pending.add(target);
      for (const link of byTarget.get(target) || []) {
        if (!linkSources(link).every(visit)) return false;
        ordered.push(link);
      }
      pending.delete(target); visited.add(target);
      return true;
    }
    return Array.from(byTarget.keys()).every(visit) ? ordered : null;
  }
  function updateLinkedGeometry() {
    staleLinkedGeometry.clear();
    if (!state.links.length) return;
    const positions = new Map(state.shapes.map((shape, index) => [shape.id, index]));
    const ordered = geometryLinkOrder(state.links);
    if (!ordered) return;
    for (const link of ordered) {
      const index = positions.get(link.target), target = state.shapes[index], source = state.shapes[positions.get(link.source)];
      const second = state.shapes[positions.get(link.second)];
      const property = linkKinds[link.kind].property;
      const markStale = () => {
        if (!target) return;
        const points = vesicaLink(link.kind) ? target.points || [target.a, target.b] : [target[property]];
        staleLinkedGeometry.set(target.id, [...(staleLinkedGeometry.get(target.id) || []), ...points.filter(point => point?.x !== undefined)]);
      };
      if (!validLinkTypes(link.kind, target, source) ||
          (usesTwoCircles(link.kind) && second?.type !== 'circle') ||
          linkSources(link).some(id => staleLinkedGeometry.has(id))) {
        markStale();
        continue;
      }
      if (vesicaLink(link.kind)) {
        const geometry = link.kind === 'vesicaAxis' ? null : vesicaGeometry(source, second);
        const next = link.kind === 'vesicaAxis' ? { a: source.c, b: second.c }
          : link.kind === 'vesicaChord' ? geometry?.chord : geometry?.arcs[link.branch];
        if (!next) markStale();
        else if (next.points
          ? target.r !== next.r || target.arcDirection !== next.arcDirection || dist(target.c, next.c) > 1e-8 ||
            dist(target.points[0], next.points[0]) > 1e-8 || dist(target.points.at(-1), next.points[1]) > 1e-8
          : dist(target.a, next.a) > 1e-8 || dist(target.b, next.b) > 1e-8) {
          state.shapes[index] = { ...target, ...next };
        }
        continue;
      }
      if (link.kind === 'array') {
        const prior = arrayMemo.get(link);
        if (prior?.source !== source || prior?.target !== target) {
          const copy = { ...arrayCopy(source, link), id: target.id, layerId: target.layerId };
          state.shapes[index] = copy;
          arrayMemo.set(link, { source, target: copy });
        }
        continue;
      }
      let value;
      if (link.kind === 'radius') value = source.r;
      else if (link.kind === 'edge') value = polar(source.r, link.angle, source.c);
      else if (link.kind === 'tangent') value = polar(source.r + target.r, link.angle, source.c);
      else if (link.kind === 'concentric') value = source.c;
      else if (link.kind === 'symmetric') value = { x: -source.c.x, y: source.c.y };
      else if (link.kind === 'joinStart') value = source.b;
      else if (link.kind === 'joinEnd') value = source.a;
      else {
        const intersections = circleIntersections(source, second);
        value = intersections[link.branch];
        if (!value) markStale();
      }
      if (property === 'r' && target.r !== value) state.shapes[index] = { ...target, r: value };
      else if (property !== 'r' && target[property] && value && dist(target[property], value) > 1e-8) {
        state.shapes[index] = { ...target, [property]: { x: value.x, y: value.y } };
      }
    }
  }
  function parseGeometryLinks(data) {
    if (!Array.isArray(data)) return [];
    const byId = new Map(state.shapes.map(shape => [shape.id, shape]));
    const links = data.slice(0, 1000).filter(link => {
      if (!link || !Object.hasOwn(linkKinds, link.kind)) return false;
      const target = byId.get(link.target), source = byId.get(link.source), second = byId.get(link.second);
      if (vesicaLink(link.kind)) {
        return typeof link.source === 'string' && typeof link.second === 'string' &&
          link.source !== link.second && link.source !== link.target && link.second !== link.target &&
          validLinkTypes(link.kind, target, source || { type: 'circle' }) && (!second || second.type === 'circle') &&
          (link.kind !== 'vesicaArc' || [0, 1].includes(link.branch));
      }
      if (!validLinkTypes(link.kind, target, source)) return false;
      if (link.kind === 'array') return ['radial','linear','mirror'].includes(link.mode) &&
        [link.x,link.y,link.step].every(Number.isFinite) &&
        (link.group === undefined || (typeof link.group === 'string' && Number.isInteger(link.order) && link.order >= 1 && link.order <= 35));
      return ['edge','tangent'].includes(link.kind) ? Number.isFinite(link.angle) : !usesIntersection(link.kind) ||
        ((link.branch === 0 || link.branch === 1) && link.second !== link.target && link.second !== link.source && byId.get(link.second)?.type === 'circle');
    });
    return geometryLinkOrder(links) ? links : [];
  }
  function linkedRadiusSourceIndex(shape) {
    if (shape.type !== 'circle' || !state.links.length) return -1;
    const links = new Map(state.links.filter(link => link.kind === 'radius').map(link => [link.target, link.source]));
    let sourceId = links.get(shape.id);
    if (!sourceId) return -1;
    while (links.has(sourceId)) sourceId = links.get(sourceId);
    return state.shapes.findIndex(item => item.id === sourceId);
  }
  function canReviseLinkedRadius(shape) {
    const index = linkedRadiusSourceIndex(shape);
    return index < 0 || !layerForShape(state.shapes[index])?.locked;
  }
  function reviseLinkedRadius(shape) {
    const index = linkedRadiusSourceIndex(shape);
    if (index >= 0) state.shapes[index] = { ...state.shapes[index], r: shape.r };
  }
  function linkStarterCircles(pattern, placed) {
    if (pattern !== 'seed' || placed.some(shape => shape.type !== 'circle')) return;
    const [center, ...surrounding] = placed;
    if (!center) return;
    surrounding.forEach(circle => {
      state.links.push({ target: circle.id, kind: 'radius', source: center.id });
      state.links.push({ target: circle.id, kind: 'edge', source: center.id, angle: Math.atan2(circle.c.y - center.c.y, circle.c.x - center.c.x) });
    });
  }
  function linkUnavailable(link) {
    return staleLinkedGeometry.has(link.target);
  }
  function drawStaleIntersections() {
    if (state.exporting || !staleLinkedGeometry.size) return;
    const points = state.shapes.filter(shapeIsVisible).flatMap(shape => staleLinkedGeometry.get(shape.id) || []);
    for (const point of uniquePoints(points, .01)) {
      ctx.save();
      ctx.strokeStyle = '#ffb17f'; ctx.lineWidth = 2 / state.zoom;
      ctx.beginPath(); ctx.arc(point.x, point.y, 5 / state.zoom, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawCanvasTag(point, 'Stale · last position', '#ffb17f', false);
    }
  }
  function drawLinkHighlights() {
    if (state.exporting) return;
    for (const shape of state.shapes) {
      if (linkHighlight.includes(shape.id) && shapeIsVisible(shape)) {
        renderShape({...shape,color:'#ffe397'},true);
        drawCanvasTag(shapeAnchor(shape),'Link source','#ffe397',false);
      }
    }
  }
  function visibleOverlapIndices() {
    return overlaps.map(id=>state.shapes.findIndex(shape=>shape.id===id && isCopyable(shape))).filter(i=>i>=0);
  }
  function syncGeometryInspection(shape) {
    const indices = shape ? visibleOverlapIndices() : [];
    const links = shape ? state.links.filter(link=>link.target===shape.id) : [];
    const show = !nodeModeId && !shapeEdit && state.tool==='select' && state.copyPanelOpen && isCopyable(shape) &&
      !state.multiSelected.length && (indices.length>1 || links.length>0);
    $('#geometryInspectBar').hidden=!show;
    if (!show) return;
    const status = links.some(linkUnavailable) ? 'Stale link · last position' : links.length ? 'Linked' : 'Free';
    const detail = indices.length>1 ? `Stroke ${indices.indexOf(state.selected)+1} of ${indices.length}` :
      links.map(link=>linkKinds[link.kind].label).join(' · ');
    if ($('#geometryInspectTitle').textContent !== status) $('#geometryInspectTitle').textContent=status;
    if ($('#geometryInspectDetail').textContent !== detail) $('#geometryInspectDetail').textContent=detail;
    $('#nextOverlap').hidden=indices.length<2;
    $('#inspectLinks').hidden=!links.length;
    $('#inspectSize').hidden=!(exactShapeDimensions(shape));
  }
  $('#nextOverlap').onclick = () => {
    const indices=visibleOverlapIndices();
    if (indices.length<2) return;
    state.selected=indices[(indices.indexOf(state.selected)+1)%indices.length];
    const selected=state.shapes[state.selected];
    linkHighlight=[];
    tappedEdge=overlapPoint ? pickShapeEdge(selected,overlapPoint) : null;
    rememberCopySource(selected);
    draw();
  };
  $('#inspectLinks').onclick = () => $('#linkGeometryBtn').click();
  $('#inspectSize').onclick = () => $('#editShapeBtn').click();
  const shapeMeasurementsDialog = $('#shapeMeasurementsDialog');
  const shapeMeasurementsUnit = $('#shapeMeasurementsUnit');
  let inspectedMeasurements = [];
  function renderShapeMeasurements() {
    const unit = safeUnit(shapeMeasurementsUnit.value, state.units);
    const format = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 9 });
    const rows = document.createDocumentFragment();
    for (const [label, value, power] of inspectedMeasurements) {
      const converted = value * unitFactors[unit] ** power;
      if (!Number.isFinite(converted)) continue;
      const term = document.createElement('dt'), reading = document.createElement('dd');
      term.textContent = label;
      reading.textContent = power === 0 ? `${format.format(converted)}°` :
        `${format.format(converted)} ${unit}${power === 2 ? '²' : ''}`;
      rows.append(term, reading);
    }
    $('#shapeMeasurementsRows').replaceChildren(rows);
  }
  shapeMeasurementsUnit.onchange = renderShapeMeasurements;
  $('#inspectMeasurements').onclick = () => {
    const shape = state.shapes[state.selected];
    if (state.tool !== 'select' || state.multiSelected.length || !isTransformable(shape) || !supportsShapeMeasurements(shape)) return;
    inspectedMeasurements = shapeMeasurements(shape);
    $('#shapeMeasurementsNote').textContent = staleLinkedGeometry.has(shape.id)
      ? 'Stale link: these measurements describe its last available geometry.'
      : 'Read-only · measured along the geometry, not the stroke edges.';
    shapeMeasurementsUnit.value = state.units;
    renderShapeMeasurements();
    $('#selectionMore').open = false;
    shapeMeasurementsDialog.showModal();
  };
  shapeMeasurementsDialog.addEventListener('close', () => {
    inspectedMeasurements = [];
    if (!$('#selectionMore').hidden && !$('#selectionActions').hidden) $('#selectionMore summary').focus({ preventScroll: true });
  });
  for (const button of $$('.isolate-launch')) button.onclick = () => {
    const indices=state.multiSelected.length ? state.multiSelected : [state.selected];
    const ids=indices.map(i=>state.shapes[i]).filter(isCopyable).map(s=>s.id);
    if (!ids.length) return;
    isolatedIds=new Set(ids); $('#selectionMore').open=false; draw();
  };
  $('#clearIsolation').onclick = () => { isolatedIds=null; draw(); };
  const touchPreferencesKey='forma-sacra-touch-preferences';
  try {
    const settings=JSON.parse(localStorage.getItem(touchPreferencesKey) || '{}');
    pencilMode=settings.pencilMode===true; touchUndo=settings.touchUndo===true; showCoordinates=settings.showCoordinates===true;
  } catch {}
  $('#pencilMode').checked=pencilMode;
  $('#touchUndo').checked=touchUndo;
  $('#showCoordinates').checked=showCoordinates;
  $('#pencilMode').onchange=$('#touchUndo').onchange=$('#showCoordinates').onchange=() => {
    pencilMode=$('#pencilMode').checked; touchUndo=$('#touchUndo').checked;
    showCoordinates=$('#showCoordinates').checked;
    try { localStorage.setItem(touchPreferencesKey,JSON.stringify({pencilMode,touchUndo,showCoordinates})); } catch {}
    draw();
  };
  $('#bypassSnap').onchange = event => {
    bypassSnap=event.target.checked;
    state.snapTargets=[]; recentSnapChoice=snapChoice=null;
    if (state.repeatMode && repeatAim) updateRepeatGhost(repeatAim);
    if (state.tool==='paste' && state.pasteLastRaw) updatePasteGhost(state.pasteLastRaw);
    if (sectionPlacement?.raw) aimSectionPlacement(sectionPlacement.raw);
    draw();
  };
  function geometrySourceOptions() {
    const source = $('#geometryLinkSource'), second = $('#geometryLinkSecond');
    const type = linkKinds[$('#geometryLinkKind').value]?.source || 'circle';
    const labels = state.shapes.flatMap((shape, index) => {
      if (shape.type !== type || !shapeIsVisible(shape) || shape.id === linkDialogShapeId) return [];
      const anchor = shapeAnchor(shape);
      const position = `X ${liveValue(anchor.x, state.gridUnit)}, Y ${liveValue(anchor.y, state.gridUnit)} ${state.gridUnit}`;
      return [`<option value="${escapeHTML(shape.id)}">${escapeHTML(`${type === 'line' ? 'Line' : 'Circle'} ${index + 1} · ${shapeDescription(shape).split(' · ')[1] || ''} · ${position}`)}</option>`];
    }).join('');
    source.innerHTML = labels;
    second.innerHTML = labels;
    second.selectedIndex = Math.min(1, second.options.length - 1);
    syncGeometryLinkForm();
  }
  function syncGeometryLinkForm() {
    const kind = $('#geometryLinkKind').value, intersections = usesIntersection(kind), second = $('#geometryLinkSecond');
    $('#geometryLinkSecondField').hidden = !intersections;
    for (const option of second.options) option.disabled = option.value === $('#geometryLinkSource').value;
    if (second.selectedOptions[0]?.disabled) second.selectedIndex = Array.from(second.options).findIndex(option => !option.disabled);
    $('#applyGeometryLink').disabled = !kind || !$('#geometryLinkSource').value || (intersections && !second.value);
  }
  function updateGeometryLinkList() {
    $('#geometryLinksList').replaceChildren(...state.links.filter(link => link.target === linkDialogShapeId).map(link => {
      const row = document.createElement('div'), label = document.createElement('span'), button = document.createElement('button');
      const show = document.createElement('button');
      row.className = 'geometry-link-row';
      const first = state.shapes.find(shape => shape.id === link.source);
      label.textContent = linkKinds[link.kind].label + (linkUnavailable(link) ? ' · stale' : '');
      button.type = 'button'; button.textContent = 'Unlink'; button.setAttribute('aria-label', `Unlink: ${linkKinds[link.kind].label}`);
      button.onclick = () => { snapshot(); state.links = state.links.filter(item => item !== link); updateGeometryLinkList(); scheduleSave(); draw(); };
      show.type='button'; show.textContent='Show source'; show.disabled=!first;
      show.onclick=()=>{
        linkHighlight=linkSources(link);
        isolatedIds=null;
        $('#geometryDialog').close();
        const sources=state.shapes.filter(s=>linkHighlight.includes(s.id) && shapeIsVisible(s));
        if (sources.length) centerFinding(boundsCenter(shapeGroupBounds(sources)));
        else { canvasNotice='The source layer is hidden.'; draw(); }
      };
      row.append(label, show, button);
      return row;
    }));
  }
  $('#linkGeometryBtn').onclick = () => {
    const shape = state.shapes[state.selected];
    if (!shape || !isCopyable(shape)) return;
    linkDialogShapeId = shape.id;
    $('#selectionMore').open = false;
    $('#geometryLinkShape').textContent = shapeDescription(shape);
    $('#geometryLinkKind').innerHTML = Object.entries(linkKinds).filter(([kind]) => kind !== 'array' && !vesicaLink(kind) &&
      (shape.type === 'circle' ? !lineLinks.includes(kind) : shape.type === 'line' && lineLinks.includes(kind)))
      .map(([kind, details]) => `<option value="${kind}">${details.label}</option>`).join('');
    $('#geometryLinkStatus').textContent = 'Linked points follow their sources. Unlink a relationship to move it freely.';
    geometrySourceOptions(); updateGeometryLinkList();
    $('#geometryDialog').showModal();
  };
  $('#geometryDialog').addEventListener('close', () => $('#selectionMore summary').focus({ preventScroll: true }));
  $('#geometryLinkKind').onchange = geometrySourceOptions;
  $('#geometryLinkSource').onchange = syncGeometryLinkForm;
  $('#geometryLinkForm').onsubmit = event => {
    event.preventDefault();
    const kind = $('#geometryLinkKind').value;
    const link = { kind, target: linkDialogShapeId, source: $('#geometryLinkSource').value };
    const target = state.shapes.find(shape => shape.id === link.target), source = state.shapes.find(shape => shape.id === link.source);
    if (!kind || !validLinkTypes(kind,target,source) || state.links.some(l => l.target === target.id && l.kind === 'array')) {
      $('#geometryLinkStatus').textContent = 'Unlink the array copy before adding a relationship.';
      return;
    }
    const property = linkKinds[kind].property;
    if (kind === 'edge' || kind === 'tangent') link.angle = Math.atan2(target.c.y - source.c.y, target.c.x - source.c.x);
    if (usesIntersection(kind)) {
      link.second = $('#geometryLinkSecond').value;
      const second = state.shapes.find(shape => shape.id === link.second);
      const intersections = second && circleIntersections(source, second);
      if (!intersections?.length) { $('#geometryLinkStatus').textContent = 'Choose two circles that intersect.'; return; }
      link.branch = intersections.length > 1 && dist(intersections[1], target[property]) < dist(intersections[0], target[property]) ? 1 : 0;
    }
    const updated = state.links.filter(item => item.target !== link.target || linkKinds[item.kind].property !== property).concat(link);
    if (updated.length > 1000 || !geometryLinkOrder(updated)) { $('#geometryLinkStatus').textContent = 'This link would create a circular dependency or exceed the link limit.'; return; }
    snapshot(); state.links = updated; scheduleSave(); draw();
    $('#geometryLinkStatus').textContent = 'Linked. The geometry will follow its source.';
    updateGeometryLinkList();
  };

  function selectRegion(raw) {
    const candidates = state.shapes.filter(s => shapeIsVisible(s) && !['image','fill','measure'].includes(s.type));
    const edges = candidates.flatMap(sectionEdges);
    regionPreview = edges.length <= 250 ? SectionGeometry.boundedFace(edges,raw).map(({edge,a,b}) =>
      SectionGeometry.piece(edge,a,b,{color:state.stroke,width:state.strokeWidth})) : [];
    $('#regionHint').textContent = edges.length > 250 ? 'Hide unrelated layers to work with up to 250 visible edges.' :
      regionPreview.length ? 'The highlighted outline is ready to keep.' : 'Tap inside a bounded region.';
    draw();
  }
  $('#keepRegion').onclick = () => {
    if (!regionPreview.length || state.shapes.length + regionPreview.length > 20000) return;
    snapshot(); const layer = addLayer('Region outline',{redraw:false});
    for (const shape of regionPreview) state.shapes.push(ensureShapeId({...shape,layerId:layer.id}));
    setTool('select',{redraw:false}); scheduleSave(); renderLayers(); draw();
  };
  $('#closeRegion').onclick = () => setTool('select');

  let offsetSourceId;
  $('#offsetGeometry').onclick = () => {
    const shape=state.shapes[state.selected];
    if (!isCopyable(shape)) return;
    offsetSourceId=shape.id;
    $('#offsetLabel').textContent=`Distance (${state.units})`;
    $('#offsetHint').textContent=shape.type==='line'
      ? 'A positive distance offsets toward the right of the line’s start-to-end direction.'
      : 'Use a positive distance outward or a negative distance inward.';
    $('#selectionMore').open=false;
    $('#offsetDialog').showModal();
  };
  $('#offsetForm').onsubmit = event => {
    event.preventDefault();
    const shape=state.shapes.find(s=>s.id===offsetSourceId);
    const distance=$('#offsetDistance').valueAsNumber/unitFactors[state.units];
    if (!isCopyable(shape)) return;
    if (!Number.isFinite(distance) || !distance) { $('#offsetHint').textContent='Enter a nonzero distance.'; return; }
    let offset;
    const arc=SectionGeometry.arc(shape);
    if (shape.type==='line') {
      const dx=shape.b.x-shape.a.x,dy=shape.b.y-shape.a.y,length=Math.hypot(dx,dy);
      if (length) offset=translatedShape(shape,-dy/length*distance,dx/length*distance);
    } else if (arc && arc.r+distance>0) {
      offset=shape.type==='circle' ? {...shape,r:arc.r+distance} :
        SectionGeometry.piece({...arc,r:arc.r+distance},0,1,shape);
    }
    if (!offset || state.shapes.length>=20000) { $('#offsetHint').textContent='This distance cannot produce a valid offset here.'; return; }
    snapshot();
    delete offset.id; ensureShapeId(offset); state.shapes.push(offset);
    state.selected=state.shapes.length-1; state.copyPanelOpen=true;
    $('#offsetDialog').close(); scheduleSave(); draw();
  };
  for (const button of $$('.join-launch')) button.onclick = () => {
    const shapes=state.multiSelected.map(i=>state.shapes[i]).filter(isCopyable), ids=new Set(shapes.map(s=>s.id));
    const eligible=shapes.length>=2 && shapes.length<=250 && shapes.every(s=>s.layerId===shapes[0].layerId &&
      s.color===shapes[0].color && s.width===shapes[0].width && (s.type==='line' || s.type==='path' && !s.closed && !s.arcDirection));
    const linked=state.links.some(l=>[l.target,...linkSources(l)].some(id=>ids.has(id)));
    const path=eligible && !linked ? SectionGeometry.joinPaths(shapes.map(s=>s.points || [s.a,s.b])) : null;
    if (!path) {
      canvasNotice='Join needs connected, unlinked straight paths with matching style on one layer.'; draw();
      return;
    }
    snapshot();
    const {color,width,layerId}=shapes[0];
    state.shapes=state.shapes.filter(s=>!ids.has(s.id));
    const joined=ensureShapeId({type:'path', ...path, color,width,layerId});
    state.shapes.push(joined);
    setTool('select',{redraw:false});
    state.selected=state.shapes.length-1; state.copyPanelOpen=true;
    scheduleSave(); draw();
  };
  function arrangeSelection() {
    const indices = state.multiSelected.length ? state.multiSelected : [state.selected];
    return indices.map(i => state.shapes[i]).filter(shape =>
      isCopyable(shape) && !['image','fill','measure'].includes(shape.type));
  }
  let arrangeIds = [], editingArray = null;
  function currentArrangeShapes() {
    return arrangeIds.map(id => state.shapes.find(shape => shape.id === id)).filter(isCopyable);
  }
  function describeArray() {
    const mode = $('#arrangeMode').value, count = mode === 'mirror' ? 2 : $('#arrayCount').valueAsNumber;
    const x = $('#arrayX').valueAsNumber / unitFactors[state.units];
    const y = $('#arrayY').valueAsNumber / unitFactors[state.units];
    const step = $('#arrayAngle').valueAsNumber * Math.PI / 180;
    if (!Number.isInteger(count) || count < 2 || count > 36 || ![x,y,step].every(Number.isFinite)) return null;
    return Array.from({length:count-1}, (_, index) => {
      const i = index + 1;
      return { mode, x: mode === 'linear' ? x*i : x, y: mode === 'linear' ? y*i : y, step:step*i };
    });
  }
  function syncArrange() {
    const mode = $('#arrangeMode').value, placing = ['radial','linear','mirror'].includes(mode);
    for (const option of $('#arrangeMode').options) option.disabled = Boolean(editingArray) && !['radial','linear','mirror'].includes(option.value);
    $('#arrayLinked').disabled = Boolean(editingArray);
    $('#arrayFields').hidden = !placing;
    $('#arrayCountField').hidden = !placing || mode === 'mirror';
    $('#arrayAngleField').hidden = mode !== 'radial';
    $('#arrayYField').hidden = mode === 'mirror';
    $('#arrayXLabel').textContent = (mode === 'linear' ? 'Horizontal step' : mode === 'mirror' ? 'Axis X' : 'Pivot X') + ' (' + state.units + ')';
    $('#arrayYLabel').textContent = (mode === 'linear' ? 'Vertical step' : 'Pivot Y') + ' (' + state.units + ')';
    for (const field of ['#arrayX','#arrayY','#arrayCount','#arrayAngle']) {
      $(field).disabled = !placing || $(field).closest('label').hidden;
    }
    const shapes = currentArrangeShapes(), transforms = placing && describeArray(), image = $('#arrangePreview');
    image.hidden = !transforms || !shapes.length || shapes.length * transforms.length > 250;
    if (!image.hidden) {
      const all = [...shapes, ...transforms.flatMap(link => shapes.map(shape => arrayCopy(shape, link)))];
      const bounds = shapeGroupBounds(all), w = bounds.right - bounds.left + 12, h = bounds.bottom - bounds.top + 12;
      const content = all.map((shape,i) => svgShapeMarkup({...shape,color:i<shapes.length?'#f5cd82':'#94e9c6'})).join('');
      image.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.left-6} ${bounds.top-6} ${w} ${h}">${content}</svg>`);
    }
    $('#arrangeStatus').textContent = placing
      ? 'Gold shows the originals. Mint shows the copies. Linked copies follow edits to the originals.'
      : 'Centers are aligned to the first selected shape or evenly spaced between the outermost centers.';
  }
  for (const button of $$('.arrange-launch')) button.onclick = () => {
    const shapes = arrangeSelection();
    if (!shapes.length) return;
    editingArray = null;
    arrangeIds = shapes.map(s => s.id);
    const center = boundsCenter(shapeGroupBounds(shapes));
    $('#arrangeMode').value = 'radial';
    $('#arrayX').value = fromWorldUnits(center.x, state.units);
    $('#arrayY').value = fromWorldUnits(center.y, state.units);
    $('#selectionMore').open = false;
    syncArrange(); $('#arrangeDialog').showModal();
  };
  $('#editLinkedArray').onclick = () => {
    const selected = state.shapes[state.selected];
    const first = state.links.find(l => l.kind === 'array' && l.group && (l.target === selected?.id || l.source === selected?.id));
    if (!first) return;
    const linked = state.links.filter(l=>l.kind==='array' && l.group===first.group);
    const base = linked.find(l=>l.order===1) || first;
    editingArray = first.group;
    arrangeIds = [...new Set(linked.map(l=>l.source))];
    $('#arrangeMode').value = base.mode;
    $('#arrayCount').value = Math.max(...linked.map(l=>l.order || 1))+1;
    $('#arrayX').value = fromWorldUnits(base.x,state.units);
    $('#arrayY').value = fromWorldUnits(base.y,state.units);
    $('#arrayAngle').value = base.step*180/Math.PI;
    $('#arrayLinked').checked = true;
    $('#selectionMore').open = false;
    syncArrange(); $('#arrangeDialog').showModal();
  };
  $('#arrangeForm').oninput = event => {
    if (event.target.id === 'arrangeMode') {
      const linear = event.target.value === 'linear';
      const pivot = boundsCenter(shapeGroupBounds(currentArrangeShapes()));
      $('#arrayX').value = fromWorldUnits(linear ? state.gridSize : pivot.x, state.units);
      $('#arrayY').value = fromWorldUnits(linear ? 0 : pivot.y, state.units);
    }
    syncArrange();
  };
  $('#arrangeForm').onsubmit = event => {
    event.preventDefault();
    const shapes = currentArrangeShapes(), mode = $('#arrangeMode').value;
    if (!shapes.length || shapes.length !== arrangeIds.length) return;
    const placing = ['radial','linear','mirror'].includes(mode);
    if (placing) {
      const transforms = describeArray(), linked = $('#arrayLinked').checked;
      if (!transforms) return;
      const count = shapes.length * transforms.length, group = editingArray || ensureShapeId({}).id;
      const previous = editingArray ? state.links.filter(l => l.kind==='array' && l.group===editingArray) : [];
      const previousIds = new Set(previous.map(l=>l.target));
      const planned = transforms.flatMap((link,i) => shapes.map(source => {
        const prior = previous.find(p=>p.source===source.id && p.order===i+1);
        const copy = arrayCopy(source,link);
        copy.id = prior?.target; ensureShapeId(copy);
        if (prior) copy.layerId=state.shapes.find(s=>s.id===prior.target)?.layerId || source.layerId;
        return {copy,link:{...link,kind:'array',target:copy.id,source:source.id,group,order:i+1}};
      }));
      const surviving = new Set(planned.map(({copy})=>copy.id));
      const removed = new Set([...previousIds].filter(id=>!surviving.has(id)));
      if (state.links.some(l=>!previous.includes(l) && [l.target,...linkSources(l)].some(id=>removed.has(id)))) {
        $('#arrangeStatus').textContent = 'Unlink geometry that depends on the copies you want to remove.'; return;
      }
      if (count > 1000 || state.shapes.length - previousIds.size + count > 20000 || linked && state.links.length - previous.length + count > 1000) {
        $('#arrangeStatus').textContent = 'Reduce the number of copies to fit this project.'; return;
      }
      if (state.shapes.some(shape=>previousIds.has(shape.id) && layerForShape(shape)?.locked)) {
        $('#arrangeStatus').textContent = 'Unlock the layers containing the array copies first.'; return;
      }
      snapshot();
      if (previous.length) {
        state.shapes = state.shapes.filter(s=>!previousIds.has(s.id));
        state.links = state.links.filter(l=>!previous.includes(l));
        setTool('select',{redraw:false});
        state.selected=-1; state.copyPanelOpen=false;
      }
      state.shapes.push(...planned.map(item=>item.copy));
      if (linked) state.links.push(...planned.map(item=>item.link));
    } else {
      if (shapes.length < (mode.startsWith('space') ? 3 : 2)) {
        $('#arrangeStatus').textContent = 'Select more shapes for this operation.'; return;
      }
      if (state.links.some(link => arrangeIds.includes(link.target) || linkSources(link).some(id => arrangeIds.includes(id)))) {
        $('#arrangeStatus').textContent = 'Unlink these shapes before rearranging their centers.'; return;
      }
      const axis = mode.endsWith('X') ? 'x' : 'y', spacing = mode.startsWith('space');
      const ordered = spacing ? [...shapes].sort((a,b) => shapeAnchor(a)[axis]-shapeAnchor(b)[axis]) : shapes;
      const start = shapeAnchor(ordered[0])[axis], end = shapeAnchor(ordered.at(-1))[axis];
      snapshot();
      ordered.forEach((shape,i) => {
        const displacement = start + (spacing ? (end-start)*i/(ordered.length-1) : 0) - shapeAnchor(shape)[axis];
        state.shapes[state.shapes.indexOf(shape)] = translatedShape(shape,axis==='x'?displacement:0,axis==='y'?displacement:0);
      });
    }
    $('#arrangeDialog').close(); updateLinkedGeometry(); scheduleSave(); draw();
  };
  function nodePoints(shape) {
    if (!shape) return [];
    if (['fill','image'].includes(shape.type)) return [];
    const arc = shape.arcDirection && SectionGeometry.arc(shape);
    if (arc) return [{ point:arc.c, key:'c', label:'Center' },
      { point:SectionGeometry.at(arc,0), key:'arcStart', label:'Arc start' },
      { point:SectionGeometry.at(arc,1), key:'arcEnd', label:'Arc end' }];
    if (shape.points) return shape.points.map((p,i) => ({ point:p, key:i, label:`Point ${i+1}` }));
    if (shape.c) return [{ point:shape.c, key:'c', label:'Center' }];
    return shape.a ? [{point:shape.a,key:'a',label:'Start'}, {point:shape.b,key:'b',label:'End'}] : [];
  }
  function nodeIsLinked(shape,key) {
    return state.links.some(l=>l.target===shape.id && ['shape',key].includes(linkKinds[l.kind].property));
  }
  function replaceNode(shape,key,point) {
    const copy=structuredClone(shape), position={x:point.x,y:point.y};
    if (typeof key==='number') { copy.points[key]=position; delete copy.snapPoints; }
    else copy[key]=position;
    return copy;
  }
  function drawNodeHandles() {
    if (!nodeModeId || state.exporting) return;
    const shape=state.shapes.find(s=>s.id===nodeModeId && isCopyable(s));
    if (!shape) { nodeModeId=null; return; }
    for (const {point,key} of nodePoints(nodeDrag?.preview || shape)) {
      const radius=6/state.zoom;
      ctx.save();
      ctx.fillStyle='#10151a'; ctx.strokeStyle=nodeIsLinked(shape,key)?'#e6c77d':'#9fffd7';
      ctx.lineWidth=2/state.zoom;
      ctx.fillRect(point.x-radius,point.y-radius,radius*2,radius*2);
      ctx.strokeRect(point.x-radius,point.y-radius,radius*2,radius*2);
      ctx.restore();
    }
  }
  $('#showNodeHandles').onclick=()=>{
    const shape=state.shapes[state.selected];
    if (!isCopyable(shape) || shape.arcDirection) return;
    nodeModeId=shape.id; $('#selectionMore').open=false; draw();
  };
  $('#closeNodeHandles').onclick=()=>{nodeModeId=null;nodeDrag=null;draw();};
  $('#nodeHandleExact').onclick=()=>$('#editNodes').click();
  let nodeShapeId;
  const getNodeShape = () => state.shapes.find(shape => shape.id === nodeShapeId);
  function syncNode() {
    const node = nodePoints(getNodeShape())[$('#nodeChoice').selectedIndex];
    if (!node) return;
    $('#nodeX').value = fromWorldUnits(node.point.x,state.units);
    $('#nodeY').value = fromWorldUnits(node.point.y,state.units);
  }
  $('#editNodes').onclick = () => {
    const shape = state.shapes[state.selected];
    if (!isCopyable(shape) || !nodePoints(shape).length) return;
    nodeShapeId = shape.id;
    $('#nodeChoice').replaceChildren(...nodePoints(shape).map(n => new Option(n.label)));
    $('#nodeStatus').textContent = '';
    $('#nodeUnits').textContent = `Coordinates in ${state.units}`;
    $('#selectionMore').open = false;
    syncNode(); $('#nodeDialog').showModal();
  };
  $('#nodeChoice').onchange = syncNode;
  $('#nodeForm').onsubmit = event => {
    event.preventDefault();
    const shape = getNodeShape(), node = nodePoints(shape)[$('#nodeChoice').selectedIndex];
    if (!isCopyable(shape) || !node) return;
    const point = { x:$('#nodeX').valueAsNumber / unitFactors[state.units], y:$('#nodeY').valueAsNumber / unitFactors[state.units] };
    if (![point.x,point.y].every(Number.isFinite)) return;
    if (state.links.some(l => l.target === shape.id && ['shape',node.key].includes(linkKinds[l.kind].property))) {
      $('#nodeStatus').textContent = 'Unlink this point before editing its coordinates.'; return;
    }
    let copy = structuredClone(shape);
    if (shape.arcDirection) {
      if (node.key === 'c') copy = translatedShape(shape,point.x-shape.c.x,point.y-shape.c.y);
      else {
        const arc = SectionGeometry.arc(shape);
        if (Math.abs(dist(arc.c,point)-arc.r)>Math.max(1e-8,arc.r*1e-10)) {
          $('#nodeStatus').textContent = 'The endpoint must be on the existing circle.'; return;
        }
        const angle = Math.atan2(point.y-arc.c.y,point.x-arc.c.x);
        const start = node.key==='arcStart' ? angle : arc.start;
        const end = node.key==='arcEnd' ? angle : arc.start+arc.sweep;
        const turn = 2*Math.PI, sign = Math.sign(arc.sweep);
        const sweep = sign*((sign*(end-start)%turn+turn)%turn);
        if (Math.abs(sweep)<1e-10) { $('#nodeStatus').textContent='Arc endpoints must remain distinct.'; return; }
        copy = {...copy,...SectionGeometry.piece({...arc,start,sweep},0,1,shape)};
      }
    } else if (typeof node.key === 'number') { copy.points[node.key] = point; delete copy.snapPoints; }
    else copy[node.key] = point;
    snapshot();
    state.shapes[state.shapes.indexOf(shape)] = copy;
    updateLinkedGeometry(); scheduleSave(); draw(); $('#nodeDialog').close();
  };
  for (const button of $$('[data-precision-close]')) button.onclick = () => button.closest('dialog').close();
  function canvasFocus(enabled) {
    closeMobileTools(); closeMobileInspector();
    $('main').classList.toggle('canvas-focus',enabled);
    $('#focusCanvas').setAttribute('aria-pressed',String(enabled));
    $('#exitCanvasFocus').hidden = !enabled;
    if (enabled) $('#exitCanvasFocus').focus({preventScroll:true});
    resize();
  }
  $('#focusCanvas').onclick = () => canvasFocus(!$('main').classList.contains('canvas-focus'));
  $('#exitCanvasFocus').onclick = () => canvasFocus(false);

  let pendingVectorImport;
  function syncVectorImport() {
    const { name,text } = pendingVectorImport;
    const dxf = /\.dxf$/i.test(name);
    $('#dxfUnitField').hidden = !dxf;
    $('#svgAsReference').hidden = dxf;
    $('#placeVectorImport').disabled = true;
    try {
      const result = dxf ? VectorImport.dxf(text, Number($('#dxfImportUnit').value)) : VectorImport.svg(text);
      const box = shapeGroupBounds(result.shapes);
      const show = size => Number(fromWorldUnits(size,state.units).toPrecision(8));
      pendingVectorImport.result = result;
      $('#vectorImportSummary').textContent = `${result.shapes.length} editable entities · ${result.units}. ` +
        `Geometry ${show(box.right-box.left)} × ${show(box.bottom-box.top)} ${state.units}. ` +
        (result.skipped ? `${result.skipped} unsupported entities will be skipped.` : '');
      $('#placeVectorImport').disabled = !result.shapes.length || state.shapes.length + result.shapes.length > 20000;
    } catch (error) {
      pendingVectorImport.result = null; $('#vectorImportSummary').textContent = error.message;
    }
  }
  async function openVectorImport(file) {
    $('#importInput').value = '';
    if (file.size > 10 * 1024 * 1024) { $('#saveState').lastChild.textContent = ' Vector file exceeds 10 MB'; return; }
    try {
      pendingVectorImport = {name:file.name,text:await file.text(),file};
      $('#dxfImportUnit').value = ''; syncVectorImport(); $('#vectorImportDialog').showModal();
    } catch { $('#saveState').lastChild.textContent = ' Could not read vector file'; }
  }
  $('#svgAsReference').onclick = () => {
    const file = pendingVectorImport.file;
    $('#vectorImportDialog').close();
    importSketch(file);
  };
  $('#dxfImportUnit').onchange = syncVectorImport;
  $('#vectorImportForm').onsubmit = event => {
    event.preventDefault();
    const result = pendingVectorImport?.result;
    if (!result?.shapes.length || state.shapes.length + result.shapes.length > 20000) return;
    snapshot();
    const layer = addLayer('Imported vectors', {redraw:false});
    for (const shape of result.shapes) {
      state.shapes.push(ensureShapeId({...shape, layerId:layer.id, width:1, color:shape.color || state.stroke}));
    }
    setTool('select', {redraw:false});
    $('#vectorImportDialog').close(); renderLayers(); scheduleSave(); draw();
  };
  $('#vectorImportDialog').addEventListener('close', () => { pendingVectorImport = null; });

  const PROJECT_INDEX_KEY = 'forma-sacra-active-project';
  const draftProjectName = 'Untitled drawing';
  const projectId = () => ensureShapeId({}).id.replace('shape-', 'drawing-');
  let activeProjectId = projectId(), activeProjectName = draftProjectName, projectBusy = false, mirrorSavedAt = 0;
  let practiceSession = null, projectDatabase, projectSaveSequence = 0;
  const readActiveProject = () => {
    try { return JSON.parse(localStorage.getItem(PROJECT_INDEX_KEY) || '{}') || {}; }
    catch { return {}; }
  };
  function indexActiveProject() {
    $('#activeProjectName').value = activeProjectName;
    try { localStorage.setItem(PROJECT_INDEX_KEY, JSON.stringify({ id: activeProjectId, name: activeProjectName, practice: practiceSession, mirrorSavedAt })); }
    catch { /* IndexedDB remains available when local storage is full. */ }
  }
  $('#activeProjectName').addEventListener('focus', event => event.target.select());
  $('#activeProjectName').addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Enter') { event.preventDefault(); event.target.blur(); }
    if (event.key === 'Escape') { event.target.value = activeProjectName; event.target.blur(); }
  });
  $('#activeProjectName').addEventListener('change', async event => {
    activeProjectName = event.target.value.trim().slice(0, 120) || draftProjectName;
    indexActiveProject();
    const id = activeProjectId, name = activeProjectName;
    try {
      await saveGalleryProject();
      await projectTransaction('readwrite', store => {
        const current = store.get(id);
        current.onsuccess = () => { if (current.result) store.put({ ...current.result, name }); };
        return current;
      });
      $('#saveState').textContent = 'Saved on this device';
    } catch { $('#saveState').textContent = 'Name could not be saved'; }
  });
  function openProjectDatabase() {
    if (!projectDatabase) projectDatabase = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('Project storage is unavailable in this browser.')); return; }
      const opening = indexedDB.open('forma-sacra-projects', 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore('drawings', { keyPath: 'id' });
      opening.onsuccess = () => {
        const database = opening.result;
        database.onversionchange = () => { database.close(); projectDatabase = null; };
        resolve(database);
      };
      opening.onerror = () => reject(opening.error);
      opening.onblocked = () => reject(new Error('Close other Forma Sacra tabs and try again.'));
    }).catch(error => { projectDatabase = null; throw error; });
    return projectDatabase;
  }
  async function projectTransaction(mode, action) {
    const database = await openProjectDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('drawings', mode);
      const result = action(transaction.objectStore('drawings'));
      transaction.oncomplete = () => resolve(result?.result);
      transaction.onabort = () => reject(transaction.error || new Error('Project storage did not finish saving.'));
    });
  }
  async function saveGalleryProject(checkpoint = false, document = JSON.stringify(savedState())) {
    const id = activeProjectId, name = activeProjectName, lessonId = practiceSession?.lessonId || null;
    const mode = practiceSession?.mode || null, practiceStep = practiceSession?.step;
    // Capture the stacks alongside the document before the first async boundary.
    const history = projectHistory(8 * 1024 * 1024);
    await projectTransaction('readwrite', store => {
      const current = store.get(id);
      current.onsuccess = () => {
        const prior = current.result;
        if (prior?.document === document && prior.practiceStep === practiceStep &&
            prior.lessonId === lessonId && prior.mode === mode) {
          // An edit followed by Undo before autosave changes only Redo.
          const unchanged = ['undo', 'redo'].every(key =>
            prior.history?.[key]?.length === history[key].length &&
            history[key].every((raw, i) => raw === prior.history[key][i]));
          if (!unchanged) store.put({ ...prior, history });
          return;
        }
        const updated = Date.now(), versions = (prior?.versions || []).slice();
        let checkpointAt = prior?.checkpointAt || updated;
        if (prior && (!versions.length || checkpoint || updated - checkpointAt >= 60000)) {
          versions.unshift({ updated: prior.updated, document: prior.document });
          versions.length = Math.min(versions.length, 5);
          checkpointAt = updated;
        }
        store.put({ ...prior, id, name: prior?.name || name, lessonId, mode, practiceStep, document, history, updated, versions, checkpointAt });
      };
      return current;
    });
  }
  function clearProjectInteraction() {
    if (zoomAnimation) cancelAnimationFrame(zoomAnimation);
    zoomAnimation = 0;
    isolatedIds = null;
    state.undo = []; state.redo = []; state.selected = -1; state.multiSelected = [];
    state.lastCopyId = null; state.clipboardShapes = []; state.copyPanelOpen = false;
    state.ruler.visible = false;
    closeShapeEdit();
    setTool('select');
  }
  function useGalleryProject(record, practice = null, savedMirrorAt = 0) {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    ++projectSaveSequence;
    clearProjectInteraction();
    practiceAttempt = null; practiceFeedback = '';
    activeProjectId = record.id;
    mirrorSavedAt = savedMirrorAt;
    activeProjectName = record.name;
    practiceSession = practice;
    learning.activeLessonId = practice?.lessonId || null;
    saveLearning();
    const document = JSON.parse(record.document);
    restoreDocument(document, true);
    loadProjectHistory({ history: record.history, versions: record.versions, document });
    indexActiveProject();
    syncDocumentUI();
    const step = currentPracticeStep();
    if (step) setTool(step.type);
    else if (challengeNeedsFill()) setTool('reveal');
    else draw();
  }
  function blankProjectDocument(practice = false) {
    const data = savedState();
    const defaults = practice ? null : workspaceDefaults;
    return JSON.stringify({ ...data, gridSnap: true, ...defaults?.settings, shapes: [], links: [], layers: [{ id: 'layer-1', name: 'Geometry 1', visible: true, locked: false }], activeLayerId: 'layer-1',
      lastCopyId: null, view: { pan: { x: 0, y: 0 }, zoom: practice ? Math.min(1, stage.clientWidth / 490, stage.clientHeight / 520) : defaults?.zoom ?? 1 },
      ...(practice ? { canvasPreset: 'infinite', gridSnap: false } : {})
    });
  }
  async function startGalleryCanvas() {
    await saveGalleryProject(true);
    const record = { id: projectId(), name: draftProjectName, document: blankProjectDocument() };
    useGalleryProject(record);
    applyWorkspaceOpening();
    persistState();
    $('#projectsDialog').close();
    closeMobileTools(); dismissActionDrawer(false);
  }
  async function loadGalleryProject() {
    const active = readActiveProject();
    if (!active.id) return;
    activeProjectId = active.id;
    activeProjectName = active.name || draftProjectName;
    practiceSession = active.practice?.lessonId && allLessons.some(lesson => lesson.id === active.practice.lessonId) ? active.practice : null;
    const record = await projectTransaction('readonly', store => store.get(active.id));
    let mirror;
    try { mirror = localStorage.getItem(STORAGE_KEY); } catch { /* The gallery can open independently. */ }
    if (record) {
      if (mirror && mirror !== record.document && Number(active.mirrorSavedAt) > record.updated) {
        const archived = archiveRecoverySnapshot(mirror, active);
        useGalleryProject(record, practiceSession, archived ? 0 : active.mirrorSavedAt);
        $('#saveState').lastChild.textContent = ' Saved on this device';
        if (archived) persistState();
        offerRecoveryCopy({ name: active.name, savedAt: active.mirrorSavedAt, document: mirror });
      } else {
        useGalleryProject(record, practiceSession);
        $('#saveState').lastChild.textContent = ' Saved on this device';
      }
    } else {
      learning.activeLessonId = practiceSession?.lessonId || null;
      if (mirror) persistState();
    }
  }
  function formatProjectDate(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  function projectThumbnail(document) {
    const shapes = document.shapes.filter(shape => !['image', 'fill', 'measure'].includes(shape.type)
      && document.layers.find(layer => layer.id === shape.layerId)?.visible !== false).slice(0, 80);
    if (!shapes.length) return 'forma-sacra-icon.svg';
    const bounds = artworkBounds(shapes);
    const graphic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}">${shapes.map(shape => svgShapeMarkup(shape)).join('')}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(graphic)}`;
  }
  async function renderProjectGallery() {
    const drawings = await projectTransaction('readonly', store => store.getAll());
    drawings.sort((a, b) => b.updated - a.updated);
    $('#projectsList').innerHTML = drawings.map(record => {
      const isActive = record.id === activeProjectId;
      const versions = (record.versions || []).map((version, index) =>
        `<button type="button" data-project-action="restore" data-version="${index}">${escapeHTML(formatProjectDate(version.updated))}</button>`).join('');
      const named = (record.namedVersions || []).map(version =>
        `<button type="button" data-project-action="open-checkpoint" data-checkpoint-id="${escapeHTML(version.id)}">${escapeHTML(version.name)}<small>${escapeHTML(formatProjectDate(version.updated))}</small></button>`).join('');
      return `<article class="project-card" data-project-id="${escapeHTML(record.id)}" data-active="${isActive}">
        <button type="button" data-project-action="open" aria-label="Open ${escapeHTML(record.name)}"><img alt="" src="${escapeHTML(projectThumbnail(JSON.parse(record.document)))}" /></button>
        <form class="project-rename"><input class="project-name" aria-label="Project name" value="${escapeHTML(record.name)}" maxlength="80" /><button type="submit">Rename</button></form>
        <small>${isActive ? 'Open now · ' : ''}${record.lessonId ? 'Practice · ' : ''}${escapeHTML(formatProjectDate(record.updated))}</small>
        <div class="project-card-actions"><button type="button" data-project-action="open">Open</button><button type="button" data-project-action="duplicate">Duplicate</button></div>
        <details><summary>Save checkpoint</summary>
          <form class="project-checkpoint"><input aria-label="Checkpoint name" placeholder="e.g. Before filling" maxlength="80" required /><button type="submit">Save</button></form>
        </details>
        ${named ? `<details open><summary>Named checkpoints</summary><div class="project-versions">${named}</div></details>` : ''}
        ${versions ? `<details><summary>Earlier versions</summary><div class="project-versions">${versions}</div></details>` : ''}
      </article>`;
    }).join('');
    $('#projectsStatus').textContent = drawings.length ? '' : 'Create a drawing to begin your collection.';
  }
  async function runProjectAction(action, button) {
    if (projectBusy) return;
    projectBusy = true;
    if (button) button.disabled = true;
    try {
      await action();
    } catch (error) {
      console.warn('Forma Sacra project action failed', error);
      const message = 'Could not save or open this project. Your current drawing is still open.';
      $('#projectsStatus').textContent = message;
      $('#saveState').lastChild.textContent = ` ${message}`;
      if (!$('#projectsDialog').open) $('#projectsDialog').showModal();
    } finally {
      if (button) button.disabled = false;
      projectBusy = false;
    }
  }
  async function openProjectGallery() {
    setExportMenu(false); closeMobileTools(); closeMobileInspector();
    if (!$('#projectsDialog').open) $('#projectsDialog').showModal();
    $('#projectsStatus').textContent = 'Loading projects…';
    await runProjectAction(async () => { await saveGalleryProject(); await renderProjectGallery(); });
  }
  $('#openProjectsBtn').onclick = openProjectGallery;
  $('#galleryNewBtn').onclick = event => runProjectAction(startGalleryCanvas, event.currentTarget);
  $('#gallerySaveBackupBtn').onclick = () => exportDrawing('project');
  $('#projectsList').addEventListener('submit', event => {
    const checkpoint = event.target.closest('.project-checkpoint');
    if (checkpoint) {
      event.preventDefault();
      const input = checkpoint.querySelector('input'), name = input.value.trim();
      if (!name) { input.focus(); return; }
      const id = checkpoint.closest('[data-project-id]').dataset.projectId;
      runProjectAction(async () => {
        await saveGalleryProject();
        await projectTransaction('readwrite', store => {
          const current = store.get(id);
          current.onsuccess = () => {
            const record = current.result;
            if (!record) { current.transaction.abort(); return; }
            const version = { id: projectId(), name, updated: Date.now(), document: record.document };
            store.put({ ...record, namedVersions: [version, ...(record.namedVersions || [])] });
          };
          return current;
        });
        await renderProjectGallery();
        $('#projectsStatus').textContent = 'Checkpoint saved. Open it to create a separate copy.';
        const row = $$('[data-project-id]').find(card => card.dataset.projectId === id);
        row?.querySelector('[data-checkpoint-id]')?.focus();
      }, event.submitter);
      return;
    }
    const form = event.target.closest('.project-rename');
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector('input');
    const card = form.closest('[data-project-id]'), id = card.dataset.projectId, name = input.value.trim() || draftProjectName;
    runProjectAction(async () => {
      await projectTransaction('readwrite', store => {
        const current = store.get(id);
        current.onsuccess = () => { if (current.result) store.put({ ...current.result, name }); };
        return current;
      });
      if (id === activeProjectId) { activeProjectName = name; indexActiveProject(); }
      input.value = name;
      card.querySelector('button[data-project-action="open"]').setAttribute('aria-label', `Open ${name}`);
      $('#projectsStatus').textContent = 'Project renamed.';
    }, event.submitter);
  });
  $('#projectsList').addEventListener('click', event => {
    const button = event.target.closest('[data-project-action]');
    if (!button) return;
    const id = button.closest('[data-project-id]').dataset.projectId;
    runProjectAction(async () => {
      await saveGalleryProject(true);
      const record = await projectTransaction('readonly', store => store.get(id));
      if (!record) throw new Error('Project is missing.');
      const action = button.dataset.projectAction;
      if (action === 'open-checkpoint') {
        const version = record.namedVersions?.find(item => item.id === button.dataset.checkpointId);
        if (!version) throw new Error('Checkpoint is missing.');
        useGalleryProject({ id: projectId(), name: `${record.name} · ${version.name}`, document: version.document });
      } else if (action === 'restore' || action === 'duplicate') {
        const version = action === 'restore' ? record.versions[Number(button.dataset.version)] : null;
        if (action === 'restore' && !version) throw new Error('Version is missing.');
        useGalleryProject({ id: projectId(), name: `${record.name} · ${version ? 'restored' : 'copy'}`, document: version?.document || record.document });
      } else if (record.lessonId) {
        const returnId = practiceSession?.returnId || activeProjectId;
        useGalleryProject(record, { lessonId: record.lessonId, returnId, guides: true, mode: record.mode || 'practice', step: record.practiceStep });
      } else if (id !== activeProjectId) useGalleryProject(record);
      persistState();
      $('#projectsDialog').close();
    }, button);
  });

  function projectPayload() {
    return {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      app: 'Forma Sacra',
      savedAt: new Date().toISOString(),
      document: savedState(),
      history: projectHistory()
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
    const point = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
    const positive = value => Number.isFinite(value) && value > 0;
    const valid = shape => {
      if (shape.type === 'circle' || shape.type === 'polygon') {
        return point(shape.c) && positive(shape.r) && (shape.type === 'circle' ||
          (Number.isInteger(shape.sides) && shape.sides >= 3 && shape.sides <= 1024 && Number.isFinite(shape.angle)));
      }
      if (['line', 'measure', 'rectangle'].includes(shape.type)) return point(shape.a) && point(shape.b);
      if (shape.type === 'image' || shape.type === 'fill') return point(shape.c) && positive(shape.w) && positive(shape.h);
      if (!Array.isArray(shape.points) || shape.points.length < 2 || !shape.points.every(point)) return false;
      if (shape.type === 'triangle') return shape.points.length === 3;
      return shape.arcDirection === undefined ||
        (point(shape.c) && positive(shape.r) && Boolean(SectionGeometry.arc(shape)?.sweep));
    };
    if (!documentState.shapes.every(valid)) throw new Error('The project contains invalid geometry. The current drawing is still open.');

    return payload;
  }
  async function importProject(file) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { $('#saveState').lastChild.textContent = ' Project must be under 50 MB'; return; }
    $('#saveState').lastChild.textContent = ' Opening project…';
    try {
      const payload = validateProject(JSON.parse(await file.text())), documentState = payload.document;
      await saveGalleryProject(true);
      clearProjectInteraction();
      activeProjectId = projectId(); activeProjectName = file.name.replace(/\.(formasacra|synergy|json)$/i, '');
      practiceSession = null; learning.activeLessonId = null; saveLearning();
      state.undo = []; state.redo = []; state.selected = -1; state.multiSelected = []; state.draft = null; state.repeatMode = false; state.pasteGhosts = []; state.snapTargets = [];
      restoreDocument(documentState, true);
      loadProjectHistory({ history: payload.history });
      syncDocumentUI(); persistState(); draw();
      $('#saveState').lastChild.textContent = ' Project opened';
    } catch (error) {
      console.warn('Could not open drawing project', error);
      $('#saveState').lastChild.textContent = ` ${error.message || 'Project could not be opened'}`;
    } finally { $('#importInput').value = ''; }
  }

  function polar(radius, angle, center = { x: 0, y: 0 }) { return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }; }
  function arcPoints(center, radius, start, end, steps = 36) { return Array.from({ length: steps + 1 }, (_, index) => polar(radius, start + (end - start) * index / steps, center)); }
  function spiralPoints(scale, turns, growth = .12, mirror = 1) {
    return Array.from({ length: 181 }, (_, index) => { const angle = turns * Math.PI * 2 * index / 180, radius = scale * Math.exp(growth * angle); return { x: Math.cos(angle) * radius * mirror, y: Math.sin(angle) * radius }; });
  }
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const goldenGrowth = 2 * Math.log(goldenRatio) / Math.PI;
  const fibonacciTiles = [
    { x: 5, y: 5, side: 1, cx: 6, cy: 5, start: 2 },
    { x: 6, y: 5, side: 1, cx: 6, cy: 5, start: 1 },
    { x: 5, y: 3, side: 2, cx: 5, cy: 5, start: 0 },
    { x: 2, y: 3, side: 3, cx: 5, cy: 6, start: 3 },
    { x: 2, y: 6, side: 5, cx: 7, cy: 6, start: 2 },
    { x: 7, y: 3, side: 8, cx: 7, cy: 3, start: 1 }
  ];
  function fibonacciArc(tile, transform) {
    const center = transform(tile.cx, tile.cy);
    const radius = transform(tile.cx + tile.side, tile.cy).x - center.x;
    return arcPoints(center, radius, tile.start * Math.PI / 2, (tile.start - 1) * Math.PI / 2, 24);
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
      const row = Math.sqrt(3) / 2;
      [[0,0],[-.5,-row],[.5,-row],[-.5,0],[.5,0],[-.5,row],[.5,row]].forEach(([x,y]) => circle(x * radius, y * radius, radius));
    }
    if (name === 'flower') {
      for (let q = -2; q <= 2; q++) for (let s = -2; s <= 2; s++) { const t = -q - s; if (Math.max(Math.abs(q), Math.abs(s), Math.abs(t)) <= 2) circle(radius * (q + s / 2), radius * Math.sqrt(3) / 2 * s, radius); }
    }
    if (name === 'fruit' || name === 'metatron') {
      const points = [{ x: 0, y: 0 }];
      ring(radius * 2, 6, point => points.push(point));
      ring(radius * 4, 6, point => points.push(point));
      points.forEach(point => circle(point.x, point.y, radius));
      if (name === 'metatron') {
        for (let first = 0; first < points.length; first++) for (let second = first + 1; second < points.length; second++) {
          line(points[first], points[second], { width: Math.max(.7, state.strokeWidth * .6) });
        }
      }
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
    if (name === 'golden-rectangle') { const h=radius*2, w=h*goldenRatio; rectangle({x:-w/2,y:-h/2},{x:w/2,y:h/2}); line({x:w/2-h,y:-h/2},{x:w/2-h,y:h/2}); path(spiralPoints(radius*.05,2.4,goldenGrowth).map(point=>({x:point.x-w*.18,y:point.y+h*.16}))); }
    if (name === 'golden-spiral') { path(spiralPoints(radius*.08,2.8,goldenGrowth)); circle(0,0,radius*.12); }
    if (name === 'phi-spiral') { path(spiralPoints(radius*.07,2.65,goldenGrowth,1)); path(spiralPoints(radius*.07,2.65,goldenGrowth,-1)); }
    if (name === 'fibonacci') {
      const unit = radius * .22;
      const transform = (x, y) => ({ x: (x - 8.5) * unit, y: (y - 7) * unit });
      const points = [], joins = [];
      for (const tile of fibonacciTiles) {
        rectangle(transform(tile.x, tile.y), transform(tile.x + tile.side, tile.y + tile.side));
        const arc = fibonacciArc(tile, transform);
        joins.push(arc[0]);
        points.push(...(points.length ? arc.slice(1) : arc));
      }
      path(points, { snapPoints: [...joins, points.at(-1)] });
    }
    if (name === 'pi-circle') { const r=radius*1.3; circle(-radius*1.15,0,r); line({x:-radius*1.15-r,y:0},{x:-radius*1.15+r,y:0}); const start={x:radius*.45,y:0}, end={x:start.x+Math.PI*r*2,y:0}; line(start,end); for(let i=0;i<=3;i++) line({x:start.x+i*r*2,y:-radius*.16},{x:start.x+i*r*2,y:radius*.16},{width:Math.max(.7,state.strokeWidth*.7)}); }
    if (name === 'square-circle') { const r=radius*1.8, side=r*Math.sqrt(Math.PI); circle(0,0,r); rectangle({x:-side/2,y:-side/2},{x:side/2,y:side/2}); line({x:-r,y:0},{x:r,y:0}); }
    if (name === 'phyllotaxis') { const golden=Math.PI*(3-Math.sqrt(5)); for(let i=1;i<=100;i++){const p=polar(radius*.25*Math.sqrt(i),i*golden);circle(p.x,p.y,Math.max(1.7,radius*.045),{width:Math.max(.6,state.strokeWidth*.65)});} }

    if (!items.length) return;
    $('#patternLibrary').hidden = true;
    startPasteMode({ shapes: items, pattern });
  }

  let cymaticsMode = 'seal', cymaticsDesign = null, cymaticsDesignKey = '', cymaticsFrame = 0;
  let cymaticaTransfer = null, cymaticsLayerId = null, legacyCymaticsCount = 0, invalidCymaticaFile = false;
  const cymaticsTitle = ({ type, hz }) => (type === 'plate' ? 'Plate contours' : 'Frequency seal') + ' · ' + hz + ' Hz';
  function cymaticsMembers(layer) {
    const members = state.shapes.filter(shape => (shape.layerId || state.layers[0].id) === layer.id);
    if (layer.cymaticaShapeIds) return members.filter(shape => layer.cymaticaShapeIds.includes(shape.id));
    // v118 imports stored a recipe and shared name, before storing shape IDs.
    const label = cymaticsTitle(layer.cymatica);
    return members.filter(shape => shape.name === label && ['path', 'circle'].includes(shape.type));
  }
  function canReplaceCymatics(layer, members) {
    if (!layer || !layer.visible || layer.locked || layer.cymatica?.geometrySnapshot || !members.length) return false;
    if (!layer.cymaticaShapeIds && members.length !== legacyCymaticsCount) return false;
    const ids = new Set(members.map(shape => shape.id));
    return !state.links.some(link => ids.has(link.target) || ids.has(link.source) || ids.has(link.second));
  }
  function editCymaticsLayer() {
    const layer = activeLayer();
    let recipe;
    try { recipe = FormaSacraCymatics.readTransfer(JSON.stringify(layer.cymatica)); }
    catch { return; }
    openCymatics(false, recipe, layer);
  }
  let cymaticsOpenedFromLearn = false, toneContext = null, activeCymaticsTone = null;
  function setCymaticsMode(mode) {
    cymaticsMode = mode;
    const plate = mode === 'plate';
    $$('[data-cymatics-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cymaticsMode === mode)));
    $('#cymaticsSizeLabel').textContent = plate ? (cymaticaTransfer?.plate ? 'Plate width' : 'Plate side') : 'Seal diameter';
    $('#cymaticsNote').textContent = plate
      ? cymaticaTransfer?.plate
        ? 'Resizing preserves the plate’s proportions.'
        : 'Cymatica’s default square aluminum plate model. The lines show where modeled displacement is zero.'
      : 'Cymatica’s rosette design maps the entered frequency to a decorative pattern.';
    refreshCymatics();
  }
  function refreshCymatics() {
    if (cymaticsFrame) cancelAnimationFrame(cymaticsFrame);
    cymaticsFrame = 0;
    const input = $('#cymaticFrequency'), hz = input.valueAsNumber;
    const plate = cymaticsMode === 'plate' ? cymaticaTransfer?.plate : null;
    const snapshot = cymaticaTransfer?.geometry;
    const key = input.validity.valid ? cymaticsMode + ':' + hz : '';
    if (key !== cymaticsDesignKey) {
      cymaticsDesignKey = key;
      cymaticsDesign = snapshot ? {shapes:snapshot.shapes} : key ? (cymaticsMode === 'plate'
        ? FormaSacraCymatics.plateContours(hz, true, plate || undefined) : FormaSacraCymatics.frequencySeal(hz)) : null;
      const preview = $('#cymaticsPreview');
      const halfHeight = .58 * (plate ? plate.height / plate.width : 1);
      preview.setAttribute('viewBox', '-.58 ' + -halfHeight + ' 1.16 ' + 2 * halfHeight);
      preview.innerHTML = cymaticsDesign?.shapes.map(shape => svgShapeMarkup({ ...shape, color: state.stroke, width: .004 })).join('') || '';
    }
    $('#hearCymaticBtn').disabled = !key;
    const canPlace = Boolean(!invalidCymaticaFile && cymaticsDesign?.shapes.length && $('#cymaticsSize').validity.valid);
    $('#generateCymaticBtn').disabled = !canPlace;
    const layer = state.layers.find(item => item.id === cymaticsLayerId);
    const replace = $('#replaceCymaticsLayer');
    replace.hidden = !layer;
    replace.disabled = !canPlace || !layer || !canReplaceCymatics(layer, cymaticsMembers(layer));
    $('#cymaticsEditNote').hidden = !layer;
    if (layer) $('#cymaticsEditNote').textContent = replace.disabled && canPlace
      ? 'Place a variation to keep hidden, locked, linked, or unidentifiable geometry intact.'
      : 'Replace regenerates the original shapes at their current center. Other shapes on the layer stay in place.';
    $$('[data-cymatics-hz]').forEach(button => {
      button.setAttribute('aria-pressed', String(Boolean(key) && Number(button.dataset.cymaticsHz) === hz));
    });
    const caption = $('#cymaticsCaption');
    const summary = snapshot ? `${hz} Hz · ${snapshot.shapes.length - 1} imported contours · editable on a new layer` : !cymaticsDesign ? 'Enter a frequency from 20 to 12000 Hz to see its pattern.' :
      cymaticsMode === 'plate'
        ? 'Nearest modeled mode ' + cymaticsDesign.m + ' × ' + cymaticsDesign.n + ' at ' +
          cymaticsDesign.resonance.toFixed(1) + ' Hz · ' + cymaticsDesign.contours + ' contours'
        : cymaticsDesign.petals + ' petals · ' + cymaticsDesign.rings + ' rings';
    if (caption.textContent !== summary) caption.textContent = summary;
  }
  function openCymatics(fromLearn = false, transfer = null, editingLayer = null) {
    cymaticaTransfer = transfer;
    invalidCymaticaFile = false;
    cymaticsLayerId = editingLayer?.id || null;
    legacyCymaticsCount = 0;
    if (editingLayer && !editingLayer.cymaticaShapeIds && transfer) {
      const source = transfer.type === 'plate' ? FormaSacraCymatics.plateContours(transfer.hz, true, transfer.plate) : FormaSacraCymatics.frequencySeal(transfer.hz);
      legacyCymaticsCount = source.shapes.length;
    }
    $('#generateCymaticBtn').textContent = cymaticsLayerId ? 'Place a variation' : 'Place on canvas';
    const transferInfo = $('#cymaticaTransferInfo');
    transferInfo.hidden = !transfer;
    const plate = transfer?.plate;
    const snapshot = transfer?.geometry;
    $('#cymaticFrequency').readOnly = Boolean(snapshot);
    $$('[data-cymatics-mode], [data-cymatics-hz]').forEach(button => { button.disabled = Boolean(snapshot); });
    if (transfer) {
      $('#cymaticFrequency').value = transfer.hz;
      if (plate) {
        $('#cymaticsUnit').value = 'mm';
        $('#cymaticsSize').value = snapshot?.widthMm ?? plate.width * 1000;
      }
      const supports = { center: 'center-driven, free edge', free: 'free edge', simply: 'simply supported', clamped: 'clamped' };
      transferInfo.textContent = plate
        ? (editingLayer ? 'Layer settings · ' : 'From Cymatica · ') + plate.materialKey + ' · ' + Number((plate.width * 1000).toFixed(3)) + ' × ' +
          Number((plate.height * 1000).toFixed(3)) + ' × ' + Number((plate.thickness * 1000).toFixed(3)) +
          ' mm · ' + supports[plate.boundary] + ' · Q ' + plate.quality + ' · Driver ' +
          Number((plate.driverX * 100).toFixed(2)) + '%, ' + Number((plate.driverY * 100).toFixed(2)) + '%'
        : editingLayer ? 'Frequency seal saved on this layer.' : 'Frequency seal sent from Cymatica.';
    }
    cymaticsOpenedFromLearn = fromLearn;
    if (fromLearn) closeLearning();
    dismissActionDrawer(false);
    if (!$('#cymaticsSize').value) {
      $('#cymaticsUnit').value = state.units;
      $('#cymaticsSize').value = Number(fromWorldUnits(toWorldUnits(state.starterSize, state.starterUnit), state.units).toPrecision(12));
    }
    if (editingLayer) {
      const members = cymaticsMembers(editingLayer);
      const frame = transfer.type === 'plate' ? members.find(shape => shape.closed && shape.points?.length === 4) : null;
      const bounds = shapeGroupBounds(members);
      const width = frame ? dist(frame.points[0], frame.points[1]) : bounds.right - bounds.left;
      if (width > 0) $('#cymaticsSize').value = Number(fromWorldUnits(width, $('#cymaticsUnit').value).toPrecision(12));
    }
    $('#cymaticsUnit').dataset.previousUnit = $('#cymaticsUnit').value;
    updateCymaticsSizeRange();
    cymaticsDesignKey = '';
    $('#cymaticsStatus').textContent = '';
    setCymaticsMode(transfer?.type || (fromLearn ? 'plate' : cymaticsMode));
    if (snapshot) $('#cymaticsNote').textContent = 'Uses the paths in this file. To try another frequency, export it from Cymatica and import as a new layer.';
    $('#cymaticsDialog').returnValue = '';
    if (!$('#cymaticsDialog').open) $('#cymaticsDialog').showModal();
  }
  function openCymaticaTransfer(raw) {
    let transfer;
    try {
      transfer = FormaSacraCymatics.readTransfer(raw);
    } catch {
      openCymatics();
      invalidCymaticaFile = true;
      refreshCymatics();
      $('#cymaticsStatus').textContent = 'Could not read this Cymatica transfer. Send the pattern again or import a new .cymatica file.';
      return;
    }
    openCymatics(false, transfer);
  }
  function openCymaticaLink() {
    const hash = location.hash;
    if (!hash.startsWith('#cymatica=')) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    openCymaticaTransfer(new URLSearchParams(hash.slice(1)).get('cymatica'));
  }
  async function importCymaticaTransfer(file) {
    $('#importInput').value = '';
    try {
      openCymaticaTransfer(file.size <= 1024 * 1024 ? await file.text() : null);
    } catch {
      openCymaticaTransfer(null);
    }
  }
  function placeCymatics(event) {
    event.preventDefault();
    refreshCymatics();
    if (invalidCymaticaFile || !cymaticsDesign?.shapes.length || !event.currentTarget.reportValidity()) return;
    const hz = $('#cymaticFrequency').valueAsNumber;
    const scale = toWorldUnits($('#cymaticsSize').valueAsNumber, $('#cymaticsUnit').value);
    const name = cymaticsTitle({ type: cymaticsMode, hz });
    const layer = state.layers.find(item => item.id === cymaticsLayerId);
    const members = layer ? cymaticsMembers(layer) : [];
    const style = members[0];
    const shapes = cymaticsDesign.shapes.map(shape => ({
      ...scaledShape(shape, scale, { x: 0, y: 0 }), name,
      color: style?.color || state.stroke, width: style?.width || state.strokeWidth
    }));
    const cymatica = { format: 'cymatica', version: 1, type: cymaticsMode, hz };
    if (cymaticsMode === 'plate') cymatica.plate = cymaticaTransfer?.plate || FormaSacraCymatics.defaultPlate;
    if (cymaticaTransfer?.geometry) cymatica.geometrySnapshot = { version: 2, sourceWidthMm: cymaticaTransfer.geometry.widthMm };
    const replacing = event.submitter?.id === 'replaceCymaticsLayer';
    if (replacing && !canReplaceCymatics(layer, members)) return;
    cymaticsOpenedFromLearn = false;
    $('#cymaticsDialog').close('place');
    if (replacing) {
      snapshot();
      const center = boundsCenter(shapeGroupBounds(members));
      const removed = new Set(members);
      const inserted = shapes.map(shape => ensureShapeId({ ...translatedShape(shape, center.x, center.y), layerId: layer.id }));
      const insertionPoint = state.shapes.indexOf(members[0]);
      state.shapes = state.shapes.filter(shape => !removed.has(shape));
      state.shapes.splice(insertionPoint, 0, ...inserted);
      if (layer.name === cymaticsTitle(layer.cymatica)) layer.name = name;
      layer.cymatica = cymatica;
      layer.cymaticaShapeIds = inserted.map(shape => shape.id);
      state.activeLayerId = layer.id;
      setTool('lasso', { redraw: false });
      state.multiSelected = inserted.map((_, index) => insertionPoint + index);
      renderLayers(); scheduleSave(); draw();
      $('#editCymaticsLayer').focus({ preventScroll: true });
      return;
    }
    startPasteMode({ shapes, pattern: { name, cymatica } });
    $('#pastePreviewBtn').focus({ preventScroll: true });
  }
  function stopCymaticsTone() {
    if (activeCymaticsTone) {
      activeCymaticsTone.stop();
      activeCymaticsTone = null;
    }
  }
  async function playCymaticsTone() {
    const hz = $('#cymaticFrequency').valueAsNumber, button = $('#hearCymaticBtn');
    if (!$('#cymaticFrequency').validity.valid || button.disabled) return;
    stopCymaticsTone();
    button.disabled = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      toneContext ||= new Audio();
      await toneContext.resume();
      if (!$('#cymaticsDialog').open) return;
      const tone = toneContext.createOscillator(), gain = toneContext.createGain(), now = toneContext.currentTime;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.055, now + .08);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .85);
      tone.connect(gain).connect(toneContext.destination);
      tone.onended = () => {
        tone.disconnect();
        gain.disconnect();
        if (tone === activeCymaticsTone) activeCymaticsTone = null;
      };
      activeCymaticsTone = tone;
      tone.start(now);
      tone.stop(now + .9);
      $('#cymaticsStatus').textContent = '';
    } catch {
      $('#cymaticsStatus').textContent = 'Tone playback is unavailable in this browser.';
    } finally {
      button.disabled = !$('#cymaticFrequency').validity.valid;
    }
  }
  function changeCymaticsUnit(event) {
    const select = event.currentTarget, input = $('#cymaticsSize');
    const previous = select.dataset.previousUnit;
    if (previous && input.validity.valid) {
      const converted = fromWorldUnits(toWorldUnits(input.valueAsNumber, previous), select.value);
      input.value = Number(converted.toPrecision(12));
    }
    select.dataset.previousUnit = select.value;
    updateCymaticsSizeRange();
    refreshCymatics();
  }
  function updateCymaticsSizeRange() {
    const input = $('#cymaticsSize'), unit = $('#cymaticsUnit').value;
    input.min = Number(fromWorldUnits(.01, unit).toPrecision(12));
    input.max = Number(fromWorldUnits(960000, unit).toPrecision(12));
  }

  function fabricationRole(layer) {
    if (layer?.guide) return 'guide';
    return ['cut','engrave'].includes(layer?.role) ? layer.role : 'artwork';
  }
  function fabricationSummary(shapes, unit) {
    const names = {cut:'Cut', engrave:'Engrave', guide:'Guide', artwork:'Artwork'};
    const groups = new Map();
    for (const shape of shapes) {
      const layer=layerForShape(shape), role=fabricationRole(layer), key=layer?.id || '';
      if (!groups.has(key)) groups.set(key,{role,name:layer?.name || 'Geometry',shapes:[]});
      groups.get(key).shapes.push(shape);
    }
    return [...groups.values()].map(group=>{
      const b=vectorGeometryBounds(group.shapes);
      const size=n=>Number(fromWorldUnits(n,unit).toFixed(3));
      return `${names[group.role]} · ${group.name} · ${group.shapes.length} entities · ${size(b.maxX-b.minX)} × ${size(b.maxY-b.minY)} ${unit}`;
    }).join(' | ');
  }
  function visibleShapes() { return state.shapes.filter(layerShowsShape).sort((first, second) => (first.type === 'fill' ? -1 : 0) - (second.type === 'fill' ? -1 : 0)); }
  function outputShapes(includeGuides = false) {
    return visibleShapes().filter(shape => includeGuides || layerForShape(shape)?.guide !== true);
  }
  function staleExportWarning(shapes) {
    const count = shapes.filter(shape => staleLinkedGeometry.has(shape.id)).length;
    return count ? `Stale linked geometry: ${count} affected ${count === 1 ? 'shape uses its' : 'shapes use their'} last valid position.` : '';
  }
  function confirmStaleExport(shapes) {
    const warning = staleExportWarning(shapes);
    return !warning || window.confirm(warning + ' Continue with this output?');
  }
  function vectorShapes(includeGuides = $('#exportGuides').checked) {
    return outputShapes(includeGuides).filter(shape => !['image', 'fill', 'measure'].includes(shape.type));
  }
  function vectorGeometryBounds(shapes) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const shape of shapes) {
      const segments = shapeSegments(shape);
      const arc = shape.arcDirection && SectionGeometry.arc(shape);
      const points = arc ? SectionGeometry.extrema(arc) : segments.flatMap(({ a, b }) => [a, b]);
      if (!points.length) {
        const { left, right, top, bottom } = shapeBounds(shape);
        points.push({ x: left, y: top }, { x: right, y: bottom });
      }
      for (const { x, y } of points) {
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
    return { minX, minY, maxX, maxY };
  }
  function svgBounds(shapes) {
    const artboard = canvasWorldSize();
    if (artboard) return { minX: -artboard.width / 2, minY: -artboard.height / 2, width: artboard.width, height: artboard.height };
    const bounds = vectorGeometryBounds(shapes);
    return { minX: bounds.minX - 30, minY: bounds.minY - 30, width: bounds.maxX - bounds.minX + 60, height: bounds.maxY - bounds.minY + 60 };
  }
  function svgShapeMarkup(shape, construction = false) {
    const color = construction ? "#252138" : normalizeHex(shape.color) || "#6b5874";
    const common = `fill="none" stroke="${color}" stroke-width="${Number(shape.width) || 1}"`;
    if (shape.type === 'circle') return `<circle cx="${Number(shape.c.x)}" cy="${Number(shape.c.y)}" r="${Number(shape.r)}" ${common}/>`;
    if (shape.type === 'line' || shape.type === 'measure') return `<line x1="${Number(shape.a.x)}" y1="${Number(shape.a.y)}" x2="${Number(shape.b.x)}" y2="${Number(shape.b.y)}" ${common}${shape.type === 'measure' ? ' stroke-dasharray="5 4"' : ''}/>`;
    if (shape.type === 'polygon') {
      const polygonPoints = Array.from({ length: shape.sides }, (_, i) => `${Number(shape.c.x) + Math.cos(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r},${Number(shape.c.y) + Math.sin(shape.angle + i * Math.PI * 2 / shape.sides) * shape.r}`).join(' ');
      return `<polygon points="${polygonPoints}" ${common}/>`;
    }
    if (shape.type === 'triangle') return `<polygon points="${shape.points.map(point => `${Number(point.x)},${Number(point.y)}`).join(' ')}" ${common}/>`;
    const arc = shape.arcDirection && SectionGeometry.arc(shape);
    if (arc) {
      const start = SectionGeometry.at(arc, 0), end = SectionGeometry.at(arc, 1);
      return `<path d="M ${start.x} ${start.y} A ${arc.r} ${arc.r} 0 ${Math.abs(arc.sweep) > Math.PI ? 1 : 0} ${arc.sweep > 0 ? 1 : 0} ${end.x} ${end.y}" ${common}/>`;
    }
    if (shape.type === 'path') return `<${shape.closed ? 'polygon' : 'polyline'} points="${shape.points.map(point => `${Number(point.x)},${Number(point.y)}`).join(' ')}" ${common}/>`;
    if (shape.type === 'image' || shape.type === 'fill') {
      if (typeof shape.src !== 'string' || !/^data:image\/(png|jpe?g|webp|gif|bmp|svg\+xml)(?:[;,])/i.test(shape.src)) return '';
      const rotation = shape.rotation ? ` transform="rotate(${shape.rotation * 180 / Math.PI} ${Number(shape.c.x)} ${Number(shape.c.y)})"` : '';
      return `<image href="${escapeHTML(shape.src)}" x="${shape.c.x - shape.w / 2}" y="${shape.c.y - shape.h / 2}" width="${Number(shape.w)}" height="${Number(shape.h)}" opacity="${Number(shape.opacity ?? (shape.type === 'fill' ? 1 : .45))}"${rotation}/>`;
    }
    if (shape.type === 'rectangle') return `<polygon points="${boxCorners(shape).map(point => `${Number(point.x)},${Number(point.y)}`).join(' ')}" ${common}/>`;
    return '';
  }
  function svgMarkup(geometryOnly = false, unit = 'in', includeGuides = geometryOnly && $('#exportGuides').checked) {
    const shapes = geometryOnly ? vectorShapes(includeGuides) : outputShapes(includeGuides);
    if (!shapes.length) return '';
    const { minX, minY, width, height } = svgBounds(shapes);
    const groups=[];
    for (const shape of shapes) {
      const layer=layerForShape(shape), last=groups.at(-1);
      if (!last || last.layer!==layer) groups.push({layer,items:[]});
      groups.at(-1).items.push(svgShapeMarkup(shape));
    }
    const elements=groups.map(({layer,items})=>
      `<g data-role="${fabricationRole(layer)}" aria-label="${escapeHTML(layer?.name || 'Geometry')}">${items.join('')}</g>`).join('');
    const dimensions = geometryOnly ? `width="${fromWorldUnits(width, unit)}${unit}" height="${fromWorldUnits(height, unit)}${unit}"` : `width="${width}" height="${height}"`;
    const background = geometryOnly ? '' : `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#0d0b13"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" ${dimensions}>${background}${elements}</svg>`;
  }
  function vectorPreflight(shapes, gapLimit = $('#gapTolerance').value) {
    const coordinate = value => Math.round(value * 1e5);
    const pointKey = point => `${coordinate(point.x)},${coordinate(point.y)}`;
    const segments = new Set(), circles = new Set(), arcs = new Set(), endpoints = new Map();
    const duplicateGeometry = [];
    function registerEdge({ a, b }) {
      const first = pointKey(a), second = pointKey(b);
      if (first === second) return;
      const key = [first, second].sort().join('/');
      if (segments.has(key)) {
        duplicateGeometry.push({ type: 'line', a, b });
        return;
      }
      segments.add(key);
      for (const [point, id] of [[a, first], [b, second]]) {
        const entry = endpoints.get(id);
        if (entry) entry.count++;
        else endpoints.set(id, { point, count: 1 });
      }
    }
    for (const shape of shapes) {
      const arc = shape.arcDirection && SectionGeometry.arc(shape);
      if (arc) {
        const ends = [SectionGeometry.at(arc, 0), SectionGeometry.at(arc, 1)];
        const key = [pointKey(arc.c), coordinate(arc.r), pointKey(SectionGeometry.at(arc, .5)),
          ...ends.map(pointKey).sort()].join('/');
        if (arcs.has(key)) duplicateGeometry.push(shape);
        else for (const point of ends) {
          const id = pointKey(point), entry = endpoints.get(id);
          if (entry) entry.count++;
          else endpoints.set(id, { point, count: 1 });
        }
        arcs.add(key);
      } else if (shape.type === 'circle') {
        const key = `${pointKey(shape.c)}/${coordinate(shape.r)}`;
        if (circles.has(key)) duplicateGeometry.push(shape);
        circles.add(key);
      } else shapeSegments(shape).forEach(registerEdge);
    }
    const openPoints = [...endpoints.values()].filter(entry => entry.count % 2).map(entry => entry.point);
    const tolerance = Math.min(10, Math.max(.001, Number(gapLimit) || .1));
    const gaps = SectionGeometry.nearGaps(openPoints, tolerance / unitFactors.mm);
    const cuts = SectionGeometry.cutFindings(shapes.map(sectionEdges));
    return { duplicates: duplicateGeometry.length, openEnds: openPoints.length, duplicateGeometry, openPoints, gaps, ...cuts };
  }
  let canvasFindings = null, gapIndex = -1, findingIndex = -1;
  let contourMode = false, focusedContour = null;
  const cutShapes = () => vectorShapes(false).filter(shape => fabricationRole(layerForShape(shape)) === 'cut');
  const currentFindingShapes = () => contourMode ? cutShapes() : vectorShapes();
  const gapMillimeters = size => Number((size * unitFactors.mm).toPrecision(5));
  const segmentCenter = ({ a, b }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  function findingsSummary({ openEnds, gaps, duplicates, overlaps, selfCrossings, limited }) {
    return `${openEnds} open ends · ${gaps.length} nearby gaps · ${duplicates} duplicates · ${overlaps.length} partial line overlaps · ${selfCrossings.length} self-crossings` +
      (limited ? ' · overlap and crossing scan limited to 1,500 edges' : '');
  }
  function contourItems({ gaps, openPoints, duplicateGeometry, overlaps, selfCrossings }) {
    return [
      ...gaps.map(({ a, b, size }, i) => ({ label: `Gap ${i + 1} · ${gapMillimeters(size)} mm`,
        point: segmentCenter({ a, b }), zoom: Math.min(512, 45 / size), segment: { a, b } })),
      ...openPoints.map((point, i) => ({ label: `Open end ${i + 1}`, point })),
      ...duplicateGeometry.map((shape, i) => ({ label: `Duplicate ${shape.type === 'path' ? 'arc' : shape.type} ${i + 1}`,
        point: shape.type === 'line' ? segmentCenter(shape) : SectionGeometry.at(SectionGeometry.arc(shape), .5) })),
      ...overlaps.map((edge, i) => ({ label: `Partial overlap ${i + 1}`, point: segmentCenter(edge) })),
      ...selfCrossings.map((point, i) => ({ label: `Self-crossing ${i + 1}`, point }))
    ];
  }
  function centerFinding(point, zoom = state.zoom) {
    if (zoomAnimation) { cancelAnimationFrame(zoomAnimation); zoomAnimation = 0; }
    state.zoom = zoomTarget = zoom;
    state.pan = {x:-point.x*zoom,y:-point.y*zoom};
    updateZoom(); draw();
  }
  $('#nextFinding').onclick = () => {
    const points = [...canvasFindings.openPoints, ...canvasFindings.selfCrossings,
      ...canvasFindings.overlaps.map(({a,b})=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})),
      ...canvasFindings.duplicateGeometry.map(shapeAnchor)];
    if (points.length) centerFinding(points[++findingIndex % points.length],Math.max(state.zoom,2));
  };
  $('#nextGap').onclick = () => {
    const {gaps}=canvasFindings;
    if (!gaps.length) return;
    gapIndex=(gapIndex+1)%gaps.length;
    const {a,b,size}=gaps[gapIndex];
    centerFinding({x:(a.x+b.x)/2,y:(a.y+b.y)/2},Math.min(512,Math.max(state.zoom,45/size)));
  };
  $('#joinGap').onclick = () => {
    const gap = canvasFindings?.gaps[gapIndex];
    if (!gap) return;
    snapshot(); ensureWritableLayer();
    state.shapes.push(ensureShapeId({type:'line',a:{...gap.a},b:{...gap.b},layerId:state.activeLayerId,color:state.stroke,width:state.strokeWidth}));
    gapIndex=-1; scheduleSave(); draw();
  };
  function drawVectorFindings() {
    if (!canvasFindings || state.exporting) return;
    const shapes = currentFindingShapes();
    if (canvasFindings.shapes.length !== shapes.length || shapes.some((shape, index) => shape !== canvasFindings.shapes[index])) {
      canvasFindings = { shapes, ...vectorPreflight(shapes, contourMode ? $('#cutGapTolerance').value : undefined) };
      gapIndex = findingIndex = -1;
      focusedContour = null;
    }
    const { duplicates, openEnds, duplicateGeometry, openPoints, gaps, overlaps, selfCrossings } = canvasFindings;
    const current = gaps[gapIndex];
    $('#nextGap').hidden = contourMode || !gaps.length;
    $('#nextFinding').hidden = contourMode || !(openEnds || duplicates || overlaps.length || selfCrossings.length);
    $('#joinGap').hidden = contourMode || !current;
    const summary = focusedContour?.label || (current ? `Gap ${gapIndex + 1} of ${gaps.length} · ${gapMillimeters(current.size)} mm. Bridge adds a line between the ends.` :
      findingsSummary(canvasFindings));
    const status = $('#exportFindingStatus');
    if (status.textContent !== summary) status.textContent = summary;
    ctx.save();
    ctx.strokeStyle = '#ff7ba7';
    ctx.lineWidth = 3 / state.zoom;
    ctx.setLineDash([7 / state.zoom, 4 / state.zoom]);
    for (const shape of duplicateGeometry) {
      ctx.beginPath();
      const arc = SectionGeometry.arc(shape);
      if (arc) ctx.arc(arc.c.x, arc.c.y, arc.r, arc.start, arc.start + arc.sweep, arc.sweep < 0);
      else { ctx.moveTo(shape.a.x, shape.a.y); ctx.lineTo(shape.b.x, shape.b.y); }
      ctx.stroke();
    }
    for (const {a,b} of overlaps) {
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
    }
    const markedGaps = contourMode ? gaps : current ? [current] : [];
    ctx.strokeStyle = '#ffdc84';
    for (const { a, b } of markedGaps) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.strokeStyle = '#ff7ba7';
    for (const p of selfCrossings) {
      ctx.beginPath(); ctx.arc(p.x,p.y,8/state.zoom,0,Math.PI*2); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffdc84';
    ctx.lineWidth = 2 / state.zoom;
    for (const point of openPoints) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6 / state.zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (focusedContour) {
      const { point, segment } = focusedContour;
      ctx.strokeStyle = '#a5f6d4';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 13 / state.zoom, 0, Math.PI * 2);
      if (segment) {
        ctx.moveTo(segment.a.x, segment.a.y);
        ctx.lineTo(segment.b.x, segment.b.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function setVectorFindings(visible, contours = false, scan = null) {
    gapIndex = findingIndex = -1;
    contourMode = visible && contours;
    focusedContour = null;
    const shapes = visible ? currentFindingShapes() : [];
    canvasFindings = visible ? { shapes, ...(scan || vectorPreflight(shapes)) } : null;
    $('#reopenContourCheck').hidden = !contourMode;
    $('#exportFindingBar').hidden = !visible;
    draw();
  }
  function dxfMarkup(shapes, unit) {
    const bounds = svgBounds(shapes), pairs = [];
    const add = (...entries) => pairs.push(...entries);
    const scale = unitFactors[unit];
    const x = point => (point.x - bounds.minX) * scale;
    const y = point => (bounds.minY + bounds.height - point.y) * scale;
    let nextHandle = 32;
    const names = new Map(), roles = {cut:1,engrave:5,guide:8};
    for (const shape of shapes) {
      const layer=layerForShape(shape), role=fabricationRole(layer);
      if (role==='artwork' || names.has(layer.id)) continue;
      names.set(layer.id,{name:`${role.toUpperCase()}-${names.size+1}`,color:roles[role]});
    }
    function entity(type, subclass, shape) {
      const layer=layerForShape(shape);
      add(0, type, 5, (nextHandle++).toString(16).toUpperCase(), 100, 'AcDbEntity', 8, names.get(layer?.id)?.name || '0', 100, subclass);
    }
    add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015',
      9, '$INSUNITS', 70, unit === 'mm' ? 4 : 1, 9, '$MEASUREMENT', 70, unit === 'mm' ? 1 : 0,
      9, '$HANDSEED', 5, '100000', 0, 'ENDSEC');
    if (names.size) {
      add(0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',5,'10',100,'AcDbSymbolTable',70,names.size+1);
      const table=[{name:'0',color:7},...names.values()];
      for (const {name,color} of table) add(0,'LAYER',5,(nextHandle++).toString(16).toUpperCase(),330,'10',
        100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,name,70,0,62,color,6,'CONTINUOUS');
      add(0,'ENDTAB',0,'ENDSEC');
    }
    add(0,'SECTION',2,'ENTITIES');
    for (const shape of shapes) {
      if (shape.type === 'circle') {
        entity('CIRCLE', 'AcDbCircle', shape);
        add(10, x(shape.c), 20, y(shape.c), 30, 0, 40, shape.r * scale);
        continue;
      }
      const arc = shape.arcDirection && SectionGeometry.arc(shape);
      if (arc) {
        const degrees = angle => ((-angle * 180 / Math.PI) % 360 + 360) % 360;
        const end = arc.start + arc.sweep;
        entity('ARC', 'AcDbCircle', shape);
        add(10, x(arc.c), 20, y(arc.c), 30, 0, 40, arc.r * scale, 100, 'AcDbArc',
          50, degrees(arc.sweep > 0 ? end : arc.start), 51, degrees(arc.sweep > 0 ? arc.start : end));
        continue;
      }
      const segments = shapeSegments(shape);
      if (!segments.length) continue;
      if (shape.type === 'line') {
        entity('LINE', 'AcDbLine', shape);
        add(10, x(shape.a), 20, y(shape.a), 30, 0, 11, x(shape.b), 21, y(shape.b), 31, 0);
        continue;
      }
      const closed = shape.type !== 'path' || shape.closed;
      const points = segments.map(segment => segment.a);
      if (!closed) points.push(segments.at(-1).b);
      entity('LWPOLYLINE', 'AcDbPolyline', shape);
      add(90, points.length, 70, closed ? 1 : 0);
      for (const point of points) add(10, x(point), 20, y(point));
    }
    add(0, 'ENDSEC', 0, 'EOF');
    return pairs.join('\r\n') + '\r\n';
  }
  function vectorPdf(shapes, bounds = svgBounds(shapes), labels = []) {
    const ratio = 72 / 96;
    const number = value => Number(value.toFixed(6));
    const toPage = point => `${number((point.x - bounds.minX) * ratio)} ${number((bounds.minY + bounds.height - point.y) * ratio)}`;
    const commands = ['1 J 1 j'];
    let dashed = false;
    for (const shape of shapes) {
      const fold = labels.length > 0 && shape.fold === true;
      if (fold !== dashed) {
        dashed = fold;
        commands.push(dashed ? '[4 3] 0 d' : '[] 0 d');
      }
      const color = (normalizeHex(shape.color) || '#6b5874').slice(1);
      const rgb = color.match(/../g).map(channel => number(parseInt(channel, 16) / 255));
      commands.push(`${rgb.join(' ')} RG ${number((Number(shape.width) || 1) * ratio)} w`);
      const arc = SectionGeometry.arc(shape);
      if (arc) {
        commands.push(`${toPage(SectionGeometry.at(arc, 0))} m`);
        for (const cubic of SectionGeometry.cubics(arc)) commands.push(`${cubic.map(toPage).join(' ')} c`);
        commands.push(arc.loop ? 'h S' : 'S');
        continue;
      }
      const segments = shapeSegments(shape);
      if (!segments.length) continue;
      commands.push(`${toPage(segments[0].a)} m`);
      for (const { b } of segments) commands.push(`${toPage(b)} l`);
      commands.push(shape.type === 'line' || (shape.type === 'path' && !shape.closed) ? 'S' : 'h S');
    }
    for (const label of labels) {
      const text = label.text.replace(/[^ -~]/g, '').replace(/[\\()]/g, char => '\\' + char);
      const x = label.x - (label.centered ? text.length * label.size * .37 : 0);
      commands.push(`BT /F1 ${label.size} Tf 0 g ${toPage({ x, y: label.y })} Td (${text}) Tj ET`);
    }
    const stream = commands.join('\n') + '\n';
    const font = labels.length ? '/Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >>' : '';
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(bounds.width * ratio)} ${number(bounds.height * ratio)}] /Resources << ${font} >> /Contents 4 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`
    ];
    // The generated PDF syntax and stream contain only ASCII. String lengths are byte offsets.
    let pdf = '%PDF-1.4\n';
    const offsets = objects.map((object, index) => {
      const offset = pdf.length;
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
      return offset;
    });
    const table = pdf.length;
    const entries = offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
    return pdf + `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  }
  const printPapers = { letter: [816, 1056], a4: [210 * 96 / 25.4, 297 * 96 / 25.4] };
  let printMarkup = '', printPreviewUrl = '';
  function artworkBounds(shapes, margin = 12) {
    const bounds = shapeGroupBounds(shapes);
    const padding = Math.max(margin, ...shapes.map(shape => (Number(shape.width) || 1) / 2 + 1));
    return {
      minX: bounds.left - padding, minY: bounds.top - padding,
      width: Math.max(1, bounds.right - bounds.left + 2 * padding),
      height: Math.max(1, bounds.bottom - bounds.top + 2 * padding)
    };
  }
  function printShapes() {
    const construction = $('#printMode').value === 'construction';
    return outputShapes(construction).filter(shape => construction
      ? !['image', 'fill'].includes(shape.type) : shape.type !== 'measure');
  }
  function updatePrintPreview() {
    const construction = $('#printMode').value === 'construction', actual = $('#printScale').value === 'actual';
    const page = printPapers[$('#printPaper').value];
    const [width, height] = $('#printOrientation').value === 'landscape' ? [...page].reverse() : page;
    const shapes = printShapes();
    const showCalibration = $('#printCalibration').checked, margin = 38.4, footer = showCalibration ? 114 : 0;
    const availableWidth = width - 2 * margin, availableHeight = height - 2 * margin - footer;
    const bounds = shapes.length ? artworkBounds(shapes) : null;
    const fit = bounds ? Math.min(availableWidth / bounds.width, availableHeight / bounds.height) : 1;
    const scale = actual ? 1 : fit;
    const fits = Boolean(bounds) && (!actual || fit >= 1);
    const geometry = shapes.length ? vectorGeometryBounds(shapes) : null;
    const unit = $('#printUnits').value;
    const size = (factor = 1) => {
      const dimension = value => Number(fromWorldUnits(value * factor, unit).toFixed(3));
      return `${dimension(geometry.maxX - geometry.minX)} × ${dimension(geometry.maxY - geometry.minY)} ${unit}`;
    };
    const x = bounds ? (width - bounds.width * scale) / 2 - bounds.minX * scale : 0;
    const y = bounds ? margin + (availableHeight - bounds.height * scale) / 2 - bounds.minY * scale : 0;
    const marks = showCalibration
      ? `<g fill="none" stroke="#282431" stroke-width="1"><rect x="${margin}" y="${height - margin - 96}" width="96" height="96"/></g>
         <text x="${margin + 112}" y="${height - margin - 48}" font-size="14" fill="#282431" font-family="sans-serif">1 in · 25.4 mm at 100%</text>` : '';
    printMarkup = fits ? `<svg xmlns="http://www.w3.org/2000/svg" width="${width / 96}in" height="${height / 96}in" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="white"/>
      <g transform="translate(${x} ${y}) scale(${scale})">${shapes.map(shape => svgShapeMarkup(shape, construction)).join('')}</g>${marks}</svg>` : '';
    const preview = $('#printPreview');
    if (printPreviewUrl) URL.revokeObjectURL(printPreviewUrl);
    printPreviewUrl = printMarkup ? URL.createObjectURL(new Blob([printMarkup], { type: 'image/svg+xml' })) : '';
    if (printPreviewUrl) preview.src = printPreviewUrl;
    else preview.removeAttribute('src');
    preview.hidden = !fits;
    const guides = construction ? 'Guide layers included.' : 'Guide layers excluded.';
    const scaleSummary = actual || !geometry ? 'Artwork scale 100%.' :
      `Fit to Page scales the artwork to ${size(scale)} (${Number((scale * 100).toFixed(2))}%).`;
    $('#printStatus').textContent = !bounds ? 'Add visible geometry to preview this sheet.'
      : `Artwork (width × height): ${size()}. ${guides} ` +
        (!fits ? 'Does not fit at exact scale. Try landscape, larger paper, or Fit to Page.'
          : `Fits the selected page. ${scaleSummary} In the print dialog, select Actual Size (100%).` +
            (showCalibration ? ' On paper, measure the artwork and the separate 1 in (25.4 mm) calibration square.' : ''));
    $('#printStaleWarning').textContent = staleExportWarning(shapes);
    $('#printNowBtn').disabled = !fits;
    $('#printNowBtn').hidden = Boolean(window.SynergyAndroid);
    $('#printDownloadBtn').disabled = !fits;
    let pageStyle = $('#formaPrintPage');
    if (!pageStyle) { pageStyle = document.createElement('style'); pageStyle.id = 'formaPrintPage'; document.head.append(pageStyle); }
    pageStyle.textContent = `@page { size: ${width / 96}in ${height / 96}in; margin: 0; }`;
  }
  function circleCheckOptions() {
    return state.shapes.map((shape, index) => ({ shape, index }))
      .filter(({ shape }) => shape.type === 'circle' && shapeIsVisible(shape));
  }
  function showCircleCheckResults() {
    const output = $('#circleCheckResults'), preview = $('#circleCheckPreview');
    const a = state.shapes[Number($('#circleCheckA').value)], b = state.shapes[Number($('#circleCheckB').value)];
    preview.replaceChildren();
    if (a?.type !== 'circle' || b?.type !== 'circle' || a === b) {
      preview.hidden = true;
      output.textContent = 'Choose two different visible circles. Draw or show more circles to compare them.';
      return;
    }
    preview.hidden = false;
    const spacing = dist(a.c, b.c), tolerance = Math.max(a.r, b.r) * 1e-7;
    const equal = Math.abs(a.r - b.r) <= tolerance;
    const gap = Math.max(Math.abs(spacing - a.r), Math.abs(spacing - b.r));
    const display = size => `${Number(fromWorldUnits(size, state.units).toPrecision(6))} ${state.units}`;
    const rows = [
      ['Radius A', display(a.r)], ['Radius B', display(b.r)], ['Center spacing', display(spacing)],
      ['Equal radii', equal ? 'Yes' : `Difference ${display(Math.abs(a.r - b.r))}`],
      ['Center spacing equals one radius', equal && gap <= tolerance ? 'Yes' : `Largest difference ${display(gap)}`]
    ];
    output.innerHTML = '<dl>' + rows.map(([title, value]) => `<dt>${title}</dt><dd>${escapeHTML(value)}</dd>`).join('') + '</dl>';
    const left = Math.min(a.c.x - a.r, b.c.x - b.r), top = Math.min(a.c.y - a.r, b.c.y - b.r);
    const width = Math.max(a.c.x + a.r, b.c.x + b.r) - left, height = Math.max(a.c.y + a.r, b.c.y + b.r) - top;
    const margin = Math.max(width, height) * .08;
    preview.setAttribute('viewBox', `${left-margin} ${top-margin} ${width+2*margin} ${height+2*margin}`);
    preview.innerHTML = `<path d="M${a.c.x} ${a.c.y}L${b.c.x} ${b.c.y}" stroke="#a5f6d4" vector-effect="non-scaling-stroke"/>`
      + [a, b].map((shape, index) => `<circle cx="${shape.c.x}" cy="${shape.c.y}" r="${shape.r}" fill="none" stroke="${index ? '#bfa7ff' : '#f6d58a'}" vector-effect="non-scaling-stroke"/><circle cx="${shape.c.x}" cy="${shape.c.y}" r="${margin/5}" fill="#a5f6d4"/>`).join('');
  }
  function openCircleCheck(indices = []) {
    const circles = circleCheckOptions();
    for (const [i, field] of ['#circleCheckA', '#circleCheckB'].entries()) {
      const select = $(field);
      select.replaceChildren(...circles.map(({ shape, index }, position) => {
        const text = `Circle ${position + 1} · R ${liveValue(shape.r)} ${state.units} · (${(shape.c.x * unitFactors[state.units]).toFixed(2)}, ${(shape.c.y * unitFactors[state.units]).toFixed(2)})`;
        return new Option(text, index);
      }));
      select.selectedIndex = indices.length ? circles.findIndex(circle => circle.index === indices[i]) : Math.min(i, circles.length - 1);
    }
    showCircleCheckResults();
    openGeometryCheck('circles');
  }
  function renderContourCheck() {
    const shapes = cutShapes();
    const list = $('#contourFindings'), summary = $('#contourSummary');
    list.replaceChildren();
    if (!shapes.length) {
      summary.textContent = 'Set a visible geometry layer’s role to Cut to check its contours.';
      return;
    }
    const scan = vectorPreflight(shapes, $('#cutGapTolerance').value);
    const items = contourItems(scan);
    summary.textContent = items.length || scan.limited ? findingsSummary(scan) :
      'No contour issues found on visible Cut layers.';
    const buttons = document.createDocumentFragment();
    items.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.label;
      button.onclick = () => {
        $('#geometryCheckDialog').close();
        setVectorFindings(true, true, scan);
        focusedContour = item;
        centerFinding(item.point, Math.max(state.zoom, item.zoom || 2));
        $('#reopenContourCheck').focus({ preventScroll: true });
      };
      buttons.append(button);
    });
    list.append(buttons);
  }
  function openGeometryCheck(mode) {
    const circles = mode === 'circles', dialog = $('#geometryCheckDialog');
    $('#circleCheck').hidden = !circles;
    $('#contourCheck').hidden = circles;
    $('#showCircleCheck').setAttribute('aria-pressed', String(circles));
    $('#showContourCheck').setAttribute('aria-pressed', String(!circles));
    if (!circles) renderContourCheck();
    closeMobileInspector();
    if (!dialog.open) dialog.showModal();
  }
  $('#openGeometryCheck').onclick = $('#showContourCheck').onclick = $('#reopenContourCheck').onclick =
    () => openGeometryCheck('contours');
  $('#showCircleCheck').onclick = () => openCircleCheck();
  $('#cutGapTolerance').onchange = renderContourCheck;
  $('#checkLassoCircles').onclick = () => openCircleCheck(state.multiSelected);
  $('#circleCheckA').onchange = $('#circleCheckB').onchange = showCircleCheckResults;
  function openPrintPreview(exact = false) {
    $('#printScale').value = 'actual';
    $('#printUnits').value = ['mm', 'cm', 'in'].includes(state.units) ? state.units : 'in';
    if (exact === true) {
      $('#printMode').value = 'art';
    }
    setOutputMode('print');
    if (!$('#printDialog').open) $('#printDialog').showModal();
  }
  for (const input of $$('.print-options select, .print-options input')) input.onchange = updatePrintPreview;
  $('#printNowBtn').onclick = () => {
    if (!printMarkup || !confirmStaleExport(printShapes())) return;
    const [w, h] = printPapers[$('#printPaper').value];
    const landscape = $('#printOrientation').value === 'landscape';
    const sheet = $('#printPreview').cloneNode();
    sheet.removeAttribute('id');
    sheet.style.width = `${(landscape ? h : w) / 96}in`;
    sheet.style.height = `${(landscape ? w : h) / 96}in`;
    $('#printSheet').replaceChildren(sheet);
    window.print();
  };
  $('#printDownloadBtn').onclick = () => {
    if (printMarkup && confirmStaleExport(printShapes())) download(printMarkup, 'image/svg+xml', 'forma-sacra-stencil.svg');
  };
  $('#printDialog').addEventListener('close', () => {
    if (printPreviewUrl) URL.revokeObjectURL(printPreviewUrl);
    printPreviewUrl = '';
    $('#printPreview').removeAttribute('src');
    $('#printSheet').replaceChildren();
  });
  for (const button of $$('.studio-dialog-close')) button.onclick = () => button.closest('dialog').close();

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
      outputShapes().forEach(shape => renderShape(shape));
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
    else if (type === 'recovery') offerRecoveryCopy();
    else if (type === 'print') openPrintPreview();
    else if (type === 'scale-test') {
      const square = { type: 'rectangle', a: { x: 48, y: 48 }, b: { x: 144, y: 144 }, color: '#242038', width: .75 };
      download(vectorPdf([square], { minX: 0, minY: 0, width: 192, height: 192 }), 'application/pdf', 'forma-sacra-scale-test.pdf');
    }
    else if (type === 'svg' || type === 'scaled-svg') {
      const includeGuides = $('#exportGuides').checked;
      if (!confirmStaleExport(type === 'scaled-svg' ? vectorShapes(includeGuides) : outputShapes(includeGuides))) return;
      const svg = svgMarkup(type === 'scaled-svg', $('#vectorUnit').value, $('#exportGuides').checked);
      if (svg) download(svg, 'image/svg+xml', 'forma-sacra.svg');
    } else if (type === 'pdf' || type === 'dxf') {
      const shapes = vectorShapes();
      if (!shapes.length || !confirmStaleExport(shapes)) return;
      const unit = $('#vectorUnit').value;
      if (type === 'pdf') download(vectorPdf(shapes), 'application/pdf', 'forma-sacra.pdf');
      else download(dxfMarkup(shapes, unit), 'image/vnd.dxf', 'forma-sacra.dxf');
    }
    else {
      if (!confirmStaleExport(outputShapes())) return;
      return exportPng().catch(error => {
        console.error('Could not export PNG', error);
        return false;
      });
    }
  }

  function offerRecoveryCopy(candidate) {
    let entry, message = 'No recovery copy is available for this drawing.';
    try {
      const entries = JSON.parse(localStorage.getItem(RECOVERY_KEY) || '[]');
      entry = candidate || entries.find(item => item.projectId === activeProjectId) || entries.find(item => !item.projectId);
      if (entry) {
        const recovery = JSON.parse(entry.document);
        if (!Array.isArray(recovery.shapes) || !recovery.layers?.length) throw new Error('Invalid recovery data');
        message = `${entry.name || 'Drawing'} · ${formatProjectDate(new Date(entry.savedAt))}. Open it as a separate project to keep the original intact.`;
      }
    } catch {
      entry = undefined;
      message = 'This recovery copy could not be read.';
    }
    $('#recoveryDescription').textContent = message;
    const open = $('#openRecoveryCopy');
    open.disabled = !entry;
    open.onclick = event => runProjectAction(async () => {
      await saveGalleryProject(true);
      useGalleryProject({ id: projectId(), name: `${entry.name || 'Drawing'} · Recovered copy`, document: entry.document });
      persistState();
      $('#recoveryDialog').close();
    }, event.currentTarget);
    if (!$('#recoveryDialog').open) $('#recoveryDialog').showModal();
  }

  function loadLearning() {
    try {
      const saved = JSON.parse(localStorage.getItem(LEARNING_KEY));
      if (saved && typeof saved === 'object') learning = {
        selectedLevel: learningLevels.some(level => level.id === saved.selectedLevel) ? saved.selectedLevel : 'foundations',
        completed: Array.isArray(saved.completed) ? saved.completed.filter(id => allLessons.some(lesson => lesson.id === id)) : [],
        activeLessonId: allLessons.some(lesson => lesson.id === saved.activeLessonId) ? saved.activeLessonId : null,
        knowledge: Object.fromEntries(allLessons.map(({ id }) => [id, Array.isArray(saved.knowledge?.[id])
          ? [...new Set(saved.knowledge[id].filter(index => Number.isInteger(index) && courseLessons[id].checks[index]))] : []])),
        capstone: Array.isArray(saved.capstone) ? [...new Set(saved.capstone.filter(index => Number.isInteger(index) && capstoneReview[index]))] : []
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
  const lessonConnections = {
    'first-circle': {
      observation: 'In an ideal ripple spreading across still water, the wavefront stays circular when the wave speed is the same in every direction. Its radius grows as speed × time.',
      practice: 'Draw two circles from the same center with radii 1 in and 2 in. Imagine them as two snapshots of one ripple. What stays fixed as the boundary grows?',
      mental: "Keep your attention on the center while changing the radius. Naming what stays fixed and what changes is a useful habit for reading more complex constructions.",
      spiritual: "The circle can be contemplated as an image of wholeness. Every point on its boundary relates to one center, inviting you to reflect on what remains steady as your experience expands."
    },
    'line-between-points': {
      observation: 'In a uniform medium, the straight segment between two points is the shortest route between them. In optics, a ray follows a straight path through material with a uniform refractive index.',
      practice: 'Connect two existing centers and measure the interval. Consider how a single line changes two isolated points into a relationship.',
      mental: "Decide what your two points represent before connecting them. Notice how the line guides your eye and can become an axis for everything you draw next.",
      spiritual: "A line can stand for a relationship or a journey. Consider what changes when two separate points are joined, and what the space between them still holds."
    },
    'measure-interval': {
      observation: 'Measurement compares an interval with a standard. An inch is exactly 25.4 mm, so switching between inches and millimeters changes the number while preserving the length.',
      practice: 'Measure one interval in inches and millimeters. Ask what the choice of unit reveals about the way you describe the same form.',
      mental: "Estimate the distance first, then measure it. Compare the two results and ask which visual cues made the interval seem longer or shorter.",
      spiritual: "Treat measurement as a practice of discernment. Pause to see the relationship that is already present before choosing the proportion you want to impose."
    },
    'vesica-piscis': {
      observation: 'The overlap resembles a lens in cross-section. In a real optical lens, refraction bends rays at the curved boundaries. The material and surface curvature determine how strongly the rays bend.',
      practice: 'Join one intersection to both centers. You get an equilateral triangle. Look at the lens as a shared space made by two equal boundaries.',
      mental: "Trace each complete circle before looking at the lens between them. Shifting your attention from the two forms to their overlap lets you study a third form with its own symmetry.",
      spiritual: "In contemporary sacred-geometry practice, the lens can be read as a cosmic womb, an image of creation arising in shared space. An almond-shaped frame called a mandorla also appears around sacred figures in medieval Christian art.",
      spiritualSource: ["Cleveland Museum of Art · Mandorla", "https://www.clevelandart.org/art/1966.237.c"]
    },
    'equilateral-triangle': {
      observation: 'An ideal pin-jointed triangle stays rigid in its plane as long as its side lengths stay fixed. That property is used in trusses.',
      practice: 'Compare a triangle and a square. Add a diagonal to the square, then consider what the new line does to the structure.',
      mental: "Turn the triangle and see whether you can tell which corner was originally at the top. This is a way to recognize equal relationships even when the orientation changes.",
      spiritual: "The three equal sides can serve as a symbol of balance among three related qualities. Try naming your own three, such as intention, action, and reflection, as you trace the sides."
    },
    'seed-of-life': {
      observation: 'Six is the number of equal disks that can touch one equal disk in a plane without overlapping one another. The Seed uses the same 60° arrangement of centers, with closer spacing so its circles overlap.',
      practice: 'Measure from the middle center to any outer center. Follow the six centers around the ring and notice what one repeated interval makes possible.',
      mental: "Follow one rule at a time: carry the same radius, move to the next center, and check the overlap. This builds confidence in repetition as a way to construct complexity.",
      spiritual: "In contemporary sacred geometry, the rosette is often read as a seed of creation. The first circle remains present while six others share its proportions, an image of many forms growing from a common beginning."
    },
    'flower-of-life': {
      observation: 'An ideal sheet of graphene has a honeycomb arrangement of carbon atoms. Its sixfold symmetry also appears in the Flower, though the atom positions form a honeycomb and the drawing’s circle centers form a triangular lattice.',
      practice: 'Trace a hexagon through six intersections, then find a triangle inside the surrounding pattern. Notice how changing what you attend to reveals a different form.',
      mental: "Move your attention from single petals to rows of centers, then to the whole field. The same lines support several readings depending on the scale at which you look.",
      spiritual: "The Flower is often used as a modern symbol of interconnection. Contemplate how each circle retains its own boundary while sharing arcs and intersections with others."
    },
    'metatrons-cube': {
      observation: 'A flat projection can suggest depth, as a blueprint does. A crossing between projected edges can represent edges at different depths in the object.',
      practice: 'Pick out a cube-like frame among the lines. Compare the edges you perceive with the straight segments actually on the page.',
      mental: "Separate the actual line segments from the solids you imagine within them. Tracing one possible outline at a time is an exercise in spatial reasoning and distinguishing observation from interpretation.",
      spiritual: "Some contemporary esoteric practitioners use the diagram to contemplate integration and the relationships between apparently separate forms. Its modern reading can be explored alongside the geometry of the construction."
    },
    'revealed-petals': {
      observation: 'Boundaries divide space into regions. In a photograph, a change in brightness can make an existing edge easier for the eye to follow.',
      practice: 'Fill one enclosed petal, then fill its opposite. Notice which boundaries were already there and how color changes what you see first.',
      mental: "Choose a region to make prominent, then try a neighboring one. Compare how figure and ground exchange roles even when the underlying construction stays the same.",
      spiritual: "Filling a petal can be a metaphor for revelation. The space was already there, and a small act of attention makes it easier to see."
    },
    'golden-rectangle': {
      observation: 'The golden ratio is a specific form of geometric self-similarity. In physics, similarity between scales is often approximate and holds over a limited range, as with a branching pattern.',
      practice: 'Find the square and the smaller rectangle. Measure both rectangles and see how the same proportion can be present at different scales.',
      mental: "Compare ratios before comparing sizes. Recognizing the same relationship in a smaller frame helps you see how proportion can survive a change of scale.",
      spiritual: "The repeating proportion can serve as a reflection on how a part relates to the whole. Trace the smaller rectangles inward and notice the same relationship at each step."
    },
    'fibonacci-growth': {
      observation: 'Some plants show spiral counts from neighboring Fibonacci numbers. These counts describe many observed arrangements, with variation between species and individuals.',
      practice: 'Read the square sizes in order and check each new size against the previous two. Consider how a simple rule can give rise to variety.',
      mental: "Predict the next square before you reveal it. Then compare consecutive ratios and notice how they settle toward a value, even though each step uses only addition.",
      spiritual: "A contemplative reading sees each new term as carrying something of the two before it. The growing arrangement can prompt reflection on how past experience shapes a new direction.",
      physicalSource: ["Royal Society Open Science · Sunflower study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4892450/"]
    },
    'pi-study': {
      observation: 'A full turn is 2π radians. For circular motion, the distance traveled along the arc equals the radius multiplied by the angle in radians.',
      practice: 'Draw a 4-inch circle and imagine rolling it one full turn. Compare the distance it would travel, about 12.566 in, with the diameter you can measure on the canvas.',
      mental: "Compare a straight distance across the circle with the curved distance around it. Decide which quantities change when the circle doubles in size, and which relationship stays constant.",
      spiritual: "A bounded circle can prompt contemplation of an unending decimal expansion. Its visible simplicity holds a relationship we can investigate to any precision we choose."
    },
    'sri-yantra': {
      observation: 'Symmetry provides a practical way to inspect a construction. Mirrored points should have equal perpendicular distances from their axis.',
      practice: 'Locate the bindu, the central point in the Śrī Yantra. Follow a triangle outward, then return your attention to the center, as a short contemplative exercise.',
      mental: "Follow the path from the outer frame to the bindu, pausing at each nested layer. Separating the layers makes the interlocking geometry easier to read.",
      spiritual: "In the Hindu Śrīvidyā tradition, the Śrī Yantra is a sacred diagram of the Goddess Tripura Sundarī. The bindu is a focus of worship and contemplation, and the nested construction gives a practitioner a way to attend to the surrounding forms.",
      spiritualSource: ["Robert Beer Archive · Śrī Yantra by Gyankar Vajracharya", "https://tibetanart.com/artworks/145-shri-yantra"]
    },
    'tree-of-life': {
      observation: 'A network can be studied through its nodes and connections. Two diagrams can preserve the same network even when their node positions and line lengths differ.',
      practice: 'Follow two paths in Forma Sacra’s Tree diagram. Compare the connections you travel with the way the spheres are arranged on the page.',
      mental: "Trace a route through the diagram and describe it in terms of steps and connections. This helps distinguish the order of a path from the physical spacing of the nodes.",
      spiritual: "In Jewish Kabbalah, Tree of Life diagrams arrange the ten sefirot, which are understood in relation to divine manifestation. Historical diagrams vary, and each arrangement offers a particular way to contemplate their relationships.",
      spiritualSource: ["Center for Jewish Art · Historical sefirot diagrams", "https://cja.huji.ac.il/?f=subject&id=2777&mode=treefriend"]
    },
    'yin-yang': {
      observation: 'Rotating the ideal diagram by 180° exchanges the two lobes and their dots. Each lobe occupies half the disk before the dots are added.',
      practice: 'Compare the curved boundary and the two dots. In the yin–yang tradition, the opposite-colored dots invite reflection on how qualities can coexist and change.',
      mental: "Turn the pattern half a revolution and track where your attention goes. The change makes it easier to see balance as a relationship that can persist through movement.",
      spiritual: "In Chinese thought, yin and yang describe complementary, alternating aspects of the world. Read the paired dots as a reminder that each quality can contain the conditions for its counterpart to arise.",
      spiritualSource: ["The Metropolitan Museum of Art · Daoism and yin–yang", "https://resources.metmuseum.org/resources/metpublications/pdf/The_Arts_of_Korea_A_Resource_for_Educators.pdf#page=48"]
    },
    'lasso-transform': {
      observation: 'Translation and rotation preserve lengths and angles. Uniform scaling changes lengths and preserves angles.',
      practice: 'Scale a motif and compare an angle before and after. Which relationships help you recognize the same motif at a different size?',
      mental: "Choose two landmarks inside a motif before transforming it. Find them afterward and describe what changed about their placement and what persisted about their relationship.",
      spiritual: "Changing the motif’s place, size, or orientation can be a metaphor for change with continuity. Reflect on which relationships let you recognize the familiar form in a new setting."
    },
    'radial-composition': {
      observation: 'A regular sixfold arrangement maps onto itself after a 60° turn, as in an idealized snow crystal viewed along its main axis.',
      practice: 'Repeat a motif six times around one center, then imagine rotating it by one step. Observe where a small irregularity becomes visible.',
      mental: "Plan the angle and center before you repeat the motif. Predict where the final copy will land, then check for small differences as the arrangement closes.",
      spiritual: "A shared center can be contemplated as the point from which many expressions radiate. Look at how each repeated motif has a place of its own within a single coherent whole."
    },
    'original-seal': {
      observation: 'Symmetry, scale, and contrast can be inspected independently. Changing one of them gives you a way to see how it affects the whole composition.',
      practice: 'Choose one intention for the seal. Change a single interval or color and observe whether the drawing still expresses that intention.',
      mental: "Start with one governing decision, such as a proportion or repeated angle. Changing one variable at a time helps you recognize which choices carry your intention.",
      spiritual: "Treat the finished seal as a personal symbol. Decide what each form means to you, then consider whether the relationships between those forms express the intention you started with."
    }
  };
  function lessonLens(label, content, source) {
    const reference = source ? `<a href="${escapeHTML(source[1])}" target="_blank" rel="noopener">${escapeHTML(source[0])}</a>` : '';
    return `<section class="lesson-lens"><h5>${label}</h5><p>${escapeHTML(content)}</p>${reference}</section>`;
  }
  function lessonNotes(lesson, expanded) {
    const { observation, practice, mental, spiritual, physicalSource, spiritualSource } = lessonConnections[lesson.id];
    return `<details class="lesson-notes" data-lesson-notes="${lesson.id}"${expanded ? ' open' : ''}>
      <summary>Physical, mental, and spiritual connections</summary>
      <div class="lesson-lenses">
        ${lessonLens('Physical', observation, physicalSource)}
        ${lessonLens('Mental', mental)}
        ${lessonLens('Spiritual', spiritual, spiritualSource)}
      </div>
      <div class="lesson-practice"><h5>Try on the canvas</h5><p>${escapeHTML(practice)}</p></div>
    </details>`;
  }
  const courseSources = {
    circle: ['Euclid, Elements I.15–18 · circle and diameter', 'https://mathcs.clarku.edu/~djoyce/elements/bookI/defI15.html'],
    construction: ['Euclid, Elements I.1 · construct an equilateral triangle', 'https://www.maths.tcd.ie/~dwilkins/Euclid/Elements_Lardner1855/BookI/EuclidElementsBk01Prop01_Lardner1855.php'],
    bisector: ['Euclid, Elements I.10 · bisect a segment', 'https://mathcs.clarku.edu/~DJoyce/java/elements/bookI/propI10.html'],
    units: ['NIST · SI units and the exact inch conversion', 'https://www.nist.gov/pml/owm/si-units-length'],
    mandorla: ['National Gallery of Art · Christ in Majesty, early 12th century', 'https://www.nga.gov/artworks/46306-christ-majesty-recto'],
    hexagon: ['Euclid, Elements IV.15 · inscribe a regular hexagon', 'https://mathcs.clarku.edu/~djoyce/elements/bookIV/propIV15.html'],
    rosette: ['British Museum · bowl with a six-petalled rosette', 'https://islamicworld.britishmuseum.org/collection/RRM10125/'],
    pattern: ['The Met · Geometric patterns in Islamic art', 'https://www.metmuseum.org/en/essays/geometric-patterns-in-islamic-art'],
    phi: ['Euclid, Elements VI.30 · division in extreme and mean ratio', 'https://mathcs.clarku.edu/~DJoyce/java/elements/bookVI/propVI30.html'],
    fibonacci: ['University of Utah · the rabbit problem in Liber Abaci', 'https://www.math.utah.edu/~beebe/software/java/fibonacci/liber-abaci.html'],
    sunflower: ['Swinton, Ochu and colleagues · measurements of sunflower seedheads', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4892450/'],
    pi: ['Archimedes, Measurement of a Circle · T. L. Heath translation', 'https://geometor.github.io/archimedes/measurement_of_a_circle/index.html'],
    yantra: ['Alexey Kulaichev · Śrīyantra and its Mathematical Properties', 'https://insa.ndl.gov.in/items/d4c61eeb-00b9-435f-acaf-62db328a5870'],
    huet: ['Gérard Huet · Śrī Yantra Geometry', 'https://gallium.inria.fr/~huet/PUBLIC/Nivat.pdf'],
    tree: ['John Rylands Library · Tree of Life manuscript, Hebrew MS 32', 'https://iiif.biblissima.fr/collections/manifest/ff9a95454d2570a5092cc2929372ada5b01149c0'],
    taiji: ['Smithsonian National Museum of Asian Art · Bowl with eight trigrams', 'https://asia-archive.si.edu/object/F1995.8/'],
    taijiText: ['Chinese Text Project · Zhu Zi yu lei on the Taijitu', 'https://ctext.org/text.pl?if=en&node=597667&remap=gb']
  };
  const courseLessons = {
    'first-circle': {
      skill: 'Construct a circle from a center and a radius, then explain what makes it a circle.',
      idea: 'A circle is the set of all points in a plane at a fixed distance from one point. The distance is the radius r, and that fixed point is the center. A chord joins two boundary points, and the chord through the center is a diameter of length 2r. Drawings may show the boundary, the filled disk, or both.',
      steps: ['Mark a center O. Place a circle with radius 1 in in your practice canvas.', 'Draw a second circle with diameter 2 in at the same center. Compare the two outlines.', 'Draw a chord away from O, then draw a second chord through O. Measure both.'],
      verify: 'For a 1 in radius, the diameter reads 2 in. Sample radii in different directions. The off-center chord should be shorter than 2 in, even if its stroke looks just as long at a glance.',
      extend: 'Duplicate the construction and double the radius. Predict the change in circumference and area before checking. Lengths double and the filled area becomes four times larger.',
      context: 'Euclid defines the circle by equal distances from its center. You can also use the unbroken outline as a contemplative image of wholeness. Its mathematical definition holds regardless of that interpretation.',
      sources: ['circle'],
      checks: [
        ['A circle has diameter 6 cm. What radius produces the same outline?', ['12 cm', '3 cm', '6 cm'], 1, 'A diameter contains two radii, so 6 ÷ 2 = 3 cm.'],
        ['What happens to the area of the disk when its radius doubles?', ['It doubles', 'It stays the same', 'It quadruples'], 2, 'Area is πr². Doubling both linear dimensions multiplies area by 2².']
      ]
    },
    'line-between-points': {
      skill: 'Use endpoints and perpendicular bisectors to locate a midpoint precisely.',
      idea: 'A straight segment is the finite path from A to B. Its midpoint M has AM = MB. The perpendicular bisector through M contains every point equidistant from A and B. The whole infinite line and the selected segment have different extents.',
      steps: ['Draw a 2 in segment AB. Keep the endpoints visible as anchors.', 'Draw equal-radius circles at A and B, with a radius greater than half the segment length.', 'Join the two intersections. Mark M where that line crosses AB.'],
      verify: 'Measure AM and MB. Both should be 1 in. The joining line should meet AB at 90°. If the circles touch at only one point, increase the radius so they produce two intersections.',
      extend: 'Repeat on a slanted segment with grid snapping off and vertex snapping on. The bisector should rotate with the construction even though the square grid stays fixed.',
      context: 'In Euclid’s bisection construction, symmetry is established through equal lengths. In ornament and drawing, an axis can organize what appears on either side, whether you repeat the same form or deliberately vary it.',
      sources: ['bisector'],
      checks: [
        ['Where is a point that is equally far from A and B?', ['Somewhere on their perpendicular bisector', 'Anywhere along segment AB', 'Only at A or B'], 0, 'Every point on the perpendicular bisector has the same distance to both endpoints.'],
        ['AB is 10 units. Two circles centered at A and B each have radius 5 units. How many shared points do they have?', ['Two', 'One', 'Zero'], 1, 'The radii add to the center distance, so the circles are externally tangent.']
      ]
    },
    'measure-interval': {
      skill: 'Translate dimensions between units and distinguish actual size from screen zoom.',
      idea: 'A length combines a number and a unit. One international inch is exactly 25.4 mm. Zoom changes how much screen space an interval occupies. A printed drawing also depends on the scale chosen in the print dialog.',
      steps: ['Measure a 1 in segment from endpoint to endpoint.', 'Change the Measure or ruler unit to mm and read the same interval.', 'Zoom in, measure again, then open Print preview at Actual size and turn on its calibration square.'],
      verify: 'The interval should read 25.4 mm at every zoom level. On paper, measure the calibration square with a physical ruler and confirm that its side is 25.4 mm. Select 100% in the print dialog if your printer offers scaling.',
      extend: 'Construct a 50.8 mm square, then predict the width in inches. Export a construction sheet and see whether the printed side matches your intended size.',
      context: 'Shared standards let makers describe a proportion so it can be reproduced in another studio. When studying an old object, record the units and how you measured before drawing conclusions about a deliberate ratio.',
      sources: ['units'],
      checks: [
        ['What does a 2 in segment measure in millimeters?', ['25.4 mm', '5.08 mm', '50.8 mm'], 2, 'Multiply inches by exactly 25.4 millimeters per inch.'],
        ['You zoom from 100% to 200%. What happens to the measured length?', ['It stays the same', 'It doubles', 'It is cut in half'], 0, 'Zoom changes the view. The endpoints and the distance between them stay fixed.']
      ]
    },
    'vesica-piscis': {
      skill: 'Construct the equal-radius Vesica Piscis and derive the proportions of its lens.',
      idea: 'Two circles of radius r with centers separated by r cut out a lens. Each center is on the other circle. The lens is r wide along the center line and √3r tall along the common chord. Each half of the chord forms a right triangle with legs r/2 and √3r/2, and hypotenuse r.',
      steps: ['Draw two equal circles. Place the center of the second on the circumference of the first.', 'Draw the segment between the centers, then the common chord between the two intersections.', 'Draw lines from one intersection to both centers to expose an equilateral triangle.'],
      verify: 'At r = 2 in, the centers are 2 in apart and the common chord is approximately 3.464 in. The chord crosses the center line at its midpoint and at 90°.',
      extend: 'Move the centers farther apart while keeping both radii fixed. Predict the change in the lens, then find the moment it collapses to a tangent point at separation 2r.',
      context: 'An early 12th-century Christ in Majesty miniature frames the figure in an almond-shaped mandorla. That gives a concrete example of the lens form in Christian iconography. Some contemporary esoteric readings call the lens a cosmic womb, using the shared space as an image of creation. A mandorla’s outline alone cannot establish the exact radius used to draft it.',
      sources: ['construction', 'mandorla'],
      checks: [
        ['For radii 2 in and center spacing 2 in, what is the length of the common chord?', ['2 in', 'About 3.464 in', '4 in'], 1, 'The chord is √3 times the radius at this spacing.'],
        ['At what separation do two circles of equal radius r touch externally?', ['r ÷ 2', 'r', '2r'], 2, 'At external tangency the center distance equals the sum of the radii.']
      ]
    },
    'equilateral-triangle': {
      skill: 'Prove three sides are equal by constructing a triangle from circle intersections.',
      idea: 'Given base AB of length s, draw one circle centered at A and one centered at B, each of radius s. At either intersection C, AC = BC = AB because the two new sides are radii. This is Euclid’s first proposition. The altitude bisects the base into two segments of length s/2.',
      steps: ['Draw segment AB and place equal-radius circles at both endpoints, each with radius AB.', 'Join one intersection to A and B. Draw the altitude from that intersection to the midpoint of AB.', 'Make a second version using Exact triangle with both base angles set to 60°. Compare and measure both versions.'],
      verify: 'All three sides measure s. The altitude is (√3/2)s, so a 2 in side gives a height of approximately 1.732 in. The two circle intersections give reflected solutions on either side of the base.',
      extend: 'Inscribed regular hexagons decompose into six equilateral triangles around their center. Sketch one by stepping the radius along the circumference and use the triangle to verify the first step.',
      context: 'A triangle has three sides, but its symbolism depends on the work and community using it. An equilateral triangle is a precise construction that can also support a personal meditation on balance among three elements.',
      sources: ['construction', 'hexagon'],
      checks: [
        ['Why does AC in Euclid’s construction equal AB?', ['Both are radii of the circle centered at A', 'Every two chords have the same length', 'The picture has a vertical axis'], 0, 'The compass opening is AB, and C lies on the circle drawn from A.'],
        ['How high is an equilateral triangle with a 4-unit side?', ['2 units', '2√3 units', '4√3 units'], 1, 'A right triangle with hypotenuse 4 and horizontal leg 2 has height √(16 − 4) = 2√3.']
      ]
    },
    'seed-of-life': {
      skill: 'Build a seven-circle rosette directly from its compass rule and verify the sixfold symmetry.',
      idea: 'The Seed of Life uses one center circle and six circles with equal radii. The six outer centers mark a regular hexagon. Every center on that hexagon is r from the center of the construction and r from its two neighboring centers. Repeating the interval closes the ring because six angles of 60° make a full turn.',
      steps: ['Draw the center circle and place a second circle at a point on its perimeter. Keep the same radius.', 'Place the next center at the intersection of those circles on the side you are building toward.', 'Carry the same radius through the remaining four circles until the ring closes. Connect neighboring centers on a guide layer.'],
      verify: 'Measure an outer-to-center segment and a segment between adjacent outer centers. Both are r. A rotation of 60° around the original center maps the undecorated arrangement onto itself.',
      extend: 'Place the linked Seed of Life starter on a second canvas. Resize one circle. Compare the six radial offsets before and after. Fill a single petal and observe how its color changes the visible symmetry while the underlying circles stay symmetric.',
      context: 'The name Seed of Life is used in contemporary sacred geometry, where the rosette can suggest emergence or first growth. The six-petalled rosette is also a useful comparison across decorative works. Compare an object’s documented use with the meaning you bring to your own drawing.',
      sources: ['hexagon', 'rosette'],
      checks: [
        ['There are six equally spaced outer centers. What angle separates neighboring centers?', ['30°', '90°', '60°'], 2, 'A full turn divided into six equal angles gives 60°.'],
        ['Which two intervals in the undecorated Seed both equal r?', ['Adjacent outer centers and outer-to-center spacing', 'Opposite outer centers and the diameter', 'The common chord and the full width'], 0, 'The center and any two neighboring outer centers form an equilateral triangle of side r.']
      ]
    },
    'flower-of-life': {
      skill: 'Extend the Seed on a triangular lattice and diagnose cumulative placement error.',
      idea: 'Each circle center is a point on a triangular lattice. Take two directions separated by 60° and step by one radius in either direction. The first ring has six positions and the second has twelve. With the center, those rings make the nineteen-circle Flower study in Forma Sacra. A triangular center lattice can be cropped in many ways.',
      steps: ['Build the Seed, then identify every outside intersection available at the next lattice spacing.', 'Place twelve additional equal circles at the centers in the second ring. Preserve shared vertices as you go.', 'Connect selected centers to display the triangular lattice on a separate layer and compare the boundary in three orientations.'],
      verify: 'Count 1 + 6 + 12 centers. For two adjacent rows, the row spacing is (√3/2)r. A corner center of the second ring is 2r from the origin. Neighbors on the lattice stay r apart even when their distances to the origin differ.',
      extend: 'Extend to a third ring of 18 centers and predict the total of 37 before counting. Frame a smaller part of the construction and see how the cropped view suggests a pattern continuing off-page.',
      context: 'Intersecting-circle patterns can be examined in documented objects such as the British Museum bowl. The contemporary Flower of Life title and interpretations belong to their own context. An object’s date and label help you distinguish documented use from a modern reading.',
      sources: ['hexagon', 'rosette', 'pattern'],
      checks: [
        ['How many circle centers are in the first two rings plus the center?', ['18', '19', '21'], 1, 'Count 6 in the first ring, 12 in the second, and 1 at the origin.'],
        ['What can reveal a drifting copy even if its outline appears to overlap?', ['The color of its stroke', 'The overall zoom percentage', 'A changed distance between neighboring lattice centers'], 2, 'A nearest-neighbor distance other than r breaks the construction rule.']
      ]
    },
    'metatrons-cube': {
      skill: 'Read a circle-center diagram as a graph and distinguish a planar view from a solid.',
      idea: 'Use the thirteen centers as vertices. Connecting every pair produces a complete graph with 13 × 12 ÷ 2 = 78 segments before possible overlap. The Forma Sacra starter draws a subset of nearby connections so individual segments remain readable. A polygon hidden in the network can suggest a projected solid when you state which points and edges you choose.',
      steps: ['Place the Fruit of Life and mark its thirteen center points.', 'Join one center to the other twelve on a guide layer. Choose another center and notice the shared connection already drawn.', 'Inspect Metatron’s Cube in a separate practice layer and trace one intended outline with a contrasting stroke.'],
      verify: 'Count each unordered pair once. When interpreting a cube outline, identify which segments act as its twelve edges and which crossings are just overlaps in the drawing.',
      extend: 'Compare two different outlines in the same network. For each, explain what the view preserves and what information you would need to reconstruct a unique three-dimensional form.',
      context: 'Contemporary esoteric practice associates this diagram with integration and protection and often names it after Metatron. Treat the modern geometric diagram and its attributed symbolism as a subject of study. Shared names and resemblances can prompt a comparison without establishing a historical lineage.',
      sources: [],
      checks: [
        ['How many distinct pairs can be formed from thirteen centers?', ['156', '78', '39'], 1, 'Each of thirteen centers pairs with twelve others. Divide by two to count A–B and B–A only once.'],
        ['What does a crossing in a planar drawing establish about a proposed 3D solid?', ['Every crossing is a vertex', 'The crossing proves equal edge lengths', 'The crossing may be overlap in the projection'], 2, 'Projected edges can cross on the page even when the corresponding spatial edges never meet.']
      ]
    },
    'revealed-petals': {
      skill: 'Use bounded regions, layers, and figure–ground reversal to reveal multiple readings of one diagram.',
      idea: 'The same set of construction lines can divide a drawing into many regions. Fill works on enclosed regions, so a gap can let color extend into a much larger area. Figure–ground refers to which area reads as the subject and which falls into the background.',
      steps: ['Build a Vesica or Seed on a construction layer and lock that layer.', 'Add a separate layer, choose Fill, and highlight a single lens or a set of three alternate petals.', 'Duplicate the drawing and fill the complementary regions. Hide the guides to compare both silhouettes.'],
      verify: 'Turn the fill layer off and check that the outlines of both compositions coincide. If color escapes, zoom in and find the open boundary before trying to fill again.',
      extend: 'Create a third version using the same drawing and two values of one hue. See how much visual depth you can produce with color value and transparency alone.',
      context: 'Interlaced ornament offers many ways to switch attention between motif and background. As a reflective exercise, notice how a shift in attention can make the same geometry read differently.',
      sources: ['pattern', 'rosette'],
      checks: [
        ['Color spills from an intended petal into its neighbor. What should you check first?', ['The export format', 'A gap along the shared boundary', 'The fill color’s hue'], 1, 'A region needs a closed boundary. A gap can connect two regions.'],
        ['How can you compare two fill schemes against identical outlines?', ['Change the center positions', 'Scale the copies differently', 'Duplicate the drawing and keep the fills on a separate layer'], 2, 'Independent fill layers make changes easy to isolate and compare.']
      ]
    },
    'golden-rectangle': {
      skill: 'Construct a golden rectangle, understand why its proportions repeat, and compare two kinds of spiral.',
      idea: 'Let L and S be the longer and shorter sides. A golden rectangle has L/S = S/(L−S). Writing x = L/S yields x² = x + 1, whose positive solution is φ = (1+√5)/2, about 1.618. Removing the S-by-S square leaves a rotated, similar rectangle.',
      steps: ['Draw a square of side 2 in and find the midpoint of its bottom edge.', 'Draw a circle from that midpoint through the opposite top corner. Extend the bottom edge to its intersection with the circle.', 'Raise a perpendicular at the new point and close the rectangle. Measure width and height.'],
      verify: 'The long side is 1 + √5 in, about 3.236 in. Divide by the 2 in short side. Subtract the square and compare the remaining side ratio after rotation.',
      extend: 'Draw quarter-circle arcs across successive squares. Compare their piecewise circular path with a logarithmic spiral whose distance from the pole is multiplied by φ every 90°. Both can make useful compositions and have different equations.',
      context: 'Euclid worked with division in extreme and mean ratio. Later symbolic readings prize the recurrence of the same proportion at smaller scales. For an artwork attributed to this ratio, look for documented design choices or a reproducible measurement before drawing a conclusion.',
      sources: ['phi'],
      checks: [
        ['Which equation expresses the golden rectangle’s self-similarity?', ['x² = x + 1', 'x = 2π', 'x² = 2x'], 0, 'After removing the square, the short and long roles swap. x = 1/(x − 1).'],
        ['What distinguishes a quarter-circle construction from a logarithmic spiral?', ['The two are exactly the same curve', 'Only the quarter-circle construction has a radius', 'The quarter-circle construction is assembled from arcs with different centers'], 2, 'A logarithmic spiral uses one pole and a fixed scale factor for equal turns.']
      ]
    },
    'fibonacci-growth': {
      skill: 'Generate the sequence, explain its relationship to φ, and recognize the limits of natural analogies.',
      idea: 'Start at 1, 1. Add the previous two terms to get each new term. Consecutive ratios alternate around φ and approach it. For example, 8/5 = 1.6 and 13/8 = 1.625. Tiling by squares of those sizes gives a visible record of the recurrence.',
      steps: ['Build a strip beginning with two 1-unit squares. Add squares of sizes 2, 3, 5, and 8 along its growing outside edges.', 'Write down several adjacent ratios and compare them to 1.618.', 'Open the Golden-angle Phyllotaxis starter and count a clear family of spirals in each direction.'],
      verify: 'Your next two square sizes are 13 and 21. Compare the model with a real sunflower photo and report what you counted. Published measurements found Fibonacci counts, nearby values, and examples outside that pattern.',
      extend: 'Start with 2 and 1 and use the same rule. Compare the resulting Lucas numbers and their successive ratios with the Fibonacci sequence.',
      context: 'The rabbit problem in Leonardo of Pisa’s Liber Abaci is a well-known historical example. Plant spiral counts come from observation. Many examples follow Fibonacci numbers, and measured departures are useful evidence for testing models.',
      sources: ['fibonacci', 'sunflower'],
      checks: [
        ['What square comes after an 8-unit square and a 13-unit square in the Fibonacci construction?', ['16 units', '21 units', '104 units'], 1, 'Add the immediately preceding pair. 8 + 13 = 21.'],
        ['What did the cited sunflower study report?', ['Fibonacci and non-Fibonacci counts', 'Only Fibonacci counts', 'Exactly the same count for every plant'], 0, 'The researchers documented several kinds of departure alongside many Fibonacci counts.']
      ]
    },
    'pi-study': {
      skill: 'Distinguish circumference, area, and diameter, then reproduce a geometric bound for π.',
      idea: 'π is the ratio C/D for any circle. This ratio stays constant when the circle is scaled. Circumference is 2πr and disk area is πr². Archimedes bounded the ratio using perimeters of inscribed and circumscribed regular polygons.',
      steps: ['Draw a circle of diameter 4 in. Write down its predicted circumference.', 'Inscribe a regular hexagon and measure one side. Then draw a hexagon whose sides touch the circle.', 'Multiply each side length by six and compare both perimeters with the circle’s predicted circumference.'],
      verify: 'The 4 in circle has circumference about 12.566 in. The inner hexagon’s perimeter is 12 in and the outer one’s is approximately 13.856 in. A greater number of sides can tighten these bounds.',
      extend: 'Construct a twelve-sided pair and compare the width of the interval with your hexagon result. Explain why perimeter bounds are stronger evidence than a single rounded measurement.',
      context: 'The surviving Measurement of a Circle places π between 223/71 and 22/7. This is an example of a mathematical claim backed by a procedure another person can reproduce.',
      sources: ['pi', 'hexagon'],
      checks: [
        ['What is the circumference of a circle with diameter 10 cm?', ['5π cm', '100π cm', '10π cm'], 2, 'Circumference equals π times the diameter.'],
        ['Which polygon provides the lower perimeter bound?', ['The one inscribed in the circle', 'The one circumscribing the circle', 'Either one, depending on orientation'], 0, 'Each inscribed side cuts across the arc it spans. The outer sides touch the circle and enclose it.']
      ]
    },
    'sri-yantra': {
      skill: 'Read the structure of a Śrī Yantra and identify the intersection constraints that make it difficult to draft.',
      idea: 'The central construction interweaves four upward and five downward triangles around a bindu, or central point. In the classical arrangement their edges form forty-three smaller triangular regions. Lotus bands and an outer square enclosure frame the center. Geometrically, several intended crossings require three lines to meet at a single point, a property called concurrency.',
      steps: ['Open Huet’s published figure beside the editable study. Trace the central axis, then count the upward and downward parent triangles in the reference.', 'Choose one intended triple intersection and trace its three contributing edges on separate layers.', 'Duplicate the trace and adjust one parent triangle slightly. Observe how one intended crossing splits into several nearby crossings.'],
      verify: 'At a concurrent crossing, the pairwise intersections share coordinates. A very small gap is still measurable when zoomed in. Identify which parts of the editable starter you would revise when working toward a specific published construction.',
      extend: 'Compare the nested bands in two documented diagrams. Record the source for each example and describe which relationships you can measure and which belong to its tradition of use.',
      context: 'The Śrī Yantra belongs to Tantric Hindu practice and has particular significance in Śrīvidyā, where it is associated with Lalitā Tripurasundarī. The bindu can be a focus of worship or contemplation. The editable study is a drawing exercise and the published diagrams are references for studying the traditional arrangement.',
      sources: ['yantra', 'huet'],
      checks: [
        ['What does concurrency mean in this study?', ['Three or more lines pass through a common point', 'All the triangles have the same area', 'Every triangle is equilateral'], 0, 'Concurrency is a shared intersection. Small offsets can split one intended meeting into multiple points.'],
        ['Which image should you use to verify the traditional region count?', ['A freehand stack of nine triangles', 'A documented Śrī Yantra construction', 'Any diagram with a central dot'], 1, 'The count depends on specific relationships between the edges. The number of large triangles alone does not determine it.']
      ]
    },
    'tree-of-life': {
      skill: 'Read a Kabbalistic Tree of Life as a diagram of relationships, and compare it with a manuscript example.',
      idea: 'A network can retain its identity when the spacing changes, as long as the same nodes are connected. In the Tree study, circular nodes and connecting paths form a diagram with a central axis and flanking columns. Geometry describes the layout, while textual traditions inform the identity and meaning of its parts.',
      steps: ['Place the editable Tree on one layer and draw its vertical axis. Locate pairs of nodes at equal distances from it.', 'Draw a second copy with longer spacing between columns. Keep the same endpoints for the same paths.', 'Open Hebrew MS 32 and find the diagram on folio 58a. Compare its arrangement with the app’s study.'],
      verify: 'Record which adjacency relationships survived the resizing. For bilateral symmetry, compare the perpendicular distances from paired nodes to the axis. A crossing between paths only adds a graph node when the construction defines one there.',
      extend: 'Create a clearly labeled geometric interpretation with its own layout and a short note identifying the manuscript you consulted. Explain one structural feature and one context-specific interpretation.',
      context: 'The ten sefirot are a central theme of Jewish Kabbalah. Hayyim Vital’s Tree of Life manuscript tradition offers a concrete historical example. Surviving diagrams have different arrangements and emphases, which makes identifying the source part of the exercise.',
      sources: ['tree'],
      checks: [
        ['You stretch the three columns horizontally and keep the same node connections. What remains?', ['Every angle', 'Every length', 'The graph’s adjacency'], 2, 'Adjacency records which nodes share an edge. Changing their positions can change distances and angles.'],
        ['Why identify a source when describing a Tree of Life diagram?', ['Different Kabbalistic diagrams may arrange or emphasize relationships differently', 'Ten nodes specify a unique layout', 'The placement of lines has no interpretive value'], 0, 'The manuscript and tradition supply context beyond the drawing’s visual similarities.']
      ]
    },
    'yin-yang': {
      skill: 'Construct the familiar taijitu divider with semicircles and test complementary symmetry.',
      idea: 'Take an outer circle of radius R and divide a diameter into two halves. Use each half as the diameter of an inner semicircle with radius R/2. Draw the arcs on opposite sides to make the S. A half turn of 180° swaps the two regions. If their dots and colors are exchanged as well, the colored arrangement maps onto itself.',
      steps: ['Draw the outer circle and a vertical diameter. Mark the midpoint of each half of that diameter.', 'Draw the two inner semicircles from those centers, using opposite sides of the diameter. Use Trim to keep the relevant arcs.', 'Add equal contrasting dots at the two inner centers. Fill the two regions and compare their balance.'],
      verify: 'With R = 2 in, each semicircle has radius 1 in. The uncolored divider has half-turn symmetry. When you apply contrasting colors, a half turn exchanges the colored halves.',
      extend: 'Duplicate and rotate the diagram. Compare a half turn to a mirror reflection. Track which operation changes the direction of the S.',
      context: 'In Chinese thought, yin and yang are relational and changing aspects. The Smithsonian bowl places a taiji diagram alongside the Eight Trigrams, an example of its use with other symbols. The small opposing dots can prompt reflection on how each aspect contains the possibility of the other.',
      sources: ['taiji', 'taijiText'],
      checks: [
        ['If the outer circle has radius 5 cm, what radius should each inner semicircle have?', ['1.25 cm', '2.5 cm', '5 cm'], 1, 'Each inner diameter is one half of the outer diameter, so each inner radius is R/2.'],
        ['Which rotation swaps the two regions in this construction?', ['45°', '90°', '180°'], 2, 'A half turn exchanges the two semicircle centers and carries each half into the other.']
      ]
    },
    'lasso-transform': {
      skill: 'Predict which properties survive a move, a rotation, or a uniform change of scale.',
      idea: 'Translation adds the same displacement to every point. Rotation changes direction about a selected pivot and preserves distances and angles. Uniform scaling multiplies distances by one factor and preserves angle and ratio. If the length factor is k, area scales by k².',
      steps: ['Lasso a finished motif and duplicate it. Mark a pair of reference points so you can compare the two copies.', 'Move the copy, then rotate it about its displayed pivot. Measure that reference interval after both operations.', 'Scale the second motif uniformly. Record the new length ratio and compare one angle.'],
      verify: 'After translation or rotation, the reference length is unchanged. One + Scale step multiplies lengths by 1.1 and area by 1.21. At 150% scale, lengths are multiplied by 1.5 and area by 2.25. If a linked shape follows a source outside your selection, inspect its link before transforming a group.',
      extend: 'Apply a rotation followed by a translation. Compare the result of translating first and then rotating around the same fixed world point. Record the pivot to make your procedure reproducible.',
      context: 'Moving and turning a repeated motif makes its underlying rules easier to see. The same operations are useful for checking patterns in objects and for planning ornament that can be reproduced at multiple sizes.',
      sources: ['pattern'],
      checks: [
        ['At 150% uniform scale, a region of area 8 becomes what area?', ['12', '18', '20'], 1, 'Multiply 8 by 1.5² = 2.25 to obtain 18.'],
        ['Which operation changes a motif’s orientation while preserving its distances?', ['Rotation', 'Uniform scaling by 2', 'Translation'], 0, 'Rotation turns the whole motif around a pivot without changing lengths.']
      ]
    },
    'radial-composition': {
      skill: 'Design a radial pattern by setting a pivot, a repeat count, and an exact angular interval.',
      idea: 'For n equally spaced placements around a pivot, the rotation step is 360°/n. A repeated asymmetric motif can have rotational symmetry while lacking mirror symmetry. Its chirality, or handedness, is preserved by rotation and reversed by reflection.',
      steps: ['Draw a center marker and an off-center motif with a recognizable direction.', 'Choose eight placements including the original. Mark the direction of each position in 45° steps around the same center.', 'Copy the motif to those measured positions and rotate through the matching angles. Compare the original and last positions for closure.'],
      verify: 'Check the pivot-to-motif distance at each placement. Measure a few adjacent angles. The eighth copy position would repeat the location of the original after a full turn, so use the original plus seven new copies.',
      extend: 'Make a version with five repeats at 72°. Then replace every other motif in the eight-repeat version with its reflection and test which symmetries remain.',
      context: 'Radial organization appears in many independent decorative traditions. The construction gives you a way to describe a formal similarity and leaves room to study what different artists intended with it.',
      sources: ['pattern', 'rosette'],
      checks: [
        ['What interval places nine motifs evenly around a single pivot?', ['36°', '45°', '40°'], 2, 'The nine equal intervals must add to a full turn, so 360° ÷ 9 = 40°.'],
        ['Can a pattern have rotational symmetry without mirror symmetry?', ['Yes, an oriented asymmetric motif can retain its handedness', 'No, rotation always implies reflection', 'Only if every motif is a circle'], 0, 'A half turn or a smaller rotation does not reverse handedness. A mirror reflection does.']
      ]
    },
    'original-seal': {
      skill: 'Design, verify, and explain an original seal someone else can reconstruct from your instructions.',
      idea: 'An original design can be expressive and reproducible at the same time. Choose a small set of rules before drawing: one primary interval, one symmetry or asymmetry decision, and one reason for including each component. Keep guide geometry available so another person can audit the design.',
      steps: ['Write a brief with an intended use, a primary radius or module, and a single design goal. Start with a blank practice canvas.', 'Build a guide layer, then draw a final layer. Use at least three geometric elements, one measured interval, and one deliberately filled region.', 'Save a construction sheet and a presentation version. Add a short written construction order and an explanation of the symbols or references you chose.'],
      verify: 'Ask whether someone could reconstruct your seal from your sheet. Include the units, pivot, at least two measured relationships, and the intended print scale. Distinguish any documented cultural reference from your personal interpretation.',
      extend: 'Duplicate the seal and change only one rule, such as the number of repeats. Compare what becomes more legible at small sizes and what loses coherence. Explain why you prefer one version.',
      context: 'An original seal can express your own interpretation. When borrowing a form from a living tradition or an identifiable artwork, name the source and describe your adaptation with care.',
      sources: [],
      checks: [
        ['Which description makes a radial seal most reproducible?', ['Use a warm gold and make it feel balanced', 'Specify the pivot, base radius, repeat count, and construction order', 'Include only a screenshot of the finish'], 1, 'Those inputs describe the relationships and steps a second person needs to rebuild the form.'],
        ['Which statement distinguishes evidence from interpretation?', ['This figure has a measured sixfold repeat. I use it to suggest growth.', 'Sixfold repeat proves this design was always a symbol of growth.', 'Every similar design derives from the same source.'], 0, 'The first sentence reports something measurable. The second phrase identifies what the artist is choosing to express.']
      ]
    }
  };
  const courseOutcomes = {
    foundations: 'Place and measure exact anchors. Explain the circle, segment, and midpoint without relying on the grid.',
    'first-forms': 'Construct an equilateral triangle and a seven-circle rosette from a single compass opening.',
    'living-patterns': 'Track a lattice through repetitions, read a center network, and control figure and ground.',
    proportion: 'Calculate and test two constants, a recurrence, and the relationships that remain under scaling.',
    traditions: 'Compare geometry with documented examples from Śrīvidyā, Kabbalah, and Chinese thought.',
    'master-practice': 'Design a reproducible original work and support your decisions with measurements and sources.'
  };
  const courseFigures = {
    'first-circle': ['Circle and disk', 'The two marked radii meet at O. The diameter passes through O and spans two radii.'],
    'line-between-points': ['Perpendicular bisector', 'Equal-radius circles locate the perpendicular bisector. It intersects AB at midpoint M.'],
    'measure-interval': ['One interval in two units', 'The same endpoints give 1 in or 25.4 mm. The marks indicate quarter-inch subdivisions.'],
    'vesica-piscis': ['Center line and common chord', 'The gold circles have radius r. The mint common chord has length √3r.'],
    'equilateral-triangle': ['Triangle from equal radii', 'In the upper triangle, the equal sides AB, AC, and BC follow from the two equal compass openings.'],
    'seed-of-life': ['One center and six around it', 'The dashed hexagon connects the six outer centers. All its sides equal the circle radius.'],
    'flower-of-life': ['Two rings of lattice points', 'Gold centers form the first ring. Mint centers form the second. Circle radii stay equal throughout.'],
    'metatrons-cube': ['Circle-center network', 'Every pair of the thirteen centers is joined. Crossings away from a center are outside the original set of vertices.'],
    'revealed-petals': ['A chosen lens against its outlines', 'The mint lens is the intersection of the two circles. The artwork could highlight a different region while using the same guides.'],
    'golden-rectangle': ['Construct a golden rectangle from a square', 'The arc from the square’s bottom midpoint reaches the new corner. The remaining rectangle on the right repeats the proportions.'],
    'fibonacci-growth': ['Fibonacci squares', 'Squares of sides 1, 1, 2, 3, 5 and 8 form a growing rectangle. Each new side equals the sum of the two just before it.'],
    'pi-study': ['Circle between two hexagons', 'The inner hexagon has shorter perimeter than the circle. The outer hexagon provides the upper bound.'],
    'sri-yantra': ['Testing a shared crossing', 'Three lines meet at one point on the left. Moving one line creates distinct intersections on the right.'],
    'tree-of-life': ['Nodes, paths, and a vertical axis', 'This schematic shows how paired positions and adjacency can be studied in the diagram. See the manuscript for a historical example.'],
    'yin-yang': ['Two semicircles within one circle', 'The dots mark the centers of the semicircles. The dashed diameter helps locate them.'],
    'lasso-transform': ['Rotation and uniform scale', 'The triangles have the same angles. The second is rotated and its lengths are multiplied by the scale factor.'],
    'radial-composition': ['Eight repeats on one radius', 'Each arrow is placed at the same distance from the center. The interval is 45°.'],
    'original-seal': ['From guide to finished motif', 'The guide construction on the left sets the radius and midpoint. The figure on the right adds a deliberate focal region.']
  };
  function drawCourseFigure(id, figure = $('#courseFigure'), frame = Infinity, progress = 1) {
    if (!figure) return [];
    const width = 440, height = 226, ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (figure.width !== width * ratio || figure.height !== height * ratio) {
      figure.width = width * ratio; figure.height = height * ratio;
    }
    const pen = figure.getContext('2d');
    if (!pen) return [];
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.lineWidth = 2; pen.lineCap = 'round'; pen.lineJoin = 'round';
    const gold = '#eac77d', mint = '#a5f6d4', violet = '#ad96da', dim = '#8c7ba5';
    const steps = [];
    let portion = 1;
    function phase(instruction, draw) {
      const index = steps.push(instruction) - 1;
      if (index > frame) return;
      portion = index === frame ? Math.max(0, Math.min(1, progress)) : 1;
      pen.globalAlpha = index === frame ? .55 + portion * .45 : 1;
      draw();
      pen.globalAlpha = 1;
    }
    function stroke(color, trace, dashed = false) {
      pen.strokeStyle = color; pen.setLineDash(dashed ? [5, 5] : []);
      pen.beginPath(); trace(); pen.stroke();
    }
    function arc(x, y, radius, start, sweep, color = gold, dashed = false) {
      stroke(color, () => pen.arc(x, y, radius, start, start + sweep * portion, sweep < 0), dashed);
    }
    function circle(x, y, radius, color = gold, dashed = false) {
      arc(x, y, radius, 0, Math.PI * 2, color, dashed);
    }
    function path(points, color = gold, closed = false, dashed = false) {
      const route = closed ? [...points, points[0]] : points;
      const spans = route.slice(1).map((point, index) => dist(route[index], point));
      let remaining = spans.reduce((sum, length) => sum + length, 0) * portion;
      stroke(color, () => {
        pen.moveTo(route[0].x, route[0].y);
        for (let i = 0; i < spans.length && remaining > 0; i++) {
          const a = route[i], b = route[i + 1], t = Math.min(1, remaining / spans[i]);
          pen.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
          remaining -= spans[i];
        }
        if (closed && portion === 1) pen.closePath();
      }, dashed);
    }
    function segment(x1, y1, x2, y2, color = gold, dashed = false) {
      path([{ x: x1, y: y1 }, { x: x2, y: y2 }], color, false, dashed);
    }
    function dot(x, y, color = mint) {
      pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, 3.1, 0, Math.PI * 2); pen.fill();
    }
    function label(value, x, y, color = '#f0e6f4') {
      pen.fillStyle = color; pen.font = '600 14px system-ui, sans-serif'; pen.textAlign = 'center'; pen.fillText(value, x, y);
    }
    const center = { x: 220, y: 110 };
    const around = (count, radius, offset = 0, point = center) =>
      Array.from({ length: count }, (_, index) => polar(radius, offset + Math.PI * 2 * index / count, point));
    function lensFill(x, y, radius) {
      pen.save();
      pen.beginPath(); pen.arc(x - radius / 2, y, radius, 0, Math.PI * 2); pen.clip();
      pen.fillStyle = `rgba(165,246,212,${.38 * portion})`;
      pen.beginPath(); pen.arc(x + radius / 2, y, radius, 0, Math.PI * 2); pen.fill();
      pen.restore();
    }
    switch (id) {
      case 'first-circle':
        phase('Mark the center O. Set the compass opening by choosing a point on the right.', () => {
          dot(220, 109); dot(296, 109); label('O', 208, 129);
          segment(220, 109, 296, 109, mint); label('r', 259, 96, mint);
        });
        phase('Sweep that same distance all the way around O to trace the circle.', () => circle(220, 109, 76));
        phase('Extend a radius across O. The diameter spans two radii.', () => {
          segment(144, 109, 220, 109, dim); segment(220, 109, 220, 33, mint);
          dot(144, 109); dot(220, 33); label('r', 232, 69, mint);
          label('diameter = 2r', 220, 203);
        });
        break;
      case 'line-between-points':
      case 'vesica-piscis':
      case 'equilateral-triangle': {
        const radius = 83, left = center.x - radius / 2, right = center.x + radius / 2;
        const y = center.y, top = y - Math.sqrt(3) * radius / 2, bottom = 2 * y - top;
        const vesica = id === 'vesica-piscis';
        if (!vesica) phase('Draw AB. Use its length as your compass opening.', () => {
          segment(left, y, right, y, mint); dot(left, y); dot(right, y);
          label('A', left, 133); label('B', right, 133);
        });
        phase(vesica ? 'Draw the first circle from A. Mark B on its edge, one radius away.' : 'Set the compass at A and draw a circle through B.', () => {
          circle(left, y, radius);
          if (vesica) { dot(left, y); dot(right, y); label('A', left, 133); label('B', right, 133); }
        });
        phase(vesica ? 'Move the compass to B. Keep the opening fixed so the new circle passes through A.' : 'Draw the same circle from B, so it passes through A.', () => {
          arc(right, y, radius, Math.PI, Math.PI * 2); dot(center.x, top); dot(center.x, bottom);
        });
        if (vesica) phase('Join the centers. AB is exactly one radius long.', () => segment(left, y, right, y, mint));
        if (id !== 'equilateral-triangle') phase(
          vesica ? 'Join the crossings to draw the common chord. The two arcs bound the lens.'
            : 'Join the crossings. Their line bisects AB at M and meets it at a right angle.', () => {
            if (vesica) lensFill(center.x, y, radius);
            segment(center.x, top, center.x, bottom, mint, !vesica);
            dot(center.x, y); label('M', center.x - 13, 132);
          });
        if (id !== 'line-between-points') phase('Connect the upper crossing to both centers. All three sides equal one radius.', () => {
          path([{ x: left, y }, { x: center.x, y: top }, { x: right, y }], violet);
          label('C', center.x, 28);
        });
        break;
      }
      case 'measure-interval':
        phase('Choose endpoints A and B. Place the Measure tool on both points.', () => {
          segment(91, 112, 349, 112, mint); dot(91, 112); dot(349, 112);
          label('A', 91, 158); label('B', 349, 158);
        });
        phase('Read one inch. The short ruler marks divide that span into quarters.', () => {
          for (let tick = 0; tick <= 4; tick++) {
            const x = 91 + 64.5 * tick, half = tick === 0 || tick === 4 ? 17 : 9;
            segment(x, 112 - half, x, 112 + half, violet);
          }
          label('1 in', 220, 75);
        });
        phase('Switch to millimeters. The readout changes to 25.4 mm. The endpoints stay put.', () => {
          pen.clearRect(130, 52, 180, 34);
          label('1 in = 25.4 mm', 220, 75);
        });
        break;
      case 'seed-of-life':
      case 'flower-of-life': {
        const radius = id === 'seed-of-life' ? 43 : 32, ring = around(6, radius);
        const drawCenteredCircle = ({ x, y }, color = gold) => { circle(x, y, radius, color); dot(x, y, color); };
        phase('Draw the center circle and keep its radius fixed for all circles that follow.', () => drawCenteredCircle(center));
        ring.forEach((point, index) => phase(
          index === 0 ? 'Place the next center on the edge of the first circle.' :
            index === 5 ? 'Close the ring. The six outside centers form a regular hexagon.' :
              `Use the next shared crossing as the center of outer circle ${index + 1}.`,
          () => drawCenteredCircle(point)
        ));
        if (id === 'flower-of-life') {
          const outer = secondRingCenters(radius, center);
          for (let i = 0; i < outer.length; i += 4) {
            phase(`Carry the same radius into the second ring. Draw outer-ring circles ${i + 1} through ${i + 4}.`,
              () => outer.slice(i, i + 4).forEach(point => drawCenteredCircle(point, violet)));
          }
        }
        phase(id === 'seed-of-life' ? 'Connect the outer centers to see the hexagon inside the seven circles.'
          : 'Connect the first six centers to see the hexagonal lattice inside the nineteen equal circles.', () => path(ring, mint, true, true));
        break;
      }
      case 'metatrons-cube': {
        const vertices = [center, ...around(6, 39), ...around(6, 78)];
        phase('Locate the thirteen Fruit of Life centers. Start with the middle, then two rings of six.', () => {
          vertices.forEach(({ x, y }) => { circle(x, y, 19.5, dim, true); dot(x, y); });
        });
        phase('Connect the central point to the twelve around it.', () => vertices.slice(1).forEach(next => path([center, next], mint)));
        phase('Join every other pair of centers once. Each straight segment links two original points.', () => {
          vertices.slice(1).forEach((point, index) => vertices.slice(index + 2).forEach(next => path([point, next], dim)));
        });
        phase('Trace the outside hexagon. Follow its edges through the denser line network.', () => path(vertices.slice(7), gold, true));
        break;
      }
      case 'revealed-petals':
        phase('Start from one circle. Keep its outline on the construction layer.', () => circle(181, 110, 78));
        phase('Add the equal circle that passes through the first center.', () => arc(259, 110, 78, Math.PI, Math.PI * 2));
        phase('On a separate layer, fill the enclosed lens. Its edges follow the two arcs.', () => lensFill(220, 110, 78));
        break;
      case 'golden-rectangle': {
        const x = 120, y = 48, side = 119, right = x + side * (1 + Math.sqrt(5)) / 2, bottom = y + side;
        phase('Draw a square. Mark the midpoint of its lower side.', () => {
          path([{ x, y }, { x: x + side, y }, { x: x + side, y: bottom }, { x, y: bottom }], gold, true);
          dot(x + side / 2, bottom); label('square', x + side / 2, 106);
        });
        phase('Set the compass at the midpoint and open it to the opposite upper corner.', () => segment(x + side / 2, bottom, x + side, y, violet, true));
        phase('Swing that opening down to the extended base. The arc sets the new width.', () => {
          arc(x + side / 2, bottom, side * Math.sqrt(5) / 2, -Math.atan(2), Math.atan(2), violet, true);
          segment(x + side, bottom, right, bottom, mint); dot(right, bottom);
        });
        phase('Raise a perpendicular and close the rectangle. The remaining strip has the same proportion, turned a quarter turn.', () => {
          path([{ x: right, y: bottom }, { x: right, y }, { x: x + side, y }], mint);
          label('similar', (right + x + side) / 2, 106);
        });
        break;
      }
      case 'fibonacci-growth': {
        const unit = 20, x = 50, y = 113 - 7 * unit;
        const transform = (left, top) => ({ x: x + unit * left, y: y + unit * top });
        fibonacciTiles.forEach(({ x: left, y: top, side: size }, index) => phase(index < 2 ?
          (index === 0 ? 'Begin with a one-unit square.' : 'Place a second one-unit square against its right edge.') :
          `Add a square of side ${size}, the sum of the previous two sides. It fits along the exposed edge.`, () => {
          const a = x + unit * left, b = y + unit * top, extent = unit * size;
          path([{ x: a, y: b }, { x: a + extent, y: b }, { x: a + extent, y: b + extent }, { x: a, y: b + extent }], index % 2 ? mint : gold, true);
          label(String(size), a + extent / 2, b + extent / 2 + 5);
        }));
        phase('Draw one quarter-circle in each square. Their arcs turn smoothly at the joins, while their radii follow the Fibonacci numbers.', () => {
          fibonacciTiles.forEach(tile => path(fibonacciArc(tile, transform), violet));
        });
        break;
      }
      case 'pi-study':
        phase('Draw a circle. Its circumference is π times its diameter.', () => { dot(220, 110); circle(220, 110, 76); });
        phase('Inscribe a hexagon. Its perimeter, made of six straight chords, is shorter than the circumference.', () => path(around(6, 76), mint, true));
        phase('Draw the outer hexagon with each side tangent to the circle. Its perimeter is the upper bound.', () => path(around(6, 76 / Math.cos(Math.PI / 6), Math.PI / 6), violet, true));
        break;
      case 'sri-yantra':
        phase('This study isolates three edges. Start by crossing two of them at a single point.', () => {
          segment(85, 155, 185, 65, gold); segment(85, 65, 185, 155, violet); dot(135, 110);
        });
        phase('Run the third edge through that same point. All three edges share one intersection.', () => {
          segment(80, 110, 190, 110, mint); label('One crossing', 135, 189);
        });
        phase('In the copy, move the third edge slightly. One common crossing becomes three separate crossings.', () => {
          segment(259, 155, 359, 65, gold); segment(259, 65, 359, 155, violet);
          segment(254, 127, 364, 127, mint);
          dot(309, 110); dot(309 - 17 / .9, 127); dot(309 + 17 / .9, 127);
          label('Separate crossings', 309, 189);
        });
        break;
      case 'tree-of-life': {
        const nodes = [{ x: 220, y: 22 }, { x: 174, y: 52 }, { x: 266, y: 52 }, { x: 174, y: 89 }, { x: 266, y: 89 }, { x: 220, y: 107 }, { x: 174, y: 139 }, { x: 266, y: 139 }, { x: 220, y: 166 }, { x: 220, y: 196 }];
        const drawNode = ({x, y}) => { dot(x, y); circle(x, y, 8); };
        phase('Draw the vertical axis. Place the four central nodes along it.', () => {
          segment(220, 8, 220, 212, mint, true); nodes.filter(node => node.x === 220).forEach(drawNode);
        });
        phase('Add three mirrored pairs, each equally spaced from the center line.', () => nodes.filter(node => node.x !== 220).forEach(drawNode));
        phase('Trace the paths between the nodes shown in this schematic. Follow which nodes connect before comparing another layout.', () => {
          [[0,1],[0,2],[1,2],[1,3],[2,4],[3,5],[4,5],[3,6],[4,7],[5,6],[5,7],[5,8],[6,8],[7,8],[8,9]].forEach(([a,b]) => path([nodes[a], nodes[b]], violet));
        });
        break;
      }
      case 'yin-yang':
        phase('Draw the outer circle and its vertical diameter.', () => { circle(220, 110, 84); segment(220, 26, 220, 194, dim, true); });
        phase('Mark the midpoint of each half. The upper midpoint centers the right-facing semicircle.', () => {
          dot(220, 68); dot(220, 152); arc(220, 68, 42, -Math.PI / 2, Math.PI, mint);
        });
        phase('Use the lower midpoint for the left-facing semicircle. The two arcs meet at the center.', () => arc(220, 152, 42, -Math.PI / 2, -Math.PI, mint));
        phase('Add equal dots at the two small centers. Each inner arc has half the outer circle’s radius.', () => {
          circle(220, 68, 7, gold); circle(220, 152, 7, mint);
          dot(220, 110); label('R ÷ 2', 295, 73, mint);
        });
        break;
      case 'lasso-transform': {
        const first = [{ x: 90, y: 139 }, { x: 159, y: 139 }, { x: 114, y: 83 }];
        const pivot = { x: 125, y: 110 };
        const copy = (angle, scale) => first.map(point => {
          const turned = rotatedPoint(point, pivot, angle);
          return { x: 301 + (turned.x - pivot.x) * scale, y: 107 + (turned.y - pivot.y) * scale };
        });
        phase('Draw and lasso a motif. Mark two points you can measure again later.', () => {
          path(first, gold, true); dot(90, 139); dot(159, 139); label('original', 125, 197);
        });
        phase('Copy the motif. Move the copy sideways. The reference length stays the same.', () => path(copy(0, 1), dim, true, true));
        phase('Rotate the copy around its pivot and scale it to 150%. The angles stay the same.', () => {
          path(copy(Math.PI / 5 * portion, 1 + .5 * portion), mint, true);
          dot(301, 107); label('rotated · scale 1.5', 301, 197);
        });
        break;
      }
      case 'radial-composition': {
        const ring = around(8, 73);
        function mark(point, index) {
          const angle = index * Math.PI / 4, tip = polar(14, angle, point);
          path([point, tip], mint);
          path([polar(8, angle + 2.45, tip), tip, polar(8, angle - 2.45, tip)], mint);
        }
        phase('Choose a pivot and a radius. Draw a guide circle for your motif placements.', () => { circle(220, 110, 73, dim, true); dot(220, 110); });
        phase('Mark the first two directions. Divide 360° by eight to get 45° between them.', () => {
          ring.slice(0, 2).forEach(point => path([center, point], gold, false, true)); label('45°', 255, 126, gold);
        });
        phase('Place and turn the first two motifs to match their directions.', () => ring.slice(0, 2).forEach(mark));
        phase('Continue around the same radius. Stop after the eighth placement to avoid repeating the first position.', () => ring.slice(2).forEach((point, index) => mark(point, index + 2)));
        break;
      }
      case 'original-seal':
        phase('Choose a rule for your seal. Here, two equal circles share one radius between centers.', () => {
          circle(104, 111, 48); circle(152, 111, 48); label('guide', 128, 185);
        });
        phase('Record a repeatable measurement so you can reconstruct the drawing later.', () => {
          segment(104, 111, 152, 111, mint, true); dot(104, 111); dot(152, 111); label('r', 128, 102, mint);
        });
        phase('Build a presentation copy. Fill one region to emphasize the lens and keep the measured guide available.', () => {
          lensFill(311, 111, 48); circle(287, 111, 48); circle(335, 111, 48); label('composition', 311, 185);
        });
        break;
    }
    return steps;
  }

  let courseReading = null, glossaryReturn = null, courseDemo = null;
  const reduceCourseMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function demoPanel({ id, title }) {
    return `<section class="course-section course-demo" id="courseDemo" aria-labelledby="courseDemoTitle" hidden>
      <h4 id="courseDemoTitle" tabindex="-1">Watch ${escapeHTML(title)}</h4>
      <figure class="course-figure">
        <canvas id="courseDemoFigure" width="440" height="226" role="img" aria-describedby="courseDemoInstruction" aria-label="${escapeHTML(title)} construction"></canvas>
        <figcaption role="status"><b id="courseDemoStep"></b><span id="courseDemoInstruction"></span></figcaption>
      </figure>
      <div class="course-demo-controls">
        <button class="course-button" type="button" data-demo-control="previous">Previous step</button>
        <button class="course-button" type="button" id="courseDemoPlay" data-demo-control="play">Play</button>
        <button class="course-button" type="button" data-demo-control="next">Next step</button>
        <button class="course-button" type="button" data-demo-control="restart">Start over</button>
        <button class="course-button course-demo-draw" type="button" data-learning-lesson="${id}">Draw it yourself</button>
      </div>
    </section>`;
  }
  function stopCourseDemo() {
    if (courseDemo?.animation) cancelAnimationFrame(courseDemo.animation);
    courseDemo = null;
  }
  function drawDemoStep() {
    const { id, figure, index, elapsed, steps, playing } = courseDemo;
    const progress = reduceCourseMotion.matches ? 1 : Math.min(1, elapsed / 1000);
    if (courseDemo.renderedIndex !== index || courseDemo.renderedProgress !== progress) {
      drawCourseFigure(id, figure, index, progress);
      courseDemo.renderedIndex = index;
      courseDemo.renderedProgress = progress;
    }
    const counter = $('#courseDemoStep'), label = `Step ${index + 1} of ${steps.length}`;
    if (counter.textContent !== label) {
      counter.textContent = label;
      $('#courseDemoInstruction').textContent = steps[index];
      $('[data-demo-control="previous"]').setAttribute('aria-disabled', String(index === 0));
      $('[data-demo-control="next"]').setAttribute('aria-disabled', String(index === steps.length - 1));
    }
    const play = $('#courseDemoPlay');
    const playLabel = playing ? 'Pause' : index === steps.length - 1 && progress === 1 ? 'Replay' : 'Play';
    if (play.textContent !== playLabel) play.textContent = playLabel;
  }
  function playDemoFrame(now) {
    const demo = courseDemo;
    if (!demo?.playing) return;
    demo.elapsed += demo.lastTime ? Math.min(100, now - demo.lastTime) : 0;
    demo.lastTime = now;
    const length = Math.max(2700, demo.steps[demo.index].length * 37);
    if (demo.elapsed >= length) {
      if (demo.index === demo.steps.length - 1) demo.playing = false;
      else { demo.index++; demo.elapsed = 0; }
    }
    drawDemoStep();
    demo.animation = demo.playing ? requestAnimationFrame(playDemoFrame) : 0;
  }
  function setDemoPlaying(playing) {
    if (courseDemo.animation) cancelAnimationFrame(courseDemo.animation);
    courseDemo.playing = playing;
    courseDemo.lastTime = 0;
    drawDemoStep();
    courseDemo.animation = playing ? requestAnimationFrame(playDemoFrame) : 0;
  }
  function openCourseDemo(id) {
    const panel = $('#courseDemo');
    if (!panel || courseReading !== id) return;
    if (!courseDemo) {
      const figure = $('#courseDemoFigure'), steps = drawCourseFigure(id, figure, -1);
      if (!steps.length) return;
      courseDemo = { id, figure, steps, index: 0, elapsed: reduceCourseMotion.matches ? 1000 : 0, playing: false, animation: 0, lastTime: 0 };
      panel.hidden = false;
      $('[data-course-watch]').setAttribute('aria-expanded', 'true');
      setDemoPlaying(!reduceCourseMotion.matches);
    }
    panel.scrollIntoView({ block: 'start' });
    $('#courseDemoTitle').focus({ preventScroll: true });
  }
  function controlCourseDemo(action) {
    if (!courseDemo) return;
    const demo = courseDemo, last = demo.steps.length - 1;
    if (action === 'play') {
      if (!demo.playing && demo.index === last && demo.elapsed >= 1000) { demo.index = 0; demo.elapsed = 0; }
      setDemoPlaying(!demo.playing);
      return;
    }
    if ((action === 'previous' && demo.index === 0) || (action === 'next' && demo.index === last)) return;
    demo.index = action === 'restart' ? 0 : demo.index + (action === 'next' ? 1 : -1);
    demo.elapsed = 1000;
    setDemoPlaying(false);
  }
  const courseGlossary = [
    ['Anchor', 'A point, such as a center, endpoint, or intersection, that you can use to place another form.'],
    ['Arc', 'A portion of a circle’s boundary. A semicircle is an arc that spans half a turn.'],
    ['Chord', 'A segment with both endpoints on a circle. A chord through the center is a diameter.'],
    ['Concurrency', 'The meeting of three or more lines at one point.'],
    ['Congruence', 'Two forms have the same shape and size. A move, a turn, or a reflection can make them coincide.'],
    ['Disk', 'The circular region including its interior and boundary.'],
    ['Figure and ground', 'The form you perceive as the subject and the area you read as its background.'],
    ['Lattice', 'A repeating arrangement of points made by stepping in fixed directions.'],
    ['Locus', 'A set of points with a shared property, such as all points one radius from a center.'],
    ['Mandorla', 'An almond-shaped frame used around a figure in some traditions of religious art.'],
    ['Perpendicular bisector', 'A line that passes through a segment’s midpoint and meets the segment at a right angle.'],
    ['Phyllotaxis', 'The arrangement of leaves, seeds, or other parts on a plant.'],
    ['Pivot', 'The fixed point about which a form rotates.'],
    ['Projection', 'A mapping from one space to another, as when a three-dimensional object is represented on a plane.'],
    ['Similarity', 'Two figures have the same shape. Corresponding angles are equal and corresponding lengths share one scale ratio.'],
    ['Tangency', 'Contact at a point where curves share a tangent direction. Two externally tangent circles are as far apart as the sum of their radii.'],
    ['Tessellation', 'A tiling that covers the plane without gaps or overlapping interiors.'],
    ['Bindu', 'A point at the center of some South Asian sacred diagrams, including the Śrī Yantra.']
  ].sort(([first], [second]) => first.localeCompare(second));
  const capstoneReview = [
    'I recorded my base length, its unit, and my construction order.',
    'I measured two relationships and explained why they hold.',
    'I identified the sources I used and labeled my own interpretations.',
    'I saved a construction sheet and a finished version.'
  ];
  function lookupLesson(id) { return allLessons.find(lesson => lesson.id === id); }
  function solvedCheckCount(id) { return learning.knowledge[id]?.length || 0; }
  function hasLessonKnowledge(id) { return solvedCheckCount(id) === courseLessons[id].checks.length; }
  function renderCourseProgress() {
    const practiced = new Set(learning.completed).size;
    const tested = allLessons.filter(lesson => hasLessonKnowledge(lesson.id)).length;
    const percent = Math.round(practiced / allLessons.length * 100);
    $('#learningProgressValue').textContent = `${percent}%`;
    $('#learningProgressRing').style.setProperty('--progress', percent);
    $('#learningCompletedCount').textContent = `${practiced} of ${allLessons.length} practiced`;
    $('#learningKnowledgeCount').textContent = `${tested} of ${allLessons.length} knowledge checks passed`;
  }
  function courseSourcesMarkup(sourceIDs) {
    if (!sourceIDs.length) return '';
    return `<section class="course-section">
      <h4>Sources and further study</h4><ul class="course-sources">${sourceIDs.map(id => {
        const [title, url] = courseSources[id];
        return `<li><a href="${escapeHTML(url)}" target="_blank" rel="noopener">${escapeHTML(title)}</a></li>`;
      }).join('')}</ul></section>`;
  }
  function lessonChecksMarkup(id) {
    return courseLessons[id].checks.map(([prompt, options, correct, reason], index) => {
      const solved = learning.knowledge[id]?.includes(index);
      return `<form class="course-question" data-course-check="${index}" data-lesson="${id}">
        <fieldset><legend>${escapeHTML(prompt)}</legend>
        ${options.map((option, optionIndex) =>
          `<label><input type="radio" name="courseAnswer" value="${optionIndex}" required${solved && optionIndex === correct ? ' checked' : ''}${solved ? ' disabled' : ''} /><span>${escapeHTML(option)}</span></label>`).join('')}
        </fieldset><button type="submit" class="course-button"${solved ? ' disabled' : ''}>${solved ? 'Passed' : 'Check answer'}</button>
        <p class="course-feedback" role="status"${solved ? ' data-result="correct"' : ''}>${solved ? escapeHTML(reason) : ''}</p>
      </form>`;
    }).join('');
  }
  function capstoneReviewMarkup() {
    return `<section class="course-section">
      <h4>Before you share your seal</h4>
      <div class="course-capstone">${capstoneReview.map((item, index) =>
        `<label><input type="checkbox" data-capstone-review="${index}"${learning.capstone.includes(index) ? ' checked' : ''} /><span>${escapeHTML(item)}</span></label>`).join('')}</div>
    </section>`;
  }
  function renderCourseChapter(lesson) {
    const content = courseLessons[lesson.id], [figureTitle, caption] = courseFigures[lesson.id];
    return `<article class="course-chapter">
      <nav class="course-chapter-nav" aria-label="Lesson navigation"><button type="button" class="course-button" data-course-back>All lessons in ${escapeHTML(lesson.levelTitle)}</button>
      <button type="button" class="course-button" data-course-glossary>Glossary</button></nav>
      <header class="course-chapter-heading">
        <p class="course-topic">${escapeHTML(lesson.levelTitle)}</p>
        <h3 id="courseReadingTitle" tabindex="-1">${escapeHTML(lesson.title)}</h3>
        <p>${escapeHTML(content.skill)}</p>
      </header>
      <div class="course-paths" aria-label="Choose how to learn">
        <button class="course-path" type="button" data-course-watch="${lesson.id}" aria-controls="courseDemo" aria-expanded="false">
          <span class="course-path-icon" aria-hidden="true">▷</span><span><b>Watch construction</b><small>See the form take shape, one step at a time.</small></span>
        </button>
        <button class="course-path course-path-draw" type="button" data-learning-lesson="${lesson.id}">
          <span class="course-path-icon" aria-hidden="true">⌖</span><span><b>Draw it yourself</b><small>${practicePlans[lesson.id] ? 'Follow the highlighted anchors on a practice canvas.' : 'Build the form on a practice canvas with one instruction at a time.'}</small></span>
        </button>
      </div>
      ${demoPanel(lesson)}
      <div class="course-concept">
        <section class="course-section"><h4>The geometry</h4><p>${escapeHTML(content.idea)}</p></section>
        <figure class="course-figure"><canvas id="courseFigure" width="440" height="226" role="img" aria-label="${escapeHTML(figureTitle)}"></canvas><figcaption><strong>${escapeHTML(figureTitle)}</strong> ${escapeHTML(caption)}</figcaption></figure>
      </div>
      <section class="course-section course-method">
        <h4>Construct it</h4>
        <ol>${content.steps.map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol>
        <div class="lesson-card-actions">
          <button class="lesson-start" type="button" data-learning-lesson="${lesson.id}" data-course-study>Open study canvas</button>
        </div>
      </section>
      <div class="course-apply">
        <section class="course-section"><h4>Verify your result</h4><p>${escapeHTML(content.verify)}</p></section>
        <section class="course-section"><h4>Go further</h4><p>${escapeHTML(content.extend)}</p></section>
      </div>
      <section class="course-section course-context">
        <h4>History and meaning</h4><p>${escapeHTML(content.context)}</p>
        ${lessonNotes(lesson, false)}
      </section>
      <section class="course-section"><h4>Check your understanding</h4><div class="course-checks">${lessonChecksMarkup(lesson.id)}</div></section>
      ${lesson.id === 'original-seal' ? capstoneReviewMarkup() : ''}
      ${courseSourcesMarkup(content.sources)}
      ${nextCourseLesson(lesson)}
    </article>`;
  }
  function nextCourseLesson(lesson) {
    const next = allLessons[allLessons.indexOf(lesson) + 1];
    return next ? `<footer class="course-chapter-footer"><button class="course-button" type="button" data-course-read="${next.id}">Next lesson · ${escapeHTML(next.title)}</button></footer>` : '';
  }
  function renderCourseGlossary() {
    return `<article class="course-chapter"><nav class="course-chapter-nav" aria-label="Lesson navigation"><button class="course-button" type="button" data-course-back>${glossaryReturn ? 'Back to lesson' : 'Back to lessons'}</button></nav>
      <header class="course-chapter-heading"><h3 id="courseReadingTitle" tabindex="-1">Glossary</h3><p>Terms used throughout the Forma Sacra course.</p></header>
      <dl class="course-glossary">${courseGlossary.map(([term, definition]) => `<div><dt>${escapeHTML(term)}</dt><dd>${escapeHTML(definition)}</dd></div>`).join('')}</dl></article>`;
  }
  function renderQuickStart() {
    return `<article class="course-chapter">
      <nav class="course-chapter-nav" aria-label="Lesson navigation"><button type="button" class="course-button" data-course-back>Explore lessons</button></nav>
      <header class="course-chapter-heading">
        <h3 id="courseReadingTitle" tabindex="-1">Quick start</h3>
        <p>Draw, repeat, and save your first design.</p>
      </header>
      <section class="course-section course-method">
        <ol>
          <li><strong>Draw a circle.</strong> Choose Circle, place the center, then place the edge. Enter a radius or diameter in the exact size panel if you have a measurement in mind.</li>
          <li><strong>Repeat the circle.</strong> Aim the copy at a point on the first circle and look for the mint ring. Place the copy, then choose Done.</li>
          <li><strong>Select and edit.</strong> Tap a stroke with Select to move, copy, or erase it. To select several shapes, drag from empty canvas around their centers, then drag the group or choose an action. To remove one polygon edge, tap it and choose More → Erase tapped edge. Use Pick parts to select individual lines and circles for a group.</li>
          <li><strong>Save your drawing.</strong> Projects keeps drawings in this browser. Use Export to save an editable project file or a PNG you can share.</li>
        </ol>
        <button class="lesson-start" type="button" data-course-read="first-circle">Open the first circle lesson</button>
      </section>
    </article>`;
  }
  function renderConstructionWorkshop() {
    return `<article class="course-chapter">
      <nav class="course-chapter-nav" aria-label="Lesson navigation">
        <button type="button" class="course-button" data-course-back>Back to lessons</button>
      </nav>
      <header class="course-chapter-heading">
        <h3 id="courseReadingTitle" tabindex="-1">Compass &amp; ruler</h3>
        <p>Follow each diagram on paper with a pencil, compass, and straightedge. Some polygons use a marked ruler to measure the compass opening.</p>
      </header>
      <section class="course-section construction-workshop" id="constructionWorkshop" aria-label="Step-by-step construction"></section>
      <section class="course-section">
        <h4>Further reading</h4>
        <ul class="course-sources">
          <li><a href="https://www.maths.tcd.ie/~dwilkins/Euclid/Elements_Heath1925/SelectedFromBooksIItoIV/SelectedFromBooksIItoIV.pdf" target="_blank" rel="noopener">Euclid’s Elements, Book IV</a></li>
          <li><a href="https://www.numdam.org/item/?id=JMPA_1837_1_2__366_0" target="_blank" rel="noopener">Wantzel on the limits of compass-and-straightedge construction</a></li>
        </ul>
      </section>
    </article>`;
  }
  function openCourseChapter(id) {
    if (id === 'glossary' && courseReading !== 'glossary') glossaryReturn = courseReading;
    courseReading = id;
    const lesson = lookupLesson(id);
    if (lesson) learning.selectedLevel = lesson.levelId;
    saveLearning();
    renderLearning();
    $('#learningDetail').scrollTop = 0;
    $('#courseReadingTitle')?.focus({ preventScroll: true });
  }
  function renderLearning() {
    renderCourseProgress();
    const level = learningLevels.find(item => item.id === learning.selectedLevel) || learningLevels[0];
    $('#learningLevels').innerHTML = learningLevels.map(item => {
      const practiced = item.lessons.filter(lesson => learning.completed.includes(lesson.id)).length;
      const tested = item.lessons.filter(lesson => hasLessonKnowledge(lesson.id)).length;
      return `<button type="button" class="learning-level-button${item === level ? ' active' : ''}" data-learning-level="${item.id}"${item === level ? ' aria-current="true"' : ''}>
        <span class="learning-level-number" aria-hidden="true">${item.number}</span>
        <span><b>${escapeHTML(item.title)}</b><small>${escapeHTML(item.subtitle)}</small></span>
        <span class="learning-level-check" aria-label="${practiced} practiced and ${tested} checked of ${item.lessons.length}">${practiced}/${item.lessons.length}</span>
      </button>`;
    }).join('');
    $('#courseLevelSelect').value = level.id;
    const detail = $('#learningDetail'), currentView = courseReading || level.id;
    const priorView = detail.dataset.view;
    stopCourseDemo();
    detail.dataset.level = level.id; detail.dataset.view = currentView;
    if (courseReading === 'glossary') detail.innerHTML = renderCourseGlossary();
    else if (courseReading === 'quick-start') detail.innerHTML = renderQuickStart();
    else if (courseReading === 'constructions') {
      detail.innerHTML = renderConstructionWorkshop();
      window.mountCompassWorkshop($('#constructionWorkshop'));
    }
    else if (courseReading) {
      detail.innerHTML = renderCourseChapter(lookupLesson(courseReading));
      drawCourseFigure(courseReading);
    } else {
      detail.innerHTML = `<header class="learning-level-intro">
        <div><h3 id="courseLevelTitle" tabindex="-1">${escapeHTML(level.title)}</h3><p>${escapeHTML(courseOutcomes[level.id])}</p></div>
        <button class="course-button" type="button" data-course-glossary>Glossary</button>
      </header><div class="lesson-list">${level.lessons.map(lesson => {
        const practiced = learning.completed.includes(lesson.id), tested = hasLessonKnowledge(lesson.id);
        return `<article class="lesson-card${practiced ? ' complete' : ''}">
          <header class="lesson-card-header">
            <i class="lesson-icon" aria-hidden="true">${lesson.icon}</i>
            <div class="lesson-copy"><small>${practiced ? 'Practiced' : 'Practice available'} · ${tested ? 'Knowledge check passed' : 'Knowledge check available'}</small>
              <h4>${escapeHTML(lesson.title)}</h4><p>${escapeHTML(courseLessons[lesson.id].skill)}</p>
            </div>
            <div class="lesson-card-actions"><button class="lesson-start" type="button" data-course-read="${lesson.id}" aria-label="Open ${escapeHTML(lesson.title)} lesson">Open lesson</button></div>
          </header>
        </article>`;
      }).join('')}</div>`;
    }
    if (priorView !== currentView) detail.scrollTop = 0;
  }
  function handleCourseCheck(event) {
    const form = event.target.closest('[data-course-check]');
    if (!form) return;
    event.preventDefault();
    const id = form.dataset.lesson, index = Number(form.dataset.courseCheck), selected = form.querySelector('input:checked');
    if (!selected) return;
    const [, , correct, explanation] = courseLessons[id].checks[index];
    const feedback = form.querySelector('.course-feedback');
    if (Number(selected.value) !== correct) {
      feedback.dataset.result = 'retry';
      feedback.textContent = 'Try again. Review the geometry or the worked example just above.';
      return;
    }
    learning.knowledge[id] = Array.from(new Set([...(learning.knowledge[id] || []), index]));
    saveLearning();
    renderCourseProgress();
    feedback.dataset.result = 'correct';
    feedback.textContent = explanation + (hasLessonKnowledge(id) ? ' Lesson knowledge check passed.' : '');
    const button = form.querySelector('button');
    button.disabled = true;
    button.textContent = 'Passed';
    form.querySelectorAll('input').forEach(input => { input.disabled = true; });
  }
  function handleCourseReview(event) {
    const control = event.target.closest('[data-capstone-review]');
    if (!control) return;
    const item = Number(control.dataset.capstoneReview);
    learning.capstone = learning.capstone.filter(value => value !== item);
    if (control.checked) learning.capstone.push(item);
    saveLearning();
  }

  const practiceRadius = 72;
  const origin = { x: 0, y: 0 };
  const circleStep = (center, b, hint) => ({ type: 'circle', a: center, b, hint });
  const lineStep = (a, b, hint) => ({ type: 'line', a, b, hint });
  const rightOf = (point, radius) => ({ x: point.x + radius, y: point.y });
  const leftCenter = { x: -36, y: 0 }, rightCenter = { x: 36, y: 0 };
  const upperCrossing = { x: 0, y: -practiceRadius * Math.sqrt(3) / 2 };
  const lowerCrossing = { x: 0, y: -upperCrossing.y };
  const pairedCircles = [
    circleStep(leftCenter, rightCenter, 'Draw the first circle from A. Its edge will locate B.'),
    circleStep(rightCenter, leftCenter, 'Place the second center at B. Use A to keep the same radius.')
  ];
  const baseLine = lineStep(leftCenter, rightCenter, 'Connect A and B. This center line is one radius long.');
  const triangleEdges = [
    lineStep(upperCrossing, leftCenter, 'Join the upper crossing to A. How does this side compare with the center line?'),
    lineStep(upperCrossing, rightCenter, 'Join the same crossing to B. Each center is one radius from the crossing.')
  ];
  const seedCenters = Array.from({ length: 6 }, (_, index) => polar(practiceRadius, index * Math.PI / 3));
  const seedSteps = [
    circleStep(origin, rightOf(origin, practiceRadius), 'Draw the center circle. Keep this radius for the full pattern.'),
    ...seedCenters.map((center, index) => circleStep(center, index ? seedCenters[index - 1] : origin,
      index === 0 ? 'Place the first outer center on the edge of the central circle.' :
        index === 5 ? 'Close the six-circle ring around the center.' : 'Place the next center where two equal circles cross.'))
  ];
  function secondRingCenters(radius, center) {
    const outer = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) !== 2) continue;
      outer.push({ x: center.x + radius * (q + r / 2), y: center.y + radius * Math.sqrt(3) * r / 2 });
    }
    return outer.sort((a, b) => Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x));
  }
  const flowerSteps = [...seedSteps, ...secondRingCenters(practiceRadius, origin).map((center, index) =>
    circleStep(center, seedCenters.find(point => Math.abs(dist(center, point) - practiceRadius) < .01),
      `Place circle ${index + 1} of the second ring. Carry the original radius out from the Seed.`))];
  const bisectorA = { x: -72, y: 0 }, bisectorB = { x: 72, y: 0 };
  const bisectorHeight = Math.sqrt(96 ** 2 - 72 ** 2);
  const practicePlans = {
    'first-circle': [
      circleStep(origin, { x: 96, y: 0 }, 'Place the center and draw a circle with a radius of 1 in.'),
      lineStep(origin, { x: 96, y: 0 }, 'Connect the center to the edge to mark one radius.'),
      lineStep({ x: -96, y: 0 }, { x: 96, y: 0 }, 'Extend across the center to mark a diameter of 2 in.')
    ],
    'line-between-points': [
      lineStep(bisectorA, bisectorB, 'Draw the base segment from A to B.'),
      circleStep(bisectorA, { x: 24, y: 0 }, 'Draw the first circle from A. Its radius is longer than half of AB.'),
      circleStep(bisectorB, { x: -24, y: 0 }, 'Place an equal circle at B. The two circles cross above and below the segment.'),
      lineStep({ x: 0, y: -bisectorHeight }, { x: 0, y: bisectorHeight }, 'Join the crossings. The new line meets AB at its midpoint.')
    ],
    'measure-interval': [{ type: 'measure', a: { x: -48, y: 0 }, b: { x: 48, y: 0 }, hint: 'Use Measure to mark both ends of a one-inch interval.' }],
    'vesica-piscis': [...pairedCircles, baseLine,
      lineStep(upperCrossing, lowerCrossing, 'Connect the two circle crossings to make the common chord.'),
      ...triangleEdges],
    'equilateral-triangle': [baseLine, ...pairedCircles, ...triangleEdges,
      lineStep(upperCrossing, origin, 'Drop the altitude from the upper crossing to the midpoint of AB.')],
    'seed-of-life': seedSteps,
    'flower-of-life': flowerSteps
  };
  const exerciseInstructions = {
    'golden-rectangle': [
      'Draw a square with a 2 in side, or use four equal lines. Keep the bottom edge horizontal.',
      'Find the midpoint of the bottom edge and place a circle there. Use the opposite top corner to set its radius.',
      'Extend the bottom edge to the right-hand crossing with the circle. Draw up at a right angle to the height of the square.',
      'Close the rectangle. Use Measure to compare its width and height. Divide the long side by the short side and check for about 1.618.'
    ],
    'yin-yang': [
      'Draw the outside circle and a vertical diameter. Note the outer radius.',
      'Mark the midpoint of each half of the diameter. Draw two smaller circles from those points, each with half the original radius.',
      'Use Trim to keep the right half of the upper circle and the left half of the lower circle. Their arcs meet in the middle.',
      'Draw equal small circles at the two inner centers. Use Fill to give the two halves opposite colors and swap those colors for the dots.'
    ],
    'lasso-transform': [
      'Draw a motif with several shapes. Mark two points you can measure again after making a copy.',
      'Use Lasso to select the motif. Choose Copy and place it beside the original.',
      'Rotate the copy. Measure the same interval in both motifs and check that the lengths match.',
      'Scale the copy uniformly. Compare the length ratio before and after, then confirm the angles stayed the same.'
    ]
  };
  let practiceFeedback = '', practiceAttempt = null;
  const practiceLength = length => `${Number(fromWorldUnits(length, state.units).toPrecision(4))} ${state.units}`;
  function explainPracticeCircle(center, radius, step) {
    const expected = dist(step.a, step.b), messages = [];
    const spacing = dist(center, step.b);
    if (pairedCircles.includes(step) && step === pairedCircles[1] && dist(center, step.a) > .01) {
      messages.push(`Your center spacing is ${practiceLength(spacing)}. It should equal the first radius, ${practiceLength(expected)}.`);
    } else if (dist(center, step.a) > .01) {
      messages.push(`Your center is ${practiceLength(dist(center, step.a))} from the target.`);
    }
    if (radius != null && Math.abs(radius - expected) > .01) {
      messages.push(`Your radius is ${practiceLength(radius)}. This circle needs ${practiceLength(expected)}.`);
    }
    return messages.join(' ') || 'Try the highlighted center and edge again.';
  }
  function practiceSteps() { return practiceSession?.mode === 'study' ? undefined : practicePlans[practiceSession?.lessonId]; }
  function matchPracticeStep(shape, step, tolerance) {
    if (shape.type !== step.type) return false;
    if (step.type === 'circle') return dist(shape.c, step.a) <= tolerance && Math.abs(shape.r - dist(step.a, step.b)) <= tolerance;
    return (dist(shape.a, step.a) <= tolerance && dist(shape.b, step.b) <= tolerance) ||
      (dist(shape.a, step.b) <= tolerance && dist(shape.b, step.a) <= tolerance);
  }
  function practiceStepIndex() {
    const plan = practiceSteps();
    if (!plan) return 0;
    const missed = plan.findIndex(step => !state.shapes.some(shape => matchPracticeStep(shape, step, .01)));
    return missed < 0 ? plan.length : missed;
  }
  function currentPracticeStep() { return practiceSteps()?.[practiceStepIndex()]; }
  function manualPractice() {
    const lesson = activeLesson();
    if (!lesson || !practiceSession || practiceSession.mode === 'study' || practiceSteps()) return null;
    const steps = exerciseInstructions[lesson.id] || courseLessons[lesson.id].steps;
    const index = Math.max(0, Math.min(steps.length, Number.isInteger(practiceSession.step) ? practiceSession.step : 0));
    return { steps, index };
  }
  function practiceAim(raw) {
    if (!practiceSession?.guides) return null;
    const step = currentPracticeStep();
    if (!step || state.tool !== step.type) return null;
    const point = state.draft ? step.b : step.a;
    return dist(raw, point) * state.zoom <= 22 ? { ...point, snapped: true, snapKind: 'lesson target' } : null;
  }
  function placeLessonPoint(raw) {
    const step = currentPracticeStep();
    if (!step || !practiceSession.guides || step.type !== state.tool) return;
    const target = state.draft ? step.b : step.a;
    const radius = dist(step.a, step.b);
    const onCircle = state.draft && step.type === 'circle' &&
      Math.abs(dist(raw, step.a) - radius) * state.zoom <= Math.min(22, radius * state.zoom / 3);
    if (!practiceAim(raw) && !onCircle) {
      if (step.type === 'circle' && !state.draft) practiceFeedback = explainPracticeCircle(raw, null, step);
      else if (step.type === 'circle') {
        const attemptedRadius = dist(raw, step.a);
        practiceFeedback = explainPracticeCircle(step.a, attemptedRadius, step);
        if (attemptedRadius > 0) practiceAttempt = { step, shape: { type: 'circle', c: { ...step.a }, r: attemptedRadius, color: state.stroke, width: state.strokeWidth } };
      } else practiceFeedback = `You are ${practiceLength(dist(raw, target))} from the mint endpoint. Try aiming at the marker.`;
    } else {
      practiceFeedback = ''; practiceAttempt = null;
      ensureWritableLayer();
      state.hover = { ...target, snapped: true, snapKind: 'lesson target' };
      if (!state.draft) state.draft = { a: { ...step.a } };
      else {
        if (step.type === 'circle') commitCircle(radius);
        else commit({ type: step.type, a: { ...step.a }, b: { ...step.b }, color: state.stroke, width: step.type === 'measure' ? 1 : state.strokeWidth });
        return;
      }
    }
    renderLessonCoach();
    draw();
  }
  function drawPracticeGuide() {
    const step = currentPracticeStep();
    if (challengeNeedsFill() && state.tool === 'reveal') {
      const [first,second] = pairedCircles.map(item => ({type:'circle',c:item.a,r:practiceRadius}));
      const lens = SectionGeometry.lens(first,second);
      if (lens) {
        ctx.save(); ctx.fillStyle='rgba(159,255,215,.13)';
        ctx.beginPath();
        for (const [index,circle] of [first,second].entries()) {
          const [start,end]=lens[index].map(n=>n*2*Math.PI);
          ctx.arc(circle.c.x,circle.c.y,circle.r,start,end);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    if (!step) return;
    if (practiceAttempt?.step === step) {
      ctx.save();
      ctx.setLineDash([4 / state.zoom, 4 / state.zoom]);
      renderShape({ ...practiceAttempt.shape, color: '#ffb278' }, true);
      ctx.restore();
    }
    if (!practiceSession?.guides) return;
    ctx.save();
    ctx.lineWidth = 1.5 / state.zoom;
    ctx.strokeStyle = 'rgba(159,255,215,.62)';
    ctx.setLineDash([5 / state.zoom, 5 / state.zoom]);
    ctx.beginPath();
    if (step.type === 'circle') ctx.arc(step.a.x, step.a.y, dist(step.a, step.b), 0, Math.PI * 2);
    else { ctx.moveTo(step.a.x, step.a.y); ctx.lineTo(step.b.x, step.b.y); }
    ctx.stroke();
    ctx.restore();
    const aimingEnd = Boolean(state.draft && state.tool === step.type);
    const point = aimingEnd ? step.b : step.a;
    drawPlacementCrosshair(point);
    if (activeLesson()?.id === 'vesica-piscis') {
      const role = step.type === 'circle' && !aimingEnd ? 'center' : 'endpoint';
      const mark = role === 'center' ? 4 : 5, r = mark/state.zoom;
      ctx.save(); ctx.strokeStyle='#f2fffb'; ctx.lineWidth=1.5/state.zoom;
      if (role === 'center') ctx.strokeRect(point.x-r,point.y-r,2*r,2*r);
      else {
        ctx.beginPath(); ctx.moveTo(point.x,point.y-r); ctx.lineTo(point.x+r,point.y);
        ctx.lineTo(point.x,point.y+r); ctx.lineTo(point.x-r,point.y); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
      const label = dist(point,pairedCircles[0].a)<1e-8 ? 'A' : dist(point,pairedCircles[1].a)<1e-8 ? 'B' :
        dist(point,upperCrossing)<1e-8 ? 'C' : dist(point,lowerCrossing)<1e-8 ? 'D' : '';
      drawCanvasTag(point, (label ? label+' · ' : '')+role,'#caffeb',false);
    }
  }
  function validatePracticeShape(shape) {
    const step = currentPracticeStep();
    if (!step) return true;
    if (!matchPracticeStep(shape, step, practiceSession.guides ? .75 : 9)) {
      practiceAttempt = shape.type === step.type ? { step, shape } : null;
      practiceFeedback = !practiceAttempt ? `Use the ${step.type} tool for this step.` :
        shape.type === 'circle' ? explainPracticeCircle(shape.c, shape.r, step) :
          `Your segment measures ${practiceLength(dist(shape.a, shape.b))}. The target measures ${practiceLength(dist(step.a, step.b))}. Check the endpoint positions as well.`;
      state.draft = null;
      hideDimensionPopover();
      renderLessonCoach();
      draw();
      return false;
    }
    if (shape.type === 'circle') { shape.c = step.a; shape.r = dist(step.a, step.b); }
    else { shape.a = step.a; shape.b = step.b; }
    practiceFeedback = ''; practiceAttempt = null;
    return true;
  }
  function finishPracticeStep() {
    if (!practiceSteps()) return false;
    const step = currentPracticeStep();
    state.copyPanelOpen = false;
    if (step) {
      if (state.tool !== step.type) setTool(step.type, { redraw: false });
      renderLessonCoach();
    } else if (challengeNeedsFill()) {
      setTool('reveal', { redraw: false });
      renderLessonCoach();
    } else completeActiveLesson();
    draw();
    return true;
  }
  function discoveryChallenge() { return practiceSession?.mode === 'challenge'; }
  function challengeNeedsFill() {
    return discoveryChallenge() && !currentPracticeStep() && !state.shapes.some(shape => shape.type === 'fill');
  }
  async function keepVesicaDrawing() {
    const challenge = discoveryChallenge();
    const id = activeProjectId;
    const defaultName = activeLesson().title + (challenge ? ' · Discovery challenge' : ' · Practice');
    const name = activeProjectName === defaultName
      ? (challenge ? 'Vesica discovery · Drawing' : 'Vesica Piscis · Drawing')
      : activeProjectName;
    await saveGalleryProject(true);
    let drawing;
    await projectTransaction('readwrite', store => {
      const current = store.get(id);
      current.onsuccess = () => {
        if (!current.result) { current.transaction.abort(); return; }
        drawing = { ...current.result, name, lessonId: null, mode: null, practiceStep: undefined, updated: Date.now() };
        store.put(drawing);
      };
      return current;
    });
    useGalleryProject(drawing);
    persistState();
    const url = new URL(location.href);
    if (url.searchParams.get('explore') === 'vesica') url.searchParams.delete('explore');
    history.replaceState({ ...history.state, keptVesica:drawing.id }, '', url);
    renderLessonCoach();
    if (challenge) $('#vesicaResult').showModal();
  }
  $('#printVesicaExact').onclick = () => { $('#vesicaResult').close(); openPrintPreview(true); };
  $('#retryVesica').onclick = event => runProjectAction(async () => {
    await beginPractice(lookupLesson('vesica-piscis'), true, 'challenge');
    $('#vesicaResult').close();
  }, event.currentTarget);
  $('#startDiscovery').onclick = event => runProjectAction(() => beginPractice(lookupLesson('vesica-piscis'), false, 'challenge'), event.currentTarget);
  async function beginPractice(lesson, retry = false, mode = 'practice') {
    const freshCanvas = retry || mode === 'study';
    if (!freshCanvas && practiceSession?.lessonId === lesson.id && (practiceSession.mode || 'practice') === mode) { closeLearning(); renderLessonCoach(); return; }
    await saveGalleryProject(true);
    const returnId = practiceSession?.returnId || activeProjectId;
    const id = freshCanvas ? projectId() : `${mode}-${lesson.id}`;
    const stored = freshCanvas ? null : await projectTransaction('readonly', store => store.get(id));
    if (lesson.id === 'vesica-piscis' && stored && !stored.lessonId) {
      useGalleryProject(stored);
      closeLearning();
      persistState();
      return;
    }
    const fromMemory = retry && mode !== 'challenge' && Boolean(practicePlans[lesson.id]);
    const suffix = mode === 'challenge' ? ' · Discovery challenge' : fromMemory ? ' · From memory' : mode === 'study' ? ' · Study' : ' · Practice';
    const record = stored || { id, name: lesson.title + suffix, document: blankProjectDocument(true) };
    practiceFeedback = '';
    useGalleryProject(record, { lessonId: lesson.id, returnId, guides: !fromMemory, mode, step: stored?.practiceStep });
    learning.selectedLevel = lesson.levelId;
    saveLearning();
    closeLearning(); closeMobileTools(); closeMobileInspector();
    renderLessonCoach();
    $('#lessonCoachComplete').focus({ preventScroll: true });
    persistState();
  }
  async function leavePractice() {
    if (!practiceSession) {
      learning.activeLessonId = null; saveLearning(); renderLessonCoach(); return;
    }
    await saveGalleryProject(true);
    const record = await projectTransaction('readonly', store => store.get(practiceSession.returnId));
    if (!record) { await renderProjectGallery(); if (!$('#projectsDialog').open) $('#projectsDialog').showModal(); return; }
    practiceFeedback = '';
    useGalleryProject(record);
    persistState();
  }
  $('#practiceGuidesBtn').onclick = () => {
    if (!practiceSession) return;
    practiceSession.guides = !practiceSession.guides;
    practiceFeedback = '';
    indexActiveProject(); renderLessonCoach(); draw();
  };
  $('#practiceRetryBtn').onclick = event => {
    const lesson = activeLesson();
    if (lesson) runProjectAction(() => beginPractice(lesson, true), event.currentTarget);
  };

  function renderLessonCoach(success = false) {
    const lesson = activeLesson(), plan = practiceSteps(), index = practiceStepIndex();
    const manual = manualPractice();
    $('#lessonCoach').hidden = !lesson;
    if (!lesson) return;
    const step = plan?.[index];
    const done = plan ? !step && !challengeNeedsFill() : manual ? manual.index === manual.steps.length : success;
    const total = discoveryChallenge() ? plan.length + 1 : plan?.length ?? manual?.steps.length;
    const current = manual?.index ?? index;
    $('#lessonCoach').classList.toggle('success', done);
    $('#lessonCoachLevel').textContent = total && !done ? `Draw it yourself · Step ${Math.min(current + 1, total)} of ${total}` : done ? 'Practice complete' : `${lesson.levelTitle} · Study canvas`;
    $('#lessonCoachTitle').textContent = discoveryChallenge() ? 'Vesica discovery' : done ? `${lesson.title} complete` : lesson.title;
    const nextPoint = step?.type === 'circle' ? (state.draft ? 'edge' : 'center') : (state.draft ? 'end' : 'start');
    const confirmPoint = 'Tap the ' + nextPoint + ' at the mint marker.';
    let hint = 'Read the lesson for the construction steps and ways to check your result.';
    const keepVesica = done && lesson.id === 'vesica-piscis' && practiceSession?.mode !== 'study';
    if (keepVesica) hint = 'Keep this Vesica as an editable drawing in Projects.';
    else if (challengeNeedsFill()) hint = state.tool === 'reveal'
      ? 'Tap inside the highlighted region. The chord and triangle divide the lens into smaller areas you can fill.'
      : 'Choose Fill to shade one of the enclosed areas inside the lens.';
    else if (done) hint = lesson.id === 'measure-interval' ? 'Try another unit beside the Measure readout. Your interval stays the same.' : 'Your practice is saved with your Projects.';
    else if (step && practiceAttempt?.step === step) hint = practiceFeedback + ' Tap the marker to retry, or choose Align this step.';
    else if (step) hint = [practiceFeedback, step.hint, practiceSession.guides && confirmPoint].filter(Boolean).join(' ');
    else if (manual) hint = manual.steps[manual.index];
    $('#lessonCoachHint').textContent = hint;
    const toolName = step ? step.type[0].toUpperCase() + step.type.slice(1) : '';
    $('#lessonCoachComplete').hidden = challengeNeedsFill() && state.tool === 'reveal';
    $('#lessonCoachComplete').textContent = challengeNeedsFill() ? 'Select Fill' : keepVesica ? 'Keep as project' : done ? 'Back to drawing' : step ? (practiceSession.guides && state.tool === step.type ? `Place ${nextPoint}` : `Select ${toolName}`) :
      manual && current < total - 1 ? 'Next step' : 'Mark practiced';
    $('#alignPracticeBtn').hidden = !step || practiceAttempt?.step !== step;
    $('#practiceBackBtn').hidden = !manual || current === 0 || done;
    $('#practiceGuidesBtn').hidden = !plan || done;
    const showVesica = lesson.id === 'vesica-piscis' && Boolean(plan) && index >= 2;
    $('#lessonVesicaInsight').hidden = !showVesica;
    if (!showVesica) $('#lessonVesicaInsight').open = false;
    $('#lessonVesicaGeometry').textContent = !showVesica ? '' : done
      ? 'All three triangle sides equal the circle radius. After keeping the drawing, use Measure on each side to check.'
      : 'The center spacing equals one radius. The common chord is √3 times that distance.';
    $('#practiceGuidesBtn').textContent = practiceSession?.guides ? 'Hide guides' : 'Show guides';
    $('#practiceGuidesBtn').setAttribute('aria-pressed', String(!practiceSession?.guides));
    $('#practiceRetryBtn').hidden = discoveryChallenge() || !(plan || manual) || !done;
    $('#practiceRetryBtn').textContent = plan ? 'Try from memory' : 'Practice again';
  }
  function movePracticeStep(index) {
    practiceSession.step = index;
    indexActiveProject(); scheduleSave();
    if (index >= manualPractice().steps.length) completeActiveLesson();
    else renderLessonCoach();
  }
  $('#alignPracticeBtn').onclick = () => {
    const attempt = practiceAttempt, step = currentPracticeStep();
    if (!attempt || attempt.step !== step) return;
    const { shape } = attempt;
    ensureWritableLayer();
    commit(shape.type === 'circle'
      ? { ...shape, c: { ...step.a }, r: dist(step.a, step.b) }
      : { ...shape, a: { ...step.a }, b: { ...step.b } });
  };
  $('#practiceBackBtn').onclick = () => {
    const manual = manualPractice();
    if (manual?.index > 0) movePracticeStep(manual.index - 1);
  };
  function openLearning(levelId) {
    if (levelId && learningLevels.some(level => level.id === levelId)) {
      learning.selectedLevel = levelId;
      if (lookupLesson(courseReading)?.levelId !== levelId) courseReading = null;
    }
    renderLearning();
    const studio = $('#learningStudio');
    studio.hidden = false;
    if (!studio.open) studio.showModal();
    saveLearning();
  }
  function closeLearning() {
    stopCourseDemo();
    const studio = $('#learningStudio');
    studio.close();
    studio.hidden = true;
  }
  function startLearningLesson(id, study = false) {
    const lesson = lookupLesson(id);
    if (lesson) runProjectAction(() => beginPractice(lesson, false, study ? 'study' : 'practice'));
  }
  function completeActiveLesson() {
    const lesson = activeLesson(); if (!lesson) return;
    if (!learning.completed.includes(lesson.id)) learning.completed.push(lesson.id);
    saveLearning(); renderLearning(); renderLessonCoach(true);
  }

  $$('.tool[data-tool]').forEach(button => button.addEventListener('click', () => {
    if (practiceSession?.guides && state.draft && currentPracticeStep()?.type === state.tool && button.dataset.tool === state.tool) return;
    setTool(button.dataset.tool === 'lasso' && state.tool === 'lasso' ? 'select' : button.dataset.tool);
  }));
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
    $('#geometrySnapEnabled').checked = state.snap;
    $('#gridType').value = state.gridType; $('#gridValue').value = state.gridValue; $('#gridUnit').value = state.gridUnit;
    $('#lineSnapMode').value = state.lineSnapMode;
    $$('[data-polygon-sides]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.polygonSides) === state.sides)));
    updateCanvasControls();
    setMeasurementUnit(state.units);
    $('#starterSize').value = state.starterSize; $('#starterUnit').value = state.starterUnit;
    $('#strokeWidth').value = state.strokeWidth; syncStrokeWidthControl(state.strokeWidth); syncRailColor(); syncColorStudio();
    $('#revealOpacity').value = Math.round(state.fillOpacity * 100); $('#revealOpacityOutput').textContent = `${Math.round(state.fillOpacity * 100)}%`;
    zoomTarget = state.zoom; updateZoom();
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
    setExportMenu(false);
    closeMobileInspector();
    openLearning();
    let firstVisit = true;
    try {
      firstVisit = !localStorage.getItem('forma-learn-introduced');
      localStorage.setItem('forma-learn-introduced', '1');
    } catch {}
    if (firstVisit) openCourseChapter('quick-start');
    else $('#closeLearningBtn').focus();
  };
  $('#quickVesicaBtn').onclick = event => {
    setExportMenu(false);
    runProjectAction(() => beginPractice(lookupLesson('vesica-piscis')), event.currentTarget);
  };
  function dismissLearning() {
    closeLearning();
    restoreHelpFocus('#learnBtn');
  }
  $('#closeLearningBtn').onclick = dismissLearning;
  const geometryLabDialog = $('#geometryLab');
  function leaveGeometryLab() {
    geometryLabDialog.close();
    closeLearning();
  }
  mountGeometryLab(geometryLabDialog, {
    practice: id => {
      leaveGeometryLab();
      startLearningLesson(id);
    },
    print: () => {
      leaveGeometryLab();
      openPrintPreview(true);
    },
    place: (shapes, name) => {
      leaveGeometryLab();
      const center = boundsCenter(shapeGroupBounds(shapes));
      startPasteMode({
        shapes: shapes.map(shape => translatedShape({ ...shape, color: state.stroke, width: state.strokeWidth }, -center.x, -center.y)),
        pattern: { name }
      });
    },
    fibonacciOverlay: () => {
      // Match the last Fibonacci square’s arc center and endpoint to the spiral preview.
      const outer = fibonacciTiles.at(-1), scale = 114 / outer.side;
      const transform = (x, y) => ({ x: (x - outer.cx) * scale, y: (y - outer.cy) * scale });
      return {
        squares: fibonacciTiles.map(({ x, y, side }) => ({ type: 'path', closed: true,
          points: [transform(x, y), transform(x + side, y), transform(x + side, y + side), transform(x, y + side)] })),
        arcs: fibonacciTiles.map(tile => ({ type: 'path', points: fibonacciArc(tile, transform) }))
      };
    },
    saveNet: ({ shapes, labels, bounds }) =>
      download(vectorPdf(shapes, bounds, labels), 'application/pdf', 'forma-sacra-paper-net.pdf')
  });
  $('#openGeometryLab').onclick = () => geometryLabDialog.showModal();
  $('#quickStartBtn').onclick = () => openCourseChapter('quick-start');
  $('#openConstructionsBtn').onclick = () => openCourseChapter('constructions');
  $('#learningStudio').addEventListener('cancel', event => { event.preventDefault(); dismissLearning(); });
  $('#learningStudio').addEventListener('click', event => { if (event.target === event.currentTarget) dismissLearning(); });
  $('#learningLevels').addEventListener('click', event => {
    const button = event.target.closest('[data-learning-level]');
    if (!button || (button.dataset.learningLevel === learning.selectedLevel && !courseReading)) return;
    learning.selectedLevel = button.dataset.learningLevel;
    courseReading = null;
    saveLearning(); renderLearning();
    $('#learningLevels [aria-current="true"]').focus({ preventScroll: true });
  });
  $('#learningDetail').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.courseWatch) openCourseDemo(button.dataset.courseWatch);
    else if (button.dataset.demoControl) controlCourseDemo(button.dataset.demoControl);
    else if (button.dataset.courseRead) openCourseChapter(button.dataset.courseRead);
    else if (button.hasAttribute('data-course-glossary')) openCourseChapter('glossary');
    else if (button.hasAttribute('data-course-back')) {
      if (courseReading === 'glossary' && glossaryReturn) { openCourseChapter(glossaryReturn); return; }
      const lesson = courseReading;
      courseReading = null;
      renderLearning();
      ($(`[data-course-read="${lesson}"]`) || $('#courseLevelTitle')).focus({ preventScroll: true });
    } else if (button.dataset.learningLesson) {
      startLearningLesson(button.dataset.learningLesson, button.hasAttribute('data-course-study'));
    }
  });
  $('#courseLevelSelect').addEventListener('change', event => {
    learning.selectedLevel = event.target.value;
    courseReading = null;
    saveLearning(); renderLearning();
    $('#learningDetail').scrollTop = 0;
  });
  $('#learningDetail').addEventListener('submit', handleCourseCheck);
  $('#learningDetail').addEventListener('change', handleCourseReview);
  $('#lessonCoachRead').onclick = () => {
    const lesson = activeLesson();
    if (!lesson) return;
    openCourseChapter(lesson.id);
    openLearning(lesson.levelId);
    $('#courseReadingTitle').focus({ preventScroll: true });
  };
  $('#lessonCoachComplete').onclick = event => {
    if (!activeLesson()) return;
    const step = currentPracticeStep(), manual = manualPractice();
    if (step) {
      if (practiceSession.guides && state.tool === step.type) placeLessonPoint(state.draft ? step.b : step.a);
      else { setTool(step.type); renderLessonCoach(); }
    } else if (challengeNeedsFill()) setTool('reveal');
    else if (activeLesson().id === 'vesica-piscis' && practiceSession?.mode !== 'study' && $('#lessonCoach').classList.contains('success')) {
      runProjectAction(keepVesicaDrawing, event.currentTarget);
    }
    else if ($('#lessonCoach').classList.contains('success')) runProjectAction(leavePractice, event.currentTarget);
    else if (manual) movePracticeStep(manual.index + 1);
    else completeActiveLesson();
  };
  $('#lessonCoachClose').setAttribute('aria-label', 'Return to drawing');
  $('#lessonCoachClose').onclick = event => runProjectAction(leavePractice, event.currentTarget);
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
  $('#openPatternLibrary').onclick = () => { closeMobileTools(); renderPatternLibrary(); $('#patternLibrary').hidden = false; $('#closePatternLibrary').focus({ preventScroll: true }); };
  $('#closePatternLibrary').onclick = () => { $('#patternLibrary').hidden = true; };
  $('#patternSearch').oninput = renderPatternLibrary;
  $('#patternCategory').onchange = renderPatternLibrary;
  $('#patternGrid').addEventListener('click', event => { const button = event.target.closest('[data-template]'); if (button) addTemplate(button.dataset.template); });
  $('#patternLibrary').addEventListener('click', event => { if (event.target === $('#patternLibrary')) $('#patternLibrary').hidden = true; });
  $('#gridEnabled').onchange = event => {
    state.grid = event.target.checked;
    scheduleSave(); draw();
  };
  function refreshSnapping() {
    if (angleCheck) clearAngleAim();
    state.snapTargets = [];
    state.hover = { ...state.hover, snapped: false };
    if (state.repeatGhost && repeatAim) updateRepeatGhost(repeatAim);
    if (state.pasteGhosts.length && pasteAim) updatePasteGhost(pasteAim);
    if (sectionPlacement?.raw) aimSectionPlacement(sectionPlacement.raw);
    scheduleSave(); draw();
  }
  $('#gridSnapEnabled').onchange = event => {
    state.gridSnap = event.target.checked;
    refreshSnapping();
  };
  const magnifierSwitch = $('#touchMagnifierEnabled');
  try { magnifierSwitch.checked = localStorage.getItem('forma-sacra-touch-magnifier') === 'on'; } catch {}
  magnifierSwitch.onchange = () => {
    try { localStorage.setItem('forma-sacra-touch-magnifier', magnifierSwitch.checked ? 'on' : 'off'); } catch {}
    draw();
  };
  $('#geometrySnapEnabled').onchange = event => {
    state.snap = event.target.checked;
    refreshSnapping();
  };
  $('#gridType').onchange = event => { state.gridType = event.target.value; refreshSnapping(); };
  const syncGridValue = event => {
    state.gridValue = positiveNumber(event.target.value, state.gridValue);
    updateGridSize(); refreshSnapping();
  };
  $('#gridValue').oninput = syncGridValue; $('#gridValue').onchange = syncGridValue;
  $('#gridUnit').onchange = event => {
    const worldSpacing = state.gridSize;
    state.gridUnit = safeUnit(event.target.value);
    state.gridValue = Number(fromWorldUnits(worldSpacing, state.gridUnit).toFixed(4));
    $('#gridValue').value = state.gridValue;
    setMeasurementUnit(state.gridUnit);
    updateGridSize(); scheduleSave(); draw();
  };
  $('#canvasPreset').onchange = event => chooseCanvasPreset(event.target.value);
  $('#canvasUnit').onchange = event => {
    const width = canvasWorldSize()?.width ?? toWorldUnits(state.canvasWidth, state.canvasUnit), height = canvasWorldSize()?.height ?? toWorldUnits(state.canvasHeight, state.canvasUnit);
    state.canvasUnit = event.target.value; state.canvasWidth = Number(fromWorldUnits(width, state.canvasUnit).toFixed(3)); state.canvasHeight = Number(fromWorldUnits(height, state.canvasUnit).toFixed(3));
    if (state.canvasPreset !== 'infinite') state.canvasPreset = 'custom';
    setMeasurementUnit(state.canvasUnit); updateCanvasControls(); scheduleSave(); draw();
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
    else if (state.tool === 'lasso' || (state.tool === 'select' && state.multiSelected.length)) shapes = state.multiSelected.map(index => state.shapes[index]);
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
  $('#starterSize').oninput = syncStarterMeasurement; $('#starterSize').onchange = syncStarterMeasurement; $('#starterUnit').onchange = event => { syncStarterMeasurement(); setMeasurementUnit(event.target.value); draw(); };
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
  $('#activeGuideLayer').onchange = event => {
    const layer = activeLayer();
    if (!layer) return;
    snapshot();
    layer.guide = event.target.checked;
    if (!layer.guide && layer.role==='guide') delete layer.role;
    renderLayers(); scheduleSave();
    draw();
  };
  $('#fabricationRole').onchange = event => {
    const layer=activeLayer(), role=event.target.value;
    if (!layer || !['','cut','engrave','guide'].includes(role)) return;
    snapshot();
    layer.role=role; layer.guide=role==='guide';
    renderLayers(); scheduleSave(); draw();
  };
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
  $('#lineSnapMode').onchange = event => {
    state.lineSnapMode = event.target.value;
    recentSnapChoice = snapChoice = null;
    scheduleSave();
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
    const previousUnit = state.units;
    const currentValue = $('#dimensionValue').value;
    const currentWorldValue = positiveNumber(toWorldUnits(currentValue, previousUnit), state.gridSize);
    const currentWorldHeight = toWorldUnits(Number($('#dimensionValue2').value) || state.gridSize, previousUnit);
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
    if (!event.currentTarget.open) return;
    $('#selectionRotate').open = false;
    if (shapeEdit) { closeShapeEdit(); draw(); }
  });
  $('#selectionRotate').addEventListener('toggle', event => {
    if (!event.currentTarget.open) return;
    $('#selectionMore').open = false;
    if (shapeEdit) { closeShapeEdit(); draw(); }
    syncRotationPanel();
  });
  $('#moveSelectedBtn').onclick = () => {
    const index = state.selected, shape = state.shapes[index];
    if (!isCopyable(shape)) return;
    const center = boundsCenter(shapeGroupBounds([shape]));
    startPasteMode({ shapes: [translatedShape(shape, -center.x, -center.y)], suggestion: center, moveIndex: index });
  };
  $('#copySelectedBtn').onclick = () => copySelectionForPlacement(true);
  $('#centerMarkBtn').onclick = toggleSelectedCenterMark;
  $('#scaleDownBtn').onclick = () => transformSelected('scale', .9);
  $('#scaleUpBtn').onclick = () => transformSelected('scale', 1.1);
  $('#rotateLeftBtn').onclick = () => transformSelected('rotate', -15);
  $('#rotateRightBtn').onclick = () => transformSelected('rotate', 15);
  $('#shapeRotationForm').onsubmit = event => {
    event.preventDefault();
    const shape = state.shapes[state.selected], degrees = $('#shapeRotationInput').valueAsNumber;
    if (!isTransformable(shape) || !Number.isFinite(degrees)) return;
    const delta = (degrees % 360) - (orientationDegrees(shape) % 360);
    transformSelected('rotate', delta);
    $('#selectionRotate').open = false;
    $('#selectionRotate summary').focus({ preventScroll: true });
  };
  $('#invertSelectedBtn').onclick = () => transformSelected('invert');
  $('#pickSectionBtn').onclick=startSections;
  $('#pickLens').onclick=pickLens;
  $('#sectionMove').onclick=()=>beginSectionPlacement('move');
  $('#sectionCopy').onclick=()=>beginSectionPlacement('copy');
  $('#sectionErase').onclick=()=>finishSections('erase');
  $('#sectionCancel').onclick = () => { cancelSectionPlacement(); draw(); };
  $('#sectionDone').onclick=()=>setTool('select');
  $('#pickPartsBtn').onclick = () => {
    const first = state.shapes[state.selected];
    if (!pickablePart(first)) return;
    setTool('select', { redraw: false });
    partSelection = { ids: new Set([first.id]), picking: true, name: null };
    state.selected = -1; state.copyPanelOpen = false; $('#overlapPart').hidden = true;
    draw();
  };
  $('#overlapPart').onchange = event => {
    const id = event.target.value;
    event.target.hidden = true;
    if (id && partSelection?.picking && state.shapes.some(s => s.id === id && pickablePart(s))) togglePart(id);
  };
  $('#useParts').onclick = () => { partSelection.picking = false; draw(); };
  $('#editParts').onclick = () => { partSelection.picking = true; draw(); };
  $('#copyParts').onclick = () => copySelectionForPlacement(true);
  $('#invertParts').onclick = () => {
    if (!partSelection || state.links.some(outsidePartLink)) return;
    const indices = state.multiSelected, bounds = selectionBounds(indices);
    if (!bounds) return;
    snapshot();
    const center = boundsCenter(bounds);
    for (const i of indices) state.shapes[i] = invertedShape(state.shapes[i], center);
    for (const link of state.links) {
      if (!partSelection.ids.has(link.target)) continue;
      if (link.kind === 'edge') link.angle = -link.angle;
      else if (usesIntersection(link.kind)) link.branch = 1 - link.branch;
    }
    scheduleSave(); draw();
  };
  $('#detachParts').onclick = () => {
    if (!partSelection || !state.links.some(outsidePartLink)) return;
    snapshot(); state.links = state.links.filter(link => !outsidePartLink(link)); scheduleSave(); draw();
  };
  $('#closeParts').onclick = () => setTool('select');
  $('#multiScaleDownBtn').onclick = () => transformMulti('scale', .9);
  $('#multiScaleUpBtn').onclick = () => transformMulti('scale', 1.1);
  $('#multiRotateForm').onsubmit = event => {
    event.preventDefault();
    const angle = $('#multiRotateAngle');
    if (angle.reportValidity() && Number.isFinite(angle.valueAsNumber) && angle.valueAsNumber % 360) transformMulti('rotate', angle.valueAsNumber * Math.PI / 180);
  };
  $('#eraseTappedEdgeBtn').onclick = () => {
    const shape = state.shapes[state.selected];
    if (!tappedEdge || tappedEdge.shape !== shape || !isCopyable(shape)) return;
    state.copyPanelOpen = false;
    eraseShapeSegment({ index: state.selected, segmentIndex: tappedEdge.segmentIndex });
    tappedEdge = null;
  };
  $('#eraseSelectedBtn').onclick = () => {
    if (!isCopyable(state.shapes[state.selected])) return;
    snapshot(); state.shapes.splice(state.selected, 1);
    state.selected = -1; state.copyPanelOpen = false; state.snapTargets = [];
    scheduleSave(); draw();
  };
  $('#multiEraseBtn').onclick = () => {
    const indices = new Set(state.multiSelected.filter(index => isCopyable(state.shapes[index])));
    if (!indices.size) return;
    snapshot();
    state.shapes = state.shapes.filter((_, index) => !indices.has(index));
    state.placedGroups = livePlacedGroups();
    state.selected = -1; state.multiSelected = []; state.snapTargets = [];
    canvasNotice = 'Group erased · Undo to restore';
    scheduleSave(); draw();
  };
  $('#multiCopyBtn').onclick = () => copySelectionForPlacement(true);
  $('#closeMultiActions').onclick = () => setTool('select');
  $('#cancelPasteBtn').onclick = () => setTool('select');
  $('#pastePreviewBtn').onclick = () => { if (state.pasteGhosts.length) placeClipboard(); };
  $('#pasteInvertBtn').onclick = () => {
    pasteFlipped = !pasteFlipped;
    $('#pasteInvertBtn').setAttribute('aria-pressed', String(pasteFlipped));
    orientPastePreview();
  };
  $('#pasteAngleInput').addEventListener('change', event => {
    const degrees = event.target.valueAsNumber;
    if (!Number.isFinite(degrees)) { event.target.value = String(pasteAngle); return; }
    pasteAngle = normalizedPlacementAngle(degrees);
    event.target.value = String(pasteAngle);
    orientPastePreview();
  });
  $('#repeatInvertBtn').onclick = () => {
    repeatInverted = !repeatInverted;
    refreshRepeatOrientation();
  };
  $('#repeatAngleInput').onchange = event => {
    if (Number.isFinite(event.target.valueAsNumber)) repeatAngle = normalizedPlacementAngle(event.target.valueAsNumber);
    refreshRepeatOrientation();
  };
  function setPlacementControlsHidden(hidden) {
    placementControlsHidden = hidden;
    const repeat = state.repeatMode;
    draw();
    $(hidden ? '#showPlacementControls' : repeat ? '#hideRepeatControls' : '#hidePasteControls').focus({ preventScroll: true });
  }
  $('#hideRepeatControls').onclick = $('#hidePasteControls').onclick = () => setPlacementControlsHidden(true);
  $('#showPlacementControls').onclick = () => setPlacementControlsHidden(false);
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
  const selectMeasurementUnit = event => { setMeasurementUnit(event.target.value); scheduleSave(); draw(); };
  $('#rulerUnit').onchange = selectMeasurementUnit;
  $('#measureUnit').onchange = selectMeasurementUnit;
  $('#measureAngle').onclick = () => {
    if (angleCheck) return;
    setTool('measure', { redraw: false });
    angleCheck = { points: [], message: '' };
    clearAngleAim();
    draw();
  };
  $('#cancelAngle').onclick = $('#measureDistance').onclick = () => {
    if (angleCheck) setTool('measure');
  };
  $('#rulerHideBtn').onclick = () => toggleRuler(false);
  $('#repeatDoneBtn').onclick = stopRepeatMode;
  $('#repeatMoveBtn').onclick = moveRepeatOriginal;
  $('#closeSelectionActions').onclick = () => { state.copyPanelOpen = false; draw(); };
  $('#recallToolBtn').onclick = () => { renderRecall(); $('#recallPopover').hidden = !$('#recallPopover').hidden; };
  $('#closeRecallBtn').onclick = () => { $('#recallPopover').hidden = true; };
  $('#recallList').addEventListener('click', event => {
    const placement = event.target.closest('[data-recall-placement]');
    if (placement) { selectRecalledGroup(Number(placement.dataset.recallPlacement)); return; }
    const button = event.target.closest('[data-recall-index]'); if (button) recallShape(Number(button.dataset.recallIndex), button.dataset.recallKind);
  });
  $('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
  $('#newCanvasBtn').onclick = event => runProjectAction(startGalleryCanvas, event.currentTarget);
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
  mobileDrawers.addEventListener('change', () => { closeMobileTools(); closeMobileInspector(); setExportMenu(false); });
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
  function dismissActionDrawer(focus = true) {
    if (!mobileDrawers.matches) return;
    closeMobileInspector();
    if (focus) $('#mobileInspectorBtn').focus({ preventScroll: true });
  }
  $('#importBtn').onclick = () => { $('#importInput').click(); dismissActionDrawer(false); };
  $('#editCymaticsLayer').onclick = editCymaticsLayer;
  $('#learnCymaticsBtn').onclick = () => openCymatics(true);
  $('#cymaticsDialog').addEventListener('close', () => {
    stopCymaticsTone();
    if ($('#cymaticsDialog').returnValue === 'place') return;
    if (cymaticsOpenedFromLearn) {
      openLearning();
      $('#learnCymaticsBtn').focus({ preventScroll: true });
    } else if (cymaticsLayerId && !$('#editCymaticsLayer').hidden) {
      restoreHelpFocus('#editCymaticsLayer');
    } else $('#importBtn').focus({ preventScroll: true });
  });
  $('#cymaticImportBtn').onclick = () => {
    cymaticsOpenedFromLearn = false;
    $('#cymaticsDialog').close();
    $('#importInput').click();
  };
  $('#cymaticsForm').onsubmit = placeCymatics;
  $('#hearCymaticBtn').onclick = playCymaticsTone;
  $$('[data-cymatics-mode]').forEach(button => button.onclick = () => setCymaticsMode(button.dataset.cymaticsMode));
  $$('[data-cymatics-hz]').forEach(button => button.onclick = () => {
    $('#cymaticFrequency').value = button.dataset.cymaticsHz;
    refreshCymatics();
  });
  $('#cymaticFrequency').oninput = () => {
    if (cymaticsFrame) cancelAnimationFrame(cymaticsFrame);
    cymaticsFrame = requestAnimationFrame(refreshCymatics);
  };
  $('#cymaticsUnit').onchange = changeCymaticsUnit;
  $('#cymaticsSize').oninput = refreshCymatics;
  $('#importInput').onchange = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (/\.(dxf|svg)$/i.test(file.name) || file.type === 'image/svg+xml') openVectorImport(file);
    else if (/\.cymatica$/i.test(file.name)) importCymaticaTransfer(file);
    else if (/\.(formasacra|synergy)$/i.test(file.name) || file.type === 'application/json' || file.type === 'application/vnd.synergy+json') importProject(file);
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
  $('#traceKnownWidth').oninput = refreshTracePreview;
  $('#traceKnownUnit').onchange = refreshTracePreview;
  $('#traceCalibrate').onclick = () => {
    if (!traceSession.previewImage || $('#traceAnalyzeBtn').disabled || traceSession.pick === 'corners') return;
    traceSession.pick = 'scale'; traceSession.calibration = [];
    $('#traceStatus').textContent = 'Tap the first point of a known distance';
    refreshTracePreview();
  };
  $('#traceEqualRadii').onchange = () => {
    renderTraceShapeEditor();
    refreshTracePreview();
  };
  $('#traceSourceOpacity').oninput = refreshTracePreview;
  $('#traceResetShape').onclick = () => {
    const index = traceSession.selectedShape;
    if (!traceSession.originalShapes.has(index)) return;
    traceSession.detections[index] = traceSession.originalShapes.get(index);
    traceSession.originalShapes.delete(index);
    renderTraceShapeEditor();
    refreshTracePreview();
  };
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
  function tracePointer(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * event.currentTarget.width / rect.width,
      y: (event.clientY - rect.top) * event.currentTarget.height / rect.height
    };
  }
  let traceDrag = null, traceHandleClick = false;
  $('#tracePreview').onpointerdown = event => {
    traceHandleClick = false;
    const index = traceSession.selectedShape;
    if (traceSession.pick || traceSession.excluded.has(index) || $('#traceAnalyzeBtn').disabled) return;
    const shape = reviewedTrace().find(item => item.index === index);
    const point = tracePointer(event);
    const limit = 14 * event.currentTarget.width / event.currentTarget.clientWidth;
    const nearby = traceHandles(shape).map((handle, id) => ({ id, distance: dist(handle, point) }))
      .sort((first, second) => first.distance - second.distance)[0];
    if (!nearby || nearby.distance > limit) return;
    traceDrag = { pointerId: event.pointerId, index, handle: nearby.id, shape, start: point };
    traceHandleClick = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  $('#tracePreview').onpointermove = event => {
    if (traceDrag?.pointerId !== event.pointerId) return;
    const { index, handle, shape, start } = traceDrag;
    const point = tracePointer(event);
    if (dist(start, point) < 1) return;
    const delta = { x: point.x - start.x, y: point.y - start.y };
    const origin = traceHandles(shape)[handle];
    const position = { x: origin.x + delta.x, y: origin.y + delta.y };
    const next = { ...shape };
    if (shape.type === 'circle') {
      if (handle === 0) { next.x = position.x; next.y = position.y; }
      else next.radius = Math.max(.1, dist(shape, position));
    } else {
      if (dist(position, handle === 0 ? shape.b : shape.a) < .1) return;
      next[handle === 0 ? 'a' : 'b'] = position;
    }
    adjustTraceShape(index, next);
    refreshTracePreview();
  };
  $('#tracePreview').onpointerup = $('#tracePreview').onpointercancel = event => {
    if (traceDrag?.pointerId !== event.pointerId) return;
    traceDrag = null;
    renderTraceShapeEditor();
  };
  $('#tracePreview').onclick = event => {
    if (traceHandleClick) { traceHandleClick = false; return; }
    const { pick, corners, calibration } = traceSession;
    const preview = event.currentTarget, point = tracePointer(event);
    if (!pick) {
      if ($('#traceAnalyzeBtn').disabled) return;
      let closest = -1, limit = 14 * preview.width / preview.clientWidth;
      const reviewed = new Map(reviewedTrace().map(shape => [shape.index, shape]));
      traceSession.detections.forEach((original, index) => {
        const shape = reviewed.get(index) || original;
        const distance = shape.type === 'circle' ? Math.abs(dist(point, shape) - shape.radius)
          : shape.type === 'line' ? segmentDistance(point, shape.a, shape.b)
          : Math.min(...shape.points.map((start, i) => segmentDistance(point, start, shape.points[(i + 1) % shape.points.length])));
        if (distance < limit) { closest = index; limit = distance; }
      });
      if (closest >= 0) selectTraceShape(closest);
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
  function updateVectorPreflight() {
    const shapes = vectorShapes(), unit = $('#vectorUnit').value;
    $('#vectorStaleWarning').textContent = staleExportWarning(outputShapes($('#exportGuides').checked));
    const available = shapes.length > 0;
    $('[data-export="svg"]').disabled = !outputShapes($('#exportGuides').checked).length;
    $$('[data-export="scaled-svg"], [data-export="pdf"], [data-export="dxf"]').forEach(button => { button.disabled = !available; });
    $('#vectorDxfChecks').hidden = !available;
    $('#fabricationSummary').textContent = available ? fabricationSummary(shapes,unit) : '';
    $('#vectorPreview').hidden = !available;
    $('#showExportFindings').hidden = true;
    if (!available) {
      $('#vectorDimensions').textContent = 'Show a geometry layer or include visible guide layers for a true-scale export.';
      return;
    }
    const bounds = svgBounds(shapes);
    const measure = value => Number(fromWorldUnits(value, unit).toFixed(3));
    const drawing = vectorGeometryBounds(shapes);
    const clipped = drawing.minX < bounds.minX || drawing.minY < bounds.minY
      || drawing.maxX > bounds.minX + bounds.width || drawing.maxY > bounds.minY + bounds.height;
    const cropNotice = clipped ? ' Geometry extends outside the SVG / PDF page.' : '';
    $('#vectorDimensions').textContent = `1:1 scale · Drawing ${measure(drawing.maxX - drawing.minX)} × ${measure(drawing.maxY - drawing.minY)} ${unit}. SVG / PDF page ${measure(bounds.width)} × ${measure(bounds.height)} ${unit}.${cropNotice}`;
    const { duplicates, openEnds, gaps, overlaps, selfCrossings, limited } = vectorPreflight(shapes);
    const hasFindings = Boolean(duplicates || openEnds || overlaps.length || selfCrossings.length);
    $('#showExportFindings').hidden = !hasFindings;
    const preview = $('#vectorPreview');
    preview.src = 'data:image/svg+xml,' + encodeURIComponent(svgMarkup(true, unit));
    const checks = $('#vectorDxfChecks');
    checks.classList.toggle('has-findings', hasFindings);
    checks.textContent = `${openEnds} open ends · ${gaps.length} nearby gaps · ${duplicates} duplicates · ${overlaps.length} partial line overlaps · ${selfCrossings.length} self-crossings` +
      (limited ? ' · overlap and crossing scan limited to 1,500 edges' : '');
  }
  function setExportMenu(open) {
    $('#exportMenu').hidden = !open;
    $('#exportBtn').setAttribute('aria-expanded', String(open));
  }
  function setOutputMode(mode) {
    const vector = mode === 'vector';
    $('#showPrintOutput').setAttribute('aria-pressed', String(!vector));
    $('#showVectorOutput').setAttribute('aria-pressed', String(vector));
    $('#vectorOutput').hidden = !vector;
    $('#printOutput').hidden = vector;
    if (vector) updateVectorPreflight();
    else updatePrintPreview();
  }
  $('#openOutputBtn').onclick = () => {
    setExportMenu(false);
    openPrintPreview();
  };
  $('#showPrintOutput').onclick = () => setOutputMode('print');
  $('#showVectorOutput').onclick = () => setOutputMode('vector');
  $('#showExportFindings').onclick = () => {
    $('#printDialog').close();
    setVectorFindings(true);
    $('#hideExportFindings').focus({ preventScroll: true });
  };
  $('#hideExportFindings').onclick = () => {
    const returnButton = contourMode ? '#openGeometryCheck' : '#exportBtn';
    setVectorFindings(false);
    $(returnButton).focus({ preventScroll: true });
  };
  $('#vectorUnit').onchange = updateVectorPreflight;
  $('#gapTolerance').onchange = updateVectorPreflight;
  $('#exportGuides').onchange = updateVectorPreflight;
  $('#exportBtn').onclick = () => setExportMenu($('#exportMenu').hidden);
  $$('[data-export]').forEach(button => button.onclick = () => exportDrawing(button.dataset.export));
  $('#zoomIn').onclick = () => { const r = canvas.getBoundingClientRect(); queueZoom(1.28, r.left + r.width / 2, r.top + r.height / 2); };
  $('#zoomOut').onclick = () => { const r = canvas.getBoundingClientRect(); queueZoom(1 / 1.28, r.left + r.width / 2, r.top + r.height / 2); };
  $('#zoomReset').onclick = () => { if (zoomAnimation) cancelAnimationFrame(zoomAnimation); zoomAnimation = 0; zoomTarget = 1; state.zoom = 1; state.pan = { x: 0, y: 0 }; updateZoom(); draw(); };
  // A second contact can land outside the canvas while the first is aiming.
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && !angleCheck) return;
    editContacts.add(event.pointerId);
    if (editContacts.size > 1) cancelErasePreview();
    if (angleCheck && angleCheck.pointer !== null && !event.target.closest('#snapChooser')) {
      clearAngleAim();
      draw();
    }
  }, true);
  for (const type of ['pointerup', 'pointercancel']) {
    document.addEventListener(type, event => editContacts.delete(event.pointerId), true);
  }
  canvas.addEventListener('lostpointercapture', event => {
    if (angleCheck?.pointer === event.pointerId) {
      editContacts.delete(event.pointerId);
      touchPointers.delete(event.pointerId);
      clearAngleAim();
      draw();
    }
    if (pendingErase?.pointerId === event.pointerId) {
      touchPointers.delete(event.pointerId);
      cancelErasePreview();
    }
  });
  window.addEventListener('blur', () => {
    cancelGroupMoveFrame();
    if (angleCheck) {
      clearAngleAim();
      touchPointers.clear();
      pinchGesture = null;
      draw();
    }
    if (motion || state.multiDrag) {
      touchLens = touchPlacementCandidate = state.multiDrag = null;
      touchPointers.clear(); state.snapTargets = [];
      draw();
    }
    editContacts.clear(); altSnap=false; navigationFinger=null; touchUndoGesture=null;
    if (state.tool === 'eraser' || state.tool === 'segment-eraser') {
      touchPointers.clear(); pinchGesture = null;
      cancelErasePreview();
    }
  });
  // WebKit can start rubber-band scrolling from controls over the canvas.
  // Cancel native movement only on drawing surfaces. Atlas, lessons, settings
  // and editable fields keep their normal scrolling and keyboard behavior.
  const canvasGestureSurface = '#drawingCanvas, #repeatToolbar, #pasteToolbar, #snapChooser, #multiActions, .zoom-controls';
  stage.addEventListener('touchmove', event => {
    if (event.cancelable && event.target.closest(canvasGestureSurface) &&
        !event.target.closest('input, select, textarea, [contenteditable="true"]')) event.preventDefault();
  }, { passive: false });
  // Safari can send a page-pinch gesture alongside the canvas pointer gesture.
  for (const type of ['gesturestart', 'gesturechange']) {
    stage.addEventListener(type, event => {
      if (event.target.closest('#drawingCanvas')) event.preventDefault();
    }, { passive: false });
  }
  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', queuePointerMove); canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const unitScale = event.deltaMode === 1 ? 14 : event.deltaMode === 2 ? 120 : 1;
    const delta = Math.max(-90, Math.min(90, event.deltaY * unitScale));
    queueZoom(Math.exp(-delta * .0022), event.clientX, event.clientY);
  }, { passive: false });
  window.addEventListener('keydown', event => {
    if (event.key === 'Alt' && !event.repeat) { altSnap=true; }
    if (projectBusy || document.querySelector('dialog[open]')) return;
    if (!$('#patternLibrary').hidden) {
      if (event.key === 'Escape') {
        event.preventDefault(); $('#patternLibrary').hidden = true;
        (mobileDrawers.matches ? $('#mobileToolsBtn') : $('#openPatternLibrary')).focus();
      }
      return;
    }
    if (event.key === 'Escape' && angleCheck && $('#exportMenu').hidden) { setTool('measure'); return; }
    if (event.key === 'Escape' && nodeModeId) { nodeModeId=null; nodeDrag=null; draw(); return; }
    if (event.key === 'Escape' && isolatedIds) { isolatedIds=null; draw(); return; }
    if (event.key === 'Escape' && $('main').classList.contains('canvas-focus')) { canvasFocus(false); return; }
    if (event.key === 'Escape') {
      recentSnapChoice = snapChoice = null;
      if (!$('#exportMenu').hidden) {
        setExportMenu(false); $('#exportBtn').focus(); return;
      }
      if (state.tool==='section') {
        if (sectionPlacement) { cancelSectionPlacement(); draw(); } else setTool('select');
        return;
      }
      if (partSelection) { setTool('select'); return; }
      if (shapeEdit) { endShapeEdit(); return; }
      if ($('#selectionRotate').open) { $('#selectionRotate').open = false; $('#selectionRotate summary').focus(); return; }
      if ($('#selectionMore').open) { $('#selectionMore').open = false; $('#selectionMore summary').focus(); return; }
    }
    if (event.target.matches('input,select,textarea')) return;
    if (event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key) && !$('#snapChooser').hidden) {
      event.preventDefault();
      cycleSnapChoice(event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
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
    if (event.key === 'Enter' && !event.repeat && !event.target.closest('button,summary,a') && (state.repeatMode || state.tool === 'paste')) {
      event.preventDefault();
      if (state.repeatMode) placeRepeatCopy();
      else placeClipboard();
    }
    if (event.key === 'Escape') { if (!$('#traceStudio').hidden) closeTraceStudio(); else if (state.repeatMode) stopRepeatMode(); else if (state.tool === 'paste') setTool('select'); else { state.draft = null; state.multiSelected = []; hideDimensionPopover(); $('#patternLibrary').hidden = true; draw(); } }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      if (state.multiSelected.length) { event.preventDefault(); $('#multiEraseBtn').click(); }
      else if (state.selected >= 0) { event.preventDefault(); $('#eraseSelectedBtn').click(); }
    }
  });
  window.addEventListener('keyup', event => { if (event.key==='Alt') altSnap=false; if (event.code === 'Space') { state.spaceDown = false; canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'select' ? 'default' : 'crosshair'; } });
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  function flushPendingSave() { if (saveTimer !== undefined) persistState(); }
  window.addEventListener('pagehide', flushPendingSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingSave();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.export-wrap')) setExportMenu(false);
    if (!event.target.closest('#selectionRotate')) $('#selectionRotate').open = false;
    if (!event.target.closest('#selectionMore')) $('#selectionMore').open = false;
  });

  const workspaceFields = ['grid', 'gridSnap', 'snap', 'gridType', 'gridValue', 'gridUnit', 'lineSnapMode', 'sides',
    'measurementUnit', 'canvasPreset', 'canvasWidth', 'canvasHeight', 'canvasUnit',
    'dimensionMemory', 'lastDimensionMode', 'starterSize', 'starterUnit', 'stroke', 'strokeWidth', 'fillOpacity', 'ruler'];
  const workspaceSettings = document => Object.fromEntries(workspaceFields
    .filter(key => Object.hasOwn(document, key)).map(key => [key, document[key]]));
  function readWorkspaceDefaults() {
    try {
      const data = JSON.parse(localStorage.getItem(WORKSPACE_DEFAULTS_KEY));
      if (!data?.settings || typeof data.settings !== 'object') return null;
      return { ...data, settings: workspaceSettings(data.settings) };
    } catch { return null; }
  }
  let workspaceDefaults = readWorkspaceDefaults();
  const workspaceToolOptions = () => [...$('#workspaceTool').options].map(option => option.value);
  function applyWorkspaceOpening() {
    if (!workspaceDefaults) return;
    if (practiceSession) return;
    if (workspaceDefaults.rulerVisible === true) toggleRuler(true);
    setTool(workspaceToolOptions().includes(workspaceDefaults.tool) ? workspaceDefaults.tool : 'select');
  }
  function syncWorkspaceDefaultsDialog(message = '') {
    const setup = workspaceDefaults;
    $('#workspaceLaunch').value = setup?.launch === 'blank' ? 'blank' : 'resume';
    $('#workspaceTool').value = workspaceToolOptions().includes(setup?.tool) ? setup.tool : 'select';
    $('#workspaceRuler').checked = setup?.rulerVisible ?? state.ruler.visible;
    $('#removeWorkspaceDefaults').disabled = !setup;
    const pattern = $('#gridType').selectedOptions[0].textContent;
    const canvasSize = state.canvasPreset === 'infinite' ? 'Infinite canvas' : `${state.canvasWidth} × ${state.canvasHeight} ${state.canvasUnit} canvas`;
    $('#workspaceCapture').textContent = `Current setup · ${pattern} grid, ${state.gridValue} ${state.gridUnit} spacing · ${canvasSize} · ${state.units} measurements · stroke ${state.strokeWidth} · ${Math.round(state.zoom * 100)}% zoom. Saving also captures color, snapping, ruler size and angle, exact dimensions, starter scale, and fill opacity.`;
    $('#workspaceDefaultsStatus').textContent = message || (setup ? 'A default setup is saved. Saved projects keep their own drawing settings.' : 'New canvases start with Snap to grid on and inherit your other workspace settings.');
  }
  function restoreHelpFocus(button) {
    const opener = mobileDrawers.matches ? '#mobileInspectorBtn' : button;
    $(opener).focus({ preventScroll: true });
  }
  let manualReturn = null;
  function openManual(fromLearning, chapter = '', opener = null) {
    manualReturn = { fromLearning, opener };
    if (fromLearning) closeLearning();
    closeMobileInspector();
    $('#manualDialog').showModal();
    if (chapter) {
      const search = $('#manualSearch');
      search.value = '';
      search.dispatchEvent(new Event('input'));
      $(`#manualNav [aria-controls="manual-${chapter}"]`).click();
    } else $(matchMedia('(pointer: coarse)').matches ? '#manualTitle' : '#manualSearch').focus();
  }
  $$('[data-manual-chapter]').forEach(button => {
    button.onclick = () => openManual(false, button.dataset.manualChapter, button);
  });
  $('#openManual').onclick = () => openManual(false);
  window.AskForma.mount({
    onOpen: closeMobileInspector,
    onClose: () => restoreHelpFocus('#openAskForma'),
    openManual: chapter => openManual(false, chapter, $('#openAskForma'))
  });
  $('#manualFromLearn').onclick = () => openManual(true);
  $('#manualDialog').addEventListener('close', () => {
    if (manualReturn?.fromLearning) {
      openLearning();
      $('#manualFromLearn').focus({ preventScroll: true });
    } else if (manualReturn?.opener?.getClientRects().length) manualReturn.opener.focus({ preventScroll: true });
    else restoreHelpFocus('#openManual');
    manualReturn = null;
  });
  $('#openWorkspaceDefaults').onclick = () => {
    syncWorkspaceDefaultsDialog();
    closeMobileInspector();
    $('#workspaceDefaultsDialog').showModal();
  };
  $('#workspaceDefaultsDialog').addEventListener('close', () => restoreHelpFocus('#openWorkspaceDefaults'));
  $('#workspaceDefaultsForm').onsubmit = event => {
    event.preventDefault();
    const settings = workspaceSettings(savedState());
    settings.ruler = { ...settings.ruler, c: { x: 0, y: 0 } };
    const next = { settings, zoom: state.zoom, launch: $('#workspaceLaunch').value, tool: $('#workspaceTool').value,
      rulerVisible: $('#workspaceRuler').checked };
    try {
      localStorage.setItem(WORKSPACE_DEFAULTS_KEY, JSON.stringify(next));
      workspaceDefaults = next;
      syncWorkspaceDefaultsDialog('Workspace defaults saved.');
    } catch { $('#workspaceDefaultsStatus').textContent = 'This browser could not save workspace defaults.'; }
  };
  $('#removeWorkspaceDefaults').onclick = () => {
    try {
      localStorage.removeItem(WORKSPACE_DEFAULTS_KEY);
      workspaceDefaults = null;
      syncWorkspaceDefaultsDialog('Saved workspace defaults removed.');
    } catch { $('#workspaceDefaultsStatus').textContent = 'This browser could not remove workspace defaults.'; }
  };
  async function openWithWorkspaceDefaults(returning) {
    if (!workspaceDefaults) return;
    if (!returning || workspaceDefaults.launch === 'blank') {
      const keepPrevious = practiceSession || state.undo.length || state.redo.length || state.shapes.length || state.layers.length > 1 || activeProjectName !== draftProjectName;
      if (keepPrevious) await saveGalleryProject(true);
      const id = keepPrevious ? projectId() : activeProjectId;
      useGalleryProject({ id, name: draftProjectName, document: blankProjectDocument() });
      applyWorkspaceOpening();
      persistState();
    } else applyWorkspaceOpening();
  }

  const toolTooltip = $('#toolTooltip');
  let toolHintTimer, toolHintAnchor;
  function hideToolTooltip() {
    clearTimeout(toolHintTimer);
    toolTooltip.hidden = true;
    toolHintAnchor?.removeAttribute('aria-describedby');
    toolHintAnchor = null;
  }
  for (const button of $$('.toolrail button[title], .topbar button[title]')) {
    const title = button.title;
    button.removeAttribute('title');
    const show = delay => {
      hideToolTooltip();
      toolHintAnchor = button;
      toolHintTimer = setTimeout(() => {
        if (toolHintAnchor !== button) return;
        button.setAttribute('aria-describedby', toolTooltip.id);
        toolTooltip.textContent = title;
        toolTooltip.hidden = false;
        const box = button.getBoundingClientRect(), tooltip = toolTooltip.getBoundingClientRect();
        toolTooltip.style.left = `${Math.max(6, Math.min(innerWidth - tooltip.width - 6, box.left + (box.width - tooltip.width) / 2))}px`;
        toolTooltip.style.top = `${box.bottom + tooltip.height + 8 < innerHeight ? box.bottom + 5 : box.top - tooltip.height - 5}px`;
      }, delay);
    };
    button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(450); });
    button.addEventListener('pointerleave', hideToolTooltip);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(220); });
    button.addEventListener('blur', hideToolTooltip);
    button.addEventListener('click', hideToolTooltip);
  }
  window.addEventListener('resize', hideToolTooltip);
  document.addEventListener('scroll', hideToolTooltip, true);
  let placementReference = null, referenceBase = null, pickingReference = false;
  const refineDialog = document.createElement('dialog');
  refineDialog.className='studio-dialog precision-dialog';
  refineDialog.id='refineDialog';
  refineDialog.innerHTML=`<header><h2>Precision studio</h2><button type="button" id="closeRefine" aria-label="Close precision studio">×</button></header>
    <p id="refineMessage" role="status"></p>
    <details open><summary>Adjust selection</summary>
      <p>Offsets use the current workspace unit. Linked geometry must be adjusted through its source.</p>
      <label>Horizontal offset <input id="refineX" type="number" step="any" value="0"></label>
      <label>Vertical offset <input id="refineY" type="number" step="any" value="0"></label>
      <label>Rotation in degrees <input id="refineAngle" type="number" step="any" value="0"></label>
      <label>Uniform scale % <input id="refineScale" type="number" step="any" value="100" min="0.00001"></label>
      <button id="applyRefine" type="button">Apply adjustment</button><button id="lockRefine" type="button">Lock selected positions</button>
      <button id="unlockRefine" type="button">Unlock visible positions</button>
    </details>
    <details><summary>Inspect drawing</summary><label>Near miss tolerance in mm <input id="refineTolerance" type="number" min="0.000001" value="0.1" step="any"></label>
    <button type="button" id="auditRefine">Inspect visible geometry</button>
    <p>Findings are suggestions. Radii and gaps can be intentional. Symmetry is checked about the selected geometry’s center using vertical reflection.</p>
    <div id="refineFindings"></div></details>
    <details><summary>My geometry library</summary><label>Construction name <input id="refineName" maxlength="80"></label>
    <label>Collection <input id="refineCollection" maxlength="80" value="My constructions"></label>
    <button id="saveRefine" type="button">Save selection to library</button>
    <button id="exportRefineLibrary" type="button">Download library backup</button>
    <label>Restore library backup <input type="file" accept=".json,application/json" id="importRefineLibrary"></label>
    <div id="refineLibrary"></div></details>
    <details><summary>Project protection</summary><p>Projects are saved in this browser. Download an editable backup to keep a separate copy.</p>
    <button id="backupRefine" type="button">Save editable backup</button>
    <label><input type="checkbox" id="remindRefine"> Remind me to back up after 30 minutes of editing</label></details>`;
  document.body.append(refineDialog);
  $('#openWorkspaceGuide').onclick = () => $('#workspaceGuide').showModal();
  const refineLaunch = $('#openRefine');
  $('#pasteKeepColors').onchange=()=>{pastePaintColor=null;refreshPasteColors();draw();};
  const anchorButton=document.createElement('button');
  anchorButton.type='button'; anchorButton.id='choosePlacementReference';anchorButton.textContent='Choose anchor';
  $('#pasteToolbar').append(anchorButton);
  anchorButton.onclick=()=>{
    pickingReference=true;
    $('#pasteToolbar small').textContent='Tap a center, vertex, midpoint or intersection on the preview. Tap elsewhere for a custom reference.';
  };
  const resetAnchor=document.createElement('button');
  resetAnchor.type='button';resetAnchor.textContent='Center anchor';resetAnchor.id='resetPlacementReference';
  $('#pasteToolbar').append(resetAnchor);
  resetAnchor.onclick=()=>{placementReference=referenceBase=null;pickingReference=false;updatePasteGhost(pasteAim);draw();};
  const indicesForRefine=()=> (state.multiSelected.length ? state.multiSelected : state.selected>=0?[state.selected]:[]).filter(i=>isCopyable(state.shapes[i]));
  const refineMessage=message=>$('#refineMessage').textContent=message;
  $('#closeRefine').onclick=()=>refineDialog.close();
  refineLaunch.onclick=()=>{renderPersonalLibrary();refineMessage('Adjustments use '+state.units+'. Select geometry before opening this panel.');refineDialog.showModal();};
  $('#applyRefine').onclick=()=>{
    const indices=indicesForRefine(), values=['refineX','refineY','refineAngle','refineScale'].map(id=>Number($('#'+id).value));
    if (!indices.length || !values.every(Number.isFinite) || values[3]<=0) return refineMessage('Select geometry and enter finite measurements with a positive scale.');
    const ids=new Set(indices.map(i=>state.shapes[i].id));
    if(state.links.some(link=>linkSources(link).some(id=>ids.has(id)) || ids.has(link.target))) return refineMessage('This selection has geometry links. Adjust its source using Link geometry to preserve those relationships.');
    const pivot=boundsCenter(shapeGroupBounds(indices.map(i=>state.shapes[i])));
    const updated=indices.map(i=>{let shape=scaledShape(state.shapes[i],values[3]/100,pivot);shape=rotatedShape(shape,values[2]*Math.PI/180,pivot);return translateShapeCoordinates(shape,toWorldUnits(values[0],state.units),toWorldUnits(values[1],state.units));});
    try{validateProject({format:PROJECT_FORMAT,version:PROJECT_VERSION,document:{...savedState(),shapes:updated}});}
    catch{return refineMessage('Those measurements exceed the supported numeric range.');}
    snapshot();indices.forEach((index,i)=>state.shapes[index]=updated[i]);
    scheduleSave();draw();refineMessage('Adjustment applied. Undo restores the selection.');
  };
  $('#lockRefine').onclick=()=>{
    const indices=indicesForRefine();if(!indices.length)return refineMessage('Select shapes first.');
    snapshot();indices.forEach(i=>state.shapes[i]={...state.shapes[i],positionLocked:true});
    state.selected=-1;state.multiSelected=[];scheduleSave();draw();refineMessage('Positions locked. The shapes remain available for snapping.');
  };
  $('#unlockRefine').onclick=()=>{
    const targets=state.shapes.filter(s=>shapeIsVisible(s)&&s.positionLocked&&!layerForShape(s)?.locked);
    if(!targets.length)return refineMessage('No visible position locks to remove.');
    snapshot();targets.forEach(s=>delete s.positionLocked);scheduleSave();draw();refineMessage('Visible positions unlocked.');
  };
  $('#backupRefine').onclick=()=>exportDrawing('project');
  const libraryKey='forma-sacra-personal-geometry-v1';
  let personalLibrary=[];
  try {personalLibrary=JSON.parse(localStorage.getItem(libraryKey)||'[]');if(!Array.isArray(personalLibrary))personalLibrary=[];}catch{}
  const persistLibrary=next=>{
    personalLibrary=next;renderPersonalLibrary();
    try {localStorage.setItem(libraryKey,JSON.stringify(next));personalLibrary=next;renderPersonalLibrary();return true;}
    catch {refineMessage('Library storage is unavailable. Download a library backup before closing this page.');return false;}
  };
  function renderPersonalLibrary(){
    const container=$('#refineLibrary');container.replaceChildren();
    for(const item of personalLibrary){
      const row=document.createElement('p'), label=document.createElement('span'), insert=document.createElement('button');
      label.textContent=item.collection+' · '+item.name+' ';
      insert.type='button';insert.textContent='Insert';
      insert.onclick=()=>{refineDialog.close();startPasteMode({shapes:JSON.parse(JSON.stringify(item.shapes))});};
      row.append(label,insert);container.append(row);
    }
  }
  $('#saveRefine').onclick=()=>{
    const shapes=indicesForRefine().map(i=>state.shapes[i]);
    const name=$('#refineName').value.trim(),collection=$('#refineCollection').value.trim()||'My constructions';
    if(!shapes.length||!name)return refineMessage('Select geometry and enter a construction name.');
    const center=boundsCenter(shapeGroupBounds(shapes));
    const copies=shapes.map(s=>{const copy=translatedShape(s,-center.x,-center.y);delete copy.id;delete copy.positionLocked;return copy;});
    if(persistLibrary([...personalLibrary,{name,collection,shapes:copies}]))refineMessage('Saved to your library for use in any project. Download a backup to move it to another device.');
  };
  $('#exportRefineLibrary').onclick=()=>download(JSON.stringify({format:'forma-sacra-library',version:1,items:personalLibrary}), 'application/json','forma-sacra-library.json');
  $('#importRefineLibrary').onchange=async event=>{
    const file=event.target.files[0];if(!file)return;
    try{
      if(file.size>5000000)throw Error();
      const data=JSON.parse(await file.text());
      if(data.format!=='forma-sacra-library'||data.version!==1||!Array.isArray(data.items)||data.items.length>500)throw Error();
      for(const item of data.items) {
        if(typeof item.name!=='string'||typeof item.collection!=='string'||!Array.isArray(item.shapes)||item.shapes.length>20000)throw Error();
        // Use the same project parser as ordinary editable imports.
        const doc=JSON.parse(JSON.stringify(savedState()));doc.shapes=item.shapes;doc.links=[];doc.history={undo:[],redo:[]};
        if(item.shapes.some(shape=>!['circle','line','measure','triangle','polygon','rectangle','path','image','fill'].includes(shape?.type)))throw Error();
        const parsed=validateProject({format:PROJECT_FORMAT,version:PROJECT_VERSION,document:doc});

      }
      if(persistLibrary([...personalLibrary,...data.items]))refineMessage('Library restored.');
    }catch{refineMessage('This is not a supported library backup.');}
    event.target.value='';
  };
  const saveStatus=$('#saveState');
  const backupWarning=document.createElement('button');
  backupWarning.id='backupWarning';backupWarning.type='button';backupWarning.textContent='Save backup';backupWarning.hidden=true;
  saveStatus.after(backupWarning);backupWarning.onclick=()=>exportDrawing('project');
  new MutationObserver(()=>{
    const warning=/unavailable|could not|failed/i.test(saveStatus.textContent);
    saveStatus.dataset.health=!saveStatus.textContent.trim()?'empty':warning?'warning':/Saved on this device/.test(saveStatus.textContent)?'saved':'pending';
    backupWarning.hidden=!warning;
  }).observe(saveStatus,{childList:true,subtree:true,characterData:true});
  try{$('#remindRefine').checked=localStorage.getItem('forma-backup-reminder')==='true';}catch{}
  $('#remindRefine').onchange=()=>{try{localStorage.setItem('forma-backup-reminder',$('#remindRefine').checked);}catch{}};
  let backupReminderAt=Date.now();
  setInterval(()=>{if($('#remindRefine').checked&&state.undo.length&&Date.now()-backupReminderAt>1800000){backupWarning.hidden=false;backupWarning.textContent='Save a backup';backupReminderAt=Date.now();}},60000);
  $('#auditRefine').onclick=async()=>{
    const tolerance=toWorldUnits(Number($('#refineTolerance').value),'mm');
    if(!Number.isFinite(tolerance)||tolerance<=0)return refineMessage('Enter a positive tolerance.');
    const findings=[], shapes=state.shapes.filter(shapeIsVisible);
    const report=(text,shape,remove=false)=>findings.push({text,shape,remove});
    const ends=shapes.flatMap(shape=>shapeAnchors(shape).filter(p=>p.kind==='endpoint').map(p=>({p,shape})));
    overlappingShapePairs(shapes,(i,j)=>{
      for(const p of cachedShapeIntersections(shapes[i],shapes[j]))ends.push({p:{...p,kind:'intersection'},shape:shapes[j]});
    });
    for(let i=0;i<shapes.length;i++){
      const a=shapes[i];
      if(staleLinkedGeometry.has(a.id))report('Broken geometry relationship',a);
      for(let j=i+1;j<shapes.length;j++){
        const b=shapes[j];
        const clean=s=>{
          const v={...s};for(const key of ['id','layerId','color','width','positionLocked','centerMark'])delete v[key];
          return JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
        };
        if(clean(a)===clean(b))report('Duplicate geometry',b,true);
        if(a.type==='circle'&&b.type==='circle'&&Math.abs(a.r-b.r)>1e-8&&Math.abs(a.r-b.r)<=tolerance)report('Similar radii differ by '+fromWorldUnits(Math.abs(a.r-b.r),'mm').toPrecision(4)+' mm',b);
      }
      if(i%40===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    // Neighboring endpoint buckets avoid comparing every endpoint to every other.
    const buckets=new Map();
    for(const {p,shape} of ends){
      const x=Math.floor(p.x/tolerance),y=Math.floor(p.y/tolerance);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of buckets.get((x+dx)+','+(y+dy))||[]){
        const d=dist(p,other.p);
        if(p.kind===other.p.kind&&d>1e-8&&d<=tolerance&&(p.kind==='intersection'||shape!==other.shape))
          report((p.kind==='intersection'?'Nearly coincident intersections':'Possible endpoint gap')+' · '+fromWorldUnits(d,'mm').toPrecision(4)+' mm',shape);
      }
      const key=x+','+y;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({p,shape});
    }
    const selected=indicesForRefine().map(i=>state.shapes[i]);
    if(selected.length>1){
      const center=boundsCenter(shapeGroupBounds(selected));
      for(const a of selected){const p=shapeAnchor(a), reflected={x:2*center.x-p.x,y:p.y};
        if(!selected.some(b=>b.type===a.type&&dist(shapeAnchor(b),reflected)<=tolerance))report('No matching center across selected vertical symmetry axis',a);
      }
    }
    const output=$('#refineFindings');output.replaceChildren();
    const note=document.createElement('p');note.textContent=findings.length+' findings. No geometry changed.';output.append(note);
    for(const finding of findings){
      const button=document.createElement('button');button.textContent=finding.text;button.type='button';
      button.onclick=()=>{
        if(!state.shapes.includes(finding.shape))return refineMessage('Drawing changed. Run inspection again.');
        const center=shapeAnchor(finding.shape);state.zoom=Math.min(4,Math.max(state.zoom,1));
        state.pan={x:-center.x*state.zoom,y:-center.y*state.zoom};
        state.selected=state.shapes.indexOf(finding.shape);state.copyPanelOpen=true;refineDialog.close();updateZoom();draw();
      };output.append(button);
      if(finding.remove && isCopyable(finding.shape) && !state.links.some(link=>[link.target,...linkSources(link)].includes(finding.shape.id))){
        const remove=document.createElement('button');remove.textContent='Remove this duplicate';remove.type='button';
        remove.onclick=()=>{
          const index=state.shapes.indexOf(finding.shape);
          if(index<0||!isCopyable(finding.shape))return refineMessage('Run inspection again.');
          snapshot();state.shapes.splice(index,1);state.selected=-1;state.multiSelected=[];scheduleSave();draw();
          remove.disabled=button.disabled=true;refineMessage('Duplicate removed. Undo restores it.');
        };output.append(remove);
      }
    }
  };

  load(); loadLearning();
  $$('[data-pattern-icon]').forEach(element => { element.innerHTML = patternIconMarkup(element.dataset.patternIcon); });
  async function initializeStudio() {
    const active = readActiveProject(), returning = Boolean(active.id || state.shapes.length);
    if (!active.practice) learning.activeLessonId = null;
    projectBusy = true;
    try {
      await loadGalleryProject();
      const returningToVesica = history.state?.keptVesica === activeProjectId || discoveryChallenge();
      if (!returningToVesica && !$('#recoveryDialog').open) await openWithWorkspaceDefaults(returning);
      if (!returning && saveTimer === undefined) $('#saveState').lastChild.textContent = '';
    } catch (error) {
      console.warn('Could not open the saved workspace', error);
      $('#saveState').lastChild.textContent = ' Could not open workspace defaults';
    } finally { projectBusy = false; }
    indexActiveProject();
    syncDocumentUI(); resize();
    const feature = new URLSearchParams(location.search).get('explore');
    if (location.hash.startsWith('#cymatica=')) openCymaticaLink();
    else if (feature === 'cymatics') openCymatics();
    else if (feature === 'vesica' && history.state?.keptVesica !== activeProjectId && !$('#recoveryDialog').open) await runProjectAction(() => beginPractice(lookupLesson('vesica-piscis'), false, 'challenge'));
    window.addEventListener('hashchange', openCymaticaLink);
  }
  initializeStudio();
  if (!window.SynergyAndroid && 'serviceWorker' in navigator && ['https:', 'http:'].includes(location.protocol)) {
    window.addEventListener('load', async () => {
      try {
        const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
        if (registration.active && navigator.onLine) await registration.update();
      } catch (error) {
        if (navigator.onLine) console.warn('Offline shell update failed', error);
      }
    });
  }
})();
