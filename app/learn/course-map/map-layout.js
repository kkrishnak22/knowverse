// The journey map's layout: where each chapter's region and each level's stop sits, and the road
// that joins them. Pure maths (no page pieces), so tests can check it.
//
// The journey reads bottom to top, like a mobile adventure map: level 1 sits at the bottom of the
// first region and the road climbs, region by region, to the newest chapter at the top, with a
// "coming soon" island above it. Distances are screen pixels, so stops stay the same
// comfortable size on a phone and on a desktop; only the road's swing gets wider on wide screens.

export const STOP_RADIUS = 30; // stop radius: 60 px across, well over the 44 px tap minimum
const LEVEL_GAP = 168; // vertical distance between two stops
const BANNER = 190; // room for a region's banner (above its first stop)
const REGION_PAD = 96; // room below a region's first stop
const SOON = 300; // the "coming soon" island at the top
const BOTTOM = 260; // room under level 1, so it can sit mid-screen (and clear of the level card)

/**
 * @param {{ id: string, levels: { id: string }[] }[]} chapters  In course order.
 * @param {number} width  The map's width in CSS px.
 * @returns {{ width, height, regions: { id, index, top, bottom, banner: { x, y } }[], stops: { id, index, chapter, x, y }[], soon: { top, bottom } }}
 */
export function placeTheFlatMap(chapters, width) {
  const mapWidth = Math.max(320, Math.round(width));
  // How far the road wanders left and right of the middle (narrower on phones, leaving the edges to scenery).
  const swing = Math.min(mapWidth * (mapWidth < 600 ? 0.25 : 0.3), 260);
  const middle = mapWidth / 2;
  const regionHeights = chapters.map((chapter) => Math.round(BANNER + REGION_PAD + Math.max(0, chapter.levels.length - 1) * LEVEL_GAP + LEVEL_GAP * 0.6));
  const height = SOON + regionHeights.reduce((sum, regionHeight) => sum + regionHeight, 0) + BOTTOM;
  const regions = [];
  const stops = [];
  let bottom = height - BOTTOM;
  let stopNumber = 0;
  chapters.forEach((chapter, chapterNumber) => {
    const top = bottom - regionHeights[chapterNumber];
    regions.push({ id: chapter.id, index: chapterNumber, top, bottom, banner: { x: middle, y: top + 74 } });
    chapter.levels.forEach((level, levelNumber) => {
      // A gentle S: each stop steps sideways from the last, never jumping across the whole map.
      const wave = stopNumber * 1.15 + 0.4;
      stops.push({ id: level.id, index: stopNumber, chapter: chapterNumber, x: Math.round(middle + Math.sin(wave) * swing), y: Math.round(bottom - REGION_PAD - levelNumber * LEVEL_GAP) });
      stopNumber++;
    });
    bottom = top;
  });
  if (regions.length) regions[0].bottom = height; // the first world reaches the bottom edge (its ground)
  return { width: mapWidth, height, regions, stops, soon: { top: 0, bottom: SOON } };
}

/** The road between two stops: a smooth S-curve (a drawing path from one stop to the next). */
export function roadBetween(from, to) {
  const bend = (to.y - from.y) * 0.55;
  return `M${from.x} ${from.y} C${from.x} ${from.y + bend} ${to.x} ${to.y - bend} ${to.x} ${to.y}`;
}

/** A point part-way along the road between two stops (share from 0 to 1), for driving the rover along it. */
export function pointPartWayAlong(from, to, share) {
  const bend = (to.y - from.y) * 0.55;
  const [start, pullOut, pullIn, end] = [from, { x: from.x, y: from.y + bend }, { x: to.x, y: to.y - bend }, to];
  const left = 1 - share;
  const weights = [left * left * left, 3 * left * left * share, 3 * left * share * share, share * share * share];
  const along = (axis) => weights[0] * start[axis] + weights[1] * pullOut[axis] + weights[2] * pullIn[axis] + weights[3] * end[axis];
  return { x: along('x'), y: along('y') };
}

/** Roughly how long a level takes, in minutes (rover levels are a fixed length). */
export function minutesForTheLevel(note) {
  if (note.level === 'rover') return 6;
  const words = String(note.body || '').split(/\s+/).length;
  return Math.max(4, Math.round(words / 110 + 3));
}

// ---------- The 3D map (app/learn/course-map/3d-world/world.js) ----------
// The course is a row of cities, one per chapter, joined by a highway across a pale Mars plain.
// The cities sit beside the highway, alternating sides (far, near, far…). Each stands on a raised
// platform with a loop road; an entry spur leaves the highway into the loop's left side, the route
// runs round the half of the loop facing away from the highway past the chapter's pads, and an
// exit spur leads back through the city's gate. No pads sit on the highway itself.
// Units are metres; y is up, the highway runs along +x.

export const GAP_BESIDE_THE_HIGHWAY = 3.5; // from the highway's middle to a city platform's edge
export const HIGHWAY_BETWEEN_CITIES = 10; // highway between one city's exit spur and the next city's entry spur
export const LOOP_HALF_DEPTH = 5; // loop half depth (z)
export const LOOP_CORNER_RADIUS = 4; // loop corner radius (wider than the road's edge strips, so they never fold)
export const TURN_RADIUS = 4.2; // the highway's curve into and out of a loop
export const CITY_EDGE = 10; // platform beyond the loop's centre line (room for scenes and buildings)
const STEP = 0.5; // metres between route points

/** Loop half width for a chapter with n levels: about 6.5 m of road between pads. */
export const loopHalfWidthFor = (n) => Math.max(8, 2.6 + n * 1.75);

/** Points every STEP metres along a straight line, not counting where it starts. */
function pointsAlongALine(fromX, fromZ, toX, toZ) {
  const count = Math.max(1, Math.round(Math.hypot(toX - fromX, toZ - fromZ) / STEP));
  return Array.from({ length: count }, (unused, step) => [fromX + ((toX - fromX) * (step + 1)) / count, fromZ + ((toZ - fromZ) * (step + 1)) / count]);
}

/** Points along part of a circle around (centreX, centreZ), not counting where it starts. */
function pointsAlongACurve(centreX, centreZ, radius, fromAngle, toAngle, count) {
  return Array.from({ length: count }, (unused, step) => {
    const angle = fromAngle + ((toAngle - fromAngle) * (step + 1)) / count;
    return [centreX + Math.cos(angle) * radius, centreZ + Math.sin(angle) * radius];
  });
}

/** Points along one half of a city's rounded loop road: 'back' (the -z half) or 'front' (the +z half). */
function halfOfTheLoop(middleX, middleZ, halfWidth, half) {
  const halfDepth = LOOP_HALF_DEPTH;
  const corner = LOOP_CORNER_RADIUS;
  const curve = (centreX, centreZ, fromAngle, toAngle) =>
    pointsAlongACurve(centreX, centreZ, corner, fromAngle, toAngle, Math.max(2, Math.round((Math.abs(toAngle - fromAngle) * corner) / STEP)));
  const [left, right] = [middleX - halfWidth, middleX + halfWidth];
  if (half === 'back') {
    // left middle, up the left side, round the back, down the right side, to the right middle
    const [back, nearBack] = [middleZ - halfDepth, middleZ - halfDepth + corner];
    return [[left, middleZ],
      ...pointsAlongALine(left, middleZ, left, nearBack), ...curve(left + corner, nearBack, Math.PI, Math.PI * 1.5),
      ...pointsAlongALine(left + corner, back, right - corner, back), ...curve(right - corner, nearBack, Math.PI * 1.5, Math.PI * 2),
      ...pointsAlongALine(right, nearBack, right, middleZ)];
  }
  // right middle, down the right side, round the front, up the left side, to the left middle
  const [front, nearFront] = [middleZ + halfDepth, middleZ + halfDepth - corner];
  return [[right, middleZ],
    ...pointsAlongALine(right, middleZ, right, nearFront), ...curve(right - corner, nearFront, 0, Math.PI / 2),
    ...pointsAlongALine(right - corner, front, left + corner, front), ...curve(left + corner, nearFront, Math.PI / 2, Math.PI),
    ...pointsAlongALine(left, nearFront, left, middleZ)];
}

const distanceBetween = ([fromX, fromZ], [toX, toZ]) => Math.hypot(toX - fromX, toZ - fromZ);
const lengthOf = (points) => points.reduce((sum, point, place) => (place ? sum + distanceBetween(points[place - 1], point) : 0), 0);

/** The spot `distance` metres along a line of points. */
function spotAlong(points, distance) {
  let travelled = 0;
  for (let place = 1; place < points.length; place++) {
    const [before, after] = [points[place - 1], points[place]];
    const piece = distanceBetween(before, after);
    if (travelled + piece >= distance) {
      const share = (distance - travelled) / piece;
      return [before[0] + (after[0] - before[0]) * share, before[1] + (after[1] - before[1]) * share];
    }
    travelled += piece;
  }
  return points.at(-1);
}

/**
 * @param {{ id: string, levels: { id: string }[] }[]} chapters
 * @returns {{
 *   pads: { id, index, chapter, x, z }[],
 *   zones: { index, x0, x1 }[],
 *   cities: { index, side, cx, cz, A, B, R, halfW, halfD, gate: { x, z }, front: [x, z][] }[],
 *     (cx, cz: the loop's middle; A, B: its half width and half depth; R: its corner radius;
 *      halfW, halfD: the platform's half width and depth; front: the loop's half facing the highway)
 *   route: [x, z][],
 *   bounds: { x0, x1, z0, z1 },
 * }}
 */
export function placeTheWorld(chapters) {
  const pads = [];
  const zones = [];
  const cities = [];
  const route = [[-TURN_RADIUS - 6, 0]];
  const turn = (centreX, centreZ, fromAngle, toAngle) => pointsAlongACurve(centreX, centreZ, TURN_RADIUS, fromAngle, toAngle, 12);
  let firstPadNumber = 0;
  let lastExit = null; // x where the last city's exit spur rejoins the highway
  chapters.forEach((chapter, chapterNumber) => {
    const halfWidth = loopHalfWidthFor(chapter.levels.length);
    const cityHalfWidth = halfWidth + CITY_EDGE;
    const cityHalfDepth = LOOP_HALF_DEPTH + CITY_EDGE;
    const side = chapterNumber % 2 ? 1 : -1; // -1: the far side of the highway; +1: the near side (cities take turns)
    const middleZ = side * (cityHalfDepth + GAP_BESIDE_THE_HIGHWAY);
    const middleX = lastExit === null ? halfWidth + TURN_RADIUS : lastExit + HIGHWAY_BETWEEN_CITIES + halfWidth + TURN_RADIUS;
    const [left, right] = [middleX - halfWidth, middleX + halfWidth];
    // Along the highway, curve towards the city and run straight up the entry spur to the loop's left middle.
    route.push(...pointsAlongALine(route.at(-1)[0], 0, left - TURN_RADIUS, 0));
    route.push(...turn(left - TURN_RADIUS, side * TURN_RADIUS, (-side * Math.PI) / 2, 0));
    route.push(...pointsAlongALine(left, side * TURN_RADIUS, left, middleZ));
    // Round the half of the loop facing away from the highway, past the pads.
    const awayHalf = side < 0 ? halfOfTheLoop(middleX, middleZ, halfWidth, 'back') : halfOfTheLoop(middleX, middleZ, halfWidth, 'front').reverse();
    route.push(...awayHalf.slice(1));
    // Down the exit spur, through the gate, and curve back onto the highway.
    route.push(...pointsAlongALine(right, middleZ, right, side * TURN_RADIUS));
    route.push(...turn(right + TURN_RADIUS, side * TURN_RADIUS, Math.PI, side < 0 ? Math.PI / 2 : Math.PI * 1.5));
    lastExit = right + TURN_RADIUS;
    const halfLength = lengthOf(awayHalf);
    chapter.levels.forEach((level, levelNumber) => {
      const [x, z] = spotAlong(awayHalf, (halfLength * (levelNumber + 0.5)) / chapter.levels.length);
      pads.push({ id: level.id, index: firstPadNumber + levelNumber, chapter: chapterNumber, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
    });
    firstPadNumber += chapter.levels.length;
    zones.push({ index: chapterNumber, x0: middleX - cityHalfWidth, x1: middleX + cityHalfWidth });
    // The loop's other half (facing the highway) closes the circle; the gate stands on the exit spur.
    const nearHalf = side < 0 ? halfOfTheLoop(middleX, middleZ, halfWidth, 'front') : halfOfTheLoop(middleX, middleZ, halfWidth, 'back').reverse();
    cities.push({
      index: chapterNumber, side, cx: middleX, cz: middleZ, A: halfWidth, B: LOOP_HALF_DEPTH, R: LOOP_CORNER_RADIUS,
      halfW: cityHalfWidth, halfD: cityHalfDepth, gate: { x: right, z: middleZ - side * (cityHalfDepth - 2.2) }, front: nearHalf,
    });
  });
  route.push(...pointsAlongALine(route.at(-1)[0], 0, (lastExit ?? 0) + 6, 0));
  return { pads, zones, cities, route, bounds: boundsAround(zones, cities) };
}

/** The ground the whole world needs: every city with a margin, and the highway at least. */
function boundsAround(zones, cities) {
  const acrossX = zones.flatMap((zone) => [zone.x0, zone.x1]);
  const acrossZ = cities.flatMap((city) => [city.cz - city.halfD, city.cz + city.halfD]);
  return { x0: Math.min(0, ...acrossX) - 4, x1: Math.max(0, ...acrossX) + 4, z0: Math.min(-6, ...acrossZ) - 3, z1: Math.max(6, ...acrossZ) + 3 };
}
