// The flat journey map's scenery, drawn once as a drawing (SVG: crisp at any size, nothing to
// download). Each chapter has a world of its own, and the journey goes home from Mars:
//   Mars Base (chapter 1) → Launch Bay (chapter 2, out in space) → Python City (chapter 3, Earth)
// and a "coming soon" island floats above the newest chapter. Scenery is decoration only: it is
// drawn under the road and the stops and is hidden from screen readers.
// (cx, cy, rx, d … are the drawing's own setting names: centre, radius, path.)

import { makeDrawingPiece as drawn } from '../../../shared/page-pieces.js';
import { putInside } from '../../../shared/browser-words.js';
import { sameRandomNumbersEveryTime } from '../../../shared/number-helpers.js';

/** Each world's colours: sky at the top of its region, ground at the bottom, and accents. */
export const WORLD_LOOKS = [
  { key: 'mars', top: '#4a1d14', bottom: '#8c3b1c', far: '#6e2c17', near: '#a2482193', accent: '#ff8a4c', road: '#ffd2a8' },
  { key: 'launch', top: '#0d1030', bottom: '#2a1a4a', far: '#1a1840', near: '#3a2a66', accent: '#7fd8ff', road: '#cfe9ff' },
  { key: 'city', top: '#082a2c', bottom: '#0f4a3e', far: '#0c3a36', near: '#14574a', accent: '#3ddc97', road: '#d8fff0' },
];
export const lookOfWorld = (number) => WORLD_LOOKS[Math.min(number, WORLD_LOOKS.length - 1)];

/** A colour fading from top to bottom, to fill a shape with (`url(#name)`). */
const fadeFromTopToBottom = (name, top, bottom, { topSeeThrough = false } = {}) =>
  drawn('linearGradient', { id: name, x1: 0, y1: 0, x2: 0, y2: 1 }, drawn('stop', { offset: 0, 'stop-color': top, 'stop-opacity': topSeeThrough ? 0 : null }), drawn('stop', { offset: 1, 'stop-color': bottom }));

/**
 * A big piece (the base, the rocket, the dish), shrunk on narrow screens around where it stands,
 * so it stays at the edge and clear of the road.
 */
function bigPiece(picture, x, y, width, parts) {
  const size = Math.max(0.55, Math.min(1, width / 900));
  putInside(picture, drawn('g', { transform: `translate(${x} ${y}) scale(${size.toFixed(3)}) translate(${-x} ${-y})` }, parts));
}

/** Little white dots for stars, `count` of them, scattered over the top `share` of the area. */
function stars(picture, area, random, count, { share = 1, smallest = 0.5, spread = 1.3, faintest = 0.2, brighter = 0.5 } = {}) {
  for (let star = 0; star < count; star++) putInside(picture, drawn('circle', { cx: random() * area.width, cy: area.top + random() * area.height * share, r: smallest + random() * spread, fill: '#ffffff', opacity: faintest + random() * brighter }));
}

// ---------- Mars Base: rust dunes, craters, rocks, the base dome and its antenna ----------
function marsBase(picture, area, world, random) {
  for (let dune = 0; dune < 4; dune++) {
    const y = area.top + area.height * (0.3 + dune * 0.2);
    const [height, length] = [18 + random() * 22, 260 + random() * 200];
    let path = `M0 ${y}`;
    for (let x = 0; x <= area.width + length; x += length / 2) path += ` Q${x + length / 4} ${y - height * ((x / (length / 2)) % 2 ? -1 : 1)} ${x + length / 2} ${y}`;
    path += ` V${area.top + area.height} H0 Z`;
    putInside(picture, drawn('path', { d: path, fill: dune % 2 ? world.far : '#7a3219', opacity: 0.55 + dune * 0.1 }));
  }
  for (let crater = 0; crater < 14; crater++) {
    const [x, y, size] = [random() * area.width, area.top + area.height * (0.25 + random() * 0.7), 10 + random() * 34];
    putInside(picture,
      drawn('ellipse', { cx: x, cy: y, rx: size, ry: size * 0.36, fill: '#5e2412', opacity: 0.7 }),
      drawn('ellipse', { cx: x, cy: y - size * 0.06, rx: size * 0.86, ry: size * 0.26, fill: 'none', stroke: '#c0663a', 'stroke-width': 1.5, opacity: 0.5 }));
  }
  for (let rock = 0; rock < 26; rock++) {
    const [x, y, size] = [random() * area.width, area.top + area.height * (0.2 + random() * 0.78), 3 + random() * 9];
    putInside(picture, drawn('path', { d: `M${x - size} ${y} L${x - size * 0.4} ${y - size * 0.9} L${x + size * 0.6} ${y - size * 0.7} L${x + size} ${y} Z`, fill: '#4a1c10', opacity: 0.8 }));
  }
  // The base: a dome with panels and an antenna, beside the chapter banner.
  const [x, y] = [Math.max(34, area.width * 0.14), area.top + 150];
  bigPiece(picture, x, y, area.width, [
    drawn('path', { d: `M${x - 46} ${y} A46 40 0 0 1 ${x + 46} ${y} Z`, fill: '#d9dde8', opacity: 0.92 }),
    drawn('path', { d: `M${x - 46} ${y} A46 40 0 0 1 ${x + 46} ${y}`, fill: 'none', stroke: '#9aa3ba', 'stroke-width': 2 }),
    drawn('rect', { x: x - 12, y: y - 16, width: 24, height: 16, rx: 3, fill: '#3b4462' }),
    drawn('line', { x1: x + 34, y1: y - 18, x2: x + 34, y2: y - 58, stroke: '#cfd6e6', 'stroke-width': 3 }),
    drawn('circle', { cx: x + 34, cy: y - 60, r: 4, fill: world.accent }),
  ]);
}

// ---------- Launch Bay: deep space, stars, a rocket on its tower, a radio dish ----------
function launchBay(picture, area, world, random) {
  stars(picture, area, random, 90, { smallest: 0.6, spread: 1.6, faintest: 0.25, brighter: 0.6 });
  putInside(picture, drawn('ellipse', { cx: area.width * 0.7, cy: area.top + area.height * 0.45, rx: area.width * 0.4, ry: area.height * 0.18, fill: '#5a3a9a', opacity: 0.18 }));
  const [x, y] = [area.width - Math.max(34, area.width * 0.12), area.top + area.height * 0.55]; // the rocket on its tower, at the side
  bigPiece(picture, x, y, area.width, [
    drawn('rect', { x: x - 26, y: y - 120, width: 8, height: 150, fill: '#4b4f6b' }),
    ...[0, 1, 2, 3].map((bar) => drawn('line', { x1: x - 26, y1: y - 110 + bar * 34, x2: x - 6, y2: y - 94 + bar * 34, stroke: '#4b4f6b', 'stroke-width': 3 })),
    drawn('path', { d: `M${x} ${y - 130} Q${x + 14} ${y - 104} ${x + 14} ${y - 70} V${y + 10} H${x - 14} V${y - 70} Q${x - 14} ${y - 104} ${x} ${y - 130} Z`, fill: '#eef1f8' }),
    drawn('path', { d: `M${x - 14} ${y - 10} L${x - 28} ${y + 18} L${x - 14} ${y + 10} Z M${x + 14} ${y - 10} L${x + 28} ${y + 18} L${x + 14} ${y + 10} Z`, fill: world.accent }),
    drawn('circle', { cx: x, cy: y - 78, r: 6, fill: '#3b4462', stroke: world.accent, 'stroke-width': 2 }),
    drawn('rect', { x: x - 50, y: y + 30, width: 100, height: 12, rx: 4, fill: '#2a2d44' }),
  ]);
  const [dishX, dishY] = [Math.max(30, area.width * 0.12), area.top + area.height * 0.72]; // a radio dish on the other side
  bigPiece(picture, dishX, dishY, area.width, [
    drawn('path', { d: `M${dishX - 34} ${dishY - 30} Q${dishX} ${dishY + 6} ${dishX + 34} ${dishY - 30}`, fill: '#cfd6e6', stroke: '#9aa3ba', 'stroke-width': 2 }),
    drawn('line', { x1: dishX, y1: dishY - 12, x2: dishX, y2: dishY + 26, stroke: '#9aa3ba', 'stroke-width': 4 }),
    drawn('line', { x1: dishX, y1: dishY - 12, x2: dishX + 16, y2: dishY - 40, stroke: '#9aa3ba', 'stroke-width': 2 }),
    drawn('circle', { cx: dishX + 16, cy: dishY - 42, r: 3.5, fill: world.accent }),
  ]);
}

// ---------- Python City: Earth at night, buildings with lit windows, trees ----------
function pythonCity(picture, area, world, random) {
  stars(picture, area, random, 40, { share: 0.35, spread: 1.2, brighter: 0.4 });
  /** Four buildings in a row from one edge (direction 1 goes right, -1 left). */
  const buildingsFrom = (edgeX, direction) => {
    let x = edgeX;
    for (let building = 0; building < 4; building++) {
      const [width, height] = [34 + random() * 30, 90 + random() * 170];
      const groundY = area.top + area.height * (0.28 + building * 0.17);
      const left = direction > 0 ? x : x - width;
      putInside(picture, drawn('rect', { x: left, y: groundY - height, width, height, rx: 3, fill: '#0b2f2c', stroke: '#12453f' }));
      for (let windowY = groundY - height + 12; windowY < groundY - 10; windowY += 16) {
        for (let windowX = left + 6; windowX < left + width - 8; windowX += 11) {
          if (random() > 0.45) putInside(picture, drawn('rect', { x: windowX, y: windowY, width: 5, height: 7, fill: random() > 0.85 ? world.accent : '#ffe8a3', opacity: 0.7 }));
        }
      }
      x += direction * (width + 10);
    }
  };
  buildingsFrom(6, 1);
  buildingsFrom(area.width - 6, -1);
  for (let tree = 0; tree < 12; tree++) {
    const [x, y] = [random() * area.width, area.top + area.height * (0.35 + random() * 0.6)];
    putInside(picture, drawn('rect', { x: x - 2, y: y - 4, width: 4, height: 12, fill: '#2b1d14' }), drawn('circle', { cx: x, cy: y - 10, r: 9 + random() * 6, fill: '#12614d', opacity: 0.9 }));
  }
}

// ---------- The coming-soon island, floating above the newest chapter ----------
function comingSoonIsland(picture, area, { namePrefix, fades, label, random }) {
  const name = `${namePrefix}-soon`;
  putInside(fades, fadeFromTopToBottom(name, '#05060d', '#082a2c'));
  putInside(picture, drawn('rect', { x: 0, y: area.top, width: area.width, height: area.height + 1, fill: `url(#${name})` }));
  stars(picture, area, random, 50);
  const [x, y] = [area.width / 2, area.top + area.height * 0.52];
  putInside(picture,
    drawn('ellipse', { cx: x, cy: y + 26, rx: 150, ry: 34, fill: '#1b2440', opacity: 0.9 }),
    drawn('path', { d: `M${x - 150} ${y + 22} Q${x} ${y + 130} ${x + 150} ${y + 22} Z`, fill: '#141a2e' }),
    drawn('ellipse', { cx: x, cy: y + 18, rx: 150, ry: 28, fill: '#2a3556' }),
    drawn('text', { x, y: y + 26, 'text-anchor': 'middle', fill: '#9aa3ba', 'font-size': 17, 'font-weight': 700, 'font-family': 'system-ui, sans-serif', 'letter-spacing': 1.5 }, label));
  for (const [aside, down, size] of [[-210, -30, 1], [200, -10, 0.8], [-120, 70, 0.6]]) { // three faint clouds
    const [cloudX, cloudY, s] = [x + aside, y + down, size];
    putInside(picture, drawn('path', { d: `M${cloudX - 40 * s} ${cloudY} a${22 * s} ${16 * s} 0 0 1 ${30 * s} -${12 * s} a${26 * s} ${20 * s} 0 0 1 ${44 * s} ${4 * s} a${16 * s} ${12 * s} 0 0 1 ${6 * s} ${8 * s} Z`, fill: '#cfd6e6', opacity: 0.12 }));
  }
}

const DRAW_THE_WORLD = [marsBase, launchBay, pythonCity];

/**
 * Draw the whole map's scenery into `picture` (a drawing group). `map` is the flat map's layout
 * (../map-layout.js placeTheFlatMap); `namePrefix` keeps the colour fades' names apart.
 */
export function drawTheScenery(picture, map, namePrefix, comingSoonLabel) {
  const fades = drawn('defs', {});
  putInside(picture, fades);
  const width = map.width;
  // Regions, bottom to top, each with its own sky; a soft blend where two worlds meet.
  map.regions.forEach((region, number) => {
    const world = lookOfWorld(number);
    const name = `${namePrefix}-sky${number}`;
    putInside(fades, fadeFromTopToBottom(name, world.top, world.bottom));
    putInside(picture, drawn('rect', { x: 0, y: region.top, width, height: region.bottom - region.top + 1, fill: `url(#${name})` }));
    DRAW_THE_WORLD[Math.min(number, 2)](picture, { top: region.top, width, height: region.bottom - region.top }, world, sameRandomNumbersEveryTime(97 + number * 31));
  });
  map.regions.forEach((region, number) => {
    if (!number) return;
    const name = `${namePrefix}-blend${number}`;
    const below = lookOfWorld(number - 1);
    putInside(fades, fadeFromTopToBottom(name, below.top, below.top, { topSeeThrough: true }));
    putInside(picture, drawn('rect', { x: 0, y: region.bottom - 110, width, height: 110, fill: `url(#${name})` }));
  });
  const soonArea = { top: map.soon.top, width, height: map.soon.bottom - map.soon.top };
  comingSoonIsland(picture, soonArea, { namePrefix, fades, label: comingSoonLabel, random: sameRandomNumbersEveryTime(7) });
}
