import test from 'node:test';
import assert from 'node:assert/strict';
import { brickPackingMath, openTankMath, paintRoomMath } from '../app/lesson-blocks/cuboid-apps/apps-math.js';
import {
  FACES, NET_TYPES, cornersOfTheBox, netEdges, netFacesAt, netTotalArea, whichWayItPoints,
} from '../app/lesson-blocks/cuboid-apps/apps-nets.js';
import { APPS_WORDS } from '../app/lesson-blocks/cuboid-apps/apps-words.js';

const near = (a, b) => Math.abs(a - b) < 1e-7;

function sameShape(a, b, path = '') {
  for (const [k, v] of Object.entries(a)) {
    const p = `${path}${k}`;
    assert.ok(k in b, `Telugish is missing "${p}"`);
    assert.equal(typeof b[k], typeof v, `"${p}" has same type`);
    if (Array.isArray(v)) assert.equal(b[k].length, v.length, `"${p}" has same array length`);
    else if (v && typeof v === 'object') sameShape(v, b[k], `${p}.`);
  }
}

function polygonAreaXY(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function boundsXY(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

function interiorsOverlapXY(polyA, polyB) {
  const a = boundsXY(polyA);
  const b = boundsXY(polyB);
  const eps = 1e-6;
  return a.maxX > b.minX + eps && b.maxX > a.minX + eps && a.maxY > b.minY + eps && b.maxY > a.minY + eps;
}

test('Scenario 1: paintRoomMath computes 4 walls, optional ceiling, cutouts, and cost', () => {
  const withCeiling = paintRoomMath({ l: 5, b: 4, h: 3, includeCeiling: true, cutoutsArea: 4, ratePerSqm: 25 });
  assert.equal(withCeiling.wallsArea, 54);
  assert.equal(withCeiling.ceilingArea, 20);
  assert.equal(withCeiling.grossArea, 74);
  assert.equal(withCeiling.netArea, 70);
  assert.equal(withCeiling.totalCost, 1750);
  assert.equal(withCeiling.steps.length, 4);

  const wallsOnly = paintRoomMath({ l: 5, b: 4, h: 3, includeCeiling: false, cutoutsArea: 4, ratePerSqm: 25 });
  assert.equal(wallsOnly.ceilingArea, 0);
  assert.equal(wallsOnly.netArea, 50);
  assert.equal(wallsOnly.totalCost, 1250);
});

test('Scenario 2: openTankMath computes 5-face area and water Litres (1 m³ = 1000 L)', () => {
  const tank = openTankMath({ l: 6, b: 4, h: 3, fillHeight: 1.5 });
  assert.equal(tank.baseArea, 24);
  assert.equal(tank.wallsArea, 60);
  assert.equal(tank.surfaceArea, 84);
  assert.equal(tank.fullVolumeM3, 72);
  assert.equal(tank.fullLitres, 72000);
  assert.equal(tank.fillVolumeM3, 36);
  assert.equal(tank.fillLitres, 36000);
  assert.equal(tank.fillPercent, 50);
  assert.equal(tank.steps.length, 4);
});

test('Scenario 3: brickPackingMath compares axis-aligned orientation fits vs naive volume ratio', () => {
  const pack = brickPackingMath({ crate: { L: 10, B: 7, H: 5 }, brick: { l: 4, b: 3, h: 2 }, orientationIndex: 0 });
  assert.equal(pack.orientations.length, 6);
  // [4,3,2] inside [10,7,5] => 2 * 2 * 2 = 8
  assert.equal(pack.chosen.packedCount, 8);
  // Naive volume ratio = floor(350 / 24) = 14
  assert.equal(pack.naiveVolumeRatio, 14);
  assert.ok(pack.bestOrientation.packedCount >= pack.chosen.packedCount);
  assert.ok(pack.bestOrientation.packedCount <= pack.naiveVolumeRatio);
  for (const ori of pack.orientations) {
    assert.ok(ori.packedCount <= pack.naiveVolumeRatio, 'whole-brick count never exceeds naive volume ratio');
  }
  assert.equal(pack.steps.length, 4);
});

test('Scenario 4: all 4 nets have 7 cut edges and 5 fold edges', () => {
  assert.equal(NET_TYPES.length, 4);
  for (const net of NET_TYPES) {
    const { cuts, folds, edges } = netEdges(net.id);
    assert.equal(edges.length, 12);
    assert.equal(cuts.length, 7, `${net.id} has 7 cuts`);
    assert.equal(folds.length, 5, `${net.id} has 5 folds`);
  }
});

test('Scenario 4: all 4 nets match closed cuboid at opened=0 and unfold flat with zero overlap at opened=1 across non-cube sizes', () => {
  const sizes = [
    { l: 5, b: 3, h: 2 },
    { l: 8, b: 1, h: 4 },
    { l: 3, b: 7, h: 5 },
  ];

  for (const size of sizes) {
    const corners = cornersOfTheBox(size);
    const middle = [size.l / 2, size.h / 2, size.b / 2];
    const expectedTSA = 2 * (size.l * size.b + size.b * size.h + size.h * size.l);

    for (const net of NET_TYPES) {
      // 1. Verify opened = 0 matches closed [0..l] × [0..h] × [0..b] cuboid faces/corners & outward normals
      const closed = netFacesAt(net.id, size, 0);
      assert.equal(closed.length, 6);
      for (let f = 0; f < FACES.length; f++) {
        const face = closed[f];
        const expectedCorners = FACES[f].corners.map((c) => corners[c]);
        face.points.forEach((pt, idx) => {
          [0, 1, 2].forEach((axis) => assert.ok(near(pt[axis], expectedCorners[idx][axis]), `${net.id} opened=0 ${face.id} corner ${idx}`));
        });
        const normal = whichWayItPoints(face.points);
        const centre = [0, 1, 2].map((axis) => face.points.reduce((s, p) => s + p[axis], 0) / 4);
        const outward = [0, 1, 2].reduce((s, axis) => s + normal[axis] * (centre[axis] - middle[axis]), 0);
        assert.ok(outward > 0, `${net.id} opened=0 ${face.id} points outward`);
      }

      // 2. Verify opened = 1 lies flat in z = 0, zero pairwise interior overlap, exact area === 2(lb+bh+hl)
      const open = netFacesAt(net.id, size, 1);
      let areaSum = 0;
      for (const face of open) {
        for (const pt of face.points) {
          assert.ok(near(pt[2], 0), `${net.id} (${size.l}x${size.b}x${size.h}) ${face.id} lies in z=0`);
        }
        const polyArea = polygonAreaXY(face.points);
        assert.ok(near(polyArea, face.area), `${net.id} ${face.id} preserves exact face area`);
        areaSum += polyArea;
      }
      assert.ok(near(areaSum, expectedTSA), `${net.id} total polygon area === 2(lb+bh+hl)`);
      assert.equal(netTotalArea(size, net.id), expectedTSA);

      for (let i = 0; i < open.length; i++) {
        for (let j = i + 1; j < open.length; j++) {
          assert.equal(
            interiorsOverlapXY(open[i].points, open[j].points),
            false,
            `${net.id} (${size.l}x${size.b}x${size.h}) ${open[i].id} and ${open[j].id} must not overlap`,
          );
        }
      }
    }
  }
});

test('APPS_WORDS has full English and Telugish parity', () => {
  sameShape(APPS_WORDS.en, APPS_WORDS.te);
  sameShape(APPS_WORDS.te, APPS_WORDS.en);
});
