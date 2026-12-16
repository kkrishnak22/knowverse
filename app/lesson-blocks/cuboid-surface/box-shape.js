// The cuboid of the textbook as plain numbers: its 8 corners A to H, its 6 faces, its 12 edges,
// which edges the book cuts and which stay as folds, and where every corner sits while the box
// opens into its net. No drawing happens here, so tests can check the shape is right.
//
// The book's box: front face ABCD, back face EFGH, length AB, breadth BF, height FG.
// x runs along the length, y goes up the height, z comes out of the back face towards the front.
// When the box opens, the back face EFGH stays still and the others swing flat around it, the same
// net the book draws after cutting along CD, around ADHE and around BCGF.

/** Where each corner sits on a box of this size, before it opens. */
export function cornersOfTheBox({ l, b, h }) {
  return {
    A: [0, 0, b], B: [l, 0, b], C: [l, h, b], D: [0, h, b],
    E: [0, 0, 0], F: [l, 0, 0], G: [l, h, 0], H: [0, h, 0],
  };
}

// Each face: the book's name and number for it, its twin (the face opposite), its corners in an
// order that goes round anticlockwise when seen from outside, the sizes of its two sides, and the
// folds it swings around when the box opens (applied in order; each turns a quarter at the end).
const X = [1, 0, 0];
const Y = [0, 1, 0];
export const FACES = [
  { id: 'back', name: 'EFGH', number: 1, twins: 'front-back', corners: ['E', 'H', 'G', 'F'], sides: ['h', 'l'], folds: [] },
  { id: 'top', name: 'HGCD', number: 2, twins: 'top-bottom', corners: ['H', 'D', 'C', 'G'], sides: ['b', 'l'], folds: [{ through: 'H', along: X, turn: -1 }] },
  { id: 'left', name: 'AEHD', number: 3, twins: 'left-right', corners: ['E', 'A', 'D', 'H'], sides: ['b', 'h'], folds: [{ through: 'E', along: Y, turn: -1 }] },
  { id: 'right', name: 'FBCG', number: 4, twins: 'left-right', corners: ['F', 'G', 'C', 'B'], sides: ['h', 'b'], folds: [{ through: 'F', along: Y, turn: 1 }] },
  { id: 'bottom', name: 'ABFE', number: 5, twins: 'top-bottom', corners: ['E', 'F', 'B', 'A'], sides: ['l', 'b'], folds: [{ through: 'E', along: X, turn: 1 }] },
  { id: 'front', name: 'DCBA', number: 6, twins: 'front-back', corners: ['A', 'B', 'C', 'D'], sides: ['l', 'h'], folds: [{ through: 'A', along: X, turn: 1 }, { through: 'E', along: X, turn: 1 }] },
];

/** The face opposite this one. */
export const twinOf = (face) => FACES.find((other) => other.twins === face.twins && other !== face);

// The book cuts along CD, around ADHE (AD, DH, AE) and around BCGF (BC, CG, BF).
// The other five edges are the folds the faces swing open around.
export const CUT_GROUPS = [
  { name: 'CD', edges: ['CD'] },
  { name: 'ADHE', edges: ['AD', 'DH', 'AE'] },
  { name: 'BCGF', edges: ['BC', 'CG', 'BF'] },
];
const EDGES_TO_CUT = CUT_GROUPS.flatMap((group) => group.edges);

/** An edge's name with its two letters in alphabetical order, so 'DC' and 'CD' are the same edge. */
export const edgeName = (one, other) => [one, other].sort().join('');

/** The 12 edges: their two corners, the two faces they join, and whether the book cuts them. */
export const EDGES = (() => {
  const found = new Map();
  for (const face of FACES) {
    face.corners.forEach((corner, place) => {
      const next = face.corners[(place + 1) % 4];
      const name = edgeName(corner, next);
      if (!found.has(name)) found.set(name, { name, ends: name.split(''), faces: [], isACut: EDGES_TO_CUT.includes(name) });
      found.get(name).faces.push(face.id);
    });
  }
  return [...found.values()];
})();

/** The 8 corner letters. */
export const CORNER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

// ---------- turning points in space ----------

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Turn a point by `angle` around a line through `centre` going along x or y. */
function turnAroundALine(point, centre, along, angle) {
  const [x, y, z] = minus(point, centre);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turned = along === X ? [x, y * cos - z * sin, y * sin + z * cos] : [x * cos + z * sin, y, -x * sin + z * cos];
  return plus(turned, centre);
}

/**
 * Where each face's corners are when the box is this far open (0 = a closed box, 1 = the flat net).
 * Gives back the faces with `points`: their four corners in space, in the face's corner order.
 */
export function facesWhileOpening(size, opened) {
  const corners = cornersOfTheBox(size);
  const angle = (opened * Math.PI) / 2;
  return FACES.map((face) => ({
    ...face,
    points: face.corners.map((letter) => face.folds.reduce(
      (point, fold) => turnAroundALine(point, corners[fold.through], fold.along, fold.turn * angle),
      corners[letter],
    )),
  }));
}

/** Which way a flat face points (out of the box when the box is closed). */
export function whichWayItPoints([first, second, , fourth]) {
  const u = minus(second, first);
  const v = minus(fourth, first);
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/** The size of a face, as the book writes it: 'l × b' and the two numbers. */
export function sidesOf(face, size) {
  return { letters: `${face.sides[1]} × ${face.sides[0]}`, numbers: [size[face.sides[1]], size[face.sides[0]]] };
}

// ---------- Step 4: TSA, LSA, open-top derivations & unrolled 4 walls ----------

export const FORMULA_MODES = ['tsa', 'lsa', 'open-top'];
export const FORMULA_STAGES = ['picture', 'number', 'symbol', 'factor'];

const MODE_FACES = {
  tsa: ['back', 'top', 'left', 'right', 'bottom', 'front'],
  lsa: ['front', 'right', 'back', 'left'],
  'open-top': ['bottom', 'front', 'right', 'back', 'left'],
};

/** Faces included in this surface-area mode ('tsa', 'lsa', or 'open-top'). */
export const includedFacesFor = (mode) => MODE_FACES[mode] || MODE_FACES.tsa;

/** Area of a single face for the given { l, b, h } dimensions. */
export function areaOfFace(face, size) {
  if (!face.sides) return face.area ?? 0;
  const [first, second] = sidesOf(face, size).numbers;
  return first * second;
}

/** Interactive formula terms for a mode, linked to the exact face IDs they colour. */
export function formulaTermsFor(mode, { l, b, h }) {
  const topBottom = { id: 'top-bottom', pair: 'top-bottom', faces: ['top', 'bottom'], label: '2(l × b)', count: 2, unitArea: l * b, total: 2 * l * b };
  const baseOnly = { id: 'base', pair: 'top-bottom', faces: ['bottom'], label: 'l × b', count: 1, unitArea: l * b, total: l * b };
  const leftRight = { id: 'left-right', pair: 'left-right', faces: ['left', 'right'], label: '2(b × h)', count: 2, unitArea: b * h, total: 2 * b * h };
  const frontBack = { id: 'front-back', pair: 'front-back', faces: ['front', 'back'], label: '2(h × l)', count: 2, unitArea: h * l, total: 2 * h * l };
  if (mode === 'lsa') return [frontBack, leftRight];
  if (mode === 'open-top') return [baseOnly, leftRight, frontBack];
  return [topBottom, leftRight, frontBack];
}

function buildSteps(mode, { l, b, h }, total) {
  const [lb, bh, hl] = [l * b, b * h, h * l];
  const highlight = includedFacesFor(mode);
  if (mode === 'lsa') {
    return [
      { id: 'picture', highlight, formulaTemplate: 'front + right + back + left', substituted: `${hl} + ${bh} + ${hl} + ${bh} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'number', highlight, formulaTemplate: '2(h × l) + 2(b × h)', substituted: `2 × (${h} × ${l}) + 2 × (${b} × ${h}) = ${2 * hl} + ${2 * bh} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'symbol', highlight, formulaTemplate: '2hl + 2bh', substituted: `2(${hl}) + 2(${bh}) = ${2 * hl} + ${2 * bh} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'factor', highlight, formulaTemplate: '2h(l + b)', substituted: `2 × ${h} × (${l} + ${b}) = ${2 * h} × ${l + b} = ${total} cm²`, value: total, unit: 'cm²' },
    ];
  }
  if (mode === 'open-top') {
    return [
      { id: 'picture', highlight, formulaTemplate: 'bottom + front + right + back + left', substituted: `${lb} + ${hl} + ${bh} + ${hl} + ${bh} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'number', highlight, formulaTemplate: '(l × b) + 2(b × h) + 2(h × l)', substituted: `(${l} × ${b}) + 2(${b} × ${h}) + 2(${h} × ${l}) = ${lb} + ${2 * bh} + ${2 * hl} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'symbol', highlight, formulaTemplate: 'lb + 2bh + 2hl', substituted: `${lb} + ${2 * bh} + ${2 * hl} = ${total} cm²`, value: total, unit: 'cm²' },
      { id: 'factor', highlight, formulaTemplate: 'lb + 2h(l + b)', substituted: `${lb} + 2 × ${h} × (${l} + ${b}) = ${lb} + ${2 * h * (l + b)} = ${total} cm²`, value: total, unit: 'cm²' },
    ];
  }
  return [
    { id: 'picture', highlight, formulaTemplate: 'top + bottom + left + right + front + back', substituted: `${lb} + ${lb} + ${bh} + ${bh} + ${hl} + ${hl} = ${total} cm²`, value: total, unit: 'cm²' },
    { id: 'number', highlight, formulaTemplate: '2(l × b) + 2(b × h) + 2(h × l)', substituted: `2(${l} × ${b}) + 2(${b} × ${h}) + 2(${h} × ${l}) = ${2 * lb} + ${2 * bh} + ${2 * hl} = ${total} cm²`, value: total, unit: 'cm²' },
    { id: 'symbol', highlight, formulaTemplate: '2lb + 2bh + 2hl', substituted: `${2 * lb} + ${2 * bh} + ${2 * hl} = ${total} cm²`, value: total, unit: 'cm²' },
    { id: 'factor', highlight, formulaTemplate: '2(lb + bh + hl)', substituted: `2 × (${lb} + ${bh} + ${hl}) = 2 × ${lb + bh + hl} = ${total} cm²`, value: total, unit: 'cm²' },
  ];
}

/** Complete Picture -> Number -> Symbol -> Factor derivation for a surface-area mode. */
export function derivationFor(mode, size) {
  const terms = formulaTermsFor(mode, size);
  const totalValue = terms.reduce((sum, term) => sum + term.total, 0);
  return { mode, includedFaces: includedFacesFor(mode), totalValue, unit: 'cm²', terms, steps: buildSteps(mode, size, totalValue) };
}

/** Geometry of the 4 lateral walls unrolled flat into one rectangle of width 2(l + b) and height h. */
export function unrolledFourWalls({ l, b, h }) {
  const totalWidth = 2 * (l + b);
  const walls = [
    { id: 'front', name: 'ABCD', twins: 'front-back', sides: ['l', 'h'], sideLetter: 'l', width: l, x0: 0, x1: l, y0: 0, y1: h, area: l * h },
    { id: 'right', name: 'FBCG', twins: 'left-right', sides: ['h', 'b'], sideLetter: 'b', width: b, x0: l, x1: l + b, y0: 0, y1: h, area: b * h },
    { id: 'back', name: 'EFGH', twins: 'front-back', sides: ['h', 'l'], sideLetter: 'l', width: l, x0: l + b, x1: 2 * l + b, y0: 0, y1: h, area: l * h },
    { id: 'left', name: 'AEHD', twins: 'left-right', sides: ['b', 'h'], sideLetter: 'b', width: b, x0: 2 * l + b, x1: totalWidth, y0: 0, y1: h, area: b * h },
  ];
  return { totalWidth, height: h, area: totalWidth * h, walls };
}

/** Four unique numeric choices for the Step 4 Predict challenge, tagging common mistakes. */
export function predictChoicesFor(mode, { l, b, h }) {
  const [lb, bh, hl] = [l * b, b * h, h * l];
  const answer = mode === 'lsa' ? 2 * (bh + hl) : mode === 'open-top' ? lb + 2 * (bh + hl) : 2 * (lb + bh + hl);
  const candidates = mode === 'lsa'
    ? [{ value: 2 * (lb + bh + hl), reasonKey: 'includedTopBottom' }, { value: bh + hl, reasonKey: 'forgotTwo' }, { value: l * b * h, reasonKey: 'usedVolume' }]
    : mode === 'open-top'
      ? [{ value: 2 * (lb + bh + hl), reasonKey: 'includedTop' }, { value: lb + bh + hl, reasonKey: 'forgotTwo' }, { value: l * b * h, reasonKey: 'usedVolume' }]
      : [{ value: lb + bh + hl, reasonKey: 'forgotTwo' }, { value: l * b * h, reasonKey: 'usedVolume' }, { value: 2 * (bh + hl), reasonKey: 'missedTopBottom' }];
  const picked = [{ value: answer, reasonKey: 'correct' }];
  const used = new Set([answer]);
  for (const one of candidates) {
    if (!used.has(one.value) && one.value > 0) { picked.push(one); used.add(one.value); }
  }
  for (let delta = 2; picked.length < 4; delta += 2) {
    const fallback = answer + delta;
    if (!used.has(fallback)) { picked.push({ value: fallback, reasonKey: 'nearby' }); used.add(fallback); }
  }
  picked.sort((one, other) => one.value - other.value);
  return { answer, choices: picked };
}
