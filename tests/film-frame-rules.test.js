// The film frame checker's rules (app/developer-tools/film-frame-rules.js) decide what counts as a
// mistake in a frame; if they are wrong, ?film-check stays quiet about real mistakes or cries wolf.
// Each case below is one of the real mistakes found by hand in "What is an instance", in plain boxes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cutByTheEdge, spillOutOf, boxTheWordsSitOn, pointsAcross, groupIntoStretches, theCameraIsMoving, bigEnoughToRead } from '../app/developer-tools/film-frame-rules.js';

const picture = { left: 0, top: 0, right: 960, bottom: 540 };

test('words running off the picture are cut by the edge; words inside or fully outside are not', () => {
  assert.equal(cutByTheEdge({ left: 900, top: 40, right: 1010, bottom: 66 }, picture), true);   // "ServiceNow's comp…"
  assert.equal(cutByTheEdge({ left: 600, top: 40, right: 900, bottom: 66 }, picture), false);
  assert.equal(cutByTheEdge({ left: 1200, top: 40, right: 1400, bottom: 66 }, picture), false);  // another place in the world
  assert.equal(cutByTheEdge({ left: 100, top: 40, right: 960.5, bottom: 66 }, picture), false);  // a rounding pixel
});

test('words wider than the sign they sit on spill out of it', () => {
  const sign = { left: 100, top: 0, right: 940, bottom: 116 };
  assert.equal(spillOutOf({ left: 92, top: 60, right: 948, bottom: 80 }, sign), true);           // the customers line
  assert.equal(spillOutOf({ left: 200, top: 20, right: 840, bottom: 50 }, sign), false);
  assert.equal(spillOutOf({ left: 200, top: 20, right: 840, bottom: 50 }, null), false);         // words on nothing
});

test('the box the words sit on is the smallest one under their middle', () => {
  const page = { left: 0, top: 0, right: 500, bottom: 300 };
  const card = { left: 40, top: 40, right: 200, bottom: 90 };
  assert.deepEqual(boxTheWordsSitOn({ left: 60, top: 55, right: 180, bottom: 70 }, [page, card]), card);
  assert.deepEqual(boxTheWordsSitOn({ left: 260, top: 155, right: 380, bottom: 170 }, [page, card]), page);
});

test('points across the words stay inside them, along their middle', () => {
  const words = { left: 100, top: 10, right: 200, bottom: 30 };
  const points = pointsAcross(words);
  assert.equal(points.length, 5);
  assert.ok(points.every(({ x, y }) => x > 100 && x < 200 && y === 20));
});

test('a moving camera is told apart from one holding still', () => {
  assert.equal(theCameraIsMoving({ x: 10, y: 20, z: 1 }, { x: 10, y: 20, z: 1 }), false);
  assert.equal(theCameraIsMoving({ x: 10, y: 20, z: 1 }, { x: 60, y: 20, z: 1 }), true);
  assert.equal(theCameraIsMoving({ x: 10, y: 20, z: 1 }, { x: 10, y: 20, z: 1.2 }), true);
});

test('far-away words too small to read are skipped', () => {
  assert.equal(bigEnoughToRead({ left: 0, top: 0, right: 40, bottom: 3 }), false);
  assert.equal(bigEnoughToRead({ left: 0, top: 0, right: 40, bottom: 12 }), true);
});

test('the same mistake frame after frame becomes one stretch; a gap starts a new one', () => {
  const at = (time) => ({ at: time, kind: 'covered', words: 'Amazon’s computers', piece: 'amazon-sign' });
  const stretches = groupIntoStretches([at(61.25), at(61.5), at(61.75), at(64), at(64.25)], 0.25);
  assert.deepEqual(stretches.map(({ from, to }) => [from, to]), [[61.25, 61.75], [64, 64.25]]);
});
