import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORNER_LETTERS, EDGES, FACES, cornersOfTheBox, diagonalDerivations,
  faceDiagonals, spaceDiagonal, testRodFit, whichWayItPoints,
} from '../app/lesson-blocks/cuboid-diagonal/diagonal-math.js';
import { DIAGONAL_WORDS } from '../app/lesson-blocks/cuboid-diagonal/diagonal-words.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

function sameShape(a, b, path = '') {
  for (const [k, v] of Object.entries(a)) {
    const p = `${path}${k}`;
    assert.ok(k in b, `Telugish is missing "${p}"`);
    assert.equal(typeof b[k], typeof v, `"${p}" has same type`);
    if (Array.isArray(v)) assert.equal(b[k].length, v.length, `"${p}" has same array length`);
    else if (v && typeof v === 'object') sameShape(v, b[k], `${p}.`);
  }
}

test('cuboid geometry has 6 outward faces, 12 edges, and 8 corners', () => {
  const size = { l: 4, b: 3, h: 12 };
  const corners = cornersOfTheBox(size);
  assert.equal(FACES.length, 6);
  assert.equal(EDGES.length, 12);
  assert.equal(CORNER_LETTERS.length, 8);
  const middle = [2, 6, 1.5];
  for (const face of FACES) {
    const pts = face.corners.map((c) => corners[c]);
    const normal = whichWayItPoints(pts);
    const centre = [0, 1, 2].map((axis) => pts.reduce((s, p) => s + p[axis], 0) / 4);
    const dot = [0, 1, 2].reduce((s, axis) => s + normal[axis] * (centre[axis] - middle[axis]), 0);
    assert.ok(dot > 0, `${face.name} points outward`);
  }
});

test('2-stage Pythagoras computes exact base and space diagonals for 4×3×12 and 5×3×2', () => {
  const quad = spaceDiagonal({ l: 4, b: 3, h: 12 });
  assert.equal(quad.dBaseSquared, 25);
  assert.equal(quad.dBase, 5);
  assert.equal(quad.dSpaceSquared, 169);
  assert.equal(quad.dSpace, 13);

  const book = spaceDiagonal({ l: 5, b: 3, h: 2 });
  assert.equal(book.dBaseSquared, 34);
  assert.ok(near(book.dBase, Math.sqrt(34)));
  assert.equal(book.dSpaceSquared, 38);
  assert.ok(near(book.dSpace, Math.sqrt(38)));
});

test('faceDiagonals returns all three distinct face diagonals accurately', () => {
  const diags = Object.fromEntries(faceDiagonals({ l: 5, b: 3, h: 2 }).map((d) => [d.id, d]));
  assert.ok(near(diags.base.value, Math.hypot(5, 3)));
  assert.ok(near(diags.front.value, Math.hypot(5, 2)));
  assert.ok(near(diags.side.value, Math.hypot(3, 2)));
  const maxFace = Math.max(diags.base.value, diags.front.value, diags.side.value);
  assert.ok(spaceDiagonal({ l: 5, b: 3, h: 2 }).dSpace > maxFace, 'space diagonal is strictly longer than every face diagonal');
});

test('diagonalDerivations produces 4 Picture->Number->Symbol->Factor steps per stage', () => {
  const { baseSteps, spaceSteps } = diagonalDerivations({ l: 4, b: 3, h: 12 });
  assert.deepEqual(baseSteps.map((s) => s.id), ['picture', 'number', 'symbol', 'factor']);
  assert.deepEqual(spaceSteps.map((s) => s.id), ['picture', 'number', 'symbol', 'factor']);
  assert.equal(baseSteps[2].value, 5);
  assert.equal(spaceSteps[3].value, 13);
});

test('testRodFit accurately checks rodLength <= D', () => {
  const fitExact = testRodFit({ l: 4, b: 3, h: 12, rodLength: 13 });
  assert.equal(fitExact.fits, true);
  assert.ok(near(fitExact.excess, 0));

  const fitShort = testRodFit({ l: 4, b: 3, h: 12, rodLength: 12.5 });
  assert.equal(fitShort.fits, true);

  const fitLong = testRodFit({ l: 4, b: 3, h: 12, rodLength: 14.2 });
  assert.equal(fitLong.fits, false);
  assert.ok(near(fitLong.excess, 1.2));
});

test('DIAGONAL_WORDS has full English and Telugish parity', () => {
  sameShape(DIAGONAL_WORDS.en, DIAGONAL_WORDS.te);
  sameShape(DIAGONAL_WORDS.te, DIAGONAL_WORDS.en);
});
