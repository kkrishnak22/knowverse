// Drawing one frame of a graph: the stars behind it, the links, the dots (./dots.js) and the
// names (./names.js).
//
// When a dot is looked at (the pointer is on it, or it is chosen), it and its neighbours stay
// bright and everything else fades back. Fades move a share of the way each frame, measured in
// real time, so they look the same on every screen.

import { shareOfTheWayThisFrame } from '../motion/map-camera.js';
import { isShown } from './camera.js';
import { drawDots, fillCircle, drawPictureAround } from './dots.js';
import { drawNames } from './names.js';
import { newDrawingArea, penFor } from '../screen-words.js';

const between = (from, to, share) => from + (to - from) * share;

/** Stars scattered behind the graph, each twinkling at its own pace. Positions are shares of the screen. */
export function makeBackgroundStars(howMany) {
  return Array.from({ length: howMany }, () => ({
    x: Math.random(), y: Math.random(), depth: 0.2 + Math.random() * 0.8,
    size: Math.random() < 0.12 ? 1.6 : 1, brightness: 0.15 + Math.random() * 0.5,
    twinkleSpeed: 0.4 + Math.random() * 1.6, twinkleStart: Math.random() * Math.PI * 2,
  }));
}

/** The stars, moving a little with the camera (nearer stars more), so the graph seems to float. */
function drawBackgroundStars(graph, pen, now) {
  const { width, height, camera } = graph;
  pen.fillStyle = '#cdd6ff';
  for (const star of graph.backgroundStars) {
    const x = (((star.x * width + camera.x * star.depth * 0.12) % width) + width) % width;
    const y = (((star.y * height + camera.y * star.depth * 0.12) % height) + height) % height;
    pen.globalAlpha = star.brightness * (0.55 + 0.45 * Math.sin(now * 0.001 * star.twinkleSpeed + star.twinkleStart));
    pen.fillRect(x, y, star.size, star.size);
  }
}

/** Move every dot's visibility toward what it should be. Gives back true while any is still fading. */
function fadeEachDot(graph, fadeShare, { isInFocus, somethingIsLookedAt }) {
  let stillFading = false;
  for (const dot of graph.dots) {
    let goal = 1;
    if (!isShown(graph, dot)) goal = 0;
    else if (graph.matches && !graph.matches.has(dot.id)) goal = 0.1;
    else if (somethingIsLookedAt && !isInFocus(dot)) goal = 0.16;
    dot.visibility = Math.abs(dot.visibility - goal) < 0.01 ? goal : between(dot.visibility, goal, fadeShare);
    if (dot.visibility !== goal) stillFading = true;
  }
  return stillFading;
}

// ---------- links ----------

/** The point a curved link bends toward: its middle, pushed sideways by `link.bend`. */
function bendPoint(link) {
  const across = link.to.x - link.from.x;
  const down = link.to.y - link.from.y;
  const length = Math.hypot(across, down) || 1;
  return { x: (link.from.x + link.to.x) / 2 - (down / length) * link.bend, y: (link.from.y + link.to.y) / 2 + (across / length) * link.bend };
}

/** The point `share` of the way along a link (0 → 1), following its curve. */
function pointAlong(link, share, bend = link.bend ? bendPoint(link) : null) {
  if (!bend) return { x: between(link.from.x, link.to.x, share), y: between(link.from.y, link.to.y, share) };
  const rest = 1 - share;
  return {
    x: rest * rest * link.from.x + 2 * rest * share * bend.x + share * share * link.to.x,
    y: rest * rest * link.from.y + 2 * rest * share * bend.y + share * share * link.to.y,
  };
}

let sparkPictureMade = null;
/** A small bright dot with a soft halo, for the sparks that run along links. */
function sparkPicture() {
  if (sparkPictureMade) return sparkPictureMade;
  sparkPictureMade = newDrawingArea(48, 48);
  const pen = penFor(sparkPictureMade);
  const fade = pen.createRadialGradient(24, 24, 0, 24, 24, 24);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.12, 'rgba(255,255,255,0.95)');
  fade.addColorStop(0.3, 'rgba(220,230,255,0.35)');
  fade.addColorStop(1, 'rgba(200,215,255,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 48, 48);
  return sparkPictureMade;
}

const TAIL = [0.018, 0.036, 0.056, 0.08]; // how far behind the spark each dot of its tail is

/** Glowing sparks shooting along a link, each with a short fading tail. */
function drawSparks(graph, pen, link, now, visibility) {
  const bend = link.bend ? bendPoint(link) : null;
  const picture = sparkPicture();
  const size = Math.max(0.45, Math.min(1, graph.camera.zoom)) / graph.camera.zoom; // smaller when zoomed out, never outshining the galaxies
  link.sparkSpeeds.forEach((speed, number) => {
    const head = (now * 0.001 * speed + link.phase + number / link.sparkSpeeds.length) % 1;
    const fade = visibility * Math.min(1, head * 8, (1 - head) * 8); // fades in and out at the ends
    if (fade < 0.02) return;
    for (let behind = TAIL.length - 1; behind >= 0; behind--) {
      const point = pointAlong(link, Math.max(0, head - TAIL[behind]), bend);
      pen.globalAlpha = fade * (0.55 - behind * 0.12);
      drawPictureAround(pen, picture, point.x, point.y, 2 * (7 - behind * 1.3) * size);
    }
    const point = pointAlong(link, head, bend);
    pen.globalAlpha = fade;
    drawPictureAround(pen, picture, point.x, point.y, 2 * 11 * size);
  });
}

/** How a link looks: highlighted in the looked-at dot's colour, a web strand in both its dots' colours, or plain. */
function chooseTheLinkLook(pen, link, lookedAt, isHighlighted, visibility, onePixel) {
  if (isHighlighted) {
    pen.strokeStyle = lookedAt.color;
    pen.globalAlpha = 0.85 * visibility;
    pen.lineWidth = 1.6 * onePixel;
  } else if (link.kind === 'web') {
    const colours = pen.createLinearGradient(link.from.x, link.from.y, link.to.x, link.to.y);
    colours.addColorStop(0, link.from.color);
    colours.addColorStop(1, link.to.color);
    pen.strokeStyle = colours;
    pen.globalAlpha = 0.34 * visibility;
    pen.lineWidth = 1.1 * onePixel;
  } else {
    pen.strokeStyle = link.kind === 'tree' ? '#8ea0d8' : '#6b7bb0';
    pen.globalAlpha = (link.kind === 'tree' ? 0.3 : 0.16) * visibility;
    pen.lineWidth = (link.kind === 'tree' ? 1 : 0.8) * onePixel;
  }
}

/** Every link, with sparks along it (if asked for) or a bead running along the highlighted ones. */
function drawLinks(graph, pen, now, lookedAt) {
  const onePixel = 1 / graph.camera.zoom;
  for (const link of graph.links) {
    const visibility = Math.min(link.from.visibility, link.to.visibility);
    if (visibility < 0.02) continue;
    const isHighlighted = lookedAt && (link.from === lookedAt || link.to === lookedAt);
    pen.beginPath();
    pen.moveTo(link.from.x, link.from.y);
    const bend = link.bend && bendPoint(link);
    if (bend) pen.quadraticCurveTo(bend.x, bend.y, link.to.x, link.to.y);
    else pen.lineTo(link.to.x, link.to.y);
    chooseTheLinkLook(pen, link, lookedAt, isHighlighted, visibility, onePixel);
    pen.stroke();
    if (graph.options.sparksAlongLinks) drawSparks(graph, pen, link, now, visibility);
    else if (isHighlighted && graph.beadsAreRunning) {
      const from = link.from === lookedAt ? link.from : link.to;
      const to = link.from === lookedAt ? link.to : link.from;
      const share = (now * 0.00045 + link.phase) % 1;
      pen.globalAlpha = Math.sin(share * Math.PI) * visibility;
      pen.fillStyle = '#ffffff';
      fillCircle(pen, between(from.x, to.x, share), between(from.y, to.y, share), 1.8 * onePixel);
    }
  }
}

/** Draw one frame. Gives back true while something is still fading. */
export function drawTheGraph(graph, pen, now, timePassed = 16.7) {
  const { width, height, camera } = graph;
  if (!width) return false;
  const fadeShare = shareOfTheWayThisFrame(timePassed, 95);
  pen.setTransform(graph.sharpness, 0, 0, graph.sharpness, 0, 0);
  pen.clearRect(0, 0, width, height);
  drawBackgroundStars(graph, pen, now);

  const lookedAt = graph.dotById.get(graph.pointedAt) || graph.dotById.get(graph.chosen) || null;
  const neighbours = lookedAt ? graph.neighbours.get(lookedAt.id) : null;
  const focus = { somethingIsLookedAt: Boolean(lookedAt), isInFocus: (dot) => dot === lookedAt || Boolean(neighbours?.has(dot.id)) };
  let stillFading = fadeEachDot(graph, fadeShare, focus);

  pen.save();
  pen.translate(camera.x, camera.y);
  pen.scale(camera.zoom, camera.zoom);
  drawLinks(graph, pen, now, lookedAt);
  drawDots(graph, pen, now, focus);
  pen.restore();

  if (graph.namesShown) stillFading = drawNames(graph, pen, fadeShare, { ...focus, lookedAt }) || stillFading;
  pen.globalAlpha = 1;
  return stillFading;
}
