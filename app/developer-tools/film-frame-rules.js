// The rules the film frame checker (film-frame-checker.js) applies, on plain boxes
// ({ left, top, right, bottom }, in screen pixels), so they can be tested without a browser.
// They catch the mistakes found by hand while making "What is an instance": words running off the
// picture's edge, words spilling out of the sign or card they are written on, and words covered by
// another piece (a flying card over a sign, a pointing arm over a calendar).

export const EDGE_SLACK = 1;                     // a pixel of rounding is not a mistake
export const TOO_SMALL_TO_READ = 4;              // words drawn shorter than this are far away: skipped
export const POINTS_ACROSS_THE_WORDS = 5;

const widthOf = (box) => box.right - box.left;
const heightOf = (box) => box.bottom - box.top;

export const isInside = (inner, outer, slack = EDGE_SLACK) =>
  inner.left >= outer.left - slack && inner.right <= outer.right + slack && inner.top >= outer.top - slack && inner.bottom <= outer.bottom + slack;

export const touches = (one, other) => one.left < other.right && one.right > other.left && one.top < other.bottom && one.bottom > other.top;

export const bigEnoughToRead = (words) => heightOf(words) >= TOO_SMALL_TO_READ;

/** True while the camera is moving between two moments (words passing the edge in a pan are not a mistake). */
export const theCameraIsMoving = (now, soon) => ['x', 'y', 'z'].some((part) => Math.abs((now[part] ?? 0) - (soon[part] ?? 0)) > 0.5 * (part === 'z' ? 0.002 : 1));

/** Words partly in the picture and partly outside it. */
export const cutByTheEdge = (words, picture) => touches(words, picture) && !isInside(words, picture);

/** The box the words are written on: the smallest one that holds the middle of the words, if any. */
export function boxTheWordsSitOn(words, boxes) {
  const middle = { x: (words.left + words.right) / 2, y: (words.top + words.bottom) / 2 };
  const holding = boxes.filter((box) => box.left <= middle.x && box.right >= middle.x && box.top <= middle.y && box.bottom >= middle.y);
  return holding.sort((one, other) => widthOf(one) * heightOf(one) - widthOf(other) * heightOf(other))[0] || null;
}

/** Words wider than the box they sit on (a sign too small for its words). Only sideways: lines of text sit tight. */
export const spillOutOf = (words, box) => Boolean(box) && (words.left < box.left - EDGE_SLACK || words.right > box.right + EDGE_SLACK);

/** Points along the middle line of the words, kept a little in from each end, to look for anything on top. */
export function pointsAcross(words, count = POINTS_ACROSS_THE_WORDS) {
  const inset = widthOf(words) * 0.12;
  const y = (words.top + words.bottom) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: words.left + inset + ((widthOf(words) - 2 * inset) * i) / Math.max(count - 1, 1), y }));
}

/**
 * Findings ({ at, kind, words, piece }) seen frame after frame become stretches of time:
 * { kind, words, piece, from, to }, one per mistake, sorted by when it starts.
 */
export function groupIntoStretches(findings, step) {
  const stretches = new Map();
  const finished = [];
  for (const found of [...findings].sort((one, other) => one.at - other.at)) {
    const name = `${found.kind}|${found.piece}|${found.words}`;
    const open = stretches.get(name);
    if (open && found.at - open.to <= step * 1.5) open.to = found.at;
    else {
      if (open) finished.push(open);
      stretches.set(name, { kind: found.kind, words: found.words, piece: found.piece, from: found.at, to: found.at });
    }
  }
  return [...finished, ...stretches.values()].sort((one, other) => one.from - other.from);
}
