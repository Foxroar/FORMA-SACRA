(() => {
  'use strict';

  const O = [180, 140], R = 92, TAU = Math.PI * 2;
  const names = {
    3: 'Equilateral triangle', 4: 'Square', 5: 'Pentagon', 6: 'Hexagon', 7: 'Heptagon',
    8: 'Octagon', 9: 'Nonagon', 10: 'Decagon', 11: 'Hendecagon', 12: 'Dodecagon',
  };
  const exactSides = new Set([3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 30, 32]);

  function point(center, radius, angle) {
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  }
  function distance(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function vertices(count, angle = TAU / count) {
    return Array.from({ length: count }, (_, i) => point(O, R, i * angle - Math.PI / 2));
  }

  const coords = p => p.map(value => value.toFixed(2)).join(',');
  const circle = (p, radius, ink = 'guide') =>
    `<circle class="${ink}" cx="${p[0]}" cy="${p[1]}" r="${radius}"/>`;
  const path = (points, ink = 'guide', close = false) =>
    `<path class="${ink}" d="M ${points.map(coords).join(' L ')}${close ? ' Z' : ''}"/>`;
  function arcAt(center, target, sweep = .25) {
    const radius = distance(center, target);
    const angle = Math.atan2(target[1] - center[1], target[0] - center[0]);
    return `<path class="swing" d="M ${coords(point(center, radius, angle - sweep))}
      A ${radius} ${radius} 0 0 1 ${coords(point(center, radius, angle + sweep))}"/>`;
  }
  function mark(p, label = '', dx = 7, dy = -7) {
    return circle(p, 3, 'pin') + (label
      ? `<text x="${p[0] + dx}" y="${p[1] + dy}">${label}</text>` : '');
  }
  const marks = points => points.map(p => mark(p)).join('');
  const picture = (...elements) => elements.join('');
  const stage = (title, instruction, diagram) => ({ title, instruction, diagram });

  const T = point(O, R, -Math.PI / 2);
  const B = point(O, R, 0);
  const L = point(O, R, Math.PI);
  const S = point(O, R, Math.PI / 2);
  const base = circle(O, R) + mark(O, 'O');
  const start = stage('Draw the outer circle',
    'Mark center O and draw a light circle with your compass. Leave room around the circle for construction marks.',
    base);

  const horizontal = path([L, B]) + mark(L, 'A', -16) + mark(B, 'B');
  const up = [O[0], O[1] - R * Math.sqrt(1.25 ** 2 - 1)];
  const down = [O[0], O[1] + R * Math.sqrt(1.25 ** 2 - 1)];
  const axes = horizontal + path([T, S]) + mark(T, 'T') + mark(S);
  const perpendicular = stage('Construct a perpendicular diameter',
    'Draw diameter AB through O. Open the compass wider than OA. Swing arcs from A and B with the same opening, above and below AB. Join the two crossings and extend the line to the circle. Label the top point T.',
    picture(base, axes, arcAt(L, up), arcAt(B, up), arcAt(L, down), arcAt(B, down), marks([up, down])));

  function walk(points, stop = points[0]) {
    return points.map((p, i) => arcAt(p, points[i + 1] || stop, .17)).join('');
  }
  function finish(points, instructions) {
    return stage('Join the vertices', instructions, picture(base, path(points, 'result', true), marks(points)));
  }

  function pentagon() {
    const M = [(O[0] + B[0]) / 2, O[1]];
    const H = [M[0] - distance(M, T), O[1]];
    const x = M[0], y = R * Math.sqrt(.75 ** 2 - .5 ** 2);
    const U = [x, O[1] - y], D = [x, O[1] + y];
    const points = vertices(5);
    return [
      start, perpendicular,
      stage('Bisect the right-hand radius',
        'From O and B, make two pairs of intersecting arcs with one compass opening greater than half of OB. Draw a line through the arc crossings. Where it crosses OB, mark midpoint M.',
        picture(base, axes, arcAt(O, U), arcAt(B, U), arcAt(O, D), arcAt(B, D), path([U, D]), mark(M, 'M', 7, 17))),
      stage('Find the exact side length',
        'Put the compass point on M and open it to T. Swing the arc toward the horizontal diameter on the left of O. Mark that crossing H. The distance TH is the side length of the pentagon.',
        picture(base, axes, mark(M, 'M', 7, 17), arcAt(M, H, .53), path([T, H], 'active'), mark(H, 'H', -4, 18))),
      stage('Step the chord around the circle',
        'Set the compass opening to TH. Start at T and mark the next point where the compass arc crosses the outer circle. Move the point of the compass to the new mark and continue clockwise. The fifth step should land back on T.',
        picture(base, walk(points), marks(points.slice(1)), mark(T, 'T'), path([T, points[1]], 'active'))),
      finish(points, 'Connect consecutive vertices with the straightedge. Check all five sides with the same compass opening. The diagonals form a pentagram, and each diagonal is φ times the side length.'),
    ];
  }

  function hexagon(sides) {
    const all = vertices(6), points = sides === 3 ? [all[0], all[2], all[4]] : all;
    const stages = [start, stage('Step the radius around the circle',
      'Choose any point T on the rim. With the compass still set to radius OT, swing an arc from T to find the next point on the rim. Move the compass point to each new mark and continue in the same direction until the sixth step returns to T.',
      picture(base, path([O, T], 'active'), walk(all), marks(all.slice(1)), mark(T, 'T')))];
    if (sides === 3) stages.push(stage('Use every other mark',
      'Keep one mark, skip one, and repeat around the circle. This leaves three vertices with equal arcs between them.',
      picture(base, marks(all), points.map(p => path([O, p], 'active')).join(''))));
    return [...stages, finish(points, 'Join the chosen points in order. Check that each side matches the first when you transfer its length with the compass.')];
  }

  function doubledPolygon(sides) {
    const half = sides / 2, old = vertices(half), points = vertices(sides);
    const pair = old.slice(0, 2), midpoint = points[1];
    const angle = -Math.PI / 2 + TAU / sides;
    const halfChord = distance(...pair) / 2;
    const opening = 1.32 * halfChord;
    const offset = Math.sqrt(opening ** 2 - halfChord ** 2);
    const chordMidpoint = R * Math.cos(TAU / sides);
    const inner = point(O, chordMidpoint - offset, angle);
    const outer = point(O, chordMidpoint + offset, angle);
    const original = path(old, 'guide', true) + marks(old);
    return [
      start,
      stage('Construct the simpler polygon',
        `Use the ${polygonName(half).toLowerCase()} lesson in this workshop to mark ${half} exact vertices on this circle. Keep the center O and all the rim marks.`,
        picture(base, original)),
      stage('Bisect one central angle',
        'From two neighboring vertices, swing two pairs of arcs with one opening greater than half the distance between the vertices. Draw through both arc crossings. The line passes through O and cuts the rim between the two vertices at the halfway mark M.',
        picture(base, original, arcAt(pair[0], inner), arcAt(pair[1], inner), arcAt(pair[0], outer), arcAt(pair[1], outer),
          path([O, outer], 'active'), marks([inner, outer]), mark(midpoint, 'M'))),
      stage('Bisect the remaining gaps',
        `Repeat between each neighboring pair of original vertices. Each old arc is split in two, giving ${sides} evenly spaced vertices.`,
        picture(base, original, marks(points.filter((_, i) => i % 2)))),
      finish(points, 'Join neighboring rim marks. Transfer one side with your compass to check the distances around the figure.'),
    ];
  }

  function fifteenSides() {
    const points = vertices(15);
    const P = vertices(5)[1], H = vertices(6)[1];
    const middle = point(O, R, -Math.PI / 2 + Math.PI / 15);
    return [
      start,
      stage('Make two marks from the same starting point',
        'Use the pentagon and hexagon lessons to mark a single step of each on this circle. Start both from T and go in the same direction. Label the pentagon mark P and the hexagon mark H.',
        picture(base, path([T, P]), path([T, H]), mark(T, 'T'), mark(P, 'P', 9, 20), mark(H, 'H', 6, -8))),
      stage('Take the difference of the arcs',
        'The arc TP spans 72° and TH spans 60°. The arc between P and H therefore spans 12°. Set the compass opening to the straight distance PH.',
        picture(base, path([O, P]), path([O, H]), path([P, H], 'active'), mark(P, 'P', 9, 20), mark(H, 'H', 6, -8))),
      stage('Step twice to find one side',
        'Starting at T, walk two steps around the circle with opening PH. The third mark, counting T as the first, is 24° from T. Set the compass to this longer chord to get the side of the 15-gon.',
        picture(base, arcAt(T, middle), arcAt(middle, points[1]), path([T, points[1]], 'active'), mark(T, 'T'), marks([middle, points[1]]))),
      stage('Step the new chord around the circle',
        'Use the longer chord opening and keep stepping from one vertex to the next in the same direction. The fifteenth step should close at T.',
        picture(base, walk(points), marks(points))),
      finish(points, 'Join consecutive vertices. Check that all sides match the first chord. One full turn is fifteen 24° steps.'),
    ];
  }

  function measuredPolygon(sides) {
    const angle = 360 / sides, trialRadius = 100;
    const chord = +(2 * trialRadius * Math.sin(Math.PI / sides)).toFixed(2);
    const measuredAngle = 2 * Math.asin(chord / (2 * trialRadius));
    const points = vertices(sides, measuredAngle);
    const closingPoint = point(O, R, sides * measuredAngle - Math.PI / 2);
    return [
      stage('Draw a circle of known radius',
        'Use a marked ruler to set the compass to 100 mm for this example. Mark O and draw the circle. For a smaller drawing, choose a different radius and use it in the next calculation.',
        picture(base, path([O, T], 'active'), mark(T, 'T'))),
      stage('Calculate and set the chord',
        `Divide 360° by ${sides} for a central angle of ${+angle.toFixed(3)}°. A perpendicular from O halves both the chord and its central angle. Use s = 2R × sin(180° ÷ ${sides}) in degree mode. At R = 100 mm, s is about ${chord} mm. Set the compass to this distance with your ruler, as closely as the markings allow.`,
        picture(base, path([O, T]), path([O, points[1]]), path([T, points[1]], 'active'), mark(T, 'T'), mark(points[1], 'V'))),
      stage('Walk the chord around the rim',
        `Begin at T. From each new mark, swing a short arc to find the next point along the rim. Mark ${sides} vertices in total, including T, then make one more compass step to see how close you come to T.`,
        picture(base, walk(points, closingPoint), marks(points.slice(1)), mark(T, 'T'))),
      finish(points, 'Compare the closing side to the compass opening before you join the vertices. If the gap is too large, reset the compass more carefully, or use a larger circle. Small setting errors accumulate with each step.'),
    ];
  }

  function circleLesson() {
    return [
      stage('Choose a center and a radius', 'Mark the center O. Use the ruler to choose a radius and set the compass opening to that length. In this example, the radius is the distance OT.',
        picture(path([O, T], 'active'), mark(O, 'O'), mark(T, 'T'))),
      stage('Sweep the circle', 'Plant the compass point on O. Hold its opening steady as you turn it through one full revolution.',
        picture(circle(O, R, 'result'), path([O, T], 'guide'), mark(O, 'O'), mark(T, 'T'))),
      stage('Check the radius and diameter', 'Check the distance from O to several points on the rim. A straight line through O joining opposite points has length 2R.',
        picture(circle(O, R, 'result'), path([T, S], 'active'), mark(O, 'O'), mark(T, 'T'), mark(S))),
    ];
  }

  function linkedCircles(seed) {
    const r = seed ? 55 : 82, A = seed ? O : [139, 140], B = point(A, r, 0);
    const U = point(A, r, -Math.PI / 3), D = point(A, r, Math.PI / 3);
    const one = picture(circle(A, r, 'result'), mark(A, 'A'));
    const two = picture(one, circle(B, r, 'result'), mark(B, 'B'));
    const petals = Array.from({ length: 6 }, (_, i) => point(A, r, i * TAU / 6));
    const stages = [
      stage('Draw the first circle', 'Choose center A and draw a circle. Keep the compass at this radius for the entire construction.', one),
      stage('Draw a second circle through A', 'Place the compass point at B, anywhere on the rim of the first circle. Draw a second circle with the same opening. B lies on the first circle and A lies on the second.', two),
      stage('Mark the two crossings', 'Where the circles meet, mark the two intersections. The overlap between the two arcs is the vesica piscis. Join the two intersections with the ruler. This line crosses AB at right angles through its midpoint and is √3 times as long as AB.',
        picture(two, path([U, D], 'active'), path([A, B], 'guide'), marks([U, D]))),
    ];
    if (!seed) return stages;
    const completed = picture(one, petals.map(p => circle(p, r, 'result')).join(''), marks(petals));
    return [...stages,
      stage('Walk around the center', 'Start at B. Each new circle crosses the original circle at the next center, 60° away. Draw a circle from each new center, going around in one direction. Keep the original compass opening.',
        picture(one, ...petals.slice(0, 3).map(p => circle(p, r, 'guide')), marks(petals.slice(0, 4)))),
      stage('Verify the seven-circle rosette', 'Count six outer circles and one central circle. All six outer circles should pass through A. Adjacent outer centers should be exactly one radius apart.', completed),
    ];
  }

  function polygonName(sides) { return names[sides] || `${sides}-sided polygon`; }
  function construction(value) {
    if (value === 'circle') return { method: 'Exact construction', steps: circleLesson() };
    if (value === 'vesica' || value === 'seed') return { method: 'Exact construction', steps: linkedCircles(value === 'seed') };
    const sides = Number(value);
    if (!exactSides.has(sides)) {
      const note = sides === 9
        ? 'A regular nonagon divides 120° into three 40° angles. A compass and unmarked straightedge cannot make that exact division. A marked ruler and the calculated chord give a close paper construction.'
        : 'This method uses a marked ruler to set the calculated chord. Its accuracy depends on the ruler and on keeping the compass opening steady.';
      return { method: 'Measured approximation', note, steps: measuredPolygon(sides) };
    }
    let steps;
    if (sides === 3 || sides === 6) steps = hexagon(sides);
    else if (sides === 4) steps = [start, perpendicular, finish(vertices(4), 'Join the four ends of the two diameters. Check that the sides match and that the two diagonals cross at right angles at O.')];
    else if (sides === 5) steps = pentagon();
    else if (sides === 15) steps = fifteenSides();
    else steps = doubledPolygon(sides);
    return { method: 'Exact construction', note: 'Use a compass and an unmarked straightedge. The intersections and transferred distances locate the vertices without reading a scale.', steps };
  }

  let lastForm = '5', lastStep = 0;
  window.mountCompassWorkshop = container => {
    const patterns = [['circle', 'Circle'], ['vesica', 'Vesica Piscis'], ['seed', 'Seed of Life']];
    const polygons = Array.from({ length: 30 }, (_, i) => [String(i + 3), polygonName(i + 3)]);
    const options = pairs => pairs.map(([value, name]) => `<option value="${value}">${name}</option>`).join('');
    container.innerHTML = `
      <div class="workshop-choice">
        <label for="constructionShape">Choose a form</label>
        <select id="constructionShape">
          <optgroup label="Sacred forms">${options(patterns)}</optgroup>
          <optgroup label="Regular polygons">${options(polygons)}</optgroup>
        </select>
        <strong class="workshop-method"></strong>
      </div>
      <p class="workshop-note"></p>
      <div class="workshop-layout">
        <figure class="workshop-figure">
          <svg viewBox="0 0 360 280" role="img" aria-labelledby="constructionDiagramTitle"></svg>
          <figcaption>Gold marks the active construction. Dashed lines and purple arcs are guides.</figcaption>
        </figure>
        <div class="workshop-instructions">
          <div class="workshop-live" role="status" aria-atomic="true">
            <p class="course-topic workshop-count"></p>
            <h4></h4><p class="workshop-step-copy"></p>
          </div>
          <div class="workshop-nav">
            <button class="course-button" type="button" data-step="-1">Previous</button>
            <button class="course-button" type="button" data-step="1">Next step</button>
          </div>
        </div>
      </div>
      <details class="workshop-all"><summary>Read all the steps</summary><ol></ol></details>`;

    const select = container.querySelector('select');
    const svg = container.querySelector('svg');
    const previous = container.querySelector('[data-step="-1"]');
    const next = container.querySelector('[data-step="1"]');
    let current;

    function renderStep() {
      const { title, instruction, diagram } = current.steps[lastStep];
      container.querySelector('.workshop-count').textContent = `Step ${lastStep + 1} of ${current.steps.length}`;
      container.querySelector('h4').textContent = title;
      container.querySelector('.workshop-step-copy').textContent = instruction;
      svg.innerHTML = `<title id="constructionDiagramTitle">${select.selectedOptions[0].textContent} · ${title}</title>${diagram}`;
      const focused = document.activeElement;
      previous.disabled = lastStep === 0;
      next.disabled = lastStep === current.steps.length - 1;
      if (previous.disabled && focused === previous) next.focus({ preventScroll: true });
      if (next.disabled && focused === next) previous.focus({ preventScroll: true });
    }

    function changeForm() {
      current = construction(lastForm);
      container.querySelector('.workshop-method').textContent = current.method;
      const note = container.querySelector('.workshop-note');
      note.textContent = current.note || '';
      note.hidden = !current.note;
      const list = container.querySelector('ol');
      list.replaceChildren(...current.steps.map(({ title, instruction }) => {
        const item = document.createElement('li');
        const heading = document.createElement('strong');
        heading.textContent = title;
        item.append(heading, ` ${instruction}`);
        return item;
      }));
      renderStep();
    }
    select.addEventListener('change', () => {
      lastForm = select.value;
      lastStep = 0;
      changeForm();
    });
    container.querySelector('.workshop-nav').addEventListener('click', event => {
      const button = event.target.closest('[data-step]');
      if (!button || button.disabled) return;
      lastStep += Number(button.dataset.step);
      renderStep();
    });
    select.value = lastForm;
    changeForm();
  };
})();
