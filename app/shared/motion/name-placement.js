// Choosing which names to show, the way maps choose place names: the most important names go
// first, and a name that would overlap one already placed is left out. The drawings fade names
// in and out as the choice changes, so nothing pops.
//
// It never touches the page: tests/motion.test.js.

const SQUARE = 96; // pixels: names are sorted into squares, so each one is only checked against its neighbours

/** Which squares a box touches, each as one number. */
function squaresTouchedBy(box, gap) {
  const squares = [];
  for (let across = Math.floor((box.x - gap) / SQUARE); across <= Math.floor((box.x + box.w + gap) / SQUARE); across++) {
    for (let down = Math.floor((box.y - gap) / SQUARE); down <= Math.floor((box.y + box.h + gap) / SQUARE); down++) {
      squares.push(across * 73856093 + down * 19349663);
    }
  }
  return squares;
}

/** Do two boxes overlap, or come closer than `gap`? */
const overlap = (a, b, gap) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/**
 * For each name's box on the screen ({ x, y, w, h, priority, force }: x and y are its top-left
 * corner), whether to show it. A higher priority wins. A `force` box is always shown (the name the
 * pointer is on, or the chosen one) and still keeps lower ones away. `gap` is the least room
 * between two names, in pixels.
 */
export function chooseLabelsThatFit(boxes, gap = 4) {
  const mostImportantFirst = boxes.map((_, place) => place)
    .sort((a, b) => (boxes[b].force ? 1 : 0) - (boxes[a].force ? 1 : 0) || boxes[b].priority - boxes[a].priority || a - b);
  const placedInSquare = new Map();
  const shown = new Array(boxes.length).fill(false);
  for (const place of mostImportantFirst) {
    const box = boxes[place];
    const squares = squaresTouchedBy(box, gap);
    const bumpsIntoAnother = squares.some((square) => placedInSquare.get(square)?.some((other) => overlap(box, other, gap)));
    if (bumpsIntoAnother && !box.force) continue;
    shown[place] = true;
    for (const square of squares) {
      if (!placedInSquare.has(square)) placedInSquare.set(square, []);
      placedInSquare.get(square).push(box);
    }
  }
  return shown;
}
