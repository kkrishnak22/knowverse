// Drawing a graph's dots: a coloured dot with a soft glow for a note, a slowly turning galaxy
// picture for a universe. Drawn on the map (the pen is already moved and zoomed by the camera).
//
// A dot's `visibility` (0 to 1) fades it out when it is hidden or not the one being looked at.

import { newDrawingArea, penFor } from '../screen-words.js';

const FULL_CIRCLE = Math.PI * 2;

// ---------- pictures drawn once and reused ----------

const glowPictures = new Map(); // colour → picture

/** A soft round glow in this colour (#rrggbb), fading out to nothing at its edge. */
export function glowPicture(color) {
  if (glowPictures.has(color)) return glowPictures.get(color);
  const picture = newDrawingArea(96, 96);
  const pen = penFor(picture);
  const fade = pen.createRadialGradient(48, 48, 0, 48, 48, 48);
  fade.addColorStop(0, color + 'aa');
  fade.addColorStop(0.25, color + '44');
  fade.addColorStop(1, color + '00');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 96, 96);
  glowPictures.set(color, picture);
  return picture;
}

/**
 * A picture may be one drawing or several copies, largest first, each half the size of the one
 * before. Pick the smallest copy still at least as big as it will look on screen: shrinking a
 * huge picture every frame is slow and makes fine detail shimmer.
 */
function copyBigEnough(picture, screenSize) {
  if (!Array.isArray(picture)) return picture;
  for (let smaller = picture.length - 1; smaller >= 0; smaller--) if (picture[smaller].width >= screenSize) return picture[smaller];
  return picture[0];
}

// ---------- the pen's shapes ----------

/** A filled circle. */
export function fillCircle(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, FULL_CIRCLE);
  pen.fill();
}

/** The outline of a circle. */
function outlineCircle(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, FULL_CIRCLE);
  pen.stroke();
}

/** Draw a picture centred on (x, y), `size` wide and high. */
export const drawPictureAround = (pen, picture, x, y, size) => pen.drawImage(picture, x - size / 2, y - size / 2, size, size);

// ---------- dots ----------

/** A universe: its galaxy picture, tilted, turning slowly and bobbing a little. */
function drawGalaxy(graph, pen, dot, radius, now, onePixel) {
  const size = radius * 3.4;
  pen.globalAlpha = dot.visibility;
  pen.save();
  pen.translate(dot.x, dot.y + Math.sin(now * 0.0007 + dot.homeX * 0.01) * 3);
  pen.rotate(dot.tilt || 0);
  pen.scale(1, 0.62); // seen at an angle
  pen.rotate(now * 0.00016 * (dot.spin || 1));
  pen.globalCompositeOperation = 'lighter'; // galaxies that overlap add up, like light
  pen.drawImage(copyBigEnough(dot.sprite, size * 2 * graph.camera.zoom * graph.sharpness), -size, -size, size * 2, size * 2);
  pen.globalCompositeOperation = 'source-over';
  pen.restore();
  if (dot.id !== graph.chosen) return;
  pen.strokeStyle = dot.color; // a ring around the chosen galaxy
  pen.globalAlpha = dot.visibility * 0.5;
  pen.lineWidth = 1.2 * onePixel;
  pen.beginPath();
  pen.ellipse(dot.x, dot.y, size * 0.92, size * 0.6, dot.tilt || 0, 0, FULL_CIRCLE);
  pen.stroke();
}

/** A note: a glow, the dot, a ring for the notes at the top, and a white ring when chosen. */
function drawNoteDot(graph, pen, dot, radius, isHighlighted, onePixel) {
  const glowSize = radius * (dot.type === 'hub' ? 5.5 : isHighlighted ? 5 : 3.6);
  pen.globalAlpha = dot.visibility * (isHighlighted ? 0.95 : 0.6);
  drawPictureAround(pen, glowPicture(dot.color), dot.x, dot.y, glowSize * 2);
  pen.globalAlpha = dot.visibility;
  pen.fillStyle = dot.color;
  fillCircle(pen, dot.x, dot.y, radius);
  if (dot.type === 'hub' || dot.type === 'category') {
    pen.strokeStyle = dot.color;
    pen.globalAlpha = dot.visibility * 0.35;
    pen.lineWidth = onePixel;
    outlineCircle(pen, dot.x, dot.y, radius + (dot.type === 'hub' ? 7 : 4));
  }
  if (dot.id === graph.chosen) {
    pen.strokeStyle = '#ffffff';
    pen.globalAlpha = dot.visibility;
    pen.lineWidth = 1.6 * onePixel;
    outlineCircle(pen, dot.x, dot.y, radius + 3.5 * onePixel);
  }
}

/**
 * Every dot that can be seen. `isInFocus(dot)` is true for the dot being looked at (pointed at
 * or chosen) and its neighbours; `somethingIsLookedAt` says whether there is such a dot.
 */
export function drawDots(graph, pen, now, { isInFocus, somethingIsLookedAt }) {
  const onePixel = 1 / graph.camera.zoom;
  for (const dot of graph.dots) {
    if (dot.visibility < 0.02) continue;
    const breathing = dot.type === 'hub' ? 1 + 0.06 * Math.sin(now * 0.0016) : 1;
    const growsWhenPointedAt = dot.id === graph.pointedAt ? (dot.sprite ? 1.1 : 1.25) : 1;
    const radius = dot.radius * growsWhenPointedAt * breathing;
    if (dot.sprite) drawGalaxy(graph, pen, dot, radius, now, onePixel);
    else drawNoteDot(graph, pen, dot, radius, isInFocus(dot) && somethingIsLookedAt, onePixel);
  }
}
