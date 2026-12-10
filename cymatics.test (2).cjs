const assert = require('node:assert/strict');
const test = require('node:test');
require('../dist/cymatics.js');
const { frequencySeal, plateResponse, plateContours, zeroContours, readTransfer } = globalThis.FormaSacraCymatics;

test('frequency seals preserve Cymatica’s deterministic geometry', () => {
  const seal = frequencySeal(440);
  assert.equal(seal.petals, 6);
  assert.equal(seal.rings, 3);
  assert.equal(seal.shapes[0].r, .5);
  assert.equal(seal.shapes.filter(shape => shape.type === 'path' && shape.closed).length, 3);
  assert.deepEqual(seal, frequencySeal(440));
  assert.notDeepEqual(seal, frequencySeal(528));
});

test('plate snapshots use the Cymatica default response', () => {
  const response = plateResponse(440);
  assert.deepEqual([response.m, response.n], [1, 4]);
  assert.ok(Math.abs(response.hz - 466.442492238969) < 1e-9);
  assert.ok(Math.abs(response.field(.13, -.29) - .03257405388184563) < 1e-9);
  assert.equal(plateContours(440, false).contours, 5);
  assert.deepEqual(plateContours(440, true).shapes.at(-1).points, [
    { x: -.5, y: -.5 }, { x: .5, y: -.5 }, { x: .5, y: .5 }, { x: -.5, y: .5 }
  ]);
});

test('contour extraction stitches boundary paths and closed loops', () => {
  const [vertical] = zeroContours(x => x);
  assert.equal(vertical.closed, false);
  assert.equal(vertical.points.length, 2);
  assert.ok(vertical.points.every(point => Math.abs(point.x) < 1e-10));
  assert.equal(Math.abs(vertical.points[1].y - vertical.points[0].y), 1);

  const [loop] = zeroContours((x, y) => Math.hypot(x, y) - .25);
  assert.equal(loop.closed, true);
  assert.ok(loop.points.every(point => Math.abs(Math.hypot(point.x, point.y) - .25) < .001));
  assert.deepEqual(zeroContours(() => 0), []);
});

test('the determinant resolves an ambiguous cell consistently', () => {
  const field = (x, y) => 3 * ((x + .5) * (y + .5) + (.5 - x) * (.5 - y)) - 1;
  const paths = zeroContours(field, 1);
  assert.equal(paths.length, 2);
  const [first, second] = paths;
  assert.deepEqual(first.points.map(p => [Math.sign(p.x), Math.sign(p.y)]), [[1, -1], [1, -1]]);
  assert.deepEqual(second.points.map(p => [Math.sign(p.x), Math.sign(p.y)]), [[-1, 1], [-1, 1]]);
});

test('the supported range generates finite, bounded vectors', () => {
  for (const value of [19, 12001, Infinity, NaN]) {
    assert.equal(plateContours(value, true), null);
    assert.equal(frequencySeal(value), null);
  }
  for (const hz of [20, 220, 440, 528, 880, 4000, 8000]) {
    const { shapes, contours } = plateContours(hz, true);
    assert.ok(contours > 0);
    assert.ok(shapes.flatMap(shape => shape.points).every(({ x, y }) => Math.abs(x) <= .5 && Math.abs(y) <= .5));
  }
});

const transferredPlate = {
  format: 'cymatica', version: 1, type: 'plate', hz: 528,
  plate: { materialKey: 'brass', boundary: 'clamped', width: .35, height: .26,
    thickness: .0022, driverX: .31, driverY: .67, quality: 12 }
};

test('an imported plate preserves its model and rectangular aspect ratio', () => {
  const recipe = readTransfer(JSON.stringify(transferredPlate));
  assert.deepEqual(recipe, transferredPlate);
  const result = plateContours(recipe.hz, true, recipe.plate);
  assert.ok(result.contours > 0);
  assert.notDeepEqual(result, plateContours(recipe.hz, true));
  const frame = result.shapes.at(-1).points;
  assert.equal(frame[1].x - frame[0].x, 1);
  assert.ok(Math.abs(frame[2].y - frame[1].y - .26 / .35) < 1e-12);
});

test('transfer validation rejects malformed files and invalid model settings', () => {
  for (const recipe of [
    { ...transferredPlate, hz: 0 },
    { ...transferredPlate, version: 2 },
    { ...transferredPlate, plate: { ...transferredPlate.plate, width: '0.35' } },
    { ...transferredPlate, plate: { ...transferredPlate.plate, materialKey: 'constructor' } },
    { ...transferredPlate, plate: { ...transferredPlate.plate, driverY: 2 } }
  ]) assert.throws(() => readTransfer(JSON.stringify(recipe)));
  assert.throws(() => readTransfer('{'));
  assert.throws(() => readTransfer(' '.repeat(2050)));
});
