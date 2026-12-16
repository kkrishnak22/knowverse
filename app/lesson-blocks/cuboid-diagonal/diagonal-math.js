// Pure geometry and Pythagoras derivation math for the Space Diagonal Explorer (kv-cuboid-diagonal).
// No DOM code lives here so unit tests can verify every formula and edge length directly.

export const CORNER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/** Where each corner sits on a cuboid of size { l, b, h }. */
export function cornersOfTheBox({ l, b, h }) {
  return {
    A: [0, 0, b], B: [l, 0, b], C: [l, h, b], D: [0, h, b],
    E: [0, 0, 0], F: [l, 0, 0], G: [l, h, 0], H: [0, h, 0],
  };
}

export const FACES = [
  { id: 'back', name: 'EFGH', twins: 'front-back', corners: ['E', 'H', 'G', 'F'] },
  { id: 'top', name: 'HGCD', twins: 'top-bottom', corners: ['H', 'D', 'C', 'G'] },
  { id: 'left', name: 'AEHD', twins: 'left-right', corners: ['E', 'A', 'D', 'H'] },
  { id: 'right', name: 'FBCG', twins: 'left-right', corners: ['F', 'G', 'C', 'B'] },
  { id: 'bottom', name: 'ABFE', twins: 'top-bottom', corners: ['E', 'F', 'B', 'A'] },
  { id: 'front', name: 'DCBA', twins: 'front-back', corners: ['A', 'B', 'C', 'D'] },
];

const edgeName = (one, other) => [one, other].sort().join('');

export const EDGES = (() => {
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

/** Outward normal vector (unnormalized) of a face from its 4 corners. */
export function whichWayItPoints([first, second, , fourth]) {
  const ux = second[0] - first[0];
  const uy = second[1] - first[1];
  const uz = second[2] - first[2];
  const vx = fourth[0] - first[0];
  const vy = fourth[1] - first[1];
  const vz = fourth[2] - first[2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}

export const formatNumber = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, ''));

/** All three distinct face diagonals of the cuboid. */
export function faceDiagonals({ l, b, h }) {
  return [
    {
      id: 'base',
      pair: 'top-bottom',
      label: 'AF',
      corners: ['A', 'F'],
      legs: ['l', 'b'],
      legValues: [l, b],
      formula: '√(l² + b²)',
      squared: l * l + b * b,
      value: Math.hypot(l, b),
    },
    {
      id: 'front',
      pair: 'front-back',
      label: 'AC',
      corners: ['A', 'C'],
      legs: ['l', 'h'],
      legValues: [l, h],
      formula: '√(l² + h²)',
      squared: l * l + h * h,
      value: Math.hypot(l, h),
    },
    {
      id: 'side',
      pair: 'left-right',
      label: 'AH',
      corners: ['A', 'H'],
      legs: ['b', 'h'],
      legValues: [b, h],
      formula: '√(b² + h²)',
      squared: b * b + h * h,
      value: Math.hypot(b, h),
    },
  ];
}

/** Base diagonal and full 3D space diagonal via 2-stage Pythagoras. */
export function spaceDiagonal({ l, b, h }) {
  const dBaseSquared = l * l + b * b;
  const dBase = Math.hypot(l, b);
  const dSpaceSquared = dBaseSquared + h * h;
  const dSpace = Math.hypot(l, b, h);
  return {
    corners: ['A', 'G'],
    baseTriangle: ['A', 'B', 'F'],
    verticalTriangle: ['A', 'F', 'G'],
    dBaseSquared,
    dBase,
    dSpaceSquared,
    dSpace,
  };
}

function buildBaseSteps({ l, b }, { dBaseSquared, dBase }) {
  return [
    {
      id: 'picture',
      highlight: ['base-triangle', 'base-legs'],
      formulaTemplate: 'Right triangle ABF on the floor (∠B = 90°)',
      substituted: `Legs: AB = l = ${l} cm, BF = b = ${b} cm`,
      value: dBase,
      unit: 'cm',
    },
    {
      id: 'number',
      highlight: ['base-triangle', 'base-diag'],
      formulaTemplate: 'AF² = AB² + BF²',
      substituted: `AF² = ${l}² + ${b}² = ${l * l} + ${b * b} = ${dBaseSquared}`,
      value: dBaseSquared,
      unit: 'cm²',
    },
    {
      id: 'symbol',
      highlight: ['base-diag'],
      formulaTemplate: 'd_base = √(l² + b²)',
      substituted: `d_base = √(${l}² + ${b}²) = √${dBaseSquared} ≈ ${formatNumber(dBase)} cm`,
      value: dBase,
      unit: 'cm',
    },
    {
      id: 'factor',
      highlight: ['base-triangle', 'base-diag'],
      formulaTemplate: 'd_base² = l² + b²',
      substituted: `Keep d_base² = ${dBaseSquared} ready for the vertical triangle`,
      value: dBase,
      unit: 'cm',
    },
  ];
}

function buildSpaceSteps({ l, b, h }, { dBaseSquared, dSpaceSquared, dSpace }) {
  return [
    {
      id: 'picture',
      highlight: ['vertical-triangle', 'base-diag', 'height-leg'],
      formulaTemplate: 'Vertical right triangle AFG inside the box (∠F = 90°)',
      substituted: `Base AF = √${dBaseSquared} cm, Height FG = h = ${h} cm`,
      value: dSpace,
      unit: 'cm',
    },
    {
      id: 'number',
      highlight: ['vertical-triangle', 'space-diag'],
      formulaTemplate: 'AG² = AF² + FG²',
      substituted: `AG² = ${dBaseSquared} + ${h}² = ${dBaseSquared} + ${h * h} = ${dSpaceSquared}`,
      value: dSpaceSquared,
      unit: 'cm²',
    },
    {
      id: 'symbol',
      highlight: ['vertical-triangle', 'space-diag'],
      formulaTemplate: 'D² = d_base² + h² = l² + b² + h²',
      substituted: `D² = ${l}² + ${b}² + ${h}² = ${l * l} + ${b * b} + ${h * h} = ${dSpaceSquared}`,
      value: dSpaceSquared,
      unit: 'cm²',
    },
    {
      id: 'factor',
      highlight: ['space-diag'],
      formulaTemplate: 'D = √(l² + b² + h²)',
      substituted: `D = √(${l}² + ${b}² + ${h}²) = √${dSpaceSquared} ≈ ${formatNumber(dSpace)} cm`,
      value: dSpace,
      unit: 'cm',
    },
  ];
}

/** Picture -> Number -> Symbol -> Factor steps for Stage 1 (base) and Stage 2 (space). */
export function diagonalDerivations(size) {
  const diag = spaceDiagonal(size);
  return {
    baseSteps: buildBaseSteps(size, diag),
    spaceSteps: buildSpaceSteps(size, diag),
  };
}

/** Check whether a rigid rod of `rodLength` fits inside an l × b × h cuboid. */
export function testRodFit({ l, b, h, rodLength }) {
  const maxLength = Math.hypot(l, b, h);
  const fits = rodLength <= maxLength + 1e-9;
  const excess = rodLength - maxLength;
  const ratio = maxLength > 0 ? rodLength / maxLength : 0;
  return { fits, maxLength, excess, rodLength, ratio };
}
