const test = require('node:test');
const assert = require('node:assert/strict');
const geometry = require('../dist/sections.js');

test('a trimmed one-inch circle intersects a line on its true rim', () => {
  const circle = { type: 'circle', c: { x: 0, y: 0 }, r: 96 };
  const shape = geometry.piece(geometry.arc(circle), .71, 1.27, circle);
  const arc = geometry.arc(shape);
  const crossing = geometry.crossings(arc, { a: { x: -200, y: 17 }, b: { x: 200, y: 17 } });
  assert.equal(crossing.length, 1);
  assert.ok(Math.abs(crossing[0].x - Math.sqrt(96 ** 2 - 17 ** 2)) < 1e-10);
  assert.ok(geometry.nearest(arc, crossing[0]).distance < 1e-10);
  assert.ok(geometry.extrema(arc).some(p => Math.abs(p.x - 96) < 1e-10));
});

test('PDF arc subdivision preserves endpoints and stays within one micron for a one-inch circle', () => {
  const edge = geometry.arc({ type: 'circle', c: { x: 0, y: 0 }, r: 96 });
  let start = geometry.at(edge, 0);
  for (const [a, b, end] of geometry.cubics(edge)) {
    for (let i = 1; i < 16; i++) {
      const t = i / 16, q = 1 - t;
      const coordinate = axis => q ** 3 * start[axis] + 3 * q ** 2 * t * a[axis] + 3 * q * t ** 2 * b[axis] + t ** 3 * end[axis];
      assert.ok(Math.abs(Math.hypot(coordinate('x'), coordinate('y')) - 96) * 25.4 / 96 < .001);
    }
    start = end;
  }
  assert.ok(Math.hypot(start.x - 96, start.y) < 1e-10);
});

test('a lens face retains both exterior-independent, analytic boundary arcs', () => {
  const left = { type: 'circle', c: { x: -48, y: 0 }, r: 96 };
  const right = { ...left, c: { x: 48, y: 0 } };
  const face = geometry.boundedFace([geometry.arc(left),geometry.arc(right)],{x:0,y:0});
  assert.equal(face.length,2);
  for (const { edge,a,b } of face) {
    assert.ok(Math.abs(Math.abs(b-a)-1/3)<1e-10);
    assert.equal(geometry.piece(edge,a,b,left).r,96);
  }
});

test('preflight separates physical gaps, partial overlaps, and self-crossings', () => {
  const a = { x:0,y:0 }, b = { x:10,y:10 }, c = { x:0,y:10 }, d = { x:10,y:0 };
  const findings = geometry.cutFindings([[{a,b},{a:b,b:c},{a:c,b:d}], [
    {a:{x:20,y:10},b:{x:30,y:10}}, {a:{x:28,y:10},b:{x:40,y:10}}]]);
  assert.equal(findings.selfCrossings.length,1);
  assert.equal(findings.overlaps.length,1);
  const gaps = geometry.nearGaps([a,{x:.2,y:0},b],.4);
  assert.equal(gaps.length,1);
  assert.equal(gaps[0].size,.2);
});

test('join walks reversed open chains and closes loops without duplicating endpoints', () => {
  const a={x:0,y:0}, b={x:3,y:0}, c={x:3,y:4}, d={x:0,y:4};
  assert.deepEqual(geometry.joinPaths([[a,b],[c,b],[c,d]]), {points:[a,b,c,d],closed:false});
  assert.deepEqual(geometry.joinPaths([[a,b],[c,b],[d,c],[d,a]]), {points:[a,b,c,d],closed:true});
  assert.equal(geometry.joinPaths([[a,b],[b,c],[b,d]]), null);
});
