// Draws the textbook's cuboid in a flat picture (SVG): its faces, its edges, its corners and the
// letters A to H, turned the way the student has dragged it and as far open as the box is.
// Faces at the back of a closed box are drawn see-through with dashed edges, the way the book
// draws a box. What each piece looks like, and whether it can be tapped, is decided by the step
// the student is on (the `looks` it is given); this file only draws.
//
// Every piece that can be tapped carries data-piece="face:top", "edge:CD" or "corner:A"; every
// face also carries data-face="top", so pointing at it can say its size. A piece the student has
// just tapped gets the look 'is-just-tapped', which plays a short pop once.

import { makeDrawingPiece, showInside } from '../../shared/page-pieces.js';
import { EDGES, CORNER_LETTERS, cornersOfTheBox, unrolledFourWalls, areaOfFace } from './box-shape.js';
import { placeTheFaces, placeTheEdge, middleAndReach } from './box-camera.js';
import { drawTheSquaresOn, drawTheTiles } from './face-squares.js';
import { drawTheFloor } from './floor-grid.js';

export { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-camera.js';
const APART_ENOUGH_TO_HIDE_EDGES = 0.02;

const average = (places, key) => places.reduce((sum, place) => sum + place[key], 0) / places.length;
const asPointsList = (places) => places.map((place) => `${place.x.toFixed(1)},${place.y.toFixed(1)}`).join(' ');

/** A spot a little way out from `centre`, past `place`, where a letter can sit without covering lines. */
function justOutside(place, centre, distance = 15) {
  const away = Math.hypot(place.x - centre.x, place.y - centre.y) || 1;
  return { x: place.x + ((place.x - centre.x) / away) * distance, y: place.y + ((place.y - centre.y) / away) * distance };
}

// ---------- the pieces ----------

const justTappedLook = (box, piece) => (box.justTapped?.has(piece) ? 'is-just-tapped' : '');

const ROOM_FOR_AREA_WORDS = 2000; // square picture units a face needs on screen to hold "15 cm²"

/** How much room a flat shape takes on the screen (the shoelace sum of its corners). */
function roomInside(places) {
  const twice = places.reduce((sum, place, at) => {
    const next = places[(at + 1) % places.length];
    return sum + place.x * next.y - next.x * place.y;
  }, 0);
  return Math.abs(twice) / 2;
}

function drawAFace(face, box, looks) {
  const { look = '', label = '', tappable = false, tiles = null } = looks.face?.(face) || {};
  const shape = makeDrawingPiece('polygon', {
    points: asPointsList(face.places),
    class: `kvc-face kvc-${face.twins} kvc-face-${face.id} ${face.isBehind ? 'is-behind' : ''} ${face.isPulledOut ? 'is-pulled-out' : ''} ${look} ${tappable ? 'can-tap' : ''} ${justTappedLook(box, `face:${face.id}`)}`,
    'data-piece': tappable ? `face:${face.id}` : null,
    'data-face': face.id,
  });
  const centre = { x: average(face.places, 'x'), y: average(face.places, 'y') };
  const squares = box.showSquares && face.sides ? drawTheSquaresOn(face, box.size) : [];
  const hasRoomForWords = roomInside(face.places) > ROOM_FOR_AREA_WORDS; // a face seen nearly edge-on has none
  const areaWords = box.showAreas && !face.isBehind && face.sides && hasRoomForWords ? `${Math.round(areaOfFace(face, box.size))} cm²` : '';
  const grow = face.isPulledOut ? 1 + (box.pulledOut?.amount || 0) * 1.6 : 1; // a counted face's number grows as it lifts
  const number = box.showNumbers === false || tiles ? '' : label; // the "Numbers" switch hides what a task wrote on the face; squares being counted say their own numbers
  const words = [
    number && makeDrawingPiece('text', { x: centre.x, y: centre.y - (areaWords ? 10 : 0), class: 'kvc-face-label', style: `--grow: ${grow.toFixed(2)}` }, number),
    areaWords && makeDrawingPiece('text', { x: centre.x, y: centre.y + (number ? 12 : 0), class: 'kvc-face-label is-area' }, areaWords),
  ];
  // a face that can be tapped wears a dashed line just inside its edges (the edges are drawn over its own outline)
  const tapLine = tappable && !look.includes('is-counted') && makeDrawingPiece('polygon', {
    points: asPointsList(face.places.map((place) => ({ x: centre.x + (place.x - centre.x) * 0.84, y: centre.y + (place.y - centre.y) * 0.84 }))),
    class: 'kvc-tap-outline', 'aria-hidden': 'true',
  });
  return [shape, tapLine, squares, tiles ? drawTheTiles(face, box.size, tiles) : [], words];
}

/** The letters l, b and h on two sides of a face of the opened net, the way the book labels them. */
function drawTheSideLetters(face) {
  const centre = { x: average(face.places, 'x'), y: average(face.places, 'y') };
  return face.sides.map((letter, place) => {
    const [from, to] = [face.places[place], face.places[place + 1]];
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const inside = justOutside(middle, centre, -12);
    return makeDrawingPiece('text', { x: inside.x, y: inside.y, class: 'kvc-side-letter' }, letter);
  });
}

function drawAnEdge(edge, placeOf, box, looks) {
  const { look = '', tappable = false } = looks.edge?.(edge) || {};
  const [from, to] = edge.places || edge.ends.map((letter) => placeOf[letter]);
  const line = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  return [
    makeDrawingPiece('line', { ...line, class: `kvc-edge ${edge.places ? 'is-pulled-out' : ''} ${edge.isBehind ? 'is-behind' : ''} ${tappable ? 'can-tap' : ''} ${look} ${justTappedLook(box, `edge:${edge.name}`)}` }),
    tappable && makeDrawingPiece('line', { ...line, class: 'kvc-edge-touch can-tap', 'data-piece': `edge:${edge.name}` }),
  ];
}

function drawACorner(letter, place, isBehind, box, looks) {
  const { look = '', tappable = false, dot = false } = looks.corner?.(letter, isBehind) || {};
  if (!dot) return [];
  return [
    tappable && makeDrawingPiece('circle', { cx: place.x, cy: place.y, r: 13, class: 'kvc-corner-ring', 'aria-hidden': 'true' }),
    makeDrawingPiece('circle', { cx: place.x, cy: place.y, r: 6, class: `kvc-corner ${isBehind ? 'is-behind' : ''} ${look} ${justTappedLook(box, `corner:${letter}`)}` }),
    tappable && makeDrawingPiece('circle', { cx: place.x, cy: place.y, r: 24, class: 'kvc-corner-touch can-tap', 'data-piece': `corner:${letter}` }),
  ];
}

const samePoint = (one, other) => Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]) < 1e-6;

/**
 * Where each letter goes on the opening box. Faces that still meet at a corner share one letter
 * there; once a cut pulls them apart, each face gets its own copy (the book's net shows D four
 * times). A shared letter sits on the side away from all the faces that meet there, where the
 * net has empty room.
 */
function lettersOfTheOpenBox(faces) {
  const spots = [];
  for (const face of faces) {
    const centre = { x: average(face.places, 'x'), y: average(face.places, 'y') };
    face.corners.forEach((letter, place) => {
      const point = face.points[place];
      const spot = spots.find((one) => one.letter === letter && samePoint(one.point, point));
      if (spot) spot.faceCentres.push(centre);
      else spots.push({ letter, point, place: face.places[place], faceCentres: [centre] });
    });
  }
  return spots.map((spot) => ({ letter: spot.letter, ...justOutside(spot.place, { x: average(spot.faceCentres, 'x'), y: average(spot.faceCentres, 'y') }, 12) }));
}

// For each of l, b and h, the edges that run that way; the one facing the student furthest out is labelled.
const SHORTEST_LABELLED_EDGE = 40; // picture units
const EDGES_FOR_EACH_LENGTH = { l: ['AB', 'CD', 'EF', 'GH'], b: ['BF', 'AE', 'CG', 'DH'], h: ['BC', 'AD', 'FG', 'EH'] };

/** "l = 5 cm", "b = 3 cm" and "h = 2 cm" beside an edge of each length, just outside the box. */
function drawTheLengths(edges, placeOf, boxCentre, size) {
  return Object.entries(EDGES_FOR_EACH_LENGTH).map(([letter, names]) => {
    const middleOf = (edge) => {
      const [from, to] = edge.ends.map((end) => placeOf[end]);
      return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    };
    const awayFromTheMiddle = (edge) => Math.hypot(middleOf(edge).x - boxCentre.x, middleOf(edge).y - boxCentre.y);
    const seen = names.map((name) => edges.find((one) => one.name === name)).filter((one) => one && !one.isBehind);
    const edge = seen.sort((one, other) => awayFromTheMiddle(other) - awayFromTheMiddle(one))[0]; // the outline, not across a face
    if (!edge) return null;
    const [from, to] = edge.ends.map((end) => placeOf[end]);
    if (Math.hypot(to.x - from.x, to.y - from.y) < SHORTEST_LABELLED_EDGE) return null; // seen end-on: no room
    const spot = justOutside({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, boxCentre, 22);
    return makeDrawingPiece('text', { x: spot.x, y: spot.y, class: 'kvc-length-label' }, `${letter} = ${Math.round(size[letter] * 10) / 10} cm`);
  });
}

/** The corner letters to show: when two corners sit on the same spot (looking straight at a face), only the nearer one. */
function lettersNotHiddenBehindOthers(places) {
  const nearestFirst = [...CORNER_LETTERS].sort((one, other) => places[other].nearness - places[one].nearness);
  return nearestFirst.filter((letter, place) => nearestFirst.slice(0, place).every((nearer) => Math.hypot(places[nearer].x - places[letter].x, places[nearer].y - places[letter].y) > 4));
}

/** The corner letters: one of each on the closed box, and the book's letters on the opened net. */
function drawTheLetters(faces, closedPlaces, boxCentre, isClosed) {
  const spots = isClosed
    ? lettersNotHiddenBehindOthers(closedPlaces).map((letter) => ({ letter, ...justOutside(closedPlaces[letter], boxCentre) }))
    : lettersOfTheOpenBox(faces);
  return spots.map((spot) => makeDrawingPiece('text', { x: spot.x, y: spot.y, class: 'kvc-letter' }, spot.letter));
}

// ---------- unrolled 4 walls (LSA strip) ----------

function drawWallStripLabels(originX, originY, stripW, stripH, totalWidth, height, l, b) {
  const braceY = originY + stripH + 22;
  const bracePath = `M ${originX} ${braceY - 8} L ${originX} ${braceY} L ${originX + stripW} ${braceY} L ${originX + stripW} ${braceY - 8}`;
  const heightX = originX - 18;
  const heightPath = `M ${heightX + 6} ${originY} L ${heightX} ${originY} L ${heightX} ${originY + stripH} L ${heightX + 6} ${originY + stripH}`;
  return [
    makeDrawingPiece('path', { d: bracePath, class: 'kvc-brace' }),
    makeDrawingPiece('text', { x: originX + stripW / 2, y: braceY + 20, class: 'kvc-brace-label' }, `2(l + b) = 2(${l} + ${b}) = ${totalWidth} cm`),
    makeDrawingPiece('path', { d: heightPath, class: 'kvc-brace' }),
    makeDrawingPiece('text', { x: heightX - 8, y: originY + stripH / 2, class: 'kvc-brace-label is-left' }, `h = ${height}`),
  ];
}

function drawUnrolledWalls(area, box, looks) {
  const { totalWidth, height, walls } = unrolledFourWalls(box.size);
  const scale = Math.min(440 / totalWidth, 270 / height);
  const [stripW, stripH] = [totalWidth * scale, height * scale];
  const [originX, originY] = [78 + (440 - stripW) / 2, 62 + (270 - stripH) / 2];

  const pieces = walls.flatMap((wall, index) => {
    const [wx, ww] = [originX + wall.x0 * scale, wall.width * scale];
    const { look = '', label = '', tappable = false } = looks.face?.({ ...wall, isBehind: false }) || {};
    const rect = makeDrawingPiece('rect', {
      x: wx, y: originY, width: ww, height: stripH,
      class: `kvc-face kvc-${wall.twins} kvc-face-${wall.id} ${look} ${tappable ? 'can-tap' : ''}`,
      'data-piece': tappable ? `face:${wall.id}` : null,
      'data-face': wall.id,
    });
    const fold = index > 0 && makeDrawingPiece('line', { x1: wx, y1: originY, x2: wx, y2: originY + stripH, class: 'kvc-wall-fold' });
    const side = makeDrawingPiece('text', { x: wx + ww / 2, y: originY - 14, class: 'kvc-side-letter' }, `${wall.sideLetter} = ${wall.width}`);
    const badge = label && box.showNumbers !== false && makeDrawingPiece('text', { x: wx + ww / 2, y: originY + stripH / 2, class: 'kvc-face-label' }, label);
    return [rect, fold, side, badge];
  });

  showInside(area, pieces, drawWallStripLabels(originX, originY, stripW, stripH, totalWidth, height, box.size.l, box.size.b));
  return { faces: walls.map((wall) => ({ ...wall, isBehind: false })), edges: [], cornerIsBehind: () => false, placeOf: {}, isUnrolled: true };
}

// ---------- the whole picture ----------

/**
 * Draw the box inside the picture `area`.
 * box: { size: { l, b, h }, view: { turn, tilt }, opened: 0 to 1, unrollWalls?, showSquares?,
 *        justTapped?: Set of pieces like 'face:top', sameReachAs?: a reach to draw at one scale }
 * looks: { face(face), edge(edge), corner(letter, isBehind) } → { look, label, tappable, dot }
 */
export function drawTheBox(area, box, looks = {}) {
  if (box.unrollWalls) return drawUnrolledWalls(area, box, looks);
  const isClosed = box.opened === 0;
  const { faces, placeIt } = placeTheFaces(box);
  const isTogether = isClosed && !(box.takenApart > APART_ENOUGH_TO_HIDE_EDGES); // taken apart, each face is drawn on its own

  const corners = cornersOfTheBox(box.size);
  const placeOf = Object.fromEntries(CORNER_LETTERS.map((letter) => [letter, placeIt(corners[letter])]));
  const behindFaces = new Set(faces.filter((face) => face.isBehind).map((face) => face.id));
  const edges = EDGES.map((edge) => ({ ...edge, isBehind: edge.faces.every((id) => behindFaces.has(id)), places: placeTheEdge(edge, box, placeIt) }));
  const cornerIsBehind = (letter) => faces.filter((face) => face.corners.includes(letter)).every((face) => face.isBehind);
  const boxCentre = { x: average(Object.values(placeOf), 'x'), y: average(Object.values(placeOf), 'y') };

  showInside(area,
    box.showFloor && drawTheFloor(placeIt, box.size, box.view),
    faces.map((face) => drawAFace(face, box, looks)),
    isTogether && edges.map((edge) => drawAnEdge(edge, placeOf, box, looks)),
    !isClosed && box.opened > 0.6 && faces.map(drawTheSideLetters),
    isTogether && CORNER_LETTERS.map((letter) => drawACorner(letter, placeOf[letter], cornerIsBehind(letter), box, looks)),
    isTogether && box.showLengths && drawTheLengths(edges, placeOf, boxCentre, box.size),
    (isTogether || !isClosed) && drawTheLetters(faces, placeOf, boxCentre, isClosed),
  );
  return { faces, edges, cornerIsBehind, placeOf };
}

/** How far the farthest corner of a closed box of this size is from its middle (to draw boxes at one scale). */
export const reachOfABox = (size) => middleAndReach(Object.values(cornersOfTheBox(size))).reach;
