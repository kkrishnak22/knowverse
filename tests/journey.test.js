import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutJourney, roadSegment, pointOnSegment, STOP_R, minutesFor } from '../js/kit/journey/layout.js';

const chapters = [
  { id: 'c1', levels: ['a', 'b', 'c', 'd'].map((id) => ({ id })) },
  { id: 'c2', levels: ['e', 'f', 'g', 'h'].map((id) => ({ id })) },
  { id: 'c3', levels: ['i', 'j', 'k', 'l', 'm', 'n'].map((id) => ({ id })) },
];

test('the journey climbs: level 1 at the bottom, each level higher than the one before', () => {
  for (const width of [360, 800, 1400]) {
    const map = layoutJourney(chapters, width);
    assert.equal(map.stops.length, 14);
    map.stops.forEach((s, i) => {
      if (i) assert.ok(s.y < map.stops[i - 1].y, `level ${i + 1} is above level ${i} at ${width}px`);
      assert.ok(s.x - STOP_R >= 0 && s.x + STOP_R <= map.width, `level ${i + 1} fits across at ${width}px`);
      assert.ok(s.y - STOP_R > map.soon.bottom && s.y + STOP_R <= map.height, `level ${i + 1} fits down at ${width}px`);
    });
  }
});

test('every stop sits inside its own chapter\'s region, and stops never overlap', () => {
  const map = layoutJourney(chapters, 800);
  for (const s of map.stops) {
    const r = map.regions[s.chapter];
    assert.ok(s.y > r.top + 120 && s.y < r.bottom, `${s.id} is inside region ${r.id}, below its banner`);
  }
  for (const [i, a] of map.stops.entries()) {
    for (const b of map.stops.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > STOP_R * 3, `${a.id} and ${b.id} are well apart`);
  }
  assert.ok(map.regions[0].bottom === map.height && map.regions.every((r, i) => !i || r.bottom === map.regions[i - 1].top), 'chapter 1 reaches the bottom edge, each chapter right above the last');
  assert.ok(map.regions[2].top >= map.soon.bottom, 'the newest chapter is under the coming-soon island');
});

test('the road joins stops exactly, and the rover can drive along it', () => {
  const a = { x: 100, y: 500 };
  const b = { x: 300, y: 330 };
  assert.match(roadSegment(a, b), /^M100 500 C.* 300 330$/);
  assert.deepEqual(pointOnSegment(a, b, 0), a);
  assert.deepEqual(pointOnSegment(a, b, 1), b);
  const mid = pointOnSegment(a, b, 0.5);
  assert.ok(mid.y < a.y && mid.y > b.y);
});

test('a level\'s length: rover levels are fixed, lessons go by their words', () => {
  assert.equal(minutesFor({ level: 'rover' }), 6);
  assert.equal(minutesFor({ body: 'word '.repeat(10) }), 4);
  assert.ok(minutesFor({ body: 'word '.repeat(1100) }) > 10);
});

test('3D map: pads in order along the road, chapters apart, inside the bounds', async () => {
  const { worldLayout, PAD_STEP, ZONE_GAP } = await import('../js/kit/journey/layout.js');
  const chapters = [
    { id: 'a', levels: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }] },
    { id: 'b', levels: [{ id: 'b1' }, { id: 'b2' }] },
  ];
  const w = worldLayout(chapters);
  assert.deepEqual(w.pads.map((p) => p.id), ['a1', 'a2', 'a3', 'b1', 'b2']);
  assert.deepEqual(w.pads.map((p) => p.chapter), [0, 0, 0, 1, 1]);
  for (let i = 1; i < w.pads.length; i++) assert.ok(w.pads[i].x > w.pads[i - 1].x, 'the road runs one way');
  assert.equal(w.pads[3].x - w.pads[2].x, PAD_STEP + ZONE_GAP, 'a gap between chapters');
  assert.equal(w.zones.length, 2);
  assert.ok(w.zones[0].x1 <= w.zones[1].x0, 'chapter zones do not overlap');
  for (const p of w.pads) assert.ok(p.x > w.bounds.x0 && p.x < w.bounds.x1 && p.z > w.bounds.z0 && p.z < w.bounds.z1);
});
