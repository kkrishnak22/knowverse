// What the memory picture (./memory-picture.js) shows for one step of the tracer (../python-runner/run-python-step-by-step.js), and
// where each piece stands, worked out without drawing anything so tests can check it
// (tests/memory-picture.test.js). Distances are in the picture's own units; the names stand on the left
// (x below 0), the values on the right.
//
//   valuesToShow(step)               → { shown: Set of value ids, insideLinks: [{ from, slot, to }] }
//   placeTheNameTags(frames)         → { tags: [{ key, name, frameName, id, x, z }], titles: [{ words, isTheFirst, z }] }
//   spotForSlot(slot)                → { x, z }: where the value in that slot stands
//   firstFreeSlot(takenSlots)        → the lowest slot number no value has
//   fingerprintOf(value, heap)       → words that change whenever the value's block would look different
//   platformsAround(names, values)   → the two platforms, the row their floor words stand on, and the camera's aim
//   spotOfAnItem(trayWidth, slot)    → how far from a tray's middle the chip for item `slot` sits

import { HOLDS_OTHER_VALUES } from './looks.js';

export const MOST_ITEMS_SHOWN = 8; // a tray shows this many values at most
export const ITEM_WIDTH = 0.78;
const TAGS_X = -3.55; // the name tags' column
const FIRST_ROW_Z = -2.45;
const ROW_DEPTH = 0.82;
const VALUES_IN_A_COLUMN = 5;
const PLATFORM_EDGE = 0.55; // room around the pieces on a platform

/** A dict's item is [key id, value id]; any other item is the value's id. */
export const idInsideTheItem = (item) => (Array.isArray(item) ? item[1] : item);

export const spotOfAnItem = (trayWidth, slot) => -trayWidth / 2 + 0.15 + ITEM_WIDTH * slot + ITEM_WIDTH / 2;

/**
 * The values a name points to, and the values inside those that get a block of their own (one a
 * name also points to, or one that holds values itself), each with an arrow from its slot.
 */
export function valuesToShow(step) {
  const heap = step.heap || {};
  const named = new Set((step.frames || []).flatMap((frame) => frame.vars.map(([, id]) => id)));
  const shown = new Set(named);
  const insideLinks = [];
  for (const id of named) {
    const value = heap[id];
    if (!value || !HOLDS_OTHER_VALUES.has(value.kind)) continue;
    (value.items || []).slice(0, MOST_ITEMS_SHOWN).forEach((item, slot) => {
      const insideId = idInsideTheItem(item);
      if (!named.has(insideId) && !HOLDS_OTHER_VALUES.has(heap[insideId]?.kind)) return;
      shown.add(insideId);
      insideLinks.push({ from: id, slot, to: insideId });
    });
  }
  return { shown, insideLinks };
}

/** One row of name tags for each frame (global first, then each function call), with a title over each row when there are several. */
export function placeTheNameTags(frames) {
  const tags = [];
  const titles = [];
  let row = 0;
  frames.forEach((frame, frameNumber) => {
    if (frames.length > 1) {
      titles.push({ words: frame.name === 'global' ? 'global' : `${frame.name}()  call`, isTheFirst: frameNumber === 0, z: FIRST_ROW_Z + row * ROW_DEPTH - 0.1 });
      row += 0.6;
    }
    for (const [name, id] of frame.vars) {
      tags.push({ key: `${frameNumber}:${frame.name}:${name}`, name, frameName: frame.name, id, x: TAGS_X, z: FIRST_ROW_Z + row * ROW_DEPTH });
      row++;
    }
    row += 0.25;
  });
  return { tags, titles };
}

/** One tidy column of values (so the arrows run side by side), starting a new column every five. */
export const spotForSlot = (slot) => ({ x: 0.9 + Math.floor(slot / VALUES_IN_A_COLUMN) * 3.1, z: -2.4 + (slot % VALUES_IN_A_COLUMN) * 1.3 });

export function firstFreeSlot(takenSlots) {
  const taken = new Set(takenSlots);
  let slot = 0;
  while (taken.has(slot)) slot++;
  return slot;
}

export const fingerprintOf = (value, heap) =>
  JSON.stringify([value.kind, value.repr, (value.items || []).map((item) => (Array.isArray(item) ? item.map((id) => heap[id]?.repr) : heap[item]?.repr))]);

/** The box around some pieces ({ x, z, width, depth }), or `ifEmpty` when there are none. */
function boxAround(pieces, ifEmpty) {
  if (!pieces.length) return ifEmpty;
  const halfWidth = (piece) => (piece.width || 1.6) / 2;
  const halfDepth = (piece) => (piece.depth || 0.62) / 2;
  return {
    left: Math.min(...pieces.map((piece) => piece.x - halfWidth(piece))),
    right: Math.max(...pieces.map((piece) => piece.x + halfWidth(piece))),
    back: Math.min(...pieces.map((piece) => piece.z - halfDepth(piece))),
    front: Math.max(...pieces.map((piece) => piece.z + halfDepth(piece))),
  };
}

/**
 * The two platforms sized to what stands on them, lined up at the back so their floor words sit
 * on one row, and where the camera aims to see everything ({ x, z, span }).
 */
export function platformsAround(namePieces, valuePieces) {
  const names = boxAround(namePieces, { left: -4.4, right: -2.7, back: -2.7, front: -1.6 });
  const values = boxAround(valuePieces, { left: -0.2, right: 1.7, back: -2.8, front: -1.9 });
  const depth = Math.max(names.front - names.back, values.front - values.back) + PLATFORM_EDGE * 2 + 0.5;
  const back = Math.min(names.back, values.back) - PLATFORM_EDGE - 0.5;
  const platformFor = (box, leastWidth) => ({ x: (box.left + box.right) / 2, z: back + depth / 2, width: Math.max(leastWidth, box.right - box.left + PLATFORM_EDGE * 2), depth });
  const namesPlatform = platformFor(names, 2.9);
  const valuesPlatform = platformFor(values, 3.2);
  const left = namesPlatform.x - namesPlatform.width / 2;
  const right = valuesPlatform.x + valuesPlatform.width / 2;
  return {
    names: namesPlatform,
    values: valuesPlatform,
    wordsZ: back + 0.32,
    aim: { x: (left + right) / 2, z: back + depth / 2, span: Math.min(15, Math.max(4.6, (right - left) * 0.42 + depth * 0.5 + 0.4)) },
  };
}
