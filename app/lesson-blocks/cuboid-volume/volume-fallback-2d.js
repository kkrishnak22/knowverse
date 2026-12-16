// Lightweight isometric SVG facade & 2D fallback for kv-cuboid-volume.
// Renders immediately on mount (zero Three.js download, zero layout shift) and stays active
// when WebGL is unavailable or before the user asks for 3D interaction.

import { makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { removeFromPage } from '../../shared/browser-words.js';
import { whenPointed } from '../../shared/screen-words.js';
import { keepBetween } from '../../shared/motion/map-camera.js';
import { unitCubePositions, scalingComparison, capacityBreakdown } from './volume-math.js';

export const STAGE_WIDTH = 560;
export const STAGE_HEIGHT = 440;
const TURN_PER_PIXEL = 0.01;

/** Rotate a 3D point [x, y, z] around Y (turn) then X (tilt). */
function rotatePoint([x, y, z], { turn, tilt }) {
  const cosT = Math.cos(turn);
  const sinT = Math.sin(turn);
  const rx = x * cosT + z * sinT;
  const rz = -x * sinT + z * cosT;
  const cosL = Math.cos(tilt);
  const sinL = Math.sin(tilt);
  return [rx, y * cosL - rz * sinL, y * sinL + rz * cosL];
}

function projectBoxPlacer(bounds, view, centerX = STAGE_WIDTH / 2, centerY = STAGE_HEIGHT / 2, span = 165) {
  const reach = Math.hypot(bounds.x / 2, bounds.y / 2, bounds.z / 2) || 1;
  const zoom = span / reach;
  return (point) => {
    const [rx, ry, rz] = rotatePoint(point, view);
    return { x: centerX + rx * zoom, y: centerY - ry * zoom, depth: rz };
  };
}

const polyPoints = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

function boxVertices(cx, cy, cz, sx, sy, sz) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  return [
    [cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz],
    [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz],
    [cx - hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz + hz],
    [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz],
  ];
}

const BOX_FACES = [
  { idx: [3, 2, 6, 7], role: 'top', normal: [0, 1, 0] },
  { idx: [0, 1, 5, 4], role: 'bottom', normal: [0, -1, 0] },
  { idx: [4, 5, 6, 7], role: 'front', normal: [0, 0, 1] },
  { idx: [1, 0, 3, 2], role: 'back', normal: [0, 0, -1] },
  { idx: [0, 4, 7, 3], role: 'left', normal: [-1, 0, 0] },
  { idx: [5, 1, 2, 6], role: 'right', normal: [1, 0, 0] },
];

const BOX_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function drawShadedBox(cx, cy, cz, sx, sy, sz, project, view, extraClass = '') {
  const verts = boxVertices(cx, cy, cz, sx, sy, sz).map(project);
  return BOX_FACES
    .map((face) => ({ face, depth: rotatePoint(face.normal, view)[2] }))
    .filter((item) => item.depth > 0.01)
    .sort((a, b) => a.depth - b.depth)
    .map(({ face }) => makeDrawingPiece('polygon', {
      points: polyPoints(face.idx.map((i) => verts[i])),
      class: `kvv-svg-face is-${face.role} ${extraClass}`,
    }));
}

function drawWireframe(cx, cy, cz, sx, sy, sz, project, className = 'kvv-svg-wire') {
  const verts = boxVertices(cx, cy, cz, sx, sy, sz).map(project);
  return BOX_EDGES.map(([a, b]) => makeDrawingPiece('line', {
    x1: verts[a].x.toFixed(1), y1: verts[a].y.toFixed(1),
    x2: verts[b].x.toFixed(1), y2: verts[b].y.toFixed(1),
    class: className,
  }));
}

function drawFaceGridLines(cx, cy, cz, sx, sy, sz, nx, ny, nz, project, view) {
  const lines = [];
  const x0 = cx - sx / 2;
  const y0 = cy - sy / 2;
  const z0 = cz - sz / 2;
  const addLine = (a, b) => {
    const pa = project(a);
    const pb = project(b);
    lines.push(makeDrawingPiece('line', { x1: pa.x.toFixed(1), y1: pa.y.toFixed(1), x2: pb.x.toFixed(1), y2: pb.y.toFixed(1), class: 'kvv-svg-grid' }));
  };
  const frontVisible = rotatePoint([0, 0, 1], view)[2] > 0;
  const topVisible = rotatePoint([0, 1, 0], view)[2] > 0;
  const rightVisible = rotatePoint([1, 0, 0], view)[2] > 0;
  if (frontVisible) {
    const zF = z0 + sz;
    for (let i = 1; i < nx; i++) addLine([x0 + (sx * i) / nx, y0, zF], [x0 + (sx * i) / nx, y0 + sy, zF]);
    for (let j = 1; j < ny; j++) addLine([x0, y0 + (sy * j) / ny, zF], [x0 + sx, y0 + (sy * j) / ny, zF]);
  }
  if (topVisible) {
    const yT = y0 + sy;
    for (let i = 1; i < nx; i++) addLine([x0 + (sx * i) / nx, yT, z0], [x0 + (sx * i) / nx, yT, z0 + sz]);
    for (let k = 1; k < nz; k++) addLine([x0, yT, z0 + (sz * k) / nz], [x0 + sx, yT, z0 + (sz * k) / nz]);
  }
  if (rightVisible) {
    const xR = x0 + sx;
    for (let j = 1; j < ny; j++) addLine([xR, y0 + (sy * j) / ny, z0], [xR, y0 + (sy * j) / ny, z0 + sz]);
    for (let k = 1; k < nz; k++) addLine([xR, y0, z0 + (sz * k) / nz], [xR, y0 + sy, z0 + (sz * k) / nz]);
  }
  return lines;
}

function renderPackMode(svg, state) {
  const { l, b, h, packStage, filledLayers, exploded, highlightStep, view } = state;
  const gap = exploded ? 0.42 : 0;
  const totalH = h + (h - 1) * gap;
  const project = projectBoxPlacer({ x: l, y: totalH, z: b }, view, STAGE_WIDTH / 2, STAGE_HEIGHT / 2, 160);
  const cubes = unitCubePositions(state, { stage: packStage, filledLayers });

  const sorted = cubes.map((c) => {
    const cx = c.x + 0.5 - l / 2;
    const cy = c.y * (1 + gap) + 0.5 - totalH / 2;
    const cz = c.z + 0.5 - b / 2;
    const [, , depth] = rotatePoint([cx, cy, cz], view);
    const isLit = (highlightStep === 'row' && c.y === 0 && c.z === 0)
      || (highlightStep === 'layer' && c.y === 0)
      || (highlightStep === 'stack' && c.y === (packStage < 3 ? 0 : filledLayers - 1));
    return { cx, cy, cz, depth, isLit };
  }).sort((a, bCube) => a.depth - bCube.depth);

  const wire = drawWireframe(0, 0, 0, l, totalH, b, project);
  const cubeShapes = sorted.map((c) => drawShadedBox(c.cx, c.cy, c.cz, 0.9, 0.9, 0.9, project, view, c.isLit ? 'is-lit' : ''));
  const dims = [
    makeDrawingPiece('text', { x: STAGE_WIDTH / 2, y: STAGE_HEIGHT - 18, class: 'kvv-svg-caption' }, `l = ${l} cm  ×  b = ${b} cm  ×  h = ${h} cm`),
  ];
  showInside(svg, wire, cubeShapes, dims);
}

function renderScaleMode(svg, state) {
  const info = scalingComparison(state.base, state.scales);
  const { base, scaled } = info;
  const maxDim = Math.max(scaled.l, scaled.b, scaled.h, 4);
  const scaleProject = (cx, sy, sz, sx, centerX) => projectBoxPlacer({ x: maxDim, y: maxDim, z: maxDim }, state.view, centerX, STAGE_HEIGHT / 2 - 6, 95);
  const pLeft = scaleProject(0, base.h, base.b, base.l, 148);
  const pRight = scaleProject(0, scaled.h, scaled.b, scaled.l, 392);

  const leftBox = [
    drawShadedBox(0, 0, 0, base.l, base.h, base.b, pLeft, state.view),
    drawFaceGridLines(0, 0, 0, base.l, base.h, base.b, base.l, base.h, base.b, pLeft, state.view),
    drawWireframe(0, 0, 0, base.l, base.h, base.b, pLeft),
    makeDrawingPiece('text', { x: 148, y: STAGE_HEIGHT - 22, class: 'kvv-svg-caption' }, `${base.l}×${base.b}×${base.h} = ${info.baseVolume} cm³`),
  ];
  const rightBox = [
    drawShadedBox(0, 0, 0, scaled.l, scaled.h, scaled.b, pRight, state.view),
    drawFaceGridLines(0, 0, 0, scaled.l, scaled.h, scaled.b, scaled.l, scaled.h, scaled.b, pRight, state.view),
    drawWireframe(0, 0, 0, scaled.l, scaled.h, scaled.b, pRight),
    makeDrawingPiece('text', { x: 392, y: STAGE_HEIGHT - 22, class: 'kvv-svg-caption' }, `${scaled.l}×${scaled.b}×${scaled.h} = ${info.scaledVolume} cm³`),
  ];
  showInside(svg, leftBox, rightBox);
}

function renderCapacityMode(svg, state) {
  const cap = capacityBreakdown(state.capacity);
  const maxSide = Math.max(cap.l, cap.b, cap.h, 1);
  const nl = (cap.l / maxSide) * 4.5;
  const nb = (cap.b / maxSide) * 4.5;
  const nh = (cap.h / maxSide) * 4.5;
  const project = projectBoxPlacer({ x: nl, y: nh, z: nb }, state.view, STAGE_WIDTH / 2, STAGE_HEIGHT / 2 - 8, 155);
  const liquid = drawShadedBox(0, -nh * 0.08, 0, nl * 0.96, nh * 0.8, nb * 0.96, project, state.view, 'is-liquid');
  const outer = drawWireframe(0, 0, 0, nl, nh, nb, project, 'kvv-svg-wire is-strong');
  const caption = makeDrawingPiece('text', { x: STAGE_WIDTH / 2, y: STAGE_HEIGHT - 20, class: 'kvv-svg-caption' }, `${cap.l} × ${cap.b} × ${cap.h} ${cap.unit} = ${cap.litres} L`);
  showInside(svg, liquid, outer, caption);
}

/** Mount the 2D isometric SVG facade/fallback inside `stage`. */
export function mountVolumeFallback2D(stage, state, { label, onRotate }) {
  const svg = makeDrawingPiece('svg', {
    class: 'kvv-picture',
    viewBox: `0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`,
    role: 'img',
    'aria-label': label,
  });
  showInside(stage, svg);

  let last = null;
  const stopPointer = whenPointed(svg, {
    press: (pt) => { last = pt; },
    move: (pt) => {
      if (!last) return;
      state.view.turn += (pt.x - last.x) * TURN_PER_PIXEL;
      state.view.tilt = keepBetween(state.view.tilt + (pt.y - last.y) * TURN_PER_PIXEL, -1.2, 1.2);
      last = pt;
      render(state);
      onRotate?.();
    },
    lift: () => { last = null; },
  });

  function render(nextState = state) {
    if (nextState.mode === 'scale') renderScaleMode(svg, nextState);
    else if (nextState.mode === 'capacity') renderCapacityMode(svg, nextState);
    else renderPackMode(svg, nextState);
  }

  render(state);
  return {
    render,
    dispose() {
      stopPointer();
      removeFromPage(svg);
    },
  };
}
