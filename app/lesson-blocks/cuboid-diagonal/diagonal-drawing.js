// SVG 3D-projected cuboid renderer for kv-cuboid-diagonal: translucent / x-ray walls,
// Stage 1 base triangle ABF, Stage 2 vertical triangle AFG, face diagonals, and rod tester.

import { makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { CORNER_LETTERS, EDGES, FACES, cornersOfTheBox, formatNumber, spaceDiagonal, testRodFit, whichWayItPoints } from './diagonal-math.js';

export const PICTURE_WIDTH = 560;
export const PICTURE_HEIGHT = 440;
const SPACE_AROUND = 44;

function turnTowardsTheViewer([x, y, z], { turn, tilt }) {
  const sx = x * Math.cos(turn) + z * Math.sin(turn);
  const sy = y;
  const sz = -x * Math.sin(turn) + z * Math.cos(turn);
  return [sx, sy * Math.cos(tilt) - sz * Math.sin(tilt), sy * Math.sin(tilt) + sz * Math.cos(tilt)];
}

function makeAPlacer(points, view) {
  const middle = [0, 1, 2].map((axis) => {
    const vals = points.map((p) => p[axis]);
    return (Math.min(...vals) + Math.max(...vals)) / 2;
  });
  const reach = Math.max(...points.map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]))) || 1;
  const zoom = (Math.min(PICTURE_WIDTH, PICTURE_HEIGHT) / 2 - SPACE_AROUND) / reach;
  return (point) => {
    const [x, y, nearness] = turnTowardsTheViewer([point[0] - middle[0], point[1] - middle[1], point[2] - middle[2]], view);
    return { x: PICTURE_WIDTH / 2 + x * zoom, y: PICTURE_HEIGHT / 2 - y * zoom, nearness };
  };
}

const avg = (items, key) => items.reduce((s, item) => s + item[key], 0) / items.length;
const pts = (places) => places.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

function justOutside(place, centre, distance = 15) {
  const away = Math.hypot(place.x - centre.x, place.y - centre.y) || 1;
  return { x: place.x + ((place.x - centre.x) / away) * distance, y: place.y + ((place.y - centre.y) / away) * distance };
}

function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function unitStep(from, to, stepLen) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1;
  const scale = Math.min(stepLen / len, 0.32);
  return [(to[0] - from[0]) * scale, (to[1] - from[1]) * scale, (to[2] - from[2]) * scale];
}

function drawRightAngleMarker(corner, leg1End, leg2End, size, placeIt, cls) {
  const u = unitStep(corner, leg1End, size);
  const v = unitStep(corner, leg2End, size);
  const p1 = placeIt([corner[0] + u[0], corner[1] + u[1], corner[2] + u[2]]);
  const p2 = placeIt([corner[0] + u[0] + v[0], corner[1] + u[1] + v[1], corner[2] + u[2] + v[2]]);
  const p3 = placeIt([corner[0] + v[0], corner[1] + v[1], corner[2] + v[2]]);
  return makeDrawingPiece('polyline', { points: pts([p1, p2, p3]), class: `kvd-right-angle ${cls}` });
}

function drawLineWithTag(p1, p2, cls, label, placeIt, offset = 13) {
  const s1 = placeIt(p1);
  const s2 = placeIt(p2);
  const mid = { x: (s1.x + s2.x) / 2, y: (s1.y + s2.y) / 2 };
  const dx = s2.x - s1.x;
  const dy = s2.y - s1.y;
  const len = Math.hypot(dx, dy) || 1;
  const tx = mid.x - (dy / len) * offset;
  const ty = mid.y + (dx / len) * offset;
  return [
    makeDrawingPiece('line', { x1: s1.x, y1: s1.y, x2: s2.x, y2: s2.y, class: cls }),
    label && makeDrawingPiece('text', { x: tx, y: ty, class: 'kvd-measure-label' }, label),
  ];
}

function drawTriangles(state, corners, placeIt) {
  const { size, stage } = state;
  const { dBase, dSpace } = spaceDiagonal(size);
  const pieces = [];
  const markerSize = Math.min(size.l, size.b, size.h) * 0.24;

  if (stage === 'base' || stage === 'space') {
    const tri = ['A', 'B', 'F'].map((c) => placeIt(corners[c]));
    const isPrimary = stage === 'base';
    pieces.push(makeDrawingPiece('polygon', { points: pts(tri), class: `kvd-tri-base ${isPrimary ? 'is-primary' : 'is-faint'}` }));
    if (isPrimary) {
      pieces.push(drawRightAngleMarker(corners.B, corners.A, corners.F, markerSize, placeIt, 'is-base'));
      pieces.push(...drawLineWithTag(corners.A, corners.B, 'kvd-leg is-l', `l = ${size.l}`, placeIt, 14));
      pieces.push(...drawLineWithTag(corners.B, corners.F, 'kvd-leg is-b', `b = ${size.b}`, placeIt, 14));
    }
    pieces.push(...drawLineWithTag(corners.A, corners.F, `kvd-diag-base ${isPrimary ? 'is-active' : ''}`, `d_base = ${formatNumber(dBase)}`, placeIt, -12));
  }

  if (stage === 'space') {
    const tri = ['A', 'F', 'G'].map((c) => placeIt(corners[c]));
    pieces.push(makeDrawingPiece('polygon', { points: pts(tri), class: 'kvd-tri-space' }));
    pieces.push(drawRightAngleMarker(corners.F, corners.A, corners.G, markerSize, placeIt, 'is-space'));
    pieces.push(...drawLineWithTag(corners.F, corners.G, 'kvd-leg is-h', `h = ${size.h}`, placeIt, 16));
    pieces.push(...drawLineWithTag(corners.A, corners.G, 'kvd-diag-space is-active', `D = ${formatNumber(dSpace)}`, placeIt, -14));
  }
  return pieces;
}

function drawExploreOverlay(state, corners, placeIt) {
  const pieces = [];
  const { showFaces, showSpace, rodLength, size } = state;
  if (showFaces.base) pieces.push(...drawLineWithTag(corners.A, corners.F, 'kvd-face-diag is-base', 'AF', placeIt, 12));
  if (showFaces.front) pieces.push(...drawLineWithTag(corners.A, corners.C, 'kvd-face-diag is-front', 'AC', placeIt, -12));
  if (showFaces.side) pieces.push(...drawLineWithTag(corners.A, corners.H, 'kvd-face-diag is-side', 'AH', placeIt, -12));
  if (showSpace) pieces.push(...drawLineWithTag(corners.A, corners.G, 'kvd-diag-space is-faint', '', placeIt, 0));

  const fit = testRodFit({ ...size, rodLength });
  const endInside = lerp3(corners.A, corners.G, Math.min(fit.ratio, 1));
  const pStart = placeIt(corners.A);
  const pEndIn = placeIt(endInside);
  pieces.push(makeDrawingPiece('line', {
    x1: pStart.x, y1: pStart.y, x2: pEndIn.x, y2: pEndIn.y,
    class: `kvd-rod ${fit.fits ? 'is-fits' : 'is-inside-part'}`,
  }));
  if (!fit.fits) {
    const clampedRatio = Math.min(fit.ratio, 1.42);
    const pPoke = placeIt(lerp3(corners.A, corners.G, clampedRatio));
    pieces.push(makeDrawingPiece('line', { x1: pEndIn.x, y1: pEndIn.y, x2: pPoke.x, y2: pPoke.y, class: 'kvd-rod is-pokes' }));
    pieces.push(makeDrawingPiece('circle', { cx: pPoke.x, cy: pPoke.y, r: 4.5, class: 'kvd-rod-tip' }));
  } else {
    pieces.push(makeDrawingPiece('circle', { cx: pEndIn.x, cy: pEndIn.y, r: 4.5, class: 'kvd-rod-tip is-fits' }));
  }
  return pieces;
}

/** Render the translucent cuboid, active triangles/diagonals, and labels into `area`. */
export function drawDiagonalScene(area, state) {
  const corners = cornersOfTheBox(state.size);
  const allCornerPts = CORNER_LETTERS.map((letter) => corners[letter]);
  const placeIt = makeAPlacer(allCornerPts, state.view);
  const faces = FACES.map((face) => {
    const points = face.corners.map((c) => corners[c]);
    const pointing = turnTowardsTheViewer(whichWayItPoints(points), state.view);
    return { ...face, places: points.map(placeIt), isBehind: pointing[2] <= 0 };
  }).sort((a, b) => avg(a.places, 'nearness') - avg(b.places, 'nearness'));

  const placeOf = Object.fromEntries(CORNER_LETTERS.map((c) => [c, placeIt(corners[c])]));
  const behindFaces = new Set(faces.filter((f) => f.isBehind).map((f) => f.id));
  const edges = EDGES.map((e) => ({ ...e, isBehind: e.faces.every((id) => behindFaces.has(id)) }));
  const boxCentre = { x: avg(Object.values(placeOf), 'x'), y: avg(Object.values(placeOf), 'y') };

  showInside(area,
    faces.map((face) => makeDrawingPiece('polygon', {
      points: pts(face.places),
      class: `kvd-face ${face.isBehind ? 'is-behind' : ''} ${state.xray ? 'is-xray' : ''}`,
    })),
    edges.map((edge) => {
      const [from, to] = edge.ends.map((c) => placeOf[c]);
      return makeDrawingPiece('line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: `kvd-edge ${edge.isBehind ? 'is-behind' : ''}` });
    }),
    state.stage === 'explore' ? drawExploreOverlay(state, corners, placeIt) : drawTriangles(state, corners, placeIt),
    CORNER_LETTERS.map((letter) => {
      const p = placeOf[letter];
      const lbl = justOutside(p, boxCentre, 15);
      return [
        makeDrawingPiece('circle', { cx: p.x, cy: p.y, r: 3.5, class: 'kvd-corner' }),
        makeDrawingPiece('text', { x: lbl.x, y: lbl.y, class: 'kvd-letter' }, letter),
      ];
    }),
  );
}
