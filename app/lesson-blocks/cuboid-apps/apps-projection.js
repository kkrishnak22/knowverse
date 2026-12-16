// Shared 3D-to-SVG orthographic projection helpers for kv-cuboid-apps drawings.

import { makeDrawingPiece } from '../../shared/page-pieces.js';

export const PICTURE_WIDTH = 560;
export const PICTURE_HEIGHT = 440;

export function turnTowardsTheViewer([x, y, z], { turn, tilt }) {
  const sx = x * Math.cos(turn) + z * Math.sin(turn);
  const sy = y;
  const sz = -x * Math.sin(turn) + z * Math.cos(turn);
  return [sx, sy * Math.cos(tilt) - sz * Math.sin(tilt), sy * Math.sin(tilt) + sz * Math.cos(tilt)];
}

export function makePlacer(points, view, spaceAround = 38) {
  const middle = [0, 1, 2].map((axis) => {
    const vals = points.map((p) => p[axis]);
    return (Math.min(...vals) + Math.max(...vals)) / 2;
  });
  const reach = Math.max(...points.map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]))) || 1;
  const zoom = (Math.min(PICTURE_WIDTH, PICTURE_HEIGHT) / 2 - spaceAround) / reach;
  return (point) => {
    const [x, y, nearness] = turnTowardsTheViewer([point[0] - middle[0], point[1] - middle[1], point[2] - middle[2]], view);
    return { x: PICTURE_WIDTH / 2 + x * zoom, y: PICTURE_HEIGHT / 2 - y * zoom, nearness };
  };
}

export const avg = (items, key) => items.reduce((s, item) => s + item[key], 0) / items.length;
export const pts = (places) => places.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

export function boxCorners(x0, y0, z0, x1, y1, z1) {
  return {
    A: [x0, y0, z1], B: [x1, y0, z1], C: [x1, y1, z1], D: [x0, y1, z1],
    E: [x0, y0, z0], F: [x1, y0, z0], G: [x1, y1, z0], H: [x0, y1, z0],
  };
}

export const BOX_FACES = [
  { id: 'back', twins: 'front-back', corners: ['E', 'H', 'G', 'F'] },
  { id: 'top', twins: 'top-bottom', corners: ['H', 'D', 'C', 'G'] },
  { id: 'left', twins: 'left-right', corners: ['E', 'A', 'D', 'H'] },
  { id: 'right', twins: 'left-right', corners: ['F', 'G', 'C', 'B'] },
  { id: 'bottom', twins: 'top-bottom', corners: ['E', 'F', 'B', 'A'] },
  { id: 'front', twins: 'front-back', corners: ['A', 'B', 'C', 'D'] },
];

export const BOX_EDGE_PAIRS = [
  ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
  ['E', 'F'], ['F', 'G'], ['G', 'H'], ['H', 'E'],
  ['A', 'E'], ['B', 'F'], ['C', 'G'], ['D', 'H'],
];

export function outwardNormal([first, second, , fourth]) {
  const ux = second[0] - first[0];
  const uy = second[1] - first[1];
  const uz = second[2] - first[2];
  const vx = fourth[0] - first[0];
  const vy = fourth[1] - first[1];
  const vz = fourth[2] - first[2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}

export function projectedBoxFaces(bounds, view, placeIt) {
  const c = boxCorners(...bounds);
  return BOX_FACES.map((face) => {
    const raw = face.corners.map((k) => c[k]);
    const pointing = turnTowardsTheViewer(outwardNormal(raw), view);
    return { ...face, places: raw.map(placeIt), isBehind: pointing[2] <= 0 };
  }).sort((a, b) => avg(a.places, 'nearness') - avg(b.places, 'nearness'));
}

export function drawEdgeLines(corners, placeIt, cls) {
  return BOX_EDGE_PAIRS.map(([a, b]) => {
    const p1 = placeIt(corners[a]);
    const p2 = placeIt(corners[b]);
    return makeDrawingPiece('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: cls });
  });
}

export function drawDimensionTag(p1, p2, text, placeIt, cls = 'kva-dim') {
  const s1 = placeIt(p1);
  const s2 = placeIt(p2);
  return makeDrawingPiece('text', { x: (s1.x + s2.x) / 2, y: (s1.y + s2.y) / 2, class: cls }, text);
}
