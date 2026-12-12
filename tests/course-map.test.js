import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTheFlatMap, roadBetween, pointPartWayAlong, STOP_RADIUS, minutesForTheLevel } from '../app/learn/course-map/map-layout.js';

const chapters = [
  { id: 'c1', levels: ['a', 'b', 'c', 'd'].map((id) => ({ id })) },
  { id: 'c2', levels: ['e', 'f', 'g', 'h'].map((id) => ({ id })) },
  { id: 'c3', levels: ['i', 'j', 'k', 'l', 'm', 'n'].map((id) => ({ id })) },
];

test('the journey climbs: level 1 at the bottom, each level higher than the one before', () => {
  for (const width of [360, 800, 1400]) {
    const map = placeTheFlatMap(chapters, width);
    assert.equal(map.stops.length, 14);
    map.stops.forEach((s, i) => {
      if (i) assert.ok(s.y < map.stops[i - 1].y, `level ${i + 1} is above level ${i} at ${width}px`);
      assert.ok(s.x - STOP_RADIUS >= 0 && s.x + STOP_RADIUS <= map.width, `level ${i + 1} fits across at ${width}px`);
      assert.ok(s.y - STOP_RADIUS > map.soon.bottom && s.y + STOP_RADIUS <= map.height, `level ${i + 1} fits down at ${width}px`);
    });
  }
});

test('every stop sits inside its own chapter\'s region, and stops never overlap', () => {
  const map = placeTheFlatMap(chapters, 800);
  for (const s of map.stops) {
    const r = map.regions[s.chapter];
    assert.ok(s.y > r.top + 120 && s.y < r.bottom, `${s.id} is inside region ${r.id}, below its banner`);
  }
  for (const [i, a] of map.stops.entries()) {
    for (const b of map.stops.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > STOP_RADIUS * 3, `${a.id} and ${b.id} are well apart`);
  }
  assert.ok(map.regions[0].bottom === map.height && map.regions.every((r, i) => !i || r.bottom === map.regions[i - 1].top), 'chapter 1 reaches the bottom edge, each chapter right above the last');
  assert.ok(map.regions[2].top >= map.soon.bottom, 'the newest chapter is under the coming-soon island');
});

test('the road joins stops exactly, and the rover can drive along it', () => {
  const a = { x: 100, y: 500 };
  const b = { x: 300, y: 330 };
  assert.match(roadBetween(a, b), /^M100 500 C.* 300 330$/);
  assert.deepEqual(pointPartWayAlong(a, b, 0), a);
  assert.deepEqual(pointPartWayAlong(a, b, 1), b);
  const mid = pointPartWayAlong(a, b, 0.5);
  assert.ok(mid.y < a.y && mid.y > b.y);
});

test('a level\'s length: rover levels are fixed, lessons go by their words', () => {
  assert.equal(minutesForTheLevel({ level: 'rover' }), 6);
  assert.equal(minutesForTheLevel({ body: 'word '.repeat(10) }), 4);
  assert.ok(minutesForTheLevel({ body: 'word '.repeat(1100) }) > 10);
});

test('3D map: one city per chapter beside the highway, pads in order on its loop', async () => {
  const { placeTheWorld, GAP_BESIDE_THE_HIGHWAY } = await import('../app/learn/course-map/map-layout.js');
  const chapters = [
    { id: 'a', levels: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'a4' }] },
    { id: 'b', levels: [{ id: 'b1' }, { id: 'b2' }] },
    { id: 'c', levels: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }, { id: 'c4' }, { id: 'c5' }, { id: 'c6' }] },
  ];
  const w = placeTheWorld(chapters);
  assert.deepEqual(w.pads.map((p) => p.chapter), [0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2]);
  assert.equal(w.cities.length, 3);
  // cities alternate sides, and the highway (z = 0) passes clear of every platform
  w.cities.forEach((c, i) => {
    assert.equal(c.side, i % 2 ? 1 : -1);
    assert.ok(Math.abs(c.cz) - c.halfD >= GAP_BESIDE_THE_HIGHWAY - 1e-9, `city ${i} stands beside the road`);
  });
  // every pad stands on its own city's platform, on the half of the loop away from the highway
  for (const p of w.pads) {
    const c = w.cities[p.chapter];
    assert.ok(Math.abs(p.x - c.cx) < c.halfW && Math.abs(p.z - c.cz) < c.halfD, `${p.id} is on city ${p.chapter}`);
    assert.ok(c.side < 0 ? p.z <= c.cz + 0.01 : p.z >= c.cz - 0.01, `${p.id} faces away from the highway`);
  }
  // pads come in course order along the route, never doubling back
  const along = (p) => {
    let best = 0;
    let bestD = Infinity;
    let acc = 0;
    w.route.forEach((q, i) => {
      if (i) acc += Math.hypot(q[0] - w.route[i - 1][0], q[1] - w.route[i - 1][1]);
      const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2;
      if (d < bestD) (bestD = d), (best = acc);
    });
    assert.ok(bestD < 0.5, `the route passes through ${p.id}`);
    return best;
  };
  for (let i = 1; i < w.pads.length; i++) assert.ok(along(w.pads[i]) > along(w.pads[i - 1]), `${w.pads[i].id} after ${w.pads[i - 1].id}`);
  for (const p of w.pads) assert.ok(p.x > w.bounds.x0 && p.x < w.bounds.x1 && p.z > w.bounds.z0 && p.z < w.bounds.z1);
});
