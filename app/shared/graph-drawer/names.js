// Drawing a graph's names under its dots.
//
// Names are drawn on the screen, not on the map, so the letters stay sharp at any zoom. Like place
// names on a map, the most important names are placed first and any that would overlap are held
// back (app/shared/motion/name-placement.js); smaller notes' names only appear once you zoom in. Each name fades
// toward showing or hiding, so nothing pops in or out.

import { keepBetween } from '../motion/map-camera.js';
import { chooseLabelsThatFit } from '../motion/name-placement.js';

const between = (from, to, share) => from + (to - from) * share;

const IMPORTANCE = { universe: 5, hub: 5, category: 4, topic: 2, subtopic: 1 };
const ZOOM_TO_SHOW = { universe: -1, hub: -1, category: -1, topic: 0.72, subtopic: 1.2 }; // -1: always
const LETTERS = { universe: '700 14.5px', hub: '600 14px', category: '600 12.5px', topic: '500 11.5px', subtopic: '400 10.5px' };
const FONT = 'Inter, system-ui, sans-serif';

/** Where each dot's name sits on the screen, and how much it wants to be seen (0 to 1). */
function placeTheName(graph, dot, isInFocus) {
  const { camera } = graph;
  const zoomedInEnough = graph.options.small || isInFocus ? 1 : keepBetween((camera.zoom - ZOOM_TO_SHOW[dot.type]) / 0.22, 0, 1);
  dot.screenX = dot.x * camera.zoom + camera.x;
  // A galaxy's name sits just under its bright middle, inside its own galaxy, so it never lands
  // on a neighbour drawn below it.
  dot.screenY = dot.y * camera.zoom + camera.y + dot.radius * (dot.sprite ? 1.05 : 1) * camera.zoom + 5;
  dot.nameGoal = 0;
  dot.nameIsHighlighted = isInFocus;
  return dot.visibility < 0.05 ? 0 : zoomedInEnough * (isInFocus ? 1 : dot.visibility);
}

/** The box a name takes on the screen, measuring its width once for each size of letters. */
function boxForTheName(graph, pen, dot, wantsToBeSeen, isInFocus, lookedAt) {
  const letters = `${graph.options.small ? '500 10.5px' : LETTERS[dot.type]} ${FONT}`;
  if (dot.nameLetters !== letters) {
    pen.font = dot.nameLetters = letters;
    dot.nameWidth = pen.measureText(dot.title).width;
  }
  return {
    dot, wantsToBeSeen,
    x: dot.screenX - dot.nameWidth / 2, y: dot.screenY, w: dot.nameWidth, h: dot.sub ? 32 : 15,
    priority: (isInFocus ? 100 : 0) + IMPORTANCE[dot.type] * 10 + Math.min(dot.linkCount, 9),
    force: dot === lookedAt,
  };
}

/** Choose which names to show: the ones on screen, wanted at this zoom, that fit. */
function chooseTheNames(graph, pen, { isInFocus, lookedAt }) {
  const { width, height } = graph;
  const boxes = [];
  for (const dot of graph.dots) {
    const inFocus = Boolean(lookedAt && isInFocus(dot));
    const wantsToBeSeen = placeTheName(graph, dot, inFocus);
    const offScreen = dot.screenX < -80 || dot.screenX > width + 80 || dot.screenY < -20 || dot.screenY > height + 20;
    if (wantsToBeSeen < 0.03 || offScreen) continue;
    boxes.push(boxForTheName(graph, pen, dot, wantsToBeSeen, inFocus, lookedAt));
  }
  chooseLabelsThatFit(boxes).forEach((fits, number) => fits && (boxes[number].dot.nameGoal = boxes[number].wantsToBeSeen));
}

/** Write a name with a dark edge around the letters, so it reads over anything. */
function writeWithAnEdge(pen, words, x, y) {
  pen.strokeText(words, x, y);
  pen.fillText(words, x, y);
}

/** One dot's name (and the smaller line under it, if it has one). */
function writeTheName(pen, dot) {
  pen.font = dot.nameLetters;
  pen.globalAlpha = dot.nameVisibility;
  pen.strokeStyle = 'rgba(7, 9, 15, 0.85)';
  pen.lineWidth = 3.5;
  pen.fillStyle = dot.nameIsHighlighted || dot.type === 'hub' ? '#ffffff' : dot.type === 'category' ? '#e6ebff' : '#b9c3e0';
  writeWithAnEdge(pen, dot.title, dot.screenX, dot.screenY);
  if (!dot.sub) return;
  pen.font = `500 11px ${FONT}`;
  pen.fillStyle = '#8f9abd';
  writeWithAnEdge(pen, dot.sub, dot.screenX, dot.screenY + 18);
}

/** Choose, fade and write the names. Gives back true while any name is still fading. */
export function drawNames(graph, pen, fadeShare, focus) {
  pen.textAlign = 'center';
  pen.textBaseline = 'top';
  pen.lineJoin = 'round';
  chooseTheNames(graph, pen, focus);
  let stillFading = false;
  for (const dot of graph.dots) {
    const goal = dot.nameGoal ?? 0;
    const now = dot.nameVisibility ?? goal;
    dot.nameVisibility = Math.abs(now - goal) < 0.02 ? goal : between(now, goal, fadeShare);
    if (dot.nameVisibility !== goal) stillFading = true;
    if (dot.nameVisibility >= 0.02) writeTheName(pen, dot);
  }
  return stillFading;
}
