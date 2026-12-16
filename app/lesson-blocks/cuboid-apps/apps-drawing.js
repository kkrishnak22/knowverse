// SVG 3D-projected visualizers for all 4 scenarios in kv-cuboid-apps:
// Paint a Room, Open Tank, Brick Packing, and Net Variety Explorer.

import { makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { formatNum } from './apps-math.js';
import { cornersOfTheBox, netEdges, netFacesAt, whichWayItPoints } from './apps-nets.js';
import {
  avg, boxCorners, drawDimensionTag, drawEdgeLines, makePlacer, projectedBoxFaces, pts, turnTowardsTheViewer,
} from './apps-projection.js';

const MAX_DRAWN_BRICKS = 96;

/** Scenario 1: Painted room walls + optional ceiling + door/window cutout patch. */
export function drawPaintRoom(area, { l, b, h, includeCeiling, cutoutsArea }, view) {
  const corners = boxCorners(0, 0, 0, l, h, b);
  const placeIt = makePlacer(Object.values(corners), view);
  const faces = projectedBoxFaces([0, 0, 0, l, h, b], view, placeIt);

  const faceEls = faces.map((face) => {
    const isFloor = face.id === 'bottom';
    const isCeiling = face.id === 'top';
    const skipped = isFloor || (isCeiling && !includeCeiling);
    return makeDrawingPiece('polygon', {
      points: pts(face.places),
      class: `kva-face kva-${face.twins} ${face.isBehind ? 'is-behind' : ''} ${skipped ? 'is-skipped' : 'is-painted'}`,
    });
  });

  const cutoutEl = [];
  if (cutoutsArea > 0) {
    const share = Math.min(0.6, Math.max(0.14, cutoutsArea / Math.max(1, 2 * h * (l + b))));
    const w = l * Math.sqrt(share);
    const ch = h * 0.72;
    const x0 = (l - w) / 2;
    const patch = [[x0, 0, b], [x0 + w, 0, b], [x0 + w, ch, b], [x0, ch, b]].map(placeIt);
    cutoutEl.push(makeDrawingPiece('polygon', { points: pts(patch), class: 'kva-cutout' }));
  }

  showInside(area,
    faceEls,
    drawEdgeLines(corners, placeIt, 'kva-edge'),
    cutoutEl,
    drawDimensionTag(corners.A, corners.B, `l = ${l} m`, placeIt),
    drawDimensionTag(corners.B, corners.F, `b = ${b} m`, placeIt),
    drawDimensionTag(corners.F, corners.G, `h = ${h} m`, placeIt),
  );
}

/** Scenario 2: Open-top tank with translucent 5-face shell and partial water block. */
export function drawOpenTank(area, { l, b, h, fillHeight }, view) {
  const tankCorners = boxCorners(0, 0, 0, l, h, b);
  const placeIt = makePlacer(Object.values(tankCorners), view);
  const tankFaces = projectedBoxFaces([0, 0, 0, l, h, b], view, placeIt).filter((f) => f.id !== 'top');
  const clampedFill = Math.max(0, Math.min(h, fillHeight));

  const waterFaces = clampedFill > 0.02
    ? projectedBoxFaces([0.03, 0.02, 0.03, l - 0.03, clampedFill, b - 0.03], view, placeIt).map((f) =>
      makeDrawingPiece('polygon', { points: pts(f.places), class: `kva-water ${f.id === 'top' ? 'is-surface' : ''}` }))
    : [];

  const backWalls = tankFaces.filter((f) => f.isBehind).map((f) =>
    makeDrawingPiece('polygon', { points: pts(f.places), class: `kva-face kva-${f.twins} is-behind` }));
  const frontWalls = tankFaces.filter((f) => !f.isBehind).map((f) =>
    makeDrawingPiece('polygon', { points: pts(f.places), class: `kva-face kva-${f.twins} is-glass` }));

  showInside(area,
    backWalls,
    waterFaces,
    frontWalls,
    drawEdgeLines(tankCorners, placeIt, 'kva-edge'),
    drawDimensionTag(tankCorners.A, tankCorners.B, `l = ${l} m`, placeIt),
    drawDimensionTag(tankCorners.B, tankCorners.F, `b = ${b} m`, placeIt),
    drawDimensionTag(tankCorners.F, tankCorners.G, `h = ${h} m`, placeIt),
  );
}

function drawSingleBrick(bounds, view, placeIt) {
  const faces = projectedBoxFaces(bounds, view, placeIt).filter((f) => !f.isBehind);
  return faces.map((f) => makeDrawingPiece('polygon', {
    points: pts(f.places),
    class: `kva-brick kva-${f.twins}`,
  }));
}

/** Scenario 3: Outer crate wireframe and axis-aligned packed bricks inside. */
export function drawBrickPacking(area, { crate, chosen }, view) {
  const { L, B, H } = crate;
  const [dx, dy, dz] = chosen.dims;
  const [nx, ny, nz] = chosen.counts;
  const crateCorners = boxCorners(0, 0, 0, L, H, B);
  const placeIt = makePlacer(Object.values(crateCorners), view);

  const bricks = [];
  if (chosen.packedCount > 0 && chosen.packedCount <= MAX_DRAWN_BRICKS) {
    const items = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < nz; iy++) {
        for (let iz = 0; iz < ny; iz++) {
          const cx = (ix + 0.5) * dx;
          const cy = (iy + 0.5) * dz;
          const cz = (iz + 0.5) * dy;
          const [, , nearness] = turnTowardsTheViewer([cx - L / 2, cy - H / 2, cz - B / 2], view);
          items.push({ bounds: [ix * dx, iy * dz, iz * dy, (ix + 1) * dx, (iy + 1) * dz, (iz + 1) * dy], nearness });
        }
      }
    }
    items.sort((a, b) => a.nearness - b.nearness);
    for (const item of items) bricks.push(...drawSingleBrick(item.bounds, view, placeIt));
  } else if (chosen.packedCount > MAX_DRAWN_BRICKS) {
    bricks.push(...drawSingleBrick([0, 0, 0, nx * dx, nz * dz, ny * dy], view, placeIt));
  }

  showInside(area,
    drawEdgeLines(crateCorners, placeIt, 'kva-crate-edge'),
    bricks,
    drawDimensionTag(crateCorners.A, crateCorners.B, `L = ${L}`, placeIt),
    drawDimensionTag(crateCorners.B, crateCorners.F, `B = ${B}`, placeIt),
    drawDimensionTag(crateCorners.F, crateCorners.G, `H = ${H}`, placeIt),
  );
}

/** Scenario 4: Selectable 7-cut net unfolding from 3D box (opened=0) to flat net (opened=1). */
export function drawNetScene(area, { size, netId, opened }, view) {
  const isClosed = opened === 0;
  const rawFaces = netFacesAt(netId, size, opened);
  const placeIt = makePlacer(rawFaces.flatMap((f) => f.points), view, 34);
  const faces = rawFaces.map((face) => {
    const pointing = turnTowardsTheViewer(whichWayItPoints(face.points), view);
    return { ...face, places: face.points.map(placeIt), isBehind: isClosed && pointing[2] <= 0 };
  }).sort((a, b) => avg(a.places, 'nearness') - avg(b.places, 'nearness'));

  const faceEls = faces.map((face) => {
    const centre = { x: avg(face.places, 'x'), y: avg(face.places, 'y') };
    return [
      makeDrawingPiece('polygon', { points: pts(face.places), class: `kva-face kva-${face.twins} ${face.isBehind ? 'is-behind' : ''} is-net` }),
      makeDrawingPiece('text', { x: centre.x, y: centre.y, class: 'kva-face-label' }, `${face.name} (${formatNum(face.area)})`),
    ];
  });

  const edgeEls = [];
  if (isClosed) {
    const corners = cornersOfTheBox(size);
    const placeOf = Object.fromEntries(Object.entries(corners).map(([k, pt]) => [k, placeIt(pt)]));
    const behindFaces = new Set(faces.filter((f) => f.isBehind).map((f) => f.id));
    for (const edge of netEdges(netId).edges) {
      const [from, to] = edge.ends.map((c) => placeOf[c]);
      const behind = edge.faces.every((id) => behindFaces.has(id));
      edgeEls.push(makeDrawingPiece('line', {
        x1: from.x, y1: from.y, x2: to.x, y2: to.y,
        class: `kva-net-edge ${edge.isACut ? 'is-cut' : 'is-fold'} ${behind ? 'is-behind' : ''}`,
      }));
    }
  }

  showInside(area, faceEls, edgeEls);
}
