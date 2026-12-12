// The pieces the memory picture (./memory-picture.js) is built from: name tags, value blocks (a tray
// with chips for values that hold others), the platforms, and words painted on top of them.
// Shapes and paints only; where each piece stands is ./plan.js's job.
//
//   makeANameTag(name, frameName)     makeAValueBlock(value, heap)     makeAPlatform(colour)
//   wordsOnTheFloor(words, size, colour)     throwAwayThePiece(piece)
// A tag or block keeps its size in userData: { width, depth }.

import * as THREE from '../../../outside-libraries/three.js';
import { newDrawingArea, penFor } from '../../shared/screen-words.js';
import { COLOUR_OF_EACH_KIND, HOLDS_OTHER_VALUES, colourOfKind, nameOfKind } from './looks.js';
import { MOST_ITEMS_SHOWN, ITEM_WIDTH, idInsideTheItem, spotOfAnItem } from './plan.js';

const INK = '#0b0e17';

/** Use the biggest letters (from `size` down) that fit the line in `room` pixels. */
function shrinkToFit(pen, line, { size, weight, font, room }) {
  const lettersOf = (pixels) => `${weight} ${pixels}px "${font}", ui-monospace, monospace`;
  let pixels = size;
  pen.font = lettersOf(pixels);
  while (pen.measureText(line).width > room && pixels > 10) pen.font = lettersOf((pixels -= 2));
}

/** A picture of a few centred lines of words (each line with its own size, weight and colour), to paint on a piece. */
function pictureOfWords(lines, { width = 256, height = 128, colour = INK, font = 'JetBrains Mono', sizes = [44, 22], weights = [600, 500], colours = [] } = {}) {
  const area = newDrawingArea(width, height);
  const pen = penFor(area);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const lineHeight = (line) => (sizes[line] || sizes.at(-1)) * 1.15;
  let y = height / 2 - lines.reduce((sum, unused, line) => sum + lineHeight(line), 0) / 2;
  lines.forEach((words, line) => {
    shrinkToFit(pen, words, { size: sizes[line] || sizes.at(-1), weight: weights[line] || 500, font, room: width - 20 });
    pen.fillStyle = colours[line] || colour;
    y += lineHeight(line) / 2;
    pen.fillText(words, width / 2, y);
    y += lineHeight(line) / 2;
  });
  const picture = new THREE.CanvasTexture(area);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  return picture;
}

/** A block whose corners are rounded when seen from above (its top edges get a small bevel), standing on y = 0. */
function boxWithRoundCorners(width, height, depth, corner = 0.08) {
  const [left, back] = [-width / 2, -depth / 2];
  const outline = new THREE.Shape();
  outline.moveTo(left + corner, back);
  outline.lineTo(left + width - corner, back);
  outline.quadraticCurveTo(left + width, back, left + width, back + corner);
  outline.lineTo(left + width, back + depth - corner);
  outline.quadraticCurveTo(left + width, back + depth, left + width - corner, back + depth);
  outline.lineTo(left + corner, back + depth);
  outline.quadraticCurveTo(left, back + depth, left, back + depth - corner);
  outline.lineTo(left, back + corner);
  outline.quadraticCurveTo(left, back, left + corner, back);
  const block = new THREE.ExtrudeGeometry(outline, { depth: height, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
  block.rotateX(-Math.PI / 2); // pushed out upwards, the outline lying flat
  return block;
}

/** A flat picture lying just above a piece, at height y. */
function labelOnTop(picture, width, depth, y) {
  const label = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false }));
  label.rotation.x = -Math.PI / 2;
  label.position.y = y;
  return label;
}

/** Words painted flat on the floor (a platform's name, or the title of a row of name tags). */
export function wordsOnTheFloor(words, size, colour = '#6c7491') {
  return labelOnTop(pictureOfWords([words], { width: 512, height: 96, colour, sizes: [size], weights: [700], font: 'Inter' }), 3.2, 0.6, 0);
}

function solid(shape, paint) {
  const piece = new THREE.Mesh(shape, paint);
  piece.castShadow = true;
  return piece;
}

/** A luggage-style tag with the name on it (global names are white, a function's are lilac). */
export function makeANameTag(name, frameName) {
  const tag = new THREE.Group();
  const width = 1.7;
  const body = solid(boxWithRoundCorners(width, 0.16, 0.62, 0.12), new THREE.MeshStandardMaterial({ color: frameName === 'global' ? '#e7eaf3' : '#c7d2fe', roughness: 0.5 }));
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), new THREE.MeshStandardMaterial({ color: INK }));
  hole.position.set(-width / 2 + 0.18, 0.1, 0);
  const label = labelOnTop(pictureOfWords([name], { width: 320, height: 112, sizes: [56], weights: [600] }), width - 0.4, 0.56, 0.2);
  label.position.x = 0.12;
  tag.add(body, hole, label);
  tag.userData = { width };
  return tag;
}

/** The chip for one value inside a tray, showing the value and its place ([0]) or key. */
function makeAnItemChip(item, slot, trayWidth, heap) {
  const inside = heap[idInsideTheItem(item)];
  const chip = solid(boxWithRoundCorners(ITEM_WIDTH - 0.12, 0.16, 0.66, 0.08), new THREE.MeshStandardMaterial({ color: COLOUR_OF_EACH_KIND[inside?.kind] || COLOUR_OF_EACH_KIND.none, roughness: 0.4 }));
  chip.position.set(spotOfAnItem(trayWidth, slot), 0.24, 0.05);
  const placeOrKey = Array.isArray(item) ? `${heap[item[0]]?.repr ?? '?'}:` : `[${slot}]`;
  chip.add(labelOnTop(pictureOfWords([inside?.repr ?? '?', placeOrKey], { width: 160, height: 128, sizes: [44, 22] }), ITEM_WIDTH - 0.18, 0.6, 0.215));
  return chip;
}

/** A list, tuple, dict or set: a tray in the kind's colour with a chip for each value inside. */
function makeATray(value, heap) {
  const tray = new THREE.Group();
  const items = (value.items || []).slice(0, MOST_ITEMS_SHOWN);
  const width = Math.max(1, items.length) * ITEM_WIDTH + 0.3;
  tray.add(solid(boxWithRoundCorners(width, 0.22, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: colourOfKind(value.kind), roughness: 0.45, metalness: 0.1 })));
  items.forEach((item, slot) => tray.add(makeAnItemChip(item, slot, width, heap)));
  if (!items.length) tray.add(labelOnTop(pictureOfWords(['empty'], { width: 200, height: 100, sizes: [30] }), 0.7, 0.4, 0.26));
  const kindLabel = labelOnTop(pictureOfWords([nameOfKind(value.kind)], { width: 200, height: 64, sizes: [34], weights: [700], colour: '#a4acc4' }), 0.9, 0.28, 0.07);
  kindLabel.position.set(-width / 2 + 0.5, 0.07, 0.72);
  tray.add(kindLabel);
  tray.userData = { width, depth: 1.0 };
  return tray;
}

/** A single value: a block in the kind's colour with the value and its kind on top (text is rounder, a function flatter). */
function makeABlock(value) {
  const block = new THREE.Group();
  const width = Math.min(2.6, Math.max(1.25, 0.55 + value.repr.length * 0.17));
  const shape = value.kind === 'str' ? boxWithRoundCorners(width, 0.5, 0.9, 0.35) : value.kind === 'function' ? boxWithRoundCorners(width, 0.42, 0.9, 0.06) : boxWithRoundCorners(width, 0.5, 0.9, 0.12);
  const colour = new THREE.Color(colourOfKind(value.kind));
  block.add(solid(shape, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.38, metalness: 0.08, emissive: colour, emissiveIntensity: 0.08 })));
  const pictureWidth = Math.round((150 * (width - 0.14)) / 0.82);
  block.add(labelOnTop(pictureOfWords([value.repr, nameOfKind(value.kind)], { width: pictureWidth, height: 150, sizes: [70, 26], colours: [INK, 'rgba(11,14,23,.6)'] }), width - 0.14, 0.82, 0.56));
  block.userData = { width, depth: 0.9 };
  return block;
}

export const makeAValueBlock = (value, heap) => (HOLDS_OTHER_VALUES.has(value.kind) ? makeATray(value, heap) : makeABlock(value));

/** A platform one unit across; it is stretched to fit what stands on it. */
export function makeAPlatform(colour) {
  const platform = new THREE.Mesh(boxWithRoundCorners(1, 0.18, 1, 0.06), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, metalness: 0.05 }));
  platform.receiveShadow = true;
  platform.position.y = -0.18;
  return platform;
}

/** Free a piece's shapes, paints and pictures (it should already be off the scene). */
export function throwAwayThePiece(piece) {
  piece.traverse((part) => {
    part.geometry?.dispose();
    part.material?.map?.dispose();
    part.material?.dispose();
  });
}
