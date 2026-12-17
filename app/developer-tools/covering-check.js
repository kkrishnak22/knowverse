// Audit rule layout.covers-the-play-area: a panel, drawer or card lying on top of a lab's picture.
// In a lab the student's eyes stay on the thing they play with (the box, the solid, the scale), so a
// drawer that opens over it, or words that float onto it on a narrow phone, hide exactly what the
// student is changing. This finds every floating panel that sits over the drawn part of a picture.
//
// The play area is any big picture inside a lesson block: an svg (its drawn shapes, not its empty
// room) or a canvas. A "panel" is something floating (absolute, fixed or sticky) that is visible,
// at least 100 × 40 pixels, and neither inside the picture nor holding it. Small things on the
// picture, such as names on its parts and a pointing hand, are part of the picture and allowed.

const SMALLEST_PANEL = { width: 100, height: 40 };
const SMALLEST_PICTURE = 150;
const MOST_IT_MAY_COVER = 0.12; // share of the drawn picture a panel may lie over before it counts

const isShown = (piece) => {
  const look = getComputedStyle(piece);
  return look.visibility === 'visible' && Number(look.opacity) > 0.05 && look.display !== 'none' && piece.getClientRects().length > 0;
};

/** The part of a picture that has something drawn in it: an svg's shapes together, or a whole canvas. */
function drawnPartOf(picture) {
  if (picture.tagName.toLowerCase() === 'canvas') return picture.getBoundingClientRect();
  const shapes = [...picture.querySelectorAll('polygon, path, rect, circle, ellipse')].map((shape) => shape.getBoundingClientRect()).filter((rect) => rect.width && rect.height);
  if (!shapes.length) return null;
  const left = Math.min(...shapes.map((rect) => rect.left));
  const top = Math.min(...shapes.map((rect) => rect.top));
  return { left, top, right: Math.max(...shapes.map((rect) => rect.right)), bottom: Math.max(...shapes.map((rect) => rect.bottom)) };
}

const sharedArea = (one, other) => Math.max(0, Math.min(one.right, other.right) - Math.max(one.left, other.left)) * Math.max(0, Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top));

/** Pictures big enough to play with, inside lesson blocks. */
function picturesToPlayWith() {
  return [...document.querySelectorAll('.kv-block svg, .kv-block canvas')].filter((picture) => {
    const rect = picture.getBoundingClientRect();
    return rect.width >= SMALLEST_PICTURE && rect.height >= SMALLEST_PICTURE && isShown(picture) && !picture.parentElement.closest('svg');
  });
}

/** Floating panels near a picture: in the same lesson block, not inside the picture, not holding it. */
function floatingPanelsBy(picture) {
  const block = picture.closest('.kv-block');
  return [...block.querySelectorAll('*')].filter((piece) => {
    if (piece.contains(picture) || picture.contains(piece) || piece.closest('svg')) return false;
    if (!['absolute', 'fixed', 'sticky'].includes(getComputedStyle(piece).position)) return false;
    const rect = piece.getBoundingClientRect();
    return rect.width >= SMALLEST_PANEL.width && rect.height >= SMALLEST_PANEL.height && isShown(piece);
  });
}

/** Add a finding for every panel lying over the drawn part of a lab's picture. */
export function checkThatNothingCoversThePlayArea(result, nameOf) {
  const covering = [];
  for (const picture of picturesToPlayWith()) {
    const drawn = drawnPartOf(picture);
    if (!drawn) continue;
    const drawnArea = (drawn.right - drawn.left) * (drawn.bottom - drawn.top);
    for (const panel of floatingPanelsBy(picture)) {
      if (sharedArea(panel.getBoundingClientRect(), drawn) > drawnArea * MOST_IT_MAY_COVER) covering.push(panel);
    }
  }
  const outermost = covering.filter((panel) => !covering.some((other) => other !== panel && other.contains(panel)));
  if (outermost.length) result.findings.push({ level: 'fail', rule: 'layout.covers-the-play-area', what: `${outermost.length} panel${outermost.length > 1 ? 's lie' : ' lies'} over a lab's picture, hiding what the student plays with`, where: outermost.slice(0, 4).map(nameOf) });
}
