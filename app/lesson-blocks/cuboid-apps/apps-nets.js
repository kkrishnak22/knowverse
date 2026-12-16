// Pure 3D geometry and tree-hinge unfolding math for Scenario 4 (Net Variety Explorer)
// in kv-cuboid-apps. Provides 4 distinct valid 7-cut nets of an [0..l] × [0..h] × [0..b] cuboid:
//   1. cross     (Back-Centered Cross)
//   2. t-net     (T-Net)
//   3. staircase (Staircase 2-2-2 Net)
//   4. z-net     (Z-Net)

export const CORNER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function cornersOfTheBox({ l, b, h }) {
  return {
    A: [0, 0, b], B: [l, 0, b], C: [l, h, b], D: [0, h, b],
    E: [0, 0, 0], F: [l, 0, 0], G: [l, h, 0], H: [0, h, 0],
  };
}

export const FACES = [
  { id: 'back', name: 'EFGH', number: 1, twins: 'front-back', corners: ['E', 'H', 'G', 'F'], sides: ['h', 'l'] },
  { id: 'top', name: 'HGCD', number: 2, twins: 'top-bottom', corners: ['H', 'D', 'C', 'G'], sides: ['b', 'l'] },
  { id: 'left', name: 'AEHD', number: 3, twins: 'left-right', corners: ['E', 'A', 'D', 'H'], sides: ['b', 'h'] },
  { id: 'right', name: 'FBCG', number: 4, twins: 'left-right', corners: ['F', 'G', 'C', 'B'], sides: ['h', 'b'] },
  { id: 'bottom', name: 'ABFE', number: 5, twins: 'top-bottom', corners: ['E', 'F', 'B', 'A'], sides: ['l', 'b'] },
  { id: 'front', name: 'DCBA', number: 6, twins: 'front-back', corners: ['A', 'B', 'C', 'D'], sides: ['l', 'h'] },
];

export const edgeName = (one, other) => [one, other].sort().join('');

export const ALL_EDGES = (() => {
  const found = new Map();
  for (const face of FACES) {
    face.corners.forEach((corner, index) => {
      const next = face.corners[(index + 1) % 4];
      const name = edgeName(corner, next);
      if (!found.has(name)) found.set(name, { name, ends: name.split(''), faces: [] });
      found.get(name).faces.push(face.id);
    });
  }
  return [...found.values()];
})();

export const NET_TYPES = [
  {
    id: 'cross',
    parents: {
      back: null,
      top: { parent: 'back', hinge: ['H', 'G'] },
      bottom: { parent: 'back', hinge: ['E', 'F'] },
      left: { parent: 'back', hinge: ['E', 'H'] },
      right: { parent: 'back', hinge: ['F', 'G'] },
      front: { parent: 'bottom', hinge: ['A', 'B'] },
    },
  },
  {
    id: 't-net',
    parents: {
      back: null,
      top: { parent: 'back', hinge: ['H', 'G'] },
      left: { parent: 'top', hinge: ['D', 'H'] },
      right: { parent: 'top', hinge: ['C', 'G'] },
      bottom: { parent: 'back', hinge: ['E', 'F'] },
      front: { parent: 'bottom', hinge: ['A', 'B'] },
    },
  },
  {
    id: 'staircase',
    parents: {
      back: null,
      left: { parent: 'back', hinge: ['E', 'H'] },
      bottom: { parent: 'left', hinge: ['A', 'E'] },
      top: { parent: 'back', hinge: ['H', 'G'] },
      right: { parent: 'top', hinge: ['C', 'G'] },
      front: { parent: 'right', hinge: ['B', 'C'] },
    },
  },
  {
    id: 'z-net',
    parents: {
      back: null,
      left: { parent: 'back', hinge: ['E', 'H'] },
      bottom: { parent: 'left', hinge: ['A', 'E'] },
      right: { parent: 'back', hinge: ['F', 'G'] },
      top: { parent: 'right', hinge: ['C', 'G'] },
      front: { parent: 'top', hinge: ['C', 'D'] },
    },
  },
];

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
};

/** Outward normal vector of a face from its 4 corners. */
export function whichWayItPoints([first, second, , fourth]) {
  return cross(minus(second, first), minus(fourth, first));
}

function rotateAroundSegment(point, p1, p2, angle) {
  const axis = unit(minus(p2, p1));
  const r = minus(point, p1);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const kCrossR = cross(axis, r);
  const kDotR = dot(axis, r);
  const rotated = [
    r[0] * cos + kCrossR[0] * sin + axis[0] * kDotR * (1 - cos),
    r[1] * cos + kCrossR[1] * sin + axis[1] * kDotR * (1 - cos),
    r[2] * cos + kCrossR[2] * sin + axis[2] * kDotR * (1 - cos),
  ];
  return plus(p1, rotated);
}

function closedNormal(faceId, corners) {
  const face = FACES.find((f) => f.id === faceId);
  return unit(whichWayItPoints(face.corners.map((c) => corners[c])));
}

/** Determine whether +π/2 or -π/2 around hinge [c1, c2] swings child outward into parent's plane. */
function outwardTurnSign(faceId, parentId, hinge, corners) {
  const axis = unit(minus(corners[hinge[1]], corners[hinge[0]]));
  const childN = closedNormal(faceId, corners);
  const parentN = closedNormal(parentId, corners);
  return dot(cross(axis, childN), parentN) >= 0 ? 1 : -1;
}

/** Build the ancestor chain [self, parent, ...] down to the root (`back`). */
function hingeChain(faceId, net, corners) {
  const chain = [];
  let cursor = faceId;
  while (net.parents[cursor]) {
    const link = net.parents[cursor];
    const turn = outwardTurnSign(cursor, link.parent, link.hinge, corners);
    chain.push({ hinge: link.hinge, turn });
    cursor = link.parent;
  }
  return chain;
}

/** Return the 5 fold edge names and 7 cut edge names for a given net ID. */
export function netEdges(netId) {
  const net = NET_TYPES.find((n) => n.id === netId) || NET_TYPES[0];
  const foldNames = new Set(
    Object.values(net.parents)
      .filter(Boolean)
      .map((link) => edgeName(link.hinge[0], link.hinge[1])),
  );
  const edges = ALL_EDGES.map((edge) => ({ ...edge, isFold: foldNames.has(edge.name), isACut: !foldNames.has(edge.name) }));
  return {
    edges,
    folds: edges.filter((e) => e.isFold).map((e) => e.name),
    cuts: edges.filter((e) => e.isACut).map((e) => e.name),
  };
}

/**
 * Compute all 6 faces' 3D corner coordinates for `netId` at fold state `opened` (0 = closed, 1 = flat).
 */
export function netFacesAt(netId, size, opened) {
  const net = NET_TYPES.find((n) => n.id === netId) || NET_TYPES[0];
  const corners = cornersOfTheBox(size);
  const angle = (opened * Math.PI) / 2;

  return FACES.map((face) => {
    const chain = hingeChain(face.id, net, corners);
    const points = face.corners.map((letter) => chain.reduce(
      (pt, step) => rotateAroundSegment(pt, corners[step.hinge[0]], corners[step.hinge[1]], step.turn * angle),
      corners[letter],
    ));
    const side1 = size[face.sides[0]];
    const side2 = size[face.sides[1]];
    return { ...face, points, area: side1 * side2 };
  });
}

/** Exact total surface area of a cuboid net (`2 * (lb + bh + hl)`). */
export function netTotalArea(size, netId = 'cross') {
  return netFacesAt(netId, size, 1).reduce((sum, face) => sum + face.area, 0);
}
